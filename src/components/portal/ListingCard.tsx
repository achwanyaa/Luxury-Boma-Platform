import Link from "next/link";
import {
  CARD_FACTS,
  DEAL_LABEL,
  shownFact,
  TYPE_LABEL,
  typeWord,
  whatsappLink,
  type Offer,
  type PortalProperty,
} from "@/lib/portal/listing-model";
import { BigFigure } from "./BigFigure";
import { Money } from "./Currency";
import { PropertyPhoto } from "./PropertyPhoto";

// The portal's cards: the number buyers of that type look at first set large
// (a godown's floor area, a home's bedrooms), the three that follow, then price.
// Only details we have are shown.

export function dealSummary(property: PortalProperty): string {
  const deals = property.offers.map((o) => o.deal);
  const deal = deals.length > 1 ? "To let or buy" : DEAL_LABEL[deals[0]];
  const when = property.offers[0].availabilityText;
  return `${TYPE_LABEL[property.type].one} · ${deal} · ${when.charAt(0).toLowerCase()}${when.slice(1)}`;
}

export function SmallFacts({ property }: { property: PortalProperty }) {
  const rows = CARD_FACTS[property.type].small
    .map(({ key, label }) => ({ label, fact: shownFact(property, key) }))
    .filter((r) => r.fact);
  if (rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-4">
      {rows.map(({ label, fact }) => (
        <div key={label} className="flex flex-col gap-0.5 border-t border-night-line pt-2.5">
          <dt className="order-last text-xs text-night-muted">{label}</dt>
          <dd className="text-lg font-bold text-white">{fact!.display}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OfferPrice({ offer, className }: { offer: Offer; className?: string }) {
  return offer.price === null ? (
    <span className={className}>Price on request</span>
  ) : (
    <Money amount={offer.price} currency={offer.currency} period={offer.period} className={className} />
  );
}

export function SampleTag() {
  return (
    <span className="absolute top-3 right-3 rounded-chip bg-night-amber px-2 py-1 text-xs font-bold text-night">SAMPLE</span>
  );
}

export function ListingCard({
  property,
  siteName,
  whatsapp,
}: {
  property: PortalProperty;
  siteName: string;
  whatsapp: string;
}) {
  const offer = property.offers[0];
  return (
    <article className="relative flex flex-col gap-4">
      <div className="relative overflow-hidden">
        <PropertyPhoto property={property} className="aspect-[3/2]" tone="night" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
        {property.sample && <SampleTag />}
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-night-muted">{dealSummary(property)}</span>
        <h3 className="text-xl font-bold text-white">
          <Link href={`/properties/${property.slug}`} className="after:absolute after:inset-0 hover:text-sky">
            {property.name}
          </Link>
        </h3>
      </div>
      <BigFigure fact={shownFact(property, CARD_FACTS[property.type].big)} />
      <SmallFacts property={property} />
      <span className="flex flex-wrap gap-x-2 text-sm text-night-muted">
        {property.areaLabel && <span>{property.areaLabel} ·</span>}
        <OfferPrice offer={offer} className="font-semibold text-night-soft" />
      </span>
      {/* Above the card-wide link, so it opens WhatsApp rather than the listing. */}
      <a
        href={whatsappLink(whatsapp, siteName, property)}
        aria-label={`WhatsApp us about ${property.name}`}
        className="relative z-10 flex min-h-12 items-center justify-center rounded-[2px] bg-sky px-4 text-[15px] font-bold whitespace-nowrap text-night hover:bg-sky-hover"
      >
        WhatsApp about this {typeWord(property)}
      </a>
    </article>
  );
}
