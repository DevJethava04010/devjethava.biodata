import type { VercelRequest, VercelResponse } from "@vercel/node";
import { verifyCredentials } from "./_auth.js";
import { parseJsonBody, text } from "./_http.js";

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

    // .trim(): often pasted into Vercel's env var UI straight from a terminal
    // (e.g. `openssl rand -hex 32`'s output), which easily carries an
    // invisible trailing newline.
    const token = process.env.ANALYTICS_TOKEN?.trim();
    if (!process.env.ANALYTICS_EMAIL?.trim() || !process.env.ANALYTICS_PASSWORD?.trim() || !token) {
        return response.status(503).json({ error: "Analytics login is not configured on the server" });
    }

    const body = parseJsonBody(request.body);
    const email = text(body.email, 256) ?? "";
    const password = text(body.password, 256) ?? "";

    if (!verifyCredentials(email, password)) {
        return response.status(401).json({ error: "Invalid email or password" });
    }

    return response.status(200).json({ token });
}
