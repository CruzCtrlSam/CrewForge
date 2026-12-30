-- Exact UID + tenant clearance. No assignment is created by this migration.
create table installation_private.general_scope(
 tenant text not null, member uuid not null references auth.users(id) on delete cascade,
 area text not null check(area='rebarInstall'), granted_at timestamptz not null default now(),
 primary key(tenant,member,area));
alter table installation_private.general_scope enable row level security;
revoke all on installation_private.general_scope from public,anon,authenticated;

create function installation_private.clear_general_scope() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 delete from installation_private.general_scope where member=old.user_id and tenant=old.company_code;
 return null;
end $$;
revoke all on function installation_private.clear_general_scope() from public,anon,authenticated;
create trigger remove_general_scope after delete on public.company_members for each row
 execute function installation_private.clear_general_scope();
create trigger reset_general_scope after update on public.company_members for each row
 when (old.role is distinct from new.role or old.active is distinct from new.active or
 old.company_code is distinct from new.company_code or old.user_id is distinct from new.user_id)
 execute function installation_private.clear_general_scope();

create function public.installation_general_scope_v1(member_id uuid,company text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
  select from installation_private.general_scope g join auth.users u on u.id=g.member
  join public.company_members m on m.user_id=g.member and m.company_code=g.tenant
  join public.companies c on c.code=g.tenant join public.app_state a on a.id=c.workspace_id
  cross join lateral (select coalesce(nullif(u.raw_app_meta_data->>'employee_name',''),u.raw_app_meta_data->>'display_name') original_name) n
  where g.member=member_id and g.tenant=company and g.area='rebarInstall' and m.active and m.role='Foreman'
    and c.active and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
    and u.raw_app_meta_data->>'company_code'=g.tenant and u.raw_app_meta_data->>'role'=m.role
    and u.raw_app_meta_data->>'area'=g.area and trim(n.original_name)<>''
    and (select count(*)=1 and bool_and(p->>'role'='General Foreman') from jsonb_array_elements(a.data->'people') p
     where p->>'area'=g.area and lower(trim(p->>'name'))=lower(trim(coalesce(
      (select link->>'current' from jsonb_array_elements(a.data->'profileLogins') link where link->>'area'=g.area and lower(trim(link->>'original'))=lower(trim(n.original_name))),n.original_name))))
 );
$$;
revoke all on function public.installation_general_scope_v1(uuid,text) from public,anon,authenticated;
grant execute on function public.installation_general_scope_v1(uuid,text) to service_role;

-- Preserve all current history, review, plan, upload and ownership checks.
do $$
declare target regprocedure; body text; alias_name text;
begin
 foreach target in array array['public.installation_history_v1(jsonb)'::regprocedure,'public.installation_exchange_v1(jsonb)'::regprocedure] loop
  body:=pg_get_functiondef(target);
  alias_name:=case when target='public.installation_history_v1(jsonb)'::regprocedure then 'person' else 'p' end;
  if position('not ((meta->''job_ids'') ? j)' in body)=0 or position(alias_name||'->>''role''=''Foreman''' in body)=0 then
   raise exception 'Unexpected Installation function definition'; end if;
  body:=replace(body,'jsonb_typeof(meta->''job_ids'') is distinct from ''array'' or not ((meta->''job_ids'') ? j)',
   '((jsonb_typeof(meta->''job_ids'') is distinct from ''array'' or not ((meta->''job_ids'') ? j)) and not public.installation_general_scope_v1(caller,meta->>''company_code''))');
  if position('and not public.installation_general_scope_v1' in body)=0 then raise exception 'Assignment guard mismatch';end if;
  body:=replace(body,alias_name||'->>''role''=''Foreman''',
   '('||alias_name||'->>''role''=''Foreman'' or ('||alias_name||'->>''role''=''General Foreman'' and public.installation_general_scope_v1(caller,meta->>''company_code'')))');
  execute body;
 end loop;
end $$;
