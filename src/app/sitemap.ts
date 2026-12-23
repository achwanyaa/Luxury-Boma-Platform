import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { landingPages, landingPath } from "@/lib/portal/landing";
import { getPortalListings } from "@/lib/portal/listings";
import { siteForHost } from "@/lib/sites";

// Built from the live listings, so a property appears here when it is
// published and leaves when it is sold or let. No "last changed" dates: we
// don't record one that covers a listing's price, facts and photos together,
// and search engines ignore dates that turn out wrong.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteForHost((await headers()).get("host"), process.env.DEFAULT_SITE);
  if (!site) return [];
  const listings = (await getPortalListings(site.slug)).filter((p) => !p.sample);
  return [
    "/",
    "/properties",
    ...landingPages(listings).map(landingPath),
    ...listings.map((p) => `/properties/${p.slug}`),
  ].map((path) => ({ url: path === "/" ? site.url : `${site.url}${path}` }));
}
