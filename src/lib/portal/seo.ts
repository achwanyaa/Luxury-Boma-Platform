// What search engines and shared links read: titles, descriptions, preview
// pictures and structured data. Pure, so the wording is tested. It says only
// what the page itself shows: no street address, no exact point, no price
// when the price is on request.

import type { Site } from "@/lib/sites";
import { landingPath, type LandingSearch } from "./landing";
import {
  bedrooms,
  floorArea,
  headlineFacts,
  shownFact,
  TYPE_LABEL,
  typeWord,
  type Deal,
  type PortalProperty,
} from "./listing-model";
import { SQ_FT_PER_M2 } from "./money";
import { optimisedPhotoUrl } from "./photo";

export const DEAL_PHRASE: Record<Deal, string> = { lease: "to let", sale: "for sale" };

const dealsPhrase = (property: PortalProperty) => property.offers.map((o) => DEAL_PHRASE[o.deal]).join(" or ");

const number = (n: number) => new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(n);

/** Floor area in square feet, as Kenyan searches word it. An "about" figure stays "about", to the nearest ten. */
export function sizeInSquareFeet(property: PortalProperty): string | null {
  const area = floorArea(property);
  const fact = shownFact(property, property.type === "godown" ? "floor_area" : "built_up_area");
  if (area === null || !fact) return null;
  const sqFt = area * SQ_FT_PER_M2;
  return /^(about|approx|around)/i.test(fact.display)
    ? `about ${number(Math.round(sqFt / 10) * 10)} sq ft`
    : `${number(sqFt)} sq ft`;
}

/** "Godown to let in Ruiru, about 3,580 sq ft" or "3-bedroom apartment for sale in Kilimani". */
export function propertySummary(property: PortalProperty): string {
  const beds = property.type === "godown" ? null : bedrooms(property);
  const what = beds ? `${beds}-bedroom ${typeWord(property)}` : TYPE_LABEL[property.type].one;
  const size = property.type === "godown" ? sizeInSquareFeet(property) : null;
  return `${what} ${dealsPhrase(property)}${property.areaLabel ? ` in ${property.areaLabel}` : ""}${size ? `, ${size}` : ""}`;
}

/** The summary first, because that is what people search for, then the name that tells two units apart. */
export const propertyTitle = (property: PortalProperty) => `${propertySummary(property)} · ${property.name}`;

export function propertyDescription(property: PortalProperty, site: Site): string {
  const priced = property.offers.filter((o) => o.price !== null).map((o) => o.priceText);
  const facts = headlineFacts(property)
    .filter((f) => !["floor_area", "bedrooms"].includes(f.key))
    .slice(0, 2)
    .map((f) => (f.key === "built_up_area" ? `${f.display} built-up area` : f.display));
  const see = property.tourUrl ? "Photos and a 3D tour" : property.photos.length > 0 ? "Photos" : null;
  return [
    [propertySummary(property), ...priced, ...facts].join(" · "),
    [see, `Ask ${site.name} on WhatsApp`].filter(Boolean).join(". "),
  ].join(". ") + ".";
}

/** Words for the picture itself: the caption when there is one, and always which property it is. */
export function photoAlt(name: string, caption: string | null, position: number): string {
  return caption ? `${caption}, ${name}` : `${name}, photo ${position}`;
}

// ---------------------------------------------------------------------------
// Search pages
// ---------------------------------------------------------------------------

export function landingHeading({ type, deal, area }: LandingSearch & { area: string | null }): string {
  return `${TYPE_LABEL[type].many} ${DEAL_PHRASE[deal]}${area ? ` in ${area}` : ""}`;
}

/** Godowns are searched for as warehouses, and "to let" as "for rent", so the title carries both. */
export function landingTitle(landing: LandingSearch & { area: string | null }): string {
  const other = landing.deal === "lease" ? "for rent" : "for sale";
  const alias = landing.type === "godown" ? `Warehouses ${other}` : landing.deal === "lease" ? `${TYPE_LABEL[landing.type].many} for rent` : null;
  return [`${landingHeading(landing)}${landing.area ? "" : " in and around Nairobi"}`, alias].filter(Boolean).join(" | ");
}

export function landingIntro(landing: LandingSearch & { area: string | null }, results: PortalProperty[], site: Site): string {
  const n = results.length;
  const where = landing.area ? `in ${landing.area}` : "in and around Nairobi";
  const noun = TYPE_LABEL[landing.type][n === 1 ? "one" : "many"].toLowerCase();
  const alias = landing.type === "godown" ? ` (${n === 1 ? "warehouse" : "warehouses"})` : "";
  if (n === 0) {
    return `${site.name} has no ${TYPE_LABEL[landing.type].many.toLowerCase()} ${DEAL_PHRASE[landing.deal]} listed right now. Tell us what you need and we'll look.`;
  }
  const size = n === 1 ? sizeInSquareFeet(results[0]) : null;
  return `${site.name} has ${n} ${noun}${alias} ${DEAL_PHRASE[landing.deal]} ${where}${size ? `, ${size}` : ""}. You deal with us directly, from the first message to the keys.`;
}

