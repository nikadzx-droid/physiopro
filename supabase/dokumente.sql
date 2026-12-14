-- Patienten-Dokumente: Physio legt Texte fest, Patient unterschreibt mit dem Finger
alter table public.therapists add column if not exists docs jsonb not null default '[]'::jsonb;
grant insert (docs), update (docs) on public.therapists to authenticated;

create or replace view public.therapists_public as
  select id, name, title, photo_url, bio, city, zip, lat, lng, home_visits, online, languages, services, hours,
         stripe_ready as pays_online, in_praxis, gkv, docs
  from public.therapists where status = 'approved';
grant select on public.therapists_public to anon, authenticated;

alter table public.pt_consents add column if not exists title text;
alter table public.pt_consents add column if not exists body text;
alter table public.pt_consents add column if not exists signature text;
grant select, insert on public.pt_consents to authenticated;
