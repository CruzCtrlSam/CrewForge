const fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await require("playwright").chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 const p=await browser.newPage({serviceWorkers:"block",viewport:{width:390,height:844}});
 p.setDefaultTimeout(3000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("**/*",r=>{
   const url=new URL(r.request().url()),file="."+url.pathname;
   if(url.host!=="localhost"||!fs.existsSync(file))return r.abort();
   if(file==="./script.js")return r.fulfill({contentType:"application/javascript",body:fs.readFileSync(file,"utf8").replace("bootstrapApp();","")});
   return r.fulfill({path:file});
 });
 await p.addInitScript(()=>{window.supabase={createClient:()=>({})}});
 await p.goto("http://localhost/index.html");
 await p.evaluate(()=>{
   Object.assign(state,{auth:{uid:"test",role:"Safety",companyCode:"TEST"},companyCode:"TEST",selectedRole:"Safety",selectedArea:"rebarFab",activeTab:"inspectionLog",people:[],shopInspections:[],fieldAudits:[],safetyForms:[]});
   const t=ShopInspections.templateById("bending-machine");
   const sample={area:"rebarFab",id:"one",kind:"shop-inspection",report:{inspectionType:"machine-equipment",date:"2026-12-29",template:t.id,followUp:"No hay fuga",checklist:t.items.map(x=>({item:x.en,answer:"2"}))}};
   const query={select(){return this},eq(){return this},in(){return this},order(){return this},range(){return {data:[sample,{...sample,area:"skids"}]}}};
   window.requests=[];
   cloud.from=()=>query;
   cloud.functions={invoke:async(name,{body})=>{
    requests.push([name,body]);
    if(name==="translate-report")return {data:{translation:"No leak"}};
    return {data:{ready:true,contacts:[],history:[]}};
   }};
   document.body.innerHTML=renderInspectionLog();bindWorkerSafetyInbox();
 });
 await p.click("#machineSummary summary");
 await p.fill("#machineSummary input","2026-12-29");
 await p.locator("#machineSummary input").dispatchEvent("change");
 assert.match(await p.innerText("#machineSummary output"),/Submissions 1 · Pass 1/);
 await p.click(".safety-audit-item summary");
 await p.click("[data-english-note]");
 assert.match(await p.innerText(".safety-audit-item"),/No leak/);
 assert.equal(await p.evaluate(()=>exportEnglishNote("No hay fuga")),"No hay fuga | Machine translation (English): No leak");
 await p.selectOption("#machineSummary select:first-of-type >> nth=0","week");
 await p.locator("#machineSummary select").last().selectOption("es");
 await p.click("#machineSummary button");
 assert.match(await p.inputValue("#compose textarea"),/Envíos 1/);
 await p.fill("#compose [name=to]","qa@example.invalid");
 let confirmed=false;
 p.once("dialog",async d=>{confirmed=d.message().includes("Envíos 1");await d.dismiss()});
 await p.click("#mailSend");
 assert(confirmed);
 assert.deepEqual(await p.evaluate(()=>requests.map(([name,b])=>b.action||name)),["translate-report","list"]);
 assert(await p.evaluate(()=>{
  const e={record:{templateId:"bending-machine",ratings:{0:"1"},date:"2026-12-29",area:"rebarFab",correctiveActionRequired:true},source:"shop"};
  const stats=machineStats([e],"rebarFab",machinePeriod("2026-12-29","month"));
  renderMachineSummary([],"rebarFab",true);
  state.auth.role="Foreman";
  return stats.fail===1 && stats.open===1 && document.querySelector("#machineSummary button").disabled && !renderInspectionLog().includes("machineSummary") && machinePeriod("2024-03-01","month",-1).to==="2024-02-29";
 }));
 assert.deepEqual(errors,[]);
 console.log("Machine summary, isolated translation and cancelled email passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
