import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/api-client";
import type { Stats } from "@/types/analytics";

/** Loads /api/stats for the given token, reloading whenever the token or includeBots flag changes. */
export function useStats(token: string, includeBots: boolean, onUnauthorized: () => void) {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reload = async () => {
        if (!token) return;
        setLoading(true);
        setError(null);

        const result = await authedFetch<Stats>(`/api/stats?includeBots=${includeBots}`, token);
        if (!result.ok) {
            if (result.status === 401) {
                onUnauthorized();
            } else {
                setError(result.error ?? "Could not load stats.");
            }
            setLoading(false);
            return;
        }

        setStats(result.data);
        setLoading(false);
    };

    useEffect(() => {
        void reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, includeBots]);

    return { stats, loading, error, reload };
}
