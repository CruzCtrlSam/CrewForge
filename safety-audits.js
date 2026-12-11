const safetyAuditWorkspaces = new Map();

function safetyAuditWorkspace() {
  const key = JSON.stringify([state.companyCode, state.auth?.uid, state.selectedArea]);
  if (!safetyAuditWorkspaces.has(key)) {
    safetyAuditWorkspaces.set(key, { key, company: state.companyCode.toUpperCase(), area: state.selectedArea });
  }
  return safetyAuditWorkspaces.get(key);
}

function safetyAuditDraftKey(workspace, template) {
  return "crewforge-safety-audit:" + workspace.key + ":" + template.id;
}

function safetyAuditDraft(workspace, template) {
  try {
    const saved = localStorage.getItem(safetyAuditDraftKey(workspace, template));
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("Safety audit draft unavailable", error);
  }
  return { id: crypto.randomUUID(), date: localDateInputValue(), location: "", responses: {}, applicability: {}, programStep: 0 };
}

function safetyAuditRefresh(workspace) {
  if ($("safetyAuditRoot") && safetyAuditWorkspace() === workspace) render();
}

async function safetyAuditLoad(workspace) {
  workspace.loading = true;
  try {
    const [templates, records] = await Promise.all([
      cloud.from("safety_audit_templates").select("id,version,title,source").eq("company_code", workspace.company).order("created_at", { ascending: false }),
      cloud.from("safety_audit_records").select("id,template_id,location,audit_date").eq("company_code", workspace.company)
        .eq("area", workspace.area).order("audit_date", { ascending: false }).order("created_at", { ascending: false }).limit(100)
    ]);
    if (templates.error || records.error) throw templates.error || records.error;
    workspace.templates = templates.data;
    workspace.records = records.data;
    const template = workspace.templates.find((entry) => entry.id === workspace.templateId) || workspace.templates[0];
    if (template) await safetyAuditSelectTemplate(workspace, template);
    workspace.error = "";
  } catch (error) {
    workspace.error = error.message || "Could not load safety audits.";
  } finally {
    workspace.loading = false;
    safetyAuditRefresh(workspace);
  }
}

async function safetyAuditSelectTemplate(workspace, template) {
  const { data, error } = await cloud.from("safety_audit_exclusions").select("question_id")
    .eq("company_code", workspace.company).eq("template_id", template.id).range(0, 999);
  if (error) throw error;
  workspace.templateId = template.id;
  workspace.template = template;
  workspace.hidden = data.map((row) => row.question_id);
  workspace.draft = safetyAuditDraft(workspace, template);
  workspace.recordStep = 0;
  workspace.record = null;
}

function safetyAuditTemplateValid(data) {
  if (data?.schema !== 1 || typeof data.title !== "string" || typeof data.version !== "string" ||
      !Array.isArray(data.sections) || !data.sections.length || !Array.isArray(data.workbook) ||
      !["pending", "legacy", "all"].includes(data.policy?.rollup) ||
      !["pending", "audit", "program"].includes(data.policy?.gate) ||
      !["pending", "allow", "zero", "review"].includes(data.policy?.emptyCompliance) ||
      !["pending", "review", "binary", "rubric"].includes(data.policy?.industrial)) return false;
  const ids = new Set();
  const sectionIds = new Set();
  return data.sections.every((section) => {
    if (typeof section?.id !== "string" || sectionIds.has(section.id) ||
        !["core", "regional", "industrial", "water"].includes(section.mode) || !Array.isArray(section.items)) return false;
    sectionIds.add(section.id);
    return section.items.every((item) => {
      const modes = section.mode === "core" ? ["compliance", "commitment"] : [section.mode];
      if (typeof item?.id !== "string" || item.id === "__programApplicability" || ids.has(item.id) || typeof item.text !== "string" ||
          !modes.includes(item.band) || !Array.isArray(item.fields) || !Array.isArray(item.notes)) return false;
      ids.add(item.id);
      return true;
    });
  });
}

function safetyAuditPercent(earned, possible) {
  return possible ? (100 * earned / possible).toFixed(1) + "%" : "N/A";
}

