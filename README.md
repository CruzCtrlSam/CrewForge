# CrewForge

[CrewForge](https://crewforgeapp.com/) is a bilingual English and Spanish platform for field crews, shops and office teams. Each company has its own workspace. A user's permissions determine which sections, departments and jobs they can open.

## Where to work

- **Safety & Compliance** covers incident and near-miss reporting, inspections, training and competency, Safety Forms, Installation daily safety and toolbox talks.
- **Production** tracks jobs, fabrication progress, field foundations, bundles and quality checks. The detailer file register stores file names and sizes. Enter control codes manually and keep original documents in the approved records system.
- **People and labor** includes employee profiles, crews, positions, timesheets, reimbursements and payroll review. A worker position describes a job. Assign clearance separately.
- **Administration** lets the Platform Owner manage companies, accounts and scoped permissions. See [Custom access](CUSTOM-ACCESS.md) for role configuration.

## Sign-in and public links

Use your assigned email and password on the [sign-in page](https://crewforgeapp.com/). Supabase Auth verifies identity. The application uses protected account metadata for company and role, and the workspace service checks access on the server. Foremen open their assigned workflow. Office users select an available section and department.

[QR codes](https://crewforgeapp.com/qr-codes/) link to sign-in and [worker reporting](https://crewforgeapp.com/worker-report/). Workers enter a company before choosing a near miss, incident or inspection. Company entry routes a submission and does not verify employment. Public training and job-specific links stay separate from staff access.

## Setup and testing

Use [Supabase setup](SUPABASE_SETUP.md) and the feature-specific migration notes below. Review the target project and schema before applying individual changes. Keep privileged keys and passwords in the appropriate server secret store. The browser uses the publishable key.

Run the built-in Node tests from the repository root with `node --test tests/*.test.*`. For browser checks install Playwright and @sparticuz/chromium in a development environment, set CHROMIUM to a compatible executable, then run:

```sh
node tests/production-entry.cjs
node tests/foreman-login.cjs
node tests/company-entry.cjs
node tests/report-priority.cjs
node tests/job-packets.cjs
node tests/custom-ui.cjs
node tests/owner-clearance.cjs
```

These checks use synthetic data and intercepted requests. Keep fixtures under tests/. Serving the checkout directly can contact the configured production backend. Use an isolated test project for any real integration testing.

## Publishing and offline use

GitHub Pages serves the static application. The Jekyll exclusions in _config.yml keep test fixtures, database scripts and server code out of the site. Check the generated artifact before release, especially if switching to a different build system. Never publish a raw checkout. Verify that test files return 404 and that sign-in, QR routes and the service worker load after release.

When changing script.js or styles.css, increment the cache version in service-worker.js and update the corresponding query versions in index.html, other consuming pages and APP_SHELL. Check the updated assets on a returning device. The PWA caches static assets. Reopening a protected workspace requires an online identity and access check. Confirm sync before closing a tab with pending changes.


## Valor Near-Miss Reporting

The permanent worker URL is `https://crewforgeapp.com/near-miss/`. Apply
`supabase/migrations/20261210120000_valor_near_miss.sql` before publishing the
page. Verify public submission and Safety review with a test report in a test
workspace before posting the QR code. The database requires a Valor account
with trusted `company_code` and `role` metadata for staff operations.

Reviewers use the same company-wide employee ID across all three shops.
Submission month follows America/Chicago; the draw opens on the sixth of the
following month and requires resolution of outstanding reviews. Approval and
deduplication run in the database. Reports and raffle records are not stored in
the shared workspace snapshot. Print the plain URL beside the QR code and keep
that route (or a permanent redirect) when changing hosting.

### Worker photo release v271

Use only 20261218150000_worker_report_photos.sql with the worker intake schema.
The separate legacy raffle page has no photo RPC dependency. Worker reporting
requires a manual company lookup. This provides routing, not identity assurance.
Optional original JPEG and PNG files (including embedded metadata) are limited
to three at 8 MiB each. Server checks byte lengths and image signatures and end
markers. The browser decodes images before upload. Only company Safety and Admin
reviewers can request bytes. Ten new photo reports per company per minute are
allowed within the existing total intake limit. Retry unchanged in the same tab.
The photos are not stored in browser drafts.

To disable photo writes without deleting records, revoke EXECUTE on
public.submit_report_with_photos(text,jsonb,text[]) from public, anon and
authenticated. Restore the company-entry-only worker assets and inbox with a
new cache version. The original text-only RPC remains available. To suspend
photo reads separately, revoke EXECUTE on public.read_report_photo(text,uuid,integer)
from public, anon and authenticated. Retain the private evidence table.
