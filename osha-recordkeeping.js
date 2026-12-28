const oshaAreas = ["rebarFab", "solarPiles", "skids", "rebarInstall"];
const oshaEmployer = { name: "Valor Steel", street: "224 Capital Ln", city: "Rhome", state: "TX", zip: "76078" };
const oshaReasons = [
  ["medical", "Medical treatment beyond first aid (e.g., stitches)", "Tratamiento medico mas alla de primeros auxilios (p. ej., suturas)"],
  ["away", "Days away from work", "Dias fuera del trabajo"],
  ["restricted", "Restricted work or job transfer", "Trabajo restringido o traslado"],
  ["consciousness", "Loss of consciousness", "Perdida del conocimiento"],
  ["diagnosis", "Significant diagnosed injury or illness", "Lesion o enfermedad significativa diagnosticada"],
  ["death", "Death", "Fallecimiento"],
  ["other", "Other OSHA recording criterion", "Otro criterio de OSHA"]
];
const oshaOutcomes = ["Death", "Days away from work", "Job transfer or restriction", "Other recordable cases"];
const oshaTypes = ["Injury", "Skin Disorder", "Respiratory Cond", "Poisoning", "Hearing Loss", "All other"];
const oshaTotals = [
  ["Death Total", "Total Deaths Summary"], ["Days away from work Total", "Days away from work Summary"],
  ["Job transfer or restriction Total", "Job transfer or restriction Summary"], ["Other recordable cases Total", "Other recordable cases Summary"],
  ["Number of days injured or ill away from work Total", "Number of days injured or ill away from work Summary"],
  ["On job transfer or restriction Total", "On job transfer or restriction Summary"], ["Injury Total", "Injury Summary"],
  ["Skin Disorder Total", "Skin Disorder Summary"], ["Respiratory Cond Total", "Respiratory Cond Summary"],
  ["Poisoning Total", "Poisoning Summary"], ["Hearling Loss Total", "Hearing Loss Summary"], ["All other Total", "All other Summary"]
];
const osha301Fields = [
  "Completed by", "Title", "Phone", "Date", "Address Street", "Address City", "Address State", "Address Zip",
  "DOB", "Date Hired", "Gender", "Name of Doctor", "Facility Name", "Facility Address Street", "Facility Address City",
  "Facility Address State", "Facility Address Zip", "ER", "Hospitalized", "Time employee began work",
  "Time Employee Began Work AMPM", "Time of event", "Time of Event AMPM", "Activity Prior to Event", "What Happened",
  "Describe Injury or Illness", "What Harmed Employee", "Death Date"
];
const osha301Options = { Gender: ["Male", "Female"], ER: ["Yes", "No"], Hospitalized: ["Yes", "No"],
  "Time Employee Began Work AMPM": ["AM", "PM"], "Time of Event AMPM": ["AM", "PM", "Unsure"] };

function oshaRemoval(record) {
  const last = record.osha?.logHistory?.at(-1);
  return last?.operation === "remove" ? last : null;
}

function oshaLogCases(records, year) {
  return records.filter(r => r.type === "Accident Report" && r.recordability === "recordable" && !oshaRemoval(r) &&
    oshaAreas.includes(r.area) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date.startsWith(year + "-"));
}

function oshaRemovedCases(records, year) {
  return records.filter(r => oshaRemoval(r) && r.date?.startsWith(year + "-"));
}

function oshaCaseNumber(records) {
  return String(Math.max(0, ...records.map(r => Number(r.osha?.number) || 0)) + 1);
}

function oshaCounts(records) {
  const sum = key => records.reduce((n, r) => n + (Number(r.osha[key]) || 0), 0);
  return [...oshaOutcomes.map(key => records.filter(r => r.osha.outcome === key).length),
    sum("away"), sum("restricted"), ...oshaTypes.map(key => records.filter(r => r.osha.category === key).length)];
}

function oshaDate(value) {
  const parts = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return parts ? `${parts[2]}/${parts[3]}/${parts[1]}` : value;
}

function oshaEmployee(record) {
  return record.osha?.employee ?? record.accident?.employee ?? "";
}

