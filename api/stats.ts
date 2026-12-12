import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { ensureSchema, hasDb, sql } from "./_db.js";

function first(value: string | string[] | undefined): string | null {
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
}

function tokenMatches(provided: string | null, expected: string): boolean {
    if (!provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
    const expected = process.env.ANALYTICS_TOKEN;
    if (!expected) {
        return response.status(503).json({ error: "ANALYTICS_TOKEN is not configured on the server" });
    }

    const provided = first(request.headers["x-analytics-token"]) ?? first(request.query.token as string | string[]);
    if (!tokenMatches(provided, expected)) {
        return response.status(401).json({ error: "Unauthorized" });
    }

    if (!hasDb) return response.status(503).json({ error: "No database configured" });

    const includeBots = first(request.query.includeBots as string | string[]) === "true";
    const days = Math.min(Math.max(Number(first(request.query.days as string | string[])) || 30, 1), 365);

    try {
        await ensureSchema();

        const [totals, daily, countries, cities, devices, browsers, operatingSystems, referrers, paths, recent] =
            await Promise.all([
                sql`
                    SELECT
                        count(*)::int AS total,
                        count(DISTINCT visitor_id)::int AS unique_visitors,
                        count(*) FILTER (WHERE created_at >= now() - interval '24 hours')::int AS last_24h,
                        count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS last_7d,
                        count(*) FILTER (WHERE created_at >= now() - interval '30 days')::int AS last_30d,
                        count(*) FILTER (WHERE is_bot)::int AS bots,
                        round(avg(duration_ms) FILTER (WHERE duration_ms IS NOT NULL))::int AS avg_duration_ms
                    FROM visits
                    WHERE (${includeBots}::boolean OR is_bot = false)
                `,
                sql`
                    SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
                           count(*)::int AS visits,
                           count(DISTINCT visitor_id)::int AS visitors
                    FROM visits
                    WHERE created_at >= now() - (${days}::int * interval '1 day')
                      AND (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1
                    ORDER BY 1
                `,
                sql`
                    SELECT coalesce(country, 'Unknown') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 15
                `,
                sql`
                    SELECT coalesce(city, 'Unknown') || coalesce(', ' || country, '') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 15
                `,
                sql`
                    SELECT coalesce(device_type, 'unknown') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC
                `,
                sql`
                    SELECT coalesce(browser, 'Unknown') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 10
                `,
                sql`
                    SELECT coalesce(os, 'Unknown') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 10
                `,
                sql`
                    SELECT coalesce(referrer_host, 'Direct') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 10
                `,
                sql`
                    SELECT coalesce(path, '/') AS label, count(*)::int AS visits
                    FROM visits WHERE (${includeBots}::boolean OR is_bot = false)
                    GROUP BY 1 ORDER BY 2 DESC LIMIT 10
                `,
                sql`
                    SELECT id, created_at, visitor_id, ip, country, region, city, latitude, longitude,
                           timezone, browser, browser_version, os, device_type, device_model, is_bot,
                           path, referrer_host, duration_ms, user_agent, details
                    FROM visits
                    WHERE (${includeBots}::boolean OR is_bot = false)
                    ORDER BY created_at DESC
                    LIMIT 100
                `,
            ]);

        response.setHeader("Cache-Control", "no-store");
        return response.status(200).json({
            totals: totals[0] ?? {},
            daily,
            countries,
            cities,
            devices,
            browsers,
            operatingSystems,
            referrers,
            paths,
            recent,
        });
    } catch (error) {
        console.error("stats failed:", error);
        return response.status(500).json({ error: "Failed to load stats" });
    }
}
