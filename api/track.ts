import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ensureSchema, hasDb, sql } from "./_db.js";
import { getClientIp, hashIp, maskIp, resolveGeo } from "./_geo.js";
import { parseUserAgent } from "./_ua.js";

const MAX_BODY_BYTES = 16 * 1024;

function parseBody(body: unknown): Record<string, unknown> {
    if (!body) return {};
    if (typeof body === "string") {
        if (body.length > MAX_BODY_BYTES) return {};
        try {
            return JSON.parse(body);
        } catch {
            return {};
        }
    }
    return typeof body === "object" ? (body as Record<string, unknown>) : {};
}

function text(value: unknown, maxLength = 512): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, maxLength) : null;
}

function int(value: unknown): number | null {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

function hostOf(url: string | null): string | null {
    if (!url) return null;
    try {
        return new URL(url).hostname;
    } catch {
        return null;
    }
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        return response.status(405).json({ error: "Method not allowed" });
    }

    const body = parseBody(request.body);

    // Visits are recorded best-effort: a tracking failure must never surface to the visitor.
    if (!hasDb) return response.status(202).json({ ok: false, reason: "no-database" });

    try {
        await ensureSchema();

        // Second call from the same page, closing out how long the visit lasted.
        if (body.visitId) {
            const id = int(body.visitId);
            const durationMs = int(body.durationMs);
            if (id !== null && durationMs !== null && durationMs >= 0) {
                await sql`
                    UPDATE visits
                    SET duration_ms = ${Math.min(durationMs, 24 * 60 * 60 * 1000)}
                    WHERE id = ${id} AND (duration_ms IS NULL OR duration_ms < ${durationMs})
                `;
            }
            return response.status(200).json({ ok: true });
        }

        const headers = request.headers as Record<string, string | string[] | undefined>;
        const rawIp = getClientIp(headers);
        const userAgent = text(request.headers["user-agent"], 1024) ?? "";
        const ua = parseUserAgent(userAgent);
        const geo = await resolveGeo(headers, rawIp);

        const referrer = text(body.referrer, 1024);
        const details = {
            pixelRatio: body.pixelRatio ?? null,
            colorDepth: int(body.colorDepth),
            languages: Array.isArray(body.languages) ? body.languages.slice(0, 10) : null,
            browserTimezone: text(body.timezone, 64),
            timezoneOffset: int(body.timezoneOffset),
            hardwareConcurrency: int(body.hardwareConcurrency),
            deviceMemory: body.deviceMemory ?? null,
            maxTouchPoints: int(body.maxTouchPoints),
            connection: body.connection ?? null,
            prefersDark: body.prefersDark ?? null,
            prefersReducedMotion: body.prefersReducedMotion ?? null,
            cookiesEnabled: body.cookiesEnabled ?? null,
            doNotTrack: text(body.doNotTrack, 16),
            standalone: body.standalone ?? null,
            battery: body.battery ?? null,
            uaHints: body.uaHints ?? null,
            utm: {
                source: text(body.utmSource, 128),
                medium: text(body.utmMedium, 128),
                campaign: text(body.utmCampaign, 128),
                term: text(body.utmTerm, 128),
                content: text(body.utmContent, 128),
            },
            acceptLanguage: text(request.headers["accept-language"], 256),
            uaDeviceType: text(body.deviceTypeHint, 32),
        };

        const rows = await sql`
            INSERT INTO visits (
                visitor_id, session_id, ip, ip_hash, user_agent,
                browser, browser_version, os, device_type, device_model, is_bot,
                country, region, city, latitude, longitude, timezone, geo_source,
                path, referrer, referrer_host, utm_source, utm_medium, utm_campaign,
                screen_w, screen_h, viewport_w, viewport_h, language, details
            ) VALUES (
                ${text(body.visitorId, 64)}, ${text(body.sessionId, 64)}, ${maskIp(rawIp)}, ${hashIp(rawIp)}, ${userAgent},
                ${ua.browser}, ${ua.browserVersion}, ${ua.os}, ${ua.deviceType}, ${ua.deviceModel}, ${ua.isBot},
                ${geo.country}, ${geo.region}, ${geo.city}, ${geo.latitude}, ${geo.longitude}, ${geo.timezone}, ${geo.source},
                ${text(body.path, 512)}, ${referrer}, ${hostOf(referrer)},
                ${text(body.utmSource, 128)}, ${text(body.utmMedium, 128)}, ${text(body.utmCampaign, 128)},
                ${int(body.screenW)}, ${int(body.screenH)}, ${int(body.viewportW)}, ${int(body.viewportH)},
                ${text(body.language, 32)}, ${JSON.stringify(details)}
            )
            RETURNING id
        `;

        return response.status(200).json({ ok: true, visitId: rows[0]?.id ?? null });
    } catch (error) {
        console.error("track failed:", error);
        return response.status(200).json({ ok: false });
    }
}
