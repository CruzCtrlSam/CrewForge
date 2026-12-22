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
      ownerAdminData={companies:[],users:[{id:"owner",email:"owner@example.com",company_code:"TEST",role:"Admin"},{id:"staff",email:"staff@example.com",company_code:"TEST",role:"Safety"}]};
      window.calls=[];
      ownerAdminRequest=async(action,payload)=>{
        window.calls.push({action,payload});
        return {areas:[{id:"rebarInstall"}],jobs:[{id:"A",name:"Project A"}]};
      };
      loadOwnerAdmin=async()=>{};
      renderOwnerConsole();
    });
    assert.equal(await p.locator("[data-clearance]").count(),1);
    await p.fill("#ownerSearch","staff");
    assert.equal(await p.locator("#ownerSearch").evaluate(el=>el.closest("section").querySelectorAll("tbody tr:not([hidden])").length),1);
    await p.selectOption("[data-clearance]","Foreman");
    await p.click("[data-owner-edit-access]");
    await p.selectOption("[data-scope] select","rebarInstall");
    await p.click("[data-owner-edit-access]");
    assert.equal(await p.evaluate(()=>calls.length),1);
    await p.check("[data-scope] input");
    await p.click("[data-owner-edit-access]");
    assert.deepEqual(await p.evaluate(()=>calls[1].payload.jobIds),["A"]);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})()
