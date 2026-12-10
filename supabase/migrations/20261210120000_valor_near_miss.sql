begin;

create schema if not exists crewforge_intake;
revoke all on schema crewforge_intake from public, anon, authenticated;

create table crewforge_intake.reports (
  id uuid primary key,
  received_at timestamptz not null default now(),
  employee_name text not null,
  shop text not null check (shop in ('rebarFab', 'solarPiles', 'skids')),
  shift text not null check (shift in ('day', 'night', 'unknown')),
  incident_date date not null,
  incident_time time,
  location text not null,
  narrative text not null,
  potential_outcome text not null,
  hazard text not null check (hazard in ('yes', 'no', 'unknown')),
  injury text not null check (injury in ('yes', 'no', 'unknown')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'duplicate', 'follow_up', 'injury')),
  reviewed_at timestamptz,
  reviewed_by uuid,
  employee_key text,
  verified_name text,
  review_note text
);
create index near_miss_report_date on crewforge_intake.reports (received_at desc);
create table crewforge_intake.entries (
  draw_month date not null,
  employee_key text not null,
  verified_name text not null,
  report_id uuid not null references crewforge_intake.reports(id),
  primary key (draw_month, employee_key)
);
create table crewforge_intake.draws (
  draw_month date primary key,
  employee_key text not null,
  entrant_count int not null,
  drawn_at timestamptz not null default now(),
  drawn_by uuid not null,
  foreign key (draw_month, employee_key) references crewforge_intake.entries(draw_month, employee_key)
);
alter table crewforge_intake.reports enable row level security;
alter table crewforge_intake.entries enable row level security;
alter table crewforge_intake.draws enable row level security;
revoke all on all tables in schema crewforge_intake from public, anon, authenticated;

create function crewforge_intake.require_valor_safety() returns void
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null
    or coalesce(upper(auth.jwt()->'app_metadata'->>'company_code'), '') <> 'VALOR'
    or coalesce(auth.jwt()->'app_metadata'->>'role', '') not in ('Safety', 'Admin') then
    raise exception 'Safety access required' using errcode = '42501';
  end if;
end;
$$;

create function public.submit_valor_near_miss(
  p_id uuid, p_name text, p_shop text, p_shift text, p_date date, p_time time,
  p_location text, p_narrative text, p_outcome text, p_hazard text, p_injury text
) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or coalesce(length(btrim(p_name)), 0) not between 2 and 100
    or coalesce(length(btrim(p_location)), 0) not between 2 and 160
    or coalesce(length(btrim(p_narrative)), 0) not between 5 and 3000
    or coalesce(length(btrim(p_outcome)), 0) not between 3 and 1000
    or p_date is null or p_date > (now() at time zone 'America/Chicago')::date then
    raise exception 'Check required report fields' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(620121, 0);
  if not exists (select 1 from crewforge_intake.reports where id = p_id) then
    if (select count(*) from crewforge_intake.reports where received_at > now() - interval '1 minute') >= 30 then
      raise exception 'Submission limit reached; retry shortly' using errcode = '54000';
    end if;
    insert into crewforge_intake.reports
      (id, employee_name, shop, shift, incident_date, incident_time, location, narrative, potential_outcome, hazard, injury)
    values (p_id, btrim(p_name), p_shop, p_shift, p_date, p_time, btrim(p_location), btrim(p_narrative), btrim(p_outcome), p_hazard, p_injury);
  end if;
  return p_id;
end;
$$;

