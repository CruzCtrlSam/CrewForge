const Muster = (()=>{
 const tab=["muster","Emergency Accountability","Registro en el punto de reunión"];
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
  <details id="drillPoints" hidden><summary>Locations & QR codes / Sitios y códigos QR</summary><p>Close the site drill before editing. / Cierra el simulacro del sitio antes de editar.</p><div class="grid"></div></details>
  <details hidden id="drillSetup"><summary>Open a drill / Abrir un simulacro</summary>
  <p>Verify signs and print a backup list. / Verifica los letreros e imprime una lista de respaldo.</p>
  <form><label>Site / Sitio<select name="site" required></select></label>
  <label>Shift / Turno<select name="shift"><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select></label>
  <div id="drillGroups"></div>
  <button type="button" class="secondary-action" id="addDrillCrew">Add crew / Agregar cuadrilla</button>
  <button class="primary-action">Open drill / Abrir simulacro</button></form></details>
  <div class="grid" id="drillFilters"><label>Record / Registro<select id="past"></select></label><label>Site / Sitio<select id="shop"></select></label><label>Point / Punto<select id="pointFilter"></select></label><label>Department / Departamento<select id="deptFilter"></select></label><label>Foreman / Capataz<select id="leadFilter"></select></label></div>
  <p>QR entries are unverified. Match each to the roster in person and record the result separately. Select one site to print or close.<br>Las llegadas por QR no están verificadas. Confirma en persona y marca la lista por separado. Elige un sitio para imprimir o cerrar.</p>
  <h3 id="drillSite"></h3><output id="drillCounts"></output>
  <button id="drillPrint" hidden class="secondary-action">Paper roll call / Lista para conteo manual</button>
  <button id="drillClose" hidden class="secondary-action">Close drill / Cerrar simulacro</button>
  <div class="grid" id="drillRows"></div></section>`;
 }
 const statuses={duplicate:"Duplicate / Duplicado",linked:"Matched / Conciliado",reported:"QR only / Solo QR",confirmed:"Verified in person / Verificado en persona",missing:"Unaccounted / Sin localizar",unknown:"Unknown / Se desconoce",assist:"Needs assistance / Necesita ayuda"};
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
   box.innerHTML=`<label>Department / Departamento<input name="department" maxlength="80" required></label><label>Foreman / Capataz<input name="crew" maxlength="80" required></label>
   <label>Assigned reviewer / Responsable<select name="lead"><option value="">Safety only / Solo Seguridad</option>
   ${leaders.map(l=>`<option value="${esc(l.id)}">${esc(l.name)} · ${esc(l.area||"—")}</option>`).join("")}</select></label>
   <p>One name per line. Include visitors and contractors. / Un nombre por línea. Incluye visitantes y contratistas.</p>
   ${Object.entries(kinds).map(([k,v])=>`<label>${v}<textarea name="${k}" rows="2"></textarea></label>`).join("")}
   <button type="button" class="secondary-action">Remove crew / Quitar cuadrilla</button>`;
   box.querySelector("button").onclick=()=>box.remove();groups.append(box);
  }
  async function change(action,body){
   if(working||!last||Date.now()-last>12000||!navigator.onLine)return;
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
     rows.push({name,department:g.department.value,type,crew:g.crew.value,lead:g.lead.value});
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
   event.rows.filter(r=>r.type!=='Claim').map(r=>`<p style="break-inside:avoid">${esc(r.name)} · ${esc(group(r))} · ${claim?"QR · "+esc(new Date(r.received).toLocaleTimeString()):kinds[r.type]}<br>Point / Punto ____ Time / Hora ____ Verified by / Verificó __________________</p>`).join("");
   win.print();
  };
  let latest,config="",archive="";
  const sites=$("drillPoints"),filters=$("drillFilters");
  function options(el,items,all){
   const before=el.value,html=(all?'<option value="">'+all+'</option>':'')+items.map(([id,label])=>`<option value="${esc(String(id))}">${esc(label)}</option>`).join("");
   if(el.dataset.options!==html){el.innerHTML=html;el.dataset.options=html;if([...el.options].some(o=>o.value===before))el.value=before}
  }
  filters.onchange=()=>{archive=$("past").value;show(latest);refresh()};
  function manage(data){
   if(config===JSON.stringify(data))return;
   config=JSON.stringify(data);
   const grid=sites.querySelector("div");grid.replaceChildren();
   function edit(parent,action,site,item){
    const form=document.createElement("form");
    form.innerHTML=`<label>${action==="site"?"Shop name & address / Taller y dirección":"Point / Punto"}<input required maxlength="100"></label>
     <button type="submit">${item?"Save / Guardar":"Add / Agregar"}</button>`;
    const input=form.querySelector("input");input.value=item?.label||"";
    const save=enabled=>change(action,{site,id:item?.id,label:input.value,enabled});
    form.onsubmit=ev=>{ev.preventDefault();save(item?.enabled??true)};
    if(item){
     const toggle=document.createElement("button");toggle.type="button";
     toggle.textContent=item.enabled?"Disable / Desactivar":"Enable / Activar";
     toggle.onclick=()=>{if(confirm(toggle.textContent+" · "+item.label+"?"))save(!item.enabled)};
     form.append(toggle);
    }
    parent.append(form);
   }
   for(const s of data){
    const block=document.createElement("article");grid.append(block);
    edit(block,"site",s.id,s);
    for(const p of s.points){
     const section=document.createElement("details");block.append(section);
     section.innerHTML="<summary>"+esc(s.label)+" · "+esc(p.label)+(s.enabled&&p.enabled?"":" · Disabled / Inactivo")+"</summary>";
     edit(section,"point",s.id,p);
     if(!s.enabled||!p.enabled)continue;
     const link=document.createElement("a");link.href="https://crewforgeapp.com/muster/#"+p.token;link.target="_blank";link.rel="noopener";
     link.textContent=s.label+" · "+p.label;section.append(link);
     TrainingQRCode.toString(link.href,{margin:4,errorCorrectionLevel:"M"}).then(svg=>{
      link.insertAdjacentHTML("beforeend",svg);
      const print=document.createElement("button");print.textContent="Print QR / Imprimir QR";
      print.onclick=()=>{const w=window.open("","_blank");if(!w)return;
       w.document.body.innerHTML=`<center><h1>Valor · Drill only / Solo simulacro</h1><h2>${esc(s.label)} · Point / Punto ${esc(p.label)}</h2><div style="width:70%">${svg}</div><h2>Evacuate first. Never wait to scan. Report in person.<br>Evacúate primero. No esperes para escanear. Repórtate en persona.</h2></center>`;w.print()};
      section.append(print);
     });
    }
    edit(block,"point",s.id);
   }
   edit(grid,"site");
  }
  function show(d){
   latest=d;
   sites.hidden=setup.hidden=!d.full;
   if(d.full){
    if(!initialized){initialized=true;leaders=d.leaders;addGroup()}
    manage(d.sites);
    options(setup.querySelector("[name=site]"),d.sites.filter(s=>s.enabled&&s.points.some(p=>p.enabled)&&!d.events.some(e=>e.sid===s.id&&e.open)).map(s=>[s.id,s.label]),"Choose / Elige");
   }else{sites.querySelector("div").replaceChildren();config="";groups.replaceChildren();initialized=false}
   const events=d.events.filter(e=>e.open||e.id===archive);
   options($("past"),(d.archive||[]).map(a=>[a.id,a.site+" · "+new Date(a.opened).toLocaleString()]),"Active / Activos");
   $("past").parentElement.hidden=!d.full;
   options($("shop"),events.filter(e=>archive?!e.open:e.open).map(e=>[e.id,e.site]),"All / Todos");
   const selected=events.filter(e=>(archive?e.id===archive:e.open)&&(!$("shop").value||e.id===$("shop").value));
   event=selected.length===1?selected[0]:null;
   $("drillClose").hidden=!d.full||!event?.open;$("drillPrint").hidden=!event;
   $("drillSite").textContent=event?[event.site,event.shift,event.open?"Open / Abierto":"Closed / Cerrado"].join(" · "):selected.length?"Overall / Vista general":"No assigned drill / Sin simulacro asignado";
   const all=selected.flatMap(e=>e.rows.map(r=>({...r,e,points:d.sites?.find(s=>s.id===e.sid)?.points||[]})));
   const point=r=>r.points.find(p=>p.id===r.point)?.label||String(r.point||"—");
   const keys={pointFilter:r=>r.e.site+" · "+point(r),deptFilter:r=>r.department||"—",leadFilter:r=>r.crew};
   for(const [id,get] of Object.entries(keys))options($(id),[...new Set(all.map(get))].sort().map(x=>[x,x]),"All / Todos");
   const rows=all.filter(r=>Object.entries(keys).every(([id,get])=>!$(id).value||get(r)===$(id).value));
   const group=r=>[keys.pointFilter(r),keys.deptFilter(r),r.crew].join(" / ");
   rows.sort((a,b)=>group(a).localeCompare(group(b)));
   const claims=rows.filter(r=>r.type==="Claim"),expected=rows.filter(r=>r.type!=="Claim");
   const tally=(arr,k)=>arr.filter(r=>r.status===k).length;
   const totals=new Map();
   for(const r of rows){
    const g=group(r),t=totals.get(g)||{qr:0,verified:0};
    if(r.type==="Claim")t.qr++;
    else if(r.status==="confirmed")t.verified++;
    totals.set(g,t);
   }
   $("drillCounts").textContent=["Filtered / Filtrados · Expected / Esperados "+expected.length,
    ...["confirmed","missing","unknown","assist"].map(k=>statuses[k]+" · "+tally(expected,k)),
    "QR submissions / Envíos QR "+claims.length+" · QR only / Solo QR · "+tally(claims,"reported")+" · "+statuses.duplicate+" "+tally(claims,"duplicate"),
    ...Array.from(totals,([g,t])=>g+" · QR "+t.qr+" · Verified / Verificados "+t.verified)].join("\n");
   const names=new Map();
   for(const r of all)if(r.type==="Claim"){const key=r.name.toLowerCase().replace(/\s+/g," ");names.set(key,(names.get(key)||0)+1)}
   const cards=new Map([...list.children].map(card=>[card.dataset.id,card])),visible=new Set(rows.map(r=>r.id));
   for(const [id,card] of cards)if(!visible.has(id))card.remove();
   let index=0;
   for(const r of rows){
    const e=r.e,claim=r.type==="Claim",dup=claim&&names.get(r.name.toLowerCase().replace(/\s+/g," "))>1;
    let card=cards.get(r.id);
    if(!card){card=document.createElement("article");card.dataset.id=r.id;list.append(card)}
    if(list.children[index]!==card)list.insertBefore(card,list.children[index]);index++;
    if(card.dataset.version===r.rev+":"+e.open+":"+dup && (!e.open||card.querySelector("form")))continue;
    if(card.querySelector("form details[open]"))error.textContent="Updated elsewhere. Review before correcting. / Hubo cambios. Revisa antes de corregir.";
    card.dataset.version=r.rev+":"+e.open+":"+dup;
    card.innerHTML=`<strong>${esc(r.name)} · ${esc(r.crew)} · ${esc(r.type)}</strong>
    <p>${statuses[r.status]} · ${esc(point(r))} · ${r.at?esc(new Date(r.at).toLocaleString()):"—"} · ${esc(r.location)}</p>
    ${dup?"<b>Possible duplicate / Posible duplicado</b>":""}
    <details><summary>History / Historial</summary>${r.history.map(h=>`<p>${esc(new Date(h.at).toLocaleString())} · ${h.actor} · P${h.from} → P${h.point} · ${statuses[h.status]} · ${esc(h.reason)} · ${esc(h.location)}</p>`).join("")}</details>`;
    if(!e.open)continue;
    const form=document.createElement("form");
    form.innerHTML=`<details><summary>Roll call / Pasar lista</summary>
      <label>Status / Estado<select name="outcome" required><option value="">Choose / Elige</option>${(claim?["linked","duplicate","reported","unknown","assist"]:["confirmed","missing","unknown","assist"]).map(k=>`<option value="${k}">${statuses[k]}</option>`).join("")}</select></label>
      <label>Point / Punto<select name="point"><option value="0">—</option>${r.points.filter(p=>p.enabled).map(p=>`<option value="${p.id}">${esc(p.label)}</option>`).join("")}</select></label>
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
   try{const d=await api("view",{archive:archive||null});show(d);last=Date.now();loadedAt=Date.parse(d.now)}
   catch(err){
    last=0;
    if(active()&&err.denied){
     latest=null;config='';for(const el of filters.querySelectorAll('select,option')){el.replaceChildren();delete el.dataset.options}setup.querySelector('[name=site]').replaceChildren();list.replaceChildren();groups.replaceChildren();setup.hidden=true;initialized=false;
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
