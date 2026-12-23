import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { areaSlug, canonicalForFilters, landingPages, landingPath, landingRewrite, parseSearch } from "../src/lib/portal/landing";
import { parseFilters, type PortalProperty } from "../src/lib/portal/listing-model";
import { canResize, optimisedPhotoUrl } from "../src/lib/portal/photo";
import { SAMPLE_PROPERTIES } from "../src/lib/portal/sample";
import {
  breadcrumbJsonLd,
  landingIntro,
  landingTitle,
  photoAlt,
  propertyCrumbs,
  propertyDescription,
  propertyJsonLd,
  propertySummary,
  propertyTitle,
  sharePicture,
  sizeInSquareFeet,
} from "../src/lib/portal/seo";
import { getSite, movedTo, siteForHost, SITES } from "../src/lib/sites";

const site = getSite("realogic")!;
const base = SAMPLE_PROPERTIES.find((p) => p.type === "godown")!;
const fact = (key: string, display: string, value: number): PortalProperty["facts"][number] => ({
  key,
  name: key,
  group: "structure",
  headlineLabel: key,
  display,
  value,
  label: "indicative",
  sortOrder: 1,
});
const offer = (deal: "lease" | "sale", price: number | null = null): PortalProperty["offers"][number] => ({
  deal,
  price,
  currency: "KES",
  period: deal === "lease" ? "month" : "total",
  priceText: price === null ? "Price on request" : `KES ${price}`,
  availableFrom: null,
  availabilityText: "Available now",
  description: null,
});
const godown: PortalProperty = {
  ...base,
  slug: "rafiki-a7",
  name: "Rafiki Park, Godown A7",
  areaLabel: "Ruiru",
  near: null,
  offers: [offer("lease")],
  facts: [fact("floor_area", "About 333 m²", 333)],
  photos: [],
  tourUrl: null,
  sample: false,
};
const flat: PortalProperty = {
  ...godown,
  slug: "kirichwa",
  type: "apartment",
  name: "Kirichwa Place 3 Bedroom",
  areaLabel: "Kilimani",
  offers: [offer("sale", 21000000)],
  facts: [fact("bedrooms", "3 bedrooms", 3), fact("bathrooms", "4 bathrooms", 4)],
};
const listings = [godown, flat];

describe("the main address", () => {
  it("sends the old Vercel address on, and nothing else", () => {
    expect(movedTo("realogic-mu.vercel.app")).toBe("https://www.realogic.co.ke");
    for (const host of ["www.realogic.co.ke", "realogic.co.ke", "realogic.localhost:3000", "localhost:3000", "realogic-abc-achwanyaas-projects.vercel.app", null]) {
      expect(movedTo(host)).toBeNull();
    }
  });

  it("knows which portal a host is for", () => {
    expect(siteForHost("www.realogic.co.ke")?.slug).toBe("realogic");
    expect(siteForHost("console.luxuryboma.com")).toBeUndefined();
    expect(siteForHost("luxuryboma.com")).toBeUndefined();
  });

  it("is one of each portal's own domains, never a former one", () => {
    for (const s of Object.values(SITES)) {
      expect(s.domains).toContain(new URL(s.url).host);
      expect(s.formerDomains.filter((d) => s.domains.includes(d))).toEqual([]);
      expect(existsSync(`public${sharePicture(s)}`)).toBe(true);
    }
  });
});

