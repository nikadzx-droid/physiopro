-- PhysioPro Patienten-App: Termine & Videoanruf. Im Supabase SQL-Editor EINMAL ausführen (nach patienten_app.sql).

alter table public.buchungen add column if not exists video_room text;
alter table public.buchungen add column if not exists link_id uuid;
alter table public.buchungen alter column telefon drop not null;

-- Termine, die der Patient in seiner App sieht
create table if not exists public.pt_appts (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.pt_links(id) on delete cascade,
  datum date not null,
  zeit text not null,
  dauer int not null default 30,
  art text,
  hausbesuch boolean not null default false,
  video boolean not null default false,
  room text,
  source text not null default 'praxis',   -- 'praxis' = aus PhysioPro, 'app' = vom Patienten gebucht
  created_at timestamptz not null default now()
);
create index if not exists pt_appts_link_idx on public.pt_appts (link_id, datum);

alter table public.pt_appts enable row level security;
drop policy if exists pt_appts_physio on public.pt_appts;
drop policy if exists pt_appts_patient on public.pt_appts;
create policy pt_appts_physio on public.pt_appts for all to authenticated
  using (pt_is_physio(link_id)) with check (pt_is_physio(link_id));
create policy pt_appts_patient on public.pt_appts for select to authenticated
  using (pt_is_patient(link_id));

grant select, insert, update, delete on public.pt_appts to authenticated;
