import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/portal/JsonLd";
import { ListingCard } from "@/components/portal/ListingCard";
import { StoragePhoto } from "@/components/portal/StoragePhoto";
import {
  applyFilters,
  locations,
  parseFilters,
  PROPERTY_TYPES,
  TYPE_LABEL,
  whatsappLink,
  type PropertyType,
} from "@/lib/portal/listing-model";
import { getMarketRates, getPortalListings, type MarketRate } from "@/lib/portal/listings";
import { siteJsonLd } from "@/lib/portal/seo";
import { getSite } from "@/lib/sites";

const SERVICES = [
  { title: "Fit-out", text: "Extra loading doors, offices, partitions and floor finishes." },
  { title: "Electrical", text: "Power upgrades, lighting and backup power." },
  { title: "Plumbing", text: "Water storage, rainwater harvesting and drainage." },
  { title: "Maintenance", text: "Roofing, painting and repairs after you move in." },
  { title: "Landscaping", text: "Yards, gardens, drainage and grounds." },
];

const TYPE_LINE: Record<PropertyType, string> = {
  godown: "Warehouses to let and for sale, priced by the square foot.",
  apartment: "Apartments to rent or own, with service charge and title on the listing.",
  house: "Standalone and gated-community houses, with land size and title.",
};

const eyebrow = "text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase";
const field = "flex flex-col gap-0.5 border-paper-line px-4 py-3 sm:border-r";
const fieldLabel = "text-[11px] font-semibold tracking-[1px] text-muted uppercase";
const fieldSelect = "min-h-8 w-full bg-transparent text-[16px] font-semibold text-navy";

