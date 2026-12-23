import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LegalPage } from "@/components/portal/LegalPage";
import { getSite } from "@/lib/sites";

// DRAFT for the advocate's review (Tete, 17 Dec 2026). Listings are offers to
// talk, not contracts; calculators and converted prices are estimates.

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of use",
  description: "The terms for using this website, its listings, prices and estimates.",
};

async function Terms({ params }: PageProps<"/sites/[site]/terms">) {
  const site = getSite((await params).site);
  if (!site) notFound();
  return (
    <LegalPage title="Terms of use" updated="17 December 2026">
      <p>
        This website belongs to {site.legalName}. By using it you agree to these terms. If you do not agree, please do
        not use it.
      </p>

      <h2>Listings</h2>
      <p>
        Every property listed here is one we have the right to let or sell. A listing is an invitation to talk to us, not
        an offer that you can accept online. Prices, availability and details can change, and a property may be let or
        sold before the listing is removed. Nothing is agreed until a lease or sale agreement is signed by both sides.
      </p>
      <p>
        We describe each property as accurately as we can from the information we have. Sizes and other details may be
        approximate. Please check anything that matters to your decision at your viewing, and with your own surveyor,
        engineer or advocate where needed.
      </p>

      <h2>Estimates and currency</h2>
      <p>
        The rent calculator, the mortgage estimate and prices shown in other currencies are estimates for guidance only.
        They are worked out from public market and bank figures named beside them, which can be out of date. They are
        not quotes, loan offers or financial advice. Your bank sets any mortgage rate and fees. We quote, let and sell in
        the currency stated on the listing.
      </p>

      <h2>No payments here</h2>
      <p>
        You cannot pay for anything on this website, and we will never ask you to pay a deposit or fee through a link.
        If anyone does, do not pay; contact us on {site.phone} to check.
      </p>

      <h2>Photos, videos and tours</h2>
      <p>
        The photos, videos, 3D tours, floor plans and text on this website are ours or used with permission. You may
        share links to them, but not copy or reuse them without our written permission.
      </p>

      <h2>Liability</h2>
      <p>
        We provide this website as it is. As far as the law allows, we are not liable for loss arising from relying on
        it without confirming the details with us. Nothing in these terms limits rights you have under Kenyan consumer
        protection law.
      </p>

      <h2>Privacy and law</h2>
      <p>
        Our <Link href="/privacy">privacy notice</Link> explains how we handle personal data. These terms are governed by
        the laws of Kenya. Questions: <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </LegalPage>
  );
}

export default function TermsPage(props: PageProps<"/sites/[site]/terms">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-paper" />}>
      <Terms {...props} />
    </Suspense>
  );
}
