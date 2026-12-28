"use strict";

const companyForm = document.querySelector("#toolbox-company");
const meeting = document.querySelector("#toolbox-meeting");
const signForm = document.querySelector("#toolbox-form");
const statusLine = document.querySelector("#toolbox-status");
const rpcEndpoint = "https://ehexrdmtqoxjywahqjmh.supabase.co/rest/v1/rpc/";
const publishableKey = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const departments = [
  ["rebarFab", "Rebar Fabrication / Fabricación de varilla"],
  ["solarPiles", "Solar Piles / Pilotes solares"],
  ["skids", "Skids / Skids"],
  ["rebarInstall", "Rebar Installation / Instalación de varilla"]
];
let company;
let foremen = [];
let pad;
let pending = null;

const escaped = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const bilingual = ([en, es]) => `${escaped(en)} <span class="es">${escaped(es)}</span>`;
const options = (values) => values.map(([value, label]) => `<option value="${escaped(value)}">${escaped(label)}</option>`).join("");
const field = (labels, control) => `<label>${bilingual(labels)}${control}</label>`;
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

async function rpc(method, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  try {
    const response = await fetch(rpcEndpoint + method, {
      method: "POST", headers: { apikey: publishableKey, "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: controller.signal
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      const error = new Error("Request failed"); error.code = detail.code; throw error;
    }
    return response.json();
  } finally { clearTimeout(timer); }
}

async function openCompany(name) {
  company = await rpc("resolve_worker_reporting_company", { p_name: name });
  if (!company?.code) return false;
  foremen = await rpc("list_worker_reporting_foremen", { p_company: company.code }).catch(() => []);
  if (!Array.isArray(foremen)) foremen = [];
  companyForm.hidden = true;
  meeting.hidden = false;
  document.querySelector("#toolbox-company-name").textContent = company.name;
  document.querySelector("#toolbox-company-logo").hidden = company.code !== "VALOR";
  if (company.code === "VALOR") document.body.classList.add("worker-report-bg");
  renderForm();
  return true;
}

companyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = companyForm.querySelector("button");
  const name = companyForm.elements.company.value.trim();
  if (button.disabled || !name) {
    if (!name) statusLine.textContent = "Enter a company name or code. / Ingrese el nombre o código.";
    return;
  }
  button.disabled = true;
  statusLine.textContent = "Checking company… / Verificando…";
  try {
    if (!(await openCompany(name))) {
      statusLine.textContent = "Toolbox sign-in is unavailable for that company. / No disponible para esa compañía.";
      return;
    }
    statusLine.textContent = "";
  } catch {
    statusLine.textContent = "Could not check the company. Try again when connected. / Intente de nuevo con conexión.";
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#toolbox-change-company").addEventListener("click", () => {
  company = null;
  pending = null;
  meeting.hidden = true;
  signForm.hidden = true;
  signForm.innerHTML = "";
  companyForm.hidden = false;
  statusLine.textContent = "";
  companyForm.reset();
  companyForm.elements.company.focus();
});

function renderForm() {
  signForm.hidden = false;
  signForm.innerHTML = `
    <p class="sub">${bilingual(["Meeting details (set once per talk, kept for the next person):", "Datos de la charla (una vez, se conservan para el siguiente):"])}</p>
    ${field(["Department", "Departamento"], `<select name="area" required><option value="">Choose / Seleccione</option>${options(departments)}</select>`)}
    ${field(["Shift", "Turno"], `<select name="shift" required><option value="">Choose / Seleccione</option><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select>`)}
    ${field(["Foreman / supervisor", "Capataz / supervisor"], foremen.length
      ? `<select name="foreman" required><option value="">Choose / Seleccione</option>${options(foremen.map((entry) => [entry.name, entry.name]))}<option value="__other__">Other / Otro</option></select>`
      : `<input name="foreman" maxlength="120" minlength="2" required>`)}
    <input name="foremanOther" maxlength="120" placeholder="Foreman name / Nombre del capataz" hidden>
    ${field(["Date", "Fecha"], `<input name="date" type="date" required value="${today()}">`)}
    <hr>
    <p class="sub">${bilingual(["Your sign-in:", "Su registro:"])}</p>
    ${field(["Your name", "Su nombre"], '<input name="worker" maxlength="120" minlength="2" required autocomplete="off">')}
    <div class="toolbox-sign">
      <span class="toolbox-sign-label">${bilingual(["Signature", "Firma"])}</span>
      <canvas id="toolbox-pad" width="600" height="200" aria-label="Signature pad"></canvas>
      <button type="button" class="text-button" id="toolbox-clear">Clear signature <span class="es">Borrar firma</span></button>
    </div>
    <button class="primary-action" type="submit">Sign in <span class="es">Registrarse</span></button>`;
  const foremanSelect = signForm.elements.foreman;
  const foremanOther = signForm.elements.foremanOther;
  if (foremanSelect && foremanSelect.tagName === "SELECT") {
    foremanSelect.addEventListener("change", () => {
      foremanOther.hidden = foremanSelect.value !== "__other__";
      foremanOther.required = foremanSelect.value === "__other__";
    });
  }
  pad = createSignaturePad(document.querySelector("#toolbox-pad"));
  document.querySelector("#toolbox-clear").addEventListener("click", () => pad.clear());
}

function createSignaturePad(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#10273c";
  let drawing = false, dirty = false, last = null;
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  };
  const start = (event) => { event.preventDefault(); drawing = true; last = point(event); };
  const move = (event) => {
    if (!drawing) return;
    event.preventDefault();
    const p = point(event);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p; dirty = true;
  };
  const end = () => { drawing = false; };
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointerleave", end);
  canvas.addEventListener("pointercancel", end);
  return {
    clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; },
    isEmpty() { return !dirty; },
    dataUrl() { return dirty ? canvas.toDataURL("image/png") : ""; }
  };
}

signForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = signForm.querySelector('button[type="submit"]');
  if (!company || !button || button.disabled) return;
  const values = Object.fromEntries(new FormData(signForm));
  const foreman = values.foreman === "__other__" ? (values.foremanOther || "").trim() : (values.foreman || "").trim();
  const name = (values.worker || "").trim();
  if (!values.area || !values.shift || !foreman || !values.date || name.length < 2) {
    statusLine.textContent = "Complete department, shift, foreman, date, and name. / Complete todos los campos.";
    return;
  }
  if (pad.isEmpty()) {
    statusLine.textContent = "Please sign before you submit. / Firme antes de enviar.";
    return;
  }
  button.disabled = true;
  statusLine.textContent = "Signing in… / Registrando…";
  try {
    const payload = { p_company: company.code, p_date: values.date, p_area: values.area,
      p_shift: values.shift, p_foreman: foreman, p_name: name, p_signature: pad.dataUrl() };
    const fingerprint = JSON.stringify(payload);
    if (!pending || pending.fingerprint !== fingerprint) pending = { fingerprint, id: crypto.randomUUID() };
    const result = await rpc("submit_toolbox_signin", { p_id: pending.id, ...payload });
    if (result !== pending.id) throw new Error("Not confirmed");
    pending = null;
    statusLine.textContent = `Signed in: ${name}. Hand the device to the next person. / Registrado: ${name}. Pase el dispositivo al siguiente.`;
    signForm.elements.worker.value = "";
    pad.clear();
    signForm.elements.worker.focus();
  } catch (error) {
    statusLine.textContent = error.code === "22023"
      ? "Check the date, name, supervisor and signature. / Revise la fecha, nombre, supervisor y firma."
      : error.code === "54000" ? "Too many sign-ins. Wait a minute and retry. / Espere un minuto y vuelva a intentar."
      : "Sign-in not confirmed. Keep this page open and retry. / No se confirmó. Vuelva a intentar.";
  } finally {
    button.disabled = false;
  }
});

document.body.classList.add("worker-report-bg");

// Pre-fill the company from the QR link (?company=CODE) so workers go straight to the sheet.
(async () => {
  const code = new URLSearchParams(location.search).get("company");
  if (!code) return;
  statusLine.textContent = "Loading… / Cargando…";
  try { await openCompany(code); statusLine.textContent = ""; }
  catch { statusLine.textContent = ""; }
})();
