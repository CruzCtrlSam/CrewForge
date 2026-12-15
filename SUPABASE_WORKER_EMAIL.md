# Worker report → auto-email (Safety notifications)

When a worker submits a Near Miss / Incident, an email goes to the company's
**Safety + Admin** members, plus the **foreman** the worker chose, with the
report's **Priority** in the subject line (e.g. `[HIGH] Near Miss · Field Installation`).

## Pieces (already in this repo)
- `supabase/migrations/20261216090000_worker_report_notifications.sql`
  Adds `list_worker_reporting_foremen(p_company)` (anon) so the public form can
  show a "Your foreman" dropdown. Returns names only — no emails, no ids.
- `supabase/functions/notify-safety-report/index.ts`
  Edge Function that looks up recipient emails from `company_members` and sends
  the email through Resend.
- `worker-report/report.js` (frontend) — shows the foreman dropdown and includes
  the choice in the submitted report. The dropdown only appears once the SQL
  function above is deployed; until then the form works exactly as before and the
  email still reaches Safety/Admin.

## One-time deploy (do these in your Supabase project)

1. **Resend account + domain.** Create an account at resend.com, verify the
   sending domain (e.g. `crewforgeapp.com`), and copy an API key.

2. **Function secrets:**
   ```
   supabase secrets set RESEND_API_KEY=re_xxxxxxxx
   supabase secrets set SAFETY_FROM_EMAIL="CrewForge Safety <safety@crewforgeapp.com>"
   ```
   (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the function
   automatically — do not set them.)

3. **Deploy the function:**
   ```
   supabase functions deploy notify-safety-report --no-verify-jwt
   ```

4. **Run the SQL** (adds the foreman lookup):
   ```
   supabase db push
   ```
   …or paste `worker_report_notifications.sql` into the SQL editor and run it.

5. **Create the Database Webhook** (Dashboard → Database → Webhooks → Create):
   - Table: `public.worker_safety_inbox`
   - Events: **Insert**
   - Type: **Supabase Edge Function** → `notify-safety-report`
   - (This sends the new row to the function and includes the service-role auth
     header automatically.)

6. **Make sure recipients have emails in `company_members`:**
   - Safety / Admin members are emailed on every submission — confirm their
     `email` values are correct.
   - For foreman routing, each foreman the worker should be able to pick must be a
     `company_members` row with `role = 'Foreman'`, `active = true`, and a valid
     `email`. If a company has no Foreman members, the dropdown is hidden and the
     email still goes to Safety/Admin.

## Test
Submit a Near Miss from `crewforgeapp.com/worker-report/`, pick a foreman, set
High priority. The Safety/Admin inboxes (and that foreman) should get an email
within a few seconds with `[HIGH]` in the subject. If nothing arrives, check the
function logs in the Supabase dashboard (Edge Functions → notify-safety-report → Logs).
