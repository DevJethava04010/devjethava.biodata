import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isAuthorized } from "./_auth.js";
import { ensurePhotosSchema, hasDb, sql } from "./_db.js";
import { int, parseJsonBody, text } from "./_http.js";
import { MANIFEST_BY_FILENAME, PHOTO_MANIFEST } from "./_photos-manifest.js";

// Shown on the public site before any admin selection exists / if the DB isn't set up yet.
const FALLBACK_PHOTOS = PHOTO_MANIFEST.filter((photo) => photo.defaultVisible).map((photo, index) => ({
    filename: photo.filename,
    alt: photo.alt,
    visible: true,
    sortOrder: index,
}));

type PhotoRow = { filename: string; alt: string; visible: boolean; sort_order: number; deleted: boolean };

async function handleGet(request: VercelRequest, response: VercelResponse) {
    if (!hasDb) {
        return response.status(200).json({ photos: FALLBACK_PHOTOS, admin: false });
    }

    const admin = isAuthorized(request);
    await ensurePhotosSchema();
    const rows = (await sql!`
        SELECT filename, alt, visible, sort_order, deleted FROM photos ORDER BY sort_order ASC, filename ASC
    `) as PhotoRow[];

    const photos = rows
        .filter((row) => !row.deleted && (admin || row.visible))
        .map((row) => ({ filename: row.filename, alt: row.alt, visible: row.visible, sortOrder: row.sort_order }));

    response.setHeader("Cache-Control", admin ? "no-store" : "public, max-age=60");
    return response.status(200).json({ photos: photos.length > 0 || admin ? photos : FALLBACK_PHOTOS, admin });
}

type PhotoUpdate = { filename: string; visible: boolean; sortOrder: number };

function parseUpdates(body: unknown): PhotoUpdate[] {
    const list = parseJsonBody(body).photos;
    if (!Array.isArray(list)) return [];

    const updates: PhotoUpdate[] = [];
    for (const entry of list) {
        if (!entry || typeof entry !== "object") continue;
        const filename = text((entry as { filename?: unknown }).filename, 255);
        const visible = (entry as { visible?: unknown }).visible;
        const sortOrder = int((entry as { sortOrder?: unknown }).sortOrder);
        if (!filename || !MANIFEST_BY_FILENAME.has(filename)) continue;
        if (typeof visible !== "boolean") continue;
        if (sortOrder === null) continue;
        updates.push({ filename, visible, sortOrder });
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

async function handleDelete(request: VercelRequest, response: VercelResponse) {
    if (!isAuthorized(request)) return response.status(401).json({ error: "Unauthorized" });
    if (!hasDb) return response.status(503).json({ error: "No database configured" });

    const body = parseJsonBody(request.body);
    const filename = text(body.filename, 255);
    if (!filename || !MANIFEST_BY_FILENAME.has(filename)) {
        return response.status(400).json({ error: "Unknown photo filename" });
    }

    await ensurePhotosSchema();
    // Soft delete: the manifest-seeding step only ever inserts a row that
    // doesn't exist yet, so once a row is marked deleted it stays deleted
    // across redeploys/cold starts instead of being silently re-added.
    await sql!`UPDATE photos SET deleted = true, updated_at = now() WHERE filename = ${filename}`;

    return handleGet(request, response);
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    // Default for every response; handleGet's success path overrides this
    // with its own (admin vs public) caching rule.
    response.setHeader("Cache-Control", "no-store");

    try {
        if (request.method === "GET") return await handleGet(request, response);
        if (request.method === "PUT") return await handlePut(request, response);
        if (request.method === "DELETE") return await handleDelete(request, response);
        response.setHeader("Allow", "GET, PUT, DELETE");
        return response.status(405).json({ error: "Method not allowed" });
    } catch (error) {
        console.error("photos failed:", error);
        return response.status(500).json({ error: "Failed to load photos" });
    }
}
