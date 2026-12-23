import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LegalPage } from "@/components/portal/LegalPage";
import { getSite } from "@/lib/sites";

// DRAFT for the advocate's review (Tete, 17 Dec 2026). Written to match what
// the site actually does: no accounts, no forms that store data, cookieless
// analytics, and enquiries that go straight to Realogic by WhatsApp, email or
// phone. Change it whenever that changes (accounts, saved searches, leads).

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy notice",
  description: "What this website collects, why, and your rights under Kenya's Data Protection Act, 2019.",
};

async function Privacy({ params }: PageProps<"/sites/[site]/privacy">) {
  const site = getSite((await params).site);
  if (!site) notFound();
  return (
    <LegalPage title="Privacy notice" updated="17 December 2026">
      <p>
        This notice explains what personal data this website handles, why, and what you can ask of us. It is written
        under Kenya&apos;s Data Protection Act, 2019.
      </p>

      <h2>Who we are</h2>
      <p>
        {site.legalName} (&ldquo;we&rdquo;), {site.postalAddress}, Kenya, lets and sells the properties on this
        website and decides how enquiries are handled. LuxuryBoma builds and runs the website for us and processes data
        only on our instructions.
      </p>

      <h2>What this website collects</h2>
      <ul>
        <li>
          <b>Nothing you type is stored by the website.</b> The viewing form writes a message for you and opens
          WhatsApp or your email app. The message reaches us only if you send it.
        </li>
        <li>
          <b>Visit statistics.</b> We count visits ourselves and with Vercel Web Analytics: the pages and listings
          viewed, how long a page stays open, which contact buttons are tapped, the site you came from, your country and
          your type of device. Neither sets cookies or keeps your IP address, and nothing we keep identifies you. To group
          the pages of one visit, your browser holds a random number until you close the tab. If your browser asks
          sites not to track it (Do Not Track or Global Privacy Control), we don&apos;t count your visit.
        </li>
        <li>
          <b>Your currency choice</b> is remembered in your own browser, on your device. We never receive it.
        </li>
        <li>
          <b>Server logs.</b> Our hosting providers keep short-lived technical logs, such as IP addresses, to run the
          service and keep it secure.
        </li>
      </ul>

      <h2>When you contact us</h2>
      <p>
        If you WhatsApp, call or email us, we receive what you send: usually your name, phone number or email address
        and what you are looking for. Our sales team notes your enquiry (your name, how to reach you, what you need and
        the next step) in our own system so nobody is forgotten. We use it only to answer you, arrange viewings and, if
        you go ahead, prepare a lease or sale. We keep enquiries that do not lead to a deal for no longer than 12 months, and records of a lease
        or sale for as long as the law requires.
      </p>
      <p>
        Our legal basis is your request: you contacted us and asked us to act. We do not sell your data or use it for
        advertising, and we will not send you marketing unless you ask for it.
      </p>

      <h2>Who else handles it</h2>
      <ul>
        <li>Vercel Inc. hosts the website (servers outside Kenya, including in the United States).</li>
        <li>
          Supabase Inc. stores our listings, photos, videos and our sales team&apos;s enquiry notes (servers in the European
          Union). LuxuryBoma runs this for us and can see these notes only to keep the system working.
        </li>
        <li>WhatsApp (Meta) and Google (Gmail) carry the messages you choose to send us.</li>
      </ul>
      <p>
        Where data leaves Kenya, we rely on these providers&apos; published safeguards for transfers, as the Act requires.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask us what personal data we hold about you, ask us to correct or delete it, object to how we use it, or
        ask for a copy. Write to <a href={`mailto:${site.email}`}>{site.email}</a> or WhatsApp us on {site.phone}. We
        will reply within 30 days. If you are unhappy with our answer, you can complain to the Office of the Data
        Protection Commissioner at <a href="https://www.odpc.go.ke">odpc.go.ke</a>.
      </p>
    </LegalPage>
  );
}

export default function PrivacyPage(props: PageProps<"/sites/[site]/privacy">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-paper" />}>
      <Privacy {...props} />
    </Suspense>
  );
}
