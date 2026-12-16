import { cacheLife } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/portal/ListingCard";
import { ProvenancePill } from "@/components/ProvenancePill";
import {
  applyFilters,
  factByKey,
  locations,
  parseFilters,
  SIZE_BANDS,
  whatsappLink,
  type Fact,
  type PortalProperty,
} from "@/lib/portal/listing-model";
import { getPortalListings } from "@/lib/portal/listings";
import { getSite } from "@/lib/sites";

const SERVICES = [
  { title: "Fit-out", text: "Extra loading doors, offices, partitions and floor finishes." },
  { title: "Electrical", text: "Power upgrades, lighting and backup power." },
  { title: "Plumbing", text: "Water storage, rainwater harvesting and drainage." },
  { title: "Maintenance", text: "Roofing, painting and repairs after you move in." },
  { title: "Landscaping", text: "Yards, drainage and grounds." },
];

const LABELS = [
  ["measured", "Measured on site by LuxuryBoma, with the tool and date on record."],
  ["from_drawings", "Read from a named drawing, with its revision and author."],
  ["declared", "Our word, not yet checked. Ask to see proof at your visit."],
] as const;

const eyebrow = "text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase";
const field = "flex flex-col gap-0.5 border-paper-line px-4 py-3 sm:border-r";
const fieldLabel = "text-[11px] font-semibold tracking-[1px] text-muted uppercase";
const fieldSelect = "min-h-8 w-full bg-transparent text-[16px] font-semibold text-navy";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00Z`),
  );

/** One measured fact to show as the worked example, clear height first. */
function exampleFact(listings: PortalProperty[]): { property: PortalProperty; fact: Fact } | null {
  for (const key of ["clear_height", "floor_area", "loading_doors"]) {
    for (const property of listings) {
      const fact = factByKey(property, key);
      if (fact?.label === "measured") return { property, fact };
    }
  }
  return null;
}

// The page is cached as a whole: its content is the same for every visitor,
// and the listings inside refresh with their own cache tag.
export default async function PortalHome({ params }: PageProps<"/sites/[site]">) {
  "use cache";
  cacheLife("minutes");

  const site = getSite((await params).site);
  if (!site) notFound();

  const listings = await getPortalListings(site.slug);
  const featured = applyFilters(listings, parseFilters({})).slice(0, 3); // newest first
  const count = listings.length;
  const cover = featured.find((p) => p.photos.length > 0)?.photos[0];
  const example = exampleFact(listings);

  return (
    <>
      {/* Hero: the promise, over the newest godown's photo, and the search most visitors came for. */}
      <section className="relative flex min-h-[600px] flex-col">
        {cover ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- Storage URLs; sized by CSS */}
            <img src={cover.url} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
            {/* Keeps any photo dark enough for the white search bar and heading box to sit on. */}
            <div className="absolute inset-0 bg-night/45" aria-hidden="true" />
          </>
        ) : (
          <div className="photo-night absolute inset-0" aria-hidden="true" />
        )}
        <div className="relative mx-auto mt-auto flex w-full max-w-[1240px] flex-col gap-5 px-5 pt-24 pb-10 sm:px-8 sm:pb-12">
          <div className="flex max-w-[760px] flex-col gap-3.5 bg-night/90 p-6 sm:p-8">
            <span className={eyebrow}>Industrial godowns · Nairobi and surrounds</span>
            <h1 className="display text-[56px] leading-[54px] tracking-[-1px] text-white sm:text-[84px] sm:leading-[80px]">
              Measured before it&apos;s listed.
            </h1>
            <p className="max-w-[600px] text-[17px] leading-[27px] text-night-soft sm:text-[18px] sm:leading-[28px]">
              Every floor area, clear height and loading door carries a label that says how we know it. LuxuryBoma sets
              the labels, and we can&apos;t change them.
            </p>
          </div>

          <Form action="/properties" className="flex max-w-[920px] flex-col overflow-hidden rounded-[2px] bg-white sm:flex-row">
            <label className={`${field} flex-1 border-b sm:border-b-0`}>
              <span className={fieldLabel}>Deal</span>
              <select name="deal" defaultValue="" className={fieldSelect}>
                <option value="">To let or buy</option>
                <option value="lease">To let</option>
                <option value="sale">For sale</option>
              </select>
            </label>
            {locations(listings).length > 1 && (
              <label className={`${field} flex-1 border-b sm:border-b-0`}>
                <span className={fieldLabel}>Area</span>
                <select name="location" defaultValue="" className={fieldSelect}>
                  <option value="">Any area</option>
                  {locations(listings).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className={`${field} flex-1`}>
              <span className={fieldLabel}>Floor area</span>
              <select name="size" defaultValue="" className={fieldSelect}>
                <option value="">Any size</option>
                {SIZE_BANDS.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="min-h-16 bg-blue px-8 text-[16px] font-bold text-white hover:bg-blue-hover">
              {count > 0 ? `Show ${count} ${count === 1 ? "godown" : "godowns"}` : "Find godowns"}
            </button>
          </Form>
        </div>
      </section>

      {/* Numbers first: the newest godowns. */}
      <section className="mx-auto flex max-w-[1240px] flex-col gap-9 px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5">
            <span className={eyebrow}>
              Available now and soon
              {featured.some((p) => p.sample) && <span className="text-night-amber"> · sample data, not real</span>}
            </span>
            <h2 className="display text-[48px] leading-[48px] tracking-[-1px] text-white sm:text-[56px] sm:leading-[56px]">
              Numbers first.
            </h2>
          </div>
          {count > 0 && (
            <Link href="/properties" className="flex min-h-11 items-center text-[15px] font-bold text-sky hover:text-sky-hover">
              All {count} {count === 1 ? "godown" : "godowns"}
            </Link>
          )}
        </div>

        {featured.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((property) => (
              <ListingCard key={property.slug} property={property} siteName={site.name} whatsapp={site.whatsapp} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3 border border-dashed border-night-control p-7">
            <h3 className="text-xl font-bold text-white">Our first listings are being checked</h3>
            <p className="max-w-[600px] leading-[25px] text-night-soft">
              We list a godown only after LuxuryBoma has visited the site and checked its facts. Tell us the size, area
              and date you need, and we&apos;ll contact you when a godown is ready.
            </p>
            <a
              href={whatsappLink(site.whatsapp, site.name)}
              className="flex min-h-12 items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
            >
              Tell us what you need
            </a>
          </div>
        )}
      </section>

      {/* How to read the numbers, on paper. */}
      <section className="bg-paper text-navy">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-9 px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex max-w-[760px] flex-col gap-2.5">
            <span className="text-[11px] font-semibold tracking-[1.4px] text-muted uppercase">How to read our numbers</span>
            <h2 className="display text-[44px] leading-[46px] tracking-[-1px] sm:text-[56px] sm:leading-[56px]">
              Every number shows its working.
            </h2>
          </div>

          {example && (
            <div className="flex flex-wrap items-center gap-x-12 gap-y-5 border-t-2 border-b border-t-navy border-b-paper-rule py-7">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-semibold text-muted">
                  {example.fact.name} · {example.property.name}
                </span>
                <span className="display text-[88px] leading-[80px] tracking-[-1px] sm:text-[120px] sm:leading-[104px]">
                  {example.fact.display}
                </span>
              </div>
              <div className="flex flex-[1_1_340px] flex-col items-start gap-3">
                <ProvenancePill kind="measured" />
                <span className="text-[18px] leading-7">
                  {[example.fact.method, example.fact.checkedOn && `by LuxuryBoma, on ${formatDate(example.fact.checkedOn)}`]
                    .filter(Boolean)
                    .join(", ")}
                  .
                </span>
                <span className="text-[15px] text-muted">If this number ever changes, the earlier one stays on the record.</span>
              </div>
            </div>
          )}

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {LABELS.map(([kind, text]) => (
              <div key={kind} className="flex flex-col items-start gap-2.5">
                <ProvenancePill kind={kind} />
                <span className="text-[15px] leading-[23px]">{text}</span>
              </div>
            ))}
            <div className="flex flex-col gap-2.5">
              <Link href="/how-we-check" className="flex min-h-6 items-center text-[15px] font-bold text-blue hover:text-blue-hover">
                All six labels, explained
              </Link>
              <span className="text-[15px] leading-[23px] text-muted">Including indicative, not found and not yet checked.</span>
            </div>
          </div>
        </div>
      </section>

      {/* After you move in */}
      <section id="services" className="mx-auto flex max-w-[1240px] scroll-mt-4 flex-wrap items-start gap-10 px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-[1_1_320px] flex-col gap-2.5">
          <span className={eyebrow}>After you move in</span>
          <h2 className="display text-[44px] leading-[46px] tracking-[-1px] text-white sm:text-[48px] sm:leading-[50px]">
            One team for the building.
          </h2>
          <p className="max-w-[440px] text-[15px] leading-[24px] text-night-soft">
            {site.legalName} fits out and maintains the godowns it lets and sells, so the changes you need are quoted
            and done by one team.
          </p>
        </div>
        <div className="grid flex-[1.6_1_520px] grid-cols-1 gap-px border border-night-line bg-night-line sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, i) => (
            // The last of the five spans the gap, so no empty cell shows.
            <div key={service.title} className={`flex flex-col gap-1.5 bg-night p-5 ${i === SERVICES.length - 1 ? "sm:col-span-2" : ""}`}>
              <span className="text-[17px] font-bold text-white">{service.title}</span>
              <span className="text-sm leading-[21px] text-night-muted">{service.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-sky text-night">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8">
          <h2 className="display max-w-[640px] text-[40px] leading-[42px] tracking-[-1px] sm:text-[48px] sm:leading-[50px]">
            Tell us the size and when. We&apos;ll reply on WhatsApp.
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={whatsappLink(site.whatsapp, site.name)}
              className="flex min-h-12 items-center rounded-[2px] bg-night px-5 text-[16px] font-bold text-white hover:bg-night-raised"
            >
              WhatsApp {site.phone}
            </a>
            <a
              href={site.phoneHref}
              className="flex min-h-12 items-center rounded-[2px] border-2 border-night px-5 text-[16px] font-bold text-night"
            >
              Call
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