describe("search pages", () => {
  it("reads and writes their addresses", () => {
    expect(parseSearch("godowns-to-let")).toEqual({ type: "godown", deal: "lease" });
    expect(parseSearch("houses-for-sale")).toEqual({ type: "house", deal: "sale" });
    expect(parseSearch("offices-to-let")).toBeNull();
    expect(landingPath({ type: "apartment", deal: "sale", area: "Kilimani, Nairobi" })).toBe("/apartments-for-sale/kilimani-nairobi");
    expect(areaSlug("Murang’a Road")).toBe("murang-a-road");
  });

  it("rewrites only its own addresses, so an unknown one is still a 404", () => {
    expect(landingRewrite("/godowns-to-let")).toBe("/browse/godowns-to-let");
    expect(landingRewrite("/godowns-to-let/ruiru")).toBe("/browse/godowns-to-let/ruiru");
    for (const path of ["/", "/properties", "/nope", "/godowns-to-let/ruiru/more", "/godowns-to-let/", "/godowns-to-let/%2e%2e", "/browse/godowns-to-let"]) {
      expect(landingRewrite(path)).toBeNull();
    }
  });

  it("exist only where something is listed", () => {
    expect(landingPages(listings).map(landingPath)).toEqual([
      "/godowns-to-let",
      "/godowns-to-let/ruiru",
      "/apartments-for-sale",
      "/apartments-for-sale/kilimani",
    ]);
    expect(landingPages([])).toEqual([]);
  });

  it("are the address search engines keep for a plain search, and no other filter gets one", () => {
    const canonical = (params: Record<string, string>) => canonicalForFilters(parseFilters(params), listings);
    expect(canonical({ type: "godown", deal: "lease" })).toBe("/godowns-to-let");
    expect(canonical({ type: "godown", deal: "lease", location: "Ruiru", sort: "price-asc" })).toBe("/godowns-to-let/ruiru");
    expect(canonical({ type: "godown" })).toBe("/properties");
    expect(canonical({ type: "house", deal: "sale" })).toBe("/properties");
    expect(canonical({ type: "apartment", deal: "sale", beds: "3" })).toBe("/properties");
    expect(canonical({})).toBe("/properties");
  });

  it("say what is there, in the words people search with", () => {
    const ruiru = { type: "godown", deal: "lease", area: "Ruiru" } as const;
    expect(landingTitle(ruiru)).toBe("Godowns to let in Ruiru | Warehouses for rent");
    expect(landingIntro(ruiru, [godown], site)).toBe(
      "Realogic Properties has 1 godown (warehouse) to let in Ruiru, about 3,580 sq ft. You deal with us directly, from the first message to the keys.",
    );
    expect(landingIntro(ruiru, [], site)).toContain("no godowns to let listed right now");
  });
});

describe("property wording", () => {
  it("leads with the search words, then the name", () => {
    expect(propertyTitle(godown)).toBe("Godown to let in Ruiru, about 3,580 sq ft · Rafiki Park, Godown A7");
    expect(propertySummary(flat)).toBe("3-bedroom apartment for sale in Kilimani");
    expect(propertySummary({ ...godown, offers: [offer("lease"), offer("sale")], facts: [], areaLabel: null })).toBe("Godown to let or for sale");
  });

  it("keeps an approximate size approximate, and gives an exact one exactly", () => {
    expect(sizeInSquareFeet(godown)).toBe("about 3,580 sq ft");
    expect(sizeInSquareFeet({ ...godown, facts: [fact("floor_area", "1,850 m²", 1850)] })).toBe("19,913 sq ft");
    expect(sizeInSquareFeet({ ...godown, facts: [] })).toBeNull();
  });

  it("gives a price only when there is one", () => {
    expect(propertyDescription(flat, site)).toBe(
      "3-bedroom apartment for sale in Kilimani · KES 21000000 · 4 bathrooms. Ask Realogic Properties on WhatsApp.",
    );
    expect(propertyDescription(godown, site)).not.toMatch(/KES|request/);
    expect(JSON.stringify(propertyJsonLd(godown, site))).not.toContain("price");
    expect(JSON.stringify(propertyJsonLd(flat, site))).toContain('"price":21000000');
  });

  it("never puts the exact place in structured data", () => {
    const text = JSON.stringify(propertyJsonLd({ ...godown, areaPoint: { lat: -1.15, lng: 36.96 } }, site));
    expect(text).not.toMatch(/geo|latitude|streetAddress|36\.96/);
  });

  it("describes a photo by its caption and property", () => {
    expect(photoAlt("Godown A7", "Main floor", 1)).toBe("Main floor, Godown A7");
    expect(photoAlt("Godown A7", null, 4)).toBe("Godown A7, photo 4");
  });

  it("places a property under its search and area", () => {
    const crumbs = propertyCrumbs(godown);
    expect(crumbs.map((c) => c.path)).toEqual(["/godowns-to-let", "/godowns-to-let/ruiru", "/properties/rafiki-a7"]);
    expect(breadcrumbJsonLd(site, crumbs)).toMatchObject({ itemListElement: [{ position: 1 }, { position: 2 }, { position: 3, item: "https://www.realogic.co.ke/properties/rafiki-a7" }] });
  });
});

describe("resized photos", () => {
  const supabase = "https://ref.supabase.co";
  const ours = `${supabase}/storage/v1/object/public/property-media/a/b.jpg`;
  it("covers our own bucket only", () => {
    expect(canResize(ours, supabase)).toBe(true);
    expect(canResize("https://other.supabase.co/storage/v1/object/public/property-media/a.jpg", supabase)).toBe(false);
    expect(canResize(`${supabase}/storage/v1/object/sign/property-documents/a.jpg`, supabase)).toBe(false);
    expect(canResize("data:image/svg+xml,x", supabase)).toBe(false);
    expect(optimisedPhotoUrl(ours, 1200, supabase)).toBe(`/_next/image?url=${encodeURIComponent(ours)}&w=1200&q=75`);
  });
});
