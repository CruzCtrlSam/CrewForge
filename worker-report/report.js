"use strict";

const companyForm = document.querySelector("#worker-company");
const reportForm = document.querySelector("#worker-form");
const menu = document.querySelector("#worker-options");
const statusLine = document.querySelector("#worker-status");
const companiesEndpoint = "https://ehexrdmtqoxjywahqjmh.supabase.co/rest/v1/rpc/";
const publishableKey = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const steps = {
  "near-miss": ["Near Miss", "Casi accidente"], accident: ["Report an Incident", "Reportar un incidente"],
  "shop-inspection": ["Shop Inspection", "Inspección de taller"],
  "machine-inspection": ["Machine / Equipment Inspection", "Inspección de maquinaria / equipo"],
  "field-audit": ["Installation Field Audit", "Auditoría de campo de instalación"]
};
const departments = {
  rebarFab: ["Rebar Fabrication", "Fabricación de varilla"], solarPiles: ["Solar Piles", "Pilotes solares"],
  skids: ["Skids", "Skids"], rebarInstall: ["Rebar Installation", "Instalación de varilla"]
};
let company;
let pendingId;
let evidence;
let selectedKind;
const escaped = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const bilingual = ([en, es]) => `${escaped(en)} <span class="es">${escaped(es)}</span>`;
const selectOptions = (values) => values.map(([value, label]) => `<option value="${escaped(value)}">${escaped(label)}</option>`).join("");
const field = (labels, control) => `<label>${bilingual(labels)}${control}</label>`;
const incidentTypes = [
  ["Slip / trip / fall", "Slip / trip / fall · Caída o tropiezo"],
  ["Struck by object", "Struck by object · Golpeado por objeto"],
  ["Caught in / between", "Caught in / between · Atrapado"],
  ["Cut / laceration", "Cut / laceration · Corte o laceración"],
  ["Overhead or rigging load", "Overhead / rigging load · Carga suspendida"],
  ["Forklift / equipment", "Forklift / equipment · Montacargas o equipo"],
  ["Rebar impalement / missing cap", "Rebar / missing cap · Varilla sin tapón"],
  ["PPE issue", "PPE issue · Problema de EPP"],
  ["Housekeeping", "Housekeeping · Orden y limpieza"],
  ["Electrical", "Electrical · Eléctrico"],
  ["Heat / weather", "Heat / weather · Calor o clima"],
  ["Other", "Other · Otro"]
];
const locationOptions = [
  ["Capital Ln Rebar", "Capital Ln Rebar"],
  ["Capital Ln Solar Piles", "Capital Ln Solar Piles"],
  ["Capital Ln Skids", "Capital Ln Skids"],
  ["Randall St Skids", "Randall St Skids"],
  ["Field Installation", "Field Installation · Instalación en campo"],
  ["Other", "Other · Otro"]
];
const injuryTypes = [
  ["No injury", "No injury · Sin lesión"],
  ["First aid only", "First aid only · Solo primeros auxilios"],
  ["Medical treatment / recordable", "Medical treatment · Tratamiento médico"],
  ["Lost time / serious", "Lost time / serious · Tiempo perdido o grave"],
  ["Hospitalization", "Hospitalization · Hospitalización"],
  ["Property or equipment damage", "Property / equipment · Daño a propiedad o equipo"]
];
reportForm.addEventListener("change", () => reportPriority.update(reportForm));

