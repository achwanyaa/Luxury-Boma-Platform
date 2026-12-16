import { splitDisplay, type Fact } from "@/lib/portal/listing-model";

// A fact set as a large condensed figure with a smaller unit beside it: the
// "numbers first" treatment of the portal. A fact with no figure ("Sectional
// title", "Unfurnished") is written out plainly instead, never enlarged. A
// missing fact shows nothing.

const SIZES = {
  hero: { figure: "text-[64px] leading-[58px] sm:text-[88px] sm:leading-[80px]", unit: "text-[28px] sm:text-[36px]" },
  card: { figure: "text-[72px] leading-[64px] sm:text-[88px] sm:leading-[78px]", unit: "text-[30px] sm:text-[36px]" },
  small: { figure: "text-[44px] leading-[42px]", unit: "text-[20px]" },
} as const;

export function BigFigure({ fact, size = "card", className = "" }: { fact: Fact | undefined; size?: keyof typeof SIZES; className?: string }) {
  if (!fact || fact.label === "not_yet_checked" || fact.label === "not_found") return null;
  const parts = splitDisplay(fact.display);
  if (!parts) return <span className={`text-2xl font-bold text-white ${className}`}>{fact.display}</span>;
  const s = SIZES[size];
  return (
    <span className={`display tracking-[-1px] text-white ${s.figure} ${className}`}>
      {parts.prefix && <span className={`text-night-muted ${s.unit}`}>{parts.prefix.toLowerCase()} </span>}
      {parts.figure}
      {parts.unit && (
        <span className={`text-night-muted ${s.unit} ${size === "small" ? "font-sans font-semibold tracking-normal" : ""}`}> {parts.unit}</span>
      )}
    </span>
  );
}
