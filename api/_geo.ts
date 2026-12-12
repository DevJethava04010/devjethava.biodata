import { createHash } from "node:crypto";

export type Geo = {
    country: string | null;
    region: string | null;
    city: string | null;
    latitude: number | null;
    longitude: number | null;
    timezone: string | null;
    source: string;
};

const EMPTY: Geo = {
    country: null,
    region: null,
    city: null,
    latitude: null,
    longitude: null,
    timezone: null,
    source: "none",
};

type Headers = Record<string, string | string[] | undefined>;

function header(headers: Headers, name: string): string | null {
    const value = headers[name];
    const raw = Array.isArray(value) ? value[0] : value;
    if (!raw) return null;
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
}

function toNumber(value: string | null): number | null {
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

export function getClientIp(headers: Headers): string | null {
    const forwarded = header(headers, "x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    return header(headers, "x-real-ip");
}

/** Drops the last IPv4 octet / trailing IPv6 groups when ANALYTICS_STORE_IP is turned off. */
export function maskIp(ip: string | null): string | null {
    if (!ip) return null;
    if (process.env.ANALYTICS_STORE_IP !== "false") return ip;
    if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::";
    return ip.split(".").slice(0, 3).join(".") + ".0";
}

export function hashIp(ip: string | null): string | null {
    if (!ip) return null;
    const salt = process.env.ANALYTICS_SALT || "biodata";
    return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Vercel resolves the visitor's approximate location at the edge — no browser permission involved. */
export function geoFromHeaders(headers: Headers): Geo {
    const geo: Geo = {
        country: header(headers, "x-vercel-ip-country"),
        region: header(headers, "x-vercel-ip-country-region"),
        city: header(headers, "x-vercel-ip-city"),
        latitude: toNumber(header(headers, "x-vercel-ip-latitude")),
        longitude: toNumber(header(headers, "x-vercel-ip-longitude")),
        timezone: header(headers, "x-vercel-ip-timezone"),
        source: "vercel",
    };
    return geo.country || geo.city ? geo : EMPTY;
}

type IpLookupResponse = {
    success?: boolean;
    country_code?: string;
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    timezone?: { id?: string };
};

/**
 * Optional fallback for local dev. Off unless ANALYTICS_GEO_FALLBACK is set, because it
 * forwards the visitor's IP to a third-party lookup service.
 */
async function geoFromIpLookup(ip: string | null): Promise<Geo> {
    if (process.env.ANALYTICS_GEO_FALLBACK !== "true") return EMPTY;
    if (!ip || ip.startsWith("127.") || ip.startsWith("192.168.") || ip === "::1") return EMPTY;

    const endpoint = process.env.ANALYTICS_GEO_ENDPOINT || "https://ipwho.is";
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1500);
        const response = await fetch(`${endpoint}/${encodeURIComponent(ip)}`, { signal: controller.signal });
        clearTimeout(timer);
        if (!response.ok) return EMPTY;

        const data = (await response.json()) as IpLookupResponse;
        if (!data?.success) return EMPTY;
        return {
            country: data.country_code ?? data.country ?? null,
            region: data.region ?? null,
            city: data.city ?? null,
            latitude: typeof data.latitude === "number" ? data.latitude : null,
            longitude: typeof data.longitude === "number" ? data.longitude : null,
            timezone: data.timezone?.id ?? null,
            source: "ip-lookup",
        };
    } catch {
        return EMPTY;
    }
}

export async function resolveGeo(headers: Headers, ip: string | null): Promise<Geo> {
    const fromHeaders = geoFromHeaders(headers);
    if (fromHeaders.city && fromHeaders.latitude !== null) return fromHeaders;

    const fromLookup = await geoFromIpLookup(ip);
    if (fromLookup.source === "none") return fromHeaders;

    // Keep whatever the edge already knew, fill the gaps from the lookup.
    return {
        country: fromHeaders.country ?? fromLookup.country,
        region: fromHeaders.region ?? fromLookup.region,
        city: fromHeaders.city ?? fromLookup.city,
        latitude: fromHeaders.latitude ?? fromLookup.latitude,
        longitude: fromHeaders.longitude ?? fromLookup.longitude,
        timezone: fromHeaders.timezone ?? fromLookup.timezone,
        source: fromHeaders.source === "none" ? fromLookup.source : `${fromHeaders.source}+${fromLookup.source}`,
    };
}
