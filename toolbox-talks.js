// Toolbox Talk / Stand-down sign-in sheets (Safety and foremen).
// Workers sign in from the public /toolbox/ page; rows group into a daily sheet by
// date + department + shift + foreman. Safety and foremen add topic/address and print.

function toolboxTalksForeman() {
  return state.auth?.role === "Foreman" ? (state.auth.employeeName || state.auth.name || "") : "";
}

function renderToolboxTalks() {
  const area = areas[state.selectedArea]?.label || state.selectedArea || "";
  const foremanNote = toolboxTalksForeman()
    ? `<p>${t("Showing your crew's sign-in sheets.", "Mostrando las hojas de registro de su cuadrilla.")}</p>`
    : `<p>${t("Showing toolbox-talk sign-in sheets for the selected department.", "Mostrando hojas de registro del departamento seleccionado.")}</p>`;
  return `<section class="panel">
    <h2>${t("Toolbox Talks", "Charlas de seguridad")}${toolboxTalksForeman() ? "" : ` — ${escapeHtml(area)}`}</h2>
    ${foremanNote}
    <div class="document-card section-gap">
      <h3>${t("Standing sign-in QR", "QR de registro")}</h3>
      <p class="sub">${t("Post this at the talk. Workers scan it, type their name, sign, and pick the date, foreman, department, and shift.", "Coloque esto en la charla. Los trabajadores lo escanean, escriben su nombre, firman y eligen fecha, capataz, departamento y turno.")}</p>
      <div id="toolboxQr" class="section-gap">${t("Loading QR…", "Cargando QR…")}</div>
    </div>
    <button class="secondary-action" type="button" id="refreshToolbox">${t("Refresh", "Actualizar")}</button>
    <div id="toolboxResults" class="section-gap" aria-live="polite">${t("Loading sign-in sheets…", "Cargando hojas…")}</div>
  </section>`;
}

async function bindToolboxTalks() {
  const foreman = toolboxTalksForeman();
  const companyCode = state.companyCode;
  const area = state.selectedArea;
  const results = $("toolboxResults");
  const refresh = $("refreshToolbox");
  if (refresh) refresh.onclick = () => bindToolboxTalks();

  const qrBox = $("toolboxQr");
  if (qrBox && typeof TrainingQRCode !== "undefined") {
    const url = `https://crewforgeapp.com/toolbox/?company=${encodeURIComponent(companyCode)}`;
    TrainingQRCode.toDataURL(url, { width: 640, margin: 4 }).then((src) => {
      if (!qrBox.isConnected) return;
      qrBox.innerHTML = `<img alt="Toolbox sign-in QR" style="display:block;width:min(100%,240px)" src="${src}">
        <a href="${src}" download="toolbox-signin-qr.png">${t("Download QR", "Descargar QR")}</a> ·
        <a href="${escapeHtml(url)}" target="_blank" rel="noreferrer noopener">${t("Open sign-in page", "Abrir página")}</a>`;
    }).catch(() => { qrBox.textContent = t("QR unavailable.", "QR no disponible."); });
  }

  if (!results) return;
  if (!cloud || !state.auth) { results.textContent = t("Connect and sign in to load sheets.", "Conéctese e inicie sesión."); return; }
  results.textContent = t("Loading sign-in sheets…", "Cargando hojas…");
  try {
    let query = cloud.from("toolbox_signins").select("*").eq("company_code", companyCode).eq("area", area)
      .order("sheet_date", { ascending: false }).order("created_at", { ascending: true }).limit(2000);
    if (foreman) query = query.eq("foreman", foreman);
    const { data: rows, error } = await query;
    if (error) throw error;
    const { data: meta } = await cloud.from("toolbox_sheets").select("*").eq("company_code", companyCode).eq("area", area);
    if (!results.isConnected) return;
    renderToolboxSheets(results, rows || [], meta || [], { companyCode, area });
  } catch {
    results.textContent = t("Could not load sign-in sheets. Refresh to retry.", "No se pudieron cargar las hojas. Actualice.");
  }
}

function toolboxSheetKey(s) {
  return [s.sheet_date, s.area, s.shift, s.foreman].join("|");
}

