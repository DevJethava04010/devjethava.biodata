import { neon } from "@neondatabase/serverless";
import { PHOTO_MANIFEST } from "./_photos-manifest.js";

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

let photosSchemaReady: Promise<void> | null = null;

/**
 * Creates the photos table and keeps it in sync with PHOTO_MANIFEST: any
 * manifest entry not yet in the table is inserted with its default
 * visibility, so adding a photo to the manifest makes it pickable after the
 * next deploy without a manual migration. Existing rows (and any admin
 * edits already made to them) are left untouched.
 */
export function ensurePhotosSchema() {
    if (!sql) return Promise.reject(new Error("No database connection string configured"));
    if (!photosSchemaReady) {
        photosSchemaReady = (async () => {
            await sql`
                CREATE TABLE IF NOT EXISTS photos (
                    filename    text PRIMARY KEY,
                    alt         text NOT NULL DEFAULT '',
                    visible     boolean NOT NULL DEFAULT false,
                    sort_order  integer NOT NULL DEFAULT 0,
                    deleted     boolean NOT NULL DEFAULT false,
                    updated_at  timestamptz NOT NULL DEFAULT now()
                )
            `;
            // Safe to run every time: adds the column only if an older deploy
            // created the table before `deleted` existed.
            await sql`ALTER TABLE photos ADD COLUMN IF NOT EXISTS deleted boolean NOT NULL DEFAULT false`;
            for (const [index, photo] of PHOTO_MANIFEST.entries()) {
                await sql`
                    INSERT INTO photos (filename, alt, visible, sort_order)
                    VALUES (${photo.filename}, ${photo.alt}, ${photo.defaultVisible}, ${index})
                    ON CONFLICT (filename) DO NOTHING
                `;
            }
        })().catch((error) => {
            photosSchemaReady = null;
            throw error;
        });
    }
    return photosSchemaReady;
}

let reviewsSchemaReady: Promise<void> | null = null;

/** Creates the reviews table on first use, then caches the result per instance. */
export function ensureReviewsSchema() {
    if (!sql) return Promise.reject(new Error("No database connection string configured"));
    if (!reviewsSchemaReady) {
        reviewsSchemaReady = (async () => {
            await sql`
                CREATE TABLE IF NOT EXISTS reviews (
                    id              bigserial PRIMARY KEY,
                    created_at      timestamptz NOT NULL DEFAULT now(),
                    visitor_id      text,
                    session_id      text,
                    name            text NOT NULL,
                    rating          integer NOT NULL,
                    comment         text,
                    ip              text,
                    ip_hash         text,
                    user_agent      text,
                    browser         text,
                    browser_version text,
                    os              text,
                    device_type     text,
                    device_model    text,
                    country         text,
                    region          text,
                    city            text
                )
            `;
            await sql`CREATE INDEX IF NOT EXISTS reviews_created_at_idx ON reviews (created_at DESC)`;
            await sql`CREATE INDEX IF NOT EXISTS reviews_visitor_id_idx ON reviews (visitor_id)`;
        })().catch((error) => {
            reviewsSchemaReady = null;
            throw error;
        });
    }
    return reviewsSchemaReady;
}