async function buildOshaPdf(pdf, bytes, kind, year, records, settings = {}) {
  const page = { "300": 6, "300A": 7, "301": 9 }[kind];
  if (page === undefined || (kind === "301" && records.length !== 1)) throw Error("Invalid OSHA export.");
  const result = await pdf.PDFDocument.create();
  const groups = kind === "300" ? Array.from({ length: Math.max(1, Math.ceil(records.length / 10)) },
    (_, i) => records.slice(i * 10, i * 10 + 10)) : [records];
  for (const rows of groups) {
    const source = await pdf.PDFDocument.load(bytes);
    const form = source.getForm();
    // The packet also contains hidden Adobe page templates with no live page reference.
    const targetPage = source.getPage(page);
    const fields = form.acroForm.normalizedEntries().Fields;
    const printable = new Set();
    for (const field of form.getFields()) {
      if (field instanceof pdf.PDFButton || !field.acroField.getWidgets().some(widget => widget.P() === targetPage.ref)) continue;
      for (let node = field.acroField; node; node = node.getParent()) printable.add(node.ref);
    }
    for (let i = fields.size() - 1; i >= 0; i--) if (!printable.has(fields.get(i))) fields.remove(i);
    function write(name, value) {
      if (value === undefined || value === null || value === "") return;
      const field = form.getField(name);
      if (field instanceof pdf.PDFRadioGroup) field.select(value);
      else {
        field.removeMaxLength();
        field.setText(String(value));
      }
    }
    if (kind === "300") {
      for (const [key, value] of Object.entries({ Year: year.slice(-2), "Establishment name": oshaEmployer.name,
        City: oshaEmployer.city, State: oshaEmployer.state })) write("Log of Injury/Illness " + key, value);
      rows.forEach((r, i) => {
        const index = i + 1, data = r.osha;
        const values = { "Case No.": data.number, "Employee's Name": data.privacy ? "Privacy case" : oshaEmployee(r),
          "Job Title": data.job, "Where the Event Occurred": data.location,
          "Date of injury or Illness month": r.date.slice(5, 7), "Date of injury or illness day": r.date.slice(8),
          "Injury or Illness Description": data.description, "Number of days injured or ill away from work": data.away,
          "On job transfer or restriction": data.restricted };
        for (const [key, value] of Object.entries(values)) write(`${key} ${index}`, value);
        write("Group" + index, data.outcome);
        write("Group" + index + "a", data.category);
      });
      oshaCounts(rows).forEach((n, i) => write(oshaTotals[i][0], n));
    } else if (kind === "300A") {
      const values = { Year: year.slice(-2), "Establishment Name": oshaEmployer.name, Street: oshaEmployer.street,
        City: oshaEmployer.city, State: oshaEmployer.state, Zip: oshaEmployer.zip, "Industry description": settings.industry,
        NAICS: settings.naics, "Annual avg num of employees": settings.employeeCount,
        "Total hours worked by all employees last year": settings.hours, Phone: settings.phone };
      for (const [key, value] of Object.entries(values)) write("Summary of Injury/Illness " + key, value);
      oshaCounts(rows).forEach((n, i) => write(oshaTotals[i][1], n));
    } else {
      const [r] = rows;
      const fields = { ...r.osha.report301, "Full name": oshaEmployee(r),
        "Case Number": r.osha.number, "Date of Injury or Illness": oshaDate(r.date) };
      for (const [name, value] of Object.entries(fields)) write("301 " + name, oshaDate(value));
    }
    form.flatten();
    const [output] = await result.copyPages(source, [page]);
    output.node.delete(pdf.PDFName.of("AA"));
    output.node.delete(pdf.PDFName.of("Annots"));
    result.addPage(output);
  }
  return result.save();
}

if (typeof module !== "undefined") module.exports = { buildOshaPdf, oshaLogCases, oshaRemovedCases, oshaCaseNumber, oshaCounts };

