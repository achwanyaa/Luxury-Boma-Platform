import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProvenancePill, type Provenance } from "@/components/ProvenancePill";
import { getSite } from "@/lib/sites";

export const metadata: Metadata = {
  title: "How we check",
  description: "What each label on our godowns means, and the rules LuxuryBoma and we work to.",
};

// What each provenance label means and how it counts in a fit check. The
// wording must stay true to the independence rules (HANDOFF.md section 6):
// LuxuryBoma sets the labels; never claim the checking is independent.
const LABELS: { kind: Provenance; meaning: string; inFit: string }[] = [
  {
    kind: "measured",
    meaning: "LuxuryBoma measured it on site. The tool, the method and the date are on the record.",
    inFit: "Counts",
  },
  {
    kind: "from_drawings",
    meaning: "Read from a drawing or engineer's note that is named, with its revision and author.",
    inFit: "Counts",
  },
  {
    kind: "declared",
    meaning: "We told LuxuryBoma this, and it has not been checked yet. Ask to see proof at your visit.",
    inFit: "Counts, flagged as our word only",
  },
  {
    kind: "indicative",
    meaning: "An estimate, such as one worked out from a site layout. Close, not exact.",
    inFit: "Counts",
  },
  {
    kind: "not_found",
    meaning: "LuxuryBoma looked and found no record. A missing record does not mean all is clear.",
    inFit: "Not enough data",
  },
  {
    kind: "not_yet_checked",
    meaning: "Nobody has confirmed it yet. We show the gap rather than guess.",
    inFit: "Never counts",
  },
];

const RULES = [
  "We can't edit, hide or remove a verified fact. If we think one is wrong, we ask LuxuryBoma to correct it.",
  "Every correction keeps the earlier version, so you can see what changed and when.",
  "No godown goes live before a LuxuryBoma site visit, and we can't publish one ourselves.",
  "When the same person checked and reviewed a fact, the record says self-reviewed.",
];

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const eyebrow = "text-[11px] font-semibold tracking-[1.4px] uppercase";

const intro = (lister: string) =>
  `Before a godown goes live, LuxuryBoma visits it and labels every fact by how it is known. LuxuryBoma sets the labels, and ${lister} can't edit or hide a verified fact.`;

// Reads the site inside Suspense, so the rest of the page stays in the
// prerendered shell and the layout's metadata can stream with it.
async function Intro({ params }: Pick<PageProps<"/sites/[site]/how-we-check">, "params">) {
  const site = getSite((await params).site);
  if (!site) notFound();
  return <>{intro(site.name)}</>;
}

export default function HowWeCheck({ params }: PageProps<"/sites/[site]/how-we-check">) {
  return (
    <>
      <section className={`${wrap} flex flex-wrap items-end gap-x-16 gap-y-6 pt-16 pb-16 sm:pt-[72px] sm:pb-[72px]`}>
        <div className="flex flex-[1.4_1_520px] flex-col gap-3">
          <span className={`${eyebrow} text-night-muted`}>How we check</span>
          <h1 className="display text-[64px] leading-[60px] tracking-[-1px] text-white sm:text-[96px] sm:leading-[88px]">
            Six labels. One for every number.
          </h1>
        </div>
        <p className="flex-[1_1_320px] text-[18px] leading-[29px] text-night-soft">
          <Suspense fallback={intro("we")}>
            <Intro params={params} />
          </Suspense>
        </p>
      </section>

      <section className="bg-paper text-navy">
        <div className={`${wrap} flex flex-col gap-6 py-16`}>
          <h2 className="display text-[44px] leading-[46px] tracking-[-1px] sm:text-[48px] sm:leading-[50px]">What each label means</h2>
          <div className="flex flex-col">
            <div className="hidden border-b-2 border-navy pb-2 text-[11px] font-semibold tracking-[1.2px] text-muted uppercase sm:grid sm:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)_minmax(0,0.9fr)] sm:gap-6">
              <span>Label</span>
              <span>What it means</span>
              <span>In a fit check</span>
            </div>
            {LABELS.map((label) => (
              <div
                key={label.kind}
                className="grid grid-cols-1 gap-2 border-b border-paper-line py-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)_minmax(0,0.9fr)] sm:gap-6"
              >
                <span>
                  <ProvenancePill kind={label.kind} />
                </span>
                <span className="text-[16px] leading-6">{label.meaning}</span>
                <span className="text-[15px] leading-6 text-muted">
                  <span className="sm:hidden">In a fit check: </span>
                  {label.inFit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`${wrap} flex flex-col gap-10 py-16 sm:py-20`}>
        <div className="flex flex-col gap-2.5">
          <span className={`${eyebrow} text-night-muted`}>The rules we work to</span>
          <h2 className="display text-[48px] leading-[48px] tracking-[-1px] text-white sm:text-[64px] sm:leading-[64px]">What we can&apos;t do.</h2>
        </div>
        <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map((rule, i) => (
            <li key={rule} className="flex flex-col gap-3 border-t-2 border-white pt-4">
              <span className="display text-[56px] leading-[48px] text-sky">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-[18px] leading-7 text-night-ink">{rule}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-lb-deep text-white">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10`}>
          <div className="flex max-w-[700px] flex-col gap-1.5">
            <span className="font-lb text-[22px] font-extrabold">Every godown shows its labels</span>
            <span className="text-[16px] leading-6 text-lb-on-night">
              Each godown page lists every fact with its label, where it came from and when it was checked.
            </span>
          </div>
          <Link
            href="/properties"
            className="flex min-h-12 items-center rounded-[2px] bg-white px-5 text-[15px] font-bold text-lb-deep hover:bg-lb-tint"
          >
            See the godowns
          </Link>
        </div>
      </section>
    </>
  );
}
