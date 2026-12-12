import { describe, it, expect } from "vitest";
import { parseUserAgent } from "../../api/_ua";

describe("parseUserAgent", () => {
  it("reads an Android phone", () => {
    const parsed = parseUserAgent(
      "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    );
    expect(parsed.browser).toBe("Chrome");
    expect(parsed.os).toBe("Android 14");
    expect(parsed.deviceType).toBe("mobile");
    expect(parsed.deviceModel).toBe("SM-S918B");
    expect(parsed.isBot).toBe(false);
  });

  it("reads an iPhone", () => {
    const parsed = parseUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    );
    expect(parsed.browser).toBe("Safari");
    expect(parsed.os).toBe("iOS 17.4");
    expect(parsed.deviceType).toBe("mobile");
    expect(parsed.deviceModel).toBe("iPhone");
  });

  it("reads a Windows desktop", () => {
    const parsed = parseUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
    );
    expect(parsed.browser).toBe("Edge");
    expect(parsed.os).toBe("Windows 10/11");
    expect(parsed.deviceType).toBe("desktop");
  });

  it("flags crawlers", () => {
    expect(parseUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)").isBot).toBe(true);
    expect(parseUserAgent("WhatsApp/2.23").isBot).toBe(true);
  });

  it("survives an empty user agent", () => {
    expect(parseUserAgent("").deviceType).toBe("unknown");
  });
});
