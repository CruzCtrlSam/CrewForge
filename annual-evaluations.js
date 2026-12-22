// Based on the ten program sheets in Annual Evaluations 2026.xlsx.
const annualGasChecks = [
  ["Cylinders protected from traffic, overhead loads, and other hazards?", "Cilindros protegidos del trafico, cargas elevadas y otros peligros?"],
  ["Can all cylinders be stored within the designated area?", "Se pueden guardar todos los cilindros en el area designada?"],
  ["Storage area and restraints in acceptable condition?", "Area y dispositivos de sujecion en buenas condiciones?"],
  ["Storage boundaries clear of encroachment and hazards?", "Limites del area libres de obstrucciones y peligros?"],
  ["Required signage accurate and posted?", "Senalizacion requerida correcta y visible?"],
  ["Cylinder carts available?", "Carros para cilindros disponibles?"],
  ["Unserviceable cylinders removed for repair or disposal?", "Cilindros inutilizables retirados para reparacion o desecho?"]
];

const annualEvaluationTopics = {
  gases: ["Compressed Gases", "Gases comprimidos", [
    ["Oxygen storage", "Almacenamiento de oxigeno", annualGasChecks],
    ["Propylene storage", "Almacenamiento de propileno", annualGasChecks],
    ["Vendor and other cylinder storage", "Proveedor y otros cilindros", [...annualGasChecks,
      ["Vendor insurance and safety information current and on file?", "Seguro e informacion de seguridad del proveedor vigentes y archivados?"]]]
  ]],
  liquids: ["Flammable Liquids", "Liquidos inflamables", [
    ["Tank and refueling", "Tanque y abastecimiento", [
      ["Tank protected from traffic, overhead loads, and other hazards?", "Tanque protegido del trafico, cargas elevadas y otros peligros?"],
      ["Tank and components free of visible damage?", "Tanque y componentes sin danos visibles?"],
      ["Refueling equipment and area in satisfactory condition?", "Equipo y area de abastecimiento en buenas condiciones?"],
      ["Required no-smoking and ignition warnings posted?", "Avisos de no fumar y fuentes de ignicion visibles?"],
      ["Charged, accessible fire extinguisher available?", "Extintor cargado y accesible?"],
      ["Diesel pump, hose, and surrounding area in satisfactory condition?", "Bomba, manguera y area de diesel en buenas condiciones?"],
      ["Diesel area signage and fire extinguisher in place?", "Senalizacion y extintor en el area de diesel?"],
      ["Required grounding equipment available?", "Equipo de puesta a tierra requerido disponible?"],
      ["Authorized employees trained to refuel?", "Personal autorizado capacitado para abastecer combustible?"]
    ]],
    ["Storage and changes", "Almacenamiento y cambios", [
      ["Maintenance container clear of traffic and accessible in an emergency?", "Contenedor de mantenimiento fuera del trafico y accesible en emergencias?"],
      ["Materials stored within the designated boundaries?", "Materiales dentro de los limites designados?"],
      ["Container signage and charged extinguisher available?", "Contenedor con senalizacion y extintor cargado?"],
      ["Contents reviewed and changes documented?", "Contenido revisado y cambios documentados?"],
      ["Plant checked for additional flammable or combustible materials?", "Planta revisada para detectar otros materiales inflamables o combustibles?"],
      ["Applicable rule changes and planned layout changes reviewed?", "Cambios de normas y del diseno de planta revisados?"]
    ]]
  ]],
  incidents: ["Incident Investigation", "Investigacion de incidentes", [
    ["Reporting", "Reportes", [
      ["Are near misses reported verbally or in writing?", "Se reportan los casi accidentes verbalmente o por escrito?"],
      ["Are injuries reported to supervision or management?", "Se reportan las lesiones a supervision o gerencia?"],
      ["Is equipment damage reported?", "Se reportan los danos al equipo?"],
      ["Are work orders issued for equipment deficiencies?", "Se emiten ordenes de trabajo por deficiencias del equipo?"],
      ["Is Safety notified promptly?", "Se informa a Seguridad a tiempo?"],
      ["Can employees identify a near miss?", "Pueden los empleados identificar un casi accidente?"]
    ]],
    ["Investigation and follow-up", "Investigacion y seguimiento", [
      ["Do supervisors conduct timely investigations?", "Realizan los supervisores investigaciones a tiempo?"],
      ["Are employees, witnesses, and other relevant people involved?", "Participan empleados, testigos y otras personas pertinentes?"],
      ["Are root causes identified?", "Se identifican las causas raiz?"],
      ["Are findings checked against JSAs and safety procedures?", "Se comparan los hallazgos con los analisis de trabajo y procedimientos?"],
      ["Are solutions discussed in safety talks or committee meetings?", "Se abordan las soluciones en charlas o reuniones de seguridad?"],
      ["Are preventive actions developed?", "Se desarrollan acciones preventivas?"],
      ["Are incident trends monitored?", "Se monitorean las tendencias de incidentes?"]
    ]]
  ]],
  firstAid: ["First Aid", "Primeros auxilios", [
    ["Program and response", "Programa y respuesta", [
      ["Are first-aid kits adequately located and easy to find?", "Los botiquines estan bien ubicados y son faciles de encontrar?"],
      ["Are monthly kit inspections complete?", "Se completan las inspecciones mensuales de botiquines?"],
      ["Were first-aid incidents recorded this month?", "Se registraron incidentes de primeros auxilios este mes?"],
      ["Does supply usage match log entries?", "El uso de suministros coincide con los registros?"],
      ["Are supervisors notified of first-aid incidents?", "Se notifica a los supervisores de los incidentes?"],
      ["Are first-aid entries investigated?", "Se investigan los registros de primeros auxilios?"],
      ["Were supplies adequate and treatment satisfactory?", "Fueron adecuados los suministros y el tratamiento?"],
      ["Was a responder available to oversee treatment?", "Habia una persona capacitada para supervisar el tratamiento?"]
    ]],
    ["Bloodborne pathogen exposure", "Exposicion a patogenos de la sangre", [
      ["Were bloodborne pathogen measures needed?", "Fueron necesarias medidas contra patogenos de la sangre?"],
      ["Did an exposure occur?", "Ocurrio una exposicion?"],
      ["If exposed, was it reported and handled appropriately?", "Si hubo exposicion, se reporto y atendio correctamente?"],
      ["Is the affected employee list current?", "Esta actualizada la lista de empleados afectados?"]
    ]]
  ]],
  heat: ["Heat Stress", "Estres por calor", [
    ["Facility and prevention", "Instalaciones y prevencion", [
      ["Are there conditions that increase heat exposure, such as poor airflow or solar load?", "Hay condiciones que aumentan la exposicion al calor, como poca ventilacion o radiacion solar?"],
      ["Are there conditions that reduce heat exposure?", "Hay condiciones que reducen la exposicion al calor?"],
      ["Are engineering and administrative controls functioning?", "Funcionan los controles de ingenieria y administrativos?"],
      ["Were temperatures measured and other heat sources documented?", "Se midieron las temperaturas y se documentaron otras fuentes de calor?"],
      ["Were findings verified with a sample of employees?", "Se verificaron los hallazgos con una muestra de empleados?"],
      ["Are the specific heat prevention measures adequate?", "Son adecuadas las medidas de prevencion del calor?"]
    ]]
  ]],
  hotWork: ["Hot Work", "Trabajo en caliente", [
    ["Facility and authorization", "Instalaciones y autorizacion", [
      ["Have facility changes created or removed a hot-work hazard?", "Los cambios en las instalaciones crearon o eliminaron algun peligro?"],
      ["Does the permit-authorizing individual (PAI) list need changes?", "Se debe actualizar la lista de personas que autorizan permisos (PAI)?"]
    ]]
  ]],
  confined: ["Confined Space", "Espacios confinados", [
    ["Space inventory and permits", "Inventario de espacios y permisos", [
      ["Were any confined spaces created or discovered?", "Se crearon o identificaron nuevos espacios confinados?"],
      ["Were any confined spaces reclassified?", "Se reclasifico algun espacio confinado?"],
      ["If so, was the hazard evaluation updated?", "De ser asi, se actualizo la evaluacion de peligros?"],
      ["Are entrant, attendant, supervisor, and rescue lists accurate?", "Son correctas las listas de entrantes, vigias, supervisores y rescate?"],
      ["Was the permit review documented?", "Se documento la revision de permisos?"]
    ]]
  ]],
  ppe: ["Personal Protective Equipment", "Equipo de proteccion personal", [
    ["Program review", "Revision del programa", [
      ["Is environmental monitoring current?", "Esta actualizado el monitoreo ambiental?"],
      ["Are hearing protection fit tests complete and selections adequate?", "Estan completas las pruebas de ajuste auditivo y es adecuada la proteccion?"],
      ["Was the selection and fit of protective eyewear reviewed?", "Se revisaron la seleccion y el ajuste de las gafas de seguridad?"],
      ["Were PPE assessments reviewed for all tasks?", "Se revisaron las evaluaciones de EPP para todas las tareas?"],
      ["Does the assessment document duration of PPE use?", "La evaluacion documenta la duracion del uso de EPP?"],
      ["Is employee PPE training complete?", "Esta completa la capacitacion de EPP?"]
    ]]
  ]],
  respirators: ["Respiratory Protection", "Proteccion respiratoria", [
    ["Program and employee interviews", "Programa y entrevistas", [
      ["Have affected employees completed the annual fit test?", "Completaron los empleados afectados la prueba anual de ajuste?"],
      ["Are respirators suitable for the hazards?", "Son adecuados los respiradores para los peligros?"],
      ["Do respirators fit without interfering with work?", "Se ajustan los respiradores sin interferir con el trabajo?"],
      ["Are respirators used as required and maintained properly?", "Se usan y mantienen correctamente los respiradores?"],
      ["Do employees understand the requirements for use?", "Comprenden los empleados los requisitos de uso?"]
    ]]
  ]],
  fall: ["Fall Protection", "Proteccion contra caidas", [
    ["Equipment inspection and fit", "Inspeccion y ajuste del equipo", [
      ["Are webbing, lifelines, lanyards, and hardware within manufacturer service limits and rated for the system?", "Estan los componentes dentro de la vida util del fabricante y clasificados para el sistema?"],
      ["Are webbing and synthetic lines free of cuts, burns, dirt, and wear?", "Estan las cintas y lineas sinteticas libres de cortes, quemaduras, suciedad y desgaste?"],
      ["Are cables and terminations free of kinks, breaks, and damage?", "Estan los cables y terminales libres de dobleces, roturas y danos?"],
      ["Are hooks, rings, and anchors free of cracks, distortion, wear, and corrosion?", "Estan los ganchos, anillos y anclajes libres de grietas, deformacion, desgaste y corrosion?"],
      ["Is the harness untangled and properly fitted, with connectors and buckles secured?", "Esta el arnes sin enredos, bien ajustado y con conectores y hebillas asegurados?"]
    ]],
    ["Work areas and anchor points", "Areas de trabajo y anclajes", [
      ["Is clearance adequate for the fall protection system, including near overhead cranes and tall obstructions?", "Hay espacio libre suficiente para el sistema, incluso cerca de gruas y obstaculos altos?"],
      ["Were required anchor locations, lifting equipment, and anchor devices inspected and needed repairs completed?", "Se inspeccionaron los anclajes y equipos de izaje y se completaron las reparaciones necesarias?"],
      ["Was a sample employee evaluated during the periodic review?", "Se evaluo a un empleado de muestra durante la revision periodica?"]
    ]]
  ]]
};