const formatMonth = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00Z`),
  );

const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(n < 10 ? 1 : 0).replace(/\.0$/, ""));

/** The spread of one kind of researched rate, for the "know the numbers" band. */
function spread(rates: MarketRate[], kind: MarketRate["kind"]) {
  const rows = rates.filter((r) => r.kind === kind);
  if (rows.length === 0) return null;
  const low = Math.min(...rows.map((r) => r.low));
  const high = Math.max(...rows.map((r) => r.high));
  const asOf = rows.map((r) => r.asOf).sort()[0];
  return { low, high, asOf, source: rows[0].source, sourceUrl: rows[0].sourceUrl, count: rows.length };
}

export async function generateMetadata({ params }: PageProps<"/sites/[site]">): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  return {
    title: { absolute: `${site.name} | Godowns, apartments and houses in Nairobi` },
    description: `Godowns (warehouses), apartments and houses to let and for sale in and around Nairobi. Deal directly with ${site.name}: WhatsApp ${site.phone}.`,
    alternates: { canonical: "/" },
  };
}

// The page is cached as a whole: its content is the same for every visitor,
// and the listings inside refresh with their own cache tag.
export default async function PortalHome({ params }: PageProps<"/sites/[site]">) {
  "use cache";
  cacheLife("minutes");

  const site = getSite((await params).site);
  if (!site) notFound();

  const [listings, rates] = await Promise.all([getPortalListings(site.slug), getMarketRates()]);
  const featured = applyFilters(listings, parseFilters({})).slice(0, 3); // newest first
  const count = listings.length;
  const cover = featured.find((p) => p.photos.length > 0)?.photos[0];
  const byType = (type: PropertyType) => listings.filter((p) => p.type === type).length;
  const rent = spread(rates, "godown_rent_sqft");
  const mortgage = spread(rates, "mortgage_rate");

  return (
    <>
      <JsonLd data={siteJsonLd(site)} />
      {/* Hero: what Realogic sells, over the newest listing's photo, and the search most visitors came for. */}
      <section className="relative flex min-h-[600px] flex-col">
        {cover ? (
          <>
            <StoragePhoto src={cover.url} alt="" sizes="100vw" first className="absolute inset-0 size-full object-cover" />
            {/* Keeps any photo dark enough for the white search bar and heading box to sit on. */}
            <div className="absolute inset-0 bg-night/45" aria-hidden="true" />
          </>
        ) : (
          <div className="photo-night absolute inset-0" aria-hidden="true" />
        )}
        <div className="relative mx-auto mt-auto flex w-full max-w-[1240px] flex-col gap-5 px-5 pt-24 pb-10 sm:px-8 sm:pb-12">
          <div className="flex max-w-[780px] flex-col gap-3.5 bg-night/90 p-6 sm:p-8">
            <span className={eyebrow}>Godowns · Apartments · Houses · Nairobi and surrounds</span>
            <h1 className="display text-[56px] leading-[54px] tracking-[-1px] text-white sm:text-[84px] sm:leading-[80px]">
              Room to work. Room to live.
            </h1>
            <p className="max-w-[620px] text-[17px] leading-[27px] text-night-soft sm:text-[18px] sm:leading-[28px]">
              Every property here is one {site.name} has the right to let or sell, so you deal with us directly: one
              number, one team, from the first message to the keys.
            </p>
          </div>

          <Form action="/properties" className="flex max-w-[980px] flex-col overflow-hidden rounded-[2px] bg-white sm:flex-row">
            <label className={`${field} flex-1 border-b sm:border-b-0`}>
              <span className={fieldLabel}>Looking for</span>
              <select name="type" defaultValue="" className={fieldSelect}>
                <option value="">Any property</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t].one === "House" ? "A house" : `A ${TYPE_LABEL[t].one.toLowerCase()}`}
                  </option>
                ))}
              </select>
            </label>
            <label className={`${field} flex-1 border-b sm:border-b-0`}>
              <span className={fieldLabel}>To</span>
              <select name="deal" defaultValue="" className={fieldSelect}>
                <option value="">Rent or buy</option>
                <option value="lease">Rent</option>
                <option value="sale">Buy</option>
              </select>
            </label>
            {locations(listings).length > 1 && (
              <label className={`${field} flex-1`}>
                <span className={fieldLabel}>Area</span>
                <select name="location" defaultValue="" className={fieldSelect}>
                  <option value="">Any area</option>
                  {locations(listings).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="submit" className="min-h-16 bg-blue px-8 text-[16px] font-bold text-white hover:bg-blue-hover">
              {count > 0 ? `Show ${count} ${count === 1 ? "property" : "properties"}` : "Search"}
            </button>
          </Form>
        </div>
      </section>

      {/* What we sell, by type, as numbers. Godowns lead: they are most of the business. */}
      <section className="border-b border-night-line">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 sm:grid-cols-[1.4fr_1fr_1fr]">
          {PROPERTY_TYPES.map((type) => {
            const n = byType(type);
            return (
              <Link
                key={type}
                href={`/properties?type=${type}`}
                className="group flex flex-col gap-2 border-night-line px-5 py-9 not-last:border-b sm:px-8 sm:not-last:border-r sm:not-last:border-b-0"
              >
                <span className="flex items-baseline gap-3">
                  <span className={`display tracking-[-1px] ${n > 0 ? "text-white" : "text-night-control"} ${type === "godown" ? "text-[96px] leading-[84px]" : "text-[72px] leading-[64px]"}`}>
                    {n}
                  </span>
                  <span className="text-[20px] font-bold text-white group-hover:text-sky">{TYPE_LABEL[type].many}</span>
                </span>
                <span className="max-w-[340px] text-sm leading-[21px] text-night-muted">
                  {n > 0 ? TYPE_LINE[type] : "None listed right now. Tell us what you need and we'll look."}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Numbers first: the newest listings. */}
      <section className="mx-auto flex max-w-[1240px] flex-col gap-9 px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5">
            <span className={eyebrow}>
              Newest listings
              {featured.some((p) => p.sample) && <span className="text-night-amber"> · sample data, not real</span>}
            </span>
            <h2 className="display text-[48px] leading-[48px] tracking-[-1px] text-white sm:text-[56px] sm:leading-[56px]">
              Available now and soon.
            </h2>
          </div>
          {count > 0 && (
            <Link href="/properties" className="flex min-h-11 items-center text-[15px] font-bold text-sky hover:text-sky-hover">
              {count === 1 ? "See the listing" : `All ${count} properties`}
            </Link>
          )}
        </div>

        {featured.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((property) => (
              <ListingCard key={property.slug} property={property} siteName={site.name} whatsapp={site.whatsapp} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3 border border-dashed border-night-control p-7">
            <h3 className="text-xl font-bold text-white">Our first listings are on their way</h3>
            <p className="max-w-[600px] leading-[25px] text-night-soft">
              Tell us what you&apos;re looking for, the area and when you need it, and we&apos;ll contact you when
              something fits.
            </p>
            <a
              href={whatsappLink(site.whatsapp, site.name)}
              className="flex min-h-12 items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
            >
              Tell us what you need
            </a>
          </div>
        )}
      </section>

      {/* Market numbers on paper: what godowns rent for and what banks charge, with the source of each. */}
      {(rent || mortgage) && (
        <section className="bg-paper text-navy">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-9 px-5 py-16 sm:px-8 sm:py-20">
            <div className="flex max-w-[760px] flex-col gap-2.5">
              <span className="text-[11px] font-semibold tracking-[1.4px] text-muted uppercase">Before you call</span>
              <h2 className="display text-[44px] leading-[46px] tracking-[-1px] sm:text-[56px] sm:leading-[56px]">
                Know the going rate.
              </h2>
              <p className="text-[16px] leading-[25px] text-muted">
                Every godown and every home for sale has a calculator on its page, worked from these numbers. They are
                estimates from public sources, not quotes.
              </p>
            </div>
            <div className="grid gap-px border-y-2 border-navy bg-paper-rule sm:grid-cols-2">
              {rent && (
                <div className="flex flex-col gap-2 bg-paper py-7 sm:pr-8">
                  <span className="text-[13px] font-semibold text-muted">Godown asking rents around Nairobi</span>
                  <span className="display text-[72px] leading-[66px] tracking-[-1px] sm:text-[96px] sm:leading-[86px]">
                    {trim(rent.low)}–{trim(rent.high)}
                    <span className="text-[28px] text-muted sm:text-[34px]"> KES / sq ft</span>
                  </span>
                  <span className="text-[15px] leading-[23px]">a month, across {rent.count} areas.</span>
                  <span className="text-[13px] leading-5 text-muted">
                    {rent.sourceUrl ? (
                      <a href={rent.sourceUrl} className="underline hover:text-blue" rel="noopener">
                        {rent.source}
                      </a>
                    ) : (
                      rent.source
                    )}
                    , {formatMonth(rent.asOf)}.
                  </span>
                </div>
              )}
              {mortgage && (
                <div className="flex flex-col gap-2 bg-paper py-7 sm:pl-8">
                  <span className="text-[13px] font-semibold text-muted">Mortgage rates at Kenyan banks</span>
                  <span className="display text-[72px] leading-[66px] tracking-[-1px] sm:text-[96px] sm:leading-[86px]">
                    {trim(mortgage.low)}–{trim(mortgage.high)}
                    <span className="text-[28px] text-muted sm:text-[34px]"> %</span>
                  </span>
                  <span className="text-[15px] leading-[23px]">a year, across {mortgage.count} banks.</span>
                  <span className="text-[13px] leading-5 text-muted">
                    {mortgage.sourceUrl ? (
                      <a href={mortgage.sourceUrl} className="underline hover:text-blue" rel="noopener">
                        {mortgage.source}
                      </a>
                    ) : (
                      mortgage.source
                    )}
                    , {formatMonth(mortgage.asOf)}.
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* After you move in */}
      <section id="services" className="mx-auto flex max-w-[1240px] scroll-mt-4 flex-wrap items-start gap-10 px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-[1_1_320px] flex-col gap-2.5">
          <span className={eyebrow}>After you move in</span>
          <h2 className="display text-[44px] leading-[46px] tracking-[-1px] text-white sm:text-[48px] sm:leading-[50px]">
            One team for the building.
          </h2>
          <p className="max-w-[440px] text-[15px] leading-[24px] text-night-soft">
            {site.legalName} fits out and maintains the properties it lets and sells, so the changes you need are
            quoted and done by one team.
          </p>
        </div>
        <div className="grid flex-[1.6_1_520px] grid-cols-1 gap-px border border-night-line bg-night-line sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, i) => (
            // The last of the five spans the gap, so no empty cell shows.
            <div key={service.title} className={`flex flex-col gap-1.5 bg-night p-5 ${i === SERVICES.length - 1 ? "sm:col-span-2" : ""}`}>
              <span className="text-[17px] font-bold text-white">{service.title}</span>
              <span className="text-sm leading-[21px] text-night-muted">{service.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-sky text-night">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8">
          <h2 className="display max-w-[640px] text-[40px] leading-[42px] tracking-[-1px] sm:text-[48px] sm:leading-[50px]">
            Tell us what you need and when. We&apos;ll reply on WhatsApp.
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={whatsappLink(site.whatsapp, site.name)}
              className="flex min-h-12 items-center rounded-[2px] bg-night px-5 text-[16px] font-bold text-white hover:bg-night-raised"
            >
              WhatsApp {site.phone}
            </a>
            <a
              href={site.phoneHref}
              className="flex min-h-12 items-center rounded-[2px] border-2 border-night px-5 text-[16px] font-bold text-night"
            >
              Call
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
