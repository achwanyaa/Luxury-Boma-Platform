import { describe, expect, it } from "vitest";
import { deviceFrom, durationText, isBot, readPayload, slugFromPath, sourceFrom, summarise, type ViewRow } from "../src/lib/portal/analytics-model";

const PHONE = "Mozilla/5.0 (Linux; Android 14; SM-A146P) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
const KEY = "1b4e28ba-2fa1-41d2-883f-0016d3cca427";

describe("visit counting: who and from where", () => {
  it("tells phones, tablets and computers apart, and skips robots and link previews", () => {
    expect(deviceFrom(PHONE)).toBe("phone");
    expect(deviceFrom(IPAD)).toBe("tablet");
    expect(deviceFrom(MAC)).toBe("desktop");
    expect(isBot("WhatsApp/2.23.20.0")).toBe(true);
    expect(isBot("facebookexternalhit/1.1")).toBe(true);
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot(PHONE)).toBe(false);
  });

  it("names the source from the referring site or a utm tag", () => {
    expect(sourceFrom("www.google.com", null, "realogic-mu.vercel.app")).toBe("google");
    expect(sourceFrom("l.facebook.com", null, "x")).toBe("facebook");
    expect(sourceFrom(null, "whatsapp", "x")).toBe("whatsapp");
    expect(sourceFrom("t.co", null, "x")).toBe("x");
    expect(sourceFrom("www.buyrentkenya.com", null, "x")).toBe("other_site");
    expect(sourceFrom("realogic-mu.vercel.app", null, "realogic-mu.vercel.app")).toBe("direct");
    expect(sourceFrom(null, null, "x")).toBe("direct");
  });
});

describe("visit counting: what the browser may send", () => {
  it("accepts a view and a tap, without query strings", () => {
    expect(readPayload({ k: "view", p: "/properties/a7?ref=x", r: "google.com", v: KEY, w: KEY })).toEqual({
      kind: "view", path: "/properties/a7", referrerHost: "google.com", utmSource: null, visitKey: KEY, viewKey: KEY, seconds: null,
    });
    expect(readPayload({ k: "whatsapp", p: "/" })?.kind).toBe("whatsapp");
  });

  it("turns a leave into time on page, capped at two hours", () => {
    expect(readPayload({ k: "leave", p: "/", w: KEY, s: 99999 })?.seconds).toBe(7200);
    expect(readPayload({ k: "leave", p: "/", s: 20 })).toBeNull();
  });

  it("refuses anything else", () => {
    for (const bad of [null, "x", {}, { k: "hack", p: "/" }, { k: "view", p: "http://evil" }, { k: "view", p: "/<script>" }]) {
      expect(readPayload(bad)).toBeNull();
    }
    expect(readPayload({ k: "view", p: "/", v: "not-a-uuid", r: "bad host!" })).toEqual(
      expect.objectContaining({ visitKey: null, referrerHost: null }),
    );
  });

  it("finds the listing a page is about", () => {
    expect(slugFromPath("/properties/rafiki-a7")).toBe("rafiki-a7");
    expect(slugFromPath("/properties/rafiki-a7/fit")).toBe("rafiki-a7");
    expect(slugFromPath("/properties")).toBeNull();
    expect(slugFromPath("/")).toBeNull();
  });
});

describe("console summary", () => {
  const row = (r: Partial<ViewRow>): ViewRow => ({
    kind: "view", path: "/", source: "direct", country: "KE", device: "phone", visit_key: "a", seconds: null, property_id: null,
    created_at: "2026-12-17T07:00:00Z", ...r,
  });

  it("counts visits, contact taps and listings, and dates by Nairobi day", () => {
    const rows = [
      row({ visit_key: "a", source: "whatsapp", seconds: 40, property_id: "p1", path: "/properties/x" }),
      row({ visit_key: "a", kind: "whatsapp", property_id: "p1", path: "/properties/x" }),
      row({ visit_key: "a", path: "/", seconds: 10, created_at: "2026-12-17T07:05:00Z" }),
      row({ visit_key: "b", source: "google", country: "AE", device: "desktop", seconds: 100, property_id: "p1", created_at: "2026-12-16T22:30:00Z" }),
    ];
    const s = summarise(rows, ["2026-12-16", "2026-12-17"]);
    expect(s.visits).toBe(2);
    expect(s.pageViews).toBe(3);
    expect(s.contacts).toBe(1);
    expect(s.contactRate).toBe(0.5);
    expect(s.medianSeconds).toBe(40);
    // 22:30 UTC on the 16th is already the 17th in Nairobi.
    expect(s.byDay).toEqual([{ key: "2026-12-16", count: 0 }, { key: "2026-12-17", count: 3 }]);
    expect(s.sources).toEqual([{ key: "google", count: 1 }, { key: "whatsapp", count: 1 }]);
    expect(s.listings).toEqual([{ propertyId: "p1", views: 2, contacts: 1, whatsapp: 1, calls: 0, medianSeconds: 70 }]);
  });

  it("writes durations plainly", () => {
    expect(durationText(45)).toBe("45 s");
    expect(durationText(125)).toBe("2 min 05 s");
    expect(durationText(null)).toBe("—");
  });
});

