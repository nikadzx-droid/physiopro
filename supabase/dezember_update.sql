-- PhysioPro – Update 21. Dezember 2026. Im Supabase SQL-Editor EINMAL komplett ausführen. Darf erneut ausgeführt werden.

-- ── 1) Ausweis bei der Physio-Registrierung (privat, wird nach der Prüfung gelöscht) ──
alter table public.therapists add column if not exists id_path text;
alter table public.therapists add column if not exists id_checked_at timestamptz;
grant insert (id_path), update (id_path) on public.therapists to authenticated;
drop policy if exists diplomas_delete on storage.objects;
create policy diplomas_delete on storage.objects for delete to authenticated
  using (bucket_id = 'diplomas' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create or replace function public.admin_review(t uuid, approve boolean, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update therapists set status = case when approve then 'approved' else 'rejected' end, review_note = note, updated_at = now(),
    id_checked_at = case when id_path is not null then now() else id_checked_at end, id_path = null where id = t;
end $$;
revoke all on function public.admin_review(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review(uuid, boolean, text) to authenticated;

-- ── 2) Chat-Übersicht für Patient:innen: alle Chats, auch mit früheren Physios (nur lesen) ──
create or replace function public.pt_was_patient(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pt_links where id = l and patient_uid = auth.uid())
$$;
revoke all on function public.pt_was_patient(uuid) from public, anon;
grant execute on function public.pt_was_patient(uuid) to authenticated;
drop policy if exists pt_msg_select_past on public.pt_messages;
create policy pt_msg_select_past on public.pt_messages for select to authenticated using (public.pt_was_patient(link_id));
create or replace function public.pt_chats() returns table (link_id uuid, physio_id uuid, active boolean, name text, photo_url text, title text, city text,
  last_body text, last_type text, last_file text, last_from_physio boolean, last_at timestamptz, unread int)
language sql stable security definer set search_path = public as $$
  select l.id, l.physio_id, l.active, coalesce(t.name, 'Physiotherapie'), t.photo_url, t.title, t.city,
    left(m.body, 160), m.file_type, left(m.file_name, 300), m.from_physio, coalesce(m.created_at, l.created_at),
    case when l.active then (select count(*)::int from pt_messages u where u.link_id = l.id and u.from_physio and u.read_at is null) else 0 end
  from pt_links l
  left join therapists t on t.id = l.physio_id
  left join lateral (select body, file_type, file_name, from_physio, created_at from pt_messages where link_id = l.id order by created_at desc limit 1) m on true
  where l.patient_uid = auth.uid() and (l.active or m.created_at is not null)
  order by coalesce(m.created_at, l.created_at) desc
$$;
revoke all on function public.pt_chats() from public, anon;
grant execute on function public.pt_chats() to authenticated;

-- ── 3) Übungsfotos der Bibliothek automatisch in der Studierenden-App ──
-- Liefert nur Name, Kategorie, Beschreibung und Foto-Link der Übungen der Plattform-Inhaberin (keine Patientendaten)
create or replace function public.lib_uebungen() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', u->>'name', 'cat', u->>'cat', 'sets', u->>'sets', 'desc', u->>'desc', 'kontra', u->>'kontra',
      'foto', case when u->>'foto' like 'https://%' then u->>'foto' end)), '[]'::jsonb)
  from kv, jsonb_array_elements(case when jsonb_typeof(kv.value::jsonb) = 'array' then kv.value::jsonb else '[]'::jsonb end) u
  where kv.key = 'uebungen' and kv.user_id = (select user_id from app_admins limit 1) and coalesce(u->>'name', '') <> ''
$$;
revoke all on function public.lib_uebungen() from public, anon;
grant execute on function public.lib_uebungen() to authenticated;

-- ── 4) Eigenes Konto löschen (Patient:innen und Studierende) ──
-- Die Behandlungsdokumentation bleibt bei der Physio (gesetzliche Aufbewahrung), die App-Verbindung und das Konto werden entfernt.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not logged in'; end if;
  if exists (select 1 from therapists where id = me) or exists (select 1 from app_admins where user_id = me)
     or exists (select 1 from kv where user_id = me) then
    raise exception 'physio_account';   -- Physio-Konten enthalten Patientenakten mit Aufbewahrungspflicht
  end if;
  delete from pt_appts where datum >= current_date and link_id in (select id from pt_links where patient_uid = me);
  delete from pt_plans where link_id in (select id from pt_links where patient_uid = me);
  update pt_links set active = false, patient_uid = null, ended_at = coalesce(ended_at, now()), end_reason = coalesce(end_reason, 'Konto gelöscht') where patient_uid = me;
  delete from push_subs where user_id = me;
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
