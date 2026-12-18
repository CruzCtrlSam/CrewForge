"use strict";

const form = document.querySelector("#report");
const statusLine = document.querySelector("#status");
const submitButton = form.querySelector("button");
const evidence = addReportPhotos(submitButton);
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

let pending;
try {
  pending = JSON.parse(sessionStorage.getItem(storageKey));
  if (pending?.p_id) {
    for (const field of fields) form.elements[field].value = pending["p_" + field] || "";
    statusLine.textContent = pending.photoCount
      ? "Reselect photos before retrying. / Vuelva a seleccionar las fotos antes de reintentar."
      : "Not yet submitted. Tap Submit report to retry.\nAun no se ha enviado. Toque Enviar reporte para reintentar.";
  }
} catch { pending = null; }

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  const payload = Object.fromEntries(fields.map((field) => ["p_" + field, form.elements[field].value.trim()]));
  payload.p_time ||= null;
  payload.p_id = pending?.p_id || crypto.randomUUID();
  pending = payload;
  let saved = false;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ ...payload, photoCount: evidence.count }));
    saved = true;
  } catch { /* The filled form still stays open. */ }
  submitButton.disabled = true;
  try {
    form.inert = true;
    if (evidence.count) statusLine.textContent = "Uploading photos… / Subiendo fotos…";
    const url = evidence.count ? apiUrl.replace("submit_valor_near_miss", "submit_report_with_photos") : apiUrl;
    const response = await fetch(url, {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(evidence.count ? evidence.payload("valor", payload) : payload),
      signal: AbortSignal.timeout(evidence.count ? 120000 : 15000)
    });
    if (!response.ok || await response.json() !== payload.p_id) throw new Error("Submission unconfirmed");
    try { sessionStorage.removeItem(storageKey); } catch { /* No further action needed. */ }
    pending = null;
    form.reset();
    form.hidden = true;
    statusLine.textContent = "Received by Safety. Pending review.\nRecibido por Seguridad. Pendiente de revision.\nReference / Referencia: " + payload.p_id;
  } catch {
    statusLine.textContent = saved && !evidence.count
      ? "Not confirmed. Saved in this tab. Retry when connected.\nSin confirmar. Guardado en esta pestana. Reintente cuando tenga conexion."
      : "Not confirmed. Keep this page open and retry.\nSin confirmar. No cierre esta pagina y vuelva a intentar.";
  } finally {
    form.inert = false;
    submitButton.disabled = false;
    statusLine.focus();
  }
});
