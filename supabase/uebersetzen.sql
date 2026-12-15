-- Zwischenspeicher für Übersetzungen (Oberfläche und Inhalte). Nur die Edge Function (Service Role) liest und schreibt.
create table if not exists public.tr_cache (
  lang text not null,
  kind text not null,
  h text not null,
  src text not null,
  dst text not null,
  created_at timestamptz not null default now(),
  primary key (lang, kind, h)
);
alter table public.tr_cache enable row level security;
revoke all on public.tr_cache from anon, authenticated;
grant select, insert, update, delete on public.tr_cache to service_role;
