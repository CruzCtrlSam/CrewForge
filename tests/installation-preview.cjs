const fs = require("fs"),
  assert = require("assert/strict");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: await (await import("@sparticuz/chromium")).default.executablePath(),
  });
  const fx = await require("./installation-db.cjs")();
  try {
    const p = await b.newPage({ serviceWorkers: "block" });
    await fx.attach(p, 0);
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
    await p.goto("http://localhost/index.html");
    await p.setViewportSize({ width: 1600, height: 950 });
    p.on("dialog", (d) => d.accept());
    await p.evaluate(() => {
      workspaceReady = true;
      Object.assign(state, {
        companyCode: "DEMO",
        companyVerified: true,
        selectedRole: "Foreman",
        selectedArea: "rebarInstall",
        showIntro: false,
        selectedPillar: "safety",
        activeTab: "timesheet",
        people: [{ name: "Demo Lead", area: "rebarInstall", role: "Foreman" }],
        jobs: ["jobA", "jobB"].map((id) => ({
          area: "rebarInstall",
          id,
          name: id,
          number: "101",
          status: "Active",
        })),
      });
      state.auth = {
        role: "Foreman",
        uid: "00000000-0000-4000-8000-000000000001",
        area: "rebarInstall",
        jobIds: ["jobA"],
        name: "Demo Lead",
        companyCode: "DEMO",
      };
      renderShell();
    });
    await p.locator('[data-field-route="fieldHome"]').last().click();
    await p.locator('[data-field-route="fieldJha"]').click();
    await p.waitForSelector("#ifScope");
    const select = (k, v) => p.locator('[name="' + k + '"]').selectOption(v);
    const fill = (k, v) => p.locator('[name="' + k + '"]').fill(v);
    const press = () => p.locator("#ifReport button.primary-action").click();
    assert.equal(await p.locator("#ifScope [name=job] option").count(), 2);
    await p.selectOption("#ifLang", "es");
    await select("job", "jobA");
    assert.equal(await p.locator("#ifScope [name=shift]").count(), 0);
    assert.equal(await p.inputValue("#ifScope [name=kind]"), "Daily JHA");
    await p.click("#ifScope button");
    await p.waitForSelector("#ifReport");
    await p.evaluate(() =>
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: { getCurrentPosition: (_, fail) => fail() },
      }),
    );
    await p.click("#ifGps");
    assert.match(await p.innerText("#ifGpsStatus"), /ubicación/);
    await p.evaluate(() =>
      Object.defineProperty(navigator, "geolocation", {
        value: {
          getCurrentPosition: (done) => done({ coords: { latitude: 32, longitude: -97, accuracy: 7 } }),
        },
      }),
    );
    await p.click("#ifGps");
    assert.equal(await p.inputValue("[name=gps]"), "32.000000, -97.000000");
    await select("Q4", "N/A");
    await select("description", "Carry, tie & place rebar");
    assert.equal(await p.locator("#pad-crew1Out").count(), 0);
    assert.equal(await p.locator("#ifReport input[type=text]:visible:not([readonly])").count(), 0);
    assert.equal(await p.inputValue("[name=address]"), "");
    assert.equal(await p.innerText("#ifReport button.primary-action"), "Enviar");
    await p.screenshot({ path: "/tmp/field-full.png" });
    assert.equal(await p.locator("[name^=Q]").count(), 22);
    await p.locator("#ifReport summary").filter({ hasText: "Acarreo" }).click();
    assert.deepEqual(await p.locator('[name="steel.pinch"] option[data-es]').allTextContents(), [
      "Sí hay",
      "No hay",
    ]);
    await select("steel.pinch", "Present");
    assert.equal(await p.inputValue('[name="steel.pinch.hands"]'), "");
    await p.locator('[name="steel.pinch"]').evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.screenshot({ path: "/tmp/hazard.png" });
    await select("steel.pinch.hands", "In place");
    await select("steel.pinch.ppe", "Not in place");
    await select("steel.pinch.plan", "Stop work until missing controls are in place");
    async function complete() {
      await p.evaluate(() => {
        const form = document.querySelector("#ifReport");
        for (let i = 0; i < 3; i++) {
          for (const el of form.querySelectorAll("input:required,select:required")) {
            if (el.type === "checkbox") {
              el.checked = true;
              continue;
            }
            if (el.value || el.disabled || el.readOnly) continue;
            el.value =
              el.tagName === "SELECT"
                ? el.options[1].value
                : el.type === "date"
                  ? "2026-12-01"
                  : el.type === "time"
                    ? "10:30"
                    : "Sample";
          }
          form.dispatchEvent(new Event("input"));
        }
      });
    }
    async function sign(key) {
      const pad = p.locator("#pad-" + key);
      await pad.scrollIntoViewIfNeeded();
      const { x, y } = await pad.boundingBox();
      await p.mouse.move(x + 10, y + 15);
      await p.mouse.down();
      await p.mouse.move(x + 70, y + 50, { steps: 5 });
      await p.mouse.up();
    }
    await complete();
    await select("crew1", "Demo Lead");
    await fill("date0", "2026-12-22");
    await sign("sign0");
    await press();
    const history = p.locator("[data-print-index]");
    console.log(await p.locator("#installField output").innerText());
    await history.first().waitFor();
    async function printReport(i) {
      const next = p.waitForEvent("popup");
      await history.nth(i).click();
      const win = await next;
      await win.waitForSelector("table");
      const text = await win.locator("body").innerText();
      await win.pdf({
        path: "/tmp/" + (text.includes("General Safety Inspection") ? "audit" : "jha") + i + ".pdf",
        margin: { top: "0.4in", bottom: "0.4in", left: "0.4in", right: "0.4in" },
      });
      await win.close();
      return text;
    }
    const original = await printReport(0);
    assert.match(original, /Carry, tie/);
    assert.match(original, /Stop work until/);
    assert.doesNotMatch(original, /Detener el trabajo/);
    await p.click("#ifNew");
    assert.equal(await p.locator("#pad-sign0").getAttribute("data-has-ink"), null);
    assert.equal(await p.inputValue('[name="steel.pinch.hands"]'), "");
    await p.locator("#ifReport summary").filter({ hasText: "Acarreo" }).click();
    await select("steel.pinch.ppe", "In place");
    await select("reason", "Correction");
    await select("steel.pinch.plan", "Listed controls cover this hazard");
    await p.click("#ifGps");
    await complete();
    await select("crew1", "Demo Lead");
    await fill("date0", "2026-12-22");
    await sign("sign0");
    await press();
    await history.nth(1).waitFor();
    assert.equal(await printReport(0), original);
    assert.match(await printReport(1), /Listed controls cover/);
    await p.click("#ifBack");
    await select("job", "jobA");
    await fill("day", "2027-04-03");
    assert.equal(await p.inputValue("#ifScope [name=kind]"), "Daily JHA");
    await p.click("#ifScope button");
    await p.waitForSelector("#ifReport");
    assert.equal(await history.count(), 0);
    await p.locator('[data-field-route="fieldHome"]').last().click();
    await p.locator('[data-field-route="fieldSafetyAudit"]').click();
    await select("job", "jobA");
    assert.equal(await p.locator("#ifScope [name=shift]").count(), 0);
    assert.equal(await p.inputValue("#ifScope [name=kind]"), "General Safety Inspection");
    await p.click("#ifScope button");
    await p.waitForSelector("#ifReport");
    assert.equal(await p.locator("[data-audit]").count(), 32);
    await p.selectOption("#ifLang", "es");
    await complete();
    await select("S.170", "Needs Improvement");
    await sign("inspectorSign");
    await press();
    assert.equal(await history.count(), 0);
    await fill("S.170.finding", "Falta refugio");
    await fill("S.170.findingEN", "Missing shelter");
    await press();
    assert.equal(await history.count(), 0);
    await fill("S.170.action", "Se instaló refugio");
    await fill("S.170.actionEN", "Shelter installed");
    await press();
    assert.equal(await history.count(), 0);
    await fill("reviewer", "Demo reviewer");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator('[name="S.170"]').evaluate((e) => e.closest(".ifRow").scrollIntoView());
    await p.waitForFunction(
      () =>
        document.querySelector("#navigationCloseButton").getBoundingClientRect().right <= 0 ||
        !document.querySelector("#navigationCloseButton").offsetWidth,
    );
    assert.deepEqual(errors, []);
    await p.screenshot({ path: "/tmp/audit-phone.png" });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await press();
    await history.first().waitFor();
    const audit = await printReport(0);
    assert.match(audit, /Number of Findings: 1 · Number of Actions: 1/);
    assert.match(audit, /Shelter installed/);
    assert.match(audit, /S.482/);
    const [first, second, auditReq] = fx.captures.filter((x) => x.op === "submit");
    const scope = first.scope;
    assert.deepEqual(
      await fx.run(3, { op: "history", scope: { ...scope, uid: fx.ids[3], company: "SECOND" } }),
      [],
    );
    await assert.rejects(fx.run(0, first), /Refresh/);
    await assert.rejects(fx.run(1, first), /Refresh|denied/);
    const repeat = { ...first, scope: { ...scope, shift: "Night" } };
    await assert.rejects(fx.run(0, { ...repeat, payload: { ...repeat.payload, ink: [] } }), /Crew leader/);
    await assert.rejects(
      fx.run(0, {
        ...repeat,
        payload: { ...repeat.payload, raw: { ...first.payload.raw, "steel.pinch.ppe": "" } },
      }),
      /Missing/,
    );
    await assert.rejects(
      fx.run(0, {
        ...auditReq,
        scope: { ...auditReq.scope, shift: "Night" },
        payload: { ...auditReq.payload, raw: { ...auditReq.payload.raw, "S.170.action": "" } },
      }),
      /Finding/,
    );
    const review = {
      op: "review",
      scope,
      expected: 2,
      confirmed: true,
      decision: "Approved",
      notes: "Reviewed",
      requirements: "Example",
    };
    await assert.rejects(fx.run(0, review), /denied/);
    await assert.rejects(fx.run(1, { ...review, expected: 1 }), /Refresh/);
    await assert.rejects(
      fx.run(0, { ...repeat, payload: { ...repeat.payload, raw: { ...repeat.payload.raw, gps: "999, 0" } } }),
      /Missing address/,
    );
    await fx.run(0, repeat);
    await assert.rejects(fx.run(0, { scope, op: "rotate" }), /denied/);
    const key = await fx.run(1, { scope, op: "rotate" });
    const summary = await fx.view(key);
    assert.equal(summary.length, 2);
    assert.doesNotMatch(JSON.stringify(summary), /PRIVATE|Demo Lead|base64|32.000000|signature/i);
    assert.match(JSON.stringify(summary), /Required PPE/);
    const newKey = await fx.run(1, { scope, op: "rotate" });
    assert.deepEqual(await fx.view(key), []);
    await fx.run(1, { scope, op: "revoke" });
    assert.deepEqual(await fx.view(newKey), []);
    await assert.rejects(fx.run(1, { ...review, scope: repeat.scope, expected: 1 }), /controls/);
    await fx.run(1, { ...review, scope: repeat.scope, expected: 1, decision: "Returned" });
    const safety = await b.newPage({ serviceWorkers: "block", viewport: { width: 1600, height: 1000 } });
    await fx.attach(safety, 1);
    safety.on("pageerror", (e) => errors.push(e.stack));
    safety.on("dialog", (d) => d.accept());
    safety.setDefaultTimeout(5000);
    await safety.route("**/*", serve);
    await safety.goto("http://localhost/index.html");
    await safety.evaluate(
      ({ jobs, uid }) => {
        workspaceReady = true;
        Object.assign(state, {
          companyCode: "DEMO",
          companyVerified: true,
          selectedRole: "Safety",
          selectedArea: "rebarInstall",
          showIntro: false,
          selectedPillar: "safety",
          activeTab: "installationField",
          people: [],
          jobs,
        });
        state.auth = { role: "Safety", uid, name: "Demo Safety", companyCode: "DEMO" };
        renderShell();
      },
      { jobs: await p.evaluate(() => state.jobs), uid: fx.ids[1] },
    );
    await safety.selectOption("[name=job]", scope.job);
    await safety.fill("[name=day]", scope.day);
    assert.equal(scope.shift, "Day");
    await safety.selectOption("[name=kind]", scope.kind);
    await safety.click("#ifScope button");
    await safety.click("#ifBody details summary");
    await safety.click("#ifBody form button");
    await safety.waitForSelector('#ifBody [role=status]:has-text("Saved")');
    await safety.click("[data-rotate]");
    const link = safety.locator("[data-code] a[target]");
    await link.waitFor();
    const url = await link.getAttribute("href");
    assert.match(url, /jha\/#/);
    const visitor = await b.newPage({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
    visitor.on("pageerror", (e) => errors.push(e.message));
    await visitor.route("**/*", async (r) => {
      if (r.request().url().endsWith("/rest/v1/rpc/jha_public_v1"))
        return r.fulfill({
          headers: { "access-control-allow-origin": "*" },
          json: await fx.view(r.request().postDataJSON().link),
        });
      if (r.request().url().includes("localhost/jha/"))
        return r.fulfill({ path: "jha/index.html", contentType: "text/html" });
      return r.abort();
    });
    await visitor.goto(url);
    visitor.setDefaultTimeout(5000);
    await visitor.waitForSelector("article");
    const downloading = visitor.waitForEvent("download");
    await visitor.locator("article button").first().click();
    const saved = fs.readFileSync(await (await downloading).path(), "utf8");
    assert.match(saved, /Required PPE/);
    assert.doesNotMatch(saved, /PRIVATE|Demo Lead|base64|32.000000|signature|<script/i);
    await safety.click("[data-revoke]");
    await link.waitFor({ state: "detached" });
    await visitor.reload();
    await visitor.waitForSelector("main:has-text('No records')");
    await visitor.close();
    await safety.click("[data-author]");
    await safety.waitForSelector("#ifDecision");
    await safety.fill("[name=requirements]", "Demo site · placement plan reviewed");
    await safety.fill("[name=notes]", "Crew leader signed. Hand controls rechecked.");
    await safety.selectOption("[name=decision]", "Approved");
    await safety.check("[name=confirmed]");
    await safety.locator("#ifDecision summary").scrollIntoViewIfNeeded();
    await safety.screenshot({ path: "/tmp/safety-read.png" });
    await safety.click("#ifDecision summary");
    await safety.locator("#ifDecision button").scrollIntoViewIfNeeded();
    await safety.screenshot({ path: "/tmp/safety-review.png" });
    await safety.click("#ifDecision button");
    await safety.getByText("Approved by Safety", { exact: true }).waitFor();
    const preview = safety.waitForEvent("popup");
    await safety.locator("[data-print-index]").nth(1).click();
    const signed = await preview;
    await signed.waitForSelector("table");
    assert.match(await signed.locator("body").innerText(), /Safety review · Approved/);
    await signed.pdf({
      path: "/tmp/approved.pdf",
      margin: { top: "0.4in", bottom: "0.4in", left: "0.4in", right: "0.4in" },
    });
    await signed.close();
    await assert.rejects(fx.run(1, review), /duplicate key/);
    const approved = await fx.run(0, { op: "history", scope });
    assert.equal(approved[0].decision, null);
    assert.equal(approved[1].decision, "Approved");
    assert.equal(approved[1].signatures.sign0, true);
    assert.equal(approved[1].ink.length, 1);
    await fx.run(0, { ...second, expected: 2 });
    const revised = await fx.run(0, { op: "history", scope });
    await fx.run(1, { ...review, scope: auditReq.scope, expected: 1, decision: "Returned" });
    const checkedAudit = await fx.run(0, { op: "history", scope: auditReq.scope });
    assert.equal(checkedAudit[0].decision, "Returned");
    assert.equal(checkedAudit[0].raw["S.170.finding"], "Falta refugio");
    assert.equal(checkedAudit[0].raw["S.170.findingEN"], "Missing shelter");
    await fx.restart();
    assert.deepEqual(await fx.run(0, { op: "history", scope }), revised);
    assert.deepEqual(revised.slice(0, 2), approved);
    assert.equal(revised[2].decision, null);
    assert.deepEqual(errors, []);
    await safety.close();
    assert.equal(
      await p.evaluate(() => {
        const old = state.auth;
        for (const patch of [{ companyCode: "OTHER" }, { role: "Management" }, { area: "skids" }]) {
          state.auth = { ...old, ...patch };
          if (
            InstallationField.allowed(state) ||
            availableTabs().some(([key]) => key === "installationField")
          )
            return false;
        }
        state.auth = old;
        return true;
      }),
      true,
    );
    console.log("Installation entry, JHA, revisions, audit, print and isolation passed");
  } finally {
    await fx.close();
    await b.close();
  }
})();
