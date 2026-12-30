import {editProfile,resolveProfileLogin} from "./profile.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { identity, project, mergeWorkspace, reviseOshaLog } from "./policy.mjs";
import { canUseRoster, readRoster, editRoster, matchesForemanLogin } from "./roster.mjs";

const headers = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(body: unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers});
  if(req.method!=="POST")return reply({error:"Method not allowed"},405);
  try{
    const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
    if(!token)return reply({error:"Sign in required"},401);
    const service=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:auth,error:authError}=await service.auth.getUser(token);
    if(authError||!auth.user)return reply({error:"Invalid session"},401);
    let ctx;
    try{ctx=identity(auth.user.app_metadata||{},auth.user.id);}catch{return reply({error:"Workspace role not authorized"},403);}
    const {data:company,error:companyError}=await service.from("companies").select("workspace_id").eq("code",ctx.company).eq("active",true).maybeSingle();
    if(companyError)throw companyError;
    if(!company)return reply({error:"Company not active"},403);
    const body=await req.json();
    const rosterAction=["employee-roster","employee-roster-edit"].includes(body.action);
    if(rosterAction && (!body.company || !canUseRoster(ctx,body.company)))return reply({error:"Roster access denied."},403);
    const {data:record,error:readError}=await service.from("app_state").select("data,updated_at").eq("id",company.workspace_id).maybeSingle();
    if(readError)throw readError;
    const current=record?.data||{};
    const version=record?.updated_at||null;
    ctx=resolveProfileLogin(current,ctx);
    if(ctx.role==="Foreman" && ctx.area==="rebarInstall"){
      const {data:scope,error:scopeError}=await service.rpc("installation_general_scope_v1",{member_id:auth.user.id,company:ctx.company});
      if(scopeError)throw scopeError;
      ctx={...ctx,generalInstallation:scope===true};
    }
    if(body.action==="employee-roster")return reply({roster:readRoster(current,ctx),version});
    if(body.action==="read")return reply({data:project(current,ctx),version,role:ctx.role,area:ctx.area,employeeName:ctx.employeeName});
    if(!["write","profile","osha-log-revision","employee-roster-edit"].includes(body.action))return reply({error:"Unknown action"},400);
    if(body.version!==version)return reply({conflict:true,error:"Workspace changed; refresh before saving."},409);
    if(!record && ctx.role!=="Admin")return reply({error:"Administrator must initialize workspace"},403);
    let next;
    if(body.action==="profile"){
      if(!["Admin","Management"].includes(ctx.role))return reply({error:"Not allowed"},403);
      try{next=editProfile(current,body.edit,ctx);}
      catch{return reply({error:"Check name, position and crew / Revise el nombre, puesto y cuadrilla"},400);}
    }else if(body.action==="employee-roster-edit"){
      let edit=editRoster(current,ctx,body.edit);
      if(edit.verifyForeman){
        const scope=edit.verifyForeman;
        let matched=false, checked=false;
        for(let page=1;page<=100;page++){
          const {data:accounts,error}=await service.auth.admin.listUsers({page,perPage:200});
          if(error || !Array.isArray(accounts?.users))break;
          matched=accounts.users.some(user=>matchesForemanLogin(current,ctx.company,scope,user));
          if(matched || accounts.users.length<200){
            checked=true;
            break;
          }
        }
        if(!checked)return reply({error:"Could not verify that this title change leaves login access unchanged. Try again."},503);
        edit=editRoster(current,ctx,body.edit,new Date(),matched);
      }
      if(!edit.data)return reply({error:edit.error,conflict:edit.conflict===true},edit.status);
      next=edit.data;
    }else if(body.action==="osha-log-revision"){
      const revision=reviseOshaLog(current,ctx,body.edit);
      if(!revision.data)return reply({error:revision.error},revision.status);
      next=revision.data;
    }else next=mergeWorkspace(current,body.snapshot,ctx);
    const rosterResult=(data:typeof current)=>body.action==="employee-roster-edit"?{roster:readRoster(data,ctx)}:{};
    if(JSON.stringify(current)===JSON.stringify(next))return reply({data:project(current,ctx),version,...rosterResult(current)});
    const stamp=new Date(Math.max(Date.now(),version ? Date.parse(version)+1 : 0)).toISOString();
    const write=record
      ? service.from("app_state").update({data:next,updated_at:stamp}).eq("id",company.workspace_id).eq("updated_at",version).select("updated_at").maybeSingle()
      : service.from("app_state").insert({id:company.workspace_id,data:next,updated_at:stamp}).select("updated_at").single();
    const {data:saved,error:saveError}=await write;
    if(saveError)throw saveError;
    if(!saved)return reply({conflict:true,error:"Workspace changed; refresh before saving."},409);
    return reply({data:project(next,ctx),version:saved.updated_at,...rosterResult(next)});
  }catch(e){console.error("Workspace request failed", e instanceof Error ? e.message : "database error");return reply({error:"Workspace request failed"},500);}
});
