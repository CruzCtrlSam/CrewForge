import test from "node:test";
import assert from "node:assert/strict";
import {azure,processOne} from "../supabase/functions/report-english/adapter.mjs";
const body="No hubo lesión. Tal vez cayó de 2 metros.";
const english="There was no injury. It may have fallen from 2 meters.";
function fake(language, text, score=1) {
  return azure("fake","test",async (url,options)=>{
    assert.equal(new URL(url).hostname,"api.cognitive.microsofttranslator.com");
    assert.deepEqual(JSON.parse(options.body),[{Text:body}]);
    assert.equal(options.redirect,"error");
    assert.ok(options.signal);
    return Response.json([{detectedLanguage:{language,score},translations:[{to:"en",text}]}]);
  });
}
test("machine output stays verbatim, including negation and uncertainty",async()=>{
  assert.deepEqual(await fake("es",english)(body),{language:"es",text:english});
  const en=azure("fake","test", async()=>Response.json([{detectedLanguage:{language:"en",score:1}}]));
  assert.deepEqual(await en(english),{language:"en",text:null});
});
test("uncertain, malformed, changed numbers, identifiers, size and throttling fail closed",async()=>{
  for (const adapter of [fake("es","3 meters"),fake("fr",english),fake("es",english,.5),fake("es",""),
    azure("fake","test",async()=>new Response("",{status:429}))]) await assert.rejects(()=>adapter(body));
  let calls=0;
  for(const text of ["example@test.example","555 123 4567","A".repeat(3001),"https://example.org"]) {
    await assert.rejects(()=>azure("fake","test",async()=>{calls++})(text));
  }
  assert.equal(calls,0);
});
test("disabled worker never claims, timeout releases only the lease without retrying intake",async()=>{
  const calls=[];
  const rpc=async(name,args)=>{calls.push([name,args]);return {lease:"L",text:body};};
  assert.equal(await processOne(rpc,"VALOR",null),"disabled");
  assert.equal(calls.length,0);
  await processOne(rpc,"VALOR",async()=>{throw Error("Timeout")});
  assert.deepEqual(calls,[["claim_report_english",{p_company:"VALOR"}],["finish_report_english",{p_lease:"L",p_language:null,p_text:null}]]);
});

test("cron authentication, company and explicit activation gate the edge worker",async()=>{
  const {stripTypeScriptTypes}=await import("node:module");
  const {readFileSync}=await import("node:fs");
  const src=stripTypeScriptTypes(readFileSync("supabase/functions/report-english/index.ts","utf8"));
  let handler;
  const vars={REPORT_EN_CRON_SECRET:"X".repeat(40)};
  const calls=[];
  const fakeFetch=async(url,options)=>{
    calls.push(JSON.parse(options.body));
    return Response.json(null);
  };
  new Function("Deno","fetch","azure","processOne",src.replace(/^import .*$/m,""))({
    env:{get:key=>vars[key]},serve:fn=>handler=fn
  },fakeFetch,azure,processOne);
  const invoke=secret=>handler(new Request("https://example.invalid",{method:"POST",headers:{"x-cron-secret":secret}}));
  assert.equal((await invoke("wrong")).status,403);
  assert.equal((await invoke(vars.REPORT_EN_CRON_SECRET)).status,204);
  Object.assign(vars,{REPORT_EN_APPROVED_FROM:"2026-01-01T00:00:00Z",REPORT_EN_APPROVED_PROVIDER:"azure",REPORT_EN_AZURE_KEY:"mock",REPORT_EN_REGION:"test"});
  assert.equal(await (await invoke(vars.REPORT_EN_CRON_SECRET)).text(),"disabled");
  assert.equal(calls.length,0);
  vars.REPORT_EN_COMPANY="EXAMPLE";
  assert.equal(await (await invoke(vars.REPORT_EN_CRON_SECRET)).text(),"idle");
  assert.deepEqual(calls,[{p_company:"EXAMPLE",p_since:"2026-01-01T00:00:00.000Z"}]);
});
