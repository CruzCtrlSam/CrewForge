# CrewForge Production Authentication Setup

Staff sign in with an assigned email and password. Supabase verifies the user and CrewForge resolves the company from protected app metadata. The workspace service checks access before returning records. Foremen go to their assigned workflow. Other users choose among permitted sections and departments. Public reporting uses a separate company lookup.

Use an isolated project for setup and testing. Review the schema and applied migrations first. The following bootstrap steps are for initial provisioning only. Never run them to reset a working tenant.

## Create the Owner Account

In the Supabase dashboard:

1. Open **Authentication > Users**.
2. Choose **Add user**.
3. Enter the owner email address supplied for CrewForge.
4. Enter the password directly in Supabase. Do not add it to this repository.
5. Mark the email confirmed if the dashboard asks whether to send a confirmation email.

Verify the confirmed account and its UUID. Replace the placeholders below before running this one-time statement in SQL Editor.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object(
  'company_code', 'VALOR',
  'role', 'Admin',
  'display_name', '<owner display name>',
  'is_owner', true
)
where id = '<verified owner UUID>'::uuid and email_confirmed_at is not null;
```

Authorization metadata belongs in `raw_app_meta_data`, not `raw_user_meta_data`, because users cannot edit app metadata themselves.

## Secure the Shared Workspace

Run [SUPABASE_PRODUCTION_SECURITY.sql](./SUPABASE_PRODUCTION_SECURITY.sql) in the Supabase SQL Editor. It:

- enables Row-Level Security on `app_state`
- removes all anonymous table access
- permits authenticated reads and writes only
- limits each account to the workspace assigned through its company code
- preserves Valor's existing `crewforge-demo` row

## Add Another Company

Use Platform Owner Console → Companies & Accounts to register the company, then provision its staff. Built-in roles include Admin, Safety, Quality, Management, Payroll and Foreman. Set the foreman's department, employee mapping and applicable job assignments. Use Roles & Permissions for scoped custom roles. Review [Custom access](CUSTOM-ACCESS.md) before enabling them.

## Offline behavior

The browser caches the app shell. Opening a protected workspace requires a verified online session. Keep the tab open until pending edits sync. The workspace pointer in local storage carries no permissions.

Public employee training links remain intentionally accessible without an account. They expose only the selected training workflow, not the authenticated company workspace.

## Deploy Owner Administration

1. Run [SUPABASE_OWNER_ADMIN.sql](./SUPABASE_OWNER_ADMIN.sql) in the Supabase SQL Editor. This creates the protected company directory and exact-code lookup.
2. Deploy `supabase/functions/owner-admin/index.ts` as the `owner-admin` Edge Function with JWT verification enabled.
3. Set the Edge Function secret `CREWFORGE_OWNER_EMAIL` to the CrewForge owner's email address.
4. Re-run the owner metadata SQL above so `is_owner` is stored in protected app metadata.

The Edge Function is the only part of CrewForge permitted to use the Supabase service-role credential. That credential must never be copied into `script.js`, GitHub, or a browser setting.

Deploy the updated `owner-admin` function before publishing the Owner Console
role editor. It changes existing Admin, Safety, and Quality roles without
changing company membership or platform ownership. Existing sessions may
retain old permissions until refreshed; sign out and back in after a change.

## Training attachment storage

Before publishing the version with cloud attachments, run
`SUPABASE_TRAINING_STORAGE.sql` in the CrewForge project's SQL Editor. Verify
that `crewforge-training` is private and that no broader Storage policies grant
access to it. A Safety user can upload and delete files for their company;
signed-in members of that company can open them. Existing inline attachments
are unchanged. Uploads and opening cloud files require internet, and the
project's Storage file-size limit still applies. No account-free access is
granted by this setup.
