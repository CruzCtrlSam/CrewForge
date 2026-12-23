begin;

-- Toolbox Talk / Stand-down sign-in sheets.
-- Workers scan a standing QR and sign themselves in (anon). Sign-ins group into a
-- daily sheet keyed by date + department + shift + foreman. Safety and foremen add
-- the meeting topic/address and review the sheet (authenticated).

-- One attendee row per worker sign-in.
create table if not exists public.toolbox_signins (
  id uuid primary key,
  company_code text not null references crewforge_audit_private.worker_reporting_companies(code),
  sheet_date date not null,
  area text not null,
  shift text not null,
  foreman text not null,
  worker_name text not null,
  signature text,
  created_at timestamptz not null default now()
);
create index if not exists toolbox_signins_sheet on public.toolbox_signins (company_code, area, sheet_date desc, shift, foreman);
create index if not exists toolbox_signins_rate on public.toolbox_signins (company_code, created_at desc);
alter table public.toolbox_signins enable row level security;
revoke all on public.toolbox_signins from public, anon, authenticated;
grant select on public.toolbox_signins to authenticated;

-- Safety and foremen in the same company read the sign-in rows.
drop policy if exists toolbox_signins_read on public.toolbox_signins;
create policy toolbox_signins_read on public.toolbox_signins for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Safety','Admin','Management','Foreman')
);

-- Sheet-level details filled in by Safety / foremen (topic, address, notes).
create table if not exists public.toolbox_sheets (
  company_code text not null,
  sheet_date date not null,
  area text not null,
  shift text not null,
  foreman text not null,
  topic text,
  address text,
  notes text,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (company_code, sheet_date, area, shift, foreman)
);
alter table public.toolbox_sheets enable row level security;
revoke all on public.toolbox_sheets from public, anon, authenticated;
grant select, insert, update on public.toolbox_sheets to authenticated;

drop policy if exists toolbox_sheets_read on public.toolbox_sheets;
create policy toolbox_sheets_read on public.toolbox_sheets for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Safety','Admin','Management','Foreman')
);

drop policy if exists toolbox_sheets_write on public.toolbox_sheets;
create policy toolbox_sheets_write on public.toolbox_sheets for insert to authenticated with check (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Safety','Admin','Management','Foreman')
);

drop policy if exists toolbox_sheets_update on public.toolbox_sheets;
create policy toolbox_sheets_update on public.toolbox_sheets for update to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Safety','Admin','Management','Foreman')
) with check (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and coalesce(auth.jwt()->'app_metadata'->>'role','') in ('Safety','Admin','Management','Foreman')
);

-- Anonymous sign-in: validate the company and fields, rate-limit, de-dup by id.
create function crewforge_audit_private.submit_toolbox_signin(
  p_id uuid, p_company text, p_date date, p_area text, p_shift text,
  p_foreman text, p_name text, p_signature text
) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_company is null or not exists (
    select 1 from crewforge_audit_private.worker_reporting_companies where code = p_company
  ) or coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_shift,'') not in ('Day','Night')
    or p_date is null or p_date < current_date - 7 or p_date > current_date + 1
    or coalesce(length(btrim(p_foreman)),0) not between 2 and 120
    or coalesce(length(btrim(p_name)),0) not between 2 and 120
    or coalesce(length(p_signature),0) > 400000 then
    raise exception 'Check the required sign-in fields.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(620124, hashtext(p_company));
  if exists (select 1 from public.toolbox_signins where id = p_id and company_code = p_company) then
    return p_id;
  end if;
  if (select count(*) from public.toolbox_signins
      where company_code = p_company and created_at > now() - interval '1 minute') >= 120 then
    raise exception 'Too many sign-ins at once. Wait a minute and retry.' using errcode='54000';
  end if;
  insert into public.toolbox_signins (id, company_code, sheet_date, area, shift, foreman, worker_name, signature)
    values (p_id, p_company, p_date, p_area, p_shift, btrim(p_foreman), btrim(p_name), p_signature);
  return p_id;
end;
$$;
revoke all on function crewforge_audit_private.submit_toolbox_signin(uuid,text,date,text,text,text,text,text) from public;
grant execute on function crewforge_audit_private.submit_toolbox_signin(uuid,text,date,text,text,text,text,text) to anon, authenticated;

create function public.submit_toolbox_signin(
  p_id uuid, p_company text, p_date date, p_area text, p_shift text,
  p_foreman text, p_name text, p_signature text
) returns uuid language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.submit_toolbox_signin(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature);
$$;
revoke all on function public.submit_toolbox_signin(uuid,text,date,text,text,text,text,text) from public;
grant execute on function public.submit_toolbox_signin(uuid,text,date,text,text,text,text,text) to anon, authenticated;

commit;
