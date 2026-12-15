begin;

-- Bind owner clearance to the existing, verified Valor account.
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"is_owner": true, "role": "Admin"}'::jsonb
where lower(email) = 'sam@raicesadvisors.com'
  and email_confirmed_at is not null
  and upper(raw_app_meta_data->>'company_code') = 'VALOR';

update public.company_members m
set role = 'Admin'
from auth.users u
where m.user_id = u.id
  and m.company_code = 'VALOR'
  and lower(u.email) = 'sam@raicesadvisors.com'
  and u.email_confirmed_at is not null
  and upper(u.raw_app_meta_data->>'company_code') = 'VALOR'
  and u.raw_app_meta_data->'is_owner' = 'true'::jsonb;

-- Preserve the existing Safety policies and grant only Valor owner access.
create policy "CrewForge Valor owner training upload" on storage.objects
for insert to authenticated with check (
  bucket_id = 'crewforge-training'
  and (storage.foldername(name))[1] = 'VALOR'
  and upper((select auth.jwt())->'app_metadata'->>'company_code') = 'VALOR'
  and (select auth.jwt())->'app_metadata'->'is_owner' = 'true'::jsonb
);

create policy "CrewForge Valor owner training delete" on storage.objects
for delete to authenticated using (
  bucket_id = 'crewforge-training'
  and (storage.foldername(name))[1] = 'VALOR'
  and upper((select auth.jwt())->'app_metadata'->>'company_code') = 'VALOR'
  and (select auth.jwt())->'app_metadata'->'is_owner' = 'true'::jsonb
);

commit;
