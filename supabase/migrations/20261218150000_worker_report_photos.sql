begin;

-- Separate from list results, notifications and workspace caches. No client table grants.
create table crewforge_audit_private.report_photos (
  worker_id uuid not null references public.worker_safety_inbox(id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  content bytea not null check (octet_length(content) between 32 and 8388608),
  request_hash bytea not null,
  primary key(worker_id, slot)
);
alter table crewforge_audit_private.report_photos enable row level security;
revoke all on crewforge_audit_private.report_photos from public, anon, authenticated;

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
  else
    raise exception 'Invalid report source';
  end if;
  fingerprint := sha256(convert_to(p_payload::text,'UTF8'));
  if existing then
    -- An ID alone never permits appending or replacing evidence.
    if (select count(*) from crewforge_audit_private.report_photos
        where worker_id=rid
          and request_hash=fingerprint) <> cardinality(p_photos) then
      raise exception 'Submission conflict';
    end if;
  else
    -- Bound new photo-bearing reports separately, without blocking text-only submissions.
    if (select count(*) from public.worker_safety_inbox r
        where r.company_code=company and r.received_at>now()-interval '1 minute'
          and exists(select from crewforge_audit_private.report_photos p where p.worker_id=r.id)) >= 10 then
      raise exception 'Too many photo reports. Retry shortly.' using errcode='54000';
    end if;
    perform public.submit_worker_safety_report(rid,company,p_payload->>'p_area',
      p_payload->>'p_kind',p_payload->'p_report');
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
      if not exists(select from crewforge_audit_private.report_photos
          where worker_id=rid
            and slot=i and content=photo) then raise exception 'Submission conflict'; end if;
    else
        insert into crewforge_audit_private.report_photos(worker_id,slot,content,request_hash)
        values(rid,
          i,photo,fingerprint);
    end if;
  end loop;
  return rid;
end;
$$;
revoke all on function public.submit_report_with_photos(text,jsonb,text[]) from public, anon, authenticated;
grant execute on function public.submit_report_with_photos(text,jsonb,text[]) to anon, authenticated;

create function public.read_report_photo(p_source text,p_id uuid,p_slot integer)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  photo bytea;
begin
  if p_source='worker' and auth.uid() is not null
    and auth.jwt()->'app_metadata'->>'role' in ('Safety','Admin') then
    select p.content into photo from crewforge_audit_private.report_photos p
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
