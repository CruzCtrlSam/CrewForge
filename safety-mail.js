function mailCsv(text) {
  // RFC-style quoted fields, including escaped quotes and commas.
  const rows=[],row=[];
  let field="",quoted=false;
  text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n")+"\n";
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted && text[i+1]==='"'){field+='"';i++}
      else quoted=!quoted;
    }else if(!quoted && (c===","||c==="\n")){
      row.push(field.trim());field="";
      if(c==="\n"){
        if(row.some(Boolean))rows.push([...row]);
        row.length=0;
      }
    }else field+=c;
  }
  if(quoted || rows.shift()?.join(",").toLowerCase()!=="name,work,personal,groups" ||
     rows.some(r=>r.length!==4) || rows.length>500 || !rows.length) throw Error("CSV");
  return rows.map(([name,work,personal,groups])=>({name,work,personal,
    preferred:work?"work":"personal",groups:groups.toLowerCase().split(";").map(g=>g.trim()).filter(Boolean)}));
}

// Only hold private addresses while this Safety dialog is open.
function safetyMailAllowed() {
  if (isValorPlatformOwner()) return true;
  return state.auth?.role === "Safety" && state.selectedRole === "Safety" &&
    state.auth.companyCode === state.companyCode && !state.auth.platformOwner;
}
function safetyMailButton(kind, id="") {
  if (!safetyMailAllowed()) return "";
  const label=kind==="employee"?t("Employee email","Correo del empleado"):
    kind==="general"?t("Email & contacts","Correo y contactos"):t("Email form","Enviar formulario");
  return `<button type="button" class="secondary-action" data-mail-kind="${kind}" data-mail-id="${escapeHtml(id)}">${label}</button>`;
}
document.addEventListener("click",event=>{
  const button=event.target.closest("[data-mail-kind]");
  if(button && safetyMailAllowed()) openSafetyMail(button.dataset.mailKind,button.dataset.mailId);
});

