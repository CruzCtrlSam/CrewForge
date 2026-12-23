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
    await p.goto("http://localhost/index.html");
    await p.setViewportSize({ width: 1600, height: 950 });
    p.on("dialog", (d) => d.accept());
    await p.evaluate(()=>{
      state.auth={uid:"owner",isOwner:true};
      ownerAdminLoaded=true;
      ownerAdminData={companies:[{name:"Example Works",code:"TEST"},{name:"Other Works",code:"OTHER"}],users:[
        {id:"custom",display_name:"Sample User",email:"custom@example.com",company_code:"OTHER",role:"Custom"},
        {id:"protected",email:"protected@example.com",protected:true,role:"Admin"},{id:"owner",email:"owner@example.com",company_code:"TEST",role:"Admin"},{id:"staff",email:"staff@example.com",company_code:"TEST",role:"Safety"}]};
      window.calls=[];
      ownerAdminRequest=async(action,payload)=>{
        window.calls.push({action,payload});
        return {areas:[{id:"rebarInstall"}],jobs:[{id:"A",name:"Project A"}]};
      };
      loadOwnerAdmin=async()=>{};
      renderOwnerConsole();
    });
    const groups=p.locator(".owner-account-group");
    const open=p.locator(".owner-account-group[open]");
    const other=groups.filter({hasText:"Other Works"});
    const staff=groups.filter({hasText:"Example Works"});
    assert.equal(await groups.count(),3);
    assert.equal(await open.count(),0);
    assert.equal(await staff.locator("[data-count]").innerText(),"2");
    assert.equal(await p.locator("[data-clearance]").count(),2);
    await other.locator("summary").press("Enter");
    assert.equal(await other.locator("[data-clearance]").inputValue(),"Custom");
    await p.fill("#ownerSearch","example works");
    assert.equal(await open.count(),1);
    assert.ok(await staff.locator("[data-clearance]").isVisible());
    await p.fill("#ownerSearch","no-match");
    assert.ok(await p.locator("#ownerNoMatches").isVisible());
    await p.fill("#ownerSearch","sample user");
    assert.ok(await other.locator("[data-clearance]").isVisible());
    await p.fill("#ownerSearch","@example.com");
    assert.equal(await open.count(),3);
    await p.fill("#ownerSearch","");
    assert.equal(await open.count(),1);
    assert.ok(await other.locator("[data-clearance]").isVisible());
    await p.setViewportSize({width:390,height:844});
    assert.ok(await other.evaluate(el=>el.getBoundingClientRect().right<=innerWidth && el.scrollWidth<=el.clientWidth+1));
    await p.fill("#ownerSearch","staff");
    assert.equal(await p.locator("#ownerSearch").evaluate(el=>el.closest("section").querySelectorAll("tbody tr:not([hidden])").length),1);
    await staff.locator("[data-clearance]").selectOption("Foreman");
    await staff.locator("[data-owner-edit-access]").click();
    await p.selectOption("[data-scope] select","rebarInstall");
    await staff.locator("[data-owner-edit-access]").click();
    assert.equal(await p.evaluate(()=>calls.length),1);
    await p.check("[data-scope] input");
    await staff.locator("[data-owner-edit-access]").click();
    assert.deepEqual(await p.evaluate(()=>calls[1].payload.jobIds),["A"]);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})()
