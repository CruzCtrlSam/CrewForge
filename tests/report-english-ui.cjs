const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    const page = await browser.newPage();
    await page.route("**/*", r => r.abort());
    const js = fs.readFileSync("script.js","utf8");
    function part(start,end) { return js.slice(js.indexOf("function "+start+"("),js.indexOf("function "+end+"(")); }
    await page.addScriptTag({content:part("escapeHtml","downloadFile")+part("downloadSafetyCsv","quantityFromDescription")+
      part("shopInspectionResultRows","printShopInspectionDashboard")});
    for(const path of ["shop-inspections.js","priority-guide.js","report-english.js","worker-inbox.js"])
      await page.addScriptTag({path});
    await page.addScriptTag({content:`
      const state={auth:{role:"Safety"},selectedArea:"solarPiles",shopInspections:[]};
      const areas={}, t=x=>x;
      const entry={id:"synthetic",kind:"near-miss",report:{followUp:"No hubo lesión.",location:"Test"}};
      const office={id:"office",templateId:"forklift",area:"solarPiles",finding:"No hubo lesión.",ratings:{}};
      state.shopInspections.push(office);
      const currentCompanyPrintBrand=()=>({logo:"https://example.invalid/logo.png"});
      let html="",csv="";
      window.open=()=>({document:{write:value=>html=value,close(){}}});
      function downloadFile(name,data){csv=data;}
      const cloud={rpc:async (name,p)=>({data:[{id:p.p_ids[0],field:p.p_source==="office"?"finding":"followUp",
        state:"reviewed",original:"No hubo lesión.",language:"es",machine:"No injury. <unsafe>",
        history:[{text:"=No one was injured.",by:"Safety user",at:"2026-01-01"}]}]})};
    `});
    for(const office of [false,true]){
      const data = await page.evaluate(async isOffice=>{
        document.body.innerHTML=isOffice?reportEnglish.slot(office.id):workerSafetyReportCard(entry);
        await reportEnglish.attach(document.body,[isOffice?office:entry],isOffice?"office":"worker",()=>true);
        if(isOffice){exportShopInspectionRecordCsv(office.id);printShopInspectionRecord(office.id);}
        else {exportWorkerInspection(entry,false);exportWorkerInspection(entry,true);}
        return [document.body.textContent,csv,html];
      },office);
      for(const value of data){
        for(const expected of ["No hubo lesión.","No injury.","No one was injured.","reviewed English","machine translation","Safety user"])
          assert.ok(value.includes(expected),expected);
      }
      assert.match(data[1],/'=No one/);
      assert.doesNotMatch(data[2],/<unsafe>/);
    }
    assert.deepEqual(await page.evaluate(()=>{state.auth.role="Foreman";return reportEnglish.rows(entry);}),[]);
    console.log("Inbox and office review, PDF markup and CSV OK");
  } finally { await browser.close(); }
})();
