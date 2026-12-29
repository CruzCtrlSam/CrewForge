const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
 const {db,as,call,scan,id}=await require("./drill.cjs")();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 const errors=[];
 async function page(actor){
  const p=await browser.newPage({viewport:{width:actor===0?1440:390,height:844},serviceWorkers:"block"});
  p.setDefaultTimeout(15000);p.on("pageerror",e=>{console.log(e.message);errors.push(e.message)});
  await p.route("**/*",async r=>{
   const u=new URL(r.request().url());
   if(u.host==="localhost"){
    const path="."+u.pathname.replace(/\/$/,"/index.html");
    if(path==="./script.js")return r.fulfill({contentType:"application/javascript",body:fs.readFileSync(path,"utf8").replace("bootstrapApp();","")});
    if(fs.existsSync(path))return r.fulfill({path});
   }
   if(u.pathname.endsWith("/valor_drill_arrival")){
    const body=r.request().postDataJSON();
    const ok=await scan(body.p_token,body.p_code);console.log("scan",ok);return r.fulfill({contentType:"application/json",body:JSON.stringify(ok)});
   }
   return r.abort();
  });
  if(actor!==9){
   await p.exposeFunction("runRpc",async(a,b)=>{await as(actor);return call(a,b)});
   await p.addInitScript(()=>window.supabase={createClient:()=>({rpc:(key,args)=>({abortSignal:async()=>({data:await window.runRpc(args.p_action,args.p_data)})})})});
   await p.goto("http://localhost/");
   await p.evaluate(i=>{
    workspaceReady=true;
    const role=["Admin","Safety","Foreman"][i];
    Object.assign(state,{auth:{uid:"test",role,companyCode:"VALOR",platformOwner:!i,area:"rebarFab"},companyCode:"VALOR",companyVerified:true,selectedRole:role,selectedArea:"rebarFab",selectedPillar:"safety",showIntro:false,activeTab:"muster"});
    render();
   },actor);
   if(actor!==2)await p.click('[data-tab=muster]');
  }
  return p;
 }
 const owner=await page(0);
 await owner.click("#drillPoints summary");
 await owner.waitForSelector("#drillPoints svg");
 const links=await owner.locator("#drillPoints a").evaluateAll(nodes=>nodes.map(a=>a.href));
 assert.equal(new Set(links).size,2);
 for(let i=0;i<2;i++){
  const pixels=await owner.locator("#drillPoints svg").nth(i).evaluate(async svg=>{
   const img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg));
   await img.decode();const c=document.createElement("canvas");c.width=c.height=320;const ctx=c.getContext("2d");ctx.drawImage(img,0,0,320,320);
   return [...ctx.getImageData(0,0,320,320).data];
  });
  assert.equal(require("jsqr")(Uint8ClampedArray.from(pixels),320,320).data,links[i]);
 }
 await owner.click("#drillSetup summary");
 await owner.fill("#drillSetup [name=site]","Synthetic Site");
 await owner.fill("#drillSetup [name=crew]","Crew A");
 await owner.selectOption("#drillSetup [name=lead]",id(2));
 await owner.fill("#drillSetup [name=Employee]","Synthetic Worker");
 await owner.click("#addDrillCrew");
 await owner.locator("#drillSetup [name=crew]").last().fill("Crew B");
 await owner.locator("#drillSetup [name=Visitor]").last().fill("Synthetic Visitor");
 owner.on("dialog",d=>d.accept());
 await owner.click("#drillSetup .primary-action");
 await owner.waitForSelector("#drillRows article");
 const lead=await page(2);await lead.waitForSelector("#drillRows article");
 assert.equal(await lead.locator("#drillRows article").count(),1);
 const codes=await owner.locator("#drillRows article > details:first-of-type").evaluateAll(nodes=>nodes.map(n=>n.lastChild.textContent.trim()));
 const phones=await Promise.all([page(9),page(9)]);
 await Promise.all(phones.map(async(p,i)=>{
  await p.goto(links[i].replace("https://crewforgeapp.com","http://localhost"));
  assert.equal(codes[i].length,12);await p.fill("input",codes[i]);await p.click("button");
  await p.getByText(/Llegada al simulacro registrada/).waitFor();
  assert(!(await p.innerText("body")).includes("Synthetic"));
 }));
 await lead.locator("#drillCounts").getByText(/Solo QR · 1/).waitFor();
 await lead.click("#drillRows form summary");
 await lead.selectOption("#drillRows select[name=outcome]","confirmed");
 await lead.fill("#drillRows input[name=reason]","Visual");
 await lead.click("#drillRows button");
 await owner.waitForFunction(()=>document.querySelector("#drillCounts").textContent.includes("Verificado en persona · 1"));
 await lead.context().setOffline(true);await lead.waitForSelector(".offline");
 await owner.click("#drillClose");await owner.waitForSelector("#drillSetup");
 await phones[0].fill("input",codes[0]);await phones[0].click("button");await phones[0].getByText(/No se confirmó/).waitFor();
 assert.deepEqual(errors,[]);console.log("Drill owner navigation, two decoded QR arrivals, scoped foreman, verification, offline and close OK");
 }finally{await browser.close();await db.close()}
})().catch(e=>{console.error(e.message,e.stack?.slice(-240));process.exitCode=1})
