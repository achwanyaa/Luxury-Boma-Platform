import type { ReactNode } from "react";

// Layout for the privacy notice and terms: readable measure on paper.

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="bg-paper text-navy">
      <div className="mx-auto flex max-w-[760px] flex-col gap-6 px-5 py-14 sm:px-8 sm:py-20">
        <header className="flex flex-col gap-3 border-b-2 border-navy pb-6">
          <h1 className="display text-[48px] leading-[48px] tracking-[-1px] sm:text-[64px] sm:leading-[62px]">{title}</h1>
          <p className="text-sm text-muted">
            Last updated {updated}. We are reviewing this page with our advocate, so it may change; the date above will
            show when it does.
          </p>
        </header>
        <div className="flex flex-col gap-4 text-[16px] leading-[26px] [&_a]:font-semibold [&_a]:text-blue [&_a]:underline [&_h2]:pt-4 [&_h2]:text-[22px] [&_h2]:leading-7 [&_h2]:font-bold [&_li]:pl-1 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </article>
  );
}
