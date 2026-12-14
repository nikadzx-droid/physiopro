-- Fotos & Videos im Chat
alter table public.pt_messages add column if not exists file_path text;
alter table public.pt_messages add column if not exists file_type text;
alter table public.pt_messages add column if not exists file_name text;

insert into storage.buckets (id, name, public, file_size_limit)
values ('chat', 'chat', false, 52428800) on conflict (id) do nothing;

drop policy if exists chat_files_read on storage.objects;
drop policy if exists chat_files_write on storage.objects;
create policy chat_files_read on storage.objects for select to authenticated
  using (bucket_id = 'chat' and exists (select 1 from public.pt_links l where l.id::text = (storage.foldername(name))[1]
         and (l.physio_id = auth.uid() or l.patient_uid = auth.uid())));
create policy chat_files_write on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and exists (select 1 from public.pt_links l where l.id::text = (storage.foldername(name))[1]
         and (l.physio_id = auth.uid() or l.patient_uid = auth.uid())));
