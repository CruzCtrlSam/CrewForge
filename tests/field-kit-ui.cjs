// Run from the repository root with Playwright installed and CHROMIUM set.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const { db, run } = await require("./exchange.cjs")();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url()),
        path = "." + (url.pathname === "/" ? "/index.html" : url.pathname);
      if (url.host !== "localhost" || !fs.existsSync(path))
        return route.abort();
      if (path === "./script.js")
        return route.fulfill({
          contentType: "application/javascript",
          body: fs.readFileSync(path, "utf8").replace("bootstrapApp();", ""),
        });
      return route.fulfill({ path });
    });
    await page.exposeFunction("exchange", async (actor, q) => run(actor, q));
    await page.addInitScript(() => {
      window.calls = [];
      window.supabase = {
        createClient: () => ({
          rpc: async (name, body) => {
            if (name === "installation_exchange_v1")
              return {
                data: await window.exchange(window.actor || 0, body.req),
              };
            if (name !== "installation_history_v1") return { data: null };
            if (body.request.op === "plan") return { data: null };
            return { data: [] };
          },
          from: (table) => {
            const query = {
              select: () => query,
              eq: () => query,
              order: () => query,
              range: async () => {
                window.calls.push([table]);
                return { data: [] };
              },
            };
            return query;
          },
        }),
      };
    });
    await page.goto("http://localhost/");
    const enter = (role, area, owner = false) =>
      page.evaluate(
        ({ role, area, owner }) => {
          workspaceReady = true;
          Object.assign(state, {
            companyCode: "VALOR",
            companyVerified: true,
            selectedRole: role,
            selectedArea: area,
            selectedPillar: role === "Admin" ? "labor" : "",
            showIntro: false,
            activeTab: "dashboard",
            auth: {
              uid: "synthetic-user",
              role,
              area,
              companyCode: "VALOR",
              jobIds: ["jobA"],
              name: "Test Lead",
              platformOwner: owner,
            },
            people: [
              {
                name: "Test Lead",
                role: "Foreman",
                area,
                group: "Test Lead Crew",
              },
            ],
            jobs: [
              {
                id: "jobA",
                name: "Assigned Job",
                number: "1",
                area: "rebarInstall",
                status: "Active",
              },
              {
                id: "other",
                name: "Unassigned Job",
                number: "2",
                area: "rebarInstall",
                status: "Active",
              },
            ],
          });
          render();
          syncHistory(true);
        },
        { role, area, owner },
      );
    await enter("Foreman", "rebarInstall");
    const route = (id) => page.locator(`[data-field-route="${id}"]`).last();

    page.setDefaultTimeout(6000);
    await route("fieldKitPage").click();
    await page.selectOption("#fkJob", "jobA");
    await page.selectOption("#fkLang", "Español");
    assert.equal(await page.locator("#fkMain article").count(), 4);
    const action = (act, key) =>
      page
        .locator(
          '#fieldKit [data-act="' +
            act +
            '"]' +
            (key ? '[data-key="' + key + '"]' : ""),
        )
        .first();
    const dl = async (button) => {
      const event = page.waitForEvent("download");
      await button.click();
      return event;
    };
    const file = await dl(action("template", "fire-es"));
    const name = file.suggestedFilename();
    assert.match(name, /Spanish.docx$/);
    const bytes = fs.readFileSync(await file.path());
    assert.deepEqual(
      bytes,
      fs.readFileSync(process.env.ORIGINALS + "/" + name),
    );
    await action("docs").click();
    await page.fill("#fkUpload input[name=category]", "Prueba");
    const human = "Revisión de obra (norte).docx";
    await page.setInputFiles("#fkUpload input[type=file]", {
      name: human,
      mimeType: "application/octet-stream",
      buffer: bytes,
    });
    await page.click("#fkUpload button");
    const received = await dl(action("read"));
    assert.equal(received.suggestedFilename(), human);
    assert.deepEqual(fs.readFileSync(await received.path()), bytes);
    await action("forms").click();
    for (const k of ["fire", "hot", "sling", "trailer"]) {
      await action("start", k).click();
      if (k === "fire") {
        await page.fill("[name=asset]", "FE-01");
        await page.locator("#fkForm [data-act=forms]").click();
        await action("start", k).click();
        assert.equal(await page.inputValue("[name=asset]"), "FE-01");
      }
      if (k === "sling")
        await page.selectOption("#fkForm [name=interval]", "D");
      for (const field of await page.locator("#fkForm input[required]").all())
        if (!(await field.inputValue()))
          await field.fill(
            (await field.getAttribute("type")) === "datetime-local"
              ? "2026-12-30T08:00"
              : "Equipo 1",
          );
      await page.evaluate(() => {
        for (const s of document.querySelectorAll("#fkChecks select")) {
          s.selectedIndex = 1;
          s.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      if (k === "fire")
        assert.equal(await page.locator("#fkChecks .fail").count(), 5);
      for (const field of await page.locator("#fkChecks input[required]").all())
        await field.fill("Se retiró del servicio");
      if (k !== "trailer") {
        const c = page.locator("#fkSign");
        await c.scrollIntoViewIfNeeded();
        const box = await c.boundingBox();
        await page.mouse.move(box.x + 10, box.y + 20);
        await page.mouse.down();
        await page.mouse.move(box.x + 90, box.y + 60, { steps: 8 });
        await page.mouse.up();
      }
      await page.click("#fkForm [type=submit]");
      await page.waitForSelector("#fkMain article");
      await action(k === "trailer" ? "month" : "report").click();
      const csv = await dl(page.locator("#fkCsv"));
      if (k === "fire")
        assert(fs.readFileSync(await csv.path(), "utf8").includes("Se retiró"));
      if (k === "trailer")
        assert.equal(
          await page.locator("#fkMain tr").nth(1).locator("td").count(),
          32,
        );
      await action("forms").click();
    }
    assert.equal(
      await page.evaluate(
        () =>
          jobFileInfo({
            mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          }).name,
      ),
      "CrewForge-document.docx",
    );
    await page.evaluate(() => {
      window.actor = 1;
    });
    await enter("Safety", "rebarInstall");
    await page.evaluate(() => {
      state.selectedPillar = "safety";
      state.activeTab = "installationField";
      render();
    });
    await page.selectOption("#fkJob", "jobA");
    await page.waitForSelector("#fkList article");
    assert.equal(await page.locator("#fkList article").count(), 4);
    await action("docs").click();
    await action("seen").click();
    await page.waitForSelector("#fkList [data-act=seen]", {
      state: "detached",
    });
    assert.deepEqual(errors, []);
    console.log(
      "Mobile Spanish forms, protected DOCX, monthly export and Safety inbox passed",
    );
  } finally {
    await browser.close();
    await db.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
