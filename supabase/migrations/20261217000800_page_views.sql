-- Portal analytics the console can show (Tete, 17 Dec 2026): visits, where
-- they came from, which listings were looked at and for how long, and which
-- contact buttons were tapped. Counted on our own server, without cookies and
-- without anything that identifies a person: no IP address, no user agent,
-- no account. A random visit key lives only in the visitor's tab
-- (sessionStorage) to group one visit's pages; a random view key ties the
-- time-on-page update to its page view.
--
-- Written only by the server with the secret key (src/app/sites/[site]/t).
-- Read by a client's own staff and LuxuryBoma staff, with two-factor.

create table public.page_views (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients (id) on delete cascade,
  property_id uuid,
  kind text not null check (kind in (
    'view', 'whatsapp', 'call', 'email', 'viewing_request', 'map_open', 'tour_open', 'video_play'
  )),
  path text not null check (length(path) between 1 and 200 and path like '/%'),
  source text not null default 'direct' check (source in (
    'whatsapp', 'google', 'facebook', 'instagram', 'tiktok', 'linkedin', 'x', 'youtube', 'email', 'other_site', 'direct'
  )),
  referrer_host text check (referrer_host is null or length(referrer_host) <= 120),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  device text not null default 'desktop' check (device in ('phone', 'tablet', 'desktop')),
  visit_key uuid,
  view_key uuid,
  seconds integer check (seconds is null or seconds between 0 and 7200),
  created_at timestamptz not null default now(),
  foreign key (property_id, client_id) references public.properties (id, client_id) on delete set null (property_id)
);
create index page_views_client_time_idx on public.page_views (client_id, created_at desc);
create index page_views_property_idx on public.page_views (property_id);
create index page_views_view_key_idx on public.page_views (view_key) where view_key is not null;

alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;
grant select on public.page_views to authenticated;
grant all on public.page_views to service_role;

create policy page_views_select on public.page_views for select to authenticated
  using ((select private.can_see_client(client_id)));
grant usage, select on sequence public.page_views_id_seq to service_role;
