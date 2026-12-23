"use strict";

const form = document.querySelector("#report");
const statusLine = document.querySelector("#status");
const submitButton = form.querySelector("button");
const storageKey = "crewforge-valor-near-miss-pending-v1";
const apiUrl = "https://ehexrdmtqoxjywahqjmh.supabase.co/rest/v1/rpc/submit_valor_near_miss";
const apiKey = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const fields = ["name", "shop", "shift", "date", "time", "location", "narrative", "outcome", "hazard", "injury"];
const dateParts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
}).formatToParts(new Date()).map(({ type, value }) => [type, value]));
form.elements.date.max = [dateParts.year, dateParts.month, dateParts.day].join("-");
const shop = new URLSearchParams(location.search).get("shop");
if (["rebarFab", "solarPiles", "skids"].includes(shop)) form.elements.shop.value = shop;
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("../service-worker.js").catch(() => {});
}

const companyCheck = document.querySelector("#company-check");
companyCheck.addEventListener("submit", async event => {
  event.preventDefault();
  const input = companyCheck.elements.company;
  const name = input.value.trim();
  if (input.readOnly) return;
  if (!name) {
    statusLine.textContent = "Enter a company name or code. / Ingrese el nombre o código de la compañía.";
    return;
  }
  input.readOnly = true;
  statusLine.textContent = "Checking company… / Verificando compañía…";
  try {
    const response = await fetch(new URL("resolve_worker_reporting_company", apiUrl), {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_name: name }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error();
    const company = await response.json();
    // This legacy endpoint always submits to the single branded program.
    if (!company?.code || company.name !== "Valor Steel") {
      statusLine.textContent = "Check the company name or code. / Verifique el nombre o código de la compañía.";
      return;
    }
    verifiedCompany = company.code;
    companyCheck.hidden = true;
    statusLine.textContent = "";
    restoreDraft();
    form.hidden = false;
    form.elements.name.focus();
  } catch {
    statusLine.textContent = "Could not check company. Retry. / No se pudo verificar la compañía. Reintente.";
  } finally {
    input.readOnly = false;
  }
});

let verifiedCompany;
let pending;
function restoreDraft() {
  try {
    pending = JSON.parse(sessionStorage.getItem(storageKey));
    if (pending?.p_id) {
      for (const field of fields) form.elements[field].value = pending["p_" + field] || "";
      statusLine.textContent = "Not yet submitted. Tap Submit report to retry.\nAun no se ha enviado. Toque Enviar reporte para reintentar.";
    }
  } catch { pending = null; }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (form.hidden || submitButton.disabled) return;
  const payload = Object.fromEntries(fields.map((field) => ["p_" + field, form.elements[field].value.trim()]));
  payload.p_time ||= null;
  payload.p_id = pending?.p_id || crypto.randomUUID();
  pending = payload;
  let saved = false;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(payload));
    saved = true;
  } catch { /* The filled form still stays open. */ }
  submitButton.disabled = true;
  try {
    let response = await fetch(apiUrl, {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });
    // Only a missing RPC proves the legacy request could not have committed.
    if (response.status === 404 && (await response.clone().json()).code === "PGRST202") {
      response = await fetch(new URL("submit_worker_safety_report", apiUrl), {
        method: "POST", headers: { apikey: apiKey, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          p_id: payload.p_id, p_company: verifiedCompany, p_area: payload.p_shop, p_kind: "near-miss",
          p_report: {reporter:payload.p_name, location:payload.p_location, shift:payload.p_shift,
            date:payload.p_date, time:payload.p_time, description:payload.p_narrative, followUp:payload.p_narrative,
            outcome:payload.p_outcome, hazard:payload.p_hazard, injury:payload.p_injury}
        })
      });
    }
    if (!response.ok || await response.json() !== payload.p_id) throw new Error("Submission unconfirmed");
    try { sessionStorage.removeItem(storageKey); } catch { /* No further action needed. */ }
    pending = null;
    form.reset();
    form.hidden = true;
    statusLine.textContent = "Received by Safety. Pending review.\nRecibido por Seguridad. Pendiente de revision.\nReference / Referencia: " + payload.p_id;
  } catch {
    statusLine.textContent = saved
      ? "Not confirmed. Saved in this tab. Retry when connected.\nSin confirmar. Guardado en esta pestana. Reintente cuando tenga conexion."
      : "Not confirmed. Keep this page open and retry.\nSin confirmar. No cierre esta pagina y vuelva a intentar.";
  } finally {
    submitButton.disabled = false;
    statusLine.focus();
  }
});

submitButton.insertAdjacentHTML("beforebegin", reportPriority.render(true));
form.addEventListener("change", () => reportPriority.update(form));
