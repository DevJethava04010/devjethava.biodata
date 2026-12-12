import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isAuthorized } from "./_auth.js";
import { ensureReviewsSchema, hasDb, sql } from "./_db.js";
import { getClientIp, hashIp, maskIp, resolveGeo } from "./_geo.js";
import { int, parseJsonBody, text } from "./_http.js";
import { parseUserAgent } from "./_ua.js";

const MIN_RATING = 1;
const MAX_RATING = 5;

async function handlePost(request: VercelRequest, response: VercelResponse) {
    // Reviews are recorded best-effort: a failure here must never surface to the visitor.
    if (!hasDb) return response.status(202).json({ ok: false, reason: "no-database" });

    const body = parseJsonBody(request.body);
    const name = text(body.name, 100);
    const rating = int(body.rating);
    const comment = text(body.comment, 1000);

    if (!name) return response.status(400).json({ error: "Name is required" });
    if (rating === null || rating < MIN_RATING || rating > MAX_RATING) {
        return response.status(400).json({ error: `Rating must be between ${MIN_RATING} and ${MAX_RATING}` });
    }

    try {
        await ensureReviewsSchema();

        const headers = request.headers as Record<string, string | string[] | undefined>;
        const rawIp = getClientIp(headers);
        const userAgent = text(request.headers["user-agent"], 1024) ?? "";
        const ua = parseUserAgent(userAgent);
        const geo = await resolveGeo(headers, rawIp);

        await sql!`
            INSERT INTO reviews (
                visitor_id, session_id, name, rating, comment,
                ip, ip_hash, user_agent, browser, browser_version, os, device_type, device_model,
                country, region, city
            ) VALUES (
                ${text(body.visitorId, 64)}, ${text(body.sessionId, 64)}, ${name}, ${rating}, ${comment},
                ${maskIp(rawIp)}, ${hashIp(rawIp)}, ${userAgent}, ${ua.browser}, ${ua.browserVersion}, ${ua.os}, ${ua.deviceType}, ${ua.deviceModel},
                ${geo.country}, ${geo.region}, ${geo.city}
            )
        `;

        return response.status(200).json({ ok: true });
    } catch (error) {
        console.error("review submit failed:", error);
        return response.status(200).json({ ok: false });
    }
}

type ReviewRow = {
    id: number;
    created_at: string;
    visitor_id: string | null;
    name: string;
    rating: number;
    comment: string | null;
    ip: string | null;
    user_agent: string | null;
    browser: string | null;
    browser_version: string | null;
    os: string | null;
    device_type: string | null;
    device_model: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
};

async function handleGet(request: VercelRequest, response: VercelResponse) {
    if (!isAuthorized(request)) return response.status(401).json({ error: "Unauthorized" });
    if (!hasDb) return response.status(503).json({ error: "No database configured" });

    await ensureReviewsSchema();
    const reviews = (await sql!`
        SELECT id, created_at, visitor_id, name, rating, comment,
               ip, user_agent, browser, browser_version, os, device_type, device_model,
               country, region, city
        FROM reviews
        ORDER BY created_at DESC
        LIMIT 200
    `) as ReviewRow[];

    return response.status(200).json({ reviews });
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    response.setHeader("Cache-Control", "no-store");

    try {
        if (request.method === "POST") return await handlePost(request, response);
        if (request.method === "GET") return await handleGet(request, response);
        response.setHeader("Allow", "GET, POST");
        return response.status(405).json({ error: "Method not allowed" });
    } catch (error) {
        console.error("reviews failed:", error);
        return response.status(500).json({ error: "Failed to load reviews" });
    }
}
