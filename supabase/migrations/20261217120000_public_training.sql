begin;

-- Shared training courses: readable by anyone with the link (anon),
-- published/updated by the course's own company (Safety/Admin).
create table if not exists public.training_shares (
  id text primary key,
  company_code text not null,
  course jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.training_shares enable row level security;

drop policy if exists training_shares_read on public.training_shares;
create policy training_shares_read on public.training_shares
  for select to anon, authenticated using (true);

drop policy if exists training_shares_write on public.training_shares;
create policy training_shares_write on public.training_shares
  for all to authenticated
  using (company_code = upper(auth.jwt()->'app_metadata'->>'company_code')
    and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Admin','Safety'))
  with check (company_code = upper(auth.jwt()->'app_metadata'->>'company_code')
    and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Admin','Safety'));

grant select on public.training_shares to anon, authenticated;
grant insert, update, delete on public.training_shares to authenticated;

-- Public training submissions: anyone can submit a completion for a real
-- shared training; the owning company's Safety/Admin reads and reviews them.
create table if not exists public.training_submissions (
  id text primary key,
  company_code text not null,
  training_id text not null,
  submission jsonb not null,
  received_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
alter table public.training_submissions enable row level security;

drop policy if exists training_submissions_insert on public.training_submissions;
create policy training_submissions_insert on public.training_submissions
  for insert to anon, authenticated
  with check (exists (
    select 1 from public.training_shares s
    where s.id = training_id and s.company_code = company_code));

drop policy if exists training_submissions_read on public.training_submissions;
create policy training_submissions_read on public.training_submissions
  for select to authenticated
  using (company_code = upper(auth.jwt()->'app_metadata'->>'company_code')
    and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Admin','Safety'));

drop policy if exists training_submissions_update on public.training_submissions;
create policy training_submissions_update on public.training_submissions
  for update to authenticated
  using (company_code = upper(auth.jwt()->'app_metadata'->>'company_code')
    and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Admin','Safety'));

grant select, update on public.training_submissions to authenticated;
grant insert on public.training_submissions to anon, authenticated;

-- Let anyone with a training link view that training's files (content).
drop policy if exists training_files_anon_read on storage.objects;
create policy training_files_anon_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'crewforge-training');

commit;
