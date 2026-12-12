import type { VercelRequest } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { first } from "./_http.js";

/**
 * Checks the `x-analytics-token` header (or a `?token=` query param, for links)
 * against ANALYTICS_TOKEN using a constant-time comparison. Shared by every
 * admin-gated endpoint (stats, photos) so the check only lives in one place.
 */
export function isAuthorized(request: VercelRequest): boolean {
    // .trim(): a token pasted into Vercel's env var UI from a terminal
    // (e.g. the output of `openssl rand -hex 32`) very easily carries a
    // trailing newline that isn't visible in the input box. Browsers
    // normalize/strip that from an outgoing header value, so an untrimmed
    // comparison here would reject every request with a *correct* token,
    // deterministically, forever — exactly the failure mode this guards
    // against.
    const expected = process.env.ANALYTICS_TOKEN?.trim();
    if (!expected) return false;

    const provided = first(request.headers["x-analytics-token"]) ?? first(request.query?.token as string | string[] | undefined);
    if (!provided) return false;

    const a = Buffer.from(provided.trim());
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
}
