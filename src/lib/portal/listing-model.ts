// The portal's view of a live property and its listings, plus the pure rules
// for filtering, sorting and wording them. No database access here, so it can
// be unit-tested and shared by server and client code.

import type { Provenance } from "@/components/ProvenancePill";

export type Deal = "lease" | "sale";

export const PROPERTY_TYPES = ["godown", "apartment", "house"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const TYPE_LABEL: Record<PropertyType, { one: string; many: string }> = {
  godown: { one: "Godown", many: "Godowns" },
  apartment: { one: "Apartment", many: "Apartments" },
  house: { one: "House", many: "Houses" },
};

export function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === "string" && (PROPERTY_TYPES as readonly string[]).includes(value);
}
export type SpecGroup = "structure" | "access" | "power" | "legal" | "location";

export const DEAL_LABEL: Record<Deal, string> = { lease: "To let", sale: "For sale" };

export const SPEC_GROUP_LABEL: Record<SpecGroup, string> = {
  structure: "Building",
  access: "Access and yard",
  power: "Power and services",
  legal: "Legal and licences",
  location: "Location",
};

export type Fact = {
  key: string;
  name: string;
  group: SpecGroup;
  /** Short name for the key numbers grid, when the catalogue marks it as a headline fact. */
  headlineLabel: string | null;
  display: string;
  value: number | boolean | null;
  label: Provenance;
  method: string | null;
  source: string | null;
  checkedOn: string | null;
  sortOrder: number;
};

export type Offer = {
  deal: Deal;
  price: number | null;
  currency: string;
  /** month, year or total (a sale price). */
  period: string | null;
  priceText: string;
  availableFrom: string | null;
  availabilityText: string;
  description: string | null;
};

export type Photo = { url: string; caption: string | null };

/** The short walkthrough video. It plays only when tapped, with the main photo as its cover. */
export type Walkthrough = { url: string };

export type PortalProperty = {
  slug: string;
  type: PropertyType;
  reference: string;
  name: string;
  areaLabel: string | null;
  near: string | null;
  /** The area's centre, rounded to about a kilometre. Never the exact spot. */
  areaPoint: { lat: number; lng: number } | null;
  siteVisitedOn: string | null;
  publishedAt: string | null;
  offers: Offer[];
  facts: Fact[];
  /** Main photo first, then the rest in the order LuxuryBoma set. */
  photos: Photo[];
  floorPlans: Photo[];
  video: Walkthrough | null;
  tourUrl: string | null;
  /** True only for the development sample, never for real data. */
  sample: boolean;
};

// ---------------------------------------------------------------------------
// Wording
// ---------------------------------------------------------------------------

const PERIOD_TEXT: Record<string, string> = { month: " / month", year: " / year", total: "" };

