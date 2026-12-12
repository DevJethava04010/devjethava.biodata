// Shared by trackVisit() and the review popup — both need to tag their
// requests with the same stable per-device/per-tab ids, so this lives in one
// place instead of being regenerated differently in each caller.

const VISITOR_KEY = "biodata.visitorId";
const SESSION_KEY = "biodata.sessionId";

function randomId(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** A stable id per browser (localStorage) and per tab session (sessionStorage), with private-mode fallbacks. */
function persistedId(storage: Storage | undefined, key: string): string {
    try {
        const existing = storage?.getItem(key);
        if (existing) return existing;
        const created = randomId();
        storage?.setItem(key, created);
        return created;
    } catch {
        return randomId();
    }
}

/** Stable across visits on this browser (localStorage). */
export function getVisitorId(): string {
    return persistedId(typeof window === "undefined" ? undefined : window.localStorage, VISITOR_KEY);
}

/** Stable for this tab/session only (sessionStorage). */
export function getSessionId(): string {
    return persistedId(typeof window === "undefined" ? undefined : window.sessionStorage, SESSION_KEY);
}
