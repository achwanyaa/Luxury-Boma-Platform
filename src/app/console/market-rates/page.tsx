import type { Metadata } from "next";
import { Suspense } from "react";
import { RATE_KIND_LABEL, RATE_KINDS, rateToInput } from "@/lib/console/market-rate-form";
import { requireStaff } from "@/lib/console/staff";
import { createClient } from "@/lib/supabase/server";
import { ui } from "../ui";
import { RateForm } from "./rate-form";

export const metadata: Metadata = { title: "Market rates" };

export default function MarketRatesPage() {
  return (
    <main className={ui.wideMain}>
      <Suspense fallback={<p className={ui.lead}>Loading…</p>}>
        <Rates />
      </Suspense>
    </main>
  );
}

async function Rates() {
  const staff = await requireStaff();
  const canEdit = staff.role === "lb_admin";
  const supabase = await createClient();
  const { data } = await supabase
    .from("market_rates")
    .select("id, kind, property_type, label, rate_low, rate_high, source, source_url, as_of, sort_order, active")
    .order("sort_order");
  const rows = data ?? [];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Market rates</h1>
        <p className={ui.lead}>
          The researched figures behind the portal&apos;s rent calculator and mortgage estimate. The portal labels them as
          estimates and shows each source and date.
          {!canEdit && " Only a LuxuryBoma admin can change them."}
        </p>
      </div>
      {RATE_KINDS.map((kind) => {
        const own = rows.filter((r) => r.kind === kind);
        const next = own.reduce((max, r) => Math.max(max, r.sort_order), 0) + 10;
        return (
          <section key={kind} className={`${ui.card} flex flex-col gap-4`}>
            <div className="flex flex-col gap-0.5">
              <h2 className={ui.h2}>
                {RATE_KIND_LABEL[kind].title} <span className="text-sm font-semibold text-muted">({RATE_KIND_LABEL[kind].unit})</span>
              </h2>
              <p className="text-sm text-muted">{RATE_KIND_LABEL[kind].help}</p>
            </div>
            {own.map((r) => (
              <RateForm key={r.id} initial={rateToInput(r)} canEdit={canEdit} />
            ))}
            {canEdit && (
              <div className="flex flex-col gap-2 rounded-control bg-lb-tint/50 p-3">
                <span className="text-sm font-bold text-lb-deep">
                  Add {kind === "mortgage_rate" ? "a bank" : kind === "godown_rent_sqft" ? "an area" : "a figure"}
                </span>
                <RateForm
                  initial={rateToInput({ kind, as_of: today, sort_order: next, active: true })}
                  canEdit
                />
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
