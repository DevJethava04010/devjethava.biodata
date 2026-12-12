export type ParsedUa = {
    browser: string | null;
    browserVersion: string | null;
    os: string | null;
    deviceType: string;
    deviceModel: string | null;
    isBot: boolean;
};

const BOT_PATTERN =
    /bot|crawler|spider|crawling|slurp|facebookexternalhit|whatsapp|telegram|preview|monitor|headless|lighthouse|pingdom|curl|wget|python-requests|axios|postman|vercel-screenshot|google-inspectiontool/i;

const BROWSERS: Array<[string, RegExp]> = [
    ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ["Opera", /(?:OPR|Opera)\/([\d.]+)/],
    ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["Brave", /Brave\/([\d.]+)/],
    ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
];

const OSES: Array<[string, RegExp]> = [
    ["Android", /Android ([\d.]+)/],
    ["iOS", /(?:iPhone )?OS ([\d_]+) like Mac OS X/],
    ["Windows", /Windows NT ([\d.]+)/],
    ["macOS", /Mac OS X ([\d_.]+)/],
    ["Chrome OS", /CrOS \S+ ([\d.]+)/],
    ["Linux", /Linux/],
];

const WINDOWS_NAMES: Record<string, string> = {
    "10.0": "10/11",
    "6.3": "8.1",
    "6.2": "8",
    "6.1": "7",
};

/** Minimal user-agent parser — enough for grouping visits, no extra dependency. */
export function parseUserAgent(ua: string): ParsedUa {
    if (!ua) {
        return { browser: null, browserVersion: null, os: null, deviceType: "unknown", deviceModel: null, isBot: false };
    }

    let browser: string | null = null;
    let browserVersion: string | null = null;
    for (const [name, pattern] of BROWSERS) {
        const match = ua.match(pattern);
        if (match) {
            browser = name;
            browserVersion = match[1] ?? null;
            break;
        }
    }

    let os: string | null = null;
    for (const [name, pattern] of OSES) {
        const match = ua.match(pattern);
        if (match) {
            const version = (match[1] ?? "").replace(/_/g, ".");
            if (name === "Windows") os = `Windows ${WINDOWS_NAMES[version] ?? version}`;
            else os = version ? `${name} ${version}` : name;
            break;
        }
    }

    const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua);
    const isMobile = /Mobi|iPhone|iPod|Android|Windows Phone|IEMobile/i.test(ua);
    const deviceType = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

    // Android puts the marketing model name right before "Build/" or the closing paren.
    const androidModel = ua.match(/Android [\d.]+;\s*(?:[a-z]{2}(?:-[a-zA-Z]{2})?;\s*)?([^;)]+?)(?:\s+Build\/|\)|;)/);
    const deviceModel = /iPhone/.test(ua)
        ? "iPhone"
        : /iPad/.test(ua)
          ? "iPad"
          : androidModel
            ? androidModel[1].trim()
            : null;

    return { browser, browserVersion, os, deviceType, deviceModel, isBot: BOT_PATTERN.test(ua) };
}
