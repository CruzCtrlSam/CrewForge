import {createClient} from "npm:@supabase/supabase-js@2.49.4";
import {check,contact,recipients,requireSafety,supporting} from "./rules.mjs";
import {formPDF} from "./pdf.js";

const headers={"Access-Control-Allow-Origin":"https://crewforgeapp.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Cache-Control":"no-store"};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const db=createClient(Deno.env.get("SUPABASE_URL"),Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
const key=Deno.env.get("RESEND_API_KEY");
async function read(query){
  const {data,error}=await query;
  if(error)throw Error("Storage error");
  return data;
}
async function provider(path,options={}){
  return fetch("https://api.resend.com/emails"+path,{...options,headers:{Authorization:"Bearer "+key,"Content-Type":"application/json",...options.headers},signal:AbortSignal.timeout(12000)});
}
async function source(body,company,workspace){
  if(!body.formId)return null;
  if(body.kind==="annual"){
    check(body.annual?.id===body.formId && body.annual.type==="Annual Evaluation" && !body.annual.files);
    return body.annual;
  }
  if(body.kind==="audit"){
    const audit=await read(db.from("safety_audit_records").select("id,location,audit_date,area,template_id,responses,excluded")
      .eq("company_code",company).eq("id",body.formId).single());
    const template=await read(db.from("safety_audit_templates").select("title,source").eq("company_code",company).eq("id",audit.template_id).single());
    const questions=template.source.sections.flatMap(section=>section.items.filter(i=>!audit.excluded?.includes(i.id))
      .map(i=>({question:i.text,response:audit.responses[i.id]||"N/A"})));
    return {type:template.title,...audit,questions};
  }
  check(body.kind==="form");
  const row=await read(db.from("app_state").select("data->safetyForms").eq("id",workspace).single());
  const record=row.safetyForms?.find(r=>r.id===body.formId);
  check(record && record.area===body.area);
  return record;
}
export async function handler(req){
  if(req.method==="OPTIONS")return new Response("ok",{headers});
  if(req.method!=="POST")return reply({error:"method"},405);
  try{
    const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if(!token)return reply({error:"auth"},401);
    const {data:{user},error}=await db.auth.getUser(token);
    if(error||!user)return reply({error:"auth"},401);
    const company=user.app_metadata.company_code;
    if(!company||user.app_metadata.role!=="Safety")return reply({error:"forbidden"},403);
    const member=await read(db.from("company_members").select("user_id,role,company_code,active").eq("company_code",company).eq("user_id",user.id).maybeSingle());
    requireSafety(user,member,company);
    const tenant=await read(db.from("companies").select("workspace_id").eq("code",company).eq("active",true).maybeSingle());
    if(!tenant)return reply({error:"forbidden"},403);
    const raw=await req.text();
    check(raw.length<3000000);
    const b=JSON.parse(raw);
    check(b.company===company);
    const contacts=()=>db.from("safety_contacts");
    const log=()=>db.from("safety_mail_log");
    if(b.action==="list"){
      const entries=[];
      for(let i=0;;i+=500){
        const batch=await read(contacts().select("*").eq("company",company).order("name").order("id").range(i,i+499));
        entries.push(...batch);
        if(batch.length<500)break;
      }
      let history=log().select("*").eq("company",company);
      if(b.formId)history=history.eq("form_id",b.formId);
      return reply({contacts:entries,history:await read(history.order("created_at",{ascending:false}).limit(50)),ready:!!key});
    }
    if(b.action==="import"){
      check(Array.isArray(b.entries) && b.entries.length>0 && b.entries.length<=500);
      await read(contacts().insert(b.entries.map(entry=>({...contact(entry),company}))));
      return reply({ok:true});
    }
    if(b.action==="save"){
      const row=contact(b.contact);
      await read(b.id?contacts().update(row).eq("id",b.id).eq("company",company).select("id").single():contacts().insert({...row,company}));
      return reply({ok:true});
    }
    if(b.action==="remove"){
      await read(contacts().delete().eq("company",company).eq("id",b.id));
      return reply({ok:true});
    }
    if(!key)return reply({error:"unconfigured"});
    if(b.action==="status"){
      const row=await read(log().select("provider_id").eq("company",company).eq("id",b.id).single());
      check(row.provider_id);
      const res=await provider("/"+encodeURIComponent(row.provider_id));
      if(!res.ok)return reply({error:"status"});
      const status=(await res.json()).last_event;
      check(typeof status==="string" && status.length<50);
      await read(log().update({status}).eq("company",company).eq("id",b.id));
      return reply({status});
    }
    check(b.action==="send" && /^[0-9a-f-]{36}$/i.test(b.id));
    const {result,external}=recipients(b,company);
    check(JSON.stringify(b.confirmed)===JSON.stringify(external));
    check(typeof b.subject==="string" && b.subject.trim() && b.subject.length<=180 && !/[\r\n]/.test(b.subject));
    check(typeof b.message==="string" && b.message.trim() && b.message.length<=12000);
    const {count,error:rateError}=await log().select("id",{head:true,count:"exact"}).eq("company",company).eq("sender",user.id).gte("created_at",new Date(Date.now()-3600000).toISOString());
    if(rateError||count>=40)return reply({error:"limit"});
    const record=await source(b,company,tenant.workspace_id);
    const files=supporting(record?.files||[],b.fileIds);
    if(record)files.unshift(await formPDF(record,company));
    const message={from:"CrewForge Safety <safety@crewforgeapp.com>",to:result.to,subject:b.subject,text:b.message};
    if(result.cc.length)message.cc=result.cc;
    if(result.bcc.length)message.bcc=result.bcc;
    if(files.length)message.attachments=files;
    const {error:reserve}=await log().insert({id:b.id,sender:user.id,sender_email:user.email,company,form_id:b.formId||null,
      recipients:result,subject:b.subject,files:files.map(f=>f.filename)});
    if(reserve)return reply({error:"history"});
    let status="unknown",provider_id=null;
    try{
      const res=await provider("",{method:"POST",headers:{"Idempotency-Key":b.id},body:JSON.stringify(message)});
      if(res.ok){
        provider_id=(await res.json()).id;
        if(provider_id)status="accepted";
      }else if(res.status<500)status="rejected";
    }catch{ /* Do not resend an uncertain delivery. */ }
    await read(log().update({status,provider_id}).eq("company",company).eq("id",b.id));
    return reply({status});
  }catch(e){
    if(e.message==="Forbidden")return reply({error:"forbidden"},403);
    return reply({error:e.message==="Invalid request"?"invalid":"unavailable"});
  }
}
