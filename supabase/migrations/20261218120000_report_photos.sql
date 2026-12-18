begin;

-- Separate from list results, notifications and workspace caches. No client table grants.
create table crewforge_intake.report_photos (
  worker_id uuid references public.worker_safety_inbox(id) on delete cascade,
  valor_id uuid references crewforge_intake.reports(id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  content bytea not null check (octet_length(content) between 32 and 8388608),
  request_hash bytea not null,
  check (num_nonnulls(worker_id, valor_id) = 1),
  unique(worker_id, slot),
  unique(valor_id, slot)
);
alter table crewforge_intake.report_photos enable row level security;
revoke all on crewforge_intake.report_photos from public, anon, authenticated;

create function public.submit_report_with_photos(p_source text, p_payload jsonb, p_photos text[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  rid uuid := (p_payload->>'p_id')::uuid;
  company text := p_payload->>'p_company';
  fingerprint bytea;
  existing boolean;
  photo bytea;
  i integer;
begin
  if rid is null or array_ndims(p_photos) is distinct from 1
    or cardinality(p_photos) not between 1 and 3 or array_lower(p_photos,1) <> 1
    or octet_length(p_payload::text) > 40000 then
    raise exception 'Invalid photo submission';
  end if;
  -- Serialize with the original RPCs, including submissions without evidence.
  if p_source = 'worker' and company is not null then
    perform pg_advisory_xact_lock(620123,hashtext(company));
    select exists(select from public.worker_safety_inbox where id=rid) into existing;
  elsif p_source = 'valor' then
    perform pg_advisory_xact_lock(620121,0);
    select exists(select from crewforge_intake.reports where id=rid) into existing;
  else
    raise exception 'Invalid report source';
  end if;
  fingerprint := sha256(convert_to(p_payload::text,'UTF8'));
  if existing then
    -- An ID alone never permits appending or replacing evidence.
    if (select count(*) from crewforge_intake.report_photos
        where ((p_source='worker' and worker_id=rid) or (p_source='valor' and valor_id=rid))
          and request_hash=fingerprint) <> cardinality(p_photos) then
      raise exception 'Submission conflict';
    end if;
  elsif p_source='worker' then
    perform public.submit_worker_safety_report(rid,company,p_payload->>'p_area',
      p_payload->>'p_kind',p_payload->'p_report');
  else
    perform public.submit_valor_near_miss(rid,p_payload->>'p_name',p_payload->>'p_shop',
      p_payload->>'p_shift',(p_payload->>'p_date')::date,(p_payload->>'p_time')::time,
      p_payload->>'p_location',p_payload->>'p_narrative',p_payload->>'p_outcome',
      p_payload->>'p_hazard',p_payload->>'p_injury');
  end if;
  for i in 1..cardinality(p_photos) loop
    if p_photos[i] is null or octet_length(p_photos[i]) > 11184812 then
      raise exception 'Invalid photo size';
    end if;
    photo := decode(p_photos[i],'base64');
    -- Check binary signatures and end markers independently of client MIME.
    if not (
      (substr(photo,1,3)=decode('ffd8ff','hex') and substr(photo,length(photo)-1)=decode('ffd9','hex'))
      or (substr(photo,1,16)=decode('89504e470d0a1a0a0000000d49484452','hex')
        and substr(photo,length(photo)-11)=decode('0000000049454e44ae426082','hex'))
    ) then raise exception 'Expected JPEG or PNG'; end if;
    if existing then
      if not exists(select from crewforge_intake.report_photos
          where ((p_source='worker' and worker_id=rid) or (p_source='valor' and valor_id=rid))
            and slot=i and content=photo) then raise exception 'Submission conflict'; end if;
    else
      insert into crewforge_intake.report_photos(worker_id,valor_id,slot,content,request_hash)
        values(case when p_source='worker' then rid end, case when p_source='valor' then rid end,
          i,photo,fingerprint);
    end if;
  end loop;
  return rid;
end;
$$;
revoke all on function public.submit_report_with_photos(text,jsonb,text[]) from public;
grant execute on function public.submit_report_with_photos(text,jsonb,text[]) to anon, authenticated;

create function public.read_report_photo(p_source text,p_id uuid,p_slot integer)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  photo bytea;
begin
  if p_source='valor' then
    perform crewforge_intake.require_valor_safety();
    select content into photo from crewforge_intake.report_photos where valor_id=p_id and slot=p_slot;
  elsif p_source='worker' and auth.uid() is not null
    and auth.jwt()->'app_metadata'->>'role' in ('Safety','Admin') then
    select p.content into photo from crewforge_intake.report_photos p
      join public.worker_safety_inbox r on r.id=p.worker_id
      where r.id=p_id and p.slot=p_slot and r.company_code=upper(auth.jwt()->'app_metadata'->>'company_code');
  else
    raise exception 'Safety access required' using errcode='42501';
  end if;
  if photo is null then return null; end if;
  return (case when get_byte(photo,0)=255 then 'data:image/jpeg;base64,' else 'data:image/png;base64,' end)
    || replace(encode(photo,'base64'),E'\n','');
end;
$$;
revoke all on function public.read_report_photo(text,uuid,integer) from public, anon;
grant execute on function public.read_report_photo(text,uuid,integer) to authenticated;
commit;
