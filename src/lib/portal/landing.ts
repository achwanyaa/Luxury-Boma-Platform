// The search pages: one address per kind of property and deal, and per area
// that has listings, for example /godowns-to-let and /godowns-to-let/ruiru.
// They match what people type into a search engine. Pure rules only; proxy.ts
// uses them too, so nothing here may read the database.

import { PROPERTY_TYPES, type Deal, type ListingFilters, type PortalProperty, type PropertyType } from "./listing-model";

const TYPE_SLUG: Record<PropertyType, string> = { godown: "godowns", apartment: "apartments", house: "houses" };
const DEAL_SLUG: Record<Deal, string> = { lease: "to-let", sale: "for-sale" };
const DEALS: Deal[] = ["lease", "sale"];

export type LandingSearch = { type: PropertyType; deal: Deal };
export type Landing = LandingSearch & { area: string | null; count: number };

export function areaSlug(area: string): string {
  return area
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const searchSlug = ({ type, deal }: LandingSearch) => `${TYPE_SLUG[type]}-${DEAL_SLUG[deal]}`;

/** "godowns-to-let" -> { type: "godown", deal: "lease" }. Null for anything else. */
export function parseSearch(slug: string): LandingSearch | null {
  for (const type of PROPERTY_TYPES) {
    for (const deal of DEALS) if (searchSlug({ type, deal }) === slug) return { type, deal };
  }
  return null;
}

export function landingPath({ type, deal, area }: LandingSearch & { area?: string | null }): string {
  return `/${searchSlug({ type, deal })}${area ? `/${areaSlug(area)}` : ""}`;
}

/** The folder that serves a search page's address, or null when the address is not one. */
export function landingRewrite(pathname: string): string | null {
  const [, search, area, ...rest] = pathname.split("/");
  if (!search || rest.length > 0 || !parseSearch(search)) return null;
  if (area !== undefined && !/^[a-z0-9-]+$/.test(area)) return null;
  return `/browse${pathname}`;
}

/** Every search page that has at least one listing: the wide ones first, then their areas. */
export function landingPages(listings: PortalProperty[]): Landing[] {
  const pages: Landing[] = [];
  for (const type of PROPERTY_TYPES) {
    for (const deal of DEALS) {
      const matches = listings.filter((p) => p.type === type && p.offers.some((o) => o.deal === deal));
      if (matches.length === 0) continue;
      pages.push({ type, deal, area: null, count: matches.length });
      const areas = [...new Set(matches.map((p) => p.areaLabel).filter((a): a is string => !!a && areaSlug(a) !== ""))].sort();
      for (const area of areas) {
        pages.push({ type, deal, area, count: matches.filter((p) => p.areaLabel === area).length });
      }
    }
  }
  return pages;
}

/**
 * The address search engines should keep for a filtered list. A plain type,
 * deal and area search has its own page; every other mix of filters is a view
 * of the full list.
 */
export function canonicalForFilters(filters: ListingFilters, listings: PortalProperty[]): string {
  const { type, deal, location } = filters;
  if (!type || !deal || filters.beds || filters.size) return "/properties";
  const page = landingPages(listings).find((l) => l.type === type && l.deal === deal && l.area === location);
  return page ? landingPath(page) : "/properties";
}
