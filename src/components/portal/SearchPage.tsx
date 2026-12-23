import Link from "next/link";
import { notFound } from "next/navigation";
import { FxNote } from "@/components/portal/Currency";
import { JsonLd } from "@/components/portal/JsonLd";
import { ListingRow } from "@/components/portal/ListingRow";
import { areaSlug, landingPages, landingPath, parseSearch } from "@/lib/portal/landing";
import { applyFilters, parseFilters, TYPE_LABEL, whatsappLink } from "@/lib/portal/listing-model";
import { getMarketRates, getPortalListings } from "@/lib/portal/listings";
import { breadcrumbJsonLd, landingHeading, landingIntro, listJsonLd } from "@/lib/portal/seo";
import { getSite } from "@/lib/sites";

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const eyebrow = "text-[11px] font-semibold tracking-[1.4px] uppercase";

const formatMonth = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00Z`),
  );

/**
 * What a search address stands for, with its listings. Null when the address
 * is not a search, or names an area with nothing listed. The wide searches
 * always exist, so a link to one never breaks when the last listing goes.
 */
export async function readSearch(siteSlug: string, searchSlug: string, area?: string) {
  const site = getSite(siteSlug);
  const search = parseSearch(searchSlug);
  if (!site || !search) return null;
  const listings = await getPortalListings(site.slug);
  const pages = landingPages(listings);
  const found = area
    ? pages.find((p) => p.type === search.type && p.deal === search.deal && p.area !== null && areaSlug(p.area) === area)
    : undefined;
  if (area && !found) return null;
  const landing = { ...search, area: found?.area ?? null };
  const results = applyFilters(listings, { ...parseFilters({}), type: landing.type, deal: landing.deal, location: landing.area });
  return { site, landing, results, pages };
}

/** One search as a page of its own: its listings, what the area costs, and the searches beside it. */
export async function SearchPage({ site: siteSlug, search, area }: { site: string; search: string; area?: string }) {
  const [found, rates] = await Promise.all([readSearch(siteSlug, search, area), getMarketRates()]);
  if (!found) notFound();
  const { site, landing, results, pages } = found;

  const heading = landingHeading(landing);
  const path = landingPath(landing);
  const crumbs = [
    { name: landingHeading({ ...landing, area: null }), path: landingPath({ type: landing.type, deal: landing.deal }) },
    ...(landing.area ? [{ name: landing.area, path }] : []),
  ];
  const others = pages.filter((p) => landingPath(p) !== path);
  const sample = results.some((p) => p.sample);

  // Researched godown rents: the whole table on the wide page, the area's own row on an area page.
  const rents =
    landing.type === "godown" && landing.deal === "lease"
      ? rates.filter(
          (r) => r.kind === "godown_rent_sqft" && (!landing.area || r.label.toLowerCase().includes(landing.area.split(",")[0].toLowerCase())),
        )
      : [];

  return (
    <>
      {!sample && results.length > 0 && (
        <>
          <JsonLd data={breadcrumbJsonLd(site, crumbs)} />
          <JsonLd data={listJsonLd(site, heading, results)} />
        </>
      )}
      <section className={`${wrap} flex flex-col gap-4 pt-6 pb-8`}>
        <nav aria-label="Breadcrumb" className="pb-4 text-sm text-night-muted">
          <Link href="/properties" className="font-semibold text-sky hover:text-sky-hover">
            All properties
          </Link>
          <span className="mx-2">/</span>
          {landing.area ? (
            <>
              <Link href={crumbs[0].path} className="font-semibold text-sky hover:text-sky-hover">
                {crumbs[0].name}
              </Link>
              <span className="mx-2">/</span>
              {landing.area}
            </>
          ) : (
            heading
          )}
        </nav>
        {sample && <span className={`${eyebrow} text-night-amber`}>Sample data, not real</span>}
        <h1 className="display max-w-[1000px] text-[56px] leading-[54px] tracking-[-1px] text-white sm:text-[80px] sm:leading-[76px]">
          {heading}
        </h1>
        <p className="max-w-[680px] text-[17px] leading-[27px] text-night-soft">{landingIntro(landing, results, site)}</p>
      </section>

      <section className={`${wrap} pb-16`} aria-label={heading}>
        {results.length > 0 ? (
          <>
            <FxNote className="pb-4" />
            {results.map((property) => (
              <ListingRow key={property.slug} property={property} siteName={site.name} whatsapp={site.whatsapp} />
            ))}
          </>
        ) : (
          <a
            href={whatsappLink(site.whatsapp, site.name)}
            className="flex min-h-12 w-fit items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
          >
            Tell us what you need
          </a>
        )}
      </section>

      {rents.length > 0 && (
        <section className="bg-paper text-navy">
          <div className={`${wrap} flex flex-col gap-6 py-14`}>
            <h2 className="display text-[40px] leading-[42px] tracking-[-1px] sm:text-[48px] sm:leading-[50px]">
              What godowns rent for{landing.area ? ` in ${landing.area}` : ""}
            </h2>
            <dl className="border-t-2 border-navy">
              {rents.map((r) => (
                <div key={r.label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-paper-rule py-3.5">
                  <dt className="text-[16px]">{r.label}</dt>
                  <dd className="text-[18px] font-bold">
                    KES {r.low === r.high ? r.low : `${r.low} to ${r.high}`} per sq ft a month
                  </dd>
                </div>
              ))}
            </dl>
            <p className="max-w-[680px] text-[14px] leading-[22px] text-muted">
              Estimates, not quotes.{" "}
              {rents[0].sourceUrl ? (
                <a href={rents[0].sourceUrl} rel="noopener" className="underline hover:text-blue">
                  {rents[0].source}
                </a>
              ) : (
                rents[0].source
              )}
              , {formatMonth(rents[0].asOf)}.
            </p>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className={`${wrap} flex flex-col gap-4 py-12`}>
          <h2 className={`${eyebrow} text-night-muted`}>Also listed</h2>
          <ul className="flex flex-wrap gap-2.5">
            {others.map((other) => (
              <li key={landingPath(other)}>
                <Link
                  href={landingPath(other)}
                  className="flex min-h-11 items-center rounded-[2px] border border-night-border px-4 text-[15px] font-semibold text-white hover:border-sky"
                >
                  {landingHeading(other)}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={`/properties?type=${landing.type}`}
                className="flex min-h-11 items-center px-4 text-[15px] font-semibold text-sky hover:text-sky-hover"
              >
                Search all {TYPE_LABEL[landing.type].many.toLowerCase()}
              </Link>
            </li>
          </ul>
        </section>
      )}
    </>
  );
}

export function SearchPageFallback() {
  return (
    <section className={`${wrap} flex flex-col gap-6 py-12`} aria-busy="true">
      <div className="h-[76px] w-full max-w-[640px] animate-pulse bg-night-raised" />
      <div className="h-[320px] animate-pulse bg-night-raised" />
    </section>
  );
}
