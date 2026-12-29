-- Valor only. Preserve legacy events, revoke the obsolete personal-code route.
revoke execute on function public.valor_drill_arrival(text,text) from public,anon,authenticated;
create table crewforge_drill.sites(id uuid primary key default gen_random_uuid(),label text not null unique,enabled boolean not null default true);
create table crewforge_drill.points(
 id int generated always as identity primary key,site uuid not null references crewforge_drill.sites,
 label text not null,enabled boolean not null default true,token text unique not null default replace(gen_random_uuid()::text,'-',''),unique(site,label));
insert into crewforge_drill.sites(label) values ('224 Capital Ln'),('500 Randall St · Skids');
insert into crewforge_drill.points(site,label,token)
 select id,'1','d548ad7a3ebf47c7a040a610684812fa' from crewforge_drill.sites where label='224 Capital Ln';
insert into crewforge_drill.points(site,label,token)
 select id,'2','a84d9b8b71d041a9a31287f7cddd37e4' from crewforge_drill.sites where label='224 Capital Ln';
alter table crewforge_drill.events add column sid uuid references crewforge_drill.sites;
do $$ begin if exists(select from crewforge_drill.events where closed is null) then raise exception 'Close active drill first';end if;end $$;
drop index crewforge_drill.one_valor_drill;
create unique index one_per_shop on crewforge_drill.events(sid) where closed is null;
drop index crewforge_drill.one_person;
alter table crewforge_drill.people add column department text,add column request_id uuid,add column arrival int,
 add column received timestamptz,add unique(event,request_id);
create index on crewforge_drill.people(event,received);
alter table crewforge_drill.sites enable row level security;
alter table crewforge_drill.points enable row level security;
revoke all on all tables in schema crewforge_drill from public,anon,authenticated;

create function public.valor_point(p_token text) returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('site',s.label,'point',p.label,'session',e.id)
 from crewforge_drill.points p join crewforge_drill.sites s on s.id=p.site
 left join crewforge_drill.events e on e.sid=s.id and e.closed is null
 where p.token=p_token and p.enabled and s.enabled and exists(select from public.companies where code='VALOR' and active)
$$;
create function public.valor_arrive(p_token text,p_session uuid,p_request uuid,p_name text,p_department text,p_foreman text)
returns boolean language plpgsql security definer set search_path='' as $$
declare pt int; person crewforge_drill.people; reviewer uuid; scope text;
begin
 p_name:=trim(p_name);p_department:=trim(p_department);p_foreman:=trim(p_foreman);
 if p_request is null or coalesce(length(p_name),0) not between 1 and 100 or coalesce(length(p_department),0) not between 1 and 80
 or coalesce(length(p_foreman),0) not between 1 and 80 or (p_name||p_department||p_foreman) ~ '[[:cntrl:]]'
 or not exists(select from public.companies where code='VALOR' and active) then return false;end if;
 select p.id into pt from crewforge_drill.points p join crewforge_drill.sites s on s.id=p.site
 join crewforge_drill.events e on e.sid=s.id where p.token=p_token and p.enabled and s.enabled and e.id=p_session and e.closed is null for update of e;
 if not found then return false;end if;
 select * into person from crewforge_drill.people where event=p_session and request_id=p_request;
 if found then return person.name=p_name and person.department=p_department and person.crew=p_foreman and person.arrival=pt;end if;
 -- Serialized per event. Shared shop Wi-Fi must support a full crew arriving together.
 if (select count(*) from crewforge_drill.people where event=p_session and received>clock_timestamp()-interval '1 minute' and arrival=pt)>=300
 or (select count(*) from crewforge_drill.people where event=p_session and received is not null)>=3000 then return false;end if;
 select distinct lead,area into reviewer,scope from crewforge_drill.people where event=p_session and kind<>'Claim'
 and lower(crew)=lower(p_foreman) and lower(department)=lower(p_department)
 and (select count(distinct coalesce(lead::text,'-')) from crewforge_drill.people where event=p_session and kind<>'Claim'
 and lower(crew)=lower(p_foreman) and lower(department)=lower(p_department))=1;
 insert into crewforge_drill.people(event,name,kind,crew,lead,area,point,status,changed,revision,department,arrival,received,request_id)
 values(p_session,p_name,'Claim',p_foreman,reviewer,scope,pt,'reported',clock_timestamp(),1,p_department,pt,clock_timestamp(),p_request) returning * into person;
 insert into crewforge_drill.history values(person.id,1,null,0,pt,'reported','QR','',person.changed);
 return true;
