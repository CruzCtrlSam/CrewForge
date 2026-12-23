begin;
create schema report_en;
revoke all on schema report_en from public,anon,authenticated;
create table report_en.jobs(
 source text not null, report_id text not null, company text not null, field text not null,
 queued_at timestamptz not null default now(), original text not null, language text, machine text, state text default 'pending' not null,
 attempts int default 0, available timestamptz default now(), lease uuid,
 history jsonb default '[]' not null,
 primary key(company,source,report_id,field)
);
create index due_english on report_en.jobs(available) where state='pending';
create table report_en.budget(day date primary key, used int not null);
revoke all on all tables in schema report_en from public,anon,authenticated;
alter table report_en.jobs enable row level security;
alter table report_en.budget enable row level security;

create function report_en.machine(template text) returns boolean language sql immutable set search_path='' as $$
 select template in ('bending-machine','radius-bender','shear-line','overhead-crane','forklift','skytrak','solar-saw','solar-press-line','skids-welding','skids-plasma','skids-laser','skids-cutting-saw','skids-grinder','skids-sandblast','skids-blast-room','skids-paint-booth','skids-rigging','skids-dust-collector','skids-air-compressor','skids-forklift','skids-skytrak')
$$;

-- Block known identifying tokens rather than sending names for translation.
create function report_en.initial_state(body text, identifiers text[]) returns text
 language sql immutable set search_path='' as $$
 select case when length(body)>3000 or exists(
  select from unnest(identifiers) ident, lateral regexp_split_to_table(lower(ident),'[[:space:]]+') token
  where length(token)>=3 and strpos(lower(body),token)>0
 ) then 'failed' else 'pending' end
