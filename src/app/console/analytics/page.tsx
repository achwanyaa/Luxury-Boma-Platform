import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminPath } from "@/lib/console/access";
import { requireSalesAccess } from "@/lib/console/staff";
import {
  durationText,
  KIND_LABEL,
  SOURCE_LABEL,
  summarise,
  type Count,
  type Source,
  type TrackKind,
  type ViewRow,
} from "@/lib/portal/analytics-model";
import { createClient } from "@/lib/supabase/server";
import { ui } from "../ui";

export const metadata: Metadata = { title: "Analytics" };

type Props = PageProps<"/console/analytics">;

const PERIODS = [7, 30, 90] as const;

export default function AnalyticsPage(props: Props) {
  return (
    <main className={ui.wideMain}>
      <Suspense fallback={<p className={ui.lead}>Loading…</p>}>
        <Analytics {...props} />
      </Suspense>
    </main>
  );
}

const nairobiDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
/** The last `days` days in Nairobi, oldest first, and the moment the first one began. Read at request time. */
function period(days: number) {
  const now = new Date();
  const dayList = Array.from({ length: days }, (_, i) => nairobiDay(new Date(now.getTime() - (days - 1 - i) * 86400000)));
  return { dayList, sinceIso: new Date(`${dayList[0]}T00:00:00+03:00`).toISOString() };
}

const percent = (n: number) => `${Math.round(n * 100)}%`;
const DEVICE_LABEL: Record<string, string> = { phone: "Phone", tablet: "Tablet", desktop: "Computer" };

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-white px-4 py-3">
      <dt className="text-xs font-semibold tracking-[0.5px] text-muted uppercase">{label}</dt>
      <dd className="text-2xl font-bold text-lb-deep tabular-nums">{value}</dd>
      {note && <dd className="text-xs text-muted">{note}</dd>}
    </div>
  );
}

