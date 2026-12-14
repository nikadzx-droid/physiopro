-- Therapie beenden (durch Patient) und Sterne-Bewertungen
alter table public.pt_links add column if not exists ended_at timestamptz;
alter table public.pt_links add column if not exists end_reason text;

create or replace function public.pt_end(l uuid, reason text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r pt_links;
begin
  select * into r from pt_links where id = l and patient_uid = auth.uid();
  if not found then raise exception 'not your therapy'; end if;
  insert into pt_messages (link_id, from_physio, body)
    values (l, false, '🛑 Therapie beendet – Grund: ' || left(coalesce(reason, '–'), 80) || coalesce(E'\n' || nullif(left(trim(note), 600), ''), ''));
  delete from pt_appts where link_id = l and datum >= current_date;
  delete from pt_plans where link_id = l;
  update pt_links set active = false, ended_at = now(), end_reason = left(coalesce(reason, ''), 80) where id = l;
end $$;
revoke all on function public.pt_end(uuid, text, text) from public, anon;
grant execute on function public.pt_end(uuid, text, text) to authenticated;

create table if not exists public.pt_reviews (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.pt_links(id) on delete cascade,
  physio_id uuid not null,
  stars int not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  comment text,
  public boolean not null default true,
  first_name text,
  created_at timestamptz not null default now(),
  unique (link_id)
);
alter table public.pt_reviews enable row level security;
drop policy if exists pt_reviews_patient on public.pt_reviews;
drop policy if exists pt_reviews_physio on public.pt_reviews;
create policy pt_reviews_patient on public.pt_reviews for select to authenticated
  using (exists (select 1 from pt_links where id = link_id and patient_uid = auth.uid()));
create policy pt_reviews_physio on public.pt_reviews for select to authenticated
  using (physio_id = auth.uid());
grant select on public.pt_reviews to authenticated;
grant all on public.pt_reviews to service_role;

create or replace function public.pt_review(l uuid, s int, t text[], c text, pub boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r pt_links;
begin
  select * into r from pt_links where id = l and patient_uid = auth.uid();
  if not found then raise exception 'not your therapy'; end if;
  insert into pt_reviews (link_id, physio_id, stars, tags, comment, public, first_name)
    values (l, r.physio_id, greatest(1, least(5, s)), coalesce(t, '{}'), nullif(left(trim(c), 800), ''), coalesce(pub, true), split_part(r.patient_name, ' ', 1))
  on conflict (link_id) do update set stars = excluded.stars, tags = excluded.tags, comment = excluded.comment, public = excluded.public, created_at = now();
end $$;
revoke all on function public.pt_review(uuid, int, text[], text, boolean) from public, anon;
grant execute on function public.pt_review(uuid, int, text[], text, boolean) to authenticated;

-- Öffentlich: Durchschnitt und freigegebene Bewertungen (nur Vorname)
create or replace view public.therapist_ratings as
  select physio_id, round(avg(stars)::numeric, 1) as avg, count(*) as n from public.pt_reviews group by physio_id;
create or replace view public.public_reviews as
  select physio_id, stars, tags, comment, first_name, created_at from public.pt_reviews where public;
grant select on public.therapist_ratings, public.public_reviews to anon, authenticated;
