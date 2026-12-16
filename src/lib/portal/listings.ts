import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Provenance } from "@/components/ProvenancePill";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import {
  availabilityText,
  formatPrice,
  isPropertyType,
  roundedPoint,
  type Fact,
  type PortalProperty,
  type SpecGroup,
} from "./listing-model";
import { MEDIA_BUCKET } from "@/lib/console/media-rules";
import type { Industry } from "./fit";
import { SAMPLE_INDUSTRIES, SAMPLE_PROPERTIES } from "./sample";

// Public reads for a client's portal. They run as `anon`, so row-level
// security decides what is visible: live properties, their facts and media,
// and active listings only. Results are cached for a few minutes and tagged
// so the console can refresh them when it publishes (revalidateTag).

export const listingsTag = (siteSlug: string) => `portal-listings:${siteSlug}`;

/**
 * Development only: PORTAL_SAMPLE_LISTINGS=1 in .env shows clearly marked
 * sample godowns when the database has none, so the design can be checked.
 * Production builds never show them.
 */
function sampleListingsEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.PORTAL_SAMPLE_LISTINGS === "1";
}

const PROPERTY_SELECT = `
  id, slug, reference, name, property_type, area_label, near, area_lat, area_lng, site_visited_on, published_at,
  listings ( deal, price, currency, price_period, price_on_request, available_from, availability_note, description, status ),
  spec_values ( spec_key, space_id, display_value, value_number, value_boolean, label, method, source, checked_on ),
  media ( kind, url, file_path, caption, is_main, sort_order )
`;

