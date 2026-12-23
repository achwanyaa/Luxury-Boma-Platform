# Handoff to Claude Code: LuxuryBoma platform, Realogic first

Written 11 Nov 2026. Read this whole file before changing anything. Then read `AGENTS.md` (Next.js 16 has breaking changes; its docs ship in `node_modules/next/dist/docs/`).

## 1. What this is

One Next.js app and one Supabase database that serve many clients. The first client is Realogic. LuxuryBoma builds and runs each client's site (website, photos, video, 3D tours) and staff enter the listings in the console.

**17 Dec 2026, Tete's decision: the Realogic portal no longer shows any verification.** Realogic lists godowns (its focus), apartments and houses, to let and for sale, all of which it has the right to sell. The public site shows only the details that are filled in, with no labels, "how we check" page or "Verified by LuxuryBoma" claims; the footer keeps "Powered by LuxuryBoma". The database still records a label per fact (rules in section 6 still hold there), but the portal ignores labels except to hide facts that are "not yet checked" or "not found".

**Who is who**

- **LuxuryBoma**: Tete's company. Owns the platform and the verification work (measurements, scans, checks, the verification record, anonymised data). Licenses the platform to clients for flat fees. Takes no shares in and no revenue share from a client's sales.
- **Realogic Properties Limited**: first client. Subsidiary of Sketch3D Ltd, a Kenyan architectural firm. Built most of the godowns (warehouses) it sells and leases. Owns its properties, listings, prices and leads.
- **Sketch3D Ltd**: designed the godowns and owns copyright in the drawings.
- **Tete**: founder of LuxuryBoma, also holds a personal stake in Realogic. On 25 Nov 2026 Tete decided the site will not mention this (see rule 5 in section 6).

**Not building:** payments or escrow, rent management, accounting.

## 2. Current state

Last updated 23 Nov 2026:

| Thing | State |
| --- | --- |
| GitHub | `https://github.com/achwanyaa/Luxury-Boma-Platform` (renamed from `Realogic` in Nov 2026; the old address redirects), branch `main`. Everything up to the console build plan is committed and pushed. Tete may switch the repo to private; until then treat it as public. |
| Local folder | `C:\Users\sajim\Desktop\Realogic` (Windows, PowerShell). |
| Supabase project | ref `dlgqgtyiqclyduxkckgi`. API keys work (new `sb_publishable_` / `sb_secret_` format). **16 migrations are applied**: the first 4 on 11 Nov 2026, then on 25 Nov 2026 the video media kind, the public `property-media` bucket (photos and video, staff-only writes) and the private `property-documents` bucket (staff-only, read through 5-minute signed links), then on 17 Dec 2026 property types with `spec_definitions.applies_to`, the residential facts and `market_rates`, the `floor_plan` media kind, then the investment rates, the `enquiries` pipeline table, tightened rights on the two new tables, column-level rights that hide a property's address and exact point from the public, the security advisor fix, and `page_views` for the console's analytics, then on 23 Dec 2026 the public-reads one below. The 17 Dec ones were applied through the Supabase Management API (`/v1/projects/{ref}/database/query`, each in a transaction that also writes the `supabase_migrations.schema_migrations` row, so `db push` sees them as applied) with a one-day personal access token Tete put in the local `.env`; the token is to be revoked after use. The API sees the 14 catalogue rows; anon is refused on clients, staff, buyers, events and audit. The real Realogic `clients` row is in (id `8342d565-ad5d-42e6-8795-d48e669ebcd6`). Types are generated in `src/lib/supabase/database.types.ts`. The repo folder is linked (`npx supabase link`). The current CLI targets a local stack by default: pass `--remote` to `db push` and `gen types`; it uses a temporary login role, so no database password is needed. Security advisor run 17 Dec 2026: 0 errors, 4 warnings, all accepted or plan-bound: `get_site_client` callable by anon and authenticated (the portal needs it), `register_interest` by authenticated (buyers), and leaked-password protection (needs the Supabase Pro plan). Auth settings changed on 17 Dec 2026 with Tete's approval: Site URL `https://realogic-mu.vercel.app` (was localhost), redirect allow-list `http://localhost:3000/**`, `http://realogic.localhost:3000/**`, `https://realogic-mu.vercel.app/**`, **public sign-up off** (staff accounts are created by an admin; switch it back on when buyer accounts are built), minimum password length 10 (applies to new and changed passwords). Since 23 Dec 2026 Realogic's domain is live: the Site URL and allow-list should use `https://www.realogic.co.ke` (see "Search engines and the real domain"). The first admin exists: Tete's auth user has an `lb_admin` staff row (email marked confirmed through the admin API on 18 Nov 2026). Phone sign-in is off, email sign-in is on. |
| Console | Built (milestone 2). Reachable at **/admin** on every host, and /login goes to its sign-in page: live at **https://www.realogic.co.ke/admin** and **/login**; locally at http://realogic.localhost:3000/admin. The old console host names (console.localhost, console.luxuryboma.com) forward to /admin. Pages and actions check the session themselves, and the database refuses staff data without two-factor. |
| Local env | Keys are in `.env` (git-ignored). `.env.example` is the blank template. |
| Tests | `npm test`: 234 pass in 19 files (17 Dec 2026; 171 in 12 files on 16 Dec) (data walls, storage policies, console rules for properties, listings, facts, media, documents and publishing, portal wording). Lint, typecheck and build pass on the Windows machine (25 Nov 2026). `typecheck` runs `next typegen` first so `PageProps`/`LayoutProps` exist on a fresh clone. |
| Vercel | Project `realogic` under `achwanyaas-projects` (created 11 Nov 2026; the older `reallogic-demo` is the prototype, not this repo). Local folder is linked (`.vercel/`, git-ignored). The four env vars are set for Production and Preview; `SUPABASE_SECRET_KEY` is Sensitive. Connected to GitHub: every push to `main` deploys to production at **https://www.realogic.co.ke** (first good deploy 12 Nov 2026, then at realogic-mu.vercel.app). The other `*-achwanyaas-projects.vercel.app` aliases sit behind Vercel login. `vercel.json` pins the framework to Next.js (the CLI-created project defaulted to "Other"). Deploy through Git, not `vercel deploy` from this folder: the CLI does not read `.gitignore` and can upload `.env` with the source. |