function openSafetyMail(kind,formId,draft){
  if(!safetyMailAllowed() || document.getElementById("safetyMail"))return;
  const company=state.companyCode, uid=state.auth.uid, area=state.selectedArea;
  const form=kind==="form"?state.safetyForms.find(f=>f.id===formId && f.area===area):null;
  const record=kind==="annual"?annualEvaluationRecords().find(r=>r.id===formId && r.area===area):null;
  if(kind==="form"&&!form || kind==="annual"&&!record)return;
  const annual=record?{...record,type:"Annual Evaluation",checklist:annualEvaluationItems(record.topic).map(q=>({
    question:q.en+" / "+q.es,response:record.answers[q.key]||"—"}))}:null;
  const esc=escapeHtml;
  const split=s=>s.split(/[,;\n]/).map(x=>x.trim().toLowerCase()).filter(Boolean);
  const dialog=document.createElement("dialog");
  dialog.id="safetyMail";
  dialog.className="accident-email-dialog";
  dialog.setAttribute("aria-labelledby","mailTitle");
  dialog.innerHTML=`
    <style>
    #safetyMail {width:min(740px,96vw);max-height:92dvh;overflow:auto;color:#10233a;background:white;border:0;border-radius:16px;padding:20px}
    #safetyMail::backdrop {background:#06162dcc}
    #safetyMail :is(label,details,summary,p) {display:block;margin:10px 0;overflow-wrap:anywhere}
    #safetyMail summary {cursor:pointer;font-weight:700;color:#065f53}
    #safetyMail details {border:1px solid #c7d8e2;border-radius:12px;padding:0 12px}
    #safetyMail [hidden] {display:none}
    #safetyMail input[type=checkbox]{width:auto;min-height:0}
    #safetyMail output {display:block;color:#813610;margin-top:10px}
    #safetyMail select,#safetyMail input {max-width:100%}
    </style>
    <div class="split"><h2 id="mailTitle">${t("Safety email","Correo de Seguridad")}</h2>
    <button type="button" class="secondary-action" id="mailClose">Close / Cerrar</button></div>
    <p>${esc(company)} · safety@crewforgeapp.com</p>
    <details id="book"><summary>＋ Address book & groups / Contactos y grupos</summary>
      <input id="findContact" type="search" placeholder="Search / Buscar" aria-label="Search contacts / Buscar contactos">
      <label>Contact / Contacto<select id="contactId"></select></label>
      <form id="contactEdit" autocomplete="off">
        <label>Employee / Empleado<select name="employee"></select></label>
        <label>Name / Nombre<input name="display" required maxlength="120"></label>
        <label>Work email / Correo laboral<input type="email" name="work"></label>
        <label>Personal email / Correo personal<input type="email" name="personal"></label>
        <label>Preferred / Preferido<select name="preferred"><option value="work">Work / Laboral</option><option value="personal">Personal</option></select></label>
        <label>Groups, comma separated / Grupos separados por comas<input name="groups" placeholder="Skids, Supervisors"></label>
        <div class="action-row"><button class="primary-action">Save / Guardar</button>
        <button type="button" id="removeContact" class="danger-action">Remove / Eliminar</button></div>
      </form>
      <label>Import CSV · 500 contacts max / Importar CSV · máximo 500 contactos
        <input type="file" accept=".csv" id="mailCsv">
      </label>
      <p>CSV: name,work,personal,groups<br>Example / Ejemplo: Alex,alex@example.com,,Skids;Supervisors</p>
    </details>
    <form id="compose" autocomplete="off">
      <div class="action-row"><label>Saved address or group / Contacto o grupo<select id="saved"></select></label>
      <label>Add to / Agregar a<select id="target"><option>To</option><option>CC</option><option>BCC</option></select></label>
      <button type="button" class="secondary-action" id="addAddress">Add / Agregar</button></div>
      <label>To / Para<input name="to" type="email" multiple required></label>
      <label>CC<input name="cc" type="email" multiple></label>
      <label>BCC / CCO<input name="bcc" type="email" multiple></label>
      <label>Subject / Asunto<input name="subject" maxlength="180" required></label>
      <label>Message / Mensaje<textarea name="message" rows="4" maxlength="12000" required></textarea></label>
      ${formId?'<p>✓ PDF included / PDF incluido</p>':""}
      ${form?.files?.length?`<label>Include supporting files? / ¿Incluir archivos adjuntos?
        <select id="include" required><option value="">Choose / Seleccione</option><option value="no">No</option><option value="yes">Yes / Sí</option></select></label>
        <fieldset id="files" hidden><legend>Select files / Seleccione archivos</legend>
        ${form.files.map(f=>`<label><input type="checkbox" name="file" value="${esc(f.id)}"> ${esc(f.name)}</label>`).join("")}</fieldset>`:""}
      <button id="mailSend" class="primary-action" disabled>Review & send / Revisar y enviar</button>
    </form>
    <output id="mailFeedback" role="status"></output>
    <details><summary>＋ History · Last 50 / Historial · Últimos 50</summary><div id="history"></div></details>`;
  document.body.append(dialog);
  const el=id=>dialog.querySelector("#"+id);
  const edit=el("contactEdit").elements, compose=el("compose").elements;
  const note=msg=>{el("mailFeedback").textContent=msg};
  let data, selections=[], busy=false;
  const valid=()=>dialog.isConnected && safetyMailAllowed() && state.companyCode===company && state.auth.uid===uid && state.selectedArea===area;
  const errors={invalid:"Check addresses, duplicates, selected files and size / Revise direcciones, duplicados, archivos y tamaño",
    limit:"Hourly limit reached / Límite por hora alcanzado",status:"Delivery status unavailable / Estado no disponible",
    history:"Check history before retrying / Revise el historial antes de reintentar",unconfigured:"Email not configured / Correo sin configurar"};
  async function request(action,params={}){
    if(!valid())throw Error();
    const {data,error}=await cloud.functions.invoke("safety-mail",{body:{action,company,formId,area,kind,...params}});
    if(!valid()||error||!data||data.error)throw Error(errors[data?.error]||"");
    return data;
  }
  async function run(fn){
    if(busy)return;
    busy=true; note("Working… / Procesando…");
    el("compose").inert=el("book").inert=true;
    try{await fn()}catch(e){note(Object.values(errors).includes(e.message)?e.message:"Unable to confirm. Check history before retrying. / No se pudo confirmar. Revise el historial antes de reintentar.")}
    finally{busy=false;el("compose").inert=el("book").inert=false}
  }
  el("mailClose").onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  const employeeKey=p=>JSON.stringify([p.area,p.profileContactName||p.name]);
  edit.employee.add(new Option("Other contact / Otro contacto",""));
  for(const p of state.people)edit.employee.add(new Option(p.name+" · "+(areas[p.area]?.label||p.area),employeeKey(p)));
  function fill(c){
    el("contactId").value=c?.id||"";
    edit.employee.value=c?.employee||"";
    edit.display.value=c?.name||"";
    edit.work.value=c?.work||"";
    edit.personal.value=c?.personal||"";
    edit.preferred.value=c?.preferred||"work";
    edit.groups.value=c?.groups.join(", ")||"";
    el("removeContact").hidden=!c;
  }
  function directory(){
    const select=el("contactId");
    select.replaceChildren(new Option("New contact / Nuevo contacto",""));
    for(const c of data.contacts)if([c.name,c.work,c.personal,...c.groups].join(" ").toLowerCase().includes(el("findContact").value.toLowerCase()))
      select.add(new Option(c.name+" · "+c[c.preferred],c.id));
    fill();
  }
  el("mailCsv").onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    e.target.value="";
    try{
      if(file.size>500000)throw Error();
      const entries=mailCsv(await file.text());
      if(confirm("Add contacts / Agregar contactos: "+entries.length+"?"))
        run(async()=>{await request("import",{entries});await refresh();note("Imported / Importados")});
    }catch{note("Check CSV format / Verifique el formato CSV")}
  };
  el("findContact").oninput=directory;
  el("contactId").onchange=e=>fill(data.contacts.find(c=>c.id===e.target.value));
  edit.employee.onchange=()=>{
    const key=edit.employee.value;
    const existing=data.contacts.find(c=>c.employee===key);
    if(existing)return fill(existing);
    if(key)edit.display.value=state.people.find(p=>employeeKey(p)===key)?.name || JSON.parse(key)[1];
  };
  async function refresh(){
    data=await request("list");
    el("findContact").value="";
    directory();
    const groupNames=new Set(data.contacts.flatMap(c=>c.groups));
    selections=[];
    el("saved").replaceChildren(new Option("Select / Seleccione",""));
    function choice(label,values){el("saved").add(new Option(label,String(selections.push(values)-1)))}
    for(const g of groupNames)choice("Group / Grupo · "+g,data.contacts.filter(c=>c.groups.includes(g)).map(c=>c[c.preferred]));
    for(const c of data.contacts)for(const field of [c.preferred,c.preferred==="work"?"personal":"work"])
      if(c[field])choice(c.name+" · "+c[field], [c[field]]);
    el("mailSend").disabled=!data.ready;
    el("history").innerHTML=data.history.map(h=>`<p><strong>${esc(h.subject)}</strong> · ${esc(h.status)}<br>${esc(h.sender_email)} · ${esc(new Date(h.created_at).toLocaleString())}<br>${esc(Object.entries(h.recipients).map(([k,v])=>k+": "+v.join(", ")).join(" · "))}<br>${esc(h.files.join(", "))}</p>
      ${h.provider_id?`<button class="secondary-action" data-delivery="${esc(h.id)}">Check delivery / Verificar entrega</button>`:""}`).join("")||"No messages / Sin mensajes";
    note(data.ready?"":errors.unconfigured);
  }
  el("history").onclick=e=>{
    const id=e.target.dataset.delivery;
    if(id)run(async()=>{await request("status",{id});await refresh()});
  };
  el("contactEdit").onsubmit=e=>{
    e.preventDefault();
    const contact=Object.fromEntries(new FormData(e.target));
    contact.name=contact.display;contact.groups=split(contact.groups);
    if(!contact[contact.preferred])contact.preferred=contact.work?"work":"personal";
    run(async()=>{await request("save",{contact,id:el("contactId").value});await refresh();note("Saved / Guardado")});
  };
  el("removeContact").onclick=()=>{
    if(confirm("Remove contact? / ¿Eliminar contacto?"))run(async()=>{await request("remove",{id:el("contactId").value});await refresh()});
  };
  el("addAddress").onclick=()=>{
    const selected=selections[el("saved").value];
    if(!selected)return;
    const target=compose[el("target").value.toLowerCase()];
    target.value=[...new Set([...split(target.value),...selected])].join(",");
  };
  if(kind==="general" && draft){compose.subject.value=draft.subject;compose.message.value=draft.message;}
  if(formId){
    compose.subject.value=[form?.type||annual?.type||"Safety audit",form?.date||annual?.date,formId].filter(Boolean).join(" · ");
    compose.message.value="Please review the attached form. / Revise el formulario adjunto.";
  }
  if(el("include"))el("include").onchange=()=>{el("files").hidden=el("include").value!=="yes"};
  el("compose").onsubmit=e=>{
    e.preventDefault();
    if(!data?.ready||busy)return;
    const payload={id:crypto.randomUUID(),subject:compose.subject.value,message:compose.message.value,annual,
      to:split(compose.to.value),cc:split(compose.cc.value),bcc:split(compose.bcc.value)};
    const all=[...payload.to,...payload.cc,...payload.bcc];
    if(all.length>50||new Set(all).size!==all.length)return note("Maximum 50 unique recipients / Máximo 50 destinatarios únicos");
    payload.confirmed=all.filter(a=>company!=="VALOR"||!["valorsteelco.com","reliablerebar.com"].includes(a.split("@")[1]));
    const files=el("include")?.value==="yes"?[...el("files").querySelectorAll(":checked")]:[];
    if(el("include")?.value==="yes"&&!files.length)return note("Choose files / Seleccione archivos");
    payload.fileIds=files.map(f=>f.value);
    const summary=[payload.confirmed.length?"EXTERNAL / EXTERNO: "+payload.confirmed.join(", "):"",
      "To: "+payload.to.join(", "),"CC: "+payload.cc.join(", "),"BCC: "+payload.bcc.join(", "),payload.subject,draft?payload.message:"",
      formId?"CrewForge-Safety.pdf":"",...files.map(f=>f.parentElement.textContent),"Send now? / ¿Enviar ahora?"];
    if(!confirm(summary.filter(Boolean).join("\n")))return;
    run(async()=>{
      const result=await request("send",payload);
      if(result.status==="accepted"){el("compose").reset();if(el("files"))el("files").hidden=true}
      await refresh();
      note(result.status==="accepted"?"Accepted for sending / Aceptado para envío":result.status==="rejected"?"Rejected / Rechazado":"Unknown. Check history. / Estado desconocido. Revise el historial.");
    });
  };
  dialog.showModal();
  run(async()=>{
    await refresh();
    if(kind==="employee"){
      el("book").open=true;
      edit.employee.value=employeeKey(selectedEmployeeProfile());
      edit.employee.onchange();
    }
  });
}
