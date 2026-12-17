-- CrewForge role-scoped workspace access. Deploy workspace-access before applying.
begin;
alter table public.company_members drop constraint if exists company_members_role_check;
alter table public.company_members add constraint company_members_role_check check (role in ('Admin','Management','Safety','Quality','Payroll','Foreman'));
drop policy if exists "worker_safety_inbox_read" on public.worker_safety_inbox;
create policy "worker_safety_inbox_read" on public.worker_safety_inbox for select to authenticated using (
  company_code = upper((select auth.jwt())->'app_metadata'->>'company_code')
  and (((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management')
    or (((select auth.jwt())->'app_metadata'->>'role') = 'Foreman' and area = ((select auth.jwt())->'app_metadata'->>'area')))
);
drop policy if exists training_shares_write on public.training_shares;
create policy training_shares_write on public.training_shares for all to authenticated
using (company_code=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management'))
with check (company_code=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management'));
drop policy if exists training_submissions_read on public.training_submissions;
create policy training_submissions_read on public.training_submissions for select to authenticated using (company_code=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management'));
drop policy if exists training_submissions_update on public.training_submissions;
create policy training_submissions_update on public.training_submissions for update to authenticated
using (company_code=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management'))
with check (company_code=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Safety','Management'));
drop policy if exists training_submissions_insert on public.training_submissions;
create policy training_submissions_insert on public.training_submissions for insert to anon,authenticated
with check (exists(select 1 from public.training_shares s where s.id=training_submissions.training_id and s.company_code=training_submissions.company_code));
drop policy if exists "CrewForge management training upload" on storage.objects;
create policy "CrewForge management training upload" on storage.objects for insert to authenticated with check (bucket_id='crewforge-training' and (storage.foldername(name))[1]=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Management'));
drop policy if exists "CrewForge management training delete" on storage.objects;
create policy "CrewForge management training delete" on storage.objects for delete to authenticated using (bucket_id='crewforge-training' and (storage.foldername(name))[1]=upper((select auth.jwt())->'app_metadata'->>'company_code') and ((select auth.jwt())->'app_metadata'->>'role') in ('Admin','Management'));
-- All browser reads and writes go through the authenticated Edge Function.
alter table public.app_state enable row level security;
drop policy if exists "company workspace select" on public.app_state;
drop policy if exists "company workspace insert" on public.app_state;
drop policy if exists "company workspace update" on public.app_state;
drop policy if exists "crewforge_demo_read" on public.app_state;
drop policy if exists "crewforge_demo_insert" on public.app_state;
drop policy if exists "crewforge_demo_update" on public.app_state;
revoke all on table public.app_state from public,anon,authenticated;
commit;