function safetyAuditDisplayTitle(template) {
  return template.title === "2026 Safety Audit" ? "General Safety Audit" : template.title;
}

function safetyAuditProgramStatus(section, draft, hidden, policy) {
  const applicability = draft.applicability?.[section.id];
  if (applicability !== "yes") return applicability === "no" ? "skipped" : "undecided";
  const choices = SafetyAuditScoring.responseChoices(section, policy);
  return section.items.some((item) => !hidden.has(item.id) && !choices.includes(draft.responses[item.id]?.answer))
    ? "incomplete" : "complete";
}

function safetyAuditSubmissionResponses(source, draft) {
  const responses = { ...draft.responses, __programApplicability: { ...draft.applicability } };
  for (const section of source.sections) {
    if (draft.applicability?.[section.id] === "no") {
      for (const item of section.items) responses[item.id] = { answer: "na" };
    }
  }
  return responses;
}

function safetyAuditSummary(result) {
  return `<div class="table-wrap"><table><thead><tr><th>Score</th><th>Earned</th><th>Possible</th><th>Percent</th></tr></thead><tbody>${
    [["compliance", "Compliance"], ["commitment", "Implementation / Commitment"], ["overall", "Total Audit"]].map(([key, label]) => {
      const held = (key !== "compliance" && result.problems.length) || result.missing.length;
      return `<tr><th>${label}</th><td>${held ? "—" : result.totals[key]}</td><td>${held ? "—" : result.possible[key]}</td>
        <td>${held ? "Pending" : safetyAuditPercent(result.totals[key], result.possible[key])}</td></tr>`;
    }).join("")
  }</tbody></table></div>`;
}

function safetyAuditProgramSummary(result, applicability) {
  return `<div class="table-wrap"><table><thead><tr><th>Program</th><th>Earned</th><th>Possible</th><th>Percent</th></tr></thead><tbody>${
    result.results.map((section) => {
      if (applicability?.[section.id] === "no") {
        return `<tr><th>${escapeHtml(section.id)}</th><td colspan="3">Not applicable</td></tr>`;
      }
      const held = section.held || section.rows.some((row) => row.possible === null);
      return `<tr><th>${escapeHtml(section.id)}</th><td>${held ? "—" : section.earned}</td>
        <td>${held ? "—" : section.possible}</td><td>${held ? "Pending" : safetyAuditPercent(section.earned, section.possible)}</td></tr>`;
    }).join("")
  }</tbody></table></div>`;
}

function renderWorkbookAudit() {
  if (!["Admin", "Safety"].includes(state.auth?.role)) return `<div class="notice">Safety or Admin access is required.</div>`;
  if (!cloud) return `<div class="notice">Connect to CrewForge to open company audits.</div>`;
  const workspace = safetyAuditWorkspace();
  if (workspace.loading || (!workspace.templates && !workspace.error)) return '<div id="safetyAuditRoot">Loading safety audits…</div>';
  const admin = state.auth.role === "Admin";
  const template = workspace.template;
  const record = workspace.record;
  const upload = admin ? `<details class="section-gap"><summary>Import a template version</summary>
    <label>Private template JSON<input id="safetyAuditImport" type="file" accept=".json,application/json" ${workspace.busy ? "disabled" : ""}></label></details>` : "";
  return `<div id="safetyAuditRoot">
    ${workspace.error ? `<p class="notice" role="alert">${escapeHtml(workspace.error)}</p><button data-safety-audit="reload" type="button">Reload</button>` : ""}
    ${upload}
    ${template ? `<label>Template version<select id="safetyAuditTemplate" ${workspace.busy ? "disabled" : ""}>
      ${workspace.templates.map((entry) => `<option value="${escapeHtml(entry.id)}" ${entry.id === template.id ? "selected" : ""}>${escapeHtml(safetyAuditDisplayTitle(entry))} · ${escapeHtml(entry.version)}</option>`).join("")}</select></label>
      <label>Saved audits<select id="safetyAuditRecord" ${workspace.busy ? "disabled" : ""}>
        <option value="">Current draft</option>${workspace.records.map((entry) => `<option value="${escapeHtml(entry.id)}" ${entry.id === record?.id ? "selected" : ""}>${escapeHtml(entry.audit_date)} · ${escapeHtml(entry.location)}</option>`).join("")}</select></label>
      ${renderSafetyAuditEditor(workspace, admin)}
    ` : workspace.error ? "" : '<p class="notice">A company Admin can import the General Safety Audit template here.</p>'}
  </div>`;
}

