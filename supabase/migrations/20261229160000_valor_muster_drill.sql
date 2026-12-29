-- Drill-only. Two durable public locators, never credentials. No direct table access.
create schema crewforge_drill;
revoke all on schema crewforge_drill from public,anon,authenticated;
create table crewforge_drill.events(
 id uuid primary key default gen_random_uuid(), site text not null, shift text not null,
 opened timestamptz not null default clock_timestamp(), opener uuid not null,
 closed timestamptz, closer uuid);
create unique index one_valor_drill on crewforge_drill.events((true)) where closed is null;
create table crewforge_drill.people(
 id uuid primary key default gen_random_uuid(),event uuid not null references crewforge_drill.events,
 name text not null,kind text not null,crew text not null,lead uuid,area text,
 code text not null default upper(left(replace(gen_random_uuid()::text,'-',''),12)),
 status text not null default 'missing',point int not null default 0,location text not null default '',
 changed timestamptz, revision int not null default 0,
 unique(event,code));
create unique index one_person on crewforge_drill.people(event,lower(regexp_replace(name,'[[:space:]]+',' ','g')));
create table crewforge_drill.history(
 person uuid not null references crewforge_drill.people, revision int not null,
 actor uuid,previous_point int,point int,status text,reason text,location text,
 changed timestamptz not null,primary key(person,revision));
alter table crewforge_drill.events enable row level security;
alter table crewforge_drill.people enable row level security;
alter table crewforge_drill.history enable row level security;
revoke all on all tables in schema crewforge_drill from public,anon,authenticated;

