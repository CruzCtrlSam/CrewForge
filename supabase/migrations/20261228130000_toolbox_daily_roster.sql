begin;

-- Department/date is the daily attendance key. Shift and foreman remain recorded
-- for each attendee; every signature remains attached to its original record.
create table if not exists public.toolbox_daily_sheets (
  company_code text not null references crewforge_audit_private.worker_reporting_companies(code),
  sheet_date date not null,
  area text not null check(area in ('rebarFab','solarPiles','skids','rebarInstall')),
  title text not null default '' check(length(title) <= 200),
  location text not null default '' check(length(location) <= 200),
  instructor text not null default '' check(length(instructor) <= 120),
  notes text not null default '' check(length(notes) <= 2000),
  updated_by uuid not null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key(company_code,sheet_date,area)
);
alter table public.toolbox_daily_sheets enable row level security;
revoke all on public.toolbox_daily_sheets from public, anon, authenticated;
grant select, insert, update on public.toolbox_daily_sheets to authenticated;

alter table public.toolbox_signins add column if not exists source text not null default 'qr' check(source in ('qr','manual'));
alter table public.toolbox_signins add column if not exists added_by uuid;
create index if not exists toolbox_signins_daily on public.toolbox_signins(company_code,area,sheet_date desc,created_at,id);

-- Inspect verified server-side identity and active tenant membership. Platform
-- owner is the explicitly protected Valor account, not a browser-selected role.
create or replace function crewforge_audit_private.toolbox_access(p_company text,p_area text,p_foreman text,p_edit boolean)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from auth.users u
    where u.id=auth.uid()
      and upper(u.raw_app_meta_data->>'company_code')=p_company
      and (
        (p_company='VALOR' and u.raw_app_meta_data->>'is_owner'='true')
        or exists (
          select 1 from public.company_members m
          where m.user_id=u.id and m.company_code=p_company and m.active
            and m.role=u.raw_app_meta_data->>'role'
            and (
              m.role='Safety'
              or (not p_edit and m.role in ('Admin','Management'))
              or (not p_edit and m.role='Foreman' and u.raw_app_meta_data->>'area'=p_area
                  and (p_foreman is null or lower(btrim(p_foreman))=lower(btrim(coalesce(nullif(u.raw_app_meta_data->>'employee_name',''),u.raw_app_meta_data->>'display_name','')))))
            )
        )
      )
  );
$$;
revoke all on function crewforge_audit_private.toolbox_access(text,text,text,boolean) from public, anon, authenticated;
grant execute on function crewforge_audit_private.toolbox_access(text,text,text,boolean) to authenticated;
grant usage on schema crewforge_audit_private to authenticated;

drop policy if exists toolbox_signins_read on public.toolbox_signins;
create policy toolbox_signins_read on public.toolbox_signins for select to authenticated
  using (crewforge_audit_private.toolbox_access(company_code,area,foreman,false));
create policy toolbox_daily_sheets_read on public.toolbox_daily_sheets for select to authenticated
  using (crewforge_audit_private.toolbox_access(company_code,area,null,false));
create policy toolbox_daily_sheets_insert on public.toolbox_daily_sheets for insert to authenticated
  with check (crewforge_audit_private.toolbox_access(company_code,area,null,true) and updated_by=auth.uid());
create policy toolbox_daily_sheets_update on public.toolbox_daily_sheets for update to authenticated
  using (crewforge_audit_private.toolbox_access(company_code,area,null,true))
  with check (crewforge_audit_private.toolbox_access(company_code,area,null,true) and updated_by=auth.uid());

-- Legacy metadata remains read-only; do not discard it. Import the latest
-- description of each date/department (all underlying individual rows remain).
revoke insert, update on public.toolbox_sheets from authenticated;
drop policy if exists toolbox_sheets_read on public.toolbox_sheets;
create policy toolbox_sheets_read on public.toolbox_sheets for select to authenticated
  using (crewforge_audit_private.toolbox_access(company_code,area,foreman,false));
insert into public.toolbox_daily_sheets(company_code,sheet_date,area,title,location,notes,updated_by,updated_at)
select distinct on (company_code,sheet_date,area)
  company_code,sheet_date,area,left(coalesce(topic,''),200),left(coalesce(address,''),200),left(coalesce(notes,''),2000),updated_by,updated_at
