import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CurrencyProvider, CurrencySelect, FxBridge } from "@/components/portal/Currency";
import { Tracker } from "@/components/portal/Tracker";
import { getFxTable } from "@/lib/portal/fx";
import { landingPages, landingPath } from "@/lib/portal/landing";
import { getPortalListings } from "@/lib/portal/listings";
import { landingHeading, sharePicture } from "@/lib/portal/seo";
import { getSite, SITES } from "@/lib/sites";

export function generateStaticParams() {
  return Object.keys(SITES).map((site) => ({ site }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/sites/[site]">): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  const share = { url: sharePicture(site), width: 1200, height: 630, alt: `${site.name}: godowns, apartments and houses` };
  return {
    metadataBase: new URL(site.url),
    title: { default: site.name, template: `%s · ${site.name}` },
    description: `Godowns, apartments and houses to let and for sale in and around Nairobi, from ${site.name}.`,
    openGraph: { type: "website", siteName: site.name, locale: "en_KE", images: [share] },
    twitter: { card: "summary_large_image" },
  };
}

function ChatIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

type Params = LayoutProps<"/sites/[site]">["params"];

// The layout itself never awaits params: the header and footer read the site
// inside their own Suspense boundaries, so navigations stay instant.
export default function PortalLayout({
  children,
  params,
}: LayoutProps<"/sites/[site]">) {
  return (
    <CurrencyProvider>
      <div className="flex min-h-screen flex-col bg-night text-night-ink">
        <Suspense fallback={<HeaderPlaceholder />}>
          <SiteHeader params={params} />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={null}>
          <SiteFooter params={params} />
        </Suspense>
        <Suspense fallback={null}>
          <FxRates />
        </Suspense>
        {/* Vercel Web Analytics: page views, referrers, countries and devices, counted without cookies. */}
        <Analytics />
        <Suspense fallback={null}>
          <Tracker />
        </Suspense>
      </div>
    </CurrencyProvider>
  );
}

/** The day's exchange rates, handed to the currency picker once read. */
async function FxRates() {
  return <FxBridge fx={await getFxTable()} />;
}

function HeaderPlaceholder() {
  return <header className="h-[72px] border-b border-night-line" aria-hidden="true" />;
}

async function SiteHeader({ params }: { params: Params }) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const navLink = "flex min-h-11 items-center px-1.5 text-[14px] font-semibold text-white hover:text-sky sm:px-3 sm:text-[15px]";

  return (
    <header className="border-b border-night-line">
      <div className="mx-auto flex min-h-[72px] max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-8">
        <Link href="/" aria-label={`${site.name} home`} className="flex flex-col py-1 leading-[1.1]">
          <span className="font-wordmark text-[18px] font-extrabold tracking-[1.5px] text-white sm:text-[20px] sm:tracking-[2px]">{site.wordmark}</span>
          <span className="text-[10px] font-semibold tracking-[2.8px] text-night-muted sm:tracking-[3.5px]">{site.wordmarkSub}</span>
        </Link>
        <nav className="flex items-center gap-0.5">
          <Link href="/properties?type=godown" className={navLink}>
            Godowns
          </Link>
          <Link href="/properties?type=apartment" className={`${navLink} max-md:hidden`}>
            Apartments
          </Link>
          <Link href="/properties?type=house" className={`${navLink} max-md:hidden`}>
            Houses
          </Link>
          <Link href="/properties" className={`${navLink} md:hidden`}>
            All
          </Link>
          <CurrencySelect className="ml-1 max-sm:hidden" />
          <a
            href={`https://wa.me/${site.whatsapp}`}
            className="ml-1 flex min-h-11 items-center gap-2 rounded-[2px] bg-sky px-3 text-[14px] font-bold whitespace-nowrap text-night hover:bg-sky-hover sm:ml-2 sm:px-4 sm:text-[15px]"
          >
            {/* No room for the icon beside the word on a phone. */}
            <span className="max-sm:hidden">
              <ChatIcon />
            </span>
            WhatsApp<span className="max-sm:hidden"> us</span>
          </a>
        </nav>
      </div>
    </header>
  );
}

async function SiteFooter({ params }: { params: Params }) {
  const site = getSite((await params).site);
  if (!site) notFound();
  // The searches that have something to show, so every search page is one tap from any other page.
  const searches = landingPages(await getPortalListings(site.slug)).slice(0, 12);

  return (
    <footer id="contact" className="border-t border-night-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap gap-x-10 gap-y-7 px-5 pt-10 pb-8 sm:px-8">
        <div className="flex flex-[2_1_320px] flex-col gap-2.5">
          <span className="font-wordmark text-lg font-extrabold tracking-[0.4px] text-white uppercase">{site.legalName}</span>
          <span className="text-sm leading-[21px] text-night-muted">{site.tagline}</span>
        </div>
        <div className="flex flex-[1_1_220px] flex-col gap-2 text-sm leading-[21px]">
          <span className="font-bold text-white">Contact</span>
          <a href={site.phoneHref} className="text-sky hover:text-sky-hover">
            {site.phone}
          </a>
          <a href={`mailto:${site.email}`} className="text-sky hover:text-sky-hover">
            {site.email}
          </a>
          <span className="text-night-muted">{site.postalAddress}, Kenya</span>
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-2 text-sm leading-[21px]">
          <span className="font-bold text-white">Browse</span>
          <Link href="/properties?type=godown" className="text-sky hover:text-sky-hover">
            Godowns
          </Link>
          <Link href="/properties?type=apartment" className="text-sky hover:text-sky-hover">
            Apartments
          </Link>
          <Link href="/properties?type=house" className="text-sky hover:text-sky-hover">
            Houses
          </Link>
          <Link href="/#services" className="text-sky hover:text-sky-hover">
            Services
          </Link>
          <label className="flex items-center gap-2 pt-1 text-night-muted sm:hidden">
            Prices in <CurrencySelect />
          </label>
        </div>
        {searches.length > 0 && (
          <div className="flex flex-[1_1_220px] flex-col gap-2 text-sm leading-[21px]">
            <span className="font-bold text-white">Listed now</span>
            {searches.map((search) => (
              <Link key={landingPath(search)} href={landingPath(search)} className="text-sky hover:text-sky-hover">
                {landingHeading(search)}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-night-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 px-5 py-4 text-[13px] text-night-muted sm:px-8">
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span>© 2026 {site.legalName}</span>
            <Link href="/privacy" className="hover:text-sky">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-sky">
              Terms of use
            </Link>
          </span>
          <span className="font-lb">
            Powered by <span className="font-semibold text-lb-on-night">LuxuryBoma</span> · website, photos, video and 3D tours
          </span>
        </div>
      </div>
    </footer>
  );
}