async function loadProperties(siteSlug: string): Promise<PortalProperty[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient();

  const { data: clients, error: clientError } = await supabase.rpc("get_site_client", { p_slug: siteSlug });
  if (clientError) throw new Error(`Could not read the site: ${clientError.message}`);
  const client = clients?.[0];
  if (!client) return [];

  const [{ data: rows, error }, { data: definitions, error: defError }] = await Promise.all([
    supabase.from("properties").select(PROPERTY_SELECT).eq("client_id", client.id).eq("status", "live"),
    supabase
      .from("spec_definitions")
      .select("key, name, spec_group, headline_label, in_headline, sort_order"),
  ]);
  if (error) throw new Error(`Could not read the listings: ${error.message}`);
  if (defError) throw new Error(`Could not read the spec catalogue: ${defError.message}`);

  // Files in the public media bucket; links (the 3D tour, older photos) as they are.
  const mediaUrl = (m: { url: string | null; file_path: string | null }) =>
    m.file_path ? supabase.storage.from(MEDIA_BUCKET).getPublicUrl(m.file_path).data.publicUrl : m.url;

  const catalogue = new Map((definitions ?? []).map((d) => [d.key, d]));
  const today = new Date().toISOString().slice(0, 10);

  return (rows ?? [])
    .map((row): PortalProperty => {
      const offers = row.listings
        .filter((l) => l.status === "active")
        .map((l) => ({
          deal: l.deal,
          price: l.price_on_request ? null : l.price,
          currency: l.currency,
          period: l.price_period,
          priceText: formatPrice(l.price, l.currency, l.price_period, l.price_on_request),
          availableFrom: l.available_from,
          availabilityText: availabilityText(l.available_from, l.availability_note, today),
          description: l.description,
        }))
        .sort((a, b) => a.deal.localeCompare(b.deal));

      // Whole-property facts that have a value. A fact not yet entered, or
      // recorded as not found, is simply left out: the page shows what we know.
      const facts = row.spec_values
        .filter(
          (v) =>
            v.space_id === null &&
            catalogue.has(v.spec_key) &&
            v.label !== "not_yet_checked" &&
            v.label !== "not_found" &&
            (v.display_value ?? "").trim() !== "",
        )
        .map((v): Fact => {
          const def = catalogue.get(v.spec_key)!;
          return {
            key: v.spec_key,
            name: def.name,
            group: def.spec_group as SpecGroup,
            headlineLabel: def.in_headline ? (def.headline_label ?? def.name) : null,
            display: v.display_value!.trim(),
            value: v.value_number ?? v.value_boolean ?? null,
            label: v.label as Provenance,
            method: v.method,
            source: v.source,
            checkedOn: v.checked_on,
            sortOrder: def.sort_order,
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const media = row.media.toSorted((a, b) => Number(b.is_main) - Number(a.is_main) || a.sort_order - b.sort_order);

      return {
        slug: row.slug,
        type: isPropertyType(row.property_type) ? row.property_type : "godown",
        reference: row.reference,
        name: row.name,
        areaLabel: row.area_label,
        near: row.near,
        areaPoint: roundedPoint(row.area_lat, row.area_lng),
        siteVisitedOn: row.site_visited_on,
        publishedAt: row.published_at,
        offers,
        facts,
        photos: media
          .filter((m) => m.kind === "photo" && mediaUrl(m))
          .map((m) => ({ url: mediaUrl(m)!, caption: m.caption })),
        floorPlans: media
          .filter((m) => m.kind === "floor_plan" && mediaUrl(m))
          .map((m) => ({ url: mediaUrl(m)!, caption: m.caption })),
        video: (() => {
          const v = media.find((m) => m.kind === "video" && mediaUrl(m));
          return v ? { url: mediaUrl(v)! } : null;
        })(),
        tourUrl: media.find((m) => m.kind === "tour" && m.url)?.url ?? null,
        sample: false,
      };
    })
    .filter((p) => p.offers.length > 0);
}

/** Every live property with at least one active listing on this portal. */
export async function getPortalListings(siteSlug: string): Promise<PortalProperty[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(listingsTag(siteSlug));

  const properties = await loadProperties(siteSlug);
  if (properties.length === 0 && sampleListingsEnabled()) return SAMPLE_PROPERTIES;
  return properties;
}

export async function getPortalProperty(siteSlug: string, propertySlug: string): Promise<PortalProperty | null> {
  const properties = await getPortalListings(siteSlug);
  return properties.find((p) => p.slug === propertySlug) ?? null;
}

/** The fit-check catalogue is shared by every portal; LuxuryBoma owns it. */
export const industriesTag = "fit-industries";

async function loadIndustries(): Promise<Industry[]> {
  if (!supabaseConfigured) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("industries")
    .select(
      "key, name, description, sort_order, industry_requirements ( spec_key, need_text, rule, threshold, fixable, fix_note, sort_order )",
    )
    .eq("active", true)
    .order("sort_order");
  if (error) throw new Error(`Could not read the industries: ${error.message}`);

  return (data ?? [])
    .map((row): Industry => ({
      key: row.key,
      name: row.name,
      description: row.description,
      requirements: row.industry_requirements
        .toSorted((a, b) => a.sort_order - b.sort_order)
        .map((r) => ({
          specKey: r.spec_key,
          needText: r.need_text,
          rule: r.rule,
          threshold: r.threshold,
          fixable: r.fixable,
          fixNote: r.fix_note,
        })),
    }))
    .filter((industry) => industry.requirements.length > 0);
}

/**
 * Industries a buyer can check a godown against, each with its needs. Empty
 * until LuxuryBoma enters them, and then the portal hides the fit check. The
 * sample industries appear only beside the sample godowns, never with real ones.
 */
export async function getIndustries(siteSlug: string): Promise<Industry[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(industriesTag);

  const industries = await loadIndustries();
  if (industries.length > 0) return industries;
  const listings = await getPortalListings(siteSlug);
  return listings.some((p) => p.sample) ? SAMPLE_INDUSTRIES : [];
}

// ---------------------------------------------------------------------------
// Market rates: researched godown rents and bank mortgage rates, shown as
// estimates. LuxuryBoma's admin keeps them current in the console.
// ---------------------------------------------------------------------------

export const marketRatesTag = "market-rates";

const RATE_KINDS = ["godown_rent_sqft", "mortgage_rate", "rental_yield", "price_growth"] as const;

export type MarketRate = {
  kind: (typeof RATE_KINDS)[number];
  /** Set for yield and growth figures: the kind of property they describe. */
  propertyType: string | null;
  label: string;
  low: number;
  high: number;
  source: string;
  sourceUrl: string | null;
  asOf: string;
};

export async function getMarketRates(): Promise<MarketRate[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(marketRatesTag);

  if (!supabaseConfigured) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("market_rates")
    .select("kind, property_type, label, rate_low, rate_high, source, source_url, as_of, sort_order")
    .eq("active", true)
    .order("sort_order");
  // Rates are a nice-to-have: a failed read (or the table not created yet)
  // hides the calculators rather than breaking the page.
  if (error) return [];
  return (data ?? [])
    .filter((r) => (RATE_KINDS as readonly string[]).includes(r.kind))
    .map((r) => ({
      kind: r.kind as MarketRate["kind"],
      propertyType: r.property_type,
      label: r.label,
      low: Number(r.rate_low),
      high: Number(r.rate_high),
      source: r.source,
      sourceUrl: r.source_url,
      asOf: r.as_of,
    }));
}
