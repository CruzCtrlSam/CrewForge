const workerInboxKinds = {
  "near-miss": "Near Miss", accident: "Incident", "shop-inspection": "Shop Inspection", "field-audit": "Installation Field Audit"
};
const workerInboxLabels = {
  priority: "Priority", potential: "Potential harm / Daño posible", department: "Department", reporter: "Submitted by", location: "Location", date: "Date", time: "Time", equipment: "Equipment",
  shift: "Shift", template: "Inspection template", involved: "Person involved", incidentType: "Type of incident",
  impact: "Injury or potential impact", followUp: "Findings or follow-up",
  foreman: "Supervisor", foremanReported: "Supervisor (worker-entered) / Supervisor (indicado por el trabajador)"
};

function workerPriorityBadge(priority) {
  if (typeof priority !== "string" || !priority) return "";
  const colors = { Critical: "#90132b", High: "#b91c1c", Medium: "#b45309", Low: "#15803d" };
  const color = colors[priority] || "#475569";
  return `<span style="display:inline-block;background:${color};color:#fff;font-weight:800;border-radius:6px;padding:1px 8px;margin-right:8px;">${escapeHtml(priority.toUpperCase())}</span>`;
}

function workerInspectionTitle(entry) {
  const equipment = entry.report?.inspectionType === "machine-equipment";
  return equipment ? "Machine / Equipment Inspection" : workerInboxKinds[entry.kind];
}

function renderWorkerSafetyInbox() {
  return `<section class="panel">
    <h2>${t("Worker Safety Inbox", "Reportes de trabajadores")}${state.auth?.role === "Foreman" ? "" : ` — ${escapeHtml(areas[state.selectedArea]?.label || state.selectedArea || "")}`}</h2>
    ${state.auth?.role === "Foreman" ? "" : `<p>${t("Showing worker submissions for the selected department. Change the department filter to see another.", "Mostrando reportes del departamento seleccionado. Cambie el filtro de departamento para ver otro.")}</p>`}
    <button class="secondary-action" type="button" id="refreshWorkerInbox">Refresh / Actualizar</button>
    <div id="workerSafetyInboxResults" class="section-gap" aria-live="polite">Loading worker submissions…</div>
  </section>`;
}

function workerSafetyReportCard(entry) {
  const report = entry.report || {};
  const fields = Object.entries(workerInboxLabels).filter(([key]) => key !== "department" || state.auth?.role !== "Foreman").map(([key, label]) =>
    typeof report[key] === "string" && report[key] ? `<dt>${label}</dt><dd>${escapeHtml(report[key])}</dd>` : "").join("");
  const checks = Array.isArray(report.checklist) ? report.checklist.map((answer) =>
    `<li><strong>${escapeHtml(answer?.answer)}</strong> · ${escapeHtml(answer?.item)}</li>`).join("") : "";
  return `<details class="panel section-gap safety-audit-item">
    <summary>${workerPriorityBadge(report.priority)}${report.priority && reportPriority.warning(report) ? `<strong>${escapeHtml(reportPriority.warning(report))} · </strong>` : ""}${escapeHtml(workerInspectionTitle(entry) || entry.kind)}${state.auth?.role === "Foreman" ? "" : ` · ${escapeHtml(areas[entry.area]?.label || entry.area)}`} ·
      ${escapeHtml(report.location)} · ${entry.reviewed_at ? "Reviewed" : "New"}</summary>
    <p>Received ${escapeHtml(new Date(entry.received_at).toLocaleString())} · Reference ${escapeHtml(entry.id)}</p>
    <dl>${fields}</dl>
    ${reportPhotoControl("worker", entry.id)}
    ${checks ? `<h3>Checklist</h3><ul>${checks}</ul>` : ""}
    ${(report.followUp || report.description) ? `<div data-translation-for="${escapeHtml(entry.id)}" class="sub section-gap"></div>` : ""}
    <div class="action-row">
      ${(report.followUp || report.description) ? `<button class="secondary-action" type="button" data-translate-report="${escapeHtml(entry.id)}">${t("Translate to English", "Traducir al inglés")}</button>` : ""}
      <button class="secondary-action" type="button" data-worker-report-csv="${escapeHtml(entry.id)}">${t("Download CSV", "Descargar CSV")}</button>
      <button class="secondary-action" type="button" data-worker-report-pdf="${escapeHtml(entry.id)}">${t("Save as PDF", "Guardar como PDF")}</button>
      ${isWorkerInspection(entry) || !canEditSafetyRecordability() ? "" : `<button class="primary-action" type="button" data-create-incident="${escapeHtml(entry.id)}">${t("Create incident", "Crear incidente")}</button>`}
      ${entry.reviewed_at || state.auth?.role === "Foreman" ? "" : `<button class="secondary-action" type="button" data-review-worker-report="${escapeHtml(entry.id)}">${t("Mark reviewed", "Marcar revisada")}</button>`}
      ${state.auth?.role === "Foreman" ? "" : `<button class="danger-action" type="button" data-delete-worker-report="${escapeHtml(entry.id)}">${t("Delete", "Eliminar")}</button>`}
    </div>
  </details>`;
}

