begin;

-- Removal is a reversible archive operation; signatures and original rows remain.
alter table public.toolbox_signins add column if not exists voided_at timestamptz;
alter table public.toolbox_signins add column if not exists voided_by uuid;
alter table public.toolbox_signins add column if not exists void_reason text;
alter table public.toolbox_signins add column if not exists void_batch uuid;
alter table public.toolbox_daily_sheets add column if not exists voided_at timestamptz;
alter table public.toolbox_daily_sheets add column if not exists voided_by uuid;
alter table public.toolbox_daily_sheets add column if not exists void_reason text;
alter table public.toolbox_daily_sheets add column if not exists void_batch uuid;

create table if not exists crewforge_audit_private.toolbox_archive_events (
  id uuid primary key default gen_random_uuid(),
  company_code text not null,
  area text not null,
  sheet_date date not null,
  event_type text not null,
  attendee_id uuid,
  batch_id uuid,
  reason text not null,
  actor_id uuid,
  affected_rows integer not null default 0,
  event_at timestamptz not null default now()
);
alter table crewforge_audit_private.toolbox_archive_events enable row level security;
revoke all on crewforge_audit_private.toolbox_archive_events from public,anon,authenticated;

-- All ordinary readers, including Safety/Owner and older cached clients, see
-- active records only. Archived records are surfaced via the authorized RPC.
drop policy if exists toolbox_signins_read on public.toolbox_signins;
create policy toolbox_signins_read on public.toolbox_signins for select to authenticated
  using (voided_at is null and crewforge_audit_private.toolbox_access(company_code,area,foreman,false));
drop policy if exists toolbox_daily_sheets_read on public.toolbox_daily_sheets;
create policy toolbox_daily_sheets_read on public.toolbox_daily_sheets for select to authenticated
  using (voided_at is null and crewforge_audit_private.toolbox_access(company_code,area,null,false));
drop policy if exists toolbox_daily_sheets_insert on public.toolbox_daily_sheets;
create policy toolbox_daily_sheets_insert on public.toolbox_daily_sheets for insert to authenticated
  with check (voided_at is null and crewforge_audit_private.toolbox_access(company_code,area,null,true) and updated_by=auth.uid());
drop policy if exists toolbox_daily_sheets_update on public.toolbox_daily_sheets;
create policy toolbox_daily_sheets_update on public.toolbox_daily_sheets for update to authenticated
  using (voided_at is null and crewforge_audit_private.toolbox_access(company_code,area,null,true))
  with check (voided_at is null and crewforge_audit_private.toolbox_access(company_code,area,null,true) and updated_by=auth.uid());
revoke insert,update on public.toolbox_daily_sheets from authenticated;
grant insert(company_code,sheet_date,area,title,location,instructor,notes,updated_by,updated_at)
  on public.toolbox_daily_sheets to authenticated;
grant update(company_code,sheet_date,area,title,location,instructor,notes,updated_by,updated_at)
  on public.toolbox_daily_sheets to authenticated;

create or replace function crewforge_audit_private.change_toolbox_attendance(
  p_company text,p_area text,p_date date,p_action text,p_attendee uuid,p_reason text
) returns integer language plpgsql security definer set search_path='' as $$
declare
  v_batch uuid; v_count integer:=0; v_sheet_count integer:=0; v_reason text:=btrim(coalesce(p_reason,''));
begin
  if not crewforge_audit_private.toolbox_access(p_company,p_area,null,true) then
    raise exception 'Not authorized.' using errcode='42501';
  end if;
  if p_date is null or coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_action,'') not in ('void_attendee','void_sheet','restore_attendee','restore_sheet','reopen_sheet')
    or ((p_action in ('void_attendee','restore_attendee')) <> (p_attendee is not null))
    or length(v_reason) not between 1 and 500 then
    raise exception 'Check the attendance action and reason.' using errcode='22023';
  end if;
  -- Same lock used by both QR and manual submissions.
  perform pg_advisory_xact_lock(620124,hashtext(p_company));
  if p_action='void_attendee' then
    v_batch:=gen_random_uuid();
    update public.toolbox_signins set voided_at=now(),voided_by=auth.uid(),void_reason=v_reason,void_batch=v_batch
    where id=p_attendee and company_code=p_company and area=p_area and sheet_date=p_date and voided_at is null;
    get diagnostics v_count=row_count;
  elsif p_action='void_sheet' then
    v_batch:=gen_random_uuid();
    update public.toolbox_signins set voided_at=now(),voided_by=auth.uid(),void_reason=v_reason,void_batch=v_batch
    where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is null;
    get diagnostics v_count=row_count;
    if v_count>0 or exists(select 1 from public.toolbox_daily_sheets where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is null) then
      insert into public.toolbox_daily_sheets(company_code,area,sheet_date,updated_by,voided_at,voided_by,void_reason,void_batch)
      values(p_company,p_area,p_date,auth.uid(),now(),auth.uid(),v_reason,v_batch)
      on conflict(company_code,sheet_date,area) do update set voided_at=excluded.voided_at,voided_by=excluded.voided_by,
        void_reason=excluded.void_reason,void_batch=excluded.void_batch;
      get diagnostics v_sheet_count=row_count;
    end if;
  elsif p_action='restore_attendee' then
    select void_batch into v_batch from public.toolbox_signins
    where id=p_attendee and company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
    update public.toolbox_signins set voided_at=null,voided_by=null,void_reason=null,void_batch=null
    where id=p_attendee and company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
    get diagnostics v_count=row_count;
    if v_count>0 then
      update public.toolbox_daily_sheets set voided_at=null,voided_by=null,void_reason=null,void_batch=null
      where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
      get diagnostics v_sheet_count=row_count;
    end if;
  else
    select void_batch into v_batch from public.toolbox_daily_sheets
    where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
    if found then
      if p_action='restore_sheet' then
        -- Restore only the entries archived as part of this sheet action.
        -- Attendees deleted individually before it stay archived.
        update public.toolbox_signins set voided_at=null,voided_by=null,void_reason=null,void_batch=null
        where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null and void_batch=v_batch;
        get diagnostics v_count=row_count;
      end if;
      update public.toolbox_daily_sheets set voided_at=null,voided_by=null,void_reason=null,void_batch=null
      where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
      get diagnostics v_sheet_count=row_count;
    end if;
  end if;
  if v_count+v_sheet_count>0 then
    insert into crewforge_audit_private.toolbox_archive_events(company_code,area,sheet_date,event_type,attendee_id,batch_id,reason,actor_id,affected_rows)
    values(p_company,p_area,p_date,p_action,p_attendee,v_batch,v_reason,auth.uid(),v_count+v_sheet_count);
  end if;
  return v_count+v_sheet_count;
