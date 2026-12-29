const rpcEndpoint = "https://ehexrdmtqoxjywahqjmh.supabase.co/rest/v1/rpc/";
const publishableKey = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const token=location.hash.slice(1);
const point=["d548ad7a3ebf47c7a040a610684812fa","a84d9b8b71d041a9a31287f7cddd37e4"].indexOf(token)+1;
const form=document.querySelector("form"),receipt=document.querySelector("#receipt");
const input=form.querySelector("input"),button=form.querySelector("button");
window.addEventListener("hashchange",()=>location.reload());
if(!point)receipt.textContent="Scan a valid point code. / Escanea un código de punto válido.";
else{
 document.querySelector("#point").textContent="Valor · Point "+point+" / Punto "+point;
 form.hidden=false;
}
input.oninput=()=>receipt.textContent="";
window.addEventListener("pageshow",()=>{input.value="";if(point)receipt.textContent=""});
form.onsubmit=async e=>{
 e.preventDefault();
 if(!point||button.disabled||!form.reportValidity())return;
 input.disabled=button.disabled=true;
 receipt.textContent="Recording… / Registrando…";
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch(rpcEndpoint+"valor_drill_arrival",{method:"POST",headers:{apikey:publishableKey,"Content-Type":"application/json"},
   body:JSON.stringify({p_code:input.value.toUpperCase(),p_token:token}),signal:controller.signal,cache:"no-store"});
  if(!response.ok||await response.json()!==true)throw Error();
  input.value="";
  receipt.textContent="Drill check-in recorded. Confirm in person. / Llegada al simulacro registrada. Confirma en persona.";
 }catch{
  receipt.textContent="Not confirmed. Report in person now. / No se confirmó. Repórtate en persona ahora.";
 }finally{clearTimeout(timer);input.disabled=button.disabled=false}
};
