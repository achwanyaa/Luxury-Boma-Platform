-- The API now gives the public no more than the portal shows, and signed-in
-- people who are not staff nothing extra (security review, 17 Dec 2026).
--
-- DEPLOY ORDER: the app must stop asking for site_visited_on, method, source
-- and checked_on as anon before this is applied, or the portal's listing query
-- is refused. Deploy the code first, then apply this file.
--
-- Two roles, two jobs:
--   anon           The portal reads everything as anon, signed in or not
--                  (src/lib/supabase/public.ts). Column rights and row
--                  policies limit it to what the pages use.
--   authenticated  Staff share this role with any other signed-in account, so
--                  column rights can't tell them apart. The tables that hold
--                  staff-only columns are therefore open to staff rows only:
--                  a client's own staff and LuxuryBoma, with two-factor.

-- ---------------------------------------------------------------------------
-- properties: no designer, developer or visit date for the public; the exact
-- address and map point for staff only
-- ---------------------------------------------------------------------------
revoke select on public.properties from anon;
grant select (
  id, client_id, reference, slug, name, property_type, area_label, near, area_lat, area_lng,
  status, published_at, created_at, updated_at
) on public.properties to anon;

drop policy properties_select on public.properties;
create policy properties_select_public on public.properties for select to anon
  using (status = 'live');
create policy properties_select_staff on public.properties for select to authenticated
  using (private.can_see_client(client_id));

-- ---------------------------------------------------------------------------
-- spec_values: no notes, staff ids, methods or sources for the public (a
-- source names the drawing's author), and no unchecked or not-found facts
-- ---------------------------------------------------------------------------
revoke select on public.spec_values from anon;
grant select (
  id, client_id, property_id, space_id, spec_key,
  value_number, value_boolean, display_value, unit, label
) on public.spec_values to anon;

drop policy spec_values_select on public.spec_values;
create policy spec_values_select_public on public.spec_values for select to anon
  using (label not in ('not_yet_checked', 'not_found') and private.property_is_live(property_id));
create policy spec_values_select_staff on public.spec_values for select to authenticated
  using (private.can_see_client(client_id));

-- ---------------------------------------------------------------------------
-- spec_value_history: staff only. The portal no longer shows corrections, and
-- old_row holds the whole earlier fact, notes and staff ids included.
-- ---------------------------------------------------------------------------
revoke select on public.spec_value_history from anon;

drop policy spec_value_history_select on public.spec_value_history;
create policy spec_value_history_select on public.spec_value_history for select to authenticated
  using (private.can_see_client(client_id));

-- ---------------------------------------------------------------------------
-- documents: the public sees the entry for a document marked public, without
-- the staff note or the file's path. Documents marked signed_in wait for buyer
-- accounts: give them a server read that checks visibility and leaves out the
-- note, together with the signed link.
-- ---------------------------------------------------------------------------
revoke select on public.documents from anon;
grant select (
  id, client_id, property_id, title, number, revision, document_date, author, visibility, created_at
) on public.documents to anon;

drop policy documents_select on public.documents;
create policy documents_select_public on public.documents for select to anon
  using (visibility = 'public' and private.property_is_live(property_id));
create policy documents_select_staff on public.documents for select to authenticated
  using (private.can_see_client(client_id));
