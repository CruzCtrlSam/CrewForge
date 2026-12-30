// Run from the repository root with Playwright installed and CHROMIUM set.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const url = new URL(route.request().url()), path = "." + (url.pathname === "/" ? "/index.html" : url.pathname);
      if (url.host !== "localhost" || !fs.existsSync(path)) return route.abort();
      if (path === "./script.js") return route.fulfill({ contentType:"application/javascript", body:fs.readFileSync(path,"utf8").replace("bootstrapApp();","") });
      return route.fulfill({ path });
    });
    await page.addInitScript(() => {
      window.calls = [];
      window.supabase = { createClient: () => ({
        rpc: async (name, body) => {
          window.calls.push([name,body]);
          if (name !== "installation_history_v1") return { data:null };
          if (body.request.op === "plan") return { data:null };
          return { data:[] };
        },
        from: table => {
          const query = { select:()=>query, eq:()=>query, order:()=>query, range: async ()=>{window.calls.push([table]);return {data:[]};} };
          return query;
        }
      }) };
    });
    await page.goto("http://localhost/");
    const enter = (role, area, owner = false) => page.evaluate(({role,area,owner}) => {
      workspaceReady = true;
      Object.assign(state,{ companyCode:"VALOR",companyVerified:true,selectedRole:role,selectedArea:area,
        selectedPillar: role === "Admin" ? "labor" : "",showIntro:false,activeTab:"dashboard",
        auth:{ uid:"synthetic-user",role,area,companyCode:"VALOR",jobIds:["assigned"],name:"Test Lead",platformOwner:owner },
        people:[{ name:"Test Lead",role:"Foreman",area,group:"Test Lead Crew" }],
        jobs:[{ id:"assigned",name:"Assigned Job",number:"1",area:"rebarInstall",status:"Active" },{ id:"other",name:"Unassigned Job",number:"2",area:"rebarInstall",status:"Active" }]
      });
      render();
      syncHistory(true);
    },{role,area,owner});
    await enter("Foreman","rebarInstall");
    const route = id => page.locator(`[data-field-route="${id}"]`).last();
    const cards = page.locator(".field-quick-grid button");
    assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n=>n.dataset.fieldRoute)),["fieldJha","toolboxTalks","fieldSafetyAudit","fieldKitPage","muster"]);
    assert.equal(await page.locator("#appNavigation").count(),0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for (const [id,kind] of [["fieldJha","Daily JHA"],["fieldSafetyAudit","General Safety Inspection"]]) {
      await route(id).click();
      assert.equal(await page.locator("#ifScope [name=kind]").inputValue(),kind);
      assert.deepEqual(await page.locator("#ifScope [name=job]").evaluate(el=>Array.from(el.options,o=>o.value)),["","assigned"]);
      await page.selectOption("#ifLang","es");
      assert.equal(await page.locator("#installField").getAttribute("lang"),"es");
      await page.selectOption("#ifScope [name=job]","assigned");
      await page.locator("#ifScope button").click();
      if (id === "fieldJha") await page.getByText(/configurar el plan de emergencia/).waitFor();
      else await page.locator("#ifReport [data-audit]").first().waitFor();
      assert.equal(await page.evaluate(() => window.calls.findLast(([, p]) => p?.request?.op === "history")[1].request.scope.kind),kind);
      await page.goBack();
      await cards.first().waitFor();
    }
    await route("toolboxTalks").click();
    await page.locator("#toolboxResults").waitFor();
    assert.match(await page.locator("main").innerText(), /Showing only your crew/);
    await route("fieldHome").click();
    await route("fieldMore").click();
    assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(n=>n.dataset.fieldRoute)),["workerSafetyInbox","inspectionLog","setup"]);
    await route("timesheet").click();
    assert.match(page.url(), /#work\/timesheet$/);
    await route("foundationProgress").click();
    assert.match(page.url(), /#work\/foundationProgress$/);
    await page.setViewportSize({ width:820,height:1180 });
    await route("fieldHome").click();
    assert.equal(await cards.count(),5);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.locator("#oshaRecords,#employeeRoster").count(),0);
    await page.evaluate(async()=>{
      const jobs=state.jobs.filter(j=>["assigned","other"].includes(j.id));
      state.auth.jobIds=["old"];
      cloud.functions={invoke:async()=>({data:{role:"Foreman",area:"rebarInstall",employeeName:"Test Lead",version:"v2",data:{jobs,people:[{role:"General Foreman",area:"rebarInstall",name:"Test Lead"}]}}})};
      await initCloud();
    });
    for(const tab of ["fieldJha","fieldSafetyAudit","fieldKitPage"]){
      await route(tab).click();
      assert.deepEqual(await page.locator(tab==="fieldKitPage"?"#fkJob":"#ifScope [name=job]").evaluate(el=>Array.from(el.options,o=>o.value)),["","assigned","other"]);
      await route("fieldHome").click();
    }
    await enter("Foreman","rebarFab");
    assert(await page.locator("#appNavigation").count());
    assert.equal(await page.locator(".installation-foreman").count(),0);
    await enter("Admin","rebarInstall",true);
    assert(await page.locator("#appNavigation").count());
    assert.equal(await page.locator(".installation-foreman").count(),0);
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>window.calls.some(([,body])=>body?.request?.op==="submit")),false);
    console.log("Installation foreman home, all daily routes, back navigation, assigned jobs, phone and tablet passed.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
