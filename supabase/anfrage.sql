-- Nachricht an eine Physio ohne Termin = nur „Anfrage“, noch keine Patientin / kein Patient.
-- Patient:in wird man erst mit dem ersten Termin (Eintrag in pt_appts).
alter table public.pt_links add column if not exists anfrage boolean not null default false;

drop function if exists public.pt_connect(uuid, text, text);
create or replace function public.pt_connect(t uuid, pname text, pphone text default null, nur_anfrage boolean default false) returns public.pt_links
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
  insert into pt_links (physio_id, patient_key, patient_name, email, patient_uid, self_signup, phone, anfrage)
    values (t, k, nm, em, auth.uid(), true, left(pphone, 30), coalesce(nur_anfrage, false)) returning * into r;
  return r;
end $$;
revoke all on function public.pt_connect(uuid, text, text, boolean) from public, anon;
grant execute on function public.pt_connect(uuid, text, text, boolean) to authenticated;

-- Erster Termin macht aus der Anfrage eine Patientin / einen Patienten
create or replace function public.pt_appt_makes_patient() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update pt_links set anfrage = false where id = new.link_id and anfrage;
  return new;
end $$;
drop trigger if exists pt_appt_makes_patient on public.pt_appts;
create trigger pt_appt_makes_patient after insert on public.pt_appts for each row execute function public.pt_appt_makes_patient();

-- Bestehende Verbindungen nur aus dem Chat (selbst angemeldet, nie ein Termin) zu Anfragen machen
update public.pt_links l set anfrage = true
 where l.self_signup and not l.anfrage
   and not exists (select 1 from public.pt_appts a where a.link_id = l.id)
   and not exists (select 1 from public.buchungen b where b.link_id = l.id);
