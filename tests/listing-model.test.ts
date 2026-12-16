import { describe, expect, it } from "vitest";
import {
  applyFilters,
  availabilityText,
  filtersToQuery,
  formatPrice,
  hasActiveFilters,
  parseFilters,
  splitDisplay,
  roundedPoint,
  visibleFacts,
  whatsappLink,
} from "../src/lib/portal/listing-model";
import { SAMPLE_PROPERTIES } from "../src/lib/portal/sample";

const slugs = (list: { slug: string }[]) => list.map((p) => p.slug);

describe("listing wording", () => {
  it("splits a fact into a large figure and its unit", () => {
    expect(splitDisplay("1,850 m²")).toEqual({ figure: "1,850", unit: "m²" });
    expect(splitDisplay("9.5 m")).toEqual({ figure: "9.5", unit: "m" });
    expect(splitDisplay("2 doors")).toEqual({ figure: "2", unit: "doors" });
    expect(splitDisplay("200")).toEqual({ figure: "200", unit: "" });
    expect(splitDisplay("Not yet checked")).toBeNull();
    expect(splitDisplay("None")).toBeNull();
    expect(splitDisplay("About 333 m²")).toEqual({ prefix: "About", figure: "333", unit: "m²" });
  });

  it("formats prices, and never shows a number when the price is on request", () => {
    expect(formatPrice(650000, "KES", "month", false)).toBe("KES 650,000 / month");
    expect(formatPrice(68000000, "KES", "total", false)).toBe("KES 68,000,000");
    expect(formatPrice(1200000, "KES", "year", false)).toBe("KES 1,200,000 / year");
    expect(formatPrice(650000, "KES", "month", true)).toBe("Price on request");
    expect(formatPrice(null, "KES", "month", false)).toBe("Price on request");
  });

  it("words availability from the date, unless the listing has its own note", () => {
    expect(availabilityText(null, null, "2026-11-25")).toBe("Available now");
    expect(availabilityText("2026-11-01", null, "2026-11-25")).toBe("Available now");
    expect(availabilityText("2027-01-01", null, "2026-11-25")).toBe("Available from Jan 2027");
    expect(availabilityText("2027-01-01", "  Ready after fit-out ", "2026-11-25")).toBe("Ready after fit-out");
  });

  it("builds a WhatsApp link with the property named", () => {
    const link = whatsappLink("254725073496", "Realogic", { name: "Godown A1", reference: "A1" });
    expect(link.startsWith("https://wa.me/254725073496?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1])).toBe("Hello Realogic, I'm interested in Godown A1 (ref A1).");
  });
});

describe("listing filters", () => {
  it("drops unknown values from the address bar", () => {
    expect(parseFilters({ deal: "rent", size: "huge", sort: "price", location: "", type: "office", beds: "9" })).toEqual({
      type: null,
      beds: null,
      deal: null,
      size: null,
      location: null,
      use: null,
      sort: "newest",
    });
    expect(parseFilters({ deal: ["sale", "lease"], size: "500-1000", sort: "size-asc", location: "Athi River" })).toEqual({
      type: null,
      beds: null,
      deal: "sale",
      size: "500-1000",
      location: "Athi River",
      use: null,
      sort: "size-asc",
    });
    expect(parseFilters({ use: "fmcg" }).use).toBe("fmcg");
    expect(parseFilters({ use: "FMCG; drop" }).use).toBeNull();
  });

  it("round-trips filters through the address, leaving defaults out", () => {
    expect(filtersToQuery(parseFilters({}))).toBe("");
    const filters = parseFilters({ deal: "lease", size: "2000-", sort: "size-desc" });
    expect(filtersToQuery(filters)).toBe("?deal=lease&size=2000-&sort=size-desc");
    expect(hasActiveFilters(parseFilters({ sort: "size-asc" }))).toBe(false);
    expect(hasActiveFilters(filters)).toBe(true);
    // Choosing an industry adds each result's fit; it does not narrow the list.
    expect(filtersToQuery(parseFilters({ use: "fmcg", deal: "sale" }))).toBe("?deal=sale&use=fmcg");
    expect(hasActiveFilters(parseFilters({ use: "fmcg" }))).toBe(false);
  });

  const godowns = SAMPLE_PROPERTIES.filter((p) => p.type === "godown");

  it("filters by deal, size band and location", () => {
    const all = godowns;
    expect(slugs(applyFilters(all, parseFilters({ deal: "sale" })))).toEqual(["godown-b1", "godown-a2"]);
    expect(slugs(applyFilters(all, parseFilters({ deal: "lease" })))).toEqual(["godown-a2", "godown-a1"]);
    expect(slugs(applyFilters(all, parseFilters({ size: "500-1000" })))).toEqual(["godown-a2"]);
    expect(slugs(applyFilters(all, parseFilters({ size: "2000-" })))).toEqual(["godown-b1"]);
    expect(slugs(applyFilters(all, parseFilters({ location: "Athi River, Machakos" })))).toEqual(["godown-b1"]);
  });

  it("leaves out a property with no recorded floor area when a size band is chosen", () => {
    const noArea = { ...SAMPLE_PROPERTIES[0], slug: "no-area", facts: [] };
    expect(slugs(applyFilters([noArea], parseFilters({})))).toEqual(["no-area"]);
    expect(slugs(applyFilters([noArea], parseFilters({ size: "0-500" })))).toEqual([]);
  });

  it("sorts by newest or by size", () => {
    const all = godowns;
    expect(slugs(applyFilters(all, parseFilters({})))).toEqual(["godown-b1", "godown-a2", "godown-a1"]);
    expect(slugs(applyFilters(all, parseFilters({ sort: "size-asc" })))).toEqual(["godown-a2", "godown-a1", "godown-b1"]);
    expect(slugs(applyFilters(all, parseFilters({ sort: "size-desc" })))).toEqual(["godown-b1", "godown-a1", "godown-a2"]);
  });

  it("filters by property type and bedrooms, and a bedroom choice leaves out godowns", () => {
    const all = SAMPLE_PROPERTIES;
    expect(slugs(applyFilters(all, parseFilters({ type: "godown" })))).toEqual(["godown-b1", "godown-a2", "godown-a1"]);
    expect(slugs(applyFilters(all, parseFilters({ type: "apartment" })))).toEqual(["apartment-k3"]);
    expect(slugs(applyFilters(all, parseFilters({ beds: "3" })))).toEqual(["house-r7"]);
    expect(slugs(applyFilters(all, parseFilters({ beds: "2" })))).toEqual(["house-r7", "apartment-k3"]);
    expect(filtersToQuery(parseFilters({ type: "house", beds: "4", deal: "sale" }))).toBe("?type=house&deal=sale&beds=4");
    expect(hasActiveFilters(parseFilters({ type: "house" }))).toBe(true);
  });

  it("sorts by price, for the chosen deal, with price on request last", () => {
    const all = SAMPLE_PROPERTIES;
    expect(slugs(applyFilters(all, parseFilters({ deal: "sale", sort: "price-asc" })))).toEqual([
      "apartment-k3",
      "house-r7",
      "godown-a2",
      "godown-b1",
    ]);
    expect(slugs(applyFilters(all, parseFilters({ deal: "lease", sort: "price-desc" })))).toEqual([
      "godown-a2",
      "apartment-k3",
      "godown-a1",
    ]);
  });

  it("shows only facts that have a value", () => {
    const a1 = SAMPLE_PROPERTIES.find((p) => p.slug === "godown-a1")!;
    const shown = visibleFacts(a1).map((f) => f.key);
    expect(shown).not.toContain("mezzanine_load"); // not yet checked
    expect(shown).not.toContain("nema_licence"); // no record found
    expect(shown).toContain("floor_area");
  });

  it("rounds a map point to an area, and drops missing or impossible ones", () => {
    expect(roundedPoint(-1.14567, 36.96123)).toEqual({ lat: -1.15, lng: 36.96 });
    expect(roundedPoint(null, 36.9)).toBeNull();
    expect(roundedPoint(0, 0)).toBeNull();
    expect(roundedPoint(-91, 36.9)).toBeNull();
  });
});
