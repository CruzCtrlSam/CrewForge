create or replace function crewforge_audit_private.list_toolbox_foremen(p_company text,p_area text)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name',name) order by name),'[]'::jsonb)
  from (
    select distinct on (lower(name)) name from (
      select btrim(p->>'name') as name
      from public.companies c join public.app_state a on a.id=c.workspace_id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(a.data->'people')='array' then a.data->'people' else '[]'::jsonb end) p
      where c.code=p_company and c.active and (p->>'area'=p_area or (jsonb_typeof(p->'additionalAreas')='array' and (p->'additionalAreas') ? p_area))
        and (lower(coalesce(p->>'role','')) ~ '(^|[^a-z])foreman([^a-z]|$)' or lower(p->>'role')='team lead')
      union
      select btrim(coalesce(nullif(u.raw_app_meta_data->>'employee_name',''),m.display_name))
      from public.company_members m join auth.users u on u.id=m.user_id
      join public.companies c on c.code=m.company_code
      where m.company_code=p_company and c.active and m.active and m.role='Foreman'
        and u.raw_app_meta_data->>'area'=p_area and u.raw_app_meta_data->>'company_code'=p_company
    ) names where length(name) between 2 and 120 order by lower(name), name
  ) unique_names
  where p_area in ('rebarFab','solarPiles','skids','rebarInstall')
    and exists(select 1 from crewforge_audit_private.worker_reporting_companies where code=p_company);
$$;
