// Run from repo root with Playwright and @electric-sql/pglite in NODE_PATH.
const { PGlite } = require("@electric-sql/pglite");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

async function test(db, browser) {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create schema crewforge_audit_private;
    create function auth.uid() returns uuid language sql as $$select gen_random_uuid()$$;
    create function auth.jwt() returns jsonb language sql as $$
      select jsonb_build_object('app_metadata',jsonb_build_object('company_code',current_setting('mock.company'),'role',current_setting('mock.role')))$$;`);
  for (const suffix of ["_valor_near_miss.sql", "_worker_safety_intake.sql", "_report_photos.sql"]) {
    const dir = "supabase/migrations/";
    await db.exec(fs.readFileSync(dir + fs.readdirSync(dir).find(name => name.endsWith(suffix)), "utf8"));
  }
  await db.exec("set role anon");
  const send = body => db.query("select public.submit_report_with_photos($1,$2,$3) as id",
    [body.p_source, JSON.stringify(body.p_payload), body.p_photos]);
  const read = async (body, slot = 1) => (await db.query("select public.read_report_photo($1,$2,$3) as photo",
    [body.p_source, body.p_payload.p_id, slot])).rows[0].photo;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  const requests = [];
  let fail = false;
  await page.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.host === "localhost") {
      const path = "." + url.pathname.replace(/\/$/, "/index.html");
      return fs.existsSync(path) ? route.fulfill({path}) : route.abort();
    }
    if (url.pathname.endsWith("/resolve_worker_reporting_company")) return route.fulfill({json:{code:"VALOR",name:"Valor"}});
    if (url.pathname.endsWith("/list_worker_reporting_foremen")) return route.fulfill({json:[]});
    if (!url.pathname.includes("/rpc/submit_")) return route.abort();
    const body = req.postDataJSON();
    requests.push(body);
    if (fail) return route.fulfill({status:503});
    const result = body.p_photos ? await send(body) : await db.query(
      "select public.submit_worker_safety_report($1,$2,$3,$4,$5) as id",
      [body.p_id,body.p_company,body.p_area,body.p_kind,JSON.stringify(body.p_report)]);
    return route.fulfill({json:result.rows[0].id});
  });
  page.on("pageerror", console.error);
  const make = async type => {
    const data = await page.evaluate(type => {
      const canvas = document.createElement("canvas");
      canvas.width = 3000;
      canvas.height = 2000;
      canvas.getContext("2d").fillRect(50,50,450,450);
      return canvas.toDataURL(type);
    }, type);
    return { name:type.split("/")[1] + ".image", mimeType:type, buffer:Buffer.from(data.split(",")[1],"base64") };
  };
  const png = await make("image/png"), jpg = await make("image/jpeg");
  const cases = [["near-miss",0],["accident",1],["shop-inspection",3],["machine-inspection",1],["field-audit",1],["valor",1]];
  for (const [kind,n] of cases) {
    const legacy = kind === "valor";
    await page.goto("http://localhost/" + (legacy ? "near-miss/" : "report/"));
    if (!legacy) {
      const inspection = n > 0 && kind !== "accident";
      await page.click('[data-kind="' + (inspection ? "inspection" : kind) + '"]');
      if (inspection) await page.click('[data-inspection-kind="' + kind + '"]');
    }
    const form = page.locator(legacy ? "#report" : "#worker-form");
    await form.evaluate(form => {
      for (const el of form.elements) {
        if (el.disabled || !el.required) continue;
        if (el.tagName === "SELECT") {
          el.selectedIndex = el.options[0].value ? 0 : 1;
          el.dispatchEvent(new Event("change"));
        } else if (el.type === "radio") el.checked = true;
        else el.value = el.type === "date" ? "2024-02-03" : "Sample test";
      }
      if (!form.checkValidity()) throw Error(form.querySelector(":invalid").outerHTML);
    });
    const input = form.locator("input[type=file]");
    if (n === 3) {
      await input.setInputFiles({name:"invalid.jpg",mimeType:"image/jpeg",buffer:Buffer.from("invalid")});
      await form.getByText(/Photos not added/).waitFor();
      assert.equal(await form.locator("fieldset img").count(),0);
    }
    if (n) {
      await input.setInputFiles(n === 3 ? [png,jpg,png] : [jpg]);
      await form.locator("fieldset img").nth(n-1).waitFor();
    }
    if (n === 3) {
      await input.setInputFiles(jpg);
      await form.getByText(/Limit 3/).waitFor();
      assert.equal(await form.locator("fieldset img").count(),3);
      await form.getByText(/Remove \/ Quitar/).last().click();
      assert.equal(await form.locator("fieldset img").count(),2);
      await input.setInputFiles(png);
      await form.locator("fieldset img").nth(2).waitFor();
      fail = true;
      await form.locator("button[type=submit]").click();
      await page.getByText(/Submission not confirmed/).waitFor();
      fail = false;
    }
    await form.locator("button[type=submit]").click();
    await page.getByText(/Received by Safety/).waitFor();
    assert.equal(requests.at(-1).p_photos?.length || 0,n);
    console.log(kind,n,"OK");
  }
  const three = requests.find(body => body.p_photos?.length === 3);
  const legacy = requests.at(-1);
  await send(three);
  await assert.rejects(read(three), /permission denied/);
  await assert.rejects(db.query("select * from crewforge_intake.report_photos"), /permission denied/);
  await assert.rejects(send({...three,p_photos:[three.p_photos[0]]}), /conflict/);
  await assert.rejects(send({...three,p_payload:requests[0]}), /conflict/);
  const fresh = {...three,p_payload:{...three.p_payload,p_id:crypto.randomUUID()}};
  await assert.rejects(send({...fresh,p_photos:[...three.p_photos,three.p_photos[0]]}), /Invalid photo/);
  await assert.rejects(send({...fresh,p_photos:["AAAA"]}), /Expected JPEG/);
  await assert.rejects(send({...fresh,p_photos:["A".repeat(11184816)]}), /Invalid photo size/);
  await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int n from public.worker_safety_inbox")).rows[0].n,5);
  await db.exec("set role authenticated; set mock.company='OTHER'; set mock.role='Safety'");
  assert.equal(await read(three),null);
  await assert.rejects(read(legacy), /Safety access/);
  await db.exec("set mock.company='VALOR'; set mock.role='Worker'");
  await assert.rejects(read(three), /Safety access/);
  await db.exec("set mock.role='Admin'");
  assert.equal(await read(legacy),"data:image/jpeg;base64,"+jpg.buffer.toString("base64"));
  assert.equal(await read(three,3),"data:image/png;base64,"+png.buffer.toString("base64"));
  await page.exposeFunction("loadPhoto", slot => read(three,slot));
  await page.addScriptTag({path:"worker-inbox.js"});
  await page.evaluate(id => {
    window.cloud = {rpc:async (method,args) => {
      if (method !== "read_report_photo" || args.p_id !== id || args.p_source !== "worker") throw Error();
      return {data:await window.loadPhoto(args.p_slot)};
    }};
    window.escapeHtml = value => value;
    window.t = en => en;
    document.body.innerHTML = reportPhotoControl("worker",id);
  },three.p_payload.p_id);
  await page.getByText("View evidence photos").click();
  await page.getByText("Hide photos").waitFor();
  assert.deepEqual(await page.locator("img").evaluateAll(images => images.map(image => image.naturalWidth)),[3000,3000,3000]);
  await page.getByText("Hide photos").click();
  assert.equal(await page.locator("img").count(),0);
  console.log("Reviewer controls OK");
  console.log("Limits, rollback, retry, permissions and original bytes OK");
}

(async () => {
  const db = new PGlite();
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium"});
  try { await test(db,browser); }
  finally { await browser.close(); await db.close(); }
})().catch(error => { console.error(error.message.slice(0,500),error.stack.split("\n").slice(-4)); process.exitCode=1; });
