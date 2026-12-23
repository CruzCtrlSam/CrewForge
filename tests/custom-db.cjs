const { PGlite } = require("@electric-sql/pglite"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const db = new PGlite();
  const [owner, one, two, other] = [1, 2, 3, 4].map((n) => "00000000-0000-4000-8000-00000000000" + n);
  try {
    await db.exec(`create role anon;create role authenticated; create role service_role;
 create schema auth;create schema installation_private;
 create function auth.uid() returns uuid language sql as 'select current_setting(''test.uid'')::uuid';
 create function auth.jwt() returns jsonb language sql as 'select ''{}''::jsonb';
 create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb,updated_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
 create table company_members(user_id uuid,company_code text,role text constraint company_members_role_check check (role is not null),active boolean);
 create table companies(code text, workspace_id text, active boolean);
 create table app_state(id text,data jsonb);
 create table installation_private.reports(id int,company text,job text,kind text,day date,shift text,revision int);
 create table installation_private.decisions(report int,decision text);
 create function read_report_photo(text,uuid,int) returns bool language sql security definer as 'select auth.uid() is not null';
 ${"safety_audit_draft_shares safety_audit_drafts safety_audit_exclusions safety_audit_records safety_audit_templates training_shares training_submissions worker_safety_inbox"
   .split(" ")
   .map((t) => "create table " + t + "(id int);")
   .join("")}
 insert into companies values ('C','w',true),('B','b',true);
 insert into app_state values ('w','{"jobs":[{"id":"A","area":"rebarInstall","name":"Allowed"},{"id":"B","area":"skids","name":"DENIED"}],"sheets":{"a":{"jobId":"A","area":"rebarInstall","foreman":"Lead","weekStart":"2026-01-01","rows":[{"employee":"Test","mon":8,"payRate":420}]},"b":{"jobId":"B","area":"skids","foreman":"DENIED"}}}'),('b','{}');
 insert into installation_private.reports values(1,'C','A','General Safety Inspection',current_date,'Day',1),(2,'B','A','General Safety Inspection',current_date,'DENIED',1);`);
    for (const id of [owner, one, two, other]) {
      const c = id === other ? "B" : "C";
      await db.query("insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)", [
        id,
        id + "@example.org",
        { company_code: c, role: "Quality", is_owner: id === owner },
      ]);
      await db.query("insert into company_members values($1,$2,'Quality',true)", [id, c]);
    }
    await db.exec(fs.readFileSync("supabase/migrations/20261226120000_custom_access.sql", "utf8"));
    const run = (actor, req, age = 0, role = "service_role") =>
      db.transaction(async (tx) => {
        await tx.exec("set local role " + role);
        return (
          await tx.query(
            "select crew_access_v1($1,'owner@example.org',clock_timestamp()-$2::int * interval '1 second',$3) res",
            [actor, age, { companyCode: "C", ...req }],
          )
        ).rows[0].res;
      });
    const scope = [{ area: "rebarInstall", job: "A" }],
      save = { action: "role_save", title: "Lead", spanish: "Líder", scope },
      read = { action: "custom_read" };
    for (const role of ["anon", "authenticated"])
      await assert.rejects(run(owner, save, 0, role), /permission denied/);
    await assert.rejects(run(one, save), /Owner required/);
    await assert.rejects(run(owner, save, 61), /Password/);
    for (const patch of [
      { title: "Platform Owner" },
      { rights: ["payroll.view"] },
      { rights: ["jobs.edit"] },
      { scope: [{ area: "skids", job: "A" }] },
    ])
      await assert.rejects(run(owner, { ...save, ...patch }));
    const { id } = await run(owner, save);
    const assign = (userId) => ({ action: "role_assign", id, revision: 1, previousRole: "Quality", userId });
    for (const uid of [owner, other]) await assert.rejects(run(owner, assign(uid)));
    await run(owner, assign(one));
    await run(owner, assign(two));
    assert.deepEqual((await run(one, read)).jobs, []);
    const create = { action: "check_create", area: "rebarInstall", job: "A", note: "Test inspection" };
    await assert.rejects(run(one, create));
    const rights = [
      "jobs.view",
      "foremen.view",
      "crews.view",
      "timesheets.view",
      "inspections.view",
      "inspections.create",
      "inspections.edit",
      "inspections.approve",
    ];
    await run(owner, { ...save, rights, id, revision: 1 });
    const data = await run(one, read);
    assert.equal(data.records[0].hours, 8);
    assert.equal(data.audits.length, 1);
    assert.doesNotMatch(JSON.stringify(data), /DENIED|payRate|420/);
    await assert.rejects(run(one, { ...create, job: "B" }));
    await run(one, create);
    const item = (await run(one, read)).inspections[0];
    const edit = { id: item.id, action: "check_edit", revision: 1, note: "updated" };
    await assert.rejects(run(two, edit));
    await run(one, edit);
    const approve = { id: item.id, action: "check_approve", revision: 2 };
    await assert.rejects(run(one, approve));
    await run(two, approve);
    await assert.rejects(run(one, { ...edit, revision: 3 }));
    await assert.rejects(run(owner, { action: "role_delete", id, revision: 2 }));
    for (const userId of [one, two])
      await run(owner, { action: "role_remove", id, revision: 2, previousRole: "Custom", userId });
    await assert.rejects(run(one, read));
    await run(owner, { action: "role_delete", id, revision: 2 });
    console.log(
      "Scoped roles, revocation, default deny, direct SQL, cross-tenant and inspection permissions passed",
    );
  } finally {
    await db.close();
  }
})().catch((e) => {
  e.query && console.error(e.query.slice(e.position - 65, +e.position + 70));
  console.error(e.message, e.where, e.detail);
  process.exitCode = 1;
});
