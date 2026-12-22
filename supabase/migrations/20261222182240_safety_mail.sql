-- Access only via the authenticated Safety mail function.
create table public.safety_contacts (
  id uuid primary key default gen_random_uuid(),
  company text not null references public.companies(code),
  name text not null,
  employee text,
  work text not null default '',
  personal text not null default '',
  preferred text not null check (preferred in ('work','personal')),
  groups text[] not null default '{}',
  unique(company, employee)
);
create table public.safety_mail_log (
  id uuid primary key,
  company text not null references public.companies(code),
  sender uuid not null,
  sender_email text not null,
  created_at timestamptz not null default now(),
  form_id text,
  recipients jsonb not null,
  subject text not null,
  files text[] not null,
  status text not null default 'sending',
  provider_id text
);
create index safety_mail_by_company on public.safety_mail_log(company,created_at desc);
alter table public.safety_contacts enable row level security;
alter table public.safety_mail_log enable row level security;
revoke all on public.safety_contacts,public.safety_mail_log from public,anon,authenticated;
grant select,insert,update,delete on public.safety_contacts to service_role;
grant select,insert on public.safety_mail_log to service_role;
grant update(status,provider_id) on public.safety_mail_log to service_role;
