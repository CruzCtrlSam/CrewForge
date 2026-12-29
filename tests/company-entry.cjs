// Run from the repo root with Playwright and CHROMIUM set to a browser binary.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    page.setDefaultTimeout(4000);
    const calls = [], unexpected = [];
    page.on("pageerror", error => unexpected.push(error.message));
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.host === "localhost") {
        const path = "." + url.pathname.replace(/\/$/, "/index.html");
        return fs.existsSync(path) ? route.fulfill({ path }) : route.abort();
      }
      if (url.pathname.endsWith("/resolve_worker_reporting_company")) {
        const name = request.postDataJSON().p_name;
        calls.push(name);
        const company = ["VALOR", "VALOR STEEL"].includes(name.toUpperCase())
          ? { code: "VALOR", name: "Valor Steel" }
          : name === "Example" ? { code: "EX", name: "Example" } : null;
        return route.fulfill({ contentType: "application/json", body: JSON.stringify(company) });
      }
      if (url.pathname.endsWith("/list_worker_reporting_foremen")) return route.fulfill({ json: [] });
      unexpected.push(url.pathname);
      return route.abort();
    });
    for (const path of ["report/", "worker-report/", "worker-report/?company=VALOR", "worker-report/?company=Other&kind=near-miss", "near-miss/?company=VALOR&shop=skids"]) {
      const legacy = path.startsWith("near-miss/");
      const before = calls.length;
      await page.goto("http://localhost/" + path);
      const input = page.locator("[name=company]");
      await input.waitFor();
      assert.equal(await input.inputValue(), "");
      assert.equal(calls.length, before);
      const report = page.locator(legacy ? "#report" : "#worker-options");
      assert(await report.isHidden());
      const next = page.locator(legacy ? "#company-check button" : "#worker-company button");
      for (const value of ["", "   ", "Wrong"]) {
        await input.fill(value);
        await next.click();
        if (value === "Wrong") await page.getByText(/Verifique el nombre/).waitFor();
        assert(await report.isHidden());
      }
      assert.deepEqual(calls.slice(before), ["Wrong"]);
      if (legacy) {
        await input.fill("Example");
        await next.click();
        await page.waitForFunction(() => !document.querySelector("[name=company]").readOnly);
        assert(await report.isHidden());
      }
      await input.fill("  vaLoR  ");
      await next.click();
      await report.waitFor();
      assert.equal(calls.at(-1), "vaLoR");
      if (legacy) {
        assert.equal(await page.inputValue("[name=shop]"), "skids");
      } else {
        await page.click('[data-kind="near-miss"]');
        await page.locator("#worker-form [name=reporter]").waitFor();
        await page.click('[data-kind="inspection"]');
        await page.click('[data-inspection-kind="shop-inspection"]');
        await page.locator("[name=equipment]").waitFor();
        await page.click('[data-kind="inspection"]');
        await page.click('[data-inspection-kind="machine-inspection"]');
        await page.selectOption('[name=area]',"rebarFab");
        await page.selectOption('[name=template]',"bending-machine");
        assert.match(await page.innerText('[name=shift]'),/Día/);
        const answer=page.locator("[data-check]").first();
        await answer.selectOption({label:"0 – Unsafe / Inseguro"});
        assert.equal(await answer.inputValue(),"0");
        for (const name of ["Valor Steel", "Example"]) {
          page.once("dialog",dialog=>dialog.accept());
          await page.click("#worker-change-company");
          assert.equal(await input.inputValue(), "");
          await input.fill(name);
          await next.click();
          await report.waitFor();
          assert.equal(await page.innerText("#worker-company-name"), name);
        }
      }
      console.log(path, "OK");
    }
    await page.goto("http://localhost/toolbox/");
    await page.fill("#toolbox-company [name=company]","Valor");
    await page.click("#toolbox-company button");
    await page.click(".topic-toggle");
    await page.fill(".topic-search","montacargas");
    await page.locator(".topic-option").first().click();
    assert.match(await page.innerText(".topic-chip"),/Forklifts.*Montacargas/);
    assert.equal(await page.evaluate(()=>topics.values[0]),"Forklifts and Powered Industrial Vehicles");
    assert.deepEqual(unexpected, []);
  } finally { await browser.close(); }
})();
