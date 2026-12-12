// Mirrors the shape api/reviews.ts returns.
export type Review = {
    id: number;
    created_at: string;
    visitor_id: string | null;
    name: string;
    rating: number;
    comment: string | null;
    ip: string | null;
    user_agent: string | null;
    browser: string | null;
    browser_version: string | null;
    os: string | null;
    device_type: string | null;
    device_model: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
};
