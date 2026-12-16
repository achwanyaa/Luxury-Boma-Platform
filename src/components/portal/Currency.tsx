"use client";

import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { convert, CURRENCIES, formatMoney, isCurrency, type CurrencyCode, type FxTable } from "@/lib/portal/money";

// The visitor's chosen display currency. Prices are rendered on the server in
// the listing's own currency; after the page loads they switch to the chosen
// one, marked "about", with the original kept in the tooltip. The choice is
// remembered in this browser only.

const STORAGE_KEY = "portal-currency";

type CurrencyState = {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  fx: FxTable | null;
  setFx: (fx: FxTable | null) => void;
};

const CurrencyContext = createContext<CurrencyState | null>(null);

// The chosen currency lives in this browser's storage (or in memory when
// storage is blocked). The server always renders KES.
const listeners = new Set<() => void>();
let inMemory: CurrencyCode | null = null;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readCurrency(): CurrencyCode {
  if (inMemory) return inMemory;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isCurrency(saved) ? saved : "KES";
  } catch {
    return "KES";
  }
}

function writeCurrency(code: CurrencyCode) {
  inMemory = code;
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Remembering across visits is a convenience only.
  }
  for (const notify of listeners) notify();
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const currency = useSyncExternalStore(subscribe, readCurrency, () => "KES" as CurrencyCode);
  const [fx, setFx] = useState<FxTable | null>(null);
  return <CurrencyContext value={{ currency, setCurrency: writeCurrency, fx, setFx }}>{children}</CurrencyContext>;
}

function useCurrency() {
  return use(CurrencyContext);
}

/** Rendered by the server inside Suspense once the day's rates are read; hands them to the provider. */
export function FxBridge({ fx }: { fx: FxTable | null }) {
  const state = useCurrency();
  const setFx = state?.setFx;
  useEffect(() => {
    setFx?.(fx);
  }, [fx, setFx]);
  return null;
}

/** An amount in the visitor's chosen currency. */
export function Money({
  amount,
  currency,
  period = null,
  className,
}: {
  amount: number;
  currency: string;
  period?: string | null;
  className?: string;
}) {
  const state = useCurrency();
  const original = formatMoney(amount, currency, period);
  const target = state?.currency ?? currency;
  const converted = state?.fx && target !== currency ? convert(amount, currency, target as CurrencyCode, state.fx.rates) : null;
  if (converted === null) return <span className={className}>{original}</span>;
  return (
    <span className={className} title={`${original} at the ${state!.fx!.asOf} rate`}>
      <span className="text-[0.8em] font-medium opacity-75">about </span>
      {formatMoney(converted, target, period, true)}
    </span>
  );
}

/** The currency picker in the header. Hidden until the day's rates have loaded. */
export function CurrencySelect({ className = "" }: { className?: string }) {
  const state = useCurrency();
  if (!state?.fx) return null;
  return (
    <label className={`flex items-center ${className}`}>
      <span className="sr-only">Show prices in</span>
      <select
        value={state.currency}
        onChange={(e) => isCurrency(e.target.value) && state.setCurrency(e.target.value)}
        className="min-h-11 cursor-pointer rounded-[2px] border border-night-control bg-night px-2 text-sm font-semibold text-white hover:border-sky"
      >
        {CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}

/** One line under converted prices: where the rate comes from. Shown only when a converted price is on screen. */
export function FxNote({ className = "" }: { className?: string }) {
  const state = useCurrency();
  if (!state?.fx || state.currency === "KES") return null;
  return (
    <p className={`text-xs leading-5 text-night-muted ${className}`}>
      Prices in {state.currency} are approximate, at the {state.fx.asOf} rate from{" "}
      <a href={state.fx.sourceUrl} className="underline hover:text-sky" rel="noopener">
        {state.fx.source}
      </a>
      . We quote and sell in the listed currency.
    </p>
  );
}