function isWorkerInspection(entry) {
  return entry.kind === "shop-inspection" || entry.kind === "field-audit";
}

function exportWorkerInspection(entry, pdf) {
  const report = {...entry.report};
  if(report.inspectionType==="machine-equipment")report.followUp=exportEnglishNote(report.followUp);
  const details = [["Record ID", entry.id], ["Department", areas[entry.area]?.label || entry.area],
    ["Received", entry.received_at], ["Reviewed", entry.reviewed_at || "Awaiting review"],
    ...Object.entries(workerInboxLabels).map(([key, label]) => [label, report[key]])];
  const headers = ["Checklist item", "Response"];
  const rows = Array.isArray(report.checklist) ? report.checklist.map((item) => [item?.item, item?.answer]) : [];
  const title = workerInspectionTitle(entry);
  if (pdf) return printSafetyExport(title, details, headers, rows);
  downloadSafetyCsv(entry.kind, entry.id, report.date, ["Report", ...details.map(([label]) => label), ...headers],
    (rows.length ? rows : [["", ""]]).map((row) => [title, ...details.map(([, value]) => value), ...row]));
}

function renderInspectionLog() {
  return `<section class="panel">
    <div class="split">
      <div><h2>${t("Inspection Log", "Registro de inspecciones")}</h2>
    ${state.auth?.role === "Foreman" ? "" : `<p class="sub">${t("Saved inspections and worker submissions for the selected department.", "Inspecciones guardadas y enviadas por trabajadores del departamento seleccionado.")}</p>`}
      </div>
    ${state.auth?.role === "Foreman" ? "" : `<span class="tag">${escapeHtml(areas[state.selectedArea]?.label || state.selectedArea)}</span>`}
    </div>
    ${renderFacilityWalkthrough()}
    ${safetyMailAllowed()?`<details id="machineSummary" class="document-card section-gap">
      <summary><strong>Machine KPIs & email / Indicadores de maquinaria y correo</strong></summary>
      <p>All sources in this department / Todas las fuentes de este departamento</p>
      <div class="form-grid"><label>Period / Periodo<select><option value="day">Daily / Diario</option><option value="week">Weekly (Mon–Sun) / Semanal (lun–dom)</option><option value="month">Monthly / Mensual</option></select></label>
      <label>Date / Fecha<input type="date"></label><label>Language / Idioma<select><option value="en">English</option><option value="es">Español</option></select></label></div>
      <output style="white-space:pre-line;display:block;margin:1rem 0" aria-live="polite"></output>
      <button type="button" class="primary-action" disabled>Preview email / Vista previa del correo</button></details>`:""}
    <div class="form-grid section-gap">
      <label>${t("Search inspections", "Buscar inspecciones")}
        <input id="inspectionLogSearch" type="search" placeholder="Equipment ID, site, or inspector">
      </label>
      <label>${t("Source", "Origen")}
        <select id="inspectionLogSource"><option value="">All sources / Todos</option>
          <option value="worker">Worker submissions / Enviadas por trabajadores</option>
          <option value="office">Saved records / Registros guardados</option>
        </select>
      </label>
    </div>
    <div id="workerSafetyInboxResults" aria-live="polite" class="section-gap"></div>
    <div class="action-row section-gap">
      <button class="secondary-action" type="button" id="refreshWorkerInbox">${t("Refresh", "Actualizar")}</button>
      <button class="secondary-action" type="button" id="inspectionLogMore" hidden>${t("Load older worker inspections", "Cargar inspecciones anteriores")}</button>
    </div>
  </section>`;
}