end;
$$;
revoke all on function crewforge_audit_private.change_toolbox_attendance(text,text,date,text,uuid,text) from public,anon,authenticated;
grant execute on function crewforge_audit_private.change_toolbox_attendance(text,text,date,text,uuid,text) to authenticated;
create or replace function public.change_toolbox_attendance(p_company text,p_area text,p_date date,p_action text,p_attendee uuid,p_reason text)
returns integer language sql security invoker set search_path='' as $$
  select crewforge_audit_private.change_toolbox_attendance(p_company,p_area,p_date,p_action,p_attendee,p_reason);
$$;
revoke all on function public.change_toolbox_attendance(text,text,date,text,uuid,text) from public,anon,authenticated;
grant execute on function public.change_toolbox_attendance(text,text,date,text,uuid,text) to authenticated;

create or replace function crewforge_audit_private.list_toolbox_archive(p_company text,p_area text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not crewforge_audit_private.toolbox_access(p_company,p_area,null,true) then raise exception 'Not authorized.' using errcode='42501'; end if;
  return jsonb_build_object(
    'attendees',coalesce((select jsonb_agg(jsonb_build_object('id',id,'date',sheet_date,'name',worker_name,'shift',shift,
      'foreman',foreman,'reason',void_reason,'signed',signature is not null) order by sheet_date desc,id) from public.toolbox_signins
      where company_code=p_company and area=p_area and voided_at is not null),'[]'::jsonb),
    'sheets',coalesce((select jsonb_agg(jsonb_build_object('date',sheet_date,'title',title,'reason',void_reason,
      'count',(select count(*) from public.toolbox_signins s where s.company_code=d.company_code and s.area=d.area and s.sheet_date=d.sheet_date and s.void_batch=d.void_batch and s.voided_at is not null)) order by sheet_date desc)
      from public.toolbox_daily_sheets d where company_code=p_company and area=p_area and voided_at is not null),'[]'::jsonb)
  );
end;
$$;
revoke all on function crewforge_audit_private.list_toolbox_archive(text,text) from public,anon,authenticated;
grant execute on function crewforge_audit_private.list_toolbox_archive(text,text) to authenticated;
create or replace function public.list_toolbox_archive(p_company text,p_area text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select crewforge_audit_private.list_toolbox_archive(p_company,p_area);
$$;
revoke all on function public.list_toolbox_archive(text,text) from public,anon,authenticated;
grant execute on function public.list_toolbox_archive(text,text) to authenticated;

-- A worker signing again on an archived day creates a current roster without
-- restoring any removed attendees. Keep the former metadata and log reopening.
create or replace function crewforge_audit_private.reopen_toolbox_on_signin()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_batch uuid;
begin
  select void_batch into v_batch from public.toolbox_daily_sheets
    where company_code=new.company_code and area=new.area and sheet_date=new.sheet_date and voided_at is not null;
  if found then
    update public.toolbox_daily_sheets set voided_at=null,voided_by=null,void_reason=null,void_batch=null
    where company_code=new.company_code and area=new.area and sheet_date=new.sheet_date and voided_at is not null;
    insert into crewforge_audit_private.toolbox_archive_events(company_code,area,sheet_date,event_type,attendee_id,batch_id,reason,actor_id,affected_rows)
    values(new.company_code,new.area,new.sheet_date,'reopen_on_signin',new.id,v_batch,'New sign-in; archived attendees remain archived.',auth.uid(),1);
  end if;
  return new;
end;
$$;
revoke all on function crewforge_audit_private.reopen_toolbox_on_signin() from public,anon,authenticated;
drop trigger if exists toolbox_reopen_on_signin on public.toolbox_signins;
create trigger toolbox_reopen_on_signin after insert on public.toolbox_signins
for each row execute function crewforge_audit_private.reopen_toolbox_on_signin();

commit;
