// Shared by every admin-gated call (stats, photo management) so the
// fetch + token header + JSON-or-null parsing + error shape only exists once.

// A flat (non-discriminated-union) shape on purpose: this project runs with
// strictNullChecks off, which breaks TS's narrowing for `{ok:true,...} | {ok:false,...}`
// unions — callers just check `.ok` and read whichever fields apply.
export type ApiResult<T> = {
    ok: boolean;
    data: T | null;
    status: number;
    error: string | null;
};

/** Sends `path` with the analytics token attached, and normalizes the result. */
export async function authedFetch<T>(path: string, token: string, init?: RequestInit): Promise<ApiResult<T>> {
    try {
        const response = await fetch(path, {
            ...init,
            headers: { ...init?.headers, "x-analytics-token": token },
        });
        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const error = (data as { error?: string } | null)?.error ?? "Request failed.";
            return { ok: false, data: null, status: response.status, error };
        }
        return { ok: true, data: data as T, status: response.status, error: null };
    } catch {
        return { ok: false, data: null, status: 0, error: "Could not reach the server." };
    }
}