from public.toolbox_sheets
where updated_by is not null
order by company_code,sheet_date,area,updated_at desc
on conflict do nothing;

-- Public QR submission stays insert-only and is idempotent when the same
-- request is retried. A valid PNG and actual signature are mandatory.
create or replace function crewforge_audit_private.submit_toolbox_signin(
  p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text
) returns uuid language plpgsql security definer set search_path='' as $$
begin
  if p_id is null or p_company is null or not exists (
    select 1 from crewforge_audit_private.worker_reporting_companies where code=p_company
  ) or coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_shift,'') not in ('Day','Night')
    or p_date is null or p_date < current_date-7 or p_date > current_date+1
    or coalesce(length(btrim(p_foreman)),0) not between 2 and 120
    or coalesce(length(btrim(p_name)),0) not between 2 and 120
    or coalesce(length(p_signature),0) not between 30 and 400000
    or p_signature !~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$' then
    raise exception 'Check all required fields and signature.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(620124,hashtext(p_company));
  if exists(select 1 from public.toolbox_signins where id=p_id and company_code=p_company and source='qr'
    and sheet_date=p_date and area=p_area and shift=p_shift and foreman=btrim(p_foreman)
    and worker_name=btrim(p_name) and signature=p_signature) then return p_id; end if;
  if (select count(*) from public.toolbox_signins where company_code=p_company and created_at>now()-interval '1 minute')>=120 then
    raise exception 'Too many sign-ins at once. Wait a minute and retry.' using errcode='54000';
  end if;
  insert into public.toolbox_signins(id,company_code,sheet_date,area,shift,foreman,worker_name,signature,source)
    values(p_id,p_company,p_date,p_area,p_shift,btrim(p_foreman),btrim(p_name),p_signature,'qr');
  return p_id;
end;
$$;

-- Safety and Sam may add a missed attendee to the roster; this is a manual
-- entry, not a claimed signature. An unsigned attendee is explicitly flagged.
-- Signed rows cannot be overwritten or silently deleted from the app.
create or replace function crewforge_audit_private.add_toolbox_attendee(
  p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text
) returns uuid language plpgsql security definer set search_path='' as $$
begin
  if not crewforge_audit_private.toolbox_access(p_company,p_area,null,true) then
    raise exception 'Not authorized.' using errcode='42501';
  end if;
  if p_id is null or p_date is null or p_date>current_date+1
    or coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_shift,'') not in ('Day','Night')
    or coalesce(length(btrim(p_foreman)),0) not between 2 and 120
    or coalesce(length(btrim(p_name)),0) not between 2 and 120
    or (nullif(p_signature,'') is not null and
      (length(p_signature)>400000 or p_signature !~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$')) then
    raise exception 'Check attendee details.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(620124,hashtext(p_company));
  if exists(select 1 from public.toolbox_signins where id=p_id and company_code=p_company and source='manual' and added_by=auth.uid()
    and sheet_date=p_date and area=p_area and shift=p_shift and foreman=btrim(p_foreman)
    and worker_name=btrim(p_name) and signature is not distinct from nullif(p_signature,'')) then return p_id; end if;
  insert into public.toolbox_signins(id,company_code,sheet_date,area,shift,foreman,worker_name,signature,source,added_by)
    values(p_id,p_company,p_date,p_area,p_shift,btrim(p_foreman),btrim(p_name),nullif(p_signature,''),'manual',auth.uid());
  return p_id;
end;
$$;
revoke all on function crewforge_audit_private.add_toolbox_attendee(uuid,text,date,text,text,text,text,text) from public, anon, authenticated;
grant execute on function crewforge_audit_private.add_toolbox_attendee(uuid,text,date,text,text,text,text,text) to authenticated;
create or replace function public.add_toolbox_attendee(
  p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text
) returns uuid language sql security invoker set search_path='' as $$
  select crewforge_audit_private.add_toolbox_attendee(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature);
$$;
revoke all on function public.add_toolbox_attendee(uuid,text,date,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.add_toolbox_attendee(uuid,text,date,text,text,text,text,text) to authenticated;

commit;
