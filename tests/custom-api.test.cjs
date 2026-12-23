const test = require("node:test"),
  assert = require("node:assert/strict");
test("owner-admin reauthenticates every mutation against the same owner and never forwards passwords", async () => {
  let handler,
    owner = true,
    now = 1234567890000,
    calls = 0,
    proofs = 0;
  const user = { id: "o", email: "demo@example.org", app_metadata: { is_owner: true } };
  const auth = {
    getUser: async () => ({ data: { user: { ...user, app_metadata: { is_owner: owner } } } }),
    signInWithPassword: async ({ email, password }) => {
      proofs++;
      assert.equal(email, user.email);
      if (password === "wrong") return { error: true };
      if (password === "slow") now += 61000;
      const u = password === "other" ? { id: "other" } : user;
      return { data: { session: { user: u }, user: u } };
    },
    signOut: async (opt) => {
      assert.equal(opt.scope, "local");
      return {};
    },
  };
  const rpc = async (name, payload) => {
    assert.equal(name, "crew_access_v1");
    assert.equal(payload.actor_id, "o");
    assert.equal(payload.request.ownerPassword, undefined);
    assert.equal(payload.verified_at, new Date(now).toISOString());
    calls++;
    return { data: {} };
  };
  const src = require("fs")
    .readFileSync("supabase/functions/owner-admin/index.ts", "utf8")
    .replace(/^import .*$/m, "");
  class Clock extends Date {
    static now() {
      return now;
    }
  }
  new Function("Deno", "createClient", "Date", require("node:module").stripTypeScriptTypes(src))(
    { serve: (f) => (handler = f), env: { get: () => "fixture" } },
    () => ({ auth, rpc }),
    Clock,
  );
  const call = async (action, ownerPassword) =>
    (
      await handler(
        new Request("https://example.test", {
          method: "POST",
          headers: { authorization: "Bearer synthetic" },
          body: JSON.stringify({
            action,
            ownerPassword,
            verified_at: new Date(now).toISOString(),
            actor_id: "bad",
          }),
        }),
      )
    ).status;
  for (const op of ["role_save", "role_delete", "role_assign", "role_remove"]) {
    for (const pass of [undefined, "wrong", "other", "slow"]) assert.equal(await call(op, pass), 403);
    assert.equal(await call(op, "valid"), 200);
    assert.equal(await call(op), 403);
  }
  for (const op of ["create_user", "update_role"]) assert.equal(await call(op), 403);
  owner = false;
  const n = proofs;
  assert.equal(await call("role_assign", "valid"), 403);
  assert.equal(proofs, n);
  assert.equal(calls, 4);
});
