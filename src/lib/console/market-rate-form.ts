// Pure rules for the Market rates panel (LuxuryBoma admin only): researched
// godown rents and bank mortgage rates that the portal's calculators use.
// Unit-tested. The database enforces the same rules.

export const RATE_KINDS = ["godown_rent_sqft", "mortgage_rate", "rental_yield", "price_growth"] as const;

/** Yield and growth figures belong to one kind of property. */
export const TYPED_KINDS: readonly RateKind[] = ["rental_yield", "price_growth"];
export const RATE_PROPERTY_TYPES = ["apartment", "house", "godown"] as const;
export type RateKind = (typeof RATE_KINDS)[number];

export const RATE_KIND_LABEL: Record<RateKind, { title: string; unit: string; label: string; help: string }> = {
  godown_rent_sqft: {
    title: "Godown rents",
    unit: "KES per sq ft a month",
    label: "Area",
    help: "Asking rents in current listings for an area. The rent calculator offers each area.",
  },
  mortgage_rate: {
    title: "Mortgage rates",
    unit: "% a year",
    label: "Bank",
    help: "Each bank's average mortgage rate. The mortgage estimate lets a buyer pick a bank.",
  },
  rental_yield: {
    title: "Rental yields",
    unit: "% of value a year",
    label: "Market",
    help: "Average yearly rent as a share of value, per property type. The investment projection starts from it (first shown row per type).",
  },
  price_growth: {
    title: "Price growth",
    unit: "% a year",
    label: "Market",
    help: "Average yearly change in prices, per property type; may be negative. The investment projection starts from it (first shown row per type).",
  },
};

export const RATE_FIELDS = ["id", "kind", "property_type", "label", "rate_low", "rate_high", "source", "source_url", "as_of", "sort_order", "active"] as const;
export type RateField = (typeof RATE_FIELDS)[number];
export type RateInput = Record<RateField, string>;
export type RateErrors = Partial<Record<RateField, string>>;

export type RateValues = {
  kind: RateKind;
  property_type: string | null;
  label: string;
  rate_low: number;
  rate_high: number;
  source: string;
  source_url: string | null;
  as_of: string;
  sort_order: number;
  active: boolean;
};

const UUID_RULE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readRateForm(form: { get(name: string): unknown }): RateInput {
  return Object.fromEntries(
    RATE_FIELDS.map((f) => {
      const raw = form.get(f);
      if (f === "active") return [f, raw === "on" || raw === "true" ? "true" : "false"];
      return [f, typeof raw === "string" ? raw.trim() : ""];
    }),
  ) as RateInput;
}

export function rateToInput(row: Partial<Record<RateField, string | number | boolean | null>>): RateInput {
  return Object.fromEntries(
    RATE_FIELDS.map((f) => [f, row[f] === null || row[f] === undefined ? "" : String(row[f])]),
  ) as RateInput;
}

function number(text: string): number | null {
  if (text === "") return null;
  const n = Number(text.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** `today` is an ISO date, passed in so the rule is testable. */
export function validateRate(input: RateInput, today: string): { ok: true; values: RateValues } | { ok: false; errors: RateErrors } {
  const errors: RateErrors = {};
  if (input.id !== "" && !UUID_RULE.test(input.id)) errors.id = "This rate can't be found. Reload the page.";
  if (!(RATE_KINDS as readonly string[]).includes(input.kind)) errors.kind = "Choose godown rent or mortgage rate.";
  const typed = TYPED_KINDS.includes(input.kind as RateKind);
  if (typed && !(RATE_PROPERTY_TYPES as readonly string[]).includes(input.property_type)) {
    errors.property_type = "Choose apartment, house or godown.";
  }
  if (input.label === "") errors.label = "Name the area or bank.";
  else if (input.label.length > 80) errors.label = "Keep it under 80 characters.";

  const low = number(input.rate_low);
  // A single rate (a bank's average) leaves "high" blank: it is the same as low.
  const high = input.rate_high === "" ? low : number(input.rate_high);
  // Prices can fall: growth may be negative. Nothing else may.
  const floor = input.kind === "price_growth" ? -99 : 0;
  if (low === null || low < floor) errors.rate_low = floor < 0 ? "Enter a rate above -100." : "Enter a rate of 0 or more.";
  if (high === null || high < floor) errors.rate_high = "Enter a valid rate, or leave it blank.";
  if (low !== null && high !== null && high < low) errors.rate_high = "The high end can't be below the low end.";
  if (input.kind === "mortgage_rate" && high !== null && high > 60) errors.rate_high = "That's above 60% a year. Check the figure.";

  if (input.source === "") errors.source = "Say where the figure comes from.";
  if (input.source_url !== "" && !/^https:\/\/\S+$/.test(input.source_url)) errors.source_url = "Use a full https:// link, or leave it blank.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.as_of)) errors.as_of = "Enter the date the figure was checked.";
  else if (input.as_of > today) errors.as_of = "The date can't be in the future.";

  const sort = input.sort_order === "" ? 0 : number(input.sort_order);
  if (sort === null || !Number.isInteger(sort)) errors.sort_order = "Use a whole number.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    values: {
      kind: input.kind as RateKind,
      property_type: typed ? input.property_type : null,
      label: input.label,
      rate_low: low!,
      rate_high: high!,
      source: input.source,
      source_url: input.source_url || null,
      as_of: input.as_of,
      sort_order: sort!,
      active: input.active === "true",
    },
  };
}
