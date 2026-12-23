import Link from "next/link";
import { verdictReason, type FitResult } from "@/lib/portal/fit";
import { CARD_FACTS, shownFact, typeWord, whatsappLink, type PortalProperty } from "@/lib/portal/listing-model";
import { VerdictTag } from "./FitBits";
import { BigFigure } from "./BigFigure";
import { dealSummary, OfferPrice, SampleTag, SmallFacts } from "./ListingCard";
import { PropertyPhoto } from "./PropertyPhoto";

// One result on /properties: photo beside the numbers, wide enough to read
// every figure at a glance.
export function ListingRow({
  property,
  siteName,
  whatsapp,
  fit,
}: {
  property: PortalProperty;
  siteName: string;
  whatsapp: string;
  /** The fit for the industry the buyer picked, when they picked one (godowns only). */
  fit?: FitResult;
}) {
  const location = [property.areaLabel, property.near].filter(Boolean).join(" · ");
  return (
    <article className="grid gap-6 border-t border-night-line py-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:gap-8">
      <div className="relative overflow-hidden">
        <PropertyPhoto property={property} className="aspect-[3/2]" tone="night" sizes="(min-width: 768px) 560px, 100vw" />
        {property.sample && <SampleTag />}
      </div>
      <div className="flex min-w-0 flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-night-muted">{dealSummary(property)}</span>
          <h2 className="text-[22px] font-bold text-white">
            <Link href={`/properties/${property.slug}`} className="hover:text-sky">
              {property.name}
            </Link>
          </h2>
          {location && <span className="text-sm text-night-muted">{location}</span>}
        </div>
        <BigFigure fact={shownFact(property, CARD_FACTS[property.type].big)} />
        <SmallFacts property={property} />
        {fit && (
          <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm leading-[21px] text-night-soft">
            <VerdictTag verdict={fit.verdict} />
            <span>{verdictReason(fit)}</span>
            <Link
              href={`/properties/${property.slug}/fit?industry=${fit.industry.key}#verdict`}
              className="font-semibold text-sky hover:text-sky-hover"
            >
              See each need
            </Link>
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            {property.offers.map((o, i) => (
              <span key={o.deal} className={i === 0 ? "text-xl font-bold text-white" : "text-sm text-night-muted"}>
                {i > 0 && "or "}
                <OfferPrice offer={o} />
                {property.offers.length > 1 && (o.deal === "lease" ? " to let" : " to buy")}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <a
              href={whatsappLink(whatsapp, siteName, property)}
              aria-label={`WhatsApp us about ${property.name}`}
              className="flex min-h-12 items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
            >
              WhatsApp
            </a>
            <Link
              href={`/properties/${property.slug}`}
              className="flex min-h-12 items-center rounded-[2px] border border-night-border px-5 text-[15px] font-bold whitespace-nowrap text-white hover:border-sky"
            >
              View {typeWord(property)}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