let oshaYear = "";
let oshaSelected = "";
let oshaShowRemoved = false;
const oshaRemovalReasons = [
  ["duplicate", "Duplicate entry", "Entrada duplicada"],
  ["erroneous", "Test or erroneous entry", "Entrada de prueba o erronea"],
  ["nonrecordable", "Documented non-recordable reclassification", "Reclasificacion documentada como no registrable"]
];

function canUseOshaRecords() {
  return state.companyCode === "VALOR" && canEditSafetyRecordability();
}

function oshaText(name, en, es, value, type = "text", required = false) {
  return `<label>${t(en, es)}<input name="${name}" type="${type}" ${type === "number" ? 'min="0" step="1"' : ""} maxlength="240" value="${escapeHtml(value ?? "")}" ${required ? "required" : ""}></label>`;
}

function oshaSelect(name, en, es, options, value, required = false) {
  return `<label>${t(en, es)}<select name="${name}" ${required ? "required" : ""}><option value="">${t("Select", "Seleccione")}</option>${setOptions(options, value, v => escapeHtml(v))}</select></label>`;
}

function openWorkerRecordability(entry) {
  if (!canEditSafetyRecordability()) return;
  const existing = state.safetyForms.find(r => r.sourceWorkerReportId === entry.id);
  if (existing) return openOshaCase(existing);
  const dialog = document.createElement("dialog");
  dialog.className = "safety-case-dialog";
  dialog.innerHTML = `<form>
    <h3>${t("Is this a recordable event?", "¿Es un evento registrable?")}</h3>
    <label>${t("Recordability", "Clasificacion")}<select name="classification" required>
      <option value="">${t("Select", "Seleccione")}</option>
      ${setOptions([["nonrecordable","No","No"],["recordable","Yes","Si"],["review","Not sure yet","Aun no se sabe"]], "", ([,en,es]) => `${en} / ${es}`, ([id]) => id)}
    </select></label>
    <label hidden>${t("What makes it recordable?", "¿Por que es registrable?")}<select name="reason">
      <option value="">${t("Select", "Seleccione")}</option>
      ${setOptions(oshaReasons, "", ([,en,es]) => `${en} / ${es}`, ([id]) => id)}
    </select></label>
    <div class="action-row section-gap"><button class="primary-action" type="submit">${t("Continue", "Continuar")}</button>
      <button class="secondary-action" type="button">${t("Cancel", "Cancelar")}</button></div>
  </form>`;
  const form = dialog.querySelector("form"), { classification, reason } = form.elements;
  classification.addEventListener("change", () => {
    reason.parentElement.hidden = classification.value !== "recordable";
    reason.required = classification.value === "recordable";
  });
  dialog.querySelector("button[type=button]").onclick = () => dialog.close();
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  const uid = state.auth?.uid, company = state.companyCode;
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!canEditSafetyRecordability() || uid !== state.auth?.uid || company !== state.companyCode) return dialog.close();
    const existing = state.safetyForms.find(r => r.sourceWorkerReportId === entry.id);
    if (existing) { dialog.close(); return openOshaCase(existing); }
    const recordability = classification.value;
    const data = recordability === "recordable" ? { reason: reason.value, number: oshaCaseNumber(state.safetyForms) } : null;
    dialog.close();
    createIncidentFromWorkerReport(entry, recordability, data);
    cloud?.rpc("review_worker_safety_report", { p_id: entry.id }).catch(() => {});
  };
  document.body.append(dialog);
  dialog.showModal();
}

function openOshaCase(record) {
  state.selectedArea = record.area;
  state.activeTab = "safetyCases";
  safetyCasePage = "cases";
  selectedSafetyCaseId = record.id;
  render();
  $("safetyCaseDetail")?.focus();
}

function oshaReady(r) {
  const d = r.osha || {};
  return Boolean(d.number && oshaEmployee(r).trim() && d.job?.trim() && d.location?.trim() &&
    d.description?.trim() && oshaOutcomes.includes(d.outcome) && oshaTypes.includes(d.category) &&
    ((d.outcome !== oshaOutcomes[1] && d.outcome !== oshaOutcomes[2]) ||
      (d.outcome === oshaOutcomes[1] ? Number(d.away) > 0 : Number(d.restricted) > 0)));
}

