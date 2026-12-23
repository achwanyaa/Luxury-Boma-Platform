import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AreaMap } from "@/components/portal/AreaMap";
import { BigFigure } from "@/components/portal/BigFigure";
import { BookingForm } from "@/components/portal/BookingForm";
import { InvestmentProjection, MortgageCalculator, RentCalculator, type RateOption } from "@/components/portal/Calculators";
import { FxNote } from "@/components/portal/Currency";
import { VerdictTag } from "@/components/portal/FitBits";
import { Gallery } from "@/components/portal/Gallery";
import { JsonLd } from "@/components/portal/JsonLd";
import { OfferPrice } from "@/components/portal/ListingCard";
import {
  DEAL_LABEL,
  floorArea,
  headlineFacts,
  SPEC_GROUP_LABEL,
  TYPE_LABEL,
  typeWord,
  visibleFacts,
  whatsappLink,
  type PortalProperty,
  type PropertyType,
  type SpecGroup,
} from "@/lib/portal/listing-model";
import { checkFit, type Industry } from "@/lib/portal/fit";
import { getIndustries, getMarketRates, getPortalProperty, type MarketRate } from "@/lib/portal/listings";
import { rentPerSqFt, SQ_FT_PER_M2 } from "@/lib/portal/money";
import {
  breadcrumbJsonLd,
  photoAlt,
  propertyCrumbs,
  propertyDescription,
  propertyJsonLd,
  propertyTitle,
  shareableUrl,
  sharePicture,
} from "@/lib/portal/seo";
import { getSite, type Site } from "@/lib/sites";

