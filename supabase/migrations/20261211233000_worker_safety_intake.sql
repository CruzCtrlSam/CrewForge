begin;

create table crewforge_audit_private.worker_reporting_companies (
  code text primary key,
  name text not null
);
insert into crewforge_audit_private.worker_reporting_companies values ('VALOR', 'Valor Steel');

create table public.worker_safety_inbox (
  id uuid primary key,
  company_code text not null references crewforge_audit_private.worker_reporting_companies(code),
  area text not null,
  kind text not null,
  report jsonb not null,
  received_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index worker_safety_inbox_recent on public.worker_safety_inbox (company_code, area, received_at desc);
create index worker_safety_intake_rate on public.worker_safety_inbox (company_code, received_at desc);
alter table public.worker_safety_inbox enable row level security;
revoke all on public.worker_safety_inbox from public, anon, authenticated;
grant select on public.worker_safety_inbox to authenticated;

create policy worker_safety_inbox_read on public.worker_safety_inbox for select to authenticated using (
  company_code = (select upper(auth.jwt()->'app_metadata'->>'company_code'))
  and (select auth.jwt()->'app_metadata'->>'role') in ('Safety','Admin')
);

create function crewforge_audit_private.resolve_worker_company(p_name text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code',code,'name',name)
  from crewforge_audit_private.worker_reporting_companies
  where upper(btrim(p_name)) in (code, upper(name));
$$;
revoke all on function crewforge_audit_private.resolve_worker_company(text) from public;
grant usage on schema crewforge_audit_private to anon;
grant execute on function crewforge_audit_private.resolve_worker_company(text) to anon, authenticated;

create function public.resolve_worker_reporting_company(p_name text)
returns jsonb language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.resolve_worker_company(p_name);
$$;
revoke all on function public.resolve_worker_reporting_company(text) from public;
grant execute on function public.resolve_worker_reporting_company(text) to anon, authenticated;

create function crewforge_audit_private.submit_worker_report(
  p_id uuid, p_company text, p_area text, p_kind text, p_report jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_company is null or not exists (
    select 1 from crewforge_audit_private.worker_reporting_companies where code=p_company
  ) or coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_kind,'') not in ('accident','near-miss','shop-inspection','field-audit')
    or (p_kind='field-audit' and p_area <> 'rebarInstall')
    or (p_kind='shop-inspection' and p_area = 'rebarInstall')
    or jsonb_typeof(p_report) is distinct from 'object'
    or octet_length(p_report::text) > 30000
    or coalesce(length(btrim(p_report->>'reporter')),0) not between 2 and 120
    or coalesce(length(btrim(p_report->>'location')),0) not between 2 and 200 then
    raise exception 'Check the required report fields.' using errcode='22023';
  end if;
  if p_kind in ('accident','near-miss') and coalesce(length(btrim(p_report->>'description')),0) < 5 then
    raise exception 'Describe what happened.' using errcode='22023';
  end if;
  if p_kind in ('shop-inspection','field-audit') and (
    jsonb_typeof(p_report->'checklist') is distinct from 'array'
    or not case when jsonb_typeof(p_report->'checklist')='array' then
      jsonb_array_length(p_report->'checklist') between 1 and 60 else false end
  ) then
    raise exception 'Complete the inspection checklist.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(620123,hashtext(p_company));
  if exists(select 1 from public.worker_safety_inbox where id=p_id and company_code=p_company) then return p_id; end if;
  if (select count(*) from public.worker_safety_inbox
    where company_code=p_company and received_at>now()-interval '1 minute') >= 60 then
    raise exception 'Too many reports at once. Wait a minute and retry.' using errcode='54000';
  end if;
  insert into public.worker_safety_inbox (id,company_code,area,kind,report)
    values(p_id,p_company,p_area,p_kind,p_report);
  return p_id;
end;
$$;
revoke all on function crewforge_audit_private.submit_worker_report(uuid,text,text,text,jsonb) from public;
grant execute on function crewforge_audit_private.submit_worker_report(uuid,text,text,text,jsonb) to anon, authenticated;

create function public.submit_worker_safety_report(p_id uuid,p_company text,p_area text,p_kind text,p_report jsonb)
returns uuid language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.submit_worker_report(p_id,p_company,p_area,p_kind,p_report);
$$;
revoke all on function public.submit_worker_safety_report(uuid,text,text,text,jsonb) from public;
grant execute on function public.submit_worker_safety_report(uuid,text,text,text,jsonb) to anon, authenticated;

create function crewforge_audit_private.review_worker_report(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') not in ('Admin','Safety') then
    raise exception 'Safety or Admin access required.' using errcode='42501';
  end if;
  update public.worker_safety_inbox set reviewed_at=now(), reviewed_by=auth.uid()
    where id=p_id and company_code=upper(auth.jwt()->'app_metadata'->>'company_code') and reviewed_at is null;
  return found;
end;
$$;
revoke all on function crewforge_audit_private.review_worker_report(uuid) from public, anon;
grant execute on function crewforge_audit_private.review_worker_report(uuid) to authenticated;

create function public.review_worker_safety_report(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.review_worker_report(p_id);
$$;
revoke all on function public.review_worker_safety_report(uuid) from public, anon;
grant execute on function public.review_worker_safety_report(uuid) to authenticated;

commit;