function renderSafetyAuditEditor(workspace, admin) {
  const { template, record, draft } = workspace;
  const source = template.source;
  const responses = record?.responses || safetyAuditSubmissionResponses(source, draft);
  const applicability = record ? responses.__programApplicability : draft.applicability;
  const hidden = record?.excluded || workspace.hidden;
  const result = SafetyAuditScoring.score(source, responses, hidden);
  const step = Math.max(0, Math.min(source.sections.length, (record ? workspace.recordStep : draft.programStep) || 0));
  const section = source.sections[step];
  const disabled = workspace.busy ? "disabled" : "";
  const guide = source.workbook.find((sheet) => sheet.name === "Preparing for an audit");
  const guideText = guide?.nonempty?.filter((cell) => typeof cell.value === "string").map((cell) => `<p>${escapeHtml(cell.value)}</p>`).join("") || "";
  const image = /^[A-Za-z0-9+/=]+$/.test(source.definitionPng || "") ?
    `<img class="safety-audit-definition" alt="Competent person definition from the workbook" src="data:image/png;base64,${source.definitionPng}">` : "";
  return `<div class="section-gap">
    <details><summary>Workbook instructions and reference sheets</summary>
      ${guideText}${image}
      <label>Workbook sheet<select id="safetyAuditSource">${source.workbook.map((entry, i) =>
        `<option value="${i}">${escapeHtml(entry.name)}${entry.state === "visible" ? "" : " (hidden in Excel)"}</option>`).join("")}</select></label>
      <button type="button" data-safety-audit="source">View original cells</button><div id="safetyAuditSourceCells"></div>
    </details>
    <div class="form-grid section-gap">
      <label>Audit location<input id="safetyAuditLocation" maxlength="200" value="${escapeHtml(record?.location || draft.location)}" ${record || workspace.busy ? "disabled" : ""}></label>
      <label>Audit date<input id="safetyAuditDate" type="date" value="${escapeHtml(record?.audit_date || draft.date)}" ${record || workspace.busy ? "disabled" : ""}></label>
    </div>
    ${record ? `<p class="notice">${result.problems.length ? "Saved for scoring review" : "Completed audit"}</p>` : ""}
    ${section ? renderSafetyAuditProgram(workspace, admin, step, section, responses, applicability, hidden, result.results[step]) : `
      <h3 id="safetyAuditStepHeading" tabindex="-1">Review audit</h3>
      ${safetyAuditSummary(result)}
      <details class="section-gap" open><summary>Scores by program</summary>
        <p>Program and overall scores can differ where the workbook uses different rollups.</p>
        ${safetyAuditProgramSummary(result, applicability)}</details>
      ${safetyAuditWarnings(result)}`}
    <div class="action-row section-gap">
      ${step > 0 ? `<button class="secondary-action" type="button" data-safety-audit="previous-program" ${disabled}>Back</button>` : ""}
      ${section && (record || applicability?.[section.id] === "yes") ? `<button class="primary-action" type="button" data-safety-audit="next-program" ${disabled}>${step + 1 === source.sections.length ? "Review audit" : "Next program"}</button>` : ""}
      ${record ? '<button class="secondary-action" type="button" data-safety-audit="print">Print audit</button>' :
        !section ? `<button class="primary-action" type="button" data-safety-audit="finish" ${disabled}>${result.problems.length ? "Save for review" : "Complete audit"}</button>` : ""}
    </div></div>`;
}

