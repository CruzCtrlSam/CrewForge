const fs = require("fs"),
  assert = require("assert/strict");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: await (await import("@sparticuz/chromium")).default.executablePath(),
  });
  try {
    const p = await b.newPage({ serviceWorkers: "block" });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.stack));
    const serve = (r) => {
      const u = new URL(r.request().url()),
        path = "." + u.pathname;
      if (u.host !== "localhost" || !fs.existsSync(path)) return r.abort();
      if (path === "./script.js")
        return r.fulfill({
          contentType: "application/javascript",
          body: fs.readFileSync(path, "utf8").replace("bootstrapApp();", ""),
        });
      return r.fulfill({ path });
    };
    await p.route("**/*", serve);
    await p.addInitScript(() => {
      window.calls = [];
      window.supabase = {
        createClient: () => ({
          auth: {
            signInWithPassword: async () => ({
              data: {
                user: {
                  id: "employee",
                  email: "worker@example.org",
                  app_metadata: { company_code: "VALOR", role: "Custom" },
                },
              },
            }),
          },
          rpc: async () => ({ data: { code: "VALOR", name: "Demo", workspace_id: "demo" } }),
          functions: {
            invoke: async (name, { body }) => {
              const { action, ownerPassword, ...rest } = body;
              calls.push({ action, ...rest });
              if (action === "roles_list")
                return {
                  data: {
                    ok: true,
                    result: {
                      roles: window.roles || [],
                      assigned: {},
                      jobs: [{ area: "rebarInstall", name: "Demo Job", job: "A" }],
                    },
                  },
                };
              if (action === "custom_read")
                return {
                  data: {
                    ok: true,
                    result: {
                      title: "General Foreman",
                      spanish: "Capataz general",
                      rights: ["jobs.view"],
                      jobs: [{ area: "rebarInstall", job: "A", name: "Demo Job" }],
                      records: [],
                      inspections: [],
                      audits: [],
                    },
                  },
                };
              if (ownerPassword !== "synthetic") return { error: Error() };
              if (action === "role_save") window.roles = [{ ...rest, id: "x", revision: 1 }];
              return { data: { ok: true } };
            },
          },
        }),
      };
    });
    await p.goto("http://localhost/index.html");
    await p.evaluate(() => {
      workspaceReady = true;
      Object.assign(state, {
        auth: { uid: "owner", isOwner: true, platformOwner: true, companyCode: "VALOR", role: "Admin" },
        companyCode: "VALOR",
        companyVerified: true,
        selectedRole: "Admin",
        showIntro: false,
        selectedPillar: "",
        selectedArea: "",
        activeTab: "training",
      });
      ownerAdminLoaded = true;
      ownerAdminData = {
        companies: [{ name: "Demo", code: "VALOR" }],
        users: [
          { id: "owner", email: "owner@example.org", protected: true, company_code: "VALOR", role: "Admin" },
          {
            id: "employee",
            email: "worker@example.org",
            display_name: "Worker",
            company_code: "VALOR",
            role: "Custom",
          },
        ],
      };
      loadOwnerAdmin = async () => {};
      render();
    });
    await p.click("#hubOwnerConsole");
    await p.click("#roleManager summary");
    await p.selectOption("#roleCompany", "VALOR");
    await p.waitForSelector("#generalTemplate");
    assert.equal(await p.locator("#roleForm input:checked").count(), 0);
    await p.click("#generalTemplate");
    assert.equal(await p.locator("#roleForm input:checked").count(), 5);
    await p.check("#roleForm [name=job]");
    await p.click("#roleForm button.primary-action");
    await p.waitForSelector("dialog");
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog", { state: "detached" });
    assert.equal(await p.evaluate(() => calls.length), 1);
    async function verify() {
      await p.fill("dialog input", "synthetic");
      await p.click("dialog button[value=ok]");
      await p.waitForSelector("dialog", { state: "detached" });
    }
    await p.click("#roleForm button.primary-action");
    await verify();
    await p.selectOption("#roleCompany", "");
    await p.selectOption("#roleCompany", "VALOR");
    await p.selectOption("#rolePick", "x");
    assert.equal(await p.locator("#accessTarget option").count(), 2);
    await p.selectOption("#accessTarget", "0");
    await p.click("#assignRole");
    await verify();
    assert.equal(await p.evaluate(() => calls.find((c) => c.action === "role_assign").userId), "employee");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => {
      state.auth = null;
      workspaceReady = false;
      renderLogin();
    });
    await p.fill("#loginEmail", "worker@example.org");
    await p.fill("#loginPassword", "synthetic");
    await p.click("#loginButton");
    await p.waitForSelector("#customWork h2");
    assert.match(await p.innerText("#customWork"), /Demo Job/);
    assert.equal(await p.locator("#ownerConsoleLogout,.nav-tab,#customWork form").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "Owner console, cancel, reauthentication, scoped template, assignment and mobile workspace passed",
    );
  } finally {
    await b.close();
  }
})();
