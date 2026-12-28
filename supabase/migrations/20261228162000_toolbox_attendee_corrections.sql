begin;
alter table public.toolbox_signins add column if not exists topics text[] not null default '{}';

-- Exact canonical English names from the bilingual selector. Custom entries
-- remain explicitly marked Other; do not invent a translation of free text.
create or replace function crewforge_audit_private.valid_toolbox_topics(p_topics text[],p_required boolean)
returns boolean language sql immutable set search_path='' as $$
 select p_topics is not null and cardinality(p_topics) between (case when p_required then 1 else 0 end) and 20
 and coalesce(array_ndims(p_topics),1)=1
 and (select count(*)=count(distinct topic) from unnest(p_topics) topic)
 and not exists(select 1 from unnest(p_topics) topic where topic is null or not (
   topic=any(array['Aerial Lifts','Forklifts and Powered Industrial Vehicles','Hand and Power Tools','Mobile Equipment','Welding Safety Program','Compressed Gases Program','Electrical Safety Awareness','Fall Protection','Hazard Communication','Hazard Identification and Assessment','Lockout/Tagout (LOTO)','Emergency Action Plan','Fire Protection','First Aid','Bloodborne Pathogens','Heat Illness Prevention','Noise Awareness','Noise, Hearing and Protection','Personal Protective Equipment'])
   or (left(topic,7)='Other: ' and length(btrim(substr(topic,8))) between 1 and 100)
 ));
$$;
revoke all on function crewforge_audit_private.valid_toolbox_topics(text[],boolean) from public,anon,authenticated;