### Progress log

**Milestone 1, Foundation: done** (11 to 12 Nov 2026). How:

- Migrations applied with `npx supabase db push --remote` from the linked folder (no database password needed with the current CLI). The seed was not run.
- The real Realogic `clients` row was inserted by SQL, then checked through the API.
- Types generated with `npx supabase gen types typescript --linked`, then passed as `Database` to the browser, server and session clients.
- Vercel project `realogic` created with the CLI, env vars added with `vercel env add`, GitHub connected by Tete in the Vercel dashboard. `vercel.json` added because the project defaulted to "Other" and the first deploy failed.
- `typecheck` now runs `next typegen` first, because a fresh clone has no `PageProps` types.

**Milestone 2, Console: step 1 of 7 done** (18 Nov 2026). Staff sign-in with two-factor. How:

- The first `lb_admin` staff row was inserted by SQL for Tete's auth user, and the email was marked confirmed with the auth admin API (`PUT /auth/v1/admin/users/{id}` with `email_confirm: true`, secret key in the `apikey` header).
- The flow is: email and password, then an authenticator app (QR code on the first visit, a 6-digit code after that), then the console home. Checked locally against the live project: redirects, the sign-in page and the wrong-password message. Tete still has to run the full sign-in with the authenticator app, because it needs the password and phone.