end $$;
revoke all on function public.valor_point(text),public.valor_arrive(text,uuid,uuid,text,text,text) from public;
grant execute on function public.valor_point(text),public.valor_arrive(text,uuid,uuid,text,text,text) to anon,authenticated;
create or replace function public.valor_drill(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); meta jsonb; membership public.company_members;
 full_site boolean; e crewforge_drill.events; r crewforge_drill.people;
 item jsonb; lead_id uuid; dept text; pt int; previous int; outcome text;
 result jsonb; leaders jsonb; shop uuid; title text;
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
   select jsonb_agg(jsonb_build_object('id',evnt.id,'sid',evnt.sid,'site',evnt.site,'shift',evnt.shift,'opened',evnt.opened,'open',evnt.closed is null,'rows',(select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'crew',p.crew,'type',p.kind,'status',p.status,
    'point',p.point,'location',p.location,'at',p.changed,'rev',p.revision,'department',p.department,'arrival',p.arrival,'received',p.received,
    'history',coalesce((select jsonb_agg(jsonb_build_object('at',h.changed,'from',h.previous_point,'point',h.point,
    'status',h.status,'actor',case when h.actor is null then 'QR' else 'Manual' end,'reason',h.reason,'location',h.location)
    order by h.revision desc) from crewforge_drill.history h where h.person=p.id),'[]')) order by p.crew,p.name)
    from crewforge_drill.people p where p.event=evnt.id and (full_site or (p.lead=actor_id and p.area is not distinct from (meta->>'area'))))) order by evnt.opened desc)
   into result from crewforge_drill.events evnt where (full_site or (evnt.closed is null and exists(select from crewforge_drill.people where event=evnt.id and lead=actor_id and area is not distinct from (meta->>'area'))))
    and (evnt.closed is null or evnt.id=(p_data->>'archive')::uuid);
   return jsonb_build_object('full',full_site,'leaders',leaders,'now',clock_timestamp(),'events',coalesce(result,'[]'),
   'archive',case when full_site then (select jsonb_agg(jsonb_build_object('id',id,'site',site,'opened',opened) order by opened desc) from crewforge_drill.events where closed is not null) end,
   'sites',(select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,'enabled',s.enabled,'points',
     coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'label',q.label,'enabled',q.enabled,'token',case when full_site then q.token end) order by q.id)
      from crewforge_drill.points q where q.site=s.id),'[]')) order by s.label) from crewforge_drill.sites s where full_site or exists(
      select from crewforge_drill.events ev join crewforge_drill.people pp on pp.event=ev.id where ev.sid=s.id and ev.closed is null and pp.lead=actor_id and pp.area is not distinct from (meta->>'area'))));
 end if;
 if full_site and p_action in ('site','point') then
   title:=trim(p_data->>'label');shop:=(p_data->>'site')::uuid;
   if coalesce(length(title),0) not between 1 and 100 then raise exception 'Invalid name';end if;
   if shop is null and p_action='site' then insert into crewforge_drill.sites(label) values(title);
   else
    perform 1 from crewforge_drill.sites where id=shop for update;
    if not found or exists(select from crewforge_drill.events where sid=shop and closed is null) then raise exception 'Unknown or active site';end if;
    if p_action='site' then update crewforge_drill.sites set label=title,enabled=(p_data->>'enabled')::boolean where id=shop;
    elsif p_data->>'id' is null then insert into crewforge_drill.points(site,label) values(shop,title);
    else update crewforge_drill.points set label=title,enabled=(p_data->>'enabled')::boolean where site=shop and id=(p_data->>'id')::int;
      if not found then raise exception 'Unknown point';end if;
    end if;
   end if;
   return '{"ok":true}'::jsonb;
 end if;
 if full_site and p_action='open' then
   if p_data->>'kind' is distinct from 'Drill' or coalesce(length(trim(p_data->>'site')),0) not between 2 and 100 or
      coalesce(p_data->>'shift','') not in ('Day','Night') or coalesce(jsonb_array_length(p_data->'rows'),0) not between 1 and 500 then raise exception 'Invalid drill';end if;
   select id,label into strict shop,title from crewforge_drill.sites where id=(p_data->>'site')::uuid and enabled for update;
   if not exists(select from crewforge_drill.points where site=shop and enabled) then raise exception 'No point';end if;
   insert into crewforge_drill.events(sid,site,shift,opener) values(shop,title,p_data->>'shift',actor_id) returning * into e;
   for item in select value from jsonb_array_elements(p_data->'rows') loop
     if coalesce(length(trim(item->>'department')),0) not between 1 and 80 or coalesce(item->>'type','') not in ('Employee','Visitor','Contractor') or
       coalesce(length(trim(item->>'name')),0) not between 2 and 100 or coalesce(length(trim(item->>'crew')),0) not between 1 and 80 then raise exception 'Invalid person';end if;
     lead_id:=nullif(item->>'lead','')::uuid; dept:=null;
     if lead_id is not null then
       select u.raw_app_meta_data->>'area' into strict dept from public.company_members m join auth.users u on u.id=m.user_id
       where m.active and m.company_code='VALOR' and m.user_id=lead_id and m.role in ('Foreman','Management','Supervisor')
       and u.raw_app_meta_data->>'company_code'='VALOR' and u.raw_app_meta_data->>'role'=m.role and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now());
     end if;
     insert into crewforge_drill.people(event,name,kind,crew,lead,area,department) values(e.id,trim(item->>'name'),item->>'type',trim(item->>'crew'),lead_id,dept,trim(item->>'department'));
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
   if r.revision is distinct from (p_data->>'rev')::int or pt is null or (pt<>0 and not exists(select from crewforge_drill.points where site=e.sid and id=pt and enabled)) or
    (case when r.kind='Claim' then coalesce(outcome,'') not in ('duplicate','linked','reported','unknown','assist') else coalesce(outcome,'') not in ('confirmed','missing','assist','unknown') end) or (pt=0 and outcome='confirmed') or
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
