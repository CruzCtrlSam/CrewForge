// Company membership, role, job assignment and revision checks are enforced by the database.
const InstallationField = (() => {
  const area = "rebarInstall";
  const allowed = (s) =>
    s.auth?.uid &&
    s.companyCode &&
    s.auth.companyCode === s.companyCode &&
    s.selectedArea === area &&
    (isValorPlatformOwner(s.auth) ||
      (s.selectedRole === s.auth.role &&
        (s.auth.role === "Safety" ||
          (s.auth.role === "Foreman" && s.auth.area === area && Array.isArray(s.auth.jobIds)))));
  const safety = () => state.auth.role === "Safety" || isValorPlatformOwner();
  const jobs = () =>
    allowed(state)
      ? selectedJobs().filter((j) => j.id && (safety() || state.auth.jobIds.includes(j.id)))
      : [];
  const h = (value) => escapeHtml(String(value ?? ""));
  const tr = (pair) => {
    const [en, es] = pair.split("|");
    return `<span lang="en">${h(en)}</span><span lang="es">${h(es || en)}</span>`;
  };
  const title = (text) => `<h3>${tr(text)}</h3>`;
  const grid = (html) => `<div class="ifGrid">${html}</div>`;
  const row = (html) => `<div class="ifRow">${html}</div>`;
  const yes = ["Yes|Sí", "No|No"];
  const prompts = {
    1: "Is everyone wearing the required PPE?|¿Todos traen puesto el EPP requerido?",
    2: "Could objects fall on anyone?|¿Le puede caer algún objeto a alguien?",
    3: "Will anyone be exposed to excessive noise?|¿Habrá exposición a ruido excesivo?",
    4: "Will the crew use a SkyTrak?|¿Se usará un SkyTrak?",
    5: "Will the crew use hand or power tools?|¿Se usarán herramientas manuales o eléctricas?",
    6: "Will anyone weld today?|¿Se va a soldar hoy?",
    7: "Will there be hot work today?|¿Habrá trabajos en caliente hoy?",
    8: "Does everyone have their site badge?|¿Todos tienen su gafete de acceso?",
    9: "Is a first aid kit available?|¿Hay un botiquín disponible?",
    10: "Are fuel containers in good condition?|¿Están en buen estado los recipientes de combustible?",
    11: "Can the crew reach the spill kit?|¿Está al alcance el kit para derrames?",
    12: "Is anyone at risk of falling?|¿Hay riesgo de caídas?",
    13: "Are there slippery surfaces?|¿Hay superficies resbalosas?",
    14: "Could anyone injure their hands?|¿Hay riesgo de lesiones en las manos?",
    15: "Could heat or cold affect the crew?|¿El calor o el frío podrían afectar a la cuadrilla?",
    16: "Will the crew use ladders?|¿Se usarán escaleras de mano?",
    17: "Could anyone breathe in silica dust?|¿Alguien podría respirar polvo de sílice?",
    18: "Will the crew unload trucks?|¿Se descargarán camiones?",
    19: "Are the welding machines in good condition?|¿Están en buen estado las máquinas de soldar?",
    20: "Are traffic cones available?|¿Hay conos de tráfico disponibles?",
    21: "Has the rigging equipment been inspected?|¿Ya se revisó el equipo de izaje?",
    22: "Is a fire extinguisher available?|¿Hay un extintor disponible?",
  };
  function input(key, label, kind = "text", required = true, extra = "", display = label) {
    const attrs = `name="${h(key)}" data-label="${h(label.split("|")[0])}" ${required ? "required" : ""} ${extra}`;
    const field = Array.isArray(kind)
      ? `<select ${attrs}><option value="">—</option>${kind
          .map((opt) => {
            const [en, es] = opt.split("|");
            return `<option value="${h(en)}" data-en="${h(en)}" data-es="${h(es || en)}">${h(en)}</option>`;
          })
          .join("")}</select>`
      : `<input ${attrs} type="${kind}" maxlength="1200">`;
    return `<label>${tr(display)}${field}</label>`;
  }
  function narrative(key, label, required = true) {
    return grid(
      input(key, label, "text", required, "data-original") +
        input(
          key + "EN",
          "Reviewed English version (if Spanish)|Versión en inglés revisada (si está en español)",
          "text",
          false,
          "data-translation",
        ),
    );
  }
  function signature(key, label, required = true) {
    return `<div>${tr(label)}<canvas id="pad-${key}" data-key="${key}" data-label="${h(label.split("|")[0])}" data-required="${required}"></canvas>
      <button type="button" class="secondary-action" id="clear-${key}">${tr("Clear signature|Borrar firma")}</button></div>`;
  }
  function audit() {
    return (
      title("General Safety Inspection|Inspección general de seguridad") +
      grid(
        input("inspector", "Inspector Name|Nombre del inspector") +
          input("firm", "Inspector Company|Empresa del inspector") +
          input("time", "Time of Inspection|Hora de inspección", "time") +
          input("location", "Location of Inspection|Lugar de inspección") +
          input("others", "Any Other Attendees?|Otros asistentes", "text", false),
      ) +
      '<div class="ifCount" id="counts"></div>' +
      installationSource.audit
        .map(([id, en, es]) =>
          row(
            `<b>${id}</b>` +
              input(
                id,
                en + "|" + es,
                ["Meets Expectations|Cumple", "Needs Improvement|Necesita mejorar", "N/A|No aplica"],
                true,
                "data-audit",
              ) +
              narrative(id + ".finding", "Finding|Hallazgo", false) +
              narrative(id + ".action", "Action taken|Acción realizada", false),
          ),
        )
        .join("") +
      row(
        tr(
          installationSource.ack +
            "|Confirmo que la información anterior es correcta según lo reportado y autorizo su publicación y distribución al personal correspondiente de la empresa y del proyecto.",
        ) + signature("inspectorSign", "Inspector Signature|Firma del inspector"),
      )
    );
  }
  function tasks() {
    return installationSource.tasks
      .map(
        ([task, label, hazards]) =>
          `<details><summary>${tr(label)}</summary>${hazards
            .map(([id, name, ...controls]) => {
              const key = task + "." + id;
              return row(
                input(key, name, ["Present|Sí hay", "Absent|No hay"], false, "data-hazard") +
                  `<div hidden data-controls="${key}">${controls
                    .map((c) => {
                      const [code, text] = c.split(":");
                      return input(key + "." + code, text, [
                        "In place|Implementado",
                        "Not in place|Sin implementar",
                        "Not applicable|No aplica",
                      ]);
                    })
                    .join(
                      "",
                    )}${choice(key + ".plan", "Site action or reason|Medida del sitio o motivo", plans)}</div>`,
              );
            })
            .join("")}</details>`,
      )
      .join("");
  }
  const siteFields = {
    address: "Job address (optional)|Dirección de la obra (opcional)",
    hospital: "Nearest hospital|Hospital más cercano",
    hospitalAddress: "Hospital address|Dirección del hospital",
    venom: "Hospital with antivenom|Hospital con antiveneno",
    venomAddress: "Antivenom hospital address|Dirección del hospital con antiveneno",
    lead: "Crew leader|Líder de cuadrilla",
    leadPhone: "Leader phone|Teléfono del líder",
    supervisor: "Supervisor|Supervisor",
    supervisorPhone: "Supervisor phone|Teléfono del supervisor",
    routeEN: "Evacuation route (EN)|Ruta de evacuación (inglés)",
    routeES: "Evacuation route (ES)|Ruta de evacuación (español)",
  };
  function planFields(plan, setup) {
    return grid(
      Object.entries(siteFields)
        .map(([key, label]) =>
          input(
            key,
            label,
            "text",
            key !== "address",
            `${setup ? "" : "readonly"} value="${h(plan?.[key])}"`,
          ),
        )
        .join(""),
    );
  }
  function setupJob(root, scope, plan, token, failed) {
    root.innerHTML = `<details ${plan ? "" : "open"}><summary>${tr("Job emergency plan & public QR|Plan de emergencia y QR público de la obra")}</summary>
      <form>${planFields(plan, true)}<button class="primary-action">${tr("Save job plan|Guardar plan de obra")}</button></form>
      <p>${tr("Anyone with the code can download current and previous shifts’ safety summaries, even before review. Saved copies cannot be revoked.|Cualquier persona con el código puede descargar resúmenes de turnos actuales y anteriores, incluso antes de la revisión. Las copias descargadas no se pueden revocar.")}</p>
      <button data-rotate>${tr("Create or replace QR|Crear o reemplazar QR")}</button>
      <button data-revoke>${tr("Revoke QR|Desactivar QR")}</button>
      <div data-code></div><div role="status"></div></details>`;
    const form = root.querySelector("form"),
      rotate = root.querySelector("[data-rotate]"),
      revoke = root.querySelector("[data-revoke]"),
      box = root.querySelector("[data-code]");
    async function display(key) {
      box.replaceChildren();
      rotate.disabled = !plan;
      revoke.disabled = !key;
      if (!key) return;
      const url = new URL("./jha/#" + key, location.href).href;
      const src = await TrainingQRCode.toDataURL(url, { width: 768, margin: 4 });
      if (key !== token) return;
      box.innerHTML = `<img alt="QR" style="display:block;width:min(100%,280px)" src="${src}">
        <a href="${src}" download="JHA-QR.png">${tr("Download QR|Descargar QR")}</a> · <a target="_blank" rel="noreferrer" href="${h(url)}">${tr("View public summary|Ver resumen público")}</a>`;
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        plan = await call(scope, "save_plan", { plan: Object.fromEntries(new FormData(form)) });
        rotate.disabled = false;
        root.querySelector("[role=status]").innerHTML = tr("Saved|Guardado");
      } catch {
        failed();
      }
    };
    for (const btn of [rotate, revoke])
      btn.onclick = async () => {
        if (!confirm("Change public access for this job? / ¿Cambiar acceso público de esta obra?")) return;
        rotate.disabled = revoke.disabled = true;
        try {
          token = await call(scope, btn === rotate ? "rotate" : "revoke");
          await display(token);
        } catch {
          failed();
        }
      };
    display(token).catch(failed);
  }

  const plans = [
    "Listed controls cover this hazard|Las medidas indicadas cubren este peligro",
    "Stop work until missing controls are in place|Detener el trabajo hasta implementar las medidas faltantes",
    "Keep crew clear and request Safety review|Mantener alejada a la cuadrilla y solicitar revisión de Seguridad",
    "Equipment or activity not used in this task|Equipo o actividad no utilizados en esta tarea",
    "Use exclusion zone and designated spotter|Usar zona de exclusión y señalero asignado",
  ];
  const choice = (key, label, options, required = true) =>
    input(key, label, options, required, "data-choice");
  function jha(plan) {
    const foreman = state.auth.employeeName || state.auth.name;
    const people = state.people.filter(
      (p) =>
        p.area === area &&
        (sameName(p.name, foreman) || sameName(p.group || "", crewNameForForeman(foreman))),
    );
    return (
      title("Daily Job Hazard Analysis|Análisis diario de riesgos laborales") +
      grid(
        input("foreman", "Foreman|Capataz", "text", true, `readonly value="${h(foreman)}"`) +
          `<div>${input("gps", "GPS Coordinates|Coordenadas GPS", "text", true, "readonly")}
            <button type="button" id="ifGps">${tr("Use GPS|Usar GPS")}</button>
            <span id="ifGpsStatus" role="status"></span></div>` +
          tr(
            "Capture GPS at the jobsite. The address is optional.|Use el GPS en la obra. La dirección es opcional.",
          ),
      ) +
      choice(
        "description",
        "Main task|Tarea principal",
        installationSource.tasks.map((t) => t[1]),
      ) +
      title("Activity screening|Revisión de actividades") +
      `<div class="ifQuestions">${installationSource.screen
        .map(([id, en, es]) => {
          const [english, spanish] = prompts[id].split("|");
          return input(
            "Q" + id,
            `${id}. ${en}|${id}. ${es}`,
            [...yes, "N/A|N/A"],
            true,
            "",
            `${id}. ${english}|${id}. ${spanish}`,
          );
        })
        .join("")}</div>` +
      title("Tasks and hazards|Tareas y peligros") +
      tr(
        "Open applicable tasks. Mark hazards and verify each control on site. Blank means unassessed.|Abra las tareas aplicables. Marque los peligros y verifique cada medida en sitio. En blanco significa sin evaluar.",
      ) +
      tasks() +
      title("Other|Otro") +
      choice(
        "other",
        "Additional hazard|Peligro adicional",
        [
          "Access blocked|Acceso bloqueado",
          "Unidentified hazard — stop and contact Safety|Peligro sin identificar — detenerse y avisar a Seguridad",
          "Damaged material|Material dañado",
        ],
        false,
      ) +
      choice("otherPlan", "Corrective action|Medida correctiva", plans.slice(1, 3), false) +
      input(
        "otherStatus",
        "Other control status|Estado de la otra medida",
        ["In place|Implementado", "Not in place|Sin implementar"],
        false,
      ) +
      `<details><summary>${tr("Original corrective action catalog · reference only|Catálogo original de acciones correctivas · solo referencia")}</summary><pre>${h(installationSource.reference)}</pre></details>` +
      title("Emergency information|Información de emergencia") +
      planFields(plan, false) +
      `<label><input type="checkbox" required style="width:auto">${tr("I verified this emergency plan and contacts for this shift.|Verifiqué el plan de emergencia y los contactos para este turno.")}</label>` +
      grid(
        input("cpr", "CPR trained on site|Personal capacitado en RCP", yes) +
          input("fire", "Fire Index Rating|Índice de incendio", [
            "Blue|Azul",
            "Green|Verde",
            "Yellow|Amarillo",
            "Orange|Naranja",
            "Red|Rojo",
          ]) +
          input("flag", "Red Flag Warning|Alerta de bandera roja", yes),
      ) +
      choice("inventory", "Fire suppression equipment|Equipo contra incendios", [
        "Extinguishers|Extintores",
        "Water and shovels|Agua y palas",
        "Extinguishers and water|Extintores y agua",
        "Extinguishers, water and shovels|Extintores, agua y palas",
        "None available — notify Safety|Ninguno disponible — avisar a Seguridad",
      ]) +
      choice(
        "notes",
        "Safety notes (optional)|Notas de seguridad (opcional)",
        [
          "Stop work pending Safety review|Detener el trabajo hasta la revisión de Seguridad",
          "Conditions changed — reassess|Cambiaron las condiciones — volver a evaluar",
        ],
        false,
      ) +
      title("JHA meeting attendance|Asistencia a la reunión") +
      `<datalist id="ifCrew">${people.map((p) => `<option value="${h(p.name)}"></option>`).join("")}</datalist><div id="attendance"></div>
      <button type="button" id="addAttendee">${tr("Add attendee|Agregar asistente")}</button>` +
      title("Signatures · only crew leader required|Firmas · solo se requiere la del líder de cuadrilla") +
      ["Crew Leader|Líder de cuadrilla", "Supervisor|Supervisor", "Safety|Seguridad"]
        .map((role, i) =>
          row(
            grid(
              input(
                "signer" + i,
                role,
                i
                  ? [plan.supervisor, plan.lead, ...people.map((p) => p.name)].map((n) =>
                      String(n).replaceAll("|", " "),
                    )
                  : "text",
                i === 0,
                i ? "" : `readonly value="${h(plan.lead)}"`,
              ) + input("date" + i, "Date|Fecha", "date", i === 0),
            ) + signature("sign" + i, role, i === 0),
          ),
        )
        .join("")
    );
  }
  // Job-specific configuration supplied for review, never an authorization decision.
  const policies = []; // {company,job,reviewer,reviewedAt,requirements,requirementsEs}
  function shell(kind = "") {
    const options = jobs()
      .map((j) => `<option value="${h(j.id)}">${h(j.number)} · ${h(j.name)}</option>`)
      .join("");
    return `<section class="panel" id="installField" lang="en">
      <div class="split">${kind ? "" : `<h2>${tr("Installation · Daily safety|Instalación · Seguridad diaria")}</h2>`}
      <select id="ifLang" aria-label="Language / Idioma" style="width:auto"><option value="en">English</option><option value="es">Español</option></select></div>
      <p class="ifWarning">${tr("Online submission only. Safety review is required. This record alone does not authorize work.|Envío solo en línea. Requiere revisión de Seguridad. Este registro por sí solo no autoriza el trabajo.")}</p>
      <form id="ifScope">${grid(
        `<label>${tr("Jobsite|Obra")}<select name="job" required><option value="">—</option>${options}</select></label>` +
          input("day", "Date|Fecha", "date", true, `value="${localDateInputValue()}"`) +
          (kind ? `<input type="hidden" name="kind" value="${h(kind)}">` : input("kind", "Document|Documento", [
            "Daily JHA|Análisis diario",
            "General Safety Inspection|Inspección general de seguridad",
          ])),
      )}
        <button class="primary-action" ${options ? "" : "disabled"}>${tr("Open shift|Abrir turno")}</button>
        ${options ? "" : tr("No assigned active jobs|Sin obras activas asignadas")}</form>
      <div id="ifBody"></div><output aria-live="polite"></output></section>`;
  }
  async function call(scope, op, params = {}) {
    if (
      !allowed(state) ||
      state.companyCode !== scope.company ||
      !jobs().some((j) => j.id === scope.job) ||
      !cloud
    )
      throw Error("Installation session unavailable");
    const { data, error } = await cloud.rpc("installation_history_v1", { request: { scope, op, ...params } });
    if (error) throw error;
    return data;
  }
  async function journal(scope, entry) {
    if (entry) {
      const { raw, ink, languages, count } = entry;
      return call(scope, "submit", { expected: entry.version - 1, payload: { raw, ink, languages, count } });
    }
    const rows = await call(scope, "history");
    return rows.map((r) => ({
      ...r,
      lines: r.lines.flatMap((line) => {
        const [id, , value] = line;
        if (!["Present", "Absent"].includes(value) || !r.selections[id]) return [line];
        const task = installationSource.tasks.find(([k]) => k === id.split(".")[0]);
        return task ? [[task[0], "Task", task[1].split("|")[0]], line] : [line];
      }),
      reference: installationSource.reference,
      ack: installationSource.ack,
      policy: r.requirements || "GC/client requirements pending Safety review",
    }));
  }
  function status(r) {
    if (r.decision === "Approved") return tr("Approved by Safety|Aprobado por Seguridad");
    if (r.decision === "Returned") return tr("Returned for revision|Devuelto para corrección");
    return tr("Pending Safety review|Pendiente de revisión de Seguridad");
  }
  function reviewControls(r) {
    if (!safety() || !r || r.decision) return "";
    const blocked = r.gaps || (r.scope.kind === "Daily JHA" && !r.signatures.sign0);
    return `<form id="ifDecision">${title("Safety review · latest version|Revisión de Seguridad · última versión")}
      <details open><summary>${tr("Read report and original text|Ver informe y texto original")}</summary>
        ${r.lines.map(([id, label, v]) => row(`<b>${/^S[.]/.test(id) ? h(id.split(".").slice(0, 2).join(".")) + " · " : ""}${h(label)}</b> · ${h(v)}${r.languages[id] === "es" ? "<br>" + h(r.raw[id]) : ""}`)).join("")}
        ${r.raw.routeES ? row(h(r.raw.routeES)) : ""}
        ${r.ink.map(([id, label, url]) => `<p>${h(label)} · ${h(id)} <img width="160" src="${h(url)}"></p>`).join("")}
      </details>
      ${blocked ? row(tr("Return for correction. A control is missing or the crew leader has not signed.|Devuelva para corrección. Falta una medida o la firma del líder de cuadrilla.")) : ""}
      ${input("requirements", "Job and GC/client requirements reviewed (English)|Requisitos revisados de obra y contratista o cliente (inglés)")}
      ${input("notes", "Review notes (English)|Notas de revisión (inglés)")}
      ${input("decision", "Decision|Decisión", ["Returned|Devolver para corrección", ...(blocked ? [] : ["Approved|Aprobar"])])}
      <label><input style="width:auto;min-height:18px" type="checkbox" required name="confirmed"> ${tr("I reviewed this version, translations, controls and site requirements.|Revisé esta versión, traducciones, medidas y requisitos del sitio.")}</label>
      <button class="primary-action">${tr("Record decision|Registrar decisión")}</button></form>`;
  }
  function report(r) {
    const lines = r.lines
      .map(([id, label, value]) => {
        const code = /^S[.]\d+$/.test(id) ? id + " · " : "";
        const wide = code || label === "Task";
        return `<tr class="${wide ? "section" : ""}"><th>${h(code + label)}</th><td>${h(value)}</td></tr>`;
      })
      .join("");
    const ink = r.ink
      .map(([key, label, url]) => {
        const signer = key.startsWith("crew")
          ? r.raw[key.replace(/In$|Out$/, "")]
          : r.raw["signer" + key.slice(4)] || r.raw.inspector;
        return `<p>${h(signer)} · ${h(label)} <img width="175" src="${h(url)}"></p>`;
      })
      .join("");
    return `<!doctype html><html lang="en"><title>CrewForge · ${h(r.scope.kind)}</title>
      <style>body{font:14px Arial;color:#10273c}th,td{padding:6px;text-align:left;border-bottom:1px solid #acc;overflow-wrap:anywhere}tr,p{break-inside:avoid}table{width:100%;table-layout:fixed;border-collapse:collapse}h1{color:#086456;border-bottom:3px solid #086456;padding-bottom:10px}.section{background:#eef7f6;color:#085755}th{width:60%}pre{white-space:pre-wrap}</style>
      <h1>CrewForge · ${h(r.scope.kind)}</h1><b>SAFETY RECORD · NOT A WORK PERMIT</b>
      <p>${h(r.scope.company)} · Installation · ${h(r.job)} · ${h(r.scope.day)}</p>
      <p>${r.version === 1 ? "Original" : "Revision " + (r.version - 1)} · ${h(r.at)} · ${h(r.author)}</p>
      <p>Safety review · ${h(r.decision || "Pending")} · ${h(r.reviewedBy)} ${h(r.reviewedAt)}</p><p>${h(r.policy)}</p><p>${h(r.notes)}</p><p>${h(r.totals)}</p><table>${lines}</table>${r.scope.kind === "Daily JHA" ? `<h3>Original hazard catalog · reference only</h3><pre style="white-space:pre-wrap;font-size:10px">${h(r.reference)}</pre>` : `<p>${h(r.ack)}</p>`}${ink}</html>`;
  }
  function bind(kind = "") {
    const root = $("installField");
    if (!root || !allowed(state)) return;
    const scopeForm = $("ifScope"),
      body = $("ifBody"),
      lang = $("ifLang"),
      out = root.querySelector("output");
    const uid = state.auth.uid,
      company = state.companyCode;
    const current = () =>
      root.isConnected && allowed(state) && state.auth.uid === uid && state.companyCode === company;
    const valid = (s) => current() && jobs().some((j) => j.id === s.job);
    const translate = () => {
      root.lang = lang.value;
      root.querySelectorAll("option[data-en]").forEach((o) => (o.textContent = o.dataset[root.lang]));
    };
    lang.onchange = translate;
    const warn = (en, es) => (out.textContent = lang.value === "es" ? es : en);
    const failed = () =>
      warn(
        "Could not verify this change. Reopen the shift and check history before retrying.",
        "No se pudo guardar o cargar. Vuelva a abrir el turno para revisar el historial.",
      );
    scopeForm.onsubmit = async (e) => {
      e.preventDefault();
      const scope = { company, uid, area, shift: "Day", ...Object.fromEntries(new FormData(scopeForm)) };
      if (!valid(scope)) return;
      scopeForm.querySelectorAll("select,input,button").forEach((x) => (x.disabled = true));
      let plan;
      async function queue() {
        const list = await call(scope, "queue");
        if (!valid(scope)) return;
        body.innerHTML =
          `<button id="ifReset">${tr("Change selection|Cambiar selección")}</button>` +
          (list
            .map((item, i) =>
              row(
                `<button data-author="${i}">${h(item.name)} · v${item.revision}</button> ${status({ decision: item.status })}`,
              ),
            )
            .join("") || tr("No submissions|Sin envíos"));
        if (scope.kind === "Daily JHA") {
          const token = await call(scope, "qr");
          if (!valid(scope)) return;
          const setup = document.createElement("div");
          body.prepend(setup);
          setupJob(setup, scope, plan, token, failed);
        }
        $("ifReset").onclick = () => {
          root.outerHTML = shell(kind);
          bind(kind);
        };
        body.querySelectorAll("[data-author]").forEach(
          (btn) =>
            (btn.onclick = () => {
              body.querySelectorAll("[data-author]").forEach((b) => (b.disabled = true));
              scope.uid = list[btn.dataset.author].uid;
              history().catch(() => {
                failed();
                body.querySelectorAll("[data-author]").forEach((b) => (b.disabled = false));
              });
            }),
        );
      }
      async function history() {
        const rows = await journal(scope);
        if (!valid(scope)) return;
        out.textContent = "";
        body.innerHTML =
          `<button id="ifBack" class="secondary-action">${tr(kind ? "Change jobsite or date|Cambiar obra o fecha" : "Change shift or document|Cambiar turno o documento")}</button>` +
          rows
            .map((r, i) =>
              row(`<b>${i ? tr("Revision|Revisión") + " " + i : tr("Original|Original")}</b> · ${h(new Date(r.at).toLocaleString(lang.value === "es" ? "es-MX" : "en-US"))} · ${h(r.author)} · ${i < rows.length - 1 ? tr("Superseded|Reemplazado") + " · " : ""}${r.decision || i === rows.length - 1 ? status(r) : tr("Unreviewed|Sin revisar")}
            <p>${h(r.reviewedBy)} ${h(r.reviewedAt)} ${h(r.requirements)} ${h(r.notes)}</p><button data-print-index="${i}">${tr("Print in English|Imprimir en inglés")}</button>`),
            )
            .join("") +
          `<button id="ifNew">${rows.length ? tr("Create dated revision|Crear revisión fechada") : tr("Start|Empezar")}</button><div id="ifEditor"></div>`;
        $("ifBack").onclick = () => {
          if (
            current() &&
            (!$("ifEditor").children.length || confirm("Discard draft? / ¿Descartar borrador?"))
          )
            bindAgain();
        };
        function bindAgain() {
          root.outerHTML = shell(kind);
          bind(kind);
        }
        body.querySelectorAll("[data-print-index]").forEach(
          (btn) =>
            (btn.onclick = () => {
              if (!valid(scope)) return;
              const w = window.open("", "_blank");
              if (!w) return warn("Allow popups to print", "Permita ventanas emergentes para imprimir");
              w.opener = null;
              w.document.write(report(rows[btn.dataset.printIndex]));
              w.document.close();
              Promise.all([...w.document.images].map((i) => i.decode()))
                .then(() => w.print())
                .catch(failed);
            }),
        );
        if (safety()) {
          $("ifNew").remove();
          const latest = rows.at(-1);
          $("ifEditor").innerHTML = reviewControls(latest);
          const decision = $("ifDecision");
          if (decision)
            decision.onsubmit = async (event) => {
              event.preventDefault();
              if (!valid(scope) || !confirm("Record final decision? / ¿Registrar decisión final?")) return;
              const fields = Object.fromEntries(new FormData(decision));
              if (
                fields.decision === "Approved" &&
                [...decision.querySelectorAll("img")].some((img) => !img.complete || !img.naturalWidth)
              )
                return warn(
                  "Check all signatures before approval.",
                  "Revise todas las firmas antes de aprobar.",
                );
              event.submitter.disabled = true;
              try {
                await call(scope, "review", { ...fields, expected: latest.version, confirmed: true });
                await history();
              } catch {
                failed();
                event.submitter.disabled = false;
              }
            };
          translate();
          return;
        }
        $("ifNew").onclick = () => {
          if (!valid(scope)) return;
          $("ifNew").hidden = true;
          if (scope.kind === "Daily JHA" && !plan) {
            $("ifEditor").innerHTML = tr(
              "Safety must set up this job’s emergency plan first.|Seguridad debe configurar el plan de emergencia de esta obra primero.",
            );
            return;
          }
          edit(scope, rows.at(-1), history, plan);
        };
        if (!rows.length) $("ifNew").click();
        translate();
      }
      (async () => {
        if (scope.kind === "Daily JHA") plan = await call(scope, "plan");
        if (valid(scope)) await (safety() ? queue() : history());
      })().catch(() => {
        scopeForm.querySelectorAll("select,input,button").forEach((x) => (x.disabled = false));
        failed();
      });
    };
    function edit(scope, prior, history, plan) {
      const daily = scope.kind === "Daily JHA";
      const policy = policies.find(
        (p) => p.company === company && p.job === scope.job && p.reviewer && p.reviewedAt,
      );
      const policyText = policy
        ? `${policy.requirements} · ${policy.reviewer} · ${policy.reviewedAt}`
        : "GC/client requirements and authorization pending Safety review";
      $("ifEditor").innerHTML = `<form id="ifReport" novalidate>
        <p class="ifWarning">${tr(policyText + "|" + (policy?.requirementsEs || "Requisitos del contratista general o cliente y autorización pendientes de revisión por Seguridad"))}</p>
        ${prior ? (daily ? choice("reason", "Reason for revision|Motivo de revisión", ["Correction|Corrección", "Crew change|Cambio de cuadrilla", "Conditions changed|Cambio de condiciones", "Controls updated|Medidas actualizadas"]) : narrative("reason", "Reason for revision|Motivo de revisión")) : ""}
        ${daily ? jha(plan) : audit()}
        <div id="ifReview" hidden>${input("reviewer", "English translation reviewed by|Quién revisó la traducción al inglés", "text", false)}</div>
        <button class="primary-action">${tr("Submit|Enviar")}</button></form>`;
      const form = $("ifReport"),
        field = (k) => form.elements.namedItem(k);
      let count = 0;
      const bindPads = (node) =>
        node.querySelectorAll("canvas").forEach((c) => bindSignaturePad(c.id, "clear-" + c.dataset.key, 2));
      bindPads(form);
      if (daily) {
        const gps = field("gps"),
          locate = $("ifGps"),
          status = $("ifGpsStatus");
        locate.onclick = () => {
          const before = gps.value;
          locate.disabled = true;
          status.innerHTML = tr("Locating…|Buscando ubicación…");
          const fail = () => {
            locate.disabled = false;
            status.innerHTML = tr(
              "Allow location access and retry.|Permita el acceso a la ubicación e intente de nuevo.",
            );
          };
          if (!navigator.geolocation) return fail();
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
              locate.disabled = false;
              status.textContent = "";
              if (!form.isConnected || gps.value !== before || !valid(scope)) return;
              gps.value = coords.latitude.toFixed(6) + ", " + coords.longitude.toFixed(6);
              gps.dispatchEvent(new Event("input", { bubbles: true }));
              status.innerHTML =
                tr("Check location · ±|Verifique la ubicación · ±") + Math.ceil(coords.accuracy) + " m";
            },
            fail,
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
          );
        };
        field("date0").value = scope.day;
        const roster = [...new Set([...$("ifCrew").options].map((o) => o.value))].sort();
        const add = () => {
          const id = "crew" + ++count;
          $("attendance").insertAdjacentHTML(
            "beforeend",
            row(
              grid(
                `<label>${count}. ${tr("Name|Nombre")}<select name="${id}" required><option value="">—</option>${roster.map((n) => `<option value="${h(n)}">${h(n)}</option>`).join("")}</select></label>` +
                  input(id + "Date", "Date|Fecha", "date", true, `value="${h(scope.day)}"`),
              ) + grid(signature(id + "In", "Sign In|Entrada", false)),
            ),
          );
          bindPads($("attendance").lastElementChild);
          $("addAttendee").disabled = count >= 24;
        };
        $("addAttendee").onclick = add;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "secondary-action";
        remove.innerHTML = tr("Remove last blank row|Quitar última fila vacía");
        remove.onclick = () => {
          const last = $("attendance").lastElementChild;
          if (count <= 1 || last.querySelector("select").value || last.querySelector('[data-has-ink="true"]'))
            return;
          last.remove();
          count--;
          $("addAttendee").disabled = false;
        };
        $("addAttendee").after(remove);
        for (let i = 0; i < (prior?.count || 1); i++) add();
      }
      if (prior)
        for (const [key, value] of Object.entries(prior.raw)) {
          if (
            field(key) &&
            !field(key).readOnly &&
            !(field(key).tagName === "SELECT" && field(key).closest("[data-controls]")) &&
            key !== "otherStatus" &&
            key !== "reviewer" &&
            key !== "reason" &&
            key !== "reasonEN" &&
            !/^date\d|^signer\d|^crew\d+Date/.test(key)
          )
            field(key).value = value;
        }
      let totals = "";
      function update() {
        let findings = 0,
          actions = 0;
        for (const x of form.querySelectorAll("[data-audit]")) {
          const f = field(x.name + ".finding"),
            a = field(x.name + ".action");
          f.required = x.value === "Needs Improvement" || !!a.value.trim();
          a.required = f.required || !!f.value.trim();
          if (f.value.trim()) findings++;
          if (a.value.trim()) actions++;
        }
        if (!daily) {
          totals = "Number of Findings: " + findings + " · Number of Actions: " + actions;
          $("counts").textContent =
            lang.value === "es" ? "Hallazgos: " + findings + " · Acciones: " + actions : totals;
        } else {
          for (const box of form.querySelectorAll("[data-controls]")) {
            const missing = [...box.querySelectorAll("select:not([data-choice])")].some(
              (x) => x.value === "Not in place",
            );
            const action = box.querySelector("[data-choice]");
            for (const [i, o] of [...action.options].entries()) {
              o.disabled = missing && ![0, 2, 3].includes(i);
              if (o.selected && o.disabled) action.value = "";
            }
            box.hidden = field(box.dataset.controls).value !== "Present";
            box.querySelectorAll("input,select").forEach((x) => (x.disabled = box.hidden));
          }
          field("other").required = !!(field("otherPlan").value.trim() || field("otherStatus").value);
          field("otherStatus").required = field("otherPlan").required = !!field("other").value.trim();
          for (let i = 1; i <= count; i++) {
            field("crew" + i + "Date").required = true;
            field("crew" + i).required = true;
          }
        }
        for (const x of form.querySelectorAll("[data-original]")) {
          const en = field(x.name + "EN");

          en.required = !!x.value.trim() && (x.dataset.language || lang.value) === "es";
          en.parentElement.hidden = !en.required;
          en.disabled = x.disabled || !en.required;
        }
        const review = !!form.querySelector("[data-translation]:required:enabled");
        $("ifReview").hidden = !review;
        field("reviewer").required = review;
        field("reviewer").disabled = !review;
      }
      form.oninput = (e) => {
        form.dataset.unsent = "true";
        out.textContent = "";
        const x = e.target;
        if (x.hasAttribute("data-original")) {
          x.dataset.language = lang.value;
          field(x.name + "EN").value = "";
        }
        if (daily && /^crew[0-9]+$/.test(x.name)) {
          const pad = $("pad-" + x.name + "In");
          if (pad?.dataset.hasInk === "true") $("clear-" + x.name + "In").click();
        }
        if (x.hasAttribute("data-hazard") && x.value !== "Present") {
          x.closest(".ifRow")
            .querySelectorAll("[data-controls] input, [data-controls] select")
            .forEach((el) => (el.value = ""));
        }
        if (x.hasAttribute("data-original") || x.hasAttribute("data-translation"))
          field("reviewer").value = "";
        update();
      };
      form.addEventListener("pointerdown", event => {
        if (event.target instanceof HTMLCanvasElement) form.dataset.unsent = "true";
      });
      lang.onchange = () => {
        translate();
        update();
      };
      if (prior)
        for (const x of form.querySelectorAll("[data-original]"))
          x.dataset.language = prior.languages[x.name] || "en";
      translate();
      update();
      function focus(x) {
        for (let n = x; n && n !== form; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true;
        x.scrollIntoView({ block: "center" });
        x.focus();
        warn("Complete the highlighted field or signature.", "Complete el campo o la firma indicada.");
        x.reportValidity?.();
      }
      form.onsubmit = async (event) => {
        event.preventDefault();
        if (!valid(scope)) return;
        update();
        if (daily && !field("gps").value) {
          $("ifGps").focus();
          return warn("Capture GPS before submitting.", "Use el GPS antes de enviar.");
        }
        for (const x of form.querySelectorAll("input,select")) {
          if (!x.disabled && ((x.required && !x.value.trim()) || !x.checkValidity())) return focus(x);
        }
        if (daily && !field("other").value.trim() && !form.querySelector("[data-controls]:not([hidden])")) {
          focus(form.querySelector("[data-hazard]"));
          return warn(
            "Mark a hazard present or document Other.",
            "Marque «Sí hay» en algún peligro o registre Otro.",
          );
        }
        if (daily) {
          const attendees = new Set();
          for (let i = 1; i <= count; i++) {
            const attendee = field("crew" + i);
            if (attendees.has(attendee.value)) {
              focus(attendee);
              return warn("Already on the list.", "Esta persona ya está en la lista.");
            }
            attendees.add(attendee.value);
          }
        }
        const ink = [];
        for (const pad of form.querySelectorAll("canvas")) {
          const { key, label, required } = pad.dataset;
          const signed = pad.dataset.hasInk === "true";
          if (key.startsWith("sign")) {
            const i = Number(key.slice(4));
            if (i === 0 || signed || field("signer" + i).value || field("date" + i).value) {
              if (!field("signer" + i).value.trim()) return focus(field("signer" + i));
              if (!field("date" + i).value) return focus(field("date" + i));
              if (!signed) return focus(pad);
            }
          }
          if (key.startsWith("crew")) {
            const name = field(key.replace(/In$|Out$/, ""));
            if (signed && !name.value.trim()) return focus(name);
          }
          if (required === "true" && !signed) return focus(pad);
          if (signed) ink.push([key, label, pad.toDataURL()]);
        }
        const raw = Object.fromEntries(new FormData(form)),
          languages = {};
        for (const x of form.querySelectorAll("[data-choice]:enabled")) if (x.value) languages[x.name] = "en";
        for (const x of form.querySelectorAll("[data-original]:enabled")) {
          if (x.value.trim()) languages[x.name] = x.dataset.language || lang.value;
        }
        if (
          !confirm(
            lang.value === "es"
              ? "¿Guardar una copia de revisión sin sobrescribir la anterior?"
              : "Submit this version for Safety review?",
          )
        )
          return;
        const entry = { version: (prior?.version || 0) + 1, raw, ink, languages, count };
        try {
          event.submitter.disabled = true;
          if (daily) {
            const currentPlan = await call(scope, "plan");
            if (!valid(scope)) return;
            if (!currentPlan || Object.keys(siteFields).some((k) => currentPlan[k] !== plan[k])) {
              warn(
                "Safety changed the emergency plan. Reopen this shift.",
                "Seguridad cambió el plan de emergencia. Vuelva a abrir el turno.",
              );
              return;
            }
          }
          await journal(scope, entry);
          if (valid(scope)) await history();
        } catch {
          failed();
          event.submitter.disabled = false;
        }
      };
    }
  }
  return { allowed, shell, bind };
})();
