// Small request-parsing helpers shared by every api/*.ts handler.

const DEFAULT_MAX_BODY_BYTES = 16 * 1024;

/** Vercel gives header/query values as `string | string[] | undefined`; take the first one. */
export function first(value: string | string[] | undefined): string | null {
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
}

/** A trimmed, length-capped string, or null for anything that isn't a non-empty string. */
export function text(value: unknown, maxLength = 512): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, maxLength) : null;
}

/** A finite integer, or null — used to sanitize numbers coming from request bodies. */
export function int(value: unknown): number | null {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

/** Safely parses a (possibly string, possibly already-parsed) request body as JSON. */
export function parseJsonBody(body: unknown, maxBytes = DEFAULT_MAX_BODY_BYTES): Record<string, unknown> {
    if (!body) return {};
    if (typeof body === "string") {
        if (body.length > maxBytes) return {};
        try {
            return JSON.parse(body);
        } catch {
            return {};
        }
    }
    return typeof body === "object" ? (body as Record<string, unknown>) : {};
}
