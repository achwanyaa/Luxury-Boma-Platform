import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminPath } from "@/lib/console/access";
import {
  CHANNEL_LABEL,
  contactLink,
  enquiryToInput,
  isDue,
  OPEN_STAGES,
  STAGE_LABEL,
  STAGES,
  type Channel,
  type Stage,
} from "@/lib/console/enquiry-form";
import { requireSalesAccess } from "@/lib/console/staff";
import { createClient } from "@/lib/supabase/server";
import { ui } from "../ui";
import { EnquiryEditor } from "./enquiry-editor";

export const metadata: Metadata = { title: "Leads" };

type Props = PageProps<"/console/leads">;

export default function LeadsPage(props: Props) {
  return (
    <main className={ui.wideMain}>
      <Suspense fallback={<p className={ui.lead}>Loading…</p>}>
        <Leads {...props} />
      </Suspense>
    </main>
  );
}

const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(
    new Date(`${iso.slice(0, 10)}T12:00:00Z`),
  );

/** Today in Nairobi, as an ISO date. */
const todayInNairobi = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

async function Leads({ searchParams }: Props) {
  const staff = await requireSalesAccess();
  const params = await searchParams;
  const view = typeof params.stage === "string" && ((STAGES as readonly string[]).includes(params.stage) || params.stage === "closed") ? params.stage : "open";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";

  const supabase = await createClient();
  let request = supabase
    .from("enquiries")
    .select(
      "id, client_id, property_id, name, contact, channel, interest, stage, next_step, next_step_on, notes, lost_reason, updated_at, created_at, closed_at, properties ( name )",
    )
    .order("updated_at", { ascending: false })
    .limit(300);
  if (query) {
    const safe = query.replace(/[%,()*]/g, " ");
    request = request.or(`name.ilike.%${safe}%,contact.ilike.%${safe}%,interest.ilike.%${safe}%`);
  }
  const [{ data: enquiries }, { data: properties }, clientsResult] = await Promise.all([
    request,
    supabase.from("properties").select("id, name, client_id, status").order("name"),
    staff.clientId ? Promise.resolve({ data: null }) : supabase.from("clients").select("id, name").order("name"),
  ]);
  const all = enquiries ?? [];
  const today = todayInNairobi();
  const counts = Object.fromEntries(STAGES.map((s) => [s, all.filter((e) => e.stage === s).length])) as Record<Stage, number>;
  const due = all.filter((e) => isDue(e.next_step_on, e.stage, today));

  const shown = all
    .filter((e) =>
      view === "open" ? (OPEN_STAGES as string[]).includes(e.stage) : view === "closed" ? !(OPEN_STAGES as string[]).includes(e.stage) : e.stage === view,
    )
    // Due and overdue first, then the most recently touched.
    .toSorted((a, b) => Number(isDue(b.next_step_on, b.stage, today)) - Number(isDue(a.next_step_on, a.stage, today)));

  const clients = clientsResult.data as { id: string; name: string }[] | null;
  const defaultClient = staff.clientId ?? clients?.[0]?.id ?? "";
  const propertyOptions = (properties ?? [])
    .filter((p) => p.status !== "draft" || !staff.clientId)
    .map((p) => ({ id: p.id, name: p.name, clientId: p.client_id }));
  const tab = (key: string, label: string, n?: number) => {
    const active = view === key;
    return (
      <Link
        key={key}
        href={adminPath(`/leads${key === "open" ? "" : `?stage=${key}`}`)}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-sm font-semibold ${
          active ? "border-lb bg-lb text-white" : "border-line-strong bg-white text-body hover:border-lb"
        }`}
      >
        {label}
        {n !== undefined && <span className={active ? "text-white/80" : "text-muted"}>{n}</span>}
      </Link>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className={ui.h1}>Leads</h1>
          <p className={ui.lead}>
            Every WhatsApp, call and email enquiry, from first message to keys.
            {due.length > 0 && <b className="text-fit-red"> {due.length} due today or overdue.</b>}
          </p>
        </div>
        <form action={adminPath("/leads")} className="flex gap-2">
          {view !== "open" && <input type="hidden" name="stage" value={view} />}
          <input name="q" defaultValue={query} placeholder="Search name, number, need" aria-label="Search leads" className={`${ui.input} w-56`} />
          <button type="submit" className={ui.secondaryButton}>
            Search
          </button>
        </form>
      </div>

      <details className={`${ui.card} group`} open={all.length === 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-lb font-bold text-lb-deep">
          + Log an enquiry
          <span aria-hidden="true" className="text-muted group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="pt-4">
          <EnquiryEditor
            initial={enquiryToInput({ client_id: defaultClient, channel: "whatsapp", stage: "new" })}
            clients={clients}
            properties={propertyOptions}
          />
        </div>
      </details>

      <nav className="flex flex-wrap gap-2" aria-label="Stages">
        {tab("open", "Open", OPEN_STAGES.reduce((n, s) => n + counts[s], 0))}
        {OPEN_STAGES.map((s) => tab(s, STAGE_LABEL[s], counts[s]))}
        {tab("closed", "Won and lost", counts.won + counts.lost)}
      </nav>

      {shown.length === 0 ? (
        <p className="text-body">{all.length === 0 ? "No enquiries logged yet." : "Nothing here."}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {shown.map((e) => {
            const link = contactLink(e.contact, e.channel);
            const dueNow = isDue(e.next_step_on, e.stage, today);
            return (
              <li key={e.id} className={`${ui.card} flex flex-col gap-3 ${dueNow ? "border-fit-red/50" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <b className="text-lg text-ink">{e.name}</b>
                      <span className="rounded-chip bg-lb-tint px-2 py-0.5 text-xs font-bold text-lb">{STAGE_LABEL[e.stage as Stage]}</span>
                      <span className="text-xs text-muted">{CHANNEL_LABEL[e.channel as Channel]}</span>
                    </span>
                    <span className="text-sm text-body">
                      {[e.properties?.name, e.interest].filter(Boolean).join(" · ") || "No property or need noted"}
                    </span>
                    {e.stage !== "won" && e.stage !== "lost" && (e.next_step || e.next_step_on) && (
                      <span className={`text-sm ${dueNow ? "font-semibold text-fit-red" : "text-muted"}`}>
                        Next: {e.next_step ?? "follow up"}
                        {e.next_step_on && ` by ${formatDay(e.next_step_on)}`}
                      </span>
                    )}
                    {e.stage === "lost" && e.lost_reason && <span className="text-sm text-muted">Lost: {e.lost_reason}</span>}
                  </div>
                  {link && (
                    <a href={link.href} className={`${ui.secondaryButton} flex items-center`}>
                      {link.label} {e.contact}
                    </a>
                  )}
                </div>
                <details>
                  <summary className="min-h-11 cursor-pointer text-sm font-semibold text-lb">Update</summary>
                  <div className="pt-3">
                    <EnquiryEditor
                      initial={enquiryToInput(e)}
                      clients={clients}
                      properties={propertyOptions}
                    />
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-xs text-muted">
        Delete an enquiry when the person asks to be forgotten, and clear out ones that went nowhere after 12 months, as the
        privacy notice promises.
      </p>
    </>
  );
}
