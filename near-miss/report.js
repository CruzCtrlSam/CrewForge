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

let pending;
try {
  pending = JSON.parse(sessionStorage.getItem(storageKey));
  if (pending?.p_id) {
    for (const field of fields) form.elements[field].value = pending["p_" + field] || "";
    statusLine.textContent = "Not yet submitted. Tap Submit report to retry.\nAun no se ha enviado. Toque Enviar reporte para reintentar.";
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
    sessionStorage.setItem(storageKey, JSON.stringify(payload));
    saved = true;
  } catch { /* The filled form still stays open. */ }
  submitButton.disabled = true;
  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });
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