function renderSafetyAuditProgram(workspace, admin, step, section, responses, applicability, hidden, sectionResult) {
  const { template, record } = workspace;
  const decision = applicability?.[section.id];
  const disabled = workspace.busy ? "disabled" : "";
  const rowScores = new Map(sectionResult.rows.map((row) => [row.id, row]));
  return `<section class="section-gap">
    <p>Program ${step + 1} of ${template.source.sections.length}${section.mode === "core" ? "" : " · Supplemental"}</p>
    <h3 id="safetyAuditStepHeading" tabindex="-1">${escapeHtml(section.id)}</h3>
    ${record ? "" : `<p>Does this program apply at this location?</p>
      <div class="action-row">
        <button class="${decision === "yes" ? "primary" : "secondary"}-action" aria-pressed="${decision === "yes"}" type="button" data-safety-audit="program-yes" ${disabled}>Yes, show questions</button>
        <button class="secondary-action" type="button" data-safety-audit="program-no" ${disabled}>No, skip program</button>
      </div>`}
    ${decision === "no" ? "<p>Not applicable for this audit.</p>" : ""}
    ${decision === "no" || (!record && decision !== "yes") ? "" : `
    ${section.mode === "regional" ? '<p>Regional items are recorded separately from the core score.</p>' : ""}
    ${section.mode === "industrial" && !["rubric", "binary"].includes(template.source.policy.industrial) ? '<p>Industrial Hygiene scoring is pending rubric review.</p>' : ""}
    ${admin && !record ? `<label class="check-label"><input id="safetyAuditShowHidden" type="checkbox" ${workspace.showHidden ? "checked" : ""}>Show excluded questions for this company</label>` : ""}
    <div class="safety-audit-items">${section.items.filter((item) => !hidden.includes(item.id) || (admin && !record && workspace.showHidden)).map((item) =>
      renderSafetyAuditItem(item, section, responses[item.id], rowScores.get(item.id), template.source.policy, {
        excluded: hidden.includes(item.id), manage: admin && !record, locked: !!record || !!workspace.busy
      })).join("")}</div>`}
    </section>`;
}

function safetyAuditWarnings(result) {
  return result.problems.map((message) => `<p class="notice">${escapeHtml(message)}</p>`).join("");
}

const safetyAuditAnswerLabels = { pass: "Pass", fail: "Fail", na: "N/A" };

function renderSafetyAuditItem(item, section, response = {}, score, policy, options) {
  const fields = item.fields.map((field) => `<dt>${escapeHtml(field.label)}</dt><dd>${escapeHtml(field.value)}</dd>`).join("");
  const rubric = item.notes.map((note) => `<p>${escapeHtml(note.text)}</p>`).join("");
  const possible = SafetyAuditScoring.responseChoices(section, policy);
  const readonly = options.locked || options.excluded;
  return `<article class="safety-audit-item" data-audit-item="${escapeHtml(item.id)}">
    <header><span>${escapeHtml(item.band === "commitment" ? "Implementation / Commitment" : item.band === "compliance" ? "Compliance" : section.id)}</span>
      <h3>${item.number != null ? escapeHtml(item.number) + ". " : ""}${escapeHtml(item.text)}</h3></header>
    ${fields || rubric ? `<details open><summary>References and verification</summary><dl>${fields}</dl>${rubric}</details>` : ""}
    ${options.excluded ? '<p>Excluded by your company</p>' : `<div class="form-grid">
      <label>Response<select data-audit-response="answer" ${readonly ? "disabled" : ""}><option value="">Unanswered</option>
        ${possible.map((answer) => `<option value="${answer}" ${response.answer === answer ? "selected" : ""}>${safetyAuditAnswerLabels[answer] || answer}</option>`).join("")}</select></label>
      <label>Gaps / Findings<textarea data-audit-response="finding" ${readonly ? "readonly" : ""}>${escapeHtml(response.finding)}</textarea></label>
      <span data-audit-earned>${safetyAuditEarned(score)}</span></div>`}
    ${options.manage ? `<button class="secondary-action" type="button" data-safety-audit="${options.excluded ? "restore" : "exclude"}" ${options.locked ? "disabled" : ""}>
      ${options.excluded ? "Restore for this company" : "Exclude for this company"}</button>` : ""}
  </article>`;
}

