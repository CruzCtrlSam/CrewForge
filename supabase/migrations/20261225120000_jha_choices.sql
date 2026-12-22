-- One private emergency plan per job. Reports retain their submitted snapshots.
create table installation_private.job_plans(
  company text not null, job text not null, plan jsonb not null, token uuid unique,
  reviewer uuid not null, changed timestamptz not null default now(),
  primary key(company,job)
);
alter table installation_private.job_plans enable row level security;
revoke all on installation_private.job_plans from public,anon,authenticated,service_role;

-- Keep the existing RPC identity, membership and job checks ahead of every operation.
do $migration$
declare
  src text := pg_get_functiondef('public.installation_history_v1(jsonb)'::regprocedure);
  marker text := '  if op=''queue'' and is_safety then';
  validator text := pg_get_functiondef('installation_private.validate_v1(boolean,jsonb,integer)'::regprocedure);
  required_line text := '    required:=(item->>3)::boolean;';
begin
  if strpos(src,marker)=0 or strpos(validator,required_line)=0 then raise exception 'Unexpected Installation schema'; end if;
  execute replace(validator,required_line,required_line || $gps$
    if daily and k='address' and v='' and raw->>'gps' ~ '^-?[0-9]{1,2}([.][0-9]+)?, *-?[0-9]{1,3}([.][0-9]+)?$' then
      required:=not (abs(split_part(raw->>'gps',',',1)::numeric)<=90 and abs(split_part(raw->>'gps',',',2)::numeric)<=180);
    end if;
$gps$);
  execute replace(src,marker,$ops$
  if typ='Daily JHA' and op in ('qr','rotate','revoke') then
    if is_safety is not true then raise exception 'Access denied'; end if;
    if op <> 'qr' then
      update installation_private.job_plans p set token=case when op='rotate' then gen_random_uuid() end
        where p.company=tenant and p.job=j;
      if not found then raise exception 'Save plan first'; end if;
    end if;
    return (select to_jsonb(p.token) from installation_private.job_plans p where p.company=tenant and p.job=j);
  end if;
  if typ='Daily JHA' and op='plan' then
    return (select p.plan from installation_private.job_plans p where p.company=tenant and p.job=j);
  end if;
  if typ='Daily JHA' and op='save_plan' then
    if is_safety is not true then raise exception 'Access denied'; end if;
    doc:=request->'plan';
    if jsonb_typeof(doc) is distinct from 'object' or pg_column_size(doc)>24000 or exists(
      select from unnest(array['hospital','hospitalAddress','venom','venomAddress','lead','leadPhone','supervisor','supervisorPhone','routeEN','routeES']) k
      where jsonb_typeof(doc->k) is distinct from 'string' or length(trim(doc->>k)) not between 1 and 1200
    ) or exists(select from jsonb_each(doc) x where x.key not in
      ('hospital','hospitalAddress','venom','venomAddress','lead','leadPhone','supervisor','supervisorPhone','routeEN','routeES','address')
      or jsonb_typeof(x.value)<>'string' or length(doc->>x.key)>1200)
    then raise exception 'Incomplete emergency plan'; end if;
    insert into installation_private.job_plans(company,job,plan,reviewer) values(tenant,j,doc,caller)
      on conflict(company,job) do update set plan=excluded.plan,reviewer=excluded.reviewer,changed=now();
    return doc;
  end if;
$ops$ || marker);
end
$migration$;

-- Possession of a random job token grants only this fixed projection.
-- Labels and enumerated choices are rebuilt by validate_v1, never supplied as free text.
create function public.jha_public_v1(link uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  with latest as (
    select distinct on(r.day,r.shift,r.author) r.id,r.day,r.shift,r.revision,r.snapshot,r.submitted_at
    from installation_private.job_plans p
    join public.companies c on c.code=p.company and c.active
    join public.app_state a on a.id=c.workspace_id
    join installation_private.reports r on r.company=p.company and r.job=p.job and r.kind='Daily JHA'
    where p.token=link and exists(select 1 from jsonb_array_elements(a.data->'jobs') j
      where j->>'id'=p.job and j->>'area'='rebarInstall' and coalesce(j->>'status','Active')='Active')
    order by r.day desc,r.shift,r.author,r.revision desc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'day',l.day,'shift',l.shift,'version',l.revision,'status',coalesce(d.decision,'Pending'),
    'items',(select jsonb_agg(jsonb_build_array(item->>1,item->>2) order by n)
      from jsonb_array_elements(l.snapshot->'lines') with ordinality x(item,n)
      where (l.snapshot->'selections') ? (item->>0) and item->>2 in
        ('Present','Absent','Yes','No','N/A','In place','Not in place','Not applicable','Blue','Green','Yellow','Orange','Red'))
  ) order by l.day desc,l.submitted_at desc),'[]'::jsonb)
  from latest l left join installation_private.decisions d on d.report=l.id;
$$;
revoke all on function public.jha_public_v1(uuid) from public;
grant execute on function public.jha_public_v1(uuid) to anon,authenticated;
