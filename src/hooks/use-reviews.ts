import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/api-client";
import type { Review } from "@/types/review";

/** Loads /api/reviews for the given token, reloading whenever the token changes. */
export function useReviews(token: string, onUnauthorized: () => void) {
    const [reviews, setReviews] = useState<Review[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reload = async () => {
        if (!token) return;
        setLoading(true);
        setError(null);

        const result = await authedFetch<{ reviews: Review[] }>("/api/reviews", token);
        setLoading(false);
        if (!result.ok) {
            if (result.status === 401) return onUnauthorized();
            return setError(result.error ?? "Could not load reviews.");
        }

        setReviews(result.data?.reviews ?? []);
    };

    useEffect(() => {
        void reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    return { reviews, loading, error, reload };
}