function inspectionLogEntries(workerEntries, department) {
  const log = [];
  const add = (source, record, date, title, inspector, location, status, notes, rows) => {
    log.push({ key: `${source}:${record.id}`, source, record, date, title, inspector, location, status, notes, rows });
  };
  for (const record of state.shopInspections || []) {
    if (record.area !== department) continue;
    const template = window.ShopInspections.templateById(record.templateId);
    add("shop", record, record.date, template?.en || record.templateName || "Shop Inspection",
      record.operator || record.createdBy, record.equipmentId, record.actionStatus || "Saved",
      [record.finding, record.correctiveAction, record.notes], shopInspectionResultRows(record, template).map(([, en, es, value]) => [en || es, value]));
  }
  for (const record of state.fieldAudits || []) {
    if (record.area !== department) continue;
    add("field", record, record.date, record.templateName || "Quick Field Audit", record.createdBy,
      record.location || jobName(record.jobId), record.status || "Saved", [record.notes],
      fieldAuditResultRows(record).map(([, en, , answer, finding, action]) => [en, [answer, finding, action].filter(Boolean).join(" · ")]));
  }
  for (const record of state.safetyForms || []) {
    if (record.type === walkthroughType && department === "rebarFab" && record.area === department && canUseWalkthrough()) {
      add("walkthrough", record, record.date, record.type, record.createdBy, record.location,
        walkthroughStatus(record.walkthrough?.checks || [], localDateInputValue()), [], walkthroughResultRows(record));
      continue;
    }
    if (record.area !== department || !isSafetyInspection(record)) continue;
    add("form", record, record.date, record.type, record.createdBy, record.location || jobName(record.jobId),
      record.status || "Saved", [record.notes], []);
  }
  for (const record of workerEntries) {
    if (record.area !== department || !isWorkerInspection(record)) continue;
    const report = record.report || {};
    const template = window.ShopInspections.templateById(report.template);
    add("worker", record, report.date || record.received_at, template?.en || workerInspectionTitle(record), report.reporter,
      [report.equipment, report.location].filter(Boolean).join(" · "), record.reviewed_at ? "Reviewed" : "Awaiting review",
      [report.followUp], Array.isArray(report.checklist) ? report.checklist.map((item) => [item?.item, item?.answer]) : []);
  }
  return log.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function renderInspectionLogEntries(entries) {
  if (!entries.length) return `<p class="empty-state">${t("No matching inspections.", "No se encontraron inspecciones.")}</p>`;
  return entries.map(({ key, source, record, date, title, inspector, location, status, notes, rows }) =>
    `<details class="safety-audit-item section-gap"><summary><strong>${escapeHtml(title)}</strong>
      · ${escapeHtml(String(date || "").slice(0, 10))} · ${escapeHtml(location || "No equipment or location listed")}</summary>
      <p class="sub">${escapeHtml(inspector || "")} · ${escapeHtml(status)} · ${source === "worker" ? "Worker submission" : "Saved record"}</p>
      ${source === "worker" ? reportPhotoControl("worker", record.id) : ""}
      ${notes.filter(Boolean).map((note) => `<p>${escapeHtml(note)}</p>${source==="shop" || record.report?.inspectionType==="machine-equipment"?englishNote(note):""}`).join("")}
      ${rows.length ? `<dl>${rows.map(([item, answer]) => `<dt>${escapeHtml(item)}</dt><dd>${escapeHtml(answer)}</dd>`).join("")}</dl>` : ""}
      ${source === "walkthrough" ? renderWalkthroughFollowup(record) : ""}
      <div class="action-row">
        <button class="secondary-action table-action" type="button" data-inspection-log-export="csv" data-inspection-key="${escapeHtml(key)}">${t("Download CSV", "Descargar CSV")}</button>
        <button class="secondary-action table-action" type="button" data-inspection-log-export="pdf" data-inspection-key="${escapeHtml(key)}">${t("Save as PDF", "Guardar como PDF")}</button>
        ${source === "worker" && !record.reviewed_at && state.auth?.role !== "Foreman" ? `<button class="secondary-action table-action" type="button" data-review-worker-report="${escapeHtml(record.id)}">${t("Mark reviewed", "Marcar revisada")}</button>` : ""}
      </div>
    </details>`).join("");
}

function exportInspectionLogEntry(entry, format) {
  const id = entry.record.id;
  const pdf = format === "pdf";
  if (entry.source === "worker") exportWorkerInspection(entry.record, pdf);
  else if (entry.source === "shop") (pdf ? printShopInspectionRecord : exportShopInspectionRecordCsv)(id);
  else if (entry.source === "field") (pdf ? printFieldAudit : exportFieldAuditCsv)(id);
  else if (entry.source === "form") (pdf ? printSafetyRecord : exportSafetyInspectionCsv)(id);
  else if (entry.source === "walkthrough" && canUseWalkthrough()) {
    const details = [["Date",entry.date],["Inspector",entry.inspector],["Location",entry.location],["Status",entry.status]];
    if (pdf) return printSafetyExport(entry.title, details, ["Check","Result"], entry.rows);
    downloadSafetyCsv(entry.title,id,entry.date,[...details.map(([key]) => key),"Check","Result"],
      entry.rows.map(row => [...details.map(([,value]) => value),...row]));
  }
}

function bindWorkerSafetyInbox() {
  const output = $("workerSafetyInboxResults");
  if (!output) return;
  const company = state.companyCode;
  const user = state.auth?.uid;
  const department = state.selectedArea;
  const log = state.activeTab === "inspectionLog";
  const search = $("inspectionLogSearch");
  const source = $("inspectionLogSource");
  const more = $("inspectionLogMore");
  let entries = [];
  let logEntries = [];
  let loading = false;
  let hasMore = false;
  let loadError = "";
  const canReadWorkerReports = () => cloud && ["Safety", "Admin", "Management", "Foreman"].includes(state.auth?.role);
  const isCurrent = () => output.isConnected && state.companyCode === company && state.auth?.uid === user && state.selectedArea === department;
  const drawLog = () => {
    logEntries = inspectionLogEntries(entries, department);
    renderMachineSummary(logEntries,department,loading || hasMore || !!loadError || !canReadWorkerReports());
    const keyword = search.value.trim().toLowerCase();
    const visible = logEntries.filter((entry) => (!source.value || (entry.source === "worker" ? "worker" : "office") === source.value) &&
      [entry.title, entry.location, entry.inspector, entry.status].some((value) => String(value || "").toLowerCase().includes(keyword)));
    output.innerHTML = [loading ? '<p class="sub">Loading worker inspections…</p>' : "",
      loadError ? `<p class="notice">${escapeHtml(loadError)}</p>` : "", renderInspectionLogEntries(visible)].join("");
    more.hidden = !hasMore;
    more.disabled = loading;
  };
  const reload = async (append = false) => {
    if (!canReadWorkerReports()) {
      if (log) return drawLog();
      output.textContent = "Sign in as Safety or Admin to review worker submissions.";
      return;
    }
    if (loading) return;
    loading = true;
    loadError = "";
    if (log) drawLog();
    else output.textContent = "Loading worker submissions…";
    let query = cloud.from("worker_safety_inbox").select("*")
      .eq("company_code", company.toUpperCase()).order("received_at", { ascending: false });
    const offset = append ? entries.length : 0;
    if (!log) query = query.eq("area", department);
    if (log) query = query.eq("area", department).in("kind", ["shop-inspection", "field-audit"])
      .order("id", { ascending: false }).range(offset, offset + 49);
    else query = query.limit(100);
    const { data, error } = await query;
    if (!isCurrent() || !canReadWorkerReports()) return;
    loading = false;
    if (error) {
      if (log) {
        loadError = "Could not load worker inspections. Try Refresh.";
        return drawLog();
      }
      output.textContent = "Could not load the inbox. Try Refresh.";
      return;
    }
    entries = append ? [...entries, ...data] : data;
    if (log) {
      hasMore = data.length === 50;
      return drawLog();
    }
    output.innerHTML = data.length ? data.map(workerSafetyReportCard).join("") : '<p class="empty-state">No worker submissions yet.</p>';
  };
  $("refreshWorkerInbox")?.addEventListener("click", () => reload());
  more?.addEventListener("click", () => reload(true));
  search?.addEventListener("input", drawLog);
  source?.addEventListener("change", drawLog);
  output.addEventListener("click", async (event) => {
    const translateButton = event.target.closest("[data-translate-report]");
    if (translateButton) {
      if (!isCurrent() || translateButton.disabled || !canReadWorkerReports()) return;
      const entry = entries.find((item) => item.id === translateButton.dataset.translateReport);
      const report = entry?.report || {};
      const text = (report.followUp || report.description || "").trim();
      const box = output.querySelector(`[data-translation-for="${(window.CSS && CSS.escape) ? CSS.escape(translateButton.dataset.translateReport) : translateButton.dataset.translateReport}"]`);
      if (!text || !box) return;
      translateButton.disabled = true;
      box.textContent = t("Translating…", "Traduciendo…");
      try {
        const { data, error } = await cloud.functions.invoke("translate-report", { body: { text, to: "en" } });
        if (!isCurrent()) return;
        if (error || !data?.translation) throw new Error();
        box.innerHTML = `<strong>${t("English translation", "Traducción al inglés")}:</strong> ${escapeHtml(data.translation)}${data.detectedLanguage ? ` <span class="sub">(${escapeHtml(data.detectedLanguage)})</span>` : ""}`;
      } catch {
        box.textContent = t("Could not translate. Try again.", "No se pudo traducir. Reintente.");
      } finally {
        translateButton.disabled = false;
      }
      return;
    }
    const logExport = event.target.closest("[data-inspection-log-export]");
    if (logExport && isCurrent() && canReadWorkerReports()) {
      const entry = logEntries.find(({ key }) => key === logExport.dataset.inspectionKey);
      if (entry && (entry.source !== "worker" || canReadWorkerReports())) exportInspectionLogEntry(entry, logExport.dataset.inspectionLogExport);
      return;
    }
    const exportButton = event.target.closest("[data-worker-report-csv], [data-worker-report-pdf]");
    if (exportButton && isCurrent() && ["Safety", "Admin", "Management", "Foreman"].includes(state.auth?.role)) {
      const id = exportButton.dataset.workerReportCsv || exportButton.dataset.workerReportPdf;
      const entry = entries.find((item) => item.id === id);
      if (entry) exportWorkerInspection(entry, Boolean(exportButton.dataset.workerReportPdf));
      return;
    }
    const incidentButton = event.target.closest("[data-create-incident]");
    if (incidentButton) {
      if (!isCurrent() || !canEditSafetyRecordability()) return;
      const entry = entries.find((item) => item.id === incidentButton.dataset.createIncident);
      if (!entry) return;
      openWorkerRecordability(entry);
      return;
    }
    const deleteButton = event.target.closest("[data-delete-worker-report]");
    if (deleteButton) {
      if (!isCurrent() || deleteButton.disabled || !canManageSafetyCases()) return;
      if (!confirm(t("Delete this worker report? This cannot be undone.", "\u00bfEliminar este reporte? Esta accion no se puede deshacer."))) return;
      deleteButton.disabled = true;
      const { error } = await cloud.rpc("delete_worker_safety_report", { p_id: deleteButton.dataset.deleteWorkerReport });
      if (!isCurrent()) return;
      if (error) {
        deleteButton.disabled = false;
        showToast(t("Could not delete the report. Please try again.", "No se pudo eliminar el reporte."));
      } else {
        showToast(t("Report deleted.", "Reporte eliminado."));
        await reload();
      }
      return;
    }
    const button = event.target.closest("[data-review-worker-report]");
    if (!button || !isCurrent() || button.disabled || !canManageSafetyCases()) return;
    button.disabled = true;
    const { error } = await cloud.rpc("review_worker_safety_report", { p_id: button.dataset.reviewWorkerReport });
    if (!isCurrent()) return;
    if (error) {
      button.disabled = false;
      showToast("Could not record the review. Please try again.");
    } else await reload();
  });
  void reload();
}

function reportPhotoControl(source, id) {
  if (!["Safety", "Admin"].includes(state.auth?.role)) return "";
  return `<div><button class="secondary-action" type="button" data-photo-source="${source}"
    data-photo-report="${escapeHtml(id)}">${t("View evidence photos", "Ver fotos de evidencia")}</button>
    <div aria-live="polite"></div></div>`;
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-photo-report]");
  if (!button || button.disabled) return;
  const output = button.nextElementSibling;
  if (output.querySelector("img")) {
    output.replaceChildren();
    button.textContent = t("View evidence photos", "Ver fotos de evidencia");
    return;
  }
  button.disabled = true;
  output.textContent = t("Loading…", "Cargando…");
  try {
    const images = [];
    for (let slot = 1; slot <= 3; slot++) {
      const { data, error } = await cloud.rpc("read_report_photo", {
        p_source: button.dataset.photoSource, p_id: button.dataset.photoReport, p_slot: slot
      });
      if (!button.isConnected) return;
      if (error) throw error;
      if (!data) break;
      const image = new Image();
      image.alt = t("Evidence photo ", "Foto de evidencia ") + slot;
      image.style.cssText = "max-width:100%;height:auto;display:block;margin:8px auto;cursor:zoom-in";
      image.src = data;
      await image.decode();
      image.onclick = () => {
        const zoom = image.style.maxWidth === "100%";
        image.style.maxWidth = zoom ? "none" : "100%";
        image.style.cursor = zoom ? "zoom-out" : "zoom-in";
      };
      images.push(image);
    }
    output.style.overflow = "auto";
    output.replaceChildren(...images);
    if (images.length) button.textContent = t("Hide photos", "Ocultar fotos");
    else output.textContent = t("No photos attached.", "Sin fotos adjuntas.");
  } catch {
    output.textContent = t("Could not load photos. Retry.", "No se pudieron cargar las fotos. Reintente.");
  } finally {
    button.disabled = false;
  }
});

