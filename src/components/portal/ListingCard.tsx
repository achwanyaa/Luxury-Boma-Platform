import Link from "next/link";
import { DEAL_LABEL, factByKey, whatsappLink, type PortalProperty } from "@/lib/portal/listing-model";
import { BigFigure } from "./BigFigure";
import { PropertyPhoto } from "./PropertyPhoto";
import { ProvenanceBar } from "./ProvenanceBar";

// The portal's godown cards: the floor area set large, then the three other
// numbers buyers decide on, then price and how the facts were checked.

const SMALL_FACTS = [
  { key: "clear_height", label: "clear height" },
  { key: "loading_doors", label: "loading doors" },
  { key: "power_supply", label: "power" },
];

export function dealSummary(property: PortalProperty): string {
  const deals = property.offers.map((o) => o.deal);
  const deal = deals.length > 1 ? "To let or buy" : DEAL_LABEL[deals[0]];
  return `${deal} · ${property.offers[0].availabilityText.replace(/^Available /, "")}`;
}

export function SmallFacts({ property }: { property: PortalProperty }) {
  return (
    <dl className="grid grid-cols-3 gap-4">
      {SMALL_FACTS.map(({ key, label }) => {
        const fact = factByKey(property, key);
        const checked = fact && fact.label !== "not_yet_checked";
        return (
          <div key={key} className="flex flex-col gap-0.5 border-t border-night-line pt-2.5">
            <dt className="order-last text-xs text-night-muted">{label}</dt>
            <dd className={checked ? "text-lg font-bold text-white" : "text-base font-medium text-night-muted"}>
              {checked ? fact.display : "Not checked"}
            </dd>
          </div>
        );
      })}
    </dl>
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
        <PropertyPhoto property={property} className="aspect-[3/2]" tone="night" />
        {property.sample && <SampleTag />}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-xl font-bold text-white">
          <Link href={`/properties/${property.slug}`} className="after:absolute after:inset-0 hover:text-sky">
            {property.name}
          </Link>
        </h3>
        <span className="text-[13px] text-night-muted">{dealSummary(property)}</span>
      </div>
      <BigFigure fact={factByKey(property, "floor_area")} />
      <SmallFacts property={property} />
      <span className="text-sm text-night-muted">
        {[property.areaLabel, offer.priceText].filter(Boolean).join(" · ")}
      </span>
      <ProvenanceBar facts={property.facts} compact onDark />
      {/* Above the card-wide link, so it opens WhatsApp rather than the godown. */}
      <a
        href={whatsappLink(whatsapp, siteName, property)}
        className="relative z-10 flex min-h-12 items-center justify-center rounded-[2px] bg-sky px-4 text-[15px] font-bold text-night hover:bg-sky-hover"
      >
        WhatsApp about {property.name}
      </a>
    </article>
  );
}
