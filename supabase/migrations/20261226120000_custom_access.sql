-- Stage only. Apply before the owner function and UI. No grants to the workspace tables.
create schema clearance_private;
revoke all on schema clearance_private from public, anon, authenticated;
alter table public.company_members drop constraint company_members_role_check,
  add constraint company_members_role_check check(role in ('Admin','Management','Quality','Safety','Foreman','Payroll','Custom'));

create table clearance_private.roles(
 tenant text not null, id uuid default gen_random_uuid(), title text not null, spanish text not null,
 scope jsonb not null, rights jsonb not null, revision integer not null default 1,
 primary key(tenant,id));
create unique index clearance_name on clearance_private.roles(tenant,lower(title));
create table clearance_private.assigned(
 tenant text not null, employee uuid primary key, role_id uuid not null,
 foreign key (tenant,role_id) references clearance_private.roles on delete restrict);
-- Moving back to a built-in role must not retain a dormant custom assignment.
create function clearance_private.clear_assignment() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 delete from clearance_private.assigned a where a.employee=old.user_id and a.tenant=old.company_code;
 return null;
end $$;
revoke all on function clearance_private.clear_assignment() from public,anon,authenticated;
create trigger clear_custom_assignment after update of role on public.company_members
for each row when (old.role='Custom' and new.role is distinct from 'Custom')
execute function clearance_private.clear_assignment();
create trigger drop_custom_assignment after delete on public.company_members
for each row execute function clearance_private.clear_assignment();
create table clearance_private.checks(
 tenant text not null, area text not null, job text not null, id uuid primary key default gen_random_uuid(),
 author uuid not null, note text not null, created timestamptz default now(), approver uuid,
 approved_at timestamptz, revision int not null default 1);
create table clearance_private.events(
 actor uuid not null, tenant text not null, operation text not null, subject uuid, role_id uuid,
 recorded_at timestamptz default now());
revoke all on all tables in schema clearance_private from public,anon,authenticated;
-- Stale built-in JWTs must not grant company-wide access after conversion.
create function clearance_private.standard_session() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=auth.uid() and u.deleted_at is null
   and u.raw_app_meta_data->>'role' is distinct from 'Custom'
   and auth.jwt()->'app_metadata'->>'role' is distinct from 'Custom')
$$;
revoke all on function clearance_private.standard_session() from public,anon;
grant execute on function clearance_private.standard_session() to authenticated;
do $policy$
declare tbl text; photo text;
begin
 foreach tbl in array array['safety_audit_draft_shares','safety_audit_drafts','safety_audit_exclusions',
 'safety_audit_records','safety_audit_templates','training_shares','training_submissions','worker_safety_inbox'] loop
   execute format('create policy standard_session_only on public.%I as restrictive for all to authenticated using ((select clearance_private.standard_session())) with check ((select clearance_private.standard_session()))',tbl);
 end loop;
 photo:=pg_get_functiondef('public.read_report_photo(text,uuid,integer)'::regprocedure);
 if strpos(photo,'auth.uid() is not null')=0 then raise exception 'Review photo guard'; end if;
 execute replace(photo,'auth.uid() is not null','auth.uid() is not null and clearance_private.standard_session()');
end $policy$;

