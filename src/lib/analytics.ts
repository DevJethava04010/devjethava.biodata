const VISITOR_KEY = "biodata.visitorId";
const SESSION_KEY = "biodata.sessionId";

// Browser extras that are not in the standard DOM lib yet.
type UserAgentData = {
    mobile?: boolean;
    platform?: string;
    brands?: Array<{ brand: string; version: string }>;
    getHighEntropyValues?: (hints: string[]) => Promise<Record<string, unknown>>;
};

type NetworkInformation = {
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
    saveData?: boolean;
};

type BatteryManager = { level: number; charging: boolean };

type ExtendedNavigator = Navigator & {
    userAgentData?: UserAgentData;
    connection?: NetworkInformation;
    deviceMemory?: number;
    getBattery?: () => Promise<BatteryManager>;
};

declare global {
    interface Window {
        gtag?: (...args: unknown[]) => void;
    }
}

const nav = typeof navigator === "undefined" ? undefined : (navigator as ExtendedNavigator);

let started = false;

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

async function uaHints() {
    const uaData = nav?.userAgentData;
    if (!uaData) return null;
    const hints: Record<string, unknown> = {
        mobile: uaData.mobile ?? null,
        platform: uaData.platform ?? null,
        brands: uaData.brands ?? null,
    };
    try {
        const high = await uaData.getHighEntropyValues?.([
            "model",
            "platformVersion",
            "architecture",
            "bitness",
            "fullVersionList",
        ]);
        if (high) Object.assign(hints, high);
    } catch {
        // High-entropy hints are optional; the basic ones are enough.
    }
    return hints;
}

async function batteryInfo() {
    const getBattery = nav?.getBattery;
    if (typeof getBattery !== "function") return null;
    try {
        const battery = await getBattery.call(nav);
        return { level: battery.level, charging: battery.charging };
    } catch {
        return null;
    }
}

async function collect() {
    const params = new URLSearchParams(window.location.search);
    const connection = nav?.connection;

    return {
        visitorId: persistedId(window.localStorage, VISITOR_KEY),
        sessionId: persistedId(window.sessionStorage, SESSION_KEY),
        path: window.location.pathname + window.location.search,
        referrer: document.referrer || null,
        language: navigator.language,
        languages: Array.from(navigator.languages ?? []),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        timezoneOffset: new Date().getTimezoneOffset(),
        screenW: window.screen?.width ?? null,
        screenH: window.screen?.height ?? null,
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
        pixelRatio: window.devicePixelRatio ?? null,
        colorDepth: window.screen?.colorDepth ?? null,
        hardwareConcurrency: navigator.hardwareConcurrency ?? null,
        deviceMemory: nav?.deviceMemory ?? null,
        maxTouchPoints: navigator.maxTouchPoints ?? null,
        connection: connection
            ? {
                  effectiveType: connection.effectiveType ?? null,
                  downlink: connection.downlink ?? null,
                  rtt: connection.rtt ?? null,
                  saveData: connection.saveData ?? null,
              }
            : null,
        prefersDark: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? null,
        prefersReducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? null,
        cookiesEnabled: navigator.cookieEnabled,
        doNotTrack: navigator.doNotTrack ?? null,
        standalone: window.matchMedia?.("(display-mode: standalone)").matches ?? null,
        deviceTypeHint: nav?.userAgentData?.mobile ? "mobile" : "desktop",
        uaHints: await uaHints(),
        battery: await batteryInfo(),
        utmSource: params.get("utm_source"),
        utmMedium: params.get("utm_medium"),
        utmCampaign: params.get("utm_campaign"),
        utmTerm: params.get("utm_term"),
        utmContent: params.get("utm_content"),
    };
}

function sendDuration(visitId: number, startedAt: number) {
    const payload = JSON.stringify({ visitId, durationMs: Math.round(performance.now() - startedAt) });
    const sent =
        typeof navigator.sendBeacon === "function" &&
        navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
    if (!sent) {
        void fetch("/api/track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
        }).catch(() => undefined);
    }
}

/**
 * Records one visit per page load: device details from the browser plus
 * approximate location resolved server-side from the request IP.
 */
export async function trackVisit() {
    if (started || typeof window === "undefined") return;
    if (import.meta.env.VITE_DISABLE_ANALYTICS === "true") return;
    if (window.location.pathname.startsWith("/analytics")) return;
    started = true;

    const startedAt = performance.now();

    try {
        const payload = await collect();

        const response = await fetch("/api/track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => null);

        // Mirror the key dimensions into the existing GA4 property.
        window.gtag?.("event", "visit_recorded", {
            device_type: payload.deviceTypeHint,
            viewport: `${payload.viewportW}x${payload.viewportH}`,
            visitor_timezone: payload.timezone,
        });

        const visitId = result?.visitId;
        if (typeof visitId !== "number") return;

        // Re-sent whenever the page is hidden so a returning reader's longer stay still lands;
        // the server keeps the largest value it has seen.
        let lastReportedAt = 0;
        const report = () => {
            const now = performance.now();
            if (now - lastReportedAt < 5000) return;
            lastReportedAt = now;
            sendDuration(visitId, startedAt);
        };

        // pagehide is the reliable one on mobile Safari; visibilitychange covers tab switches.
        window.addEventListener("pagehide", report);
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "hidden") report();
        });
    } catch {
        // Analytics must never break the page.
    }
}
