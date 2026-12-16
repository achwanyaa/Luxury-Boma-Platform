-- Rental yield and price growth for the portal's investment projection on
-- apartments and houses for sale (Tete, 17 Dec 2026). They live in
-- market_rates with the other researched figures, tied to a property type.

alter table public.market_rates drop constraint market_rates_kind_check;
-- Prices can fall, so growth may be negative; every other rate stays 0 or more.
alter table public.market_rates drop constraint market_rates_rate_low_check;
alter table public.market_rates
  add constraint market_rates_rate_low_check
    check (rate_low >= 0 or (kind = 'price_growth' and rate_low > -100));
alter table public.market_rates
  add constraint market_rates_kind_check
    check (kind in ('godown_rent_sqft', 'mortgage_rate', 'rental_yield', 'price_growth')),
  add column property_type text
    check (property_type is null or property_type in ('godown', 'apartment', 'house')),
  -- A yield or growth figure is always for one kind of property.
  add constraint investment_rates_name_their_type
    check ((kind in ('rental_yield', 'price_growth')) = (property_type is not null));

-- Cytonn, Nairobi Metropolitan Area Residential Report 2026 (14 Jun 2026),
-- FY2025/26 averages: apartments 6.4% yield and 0.5% price appreciation;
-- detached houses 5.3% and 1.0%.
insert into public.market_rates (kind, property_type, label, rate_low, rate_high, source, source_url, as_of, sort_order) values
  ('rental_yield', 'apartment', 'Apartments, Nairobi Metropolitan Area', 6.4, 6.4,
   'Cytonn Nairobi Metropolitan Area Residential Report 2026', 'https://www.cytonnreport.com/research/nairobi-metropolitan-area-22', date '2026-06-14', 10),
  ('price_growth', 'apartment', 'Apartments, Nairobi Metropolitan Area', 0.5, 0.5,
   'Cytonn Nairobi Metropolitan Area Residential Report 2026', 'https://www.cytonnreport.com/research/nairobi-metropolitan-area-22', date '2026-06-14', 10),
  ('rental_yield', 'house', 'Detached houses, Nairobi Metropolitan Area', 5.3, 5.3,
   'Cytonn Nairobi Metropolitan Area Residential Report 2026', 'https://www.cytonnreport.com/research/nairobi-metropolitan-area-22', date '2026-06-14', 20),
  ('price_growth', 'house', 'Detached houses, Nairobi Metropolitan Area', 1.0, 1.0,
   'Cytonn Nairobi Metropolitan Area Residential Report 2026', 'https://www.cytonnreport.com/research/nairobi-metropolitan-area-22', date '2026-06-14', 20);