function renderToolboxSheets(container, rows, meta, ctx) {
  const groups = new Map();
  for (const row of rows) {
    const key = toolboxSheetKey(row);
    if (!groups.has(key)) groups.set(key, { date: row.sheet_date, area: row.area, shift: row.shift, foreman: row.foreman, rows: [] });
    groups.get(key).rows.push(row);
  }
  const metaByKey = new Map(meta.map((m) => [toolboxSheetKey(m), m]));
  if (!groups.size) { container.textContent = t("No sign-in sheets yet.", "Aún no hay hojas de registro."); return; }
  const deptLabel = areas[ctx.area]?.label || ctx.area;
  container.innerHTML = [...groups.values()].map((group) => {
    const m = metaByKey.get([group.date, group.area, group.shift, group.foreman].join("|")) || {};
    const attendees = group.rows.map((r) => `<li>${escapeHtml(r.worker_name)} · ${escapeHtml(new Date(r.created_at).toLocaleTimeString())}${r.signature ? ` · <img alt="signature" style="height:28px;vertical-align:middle" src="${escapeHtml(r.signature)}">` : ""}</li>`).join("");
    const k = encodeURIComponent([group.date, group.area, group.shift, group.foreman].join("|"));
    return `<details class="panel section-gap" data-sheet="${k}">
      <summary><strong>${escapeHtml(group.date)}</strong> · ${escapeHtml(deptLabel)} · ${escapeHtml(group.shift)} · ${escapeHtml(group.foreman)} · ${group.rows.length} ${t("signed in", "registrados")}${m.topic ? ` · ${escapeHtml(m.topic)}` : ""}</summary>
      <div class="form-grid section-gap">
        <label>${t("Topic", "Tema")}<input data-sheet-field="topic" value="${escapeHtml(m.topic || "")}" maxlength="200"></label>
        <label>${t("Address / location", "Dirección / ubicación")}<input data-sheet-field="address" value="${escapeHtml(m.address || "")}" maxlength="200"></label>
        <label>${t("Notes", "Notas")}<textarea data-sheet-field="notes" rows="2" maxlength="2000">${escapeHtml(m.notes || "")}</textarea></label>
      </div>
      <div class="action-row">
        <button class="primary-action table-action" type="button" data-sheet-save="${k}">${t("Save details", "Guardar")}</button>
        <button class="secondary-action table-action" type="button" data-sheet-print="${k}">${t("Print sheet", "Imprimir")}</button>
      </div>
      <h4>${t("Signed in", "Registrados")} (${group.rows.length})</h4>
      <ul>${attendees}</ul>
    </details>`;
  }).join("");

  const groupByK = new Map([...groups.values()].map((g) => [[g.date, g.area, g.shift, g.foreman].join("|"), g]));
  const metaByK = metaByKey;
  container.querySelectorAll("[data-sheet-save]").forEach((button) => {
    button.onclick = async () => {
      const key = decodeURIComponent(button.dataset.sheetSave);
      const [date, area, shift, foremanName] = key.split("|");
      const details = button.closest("[data-sheet]");
      const value = (name) => details.querySelector(`[data-sheet-field="${name}"]`)?.value.trim() || "";
      button.disabled = true;
      try {
        const { error } = await cloud.from("toolbox_sheets").upsert({
          company_code: ctx.companyCode, sheet_date: date, area, shift, foreman: foremanName,
          topic: value("topic"), address: value("address"), notes: value("notes"),
          updated_by: state.auth.uid, updated_at: new Date().toISOString()
        }, { onConflict: "company_code,sheet_date,area,shift,foreman" });
        if (error) throw error;
        showToast(t("Sheet details saved.", "Detalles guardados."));
      } catch {
        showToast(t("Could not save the sheet details.", "No se pudo guardar."));
      } finally {
        button.disabled = false;
      }
    };
  });
  container.querySelectorAll("[data-sheet-print]").forEach((button) => {
    button.onclick = () => {
      const key = decodeURIComponent(button.dataset.sheetPrint);
      const group = groupByK.get(key);
      const details = button.closest("[data-sheet]");
      const value = (name) => details.querySelector(`[data-sheet-field="${name}"]`)?.value.trim() || "";
      printToolboxSheet(group, { topic: value("topic"), address: value("address"), notes: value("notes") }, deptLabel);
    };
  });
}

function printToolboxSheet(group, meta, deptLabel) {
  const w = window.open("", "_blank");
  if (!w) return showToast(t("Allow pop-ups to print.", "Permita ventanas emergentes."));
  w.opener = null;
  const h = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const rows = group.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${h(r.worker_name)}</td><td>${h(new Date(r.created_at).toLocaleString())}</td><td>${r.signature ? `<img src="${h(r.signature)}" style="height:40px">` : ""}</td></tr>`).join("");
  w.document.write(`<!doctype html><html><head><title>Toolbox Talk — ${h(group.date)}</title>
    <style>body{font:13px Arial;color:#10273c;padding:16px}h1{color:#086456;border-bottom:3px solid #086456;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #9bb;padding:6px;text-align:left}
    .meta p{margin:4px 0}</style></head><body>
    <h1>Toolbox Talk / Stand-down Sign-in</h1>
    <div class="meta">
      <p><b>Date:</b> ${h(group.date)} &nbsp; <b>Shift:</b> ${h(group.shift)}</p>
      <p><b>Department:</b> ${h(deptLabel)} &nbsp; <b>Foreman:</b> ${h(group.foreman)}</p>
      <p><b>Topic:</b> ${h(meta.topic || "")}</p>
      <p><b>Address / location:</b> ${h(meta.address || "")}</p>
      ${meta.notes ? `<p><b>Notes:</b> ${h(meta.notes)}</p>` : ""}
    </div>
    <table><thead><tr><th>#</th><th>Name</th><th>Signed in</th><th>Signature</th></tr></thead><tbody>${rows}</tbody></table>
    </body></html>`);
  w.document.close();
  Promise.all([...w.document.images].map((img) => img.decode().catch(() => {}))).then(() => w.print()).catch(() => {});
}