function safetyAuditEarned(score) {
  if (score?.held) return "Score pending review";
  if (score?.possible && score.earned !== null) return `Earned ${score.earned} / ${score.possible}`;
  return "";
}

function safetyAuditSaveDraft(workspace) {
  try {
    localStorage.setItem(safetyAuditDraftKey(workspace, workspace.template), JSON.stringify(workspace.draft));
  } catch {
    showToast("Draft storage is full or unavailable on this device.");
  }
}

function safetyAuditUpdatePreview(workspace) {
  const source = workspace.template.source;
  const result = SafetyAuditScoring.score(source, safetyAuditSubmissionResponses(source, workspace.draft), workspace.hidden);
  const rows = new Map(result.results.flatMap((section) => section.rows).map((row) => [row.id, row]));
  document.querySelectorAll("#safetyAuditRoot [data-audit-earned]").forEach((element) => {
    element.textContent = safetyAuditEarned(rows.get(element.closest("[data-audit-item]").dataset.auditItem));
  });
}

function safetyAuditMove(workspace, action) {
  const { draft, record, template } = workspace;
  const { sections, policy } = template.source;
  const step = (record ? workspace.recordStep : draft.programStep) || 0;
  const section = sections[step];
  let next = step;
  if (action === "previous-program") {
    next = Math.max(0, step - 1);
  } else if (section && !record && (action === "program-yes" || action === "program-no")) {
    (draft.applicability ||= {})[section.id] = action === "program-yes" ? "yes" : "no";
    if (action === "program-no") next++;
  } else if (section && action === "next-program") {
    if (!record && safetyAuditProgramStatus(section, draft, new Set(workspace.hidden), policy) !== "complete") {
      const choices = SafetyAuditScoring.responseChoices(section, policy);
      const first = section.items.find((item) => !workspace.hidden.includes(item.id) && !choices.includes(draft.responses[item.id]?.answer));
      showToast("Answer each question in this program before continuing.");
      if (first) $("safetyAuditRoot")?.querySelector(`[data-audit-item="${CSS.escape(first.id)}"] [data-audit-response="answer"]`)?.focus();
      return;
    }
    next++;
  }
  if (record) workspace.recordStep = next;
  else {
    draft.programStep = next;
    safetyAuditSaveDraft(workspace);
  }
  workspace.error = "";
  safetyAuditRefresh(workspace);
  $("safetyAuditStepHeading")?.focus();
}

async function safetyAuditAction(workspace, action) {
  if (workspace.busy) return;
  workspace.busy = true;
  workspace.error = "";
  safetyAuditRefresh(workspace);
  try {
    await action();
  } catch (error) {
    workspace.error = error.message || "Could not save the audit change.";
  } finally {
    workspace.busy = false;
    safetyAuditRefresh(workspace);
  }
}

