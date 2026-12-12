import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/api-client";
import type { Stats } from "@/types/analytics";

/** Loads /api/stats for the given token, reloading whenever the token or includeBots flag changes. */
export function useStats(token: string, includeBots: boolean, onUnauthorized: () => void) {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // True once the first response for this token has come back (success or
    // failure) — lets the page show a loading screen instead of a dashboard
    // full of zeros while that first request is still in flight.
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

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
            setHasLoadedOnce(true);
            return;
        }

        setStats(result.data);
        setLoading(false);
        setHasLoadedOnce(true);
    };

    // Only a new token means "nothing loaded for this session yet" — toggling
    // includeBots should refresh in place, not blank the dashboard out again.
    useEffect(() => {
        setHasLoadedOnce(false);
    }, [token]);

    useEffect(() => {
        void reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, includeBots]);

    return { stats, loading, error, reload, hasLoadedOnce };
}
