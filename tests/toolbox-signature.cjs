// Playwright, local files and intercepted RPC calls only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
 try {
  const page = await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},serviceWorkers:"block"});
  page.setDefaultTimeout(3500);
  const errors=[], sent=[];
  page.on("pageerror",e=>errors.push(e.message));
  let reply;
  await page.route("**/*",async route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.host==="localhost"){
    const path="."+url.pathname.replace(/\/$/,"/index.html");
    return fs.existsSync(path)?route.fulfill({path}):route.abort();
   }
   const rpc=url.pathname.split("/").pop();
   if(rpc==="resolve_worker_reporting_company")return route.fulfill({json:{code:"TEST",name:"Test Co"}});
   if(rpc==="list_toolbox_foremen")return route.fulfill({json:[{name:"Test Lead"}]});
   if(rpc==="submit_toolbox_signin_with_topics"){
    const body=request.postDataJSON();
    sent.push(body);
    if(sent.length===1)return route.abort();
    if(sent.length===2)return route.fulfill({json:"mismatch"});
    await new Promise(r=>{reply=r});
    return route.fulfill({json:body.p_id});
   }
   return route.abort();
  });
  await page.goto("http://localhost/toolbox/?company=TEST");
  await page.selectOption("[name=area]","rebarFab");
  await page.selectOption("[name=foreman]","Test Lead");
  await page.selectOption("[name=shift]","Day");
  await page.click(".topic-toggle");
  await page.locator(".topic-option").first().click();
  await page.click(".topic-done");
  await page.fill("[name=worker]","Test Attendee");
  const submit=page.locator("#toolbox-form [type=submit]"), success=page.locator("#toolbox-success");
  await submit.click();
  assert.equal(sent.length,0);
  assert.match(await page.innerText("#toolbox-status"),/Firme antes/);
  await page.tap("#toolbox-open");
  const save=page.locator("#toolbox-save");
  assert(await save.isDisabled());
  const cdp=await page.context().newCDPSession(page);
  async function touchStroke(){
    const rect=await page.locator("#toolbox-pad").boundingBox();
    assert(rect.width>310 && rect.height>145);
    const y=await page.evaluate(()=>scrollY);
    for(let i=0;i<=10;i++)await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:rect.x+rect.width*(.1+i*.07),y:rect.y+rect.height*(.3+.1*Math.sin(i))}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    assert.equal(await page.evaluate(()=>scrollY),y);
    assert(await save.isEnabled());
  }
  await touchStroke();
  await page.tap("#toolbox-clear");
  await page.waitForSelector("#toolbox-save:disabled");
  assert(await save.isDisabled());
  await page.setViewportSize({width:844,height:390});
  await touchStroke();
  await save.tap();
  await page.waitForSelector("#toolbox-open img[src]");
  const image=page.locator("#toolbox-open img"), saved=await image.getAttribute("src");
  assert(saved.startsWith("data:image/png;base64,"));
  assert.deepEqual(await image.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}),[600,200]);
  assert(await success.isHidden());
  await page.click("#toolbox-open");
  await touchStroke();
  await page.click("#toolbox-cancel");
  assert.equal(await image.getAttribute("src"),saved);
  await page.focus("#toolbox-open");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await image.getAttribute("src"),saved);
  for(let i=0;i<2;i++){
   await submit.click();
   await page.getByText(/Sign-in not confirmed/).waitFor();
   assert(await success.isHidden());
   assert.equal(await image.getAttribute("src"),saved);
  }
  await submit.click();
  await page.waitForFunction(()=>document.querySelector("#toolbox-form").inert);
  await page.evaluate(()=>document.querySelector("#toolbox-form").requestSubmit());
  for(let i=0;!reply&&i<50;i++)await page.waitForTimeout(20);
  assert.equal(sent.length,3);
  assert(sent.every(b=>b.p_id===sent[0].p_id && b.p_signature===saved));
  assert(await success.isHidden());
  reply();
  await success.waitFor();
  assert.match(await success.innerText(),/You’re signed in. Your attendance has been recorded./);
  assert.match(await success.innerText(),/Registro exitoso. Tu asistencia quedó registrada./);
  assert.equal(await image.getAttribute("src"),null);
  assert.equal(await page.inputValue("[name=worker]"),"");
  await page.tap("#toolbox-next");
  await page.waitForSelector("#toolbox-open");
  assert(await success.isHidden());
  assert.equal(await page.inputValue("[name=foreman]"),"Test Lead");
  await page.setViewportSize({width:1280,height:800});
  await page.click("#toolbox-open");
  const box=await page.locator("#toolbox-pad").boundingBox();
  await page.mouse.move(box.x+20,box.y+30);
  await page.mouse.down();
  await page.mouse.move(box.x+250,box.y+140,{steps:12});
  await page.mouse.up();
  await save.click();
  assert(await image.isVisible());
  await page.addInitScript(()=>{
    window.supabase={createClient:()=>({from:()=>({
      select(){return this},eq(){return this},
      maybeSingle:async()=>({data:{company_code:"TEST",course:{id:"test",title:"Test course",area:"all",questions:[],files:[],checklist:[]}}})
    })})};
  });
  await page.goto("http://localhost/?training=test");
  await page.click("#openTrainingSignature");
  await page.click("#doneTrainingSignature");
  assert(await page.isVisible("#trainingSignatureError"));
  const trainingBox=await page.locator("#trainingSignaturePad").boundingBox();
  await page.mouse.move(trainingBox.x+10,trainingBox.y+20);
  await page.mouse.down();
  await page.mouse.move(trainingBox.x+180,trainingBox.y+80,{steps:10});
  await page.mouse.up();
  await page.click("#doneTrainingSignature");
  const prior=await page.getAttribute("#trainingSignaturePreview","src");
  assert(prior.startsWith("data:image/png"));
  await page.click("#openTrainingSignature");
  await page.click("#cancelTrainingSignature");
  assert.equal(await page.getAttribute("#trainingSignaturePreview","src"),prior);
  assert.deepEqual(errors,[]);
  console.log("Toolbox touch, mouse, cancel, clear, retries, confirmation and handoff passed");
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
