// Pure money rules for the portal: the five currencies a visitor can view
// prices in, conversion through Kenya shillings, and the two calculators
// (godown rent by square foot, and a mortgage estimate). Unit-tested.

export const CURRENCIES = ["KES", "USD", "EUR", "GBP", "AED"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export function isCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

/** Units of each currency that one Kenya shilling buys. KES is always 1. */
export type FxRates = Record<CurrencyCode, number>;

export type FxTable = { rates: FxRates; asOf: string; source: string; sourceUrl: string };

/** An amount in one currency in another, through KES. Null when a rate is missing. */
export function convert(amount: number, from: string, to: CurrencyCode, rates: FxRates): number | null {
  if (from === to) return amount;
  if (!isCurrency(from)) return null;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!(fromRate > 0) || !(toRate > 0)) return null;
  return (amount / fromRate) * toRate;
}

const PERIOD_TEXT: Record<string, string> = { month: " / month", year: " / year", total: "" };

/**
 * "KES 480,000 / month". Converted amounts are rounded to three significant
 * figures, because a daily rate does not support more precision than that.
 */
export function formatMoney(amount: number, currency: string, period: string | null = null, rounded = false): string {
  const value = rounded ? Number(amount.toPrecision(3)) : amount;
  const text = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(value);
  return `${currency} ${text}${PERIOD_TEXT[period ?? "total"] ?? ""}`;
}

export const SQ_FT_PER_M2 = 10.7639;

/** A godown's asking rent per square foot per month, from a monthly or yearly rent and the floor area. */
export function rentPerSqFt(rent: number, period: string | null, areaM2: number): number | null {
  if (!(rent > 0) || !(areaM2 > 0)) return null;
  const monthly = period === "year" ? rent / 12 : period === "month" ? rent : null;
  return monthly === null ? null : monthly / (areaM2 * SQ_FT_PER_M2);
}

export function rentEstimate(sqFt: number, ratePerSqFt: number, months: number) {
  const monthly = Math.max(0, sqFt) * Math.max(0, ratePerSqFt);
  return { monthly, total: monthly * Math.max(0, Math.floor(months)) };
}

/**
 * The monthly repayment on a loan at a yearly interest rate over a number of
 * years (a standard reducing-balance mortgage, interest charged monthly).
 */
export function monthlyRepayment(principal: number, yearlyRatePercent: number, years: number): number {
  const n = Math.round(years * 12);
  if (!(principal > 0) || n <= 0) return 0;
  const r = yearlyRatePercent / 100 / 12;
  if (r <= 0) return principal / n;
  return (principal * r) / (1 - (1 + r) ** -n);
}

export type ProjectionRow = { years: number; value: number; rentToDate: number; gain: number };

/**
 * What a home bought at `price` might be worth after each number of years if
 * prices grow at `growthPercent` a year, and the rent it might earn on the way
 * at `yieldPercent` of its value each year (before tax and costs). Gain is the
 * change in value plus the rent.
 */
export function projectInvestment(price: number, yieldPercent: number, growthPercent: number, horizons: number[]): ProjectionRow[] {
  const g = growthPercent / 100;
  const y = yieldPercent / 100;
  return horizons.map((years) => {
    let rent = 0;
    for (let k = 0; k < years; k++) rent += price * (1 + g) ** k * y;
    const value = price * (1 + g) ** years;
    return { years, value, rentToDate: rent, gain: value - price + rent };
  });
}
