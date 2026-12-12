import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { ensurePhotosSchema, hasDb, sql } from "./_db.js";
import { MANIFEST_BY_FILENAME, PHOTO_MANIFEST } from "./_photos-manifest.js";

// Shown on the public site before any admin selection exists / if the DB isn't set up yet.
const FALLBACK_PHOTOS = PHOTO_MANIFEST.filter((photo) => photo.defaultVisible).map((photo, index) => ({
    filename: photo.filename,
    alt: photo.alt,
    visible: true,
    sortOrder: index,
}));

function first(value: string | string[] | undefined): string | null {
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
}

function isAuthorized(request: VercelRequest): boolean {
    const expected = process.env.ANALYTICS_TOKEN;
    if (!expected) return false;
    const provided = first(request.headers["x-analytics-token"]);
    if (!provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
}

type PhotoRow = { filename: string; alt: string; visible: boolean; sort_order: number };

async function handleGet(request: VercelRequest, response: VercelResponse) {
    if (!hasDb) {
        return response.status(200).json({ photos: FALLBACK_PHOTOS, admin: false });
    }

    const admin = isAuthorized(request);
    await ensurePhotosSchema();
    const rows = (await sql!`
        SELECT filename, alt, visible, sort_order FROM photos ORDER BY sort_order ASC, filename ASC
    `) as PhotoRow[];

    const photos = rows
        .filter((row) => admin || row.visible)
        .map((row) => ({ filename: row.filename, alt: row.alt, visible: row.visible, sortOrder: row.sort_order }));

    response.setHeader("Cache-Control", admin ? "no-store" : "public, max-age=60");
    return response.status(200).json({ photos: photos.length > 0 || admin ? photos : FALLBACK_PHOTOS, admin });
}

type PhotoUpdate = { filename: string; visible: boolean; sortOrder: number };

function parseUpdates(body: unknown): PhotoUpdate[] {
    const raw = typeof body === "string" ? JSON.parse(body || "{}") : body;
    const list = (raw as { photos?: unknown })?.photos;
    if (!Array.isArray(list)) return [];

    const updates: PhotoUpdate[] = [];
    for (const entry of list) {
        if (!entry || typeof entry !== "object") continue;
        const filename = (entry as { filename?: unknown }).filename;
        const visible = (entry as { visible?: unknown }).visible;
        const sortOrder = Number((entry as { sortOrder?: unknown }).sortOrder);
        if (typeof filename !== "string" || !MANIFEST_BY_FILENAME.has(filename)) continue;
        if (typeof visible !== "boolean") continue;
        if (!Number.isFinite(sortOrder)) continue;
        updates.push({ filename, visible, sortOrder: Math.trunc(sortOrder) });
    }
    return updates;
}

async function handlePut(request: VercelRequest, response: VercelResponse) {
    if (!isAuthorized(request)) return response.status(401).json({ error: "Unauthorized" });
    if (!hasDb) return response.status(503).json({ error: "No database configured" });

    const updates = parseUpdates(request.body);
    if (updates.length === 0) return response.status(400).json({ error: "No valid photo updates in request body" });

    await ensurePhotosSchema();
    for (const update of updates) {
        await sql!`
            UPDATE photos
            SET visible = ${update.visible}, sort_order = ${update.sortOrder}, updated_at = now()
            WHERE filename = ${update.filename}
        `;
    }

    return handleGet(request, response);
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    try {
        if (request.method === "GET") return await handleGet(request, response);
        if (request.method === "PUT") return await handlePut(request, response);
        response.setHeader("Allow", "GET, PUT");
        return response.status(405).json({ error: "Method not allowed" });
    } catch (error) {
        console.error("photos failed:", error);
        return response.status(500).json({ error: "Failed to load photos" });
    }
}
