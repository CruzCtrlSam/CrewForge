// Toolbox Talk / training attendance. A daily roster is one company + department
// + date; shift and supervisor stay on individual signed entries.
function toolboxTalksForeman() {
  return state.auth?.role === "Foreman" ? (state.auth.employeeName || state.auth.name || "") : "";
}
function toolboxCanEdit() {
  return state.auth?.role === "Safety" || Boolean(state.auth?.platformOwner && state.companyCode === "VALOR");
}
const toolboxDepartments = ["rebarFab","solarPiles","skids","rebarInstall"];
function toolboxCorrectionSnapshot(row) {
  return {area:row.area,date:row.sheet_date,shift:row.shift,foreman:row.foreman,name:row.worker_name,topics:Array.isArray(row.topics)?row.topics:[]};
}
function toolboxDepartmentOptions(selected) {
  return toolboxDepartments.map(a=>`<option value="${a}" ${a===selected?"selected":""}>${escapeHtml(areas[a]?.label||a)}</option>`).join("");
}
function toolboxCorrectionForm(row,index) {
  const H=escapeHtml;
  return `<details class="document-card section-gap" data-edit-attendee="${index}">
    <summary>${t("Edit attendee","Editar asistente")}</summary>
    <p class="sub">${t("Correct a name typo or move the entry to the right roster. The original signature stays attached; do not replace the person who signed.","Corrija el nombre o mueva el registro a la lista correcta. La firma original se conserva; no cambie la identidad de quien firmó.")}</p>
    <div class="form-grid section-gap">
      <label>${t("Name","Nombre")}<input data-correct-name maxlength="120" value="${H(row.worker_name)}"></label>
      <label>${t("Department","Departamento")}<select data-correct-area>${toolboxDepartmentOptions(row.area)}</select></label>
      <label>${t("Date","Fecha")}<input data-correct-date type="date" value="${H(row.sheet_date)}"></label>
      <label>${t("Shift","Turno")}<select data-correct-shift><option value="Day" ${row.shift==="Day"?"selected":""}>Day / Día</option><option value="Night" ${row.shift==="Night"?"selected":""}>Night / Noche</option></select></label>
      <label>${t("Supervisor","Supervisor")}<select data-correct-foreman disabled><option value="">${t("Loading…","Cargando…")}</option></select></label>
      <label data-correct-other-wrap hidden>${t("Supervisor not listed","Supervisor no aparece")}<input data-correct-other maxlength="120"></label>
      <label>${t("Reason for correction","Motivo de la corrección")}<input data-correct-reason maxlength="500" placeholder="${t("Wrong department, typo…","Departamento incorrecto, error de escritura…")}"></label>
    </div>
    <p><strong>${t("Topics covered","Temas de la charla")}</strong></p><div data-correct-topics></div>
    <button class="primary-action table-action" type="button" data-correct-save disabled>${t("Save correction","Guardar corrección")}</button>
  </details>`;
}
async function toolboxBindCorrection(panel,row,ctx,active,refresh) {
  const field=key=>panel.querySelector("[data-correct-"+key+"]");
  const area=field("area"), foreman=field("foreman"), other=field("other"), wrap=field("other-wrap"), save=field("save");
  let request=0, started=false;
  const topicPicker=ToolboxTopics.mount(field("topics"),row.topics||[]);
  function syncOther(){wrap.hidden=foreman.value!=="__other__";if(wrap.hidden)other.value="";}
  async function load(){
    const token=++request, selected=area.value;
    save.disabled=true;foreman.disabled=true;
    foreman.innerHTML="<option value=''>Loading… / Cargando…</option>";syncOther();
    try{
      const {data,error}=await cloud.rpc("list_toolbox_foremen",{p_company:ctx.companyCode,p_area:selected});
      if(token!==request||!active()||!panel.isConnected)return;
      if(error||!Array.isArray(data))throw Error("Unable to load supervisors");
      const names=data.map(entry=>entry.name);
      const original=selected===row.area?row.foreman:"";
      if(original&&!names.includes(original))names.push(original);
      foreman.innerHTML='<option value="">'+t("Choose","Seleccione")+'</option>'+names.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")+'<option value="__other__">'+t("Not listed","No aparece")+'</option>';
      foreman.value=original;foreman.disabled=false;save.disabled=false;syncOther();
    }catch{
      if(token!==request||!active())return;
      foreman.innerHTML='<option value="">'+t("Re-select department to retry","Seleccione el departamento de nuevo")+'</option>';
      showToast(t("Could not load supervisors","No se pudo cargar la lista"));
    }
  }
  area.addEventListener("change",load);foreman.addEventListener("change",syncOther);
  panel.addEventListener("toggle",()=>{if(panel.open&&!started){started=true;void load();}});
  save.onclick=async()=>{
    if(!active()||!toolboxCanEdit()||save.disabled)return;
    const name=field("name").value.trim(), date=field("date").value, shift=field("shift").value, reason=field("reason").value.trim();
    const supervisor=foreman.value==="__other__"?other.value.trim():foreman.value;
    const destination=area.value;
    if(name.length<2||supervisor.length<2||!date||date>localDateInputValue()||!reason)return showToast(t("Complete the correction and reason","Complete la corrección y el motivo"));
    if(name!==row.worker_name&&!window.confirm(t("Confirm this only corrects the signer's name, not their identity.","Confirme que solo corrige el nombre de quien firmó, no su identidad.")))return;
    save.disabled=true;
    try{
      const {data,error}=await cloud.rpc("correct_toolbox_attendee",{p_company:ctx.companyCode,p_attendee:row.id,p_before:toolboxCorrectionSnapshot(row),p_area:destination,p_date:date,p_shift:shift,p_foreman:supervisor,p_name:name,p_reason:reason,p_topics:topicPicker.values});
      if(error||data!==row.id)throw Error("Not confirmed");
      if(active())await refresh(destination===ctx.area?date:row.sheet_date);
      showToast(destination===ctx.area?t("Correction saved","Corrección guardada"):t("Moved to correct department","Registro movido al departamento correcto"));
    }catch{showToast(t("Correction not confirmed. Refresh and try again.","No se confirmó la corrección. Actualice e intente de nuevo."));}
    finally{save.disabled=false;}
  };
}
function toolboxTopicText(row){return ToolboxTopics.summary(row.topics);}
function toolboxAllTopics(rows){return [...new Set(toolboxActiveRows(rows).flatMap(r=>Array.isArray(r.topics)?r.topics:[]))].join("; ");}
function toolboxSheetKey(s) { return JSON.stringify([s.sheet_date, s.area]); }
function toolboxSignature(value) {
  return typeof value === "string" && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value) ? value : "";
}
function toolboxActiveRows(rows) { return rows.filter(row => !row.voided_at); }
function toolboxGroupedSheets(rows, meta) {
  rows = toolboxActiveRows(rows); meta = toolboxActiveRows(meta);
  const groups = new Map();
  for (const item of [...meta, ...rows]) {
    const key = toolboxSheetKey(item);
    if (!groups.has(key)) groups.set(key, { date: item.sheet_date, area: item.area, rows: [], meta: {} });
  }
  for (const row of rows) groups.get(toolboxSheetKey(row)).rows.push(row);
  for (const item of meta) groups.get(toolboxSheetKey(item)).meta = item;
  return [...groups.values()].sort((a,b) => b.date.localeCompare(a.date));
}
function renderToolboxTalks() {
  const area = areas[state.selectedArea]?.label || state.selectedArea || "";
  return `<section class="panel">
    <h2>${t("Training & Toolbox Talk Attendance", "Asistencia a capacitación y charlas de seguridad")} — ${escapeHtml(area)}</h2>
    <p>${toolboxTalksForeman() ? t("Showing only your crew's entries.", "Solo se muestran los registros de su cuadrilla.") : t("One daily roster per department, including all shifts and supervisors.", "Una lista diaria por departamento, incluyendo todos los turnos y supervisores.")}</p>
    <div class="document-card section-gap">
      <h3>${t("Standing sign-in QR", "QR de registro")}</h3>
      <p class="sub">${t("Post this at the training. Workers scan it, choose their department, shift, supervisor and date, enter their name and sign.", "Coloque el código en la capacitación. Cada trabajador elige departamento, turno, supervisor y fecha, escribe su nombre y firma.")}</p>
      <div id="toolboxQr" class="section-gap">${t("Loading QR…", "Cargando QR…")}</div>
    </div>
    <button class="secondary-action" type="button" id="refreshToolbox">${t("Refresh", "Actualizar")}</button>
    <div id="toolboxResults" class="section-gap" aria-live="polite">${t("Loading sign-in sheets…", "Cargando listas…")}</div>
  </section>`;
}

