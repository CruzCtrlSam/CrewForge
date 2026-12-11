begin;

alter table public.safety_audit_drafts
  drop constraint safety_audit_drafts_company_code_owner_id_template_id_area_key,
  alter column template_id drop not null,
  add column form_type text not null default 'General Safety Audit',
  add constraint safety_draft_form_kind check (
    (form_type = 'General Safety Audit' and template_id is not null)
    or (template_id is null and form_type in (
      'JHA', 'Accident Report', 'Annual Evaluation', 'Hot Work Permit', 'Fire Extinguisher Inspection',
      'Rigging Form', 'Equipment Inspection', 'Client Safety Inspection', 'Other'
    ))
  ),
  add constraint safety_draft_one_per_form unique nulls not distinct (company_code, owner_id, template_id, area, form_type);
grant insert (form_type) on public.safety_audit_drafts to authenticated;

create table crewforge_audit_private.discarded_drafts (draft_id uuid primary key);

create function crewforge_audit_private.draft_was_discarded(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from crewforge_audit_private.discarded_drafts where draft_id = p_id);
$$;
revoke all on function crewforge_audit_private.draft_was_discarded(uuid) from public, anon;
grant execute on function crewforge_audit_private.draft_was_discarded(uuid) to authenticated;

alter policy safety_audit_draft_insert on public.safety_audit_drafts with check (
  owner_id = (select auth.uid()) and crewforge_audit_private.can_edit(draft_id, company_code, owner_id)
  and not crewforge_audit_private.draft_was_discarded(draft_id)
  and not exists (
    select 1 from public.safety_audit_records r
    where r.company_code = safety_audit_drafts.company_code and r.id = draft_id
  )
);

create function crewforge_audit_private.discard_draft(p_id uuid, p_revision uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  entry public.safety_audit_drafts%rowtype;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role', '') not in ('Admin', 'Safety') then
    raise exception 'Safety or Admin access is required' using errcode = '42501';
  end if;
  select * into entry from public.safety_audit_drafts where draft_id = p_id
    and owner_id = auth.uid() and company_code = upper(auth.jwt()->'app_metadata'->>'company_code') for update;
  if not found then return false; end if;
  if entry.revision is distinct from p_revision then
    raise exception 'This draft changed. Check for updates and review the latest copy before discarding.'
      using errcode = '40001';
  end if;
  insert into crewforge_audit_private.discarded_drafts values (p_id) on conflict do nothing;
  delete from public.safety_audit_drafts where draft_id = p_id;
  return true;
end;
$$;
revoke all on function crewforge_audit_private.discard_draft(uuid, uuid) from public, anon;
grant execute on function crewforge_audit_private.discard_draft(uuid, uuid) to authenticated;

create function public.discard_safety_audit_draft(p_id uuid, p_revision uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.discard_draft(p_id, p_revision);
$$;
revoke all on function public.discard_safety_audit_draft(uuid, uuid) from public, anon;
grant execute on function public.discard_safety_audit_draft(uuid, uuid) to authenticated;

commit;
