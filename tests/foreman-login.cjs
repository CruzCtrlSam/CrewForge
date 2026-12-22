const fs = require("fs"),
  assert = require("assert/strict");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: await (await import("@sparticuz/chromium")).default.executablePath(),
  });
  try {
    const p = await b.newPage({ serviceWorkers: "block" });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => console.log(e.message));
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url()),
        path = "." + u.pathname;
      if (u.host !== "localhost" || !fs.existsSync(path)) return r.abort();
      if (path === "./script.js")
        return r.fulfill({
          contentType: "application/javascript",
          body: fs.readFileSync(path, "utf8").replace("bootstrapApp();", ""),
        });
      return r.fulfill({ path });
    });
    await p.addInitScript(() => {
      window.supabase = {
        createClient: () => ({
          auth: {
            signInWithPassword: async () => ({
              data: {
                user: {
                  id: "demo",
                  email: "demo@example.com",
                  app_metadata: {
                    display_name: "Demo Lead",
                    company_code: "VALOR",
                    role: "Foreman",
                    area: window.assignment,
                    job_ids: ["A"],
                  },
                },
              },
            }),
          },
          rpc: async () => ({ data: { code: "VALOR", name: "Demo", workspace_id: "demo" } }),
        }),
      };
    });
    await p.goto("http://localhost/index.html");
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    for (const [assignment, width] of [
      ["rebarInstall", 1440],
      ["rebarFab", 390],
      ["skids", 1440],
      ["solarPiles", 390],
      ["", 390],
    ]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate((area) => {
        window.assignment = area;
        workspaceReady = false;
        initCloud = async () => {
          state.people = [{ role: "Foreman", name: "Demo Lead", area, group: "Day Shift" }];
          state.jobs = [{ id: "A", area, name: "Sample project", status: "Active" }];
          workspaceReady = true;
          render();
        };
        state.auth = null;
        renderLogin();
      }, assignment);
      await p.fill("#loginEmail", "demo@example.com");
      await p.fill("#loginPassword", "fictional");
      await p.click("#loginButton");
      if (!assignment) {
        await p.waitForSelector(".login-card #logout");
        assert.equal(await p.locator(".shell").count(), 0);
        continue;
      }
      await p.waitForSelector(".shell");
      assert.doesNotMatch(
        await p.locator("body").innerText(),
        /department|departamento|skids|rebar fabrication|rebar installation|solar piles/i,
      );
      assert.equal(
        await p.evaluate(() => state.activeTab),
        assignment === "rebarInstall" ? "foundationProgress" : "timesheet",
      );
      assert.equal(await p.locator("#changeArea,#sidebarDepartment,#backToPillars,.area-badge").count(), 0);
      if (process.env.PREVIEW) await p.screenshot({ path: "/mnt/data/" + assignment + ".png" });
      if (width < 500) await p.click("#navigationMenuButton");
      await p.click('[data-tab="setup"]');
      assert.equal(await p.evaluate(() => state.activeTab), "setup");
      await p.evaluate(() => {
        applyRoute("areas");
        applyRoute("other/training");
      });
      assert.equal(await p.evaluate(() => state.selectedArea), assignment);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