$$;
-- Queue locally only. No network or provider dependency on the intake transaction.
create function report_en.enqueue() returns trigger language plpgsql security definer set search_path='' as $$
declare payload jsonb; tenant text; identifiers text[];
begin
 if tg_op='DELETE' then
   delete from report_en.jobs where source=tg_argv[0] and report_id=old.id::text;
   return old;
 end if;
 if tg_argv[0]='worker' then
   if new.kind not in ('accident','near-miss') and
      not (new.kind='shop-inspection' and coalesce(report_en.machine(new.report->>'template'),false))
      then return new; end if;
   tenant:=new.company_code;
   identifiers:=array[new.report->>'reporter',new.report->>'involved',new.report->>'foreman',new.report->>'equipment'];
   -- description is synthesized from type, person and followUp. Never send it.
   payload:=jsonb_build_object('followUp',new.report->'followUp','outcome',case when new.kind='near-miss' then new.report->'outcome' end);
 else
   tenant:='VALOR'; identifiers:=array[new.employee_name];
   payload:=jsonb_build_object('followUp',new.narrative,'outcome',new.potential_outcome);
 end if;
 begin
   insert into report_en.jobs(source,report_id,company,field,original,state)
   select tg_argv[0],new.id::text,tenant,key,value#>>'{}',
     report_en.initial_state(value#>>'{}',identifiers)
   from jsonb_each(payload) where jsonb_typeof(value)='string' and btrim(value#>>'{}')<>''
   on conflict do nothing;
 exception when others then raise warning 'English queue unavailable';
 end;
 return new;
end $$;
create trigger queue_english after insert or delete on public.worker_safety_inbox
 for each row execute function report_en.enqueue('worker');
do $$ begin
 if to_regclass('crewforge_intake.reports') is not null then
   execute 'create trigger queue_english after insert or delete on crewforge_intake.reports for each row execute function report_en.enqueue(''legacy'')';
 end if;
end $$;

-- Compare only newly synced inspection IDs, including delayed offline submissions.
create function report_en.office() returns trigger language plpgsql security definer set search_path='' as $$
declare tenant text; prior jsonb:='[]'; latest jsonb;
begin
 if tg_op<>'INSERT' then prior:=coalesce(old.data->'shopInspections','[]'); end if;
 latest:=case when tg_op='DELETE' then '[]'::jsonb else coalesce(new.data->'shopInspections','[]') end;
 if latest=prior then return null; end if;
 select code into strict tenant from public.companies
 where workspace_id=case when tg_op='DELETE' then old.id else new.id end and active;
 delete from report_en.jobs j where j.source='office' and j.company=tenant
 and not exists(select from jsonb_array_elements(latest) r where r->>'id'=j.report_id);
 insert into report_en.jobs(source,report_id,company,field,original,state)
 select 'office',r->>'id',tenant,k,r->>k,
   report_en.initial_state(r->>k,array[r->>'operator',r->>'supervisor',r->>'createdBy',r->>'equipmentId'])
 from jsonb_array_elements(latest) r cross join unnest(array['finding','correctiveAction','notes']) k
 where report_en.machine(r->>'templateId') and length(r->>'id') between 1 and 160
 and jsonb_typeof(r->k)='string' and btrim(r->>k)<>''
 and not exists(select from jsonb_array_elements(prior) prev where prev->>'id'=r->>'id')
 on conflict do nothing;
 return null;
exception when others then raise warning 'Office English queue unavailable'; return null;
end $$;
create trigger queue_office_english after insert or update of data or delete on public.app_state
 for each row execute function report_en.office();

create function public.claim_report_english(p_company text,p_since timestamptz) returns jsonb language plpgsql security definer set search_path='' as $$
declare j report_en.jobs; d date:=(now() at time zone 'UTC')::date;
begin
 if not exists(select from public.companies where code=p_company and active) then return null; end if;
 update report_en.jobs set state='failed',lease=null where company=p_company and state='pending' and available<=now() and attempts>=3;
 select * into j from report_en.jobs where state='pending' and company=p_company and queued_at>=p_since and available<=now()
 order by available limit 1 for update skip locked;
 if not found then return null; end if;
 insert into report_en.budget values(d,octet_length(j.original))
 on conflict(day) do update set used=report_en.budget.used+excluded.used
 where report_en.budget.used+excluded.used<=50000;
 if not found then return null; end if;
 update report_en.jobs set lease=gen_random_uuid(),attempts=attempts+1,available=now()+interval '5 minutes'
 where (company,source,report_id,field)=(j.company,j.source,j.report_id,j.field) returning * into j;
 return jsonb_build_object('lease',j.lease,'text',j.original);
end $$;
create function public.finish_report_english(p_lease uuid,p_language text,p_text text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_language is not null and p_language not in ('es','en') then raise exception 'Unsupported'; end if;
 if p_language='es' and coalesce(length(btrim(p_text)),0) not between 1 and 9000 then raise exception 'Invalid'; end if;
 update report_en.jobs set lease=null,language=p_language,machine=case when p_language='es' then p_text end,
 state=case when p_language='es' then 'translated' when p_language='en' then 'English'
 when attempts>=3 then 'failed' else 'pending' end
 where lease=p_lease and state='pending' and available>now();
 return found;
end $$;
revoke all on function public.claim_report_english(text,timestamptz),public.finish_report_english(uuid,text,text) from public,anon,authenticated;
grant execute on function public.claim_report_english(text,timestamptz),public.finish_report_english(uuid,text,text) to service_role;

create function public.report_english(p_source text,p_ids text[],p_field text default null,p_review text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare tenant text; actor text;
begin
 select upper(raw_app_meta_data->>'company_code'),raw_app_meta_data->>'role' into tenant,actor
 from auth.users where id=auth.uid() and deleted_at is null;
 if not exists(select from public.companies where code=tenant and active) or tenant is null or actor is null or actor not in ('Safety','Admin')
 or tenant is distinct from upper(auth.jwt()->'app_metadata'->>'company_code')
 or actor is distinct from (auth.jwt()->'app_metadata'->>'role')
 or not clearance_private.standard_session() or cardinality(p_ids)>500 then raise exception 'Forbidden'; end if;
 if p_field is not null then
   if actor<>'Safety' or cardinality(p_ids)<>1 or coalesce(length(btrim(p_review)),0) not between 1 and 9000
   then raise exception 'Invalid review'; end if;
   update report_en.jobs set history=history||jsonb_build_array(jsonb_build_object('by',auth.uid(),'at',now(),'text',p_review)),
     state='reviewed',lease=null
   where source=p_source and report_id=p_ids[1] and company=tenant and field=p_field;
   if not found then raise exception 'Unavailable'; end if;
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',report_id,'field',field,'state',state,
 'original',original,'language',language,'machine',machine,'history',history) order by field),'[]')
 from report_en.jobs where company=tenant and source=p_source and report_id=any(p_ids));
end $$;
revoke all on function public.report_english(text,text[],text,text) from public,anon;
grant execute on function public.report_english(text,text[],text,text) to authenticated;
commit;
