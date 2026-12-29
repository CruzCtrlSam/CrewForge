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
      const url = new URL(route.request().url());
      const path = "." + (url.pathname === "/" ? "/index.html" : url.pathname);
      if (url.host !== "localhost" || !fs.existsSync(path)) return route.abort();
      if (path === "./script.js") return route.fulfill({ contentType: "application/javascript",
        body: fs.readFileSync(path,"utf8").replace("bootstrapApp();", "") });
      return route.fulfill({ path });
    });
    await page.addInitScript(() => {
      window.supabase = { createClient: () => ({ functions: { invoke: async (name, { body }) => {
        window.rosterCalls.push(body);
        const data = window.rosterSample;
        if (body.action === "employee-roster-edit") {
          if (window.forceRosterConflict || body.version !== String(window.rosterVersion)) return { error: { context: { json: async () => ({ conflict:true, error:"Synthetic conflict" }) } } };
          if(body.edit.action==="mergeDuplicate"){
            const keep=data.people[body.edit.keepSlot];
            keep.id="stable";delete keep.slot;delete keep.otherSlot;
            data.people.splice(body.edit.dropSlot,1);
          } else {
          const p = data.people.find(p => p.name === body.edit.original.name);
          Object.assign(p, body.edit.changes);
          }
          window.rosterVersion++;
        }
        const roster = structuredClone(data);
        roster.departments.forEach(d => d.positions.unshift("Foreman","General Foreman"));
        return { data: { roster, data: {}, version: String(window.rosterVersion) } };
      } } }) };
      window.rosterCalls = [];
      window.rosterVersion = 1;
      window.rosterSample = {
        departments: [
          { id:"rebarFab", label:"Rebar Fabrication", mode:"shift", positions:["Helper","Unassigned"], groups:["Day Shift","Night Shift"] },
          { id:"rebarInstall", label:"Rebar Installation", mode:"crew", positions:["Ironworker","Unassigned"], groups:["Test Lead Crew"] }
        ],
        people: [
          { name:"Test Worker", area:"rebarFab", position:"Helper", group:"Day Shift" },
          { name:"Test Lead", area:"rebarInstall", position:"Foreman", group:"Test Lead Crew" }
        ]
      };
    });
    await page.goto("http://localhost/");
    const role = async (role, platformOwner = false) => page.evaluate(({ role, platformOwner }) => {
      workspaceReady = true;
      workspaceVersion = String(window.rosterVersion);
      Object.assign(state, { auth:{ uid:role, companyCode:"VALOR", role, platformOwner }, companyCode:"VALOR",
        companyVerified:true, selectedRole:role, selectedArea:"rebarFab", selectedPillar:"labor", showIntro:false, activeTab:"setup" });
      cloudSessionGeneration++;
      render();
    }, { role, platformOwner });
    await role("Payroll");
    const matrix = page.locator("#employeeRoster"), body = matrix.locator("tbody");
    await matrix.getByText("2 / 2 employees / empleados").waitFor();
    assert(await matrix.locator("table").isVisible());
    assert.deepEqual(await matrix.locator(".employee-roster-scroll").evaluate(el => ({
      scrollable: el.scrollWidth > el.clientWidth, sticky: getComputedStyle(el.querySelector("tbody th")).position === "sticky",
      pageFits: document.documentElement.scrollWidth <= innerWidth
    })), { scrollable:true, sticky:true, pageFits:true });
    await matrix.getByRole("searchbox").fill("Worker");
    await matrix.getByText("1 / 2 employees / empleados").waitFor();
    await matrix.getByRole("searchbox").fill("");
    await matrix.locator("[data-roster-sort=name]").click();
    assert.match(await body.locator("tr").first().innerText(), /Test Worker/);
    await matrix.getByRole("button",{ name:/Edit Test Worker/ }).click();
    const field = key => matrix.locator(`[data-roster-field=${key}]`);
    await field("area").selectOption("rebarInstall");
    assert.equal(await field("position").locator("option[value=Foreman]").count(),1);
    await field("position").selectOption("General Foreman");
    assert(await field("reason").isVisible());
    assert.equal(await field("group").inputValue(),"");
    assert.deepEqual(await field("group").evaluate(el=>Array.from(el.options,o=>o.value)),["","Test Lead Crew"]);
    await field("group").selectOption("Test Lead Crew");
    await field("position").selectOption("Ironworker");
    await matrix.locator("[data-roster-save]").click();
    assert.equal(await page.evaluate(()=>window.rosterCalls.filter(r=>r.action.endsWith("-edit")).length),0);
    await field("reason").fill("Synthetic transfer");
    await page.evaluate(()=>{ window.forceRosterConflict = true; });
    await matrix.locator("[data-roster-save]").click();
    await matrix.getByText(/Roster changed/).waitFor();
    assert.equal(await field("reason").inputValue(),"Synthetic transfer");
    await matrix.locator("[data-roster-cancel]").click();
    await page.evaluate(()=>{ window.forceRosterConflict = false; });
    await matrix.getByRole("button",{ name:/Edit Test Worker/ }).click();
    await field("name").fill("Test Worker Updated");
    await matrix.locator("[data-roster-save]").click();
    await body.getByText("Test Worker Updated",{exact:true}).waitFor();
    await page.setViewportSize({ width:1280, height:900 });
    await role("Admin",true);
    await matrix.getByText("2 / 2 employees / empleados").waitFor();
    await matrix.getByRole("button",{ name:/Edit Test Worker Updated/ }).click();
    await field("area").selectOption("rebarInstall");
    assert.equal(await field("position").locator("option[value=Foreman]").count(),1);
    await field("position").selectOption("Foreman");
    assert(await field("reason").isVisible());
    assert(await field("group").isDisabled());
    await matrix.locator("[data-roster-cancel]").click();
    await matrix.getByRole("button",{name:/Edit Test Worker Updated/}).click();
    await matrix.locator('[data-roster-extra][value="rebarInstall"]').check();
    await field("reason").fill("Synthetic additional site");
    await matrix.locator("[data-roster-save]").click();
    await matrix.locator("[name=roster-department]").selectOption("rebarInstall");
    await body.getByText("Test Worker Updated",{exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(()=>{
      state.people=[{name:"Shop",role:"General Foreman",area:"solarPiles",additionalAreas:["rebarFab"]},
        {name:"Field",role:"Foreman",area:"rebarInstall"},{name:"Office",role:"Production Manager",area:"rebarFab"}];
      return ["rebarFab","solarPiles","skids","rebarInstall"].map(a=>foremenForArea(a).map(p=>p.name));
    }),[["Shop"],["Shop"],[],["Field"]]);
    await page.setViewportSize({ width:390, height:844 });
    await page.evaluate(()=>{
      window.rosterSample.people.push({id:"test-id",name:"Test Installer",area:"rebarInstall",group:"Test Lead Crew",position:"Ironworker"});
      window.rosterVersion++;
    });
    await matrix.locator("[data-roster-refresh]").click();
    await matrix.getByRole("button",{name:/Edit Test Installer/}).click();
    await field("position").selectOption("Foreman");
    await field("reason").fill("promoted");
    await page.context().setOffline(true);
    await matrix.locator("[data-roster-save]").click();
    await matrix.locator("[data-save-feedback]").getByText(/Offline/).waitFor();
    await page.context().setOffline(false);
    await page.evaluate(()=>window.rosterVersion++);
    await matrix.locator("[data-roster-save]").click();
    await body.locator("tr").filter({hasText:"Test Installer"}).getByText("Foreman",{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.rosterCalls.at(-1).edit.reason),"promoted");
    await page.evaluate(()=>{
      window.rosterSample.people=[0,1].map(slot=>({slot,otherSlot:1-slot,name:"Test Duplicate",area:"rebarInstall",position:"Ironworker",group:"Crew "+slot}));
      window.rosterVersion++;
    });
    await matrix.locator("[data-roster-refresh]").click();
    await matrix.getByRole("button",{name:/Merge duplicate/}).last().click();
    assert.equal(await matrix.locator("[data-roster-save]").count(),1);
    await matrix.locator("[data-roster-cancel]").click();
    await matrix.getByRole("button",{name:/Merge duplicate/}).last().click();
    await matrix.locator("[data-roster-save]").click();
    await matrix.getByRole("button",{name:/Edit Test Duplicate/}).waitFor();
    assert.equal(await body.locator("tr").count(),1);
    assert.equal(await page.evaluate(()=>window.rosterSample.people[0].group),"Crew 1");
    await role("Admin");
    assert.equal(await matrix.count(),0);
    assert.deepEqual(errors,[]);
    console.log("Payroll and Platform Owner roster UI passed at mobile and desktop widths.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
