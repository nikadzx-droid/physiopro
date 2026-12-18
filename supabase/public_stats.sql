-- Öffentliche Zahlen für die Website (nur Anzahlen, keine personenbezogenen Daten)
create or replace function public.public_stats()
returns json
language sql
security definer
set search_path = public
stable
as $$
  select json_build_object(
    'patients',   (select count(*) from auth.users where coalesce(raw_user_meta_data->>'role','') = 'patient'),
    'therapists', (select count(*) from public.therapists_public)
  );
$$;
revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;
