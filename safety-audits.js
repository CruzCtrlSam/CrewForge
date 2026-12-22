const safetyAuditWorkspaces = new Map();

function safetyAuditWorkspace(formType = $("safetyAuditRoot")?.dataset.formType || "") {
  const scope = [state.companyCode, state.auth?.uid, state.selectedArea];
  const key = JSON.stringify(formType ? [...scope, formType] : scope);
  if (!safetyAuditWorkspaces.has(key)) {
    safetyAuditWorkspaces.set(key, { key, company: state.companyCode.toUpperCase(), area: state.selectedArea, user: state.auth?.uid, formType });
  }
  return safetyAuditWorkspaces.get(key);
}

function safetyAuditDraftKey(workspace, template) {
  return "crewforge-safety-audit:" + workspace.key + ":" + template.id + (workspace.sharedId ? ":" + workspace.sharedId : "");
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
    workspace.templates = templates.data.map((template) => safetyAuditTemplateForCompany(template, workspace.company));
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
  await safetyAuditFlush(workspace);
  const { data, error } = await cloud.from("safety_audit_exclusions").select("question_id")
    .eq("company_code", workspace.company).eq("template_id", template.id).range(0, 999);
  if (error) throw error;
  workspace.templateId = template.id;
  workspace.template = template;
  workspace.hidden = data.map((row) => row.question_id);
  workspace.sharedId = null;
  workspace.syncClosed = false;
  workspace.syncConflict = null;
  workspace.syncMessage = "";
  workspace.shareEmails = [];
  workspace.draft = safetyAuditDraft(workspace, template);
  workspace.recordStep = 0;
  workspace.record = null;
  await safetyAuditPull(workspace);
}

function safetyAuditDraftQuery() {
  return cloud.from("safety_audit_drafts");
}

function safetyAuditDraftScope(query, workspace) {
  query.eq("company_code", workspace.company).eq("area", workspace.area);
  if (workspace.formType) query.eq("form_type", workspace.formType).is("template_id", null);
  else query.eq("template_id", workspace.template.id);
  if (workspace.sharedId) query.eq("draft_id", workspace.sharedId);
  return query;
}

function safetyAuditDraftPayload(draft) {
  const { id, date, location, responses, applicability, programStep, form } = draft;
  return { id, date, location, responses, applicability, programStep, form };
}

function safetyAuditHasWork(draft) {
  return Boolean(draft.form || draft.location || draft.programStep || Object.keys(draft.responses || {}).length || Object.keys(draft.applicability || {}).length);
}

function safetyAuditAdopt(workspace, remote) {
  workspace.draft = { ...remote.draft, syncRevision: remote.revision };
  workspace.syncMessage = "Draft saved to CrewForge";
  workspace.syncConflict = null;
  safetyAuditCacheDraft(workspace);
}

async function safetyAuditPull(workspace) {
  if (!workspace.template || !workspace.user) return;
  await safetyAuditFlush(workspace);
  const { data, error } = await safetyAuditDraftScope(
    safetyAuditDraftQuery().select("draft_id,owner_id,revision,draft"), { ...workspace, sharedId: null }
  );
  if (error) {
    workspace.syncMessage = "CrewForge is unavailable. Draft changes stay on this device.";
    return;
  }
  workspace.sharedDrafts = data.filter((row) => row.owner_id !== workspace.user);
  const remote = data.find((row) => workspace.sharedId ? row.draft_id === workspace.sharedId : row.owner_id === workspace.user);
  const local = workspace.draft;
  const unsynced = local.syncPending || (!local.syncRevision && safetyAuditHasWork(local));
  workspace.syncConflict = null;
  if (remote) {
    if (unsynced && local.syncRevision !== remote.revision) workspace.syncConflict = remote;
    else if (!unsynced) safetyAuditAdopt(workspace, remote);
  } else if (workspace.sharedId || local.syncRevision) {
    safetyAuditCloseUnavailableDraft(workspace);
    return;
  } else if (unsynced) {
    local.syncPending = true;
  }
  workspace.syncClosed = false;
  if (local.syncPending && !workspace.syncConflict) await safetyAuditFlush(workspace);
  if (!workspace.sharedId && workspace.draft.syncRevision) {
    const shares = await cloud.from("safety_audit_draft_shares").select("recipient_email").eq("draft_id", workspace.draft.id);
    if (!shares.error) workspace.shareEmails = shares.data.map((row) => row.recipient_email);
  }
}

