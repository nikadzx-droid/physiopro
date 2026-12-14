-- Physio: Praxis-Besuch und gesetzlich Versicherte (GKV)
alter table public.therapists add column if not exists in_praxis boolean not null default true;
alter table public.therapists add column if not exists gkv boolean not null default false;

create or replace view public.therapists_public as
  select id, name, title, photo_url, bio, city, zip, lat, lng, home_visits, online, languages, services, hours,
         stripe_ready as pays_online, in_praxis, gkv
  from public.therapists where status = 'approved';
grant select on public.therapists_public to anon, authenticated;

-- Spalten-Rechte für die neuen Felder
grant insert (in_praxis, gkv) on public.therapists to authenticated;
grant update (in_praxis, gkv) on public.therapists to authenticated;