// Calendar periods use the inspection date, independent of browser time zone.
function machinePeriod(day, unit, offset = 0) {
  const d = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0,10)!==day) return null;
  const iso = () => d.toISOString().slice(0,10);
  if (unit==="month") d.setUTCMonth(d.getUTCMonth()+offset,1);
  else d.setUTCDate(d.getUTCDate()+(unit==="week"?7*offset-(d.getUTCDay()+6)%7:offset));
  const from=iso();
  if(unit==="month") d.setUTCMonth(d.getUTCMonth()+1,0);
  if(unit==="week") d.setUTCDate(d.getUTCDate()+6);
  return {from,to:iso()};
}

function machineStats(entries,area,period) {
  const s={total:0,pass:0,fail:0,unknown:0,open:0,unverified:0,undated:0};
  for(const {source,record:r} of entries){
    if(r.area!==area)continue;
    const worker=source==="worker", p=worker?r.report:r;
    if(worker ? r.kind!=="shop-inspection" || p?.inspectionType!=="machine-equipment" :
      source!=="shop" || !p.templateId || p.templateId==="skids-walkthrough")continue;
    if(!machinePeriod(p.date,"day")){s.undated++;continue;}
    if(p.date<period.from || p.date>period.to)continue;
    s.total++;
    const ratings=worker?(Array.isArray(p.checklist)?p.checklist.map(q=>q?.answer):[]):Object.values(p.ratings||{});
    const template=window.ShopInspections.templateById(worker?p.template:p.templateId);
    const failed=ratings.some(v=>[0,1,"0","1"].includes(v));
    if(failed)s.fail++;
    else if(template && ratings.length===template.items.length && ratings.every(v=>[2,"2","na","N/A"].includes(v)) && ratings.some(v=>Number(v)===2))s.pass++;
    else s.unknown++;
    if(!worker && p.correctiveActionRequired && p.actionStatus!=="Closed")s.open++;
    if(failed && (worker || !p.correctiveActionRequired))s.unverified++;
  }
  return s;
}