-- Caller identity, owner address and password verification time are supplied only by owner-admin.
create function public.crew_access_v1(actor_id uuid, owner_address text, verified_at timestamptz, request jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 op text:=request->>'action'; tenant_code text:=request->>'companyCode';
 actor_meta jsonb; actor_email text; target uuid; rid uuid; data_set jsonb; available jsonb;
 selected_role clearance_private.roles%rowtype; rights jsonb; scope jsonb; label text;
 report clearance_private.checks%rowtype; area_id text; job_id text; body text;
begin
 if octet_length(request::text)>64000 or op is null then raise exception 'Invalid request'; end if;
 select raw_app_meta_data,lower(email) into strict actor_meta,actor_email from auth.users
 where id=actor_id and deleted_at is null and (banned_until is null or banned_until<=now());
 if op in ('custom_read','check_create','check_edit','check_approve') then
   tenant_code:=actor_meta->>'company_code';
   if actor_meta->>'role' is distinct from 'Custom' or actor_meta->>'is_owner'='true' then raise exception 'Access denied'; end if;
   select r.* into strict selected_role from clearance_private.roles r
   join clearance_private.assigned a on a.role_id=r.id and r.tenant=a.tenant
   join public.company_members m on m.company_code=a.tenant and m.user_id=a.employee
   where a.employee=actor_id and a.tenant=tenant_code and m.active and m.role='Custom' for share of r,a;
   rights:=selected_role.rights;
 else
   if not (coalesce(actor_meta->'is_owner'='true'::jsonb,false) or coalesce(actor_email=owner_address,false))
     then raise exception 'Owner required'; end if;
   if op <> 'roles_list' and (verified_at is null or verified_at<clock_timestamp()-interval '60 seconds'
      or verified_at>clock_timestamp()+interval '5 seconds') then raise exception 'Password required'; end if;
 end if;
 select a.data into strict data_set from public.companies c join public.app_state a on a.id=c.workspace_id
 where c.active and c.code=tenant_code;
 select coalesce(jsonb_agg(jsonb_build_object('area',j->>'area','job',j->>'id','name',j->>'name')),'[]') into available
 from jsonb_array_elements(data_set->'jobs') j where coalesce(j->>'status','Active')='Active'
 and coalesce(j->>'id','')<>'' and (j->>'area' in ('skids','solarPiles','rebarFab','rebarInstall')
 or exists(select from jsonb_array_elements(data_set->'customDepartments') d where d->>'id'=j->>'area' and not coalesce((d->>'archived')::boolean,false)));
 if op='roles_list' then
  return jsonb_build_object('jobs',available,'roles',coalesce((select jsonb_agg(to_jsonb(r) order by title)
    from clearance_private.roles r where r.tenant=tenant_code),'[]'),
    'assigned',coalesce((select jsonb_object_agg(a.employee,a.role_id) from clearance_private.assigned a
    join public.company_members m on m.user_id=a.employee and m.company_code=a.tenant and m.role='Custom'
    where a.tenant=tenant_code),'{}'));
 end if;
 if op in ('role_save','role_delete','role_assign','role_remove') then
  rid:=nullif(request->>'id','')::uuid;
  if rid is not null then
   select * into strict selected_role from clearance_private.roles r where r.id=rid and r.tenant=tenant_code for update;
   if selected_role.revision is distinct from (request->>'revision')::int then raise exception 'Refresh roles'; end if;
  end if;
  if op='role_save' then
   foreach label in array array[request->>'title',request->>'spanish'] loop
    if label is null or length(trim(label)) not between 1 and 60 or label ~ '[[:cntrl:]]'
      or lower(regexp_replace(label,'[^[:alnum:]]','','g')) ~ '(owner|propietari|admin|^(custom|payroll|management|productionmanager|safety|quality|foreman|capataz|seguridad|calidad|nómina|nomina)$)'
      then raise exception 'Reserved or invalid name'; end if;
   end loop;
   rights:=coalesce(request->'rights','[]'); scope:=request->'scope';
   if jsonb_typeof(rights)<>'array' or not (rights <@ '["jobs.view","foremen.view","crews.view","timesheets.view","inspections.view","inspections.create","inspections.edit","inspections.approve"]'::jsonb)
    or (rights ? 'inspections.create' and not rights ? 'jobs.view')
    or (rights ?| array['inspections.create','inspections.edit','inspections.approve'] and not rights ? 'inspections.view')
    then raise exception 'Unsupported permission'; end if;
   if jsonb_typeof(scope) is distinct from 'array' or jsonb_array_length(scope)=0 or exists(
     select from jsonb_array_elements(scope) s where not exists(select from jsonb_array_elements(available) j
     where s=jsonb_build_object('area',j->>'area','job',j->>'job'))) then raise exception 'Invalid scope'; end if;
   if rid is null then
    insert into clearance_private.roles(tenant,title,spanish,scope,rights)
      values(tenant_code,trim(request->>'title'),trim(request->>'spanish'),scope,rights) returning id into rid;
   else
    update clearance_private.roles r set title=trim(request->>'title'),spanish=trim(request->>'spanish'),
      scope=request->'scope',rights=coalesce(request->'rights','[]'),revision=r.revision+1 where r.id=rid and r.tenant=tenant_code;
   end if;
  elsif rid is null then raise exception 'Missing role';
  elsif op='role_delete' then
   delete from clearance_private.roles r where r.tenant=tenant_code and r.id=rid;
  else
   target:=(request->>'userId')::uuid;
   perform 1 from auth.users u join public.company_members m on m.user_id=u.id
    where u.id=target and u.id<>actor_id and u.deleted_at is null and lower(u.email)<>owner_address
    and u.raw_app_meta_data->>'company_code'=tenant_code and u.raw_app_meta_data->>'is_owner' is distinct from 'true'
    and m.company_code=tenant_code and m.active and m.role=u.raw_app_meta_data->>'role'
    and m.role=request->>'previousRole' for update of u,m;
   if not found then raise exception 'Invalid account'; end if;
   if op='role_assign' and (select a.role_id from clearance_private.assigned a where a.employee=target)
      is distinct from (request->>'previousId')::uuid then raise exception 'Refresh assignments'; end if;
   if op='role_remove' then
    delete from clearance_private.assigned a where a.employee=target and a.tenant=tenant_code and a.role_id=rid;
    if not found then raise exception 'Refresh accounts'; end if;
   else
    update auth.users set raw_app_meta_data=raw_app_meta_data||'{"role":"Custom","area":"","job_ids":[]}'::jsonb,updated_at=now() where id=target;
    update public.company_members set role='Custom' where user_id=target and company_code=tenant_code;
    insert into clearance_private.assigned values(tenant_code,target,rid)
     on conflict(employee) do update set role_id=excluded.role_id,tenant=excluded.tenant;
   end if;
  end if;
  insert into clearance_private.events(actor,tenant,operation,subject,role_id) values(actor_id,tenant_code,op,target,rid);
  return jsonb_build_object('id',rid);
 end if;
 if rights is null then raise exception 'Access denied'; end if;
 select coalesce(jsonb_agg(j),'[]') into scope from jsonb_array_elements(available) j
 where selected_role.scope @> jsonb_build_array(j-'name');
 if op='custom_read' then
  return jsonb_build_object('title',selected_role.title,'spanish',selected_role.spanish,'rights',rights,
    'jobs',case when rights ? 'jobs.view' then scope else '[]' end,
    'records',coalesce((select jsonb_agg(x) from (
      select jsonb_strip_nulls(jsonb_build_object('area',s->>'area','job',s->>'jobId',
       'foreman',case when rights ? 'foremen.view' then s->>'foreman' end,
       'crew',case when rights ? 'crews.view' then (select jsonb_agg(r->>'employee') from jsonb_array_elements(s->'rows') r) end,
       'week',case when rights ? 'timesheets.view' then s->>'weekStart' end,
       'status',case when rights ? 'timesheets.view' then s->>'status' end,
       'hours',case when rights ? 'timesheets.view' then (select sum((r->>day_name)::numeric)
          from jsonb_array_elements(s->'rows') r cross join unnest(array['mon','tue','wed','thu','fri','sat','sun']) day_name
          where r->>day_name ~ '^[0-9]{1,4}([.][0-9]+)?$') end)) x
      from jsonb_each(data_set->'sheets') t(k,s)
      where rights ?| array['foremen.view','crews.view','timesheets.view']
      and scope @> jsonb_build_array(jsonb_build_object('area',s->>'area','job',s->>'jobId'))
      union all
      select jsonb_build_object('area',j->>'area','job',j->>'id','foreman',j->>'foreman')
      from jsonb_array_elements(data_set->'jobs') j
      where rights ? 'foremen.view' and coalesce(j->>'foreman','')<>'' and
        scope @> jsonb_build_array(jsonb_build_object('area',j->>'area','job',j->>'id'))
    ) scoped),'[]'),
    'inspections',case when rights ? 'inspections.view' then coalesce((select jsonb_agg(jsonb_build_object(
      'id',c.id,'area',c.area,'job',c.job,'note',c.note,'revision',c.revision,'date',c.created,'approved',c.approver is not null,'mine',c.author=actor_id))
      from clearance_private.checks c where c.tenant=tenant_code and scope @> jsonb_build_array(jsonb_build_object('area',c.area,'job',c.job))),'[]') else '[]' end,
    'fieldAudits',case when rights ? 'inspections.view' then coalesce((select jsonb_agg(jsonb_build_object(
      'job',f->>'jobId','area',f->>'area','date',f->>'date','type',f->>'templateName','status',f->>'status'))
      from jsonb_array_elements(data_set->'fieldAudits') f where
      scope @> jsonb_build_array(jsonb_build_object('area',f->>'area','job',f->>'jobId'))),'[]') else '[]' end,
    'audits',case when rights ? 'inspections.view' then coalesce((select jsonb_agg(jsonb_build_object(
      'job',r.job,'date',r.day,'shift',r.shift,'version',r.revision,'decision',coalesce(d.decision,'Pending')))
      from installation_private.reports r left join installation_private.decisions d on d.report=r.id
      where r.company=tenant_code and r.kind='General Safety Inspection' and scope @> jsonb_build_array(jsonb_build_object('area','rebarInstall','job',r.job))),'[]') else '[]' end);
 end if;
 if op not in ('check_create','check_edit','check_approve') or not rights ? ('inspections.'||substr(op,7)) then raise exception 'Access denied'; end if;
 if op='check_create' then
   area_id:=request->>'area'; job_id:=request->>'job';
 else
   select * into strict report from clearance_private.checks c where c.tenant=tenant_code and c.id=(request->>'id')::uuid for update;
   area_id:=report.area; job_id:=report.job;
   if report.approver is not null or report.revision is distinct from (request->>'revision')::int or
    ((op='check_edit') is distinct from (report.author=actor_id)) then raise exception 'Invalid review'; end if;
 end if;
 if not scope @> jsonb_build_array(jsonb_build_object('area',area_id,'job',job_id)) then raise exception 'Invalid job'; end if;
 body:=trim(request->>'note');
 if op<>'check_approve' and (body is null or length(body) not between 1 and 800) then raise exception 'Inspection required'; end if;
 if op='check_create' then
   insert into clearance_private.checks(tenant,area,job,author,note) values(tenant_code,area_id,job_id,actor_id,body);
 elsif op='check_edit' then
   update clearance_private.checks set note=body,revision=revision+1 where id=report.id;
 else
   update clearance_private.checks set approver=actor_id,approved_at=now(),revision=revision+1 where id=report.id;
 end if;
 return '{}'::jsonb;
end $$;
revoke all on function public.crew_access_v1(uuid,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.crew_access_v1(uuid,text,timestamptz,jsonb) to service_role;
