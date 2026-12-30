-- Private job exchange. Files never pass through the shared workspace snapshot.
create table installation_private.field_items(
 id uuid primary key, job text not null, author uuid not null, actor text not null,
 created timestamptz not null default clock_timestamp(), kind text not null,
 category text, revision int, filename text, payload jsonb, content bytea,
 unique(job,category,revision));
create table installation_private.field_receipts(
 item uuid references installation_private.field_items, reviewer uuid not null,
 seen timestamptz not null default clock_timestamp(), primary key(item,reviewer));
create table installation_private.field_templates(key text primary key, filename text not null, content bytea not null);
alter table installation_private.field_items enable row level security;
alter table installation_private.field_receipts enable row level security;
alter table installation_private.field_templates enable row level security;
revoke all on installation_private.field_items,installation_private.field_receipts,installation_private.field_templates from public, anon, authenticated;
create index field_job_time on installation_private.field_items(job,created desc);
create unique index one_trailer_day on installation_private.field_items(job,lower(trim(payload->>'asset')),(payload->>'date')) where kind='trailer';

create function public.installation_exchange_v1(req jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 caller uuid:=auth.uid(); meta jsonb; actor text; is_safety boolean; workspace jsonb; foreman text;
 j text:=req->>'job'; op text:=req->>'op'; k text:=req->>'kind'; doc jsonb:=req->'payload';
 rid uuid:=(req->>'id')::uuid; cat text:=trim(req->>'category'); fn text:=req->>'filename'; blob bytea;
 item installation_private.field_items; rev int; result jsonb; checkrow jsonb; idx int; answer text;
 expected int; mode text:=doc->>'type'; bad boolean; fields text[]; f text; job_name text;
begin
 if caller is null or octet_length(req::text)>11500000 then raise exception 'Invalid request';end if;
 select raw_app_meta_data into meta from auth.users where id=caller and deleted_at is null and (banned_until is null or banned_until<=now());
 if meta->>'company_code' is distinct from 'VALOR' or req->>'company' is distinct from 'VALOR' then raise exception 'Denied';end if;
 select display_name into actor from public.company_members where company_code='VALOR' and user_id=caller and active and role=meta->>'role';
 if not found and (meta->'is_owner' is distinct from 'true'::jsonb or exists(select from public.company_members where company_code='VALOR' and user_id=caller)) then raise exception 'Inactive';end if;
 actor:=coalesce(actor,'Platform Owner');
 is_safety:=coalesce(meta->'is_owner'='true'::jsonb or meta->>'role'='Safety',false);
 if not is_safety and (meta->>'role' is distinct from 'Foreman' or meta->>'area' is distinct from 'rebarInstall'
  or jsonb_typeof(meta->'job_ids') is distinct from 'array' or not ((meta->'job_ids') ? j)) then raise exception 'Not assigned';end if;
 select a.data,x->>'name' into strict workspace,job_name from public.app_state a join public.companies c on a.id=c.workspace_id,
 jsonb_array_elements(a.data->'jobs') x where c.active and c.code='VALOR' and x->>'id'=j and x->>'area'='rebarInstall' and coalesce(x->>'status','Active')='Active';
 if not is_safety then
  foreman:=coalesce(nullif(meta->>'employee_name',''),meta->>'display_name');
  select coalesce((select link->>'current' from jsonb_array_elements(workspace->'profileLogins') link where link->>'area'='rebarInstall'
   and lower(trim(link->>'original'))=lower(trim(foreman))),foreman) into foreman;
  if coalesce(trim(foreman),'')='' or (select count(*) from jsonb_array_elements(workspace->'people') p where p->>'area'='rebarInstall'
   and p->>'role'='Foreman' and lower(trim(p->>'name'))=lower(trim(foreman)))<>1 then raise exception 'Invalid foreman';end if;
 end if;
 if op='template' then
  select jsonb_build_object('name',filename,'bytes',encode(content,'base64')) into strict result from installation_private.field_templates where key=k;
  return result;
 end if;
 if op='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'actor',i.actor,'created',i.created,'kind',i.kind,'category',i.category,
   'revision',i.revision,'name',i.filename,'date',i.payload->>'date','asset',i.payload->>'asset','seen',exists(select from installation_private.field_receipts r where r.item=i.id and r.reviewer=caller))
   order by i.created desc),'[]') into result from installation_private.field_items i where i.job=j and
   (is_safety or (i.kind='official' and i.revision=(select max(a.revision) from installation_private.field_items a where a.job=j and a.category=i.category))
   or (i.author=caller and i.kind<>'official') or i.kind='trailer');
  return result;
 end if;
 if op in ('read','seen') then
  select * into strict item from installation_private.field_items i where i.job=j and i.id=rid and
   (is_safety or (i.kind='official' and i.revision=(select max(a.revision) from installation_private.field_items a where a.job=j and a.category=i.category))
   or (i.author=caller and i.kind<>'official') or i.kind='trailer');
  if op='seen' then
   if not is_safety then raise exception 'Denied';end if;
   insert into installation_private.field_receipts(item,reviewer) values(rid,caller) on conflict do nothing;
   return '{"ok":true}';
  end if;
  return jsonb_build_object('bytes',encode(item.content,'base64'),'name',item.filename,'data',item.payload);
 end if;
 if op='upload' then
  if (k='official' and is_safety) then
   perform pg_advisory_xact_lock(hashtext(j));
   select coalesce(max(revision),0)+1 into rev from installation_private.field_items where job=j and category=cat;
   if rev-1 is distinct from (req->>'previous')::int then raise exception 'Revision changed';end if;
  elsif k is distinct from 'incoming' then raise exception 'Denied';end if;
  if coalesce(length(cat),0) not between 1 and 90 or fn is null or length(fn)>180 or fn ~ '[[:cntrl:]/:*?"<>|]' or position(chr(92) in fn)>0 or fn ~ '^[. ]' or fn !~* '[.](pdf|png|jpg|jpeg|docx)$' then raise exception 'Invalid file';end if;
  blob:=decode(req->>'bytes','base64');
  if blob is null or length(blob) not between 12 and 8388608 or not (
   (lower(fn) like '%.pdf' and substring(blob,1,5)=decode('255044462d','hex')) or
   (lower(fn) like '%.png' and substring(blob,1,8)=decode('89504e470d0a1a0a','hex')) or
   (lower(fn) ~ '[.]jpe?g$' and substring(blob,1,3)=decode('ffd8ff','hex')) or
   (lower(fn) like '%.docx' and substring(blob,1,4)=decode('504b0304','hex') and position(convert_to('word/document.xml','UTF8') in blob)>0
    and position(convert_to('vbaProject.bin','UTF8') in blob)=0)) then raise exception 'File type or size';end if;
  insert into installation_private.field_items(id,job,author,actor,kind,category,revision,filename,content)
   values(rid,j,caller,actor,k,cat,rev,fn,blob);
 elsif op='submit' then
  fields:=array['asset','location','inspector','date','type','lang'];
  case k
   when 'fire' then expected:=9;
   when 'hot' then expected:=12;fields:=fields||array['contractor','supervisor','description','measures','authority','handoff'];
   when 'sling' then expected:=case mode when 'chain' then 18 when 'wire' then 16 when 'web' then 14 end;
    fields:=fields||array['maker','length','capacity','model','interval'];
    if coalesce(doc->>'interval','') not in ('D','M','P') then raise exception 'Interval';end if;
   when 'trailer' then expected:=12;
   else raise exception 'Unknown form';
  end case;
  foreach f in array fields loop
   if jsonb_typeof(doc->f) is distinct from 'string' or trim(doc->>f)='' then raise exception 'Missing field';end if;
  end loop;
  if expected is null or doc->>'lang' not in ('en','es') or (doc->>'date') !~ '^\d{4}-\d{2}-\d{2}$' or not isfinite((doc->>'date')::date)
   or octet_length(doc::text)>600000 or jsonb_array_length(doc->'checks') is distinct from expected then raise exception 'Incomplete';end if;
  if k<>'trailer' and (coalesce(doc->>'ink','') !~ '^data:image/png;base64,iVBOR' or length(doc->>'ink')<100) then raise exception 'Signature';end if;
  if k='hot' and (doc->>'handoff')::timestamp is null then raise exception 'Handoff';end if;
  for idx in 1..expected loop
   checkrow:=doc->'checks'->(idx-1); answer:=coalesce(checkrow->>'answer','');
   if k='sling' then bad:=answer<>'SAT'; if answer not in ('SAT','ADJ','REP','UNT') then raise exception 'Answer';end if;
   elsif k='trailer' then bad:=answer<>'Pass'; if answer not in ('Pass','Fail','UNT') then raise exception 'Answer';end if;
   else
    if answer not in ('Yes','No','UNT') and not (answer='NA' and ((k='fire' and idx in (7,9)) or (k='hot' and idx in (2,7,10,12)))) then raise exception 'Answer';end if;
    bad:=answer<>'NA' and answer<>case when (k='fire' and idx in (2,4,5,8,9)) or (k='hot' and idx in (1,4,5,7)) then 'No' else 'Yes' end;
   end if;
   if bad and (coalesce(trim(checkrow->>'note'),'')='' or coalesce(trim(checkrow->>'action'),'')='') then raise exception 'Follow-up';end if;
  end loop;
  insert into installation_private.field_items(id,job,author,actor,kind,payload)
   values(rid,j,caller,actor,k,doc||jsonb_build_object('job',job_name,'version',1));
 else raise exception 'Invalid operation';end if;
 return jsonb_build_object('ok',true,'id',rid);
end $$;
revoke all on function public.installation_exchange_v1(jsonb) from public,anon;
grant execute on function public.installation_exchange_v1(jsonb) to authenticated;
