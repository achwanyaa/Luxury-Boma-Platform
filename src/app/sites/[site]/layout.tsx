import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSite, SITES } from "@/lib/sites";

export function generateStaticParams() {
  return Object.keys(SITES).map((site) => ({ site }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/sites/[site]">): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  return {
    title: { default: site.name, template: `%s · ${site.name}` },
    description:
      "Industrial godowns with every key fact labelled and checked by LuxuryBoma.",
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
    <div className="flex min-h-screen flex-col bg-night text-night-ink">
      <Suspense fallback={<HeaderPlaceholder />}>
        <SiteHeader params={params} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense fallback={null}>
        <SiteFooter params={params} />
      </Suspense>
    </div>
  );
}

function HeaderPlaceholder() {
  return <header className="h-[72px] border-b border-night-line" aria-hidden="true" />;
}

async function SiteHeader({ params }: { params: Params }) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const navLink = "flex min-h-11 items-center px-2 text-[15px] font-semibold text-white hover:text-sky sm:px-3";

  return (
    <header className="border-b border-night-line">
      <div className="mx-auto flex min-h-[72px] max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-8">
        <Link href="/" aria-label={`${site.name} home`} className="flex flex-col py-1 leading-[1.1]">
          <span className="font-wordmark text-[20px] font-extrabold tracking-[2px] text-white">{site.wordmark}</span>
          <span className="text-[10px] font-semibold tracking-[3.5px] text-night-muted">{site.wordmarkSub}</span>
        </Link>
        <nav className="flex items-center gap-0.5">
          {/* A Fit check link is added with that page (milestone 5). */}
          <Link href="/properties" className={navLink}>
            Godowns
          </Link>
          <Link href="/how-we-check" className={`${navLink} max-md:hidden`}>
            How we check
          </Link>
          <Link href="/#services" className={`${navLink} max-md:hidden`}>
            Services
          </Link>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            className="ml-1 flex min-h-11 items-center gap-2 rounded-[2px] bg-sky px-3 text-[15px] font-bold whitespace-nowrap text-night hover:bg-sky-hover sm:ml-2 sm:px-4"
          >
            <ChatIcon />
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
        <div className="flex flex-[1_1_240px] flex-col gap-2 font-lb text-sm leading-[21px]">
          <span className="font-bold text-lb-on-night">Facts checked by LuxuryBoma</span>
          <span className="text-night-muted">Every key fact is labelled with how it was checked.</span>
          <Link href="/how-we-check" className="font-semibold text-sky hover:text-sky-hover">
            How we check
          </Link>
        </div>
      </div>
      <div className="border-t border-night-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 px-5 py-4 text-[13px] text-night-muted sm:px-8">
          <span>© 2026 {site.legalName}</span>
          <span className="font-lb">Powered by LuxuryBoma</span>
        </div>
      </div>
    </footer>
  );
}
