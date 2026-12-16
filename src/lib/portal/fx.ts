import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CURRENCIES, type FxRates, type FxTable } from "./money";

// Daily indicative exchange rates for the price converter, from the free
// open endpoint of ExchangeRate-API (no key; its terms ask for a credit link,
// which the converter shows). Cached for a day. Any failure hides the
// converter: prices then stay in the listing's own currency.

const SOURCE_URL = "https://www.exchangerate-api.com";

export async function getFxTable(): Promise<FxTable | null> {
  "use cache";
  cacheLife("days");
  cacheTag("fx-rates");

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/KES", { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
    if (body.result !== "success" || !body.rates) return null;
    const rates = {} as FxRates;
    for (const code of CURRENCIES) {
      const rate = code === "KES" ? 1 : body.rates[code];
      if (typeof rate !== "number" || !(rate > 0)) return null;
      rates[code] = rate;
    }
    const asOf = body.time_last_update_utc ? new Date(body.time_last_update_utc) : new Date();
    return {
      rates,
      asOf: Number.isNaN(asOf.getTime()) ? new Date().toISOString().slice(0, 10) : asOf.toISOString().slice(0, 10),
      source: "ExchangeRate-API",
      sourceUrl: SOURCE_URL,
    };
  } catch {
    return null;
  }
}
