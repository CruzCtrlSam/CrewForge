const test=require("node:test");
const assert=require("node:assert/strict");
const rules=import("../supabase/functions/safety-mail/rules.mjs");
test("Safety mail requires matching active Safety membership for non-owners",async()=>{
  const {requireSafety}=await rules;
  const user={id:"test",app_metadata:{role:"Safety",company_code:"VALOR"}};
  const member={user_id:"test",company_code:"VALOR",active:true,role:"Safety"};
  requireSafety(user,member,"VALOR");
  for(const patch of [{active:false},{role:"Admin"},{company_code:"OTHER"},{user_id:"unknown"}]){
    assert.throws(()=>requireSafety(user,{...member,...patch},"VALOR"));
  }
});
test("All recipient fields and exact Valor-only domains", async()=>{
  const {recipients}=await rules;
  const fields={to:["A@valorsteelco.com"],cc:["b@reliablerebar.com"],bcc:["c@other.com","d@sub.valorsteelco.com"]};
  assert.deepEqual(recipients(fields,"VALOR").external,fields.bcc);
  assert.equal(recipients(fields,"OTHER").external.length,4);
  for (const addr of ["a@valorsteelco.com","a@b.com\nCc: b@c.com","@x.com"])
    assert.throws(()=>recipients({...fields,cc:[addr]},"VALOR"));
});
test("Attachment consent is scoped to the selected files", async()=>{
  const {supporting}=await rules;
  const files=[{name:"sample.pdf",id:"sample",dataUrl:"data:application/pdf;base64,JVBERg=="}];
  assert.deepEqual(supporting(files,[]),[]);
  assert.throws(()=>supporting(files,["other"]));
  assert.equal(supporting(files,["sample"]).length,1);
});

test("Valor owner mail accepts directory-free owners but respects disabled memberships",async()=>{
  const {requireSafety}=await rules;
  const user={id:"owner",app_metadata:{role:"Admin",company_code:"VALOR",is_owner:true}};
  const member={user_id:user.id,company_code:"VALOR",active:true,role:"Admin"};
  requireSafety(user,member,"VALOR");
  for(const patch of [{active:false},{user_id:"other"},{company_code:"OTHER"}]){
    assert.throws(()=>requireSafety(user,{...member,...patch},"VALOR"),/Forbidden/);
  }
  requireSafety(user,null,"VALOR");
  assert.throws(()=>requireSafety({...user,id:null},null,"VALOR"),/Forbidden/);
  assert.throws(()=>requireSafety({...user,app_metadata:{role:"Admin",company_code:"VALOR"}},null,"VALOR"),/Forbidden/);
  assert.throws(()=>requireSafety({...user,app_metadata:{...user.app_metadata,company_code:"OTHER"}},null,"VALOR"),/Forbidden/);
  assert.throws(()=>requireSafety(user,null,"OTHER"),/Forbidden/);
  for(const is_owner of [false,undefined,"true"]){
    assert.throws(()=>requireSafety({...user,user_metadata:{is_owner:true},
      app_metadata:{...user.app_metadata,is_owner}},member,"VALOR"),/Forbidden/);
  }
  assert.throws(()=>requireSafety({...user,app_metadata:{...user.app_metadata,company_code:"OTHER"}},
    {...member,company_code:"OTHER"},"OTHER"),/Forbidden/);
});

test("All three mail controls follow the current company and owner identity",()=>{
  const vm=require("node:vm"),fs=require("node:fs");
  const script=fs.readFileSync("script.js","utf8");
  const state={auth:{uid:"owner",platformOwner:true,companyCode:"VALOR",role:"Admin"},
    selectedRole:"Admin",companyCode:"VALOR"};
  const ctx={state,document:{addEventListener(){}},t:x=>x,escapeHtml:x=>x};
  vm.runInNewContext(script.match(/function isValorPlatformOwner\([^]*?\n}/)[0]+
    "\n"+fs.readFileSync("safety-mail.js","utf8"),ctx);
  for(const kind of ["general","form","employee"]) assert.ok(ctx.safetyMailButton(kind));
  state.companyCode="OTHER";
  assert.equal(ctx.safetyMailAllowed(),false);
  state.companyCode="VALOR";
  state.auth.platformOwner=false;
  assert.equal(ctx.safetyMailAllowed(),false);
  state.selectedRole=state.auth.role="Safety";
  assert.equal(ctx.safetyMailAllowed(),true);
});
