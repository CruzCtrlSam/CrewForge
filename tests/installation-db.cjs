// Disposable PostgreSQL fixture. Only auth.uid() is simulated, with a fixed identity per browser.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs"),
  assert = require("node:assert/strict");
module.exports = async function database() {
  const temp = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "crewforge-test-"));
  let db = new PGlite(temp);
  async function restart() {
    await db.close();
    db = new PGlite(temp);
    await db.waitReady;
  }
  async function close() {
    await db.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
  const ids = [1, 2, 3, 4, 5, 6].map((n) => "00000000-0000-4000-8000-00000000000" + n);
  await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema auth;
 create function auth.uid() returns uuid language sql as 'select current_setting(''fixture.uid'')::uuid';
 create table auth.users(id uuid primary key, raw_app_meta_data jsonb, deleted_at timestamptz, banned_until timestamptz);
 create table public.companies(code text,workspace_id text,active bool);
 create table public.company_members(user_id uuid,company_code text,role text,display_name text,active bool);
 create table public.app_state(id text,data jsonb);
 insert into public.companies values ('DEMO','w1',true),('SECOND','w2',true);
 insert into public.app_state select workspace_id,'{"people":[{"name":"Demo Lead","role":"Foreman","area":"rebarInstall"}],"jobs":[{"id":"jobA","name":"jobA","area":"rebarInstall"},{"id":"jobB","name":"jobB","area":"rebarInstall"},{"id":"skids","area":"skids"}]}'::jsonb from companies;
 `);
  for (const [i, id] of ids.entries()) {
    const role = ["Foreman", "Safety", "Management", "Foreman", "Foreman", "Foreman"][i];
    const company = i === 3 ? "SECOND" : "DEMO";
    await db.query("insert into auth.users values ($1,$2,null,null)", [
      id,
      JSON.stringify({
        role,
        area: i === 4 ? "skids" : "rebarInstall",
        employee_name: "Demo Lead",
        company_code: company,
        job_ids: ["jobA"],
      }),
    ]);
    await db.query("insert into public.company_members values ($1,$2,$3,$4,$5)", [
      id,
      company,
      role,
      role + " " + i,
      i !== 5,
    ]);
  }
  await db.exec(fs.readFileSync("supabase/migrations/20261223120000_installation_history.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/migrations/20261224120000_installation_screen_na.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/migrations/20261225120000_jha_choices.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/migrations/20261230120000_installation_exchange.sql","utf8"));
  await db.exec(fs.readFileSync("supabase/migrations/20261230140000_installation_general_scope.sql","utf8"));
  const run = (i, req, role = "authenticated") =>
    db.transaction(async (tx) => {
      await tx.exec("set local role " + role + "; set local fixture.uid='" + ids[i] + "'");
      return (
        await tx.query("select public.installation_history_v1($1::jsonb) result", [JSON.stringify(req)])
      ).rows[0].result;
    });
  const scope = {
    company: "DEMO",
    area: "rebarInstall",
    uid: ids[0],
    day: "2026-12-22",
    shift: "Day",
    kind: "Daily JHA",
    job: "jobA",
  };
  await assert.rejects(run(0, { op: "history", scope }, "anon"), /permission denied/);
  for (const i of [2, 3, 4, 5])
    await assert.rejects(run(i, { op: "history", scope: { ...scope, uid: ids[i] } }), /denied|assigned/);
  for (const patch of [{ job: "jobB" }, { uid: ids[1] }, { area: "skids" }, { company: "SECOND" }])
    await assert.rejects(run(0, { op: "history", scope: { ...scope, ...patch } }), /denied|assigned/);
  assert.deepEqual(await run(0, { op: "history", scope }), []);
  await assert.rejects(db.exec("update installation_private.reports set revision=0"), /Append-only/);
  await assert.rejects(db.exec("delete from installation_private.decisions"), /Append-only/);
  await assert.rejects(
    db.transaction(async (tx) =>
      tx.exec("set local role authenticated; select * from installation_private.reports"),
    ),
    /permission denied/,
  );
  const plan = Object.fromEntries(
    [
      "hospital",
      "hospitalAddress",
      "venom",
      "venomAddress",
      "leadPhone",
      "supervisor",
      "supervisorPhone",
      "routeEN",
      "routeES",
    ].map((k) => [k, "PRIVATE"]),
  );
  plan.lead = "Demo Lead";
  const setup = { op: "save_plan", scope, plan };
  await assert.rejects(run(0, setup), /denied/);
  await run(1, setup);
  assert.equal(await run(1, { op: "plan", scope: { ...scope, job: "jobB" } }), null);
  const view = (key) =>
    db.transaction(async (tx) => {
      await tx.exec("set local role anon");
      return (await tx.query("select public.jha_public_v1($1) result", [key])).rows[0].result;
    });
  await db.exec("update app_state set data=jsonb_set(data,'{people,0,role}',to_jsonb('General Foreman'::text)) where id='w1'");
  const history = job => run(0,{op:"history",scope:{...scope,job}});
  await assert.rejects(history("jobB"));
  await db.query("insert into installation_private.general_scope(tenant,member,area) values ('DEMO',$1,'rebarInstall')",[ids[0]]);
  assert.deepEqual(await history("jobB"),[]);
  assert.deepEqual(await run(0,{op:"history",scope:{...scope,job:"jobB",kind:"General Safety Inspection"}}),[]);
  await assert.rejects(history("skids"));
  await assert.rejects(run(0,{op:"history",scope:{...scope,job:"jobB",company:"SECOND"}}));
  await db.exec("update app_state set data=jsonb_set(data,'{jobs,1,status}',to_jsonb('Complete'::text)) where id='w1'");
  await assert.rejects(history("jobB"));
  await db.exec("delete from installation_private.general_scope;update app_state set data=jsonb_set(data,'{people,0,role}',to_jsonb('Foreman'::text)) #- '{jobs,1,status}' where id='w1'");
  await db.transaction(async tx=>{
    await tx.exec("savepoint exchange_test;update companies set code='VALOR' where code='DEMO';update company_members set company_code='VALOR' where company_code='DEMO';update auth.users set raw_app_meta_data=jsonb_set(raw_app_meta_data,'{company_code}',to_jsonb('VALOR'::text)) where raw_app_meta_data->>'company_code'='DEMO';update app_state set data=jsonb_set(data,'{people,0,role}',to_jsonb('General Foreman'::text)) where id='w1'");
    await tx.query("insert into installation_private.general_scope(tenant,member,area) values ('VALOR',$1,'rebarInstall')",[ids[0]]);
    await tx.exec("set local role authenticated;set local fixture.uid='"+ids[0]+"'");
    const q="select public.installation_exchange_v1($1) r";
    const request={company:"VALOR",job:"jobB",op:"list"};
    assert.deepEqual((await tx.query(q,[request])).rows[0].r,[]);
    await assert.rejects(tx.query(q,[{...request,job:"skids"}]));
    await tx.exec("rollback to savepoint exchange_test");
  });
  const captures = [];
  async function attach(p, i) {
    await p.exposeFunction("fixtureRpc", async (name, { request }) => {
      assert.equal(name, "installation_history_v1");
      captures.push(structuredClone(request));
      try {
        return { data: await run(i, request) };
      } catch (e) {
        console.log("RPC failed", e.message, e.where);
        return { error: true };
      }
    });
    await p.addInitScript(() => {
      window.supabase = { createClient: () => ({ supabaseUrl: "http://localhost", rpc: window.fixtureRpc }) };
    });
  }
  return { view, restart, close, ids, run, attach, captures };
};
