const rpcEndpoint = "https://ehexrdmtqoxjywahqjmh.supabase.co/rest/v1/rpc/";
const publishableKey = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const token=location.hash.slice(1);
const form=document.querySelector("form"),receipt=document.querySelector("#receipt");
let request,session;
window.addEventListener("hashchange",()=>location.reload());
async function rpc(method,args){
 const response=await fetch(rpcEndpoint+method,{method:"POST",headers:{apikey:publishableKey,"Content-Type":"application/json"},
 body:JSON.stringify(args),signal:AbortSignal.timeout(10000),cache:"no-store"});
 if(!response.ok)throw Error();
 return response.json();
}
const failure="Not confirmed. Report in person now. / No se confirmó. Repórtate en persona ahora.";
async function loadPoint(){
 form.reset();form.hidden=true;receipt.textContent="";
 try{
  const info=await rpc("valor_point",{p_token:token});
  if(!info)throw Error();
  document.querySelector("#point").textContent=info.site+" · Point / Punto "+info.point;
  session=info.session;
  if(!session){receipt.textContent="No active drill. Refresh when it starts. / No hay simulacro activo. Actualiza cuando empiece.";return}
  form.hidden=false;
 }catch{receipt.textContent=failure}
}
window.addEventListener("pageshow",loadPoint);
form.oninput=()=>{request=null;receipt.textContent=""};
form.onsubmit=async e=>{
 e.preventDefault();
 const f=form.elements;
 if(form.hidden||f[0].disabled||!form.reportValidity())return;
 request ||= crypto.randomUUID();
 for(const el of f)el.disabled=true;
 receipt.textContent="Recording… / Registrando…";
 try{
  if(await rpc("valor_arrive",{p_token:token,p_session:session,p_request:request,p_name:f.person.value,p_department:f.department.value,p_foreman:f.foreman.value})!==true)throw Error();
  form.reset();request=null;
  receipt.textContent="Drill check-in recorded. Confirm in person. / Llegada al simulacro registrada. Confirma en persona.";
 }catch{receipt.textContent=failure}
 finally{for(const el of f)el.disabled=false}
};
