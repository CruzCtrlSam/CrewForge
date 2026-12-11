begin;

create table public.safety_audit_templates (
  company_code text not null,
  id uuid not null default gen_random_uuid(),
  version text not null,
  title text not null,
  source jsonb not null check (jsonb_typeof(source) = 'object'),
  created_at timestamptz not null default now(),
  primary key (company_code, id),
  unique (company_code, version)
);

create table public.safety_audit_exclusions (
  company_code text not null,
  template_id uuid not null,
  question_id text not null,
  foreign key (company_code, template_id) references public.safety_audit_templates(company_code, id),
  primary key (company_code, template_id, question_id)
);

create table public.safety_audit_records (
  company_code text not null,
  template_id uuid not null,
  id uuid not null,
  auditor_id uuid not null default auth.uid(),
  location text not null check (length(btrim(location)) between 1 and 200),
  audit_date date not null,
  responses jsonb not null check (jsonb_typeof(responses) = 'object'),
  excluded text[] not null,
  area text not null,
  created_at timestamptz not null default now(),
  primary key (company_code, id),
  foreign key (company_code, template_id) references public.safety_audit_templates(company_code, id)
);
create index safety_audit_records_recent on public.safety_audit_records (company_code, audit_date desc, created_at desc);
create index safety_audit_records_template on public.safety_audit_records (company_code, template_id);

alter table public.safety_audit_templates enable row level security;
alter table public.safety_audit_exclusions enable row level security;
alter table public.safety_audit_records enable row level security;

revoke all on public.safety_audit_templates, public.safety_audit_exclusions, public.safety_audit_records from public, anon, authenticated;
grant select on public.safety_audit_templates, public.safety_audit_exclusions, public.safety_audit_records to authenticated;
grant insert (company_code, version, title, source) on public.safety_audit_templates to authenticated;
grant insert (company_code, template_id, question_id), delete on public.safety_audit_exclusions to authenticated;
grant insert (company_code, template_id, id, location, audit_date, responses, excluded, area) on public.safety_audit_records to authenticated;

create policy safety_audit_templates_read on public.safety_audit_templates for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') in ('Admin', 'Safety')
);
create policy safety_audit_templates_import on public.safety_audit_templates for insert to authenticated with check (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') = 'Admin'
);
create policy safety_audit_exclusions_read on public.safety_audit_exclusions for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') in ('Admin', 'Safety')
);
create policy safety_audit_exclusions_hide on public.safety_audit_exclusions for insert to authenticated with check (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') = 'Admin'
);
create policy safety_audit_exclusions_restore on public.safety_audit_exclusions for delete to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') = 'Admin'
);
create policy safety_audit_records_read on public.safety_audit_records for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') in ('Admin', 'Safety')
);
create policy safety_audit_records_submit on public.safety_audit_records for insert to authenticated with check (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') in ('Admin', 'Safety')
  and auditor_id = (select auth.uid())
);

commit;
