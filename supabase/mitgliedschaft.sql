-- PhysioPro: Mitgliedschaften (Start / Pro / Praxis), Beta-Phase und Gratis-Zugänge per E-Mail.
-- Im Supabase SQL-Editor EINMAL ausführen (nach plattform.sql). Darf erneut ausgeführt werden.

-- ── Einstellungen (eine Zeile) ──
create table if not exists public.plan_settings (
  id int primary key default 1 check (id = 1),
  beta_free_pro boolean not null default true,      -- solange true: alle Physios haben Pro gratis
  start_patient_limit int not null default 15
);
insert into public.plan_settings (id) values (1) on conflict do nothing;
alter table public.plan_settings enable row level security;
drop policy if exists plan_settings_read on public.plan_settings;
create policy plan_settings_read on public.plan_settings for select to authenticated using (true);

-- ── Gebuchter Plan pro Physio (wird später nur vom Server / Stripe gesetzt) ──
alter table public.therapists add column if not exists plan text not null default 'start';
alter table public.therapists add column if not exists plan_until timestamptz;
do $$ begin
  alter table public.therapists add constraint therapists_plan_chk check (plan in ('start', 'pro', 'praxis'));
exception when duplicate_object then null; end $$;

-- ── Gratis-Zugänge: bestimmte E-Mail-Adressen bekommen einen Plan geschenkt ──
create table if not exists public.plan_grants (
  email text primary key check (email = lower(trim(email)) and position('@' in email) > 1),
  plan text not null default 'praxis' check (plan in ('pro', 'praxis')),
  note text,
  until timestamptz,                                -- leer = unbefristet
  created_at timestamptz not null default now()
);
alter table public.plan_grants enable row level security;
drop policy if exists plan_grants_admin on public.plan_grants;
create policy plan_grants_admin on public.plan_grants for all to authenticated
  using (is_admin()) with check (is_admin());

-- ── Effektiver Plan einer Person ──
-- Reihenfolge: Admin → Gratis-Zugang (E-Mail) → gebuchter Plan → Beta → Start
create or replace function public.plan_for(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare em text; g plan_grants; t therapists; s plan_settings; own uuid; op jsonb;
begin
  select * into s from plan_settings where id = 1;
  -- Aktives Team-Mitglied einer Praxis: bekommt den Plan der Praxis-Inhaberin
  select p.owner into own from praxis_mitglieder m join praxen p on p.id = m.praxis_id
    where m.user_id = uid and m.status = 'aktiv' and p.owner <> uid limit 1;
  if own is not null then
    op := plan_for(own);
    if op->>'plan' = 'praxis' then return op || jsonb_build_object('source', 'team'); end if;
  end if;
  if exists (select 1 from app_admins where user_id = uid) then
    return jsonb_build_object('plan', 'praxis', 'source', 'owner', 'limit', null);
  end if;
  select lower(email) into em from auth.users where id = uid;
  select * into g from plan_grants where email = em and (until is null or until > now());
  if found then return jsonb_build_object('plan', g.plan, 'source', 'grant', 'until', g.until, 'limit', null); end if;
  select * into t from therapists where id = uid;
  if found and t.plan <> 'start' and (t.plan_until is null or t.plan_until > now()) then
    return jsonb_build_object('plan', t.plan, 'source', 'paid', 'until', t.plan_until, 'limit', null);
  end if;
  if coalesce(s.beta_free_pro, true) then return jsonb_build_object('plan', 'pro', 'source', 'beta', 'limit', null); end if;
  return jsonb_build_object('plan', 'start', 'source', 'free', 'limit', coalesce(s.start_patient_limit, 15));
end $$;
revoke all on function public.plan_for(uuid) from public, anon, authenticated;
grant execute on function public.plan_for(uuid) to service_role;   -- für die Edge Function

create or replace function public.my_plan() returns jsonb
language sql stable security definer set search_path = public as $$
  select plan_for(auth.uid())
$$;
revoke all on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;
