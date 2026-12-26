// One codebase serves three kinds of site, chosen by the domain of the request:
//   - a client's portal (Realogic first), under /sites/[site]
//   - the LuxuryBoma console for our own staff, under /console
//   - luxuryboma.com, under /lb
// src/proxy.ts rewrites each request to the right folder, so visitors only
// ever see clean addresses like realogic.example/properties.

export type Site = {
  slug: string;
  name: string;
  /** For page titles, where every letter counts. */
  shortName: string;
  wordmark: string;
  wordmarkSub: string;
  legalName: string;
  tagline: string;
  phone: string;
  phoneHref: string;
  whatsapp: string;
  email: string;
  postalAddress: string;
  /** The same address in parts, for search engines. */
  address: { postOfficeBoxNumber: string; postalCode: string; addressLocality: string; addressCountry: string };
  /** The one main address: canonical links, the sitemap and shared previews all use it. No slash at the end. */
  url: string;
  /** Production domains that serve this portal. */
  domains: string[];
  /** Earlier public addresses. Visitors to them are sent on to `url`. */
  formerDomains: string[];
};

// Branding and contact details will move to the `clients` table (read through
// get_site_client) once the database is connected. Until then they live here.
export const SITES: Record<string, Site> = {
  realogic: {
    slug: "realogic",
    name: "Realogic Properties",
    shortName: "Realogic",
    wordmark: "REALOGIC",
    wordmarkSub: "PROPERTIES",
    legalName: "Realogic Properties Limited",
    tagline:
      "Godowns, apartments and houses to let and for sale, plus fit-out, maintenance, plumbing, electrical and landscaping work.",
    phone: "+254 712 494 974",
    phoneHref: "tel:+254712494974",
    whatsapp: "254712494974",
    email: "realogicacc@gmail.com",
    postalAddress: "P.O. Box 249-00100, Nairobi",
    address: { postOfficeBoxNumber: "249", postalCode: "00100", addressLocality: "Nairobi", addressCountry: "KE" },
    url: "https://www.realogic.co.ke",
    domains: ["www.realogic.co.ke", "realogic.co.ke"],
    formerDomains: ["realogic-mu.vercel.app"],
  },
};

export const LUXURYBOMA_DOMAINS = ["luxuryboma.com", "www.luxuryboma.com"];
export const CONSOLE_DOMAINS = ["console.luxuryboma.com"];

export function getSite(slug: string): Site | undefined {
  return Object.hasOwn(SITES, slug) ? SITES[slug] : undefined;
}

const hostnameOf = (host: string | null) => (host ?? "").split(":")[0].toLowerCase();

/** The main address to send a visitor on to, when they came to one of a portal's earlier addresses. */
export function movedTo(host: string | null): string | null {
  const hostname = hostnameOf(host);
  return Object.values(SITES).find((site) => site.formerDomains.includes(hostname))?.url ?? null;
}

/** The portal a request is for, or undefined on the console's and LuxuryBoma's own hosts. */
export function siteForHost(host: string | null, defaultSite?: string): Site | undefined {
  const prefix = routePrefixForHost(host, defaultSite);
  return prefix.startsWith("/sites/") ? getSite(prefix.slice("/sites/".length)) : undefined;
}

/**
 * The folder a request belongs to, from its Host header.
 *
 * In development, use realogic.localhost:3000, console.localhost:3000 and
 * luxuryboma.localhost:3000. Plain localhost and Vercel preview links show
 * the site named in DEFAULT_SITE (realogic unless set otherwise).
 */
export function routePrefixForHost(host: string | null, defaultSite = "realogic"): string {
  const hostname = hostnameOf(host);

  if (CONSOLE_DOMAINS.includes(hostname) || hostname === "console.localhost") return "/console";
  if (LUXURYBOMA_DOMAINS.includes(hostname) || hostname === "luxuryboma.localhost") return "/lb";

  for (const site of Object.values(SITES)) {
    if (site.domains.includes(hostname) || hostname === `${site.slug}.localhost`) {
      return `/sites/${site.slug}`;
    }
  }

  if (defaultSite === "console") return "/console";
  if (defaultSite === "luxuryboma") return "/lb";
  return `/sites/${getSite(defaultSite)?.slug ?? "realogic"}`;
}
