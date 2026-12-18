# CrewForge

CrewForge is a static demo app for crew timesheets, production tracking, jobs, and office review workflows.

Tagline: Crew time and job progress, forged into one.

## What This Demo Shows

- Operating areas: Rebar Fabrication, Solar Piles Fabrication, Rebar Installation
- Foreman view with simplified timesheets and production updates
- Office view with dashboard, timesheet review, production, jobs, deliverables, and people setup
- Installation timesheets are selected by foreman; the matching crew fills automatically
- Field workers and foremen can still be borrowed into a week and have their role changed for that week
- Fabrication timesheets use day/night shifts instead of crews
- Fabrication roles include foreman, machine operator, helper, quality control, and cleaning
- Fabrication timesheets include light-duty checkboxes for each day
- Trial access screen with demo codes for foreman, payroll, management, and admin views
- Responsive layout adjustments for phone, tablet, and desktop review
- Updated CrewForge logo, favicon, and thumbnail assets from the latest logo PDF
- Separate post-login operating area icons for Rebar Fabrication and Solar Piles Fabrication
- Persistent CrewForge branding on login, area selection, sidebar, and app top bar
- Tablet-landscape layout adjusts earlier so iPad sideways view has more room for the work area
- Production entries collect total amount, total weight, and amount completed, then calculate completed weight
- Admin/payroll can add a job and optionally create the first production control-code item assigned to a foreman
- Job Documents tab lets admin/payroll upload job packets, safety plans, JHAs, permits, and inspection forms for foremen to view, download, or print
- Optional production setup can be left unassigned when a job is created
- Wind Farm jobs do not require description, control code, or weight during job creation
- Optional production setup for weighted work can be started with a control code and completed later
- Payroll deliverables can be exported as CSV
- Admin, payroll, and management can generate an Employee Report in Deliverables with totals, detail rows, PDF print, and CSV export
- Admin/payroll can enter hourly rates for employees in People / Crews or People / Shifts
- Admin/payroll can adjust crew members by adding/removing workers and editing roles/rates
- Weekly installation timesheets re-sync with the current default crew while preserving entered hours and borrowed workers
- Production submit is available near the top and bottom of the Production view when production items exist
- Installation jobs use a job-type dropdown: Wind Farm, T-line Substation, or Data Center
- Wind Farm installation jobs can generate foundation IDs, such as `T001` through `T082`, for foremen to pick from a dropdown
- Wind Farm production tracks Bottom Mat, Top, and Pedestal completion by foundation ID, with completed and partial foundation lists
- Rebar fabrication jobs use those same types plus Commercial
- Commercial jobs can define custom production tracking items with a name, unit, and total planned amount
- Solar Piles jobs use admin-maintained dropdown lists for client and saved job names
- Redesigned production cards with grouped setup, progress, delay, and remove actions
- Production job filter also controls the default job for new production entries
- Production entries can be submitted for office review
- Admin/payroll can update job status or delete trial jobs from the Jobs table
- Supabase-backed company workspaces so phone and office views can sync
- Owner-only company and account administration
- Rebar Installation IRA dashboard with active-apprentice registry, covered-job rosters, configurable percentage targets, CSV export, and a print/PDF owner report
- Jobs can be marked as IRA-covered during creation or from the Jobs table
- Separate offline browser storage for every company
- Bilingual English/Spanish labels
- Local demo data saved in the browser with `localStorage`
- PDF-style export using the browser print dialog

## Secure Access

1. Enter the company code or choose **Owner sign in**.
2. Sign in with the email and password assigned to the account.
3. Supabase Auth and Row-Level Security limit the account to its assigned company workspace.

The CrewForge owner can use **Companies & Accounts / Companias y cuentas** to create company workspaces and Admin, Safety, Quality, or job-restricted Foreman accounts. See `SUPABASE_SETUP.md` for deployment details.

## Files

- `index.html` - app entry point
- `styles.css` - visual styling
- `script.js` - app behavior and demo data
- `ira-compliance.js` - IRA name matching, percentage calculations, and CSV parsing
- `service-worker.js` - PWA offline cache (holds the `crewforge-vNN` cache name)
- `manifest.webmanifest` - PWA install metadata
- `assets/crewforge-app-icon.png` - app/sidebar icon
- `assets/crewforge-logo-lockup.png` - Blueprint wordmark, paired with the app icon on the opening screen
- `assets/crewforge-blueprint.png` - full Blueprint logo for link previews
- `assets/pillar-{safety,production,labor}.png` - bilingual section chooser thumbnails
- `assets/crewforge-favicon.png` - browser tab icon
- `assets/crewforge-thumbnail.png` - Rebar Installation operating area icon
- `assets/crewforge-rebar-fabrication.png` - Rebar Fabrication operating area icon
- `assets/crewforge-solar-piles.png` - Solar Piles Fabrication operating area icon
- `assets/crewforge-logo.png` - earlier logo concept kept as a fallback asset
- `SUPABASE_SETUP.md` - shared trial setup notes
- `.nojekyll` - lets GitHub Pages serve the static files directly

## Publish With GitHub Pages

1. Create a new GitHub repository.
2. Upload these files and folders to the root of the repo:
   - `index.html`
   - `styles.css`
   - `script.js`
   - `service-worker.js`
   - `manifest.webmanifest`
   - `assets/`
   - `.nojekyll`
   - `SUPABASE_SETUP.md`
   - `README.md`
3. In GitHub, go to `Settings`.
4. Open `Pages`.
5. Under `Build and deployment`, choose:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
6. Save.
7. GitHub will provide a public link after it finishes publishing.

## Updating After a Code Change (Important)

This app is a PWA, so browsers cache `script.js` and `styles.css`. Whenever you
change either file, you must bump the version in **three** places or users will
keep seeing the old app:

1. `index.html` - `styles.css?v=NN` and `script.js?v=NN`
2. `service-worker.js` - `CACHE_NAME = "crewforge-vNN"`

Increment `NN` by one (e.g. `109` -> `110`) in all three spots, commit, and push.
The new URLs force browsers to fetch fresh files, and the new cache name forces
the service worker to re-install and drop the old cache.

## Deployment Notes

The static application is published through GitHub Pages, while authentication, company lookup, tenant-isolated records, and privileged account creation use Supabase. Run both SQL setup files and deploy the `owner-admin` Edge Function before using the owner console in production. Never place a Supabase secret or service-role key in the browser application.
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

### Optional report evidence

The no-account worker forms (including the /report/ redirect) and legacy /near-miss/
accept up to three original JPEG or PNG images of at most 8 MiB each. Originals
may include camera location metadata. Photos remain in memory until submission.
After an error retry in the same tab without editing. Reloading requires reselecting
photos. No-photo submissions continue to use the existing endpoints.

Before releasing the v269 assets, apply the report_photos migration after the
worker and Valor intake migrations in staging. Verify request limits (allow at
least 34 MiB for three base64 images plus JSON), database capacity, rate limits,
timeouts and the largest upload on a phone before production rollout. Include
private database backups in the evidence retention plan. The new RPC checks
size and binary signatures/end markers, not full image decoding or malware.
Original bytes are stored transactionally in a private table, cascade on parent
deletion and are fetched one at a time by same-company Safety/Admin reviewers.
No public storage bucket or service key is needed.

For isolated integration tests install Playwright and @electric-sql/pglite
(tested with 0.3.14) outside the checkout, set NODE_PATH to their node_modules
and CHROMIUM to a Chromium executable, then run `node tests/report-photos.cjs`.
Network calls are intercepted, using synthetic images and an in-memory database
with simulated auth claims. Run the regression suite with `node --test tests/*.test.js`.
