begin;

create table public.safety_audit_drafts (
  draft_id uuid primary key,
  company_code text not null,
  owner_id uuid not null default auth.uid(),
  template_id uuid not null,
  area text not null,
  revision uuid not null,
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and draft->>'id' is not distinct from draft_id::text),
  unique (company_code, owner_id, template_id, area),
  foreign key (company_code, template_id) references public.safety_audit_templates(company_code, id)
);

create table public.safety_audit_draft_shares (
  draft_id uuid not null references public.safety_audit_drafts(draft_id) on delete cascade,
  recipient_id uuid not null,
  recipient_email text not null,
  primary key (draft_id, recipient_id)
);
create index safety_audit_draft_recipient on public.safety_audit_draft_shares (recipient_id, draft_id);

alter table public.safety_audit_records add column draft_revision uuid;
grant insert (draft_revision) on public.safety_audit_records to authenticated;

create schema crewforge_audit_private;
revoke all on schema crewforge_audit_private from public, anon, authenticated;
grant usage on schema crewforge_audit_private to authenticated;

create function crewforge_audit_private.can_edit(p_id uuid, p_company text, p_owner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and upper(auth.jwt()->'app_metadata'->>'company_code') = p_company
    and auth.jwt()->'app_metadata'->>'role' in ('Admin', 'Safety')
    and (p_owner = auth.uid() or exists (
      select 1 from public.safety_audit_draft_shares s where s.draft_id = p_id and s.recipient_id = auth.uid()
    ));
$$;
revoke all on function crewforge_audit_private.can_edit(uuid, text, uuid) from public, anon;
grant execute on function crewforge_audit_private.can_edit(uuid, text, uuid) to authenticated;

alter table public.safety_audit_drafts enable row level security;
alter table public.safety_audit_draft_shares enable row level security;
revoke all on public.safety_audit_drafts, public.safety_audit_draft_shares from public, anon, authenticated;
grant select on public.safety_audit_drafts, public.safety_audit_draft_shares to authenticated;
grant insert (draft_id, company_code, owner_id, template_id, area, revision, draft) on public.safety_audit_drafts to authenticated;
grant update (revision, draft) on public.safety_audit_drafts to authenticated;

create policy safety_audit_draft_read on public.safety_audit_drafts for select to authenticated using (
  crewforge_audit_private.can_edit(draft_id, company_code, owner_id)
);
create policy safety_audit_draft_insert on public.safety_audit_drafts for insert to authenticated with check (
  owner_id = (select auth.uid()) and crewforge_audit_private.can_edit(draft_id, company_code, owner_id)
  and not exists (
    select 1 from public.safety_audit_records r
    where r.company_code = safety_audit_drafts.company_code and r.id = draft_id
  )
);
create policy safety_audit_draft_update on public.safety_audit_drafts for update to authenticated
  using (crewforge_audit_private.can_edit(draft_id, company_code, owner_id))
  with check (crewforge_audit_private.can_edit(draft_id, company_code, owner_id));

create policy safety_audit_draft_shares_read on public.safety_audit_draft_shares for select to authenticated using (
  exists (select 1 from public.safety_audit_drafts d where d.draft_id = safety_audit_draft_shares.draft_id
    and (d.owner_id = (select auth.uid()) or safety_audit_draft_shares.recipient_id = (select auth.uid())))
);

create function crewforge_audit_private.change_share(p_id uuid, p_email text, p_grant boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  entry public.safety_audit_drafts%rowtype;
  recipient uuid;
  email_key text := lower(btrim(p_email));
begin
  select * into entry from public.safety_audit_drafts where draft_id = p_id for update;
  if auth.uid() is null or entry.owner_id is distinct from auth.uid()
      or crewforge_audit_private.can_edit(entry.draft_id, entry.company_code, entry.owner_id) is distinct from true then
    raise exception 'Only the draft owner can manage sharing' using errcode = '42501';
  end if;
  if p_grant is false then
    delete from public.safety_audit_draft_shares where draft_id = p_id and recipient_email = email_key;
    return;
  end if;
  select u.id into recipient from auth.users u
    where lower(u.email) = email_key and u.id <> auth.uid() and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and upper(u.raw_app_meta_data->>'company_code') = entry.company_code
      and u.raw_app_meta_data->>'role' in ('Admin', 'Safety');
  if recipient is null then
    raise exception 'Use the email of an active Safety or Admin account in your company' using errcode = '22023';
  end if;
  insert into public.safety_audit_draft_shares (draft_id, recipient_id, recipient_email)
    values (p_id, recipient, email_key)
    on conflict (draft_id, recipient_id) do update set recipient_email = excluded.recipient_email;
end;
$$;
revoke all on function crewforge_audit_private.change_share(uuid, text, boolean) from public, anon;
grant execute on function crewforge_audit_private.change_share(uuid, text, boolean) to authenticated;

create function public.change_safety_audit_draft_share(p_id uuid, p_email text, p_grant boolean)
returns void language sql security invoker set search_path = '' as $$
  select crewforge_audit_private.change_share(p_id, p_email, p_grant);
$$;
revoke all on function public.change_safety_audit_draft_share(uuid, text, boolean) from public, anon;
grant execute on function public.change_safety_audit_draft_share(uuid, text, boolean) to authenticated;

create function crewforge_audit_private.finish_draft()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.safety_audit_drafts d
    where d.draft_id = new.id and d.company_code = new.company_code
      and d.template_id = new.template_id and d.area = new.area
      and crewforge_audit_private.can_edit(d.draft_id, d.company_code, d.owner_id)
      and (new.draft_revision is null or d.revision = new.draft_revision);
  if new.draft_revision is not null and not found then
    raise exception 'The draft changed on another device. Refresh it before completing the audit.'
      using errcode = '40001';
  end if;
  return new;
end;
$$;
revoke all on function crewforge_audit_private.finish_draft() from public, anon, authenticated;
create trigger safety_audit_finish_draft after insert on public.safety_audit_records
for each row execute function crewforge_audit_private.finish_draft();

commit;