function machineSummary(entries,area,dept,day,unit,es){
  const period=machinePeriod(day,unit);
  if(!period)return null;
  const previous=machinePeriod(day,unit,-1);
  const a=machineStats(entries,area,period), b=machineStats(entries,area,previous);
  const tr=(en,mx)=>es?mx:en;
  const subject=tr("Machine inspections","Inspecciones de maquinaria")+" · "+dept+" · "+period.from+" – "+period.to;
  const counts=x=>tr("Submissions","Envíos")+" "+x.total+" · "+tr("Pass","Aprobadas")+" "+x.pass+" · "+tr("Fail","Con fallas")+" "+x.fail+" · "+tr("Unrated","Sin calificación")+" "+x.unknown;
  const message=[subject,counts(a),tr("Previous period","Periodo anterior")+" ("+previous.from+" – "+previous.to+")",counts(b),
    tr("Open corrective actions","Acciones correctivas pendientes")+" "+a.open,
    tr("Failed inspections with unknown closure","Inspecciones con fallas sin cierre confirmado")+" "+a.unverified,
    tr("Excluded across all dates without a valid date","Excluidas por falta de fecha válida en todo el historial")+" "+a.undated,
    tr("Coverage unavailable. No equipment schedule linked.","Cobertura no disponible. Falta el programa de equipos."),
    tr("Any deficient or unsafe item counts as a failure. A pass requires a complete checklist with at least one applicable item. This is not authorization to operate.","Cualquier punto deficiente o inseguro cuenta como falla. Para aprobar se requiere la lista completa con al menos un punto aplicable. Esto no autoriza el uso del equipo.")
  ].join("\n");
  return {subject,message};
}

