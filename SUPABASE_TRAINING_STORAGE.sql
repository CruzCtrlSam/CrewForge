begin;

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('crewforge-training', 'crewforge-training', false, array[
  'application/pdf', 'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'video/mp4', 'video/quicktime', 'image/png', 'image/jpeg', 'image/webp'
])
on conflict (id) do nothing;

drop policy if exists "CrewForge company training read" on storage.objects;
create policy "CrewForge company training read" on storage.objects
for select to authenticated using (
  bucket_id = 'crewforge-training'
  and (storage.foldername(name))[1] = upper(nullif(auth.jwt() -> 'app_metadata' ->> 'company_code', ''))
);

drop policy if exists "CrewForge Safety training upload" on storage.objects;
create policy "CrewForge Safety training upload" on storage.objects
for insert to authenticated with check (
  bucket_id = 'crewforge-training'
  and (storage.foldername(name))[1] = upper(nullif(auth.jwt() -> 'app_metadata' ->> 'company_code', ''))
  and auth.jwt() -> 'app_metadata' ->> 'role' = 'Safety'
);

drop policy if exists "CrewForge Safety training delete" on storage.objects;
create policy "CrewForge Safety training delete" on storage.objects
for delete to authenticated using (
  bucket_id = 'crewforge-training'
  and (storage.foldername(name))[1] = upper(nullif(auth.jwt() -> 'app_metadata' ->> 'company_code', ''))
  and auth.jwt() -> 'app_metadata' ->> 'role' = 'Safety'
);

commit;
