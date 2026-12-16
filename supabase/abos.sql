-- PhysioPro: bezahlte Abos über Stripe Billing (Pro / Praxis, monatlich oder jährlich).
-- Im Supabase SQL-Editor EINMAL ausführen (nach mitgliedschaft.sql). Darf erneut ausgeführt werden.

-- ── Abos (schreibt nur der Server, wenn Stripe Bescheid gibt) ──
create table if not exists public.plan_subs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pro', 'praxis')),
  status text not null,                 -- active, trialing, past_due, canceled, …
  until timestamptz,                    -- Ende des bezahlten Zeitraums
  cancel_at_end boolean not null default false,
  billing text,                         -- month / year
  customer text,
  subscription text,
  email text,
  updated_at timestamptz not null default now()
);
alter table public.plan_subs enable row level security;
drop policy if exists plan_subs_read on public.plan_subs;
create policy plan_subs_read on public.plan_subs for select to authenticated using (user_id = auth.uid() or is_admin());
revoke insert, update, delete on public.plan_subs from anon, authenticated;

-- ── Stripe-Einrichtung (nur für den Server, keine Rechte für die App) ──
create table if not exists public.billing_config (
  id int primary key default 1 check (id = 1),
  livemode boolean,
  prices jsonb,
  webhook_id text,
  webhook_secret text,
  portal_config text,
  updated_at timestamptz not null default now()
);
alter table public.billing_config enable row level security;
revoke all on public.billing_config from anon, authenticated;

-- ── Effektiver Plan: jetzt auch mit bezahltem Abo ──
create or replace function public.plan_for(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare em text; g plan_grants; t therapists; s plan_settings; own uuid; op jsonb; sub plan_subs;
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
  -- Bezahltes Abo (bei Zahlungsproblemen noch 7 Tage Kulanz)
  select * into sub from plan_subs where user_id = uid
    and status in ('active', 'trialing', 'past_due') and (until is null or until + interval '7 days' > now());
  if found then
    return jsonb_build_object('plan', sub.plan, 'source', 'paid', 'until', sub.until, 'status', sub.status, 'cancel_at_end', sub.cancel_at_end, 'billing', sub.billing, 'limit', null);
  end if;
  select * into t from therapists where id = uid;
  if found and t.plan <> 'start' and (t.plan_until is null or t.plan_until > now()) then
    return jsonb_build_object('plan', t.plan, 'source', 'paid', 'until', t.plan_until, 'limit', null);
  end if;
  if coalesce(s.beta_free_pro, true) then return jsonb_build_object('plan', 'pro', 'source', 'beta', 'limit', null); end if;
  return jsonb_build_object('plan', 'start', 'source', 'free', 'limit', coalesce(s.start_patient_limit, 15));
end $$;
revoke all on function public.plan_for(uuid) from public, anon, authenticated;
grant execute on function public.plan_for(uuid) to service_role;

-- ── Tabellenrechte (in diesem Projekt nicht automatisch vergeben) ──
grant select, insert, update, delete on public.plan_grants to authenticated;
grant select on public.plan_settings to authenticated;
grant select on public.plan_subs to authenticated;
grant all on public.plan_grants, public.plan_settings, public.plan_subs, public.billing_config to service_role;
