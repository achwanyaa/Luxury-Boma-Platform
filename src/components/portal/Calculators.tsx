"use client";

import { useId, useState } from "react";
import { formatMoney, monthlyRepayment, projectInvestment, rentEstimate } from "@/lib/portal/money";

// Estimates on the property page: godown rent by the square foot, and a
// mortgage repayment. Both say plainly that they are estimates and where
// their rates come from. Amounts stay in KES, the currency Realogic quotes in.

export type RateOption = { label: string; low: number; high: number; source: string; sourceUrl: string | null; asOf: string };

const box = "flex flex-col gap-5 border border-night-line bg-night-raised p-6";
const input =
  "min-h-12 w-full rounded-[2px] border border-night-control bg-night px-3 text-[16px] font-semibold text-white tabular-nums focus:border-sky focus:outline-2 focus:outline-sky/30";
const labelText = "text-[11px] font-semibold tracking-[1.2px] text-night-muted uppercase";

const kes = (n: number) => formatMoney(Math.round(n), "KES");
/** "KES 14.6M": short enough for a table on a phone. */
const kesShort = (n: number) =>
  `KES ${new Intl.NumberFormat("en-KE", { notation: "compact", maximumFractionDigits: Math.abs(n) >= 1e6 ? 2 : 0 }).format(n)}`;
const rateText = (r: { low: number; high: number }, unit: string) =>
  r.low === r.high ? `${r.low}${unit}` : `${r.low}–${r.high}${unit}`;
const month = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