async function workerRpc(method, body) {
  const response = await fetch(companiesEndpoint + method, {
    method: "POST", headers: { apikey: publishableKey, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(body.p_photos ? 120000 : 16000)
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

companyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = companyForm.querySelector("button");
  const name = companyForm.elements.company.value.trim();
  if (button.disabled) return;
  if (!name) {
    statusLine.textContent = "Enter a company name or code. / Ingrese el nombre o código de la compañía.";
    return;
  }
  button.disabled = true;
  companyForm.elements.company.readOnly = true;
  statusLine.textContent = "Checking company… / Verificando compañía…";
  try {
    company = await workerRpc("resolve_worker_reporting_company", { p_name: name });
    if (!company?.code) {
      statusLine.textContent = "Worker reporting is unavailable for that company name or code. / Verifique el nombre o código.";
      return;
    }
    companyForm.hidden = true;
    document.querySelector("#worker-company-name").textContent = company.name;
    menu.hidden = false;
    if (company.code === "VALOR") document.body.classList.add("worker-report-bg");
    statusLine.textContent = "";
  } catch {
    statusLine.textContent = "Could not check the company. Try again when connected. / Intente de nuevo cuando tenga conexión.";
  } finally {
    companyForm.elements.company.readOnly = false;
    button.disabled = false;
  }
});

document.querySelector("#worker-change-company").addEventListener("click", () => {
  if (!canSwitchReport()) return;
  company = null;
  menu.hidden = true;
  companyForm.hidden = false;
  reportForm.hidden = true;
  reportForm.innerHTML = "";
  evidence = null;
  statusLine.textContent = "";
  companyForm.reset();
  companyForm.elements.company.focus();
});

function canSwitchReport() {
  if (reportForm.querySelector('button[type="submit"]')?.disabled) return false;
  return !reportForm.dataset.dirty || confirm("Leave this unsent form? Your entries will be cleared. / ¿Salir sin enviar?");
}

menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-kind]");
  if (!button || !canSwitchReport()) return;
  reportForm.dataset.dirty = "";
  pendingId = null;
  evidence = null;
  statusLine.textContent = "";
  if (button.dataset.kind === "toolbox") {
    if (company?.code) location.href = `../toolbox/?company=${encodeURIComponent(company.code)}`;
    return;
  }
  if (button.dataset.kind === "inspection") {
    selectedKind = null;
    reportForm.hidden = false;
    reportForm.innerHTML = `<h2>Inspections / Inspecciones</h2><div class="action-row">
      ${["shop-inspection", "machine-inspection", "field-audit"].map((kind) => `<button type="button" class="secondary-action" data-inspection-kind="${kind}">${bilingual(steps[kind])}</button>`).join("")}
    </div>`;
  } else showReport(button.dataset.kind);
});

reportForm.addEventListener("click", (event) => {
  const type = event.target.closest("[data-inspection-kind]")?.dataset.inspectionKind;
  if (type) showReport(type);
});
reportForm.addEventListener("input", () => { reportForm.dataset.dirty = "true"; });

