import type { VercelRequest } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { first } from "./_http.js";

/** Constant-time string comparison — avoids leaking a length/prefix match via response timing. */
function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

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

    return safeEqual(provided.trim(), expected);
}

/**
 * Re-checks the admin's email+password against ANALYTICS_EMAIL/PASSWORD.
 * Used by login.ts to issue the bearer token, and as an extra confirmation
 * step for destructive actions (flushing data) that already require a valid
 * token — proving "it's really you" a second time, not just "you still have
 * a valid session".
 */
export function verifyCredentials(email: string, password: string): boolean {
    const expectedEmail = process.env.ANALYTICS_EMAIL?.trim();
    const expectedPassword = process.env.ANALYTICS_PASSWORD?.trim();
    if (!expectedEmail || !expectedPassword) return false;

    const emailMatches = email !== "" && safeEqual(email.toLowerCase(), expectedEmail.toLowerCase());
    const passwordMatches = password !== "" && safeEqual(password, expectedPassword);
    return emailMatches && passwordMatches;
}
