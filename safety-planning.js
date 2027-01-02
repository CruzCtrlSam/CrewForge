const walkthroughType = "Facility Walkthrough";
const walkthroughChecks = [
  ["fire", "Fire extinguishers", "Extintores"],
  ["gas", "Compressed gas storage", "Almacenamiento de gases comprimidos"],
  ["liquids", "Flammable and combustible liquid storage", "Almacenamiento de liquidos inflamables y combustibles"],
  ["firstAid", "First-aid kits and AEDs", "Botiquines y desfibriladores"],
  ["eyewash", "Eyewash stations", "Estaciones lavaojos"],
  ["alarms", "Emergency action plan alarms", "Alarmas del plan de emergencia"],
  ["electrical", "Electrical panel condition and access", "Estado y acceso a tableros electricos"]
];
const walkthroughAnswers = [["pass","Pass","Cumple"],["issue","Needs correction","Requiere correccion"],["na","Not applicable","No aplica"]];
const monthlySafetyTopics = [
  ["January","Enero","Emergency Action Plan","Plan de accion de emergencia"],
  ["February","Febrero","Personal Protective Equipment (PPE)","Equipo de proteccion personal (EPP)"],
  ["March","Marzo","Flammable and combustible liquids: use and storage","Liquidos inflamables y combustibles: uso y almacenamiento"],
  ["April","Abril","Hazard Communication","Comunicacion de peligros"],
  ["May","Mayo","Electrical safety for non-electrical personnel","Seguridad electrica para personal no electrico"],
  ["June","Junio","Compressed gases","Gases comprimidos"],
  ["July","Julio","Heat stress","Estres termico"],
  ["August","Agosto","Walking-working surfaces and fall protection","Superficies de trabajo y proteccion contra caidas"],
  ["September","Septiembre","Bloodborne pathogens, first aid and CPR as needed","Patogenos transmitidos por la sangre, primeros auxilios y RCP segun sea necesario"],
  ["October","Octubre","Lockout/Tagout: authorized, affected and other employees","Bloqueo y etiquetado: personal autorizado, afectado y otros empleados"],
  ["November","Noviembre","Hearing conservation","Conservacion auditiva"],
  ["December","Diciembre","Fire prevention, extinguisher use and hot work","Prevencion de incendios, uso de extintores y trabajos en caliente"]
];

function renderMonthlySafetyCalendar() {
  const month = Number(localDateInputValue().slice(5,7));
  return `<section class="section-gap" aria-labelledby="safetyCalendarHeading">
    <h3 id="safetyCalendarHeading">${t("Monthly Safety Calendar","Calendario mensual de seguridad")}</h3>
    <div class="table-wrap" tabindex="0" role="region" aria-labelledby="safetyCalendarHeading"><table>
      <thead><tr><th scope="col">${t("Month","Mes")}</th><th scope="col">${t("Topic","Tema")}</th><th scope="col">${t("Toolbox sheet","Hoja de charla")}</th></tr></thead>
      <tbody>${monthlySafetyTopics.map(([en,es,topic,topicEs],i) => `<tr${i + 1 === month ? ' aria-current="date"' : ""}>
        <th scope="row">${t(en,es)}${i + 1 === month ? ` <span class="tag">${t("Current month","Mes actual")}</span>` : ""}</th>
        <td style="white-space:normal;min-width:15rem">${t(topic,topicEs)}</td><td>${t("Not added yet","Pendiente")}</td></tr>`).join("")}</tbody>
    </table></div>
    ${availableTabs().some(([id]) => id === "toolboxTalks") ? `<button type="button" class="secondary-action section-gap" id="monthlySafetyAttendance">${t("Toolbox Talk Attendance","Asistencia a charlas de seguridad")}</button>` : ""}
  </section>`;
}

function canUseWalkthrough() {
  return state.companyCode === "VALOR" && state.selectedArea === "rebarFab" && state.auth?.uid &&
    ["Admin","Safety","Management"].includes(state.auth.role);
}

function walkthroughStatus(checks, today) {
  const open = checks.filter(check => check.answer === "issue" && !check.closedAt);
  if (open.some(check => check.due < today)) return "Overdue actions";
  return open.length ? "Open actions" : checks.some(check => check.answer === "issue") ? "Actions closed" : "Saved";
}

function walkthroughResultRows(record) {
  return walkthroughChecks.map(([id,en]) => {
    const check = record.walkthrough?.checks?.find(item => item.id === id);
    if (!check) return [en,""];
    return [en,[walkthroughAnswers.find(([key]) => key === check.answer)?.[1], check.finding,
      check.action, check.owner && "Owner: " + check.owner, check.due && "Due: " + check.due,
      check.closedAt && "Closed by " + check.closedBy + " (" + check.closedAt + "): " + check.resolution].filter(Boolean).join(" · ")];
  });
}

