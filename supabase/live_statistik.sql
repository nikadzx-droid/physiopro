-- PhysioPro – Live-Chat, doppelte Patienten-Verbindungen, Statistik & Besucherzahlen (Dez. 2026)
-- Im Supabase SQL-Editor EINMAL komplett ausführen (nach allen anderen SQL-Dateien).

-- ── 1) Live-Aktualisierung: Änderungen an Chat, Übungsplan, Terminen und Übungs-Häkchen sofort senden ──
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['pt_messages', 'pt_plans', 'pt_appts', 'pt_logs'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ── 2) Doppelte Verbindungen zusammenführen ──
-- Fall: Patient:in hat sich selbst bei der Physio verbunden UND wurde zusätzlich eingeladen.
-- Dann gab es zwei Chats; die Physio schrieb in den einen, der Patient sah den anderen.
create or replace function public.pt_merge_links(keep uuid, drop_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if keep = drop_id then return; end if;
  update pt_messages set link_id = keep where link_id = drop_id;
  insert into pt_logs (link_id, day, item_id, pain, created_at)
    select keep, day, item_id, pain, created_at from pt_logs where link_id = drop_id
    on conflict (link_id, day, item_id) do nothing;
  update pt_consents set link_id = keep where link_id = drop_id;
  update pt_appts set link_id = keep where link_id = drop_id;
  update buchungen set link_id = keep where link_id = drop_id;
  if not exists (select 1 from pt_plans where link_id = keep and jsonb_array_length(items) > 0) then
    delete from pt_plans where link_id = keep;
    update pt_plans set link_id = keep where link_id = drop_id;
  end if;
  if not exists (select 1 from pt_reviews where link_id = keep) then
    update pt_reviews set link_id = keep where link_id = drop_id;
  end if;
  delete from pt_links where id = drop_id;
end $$;
revoke all on function public.pt_merge_links(uuid, uuid) from public, anon, authenticated;

create or replace function public.pt_claim() returns setof public.pt_links
language plpgsql security definer set search_path = public as $$
declare em text; ph record; k uuid; x record;
begin
  if auth.uid() is null then return; end if;
  select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if em is not null then
    update pt_links set patient_uid = auth.uid()
      where lower(email) = em and patient_uid is null and active;
  end if;
  -- Pro Physio nur EINE Verbindung behalten (bevorzugt die Einladung der Physio)
  for ph in select physio_id from pt_links where patient_uid = auth.uid() and active group by physio_id having count(*) > 1 loop
    select id into k from pt_links where patient_uid = auth.uid() and physio_id = ph.physio_id and active
      order by self_signup asc, created_at asc limit 1;
    for x in select id from pt_links where patient_uid = auth.uid() and physio_id = ph.physio_id and active and id <> k loop
      perform pt_merge_links(k, x.id);
    end loop;
  end loop;
  return query select * from pt_links where patient_uid = auth.uid() and active;
end $$;
revoke all on function public.pt_claim() from public, anon;
grant execute on function public.pt_claim() to authenticated;

-- ── 3) Besucherzahlen (ohne Cookies, ohne IP, nur Seitenaufrufe pro Tag) ──
create table if not exists public.pp_hits (
  day date not null,
  page text not null,
  views int not null default 0,
  primary key (day, page)
);
alter table public.pp_hits enable row level security;   -- kein direkter Zugriff, nur über die Funktionen unten

create or replace function public.pp_hit(p text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p not in ('start', 'app', 'termin', 'physio') then return; end if;
  insert into pp_hits (day, page, views) values ((now() at time zone 'Europe/Berlin')::date, p, 1)
    on conflict (day, page) do update set views = pp_hits.views + 1;
end $$;
revoke all on function public.pp_hit(text) from public;
grant execute on function public.pp_hit(text) to anon, authenticated;

-- ── 4) Plattform-Statistik (nur für Admins) ──
create or replace function public.pp_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare since date := (now() at time zone 'Europe/Berlin')::date - 29; r jsonb;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'hits', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'page', page, 'views', views) order by day) from pp_hits where day >= since), '[]'::jsonb),
    'signups', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', n) order by d) from (
        select (created_at at time zone 'Europe/Berlin')::date d, count(*) n from auth.users where created_at >= since group by 1) s), '[]'::jsonb),
    'users', (select count(*) from auth.users),
    'physios', (select jsonb_object_agg(status, n) from (select status, count(*) n from therapists group by status) s),
    'patients', (select count(distinct patient_uid) from pt_links where patient_uid is not null),
    'links_active', (select count(*) from pt_links where active),
    'links_waiting', (select count(*) from pt_links where active and patient_uid is null),
    'msgs7', (select count(*) from pt_messages where created_at > now() - interval '7 days'),
    'logs7', (select count(*) from pt_logs where created_at > now() - interval '7 days'),
    'active7', (select count(distinct link_id) from pt_logs where created_at > now() - interval '7 days'),
    'bookings30', (select count(*) from buchungen where created_at > now() - interval '30 days')
  ) into r;
  return r;
end $$;
revoke all on function public.pp_stats() from public, anon;
grant execute on function public.pp_stats() to authenticated;