**Portal front page and listings: first pass** (25 Nov 2026, ahead of milestone 4 at Tete's request). How:

- Design follows a survey of listing sites (LoopNet, Crexi, Prologis, SEGRO, JLL, BuyRentKenya, Property24 Kenya, Knight Frank Kenya, Rightmove Commercial): search-first hero with a To let / For sale toggle, one-tap area chips, "N godowns" count wording, cards with deal badges, price, the four key numbers (floor area with sq ft, clear height, loading doors, power), and WhatsApp on every card.
- Home (`/`): who Realogic is and what it does, the Sketch3D → Realogic → LuxuryBoma chain, newest three godowns, how facts are checked, services, WhatsApp/call band. Listings (`/properties`): filters in the address bar (`deal`, `size`, `location`, `sort`), works without JavaScript. Property page (`/properties/[slug]`): key numbers with provenance pills, all specifications grouped with source and date, WhatsApp/call panel, "Verified by LuxuryBoma" card with the disclosure. It is a lean version of the milestone 4 dossier: no gallery, tour, documents, map, booking or spec sheet yet.
- Data is read as `anon` with no session (`src/lib/supabase/public.ts`), so row-level security limits it to live properties and active listings. Cached for minutes and tagged `portal-listings:<slug>`: the console's publish action should call `revalidateTag` on it. No migration was needed.
- The real project has no live property yet, so the live site shows the "first listings are being checked" empty state. For design work, `PORTAL_SAMPLE_LISTINGS=1` in `.env` shows three clearly marked sample godowns (`src/lib/portal/sample.ts`), development builds only.
- The portal layout now reads `params` inside `<Suspense>` (header and footer), which fixed the instant-navigation warning listed in section 15.
- Copy avoids promises Realogic hasn't made (reply times, build specs). Check the "Who we are" and "What we do" wording with Tete.

**Milestone 2, Console: steps 2 to 7 built** (25 Nov 2026), following `PLAN-CONSOLE.md`, which records each step:
- properties list and create/edit;
- listing per deal;
- facts editor with labels, history, review and linked documents;
- photos, video walkthrough and Realsee link;
- portal gallery;
- status panel with a publish checklist;
- private documents.

All of it is checked by tests, and the two buckets were checked live with throwaway files. **None of the signed-in screens have been clicked through yet**, because that needs Tete's password and authenticator app.

**Portal redesign ("yard at night", Option C) and the fit check** (16 Dec 2026, at Tete's request, ahead of milestone 5). How:

- Design chosen from three options drawn in a Claude Design canvas: dark ground (`night` tokens), very large condensed figures (`.display`: Archivo at 68% width), a paper-coloured spec sheet (`paper` tokens) and sky blue for actions. Tokens are in `globals.css`; section 11 below lists them. LuxuryBoma elements keep their purple.
- Restyled: portal header and footer, home, listings (`ListingRow`), the godown page (big key numbers, paper spec sheet, LuxuryBoma band) and the not-found page. New: `/how-we-check` (the six labels, how each counts in a fit, the rules; no independence claim, rule 5).
- Fit check: rules in `src/lib/portal/fit.ts` exactly as section 10, plus the `maximum` rule the schema allows; 13 tests in `tests/fit.test.ts`. Shown on the godown page (a verdict per industry), at `/properties/[slug]/fit?industry=…` (each need, its result, the label behind it, and a WhatsApp message that names the industry and the gaps to quote for), and on `/properties?use=…` (a verdict on every result; it never hides one). Read with `getIndustries()` in `listings.ts`, cached and tagged `fit-industries`.
- **The live database has no industries yet** (the seed was never run), so the fit check stays hidden on the live site until LuxuryBoma enters them. The prototype's industries are in `sample.ts` as `SAMPLE_INDUSTRIES` and appear only beside the sample godowns in development. Their thresholds are not verified; Tete to confirm before they go into the database (new migration or SQL).
- Not done yet: saving a fit result (needs buyer sign-in), a `fitout_requests` table (the quote goes by WhatsApp for now), and a Fit check link in the header (there is no industry-first page; the listings' "For use as" choice does that job).
- Checked with the sample godowns at desktop and phone widths in the dev server. The home page's existing "encountered URL data during prerendering" notice is unchanged.

**Launch v1: three property types, no verification** (17 Dec 2026, Tete's brief the night before launch). How:

- Database (`20261217000100`, `20261217000200`): `properties.property_type` limited to godown, apartment or house; `spec_definitions.applies_to text[]` (a fact can belong to several types; the console reads with `.contains("applies_to", [type])`); residential facts bedrooms, bathrooms, built-up area, land size, parking, furnishing, service charge, title deed, zoning (none required); `market_rates` (godown rent in KES per sq ft a month, bank mortgage rates in % a year, each with source, link and date; public reads active rows, only `lb_admin` writes, audited) seeded with researched figures (BuyRentKenya asking rents, 16 Dec 2026; banks' average mortgage rates from the KBA portal via Business Radar, 10 Nov 2026); `floor_plan` media kind. Tests in `tests/market-rates.test.ts`.
- Console: a Type choice on the property form, Floor plans upload in the media section, and a **Market rates** page (`/admin/market-rates`, admin edits, others read).
- Portal: type tabs and a bedrooms filter on `/properties`, price sorting, cards and pages that set the number buyers look at first large (a godown's floor area, a home's bedrooms) and show only filled-in details; contact order WhatsApp, call, then "Book a viewing" (a form that writes a WhatsApp or email message in the visitor's own app and stores nothing); a godown rent calculator (sq ft × rate × months, the listing's own rate plus the researched area ranges) and a mortgage estimate on sale listings, both marked as estimates with their sources; prices viewable in KES, USD, EUR, GBP or AED at the daily ExchangeRate-API rate (`fx.ts`, `Currency.tsx`, hidden if the rates can't be read); area only, never the street address; Vercel Web Analytics (cookieless) in the portal layout; draft `/privacy` and `/terms`, written to match what the site does, for the advocate's review. `/how-we-check`, `ProvenanceBar` and the "Verified by LuxuryBoma" band are gone. The fit check stays for godowns only and stays hidden until LuxuryBoma enters industries from market data.
- Sold or let properties disappear at once: anything not `live`, or with no active listing, is not shown.

**After launch, same night** (17 Dec 2026):

- **Area map**: `AreaMap.tsx` (Leaflet with OpenStreetMap tiles, darkened, free with attribution). The property page shows the area as a circle about 1.4 km across; `/properties` has "Show on map". Points come from `properties.area_lat`/`area_lng`, generated columns rounded to 2 decimals; since `20261217000600` the public can't read `address`, `latitude` or `longitude` at all (column-level grants). Staff enter latitude and longitude in the property form.
- **Investment projection** for apartments and houses for sale: worth, rent earned and gain after 1 to 5 and 10 years, starting from the type's rental yield and price growth in `market_rates` (`rental_yield`, `price_growth`, with `property_type`; growth may be negative). First figures: Cytonn Nairobi Metropolitan Area Residential Report 2026 (apartments 6.4% yield, 0.5% growth; detached houses 5.3%, 1.0%). Buyers can change both numbers.
- **Leads pipeline** at `/admin/leads`: `enquiries` (client staff and LuxuryBoma staff with two-factor; nothing for anon; audited; deletable for erasure requests). Stages New, Contacted, Viewing booked, Viewed, Offer, Won, Lost, with next step and date (due ones first), tap-to-WhatsApp/call/email. **Realogic's sales staff can now sign in**: a `client_staff` row lets them through sign-in and two-factor, and they see Leads only (`requireSalesAccess`; `requireStaff` sends them to Leads). To add one: create their auth user, then insert `staff_members (user_id, client_id, role) values (<user>, '8342d565-ad5d-42e6-8795-d48e669ebcd6', 'client_staff')`. Since 17 Dec this is done from the Staff page.
- Supabase's default grants give every new public table full rights for anon: start each new table's privileges with `revoke all ... from anon, authenticated` (see `20261217000500`).

**Staff accounts and password reset** (17 Dec 2026, Tete's request):

- `/admin/staff` (super admin only, `requireAdmin`): add someone by email, name and role (Super admin, Reviewer, Editor, or Sales for a client's team); change name or role, switch sign-in off; make a **set-password link** (one-time, one hour, any device) to send on WhatsApp; reset two-factor for a lost phone. It can't remove your own super admin rights or the last active super admin (`staff-rules.ts`, tested). Log-ins, links and two-factor resets use the secret key through `src/lib/supabase/admin.ts` (server-only), after the admin check; staff rows are still written as the signed-in admin under row-level security.
- Sign-in has "Forgot your password?": Supabase emails a reset link (it opens best in the same browser). Links land on `/admin/auth/confirm`, then `/admin/set-password`, which asks for the authenticator code too when the account has an app. Supabase's built-in email only reaches members of the Supabase organisation and only a few an hour, so for anyone else use a set-password link from Staff, or add an email provider (custom SMTP) in Supabase.

**Console analytics** (17 Dec 2026, Tete's request): `Tracker.tsx` in the portal layout sends a beacon to `POST /t` (`src/app/sites/[site]/t/route.ts`) for each page view, its time on page (sent when the tab is hidden or the visitor moves on), and taps on WhatsApp, call and email links, the viewing form, the map, the 3D tour and the video (`data-track` attributes). The route skips robots and link previews, keeps no IP address or browser string, takes the country from Vercel's `x-vercel-ip-country` header, and writes `page_views` with the secret key (browsers have no rights on it). A random visit key lives in the tab's sessionStorage to group a visit; Do Not Track and Global Privacy Control are honoured. `/admin/analytics` (`analytics-model.ts`, tested) shows visits, pages per visit, contact taps and rate, median time on page, leads logged, visits a day, listings (views, time, WhatsApp, calls), sources, countries, devices, top pages and taps; sales staff see a simpler version. Vercel Web Analytics stays on as a second view. No automatic deletion yet: add a retention job (for example 13 months) when the table grows.

**Public reads match the portal** (23 Dec 2026, from the security review). `20261223000100` is **applied** (checked live the same night: the public is refused the hidden columns, and the portal's query works).

- `anon` reads only the columns the portal uses, and never unchecked or not-found facts. A new column in `PROPERTY_SELECT` (`listings.ts`) needs a grant in a migration first; a test checks this.
- `properties`, `spec_values`, `spec_value_history` and `documents` give signed-in accounts staff rows only (own client or LuxuryBoma, with two-factor). Buyers must read listings through the public client, as the portal already does.
- Documents marked "signed in" reach nobody but staff until buyer accounts get a server read that checks visibility and leaves out the note.

**Search engines and the real domain** (23 Dec 2026, Tete's request). The site's main address is **https://www.realogic.co.ke** (`url` in `src/lib/sites.ts`; HostAfrica domain, DNS there: `@` A record and `www` CNAME to Vercel, which sends the bare domain to www). `realogic-mu.vercel.app` is in `formerDomains`: `proxy.ts` answers it with a permanent redirect to the same page on the main address, console included.

- Search pages: `/godowns-to-let`, `/godowns-to-let/ruiru`, `/apartments-for-sale/kilimani` and so on, by type, deal and area (`src/lib/portal/landing.ts`; served from `src/app/sites/[site]/browse` by a rewrite in `proxy.ts`). They exist from the live listings alone: an area page goes when its last listing does, and an empty wide page asks not to be indexed. The footer links to every one. Don't add pages for areas with nothing listed.
- `src/app/robots.ts` and `src/app/sitemap.ts` answer by host. Every page has a canonical address; filtered views of `/properties` point to the matching search page or to `/properties`.
- Titles, descriptions and schema.org data are in `src/lib/portal/seo.ts` (tested in `tests/seo.test.ts`). They follow the portal's rules: no street address or exact point, no price when it is on request, "about" sizes stay "about".
- Photos go through `StoragePhoto`, which serves resized copies with Vercel's image service (our `property-media` bucket only; widths and a 31-day life in `next.config.ts`). The Hobby plan includes 5,000 resizes a month. Uploads stay full size.
- `public/share/<site>.jpg` (1200 × 630) is the preview picture for pages without their own photo. Each new portal needs one; a test checks.

**The console is named Realogic** (23 Dec 2026, Tete's request). Its title, header, sign-in page, staff messages and authenticator label say "Realogic console", and people are the "admin team" (the `lb_*` roles) or the "sales team". Role keys, database rules and stored fact sources are unchanged; the portal footer keeps "Powered by LuxuryBoma". When a second client joins, take the console's name from the signed-in person's client.

**Browser security headers** (23 Dec 2026, from the security review). `src/lib/security-headers.ts`, wired up in `next.config.ts`, sends a content security policy and related headers on every response: nobody can show our pages in a frame, and a page may load only from our own address, Supabase, OpenStreetMap tiles and the tour hosts in `TOUR_HOSTS`. **Anything new loaded from another address (a script, an embed, a map, an upload target) must be added there, or the browser blocks it.** Inline scripts stay allowed because Next's stricter nonce form would end the portal's caching.

**What remains, in order**

The console build now follows `PLAN-CONSOLE.md` (25 Nov 2026): it sets the step order, adds the video walkthrough and storage buckets, and ends with the Rafiki godown going live. Read it before item 2 below.

1. Tete signs in at https://realogic-mu.vercel.app/login (or locally /login) and sets up the authenticator app, then enters Rafiki (PLAN-CONSOLE.md step 9). Report anything that breaks.
2. Milestone 2 steps 2 to 7 (section 9): properties list and create/edit with a publish button that says why it is blocked, the facts editor, documents (private storage bucket, new migration), media, listing, catalogue screens.
3. Operational items: the security advisor can be read through the Management API (`/v1/projects/{ref}/advisors/security`) with a personal access token.
4. Milestones 3 to 6 (section 10), and the open questions for Tete (section 13).

## 3. Run and check

```
npm install
npm run dev          # then open http://realogic.localhost:3000
npm test             # data walls and independence rules, in-memory Postgres
npm run lint
npm run typecheck
npm run build
```

Local addresses (the `*.localhost` names resolve in Chrome and Edge without setup):

| Address | Shows |
| --- | --- |
| `http://realogic.localhost:3000` | Realogic portal |
| `http://realogic.localhost:3000/admin` (or `/login`) | LuxuryBoma console (`console.localhost` forwards here) |
| `http://luxuryboma.localhost:3000` | luxuryboma.com |
| `http://localhost:3000` | whatever `DEFAULT_SITE` names (`realogic`, `console` or `luxuryboma`) |

Run all four checks before every commit. Never commit `.env`.

## 4. Stack and versions

- Next.js 16.4 (App Router, Turbopack, **Cache Components on**, Partial Prefetching on), React 19.3, TypeScript, Tailwind CSS 4.
- Supabase: `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.119.
- Tests: Vitest 5 with PGlite (Postgres compiled to WebAssembly). No Docker needed.
- Hosting: Vercel. Database, auth and files: Supabase.

**Next.js 16 points that differ from older habits**

- Middleware is now `src/proxy.ts`, exporting `proxy`.
- With Cache Components, anything that reads `cookies()`, `headers()`, `searchParams`, or uncached data must sit inside `<Suspense>`, or the build fails with a blocking-route error. Cached reads use the `'use cache'` directive plus `cacheLife`/`cacheTag`. Read `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` and `09-revalidating.md` before writing any data-fetching page.
- Route props are typed with the generated helpers: `PageProps<"/sites/[site]">`, `LayoutProps<"/sites/[site]">`. `params` is a Promise.
- `next.config.ts` wires Tailwind through `@tailwindcss/turbopack`. Leave it.

## 5. Code map

```
src/proxy.ts                      Host -> folder rewrite, then Supabase session refresh
src/lib/sites.ts                  Site config (Realogic brand/contacts), host routing, disclosure text
src/lib/supabase/env.ts           Env names; supabaseConfigured flag
src/lib/supabase/client.ts        Browser client (publishable key)
src/lib/supabase/server.ts        Server client for Server Components, Actions, Route Handlers
src/lib/supabase/session.ts       Session refresh used by the proxy
src/app/layout.tsx                Root layout, four fonts via next/font
src/app/globals.css               Design tokens (@theme), .hatch and .blueprint textures
src/app/sites/[site]/layout.tsx   Client portal shell: contact strip, header, footer
src/app/sites/[site]/page.tsx     Portal home: who Realogic is, search, featured godowns
src/app/sites/[site]/properties/  Listings with filters, and the property page ([slug])
src/lib/portal/listing-model.ts   Pure rules: filters, sorting, price and availability wording (unit-tested)
src/lib/portal/listings.ts        Cached public reads of live properties and active listings
src/lib/portal/sample.ts          SAMPLE godowns and fit industries for local design work only (PORTAL_SAMPLE_LISTINGS=1)
src/lib/portal/fit.ts             Pure fit-check rules and wording (unit-tested)
src/app/sites/[site]/properties/[slug]/fit/  Fit check for one godown, by industry
src/app/sites/[site]/privacy/, terms/  Draft privacy notice and terms (advocate to review)
src/lib/portal/money.ts           Pure money rules: currency conversion, rent per sq ft, mortgage repayment (unit-tested)
src/lib/portal/fx.ts              Daily exchange rates (cached a day; hides the converter on failure)
src/components/portal/Currency.tsx  Currency choice, <Money>, the header picker
src/components/portal/Calculators.tsx, BookingForm.tsx  Rent and mortgage estimates; viewing request by WhatsApp or email
src/app/console/market-rates/     Market rates panel (admin edits); rules in src/lib/console/market-rate-form.ts
src/app/console/leads/            Leads pipeline for a client's sales team; rules in src/lib/console/enquiry-form.ts
src/app/console/staff/            Staff accounts (super admin); rules in src/lib/console/staff-rules.ts
src/app/console/analytics/        Analytics; counting in src/components/portal/Tracker.tsx and src/app/sites/[site]/t/, rules in src/lib/portal/analytics-model.ts
src/app/console/set-password/, auth/confirm/  Password reset and set-up links
src/lib/supabase/admin.ts         Secret-key client for Auth admin work only (server-only)
src/components/portal/AreaMap.tsx, MapToggle.tsx  Area map (OpenStreetMap via Leaflet), never the exact spot
src/lib/supabase/public.ts        Cookieless anon client for cached public pages
src/components/portal/            Listing card, filters, provenance bar, photo placeholder, drawing
src/lib/console/access.ts         Console redirect rule used by the proxy (pure, unit-tested)
src/lib/console/staff.ts          Console data access layer: requireStaff() and friends (server-only)
src/app/console/actions.ts        Sign-in, two-factor set-up and check, sign-out (Server Actions)
src/app/console/sign-in/          Staff sign-in page
src/app/console/two-factor/       Authenticator app set-up and code check
src/app/console/page.tsx          Console home: counts by status (behind requireStaff)
src/app/console/properties/       List, new, and the property page: status panel, listing, media, documents, facts, details
src/app/console/documents/[id]/   Opens a private document through a 5-minute signed link (staff only)
src/lib/console/*-rules.ts, *-form.ts  Pure, unit-tested rules for each console form
src/lib/console/properties.ts, facts.ts  Console reads (server-only)
src/components/portal/Gallery.tsx Property page gallery: walkthrough video first, photos, 3D tour button
scripts/pano-stills.mjs           Cuts ordinary photos from 360° panos (output stays outside the repo)
src/app/lb/page.tsx               luxuryboma.com placeholder
src/components/ProvenancePill.tsx Provenance label (LuxuryBoma identity)
supabase/migrations/              Schema, in order (15 files)
supabase/seed.sql                 SAMPLE data for local development only
tests/helpers/db.ts               In-memory Postgres + a small Supabase auth shim
tests/data-walls.test.ts          The wall and independence-rule tests
tests/seed.test.ts                Seed loads on top of migrations
```

**How routing works.** `src/proxy.ts` first sends `/admin/...` on any host to `/console/...` (the console), and `/login` to `/admin/sign-in`. Console links are written with `adminPath()` from `src/lib/console/access.ts`. `/login` is taken by staff sign-in, so buyer sign-in (milestone 5) needs another address, such as `/account`. Otherwise it looks at the Host header and rewrites the path:

- a client's domain or `<slug>.localhost` -> `/sites/<slug>/...`
- `console.luxuryboma.com` or `console.localhost` -> redirect to `/admin`
- `luxuryboma.com` or `luxuryboma.localhost` -> `/lb/...`
- anything else -> `DEFAULT_SITE`

Visitors never see `/sites/...`; asking for it directly returns 404 because the prefix is always added. Links inside a portal are written without the prefix (`/properties`, not `/sites/realogic/properties`).

**Site config is hardcoded for now.** `SITES` in `src/lib/sites.ts` holds Realogic's branding and contacts, and `domains: []` is empty because Realogic's domain is not decided. The database has a `clients` table and a `get_site_client(p_domain, p_slug)` function meant to replace this later. When Realogic's domain is known, add it to `domains` (and to the `clients` row).

## 6. Independence rules (enforce in the database, not just the screens)

1. Realogic cannot edit, hide or remove a verified fact. Only LuxuryBoma corrects facts, and every correction keeps the earlier version. Realogic can request a correction.
2. Realogic edits only price, availability and description on a listing.
3. Every "From drawings" fact names its drawing and author, for example "Drawing A-101 rev C, Sketch3D Ltd (developer's architect)".
4. A property goes live only after a LuxuryBoma site visit, and only a reviewer or admin publishes (an editor cannot publish their own work).
Since 17 Dec 2026 the portal shows no verification at all (section 1), so rules 1, 3 and 7 now matter only inside the console and the database, where they are still enforced. Rule 5's ban on claiming independence still applies to any wording.

5. **No ownership disclosure on the site** (Tete's decision, 25 Nov 2026). The site names only Realogic as the lister and LuxuryBoma as the checker. It does not mention Sketch3D, who owns each godown, or that Realogic and LuxuryBoma share an owner; there is no `DISCLOSURE` constant any more. **Consequence: the site must not claim the checking is independent.** Don't write "independent", "impartial", "unbiased" or similar anywhere on the portal or luxuryboma.com. Say only what is true: LuxuryBoma sets the labels, and Realogic can't edit or hide a verified fact. Tete was told the risks: discovery of the shared ownership later, and misleading-omission rules under consumer protection law. The advocate review of this wording is still open (section 13). Rule 3 is unchanged: a "From drawings" fact still names its drawing and author in its source.
6. In v1, LuxuryBoma enters all listing data.
7. While Tete is the only staff member, editor and reviewer are the same person. Facts where `reviewed_by = checked_by` must be shown as "self-reviewed" so the verification page never overstates the checking.

Rules 1 to 4 are already enforced by constraints, triggers and policies, and covered by tests. Any new feature that touches facts, listings or publishing must keep those tests green and add its own.

## 7. Database

### Tables (all in `public`, all with row-level security on)

| Table | Holds | Walled by |
| --- | --- | --- |
| `clients` | name, slug, domain, logo, phone, WhatsApp, briefing recipients, licence status | itself |
| `staff_members` | user, client (null for LuxuryBoma staff), role, active | client |
| `properties` | reference, slug, name, type, address, area, map point, status, site visit date | `client_id` |
| `spaces` | halls, mezzanines, yards within a property | `client_id` |
| `spec_definitions` | catalogue of facts: key, name, group, unit, headline flag, required flag | shared |
| `spec_values` | one fact: value, display value, unit, label, method, source, document, checked on/by, reviewed by | `client_id` |
| `spec_value_history` | every earlier version of a fact (written by trigger only) | `client_id` |
| `documents` | drawings and reports: title, number, revision, author, file path, visibility | `client_id` |
| `media` | tours (link), photos, scans | `client_id` |
| `listings` | deal (lease/sale), price, price on request, availability, description, status | `client_id` |
| `industries`, `industry_requirements` | fit-check profiles: spec key, rule, threshold, fixable, fix note | shared |
| `buyer_profiles` | buyer name, company, role, phone, industry, consent date and version | per buyer |
| `leads` | links a buyer to a client; pipeline stage and sales notes | `client_id` |
| `saved_properties`, `fit_results` | buyer activity | per buyer; client sees its own |
| `bookings` | visit requests: day, time of day, purpose, questions, status, staff notes | `client_id` |
| `correction_requests` | a client asking LuxuryBoma to correct a fact | `client_id` |
| `events` | dossier views, tour opens, downloads, fit checks | `client_id` |
| `audit_log` | who changed which row and when (written by trigger only) | `client_id` |

`staff_members`, `leads` and `correction_requests` are additions to the original 15-table plan. `leads` exists because a buyer profile is global but a client's staff should only see buyers who signed up on that client's portal; `public.register_interest(client_id)` creates the link.

Child rows are tied to their property's client with a composite foreign key `(property_id, client_id) -> properties (id, client_id)`, so a row cannot point at another client's property. Keep this pattern for every new client table.

### Roles

Stored in `staff_members.role`: `lb_admin`, `lb_editor`, `lb_reviewer`, `client_staff`. Buyers are any signed-in user with a `buyer_profiles` row. The public is the `anon` role.

| Role | Can |
| --- | --- |
| LuxuryBoma admin | everything, all clients, catalogues, staff accounts |
| LuxuryBoma editor | create and edit properties, facts, media, documents; cannot publish |
| LuxuryBoma reviewer | the same, plus publish |
| Client staff | read everything of their own client; update listing price/availability/description, booking status/notes/confirmed time, lead stage/notes; file correction requests |
| Buyer | own profile, saved properties, fit results, bookings |
| Public | live properties with their facts, media, public documents, active listings, catalogues |

### Helper functions (schema `private`, not exposed by the API)

`private.staff_session_ok()`, `lb_role()`, `is_lb_staff()`, `is_lb_admin()`, `can_publish()`, `is_client_staff(client_id)`, `can_see_client(client_id)`, `property_is_live(property_id)`, `buyer_is_my_lead(buyer_id)`. Policies call these; the ones that read tables are `security definer` with `search_path = ''`.

**Two-factor is enforced in the database.** `private.staff_session_ok()` requires the JWT claim `aal = 'aal2'`. A staff account signed in without two-factor is treated as an ordinary visitor and sees only public data. Consequence: nothing in the console works until staff can enrol and verify a TOTP factor (Supabase MFA). Build that first in milestone 2.

### Server-only writes

`events`, `spec_value_history` and `audit_log` have no insert/update/delete rights for browser roles. History and audit are written by triggers. Events must be written from the server with the secret key (`SUPABASE_SECRET_KEY`); there is no secret-key client yet, so create `src/lib/supabase/admin.ts` when needed, import it only in server code, and never give that env var a `NEXT_PUBLIC_` name.

### Migration rules

- Never edit a migration that has been applied to a real project. Add a new file named `YYYYMMDDHHMMSS_description.sql`.
- Every new table: `enable row level security`, explicit `grant`s, policies, and a case in `tests/data-walls.test.ts` (add it to `CLIENT_TABLES` if it carries `client_id`). One test already fails if any `public` table lacks row-level security.
- `supabase/seed.sql` is sample data. Never run it against the real project. Godown A1's figures and the industry thresholds in it come from the prototype and are not verified.

### How the tests work

`tests/helpers/db.ts` starts PGlite, creates the roles `anon`, `authenticated`, `service_role`, an `auth.users` table, and `auth.uid()` / `auth.jwt()` that read `request.jwt.claims`, then applies every migration. `as(db, caller, fn)` runs `fn` as that caller (`anon`, or `user(id, { twoFactor })`) inside a transaction that is always rolled back. This proves the policies but is not a live Supabase project: Supabase Storage, Auth flows and realtime are not covered.

## 8. Milestone 1 steps (all done; kept for the record)

Every step below is done (see the progress log in section 2). The only follow-up left is reviewing the 6 security advisor warnings in step 2.

1. **Apply the migrations to the Supabase project.** From the repo folder: `npx supabase login`, `npx supabase link --project-ref dlgqgtyiqclyduxkckgi`, `npx supabase db push`. It asks for the database password; ask Tete. If `link` complains about a missing config, run `npx supabase init` first and commit the `supabase/config.toml` it creates. Do not run the seed.
2. **Check the result.** In the Supabase dashboard run the security advisor and fix anything it reports. Confirm the API sees the tables (`/rest/v1/spec_definitions?select=key` returns the 14 catalogue rows).
3. **Insert the real Realogic client row** (not the seed's): slug `realogic`, name `Realogic Properties`, legal name `Realogic Properties Limited`, phone `+254 725 073 496`, WhatsApp `254725073496`, email `realogicacc@gmail.com`, postal address `P.O. Box 249-00100, Nairobi, Kenya`, `licence_status` `active`, domain left null until decided.
4. **Create the first admin.** Create Tete's auth user, then insert a `staff_members` row with `role = 'lb_admin'` and `client_id = null`. Use the SQL editor; no screen exists for this.
5. **Vercel env vars.** Confirm `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `DEFAULT_SITE=realogic` are set for Production and Preview. Vercel reads its own settings, not the local `.env`.
6. **Generate database types.** `npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts`, then pass `Database` to the three `createClient` helpers.
7. **Run `npm test` on Windows** once to confirm PGlite works there.

## 9. Milestone 2: LuxuryBoma console

Goal: Tete can enter one godown completely, with facts and their provenance. Done when Godown A1 is fully entered with real specs from the architect's drawings.

Build in this order, under `src/app/console/`:

1. **Staff sign-in with two-factor.** *Built 18 Nov 2026.* `/sign-in` (email and password; non-staff accounts are signed out again), `/two-factor` (first visit: set up an authenticator app from a QR code; after that: enter the code), `/` (console home). Three layers: `src/proxy.ts` redirects by the token's `aal` (rule in `src/lib/console/access.ts`, unit-tested); every page and Server Action calls `src/lib/console/staff.ts` (`requireStaff`, `getTwoFactorStep`, `requireStaffAnyLevel`), which verifies the token and reads the staff row; the database refuses staff data without `aal2`. Every new console page must call `requireStaff()` inside a `<Suspense>` boundary, and every new Server Action must call it first.
2. **Properties list and create/edit.** Fields from `properties`. Status moves draft -> in review -> live -> paused / sold or leased. The "publish" action must show why it is blocked (no site visit date, or the user is an editor).
3. **Facts editor.** One row per `spec_definitions` entry for the property type. For each: value (number, yes/no or text by `value_type`), display value, unit, provenance label, method, source, linked document, checked on. Enforce in the form what the database enforces: "From drawings" needs a source; "Measured" needs a date; "Not yet checked" has no value. Show the change history from `spec_value_history`. Show "self-reviewed" when reviewer and checker are the same person.
4. **Documents.** Upload to a **private** Supabase Storage bucket; store the path in `documents.file_path`. Needs a new migration for the bucket and its storage policies (LuxuryBoma staff write; reads only through short-lived signed URLs created on the server after checking the `documents` row's visibility). Storage is not covered by the PGlite tests, so test it against the real project.
5. **Media.** Photos to storage (a public bucket is acceptable for photos of live properties), Realsee tours by link only.
6. **Listing.** Deal, price or price on request, availability, description, status.
7. **Catalogue screens (admin only).** Spec definitions and industry requirements. Lower priority; SQL is fine at first.

Use Server Actions for writes with the server client, so row-level security applies as the signed-in staff member. Do not use the secret key for console writes; that would bypass the publish and role rules.

## 10. Later milestones

3. **Verification and methodology pages.** A public LuxuryBoma page per property listing every fact with its label, source, date and correction history, plus a methodology page that explains the labels (no ownership disclosure and no independence claim; rule 5). Done when the badge on a listing opens this page.
4. **Realogic portal and dossier.** Listings, the godown dossier (gallery, 3D tour that loads only when tapped, key numbers grid, all specifications grouped and expandable with source detail, documents behind sign-in, location, booking/WhatsApp/save/spec sheet PDF sidebar, "Verified by LuxuryBoma" card with the measured / from drawings / other bar). Add the Properties and Fit check links back to the portal header. Done when live on Realogic's domain.
5. **Fit check, sign-up, booking, messages, Realogic backend.** Details below. Done when a test booking reaches Realogic with its briefing.
6. **luxuryboma.com.** Home, what we do, Realogic as first case study.

### Fit check logic (from the prototype)

For the chosen industry, each requirement is judged against the property's fact:

- fact missing, value null, or label `not_yet_checked` -> **Not enough data**
- `must_have`: true -> **Meets**; false -> **Fixable** if the requirement is fixable, else **Doesn't meet**
- `minimum`: value >= threshold -> **Meets**; otherwise **Fixable** or **Doesn't meet** as above

Overall verdict, in this order: any "Doesn't meet" -> **Does not fit**; else any "Not enough data" -> **Not enough data**; else any "Fixable" -> **Fits with changes**; else **Fits**. An unchecked fact therefore always blocks "Fits". A fact that meets only on a `declared` label carries the note "Meets on Realogic's word only. Ask to see proof at your visit." Fixable gaps offer "Ask Realogic for a fit-out quote", which needs a `fitout_requests` table (not created yet).

### Sign-up and booking (from the prototype)

- Sign-up: phone number -> 6-digit SMS code -> details (name, company, role, industry) with a consent checkbox: "I agree that Realogic receives my details to arrange visits, and that LuxuryBoma stores them for Realogic. I can delete my account at any time." Store `consent_at` and `consent_version`, then call `register_interest(client_id)`. "Use email instead" is offered.
- Booking, saving a property and viewing documents all require sign-in; after sign-in return the buyer to what they were doing.
- Booking form: day, morning/afternoon, purpose (first look, technical inspection, with my engineer or contractor, fit-out quote), optional questions. Confirmation says Realogic confirms by WhatsApp or SMS, usually within one working day.
- Account page: my visits, saved properties, my industry, delete my account and data (must really delete: Data Protection Act 2019).
- Phone sign-in needs an SMS provider that delivers in Kenya and phone auth switched on in Supabase. No provider is chosen. WhatsApp in v1 is click-to-chat links only (`https://wa.me/254725073496`).

### Realogic backend (staff)

Overview, leads pipeline (New -> Visit booked -> Visited -> Offer -> Won/Lost) with a briefing per lead, visits to confirm, listings (price, availability, description only), fit-out requests, demand insights. Client staff need two-factor too. Still to add in the database: `fitout_requests`, and a safe way for a buyer to cancel their own booking.

## 11. Design system

Tokens are in `src/app/globals.css` as Tailwind theme variables; use the utility names, not raw hex.

**Realogic**

| Use | Value | Tailwind name |
| --- | --- | --- |
| Navy (headings, contact strip, footer) | `#0C1B33` | `navy` |
| Blue (actions, links) | `#0A4FA3`, hover `#083E80` | `blue`, `blue-hover` |
| Page background | `#F5F8FC` | `page` |
| Borders | `#D3DCE8`, controls `#C9D4E6`, row dividers `#EEF1F6` | `line`, `line-strong`, `line-soft` |
| Text | `#1C2333`, body `#22324F`, muted `#3B4A63` | `ink`, `body`, `muted` |
| Available chip | `#EAF5DC` / `#2F5F10` | `available-bg`, `available` |
| Notice banner | `#FFF4DB` / `#5E4100` | `notice-bg`, `notice` |
| Fit status | green `#2E7A3C`, amber `#A35F00`, red `#B3261E`, grey `#4F5868` | `fit-green`, `fit-amber`, `fit-red`, `fit-grey` |

- Type: Archivo for headings (font-stretch 88%, weight 700 to 800), IBM Plex Sans for body and numbers (tabular figures), Montserrat 800 only for the REALOGIC wordmark.
- Shape and texture: radii 3 to 6px (`rounded-chip`, `rounded-control`, `rounded-card`), ruled datasheet grids for key numbers (1px gaps over a border-coloured background), CAD hatch (`.hatch`) for photo placeholders, faint blueprint grid (`.blueprint`) on the hero and map, navy contact strip on top. Content width 1180px. Touch targets at least 44px high.

**Portal "yard at night" (Dec 2026).** The portal now uses a dark ground; the table above still applies to the console and to anything on paper.

| Use | Value | Tailwind name |
| --- | --- | --- |
| Page ground, raised panels | `#0B1628`, `#0F1D33` | `night`, `night-raised` |
| Lines, control borders, button outlines | `#24344F`, `#3A4B69`, `#5B6B86` | `night-line`, `night-control`, `night-border` |
| Text: main, soft, muted | `#EEF2F8`, `#D3DCEA`, `#A9B6CC` | `night-ink`, `night-soft`, `night-muted` |
| Actions (dark text on it) | `#7FB4F5`, hover `#A8CCF8` | `sky`, `sky-hover` |
| Spec sheet paper, its lines | `#F2F0EA`, `#D6D0C2`, `#C9C3B5` | `paper`, `paper-line`, `paper-rule` |
| Fit and sample colours on dark | `#8FD39B`, `#F2C46B`, `#F4A09A` | `night-fit`, `night-amber`, `night-red` |
| LuxuryBoma words on dark or purple | `#E2DAF5` | `lb-on-night` |

- Big numbers and display headings use the `.display` class (Archivo, 68% width, 800). Content width 1240px. Buttons are square-cornered (2px). `BigFigure` sets a fact's figure large and its unit small; an unchecked fact is never enlarged.

**LuxuryBoma elements keep their own identity inside a client's portal:** purple `#4B3A78` (`lb`), deep `#3A2C60` (`lb-deep`), tint `#EFEBF8` (`lb-tint`), Plus Jakarta Sans (`font-lb`). This applies to the provenance pill, the "Verified by LuxuryBoma" card and footer credit.

**Provenance labels** (`ProvenancePill`, values match the `provenance_label` database type): `measured`, `from_drawings`, `declared` ("Declared by seller"), `indicative`, `not_found`, `not_yet_checked`.

**Copy:** plain, short, written from Realogic's side ("We can't edit or hide a verified fact"). "Godown" is the local word for warehouse; keep it.

**Performance target:** a dossier's text and specs readable within about 3 seconds on a mid-range Android phone on mobile data. Most buyers arrive from a WhatsApp link, so each listing needs its own title, description and share image.

## 12. Design sources

The prototype is the design source of truth, but it lives in claude.ai artifacts that Claude Code may not be able to open. Everything needed to start is summarised in this file and in `supabase/seed.sql` (the prototype's sample data). If a screen's exact layout is needed, ask Tete to export it.

- Realogic Portal Prototype: https://claude.ai/artifact/5hwqWSMbHaK7AwR3ufyiWR (Main = buyer portal, Backend = staff backend, Pill = provenance label)
- LuxuryBoma Vision 2026–2031, including the Build plan: https://claude.ai/artifact/2b9VpBv51S5QmWZBA47a13
- LuxuryBoma Platform Design Spec v1: https://claude.ai/artifact/VAG9C6bD6BfY8ZVWhA8RCX
- The Realogic logo is an uploaded image in the prototype and on Realogic's invoice; the portal header currently shows the wordmark only.

## 13. Open items (do not guess; ask Tete)

- **Turn on Web Analytics** in the Vercel dashboard (project `realogic` > Analytics > Enable); the code is in, but Vercel collects nothing until it is enabled.
- Privacy notice: confirm the 12-month retention for enquiries that don't lead to a deal, and the advocate's review of `/privacy` and `/terms`.
- Still to build (Tete's list, 17 Dec 2026): buyer accounts with saved properties and new-listing alerts (needs an email sender, e.g. Resend, and Supabase magic links); godown fit by industry and rent affordability by industry, both from sourced market data; LuxuryBoma's data processing agreement with Realogic; ODPC registration.

- Realogic's domain.
- Realogic's answers on lease vs sale, off-plan, listing other owners' properties, and who is on their team.
- SMS provider for sign-in codes.
- Whether "required to publish" stays as the architect's five facts (clear height, slab load, yard turning, mezzanine capacity, incoming power). The catalogue marks those five now; nothing enforces it yet.
- Real data for Godown A1: architect's drawings, site measurements, photos, Realsee link.
- From the advocate: whether leaving out the shared ownership is acceptable (rule 5; Tete chose to leave it out on 25 Nov 2026), privacy notice and terms, licence agreement, Sketch3D's permission to show drawings, whether LuxuryBoma must register with the Office of the Data Protection Commissioner.

## 14. Working rules for this repo

- Windows machine, PowerShell. Use `copy`, not `cp`, in instructions to Tete.
- Never print, log or commit secret values. `.env` stays local.
- Do not weaken a policy, constraint or trigger to make a feature easier. If a rule blocks legitimate work, raise it with Tete.
- Keep sample data clearly labelled as sample. Nothing unverified may appear on the live site as a checked fact.
- One milestone at a time; new ideas go on a "later" list.
- Commit in small steps with the four checks passing. The repo is public.

## 15. Later

- **Recovery codes for two-factor.** Supabase has them in auth-js 2.119 but marks them experimental. Until then, a lost phone means a super admin uses "Reset two-factor" on the Staff page (or deletes the factor in the Supabase dashboard) and the staff member sets up again. If the only super admin loses their phone, use the dashboard.
- **Security advisor warnings** (6 on 18 Nov 2026): review and fix or record why they stay.
- **The portal "feels like it's missing something"** (Tete, 18 Nov 2026). Ask what, after the staff side.
