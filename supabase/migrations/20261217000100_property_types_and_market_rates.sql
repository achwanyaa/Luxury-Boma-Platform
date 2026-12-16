-- Realogic lists apartments and houses as well as godowns (Tete, 17 Dec 2026).
--
-- 1. A fact definition can apply to more than one property type: applies_to
--    replaces the single property_type column for lookups. property_type stays
--    (older code and the audit history read it) but is no longer used.
-- 2. properties.property_type is limited to the three types sold.
-- 3. The residential facts: bedrooms, bathrooms, size, land, parking,
--    furnishing, service charge, title deed and zoning. None is required.
-- 4. market_rates: researched godown rent per square foot and Kenyan bank
--    mortgage rates, shown on the portal as estimates. Only a LuxuryBoma admin
--    edits them; anyone can read them.

-- 1. applies_to
alter table public.spec_definitions add column applies_to text[];
update public.spec_definitions set applies_to = array[property_type];
alter table public.spec_definitions
  alter column applies_to set not null,
  alter column applies_to set default array['godown'],
  add constraint applies_to_known_types check (
    cardinality(applies_to) > 0
    and applies_to <@ array['godown', 'apartment', 'house']::text[]
  );
create index spec_definitions_applies_to_idx on public.spec_definitions using gin (applies_to);

-- 2. property types
alter table public.properties
  add constraint property_type_known check (property_type in ('godown', 'apartment', 'house'));

-- 3. residential facts (godown facts keep sort orders 10 to 140)
insert into public.spec_definitions
  (key, name, spec_group, value_type, unit, property_type, applies_to,
   required_to_publish, in_headline, headline_label, sort_order)
values
  ('bedrooms',       'Bedrooms',          'structure', 'number', 'bedrooms',  'apartment', array['apartment', 'house'], false, true,  'Bedrooms',  200),
  ('bathrooms',      'Bathrooms',         'structure', 'number', 'bathrooms', 'apartment', array['apartment', 'house'], false, true,  'Bathrooms', 210),
  ('built_up_area',  'Built-up area',     'structure', 'number', 'm²',        'apartment', array['apartment', 'house'], false, true,  'Size',      220),
  ('land_area',      'Land size',         'structure', 'text',   null,        'house',     array['house'],              false, false, null,        230),
  ('parking_spaces', 'Parking',           'access',    'number', 'spaces',    'apartment', array['apartment', 'house'], false, true,  'Parking',   240),
  ('furnished',      'Furnishing',        'structure', 'text',   null,        'apartment', array['apartment', 'house'], false, false, null,        250),
  ('service_charge', 'Service charge',    'legal',     'number', 'KES/month', 'apartment', array['apartment', 'house'], false, false, null,        260),
  ('title_deed',     'Title deed',        'legal',     'text',   null,        'apartment', array['apartment', 'house'], false, false, null,        270),
  ('zoning',         'Zoning',            'legal',     'text',   null,        'godown',    array['godown', 'apartment', 'house'], false, false, null, 280);

-- 4. market rates
create table public.market_rates (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('godown_rent_sqft', 'mortgage_rate')),
  label text not null check (length(btrim(label)) > 0),
  rate_low numeric not null check (rate_low >= 0),
  rate_high numeric not null,
  source text not null check (length(btrim(source)) > 0),
  source_url text check (source_url is null or source_url ~ '^https://'),
  as_of date not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint rate_range_in_order check (rate_high >= rate_low)
);
comment on table public.market_rates is
  'Researched rates shown on the portal as estimates: godown rent in KES per sq ft per month, mortgage interest in % a year.';

create trigger touch_updated_at before update on public.market_rates
  for each row execute function private.touch_updated_at();
create trigger audit after insert or update or delete on public.market_rates
  for each row execute function private.audit();

alter table public.market_rates enable row level security;
grant select on public.market_rates to anon;
grant select, insert, update, delete on public.market_rates to authenticated;

create policy market_rates_select on public.market_rates for select to anon, authenticated
  using (active or (select private.is_lb_staff()));
create policy market_rates_insert on public.market_rates for insert to authenticated
  with check ((select private.is_lb_admin()));
create policy market_rates_update on public.market_rates for update to authenticated
  using ((select private.is_lb_admin())) with check ((select private.is_lb_admin()));
create policy market_rates_delete on public.market_rates for delete to authenticated
  using ((select private.is_lb_admin()));

-- First researched rates (16 Dec 2026). The Market rates panel in the console
-- updates them. Godown rents are asking rents in KES per sq ft per month from
-- live listings; mortgage rates are each bank's average disclosed rate.
insert into public.market_rates (kind, label, rate_low, rate_high, source, source_url, as_of, sort_order) values
  ('godown_rent_sqft', 'Ruiru and Eastern Bypass', 20, 40,
   'Asking rents in BuyRentKenya warehouse listings', 'https://www.buyrentkenya.com/warehouses-for-rent/kiambu/ruiru', date '2026-12-16', 10),
  ('godown_rent_sqft', 'Industrial Area and Mombasa Road', 30, 48,
   'Asking rents in BuyRentKenya warehouse listings', 'https://www.buyrentkenya.com/warehouses-for-rent/nairobi', date '2026-12-16', 20),
  ('mortgage_rate', 'Co-operative Bank', 9, 9,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 10),
  ('mortgage_rate', 'NCBA Bank', 9.6, 9.6,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 20),
  ('mortgage_rate', 'Absa Bank Kenya', 13.59, 13.59,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 30),
  ('mortgage_rate', 'KCB Bank', 13.7, 13.7,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 40),
  ('mortgage_rate', 'Standard Chartered', 15.27, 15.27,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 50),
  ('mortgage_rate', 'Stanbic Bank', 15.44, 15.44,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 60),
  ('mortgage_rate', 'Equity Bank', 17.41, 17.41,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 70),
  ('mortgage_rate', 'HFC (HF Group)', 18.95, 18.95,
   'Average mortgage rate disclosed on the KBA cost of credit portal, via Business Radar', 'https://businessradar.co.ke/mortgage-rates-in-kenya/', date '2026-11-10', 80);
