import { splitDisplay, type Fact } from "@/lib/portal/listing-model";

// A fact set as a large condensed figure with a smaller unit beside it: the
// "numbers first" treatment of the portal. A fact with no figure (not yet
// checked, "None") is written out plainly instead, never enlarged.

const SIZES = {
  hero: { figure: "text-[64px] leading-[58px] sm:text-[88px] sm:leading-[80px]", unit: "text-[28px] sm:text-[36px]" },
  card: { figure: "text-[72px] leading-[64px] sm:text-[88px] sm:leading-[78px]", unit: "text-[30px] sm:text-[36px]" },
  small: { figure: "text-[44px] leading-[42px]", unit: "text-[20px]" },
} as const;

export function BigFigure({ fact, size = "card", className = "" }: { fact: Fact | undefined; size?: keyof typeof SIZES; className?: string }) {
  const parts = fact && fact.label !== "not_yet_checked" ? splitDisplay(fact.display) : null;
  if (!fact || !parts) {
    return (
      <span className={`text-lg font-medium text-night-muted ${className}`}>
        {fact ? fact.display : "Not yet checked"}
      </span>
    );
  }
  const s = SIZES[size];
  return (
    <span className={`display tracking-[-1px] text-white ${s.figure} ${className}`}>
      {parts.figure}
      {parts.unit && <span className={`text-night-muted ${s.unit}`}> {parts.unit}</span>}
    </span>
  );
}