type Props = PageProps<"/sites/[site]/properties/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  const property = site ? await getPortalProperty(site.slug, slug) : null;
  if (!site || !property) return { title: "Property not found" };

  const title = propertyTitle(property);
  const description = propertyDescription(property, site);
  const main = property.photos[0];
  const picture = main ? shareableUrl(main.url, site) : null;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/properties/${property.slug}` },
    // The main photo is the picture WhatsApp and others show with a shared link.
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_KE",
      title,
      description,
      images: [picture ? { url: picture, alt: photoAlt(property.name, main.caption, 1) } : { url: sharePicture(site), alt: site.name }],
    },
  };
}

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const eyebrow = "text-[11px] font-semibold tracking-[1.4px] uppercase";

/** Group names that read right for the kind of property. */
const GROUP_LABEL: Record<PropertyType, Record<SpecGroup, string>> = {
  godown: SPEC_GROUP_LABEL,
  apartment: { structure: "The apartment", access: "Parking and access", power: "Services", legal: "Costs and title", location: "Location" },
  house: { structure: "The house", access: "Parking and access", power: "Services", legal: "Costs and title", location: "Location" },
};

function DetailSheet({ property }: { property: PortalProperty }) {
  const facts = visibleFacts(property);
  if (facts.length === 0) return null;
  const groups = Object.keys(SPEC_GROUP_LABEL) as SpecGroup[];
  return (
    <section className="bg-paper text-navy">
      <div className={`${wrap} flex flex-col gap-8 py-16 sm:py-[72px]`}>
        <div className="flex flex-col gap-2">
          <span className={`${eyebrow} text-muted`}>The details</span>
          <h2 className="display text-[44px] leading-[46px] tracking-[-1px] sm:text-[56px] sm:leading-[56px]">
            Everything we have on record.
          </h2>
          <p className="max-w-[620px] text-[15px] leading-[23px] text-muted">
            Ask us for anything that isn&apos;t here, and check what matters to you at your viewing.
          </p>
        </div>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {groups.map((group) => {
            const rows = facts.filter((f) => f.group === group);
            if (rows.length === 0) return null;
            return (
              <div key={group} className="flex flex-col">
                <h3 className={`${eyebrow} border-b-2 border-navy pb-2 text-muted`}>{GROUP_LABEL[property.type][group]}</h3>
                <dl>
                  {rows.map((fact) => (
                    <div key={fact.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-paper-line py-3">
                      <dt className="text-[15px] text-muted">{fact.name}</dt>
                      <dd className="text-[15px] font-semibold">{fact.display}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ContactPanel({ site, property }: { site: Site; property: PortalProperty }) {
  return (
    <div className="flex flex-col gap-5 border border-night-line bg-night-raised p-6">
      {property.offers.map((offer) => (
        <div key={offer.deal} className="flex flex-col gap-1">
          <span className={`${eyebrow} text-night-muted`}>{DEAL_LABEL[offer.deal]}</span>
          <OfferPrice offer={offer} className="text-[26px] leading-8 font-bold text-white" />
          <span className="text-sm text-night-soft">{offer.availabilityText}</span>
        </div>
      ))}
      <FxNote />
      <div className="flex flex-col gap-2">
        <a
          href={whatsappLink(site.whatsapp, site.name, property)}
          aria-label={`WhatsApp us about ${property.name}`}
          className="flex min-h-12 items-center justify-center rounded-[2px] bg-sky px-4 text-[16px] font-bold whitespace-nowrap text-night hover:bg-sky-hover"
        >
          WhatsApp about this {typeWord(property)}
        </a>
        <a
          href={site.phoneHref}
          className="flex min-h-12 items-center justify-center rounded-[2px] border border-night-border px-4 text-[15px] font-bold text-white hover:border-sky"
        >
          Call {site.phone}
        </a>
      </div>
      <details className="group border-t border-night-line pt-4" open>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[17px] font-bold text-white">
          Book a viewing
          <span aria-hidden="true" className="text-night-muted group-open:rotate-180">
            ▾
          </span>
        </summary>
        <div className="pt-3">
          <BookingForm
            siteName={site.name}
            whatsapp={site.whatsapp}
            email={site.email}
            propertyName={property.name}
            reference={property.reference}
          />
        </div>
      </details>
    </div>
  );
}

const toOption = (r: MarketRate): RateOption => ({
  label: r.label,
  low: r.low,
  high: r.high,
  source: r.source,
  sourceUrl: r.sourceUrl,
  asOf: r.asOf,
});

function Estimates({ property, rates }: { property: PortalProperty; rates: MarketRate[] }) {
  const lease = property.offers.find((o) => o.deal === "lease");
  const sale = property.offers.find((o) => o.deal === "sale");
  const area = floorArea(property);
  const rentRates = rates.filter((r) => r.kind === "godown_rent_sqft").map(toOption);
  const banks = rates.filter((r) => r.kind === "mortgage_rate").map(toOption);
  const ownRate = lease?.price && area && lease.currency === "KES" ? rentPerSqFt(lease.price, lease.period, area) : null;

  const forType = (kind: MarketRate["kind"]) => rates.find((r) => r.kind === kind && r.propertyType === property.type);
  const rentalYield = forType("rental_yield");
  const priceGrowth = forType("price_growth");

  const rent = property.type === "godown" && lease && (rentRates.length > 0 || ownRate);
  const mortgage = sale?.price && sale.currency === "KES" && banks.length > 0;
  const invest = property.type !== "godown" && sale?.price && sale.currency === "KES" && rentalYield && priceGrowth;
  if (!rent && !mortgage && !invest) return null;
  return (
    <section className="flex flex-col gap-6 pt-6" aria-label="Estimates">
      <div className="flex flex-col gap-2">
        <span className={`${eyebrow} text-night-muted`}>Work it out</span>
        <h2 className="display text-[40px] leading-[42px] tracking-[-1px] text-white sm:text-[48px] sm:leading-[50px]">
          What it could cost you.
        </h2>
      </div>
      <div className="grid gap-6">
        {rent && (
          <RentCalculator
            defaultSqFt={area ? area * SQ_FT_PER_M2 : null}
            ownRate={ownRate ? Number(ownRate.toFixed(1)) : null}
            marketRates={rentRates}
          />
        )}
        {mortgage && <MortgageCalculator price={sale.price!} banks={banks} />}
        {invest && (
          <InvestmentProjection
            price={sale.price!}
            kind={typeWord(property)}
            rentalYield={toOption(rentalYield!)}
            priceGrowth={toOption(priceGrowth!)}
          />
        )}
      </div>
    </section>
  );
}

function FitSummary({ property, industries }: { property: PortalProperty; industries: Industry[] }) {
  if (industries.length === 0) return null;
  const base = `/properties/${property.slug}/fit`;
  return (
    <div className="flex flex-col gap-1 border border-night-line p-6">
      <span className={`${eyebrow} pb-2 text-night-muted`}>Fit for your business</span>
      {industries.map((industry) => (
        <Link
          key={industry.key}
          href={`${base}?industry=${industry.key}#verdict`}
          className="flex min-h-11 items-center justify-between gap-3 border-b border-night-line text-[15px] text-night-ink hover:text-sky"
        >
          {industry.name}
          <VerdictTag verdict={checkFit(property, industry).verdict} />
        </Link>
      ))}
      <Link href={base} className="flex min-h-11 items-center text-sm font-bold text-sky hover:text-sky-hover">
        Why? See each need
      </Link>
    </div>
  );
}

