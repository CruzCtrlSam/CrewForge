// Keep derived data off public report objects and out of offline caches.
const reportEnglish = (() => {
  const cache = new WeakMap();
  const allowed = () => ["Safety","Admin"].includes(state.auth?.role);
  const title = field => ({outcome:"Potential outcome", correctiveAction:"Corrective action", notes:"Notes"})[field] || "Findings";
  function machine(entry) {
    const id = entry.templateId || entry.report?.template;
    return id && id !== "skids-walkthrough" && window.ShopInspections.templateById(id);
  }
  function rows(entry) {
    if (!allowed()) return [];
    if (!cache.has(entry)) return (machine(entry) || entry.report?.followUp || entry.report?.outcome) ?
      [["English translation", "Unavailable or loading · original only"]] : [];
    return cache.get(entry).flatMap(job => {
      const name = title(job.field);
      const review = job.history.at(-1);
      const result = [[name + " · original submission",job.original],[name + " · translation status",job.state], [name + " · source language",job.language || "undetermined"]];
      if (review) result.push([name + " · reviewed English", review.text], ["Reviewed by", review.by], ["Reviewed at", review.at]);
      if (job.machine) result.push([name + " · machine translation (English)", job.machine]);
      return result;
    });
  }
  function slot(id) {
    return allowed() ? `<section data-english="${escapeHtml(id)}" aria-live="polite">English pending / Inglés pendiente</section>` : "";
  }
  async function attach(root, entries, source, current) {
    if (!allowed() || !entries.length) return;
    if (entries.length > 100) {
      for (let i=0; i<entries.length && current(); i+=100) await attach(root,entries.slice(i,i+100),source,current);
      return;
    }
    const ids = entries.map(x => x.id);
    let jobs;
    try {
      const response = await cloud.rpc("report_english",{p_source:source,p_ids:ids});
      if (!response.error) jobs = response.data;
    } catch { /* Originals remain available. */ }
    if (!current() || !allowed()) return;
    for (const entry of entries) {
      const panel = root.querySelector('[data-english="' + CSS.escape(entry.id) + '"]');
      if (!panel) continue;
      const items = jobs?.filter(job => job.id === entry.id) || [];
      if (items.length) cache.set(entry,items); else cache.delete(entry);
      panel.innerHTML = items.length ? '<h4>English / Inglés</h4><dl>' +
        rows(entry).map(([k,v]) => `<dt>${escapeHtml(k)}</dt><dd class="safety-case-narrative">${escapeHtml(v)}</dd>`).join("") +
        '</dl><p>Verify machine translations against the original. / Verifique la traducción automática con el original.</p>' :
        "No translation available / Sin traducción disponible";
      for (const job of items) {
        const detail = document.createElement("details");
        detail.innerHTML = `<summary>${title(job.field)} · Review history / Historial (${job.history.length})</summary>`;
        for (const change of job.history) {
          const line = document.createElement("p");
          line.textContent = [change.at,change.by,change.text].join(" · ");
          detail.append(line);
        }
        panel.append(detail);
        if (state.auth.role !== "Safety") continue;
        const label = document.createElement("label");
        label.textContent = title(job.field) + " · Reviewed English / Inglés revisado";
        const input = document.createElement("textarea");
        input.maxLength = 9000;
        input.value = job.history.at(-1)?.text || job.machine || "";
        label.append(input);
        const save = document.createElement("button");
        save.type = "button";
        save.textContent = "Save reviewed English / Guardar revisión";
        save.onclick = async () => {
          if (!current() || !input.value.trim() || !confirm("Confirm the English matches the original? / ¿Confirma que el inglés coincide con el original?")) return;
          save.disabled = true;
          try {
            const {error} = await cloud.rpc("report_english",{p_source:source,p_ids:[entry.id],p_field:job.field,p_review:input.value.trim()});
            if (error) throw error;
            if (current()) await attach(root,[entry],source,current);
          } catch {
            save.disabled = false;
            showToast("Review not confirmed. Refresh. / Revisión sin confirmar. Actualice.");
          }
        };
        panel.append(label,save);
      }
      if (source === "legacy") for (const format of ["CSV","PDF"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = format;
        button.onclick = () => {
          if (!current() || !allowed()) return;
          const data = [["Reference",entry.id],["Date",entry.incident_date],["Original narrative",entry.narrative],
            ["Original potential outcome",entry.potential_outcome],...rows(entry)];
          if (format === "PDF") printSafetyExport("Near Miss",data,[],[]);
          else downloadSafetyCsv("near-miss",entry.id,entry.incident_date,data.map(x=>x[0]),[data.map(x=>x[1])]);
        };
        panel.append(button);
      }
    }
  }
  return {slot,attach,rows,machine};
})();
