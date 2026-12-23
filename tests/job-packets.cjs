const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({executablePath:await (await import("@sparticuz/chromium")).default.executablePath()});
  try {
    for (const width of [390,1440]) {
      const page = await browser.newPage({viewport:{width,height:900},serviceWorkers:"block"});
      page.setDefaultTimeout(3000);
      const errors = [];
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/*",route=>{
        const url = new URL(route.request().url()), path = "." + url.pathname;
        if (url.host !== "localhost" || !fs.existsSync(path)) return route.abort();
        if (path === "./script.js") return route.fulfill({contentType:"application/javascript",
          body:fs.readFileSync(path,"utf8").replace("bootstrapApp();","")});
        return route.fulfill({path});
      });
      await page.goto("http://localhost/index.html");
      await page.evaluate(()=>{
        workspaceReady=true;
        Object.assign(state,{companyCode:"DEMO",companyVerified:true,auth:{role:"Admin",uid:"test"},
          selectedRole:"Admin",showIntro:false,selectedPillar:"production",selectedArea:"rebarInstall",activeTab:"jobs",selectedDocumentJob:"fab",
          jobs:[{id:"fab",name:"Shop",area:"rebarFab",documents:[{id:"old",name:"Shop.pdf"}]},
            {id:"field",name:"Field",area:"rebarInstall",documents:[]},
            {id:"complete",name:"Done",area:"rebarInstall",status:"Complete",documents:[{id:"done",name:"Field.pdf"}]},
            {id:"empty",name:"Empty",area:"rebarInstall",status:"Complete",documents:[]}]});
        saveState=()=>{};
        cacheWorkspaceForAccess=()=>{};
        render();
      });
      const nav=async()=>{if(width===390)await page.locator('#navigationMenuButton').first().click();};
      await nav();
      await page.click('[data-tab="documents"]');
      assert.deepEqual(await page.locator("#documentJobSelect option").evaluateAll(opts=>opts.map(o=>o.value)),["field","complete"]);
      assert.equal(await page.evaluate(()=>!!findJobDocument("fab","old").doc),false);
      await page.selectOption("#documentJobSelect","complete");
      await page.getByText("Field.pdf",{exact:true}).waitFor();
      await page.selectOption("#documentJobSelect","field");
      const file={name:"Synthetic.pdf",mimeType:"application/pdf",buffer:Buffer.from("test")};
      await page.setInputFiles("#jobDocumentFile",file);
      await page.getByText(file.name,{exact:true}).waitFor();
      await nav();
      await page.selectOption("#sidebarDepartment","rebarFab");
      assert.equal(await page.locator('[data-tab="documents"],#documentJobSelect,#jobDocumentFile').count(),0);
      assert.equal(await page.evaluate(()=>state.jobs[0].documents[0].name),"Shop.pdf");
      assert.equal(await page.evaluate(()=>renderDocuments()),"");
      assert.equal(await page.evaluate(async()=>{
        state.selectedArea="rebarInstall";
        state.activeTab="documents";
        render();
        readFileAsDataUrl=async()=>{state.companyCode="OTHER"; return "mock";};
        await uploadJobDocuments({target:{files:[{name:"wrong.pdf",size:100}]}});
        return state.jobs[1].documents.length;
      }),1);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width,"OK");
    }
  } finally {await browser.close();}
})();
