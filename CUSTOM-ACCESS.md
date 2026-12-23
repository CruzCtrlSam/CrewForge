# Roles & Permissions — staged release

Under **Owner Console → Roles & Permissions**, choose a company. Create a role with no permissions or choose **General Foreman / Capataz general** to start with five view permissions. Select specific jobs grouped by department. Saving a role affects all of its assignees. New jobs do not inherit access.

Use an existing employee login or create a company account with **Custom** for no initial access. Select the saved role, then the account, and confirm with your current owner password. This replaces the existing clearance. Only one custom role applies per account. Removing it leaves no workspace access. Use Company Accounts to return to a built-in role. Changing a worker position never changes login access. Sign out and back in after a clearance change.

## What access includes

- Job names, assigned foremen from jobs and timesheets, crew names from scoped timesheet rows, weekly status and summed regular hours. Unlinked records are omitted. No rates, payroll, employee profiles or personal contacts.
- Inspection viewing includes job-linked field audit and Installation inspection summaries. Create, edit and approve apply to separate inspection notes only. Authors edit their own unapproved notes. A different authorized reviewer can approve them. Approval locks the note and does not authorize work or approve a signed audit.
- Do not put sensitive information in shared inspection notes. Any account with inspection viewing for that job can read the notes.
- Role changes and assignment events are recorded privately. Already displayed data cannot be recalled. Refresh the custom workspace to see changes. The server checks access on every request.

## Before production

1. Review the SQL against a separate Supabase test project with the existing CrewForge schema. Apply only the custom access migration after the existing migrations. It expects the current membership constraint, eight RLS-protected tables, photo RPC and private Installation tables. It updates Auth app metadata and membership in one transaction. Confirm managed Auth permissions, existing triggers and schema compatibility. The RPC is service-role only.
2. Deploy owner-admin in staging with JWT verification enabled and the correct owner address, then serve the staged app. Verify the current Auth configuration permits isolated password sign-in and local logout without invalidating the owner's original session. Test rate limits, single-session settings, CAPTCHA and MFA where enabled. Never log request bodies. A failed fresh sign-in must leave the operation unapplied.
3. With synthetic users, exercise role assignment, removal, and return to built-in access. Check that stale tokens cannot read protected records or make changes. Verify role changes on a fresh login. The existing workspace-access function denies unknown roles. Verify other deployed integrations also deny custom accounts. No production data is needed.
4. Release only after review. Apply the migration, deploy owner-admin, then publish the app. Old clients need to refresh before managing access. For rollback, remove custom assignments and restore explicitly approved built-in clearances before reverting the client. Keep server-side password checks and restrictive policies. Do not drop the tables with existing assignments.

Local checks use Node 24, Playwright, @sparticuz/chromium and @electric-sql/pglite. Run `node --test tests/*.test.*` and the standalone scripts custom-db.cjs, custom-ui.cjs, owner-clearance.cjs, foreman-login.cjs and installation-preview.cjs under tests. Password authentication is simulated locally. The database test runs real SQL against a synthetic schema.
