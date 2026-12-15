-- PhysioPro – Praxis mit mehreren Therapeut:innen
-- Chef:in (Praxis-Inhaber:in) legt die Praxis an und bekommt einen Code.
-- Therapeut:innen treten mit dem Code bei; die Chef:in gibt sie frei und weist ihnen Patient:innen zu.
-- Die Regeln gelten auf dem Server (RLS): Therapeut:innen sehen nur ihre Patient:innen.

create table if not exists public.praxen (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.praxis_mitglieder (
  praxis_id uuid not null references public.praxen(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text,
  email text,
  status text not null default 'offen' check (status in ('offen', 'aktiv')),
  created_at timestamptz not null default now(),
  primary key (praxis_id, user_id)
);
create unique index if not exists praxis_mitglieder_user on public.praxis_mitglieder(user_id);

-- Patient:innen, Termine und Protokolle der Praxis – ein Datensatz pro Eintrag
create table if not exists public.praxis_items (
  praxis_id uuid not null references public.praxen(id) on delete cascade,
  kind text not null check (kind in ('patient', 'termin', 'protokoll')),
  id text not null,
  patient_key text not null,
  therapeut_id uuid,
  daten jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (praxis_id, kind, id)
);
create index if not exists praxis_items_key on public.praxis_items(praxis_id, patient_key);
create index if not exists praxis_items_upd on public.praxis_items(praxis_id, updated_at);

-- ── Hilfsfunktionen (prüfen Rechte, umgehen RLS gezielt) ──
create or replace function public.praxis_ist_chef(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from praxen where id = p and owner = auth.uid())
$$;
create or replace function public.praxis_ist_aktiv(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from praxis_mitglieder where praxis_id = p and user_id = auth.uid() and status = 'aktiv')
$$;
create or replace function public.praxis_darf_patient(p uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select praxis_ist_chef(p) or (praxis_ist_aktiv(p) and exists (
    select 1 from praxis_items where praxis_id = p and kind = 'patient' and patient_key = k and therapeut_id = auth.uid() and not deleted))
$$;

-- Aktualisierungszeit und Autor immer vom Server
create or replace function public.praxis_items_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists praxis_items_touch on public.praxis_items;
create trigger praxis_items_touch before insert or update on public.praxis_items
for each row execute function public.praxis_items_touch();

-- ── Zugriffsregeln ──
alter table public.praxen enable row level security;
alter table public.praxis_mitglieder enable row level security;
alter table public.praxis_items enable row level security;

drop policy if exists praxen_sehen on public.praxen;
create policy praxen_sehen on public.praxen for select to authenticated
  using (owner = auth.uid() or exists (select 1 from praxis_mitglieder m where m.praxis_id = id and m.user_id = auth.uid()));
drop policy if exists praxen_anlegen on public.praxen;
create policy praxen_anlegen on public.praxen for insert to authenticated with check (owner = auth.uid());
drop policy if exists praxen_aendern on public.praxen;
create policy praxen_aendern on public.praxen for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists mitglieder_sehen on public.praxis_mitglieder;
create policy mitglieder_sehen on public.praxis_mitglieder for select to authenticated
  using (user_id = auth.uid() or praxis_ist_chef(praxis_id));
drop policy if exists mitglieder_chef on public.praxis_mitglieder;
create policy mitglieder_chef on public.praxis_mitglieder for update to authenticated
  using (praxis_ist_chef(praxis_id)) with check (praxis_ist_chef(praxis_id));
drop policy if exists mitglieder_loeschen on public.praxis_mitglieder;
create policy mitglieder_loeschen on public.praxis_mitglieder for delete to authenticated
  using (praxis_ist_chef(praxis_id) or user_id = auth.uid());

drop policy if exists items_sehen on public.praxis_items;
create policy items_sehen on public.praxis_items for select to authenticated
  using (praxis_darf_patient(praxis_id, patient_key));
drop policy if exists items_chef on public.praxis_items;
create policy items_chef on public.praxis_items for all to authenticated
  using (praxis_ist_chef(praxis_id)) with check (praxis_ist_chef(praxis_id));
-- Therapeut:innen dürfen nur Protokolle ihrer eigenen Patient:innen schreiben
drop policy if exists items_protokoll_neu on public.praxis_items;
create policy items_protokoll_neu on public.praxis_items for insert to authenticated
  with check (kind = 'protokoll' and praxis_darf_patient(praxis_id, patient_key));
drop policy if exists items_protokoll_aendern on public.praxis_items;
create policy items_protokoll_aendern on public.praxis_items for update to authenticated
  using (kind = 'protokoll' and praxis_darf_patient(praxis_id, patient_key))
  with check (kind = 'protokoll' and praxis_darf_patient(praxis_id, patient_key));

revoke all on public.praxen, public.praxis_mitglieder, public.praxis_items from anon;
grant select, insert, update on public.praxen to authenticated;
grant select, update, delete on public.praxis_mitglieder to authenticated;
grant select, insert, update on public.praxis_items to authenticated;
grant all on public.praxen, public.praxis_mitglieder, public.praxis_items to service_role;

-- ── Aktionen ──
-- Praxis anlegen (ein Code, 6 Zeichen ohne verwechselbare Buchstaben)
create or replace function public.praxis_anlegen(n text) returns public.praxen
language plpgsql security definer set search_path = public as $$
declare r praxen; c text; i int := 0;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  if exists (select 1 from praxis_mitglieder where user_id = auth.uid()) then raise exception 'Du bist schon Mitglied einer anderen Praxis'; end if;
  select * into r from praxen where owner = auth.uid();
  if found then update praxen set name = coalesce(nullif(trim(n), ''), name) where id = r.id returning * into r; return r; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6));
    exit when not exists (select 1 from praxen where code = c);
    i := i + 1; if i > 20 then raise exception 'kein Code'; end if;
  end loop;
  insert into praxen(owner, name, code) values (auth.uid(), coalesce(nullif(trim(n), ''), 'Meine Praxis'), c) returning * into r;
  return r;
end $$;

-- Mit Code beitreten (wartet auf Freigabe)
create or replace function public.praxis_beitreten(c text, n text) returns text
language plpgsql security definer set search_path = public as $$
declare p praxen; mail text;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into p from praxen where code = upper(trim(c));
  if not found then raise exception 'Code nicht gefunden'; end if;
  if p.owner = auth.uid() then raise exception 'Das ist deine eigene Praxis'; end if;
  if exists (select 1 from praxis_mitglieder where user_id = auth.uid() and praxis_id <> p.id) then raise exception 'Du bist schon Mitglied einer anderen Praxis'; end if;
  select email into mail from auth.users where id = auth.uid();
  insert into praxis_mitglieder(praxis_id, user_id, name, email) values (p.id, auth.uid(), nullif(trim(n), ''), mail)
  on conflict (praxis_id, user_id) do update set name = coalesce(excluded.name, praxis_mitglieder.name);
  return p.name;
end $$;

-- Therapeut:in gibt Übungen an eigene Patient:innen (ändert nur die Übungen)
create or replace function public.praxis_uebungen(p uuid, k text, u jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not praxis_darf_patient(p, k) then raise exception 'nicht erlaubt'; end if;
  update praxis_items set daten = jsonb_set(daten, '{uebungen}', coalesce(u, '[]'::jsonb))
  where praxis_id = p and kind = 'patient' and patient_key = k and not deleted;
end $$;

revoke all on function public.praxis_anlegen(text), public.praxis_beitreten(text, text), public.praxis_uebungen(uuid, text, jsonb) from anon;
grant execute on function public.praxis_anlegen(text), public.praxis_beitreten(text, text), public.praxis_uebungen(uuid, text, jsonb) to authenticated;

-- ── Patienten-App: zugewiesene Therapeut:innen dürfen chatten, Videoanrufe starten und Übungen senden ──
create or replace function public.pt_is_physio(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pt_links where id = l and physio_id = auth.uid())
      or exists (
        select 1 from pt_links k
        join praxen p on p.owner = k.physio_id
        join praxis_mitglieder m on m.praxis_id = p.id and m.user_id = auth.uid() and m.status = 'aktiv'
        join praxis_items i on i.praxis_id = p.id and i.kind = 'patient' and i.patient_key = k.patient_key and i.therapeut_id = auth.uid() and not i.deleted
        where k.id = l)
$$;
drop policy if exists pt_links_praxis on public.pt_links;
create policy pt_links_praxis on public.pt_links for select to authenticated using (pt_is_physio(id));