async function toolboxReadPages(table, companyCode, area, foreman) {
  const output = [];
  for (let offset=0; ; offset+=200) {
    let query = cloud.from(table).select("*").eq("company_code",companyCode).eq("area",area)
      .order("sheet_date",{ascending:false});
    if (table === "toolbox_signins") {
      query = query.order("created_at",{ascending:true}).order("id",{ascending:true});
      // RLS already limits foremen to their own rows (case-insensitive).
    }
    const {data,error} = await query.range(offset,offset+199);
    if (error) throw error;
    output.push(...(data || []));
    if (!data || data.length<200) return output;
  }
}

async function bindToolboxTalks(openDate = "") {
  const foreman = toolboxTalksForeman();
  const companyCode = state.companyCode, area = state.selectedArea, uid=state.auth?.uid;
  const results = $("toolboxResults"), refresh=$("refreshToolbox"), qrBox=$("toolboxQr");
  if (refresh) refresh.onclick = () => bindToolboxTalks();
  if (qrBox && typeof TrainingQRCode !== "undefined") {
    const url = `https://crewforgeapp.com/toolbox/?company=${encodeURIComponent(companyCode)}`;
    TrainingQRCode.toDataURL(url, {width:640,margin:4}).then(src => {
      if (!qrBox.isConnected) return;
      qrBox.innerHTML = `<img alt="Toolbox sign-in QR" style="display:block;width:min(100%,240px)" src="${src}">
        <a href="${src}" download="toolbox-signin-qr.png">${t("Download QR","Descargar QR")}</a> ·
        <a href="${escapeHtml(url)}" target="_blank" rel="noreferrer noopener">${t("Open sign-in page","Abrir página")}</a>`;
    }).catch(() => {qrBox.textContent=t("QR unavailable.","QR no disponible.");});
  }
  if (!results) return;
  if (!cloud || !uid) {results.textContent="Connect and sign in / Conéctese e inicie sesión";return;}
  results.textContent="Loading… / Cargando…";
  try {
    const [rows,meta,archiveResult]=await Promise.all([
      toolboxReadPages("toolbox_signins",companyCode,area,foreman),
      toolboxReadPages("toolbox_daily_sheets",companyCode,area),
      toolboxCanEdit() ? cloud.rpc("list_toolbox_archive",{p_company:companyCode,p_area:area}) : Promise.resolve({data:null})
    ]);
    if (archiveResult.error) throw archiveResult.error;
    if (!results.isConnected || state.auth?.uid!==uid || state.companyCode!==companyCode || state.selectedArea!==area) return;
    // Foremen may only export their own crew's rows, never the full department.
    const visibleMeta = foreman ? meta.filter(m=>rows.some(r=>toolboxSheetKey(r)===toolboxSheetKey(m))) : meta;
    renderToolboxSheets(results,rows,visibleMeta,{companyCode,area,uid,foreman},openDate,archiveResult.data);
  } catch { if(results.isConnected) results.textContent="Could not load attendance. Refresh to retry. / No se pudo cargar la asistencia. Actualice."; }
}

