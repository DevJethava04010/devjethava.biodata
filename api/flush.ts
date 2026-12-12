import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isAuthorized, verifyCredentials } from "./_auth.js";
import { ensureReviewsSchema, ensureSchema, hasDb, sql } from "./_db.js";
import { parseJsonBody, text } from "./_http.js";

/**
 * Permanently deletes every recorded visit and review — a deliberately
 * separate, narrowly-scoped endpoint rather than a generic "admin action"
 * route, so it's easy to audit everything this one thing is allowed to do.
 * The photos table (the admin's own curated gallery selection) is untouched.
 *
 * Gated by both a valid ANALYTICS_TOKEN *and* a fresh ANALYTICS_EMAIL/PASSWORD
 * check in the request body — an already-valid session isn't enough on its
 * own for something this destructive.
 */
export default async function handler(request: VercelRequest, response: VercelResponse) {
    response.setHeader("Cache-Control", "no-store");

    if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        return response.status(405).json({ error: "Method not allowed" });
    }

    if (!isAuthorized(request)) return response.status(401).json({ error: "Unauthorized" });

    const body = parseJsonBody(request.body);
    const email = text(body.email, 256) ?? "";
    const password = text(body.password, 256) ?? "";
    if (!verifyCredentials(email, password)) {
        return response.status(403).json({ error: "Invalid email or password" });
    }

    if (!hasDb) return response.status(503).json({ error: "No database configured" });

    try {
        await Promise.all([ensureSchema(), ensureReviewsSchema()]);
        await sql!`DELETE FROM visits`;
        await sql!`DELETE FROM reviews`;
        return response.status(200).json({ ok: true });
    } catch (error) {
        console.error("flush failed:", error);
        return response.status(500).json({ error: "Failed to flush data" });
    }
}
