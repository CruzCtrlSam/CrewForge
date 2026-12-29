const Muster = (()=>{
 const tab=["muster","Emergency Accountability","Registro en el punto de reunión"];
 const points=["d548ad7a3ebf47c7a040a610684812fa","a84d9b8b71d041a9a31287f7cddd37e4"];
 function allowed(){
  return state.companyCode==="VALOR" && state.auth?.companyCode==="VALOR" && state.auth.uid &&
    (isValorPlatformOwner() || ["Safety","Management","Foreman","Supervisor"].includes(state.auth.role));
 }
 function render(){
  if(!allowed())return "";
  return `<section class="panel" id="drill">
  <style>
  #drill [hidden]{display:none!important}#drill article,#drill details{padding:12px;border:1px solid #b9cbd6;border-radius:10px;margin:10px 0;overflow-wrap:anywhere}
  #drill summary{cursor:pointer;font-weight:bold}#drill .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:10px}
  #drill svg{width:240px;max-width:100%;display:block}#drill button{min-height:44px}#drill .offline{color:#962400;background:#fff0c8;padding:12px}
  #drill output{display:block;white-space:pre-line;line-height:1.65;font-weight:bold}
  </style>
  <h2>Drill only / Solo simulacro</h2>
  <p class="notice">Evacuate first. Follow the site plan and count people in person. Report missing people, last known locations and assistance needs directly to the person in charge. No alerts are sent.<br>Evacúate primero. Sigue el plan del sitio y haz el conteo en persona. Informa al responsable quién falta, dónde se le vio por última vez y quién necesita ayuda. No se envían alertas.</p>
  <div id="drillSync" role="status"></div><p id="drillError" role="alert"></p>
  <details id="drillPoints" hidden><summary>Valor QR codes / Códigos QR de Valor</summary><div class="grid"></div></details>
  <details hidden id="drillSetup"><summary>Open a drill / Abrir un simulacro</summary>
  <p>One active Valor site at a time. Verify both signs and print a backup list before starting.<br>Un solo sitio de Valor a la vez. Verifica los dos letreros e imprime una lista de respaldo antes de empezar.</p>
  <form><label>Site / Sitio<input name="site" maxlength="100" minlength="2" required></label>
  <label>Shift / Turno<select name="shift"><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select></label>
  <div id="drillGroups"></div>
  <button type="button" class="secondary-action" id="addDrillCrew">Add crew / Agregar cuadrilla</button>
  <button class="primary-action">Open drill / Abrir simulacro</button></form></details>
  <h3 id="drillSite"></h3><output id="drillCounts"></output>
  <button id="drillPrint" hidden class="secondary-action">Paper roll call / Lista para conteo manual</button>
  <button id="drillClose" hidden class="secondary-action">Close drill / Cerrar simulacro</button>
  <div class="grid" id="drillRows"></div></section>`;
 }
 const statuses={reported:"QR only / Solo QR",confirmed:"Verified in person / Verificado en persona",missing:"Unaccounted / Sin localizar",unknown:"Unknown / Se desconoce",assist:"Needs assistance / Necesita ayuda"};
 const kinds={Employee:"Employees / Empleados",Visitor:"Visitors / Visitantes",Contractor:"Contractors / Contratistas"};
 function bind(){
  const root=$("drill");if(!root||!allowed())return;
  const uid=state.auth.uid,active=()=>root.isConnected&&allowed()&&state.auth.uid===uid;
  const esc=escapeHtml,sync=$("drillSync"),error=$("drillError"),setup=$("drillSetup"),groups=$("drillGroups"),list=$("drillRows");
  let last=0,loadedAt=0,loading=false,working=false,event,leaders=[],initialized=false;
  async function api(action,p_data={}){
   if(!active())throw Error();
   const control=new AbortController(),timer=setTimeout(()=>control.abort(),9000);
   try{
    const {data,error}=await cloud.rpc("valor_drill",{p_action:action,p_data}).abortSignal(control.signal);
    if(error||!data||!active())throw Object.assign(Error(),{denied:!!error?.code});
    return data;
   }finally{clearTimeout(timer)}
  }
  function health(){
   const stale=!navigator.onLine||!last||Date.now()-last>12000;
   sync.className=stale?"offline":"";
   sync.textContent=(stale?"STALE · Use paper roll call / SIN ACTUALIZAR · Usa la lista impresa":"Live · refresh every 4 s / En vivo · cada 4 s")+" · "+(last?new Date(last).toLocaleTimeString():"—");
   root.querySelectorAll("form button[type=submit],#drillClose,#drillSetup .primary-action").forEach(b=>b.disabled=working||stale);
  }
  function addGroup(){
   const box=document.createElement("fieldset");
   box.innerHTML=`<label>Crew / Cuadrilla<input name="crew" maxlength="80" required></label>
   <label>Assigned reviewer / Responsable<select name="lead"><option value="">Safety only / Solo Seguridad</option>
   ${leaders.map(l=>`<option value="${esc(l.id)}">${esc(l.name)} · ${esc(l.area||"—")}</option>`).join("")}</select></label>
   <p>One unique name per line. Include visitors and contractors. / Un nombre distinto por línea. Incluye visitantes y contratistas.</p>
   ${Object.entries(kinds).map(([k,v])=>`<label>${v}<textarea name="${k}" rows="2"></textarea></label>`).join("")}
   <button type="button" class="secondary-action">Remove crew / Quitar cuadrilla</button>`;
   box.querySelector("button").onclick=()=>box.remove();groups.append(box);
  }
  async function change(action,body){
   if(working||!last||!navigator.onLine)return;
   working=true;health();error.textContent="";
   try{
    if(!(await api(action,body)).ok)throw Error();
    if(action==="open"){setup.open=false;setup.querySelector("form").reset();groups.replaceChildren();addGroup()}
    if(action==="roll")list.querySelector('[data-id="'+body.id+'"] form')?.remove();
   }catch{error.textContent="Update not confirmed. Check the roster, duplicates and connection before retrying. / Cambio sin confirmar. Revisa la lista, los duplicados y la conexión."}
   finally{working=false;if(active())refresh()}
  }
  $("addDrillCrew").onclick=addGroup;
  setup.querySelector("form").onsubmit=ev=>{
   ev.preventDefault();const f=ev.target.elements,rows=[];
   for(const box of groups.children){
    const g=box.elements;
    for(const type of Object.keys(kinds))for(const name of g[type].value.split("\n").map(v=>v.trim()).filter(Boolean))
     rows.push({name,type,crew:g.crew.value,lead:g.lead.value});
   }
   if(!rows.length||rows.length>500)return error.textContent="Enter 1–500 people / Agrega de 1 a 500 personas";
   if(confirm("Open drill for "+rows.length+" people? / ¿Abrir simulacro para "+rows.length+" personas?"))
     change("open",{kind:"Drill",site:f.site.value,shift:f.shift.value,rows});
  };
  $("drillClose").onclick=()=>{if(event?.open&&confirm("Stop all check-ins? / ¿Cerrar el registro de llegadas?"))change("close",{event:event.id})};
  $("drillPrint").onclick=()=>{
   if(!event)return;
   const win=window.open("","_blank");if(!win)return;
   win.document.body.innerHTML=`<h1>Drill only / Solo simulacro · ${esc(event.site)}</h1><p>${esc(event.shift)} · ${esc(new Date(loadedAt).toLocaleString())} · ${!last||!navigator.onLine?"STALE / SIN ACTUALIZAR":""} · Verify in person / Verificar en persona</p>`+
   event.rows.map(r=>`<p style="break-inside:avoid">${esc(r.name)} · ${esc(r.crew)} · ${esc(r.type)}<br>Point / Punto ____ Time / Hora ____ Verified by / Verificó __________________</p>`).join("");
   win.print();
  };
  function show(d){
   if(d.full&&!initialized){
    initialized=true;leaders=d.leaders;addGroup();
    const codes=$("drillPoints");codes.hidden=false;
    points.forEach(async(key,i)=>{
     const link=document.createElement("a");
     link.href="https://crewforgeapp.com/muster/#"+key;link.target="_blank";link.rel="noopener";
     link.textContent="Drill · Point "+(i+1)+" / Simulacro · Punto "+(i+1);
     codes.querySelector("div").append(link);
     link.insertAdjacentHTML("beforeend",await TrainingQRCode.toString(link.href,{margin:4,errorCorrectionLevel:"M"}));
    });
   }
   const e=d.event;
   setup.hidden=!d.full||!!e?.open;$("drillClose").hidden=!d.full||!e?.open;$("drillPrint").hidden=!e;
   if(event?.id!==e?.id)list.replaceChildren();
   event=e;
   $("drillSite").textContent=e?[e.site,e.shift,e.open?"Open / Abierto":"Closed / Cerrado",d.full?"Entire site / Todo el sitio":"Assigned only / Solo asignados"].join(" · "):"No assigned drill / Sin simulacro asignado";
   if(!e){list.replaceChildren();$("drillCounts").textContent="";return}
   const n=k=>e.rows.filter(r=>r.status===k).length;
   const count=i=>e.rows.filter(r=>r.point===i&&["confirmed","reported"].includes(r.status)).length;
   $("drillCounts").textContent=["Expected / Esperados "+e.rows.length+" · Unique reports / Registros únicos "+(count(1)+count(2)),
    "Point / Punto 1 · "+count(1)+"     Point / Punto 2 · "+count(2),...Object.entries(statuses).map(([k,v])=>v+" · "+n(k))].join("\n");
   for(const card of [...list.children])if(!e.rows.some(r=>r.id===card.dataset.id))card.remove();
   for(const r of e.rows){
    let card=list.querySelector('[data-id="'+r.id+'"]');
    if(!card){card=document.createElement("article");card.dataset.id=r.id;list.append(card)}
    if(card.dataset.version===r.rev+":"+e.open && (!e.open||card.querySelector("form")))continue;
    if(card.querySelector("form details[open]"))error.textContent="Updated elsewhere. Review before correcting. / Hubo cambios. Revisa antes de corregir.";
    card.dataset.version=r.rev+":"+e.open;
    card.innerHTML=`<strong>${esc(r.name)} · ${esc(r.crew)} · ${esc(r.type)}</strong>
    <p>${statuses[r.status]} · P${r.point||"—"} · ${r.at?esc(new Date(r.at).toLocaleString()):"—"} · ${esc(r.location)}</p>
    ${r.code&&e.open?`<details><summary>Private code / Código personal</summary>${esc(r.code)}</details>`:""}
    <details><summary>History / Historial</summary>${r.history.map(h=>`<p>${esc(new Date(h.at).toLocaleString())} · ${h.actor} · P${h.from} → P${h.point} · ${statuses[h.status]} · ${esc(h.reason)} · ${esc(h.location)}</p>`).join("")}</details>`;
    if(!e.open)continue;
    const form=document.createElement("form");
    form.innerHTML=`<details><summary>Roll call / Pasar lista</summary>
      <label>Status / Estado<select name="outcome" required><option value="">Choose / Elige</option>${["confirmed","missing","unknown","assist"].map(k=>`<option value="${k}">${statuses[k]}</option>`).join("")}</select></label>
      <label>Point / Punto<select name="point"><option value="0">—</option><option>1</option><option>2</option></select></label>
      <label>Last known location / Última ubicación<input name="place" maxlength="120"></label>
      <label>Reason / Motivo<input name="reason" required maxlength="200"></label><button type="submit" class="primary-action">Record / Guardar</button></details>`;
    const f=form.elements;f.point.value=r.point;f.place.value=r.location;
    form.onsubmit=ev=>{ev.preventDefault();
     if(f.outcome.value==="confirmed"&&!+f.point.value)return error.textContent="Choose a point / Elige un punto";
     change("roll",{event:e.id,id:r.id,rev:r.rev,status:f.outcome.value,point:+f.point.value,location:f.place.value,reason:f.reason.value})};
    card.append(form);
   }
  }
  let queued=false;
  async function refresh(){
   if(!active())return;
   if(loading){queued=true;return}
   loading=true;
   try{const d=await api("view");show(d);last=Date.now();loadedAt=Date.parse(d.now)}
   catch(err){
    last=0;
    if(active()&&err.denied){
     list.replaceChildren();groups.replaceChildren();setup.hidden=true;initialized=false;
     $("drillCounts").textContent="";$("drillSite").textContent="";$("drillPrint").hidden=true;
     $("drillPoints").hidden=true;$("drillPoints").querySelector("div").replaceChildren();
     $("drillClose").hidden=true;event=null;
    }
   }
   finally{loading=false;if(active()){health();if(queued){queued=false;refresh()}}}
  }
  let ticks=0;
  const timer=setInterval(()=>{if(!active()){clearInterval(timer);return}health();if(++ticks%4===0)refresh()},1000);
  health();refresh();
 }
 return {tab,allowed,render,bind};
})();