function safetyAuditCloseUnavailableDraft(workspace) {
  workspace.syncClosed = true;
  workspace.syncMessage = "This draft was completed, discarded, or is no longer shared.";
  if (workspace.sharedId) {
    workspace.draft = { id: crypto.randomUUID(), date: localDateInputValue(), location: "", responses: {}, applicability: {}, programStep: 0 };
    workspace.deviceFiles = null;
    safetyAuditCacheDraft(workspace);
  }
}

function safetyAuditSyncStatus(workspace) {
  if (workspace.syncConflict) return "This draft has changes on another device. Choose which version to continue.";
  return workspace.syncMessage || "Changes will save to CrewForge as you work.";
}

function safetyAuditShowSync(workspace, message) {
  workspace.syncMessage = message;
  if ($("safetyAuditRoot") && safetyAuditWorkspace() === workspace) {
    const status = $("safetyAuditSyncStatus");
    if (status) status.textContent = safetyAuditSyncStatus(workspace);
  }
}

async function safetyAuditFlush(workspace) {
  if (workspace.flushDraft) return workspace.flushDraft;
  clearTimeout(workspace.draftTimer);
  if (!workspace.draft?.syncPending || workspace.syncConflict || workspace.syncClosed) return;
  workspace.flushDraft = safetyAuditSendDraft(workspace);
  try {
    await workspace.flushDraft;
  } finally {
    workspace.flushDraft = null;
  }
}

async function safetyAuditSendDraft(workspace) {
  while (workspace.draft.syncPending) {
    const draft = workspace.draft;
    const payload = safetyAuditDraftPayload(draft);
    const snapshot = JSON.stringify(payload);
    const revision = crypto.randomUUID();
    const row = { revision, draft: JSON.parse(snapshot) };
    safetyAuditShowSync(workspace, "Saving draft to CrewForge…");
    let result;
    try {
      if (draft.syncRevision) {
        result = await safetyAuditDraftScope(safetyAuditDraftQuery(workspace).update(row), workspace)
          .eq("draft_id", draft.id).eq("revision", draft.syncRevision).select("revision").maybeSingle();
      } else {
        result = await safetyAuditDraftQuery(workspace).insert({
          ...row, draft_id: draft.id, company_code: workspace.company, owner_id: workspace.user,
          template_id: workspace.template.id, area: workspace.area,
          ...(workspace.formType ? { form_type: workspace.formType } : {})
        }).select("revision").single();
      }
      if (result.error && result.error.code !== "23505") throw result.error;
      if (!result.data) {
        const lookup = safetyAuditDraftScope(safetyAuditDraftQuery().select("draft_id,owner_id,revision,draft"), workspace);
        if (!workspace.sharedId) lookup.eq("owner_id", workspace.user);
        const remote = await lookup.maybeSingle();
        if (remote.error) throw remote.error;
        workspace.syncConflict = remote.data;
        if (!remote.data) safetyAuditCloseUnavailableDraft(workspace);
        safetyAuditRefresh(workspace);
        return;
      }
      draft.syncRevision = revision;
      draft.syncPending = snapshot !== JSON.stringify(safetyAuditDraftPayload(draft));
      safetyAuditCacheDraft(workspace);
      safetyAuditShowSync(workspace, "Draft saved to CrewForge");
    } catch {
      safetyAuditShowSync(workspace, "CrewForge is unavailable. Draft changes stay on this device until they sync.");
      return;
    }
  }
}

