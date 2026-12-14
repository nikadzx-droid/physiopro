-- LooPPhysio Patienten-App. Im Supabase SQL-Editor EINMAL ausführen.
-- Wichtig: Unter Authentication › Providers › Email muss "Confirm email" eingeschaltet bleiben,
-- damit sich niemand mit der E-Mail-Adresse eines Patienten anmelden kann.

create table if not exists public.pt_links (
  id uuid primary key default gen_random_uuid(),
  physio_id uuid not null default auth.uid(),
  patient_key text not null,
  patient_name text not null,
  email text not null,
  patient_uid uuid,
  lang text not null default 'de',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (physio_id, patient_key)
);

create table if not exists public.pt_plans (
  link_id uuid primary key references public.pt_links(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  note text,
  updated_at timestamptz not null default now()
);

create table if not exists public.pt_logs (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.pt_links(id) on delete cascade,
  day date not null default current_date,
  item_id text not null,
  pain smallint check (pain between 0 and 10),
  created_at timestamptz not null default now(),
  unique (link_id, day, item_id)
);

create table if not exists public.pt_messages (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.pt_links(id) on delete cascade,
  from_physio boolean not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists pt_messages_link_idx on public.pt_messages (link_id, created_at);

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid(),
  sub jsonb not null,
  created_at timestamptz not null default now()
);

-- Hilfsfunktionen für die Zugriffsregeln
create or replace function public.pt_is_physio(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pt_links where id = l and physio_id = auth.uid())
$$;
create or replace function public.pt_is_patient(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pt_links where id = l and patient_uid = auth.uid() and active)
$$;

-- Patient verbindet sein (bestätigtes) Konto mit der Einladung, die zu seiner E-Mail passt
create or replace function public.pt_claim() returns setof public.pt_links
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null then return; end if;
  select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if em is not null then
    update pt_links set patient_uid = auth.uid()
      where lower(email) = em and patient_uid is null and active;
  end if;
  return query select * from pt_links where patient_uid = auth.uid() and active;
end $$;
revoke all on function public.pt_claim() from public, anon;
grant execute on function public.pt_claim() to authenticated;

-- Patient darf nur seine Sprache ändern
create or replace function public.pt_set_lang(l text) returns void
language sql security definer set search_path = public as $$
  update pt_links set lang = left(l, 5) where patient_uid = auth.uid()
$$;
revoke all on function public.pt_set_lang(text) from public, anon;
grant execute on function public.pt_set_lang(text) to authenticated;

alter table public.pt_links enable row level security;
alter table public.pt_plans enable row level security;
alter table public.pt_logs enable row level security;
alter table public.pt_messages enable row level security;
alter table public.push_subs enable row level security;

drop policy if exists pt_links_physio on public.pt_links;
drop policy if exists pt_links_patient on public.pt_links;
create policy pt_links_physio on public.pt_links for all to authenticated
  using (physio_id = auth.uid()) with check (physio_id = auth.uid());
create policy pt_links_patient on public.pt_links for select to authenticated
  using (patient_uid = auth.uid() and active);

drop policy if exists pt_plans_physio on public.pt_plans;
drop policy if exists pt_plans_patient on public.pt_plans;
create policy pt_plans_physio on public.pt_plans for all to authenticated
  using (pt_is_physio(link_id)) with check (pt_is_physio(link_id));
create policy pt_plans_patient on public.pt_plans for select to authenticated
  using (pt_is_patient(link_id));

drop policy if exists pt_logs_physio on public.pt_logs;
drop policy if exists pt_logs_patient on public.pt_logs;
create policy pt_logs_physio on public.pt_logs for select to authenticated
  using (pt_is_physio(link_id));
create policy pt_logs_patient on public.pt_logs for all to authenticated
  using (pt_is_patient(link_id)) with check (pt_is_patient(link_id));

drop policy if exists pt_msg_select on public.pt_messages;
drop policy if exists pt_msg_insert on public.pt_messages;
drop policy if exists pt_msg_read on public.pt_messages;
create policy pt_msg_select on public.pt_messages for select to authenticated
  using (pt_is_physio(link_id) or pt_is_patient(link_id));
create policy pt_msg_insert on public.pt_messages for insert to authenticated
  with check ((from_physio and pt_is_physio(link_id)) or (not from_physio and pt_is_patient(link_id)));
create policy pt_msg_read on public.pt_messages for update to authenticated
  using ((from_physio and pt_is_patient(link_id)) or (not from_physio and pt_is_physio(link_id)))
  with check ((from_physio and pt_is_patient(link_id)) or (not from_physio and pt_is_physio(link_id)));

drop policy if exists push_subs_own on public.push_subs;
create policy push_subs_own on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Beim Lesen darf nur "gelesen am" geändert werden, nie der Text
revoke update on public.pt_messages from authenticated;
grant update (read_at) on public.pt_messages to authenticated;

-- Rechte für angemeldete Nutzer (die Zugriffsregeln oben bestimmen, welche Zeilen sie sehen)
grant select, insert, update, delete on public.pt_links, public.pt_plans, public.pt_logs, public.push_subs to authenticated;
grant select, insert on public.pt_messages to authenticated;
grant update (read_at) on public.pt_messages to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.pt_is_physio(uuid), public.pt_is_patient(uuid) to authenticated;