create function public.valor_drill_arrival(p_token text,p_code text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 pt int:=case p_token when 'd548ad7a3ebf47c7a040a610684812fa' then 1 when 'a84d9b8b71d041a9a31287f7cddd37e4' then 2 end;
 eid uuid; r crewforge_drill.people; previous int;
begin
 if pt is null or p_code is null or p_code !~ '^[A-F0-9]{12}$' or
 not exists(select from public.companies where code='VALOR' and active) then return false; end if;
 select id into eid from crewforge_drill.events where closed is null for share;
 select * into r from crewforge_drill.people where event=eid and code=p_code for update;
 if not found then return false; end if;
 if r.point=pt then return true; end if;
 previous:=r.point;
 update crewforge_drill.people set point=pt,revision=revision+1,changed=clock_timestamp(),
 status=case when status in ('assist','unknown') then status else 'reported' end
 where id=r.id returning * into r;
 insert into crewforge_drill.history values(r.id,r.revision,null,previous,pt,r.status,'QR',r.location,r.changed);
 return true;
end $$;
revoke all on function public.valor_drill_arrival(text,text) from public;
grant execute on function public.valor_drill_arrival(text,text) to anon,authenticated;

create function public.valor_drill(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); meta jsonb; membership public.company_members;
 full_site boolean; e crewforge_drill.events; r crewforge_drill.people;
 item jsonb; lead_id uuid; dept text; pt int; previous int; outcome text;
 result jsonb; leaders jsonb;
begin
 select raw_app_meta_data into meta from auth.users where id=actor_id and deleted_at is null and (banned_until is null or banned_until<=now());
 if meta->>'company_code' is distinct from 'VALOR' or not exists(select from public.companies where code='VALOR' and active) then raise exception 'Access denied'; end if;
 select * into membership from public.company_members where user_id=actor_id and company_code='VALOR';
 if found and membership.active is not true then raise exception 'Access denied';end if;
 full_site:=coalesce(meta->'is_owner'='true'::jsonb or (membership.role='Safety' and meta->>'role'='Safety'),false);
 if not full_site and not coalesce(membership.role in ('Foreman','Management','Supervisor') and membership.role=meta->>'role',false) then raise exception 'Access denied';end if;
 if p_action='view' then
   if full_site then
    select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'name',m.display_name,'area',u.raw_app_meta_data->>'area') order by m.display_name),'[]') into leaders
    from public.company_members m join auth.users u on u.id=m.user_id
    where m.active and m.company_code='VALOR' and m.role in ('Foreman','Management','Supervisor')
     and u.raw_app_meta_data->>'company_code'='VALOR' and u.raw_app_meta_data->>'role'=m.role
     and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now());
   end if;
   select * into e from crewforge_drill.events where closed is null or full_site order by opened desc limit 1;
   select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'crew',p.crew,'type',p.kind,'status',p.status,
    'point',p.point,'location',p.location,'at',p.changed,'rev',p.revision,'code',case when full_site then p.code end,
    'history',coalesce((select jsonb_agg(jsonb_build_object('at',h.changed,'from',h.previous_point,'point',h.point,
    'status',h.status,'actor',case when h.actor is null then 'QR' else 'Manual' end,'reason',h.reason,'location',h.location)
    order by h.revision desc) from crewforge_drill.history h where h.person=p.id),'[]')) order by p.crew,p.name)
   into result from crewforge_drill.people p where p.event=e.id and (full_site or (p.lead=actor_id and p.area is not distinct from (meta->>'area')));
   return jsonb_build_object('full',full_site,'leaders',leaders,'now',clock_timestamp(),'event',
     case when result is not null then jsonb_build_object('id',e.id,'site',e.site,'shift',e.shift,'open',e.closed is null,'rows',result) end);
 end if;
 if full_site and p_action='open' then
   if p_data->>'kind' is distinct from 'Drill' or coalesce(length(trim(p_data->>'site')),0) not between 2 and 100 or
      coalesce(p_data->>'shift','') not in ('Day','Night') or coalesce(jsonb_array_length(p_data->'rows'),0) not between 1 and 500 then raise exception 'Invalid drill';end if;
   insert into crewforge_drill.events(site,shift,opener) values(trim(p_data->>'site'),p_data->>'shift',actor_id) returning * into e;
   for item in select value from jsonb_array_elements(p_data->'rows') loop
     if coalesce(item->>'type','') not in ('Employee','Visitor','Contractor') or
       coalesce(length(trim(item->>'name')),0) not between 2 and 100 or coalesce(length(trim(item->>'crew')),0) not between 1 and 80 then raise exception 'Invalid person';end if;
     lead_id:=nullif(item->>'lead','')::uuid; dept:=null;
     if lead_id is not null then
       select u.raw_app_meta_data->>'area' into strict dept from public.company_members m join auth.users u on u.id=m.user_id
       where m.active and m.company_code='VALOR' and m.user_id=lead_id and m.role in ('Foreman','Management','Supervisor')
       and u.raw_app_meta_data->>'company_code'='VALOR' and u.raw_app_meta_data->>'role'=m.role and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now());
     end if;
     insert into crewforge_drill.people(event,name,kind,crew,lead,area) values(e.id,trim(item->>'name'),item->>'type',trim(item->>'crew'),lead_id,dept);
   end loop;
   return jsonb_build_object('ok',true);
 end if;
 if p_action='close' and full_site then
    update crewforge_drill.events set closed=clock_timestamp(),closer=actor_id where id=(p_data->>'event')::uuid and closed is null;
    if not found then raise exception 'Already closed';end if;
    return jsonb_build_object('ok',true);
 end if;
 if p_action='roll' then
   select * into strict e from crewforge_drill.events where id=(p_data->>'event')::uuid and closed is null for share;
   select * into strict r from crewforge_drill.people where id=(p_data->>'id')::uuid and event=e.id and
    (full_site or (lead=actor_id and area is not distinct from (meta->>'area'))) for update;
   pt:=(p_data->>'point')::int;outcome:=p_data->>'status';previous:=r.point;
   if r.revision is distinct from (p_data->>'rev')::int or pt is null or pt not between 0 and 2 or
    coalesce(outcome,'') not in ('confirmed','missing','assist','unknown') or (pt=0 and outcome='confirmed') or
    coalesce(length(trim(p_data->>'reason')),0) not between 1 and 200 or length(p_data->>'location')>120 then raise exception 'Check entry or refresh';end if;
   if outcome='missing' then pt:=0;end if;
   update crewforge_drill.people set point=pt,status=outcome,location=coalesce(p_data->>'location',''),changed=clock_timestamp(),revision=revision+1 where id=r.id returning * into r;
   insert into crewforge_drill.history values(r.id,r.revision,actor_id,previous,pt,r.status,p_data->>'reason',r.location,r.changed);
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'Access denied';
end $$;
revoke all on function public.valor_drill(text,jsonb) from public,anon;
grant execute on function public.valor_drill(text,jsonb) to authenticated;
