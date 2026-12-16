-- Security advisor, 17 Dec 2026. public.rls_auto_enable() is Supabase's own
-- event-trigger function (it switches on row-level security for new tables);
-- the API exposed it to anon and authenticated as a callable function. Event
-- triggers don't need callers to hold EXECUTE, so take it away. Guarded
-- because the function exists only on Supabase, not in the test database.
--
-- The other advisor warnings are deliberate: get_site_client must be callable
-- by anon (the portal finds its client with it) and register_interest by
-- signed-in buyers. Leaked-password protection is an Auth setting, not SQL.
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
