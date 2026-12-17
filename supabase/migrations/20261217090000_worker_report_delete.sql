begin;

-- Allow Safety/Admin to permanently delete a worker safety submission
-- from their own company. Mirrors review_worker_safety_report.
create or replace function crewforge_audit_private.delete_worker_report(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') not in ('Admin','Safety') then
    raise exception 'Safety or Admin access required.' using errcode='42501';
  end if;
  delete from public.worker_safety_inbox
    where id = p_id and company_code = upper(auth.jwt()->'app_metadata'->>'company_code');
  return found;
end;
$$;
revoke all on function crewforge_audit_private.delete_worker_report(uuid) from public, anon;
grant execute on function crewforge_audit_private.delete_worker_report(uuid) to authenticated;

create or replace function public.delete_worker_safety_report(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.delete_worker_report(p_id);
$$;
revoke all on function public.delete_worker_safety_report(uuid) from public, anon;
grant execute on function public.delete_worker_safety_report(uuid) to authenticated;

commit;
