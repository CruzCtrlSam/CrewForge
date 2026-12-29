let employeeRosterView;

function hasCompanyRoster() {
  return Boolean(state.auth?.uid && state.auth.companyCode === state.companyCode &&
    ((state.auth.role === "Payroll" && state.selectedRole === "Payroll") ||
      (state.selectedRole === "Admin" && isValorPlatformOwner())));
}

function renderCompanyRoster() {
  return `<section class="panel employee-roster" id="employeeRoster" aria-labelledby="employeeRosterTitle">
    <div class="split"><h2 id="employeeRosterTitle">${t("Company employee roster", "Lista de empleados de la compania")}</h2>
      <button class="secondary-action" type="button" data-roster-refresh>${t("Refresh", "Actualizar")}</button></div>
    <div class="form-grid section-gap">
      <label>${t("Search employees", "Buscar empleados")}<input type="search" name="roster-search" autocomplete="off"></label>
      <label>${t("Department", "Departamento")}<select name="roster-department"></select></label>
      <label>${t("Shift / crew", "Turno / cuadrilla")}<select name="roster-group"></select></label>
    </div>
    <p role="status" data-roster-status class="section-gap"></p>
    <div class="table-wrap employee-roster-scroll" tabindex="0" role="region" aria-labelledby="employeeRosterTitle">
      <table><thead data-roster-head></thead><tbody data-roster-body></tbody></table>
    </div>
  </section>`;
}