function renderOshaCaseEditor(r) {
  const d = r.osha || {}, report = d.report301 || {};
  const reason = `<label>${t("Recording criterion", "Criterio de registro")}<select name="reason" required>
    <option value="">${t("Select", "Seleccione")}</option>${setOptions(oshaReasons, d.reason, ([,en,es]) => `${en} / ${es}`, ([id]) => id)}</select></label>`;
  return `<form id="oshaCaseEditor" data-id="${escapeHtml(r.id)}" class="section-gap">
    <h3>OSHA 300</h3><div class="form-grid">
    ${reason}
    ${oshaText("employee","Employee name","Nombre del empleado",oshaEmployee(r),"text",true)}
    ${oshaText("job","Job title","Puesto",d.job,"text",true)}
    ${oshaText("location","Event location","Lugar del incidente",d.location || r.location,"text",true)}
    ${oshaText("description","Log description (no identifying details for privacy cases)","Descripcion sin datos de identidad en casos privados",d.description,"text",true)}
    ${oshaSelect("outcome","Most serious outcome","Resultado mas grave",oshaOutcomes,d.outcome,true)}
    ${oshaSelect("category","Injury or illness category","Categoria de lesion o enfermedad",oshaTypes,d.category,true)}
    ${oshaText("away","Calendar days away","Dias calendario fuera",d.away,"number")}
    ${oshaText("restricted","Calendar days restricted or transferred","Dias calendario restringidos o trasladados",d.restricted,"number")}
    <label><input type="checkbox" name="privacy" ${d.privacy ? "checked" : ""}> ${t("Privacy concern case", "Caso confidencial")}</label></div>
    <details class="section-gap"><summary>OSHA 301</summary><div class="form-grid section-gap">
      ${osha301Fields.map(key => {
        const val = report[key] ?? (key === "What Happened" ? r.accident?.whatHappened : "");
        if (osha301Options[key]) return oshaSelect("301:" + key, key, key, osha301Options[key], val);
        if (["Activity Prior to Event", "What Happened", "Describe Injury or Illness", "What Harmed Employee"].includes(key)) {
          return `<label class="wide-field">${escapeHtml(key)}<textarea name="301:${escapeHtml(key)}" rows="3" maxlength="500">${escapeHtml(val || "")}</textarea></label>`;
        }
        return oshaText("301:" + key, key, key, val, /Date|DOB/.test(key) ? "date" : "text");
      }).join("")}
    </div></details><div class="action-row section-gap">
    <button class="primary-action" type="submit">${t("Save OSHA details", "Guardar detalles OSHA")}</button>
    <button class="secondary-action" type="button" data-osha-export="301">${t("Download OSHA 301", "Descargar OSHA 301")}</button></div>
  </form>`;
}