-- Separate RPC preserves compatibility with previously cached QR forms.
create or replace function crewforge_audit_private.submit_toolbox_signin_with_topics(
 p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text,p_topics text[]
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_exists boolean; v_id uuid;
begin
 if not crewforge_audit_private.valid_toolbox_topics(p_topics,true) then raise exception 'Choose valid topics.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(620124,hashtext(p_company));
 select exists(select 1 from public.toolbox_signins where id=p_id) into v_exists;
 v_id:=crewforge_audit_private.submit_toolbox_signin(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature);
 if v_exists then
   if not exists(select 1 from public.toolbox_signins where id=v_id and topics=p_topics) then raise exception 'Topic mismatch on retry.' using errcode='22023'; end if;
 else update public.toolbox_signins set topics=p_topics where id=v_id;
 end if;
 return v_id;
end;
$$;
revoke all on function crewforge_audit_private.submit_toolbox_signin_with_topics(uuid,text,date,text,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function crewforge_audit_private.submit_toolbox_signin_with_topics(uuid,text,date,text,text,text,text,text,text[]) to anon,authenticated;
create or replace function public.submit_toolbox_signin_with_topics(p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text,p_topics text[])
returns uuid language sql security invoker set search_path='' as $$
 select crewforge_audit_private.submit_toolbox_signin_with_topics(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature,p_topics);
$$;
revoke all on function public.submit_toolbox_signin_with_topics(uuid,text,date,text,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.submit_toolbox_signin_with_topics(uuid,text,date,text,text,text,text,text,text[]) to anon,authenticated;

create or replace function crewforge_audit_private.add_toolbox_attendee_with_topics(
 p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text,p_topics text[]
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_exists boolean; v_id uuid;
begin
 if not crewforge_audit_private.toolbox_access(p_company,p_area,null,true) then raise exception 'Not authorized.' using errcode='42501'; end if;
 if not crewforge_audit_private.valid_toolbox_topics(p_topics,false) then raise exception 'Choose valid topics.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(620124,hashtext(p_company));
 select exists(select 1 from public.toolbox_signins where id=p_id) into v_exists;
 v_id:=crewforge_audit_private.add_toolbox_attendee(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature);
 if v_exists then
   if not exists(select 1 from public.toolbox_signins where id=v_id and topics=p_topics) then raise exception 'Topic mismatch on retry.' using errcode='22023'; end if;
 else update public.toolbox_signins set topics=p_topics where id=v_id;
 end if;
 return v_id;
end;
$$;
revoke all on function crewforge_audit_private.add_toolbox_attendee_with_topics(uuid,text,date,text,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function crewforge_audit_private.add_toolbox_attendee_with_topics(uuid,text,date,text,text,text,text,text,text[]) to authenticated;
create or replace function public.add_toolbox_attendee_with_topics(p_id uuid,p_company text,p_date date,p_area text,p_shift text,p_foreman text,p_name text,p_signature text,p_topics text[])
returns uuid language sql security invoker set search_path='' as $$
 select crewforge_audit_private.add_toolbox_attendee_with_topics(p_id,p_company,p_date,p_area,p_shift,p_foreman,p_name,p_signature,p_topics);
$$;
revoke all on function public.add_toolbox_attendee_with_topics(uuid,text,date,text,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.add_toolbox_attendee_with_topics(uuid,text,date,text,text,text,text,text,text[]) to authenticated;


-- Return only supervisor names for the selected department, not employee
-- directory records, emails, account IDs or details from other departments.
create or replace function crewforge_audit_private.list_toolbox_foremen(p_company text,p_area text)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name',name) order by name),'[]'::jsonb)
  from (
    select distinct on (lower(name)) name from (
      select btrim(p->>'name') as name
      from public.companies c join public.app_state a on a.id=c.workspace_id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(a.data->'people')='array' then a.data->'people' else '[]'::jsonb end) p
      where c.code=p_company and c.active and p->>'area'=p_area
        and (lower(coalesce(p->>'role','')) ~ '(^|[^a-z])foreman([^a-z]|$)' or lower(p->>'role')='team lead')
      union
      select btrim(coalesce(nullif(u.raw_app_meta_data->>'employee_name',''),m.display_name))
      from public.company_members m join auth.users u on u.id=m.user_id
      join public.companies c on c.code=m.company_code
      where m.company_code=p_company and c.active and m.active and m.role='Foreman'
        and u.raw_app_meta_data->>'area'=p_area and u.raw_app_meta_data->>'company_code'=p_company
    ) names where length(name) between 2 and 120 order by lower(name), name
  ) unique_names
  where p_area in ('rebarFab','solarPiles','skids','rebarInstall')
    and exists(select 1 from crewforge_audit_private.worker_reporting_companies where code=p_company);
$$;
revoke all on function crewforge_audit_private.list_toolbox_foremen(text,text) from public,anon,authenticated;
grant execute on function crewforge_audit_private.list_toolbox_foremen(text,text) to anon,authenticated;
create or replace function public.list_toolbox_foremen(p_company text,p_area text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select crewforge_audit_private.list_toolbox_foremen(p_company,p_area);
$$;
revoke all on function public.list_toolbox_foremen(text,text) from public,anon,authenticated;
grant execute on function public.list_toolbox_foremen(text,text) to anon,authenticated;

create table if not exists crewforge_audit_private.toolbox_correction_events(
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null,
  company_code text not null,
  before_details jsonb not null,
  after_details jsonb not null,
  reason text not null,
  actor_id uuid not null,
  corrected_at timestamptz not null default now()
);
alter table crewforge_audit_private.toolbox_correction_events enable row level security;
revoke all on crewforge_audit_private.toolbox_correction_events from public,anon,authenticated;

-- Correction preserves the signed record ID and signature bytes. Snapshot
-- comparison prevents an older open roster overwriting another reviewer's edit.
create or replace function crewforge_audit_private.correct_toolbox_attendee(
  p_company text,p_attendee uuid,p_before jsonb,p_area text,p_date date,p_shift text,p_foreman text,p_name text,p_reason text,p_topics text[]
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  v_row public.toolbox_signins%rowtype;
  v_before jsonb; v_after jsonb; v_batch uuid;
begin
  if not crewforge_audit_private.toolbox_access(p_company,p_area,null,true) then
    raise exception 'Not authorized.' using errcode='42501';
  end if;
  if coalesce(p_area,'') not in ('rebarFab','solarPiles','skids','rebarInstall')
    or coalesce(p_shift,'') not in ('Day','Night') or p_date is null or p_date>current_date+1
    or coalesce(length(btrim(p_foreman)),0) not between 2 and 120
    or coalesce(length(btrim(p_name)),0) not between 2 and 120
    or coalesce(length(btrim(p_reason)),0) not between 1 and 500
    or not crewforge_audit_private.valid_toolbox_topics(p_topics,false) then
    raise exception 'Check correction fields.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(620124,hashtext(p_company));
  select * into v_row from public.toolbox_signins where id=p_attendee and company_code=p_company and voided_at is null for update;
  if not found or not crewforge_audit_private.toolbox_access(p_company,v_row.area,null,true) then
    raise exception 'Attendance not available.' using errcode='42501';
  end if;
  v_before:=jsonb_build_object('area',v_row.area,'date',v_row.sheet_date,'shift',v_row.shift,'foreman',v_row.foreman,'name',v_row.worker_name,'topics',to_jsonb(v_row.topics));
  if v_before is distinct from p_before then raise exception 'Record changed; refresh.' using errcode='40001'; end if;
  v_after:=jsonb_build_object('area',p_area,'date',p_date,'shift',p_shift,'foreman',btrim(p_foreman),'name',btrim(p_name),'topics',to_jsonb(p_topics));
  if v_before=v_after then return p_attendee; end if;
  -- A previously archived target is reopened without recovering its old attendees.
  select void_batch into v_batch from public.toolbox_daily_sheets
    where company_code=p_company and area=p_area and sheet_date=p_date and voided_at is not null;
  if found then
    update public.toolbox_daily_sheets set voided_at=null,voided_by=null,void_reason=null,void_batch=null
      where company_code=p_company and area=p_area and sheet_date=p_date;
    insert into crewforge_audit_private.toolbox_archive_events(company_code,area,sheet_date,event_type,attendee_id,batch_id,reason,actor_id,affected_rows)
      values(p_company,p_area,p_date,'reopen_on_correction',p_attendee,v_batch,'Corrected attendance; archived attendees remain archived.',auth.uid(),1);
  end if;
  update public.toolbox_signins set area=p_area,sheet_date=p_date,shift=p_shift,foreman=btrim(p_foreman),worker_name=btrim(p_name),topics=p_topics
    where id=p_attendee and company_code=p_company;
  insert into crewforge_audit_private.toolbox_correction_events(attendee_id,company_code,before_details,after_details,reason,actor_id)
    values(p_attendee,p_company,v_before,v_after,btrim(p_reason),auth.uid());
  return p_attendee;
end;
$$;
revoke all on function crewforge_audit_private.correct_toolbox_attendee(text,uuid,jsonb,text,date,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function crewforge_audit_private.correct_toolbox_attendee(text,uuid,jsonb,text,date,text,text,text,text,text[]) to authenticated;
create or replace function public.correct_toolbox_attendee(p_company text,p_attendee uuid,p_before jsonb,p_area text,p_date date,p_shift text,p_foreman text,p_name text,p_reason text,p_topics text[])
returns uuid language sql security invoker set search_path='' as $$
  select crewforge_audit_private.correct_toolbox_attendee(p_company,p_attendee,p_before,p_area,p_date,p_shift,p_foreman,p_name,p_reason,p_topics);
$$;
revoke all on function public.correct_toolbox_attendee(text,uuid,jsonb,text,date,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.correct_toolbox_attendee(text,uuid,jsonb,text,date,text,text,text,text,text[]) to authenticated;
commit;
