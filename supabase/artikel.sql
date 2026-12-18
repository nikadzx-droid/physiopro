-- Ratgeber-Artikel für physiopros.de: KI-Entwurf mit Quellen → Prüfung durch Admin → Veröffentlichung
create table if not exists public.artikel (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text unique not null,
  titel text not null,
  kurz text default '',
  inhalt text default '',
  quellen jsonb default '[]'::jsonb,
  thema text default '',
  status text not null default 'entwurf' check (status in ('entwurf','veroeffentlicht')),
  geprueft_am timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  published_at timestamptz
);
alter table public.artikel enable row level security;
drop policy if exists artikel_public on public.artikel;
create policy artikel_public on public.artikel for select to anon, authenticated using (status = 'veroeffentlicht');
drop policy if exists artikel_admin on public.artikel;
create policy artikel_admin on public.artikel for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
grant select on public.artikel to anon;
grant select, insert, update, delete on public.artikel to authenticated;