function renderOshaRecords(today) {
  if (!canUseOshaRecords()) return "";
  const current = today.slice(0, 4);
  const years = [...new Set([current, ...state.safetyForms.filter(r => oshaAreas.includes(r.area)).map(r => r.date?.slice(0, 4)),
    ...Object.keys(state.oshaAnnual || {})])].filter(y => /^\d{4}$/.test(y)).sort().reverse();
  oshaYear = years.includes(oshaYear) ? oshaYear : current;
  const rows = oshaLogCases(state.safetyForms, oshaYear);
  const removed = oshaRemovedCases(state.safetyForms, oshaYear);
  const revised = state.safetyForms.filter(r => r.date?.startsWith(oshaYear + "-") && r.osha?.logHistory?.length);
  const selection = rows.find(r => r.id === oshaSelected);
  const annual = state.oshaAnnual?.[oshaYear] || {};
  return `<section class="section-gap" id="oshaRecords">
    <div class="split"><div><h3>OSHA 300 / 301 / 300A</h3><p>Valor Steel · 224 Capital Ln, Rhome, TX 76078</p></div>
      <label>${t("Year", "Ano")}<select id="oshaYear">${setOptions(years, oshaYear)}</select></label></div>
    <div class="action-row section-gap"><button type="button" class="primary-action" data-osha-export="300">OSHA 300 PDF</button>
      <button type="button" class="secondary-action" data-osha-export="300A">${t("Draft OSHA 300A for certification", "Borrador OSHA 300A para certificar")}</button>
      <button type="button" class="secondary-action" id="oshaToggleRemoved" aria-expanded="${oshaShowRemoved}">${t("Removed entries", "Entradas retiradas")} (${removed.length})</button></div>
    <div class="document-grid section-gap">${rows.map(r => `<article class="document-card"><div>
      <strong>${escapeHtml(r.osha?.privacy ? "Privacy case" : oshaEmployee(r) || r.location)}</strong>
      <p class="sub">${escapeHtml(r.date)} · ${escapeHtml(areas[r.area]?.label || r.area)} · ${oshaReady(r) ? escapeHtml(r.osha.number) : t("Missing OSHA details","Faltan detalles OSHA")}</p></div>
      <button type="button" class="secondary-action" data-osha-edit="${escapeHtml(r.id)}">${t("Edit OSHA details","Editar detalles OSHA")}</button>
      <button type="button" class="secondary-action" data-osha-case="${escapeHtml(r.id)}">${t("Open case","Abrir caso")}</button>
      ${r.osha?.number ? `<button type="button" class="danger-action" data-osha-remove="${escapeHtml(r.id)}">${t("Remove entry","Retirar entrada")}</button>` : ""}</article>`).join("") || `<p>${t("No confirmed recordable cases", "No hay casos registrables confirmados")}</p>`}</div>
    ${oshaShowRemoved ? `<section class="section-gap"><h3>${t("Removal and restore history", "Historial de retiros y restauraciones")}</h3>
      <div class="document-grid">${revised.map(r => {
        const original = r.osha.logHistory.findLast(event => event.operation === "remove")?.snapshot;
        return `<article class="document-card"><div>
        <strong>${t("Case", "Caso")} ${escapeHtml(r.osha.number)}</strong>
        <p>${escapeHtml(r.date)} · ${escapeHtml(areas[r.area]?.label || r.area)}</p>
        <ul>${r.osha.logHistory.map(event => {
          const label = oshaRemovalReasons.find(([id]) => id === event.category);
          return `<li>${event.operation === "restore" ? t("Restored","Restaurada") : t("Removed","Retirada")} ·
            ${escapeHtml(event.by)} · ${escapeHtml(new Date(event.at).toLocaleString())}
            ${label ? t(label[1],label[2]) + ": " : ""}${escapeHtml(event.reason)}</li>`;
        }).join("")}</ul></div><div class="action-row">
        <button type="button" class="secondary-action" data-osha-case="${escapeHtml(r.id)}">${t("Open case","Abrir caso")}</button>
        ${oshaRemoval(r) ? `<button type="button" class="secondary-action" data-osha-restore="${escapeHtml(r.id)}">${t("Restore entry","Restaurar entrada")}</button>` : ""}
        ${original?.fields.report301 ? `<button type="button" class="secondary-action" data-osha-retained-301="${escapeHtml(r.id)}">${t("Download retained 301","Descargar 301 conservado")}</button>` : ""}
        </div></article>`;
      }).join("") || `<p>${t("No removed entries", "No hay entradas retiradas")}</p>`}</div></section>` : ""}
    ${selection ? renderOshaCaseEditor(selection) : ""}
    <form id="oshaAnnual" class="section-gap"><h3>OSHA 300A</h3><div class="form-grid">
      ${oshaText("employeeCount","Annual average employees","Promedio anual de empleados",annual.employeeCount,"number",true)}
      ${oshaText("hours","Total hours worked","Total de horas trabajadas",annual.hours,"number",true)}
      ${oshaText("industry","Industry description","Descripcion de industria",annual.industry)}
      ${oshaText("naics","NAICS","NAICS",annual.naics)}
      ${oshaText("phone","Phone","Telefono",annual.phone)}
    </div><button type="submit" class="primary-action section-gap">${t("Save annual details","Guardar datos anuales")}</button></form>
  </section>`;
}