function bindCompanyRoster() {
  const panel = $("employeeRoster");
  if (!panel || !hasCompanyRoster()) return;
  const company = state.companyCode, generation = cloudSessionGeneration;
  if (!employeeRosterView || employeeRosterView.generation !== generation || employeeRosterView.company !== company) {
    employeeRosterView = { generation, company, search: "", department: "", group: "", sort: "name", descending: false };
  }
  const view = employeeRosterView;
  const $in = selector => panel.querySelector(selector);
  const current = () => panel.isConnected && generation === cloudSessionGeneration && company === state.companyCode && hasCompanyRoster();
  const status = $in("[data-roster-status]"), head = $in("[data-roster-head]"), body = $in("[data-roster-body]");
  const search = $in("[name=roster-search]"), department = $in("[name=roster-department]"), group = $in("[name=roster-group]");
  const columns = [["name", "Employee", "Empleado"], ["area", "Department", "Departamento"],
    ["position", "Position", "Puesto"], ["group", "Shift / crew", "Turno / cuadrilla"]];
  const label = id => view.data?.departments.find(item => item.id === id)?.label || id;
  const format = (person, key) => key === "area" ? [person.area,...(person.additionalAreas||[])].map(label).join(" · ") : person[key];
  const options = (values, selected, empty, text = value => value) =>
    `<option value="">${escapeHtml(empty)}</option>` + setOptions([...new Set(values.filter(Boolean))], selected, value => escapeHtml(text(value)), escapeHtml);
  const id = p => p.id || JSON.stringify([p.area, p.name, p.slot]);
  const supervisory = title => /(^|[^a-z])foreman([^a-z]|$)/i.test(title) || title.trim().toLowerCase() === "team lead";
  const reasonNeeded = (original, draft) => draft.area !== original.area || JSON.stringify(draft.additionalAreas||[]) !== JSON.stringify(original.additionalAreas||[]) ||
    draft.position !== original.position && (supervisory(original.position) || supervisory(draft.position));
  const choiceLabel = { area: ["Department", "Departamento"], position: ["Position", "Puesto"], group: ["Shift / crew", "Turno / cuadrilla"] };
  const editRow = () => {
    const { original, draft } = view.edit;
    if (Number.isInteger(original.slot)) {
      const other = view.data.people.find(p => p.slot === original.otherSlot);
      const summary = p => escapeHtml([p.name,label(p.area),p.position,p.group].join(" · "));
      return `<td colspan="5"><strong>Keep / Conservar</strong> ${summary(original)}
        <p>Combine into this profile / Integrar en este perfil · ${summary(other)}</p>
        <p>Only merge if both entries represent the same person. Login access stays unchanged.<br>
        Combina solo si ambas fichas son de la misma persona. El acceso no cambia.</p>
        <div role="alert" data-save-feedback>${escapeHtml(view.error || "")}</div>
        <button type="button" data-roster-save class="primary-action">Confirm merge / Confirmar combinación</button>
        <button type="button" data-roster-cancel>Cancel / Cancelar</button></td>`;
    }
    const dept = view.data.departments.find(item => item.id === draft.area);
    const lead = original.position === "Foreman";
    const skipField = key => key === "area" && lead ||
      key === "group" && draft.position === "Foreman" && dept?.mode === "crew";
    const select = (key, choices, empty, text) => {
      const labels = choiceLabel[key];
      return `<select aria-label="${labels.join(" / ")}" data-roster-field="${key}" ${skipField(key) ? "disabled" : ""}>${options([...choices, draft[key]], draft[key], empty, text)}</select>`;
    };
    return `<td><input aria-label="Employee name / Nombre del empleado" data-roster-field="name" maxlength="120" value="${escapeHtml(draft.name)}" ${lead ? "readonly" : "required"}></td>
      <td>${select("area", view.data.departments.filter(item => !item.archived).map(item => item.id), "Select / Seleccione", label)}
      <fieldset><legend>Additional departments / Departamentos adicionales</legend>
      ${view.data.departments.filter(d=>!d.archived && d.id!==draft.area).map(d=>`<label><input type="checkbox" data-roster-extra value="${escapeHtml(d.id)}" ${draft.additionalAreas?.includes(d.id)?"checked":""}> ${escapeHtml(d.label)}</label>`).join("")}</fieldset></td>
      <td>${select("position", dept?.positions || [], "Select / Seleccione")}</td>
      <td>${select("group", dept?.groups || [], "Unassigned / Sin asignar")}</td>
      <td>${reasonNeeded(original,draft) ? `<label>${t("Reason for change", "Motivo del cambio")}<input data-roster-field="reason" maxlength="500" value="${escapeHtml(draft.reason || "")}" required></label>
        ${draft.position !== original.position && (supervisory(original.position) || supervisory(draft.position)) ?
          `<p class="sub">${t("Crew position only. Account clearance is managed separately.", "Solo cambia el puesto de cuadrilla. El acceso se administra por separado.")}</p>` : ""}` : ""}
        <div role="alert" data-save-feedback>${escapeHtml(view.error || "")}</div>
        <div class="action-row"><button class="primary-action table-action" data-roster-save type="button">${t("Save", "Guardar")}</button>
        <button class="secondary-action table-action" data-roster-cancel type="button">${t("Cancel", "Cancelar")}</button></div></td>`;
  };

  const draw = () => {
    if (!current()) return;
    const all = view.data?.people || [];
    search.value = view.search;
    department.innerHTML = options(view.data?.departments.map(d => d.id) || [], view.department, "All departments / Todos", label);
    group.innerHTML = options(all.filter(p => !view.department || p.area === view.department || p.additionalAreas?.includes(view.department)).map(p => p.group).sort(), view.group, "All shifts and crews / Todos");
    for (const input of [search, department, group]) input.disabled = Boolean(view.edit || view.saving);
    head.innerHTML = `<tr>${columns.map(([key,en,es]) => `<th scope="col" aria-sort="${view.sort === key ? (view.descending ? "descending" : "ascending") : "none"}"><button type="button" class="text-button" data-roster-sort="${key}" ${view.edit ? "disabled" : ""}>${t(en,es)}${view.sort === key ? (view.descending ? " ↓" : " ↑") : ""}</button></th>`).join("")}
      <th scope="col">${t("Actions","Acciones")}</th></tr>`;
    const query = view.search.trim().toLowerCase();
    const visible = all.filter(p => (!view.department || p.area === view.department || p.additionalAreas?.includes(view.department)) && (!view.group || p.group === view.group) &&
      (!query || columns.some(([key]) => String(format(p,key)).toLowerCase().includes(query))))
      .sort((a,b) => (view.descending ? -1 : 1) * String(format(a,view.sort)).localeCompare(String(format(b,view.sort)), undefined, { numeric: true }) || a.name.localeCompare(b.name));
    body.innerHTML = visible.map(p => {
      const key = id(p), personId = escapeHtml(key);
      return `<tr data-roster-person="${personId}">${view.edit && id(view.edit.original) === key ? editRow() :
        `<th scope="row">${escapeHtml(p.name)}</th>${columns.slice(1).map(([key]) => `<td>${escapeHtml(format(p,key) || "—")}</td>`).join("")}
        <td><button class="secondary-action table-action" type="button" data-roster-edit aria-label="${escapeHtml((Number.isInteger(p.slot)?"Merge duplicate / Combinar duplicado ":"Edit ") + p.name + " / Editar " + p.name)}" ${view.edit ? "disabled" : ""}>${Number.isInteger(p.slot)?t("Merge duplicate","Combinar duplicado"):t("Edit", "Editar")}</button></td>`}</tr>`;
    }).join("") || `<tr><td colspan="5">${t("No employees to show", "No hay empleados para mostrar")}</td></tr>`;
    status.textContent = (!view.edit && view.error) || (view.loading ? "Loading / Cargando" : view.data ? `${visible.length} / ${all.length} employees / empleados` : "");
    $in("[data-roster-refresh]").disabled = Boolean(view.saving || view.edit);
  };

  const load = async () => {
    if (view.edit || view.saving) return;
    view.loading = true;
    view.error = "";
    draw();
    try {
      const response = await workspaceRequest("employee-roster", { company });
      if (!current()) return;
      view.data = response.roster;
      view.version = response.version;
    } catch (error) { if (current()) view.error = error.message; }
    finally { view.loading = false; draw(); }
  };

  search.oninput = () => { view.search = search.value; draw(); };
  department.onchange = () => { view.department = department.value; view.group = ""; draw(); };
  group.onchange = () => { view.group = group.value; draw(); };
  panel.addEventListener("input", e => {
    if (view.edit && !view.saving && e.target.hasAttribute("data-roster-extra")) {
      const input=e.target;
      view.edit.draft.additionalAreas=Array.from(panel.querySelectorAll("[data-roster-extra]:checked"),box=>box.value);
      draw();
      Array.from(panel.querySelectorAll("[data-roster-extra]")).find(box=>box.value===input.value)?.focus();
      return;
    }
    const key = e.target.dataset.rosterField;
    if (!view.edit || !key || view.saving) return;
    view.edit.draft[key] = e.target.value;
    if (key === "area") {
      const { draft, original } = view.edit;
      const dept = view.data.departments.find(item => item.id === draft.area);
      draft.additionalAreas=(draft.additionalAreas||[]).filter(id=>id!==draft.area);
      draft.position = draft.area === original.area ? original.position : dept?.positions.includes(original.position) ? original.position : "Unassigned";
      draft.group = draft.area === original.area ? original.group : "";
      draft.reason = "";
      draw();
      $in('[data-roster-field="area"]')?.focus();
    }
    if (key === "position") {
      const { draft, original } = view.edit;
      const dept = view.data.departments.find(item => item.id === draft.area);
      if (dept?.mode === "crew" && (draft.position === "Foreman" || original.position === "Foreman")) draft.group = "";
      draw();
      $in('[data-roster-field="position"]')?.focus();
    }
  });
  panel.addEventListener("click", async e => {
    const button = e.target.closest("button");
    if (!button || !current() || view.saving) return;
    if (button.hasAttribute("data-roster-refresh")) return load();
    if (button.dataset.rosterSort && !view.edit) {
      const key = button.dataset.rosterSort;
      view.descending = view.sort === key && !view.descending;
      view.sort = key;
      draw();
      $in(`[data-roster-sort="${key}"]`)?.focus();
      return;
    }
    if (button.hasAttribute("data-roster-edit") && !view.edit) {
      const original = view.data.people.find(p => id(p) === button.closest("tr").dataset.rosterPerson);
      if (!original) return;
      view.error = "";
      view.edit = { original, version: view.version, draft: { ...original } };
      draw();
      $in('[data-roster-field="name"]')?.focus();
      return;
    }
    if (button.hasAttribute("data-roster-cancel")) {
      view.edit = null;
      view.error = "";
      return draw();
    }
    if (!button.hasAttribute("data-roster-save") || !view.edit) return;
    if (!Array.from(button.closest("tr").querySelectorAll("input")).every(input => input.reportValidity())) return;
    const feedback = button.closest("tr").querySelector("[data-save-feedback]");
    const explain = message => { view.error = message; feedback.textContent = message; };
    if (!navigator.onLine) return explain("Offline. Reconnect and tap Save again. / Sin conexión. Vuelve a conectarte y toca Guardar.");
    if (workspaceConflict) return explain("Resolve the workspace sync conflict first. / Primero resuelve el conflicto de sincronización.");
    if (workspaceSaving || workspaceDirty) {
      if (!workspaceSaving) pushCloud(true);
      return explain("Sync in progress. Tap Save again after sync. / Sincronizando. Vuelve a tocar Guardar al terminar.");
    }
    const { original, draft, version } = view.edit;
    if (!draft.name.trim() || (reasonNeeded(original,draft) && !draft.reason?.trim())) {
      explain("Enter the name and reason for the change. / Ingresa el nombre y el motivo del cambio.");
      return;
    }
    const changes = Object.fromEntries(columns.map(([key]) => key).filter(key => draft[key] !== original[key]).map(key => [key,draft[key]]));
    if(JSON.stringify(draft.additionalAreas||[])!==JSON.stringify(original.additionalAreas||[]))changes.additionalAreas=draft.additionalAreas;
    const merge = Number.isInteger(original.slot);
    if (!merge && !Object.keys(changes).length) return explain("No changes to save. / No hay cambios para guardar.");
    explain("Saving… / Guardando…");
    view.saving = true;
    workspaceSaving = true;
    for (const field of button.closest("tr").querySelectorAll("input, select, button")) field.disabled = true;
    try {
      const save = expected => workspaceRequest("employee-roster-edit", { company, version: expected, edit: merge ? {
        action:"mergeDuplicate", keepSlot:original.slot, dropSlot:original.otherSlot, name:original.name, area:original.area
      } : {
        original: { id: original.id, area: original.area, name: original.name }, changes, reason: draft.reason
      } });
      let response;
      try { response = await save(version); }
      catch (failure) {
        if (!failure.conflict || !current() || !original.id) throw failure;
        // Retry one rejected write only if the same stable roster record is unchanged.
        const latest = await workspaceRequest("employee-roster", { company });
        const matches = latest.roster.people.filter(p => p.id === original.id);
        if (!current() || workspaceDirty || workspaceConflict || !latest.version || latest.version === version ||
            matches.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(original)) throw failure;
        response = await save(latest.version);
      }
      if (generation !== cloudSessionGeneration || company !== state.companyCode) return;
      workspaceVersion = response.version;
      view.data = response.roster;
      view.version = response.version;
      view.edit = null;
      view.error = "";
      if (!workspaceDirty) {
        state = mergeSharedState(response.data);
        lastCloudPush = JSON.stringify(sharedSnapshot());
      }
      if (current()) showToast("Employee saved / Empleado guardado");
    } catch (error) {
      view.error = error.conflict ? "Roster changed. Cancel, refresh, and reopen this row. / La lista cambio. Cancele, actualice y vuelva a abrir la fila." : error.message || "Save not confirmed. / No se confirmó el cambio.";
    } finally {
      view.saving = false;
      if (generation === cloudSessionGeneration) {
        workspaceSaving = false;
        if (workspaceDirty && !workspaceConflict) pushCloud();
      }
      draw();
    }
  });
  draw();
  if (!view.edit && !view.saving && (!view.data || view.version !== workspaceVersion)) load();
}