const annualEvaluationRoles = [["inspector", "Inspector", "Inspector"], ["supervisor", "Supervisor", "Supervisor"], ["manager", "Manager", "Gerente"]];
const annualEvaluationNameLabels = {
  inspector: ["Inspector full name", "Nombre completo del inspector"],
  supervisor: ["Supervisor full name", "Nombre completo del supervisor"],
  manager: ["Manager full name", "Nombre completo del gerente"]
};
const annualEvaluationResponses = [["yes", "Yes", "Si"], ["no", "No", "No"], ["na", "N/A", "No aplica"]];

function annualEvaluationItems(topic) {
  return (annualEvaluationTopics[topic]?.[2] || []).flatMap(([group, groupEs, items], section) =>
    items.map(([en, es], item) => ({ key: `${section}-${item}`, group, groupEs, en, es })));
}

function annualEvaluationComplete(evaluation) {
  const items = annualEvaluationItems(evaluation.topic);
  return items.length > 0 && items.every(({ key }) =>
    annualEvaluationResponses.some(([response]) => evaluation.answers[key] === response)) &&
    annualEvaluationRoles.every(([role]) => evaluation.signatures[role]?.name?.trim() &&
      /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(evaluation.signatures[role]?.image || ""));
}

let annualEvaluationDraft = "";