function bindWorkbookAudit() {
  const root = $("safetyAuditRoot");
  if (!root) return;
  const workspace = safetyAuditWorkspace();
  if (!workspace.templates && !workspace.loading && !workspace.error) void safetyAuditLoad(workspace);
  root.addEventListener("input", (event) => {
    if (workspace.record || workspace.busy || !workspace.draft) return;
    const target = event.target;
    if (target.id === "safetyAuditLocation") workspace.draft.location = target.value;
    else if (target.id === "safetyAuditDate") workspace.draft.date = target.value;
    else if (target.dataset.auditResponse) {
      const id = target.closest("[data-audit-item]").dataset.auditItem;
      (workspace.draft.responses[id] ||= {})[target.dataset.auditResponse] = target.value;
      if (target.dataset.auditResponse === "answer") safetyAuditUpdatePreview(workspace);
    } else return;
    safetyAuditSaveDraft(workspace);
  });
  root.addEventListener("change", (event) => {
    const target = event.target;
    const value = target.value;
    if (target.id === "safetyAuditShowHidden") {
      workspace.showHidden = target.checked;
      safetyAuditRefresh(workspace);
    } else if (target.id === "safetyAuditTemplate") {
      void safetyAuditAction(workspace, () => safetyAuditSelectTemplate(workspace, workspace.templates.find((entry) => entry.id === value)));
    } else if (target.id === "safetyAuditRecord") {
      void safetyAuditAction(workspace, async () => {
        if (!value) {
          workspace.record = null;
          return;
        }
        const { data, error } = await cloud.from("safety_audit_records").select("*")
          .eq("company_code", workspace.company).eq("area", workspace.area).eq("id", value).single();
        if (error) throw error;
        const template = workspace.templates.find((entry) => entry.id === data.template_id);
        if (!template) throw new Error("This audit's template version is unavailable.");
        if (workspace.templateId !== template.id) await safetyAuditSelectTemplate(workspace, template);
        workspace.record = data;
        workspace.recordStep = template.source.sections.length;
      });
    } else if (target.id === "safetyAuditImport" && target.files?.[0]) {
      const file = target.files[0];
      void safetyAuditAction(workspace, async () => {
        if (file.size > 5_000_000) throw new Error("Choose a template file smaller than 5 MB.");
        const source = JSON.parse(await file.text());
        if (!safetyAuditTemplateValid(source)) throw new Error("This file is not a CrewForge safety audit template.");
        const { data, error } = await cloud.from("safety_audit_templates").insert({
          company_code: workspace.company, version: source.version, title: source.title, source
        }).select("id").single();
        if (error) throw error;
        workspace.templateId = data.id;
        await safetyAuditLoad(workspace);
      });
    }
  });
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-safety-audit]");
    if (!button || workspace.busy) return;
    const action = button.dataset.safetyAudit;
    if (action === "reload") {
      void safetyAuditLoad(workspace);
    } else if (action === "source") {
      const sheet = workspace.template.source.workbook[Number($("safetyAuditSource").value)];
      $("safetyAuditSourceCells").innerHTML = `<div class="table-wrap"><table><thead><tr><th>Cell</th><th>Saved value</th><th>Excel formula</th></tr></thead><tbody>
        ${sheet.nonempty.map((cell) => `<tr><td>${escapeHtml(cell.ref)}</td><td>${escapeHtml(cell.value)}</td><td>${cell.formula ? "=" + escapeHtml(cell.formula) : ""}</td></tr>`).join("")}
      </tbody></table></div>`;
    } else if (action === "print") {
      safetyAuditPrint(workspace);
    } else if (action === "finish") {
      void safetyAuditAction(workspace, () => safetyAuditFinish(workspace));
    } else if (["program-yes", "program-no", "next-program", "previous-program"].includes(action)) {
      safetyAuditMove(workspace, action);
    } else if (action === "exclude" || action === "restore") {
      const id = button.closest("[data-audit-item]").dataset.auditItem;
      void safetyAuditAction(workspace, async () => {
        const key = { company_code: workspace.company, template_id: workspace.template.id, question_id: id };
        const table = cloud.from("safety_audit_exclusions");
        const { error } = await (action === "exclude" ? table.insert(key) : table.delete().match(key));
        if (error && !(action === "exclude" && error.code === "23505")) throw error;
        const existing = new Set(workspace.hidden);
        if (action === "exclude") existing.add(id);
        else existing.delete(id);
        workspace.hidden = [...existing];
      });
    }
  });
}