function promptOshaRevision(record, operation) {
  const removal = operation === "remove";
  const generation = cloudSessionGeneration;
  const version = workspaceVersion;
  const dialog = document.createElement("dialog");
  dialog.className = "safety-case-dialog";
  dialog.innerHTML = `<form>
    <h3>${removal ? t("Remove OSHA entry?", "¿Retirar entrada OSHA?") : t("Restore OSHA entry?", "¿Restaurar entrada OSHA?")}</h3>
    ${removal ? `<p>${t("Use only to correct the log. Do not remove a genuine recordable case. The investigation and original entry are retained.", "Use solo para corregir el registro. No retire un caso realmente registrable. Se conservan la investigacion y la entrada original.")}</p>
    <label>${t("Reason category", "Categoria del motivo")}<select name="category" required><option value="">${t("Select","Seleccione")}</option>
      ${setOptions(oshaRemovalReasons, "", ([,en,es]) => `${en} / ${es}`, ([id]) => id)}</select></label>` : ""}
    <label>${t("Explain the reason", "Explique el motivo")}<textarea name="reason" rows="3" maxlength="500" required></textarea></label>
    <p role="alert"></p>
    <div class="action-row"><button type="submit" class="${removal ? "danger-action" : "primary-action"}">
      ${removal ? t("Remove entry", "Retirar entrada") : t("Restore entry", "Restaurar entrada")}</button>
      <button type="button" class="secondary-action">${t("Cancel","Cancelar")}</button></div></form>`;
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  const form = dialog.querySelector("form");
  form.querySelector("button[type=button]").onclick = () => dialog.close();
  form.onsubmit = async e => {
    e.preventDefault();
    const alert = form.querySelector("[role=alert]");
    if (!canUseOshaRecords() || generation !== cloudSessionGeneration) return dialog.close();
    if (workspaceDirty || workspaceSaving || workspaceConflict || !cloud || !workspaceReady || !navigator.onLine || version !== workspaceVersion) {
      alert.textContent = "Sync or refresh the workspace before changing the OSHA log.";
      return;
    }
    const data = new FormData(form), reason = String(data.get("reason") || "").trim();
    if (!reason) { alert.textContent = "Enter a reason."; return; }
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    workspaceSaving = true;
    try {
      const response = await workspaceRequest("osha-log-revision", { version, edit: { id: record.id, operation, category: data.get("category"), reason } });
      if (generation !== cloudSessionGeneration) return dialog.close();
      workspaceVersion = response.version;
      const updated = response.data.safetyForms.find(r => r.id === record.id);
      state.safetyForms = state.safetyForms.map(r => r.id === updated.id ? { ...r, osha: updated.osha } : r);
      if (!workspaceDirty) lastCloudPush = JSON.stringify(sharedSnapshot());
      cacheWorkspaceForAccess();
      oshaSelected = "";
      oshaShowRemoved = removal;
      dialog.close();
      render();
    } catch (error) {
      if (generation !== cloudSessionGeneration) return;
      alert.textContent = error.message || "Could not update the OSHA log.";
    } finally {
      if (generation === cloudSessionGeneration) {
        workspaceSaving = false;
        if (workspaceDirty && !workspaceConflict) pushCloud();
      }
      submit.disabled = false;
    }
  };
  document.body.append(dialog);
  dialog.showModal();
}