function renderToolboxSheets(container, rows, meta, ctx, openDate="", archive=null) {
  const translateNote=typeof englishNote==="function"?englishNote:()=>"";
  const groups=toolboxGroupedSheets(rows,meta), deptLabel=areas[ctx.area]?.label || ctx.area;
  const edit=toolboxCanEdit();
  const active=()=>container.isConnected && state.auth?.uid===ctx.uid && state.companyCode===ctx.companyCode && state.selectedArea===ctx.area;
  const H=escapeHtml;
  const fieldNames=[["title","Training title","Título de la capacitación",200],["location","Location","Ubicación",200],["instructor","Instructor","Instructor",120],["notes","Notes","Notas",2000]];
  const create = edit ? `<div class="document-card section-gap"><label>${t("Create daily roster","Crear lista diaria")}<input id="toolboxNewDate" type="date" value="${localDateInputValue()}"></label>
    <button class="secondary-action" type="button" id="toolboxCreate">${t("Create or open roster","Crear o abrir lista")}</button></div>`:"";
  const archivedSheets=edit?(archive?.sheets||[]):[], archivedAttendees=edit?(archive?.attendees||[]):[];
  const archiveHtml=edit? `<details class="document-card section-gap" id="toolboxArchive">
    <summary>${t("Deleted records / restore","Registros eliminados / restaurar")} (${archivedSheets.length+archivedAttendees.length})</summary>
    <p class="sub">${t("Removed records are excluded from current rosters and downloads. Signatures remain preserved for recovery.","Los registros eliminados no aparecen en las listas ni descargas. Las firmas se conservan para restaurarlas.")}</p>
    ${archivedSheets.map((m,i)=>`<div class="document-card section-gap"><strong>${H(m.date)} · ${H(m.title||"Attendance")} (${m.count} ${t("attendees","asistentes")})</strong><p>${H(m.reason||"")}</p><button class="secondary-action" type="button" data-restore-sheet="${i}">${t("Restore sheet","Restaurar lista")}</button></div>`).join("")}
    ${archivedAttendees.map((a,i)=>`<div class="document-card section-gap"><strong>${H(a.name)} · ${H(a.date)} · ${H(a.shift)}</strong><p>${H(a.reason||"")}</p><button class="secondary-action" type="button" data-restore-attendee="${i}">${t("Restore attendee","Restaurar asistente")}</button></div>`).join("")}
    ${!archivedSheets.length&&!archivedAttendees.length?t("No deleted records.","No hay registros eliminados."):""}
    </details>`:"";
  container.innerHTML = create+(groups.length ? groups.map((group,i)=>{
    const m=group.meta, count=group.rows.filter(r=>toolboxSignature(r.signature)).length;
    const form=fieldNames.map(([key,en,es,max])=>`<label>${t(en,es)}${key==="notes"?`<textarea data-sheet-field="${key}" rows="2" maxlength="${max}" ${edit?"":"readonly"}>${H(m[key]||"")}</textarea>`:`<input data-sheet-field="${key}" maxlength="${max}" value="${H(m[key]||"")}" ${edit?"":"readonly"}>`}</label>`).join("");
    const attendees=group.rows.map((r,j)=>`<li><strong>${j+1}. ${H(r.worker_name)}</strong> · ${H(r.shift)} · ${H(r.foreman)}
      <p class="sub">${H(toolboxTopicText(r)||t("Topics not recorded","Temas no registrados"))}</p>
      ${(r.topics||[]).filter(v=>typeof v==="string" && v.startsWith("Other: ")).map(v=>translateNote(v.slice(7))).join("")}
      ${r.source==="manual"?`<span class="tag">${t("Manual entry","Registro manual")}</span>`:""}
      ${toolboxSignature(r.signature)?`<img alt="Signature / Firma" style="display:block;max-width:160px;height:40px;background:white" src="${toolboxSignature(r.signature)}">`:`<span class="tag">${t("Unsigned","Sin firma")}</span>`}
      ${edit?toolboxCorrectionForm(r,j):""}
      ${edit?`<button class="secondary-action table-action" type="button" data-delete-attendee="${j}" style="color:#991b1b;border-color:#c24141;margin:6px 0 10px">${t("Delete attendee","Eliminar asistente")}</button>`:""}</li>`).join("");
    return `<details class="panel section-gap" data-sheet="${i}" ${openDate===group.date?"open":""}>
      <summary><strong>${H(group.date)}</strong> · ${H(deptLabel)} · ${group.rows.length} ${t("attendees","asistentes")} · ${count} ${t("signed","con firma")}${m.title?` · ${H(m.title)}`:""}</summary>
      ${ctx.companyCode==="VALOR"?'<img src="./assets/valor-steel-logo.png" alt="Valor Steel" style="display:block;max-width:180px;max-height:68px;margin:12px 0;background:white;padding:5px;border-radius:4px">':""}
      <div class="form-grid section-gap">${form}</div>${translateNote(m.notes)}
      <div class="action-row">
        ${edit?`<button class="primary-action table-action" type="button" data-sheet-save>${t("Save details","Guardar datos")}</button>`:""}
        <button class="secondary-action table-action" type="button" data-sheet-pdf>${t("Download PDF","Descargar PDF")}</button>
        <button class="secondary-action table-action" type="button" data-sheet-csv>${t("Download CSV","Descargar CSV")}</button>
        <button class="secondary-action table-action" type="button" data-sheet-xlsx>${t("Download Excel","Descargar Excel")}</button>
        ${edit?`<button class="secondary-action table-action" type="button" data-delete-sheet style="color:#991b1b;border-color:#c24141">${t("Delete entire sheet","Eliminar lista completa")}</button>`:""}
      </div>
      <p class="sub">${t("PDF and Excel include signature images. CSV includes signature data; a manual entry without a signature is marked unsigned.","PDF y Excel incluyen las imágenes de las firmas. CSV incluye los datos de las firmas; un registro manual sin firma aparece como no firmado.")}</p>
      <p><strong>${t("Topics recorded on this roster","Temas registrados en esta lista")}:</strong> ${H(toolboxAllTopics(group.rows)||t("Not recorded","No registrados"))}</p>
      <h4>${t("Attendance","Asistencia")} (${group.rows.length})</h4><ol style="list-style:none;padding-left:0">${attendees}</ol>
      ${edit?`<details class="document-card section-gap"><summary>${t("Add attendee","Agregar asistente")}</summary>
        <div class="form-grid section-gap">
        <label>${t("Name","Nombre")}<input data-add-name maxlength="120"></label>
        <label>${t("Shift","Turno")}<select data-add-shift><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select></label>
        <label>${t("Supervisor","Supervisor")}<input data-add-foreman maxlength="120" value="${H(group.rows[0]?.foreman||"")}"></label></div>
        <p><strong>${t("Topics covered","Temas de la charla")}</strong></p><div data-add-topics></div>
        <p class="sub">${t("Optional: have the attendee personally sign here. If absent, leave blank; the entry will be recorded as unsigned.","Opcional: el asistente debe firmar personalmente aquí. Si no está presente, deje en blanco; el registro quedará sin firma.")}</p>
        <canvas id="toolboxManualPad${i}" class="signature-pad" aria-label="Signature / Firma"></canvas>
        <button type="button" class="secondary-action" id="toolboxManualClear${i}">${t("Clear signature","Borrar firma")}</button>
        <button type="button" class="primary-action" data-add-attendee>${t("Add attendee","Agregar asistente")}</button>
        </details>`:""}
    </details>`;
  }).join("") : `<p>${t("No sign-in sheets yet.","Aún no hay listas de asistencia.")}</p>`)+archiveHtml;
  const changeAttendance=async(button,action,date,id,reason)=>{
    if(!active()||!edit)return;
    button.disabled=true;
    try {
      const {data,error}=await cloud.rpc("change_toolbox_attendance",{p_company:ctx.companyCode,p_area:ctx.area,p_date:date,p_action:action,p_attendee:id||null,p_reason:reason});
      if(error||typeof data!=="number")throw Error("Not confirmed");
      if(active())await bindToolboxTalks(action==="void_sheet"?"":date);
      showToast(action.startsWith("void_")?"Removed / Eliminado":"Restored / Restaurado");
    }catch{showToast("Unable to update attendance. Try again / No se pudo actualizar la asistencia.");}
    finally{button.disabled=false;}
  };
  const removalReason=message=>{
    const reason=window.prompt(message+"\nEnter a reason (required). / Escriba el motivo (obligatorio).","");
    if(reason===null)return "";
    if(!reason.trim()||reason.trim().length>500){showToast("Enter a reason of 1–500 characters / Escriba un motivo de 1 a 500 caracteres");return "";}
    return reason.trim();
  };
  container.querySelectorAll("[data-restore-sheet]").forEach(button=>button.onclick=()=>{
    const m=archivedSheets[Number(button.dataset.restoreSheet)];
    if(m && window.confirm("Restore this daily sheet and its archived batch? / ¿Restaurar esta lista y sus asistentes eliminados juntos?"))void changeAttendance(button,"restore_sheet",m.date,null,"Restore daily sheet");
  });
  container.querySelectorAll("[data-restore-attendee]").forEach(button=>button.onclick=()=>{
    const a=archivedAttendees[Number(button.dataset.restoreAttendee)];
    if(a && window.confirm("Restore "+a.name+" to the daily roster? / ¿Restaurar al asistente?"))void changeAttendance(button,"restore_attendee",a.date,a.id,"Restore attendee");
  });
  const newButton=$("toolboxCreate");
  if(newButton) newButton.onclick=async()=>{
    const date=$("toolboxNewDate")?.value;
    if(!active()||!date||date>localDateInputValue()) return showToast("Choose today or an earlier date / Seleccione hoy o una fecha anterior");
    if(groups.some(g=>g.date===date)) return bindToolboxTalks(date);
    if(archivedSheets.some(m=>m.date===date)){
      if(window.confirm("Reopen an empty roster for this date? Deleted attendees will remain archived. / ¿Abrir una lista vacía? Los asistentes eliminados permanecerán archivados.")) return changeAttendance(newButton,"reopen_sheet",date,null,"Open roster without restoring removed attendees");
      return;
    }
    newButton.disabled=true;
    try {
      const {error}=await cloud.from("toolbox_daily_sheets").insert({company_code:ctx.companyCode,sheet_date:date,area:ctx.area,updated_by:ctx.uid});
      if(error && error.code!=="23505") throw error;
      if(active())await bindToolboxTalks(date);
    } catch {showToast("Could not create roster / No se pudo crear la lista");}
    finally {newButton.disabled=false;}
  };
  container.querySelectorAll("[data-sheet]").forEach((details,i)=>{
    const group=groups[i], value=name=>details.querySelector(`[data-sheet-field="${name}"]`)?.value.trim()||"";
    const getMeta=()=>Object.fromEntries(fieldNames.map(([k])=>[k,value(k)]));
    const save=details.querySelector("[data-sheet-save]");
    // Save before export so the downloaded document matches the stored roster.
    const saveMeta=async()=>{
      if(!active())throw Error("Session changed");
      if(!edit)return group.meta;
      const current=getMeta();
      const {error}=await cloud.from("toolbox_daily_sheets").upsert({
        company_code:ctx.companyCode,sheet_date:group.date,area:group.area,...current,updated_by:ctx.uid,updated_at:new Date().toISOString()
      },{onConflict:"company_code,sheet_date,area"});
      if(error)throw error;
      group.meta=current;
      return current;
    };
    if(save)save.onclick=async()=>{save.disabled=true;try{await saveMeta();showToast("Details saved / Datos guardados");}catch{showToast("Could not save / No se pudo guardar");}finally{save.disabled=false;}};
    details.querySelectorAll("[data-edit-attendee]").forEach(panel=>{
      const row=group.rows[Number(panel.dataset.editAttendee)];
      if(row)void toolboxBindCorrection(panel,row,ctx,active,bindToolboxTalks);
    });
    details.querySelectorAll("[data-delete-attendee]").forEach(button=>button.onclick=()=>{
      const row=group.rows[Number(button.dataset.deleteAttendee)];
      if(!row)return;
      const reason=removalReason("Delete "+row.worker_name+" from this roster? The signature is preserved for recovery. / ¿Eliminar a esta persona de la lista?");
      if(reason)void changeAttendance(button,"void_attendee",group.date,row.id,reason);
    });
    const deleteSheet=details.querySelector("[data-delete-sheet]");
    if(deleteSheet)deleteSheet.onclick=()=>{
      const reason=removalReason("Delete the entire "+deptLabel+" sheet for "+group.date+", including all current attendees? Records can be restored. / ¿Eliminar toda la lista y los asistentes actuales?");
      if(reason)void changeAttendance(deleteSheet,"void_sheet",group.date,null,reason);
    };
    const add=details.querySelector("[data-add-attendee]");
    let pending, padBound=false;
    if(add){
      const panel=add.closest("details");
      const topicPicker=ToolboxTopics.mount(panel.querySelector("[data-add-topics]"));
      panel.addEventListener("toggle",()=>{if(panel.open&&!padBound){bindSignaturePad("toolboxManualPad"+i,"toolboxManualClear"+i,1);padBound=true;}});
      add.onclick=async()=>{
        if(!active()||!edit)return;
        const name=panel.querySelector("[data-add-name]").value.trim(),shift=panel.querySelector("[data-add-shift]").value,
          foreman=panel.querySelector("[data-add-foreman]").value.trim();
        if(name.length<2||foreman.length<2)return showToast("Enter name and supervisor / Escriba nombre y supervisor");
        const signature=signaturePadHasInk("toolboxManualPad"+i)?$("toolboxManualPad"+i).toDataURL("image/png"):"";
        const args={p_company:ctx.companyCode,p_date:group.date,p_area:group.area,p_shift:shift,p_foreman:foreman,p_name:name,p_signature:signature,p_topics:topicPicker.values};
        const fingerprint=JSON.stringify(args); if(!pending||pending.fingerprint!==fingerprint)pending={fingerprint,id:crypto.randomUUID()};
        add.disabled=true;
        try{
          await saveMeta();
          const {data,error}=await cloud.rpc("add_toolbox_attendee_with_topics",{p_id:pending.id,...args});
          if(error||data!==pending.id)throw Error("Not confirmed");
          pending=null;if(active())await bindToolboxTalks(group.date);
          showToast("Attendee added / Asistente agregado");
        }catch{showToast("Could not confirm attendee; retry / No se confirmó; vuelva a intentar");}
        finally{add.disabled=false;}
      };
    }
    for(const format of ["pdf","csv","xlsx"]){
      const btn=details.querySelector("[data-sheet-"+format+"]");
      btn.onclick=async()=>{
        btn.disabled=true;
        try {
          const saved=await saveMeta();
          // Re-read immediately before export to include workers who just signed.
          const latest=await toolboxReadPages("toolbox_signins",ctx.companyCode,ctx.area,ctx.foreman);
          if(!active())return;
          const fresh={...group,rows:toolboxActiveRows(latest).filter(r=>r.sheet_date===group.date)};
          const exported={...saved,notes:exportEnglishNote(saved.notes)};
          fresh.rows=fresh.rows.map(row=>({...row,topics:Array.isArray(row.topics)?row.topics.map(v=>v.startsWith("Other: ")?"Other: "+exportEnglishNote(v.slice(7)):v):row.topics}));
          if(format==="pdf")await downloadToolboxPdf(fresh,exported,deptLabel,ctx.companyCode);
          else if(format==="xlsx")await downloadToolboxExcel(fresh,exported,deptLabel,ctx.companyCode);
          else downloadToolboxCsv(fresh,exported,deptLabel,ctx.companyCode);
        }catch{showToast("Export failed; retry / No se pudo exportar; vuelva a intentar");}
        finally{btn.disabled=false;}
      };
    }
  });
}