async function safetyAuditFinish(workspace) {
  const { draft, template } = workspace;
  const location = draft.location.trim();
  if (!location || !draft.date) throw new Error("Enter the audit location and date.");
  const settings = await cloud.from("safety_audit_exclusions").select("question_id")
    .eq("company_code", workspace.company).eq("template_id", template.id).range(0, 999);
  if (settings.error) throw settings.error;
  workspace.hidden = settings.data.map((row) => row.question_id);
  const source = template.source;
  const excluded = new Set(workspace.hidden);
  const pending = source.sections.findIndex((section) =>
    !["complete", "skipped"].includes(safetyAuditProgramStatus(section, draft, excluded, source.policy)));
  if (pending !== -1) {
    draft.programStep = pending;
    safetyAuditSaveDraft(workspace);
    throw new Error(`Review ${source.sections[pending].id} before saving.`);
  }
  const responses = safetyAuditSubmissionResponses(source, draft);
  const result = SafetyAuditScoring.score(source, responses, workspace.hidden);
  const payload = {
    company_code: workspace.company, template_id: template.id, id: draft.id, location,
    audit_date: draft.date, responses, excluded: workspace.hidden, area: workspace.area
  };
  const records = cloud.from("safety_audit_records");
  let { data, error } = await records.insert(payload).select("*").single();
  if (error?.code === "23505") {
    ({ data, error } = await cloud.from("safety_audit_records").select("*").eq("company_code", workspace.company).eq("id", draft.id).single());
  }
  if (error) throw error;
  try {
    localStorage.removeItem(safetyAuditDraftKey(workspace, template));
  } catch (error) {
    console.warn("Could not clear saved audit draft", error);
  }
  workspace.draft = safetyAuditDraft(workspace, template);
  if (workspace.draft.id === draft.id) workspace.draft.id = crypto.randomUUID();
  workspace.record = data;
  workspace.recordStep = source.sections.length;
  workspace.records = [data, ...workspace.records.filter((entry) => entry.id !== data.id)];
  showToast(result.problems.length ? "Audit saved for scoring review" : "Safety audit completed");
}

function safetyAuditPrint(workspace) {
  const { record, template } = workspace;
  const page = window.open("", "_blank");
  if (!page) return showToast("Allow pop-ups to print the audit.");
  page.opener = null;
  const result = SafetyAuditScoring.score(template.source, record.responses, record.excluded);
  const applicability = record.responses.__programApplicability;
  const hidden = new Set(record.excluded);
  const sections = template.source.sections.map((section, index) => {
    if (applicability?.[section.id] === "no") return `<section><h2>${escapeHtml(section.id)}</h2><p>Not applicable for this audit.</p></section>`;
    const scores = result.results[index];
    const rows = new Map(scores.rows.map((row) => [row.id, row]));
    return `<section><h2>${escapeHtml(section.id)} · ${scores.held ? "Pending review" : safetyAuditPercent(scores.earned, scores.possible)}</h2>
      ${section.items.filter((item) => !hidden.has(item.id)).map((item) => {
        const response = record.responses[item.id] || {};
        return `<article><h3>${escapeHtml(item.text)}</h3><dl>
          ${item.fields.map((field) => `<dt>${escapeHtml(field.label)}</dt><dd>${escapeHtml(field.value)}</dd>`).join("")}
          ${item.notes.map((note) => `<dt>Workbook note</dt><dd>${escapeHtml(note.text)}</dd>`).join("")}
          <dt>Response</dt><dd>${escapeHtml(safetyAuditAnswerLabels[response.answer] || response.answer || "Unanswered")} ${safetyAuditEarned(rows.get(item.id))}</dd>
          <dt>Gaps / Findings</dt><dd>${escapeHtml(response.finding)}</dd>
        </dl></article>`;
      }).join("")}</section>`;
  }).join("");
  page.document.write(`<!doctype html><html lang="en"><title>Safety Audit</title><style>
    body{font:14px system-ui;margin:28px;color:#142239} table{border-collapse:collapse} td,th{padding:8px;border:1px solid #929baa;text-align:left}
    article{break-inside:avoid;border-top:1px solid #c3cad3} dt{font-weight:700} dd{margin:0 0 8px;white-space:pre-wrap}
    @media print{button{display:none}}</style><button type="button" onclick="print()">Print</button>
    <h1>${escapeHtml(safetyAuditDisplayTitle(template))} · ${escapeHtml(template.version)}</h1>
    <p>${escapeHtml(record.location)} · ${escapeHtml(record.audit_date)}</p>
    ${safetyAuditSummary(result)}${safetyAuditWarnings(result)}${safetyAuditProgramSummary(result, applicability)}${sections}</html>`);
  page.document.close();
}
