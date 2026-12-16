import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BigFigure } from "@/components/portal/BigFigure";
import { VerdictTag } from "@/components/portal/FitBits";
import { Gallery } from "@/components/portal/Gallery";
import { ProvenanceBar } from "@/components/portal/ProvenanceBar";
import { ProvenancePill } from "@/components/ProvenancePill";
import {
  DEAL_LABEL,
  headlineFacts,
  SPEC_GROUP_LABEL,
  whatsappLink,
  type Fact,
  type PortalProperty,
  type SpecGroup,
} from "@/lib/portal/listing-model";
import { checkFit, type Industry } from "@/lib/portal/fit";
import { getIndustries, getPortalProperty } from "@/lib/portal/listings";
import { getSite, type Site } from "@/lib/sites";

type Props = PageProps<"/sites/[site]/properties/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  const property = site ? await getPortalProperty(site.slug, slug) : null;
  if (!site || !property) return { title: "Godown not found" };

  const area = property.facts.find((f) => f.key === "floor_area");
  const deals = property.offers.map((o) => DEAL_LABEL[o.deal].toLowerCase()).join(" and ");
  const description = [
    `${property.name}, ${deals}`,
    property.areaLabel,
    area && area.label !== "not_yet_checked" ? `${area.display} floor area` : null,
    "Facts checked by LuxuryBoma.",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    title: property.name,
    description,
    // The main photo is the picture WhatsApp and others show with a shared link.
    openGraph: {
      title: `${property.name} · ${site.name}`,
      description,
      images: property.photos.filter((p) => p.url.startsWith("https://")).slice(0, 1).map((p) => ({ url: p.url, alt: p.caption ?? property.name })),
    },
  };
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00Z`),
  );

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const eyebrow = "text-[11px] font-semibold tracking-[1.4px] uppercase";

function FactRow({ fact }: { fact: Fact }) {
  const detail = [fact.method, fact.source].filter(Boolean).join(" · ");
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-1 border-t border-paper-line py-3.5 first:border-t-0 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1.6fr)] sm:items-start">
      <span className="text-[15px] font-semibold text-navy">{fact.name}</span>
      <span className={fact.label === "not_yet_checked" ? "text-[15px] text-fit-grey" : "text-[15px] text-navy"}>
        {fact.display}
      </span>
      <span>
        <ProvenancePill kind={fact.label} />
      </span>
      <span className="text-[13px] leading-5 text-muted">
        {detail}
        {fact.checkedOn && `${detail ? " · " : ""}${formatDate(fact.checkedOn)}`}
      </span>
    </div>
  );
}

function SpecSheet({ property }: { property: PortalProperty }) {
  const groups = Object.keys(SPEC_GROUP_LABEL) as SpecGroup[];
  return (
    <section className="bg-paper text-navy">
      <div className={`${wrap} flex flex-col gap-8 py-16 sm:py-[72px]`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className={`${eyebrow} text-muted`}>The spec sheet</span>
            <h2 className="display text-[44px] leading-[46px] tracking-[-1px] sm:text-[56px] sm:leading-[56px]">
              {property.facts.length} {property.facts.length === 1 ? "fact" : "facts"}, each with its working.
            </h2>
          </div>
          {property.siteVisitedOn && (
            <span className="text-[13px] text-muted">Site visit by LuxuryBoma, {formatDate(property.siteVisitedOn)}</span>
          )}
        </div>
        <div className="flex flex-col gap-8">
          {groups.map((group) => {
            const rows = property.facts.filter((f) => f.group === group);
            if (rows.length === 0) return null;
            return (
              <div key={group} className="flex flex-col">
                <h3 className={`${eyebrow} border-b-2 border-navy pb-2 text-muted`}>{SPEC_GROUP_LABEL[group]}</h3>
                {rows.map((fact) => (
                  <FactRow key={fact.key} fact={fact} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function EnquiryPanel({ site, property }: { site: Site; property: PortalProperty }) {
  return (
    <div className="flex flex-col gap-4 border border-night-line bg-night-raised p-6">
      {property.offers.map((offer) => (
        <div key={offer.deal} className="flex flex-col gap-1">
          <span className={`${eyebrow} text-night-muted`}>{DEAL_LABEL[offer.deal]}</span>
          <span className="text-[26px] leading-8 font-bold text-white">{offer.priceText}</span>
          <span className="text-sm text-night-soft">{offer.availabilityText}</span>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <a
          href={whatsappLink(site.whatsapp, site.name, property)}
          className="flex min-h-12 items-center justify-center rounded-[2px] bg-sky px-4 text-[16px] font-bold text-night hover:bg-sky-hover"
        >
          WhatsApp about {property.name}
        </a>
        <a
          href={site.phoneHref}
          className="flex min-h-12 items-center justify-center rounded-[2px] border border-night-border px-4 text-[15px] font-bold text-white hover:border-sky"
        >
          Call {site.phone}
        </a>
      </div>
      <p className="text-[13px] leading-5 text-night-muted">
        Booking a visit online is coming soon. For now, message or call us and we&apos;ll arrange a time.
      </p>
    </div>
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

function VerifiedBand({ property }: { property: PortalProperty }) {
  return (
    <section className="bg-lb-deep text-white">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10 font-lb`}>
        <div className="flex max-w-[700px] flex-col gap-1.5">
          <span className="text-[22px] font-extrabold">Verified by LuxuryBoma</span>
          <span className="font-sans text-[16px] leading-6 text-lb-on-night">
            {property.siteVisitedOn ? `LuxuryBoma visited this godown on ${formatDate(property.siteVisitedOn)} and labelled its facts. ` : ""}
            We can&apos;t edit or hide a verified fact, and every correction keeps the earlier version.
          </span>
        </div>
        <div className="w-full max-w-[380px]">
          <ProvenanceBar facts={property.facts} onDark />
        </div>
      </div>
    </section>
  );
}

async function PropertyDetails({ params }: Pick<Props, "params">) {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  if (!site) notFound();
  const [property, industries] = await Promise.all([getPortalProperty(site.slug, slug), getIndustries(site.slug)]);
  if (!property) notFound();

  const headline = headlineFacts(property);
  const description = property.offers.find((o) => o.description)?.description;
  const first = property.offers[0];
  const location = [property.address ?? property.areaLabel, property.near].filter(Boolean).join(" · ");

  return (
    <>
      <div className={`${wrap} flex flex-col gap-6 pt-6`}>
        <nav aria-label="Breadcrumb" className="text-sm text-night-muted">
          <Link href="/properties" className="font-semibold text-sky hover:text-sky-hover">
            Godowns
          </Link>
          <span className="mx-2">/</span>
          {property.name}
        </nav>

        <header className="flex flex-col gap-2">
          <span className={`${eyebrow} text-night-muted`}>
            {property.offers.map((o) => DEAL_LABEL[o.deal]).join(" or ")} · {first.availabilityText} · Ref {property.reference}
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
          photos={property.photos}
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
                  <BigFigure fact={fact} />
                </dd>
                <dd>
                  <ProvenancePill kind={fact.label} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className={`${wrap} grid grid-cols-1 items-start gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_380px]`}>
        <div className="flex flex-col gap-3">
          <span className={`${eyebrow} text-night-muted`}>About this godown</span>
          <p className="max-w-[640px] text-[18px] leading-7 text-night-soft">
            {description ?? "Ask us about this godown on WhatsApp for the full description."}
          </p>
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
          <EnquiryPanel site={site} property={property} />
          <FitSummary property={property} industries={industries} />
        </aside>
      </div>

      <SpecSheet property={property} />
      <VerifiedBand property={property} />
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