// ---------------------------------------------------------------------------
// Structured data (schema.org, as JSON-LD)
// ---------------------------------------------------------------------------

type Json = Record<string, unknown>;

const agentId = (site: Site) => `${site.url}/#agent`;

export function siteJsonLd(site: Site): Json {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateAgent",
        "@id": agentId(site),
        name: site.name,
        legalName: site.legalName,
        url: site.url,
        image: `${site.url}${sharePicture(site)}`,
        telephone: site.phone.replaceAll(" ", ""),
        email: site.email,
        description: site.tagline,
        address: { "@type": "PostalAddress", ...site.address },
        areaServed: { "@type": "City", name: "Nairobi" },
      },
      { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, inLanguage: "en-KE", publisher: { "@id": agentId(site) } },
    ],
  };
}

export type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(site: Site, crumbs: Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${site.url}${c.path}` })),
  };
}

/** A property's place on the site: its search page, its area's page, then itself. */
export function propertyCrumbs(property: PortalProperty): Crumb[] {
  const search = { type: property.type, deal: property.offers[0].deal };
  return [
    { name: landingHeading({ ...search, area: null }), path: landingPath(search) },
    ...(property.areaLabel ? [{ name: property.areaLabel, path: landingPath({ ...search, area: property.areaLabel }) }] : []),
    { name: property.name, path: `/properties/${property.slug}` },
  ];
}

const PERIOD_UNIT: Record<string, string> = { month: "MON", year: "ANN" };

const HOME_TYPE = { godown: "Place", apartment: "Apartment", house: "House" } as const;

export function propertyJsonLd(property: PortalProperty, site: Site): Json {
  const url = `${site.url}/properties/${property.slug}`;
  const area = floorArea(property);
  const beds = bedrooms(property);
  const baths = shownFact(property, "bathrooms")?.value;
  const home = property.type !== "godown";
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": url,
    url,
    name: propertyTitle(property),
    description: property.offers.find((o) => o.description)?.description ?? propertyDescription(property, site),
    ...(property.publishedAt ? { datePosted: property.publishedAt } : {}),
    ...(property.photos.length > 0
      ? { image: property.photos.slice(0, 6).map((p) => shareableUrl(p.url, site)).filter((u) => u !== null) }
      : {}),
    mainEntity: {
      "@type": HOME_TYPE[property.type],
      name: property.name,
      // The area only: the exact place is shared at the viewing.
      ...(property.areaLabel ? { address: { "@type": "PostalAddress", addressLocality: property.areaLabel, addressCountry: "KE" } } : {}),
      ...(home && area !== null ? { floorSize: { "@type": "QuantitativeValue", value: area, unitCode: "MTK" } } : {}),
      ...(!home && area !== null
        ? { additionalProperty: { "@type": "PropertyValue", name: "Floor area", value: area, unitCode: "MTK" } }
        : {}),
      ...(home && beds !== null ? { numberOfBedrooms: beds } : {}),
      ...(home && typeof baths === "number" ? { numberOfBathroomsTotal: baths } : {}),
    },
    offers: property.offers.map((o) => ({
      "@type": "Offer",
      url,
      businessFunction: `http://purl.org/goodrelations/v1#${o.deal === "lease" ? "LeaseOut" : "Sell"}`,
      ...(o.price !== null
        ? {
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: o.price,
              priceCurrency: o.currency,
              ...(PERIOD_UNIT[o.period ?? ""] ? { unitCode: PERIOD_UNIT[o.period ?? ""] } : {}),
            },
          }
        : {}),
      offeredBy: { "@id": agentId(site) },
    })),
  };
}

export function listJsonLd(site: Site, name: string, properties: PortalProperty[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: properties.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${site.url}/properties/${p.slug}` })),
  };
}

// ---------------------------------------------------------------------------
// Preview pictures
// ---------------------------------------------------------------------------

/** The picture shown when a page without its own photo is shared (public/share, 1200 × 630). */
export const sharePicture = (site: Site) => `/share/${site.slug}.jpg`;

/** A photo at preview size: WhatsApp drops the picture when the file is too large. */
export function shareableUrl(url: string, site: Site): string | null {
  const small = optimisedPhotoUrl(url, 1200);
  if (small) return `${site.url}${small}`;
  return url.startsWith("https://") ? url : null;
}
