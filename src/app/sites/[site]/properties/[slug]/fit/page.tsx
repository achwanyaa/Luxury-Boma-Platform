import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RowResultText, VERDICT_ON_NIGHT, VerdictTag } from "@/components/portal/FitBits";
import { PropertyPhoto } from "@/components/portal/PropertyPhoto";
import { ProvenancePill } from "@/components/ProvenancePill";
import { checkFit, fitWhatsappText, INDUSTRY_KEY, rowsByConcern, verdictReason, VERDICT_LABEL } from "@/lib/portal/fit";
import { getIndustries, getPortalProperty } from "@/lib/portal/listings";
import { getSite } from "@/lib/sites";

type Props = PageProps<"/sites/[site]/properties/[slug]/fit">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  const property = site ? await getPortalProperty(site.slug, slug) : null;
  if (!property) return { title: "Godown not found" };
  return {
    title: `Fit check · ${property.name}`,
    description: `Does ${property.name} meet what your industry needs? Checked against facts labelled by LuxuryBoma.`,
    // One page per industry would only repeat the godown page for search engines.
    robots: { index: false },
  };
}

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const eyebrow = "text-[11px] font-semibold tracking-[1.4px] uppercase";

async function FitCheck({ params, searchParams }: Props) {
  const { site: siteSlug, slug } = await params;
  const site = getSite(siteSlug);
  if (!site) notFound();
  const [property, industries] = await Promise.all([getPortalProperty(site.slug, slug), getIndustries(site.slug)]);
  if (!property) notFound();

  const wanted = (await searchParams).industry;
  const key = typeof wanted === "string" && INDUSTRY_KEY.test(wanted) ? wanted : null;
  const fits = industries.map((industry) => checkFit(property, industry));
  const chosen = fits.find((f) => f.industry.key === key) ?? null;
  const base = `/properties/${property.slug}`;

  return (
    <>
      <section className={`${wrap} flex flex-col gap-8 pt-10 pb-14`}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-[760px] flex-col gap-2.5">
            <span className={`${eyebrow} text-night-muted`}>
              Fit check{property.sample && <span className="text-night-amber"> · sample data and needs, not real</span>}
            </span>
            <h1 className="display text-[52px] leading-[50px] tracking-[-1px] text-white sm:text-[80px] sm:leading-[76px]">
              Will {property.name} work for you?
            </h1>
          </div>
          <Link href={base} className="flex items-center gap-3 border border-night-line py-2 pr-4 pl-2 hover:border-sky">
            <PropertyPhoto property={property} className="h-12 w-16!" tone="night" />
            <span className="flex flex-col text-sm">
              <b className="text-white">{property.name}</b>
              <span className="text-sky">Back to the godown</span>
            </span>
          </Link>
        </div>

        {fits.length === 0 ? (
          <p className="max-w-[640px] text-[17px] leading-7 text-night-soft">
            Fit checks are being set up. Message us on WhatsApp and tell us what you&apos;ll use the space for, and
            we&apos;ll tell you how this godown measures up.
          </p>
        ) : (
          <nav aria-label="What will you use it for?" className="flex flex-col gap-3">
            <span className={`${eyebrow} text-night-muted`}>What will you use it for?</span>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {fits.map((fit) => {
                const active = fit.industry.key === key;
                return (
                  <li key={fit.industry.key}>
                    <Link
                      // Jumps to the answer, which sits below the choices on a phone.
                      href={`${base}/fit?industry=${fit.industry.key}#verdict`}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-full min-h-[120px] flex-col gap-2 border p-4 ${
                        active ? "border-sky bg-sky text-night" : "border-night-line bg-night-raised hover:border-sky"
                      }`}
                    >
                      <b className={`text-[17px] ${active ? "text-night" : "text-white"}`}>{fit.industry.name}</b>
                      {fit.industry.description && (
                        <span className={`text-sm leading-5 ${active ? "text-night" : "text-night-muted"}`}>{fit.industry.description}</span>
                      )}
                      <span className="mt-auto">
                        <VerdictTag verdict={fit.verdict} className={active ? "text-night!" : ""} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </section>

      {chosen && (
        <>
          <section id="verdict" className="scroll-mt-2 border-t border-night-line">
            <div className={`${wrap} flex flex-wrap items-end gap-x-12 gap-y-5 py-12`}>
              <div className="flex flex-[1_1_560px] flex-col gap-2.5">
                <span className={`${eyebrow} ${VERDICT_ON_NIGHT[chosen.verdict]}`}>For {chosen.industry.name}</span>
                <h2 className="display text-[64px] leading-[60px] tracking-[-1px] text-white sm:text-[112px] sm:leading-[100px]">
                  {VERDICT_LABEL[chosen.verdict]}.
                </h2>
              </div>
              <p className="flex-[1_1_300px] text-[18px] leading-7 text-night-soft">{verdictReason(chosen)}</p>
            </div>
          </section>

          <section className="bg-paper text-navy">
            <div className={`${wrap} flex flex-col gap-8 py-14`}>
              <div className="flex flex-col">
                <div className="hidden border-b-2 border-navy pb-2 text-[11px] font-semibold tracking-[1.2px] text-muted uppercase md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,0.9fr)] md:gap-6">
                  <span>What {chosen.industry.name} usually needs</span>
                  <span>{property.name}</span>
                  <span>Result</span>
                  <span>How we know</span>
                </div>
                {rowsByConcern(chosen.rows).map((row) => (
                  <div
                    key={row.requirement.specKey}
                    className="grid grid-cols-1 gap-2 border-b border-paper-line py-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,0.9fr)] md:gap-6"
                  >
                    <span className="text-[16px] font-semibold">{row.requirement.needText}</span>
                    <span className="text-[16px]">
                      <span className="text-muted md:hidden">Has: </span>
                      {row.fact?.display ?? "No record"}
                    </span>
                    <RowResultText row={row} />
                    <span>{row.fact && <ProvenancePill kind={row.fact.label} />}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(fitWhatsappText(site.name, property, chosen))}`}
                  className="flex min-h-12 items-center rounded-[2px] bg-night px-5 text-[15px] font-bold text-white hover:bg-night-raised"
                >
                  {chosen.verdict === "fits_with_changes" ? "Ask for a fit-out quote on WhatsApp" : "Send this to us on WhatsApp"}
                </a>
                <a
                  href={site.phoneHref}
                  className="flex min-h-12 items-center rounded-[2px] border-2 border-navy px-5 text-[15px] font-bold text-navy"
                >
                  Call {site.phone}
                </a>
              </div>

              <p className="max-w-[880px] border-t border-paper-rule pt-5 text-sm leading-[22px] text-muted">
                <b className="text-navy">How the answer is reached.</b> Any need that can&apos;t be met makes it{" "}
                <b className="text-navy">Does not fit</b>. Otherwise, any fact nobody has checked makes it{" "}
                <b className="text-navy">Not enough data</b>. Otherwise, a gap we can fix makes it{" "}
                <b className="text-navy">Fits with changes</b>. Only when every need is met is it <b className="text-navy">Fits</b>.
                The needs are typical for the industry; yours may differ, so bring your engineer to the visit.{" "}
                <Link href="/how-we-check" className="font-semibold text-blue hover:text-blue-hover">
                  How we check
                </Link>
              </p>
            </div>
          </section>
        </>
      )}
    </>
  );
}

export default function FitPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className={`${wrap} py-10`} aria-busy="true">
          <div className="h-[300px] animate-pulse bg-night-raised" />
        </div>
      }
    >
      <FitCheck {...props} />
    </Suspense>
  );
}
