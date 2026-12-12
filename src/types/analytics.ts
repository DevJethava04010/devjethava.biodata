// Mirrors the shape api/stats.ts returns.
export type Breakdown = { label: string; visits: number };

export type Visit = {
    id: number;
    created_at: string;
    visitor_id: string | null;
    ip: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
    timezone: string | null;
    browser: string | null;
    browser_version: string | null;
    os: string | null;
    device_type: string | null;
    device_model: string | null;
    is_bot: boolean;
    path: string | null;
    referrer_host: string | null;
    duration_ms: number | null;
    user_agent: string | null;
    details: Record<string, unknown> | null;
};

export type Stats = {
    totals: {
        total?: number;
        unique_visitors?: number;
        last_24h?: number;
        last_7d?: number;
        last_30d?: number;
        bots?: number;
        avg_duration_ms?: number | null;
    };
    daily: Array<{ day: string; visits: number; visitors: number }>;
    countries: Breakdown[];
    cities: Breakdown[];
    devices: Breakdown[];
    browsers: Breakdown[];
    operatingSystems: Breakdown[];
    referrers: Breakdown[];
    paths: Breakdown[];
    recent: Visit[];
};
