-- PhysioPro: Bereich für Auszubildende / Studierende (physiopros.de/student/)
-- Im Supabase SQL-Editor EINMAL ausführen (nach plattform.sql, mitgliedschaft.sql und abos.sql). Darf erneut ausgeführt werden.

-- ── Lerndaten pro Person (Übungspatienten, Protokolle, eigene Übungen, Karteikarten, Lernfortschritt) ──
create table if not exists public.student_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.student_data enable row level security;
drop policy if exists student_data_own on public.student_data;
create policy student_data_own on public.student_data for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── Notizbücher (handschriftliche Notizen) ──
create table if not exists public.student_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Notizbuch',
  cover text,
  paper text not null default 'liniert',
  pages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists student_notes_user on public.student_notes(user_id, updated_at desc);
alter table public.student_notes enable row level security;
drop policy if exists student_notes_own on public.student_notes;
create policy student_notes_own on public.student_notes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── Abo "PhysioPro Student Plus" (5,99 €/Monat). Schreibt nur der Server, wenn Stripe Bescheid gibt ──
create table if not exists public.student_subs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null,
  until timestamptz,
  cancel_at_end boolean not null default false,
  customer text,
  subscription text,
  email text,
  updated_at timestamptz not null default now()
);
alter table public.student_subs enable row level security;
drop policy if exists student_subs_read on public.student_subs;
create policy student_subs_read on public.student_subs for select to authenticated using (user_id = auth.uid() or is_admin());
revoke insert, update, delete on public.student_subs from anon, authenticated;

-- ── Status für die App: Plus aktiv? (Admins und per E-Mail freigeschaltete Personen bekommen Plus gratis) ──
create or replace function public.student_status(uid uuid default auth.uid()) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare em text; sub student_subs;
begin
  if uid is null then return jsonb_build_object('plus', false); end if;
  if uid <> auth.uid() and not is_admin() and coalesce(auth.role(), '') <> 'service_role' then return jsonb_build_object('plus', false); end if;
  if exists (select 1 from app_admins where user_id = uid) then return jsonb_build_object('plus', true, 'source', 'owner'); end if;
  select lower(email) into em from auth.users where id = uid;
  if exists (select 1 from plan_grants where email = em and (until is null or until > now())) then
    return jsonb_build_object('plus', true, 'source', 'grant');
  end if;
  select * into sub from student_subs where user_id = uid
    and status in ('active', 'trialing', 'past_due') and (until is null or until + interval '7 days' > now());
  if found then
    return jsonb_build_object('plus', true, 'source', 'paid', 'until', sub.until, 'status', sub.status, 'cancel_at_end', sub.cancel_at_end);
  end if;
  return jsonb_build_object('plus', false, 'had_sub', exists (select 1 from student_subs where user_id = uid and customer is not null));
end $$;
grant execute on function public.student_status(uuid) to authenticated;

-- ── Dateien für Notizbücher (importierte PDF-Seiten und Bilder), privat pro Person ──
insert into storage.buckets (id, name, public) values ('student-files', 'student-files', false)
  on conflict (id) do nothing;
drop policy if exists student_files_rw on storage.objects;
create policy student_files_rw on storage.objects for all to authenticated
  using (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'student-files' and (storage.foldername(name))[1] = auth.uid()::text);