function renderFacilityWalkthrough() {
  if (!canUseWalkthrough()) return "";
  return `<details class="section-gap" id="capitalWalkthrough"><summary><strong>${t("Capital Ln Rebar Walkthrough","Recorrido de Capital Ln Rebar")}</strong></summary>
    <form id="capitalWalkthroughForm" class="section-gap">
      <div class="form-grid">
        <label>${t("Facility area","Area de la planta")}<input name="facilityArea" required maxlength="120"></label>
        <label>${t("Inspection date","Fecha de inspeccion")}<input name="date" type="date" required value="${localDateInputValue()}" max="${localDateInputValue()}"></label>
      </div>
      ${walkthroughChecks.map(([id,en,es]) => `<fieldset class="section-gap" data-walk-check="${id}"><legend>${t(en,es)}</legend>
        <label>${t("Result","Resultado")}<select name="answer" required><option value="">${t("Choose","Seleccione")}</option>
          ${walkthroughAnswers.map(([key,label,labelEs]) => `<option value="${key}">${label} / ${labelEs}</option>`).join("")}</select></label>
        <div class="section-gap" data-walk-finding hidden><div class="form-grid">
          <label>${t("Finding","Hallazgo")}<input name="finding" maxlength="500" disabled></label>
          <label>${t("Corrective action","Accion correctiva")}<input name="action" maxlength="500" disabled></label>
          <label>${t("Assigned to","Responsable")}<input name="owner" maxlength="120" disabled></label>
          <label>${t("Due date","Fecha limite")}<input name="due" type="date" disabled></label>
        </div></div></fieldset>`).join("")}
      <button type="submit" class="primary-action section-gap">${t("Save walkthrough","Guardar recorrido")}</button>
    </form></details>`;
}

function renderWalkthroughFollowup(record) {
  if (!canUseWalkthrough() || record.type !== walkthroughType) return "";
  return (record.walkthrough?.checks || []).filter(item => item.answer === "issue" && !item.closedAt).map(item => {
    const labels = walkthroughChecks.find(([id]) => id === item.id);
    return labels ? `<form class="action-row section-gap" data-walk-close="${escapeHtml(record.id)}" data-check-id="${item.id}">
      <label>${t(labels[1],labels[2])} ${t("Resolution","Resolucion")}<input name="resolution" required maxlength="500"></label>
      <button type="submit" class="secondary-action">${t("Close action","Cerrar accion")}</button></form>` : "";
  }).join("");
}

function bindSafetyPlanning() {
  $("monthlySafetyAttendance")?.addEventListener("click", () => changeTab("toolboxTalks"));
  const form = $("capitalWalkthroughForm");
  if (!form || !canUseWalkthrough()) return;
  form.addEventListener("change", event => {
    if (event.target.name !== "answer") return;
    const finding = event.target.closest("fieldset").querySelector("[data-walk-finding]");
    finding.hidden = event.target.value !== "issue";
    finding.querySelectorAll("input").forEach(input => { input.required = !finding.hidden; input.disabled = finding.hidden; });
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!canUseWalkthrough()) return;
    const facilityArea = form.elements.facilityArea.value.trim(), date = form.elements.date.value;
    const checks = [...form.querySelectorAll("[data-walk-check]")].map(section => {
      const value = key => section.querySelector(`[name="${key}"]`).value.trim();
      const answer = value("answer");
      return { id: section.dataset.walkCheck, answer, ...(answer === "issue" ?
        { finding: value("finding"), action: value("action"), owner: value("owner"), due: value("due") } : {}) };
    });
    if (!facilityArea || !date || date > localDateInputValue() || checks.some(check => !walkthroughAnswers.some(([id]) => id === check.answer) ||
      (check.answer === "issue" && (!check.finding || !check.action || !check.owner || !check.due || check.due < date)))) {
      return showToast("Check the area, results, and corrective action details. / Revise el area, resultados y acciones correctivas.");
    }
    state.safetyForms.unshift({ id: "walkthrough-" + crypto.randomUUID(), area: "rebarFab", date, type: walkthroughType,
      location: "Capital Ln Rebar · " + facilityArea, createdBy: actorName(), createdAt: timestamp(), status: "Saved", files: [],
      walkthrough: { facilityArea, checks } });
    saveState();
    render();
    showToast("Walkthrough saved / Recorrido guardado");
  });
  $("workerSafetyInboxResults")?.addEventListener("submit", event => {
    const action = event.target.closest("[data-walk-close]");
    if (!action || !canUseWalkthrough()) return;
    event.preventDefault();
    const record = state.safetyForms.find(item => item.id === action.dataset.walkClose && item.type === walkthroughType && item.area === "rebarFab");
    const check = record?.walkthrough?.checks?.find(item => item.id === action.dataset.checkId && item.answer === "issue" && !item.closedAt);
    const resolution = action.elements.resolution.value.trim();
    if (!check || !resolution) return showToast("Enter a resolution. / Ingrese una resolucion.");
    Object.assign(check, { closedAt: timestamp(), closedBy: actorName(), resolution });
    saveState();
    render();
    showToast("Action closed / Accion cerrada");
  });
}

if (typeof module !== "undefined") module.exports = { monthlySafetyTopics, walkthroughChecks, walkthroughStatus, walkthroughResultRows };