function showReport(kind) {
  selectedKind = kind;
  const equipment = kind === "machine-inspection";
  const shop = equipment || kind === "shop-inspection";
  const inspection = kind === "field-audit" || shop;
  const eligible = Object.entries(departments).filter(([id]) => !shop || id !== "rebarInstall");
  reportForm.hidden = false;
  reportForm.innerHTML = `
    <h2>${bilingual(steps[kind])}</h2>
    ${kind === "accident" ? '<p>For urgent help, follow your site’s emergency procedure and notify your supervisor immediately.</p>' : ""}
    ${field(["Your name", "Su nombre"], '<input name="reporter" maxlength="120" minlength="2" required>')}
    ${field(["Department", "Departamento"], kind === "field-audit"
      ? '<input value="Rebar Installation" disabled><input type="hidden" name="area" value="rebarInstall">'
      : `<select name="area" required><option value="">Choose department / Seleccione</option>${selectOptions(eligible.map(([id, labels]) => [id, labels.join(" / ")]))}</select>`)}
    ${field(["Worksite or exact location", "Sitio o ubicación exacta"], `<select name="location" required><option value="">Choose / Seleccione</option>${selectOptions(locationOptions)}</select>`)}
    ${field(["Date", "Fecha"], '<input name="date" type="date" required>')}
    ${field(["Time", "Hora"], '<input name="time" type="time">')}
    ${shop ? `
      ${field(["Equipment or station ID", "Equipo o estación"], '<input name="equipment" required maxlength="120">')}
      ${field(["Shift", "Turno"], '<select name="shift" required><option value="">Choose / Seleccione</option><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select>')}
      ${field(["Inspection template", "Plantilla"], '<select name="template" required disabled><option value="">Choose a department first / Primero seleccione el departamento</option></select>')}` : ""}
    ${kind === "field-audit" ? field(["Audit template", "Plantilla de auditoría"],
      `<select name="template">${selectOptions(Object.values(fieldAuditTypes).map((type) =>
        [type.id, type.label + " / " + type.labelEs]))}</select>`) : ""}
    ${inspection ? '<div id="worker-checklist"></div>' : `
      ${field(["Your foreman / supervisor", "Su capataz / supervisor"], '<select name="foreman" aria-describedby="worker-supervisor-status" disabled></select>')}
      <div id="worker-supervisor-status" role="status"></div>
      <button class="secondary-action" type="button" id="worker-supervisor-retry" hidden>Retry supervisor list / Reintentar lista de supervisores</button>
      <div id="worker-supervisor-manual" hidden>${field(["Supervisor name", "Nombre del supervisor"], '<input name="foremanOther" maxlength="120" minlength="2" disabled>')}</div>
      ${kind === "accident" ? field(["Person involved", "Persona involucrada"], '<input name="involved" maxlength="140">') : ""}
      ${field(["Type of incident", "Tipo de incidente"], `<select name="incidentType" required><option value="">Choose / Seleccione</option>${selectOptions(incidentTypes)}</select>`)}
      ${kind === "accident" ? field(["Injury or impact", "Lesión o impacto"], `<select name="impact" required><option value="">Choose / Seleccione</option>${selectOptions(injuryTypes)}</select>`) : ""}
      ${reportPriority.render()}`}
    ${field(["Findings, immediate actions, or people notified", "Hallazgos, acciones inmediatas o personas notificadas"],
      '<textarea name="followUp" rows="3" maxlength="2500"></textarea>')}
    <button class="primary-action" type="submit">Send to Safety <span class="es">Enviar a Seguridad</span></button>`;
  if (kind === "accident") {
    reportForm.elements.priority.value = "High";
    reportPriority.update(reportForm);
  }
  if (!inspection) bindWorkerSupervisor();
  if (kind === "field-audit") {
    const template = reportForm.elements.template;
    const draw = () => {
      const full = template.value === fieldAuditTypes.reliableRebarGeneral.id;
      const checks = full ? reliableRebarSafetyInspectionChecks.map(({ code, en, es }) => [code + " · " + en, es])
        : fieldAuditChecks.map(([, en, es]) => [en, es]);
      writeChecklist(checks, full ? [["meets", "Meets expectations / Cumple"], ["improve", "Needs improvement / Requiere mejora"], ["na", "N/A"]]
        : [["yes", "Yes / Sí"], ["no", "No"], ["na", "N/A"]]);
    };
    template.addEventListener("change", draw);
    draw();
  }
  if (shop) {
    const area = reportForm.elements.area;
    const template = reportForm.elements.template;
    const resetMachine = equipment ? window.ShopInspections.bindMachinePicker(reportForm.elements.equipment, company.code, () => area.value) : null;
    area.addEventListener("change", () => {
      resetMachine?.();
      const choices = equipment ? window.ShopInspections.equipmentTemplatesForArea(area.value) :
        window.ShopInspections.templatesForArea(area.value);
      template.disabled = !choices.length;
      template.innerHTML = '<option value="">Choose template / Seleccione</option>' +
        selectOptions(choices.map((choice) => [choice.id, choice.en + " / " + choice.es]));
      document.querySelector("#worker-checklist").replaceChildren();
    });
    template.addEventListener("change", () => {
      const selected = window.ShopInspections.templateById(template.value);
      writeChecklist(selected?.items.map(({ en, es }) => [en, es]) || [],
        [["2", "2 – Good / Bueno"], ["1", "1 – Deficient / Deficiente"], ["0", "0 – Unsafe / Inseguro"], ["na", "N/A"]]);
    });
  }
  evidence = addReportPhotos(reportForm.querySelector('button[type="submit"]'));
  reportForm.querySelector("input")?.focus();
}

function bindWorkerSupervisor() {
  const { area, foreman, foremanOther } = reportForm.elements;
  const status = reportForm.querySelector("#worker-supervisor-status");
  const retry = reportForm.querySelector("#worker-supervisor-retry");
  const manual = reportForm.querySelector("#worker-supervisor-manual");
  const code = company.code;
  let request = 0;
  const syncManual = () => {
    manual.hidden = foreman.value !== "__other__";
    foremanOther.disabled = manual.hidden;
    foremanOther.required = !manual.hidden;
    if (manual.hidden) foremanOther.value = "";
  };
  const refresh = async () => {
    const revision = ++request, department = area.value;
    foreman.disabled = true;
    foreman.innerHTML = selectOptions([["", department ? "Loading / Cargando" : "Choose department first / Seleccione primero el departamento"]]);
    syncManual();
    retry.hidden = true;
    status.textContent = "";
    if (!Object.hasOwn(departments, department)) return;
    const current = () => revision === request && foreman.isConnected && company?.code === code && area.value === department;
    let names = [];
    try {
      const entries = await workerRpc("list_toolbox_foremen", { p_company: code, p_area: department });
      if (!Array.isArray(entries)) throw Error("Invalid supervisor list");
      names = [...new Set(entries.map(entry => typeof entry?.name === "string" ? entry.name.trim() : "")
        .filter(name => name.length >= 2 && name.length <= 120))];
      if (!current()) return;
      if (!names.length) status.textContent = "No supervisors listed for this department. / No hay supervisores en la lista de este departamento.";
    } catch {
      if (!current()) return;
      status.textContent = "Could not load supervisors. Retry or enter a name. / No se pudo cargar la lista. Reintente o escriba un nombre.";
      retry.hidden = false;
    }
    foreman.innerHTML = selectOptions([["", "Choose if known / Seleccione si lo conoce"],
      ...names.map(name => [name, name]), ["__other__", "Not listed / No aparece en la lista"]]);
    foreman.disabled = false;
  };
  foreman.addEventListener("change", syncManual);
  area.addEventListener("change", refresh);
  retry.addEventListener("click", refresh);
  refresh();
}

