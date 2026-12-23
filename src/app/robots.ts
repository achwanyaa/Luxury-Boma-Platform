import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { siteForHost } from "@/lib/sites";

// One app serves several sites, so the answer depends on the host asked.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = siteForHost((await headers()).get("host"), process.env.DEFAULT_SITE);
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login"] },
    ...(site ? { sitemap: `${site.url}/sitemap.xml`, host: site.url } : {}),
  };
}
