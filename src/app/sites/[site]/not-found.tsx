import Link from "next/link";

// Shown inside the portal's header and footer when a godown or page isn't
// there: most often a shared link to a godown that has since been let, sold
// or paused. Next.js marks this page noindex.
export default function PortalNotFound() {
  return (
    <section className="mx-auto flex max-w-[1240px] flex-col items-start gap-4 px-5 pt-16 pb-24 sm:px-8">
      <span className="text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase">Not listed</span>
      <h1 className="display text-[56px] leading-[54px] tracking-[-1px] text-white sm:text-[80px] sm:leading-[76px]">
        This godown isn&apos;t listed right now.
      </h1>
      <p className="max-w-[560px] text-[17px] leading-[27px] text-night-soft">
        It may have been let or sold, or the link may be mistyped. See the godowns we have now, or message us and
        we&apos;ll tell you what&apos;s coming up.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Link
          href="/properties"
          className="flex min-h-12 items-center rounded-[2px] bg-sky px-5 text-[15px] font-bold text-night hover:bg-sky-hover"
        >
          See all godowns
        </Link>
        <Link
          href="/"
          className="flex min-h-12 items-center rounded-[2px] border border-night-border px-5 text-[15px] font-bold text-white hover:border-sky"
        >
          Home page
        </Link>
      </div>
    </section>
  );
}
