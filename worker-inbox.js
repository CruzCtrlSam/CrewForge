const workerInboxKinds = {
  "near-miss": "Near Miss", accident: "Incident", "shop-inspection": "Shop Inspection", "field-audit": "Installation Field Audit"
};
const workerInboxLabels = {
  reporter: "Submitted by", location: "Location", date: "Date", time: "Time", equipment: "Equipment",
  shift: "Shift", template: "Inspection template", involved: "Person involved", description: "What happened",
  impact: "Injury or potential impact", followUp: "Findings or follow-up"
};

function renderWorkerSafetyInbox() {
  return `<section class="panel">
    <h2>${t("Worker Safety Inbox", "Reportes de trabajadores")}</h2>
    <p>Review worker submissions from all departments. Each report stays in this company’s Safety workspace.</p>
    <button class="secondary-action" type="button" id="refreshWorkerInbox">Refresh / Actualizar</button>
    <div id="workerSafetyInboxResults" class="section-gap" aria-live="polite">Loading worker submissions…</div>
  </section>`;
}

function workerSafetyReportCard(entry) {
  const report = entry.report || {};
  const fields = Object.entries(workerInboxLabels).map(([key, label]) =>
    typeof report[key] === "string" && report[key] ? `<dt>${label}</dt><dd>${escapeHtml(report[key])}</dd>` : "").join("");
  const checks = Array.isArray(report.checklist) ? report.checklist.map((answer) =>
    `<li><strong>${escapeHtml(answer?.answer)}</strong> · ${escapeHtml(answer?.item)}</li>`).join("") : "";
  return `<details class="panel section-gap safety-audit-item">
    <summary>${escapeHtml(workerInboxKinds[entry.kind] || entry.kind)} · ${escapeHtml(areas[entry.area]?.label || entry.area)} ·
      ${escapeHtml(report.location)} · ${entry.reviewed_at ? "Reviewed" : "New"}</summary>
    <p>Received ${escapeHtml(new Date(entry.received_at).toLocaleString())} · Reference ${escapeHtml(entry.id)}</p>
    <dl>${fields}</dl>
    ${checks ? `<h3>Checklist</h3><ul>${checks}</ul>` : ""}
    ${isWorkerInspection(entry) ? `<div class="action-row">
      <button class="secondary-action" type="button" data-worker-inspection-csv="${escapeHtml(entry.id)}">${t("Download CSV", "Descargar CSV")}</button>
      <button class="secondary-action" type="button" data-worker-inspection-pdf="${escapeHtml(entry.id)}">${t("Save as PDF", "Guardar como PDF")}</button>
    </div>` : ""}
    ${entry.reviewed_at ? "" : `<button class="secondary-action" type="button" data-review-worker-report="${escapeHtml(entry.id)}">Mark reviewed</button>`}
  </details>`;
}

function isWorkerInspection(entry) {
  return entry.kind === "shop-inspection" || entry.kind === "field-audit";
}

function exportWorkerInspection(entry, pdf) {
  const report = entry.report || {};
  const details = [["Record ID", entry.id], ["Department", areas[entry.area]?.label || entry.area],
    ["Received", entry.received_at], ["Reviewed", entry.reviewed_at || "Awaiting review"],
    ...Object.entries(workerInboxLabels).map(([key, label]) => [label, report[key]])];
  const headers = ["Checklist item", "Response"];
  const rows = Array.isArray(report.checklist) ? report.checklist.map((item) => [item?.item, item?.answer]) : [];
  const title = workerInboxKinds[entry.kind];
  if (pdf) return printSafetyExport(title, details, headers, rows);
  downloadSafetyCsv(entry.kind, entry.id, report.date, ["Report", ...details.map(([label]) => label), ...headers],
    (rows.length ? rows : [["", ""]]).map((row) => [title, ...details.map(([, value]) => value), ...row]));
}

function bindWorkerSafetyInbox() {
  const output = $("workerSafetyInboxResults");
  if (!output) return;
  const company = state.companyCode;
  const user = state.auth?.uid;
  let entries = [];
  const isCurrent = () => output.isConnected && state.companyCode === company && state.auth?.uid === user;
  const reload = async () => {
    if (!cloud || !["Safety", "Admin"].includes(state.auth?.role)) {
      output.textContent = "Sign in as Safety or Admin to review worker submissions.";
      return;
    }
    output.textContent = "Loading worker submissions…";
    const { data, error } = await cloud.from("worker_safety_inbox").select("*")
      .eq("company_code", company.toUpperCase()).order("received_at", { ascending: false }).limit(100);
    if (!isCurrent()) return;
    if (error) {
      output.textContent = "Could not load the inbox. Try Refresh.";
      return;
    }
    entries = data;
    output.innerHTML = data.length ? data.map(workerSafetyReportCard).join("") : '<p class="empty-state">No worker submissions yet.</p>';
  };
  $("refreshWorkerInbox")?.addEventListener("click", reload);
  output.addEventListener("click", async (event) => {
    const exportButton = event.target.closest("[data-worker-inspection-csv], [data-worker-inspection-pdf]");
    if (exportButton && isCurrent() && ["Safety", "Admin"].includes(state.auth?.role)) {
      const id = exportButton.dataset.workerInspectionCsv || exportButton.dataset.workerInspectionPdf;
      const entry = entries.find((item) => item.id === id && isWorkerInspection(item));
      if (entry) exportWorkerInspection(entry, Boolean(exportButton.dataset.workerInspectionPdf));
      return;
    }
    const button = event.target.closest("[data-review-worker-report]");
    if (!button || !isCurrent() || button.disabled) return;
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
