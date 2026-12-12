import type { VercelRequest } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { first } from "./_http.js";

/**
 * Checks the `x-analytics-token` header (or a `?token=` query param, for links)
 * against ANALYTICS_TOKEN using a constant-time comparison. Shared by every
 * admin-gated endpoint (stats, photos) so the check only lives in one place.
 */
export function isAuthorized(request: VercelRequest): boolean {
    const expected = process.env.ANALYTICS_TOKEN;
    if (!expected) return false;

    const provided = first(request.headers["x-analytics-token"]) ?? first(request.query?.token as string | string[] | undefined);
    if (!provided) return false;

    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
}
