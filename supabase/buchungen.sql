-- Online-Buchungen (öffentliche Reservierungsseite). Im Supabase SQL-Editor einmal ausführen.
create table if not exists public.buchungen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  created_at timestamptz not null default now(),
  datum date not null,
  zeit text not null,
  dauer int not null,
  art text,
  name text not null,
  telefon text not null,
  email text,
  notiz text,
  imported boolean not null default false
);
create unique index if not exists buchungen_slot_uniq on public.buchungen (user_id, datum, zeit) where imported = false;
alter table public.buchungen enable row level security;
-- Nur die Praxis-Inhaberin (eingeloggt) darf lesen/ändern; die Reservierungsseite schreibt über die Edge Function (Service-Rolle).
drop policy if exists buchungen_owner_select on public.buchungen;
drop policy if exists buchungen_owner_update on public.buchungen;
create policy buchungen_owner_select on public.buchungen for select to authenticated using (user_id = auth.uid());
create policy buchungen_owner_update on public.buchungen for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
