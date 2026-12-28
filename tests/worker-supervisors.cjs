// Run from the repo root with Playwright installed and CHROMIUM set if needed.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const calls = [], errors = [];
    let held, failure = false;
    page.setDefaultTimeout(4500);
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.host === "localhost") {
        const path = "." + url.pathname.replace(/\/$/, "/index.html");
        return fs.existsSync(path) ? route.fulfill({ path }) : route.abort();
      }
      if (url.pathname.endsWith("/resolve_worker_reporting_company")) {
        const code = route.request().postDataJSON().p_name === "Example" ? "EX" : "VALOR";
        return route.fulfill({ json: { code, name: code } });
      }
      if (url.pathname.endsWith("/list_toolbox_foremen")) {
        const { p_company, p_area } = route.request().postDataJSON();
        calls.push([p_company, p_area]);
        if (p_area === "rebarInstall" && !held) return new Promise(resolve => {
          held = async () => { await route.fulfill({ json: [{ name: "Late Installation" }] }); resolve(); };
        });
        if (failure) return route.fulfill({ status: 503, json: {} });
        return route.fulfill({ json: p_area === "skids" ? [] : [{ name: p_company + " " + p_area }] });
      }
      errors.push(url.pathname);
      return route.abort();
    });
    const chooseCompany = async name => {
      await page.fill("[name=company]", name);
      await page.click("#worker-company button");
      await page.locator("#worker-options").waitFor();
    };
    const option = name => page.locator("[name=foreman] option").filter({ hasText: name });
    await page.goto("http://localhost/report/");
    await chooseCompany("Valor");
    await page.click('[data-kind="accident"]');
    assert(await page.locator("[name=foreman]").isDisabled());
    await page.selectOption("[name=area]", "rebarInstall");
    await page.waitForFunction(() => document.querySelector("[name=foreman]").disabled);
    await page.selectOption("[name=area]", "rebarFab");
    await option("VALOR rebarFab").waitFor({ state: "attached" });
    const late = page.waitForResponse(response => response.url().endsWith("/list_toolbox_foremen") &&
      response.request().postDataJSON().p_area === "rebarInstall");
    await held();
    await (await late).finished();
    assert.equal(await option("Late Installation").count(), 0);
    await page.selectOption("[name=foreman]", "VALOR rebarFab");
    await page.selectOption("[name=area]", "solarPiles");
    assert.equal(await page.inputValue("[name=foreman]"), "");
    assert.equal(await option("VALOR rebarFab").count(), 0);
    await option("VALOR solarPiles").waitFor({ state: "attached" });
    await page.selectOption("[name=area]", "skids");
    await page.getByText(/No hay supervisores/).waitFor();
    await page.selectOption("[name=foreman]", "__other__");
    await page.fill("[name=foremanOther]", "Synthetic Supervisor");
    failure = true;
    await page.selectOption("[name=area]", "rebarInstall");
    await page.locator("#worker-supervisor-retry").waitFor();
    assert.equal(await page.inputValue("[name=foremanOther]"), "");
    await page.selectOption("[name=foreman]", "__other__");
    assert.equal(await page.inputValue("[name=foremanOther]"), "");
    failure = false;
    await page.click("#worker-supervisor-retry");
    await option("VALOR rebarInstall").waitFor({ state: "attached" });
    await page.click("#worker-change-company");
    await chooseCompany("Example");
    await page.click('[data-kind="near-miss"]');
    await page.selectOption("[name=area]", "rebarFab");
    await option("EX rebarFab").waitFor({ state: "attached" });
    assert.equal(await option("VALOR").count(), 0);
    const before = calls.length;
    await page.click('[data-kind="inspection"]');
    for (const kind of ["shop-inspection", "machine-inspection", "field-audit"]) {
      if (kind !== "shop-inspection") await page.click('[data-kind="inspection"]');
      await page.click(`[data-inspection-kind="${kind}"]`);
      assert.equal(await page.locator("[name=foreman]").count(), 0);
    }
    assert.equal(calls.length, before);
    assert.deepEqual(errors, []);
    assert.deepEqual(calls, [
      ["VALOR", "rebarInstall"], ["VALOR", "rebarFab"], ["VALOR", "solarPiles"], ["VALOR", "skids"],
      ["VALOR", "rebarInstall"], ["VALOR", "rebarInstall"], ["EX", "rebarFab"]
    ]);
    console.log("Public worker reports: department, company, race, fallback and retry checks passed; nothing submitted.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