function writeChecklist(checks, choices) {
  document.querySelector("#worker-checklist").innerHTML = checks.map(([en, es], i) =>
    `<div class="worker-check">${field([en, es],
      `<select name="check-${i}" data-check="${escaped(en)}" required><option value="">Choose / Seleccione</option>${selectOptions(choices)}</select>`
    )}</div>`).join("");
}

reportForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = reportForm.querySelector('button[type="submit"]');
  if (!selectedKind || !company || !button || button.disabled) return;
  const values = Object.fromEntries(new FormData(reportForm));
  const { area, ...report } = Object.fromEntries(Object.entries(values).filter(([key]) => !key.startsWith("check-")));
  if (report.foreman === "__other__") {
    report.foremanReported = report.foremanOther?.trim();
    if (!report.foremanReported || report.foremanReported.length < 2) {
      statusLine.textContent = "Enter the supervisor's name. / Escriba el nombre del supervisor.";
      reportForm.elements.foremanOther.focus();
      return;
    }
    delete report.foreman;
  }
  if (!report.foreman) delete report.foreman;
  delete report.foremanOther;
  if (!report.potential) delete report.potential;
  report.department = departments[area] ? departments[area][0] : area;
  const equipment = selectedKind === "machine-inspection";
  if (equipment) report.inspectionType = "machine-equipment";
  report.checklist = [...reportForm.querySelectorAll("[data-check]")].map((control) => ({
    item: control.dataset.check, answer: control.value
  }));
  if (selectedKind === "near-miss" || selectedKind === "accident") {
    report.description = [report.incidentType, report.involved, report.followUp]
      .map((value) => (value || "").trim()).filter(Boolean).join(" \u2014 ");
  }
  pendingId ||= crypto.randomUUID();
  button.disabled = true;
  reportForm.inert = true;
  statusLine.textContent = evidence.count ? "Uploading photos… / Subiendo fotos…" : "Sending to Safety… / Enviando a Seguridad…";
  try {
    const payload = {
      p_id: pendingId, p_company: company.code, p_area: area,
      p_kind: equipment ? "shop-inspection" : selectedKind, p_report: report
    };
    const id = evidence.count
      ? await workerRpc("submit_report_with_photos", evidence.payload("worker", payload))
      : await workerRpc("submit_worker_safety_report", payload);
    if (id !== pendingId) throw new Error("Submission not confirmed");
    pendingId = null;
    reportForm.dataset.dirty = "";
    reportForm.hidden = true;
    reportForm.innerHTML = "";
    evidence = null;
    statusLine.textContent = "Received by Safety. / Recibido por Seguridad. Reference: " + id;
  } catch {
    statusLine.textContent = "Submission not confirmed. Keep this page open and retry. / No cierre esta página y vuelva a intentar.";
  } finally {
    reportForm.inert = false;
    button.disabled = false;
    statusLine.focus();
  }
});

document.body.classList.add("worker-report-bg");

// Add-to-Home-Screen: real install prompt on Android, Share-sheet steps on iPhone.
(function () {
  const installBtn = document.getElementById("worker-install");
  const help = document.getElementById("worker-install-help");
  if (!installBtn) return;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("../service-worker.js").catch(() => {});
  const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  let deferred = null;
  if (!standalone) {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferred = event;
      installBtn.hidden = false;
    });
    if (isIos) installBtn.hidden = false;
  }
  installBtn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      installBtn.hidden = true;
      return;
    }
    if (help) {
      help.hidden = false;
      help.textContent = isIos
        ? "Tap the Share button, then \u201cAdd to Home Screen.\u201d / Toque Compartir y luego \u201cAgregar a inicio.\u201d"
        : "Open your browser menu and choose \u201cAdd to Home Screen\u201d or \u201cInstall.\u201d / Abra el men\u00fa del navegador y elija \u201cAgregar a inicio.\u201d";
    }
  });
  window.addEventListener("appinstalled", () => { installBtn.hidden = true; if (help) help.hidden = true; });
})();
