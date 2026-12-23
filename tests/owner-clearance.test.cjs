const test = require("node:test"),
  assert = require("node:assert/strict");
test("owner clearance, company scope and foreman transitions", async () => {
  let handler,
    owner = false,
    fail = false;
  const id = "11111111-1111-1111-1111-111111111111";
  const meta = { company_code: "TEST", role: "Safety", display_name: "Staff" };
  const admin = {
    auth: {
      signInWithPassword: async ({ password }) =>
        password === "demo"
          ? { data: { user: { id: "caller" }, session: { user: { id: "caller" } } } }
          : { error: true },
      signOut: async () => ({}),
      getUser: async () => ({
        data: { user: { id: "caller", email: "caller@example.com", app_metadata: { is_owner: owner } } },
      }),
      admin: {
        getUserById: async () => ({ data: { user: { app_metadata: { ...meta } } } }),
        updateUserById: async (_, data) => {
          Object.assign(meta, data.app_metadata);
          return {};
        },
      },
    },
    from(table) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        update() {
          return this;
        },
        maybeSingle: async () => ({ data: { workspace_id: "W" } }),
        single: async () =>
          table === "app_state"
            ? {
                data: {
                  data: {
                    people: [{ name: "Staff", area: "rebarInstall", role: "Foreman" }],
                    jobs: [{ area: "rebarInstall", id: "A", jobType: "Wind Farm" }],
                  },
                },
              }
            : { error: fail },
      };
    },
  };
  const src = require("fs")
    .readFileSync("supabase/functions/owner-admin/index.ts", "utf8")
    .replace(/^import .*$/m, "");
  new Function("Deno", "createClient", require("node:module").stripTypeScriptTypes(src))(
    { serve: (f) => (handler = f), env: { get: () => "fixture" } },
    () => admin,
  );
  const call = async (extra = {}) =>
    (
      await handler(
        new Request("https://example.test", {
          method: "POST",
          headers: { authorization: "Bearer test" },
          body: JSON.stringify({
            ownerPassword: "demo",
            action: "update_role",
            userId: id,
            companyCode: "TEST",
            previousRole: meta.role,
            role: "Foreman",
            area: "rebarInstall",
            jobIds: ["A"],
            ...extra,
          }),
        }),
      )
    ).status;
  assert.equal(await call(), 403);
  owner = true;
  meta.is_owner = true;
  assert.equal(await call(), 400);
  meta.is_owner = false;
  assert.equal(await call({ companyCode: "OTHER" }), 409);
  assert.equal(await call({ role: "Owner" }), 400);
  assert.equal(await call({ jobIds: ["OTHER"] }), 400);
  assert.equal(await call(), 200);
  assert.equal(meta.role, "Foreman");
  fail = true;
  assert.equal(await call({ role: "Admin" }), 409);
  assert.equal(meta.role, "Foreman");
  fail = false;
  for (const role of ["Admin", "Quality", "Management", "Payroll", "Safety"]) {
    assert.equal(await call({ role }), 200);
    assert.equal(meta.role, role);
    assert.deepEqual(meta.job_ids, []);
  }
});
