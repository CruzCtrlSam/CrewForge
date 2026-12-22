const test=require("node:test");
const assert=require("node:assert/strict");
const rules=import("../supabase/functions/safety-mail/rules.mjs");
test("Only active Safety members in the current company may use mail",async()=>{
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