function toolboxFilename(group,ext) {return "CrewForge-Training-Attendance-"+group.area+"-"+group.date+"."+ext;}
function toolboxCsvCell(value) {const s=String(value??"");return '"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';}
function toolboxDataRows(group,meta,dept,company) {
  return toolboxActiveRows(group.rows).map(r=>[company,group.date,dept,meta.title||"",meta.location||"",meta.instructor||"",meta.notes||"",r.worker_name,r.shift,r.foreman,r.source||"qr",toolboxSignature(r.signature)?"Signed":"Unsigned",toolboxSignature(r.signature),toolboxTopicText(r)]);
}
const toolboxCsvHeaders=["Company","Date","Department","Training title","Location","Instructor","Notes","Attendee","Shift","Supervisor","Source","Signature status","Signature PNG data URI","Topics covered"];
function downloadToolboxCsv(group,meta,dept,company) {
  const rows=toolboxDataRows(group,meta,dept,company);
  downloadFile(toolboxFilename(group,"csv"),"\uFEFF"+[toolboxCsvHeaders,...rows].map(row=>row.map(toolboxCsvCell).join(",")).join("\r\n"));
}
async function toolboxLogo(company) {
  if(company!=="VALOR")return null;
  const response=await fetch("./assets/valor-steel-logo.png");
  if(!response.ok)throw Error("Logo unavailable");
  return new Uint8Array(await response.arrayBuffer());
}
let toolboxPdfLoader;
function loadToolboxPdf() {
  if(window.PDFLib)return Promise.resolve(window.PDFLib);
  if(!toolboxPdfLoader) toolboxPdfLoader=new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src="./vendor/pdf-lib-1.17.1.min.js";
    script.onload=()=>resolve(window.PDFLib);script.onerror=()=>{toolboxPdfLoader=null;reject(Error("PDF unavailable"));};
    document.head.append(script);
  });
  return toolboxPdfLoader;
}
async function makeToolboxPdf(group,meta,dept,company,pdf,logoBytes) {
  group={...group,rows:toolboxActiveRows(group.rows)};
  const {PDFDocument,StandardFonts,rgb}=pdf, doc=await PDFDocument.create();
  const normal=await doc.embedFont(StandardFonts.Helvetica), bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const logo=logoBytes?await doc.embedPng(logoBytes):null;
  const ink=rgb(.06,.14,.23), muted=rgb(.34,.39,.45), line=rgb(.77,.82,.86);
  const safe=s=>String(s??"").normalize("NFC").replace(/[^\x20-\x7e\xa0-\xff\n]/g,"?");
  const wrap=(s,width,font=normal,size=10)=>{
    const out=[];for(const paragraph of safe(s).split("\n")){let current="";
      for(const word of paragraph.split(/\s+/)){let part=word;
        while(font.widthOfTextAtSize(part,size)>width){let n=1;while(n<part.length&&font.widthOfTextAtSize(part.slice(0,n+1),size)<=width)n++;if(current)out.push(current);out.push(part.slice(0,n));current="";part=part.slice(n);}
        const candidate=current?current+" "+part:part;
        if(font.widthOfTextAtSize(candidate,size)>width&&current){out.push(current);current=part;}else current=candidate;
      }out.push(current);
    }return out;
  };
  let page,y;
  const draw=(text,x,at,font=normal,size=10,color=ink)=>page.drawText(safe(text),{x,y:at,font,size,color});
  const header=()=>{
    page=doc.addPage();page.setSize(612,792);y=748;
    if(logo){const d=logo.scaleToFit(145,50);page.drawImage(logo,{x:36,y:742-d.height,...d});}
    draw("TRAINING ATTENDANCE / ASISTENCIA",logo?196:36,734,bold,15);
    draw(company+"  |  "+group.date,logo?196:36,716,normal,10,muted);
    y=682;draw("Department / Departamento: "+dept,36,y,bold,11);y-=18;
  };
  const columns=[36,61,218,279,400,576];
  const tableHead=()=>{page.drawRectangle({x:36,y:y-21,width:540,height:21,color:rgb(.90,.94,.96)});
    ["#","Attendee / Asistente","Shift / Turno","Supervisor","Signature / Firma"].forEach((h,i)=>draw(h,columns[i]+4,y-14,bold,9));y-=21;};
  const ensure=(amount,table=false)=>{if(y-amount<42){header();if(table)tableHead();}};
  header();
  for(const [label,val] of [["Title / Título",meta.title],["Location / Ubicación",meta.location],["Instructor",meta.instructor],["Notes / Notas",meta.notes]]) {
    for(const txt of wrap(label+": "+(val||"—"),540,normal,10)){ensure(14);draw(txt,36,y);y-=14;}
  }
  y-=6;draw(group.rows.length+" attendee(s)  |  "+group.rows.filter(r=>toolboxSignature(r.signature)).length+" signed",36,y,bold,10);y-=15;ensure(65);tableHead();
  for(const [i,r] of group.rows.entries()){
    const name=wrap(r.worker_name,148,normal,10), supervisor=wrap(r.foreman,113,normal,10);
    const height=Math.max(58,Math.max(name.length*12+14,supervisor.length*12+12));
    const topicLines=wrap("Topics: "+(toolboxTopicText(r)||"Not recorded"),532,normal,9);
    ensure(height+Math.min(topicLines.length*12+8,60),true);
    page.drawRectangle({x:36,y:y-height,width:540,height,borderColor:line,borderWidth:.5});
    columns.slice(1,-1).forEach(x=>page.drawLine({start:{x,y},end:{x,y:y-height},color:line,thickness:.5}));
    draw(String(i+1),40,y-14);
    name.forEach((s,j)=>draw(s,65,y-14-j*12));
    draw(r.shift,222,y-14);
    supervisor.forEach((s,j)=>draw(s,283,y-14-j*12));
    let signature=null;try{if(toolboxSignature(r.signature))signature=await doc.embedPng(r.signature);}catch{}
    if(signature){const d=signature.scaleToFit(146,33);page.drawImage(signature,{x:405,y:y-7-d.height,...d});}
    draw((signature?"Signed":"Unsigned")+(r.source==="manual"?" · Manual":""),405,y-height+10,normal,9,muted);
    y-=height;
    for(const [j,topic] of topicLines.entries()){ensure(14,true);draw(topic,40,y-11,normal,9,muted);y-=12;}
    y-=5;
  }
  for(const [i,p] of doc.getPages().entries())p.drawText("CrewForge • Attendance only / Solo asistencia • Page "+(i+1)+" of "+doc.getPageCount(),{x:36,y:22,font:normal,size:9,color:muted});
  return doc.save();
}
async function downloadToolboxPdf(group,meta,dept,company) {
  const [pdf,logo]=await Promise.all([loadToolboxPdf(),toolboxLogo(company)]);
  const bytes=await makeToolboxPdf(group,meta,dept,company,pdf,logo);
  downloadFile(toolboxFilename(group,"pdf"),bytes,"application/pdf");
}
async function downloadToolboxExcel(group,meta,dept,company){
  group={...group,rows:toolboxActiveRows(group.rows)};
  const excel=await loadRosterExcel(), workbook=new excel.Workbook(), sheet=workbook.addWorksheet("Attendance");
  const fields=[["Company",company],["Date",group.date],["Department",dept],["Title",meta.title||""],["Location",meta.location||""],["Instructor",meta.instructor||""],["Notes",meta.notes||""],["Topics recorded",toolboxAllTopics(group.rows)]];
  if(company==="VALOR"){
    const data=await toolboxLogo(company), logo=workbook.addImage({base64:"data:image/png;base64,"+btoa(String.fromCharCode(...data)),extension:"png"});
    sheet.addImage(logo,{tl:{col:0,row:0},ext:{width:142,height:49}});sheet.getRow(1).height=39;
  }
  fields.forEach(([k,v])=>sheet.addRow([k,v]));
  sheet.addRow(["Name","Shift","Supervisor","Source","Signature status","Signature","Topics covered"]);
  sheet.columns=[{width:32},{width:14},{width:28},{width:14},{width:18},{width:30},{width:75}];
  for(const r of group.rows){
    const src=toolboxSignature(r.signature),row=sheet.addRow([r.worker_name,r.shift,r.foreman,r.source||"qr",src?"Signed":"Unsigned","",toolboxTopicText(r)]);
    row.getCell(7).alignment={wrapText:true,vertical:"top"};
    row.height=Math.max(38,Math.ceil(toolboxTopicText(r).length/70)*15);
    if(src){const image=workbook.addImage({base64:src,extension:"png"});sheet.addImage(image,{tl:{col:5,row:row.number-1},ext:{width:165,height:44}});}
  }
  downloadFile(toolboxFilename(group,"xlsx"),await workbook.xlsx.writeBuffer(),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}


// Register the attendance tab in the existing Safety navigation after the
// application initializes its navigation groups. No changes to core app data.
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
  if (typeof workspaceNavGroups === "undefined") return;
  const safety = workspaceNavGroups.find(group => group[3] === "safety");
  if (safety && !safety[2].includes("toolboxTalks")) safety[2].push("toolboxTalks");
  if (typeof state !== "undefined" && state.auth && state.selectedArea &&
      availableTabs().some(([id])=>id==="toolboxTalks") &&
      !document.querySelector('[data-tab="toolboxTalks"]')) render();
}, {once:true});