create function public.review_valor_near_miss(
  p_id uuid, p_status text, p_employee_key text, p_verified_name text, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  r crewforge_intake.reports%rowtype;
  month_start date;
  employee_id text := upper(btrim(p_employee_key));
begin
  perform crewforge_intake.require_valor_safety();
  select * into strict r from crewforge_intake.reports where id = p_id for update;
  if r.status not in ('pending', 'follow_up') then raise exception 'Report already resolved'; end if;
  if p_status is null or p_status not in ('approved', 'duplicate', 'follow_up', 'injury')
    or coalesce(length(btrim(p_note)), 0) > 1000 then raise exception 'Invalid review'; end if;
  if p_status = 'approved' then
    if r.injury = 'yes' or (r.injury = 'unknown' and coalesce(length(btrim(p_note)), 0) = 0) then
      raise exception 'Resolve the injury question before approval';
    end if;
    if employee_id is null or employee_id !~ '^[A-Z0-9][A-Z0-9_-]{0,39}$'
      or coalesce(length(btrim(p_verified_name)), 0) not between 2 and 100 then
      raise exception 'Provide the verified employee name and company-wide employee ID';
    end if;
    month_start := date_trunc('month', r.received_at at time zone 'America/Chicago')::date;
    perform pg_advisory_xact_lock(620122, month_start - date '2000-01-01');
    if exists (select 1 from crewforge_intake.draws where draw_month = month_start) then raise exception 'Drawing already closed'; end if;
    insert into crewforge_intake.entries values (month_start, employee_id, btrim(p_verified_name), p_id)
      on conflict (draw_month, employee_key) do nothing;
  end if;
  update crewforge_intake.reports set status = p_status, reviewed_at = now(), reviewed_by = auth.uid(),
    employee_key = case when p_status = 'approved' then employee_id end,
    verified_name = case when p_status = 'approved' then btrim(p_verified_name) end,
    review_note = nullif(btrim(p_note), '') where id = p_id;
end;
$$;

create function public.list_valor_near_miss(p_month date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform crewforge_intake.require_valor_safety();
  if p_month is null or extract(day from p_month) <> 1 then raise exception 'Choose a month'; end if;
  return jsonb_build_object(
    'reports', (select coalesce(jsonb_agg(to_jsonb(r) order by received_at desc), '[]'::jsonb)
      from crewforge_intake.reports r where received_at >= (p_month::timestamp at time zone 'America/Chicago')
        and received_at < ((p_month + interval '1 month') at time zone 'America/Chicago')),
    'entrants', (select count(*) from crewforge_intake.entries where draw_month = p_month),
    'winner', (select jsonb_build_object('name', e.verified_name, 'drawnAt', d.drawn_at, 'entrantCount', d.entrant_count)
      from crewforge_intake.draws d join crewforge_intake.entries e using (draw_month, employee_key)
      where d.draw_month = p_month)
  );
end;
$$;

create function public.draw_valor_near_miss(p_month date) returns void
language plpgsql security definer set search_path = '' as $$
declare winner_key text; pool_size int;
begin
  perform crewforge_intake.require_valor_safety();
  if p_month is null or extract(day from p_month) <> 1 or
    (now() at time zone 'America/Chicago')::date < p_month + interval '1 month 5 days' then
    raise exception 'Drawing opens on the sixth of the following month';
  end if;
  perform pg_advisory_xact_lock(620122, p_month - date '2000-01-01');
  if exists (select 1 from crewforge_intake.draws where draw_month = p_month) then return; end if;
  if exists (select 1 from crewforge_intake.reports where status in ('pending', 'follow_up')
    and received_at >= (p_month::timestamp at time zone 'America/Chicago')
    and received_at < ((p_month + interval '1 month') at time zone 'America/Chicago')) then
    raise exception 'Resolve pending reports before drawing';
  end if;
  select count(*) into pool_size from crewforge_intake.entries where draw_month = p_month;
  select employee_key into winner_key from crewforge_intake.entries where draw_month = p_month order by random() limit 1;
  if winner_key is null then raise exception 'No eligible entries'; end if;
  insert into crewforge_intake.draws (draw_month, employee_key, entrant_count, drawn_by)
    values (p_month, winner_key, pool_size, auth.uid());
end;
$$;

create function public.count_valor_qr_near_misses(p_year int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform crewforge_intake.require_valor_safety();
  if p_year is null or p_year not between 2000 and 9998 then raise exception 'Invalid year'; end if;
  return (select coalesce(jsonb_object_agg(shop, total), '{}'::jsonb)
    from (select shop, count(*) as total from crewforge_intake.reports
      where status = 'approved' and incident_date >= make_date(p_year, 1, 1)
        and incident_date < make_date(p_year + 1, 1, 1) group by shop) totals);
end;
$$;

revoke execute on function public.submit_valor_near_miss(uuid,text,text,text,date,time,text,text,text,text,text) from public;
revoke execute on function public.review_valor_near_miss(uuid,text,text,text,text) from public, anon;
revoke execute on function public.list_valor_near_miss(date) from public, anon;
revoke execute on function public.draw_valor_near_miss(date) from public, anon;
revoke execute on function public.count_valor_qr_near_misses(int) from public, anon;
grant execute on function public.submit_valor_near_miss(uuid,text,text,text,date,time,text,text,text,text,text) to anon, authenticated;
grant execute on function public.review_valor_near_miss(uuid,text,text,text,text) to authenticated;
grant execute on function public.list_valor_near_miss(date) to authenticated;
grant execute on function public.draw_valor_near_miss(date) to authenticated;
grant execute on function public.count_valor_qr_near_misses(int) to authenticated;
notify pgrst, 'reload schema';
commit;
