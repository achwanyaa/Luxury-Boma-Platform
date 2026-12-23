import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingFilters } from "@/components/portal/ListingFilters";
import { ListingRow } from "@/components/portal/ListingRow";
import {
  applyFilters,
  filtersToQuery,
  hasActiveFilters,
  locations,
  parseFilters,
  TYPE_LABEL,
  whatsappLink,
} from "@/lib/portal/listing-model";
import { FxNote } from "@/components/portal/Currency";
import { MapToggle } from "@/components/portal/MapToggle";
import { checkFit } from "@/lib/portal/fit";
import { canonicalForFilters } from "@/lib/portal/landing";
import { getIndustries, getPortalListings } from "@/lib/portal/listings";
import { DEAL_PHRASE } from "@/lib/portal/seo";
import { getSite } from "@/lib/sites";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/sites/[site]/properties">): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  const filters = parseFilters(await searchParams);
  const what = filters.type ? TYPE_LABEL[filters.type].many : "Godowns, apartments and houses";
  const deal = filters.deal ? DEAL_PHRASE[filters.deal] : "to let and for sale";
  const where = filters.location ? `in ${filters.location}` : "in and around Nairobi";
  return {
    title: `${what} ${deal} ${where}`,
    description: `${what} ${deal} ${where}, listed by ${site.name}. See photos, sizes and prices, and ask us on WhatsApp.`,
    // Filters are views of this list, not pages of their own; the plain searches have their own address.
    alternates: { canonical: canonicalForFilters(filters, await getPortalListings(site.slug)) },
  };
}

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";

async function Results({ params, searchParams }: PageProps<"/sites/[site]/properties">) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const filters = parseFilters(await searchParams);
  const [all, industries] = await Promise.all([getPortalListings(site.slug), getIndustries(site.slug)]);
  const results = applyFilters(all, filters);
  const industry = industries.find((i) => i.key === filters.use);
  const filtered = hasActiveFilters(filters);
  const sample = all.some((p) => p.sample);
  const noun = (n: number) =>
    filters.type ? TYPE_LABEL[filters.type][n === 1 ? "one" : "many"].toLowerCase() : n === 1 ? "property" : "properties";

  return (
    <>
      <section className={`${wrap} flex flex-col gap-6 pt-12 pb-8`}>
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase">
            {filters.type ? TYPE_LABEL[filters.type].many : "Godowns, apartments and houses"} to let and for sale
            {sample && <span className="text-night-amber"> · sample data, not real</span>}
          </span>
          <h1 className="display text-[56px] leading-[54px] tracking-[-1px] text-white sm:text-[80px] sm:leading-[76px]" aria-live="polite">
            {results.length} {noun(results.length)}
            {filtered && <span className="text-night-muted"> {results.length === 1 ? "matches" : "match"}</span>}
          </h1>
        </div>
        <ListingFilters
          key={filtersToQuery(filters)}
          filters={filters}
          locations={locations(all)}
          industries={industries.map(({ key, name }) => ({ key, name }))}
        />
        {filtered && (
          <Link href="/properties" className="flex min-h-11 w-fit items-center text-[15px] font-semibold text-sky hover:text-sky-hover">
            Clear filters
          </Link>
        )}
      </section>

      <section className={`${wrap} pb-16`}>
        <FxNote className="pb-4" />
        <div className="pb-6">
          <MapToggle
            points={results
              .filter((p) => p.areaPoint)
              .map((p) => ({ ...p.areaPoint!, label: p.name, href: `/properties/${p.slug}` }))}
            missing={results.filter((p) => !p.areaPoint).length}
          />
        </div>
        {results.length > 0 ? (
          results.map((property) => (
            <ListingRow
              key={property.slug}
              property={property}
              siteName={site.name}
              whatsapp={site.whatsapp}
              fit={industry && property.type === "godown" ? checkFit(property, industry) : undefined}
            />
          ))
        ) : (
          <div className="flex flex-col items-start gap-3 border border-dashed border-night-control p-8">
            <h2 className="text-[22px] font-bold text-white">
              {all.length === 0 ? "Nothing is listed yet" : "Nothing matches that search"}
            </h2>
            <p className="max-w-[560px] leading-[25px] text-night-soft">
              {all.length === 0
                ? "Our first listings are being prepared. Tell us what you need and we'll let you know when something fits."
                : "Try a different type, size or area, or tell us what you need. We may have something coming up that isn't listed yet."}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={whatsappLink(site.whatsapp, site.name)}
                className="flex min-h-12 items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
              >
                Tell us what you need
              </a>
              {filtered && (
                <Link
                  href="/properties"
                  className="flex min-h-12 items-center rounded-[2px] border border-night-border px-5 text-[15px] font-bold text-white hover:border-sky"
                >
                  See everything
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="bg-sky text-night">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10`}>
          <h2 className="display max-w-[680px] text-[36px] leading-[38px] tracking-[-1px] sm:text-[44px] sm:leading-[46px]">
            Nothing right yet? Tell us what you need.
          </h2>
          <a
            href={whatsappLink(site.whatsapp, site.name)}
            className="flex min-h-12 items-center rounded-[2px] bg-night px-5 text-[16px] font-bold text-white hover:bg-night-raised"
          >
            WhatsApp us
          </a>
        </div>
      </section>
    </>
  );
}

function ResultsFallback() {
  return (
    <section className={`${wrap} flex flex-col gap-6 py-12`} aria-busy="true">
      <div className="h-[76px] w-72 animate-pulse bg-night-raised" />
      <div className="h-28 animate-pulse bg-night-raised" />
      {[0, 1].map((i) => (
        <div key={i} className="h-[320px] animate-pulse bg-night-raised" />
      ))}
    </section>
  );
}

export default function PropertiesPage(props: PageProps<"/sites/[site]/properties">) {
  return (
    <Suspense fallback={<ResultsFallback />}>
      <Results {...props} />
    </Suspense>
  );
}
