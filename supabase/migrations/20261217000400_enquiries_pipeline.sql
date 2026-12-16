-- The leads pipeline for a client's sales team (Tete, 17 Dec 2026).
-- Realogic's sales people answer WhatsApp, calls and email, and log each
-- enquiry here: who, how to reach them, what they want, which property, the
-- stage and the next step. Buyers have no accounts yet, so this is separate
-- from public.leads (which links a signed-in buyer).
--
-- Walls: a client's own staff and LuxuryBoma staff only, always with
-- two-factor (private.can_see_client). Nothing for anon. Every change is
-- audited. Deleting is allowed so a person's data can be erased on request.

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  property_id uuid,
  name text not null check (length(btrim(name)) between 1 and 120),
  contact text check (contact is null or length(contact) <= 120),
  channel text not null default 'whatsapp'
    check (channel in ('whatsapp', 'call', 'email', 'walk_in', 'other')),
  interest text check (interest is null or length(interest) <= 500),
  stage text not null default 'new'
    check (stage in ('new', 'contacted', 'viewing_booked', 'viewed', 'offer', 'won', 'lost')),
  next_step text check (next_step is null or length(next_step) <= 200),
  next_step_on date,
  notes text check (notes is null or length(notes) <= 4000),
  lost_reason text check (lost_reason is null or length(lost_reason) <= 200),
  assigned_to uuid references auth.users (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  -- An enquiry can only point at one of its own client's properties.
  foreign key (property_id, client_id) references public.properties (id, client_id) on delete set null (property_id)
);
create index enquiries_client_stage_idx on public.enquiries (client_id, stage, updated_at desc);
create index enquiries_property_idx on public.enquiries (property_id);

-- Closing time is kept for won and lost, and cleared if an enquiry reopens.
create function private.enquiry_closed_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.stage in ('won', 'lost') then
    if tg_op = 'INSERT' or old.stage not in ('won', 'lost') then new.closed_at := now(); end if;
  else
    new.closed_at := null;
  end if;
  if tg_op = 'UPDATE' and new.client_id is distinct from old.client_id then
    raise exception 'An enquiry cannot be moved to another client' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger enquiry_closed_at before insert or update on public.enquiries
  for each row execute function private.enquiry_closed_at();
create trigger touch_updated_at before update on public.enquiries
  for each row execute function private.touch_updated_at();
create trigger audit after insert or update or delete on public.enquiries
  for each row execute function private.audit();

alter table public.enquiries enable row level security;
grant select, insert, update, delete on public.enquiries to authenticated;

create policy enquiries_select on public.enquiries for select to authenticated
  using ((select private.can_see_client(client_id)));
create policy enquiries_insert on public.enquiries for insert to authenticated
  with check ((select private.can_see_client(client_id)));
create policy enquiries_update on public.enquiries for update to authenticated
  using ((select private.can_see_client(client_id)))
  with check ((select private.can_see_client(client_id)));
create policy enquiries_delete on public.enquiries for delete to authenticated
  using ((select private.can_see_client(client_id)));
