-- Supabase gives every new public table full rights for anon and
-- authenticated by default. Row-level security already blocked the extra
-- rights on market_rates and enquiries, but rights should match the policies
-- (and TRUNCATE ignores row-level security), so reset them as the first
-- privileges migration did for the original tables.

revoke all on public.market_rates, public.enquiries from anon, authenticated;

grant select on public.market_rates to anon;
grant select, insert, update, delete on public.market_rates to authenticated;
grant select, insert, update, delete on public.enquiries to authenticated;
grant all on public.market_rates, public.enquiries to service_role;