/** A ranked list with bars, for sources, countries, devices and pages. */
function Ranked({ title, rows, label = (k) => k }: { title: string; rows: Count[]; label?: (key: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className={`${ui.card} flex flex-col gap-3`}>
      <h2 className={ui.h2}>{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Nothing yet.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {rows.slice(0, 10).map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
              <span className="truncate text-body">{label(r.key)}</span>
              <span className="font-semibold text-ink tabular-nums">{r.count}</span>
              <span className="col-span-2 h-1.5 rounded-full bg-line-soft">
                <span className="block h-full rounded-full bg-lb" style={{ width: `${(r.count / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

async function Analytics({ searchParams }: Props) {
  const staff = await requireSalesAccess();
  const simple = staff.clientId !== null;
  const raw = (await searchParams).days;
  const days = PERIODS.find((p) => String(p) === raw) ?? 30;

  const { dayList, sinceIso } = period(days);

  const supabase = await createClient();
  const [{ data: rows }, { data: properties }, { count: leads }] = await Promise.all([
    supabase
      .from("page_views")
      .select("kind, path, source, country, device, visit_key, seconds, property_id, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(50000),
    supabase.from("properties").select("id, name"),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).gte("created_at", sinceIso),
  ]);
  const s = summarise((rows ?? []) as ViewRow[], dayList);
  const names = new Map((properties ?? []).map((p) => [p.id, p.name]));
  const peak = Math.max(1, ...s.byDay.map((d) => d.count));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className={ui.h1}>Analytics</h1>
          <p className={ui.lead}>
            Visits to the website, counted without cookies or anything that identifies a person. Times are Nairobi time.
          </p>
        </div>
        <nav className="flex gap-2" aria-label="Period">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={adminPath(`/analytics?days=${p}`)}
              aria-current={p === days ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-control border px-3 text-sm font-semibold ${
                p === days ? "border-lb bg-lb text-white" : "border-line-strong bg-white text-body hover:border-lb"
              }`}
            >
              {p} days
            </Link>
          ))}
        </nav>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-control border border-line bg-line sm:grid-cols-5">
        <Tile label="Visits" value={String(s.visits)} />
        <Tile label="Pages viewed" value={String(s.pageViews)} note={s.visits ? `${(s.pageViews / s.visits).toFixed(1)} a visit` : undefined} />
        <Tile label="Contact taps" value={String(s.contacts)} note={`${percent(s.contactRate)} of visits`} />
        <Tile label="Time on a page" value={durationText(s.medianSeconds)} note="median" />
        <Tile label="Leads logged" value={String(leads ?? 0)} note="in the pipeline" />
      </dl>

      <section className={`${ui.card} flex flex-col gap-3`}>
        <h2 className={ui.h2}>Visits a day</h2>
        <div className="flex h-36 items-end gap-[2px]" role="img" aria-label={`Page views per day over the last ${days} days`}>
          {s.byDay.map((d) => (
            <span
              key={d.key}
              title={`${shortDay(d.key)}: ${d.count} page ${d.count === 1 ? "view" : "views"}`}
              className="flex-1 rounded-t-[2px] bg-lb/80 hover:bg-lb"
              style={{ height: `${Math.max(2, (d.count / peak) * 100)}%`, opacity: d.count === 0 ? 0.25 : 1 }}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted">
          <span>{shortDay(dayList[0])}</span>
          <span>Most in a day: {peak === 1 && s.pageViews === 0 ? 0 : peak}</span>
          <span>{shortDay(dayList[dayList.length - 1])}</span>
        </div>
      </section>

      <section className={`${ui.card} flex flex-col gap-3`}>
        <h2 className={ui.h2}>Listings</h2>
        {s.listings.length === 0 ? (
          <p className="text-sm text-muted">No listing has been viewed in this period yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-line text-xs tracking-[0.5px] text-muted uppercase">
                  <th className="py-2 pr-3 font-semibold">Listing</th>
                  <th className="py-2 pr-3 font-semibold">Views</th>
                  <th className="py-2 pr-3 font-semibold">Time on page</th>
                  <th className="py-2 pr-3 font-semibold">WhatsApp</th>
                  <th className="py-2 pr-3 font-semibold">Calls</th>
                  <th className="py-2 font-semibold">All contact</th>
                </tr>
              </thead>
              <tbody>
                {s.listings.map((l) => (
                  <tr key={l.propertyId} className="border-b border-line-soft">
                    <td className="py-2 pr-3 text-ink">{names.get(l.propertyId) ?? "Removed listing"}</td>
                    <td className="py-2 pr-3">{l.views}</td>
                    <td className="py-2 pr-3">{durationText(l.medianSeconds)}</td>
                    <td className="py-2 pr-3">{l.whatsapp}</td>
                    <td className="py-2 pr-3">{l.calls}</td>
                    <td className="py-2 font-semibold text-lb-deep">{l.contacts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Ranked title="Where visitors came from" rows={s.sources} label={(k) => SOURCE_LABEL[k as Source] ?? k} />
        {!simple && (
          <Ranked
            title="Countries"
            rows={s.countries}
            label={(k) => (k === "Unknown" ? "Unknown" : (new Intl.DisplayNames(["en"], { type: "region" }).of(k) ?? k))}
          />
        )}
        {!simple && <Ranked title="Devices" rows={s.devices} label={(k) => DEVICE_LABEL[k] ?? k} />}
        {!simple && <Ranked title="Most viewed pages" rows={s.pages} />}
        <Ranked title="What visitors tapped" rows={s.actions} label={(k) => KIND_LABEL[k as TrackKind] ?? k} />
      </div>

      <p className="text-xs text-muted">
        Counting started on 17 Dec 2026. Visitors whose browser asks not to be tracked aren&apos;t counted, and link
        previews and search robots are left out, so real interest is a little higher than shown.
      </p>
    </>
  );
}
