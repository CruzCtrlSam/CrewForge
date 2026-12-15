begin;

-- Anon-callable lookup so the public worker-reporting form can show a
-- "Your foreman / supervisor" dropdown. Returns names only (no emails, no ids).
create or replace function crewforge_audit_private.list_worker_reporting_foremen(p_company text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('name', display_name) order by display_name),
    '[]'::jsonb)
  from public.company_members
  where company_code = upper(btrim(p_company))
    and active
    and role = 'Foreman';
$$;
revoke all on function crewforge_audit_private.list_worker_reporting_foremen(text) from public;
grant execute on function crewforge_audit_private.list_worker_reporting_foremen(text) to anon, authenticated;

create or replace function public.list_worker_reporting_foremen(p_company text)
returns jsonb language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.list_worker_reporting_foremen(p_company);
$$;
revoke all on function public.list_worker_reporting_foremen(text) from public;
grant execute on function public.list_worker_reporting_foremen(text) to anon, authenticated;

commit;
