-- The portal shows only a property's area (Tete, 17 Dec 2026), so the public
-- must not be able to read the street address or the exact map point through
-- the API either. anon keeps column-level read rights to everything else, and
-- gets a rounded point (2 decimal places, about 1.1 km) for the area map.

alter table public.properties
  add column area_lat numeric generated always as (round(latitude::numeric, 2)) stored,
  add column area_lng numeric generated always as (round(longitude::numeric, 2)) stored;

revoke select on public.properties from anon;
grant select (
  id, client_id, reference, slug, name, property_type, area_label, near, area_lat, area_lng,
  designed_by, developed_by, status, site_visited_on, published_at, created_at, updated_at
) on public.properties to anon;
