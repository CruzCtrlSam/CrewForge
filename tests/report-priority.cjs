const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: "block" });
      page.setDefaultTimeout(3500);
      const errors = [], sent = [];
      page.on("pageerror", err => errors.push(err.message));
      await page.route("**/*", route => {
        const req = route.request(), url = new URL(req.url());
        if (url.host === "localhost") {
          const path = "." + url.pathname.replace(/\/$/, "/index.html");
          return fs.existsSync(path) ? route.fulfill({ path }) : route.abort();
        }
        if (url.pathname.endsWith("/resolve_worker_reporting_company"))
          return route.fulfill({ json: { code: "VALOR", name: "Valor Steel" } });
        if (url.pathname.endsWith("/list_worker_reporting_foremen")) return route.fulfill({ json: [] });
        if (url.pathname.endsWith("/submit_valor_near_miss"))
          return route.fulfill({status:404,json:{code:"PGRST202"}});
        if (url.pathname.endsWith("/submit_worker_safety_report")) {
          sent.push(req.postDataJSON());
          return route.fulfill({ json: sent.at(-1).p_id });
        }
        errors.push(url.pathname);
        return route.abort();
      });
      for (const kind of ["accident", "near-miss", "legacy", "machine"]) {
        const legacy = kind === "legacy";
        await page.goto("http://localhost/" + (legacy ? "near-miss/" : "worker-report/"));
        await page.fill("[name=company]", "Valor");
        await page.click(legacy ? "#company-check button" : "#worker-company button");
        const text = "No hubo lesiones. Tal vez falló el freno.";
        if (kind === "machine") {
          await page.click('[data-kind="inspection"]');
          await page.click('[data-inspection-kind="machine-inspection"]');
          await page.fill("[name=reporter]", "Test Worker");
          await page.selectOption("[name=area]", "solarPiles");
          await page.selectOption("[name=location]", {index:1});
          await page.fill("[name=date]", "2026-01-01");
          await page.fill("[name=equipment]", "TEST");
          await page.selectOption("[name=shift]", {index:1});
          await page.selectOption("[name=template]", "forklift");
          for (const check of await page.locator("[data-check]").all()) await check.selectOption("2");
          await page.fill("[name=followUp]",text);
          await page.click("#worker-form button[type=submit]");
          await page.locator("#worker-form").waitFor({state:"hidden"});
          assert.equal(sent.at(-1).p_report.followUp,text);
          assert.equal(sent.at(-1).p_report.inspectionType,"machine-equipment");
          continue;
        }
        if (!legacy) await page.click('[data-kind="' + kind + '"]');
        await page.selectOption("[name=potential]", "Critical");
        const message = page.locator(".risk-message");
        assert.match(await message.innerText(), /Critical/);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (legacy) {
          for (const [key,value] of Object.entries({name:"Test Worker",date:"2026-01-01",location:"Site A",narrative:text,outcome:"Una caída"}))
            await page.fill("[name="+key+"]",value);
          for (const key of ["shop","shift","hazard","injury"]) await page.selectOption("[name="+key+"]",{index:1});
          await page.click("#report button[type=submit]");
          await page.locator("#report").waitFor({state:"hidden"});
          assert.equal(sent.at(-1).p_report.outcome,"Una caída");
          assert.equal(sent.at(-1).p_report.followUp,text);
          assert.equal(sent.at(-1).p_company,"VALOR");
          continue;
        }
        await page.fill("[name=followUp]",text);
        await page.selectOption("[name=potential]", "");
        await page.fill("[name=reporter]", "Test Worker");
        await page.selectOption("[name=area]", {index:1});
        await page.selectOption("[name=location]", {index:1});
        await page.fill("[name=date]", "2026-01-01");
        await page.selectOption("[name=incidentType]", kind === "accident" ? "Slip / trip / fall" : "Forklift / equipment");
        if (kind === "accident") await page.selectOption("[name=impact]", "Lost time / serious");
        await page.check("input[value=Medium]");
        assert.match(await message.innerText(), /High \/ Alta/);
        if (kind === "near-miss") {
          await page.check("input[value=Critical]");
          assert.equal(await message.innerText(), "");
        }
        await page.click("#worker-form button[type=submit]");
        await page.locator("#worker-form").waitFor({state:"hidden"});
        assert.equal(sent.at(-1).p_report.priority, kind === "accident" ? "Medium" : "Critical");
        assert.equal(sent.at(-1).p_kind, kind);
        assert.equal(sent.at(-1).p_report.followUp,text);
      }
      assert.deepEqual(errors, []);
      console.log(width, "OK");
    }
  } finally { await browser.close(); }
})();