function bindOshaRecords() {
  const panel = $("oshaRecords");
  if (!panel || !canUseOshaRecords()) return;
  $("oshaYear").onchange = (e) => { oshaYear = e.target.value; oshaSelected = ""; render(); };
  const get = id => oshaLogCases(state.safetyForms, oshaYear).find(r => r.id === id);
  const getRemoved = id => oshaRemovedCases(state.safetyForms, oshaYear).find(r => r.id === id);
  $("oshaToggleRemoved").onclick = () => { oshaShowRemoved = !oshaShowRemoved; render(); $("oshaToggleRemoved")?.focus(); };
  panel.addEventListener("click", async e => {
    if (!canUseOshaRecords()) return;
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.oshaCase) { const r = get(button.dataset.oshaCase) || getRemoved(button.dataset.oshaCase); if (r) openOshaCase(r); return; }
    if (button.dataset.oshaRemove) { const r = get(button.dataset.oshaRemove); if (r) promptOshaRevision(r, "remove"); return; }
    if (button.dataset.oshaRestore) { const r = getRemoved(button.dataset.oshaRestore); if (r) promptOshaRevision(r, "restore"); return; }
    if (button.dataset.oshaEdit) { oshaSelected = button.dataset.oshaEdit; render(); $("oshaCaseEditor")?.scrollIntoView(); return; }
    const retained = button.dataset.oshaRetained301 && state.safetyForms.find(r =>
      r.id === button.dataset.oshaRetained301 && r.date?.startsWith(oshaYear + "-"))?.osha?.logHistory?.findLast(event => event.operation === "remove");
    const kind = retained ? "301" : button.dataset.oshaExport;
    if (!kind) return;
    const year = oshaYear, uid = state.auth?.uid;
    const selected = retained ? { date: retained.snapshot.date, osha: { ...retained.snapshot.fields, employee: retained.snapshot.employee } } : get(oshaSelected);
    const rows = kind === "301" ? (selected ? [selected] : []) : oshaLogCases(state.safetyForms, year);
    const annual = state.oshaAnnual?.[year] || {};
    if ((kind === "301" && rows.length !== 1) || (!retained && rows.some(r => !oshaReady(r)))) {
      return showToast("Complete the missing OSHA case details before exporting.");
    }
    if (kind === "300A" && (annual.employeeCount == null || annual.hours == null)) return showToast("Save annual headcount and hours first.");
    if (kind === "301" && (!oshaEmployee(selected) || !selected.osha.report301?.["What Happened"])) return showToast("Complete the employee name and incident details first.");
    button.disabled = true;
    try {
      const response = await fetch("./assets/osha-recordkeeping-forms.pdf?v=318");
      if (!response.ok) throw Error("Template unavailable");
      const bytes = await buildOshaPdf(window.PDFLib, await response.arrayBuffer(), kind, year, rows, annual);
      if (!panel.isConnected || !canUseOshaRecords() || uid !== state.auth?.uid) return;
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Valor-Steel-OSHA-${kind}-${year}${kind === "301" ? "-" + selected.osha.number : ""}${kind === "300A" ? "-draft" : retained ? "-retained" : ""}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      console.error("OSHA export failed", error);
      showToast("OSHA export failed. Check the case fields and try again.");
    } finally { button.disabled = false; }
  });
  $("oshaCaseEditor")?.addEventListener("submit", e => {
    e.preventDefault();
    const form = e.currentTarget, r = get(form.dataset.id);
    if (!canUseOshaRecords() || !r) return;
    const data = new FormData(form), value = key => String(data.get(key) || "").trim();
    const report301 = Object.fromEntries(osha301Fields.map(key => [key, value("301:" + key)]));
    r.osha = { ...r.osha, number: r.osha?.number || oshaCaseNumber(state.safetyForms), reason: value("reason"), employee: value("employee"), job: value("job"),
      location: value("location"), description: value("description"), outcome: value("outcome"), category: value("category"),
      away: value("away"), restricted: value("restricted"), privacy: data.has("privacy"), report301 };
    recordSafetyCaseEvent(r, "OSHA case details updated");
  });
  $("oshaAnnual")?.addEventListener("submit", e => {
    e.preventDefault();
    if (!canUseOshaRecords()) return;
    const data = new FormData(e.currentTarget);
    state.oshaAnnual = { ...state.oshaAnnual, [oshaYear]: Object.fromEntries([...data].map(([key, val]) => [key, val.trim()])) };
    saveState();
    showToast("OSHA 300A annual details saved.");
  });
}

function selectOshaCase(record) {
  oshaYear = record.date.slice(0, 4);
  oshaSelected = record.id;
  oshaShowRemoved = Boolean(oshaRemoval(record));
  safetyCasePage = "osha";
  render();
  $("oshaCaseEditor")?.scrollIntoView();
}
