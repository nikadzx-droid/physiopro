-- PhysioPro als Plattform: Physio-Profile, Suche, Fotos, Urkunden, Einwilligungen, Online-Zahlung.
-- Im Supabase SQL-Editor EINMAL ausführen (nach patienten_app.sql und patienten_termine.sql).

-- ── Admins (prüfen und geben neue Physios frei) ──
create table if not exists public.app_admins (user_id uuid primary key);
alter table public.app_admins enable row level security;
-- Die Inhaberin der bestehenden Praxis-Daten wird Admin
insert into public.app_admins (user_id)
  select distinct user_id from public.kv where key = 'termine' on conflict do nothing;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_admins where user_id = auth.uid())
$$;
grant execute on function public.is_admin() to authenticated;

-- ── Physio-Profile ──
create table if not exists public.therapists (
  id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  name text not null,
  title text not null default 'Physiotherapeut/in',
  photo_url text,
  bio text,
  phone text,
  email text,
  street text,
  zip text,
  city text,
  lat double precision,
  lng double precision,
  home_visits boolean not null default false,
  online boolean not null default false,
  languages text[] not null default '{de}',
  services jsonb not null default '[]'::jsonb,   -- [{name, min, price, online}]
  hours jsonb not null default '{}'::jsonb,      -- {"1":[["17:00","19:00"]], …} 0 = So … 6 = Sa
  diploma_path text,
  ai_check jsonb,
  review_note text,
  stripe_account text,
  stripe_ready boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.therapists enable row level security;
drop policy if exists therapists_own on public.therapists;
drop policy if exists therapists_admin on public.therapists;
create policy therapists_own on public.therapists for all to authenticated
  using (id = auth.uid() or is_admin()) with check (id = auth.uid());
-- Eigene Zeile: nur diese Spalten darf die Physio selbst setzen (Status, KI-Ergebnis, Stripe nur über den Server)
revoke insert, update on public.therapists from authenticated;
grant select, delete on public.therapists to authenticated;
grant insert (id, name, title, photo_url, bio, phone, email, street, zip, city, lat, lng, home_visits, online, languages, services, hours, diploma_path, updated_at) on public.therapists to authenticated;
grant update (name, title, photo_url, bio, phone, email, street, zip, city, lat, lng, home_visits, online, languages, services, hours, diploma_path, updated_at) on public.therapists to authenticated;

-- Öffentliche Ansicht für die Suche (nur freigegebene Physios, ohne Telefon/E-Mail/Urkunde)
create or replace view public.therapists_public as
  select id, name, title, photo_url, bio, city, zip, lat, lng, home_visits, online, languages, services, hours,
         stripe_ready as pays_online
  from public.therapists where status = 'approved';
grant select on public.therapists_public to anon, authenticated;

-- Admin: freigeben / ablehnen
create or replace function public.admin_review(t uuid, approve boolean, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update therapists set status = case when approve then 'approved' else 'rejected' end, review_note = note, updated_at = now() where id = t;
end $$;
revoke all on function public.admin_review(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review(uuid, boolean, text) to authenticated;

-- ── Speicher: Profilfotos (öffentlich) und Urkunden (privat) ──
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('diplomas', 'diplomas', false) on conflict (id) do nothing;
drop policy if exists avatars_read on storage.objects;
drop policy if exists avatars_write on storage.objects;
drop policy if exists avatars_update on storage.objects;
drop policy if exists diplomas_write on storage.objects;
drop policy if exists diplomas_read on storage.objects;
create policy avatars_read on storage.objects for select using (bucket_id = 'avatars');
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy diplomas_write on storage.objects for insert to authenticated
  with check (bucket_id = 'diplomas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy diplomas_read on storage.objects for select to authenticated
  using (bucket_id = 'diplomas' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- ── Patienten ohne Einladung: selbst mit einer Physio verbinden ──
alter table public.pt_links add column if not exists self_signup boolean not null default false;
alter table public.pt_links add column if not exists phone text;
create or replace function public.pt_connect(t uuid, pname text, pphone text default null) returns public.pt_links
language plpgsql security definer set search_path = public as $$
declare em text; nm text; k text; r pt_links;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  if not exists (select 1 from therapists where id = t and status = 'approved') then raise exception 'therapist not available'; end if;
  select * into r from pt_links where physio_id = t and patient_uid = auth.uid();
  if found then
    if not r.active then update pt_links set active = true where id = r.id returning * into r; end if;
    return r;
  end if;
  select lower(email) into em from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if em is null then raise exception 'email not confirmed'; end if;
  nm := left(coalesce(nullif(trim(pname), ''), split_part(em, '@', 1)), 80);
  k := nm;
  if exists (select 1 from pt_links where physio_id = t and patient_key = k) then k := nm || ' (' || split_part(em, '@', 1) || ')'; end if;
  insert into pt_links (physio_id, patient_key, patient_name, email, patient_uid, self_signup, phone)
    values (t, k, nm, em, auth.uid(), true, left(pphone, 30)) returning * into r;
  return r;
end $$;
revoke all on function public.pt_connect(uuid, text, text) from public, anon;
grant execute on function public.pt_connect(uuid, text, text) to authenticated;

-- ── Digitale Einwilligungen (Behandlungsvertrag, Videobehandlung, Datenschutz) ──
create table if not exists public.pt_consents (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.pt_links(id) on delete cascade,
  kind text not null,                -- 'vertrag_online'
  version text not null,
  signed_name text not null,
  accepted_at timestamptz not null default now(),
  user_agent text
);
alter table public.pt_consents enable row level security;
drop policy if exists pt_consents_patient on public.pt_consents;
drop policy if exists pt_consents_physio on public.pt_consents;
create policy pt_consents_patient on public.pt_consents for all to authenticated
  using (pt_is_patient(link_id)) with check (pt_is_patient(link_id));
create policy pt_consents_physio on public.pt_consents for select to authenticated
  using (pt_is_physio(link_id));
grant select, insert on public.pt_consents to authenticated;

-- ── Online-Zahlung (Stripe) für Buchungen ──
alter table public.buchungen add column if not exists status text not null default 'confirmed';
alter table public.buchungen add column if not exists price numeric;
alter table public.buchungen add column if not exists paid boolean not null default false;
alter table public.buchungen add column if not exists payment_id text;
alter table public.buchungen add column if not exists hausbesuch boolean not null default false;
alter table public.buchungen add column if not exists adresse text;
alter table public.pt_appts add column if not exists paid boolean not null default false;
alter table public.pt_appts add column if not exists price numeric;

-- Serverfunktionen (Service-Rolle) brauchen vollen Zugriff auf die neuen Tabellen
grant all on public.therapists, public.app_admins, public.pt_consents, public.pt_links, public.pt_plans, public.pt_logs, public.pt_messages, public.pt_appts, public.push_subs to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.app_admins to authenticated;