function annualEvaluationStorageKey() {
  return `crewforge-annual-evaluations-v1:${state.companyCode}:${state.auth?.uid || ""}`;
}

function annualEvaluationRecords() {
  try {
    const records = JSON.parse(localStorage.getItem(annualEvaluationStorageKey()) || "[]");
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

function renderAnnualChecklist(topic, answers = {}) {
  const items = annualEvaluationItems(topic);
  return items.map((item, i) => `
    ${item.group !== items[i - 1]?.group ? `<h4>${t(item.group, item.groupEs)}</h4>` : ""}
    <fieldset class="annual-question"><legend>${t(item.en, item.es)}</legend>
      <div class="annual-options">${annualEvaluationResponses.map(([id, en, es]) => `
        <label class="check-label"><input type="checkbox" name="answer-${item.key}" value="${id}" ${answers[item.key] === id ? "checked" : ""}> ${t(en, es)}</label>`).join("")}</div>
    </fieldset>`).join("");
}

function renderAnnualEvaluations() {
  const records = annualEvaluationRecords().filter((record) => record.area === state.selectedArea);
  const draft = records.find((record) => record.id === annualEvaluationDraft && !annualEvaluationComplete(record));
  const topic = draft?.topic || state.selectedAnnualTopic || "gases";
  const selected = annualEvaluationTopics[topic] ? topic : "gases";
  const editable = canManageSafetyForms();
  return `<section class="section-gap">
    <h3>${t("Annual Evaluation", "Evaluacion anual")}</h3>
    <p class="notice">${t("Saved on this device for your account. Print or save a PDF for your records.", "Guardado en este dispositivo para su cuenta. Imprima o guarde un PDF para su archivo.")}</p>
    ${editable ? `<form id="annualEvaluationForm">
      <div class="form-grid section-gap">
        <label>${t("Program", "Programa")}<select id="annualEvaluationTopic" ${draft ? "disabled" : ""}>${Object.entries(annualEvaluationTopics).map(([id, [en, es]]) =>
          `<option value="${id}" ${id === selected ? "selected" : ""}>${en} / ${es}</option>`).join("")}</select></label>
        <label>${t("Evaluation date", "Fecha de evaluacion")}<input name="date" type="date" required value="${escapeHtml(draft?.date || localDateInputValue())}"></label>
        <label>${t("Location", "Ubicacion")}<input name="location" required value="${escapeHtml(draft?.location || "")}"></label>
      </div>
      <div id="annualEvaluationChecklist" class="annual-checklist section-gap">${renderAnnualChecklist(selected, draft?.answers)}</div>
      <h4 class="section-gap">${t("Findings and Corrective Actions", "Hallazgos y acciones correctivas")}</h4>
      <label>${t("Observations and evidence", "Observaciones y evidencia")}<textarea name="notes" rows="3">${escapeHtml(draft?.notes || "")}</textarea></label>
      <div id="annualActionRows">${(draft?.actions?.length ? draft.actions : [{}]).map(renderAnnualAction).join("")}</div>
      <button type="button" class="secondary-action" id="annualAddAction">${t("Add corrective action", "Agregar accion correctiva")}</button>
      <h4 class="section-gap">${t("Signatures", "Firmas")}</h4>
      <div class="annual-signatures">${annualEvaluationRoles.map(([role, en, es]) => {
        const signer = draft?.signatures[role];
        return `<section class="annual-signature">
          <label>${t(...annualEvaluationNameLabels[role])}<input name="${role}" type="text" value="${escapeHtml(signer?.name || "")}" ${signer ? "readonly" : ""}></label>
          ${signer ? `<img id="annualSaved-${role}" src="${escapeHtml(signer.image)}" alt="${en} signature"> ` : ""}
          <canvas class="signature-pad" id="annualSign-${role}" aria-label="${en} signature / Firma: ${es}" ${signer ? "hidden" : ""}></canvas>
          <button class="secondary-action" type="button" id="annualClear-${role}">${t("Clear signature", "Borrar firma")}</button>
        </section>`;
      }).join("")}</div>
      <div class="action-row section-gap">
        <button class="primary-action" type="submit">${t("Save evaluation", "Guardar evaluacion")}</button>
        ${draft ? `<button class="secondary-action" type="button" id="annualNewEvaluation">${t("New evaluation", "Nueva evaluacion")}</button>` : ""}
      </div>
    </form>` : ""}
    <h4 class="section-gap">${t("Saved Evaluations", "Evaluaciones guardadas")}</h4>
    <div class="document-grid">${records.map((record) => {
      const complete = annualEvaluationComplete(record);
      return `<article class="document-card"><div><h4>${escapeHtml(annualEvaluationTopics[record.topic]?.[0] || "")}</h4>
        <p>${escapeHtml(record.date)} &middot; ${escapeHtml(record.location)} &middot; ${complete ? t("Signed", "Firmada") : t("Draft", "Borrador")}</p></div>
        <div class="document-actions">
          ${editable && !complete ? `<button class="secondary-action" type="button" data-annual-edit="${escapeHtml(record.id)}">${t("Continue", "Continuar")}</button>` : ""}
          <button class="secondary-action" type="button" data-annual-print="${escapeHtml(record.id)}">${t("Print / PDF", "Imprimir / PDF")}</button>
          ${safetyMailButton("annual", record.id)}
        </div></article>`;
    }).join("") || `<p class="empty-state">${t("No evaluations saved.", "No hay evaluaciones guardadas.")}</p>`}</div>
  </section>`;
}

function renderAnnualAction(action = {}) {
  return `<div class="form-grid annual-action section-gap">
    <label>${t("Correction needed", "Correccion necesaria")}<input name="correction" value="${escapeHtml(action.correction || "")}"></label>
    <label>${t("Assigned to", "Asignado a")}<input name="owner" value="${escapeHtml(action.owner || "")}"></label>
    <label>${t("Date completed", "Fecha completada")}<input name="completed" type="date" value="${escapeHtml(action.completed || "")}"></label>
    <button class="secondary-action form-button" type="button" data-remove-annual-action>${t("Remove action", "Quitar accion")}</button>
  </div>`;
}

function bindAnnualEvaluations() {
  const form = $("annualEvaluationForm");
  const find = (id) => annualEvaluationRecords().find((record) => record.id === id && record.area === state.selectedArea);
  document.querySelectorAll("[data-annual-print]").forEach((button) =>
    button.addEventListener("click", () => { const record = find(button.dataset.annualPrint); if (record) printAnnualEvaluation(record); }));
  if (!form || !canManageSafetyForms()) return;
  const draft = find(annualEvaluationDraft);
  const retained = { ...(draft?.signatures || {}) };
  const topic = $("annualEvaluationTopic");
  let currentTopic = topic.value;
  topic.addEventListener("change", () => {
    if (annualEvaluationRoles.some(([role]) => signaturePadHasInk(`annualSign-${role}`))) {
      topic.value = currentTopic;
      return showToast("Clear signatures before changing the program / Borre las firmas antes de cambiar el programa");
    }
    currentTopic = topic.value;
    state.selectedAnnualTopic = currentTopic;
    $("annualEvaluationChecklist").innerHTML = renderAnnualChecklist(currentTopic);
  });
  $("annualNewEvaluation")?.addEventListener("click", () => { annualEvaluationDraft = ""; render(); });
  $("annualAddAction").addEventListener("click", () => $("annualActionRows").insertAdjacentHTML("beforeend", renderAnnualAction()));
  form.addEventListener("click", (event) => event.target.closest("[data-remove-annual-action]")?.closest(".annual-action").remove());
  form.addEventListener("change", (event) => {
    const control = event.target;
    if (control.type !== "checkbox" || !control.name.startsWith("answer-") || !control.checked) return;
    for (const other of form.elements.namedItem(control.name)) if (other !== control) other.checked = false;
  });
  for (const [role] of annualEvaluationRoles) {
    const canvas = $(`annualSign-${role}`);
    const clear = `annualClear-${role}`;
    if (!retained[role]) bindSignaturePad(canvas.id, clear, 1);
    else $(clear).addEventListener("click", () => {
      if (!retained[role]) return;
      if (!confirm("Clear this saved signature when you save the evaluation? / Borrar esta firma al guardar?")) return;
      delete retained[role];
      $(`annualSaved-${role}`).remove();
      canvas.hidden = false;
      form.elements[role].readOnly = false;
      bindSignaturePad(canvas.id, clear, 1);
      form.elements[role].focus();
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!canManageSafetyForms() || !form.isConnected) return;
    const values = new FormData(form);
    const answers = Object.fromEntries(annualEvaluationItems(topic.value).map(({ key }) => [key, values.get(`answer-${key}`) || ""]));
    const actions = [...form.querySelectorAll(".annual-action")].map((row) => Object.fromEntries(
      ["correction", "owner", "completed"].map((key) => [key, row.querySelector(`[name="${key}"]`).value.trim()])))
      .filter((action) => Object.values(action).some(Boolean));
    const details = { topic: topic.value, date: values.get("date"), location: values.get("location").trim(), notes: values.get("notes").trim(), answers, actions };
    if (!details.location || actions.some((action) => !action.correction)) return showToast("Enter a location and describe each correction / Ingrese la ubicacion y describa cada correccion");
    if (draft && Object.keys(retained).length && Object.keys(details).some((key) => JSON.stringify(details[key]) !== JSON.stringify(draft[key]))) {
      return showToast("Clear prior signatures before changing the checklist / Borre las firmas antes de cambiar la evaluacion");
    }
    const signatures = { ...retained };
    for (const [role] of annualEvaluationRoles) {
      const id = `annualSign-${role}`;
      const name = values.get(role).trim();
      if (!signaturePadHasInk(id)) continue;
      if (!name) return showToast("Enter a name for each signature / Ingrese un nombre para cada firma");
      if (Object.values(answers).some((answer) => !answer)) return showToast("Answer every item before signing / Responda todas las preguntas antes de firmar");
      signatures[role] = { name, image: $(id).toDataURL("image/png"), signedAt: new Date().toISOString() };
    }
    const record = { ...details, signatures, id: draft?.id || crypto.randomUUID(), area: state.selectedArea, department: area().label };
    const records = annualEvaluationRecords();
    if (draft && JSON.stringify(records.find((entry) => entry.id === draft.id)) !== JSON.stringify(draft)) {
      return showToast("Evaluation changed in another tab. Reopen it / La evaluacion cambio en otra pestana. Vuelva a abrirla");
    }
    try {
      localStorage.setItem(annualEvaluationStorageKey(), JSON.stringify([record, ...records.filter((entry) => entry.id !== record.id)]));
    } catch {
      return showToast("Not saved. Device storage is unavailable or full / No se guardo. El almacenamiento no esta disponible o esta lleno");
    }
    annualEvaluationDraft = annualEvaluationComplete(record) ? "" : record.id;
    render();
    showToast("Evaluation saved on this device / Evaluacion guardada en este dispositivo");
  });
  document.querySelectorAll("[data-annual-edit]").forEach((button) => button.addEventListener("click", () => {
    annualEvaluationDraft = button.dataset.annualEdit;
    render();
  }));
}

function printAnnualEvaluation(record) {
  const [en, es] = annualEvaluationTopics[record.topic];
  const signed = annualEvaluationComplete(record);
  const content = `<style>
    .annual-print h2 { font-size: 15pt; }
    .annual-print table { width: 100%; border-collapse: collapse; }
    .annual-print th, .annual-print td { padding: 4px; border: 1px solid #aab4bc; text-align: left; }
    .annual-print tr, .annual-print .signoff { break-inside: avoid; }
    .annual-print .signoff { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .annual-print .signoff img { display: block; max-width: 100%; height: 55px; object-fit: contain; }
    .annual-print .blank-signature { height: 55px; border-bottom: 1px solid; }
    .annual-print .response-cell { text-align: center; width: 12%; }
    .annual-print .print-check { display: inline-block; width: 1.2em; height: 1.2em; border: 1px solid; line-height: 1; }
    .annual-print p { white-space: pre-wrap; overflow-wrap: anywhere; }
  </style><section class="annual-print">
    <h1>Annual Evaluation / Evaluacion anual</h1>
    <h2>${en} / ${es}</h2>
    <p>${escapeHtml(record.department)} &middot; ${escapeHtml(record.location)} &middot; ${escapeHtml(record.date)}
${signed ? "Signed / Firmada" : "Draft / Borrador"}</p>
    <table><thead><tr><th>Checklist / Lista</th>${annualEvaluationResponses.map(([, label, labelEs]) => `<th class="response-cell">${label}<br>${labelEs}</th>`).join("")}</tr></thead><tbody>
      ${annualEvaluationItems(record.topic).map((item) => {
        return `<tr><td><strong>${item.group}</strong><br>${item.en}<br>${item.es}</td>${annualEvaluationResponses.map(([id]) =>
          `<td class="response-cell"><span class="print-check">${record.answers[item.key] === id ? "X" : ""}</span></td>`).join("")}</tr>`;
      }).join("")}</tbody></table>
    <h2>Findings and Corrective Actions / Hallazgos y acciones correctivas</h2>
    ${record.notes ? `<p>${escapeHtml(record.notes)}</p>` : ""}
    ${record.actions.length ? `<table><thead><tr><th>Correction / Correccion</th><th>Assigned to / Asignado a</th><th>Date completed / Fecha completada</th></tr></thead><tbody>
      ${record.actions.map((action) => `<tr><td>${escapeHtml(action.correction)}</td><td>${escapeHtml(action.owner)}</td><td>${escapeHtml(action.completed)}</td></tr>`).join("")}</tbody></table>` : ""}
    <h2>Signatures / Firmas</h2>
    <div class="signoff">${annualEvaluationRoles.map(([role, label, labelEs]) => {
      const signer = record.signatures[role];
      return `<div><strong>${label} / ${labelEs}</strong>${signer ? `<img src="${escapeHtml(signer.image)}" alt=""><span>${escapeHtml(signer.name)}</span><br><small>${escapeHtml(signer.signedAt.slice(0, 10))}</small>` : '<div class="blank-signature"></div>'}</div>`;
    }).join("")}</div>
  </section>`;
  writePrintDocument("Annual Evaluation", content);
}