function renderMachineSummary(entries,area,incomplete){
  const panel=$("machineSummary");
  if(!panel || !safetyMailAllowed())return;
  const [unit,date,language]=panel.querySelectorAll("select,input");
  if(!date.value && !panel.dataset.ready)date.value=localDateInputValue();
  panel.dataset.ready="1";
  const button=panel.querySelector("button");
  const refresh=()=>{
    const draft=machineSummary(entries,area,areas[area]?.label||area,date.value,unit.value,language.value==="es");
    panel.querySelector("output").textContent=incomplete?"Incomplete data. Refresh or load older inspections below. / Datos incompletos. Actualice o cargue las inspecciones anteriores.":draft?.message||"Choose date / Seleccione la fecha";
    button.disabled=incomplete||!draft;
    button.onclick=()=>{if(!button.disabled && panel.isConnected && state.selectedArea===area && safetyMailAllowed())openSafetyMail("general","",draft)};
  };
  panel.onchange=refresh;
  refresh();
}

// Only retain explicitly requested translations for this signed-in session.
const englishBySession = new WeakMap();
function noteTranslations(){
  let cache=englishBySession.get(state.auth);
  if(!cache){cache=new Map();englishBySession.set(state.auth,cache);}
  return cache;
}
function noteKey(text){return JSON.stringify([state.companyCode,state.selectedArea,text]);}
function exportEnglishNote(text){
  if(!text || !safetyMailAllowed())return text;
  const translated=noteTranslations().get(noteKey(text));
  return text+(translated?" | Machine translation (English): "+translated:" | English translation unavailable");
}
function englishNote(text){
  if(!text?.trim() || !safetyMailAllowed()) return "";
  const cached=noteTranslations().get(noteKey(text));
  if(cached)return '<p>Machine translation / Traducción automática · '+escapeHtml(cached)+'</p>';
  return '<div class="section-gap"><button type="button" class="secondary-action" data-english-note="'+escapeHtml(text)+'">Translate to English / Traducir al inglés</button> <span role="status">Not translated / Sin traducir</span></div>';
}
document.addEventListener("click",async event=>{
  const button=event.target.closest("[data-english-note]");
  if(!button || button.disabled || !safetyMailAllowed())return;
  const {companyCode,selectedArea,auth:{uid}}=state;
  const status=button.nextElementSibling;
  button.disabled=true;
  status.textContent="Translating… / Traduciendo…";
  try{
    const text=button.dataset.englishNote;
    if(text.length>45000)throw Error();
    const {data,error}=await cloud.functions.invoke("translate-report",{body:{text,to:"en"}});
    if(!button.isConnected || uid!==state.auth?.uid || companyCode!==state.companyCode || selectedArea!==state.selectedArea || !safetyMailAllowed())return;
    if(error || !data?.translation?.trim())throw Error();
    noteTranslations().set(noteKey(text),data.translation);
    status.textContent="Machine translation / Traducción automática · "+data.translation;
  }catch{
    status.textContent="Translation unavailable. Retry. / Traducción no disponible. Intente de nuevo.";
    button.disabled=false;
  }
});