async function PropertyDetails({ params }: Pick<Props, "params">) {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  if (!site) notFound();
  const [property, industries, rates] = await Promise.all([
    getPortalProperty(site.slug, slug),
    getIndustries(site.slug),
    getMarketRates(),
  ]);
  if (!property) notFound();

  const headline = headlineFacts(property);
  const description = property.offers.find((o) => o.description)?.description;
  const first = property.offers[0];
  // The area only, never the street address: the exact place is shared at the viewing.
  const location = [property.areaLabel, property.near].filter(Boolean).join(" · ");
  const bigKey = property.type === "godown" ? "floor_area" : "bedrooms";
  const crumbs = propertyCrumbs(property);

  return (
    <>
      {!property.sample && (
        <>
          <JsonLd data={propertyJsonLd(property, site)} />
          <JsonLd data={breadcrumbJsonLd(site, crumbs)} />
        </>
      )}
      <div className={`${wrap} flex flex-col gap-6 pt-6`}>
        <nav aria-label="Breadcrumb" className="text-sm text-night-muted">
          {crumbs.slice(0, -1).map((crumb) => (
            <span key={crumb.path}>
              <Link href={crumb.path} className="font-semibold text-sky hover:text-sky-hover">
                {crumb.name}
              </Link>
              <span className="mx-2">/</span>
            </span>
          ))}
          {property.name}
        </nav>

        <header className="flex flex-col gap-2">
          <span className={`${eyebrow} text-night-muted`}>
            {TYPE_LABEL[property.type].one} · {property.offers.map((o) => DEAL_LABEL[o.deal]).join(" or ")} · {first.availabilityText} · Ref{" "}
            {property.reference}
            {property.sample && <span className="text-night-amber"> · sample, not real</span>}
          </span>
          <h1 className="display text-[64px] leading-[60px] tracking-[-1px] text-white sm:text-[96px] sm:leading-[88px]">
            {property.name}
          </h1>
          {location && <span className="text-[17px] text-night-soft">{location}</span>}
        </header>

        <Gallery
          name={property.name}
          reference={property.reference}
          photos={[...property.photos, ...property.floorPlans.map((p) => ({ ...p, caption: p.caption ?? "Floor plan" }))]}
          video={property.video}
          tourUrl={property.tourUrl}
        />
      </div>

      {headline.length > 0 && (
        <section className={`${wrap} py-10`} aria-label="Key numbers">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {headline.map((fact) => (
              <div key={fact.key} className="flex flex-col gap-2.5 border-t-2 border-white pt-3.5">
                <dt className={`${eyebrow} text-night-muted`}>{fact.headlineLabel}</dt>
                <dd>
                  <BigFigure fact={fact} size={fact.key === bigKey ? "card" : "small"} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className={`${wrap} grid grid-cols-1 items-start gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_380px]`}>
        <div className="flex flex-col gap-3">
          <span className={`${eyebrow} text-night-muted`}>About this {typeWord(property)}</span>
          <p className="max-w-[640px] text-[18px] leading-7 whitespace-pre-line text-night-soft">
            {description ?? `Ask us about this ${typeWord(property)} on WhatsApp for the full description.`}
          </p>
          {property.floorPlans.length > 0 && (
            <p className="text-sm text-night-muted">
              {property.floorPlans.length === 1 ? "The floor plan is" : "The floor plans are"} in the gallery, after the photos.
            </p>
          )}
          {property.areaPoint && (
            <div className="flex flex-col gap-3 pt-6">
              <span className={`${eyebrow} text-night-muted`}>The area</span>
              <AreaMap
                points={[{ ...property.areaPoint, label: property.areaLabel ?? property.name }]}
                className="h-[300px] w-full"
              />
              <p className="text-sm text-night-muted">
                {location || "The circle shows the area"}. We share the exact location when you book a viewing.
              </p>
            </div>
          )}
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ContactPanel site={site} property={property} />
          {property.type === "godown" && <FitSummary property={property} industries={industries} />}
        </aside>
        {/* After the contact panel on a phone; under the description on a wide screen. */}
        <div className="lg:col-start-1">
          <Estimates property={property} rates={rates} />
        </div>
      </div>

      <DetailSheet property={property} />
    </>
  );
}

export default function PropertyPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className={`${wrap} py-8`} aria-busy="true">
          <div className="h-[420px] animate-pulse bg-night-raised" />
        </div>
      }
    >
      <PropertyDetails params={params} />
    </Suspense>
  );
}