export function formatPrice(
  price: number | null,
  currency: string,
  period: string | null,
  onRequest: boolean,
): string {
  if (onRequest || price === null) return "Price on request";
  const amount = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(price);
  return `${currency} ${amount}${PERIOD_TEXT[period ?? "total"] ?? ""}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `today` is an ISO date (yyyy-mm-dd), passed in so the rule is testable. */
export function availabilityText(availableFrom: string | null, note: string | null, today: string): string {
  if (note && note.trim() !== "") return note.trim();
  if (!availableFrom || availableFrom <= today) return "Available now";
  const [year, month] = availableFrom.split("-");
  return `Available from ${MONTHS[Number(month) - 1]} ${year}`;
}

/** "19,913 sq ft" from square metres. Many Kenyan listings still quote square feet. */
export function squareFeet(squareMetres: number): string {
  return `${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(squareMetres * 10.7639)} sq ft`;
}

/**
 * Splits a fact's display text into its figure and unit, so the figure can be
 * set large: "1,850 m²" -> { figure: "1,850", unit: "m²" }. Null when the text
 * does not start with a number ("Not yet checked", "None").
 */
export function splitDisplay(display: string): { prefix?: string; figure: string; unit: string } | null {
  // "About 333 m²" (an indicative figure) keeps its "About", set small.
  const approx = /^(about|approx\.?|approximately|around)\s+(.*)$/i.exec(display.trim());
  const text = approx ? approx[2] : display.trim();
  const match = /^(\d[\d,.]*)\s*(.*)$/.exec(text);
  if (!match) return null;
  return approx ? { prefix: approx[1], figure: match[1], unit: match[2] } : { figure: match[1], unit: match[2] };
}

/** The fact set large on a card, then the three beside it, by property type. */
export const CARD_FACTS: Record<PropertyType, { big: string; small: { key: string; label: string }[] }> = {
  godown: {
    big: "floor_area",
    small: [
      { key: "clear_height", label: "clear height" },
      { key: "loading_doors", label: "loading doors" },
      { key: "power_supply", label: "power" },
    ],
  },
  apartment: {
    big: "bedrooms",
    small: [
      { key: "bathrooms", label: "bathrooms" },
      { key: "built_up_area", label: "size" },
      { key: "parking_spaces", label: "parking" },
    ],
  },
  house: {
    big: "bedrooms",
    small: [
      { key: "bathrooms", label: "bathrooms" },
      { key: "built_up_area", label: "size" },
      { key: "land_area", label: "land" },
    ],
  },
};

/** Facts the public sees: anything with a value. Unchecked or not-found facts are left out. */
export function visibleFacts(property: PortalProperty): Fact[] {
  return property.facts.filter((f) => f.label !== "not_yet_checked" && f.label !== "not_found" && f.display.trim() !== "");
}

/** "Godown", "Apartment", "House", for links and messages. */
export function typeWord(property: Pick<PortalProperty, "type">): string {
  return TYPE_LABEL[property.type].one.toLowerCase();
}

/** Headline facts in catalogue order, for cards and the key numbers grid. */
export function headlineFacts(property: PortalProperty): Fact[] {
  return visibleFacts(property).filter((f) => f.headlineLabel !== null).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function factByKey(property: PortalProperty, key: string): Fact | undefined {
  return property.facts.find((f) => f.key === key);
}

/** A fact the public may see, or undefined. */
export function shownFact(property: PortalProperty, key: string): Fact | undefined {
  return visibleFacts(property).find((f) => f.key === key);
}

/** The floor area in m² (a godown's warehouse floor, a home's built-up area), only when recorded. */
export function floorArea(property: PortalProperty): number | null {
  const fact = factByKey(property, property.type === "godown" ? "floor_area" : "built_up_area");
  return typeof fact?.value === "number" ? fact.value : null;
}

/**
 * A map point rounded to two decimal places (about 1.1 km at Nairobi's
 * latitude), so the public map shows an area and never the building.
 */
export function roundedPoint(lat: number | null, lng: number | null): { lat: number; lng: number } | null {
  if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}

/** A home's bedroom count, when recorded. */
export function bedrooms(property: PortalProperty): number | null {
  const fact = factByKey(property, "bedrooms");
  return typeof fact?.value === "number" ? fact.value : null;
}

/** The lowest asking price of an offer of this deal, or of any offer. */
export function lowestPrice(property: PortalProperty, deal?: Deal | null): number | null {
  const prices = property.offers
    .filter((o) => (!deal || o.deal === deal) && o.price !== null)
    .map((o) => o.price as number);
  return prices.length ? Math.min(...prices) : null;
}

// ---------------------------------------------------------------------------
// Search filters (read from the address bar on /properties)
// ---------------------------------------------------------------------------

export const SIZE_BANDS = [
  { key: "0-500", label: "Under 500 m²", min: null, max: 500 },
  { key: "500-1000", label: "500 to 1,000 m²", min: 500, max: 1000 },
  { key: "1000-2000", label: "1,000 to 2,000 m²", min: 1000, max: 2000 },
  { key: "2000-", label: "Over 2,000 m²", min: 2000, max: null },
] as const;

export const BEDROOM_CHOICES = [
  { key: "1", label: "1 bedroom", min: 1 },
  { key: "2", label: "2 bedrooms", min: 2 },
  { key: "3", label: "3 bedrooms", min: 3 },
  { key: "4", label: "4 or more", min: 4 },
] as const;

export const SORTS = [
  { key: "newest", label: "Newest first" },
  { key: "price-asc", label: "Lowest price first" },
  { key: "price-desc", label: "Highest price first" },
  { key: "size-desc", label: "Largest first" },
  { key: "size-asc", label: "Smallest first" },
] as const;

export type SortKey = (typeof SORTS)[number]["key"];

export type ListingFilters = {
  type: PropertyType | null;
  deal: Deal | null;
  /** Bedrooms at least this many (homes only). */
  beds: (typeof BEDROOM_CHOICES)[number]["key"] | null;
  size: (typeof SIZE_BANDS)[number]["key"] | null;
  location: string | null;
  /** The buyer's industry: each result then shows its fit. It never hides a result. */
  use: string | null;
  sort: SortKey;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.trim() !== "" ? v.trim() : null;
}

/** Unknown or malformed values are dropped, never trusted. */
export function parseFilters(params: SearchParams): ListingFilters {
  const deal = first(params.deal);
  const size = first(params.size);
  const sort = first(params.sort);
  const use = first(params.use);
  const type = first(params.type);
  const beds = first(params.beds);
  return {
    type: isPropertyType(type) ? type : null,
    beds: BEDROOM_CHOICES.find((b) => b.key === beds)?.key ?? null,
    deal: deal === "lease" || deal === "sale" ? deal : null,
    size: SIZE_BANDS.find((b) => b.key === size)?.key ?? null,
    location: first(params.location)?.slice(0, 80) ?? null,
    use: use && /^[a-z0-9_]{1,40}$/.test(use) ? use : null,
    sort: SORTS.find((s) => s.key === sort)?.key ?? "newest",
  };
}

export function hasActiveFilters(filters: ListingFilters): boolean {
  return (
    filters.type !== null ||
    filters.deal !== null ||
    filters.beds !== null ||
    filters.size !== null ||
    filters.location !== null
  );
}

/** The address for a set of filters; defaults are left out to keep links short. */
export function filtersToQuery(filters: ListingFilters): string {
  const query = new URLSearchParams();
  if (filters.type) query.set("type", filters.type);
  if (filters.deal) query.set("deal", filters.deal);
  if (filters.beds) query.set("beds", filters.beds);
  if (filters.size) query.set("size", filters.size);
  if (filters.location) query.set("location", filters.location);
  if (filters.use) query.set("use", filters.use);
  if (filters.sort !== "newest") query.set("sort", filters.sort);
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function applyFilters(properties: PortalProperty[], filters: ListingFilters): PortalProperty[] {
  const band = SIZE_BANDS.find((b) => b.key === filters.size);

  const minBeds = BEDROOM_CHOICES.find((b) => b.key === filters.beds)?.min ?? null;

  const matches = properties.filter((p) => {
    if (filters.type && p.type !== filters.type) return false;
    if (minBeds !== null && (p.type === "godown" || (bedrooms(p) ?? -1) < minBeds)) return false;
    if (filters.deal && !p.offers.some((o) => o.deal === filters.deal)) return false;
    if (filters.location && p.areaLabel !== filters.location) return false;
    if (band) {
      // A property with no recorded floor area cannot be shown to fit a size band.
      const area = floorArea(p);
      if (area === null) return false;
      if (band.min !== null && area < band.min) return false;
      if (band.max !== null && area >= band.max) return false;
    }
    return true;
  });

  const bySize = (a: PortalProperty, b: PortalProperty) => (floorArea(a) ?? -1) - (floorArea(b) ?? -1);
  const byNewest = (a: PortalProperty, b: PortalProperty) =>
    (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");

  // A property with its price on request goes last either way.
  const price = (p: PortalProperty) => lowestPrice(p, filters.deal);
  const byPrice = (dir: 1 | -1) => (a: PortalProperty, b: PortalProperty) => {
    const pa = price(a);
    const pb = price(b);
    if (pa === null || pb === null) return (pa === null ? 1 : 0) - (pb === null ? 1 : 0) || byNewest(a, b);
    return (pa - pb) * dir || byNewest(a, b);
  };

  if (filters.sort === "price-asc") return matches.toSorted(byPrice(1));
  if (filters.sort === "price-desc") return matches.toSorted(byPrice(-1));
  if (filters.sort === "size-asc") return matches.toSorted((a, b) => bySize(a, b) || byNewest(a, b));
  if (filters.sort === "size-desc") return matches.toSorted((a, b) => bySize(b, a) || byNewest(a, b));
  return matches.toSorted(byNewest);
}

/** Distinct area labels, for the location filter. */
export function locations(properties: PortalProperty[]): string[] {
  return [...new Set(properties.map((p) => p.areaLabel).filter((a): a is string => !!a))].sort();
}

export function whatsappLink(
  number: string,
  siteName: string,
  property?: Pick<PortalProperty, "name" | "reference">,
  text?: string,
): string {
  const message =
    text ??
    (property
      ? `Hello ${siteName}, I'm interested in ${property.name} (ref ${property.reference}).`
      : `Hello ${siteName}, I'm looking for a property.`);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
