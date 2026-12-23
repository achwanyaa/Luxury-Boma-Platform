import type { Metadata } from "next";
import { readSearch } from "@/components/portal/SearchPage";
import { landingPath } from "./landing";
import { landingIntro, landingTitle } from "./seo";

/** Metadata for a search page. An empty one stays out of search results until something is listed. */
export async function searchMetadata(site: string, search: string, area?: string): Promise<Metadata> {
  const found = await readSearch(site, search, area);
  if (!found) return { title: "Page not found", robots: { index: false } };
  return {
    title: { absolute: `${landingTitle(found.landing)} | ${found.site.shortName}` },
    description: landingIntro(found.landing, found.results, found.site),
    alternates: { canonical: landingPath(found.landing) },
    ...(found.results.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}
