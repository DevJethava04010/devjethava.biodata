import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { parseJsonBody, text } from "./_http.js";

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/**
 * Exchanges an email/password pair (set via ANALYTICS_EMAIL / ANALYTICS_PASSWORD)
 * for the ANALYTICS_TOKEN the rest of the API expects — so the admin only has to
 * remember an email+password, not a long random token, while every other
 * endpoint still just checks one bearer token as before.
 */
export default async function handler(request: VercelRequest, response: VercelResponse) {
    response.setHeader("Cache-Control", "no-store");

    if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        return response.status(405).json({ error: "Method not allowed" });
    }

    // .trim(): these are often pasted into Vercel's env var UI straight from a
    // terminal (e.g. `openssl rand -hex 32`'s output), which easily carries an
    // invisible trailing newline that would otherwise make login fail (or
    // succeed here but then fail every later request) in a way that's
    // genuinely hard to spot by eye.
    const expectedEmail = process.env.ANALYTICS_EMAIL?.trim();
    const expectedPassword = process.env.ANALYTICS_PASSWORD?.trim();
    const token = process.env.ANALYTICS_TOKEN?.trim();
    if (!expectedEmail || !expectedPassword || !token) {
        return response.status(503).json({ error: "Analytics login is not configured on the server" });
    }

    const body = parseJsonBody(request.body);
    const email = text(body.email, 256) ?? "";
    const password = text(body.password, 256) ?? "";

    const emailMatches = email !== "" && safeEqual(email.toLowerCase(), expectedEmail.toLowerCase());
    const passwordMatches = password !== "" && safeEqual(password, expectedPassword);

    if (!emailMatches || !passwordMatches) {
        return response.status(401).json({ error: "Invalid email or password" });
    }

    return response.status(200).json({ token });
}
