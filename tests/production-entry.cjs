// Serve the unchanged app entry point. Intercept every request, including the Auth SDK.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: "block" });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.host !== "crewforgeapp.com") return route.abort();
        const path = "." + (url.pathname === "/" ? "/index.html" : url.pathname);
        return fs.existsSync(path) ? route.fulfill({ path }) : route.abort();
      });
      await page.addInitScript(() => {
        const user = { id: "synthetic", email: "staff@example.invalid",
          app_metadata: { role: "Admin", company_code: "VALOR", is_owner: true } };
        localStorage.setItem("valor-ops-demo-v7", JSON.stringify({
          auth: user, companyCode: "VALOR", people: [{name: "Untrusted"}], selectedRole: "Admin"
        }));
        window.calls = [];
        window.supabase = { createClient: () => ({
          auth: {
            getSession: async () => ({ data: { session: {user} } }),
            getUser: async () => { calls.push("verify"); return { data: {user: null} }; },
            signInWithPassword: async () => {
              calls.push("login");
              if (calls.length === 2) return {error: {message: "Invalid login credentials"}};
              return {data: {user: {...user, app_metadata: {company_code: "VALOR", role: "Admin"}}}};
            }
          },
          functions: { invoke: async (name, {body}) => {
            calls.push(name + "/" + body.action);
            return {data: {role: "Admin", version: 1, data: {}}};
          }}
        }) };
      });
      await page.goto("https://crewforgeapp.com/?demo=1&role=Admin#owner");
      await page.waitForSelector("#loginForm");
      assert.doesNotMatch(await page.locator("body").innerText(), /\bdemo\b|\btrial\b|access code/i);
      assert.equal(await page.inputValue("#loginPassword"), "");
      assert.equal(await page.inputValue("#loginEmail"), "");
      assert.deepEqual(await page.evaluate(() => calls), ["verify"]);
      await page.fill("#loginEmail", "staff@example.invalid");
      await page.fill("#loginPassword", "synthetic");
      await page.click("#loginButton");
      assert.equal(await page.evaluate(() => state.auth), null);
      assert.deepEqual(await page.evaluate(() => calls), ["verify", "login"]);
      await page.click("#loginButton");
      await page.waitForFunction(() => workspaceReady && state.auth?.role === "Admin");
      assert.deepEqual(await page.evaluate(() => calls), ["verify", "login", "login", "workspace-access/read"]);
      assert.equal(await page.evaluate(() => isOwnerAccount()), false);
      assert.deepEqual(await page.evaluate(() => [
        state.people, state.jobs, state.iraApprentices, state.production, state.foundationMaps,
        state.bundlePlanner.jobs, state.bundlePlanner.bundles, Object.keys(state.sheets)
      ].map(items => items.length)), Array(8).fill(0));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width, "OK");
    }
  } finally {
    await browser.close();
  }
})();