function safetyAuditTemplateValid(data) {
  if (data?.schema !== 1 || typeof data.title !== "string" || typeof data.version !== "string" ||
      !Array.isArray(data.sections) || !data.sections.length ||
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

function safetyAuditImportSource({ schema, title, version, sections, policy, sourceHash }) {
  return { schema, title, version, sections, policy, sourceHash };
}

function safetyAuditPercent(earned, possible) {
  return possible ? (100 * earned / possible).toFixed(1) + "%" : "N/A";
}

function safetyAuditDisplayTitle(template) {
  return template.title === "2026 Safety Audit" ? "General Safety Audit" : template.title;
}

function safetyAuditTemplateForCompany(template, company) {
  if (company !== "VALOR") return template;
  // Update the display copy while preserving the imported source, scoring, and record IDs.
  const brand = (value) => typeof value === "string"
    ? value.replace(/\b(?:CMC(?:[ \t]+Americas)?|CMCO)\b/gi, "Valor Steel")
    : value;
  const brandNote = (note) => ({ ...note, text: brand(note.text) });
  const source = template.source;
  return {
    ...template,
    title: brand(template.title),
    source: {
      ...source,
      sections: source.sections.map((section) => ({
        ...section,
        items: section.items.map((item) => ({
          ...item,
          text: brand(item.text),
          fields: item.fields.map((field) => ({ ...field, label: brand(field.label), value: brand(field.value) })),
          notes: item.notes.map(brandNote)
        }))
      }))
    }
  };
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

function renderGeneralSafetyAudit() {
  if (!["Admin", "Safety"].includes(state.auth?.role)) return `<div class="notice">Safety or Admin access is required.</div>`;
  if (!cloud) return `<div class="notice">Connect to CrewForge to open company audits.</div>`;
  const workspace = safetyAuditWorkspace("");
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
      ${renderSafetyAuditSharing(workspace)}
      <label>Saved audits<select id="safetyAuditRecord" ${workspace.busy ? "disabled" : ""}>
        <option value="">Current draft</option>${workspace.records.map((entry) => `<option value="${escapeHtml(entry.id)}" ${entry.id === record?.id ? "selected" : ""}>${escapeHtml(entry.audit_date)} · ${escapeHtml(entry.location)}</option>`).join("")}</select></label>
      ${workspace.syncClosed && !record ? "" : renderSafetyAuditEditor(workspace, admin)}
    ` : workspace.error ? "" : '<p class="notice">A company Admin can import the General Safety Audit template here.</p>'}
  </div>`;
}

function renderSafetyAuditSharing(workspace) {
  const { busy, draft, sharedId, sharedDrafts, record } = workspace;
  const disabled = busy ? "disabled" : "";
  return `${sharedId || sharedDrafts?.length ? `<label>Open draft<select id="safetyAuditSharedDraft" ${disabled}>
    <option value="">My draft</option>
    ${(sharedDrafts || []).map((entry) => `<option value="${escapeHtml(entry.draft_id)}" ${sharedId === entry.draft_id ? "selected" : ""}>
      Shared with me · ${escapeHtml(entry.draft.location || "Unnamed location")} · ${escapeHtml(entry.draft.date || "")}</option>`).join("")}
    ${sharedId && !sharedDrafts?.some((entry) => entry.draft_id === sharedId) ? '<option value="" selected>Shared draft unavailable</option>' : ""}
    </select></label>` : ""}
    ${record || !draft ? "" : `<p id="safetyAuditSyncStatus" role="status">${escapeHtml(safetyAuditSyncStatus(workspace))}</p>
      ${workspace.syncConflict ? `<div class="action-row">
        <button type="button" class="secondary-action" data-safety-audit="use-crewforge-draft" ${disabled}>Continue CrewForge copy</button>
        <button type="button" class="secondary-action" data-safety-audit="keep-device-draft" ${disabled}>Use this device’s copy</button>
      </div>` : ""}
      ${workspace.syncClosed ? `<button type="button" class="secondary-action" data-safety-audit="open-own-draft" ${disabled}>
        ${sharedId ? "Return to my draft" : "Start a new draft"}</button>` : `
      <div class="action-row section-gap">
        ${sharedId ? "" : `<button type="button" class="primary-action" data-safety-audit="toggle-share" aria-expanded="${!!workspace.shareOpen}" aria-controls="safetyAuditSharingPanel" ${disabled}>Share</button>
          <button type="button" class="danger-action" data-safety-audit="discard-draft" ${disabled}>Discard Draft</button>`}
        <button type="button" class="secondary-action" data-safety-audit="refresh-draft" ${disabled}>Check for updates</button>
      </div>
      ${sharedId ? "<p>Shared with you. Your edits sync to the same draft.</p>" : `<section id="safetyAuditSharingPanel" class="section-gap" ${workspace.shareOpen ? "" : "hidden"}>
        <p>Invite a Safety or Admin teammate in your company. They can open the shared draft in this department.</p>
        <label>Teammate’s email<input id="safetyAuditShareEmail" type="email" autocomplete="off" ${disabled}></label>
        <button type="button" class="secondary-action" data-safety-audit="share-draft" ${disabled}>Share with teammate</button>
        ${(workspace.shareEmails || []).map((email) => `<div class="action-row"><span>${escapeHtml(email)}</span>
          <button type="button" class="secondary-action" data-safety-audit="revoke-draft" data-share-email="${escapeHtml(email)}" ${disabled}>Remove access</button></div>`).join("")}
      </section>`}`}`}`;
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
  const disabled = workspace.busy || (!record && workspace.syncClosed) ? "disabled" : "";
  return `<div class="section-gap">
    <details><summary>Audit instructions</summary>
      <p>Review the references and verify that each applicable practice works on site. Use Gaps / Findings to explain failures and record improvements.</p>
      <p>Skip programs that do not apply at this location. For individual questions that do not apply, choose N/A.</p>
    </details>
    <div class="form-grid section-gap">
      <label>Audit location<input id="safetyAuditLocation" maxlength="200" value="${escapeHtml(record?.location || draft.location)}" ${record ? "disabled" : disabled}></label>
      <label>Audit date<input id="safetyAuditDate" type="date" value="${escapeHtml(record?.audit_date || draft.date)}" ${record ? "disabled" : disabled}></label>
    </div>
    ${record ? `<p class="notice">${result.problems.length ? "Saved for scoring review" : "Completed audit"}</p>
      <div class="action-row">
        <button class="secondary-action" type="button" data-safety-audit="csv" ${disabled}>Download CSV</button>
        <button class="secondary-action" type="button" data-safety-audit="print" ${disabled}>Save as PDF</button>
        ${safetyMailButton("audit", record.id)}
      </div>` : ""}
    ${section ? renderSafetyAuditProgram(workspace, admin, step, section, responses, applicability, hidden, result.results[step]) : `
      <h3 id="safetyAuditStepHeading" tabindex="-1">Review audit</h3>
      ${safetyAuditSummary(result)}
      <details class="section-gap" open><summary>Scores by program</summary>
        <p>Some questions count toward a program score only, so program and overall scores can differ.</p>
        ${safetyAuditProgramSummary(result, applicability)}</details>
      ${safetyAuditWarnings(result)}`}
    <div class="action-row section-gap">
      ${step > 0 ? `<button class="secondary-action" type="button" data-safety-audit="previous-program" ${disabled}>Back</button>` : ""}
      ${section && (record || applicability?.[section.id] === "yes") ? `<button class="primary-action" type="button" data-safety-audit="next-program" ${disabled}>${step + 1 === source.sections.length ? "Review audit" : "Next program"}</button>` : ""}
      ${!record && !section ? `<button class="primary-action" type="button" data-safety-audit="finish" ${disabled}>${result.problems.length ? "Save for review" : "Complete audit"}</button>` : ""}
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
        excluded: hidden.includes(item.id), manage: admin && !record, locked: !!record || !!workspace.busy || !!workspace.syncClosed
      })).join("")}</div>`}
    </section>`;
}

function safetyAuditWarnings(result) {
  return result.problems.map((message) => `<p class="notice">${escapeHtml(message)}</p>`).join("");
}

const safetyAuditAnswerLabels = { pass: "Pass", fail: "Fail", na: "N/A" };

function safetyAuditReferenceText(sheetName, cell, value) {
  const isCompanyReference =
    (sheetName === "Contractor Safety" && ["D3", "D12", "D13"].includes(cell)) ||
    (sheetName === "Power Elevated Platforms" && cell === "D5");
  if (!isCompanyReference || typeof value !== "string" || !/^Per (?:the )?(?:CMC|Valor Steel)\b/.test(value)) return value;
  return value.replace(/\baccident(s?)\b/g, "incident$1");
}

function renderSafetyAuditReferenceFields(sheetName, fields) {
  return fields.map(({ cell, label, value }) =>
    `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(safetyAuditReferenceText(sheetName, cell, value))}</dd>`
  ).join("");
}

function renderSafetyAuditItem(item, section, response = {}, score, policy, options) {
  const fields = renderSafetyAuditReferenceFields(section.id, item.fields);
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

function safetyAuditCacheDraft(workspace) {
  try {
    localStorage.setItem(safetyAuditDraftKey(workspace, workspace.template), JSON.stringify(workspace.draft));
  } catch {
    showToast("Draft storage is full or unavailable on this device.");
  }
}

function safetyAuditSaveDraft(workspace, immediate = false) {
  workspace.draft.syncPending = true;
  safetyAuditCacheDraft(workspace);
  if (immediate) return safetyAuditFlush(workspace);
  clearTimeout(workspace.draftTimer);
  safetyAuditShowSync(workspace, "Draft saved on this device. Waiting to sync…");
  workspace.draftTimer = setTimeout(() => void safetyAuditFlush(workspace), 350);
}

async function safetyAuditDiscard(workspace) {
  clearTimeout(workspace.draftTimer);
  if (workspace.flushDraft) await workspace.flushDraft;
  if (workspace.sharedId || workspace.syncConflict) throw new Error("Review the latest copy as the draft owner before discarding.");
  const { draft, template } = workspace;
  const { error } = await cloud.rpc("discard_safety_audit_draft", {
    p_id: draft.id, p_revision: draft.syncRevision || null
  });
  if (error) throw error;
  try {
    localStorage.removeItem(safetyAuditDraftKey(workspace, template));
  } catch {
    showToast("Discarded from CrewForge. This browser could not clear its local copy.");
  }
  workspace.draft = { id: crypto.randomUUID(), date: localDateInputValue(), location: "", responses: {}, applicability: {}, programStep: 0 };
  workspace.shareEmails = [];
  workspace.shareOpen = false;
  workspace.syncClosed = false;
  workspace.syncConflict = null;
  workspace.syncMessage = "Draft discarded";
  workspace.deviceFiles = null;
  safetyAuditCacheDraft(workspace);
  showToast("Draft discarded and shared access removed.");
}

function renderSafetyFormDraft(formType) {
  if (!cloud || !["Admin", "Safety"].includes(state.auth?.role)) return "";
  const workspace = safetyAuditWorkspace(formType);
  if (!workspace.template) {
    workspace.template = { id: null };
    workspace.draft = safetyAuditDraft(workspace, workspace.template);
  }
  return `<div id="safetyAuditRoot" data-form-type="${escapeHtml(formType)}">
    ${workspace.error ? `<p class="notice" role="alert">${escapeHtml(workspace.error)}</p>` : ""}
    ${workspace.formReady ? renderSafetyAuditSharing(workspace) : '<p role="status">Checking for a saved draft…</p>'}
    <p class="sub">Shared drafts include form answers. Attach evidence and sign on the device where you save the form.</p>
  </div>`;
}

function safetyFormDraftControls(fields) {
  return [...fields.querySelectorAll("input:not([type=file]), textarea, select")].filter((control) =>
    !control.disabled && !control.readOnly && control.id !== "safetyTypeSelect");
}

function safetyFormDraftControlKey(control) {
  if (control.id) return control.id;
  if (control.dataset.accidentYn) return "yn:" + control.dataset.accidentYn;
  if (control.dataset.accidentInjury) return "injury:" + control.dataset.accidentInjury;
  if (control.name.startsWith("answer-")) return control.name + ":" + control.value;
  return control.name;
}

function captureSafetyFormDraft(workspace) {
  const fields = $("safetyDraftFields");
  if (!fields || !$("safetyAuditRoot") || safetyAuditWorkspace() !== workspace || workspace.syncClosed || !workspace.formReady) return;
  const form = {
    controls: Object.fromEntries(safetyFormDraftControls(fields).filter((control) => !control.closest(".annual-action"))
      .map((control) => [safetyFormDraftControlKey(control), control.type === "checkbox" ? control.checked : control.value])),
    body: [...fields.querySelectorAll('[data-accident-body-region][aria-pressed="true"]')].map((button) => button.dataset.accidentBodyRegion),
    actions: [...fields.querySelectorAll(".annual-action")].map((row) =>
      Object.fromEntries([...row.querySelectorAll("input")].map((input) => [input.name, input.value])))
  };
  workspace.draft.form = form;
  workspace.draft.location = form.controls.safetyLocation || form.controls.location || "";
  workspace.draft.date = form.controls.safetyDate || form.controls.date || localDateInputValue();
  if ($("safetyFiles")?.files?.length) workspace.deviceFiles = $("safetyFiles").files;
  safetyAuditSaveDraft(workspace);
}

function bindSafetyFormDraft(workspace) {
  const fields = $("safetyDraftFields");
  if (!fields) return;
  if (!workspace.formReady && !workspace.loading) {
    workspace.loading = true;
    void safetyAuditPull(workspace).finally(() => {
      workspace.loading = false;
      workspace.formReady = true;
      safetyAuditRefresh(workspace);
    });
  }
  fields.inert = workspace.syncClosed || !workspace.formReady;
  fields.hidden = !!workspace.syncClosed;
  const form = workspace.draft.form;
  if (form) {
    const topic = $("annualEvaluationTopic");
    const savedTopic = form.controls?.annualEvaluationTopic;
    if (topic && savedTopic && topic.value !== savedTopic && Object.hasOwn(annualEvaluationTopics, savedTopic)) {
      topic.value = savedTopic;
      $("annualEvaluationChecklist").innerHTML = renderAnnualChecklist(savedTopic);
    }
    if ($("annualActionRows") && Array.isArray(form.actions)) {
      $("annualActionRows").innerHTML = form.actions.map(renderAnnualAction).join("");
    }
    for (const control of safetyFormDraftControls(fields)) {
      const value = form.controls?.[safetyFormDraftControlKey(control)];
      if (control.type === "checkbox" && typeof value === "boolean") control.checked = value;
      else if (typeof value === "string") control.value = value;
    }
    for (const button of fields.querySelectorAll("[data-accident-body-region]")) {
      button.setAttribute("aria-pressed", String(form.body?.includes(button.dataset.accidentBodyRegion) || false));
    }
  }
  if ($("safetyFiles") && workspace.deviceFiles) $("safetyFiles").files = workspace.deviceFiles;
  const capture = () => queueMicrotask(() => {
    if (fields.isConnected) captureSafetyFormDraft(workspace);
  });
  fields.addEventListener("input", (event) => {
    if (event.target.id !== "safetyTypeSelect") capture();
  });
  fields.addEventListener("change", (event) => {
    if (event.target.id === "safetyTypeSelect") return;
    if (event.target.id === "safetyFiles") workspace.deviceFiles = event.target.files;
    capture();
  });
  fields.addEventListener("click", (event) => {
    if (event.target.closest("[data-accident-body-region], [data-remove-annual-action], #annualAddAction")) {
      capture();
    }
  });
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
    void safetyAuditSaveDraft(workspace, true);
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

function bindGeneralSafetyAudit() {
  const root = $("safetyAuditRoot");
  if (!root) return;
  const workspace = safetyAuditWorkspace();
  if (workspace.formType) bindSafetyFormDraft(workspace);
  else if (!workspace.templates && !workspace.loading && !workspace.error) void safetyAuditLoad(workspace);
  root.addEventListener("input", (event) => {
    if (workspace.record || workspace.busy || workspace.syncClosed || !workspace.draft) return;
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
    } else if (target.id === "safetyAuditSharedDraft") {
      void safetyAuditAction(workspace, async () => {
        await safetyAuditFlush(workspace);
        workspace.sharedId = value || null;
        workspace.syncConflict = null;
        workspace.syncClosed = false;
        workspace.syncMessage = "";
        workspace.shareEmails = [];
        workspace.deviceFiles = null;
        workspace.record = null;
        workspace.draft = safetyAuditDraft(workspace, workspace.template);
        await safetyAuditPull(workspace);
      });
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
          company_code: workspace.company, version: source.version, title: source.title, source: safetyAuditImportSource(source)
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
    if (workspace.formType === "Annual Evaluation" &&
        ["share-draft", "revoke-draft", "refresh-draft", "use-crewforge-draft", "keep-device-draft"].includes(action) &&
        $("safetyDraftFields")?.querySelector('canvas[data-has-ink="true"]')) {
      return showToast("Save or clear the signature on this device before sharing or refreshing the draft.");
    }
    if (action === "reload") {
      void safetyAuditLoad(workspace);
    } else if (action === "toggle-share") {
      workspace.shareOpen = !workspace.shareOpen;
      button.setAttribute("aria-expanded", String(workspace.shareOpen));
      $("safetyAuditSharingPanel").hidden = !workspace.shareOpen;
      if (workspace.shareOpen) $("safetyAuditShareEmail")?.focus();
    } else if (action === "discard-draft") {
      if (!workspace.draft.syncRevision && !safetyAuditHasWork(workspace.draft)) return showToast("There is no draft to discard.");
      if (confirm("Discard this draft? Its answers and all shared access will be removed. This cannot be undone.")) {
        void safetyAuditAction(workspace, () => safetyAuditDiscard(workspace));
      }
    } else if (action === "refresh-draft") {
      void safetyAuditAction(workspace, () => safetyAuditPull(workspace));
    } else if (action === "open-own-draft") {
      void safetyAuditAction(workspace, async () => {
        if (!workspace.sharedId) workspace.draft = {
          id: crypto.randomUUID(), date: localDateInputValue(), location: "", responses: {}, applicability: {}, programStep: 0
        };
        else {
          workspace.sharedId = null;
          workspace.draft = safetyAuditDraft(workspace, workspace.template);
        }
        workspace.syncClosed = false;
        workspace.syncMessage = "";
        workspace.syncConflict = null;
        safetyAuditCacheDraft(workspace);
        await safetyAuditPull(workspace);
      });
    } else if (action === "use-crewforge-draft" || action === "keep-device-draft") {
      void safetyAuditAction(workspace, async () => {
        const remote = workspace.syncConflict;
        if (!remote) return;
        if (action === "use-crewforge-draft") safetyAuditAdopt(workspace, remote);
        else {
          workspace.draft.id = remote.draft_id;
          workspace.draft.syncRevision = remote.revision;
          workspace.syncConflict = null;
          await safetyAuditSaveDraft(workspace, true);
        }
      });
    } else if (action === "share-draft" || action === "revoke-draft") {
      const email = (button.dataset.shareEmail || $("safetyAuditShareEmail")?.value || "").trim();
      workspace.shareOpen = true;
      void safetyAuditAction(workspace, async () => {
        if (workspace.sharedId || !email || !email.includes("@")) throw new Error("Enter your teammate’s company sign-in email.");
        if (!workspace.draft.syncRevision) await safetyAuditSaveDraft(workspace, true);
        else await safetyAuditFlush(workspace);
        if (!workspace.draft.syncRevision || workspace.draft.syncPending || workspace.syncConflict || workspace.syncClosed) throw new Error("Sync your draft before sharing.");
        const { error } = await cloud.rpc("change_safety_audit_draft_share", {
          p_id: workspace.draft.id, p_email: email, p_grant: action === "share-draft"
        });
        if (error) throw error;
        await safetyAuditPull(workspace);
        showToast(action === "share-draft" ? "Draft shared with teammate" : "Draft access removed");
      });
    } else if (action === "csv" && workspace.record) {
      safetyAuditExportCsv(workspace);
    } else if (action === "print" && workspace.record) {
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
  await safetyAuditFlush(workspace);
  if (!draft.syncRevision || draft.syncPending || workspace.syncConflict || workspace.syncClosed) {
    throw new Error("Sync the latest draft to CrewForge before completing the audit.");
  }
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
    audit_date: draft.date, responses, excluded: workspace.hidden, area: workspace.area, draft_revision: draft.syncRevision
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
  workspace.sharedDrafts = (workspace.sharedDrafts || []).filter((entry) => entry.draft_id !== draft.id);
  workspace.sharedId = null;
  workspace.shareEmails = [];
  workspace.syncMessage = "";
  workspace.draft = safetyAuditDraft(workspace, template);
  if (workspace.draft.id === draft.id) workspace.draft.id = crypto.randomUUID();
  workspace.record = data;
  workspace.recordStep = source.sections.length;
  workspace.records = [data, ...workspace.records.filter((entry) => entry.id !== data.id)];
  showToast(result.problems.length ? "Audit saved for scoring review" : "Safety audit completed");
}

function safetyAuditSyncVisible() {
  if (!$("safetyAuditRoot") || !state.auth?.uid) return;
  const workspace = safetyAuditWorkspace();
  if (workspace.formType === "Annual Evaluation" && $("safetyDraftFields")?.querySelector('canvas[data-has-ink="true"]')) return;
  if (!workspace.record && workspace.template && !workspace.busy && !workspace.loading) {
    void safetyAuditAction(workspace, () => safetyAuditPull(workspace));
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", safetyAuditSyncVisible);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") safetyAuditSyncVisible();
    else if ($("safetyAuditRoot") && state.auth?.uid) void safetyAuditFlush(safetyAuditWorkspace());
  });
}

function safetyAuditExportCsv({ record, template }) {
  const result = SafetyAuditScoring.score(template.source, record.responses, record.excluded);
  const applicability = record.responses.__programApplicability;
  const held = Boolean(result.missing.length || result.problems.length);
  const summary = [held ? "Pending review" : "Complete", held ? "" : result.totals.overall,
    held ? "" : result.possible.overall, held ? "" : safetyAuditPercent(result.totals.overall, result.possible.overall)];
  const metadata = [record.id, safetyAuditDisplayTitle(template), template.version, areas[record.area]?.label || record.area,
    record.location, record.audit_date, ...summary];
  const rows = template.source.sections.flatMap((section, index) => {
    const skipped = applicability?.[section.id] === "no";
    const scoredRows = result.results[index].rows;
    if (skipped || !scoredRows.length) {
      return [[...metadata, section.id, skipped ? "Skipped" : "No included questions", "", "", "", "", "", "", "", "", ""]];
    }
    const items = new Map(section.items.map((item) => [item.id, item]));
    return scoredRows.map(({ id, earned, possible, held }) => {
      const item = items.get(id);
      const response = record.responses[id] || {};
      const references = item.fields.map(({ cell, label, value }) =>
        `${label}: ${safetyAuditReferenceText(section.id, cell, value)}`).join("\n");
      return [...metadata, section.id, "Included", item.number, item.band, item.text,
        safetyAuditAnswerLabels[response.answer] || response.answer || "Unanswered", earned, possible,
        held ? "Pending review" : "", response.finding,
        [references, ...item.notes.map(({ text }) => text)].filter(Boolean).join("\n")];
    });
  });
  downloadSafetyCsv("general-safety-audit", record.id, record.audit_date,
    ["Record ID", "Audit", "Template version", "Department", "Location", "Date", "Overall score status",
      "Overall earned", "Overall possible", "Overall percent", "Program", "Program status", "Question #",
      "Question type", "Question", "Response", "Earned", "Possible", "Question score status", "Gaps / Findings", "References and notes"],
    rows);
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
          ${renderSafetyAuditReferenceFields(section.id, item.fields)}
          ${item.notes.map((note) => `<dt>Reference note</dt><dd>${escapeHtml(note.text)}</dd>`).join("")}
          <dt>Response</dt><dd>${escapeHtml(safetyAuditAnswerLabels[response.answer] || response.answer || "Unanswered")} ${safetyAuditEarned(rows.get(item.id))}</dd>
          <dt>Gaps / Findings</dt><dd>${escapeHtml(response.finding)}</dd>
        </dl></article>`;
      }).join("")}</section>`;
  }).join("");
  page.document.write(`<!doctype html><html lang="en"><meta charset="utf-8"><title>${escapeHtml(safetyAuditDisplayTitle(template))} - ${escapeHtml(record.audit_date)}</title><style>
    body{font:14px system-ui;margin:28px;color:#142239} table{border-collapse:collapse} td,th{padding:8px;border:1px solid #929baa;text-align:left}
    article{break-inside:avoid;border-top:1px solid #c3cad3} dt{font-weight:700} dd{margin:0 0 8px;white-space:pre-wrap}
    @media print{button{display:none}}</style><button type="button" onclick="print()">Save as PDF</button>
    <h1>${escapeHtml(safetyAuditDisplayTitle(template))} · ${escapeHtml(template.version)}</h1>
    <p>${escapeHtml(record.location)} · ${escapeHtml(record.audit_date)}</p>
    ${safetyAuditSummary(result)}${safetyAuditWarnings(result)}${safetyAuditProgramSummary(result, applicability)}${sections}
    <script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));<\/script></html>`);
  page.document.close();
}
