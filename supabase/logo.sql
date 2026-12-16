-- PhysioPro – eigenes Logo pro Physio / Praxis (erscheint auf Dokumenten und beim Unterschreiben in der Patienten-App)
alter table public.therapists add column if not exists logo text;
grant update (logo) on public.therapists to authenticated;
create or replace view public.therapists_public as
  select id, name, title, photo_url, bio, city, zip, lat, lng, home_visits, online, languages, services, hours,
         stripe_ready as pays_online, in_praxis, gkv, docs, paypal, logo
  from public.therapists where status = 'approved';
grant select on public.therapists_public to anon, authenticated;
