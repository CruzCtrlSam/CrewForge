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
let departmentRequest = 0;
let pad;
let pending = null;
let topics;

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
  companyForm.hidden = true;
  meeting.hidden = false;
  document.querySelector("#toolbox-company-name").textContent = company.name;
  document.querySelector("#toolbox-company-logo").hidden = company.code !== "VALOR";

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

const success = document.querySelector("#toolbox-success");
const confirmation = document.querySelector("#toolbox-confirmed");
const changeCompany = document.querySelector("#toolbox-change-company");
document.querySelector("#toolbox-next").onclick = () => {
  success.hidden = true;
  confirmation.replaceChildren();
  signForm.hidden = false;
  signForm.elements.worker.focus();
};
changeCompany.addEventListener("click", () => {
  success.hidden = true;
  confirmation.replaceChildren();
  pad?.clear();
  pad = null;
  company = null;
  departmentRequest++;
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
    <section class="toolbox-card"><h3>01 · Meeting details <span class="es">Datos de la charla</span></h3><p class="sub">${bilingual(["Set once per talk, kept for the next person.", "Se conservan para la siguiente persona."])}</p>
    ${field(["Department", "Departamento"], `<select name="area" required><option value="">Choose / Seleccione</option>${options(departments)}</select>`)}
    ${field(["Foreman / supervisor", "Capataz / supervisor"], `<select name="foreman" required disabled><option value="">Choose department first / Seleccione departamento primero</option></select>`)}
    <input name="foremanOther" maxlength="120" placeholder="Foreman name / Nombre del capataz" hidden>
    ${field(["Shift", "Turno"], `<select name="shift" required><option value="">Choose / Seleccione</option><option value="Day">Day / Día</option><option value="Night">Night / Noche</option></select>`)}
    ${field(["Date", "Fecha"], `<input name="date" type="date" required value="${today()}">`)}
    <div class="toolbox-topic-label">Topics covered <span class="es">Temas de la charla</span></div><div id="toolbox-topics"></div></section>
    <section class="toolbox-card"><h3>02 · Your sign-in <span class="es">Su registro</span></h3>
    ${field(["Your name", "Su nombre"], '<input name="worker" maxlength="120" minlength="2" required autocomplete="off">')}
    <div class="toolbox-sign">
      <span class="toolbox-sign-label">${bilingual(["Signature", "Firma"])}</span>
      <button id="toolbox-open" type="button" aria-haspopup="dialog" aria-controls="toolbox-signature">
        <img hidden alt="Signature / Firma"><span>Tap to sign / Toque para firmar</span>
      </button>
      <dialog id="toolbox-signature" aria-labelledby="toolbox-sign-title">
        <h3 id="toolbox-sign-title">Sign here / Firme aquí</h3>
        <canvas id="toolbox-pad" aria-label="Signature / Firma"></canvas>
        <div class="signature-controls">
          <button type="button" id="toolbox-clear" disabled>Clear<br>Borrar</button>
          <button type="button" id="toolbox-cancel" autofocus>Cancel<br>Cancelar</button>
          <button type="button" class="primary-action" id="toolbox-save" disabled>Save<br>Guardar</button>
        </div>
      </dialog>
    </div>
    <button class="primary-action" type="submit">Sign in <span class="es">Registrarse</span></button></section>`;
  topics = ToolboxTopics.mount(document.querySelector("#toolbox-topics"));
  const foremanSelect = signForm.elements.foreman;
  const foremanOther = signForm.elements.foremanOther;
  const areaSelect = signForm.elements.area;
  const syncOther = () => {
    foremanOther.hidden = foremanSelect.value !== "__other__";
    foremanOther.required = foremanSelect.value === "__other__";
    if (foremanOther.hidden) foremanOther.value = "";
  };
  foremanSelect.addEventListener("change", syncOther);
  areaSelect.addEventListener("change", async () => {
    const request = ++departmentRequest, area = areaSelect.value;
    foremanSelect.disabled = true;
    foremanSelect.innerHTML = '<option value="">Loading… / Cargando…</option>';
    syncOther();
    if (!area) {
      foremanSelect.innerHTML = '<option value="">Choose department first / Seleccione departamento primero</option>';
      return;
    }
    try {
      const names = await rpc("list_toolbox_foremen", { p_company: company.code, p_area: area });
      if (request !== departmentRequest || !foremanSelect.isConnected) return;
      if (!Array.isArray(names)) throw Error("Invalid list");
      foremanSelect.innerHTML = '<option value="">Choose / Seleccione</option>' +
        options(names.map(entry => [entry.name, entry.name])) +
        '<option value="__other__">Not listed / No aparece en la lista</option>';
      foremanSelect.disabled = false;
      statusLine.textContent = "";
    } catch {
      if (request !== departmentRequest || !foremanSelect.isConnected) return;
      foremanSelect.innerHTML = '<option value="">Change department to retry / Cambie de departamento para reintentar</option>';
      statusLine.textContent = "Could not load supervisors. Re-select department. / No se pudo cargar la lista. Seleccione de nuevo.";
    }
  });
  pad = createSignaturePad(document.querySelector("#toolbox-pad"));

}

function createSignaturePad(canvas) {
  const dialog = canvas.closest("dialog");
  const trigger = document.querySelector("#toolbox-open");
  const preview = trigger.querySelector("img");
  const action = trigger.querySelector("span");
  const save = dialog.querySelector("#toolbox-save");
  const clear = dialog.querySelector("#toolbox-clear");
  const ctx = canvas.getContext("2d");
  let saved = "", pointer = null, last, ink = false;

  function resetDraft() {
    pointer = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ink = false;
    save.disabled = clear.disabled = true;
  }
  function updatePreview(url) {
    saved = url;
    if (url) preview.src = url;
    else preview.removeAttribute("src");
    preview.hidden = !url;
    action.textContent = url ? "Replace signature / Cambiar firma" : "Tap to sign / Toque para firmar";
  }
  // Keep the bitmap proportional when rotating the device mid-signature.
  const observer = new ResizeObserver(() => {
    if (!dialog.open || !canvas.clientWidth || !canvas.clientHeight) return;
    const width = canvas.clientWidth * 2, height = canvas.clientHeight * 2;
    if (canvas.width === width && canvas.height === height) return;
    pointer = null;
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    if (ink) copy.getContext("2d").drawImage(canvas, 0, 0);
    canvas.width = width;
    canvas.height = height;
    if (ink) fit(copy, canvas);
  });
  function fit(source, target) {
    const scale = Math.min(target.width / source.width, target.height / source.height);
    const w = source.width * scale, h = source.height * scale;
    target.getContext("2d").drawImage(source, (target.width-w)/2, (target.height-h)/2, w, h);
  }
  trigger.onclick = () => {
    resetDraft();
    dialog.showModal();
    observer.observe(canvas);
  };
  dialog.onclose = () => {
    observer.disconnect();
    resetDraft();
    trigger.focus({preventScroll:true});
  };
  dialog.querySelector("#toolbox-cancel").onclick = () => dialog.close();
  clear.onclick = resetDraft;
  // Some mobile browsers suppress the compatibility click after a drawing gesture.
  for (const button of dialog.querySelectorAll("button")) {
    button.addEventListener("touchend", event => {
      if (event.touches.length || button.disabled) return;
      const touch = event.changedTouches[0];
      event.preventDefault();
      if (button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) button.click();
    }, {passive:false});
  }
  save.onclick = () => {
    if (!ink) return;
    const png = document.createElement("canvas");
    png.width = 600;
    png.height = 200;
    fit(canvas, png);
    updatePreview(png.toDataURL("image/png"));
    dialog.close();
  };

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX-rect.left)*canvas.width/rect.width, (event.clientY-rect.top)*canvas.height/rect.height];
  }
  canvas.onpointerdown = event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    last = point(event);
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== pointer) return;
    const next = point(event);
    if (Math.hypot(next[0]-last[0], next[1]-last[1]) < 1) return;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#10273c";
    ctx.beginPath();
    ctx.moveTo(...last);
    ctx.lineTo(...next);
    ctx.stroke();
    last = next;
    ink = true;
    save.disabled = clear.disabled = false;
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
    if (pointer === event.pointerId) pointer = null;
  };
  return {
    clear() { updatePreview(""); resetDraft(); },
    isEmpty: () => !saved,
    dataUrl: () => saved
  };
}

signForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = signForm.querySelector('button[type="submit"]');
  if (!company || !button || button.disabled || signForm.hidden || signForm.inert) return;
  const values = Object.fromEntries(new FormData(signForm));
  const foreman = values.foreman === "__other__" ? (values.foremanOther || "").trim() : (values.foreman || "").trim();
  const name = (values.worker || "").trim();
  if (!values.area || !values.shift || !foreman || !values.date || name.length < 2) {
    statusLine.textContent = "Complete department, shift, foreman, date, and name. / Complete todos los campos.";
    return;
  }
  if (!topics?.values.length) {
    statusLine.textContent = "Choose at least one talk topic. / Seleccione al menos un tema.";
    return;
  }
  if (pad.isEmpty()) {
    statusLine.textContent = "Please sign before you submit. / Firme antes de enviar.";
    return;
  }
  changeCompany.disabled = true;
  signForm.inert = true;
  button.disabled = true;
  statusLine.textContent = "Signing in… / Registrando…";
  try {
    const payload = { p_company: company.code, p_date: values.date, p_area: values.area,
      p_shift: values.shift, p_foreman: foreman, p_name: name, p_signature: pad.dataUrl(), p_topics: topics.values };
    const fingerprint = JSON.stringify(payload);
    if (!pending || pending.fingerprint !== fingerprint) pending = { fingerprint, id: crypto.randomUUID() };
    const result = await rpc("submit_toolbox_signin_with_topics", { p_id: pending.id, ...payload });
    if (result !== pending.id) throw new Error("Not confirmed");
    pending = null;
    statusLine.textContent = "";
    signForm.elements.worker.value = "";
    pad.clear();
    signForm.hidden = true;
    success.hidden = false;
    confirmation.innerHTML = "You’re signed in. Your attendance has been recorded.<br><span lang='es'>Registro exitoso. Tu asistencia quedó registrada.</span>";
    confirmation.focus();
  } catch (error) {
    statusLine.textContent = error.code === "22023"
      ? "Check the date, name, supervisor and signature. / Revise la fecha, nombre, supervisor y firma."
      : error.code === "54000" ? "Too many sign-ins. Wait a minute and retry. / Espere un minuto y vuelva a intentar."
      : "Sign-in not confirmed. Keep this page open and retry. / No se confirmó. Vuelva a intentar.";
  } finally {
    signForm.inert = false;
    changeCompany.disabled = false;
    button.disabled = false;
  }
});

document.body.classList.add("toolbox-page");

// Pre-fill the company from the QR link (?company=CODE) so workers go straight to the sheet.
(async () => {
  const code = new URLSearchParams(location.search).get("company");
  if (!code) return;
  statusLine.textContent = "Loading… / Cargando…";
  try { await openCompany(code); statusLine.textContent = ""; }
  catch { statusLine.textContent = ""; }
})();
