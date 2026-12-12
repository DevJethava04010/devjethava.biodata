import { neon } from "@neondatabase/serverless";

// Vercel's Postgres/Neon integration injects one of these automatically.
const connectionString =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    "";

export const hasDb = Boolean(connectionString);

export const sql = hasDb ? neon(connectionString) : null;

let schemaReady: Promise<void> | null = null;

/** Creates the visits table on first use, then caches the result per instance. */
export function ensureSchema() {
    if (!sql) return Promise.reject(new Error("No database connection string configured"));
    if (!schemaReady) {
        schemaReady = (async () => {
            await sql`
                CREATE TABLE IF NOT EXISTS visits (
                    id              bigserial PRIMARY KEY,
                    created_at      timestamptz NOT NULL DEFAULT now(),
                    visitor_id      text,
                    session_id      text,
                    ip              text,
                    ip_hash         text,
                    user_agent      text,
                    browser         text,
                    browser_version text,
                    os              text,
                    device_type     text,
                    device_model    text,
                    is_bot          boolean NOT NULL DEFAULT false,
                    country         text,
                    region          text,
                    city            text,
                    latitude        double precision,
                    longitude       double precision,
                    timezone        text,
                    geo_source      text,
                    path            text,
                    referrer        text,
                    referrer_host   text,
                    utm_source      text,
                    utm_medium      text,
                    utm_campaign    text,
                    screen_w        integer,
                    screen_h        integer,
                    viewport_w      integer,
                    viewport_h      integer,
                    language        text,
                    duration_ms     integer,
                    details         jsonb
                )
            `;
            await sql`CREATE INDEX IF NOT EXISTS visits_created_at_idx ON visits (created_at DESC)`;
            await sql`CREATE INDEX IF NOT EXISTS visits_visitor_id_idx ON visits (visitor_id)`;
        })().catch((error) => {
            schemaReady = null;
            throw error;
        });
    }
    return schemaReady;
}