function num(value: string): number {
  const n = Number(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function Source({ rate }: { rate: RateOption }) {
  return (
    <>
      {rate.sourceUrl ? (
        <a href={rate.sourceUrl} className="underline hover:text-sky" rel="noopener">
          {rate.source}
        </a>
      ) : (
        rate.source
      )}
      , {month(rate.asOf)}
    </>
  );
}

export function RentCalculator({
  defaultSqFt,
  ownRate,
  marketRates,
}: {
  defaultSqFt: number | null;
  /** This godown's asking rent per sq ft per month, when its rent and floor area are known. */
  ownRate: number | null;
  marketRates: RateOption[];
}) {
  const id = useId();
  const options: RateOption[] = [
    ...(ownRate
      ? [{ label: "This godown's asking rent", low: ownRate, high: ownRate, source: "Our listed rent", sourceUrl: null, asOf: "" }]
      : []),
    ...marketRates,
  ];
  const [sqFt, setSqFt] = useState(defaultSqFt ? String(Math.round(defaultSqFt)) : "");
  const [months, setMonths] = useState("12");
  const [choice, setChoice] = useState(0);
  if (options.length === 0) return null;
  const rate = options[Math.min(choice, options.length - 1)];
  const low = rentEstimate(num(sqFt), rate.low, num(months));
  const high = rentEstimate(num(sqFt), rate.high, num(months));
  const range = (a: number, b: number) => (Math.round(a) === Math.round(b) ? kes(a) : `${kes(a)} to ${kes(b)}`);

  return (
    <section className={box} aria-labelledby={`${id}-title`}>
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-[20px] font-bold text-white">
          Rent calculator
        </h2>
        <p className="text-sm leading-[21px] text-night-muted">Godowns are priced by the square foot, per month.</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className={labelText}>Square feet</span>
          <input inputMode="numeric" value={sqFt} onChange={(e) => setSqFt(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelText}>Months</span>
          <input inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} className={input} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={labelText}>Rate per sq ft</span>
        <select value={choice} onChange={(e) => setChoice(Number(e.target.value))} className={input}>
          {options.map((o, i) => (
            <option key={o.label} value={i}>
              {o.label}: KES {rateText({ low: Number(o.low.toFixed(1)), high: Number(o.high.toFixed(1)) }, "")}
            </option>
          ))}
        </select>
      </label>
      <dl className="flex flex-col gap-3 border-t border-night-line pt-4" aria-live="polite">
        <div className="flex flex-col">
          <dt className={labelText}>A month</dt>
          <dd className="text-[24px] leading-8 font-bold text-white tabular-nums">{range(low.monthly, high.monthly)}</dd>
        </div>
        <div className="flex flex-col">
          <dt className={labelText}>For {Math.max(0, Math.floor(num(months)))} months</dt>
          <dd className="text-[18px] font-bold text-night-soft tabular-nums">{range(low.total, high.total)}</dd>
        </div>
      </dl>
      <p className="text-xs leading-5 text-night-muted">
        An estimate, not a quote. It leaves out VAT, service charge, deposit and any rent increase.{" "}
        {rate.asOf && (
          <>
            Rate from <Source rate={rate} />.
          </>
        )}
      </p>
    </section>
  );
}

export function MortgageCalculator({ price, banks }: { price: number; banks: RateOption[] }) {
  const id = useId();
  const [amount, setAmount] = useState(String(Math.round(price)));
  const [deposit, setDeposit] = useState("20");
  const [years, setYears] = useState("20");
  const [choice, setChoice] = useState(0);
  if (banks.length === 0) return null;
  const bank = banks[Math.min(choice, banks.length - 1)];
  const loan = Math.max(0, num(amount) * (1 - Math.min(100, num(deposit)) / 100));
  const pay = (rate: number) => monthlyRepayment(loan, rate, num(years));
  const low = pay(bank.low);
  const high = pay(bank.high);
  const months = Math.round(num(years) * 12);

  return (
    <section className={box} aria-labelledby={`${id}-title`}>
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-[20px] font-bold text-white">
          Mortgage estimate
        </h2>
        <p className="text-sm leading-[21px] text-night-muted">What a bank loan for this property might cost a month.</p>
      </div>
      <label className="flex flex-col gap-1">
        <span className={labelText}>Price (KES)</span>
        <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={input} />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className={labelText}>Deposit %</span>
          <input inputMode="numeric" value={deposit} onChange={(e) => setDeposit(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelText}>Years</span>
          <input inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value)} className={input} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={labelText}>Bank and its average rate</span>
        <select value={choice} onChange={(e) => setChoice(Number(e.target.value))} className={input}>
          {banks.map((b, i) => (
            <option key={b.label} value={i}>
              {b.label}: {rateText(b, "%")}
            </option>
          ))}
        </select>
      </label>
      <dl className="flex flex-col gap-3 border-t border-night-line pt-4" aria-live="polite">
        <div className="flex flex-col">
          <dt className={labelText}>A month, for {months} months</dt>
          <dd className="text-[24px] leading-8 font-bold text-white tabular-nums">
            {Math.round(low) === Math.round(high) ? kes(low) : `${kes(low)} to ${kes(high)}`}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className={labelText}>Loan</dt>
          <dd className="text-[18px] font-bold text-night-soft tabular-nums">{kes(loan)}</dd>
        </div>
      </dl>
      <p className="text-xs leading-5 text-night-muted">
        An estimate only, not an offer or the actual price of a loan. Your bank sets your rate, fees and term after
        assessing you. Rate: the bank&apos;s average mortgage rate, from <Source rate={bank} />.
      </p>
    </section>
  );
}

const HORIZONS = [1, 2, 3, 4, 5, 10];

/**
 * For apartments and houses for sale: what the home might be worth and earn
 * over 1 to 10 years. Yield and growth start at the researched averages for
 * the type, and the buyer can change both.
 */
export function InvestmentProjection({
  price,
  kind,
  rentalYield,
  priceGrowth,
}: {
  price: number;
  /** "apartment" or "house", for the wording. */
  kind: string;
  rentalYield: RateOption;
  priceGrowth: RateOption;
}) {
  const id = useId();
  const [yieldText, setYieldText] = useState(String(rentalYield.low));
  const [growthText, setGrowthText] = useState(String(priceGrowth.low));
  const y = Number(yieldText);
  const g = Number(growthText);
  const valid = Number.isFinite(y) && Number.isFinite(g) && y >= 0 && y < 50 && g > -50 && g < 50;
  const rows = valid ? projectInvestment(price, y, g, HORIZONS) : [];
  const sameSource = rentalYield.source === priceGrowth.source;

  return (
    <section className={box} aria-labelledby={`${id}-title`}>
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-[20px] font-bold text-white">
          As an investment
        </h2>
        <p className="text-sm leading-[21px] text-night-muted">
          What this {kind} might be worth, and earn if you let it, at the average for its type in Nairobi.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className={labelText}>Rent a year, % of value</span>
          <input inputMode="decimal" value={yieldText} onChange={(e) => setYieldText(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelText}>Price growth a year, %</span>
          <input inputMode="decimal" value={growthText} onChange={(e) => setGrowthText(e.target.value)} className={input} />
        </label>
      </div>
      {valid ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums" aria-live="polite">
            <thead>
              <tr className="text-[11px] tracking-[1.2px] text-night-muted uppercase">
                <th className="py-2 pr-3 font-semibold">After</th>
                <th className="py-2 pr-3 font-semibold">Worth</th>
                <th className="py-2 pr-3 font-semibold">Rent earned</th>
                <th className="py-2 font-semibold">Gain</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.years} className="border-t border-night-line">
                  <td className="py-2 pr-3 whitespace-nowrap text-night-soft">
                    {r.years} {r.years === 1 ? "year" : "years"}
                  </td>
                  <td className="py-2 pr-3 font-semibold whitespace-nowrap text-white" title={kes(r.value)}>
                    {kesShort(r.value)}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap text-night-soft" title={kes(r.rentToDate)}>
                    {kesShort(r.rentToDate)}
                  </td>
                  <td className="py-2 font-semibold whitespace-nowrap text-white" title={kes(r.gain)}>
                    {kesShort(r.gain)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-night-amber">Enter a yield from 0 to 50% and a growth rate between -50% and 50%.</p>
      )}
      <p className="text-xs leading-5 text-night-muted">
        An illustration, not a forecast or financial advice: prices and rents can fall as well as rise. Rent is before
        tax, service charge, repairs and empty months. Starting figures ({rentalYield.label}): average rental yield{" "}
        {rentalYield.low}% and price growth {priceGrowth.low}% a year, from{" "}
        {sameSource ? <Source rate={rentalYield} /> : (
          <>
            <Source rate={rentalYield} /> and <Source rate={priceGrowth} />
          </>
        )}
        .
      </p>
    </section>
  );
}
