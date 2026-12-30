const FieldKit = (() => {
  const titles = {
    fire: "Fire extinguisher|Extintor",
    hot: "Hot work permit|Permiso de trabajo en caliente",
    sling: "Slings|Eslingas",
    trailer: "Trailer · daily check|Remolque · revisión diaria",
  };
  const fields = {
    asset: "Equipment ID / serial number|Número de equipo o serie",
    location: "Location / work area|Ubicación o área de trabajo",
    date: "Inspection date|Fecha de inspección",
    inspector: "Checked by|Nombre del inspector",
    type: "Type|Tipo",
    contractor: "Contractor|Contratista",
    supervisor: "Foreman / supervisor|Capataz o supervisor",
    description: "Job description|Descripción del trabajo",
    measures: "Safety measures|Medidas de seguridad",
    authority:
      "Superintendent receiving permit|Superintendente que recibe el permiso",
    handoff: "Submitted to superintendent at|Entrega al superintendente",
    maker: "Manufacturer|Fabricante",
    model: "Model|Modelo",
    length: "Length|Largo",
    capacity: "Capacity|Capacidad",
    interval: "Interval|Intervalo",
    comments: "Observations / comments|Observaciones o comentarios",
  };
  const hotWarning =
    "Deliver this daily permit to the superintendent before work. Obtain site authorization separately. Saving or reviewing this record never authorizes hot work.|Entrega este permiso diario al superintendente antes de empezar. Obtén la autorización de la obra por separado. Guardar o revisar este registro no autoriza el trabajo en caliente.";
  const groups = {
    fire: [
      "Clean and tidy?|¿Está limpio y en orden?",
      "Corroded?|¿Tiene corrosión?",
      "Safety pin locked?|¿Está puesto y asegurado el pasador?",
      "Nozzle blocked or damaged?|¿Está tapada o dañada la boquilla?",
      "Hose leaking or broken?|¿La manguera tiene fugas o roturas?",
      "Weight matches label?|¿El peso coincide con la etiqueta?",
      "All fitted gauges in green, outside red?|¿Todos los manómetros instalados están en verde y fuera de la zona roja?",
      "Expired?|¿Está vencido?",
      "Other defect?|¿Hay otro defecto?",
    ],
    hot: [
      "Combustibles identified?|¿Se identificaron materiales combustibles?",
      "Pressurized gases secured?|¿Están asegurados los gases a presión?",
      "Access controlled?|¿Está restringido el paso?",
      "Flammable liquids identified?|¿Se identificaron líquidos inflamables?",
      "Floor openings identified?|¿Se identificaron aberturas en el piso?",
      "Adequate ventilation?|¿Hay ventilación suficiente?",
      "Other hazards?|¿Hay otros peligros?",
      "Extinguisher in area?|¿Hay un extintor en el área?",
      "Fire blanket available?|¿Hay manta contra incendios?",
      "Welding screens available if needed?|¿Hay cortinas de soldadura si se necesitan?",
      "Required fire permit complete and posted?|¿Está completo y a la vista el permiso contra incendios requerido?",
      "Other required precautions in place?|¿Se aplicaron las demás precauciones necesarias?",
    ],
    trailer: [
      "Tires|Llantas",
      "Registration|Registro",
      "Brakes|Frenos",
      "Lights|Luces",
      "Axles|Ejes",
      "Landing gear|Patas de apoyo",
      "Chains|Cadenas",
      "Wood planks secured|Tablones sujetos",
      "Wood planks in good condition|Tablones en buen estado",
      "Metal structure|Estructura metálica",
      "Mount|Montaje",
      "Kingpin intact|Perno rey intacto",
    ],
  };
  const hooks = [
    "Hooks · defects or cracks|Ganchos · defectos o grietas",
    "Hooks · opening 15%|Ganchos · abertura del 15%",
    "Hooks · twist 10%|Ganchos · torcedura del 10%",
  ];
  const section = (title, items) =>
    items.map((item) =>
      [0, 1]
        .map((i) => title.split("|")[i] + " · " + item.split("|")[i])
        .join("|"),
    );
  const wear = "Wear|Desgaste",
    rust = "Corrosion|Corrosión",
    crack = "Cracks|Grietas",
    holes = "Punctures|Perforaciones",
    burn = "Burns|Quemaduras",
    bend = "Twisted or bent|Torceduras o dobleces";
  groups.chain = [
    ...section("Chains|Cadenas", [
      wear,
      "Grooves|Ranuras",
      "Twisted or bent links|Eslabones torcidos o doblados",
      crack,
      holes,
      rust,
      burn,
    ]),
    ...section("Master links|Enlaces maestros", [
      wear,
      bend,
      crack,
      holes,
      rust,
      burn,
    ]),
    ...hooks,
    "Identification tag|Etiqueta de identificación",
    "Proper grade 8|Grado adecuado 8",
  ];
  groups.wire = [
    ...section("Wire rope|Cable de acero", [
      "Random broken wires (10)|Alambres rotos al azar (10)",
      "Broken wires in one strand (5)|Alambres rotos en un torón (5)",
      "Wear or abrasion|Desgaste o raspado",
      "Kink|Torcedura",
      "Crushing|Aplastamiento",
      "Birdcaging|Jaula de pájaro",
      "Distorted structure|Estructura deformada",
      "Heat damage|Daño por calor",
      rust,
    ]),
    ...section("End fitting|Terminal", [
      "Proper fit|Ajuste adecuado",
      "Broken|Rotura",
      "Deformed|Deformación",
      wear,
      rust,
    ]),
    "Hooks · defects, cracks or twists|Ganchos · defectos, grietas o torceduras",
    hooks[1],
  ];
  groups.web = [
    ...section("Webbing|Cincho", [
      "Acid or caustic burns|Quemaduras por ácido o cáusticos",
      "Melting or charring|Fusión o carbonización",
      "Snags|Enganches",
      holes,
      "Tears|Rasgaduras",
      "Cuts|Cortes",
      "Broken or worn ends|Puntas rotas o gastadas",
    ]),
    ...section("Fittings|Accesorios", [
      "Broken|Roturas",
      "Deformed|Deformaciones",
      wear,
      rust,
    ]),
    "Hooks · defects or breaks|Ganchos · defectos o roturas",
    ...hooks.slice(1),
  ];
  const responses = {
    Yes: "Yes|Sí",
    No: "No|No",
    NA: "N/A",
    Pass: "Pass|Aprobado",
    Fail: "Fail|No aprobado",
    UNT: "Not tested|Sin revisar",
    SAT: "SAT · Satisfactory|SAT · Satisfactorio",
    ADJ: "ADJ · Adjust|ADJ · Ajuste",
    REP: "REP · Repair|REP · Reparación",
  };
  const adverse = (k, n, a) =>
    a &&
    a !== "NA" &&
    a !==
      (k === "trailer"
        ? "Pass"
        : k === "sling"
          ? "SAT"
          : (k === "fire" ? [2, 4, 5, 8, 9] : [1, 4, 5, 7]).includes(n)
            ? "No"
            : "Yes");
  const questions = (k, d) => groups[k === "sling" ? d.type : k];
  const code = (m, i) =>
    (({ chain: [14, 17], wire: [15, 17], web: [12, 15] })[m] || []).reduce(
      (v, x, j) => (j ? (i >= x ? "" : v) : i === x ? "D/P" : "D"),
      "",
    );
  const allowed = () =>
    state.companyCode === "VALOR" && InstallationField.allowed(state);
  const shell = () =>
    allowed() ? '<section class="panel" id="fieldKit"></section>' : "";
  function bind() {
    const root = $("fieldKit");
    if (!root || !allowed()) return;
    const safety = isValorPlatformOwner() || state.auth.role === "Safety",
      uid = state.auth.uid;
    const jobs = selectedJobs().filter(
      (j) =>
        j.id &&
        j.area === "rebarInstall" &&
        (safety || state.auth.jobIds.includes(j.id)),
    );
    const h = (x) => escapeHtml(String(x ?? "")),
      active = () => root.isConnected && allowed() && state.auth.uid === uid;
    let es = false,
      job = "",
      items = [],
      mode = "forms",
      editing = "",
      loading = false,
      epoch = 0;
    const tx = (x) => x.split("|")[es ? 1 : 0] || x.split("|")[0],
      en = (x) => x.split("|")[0];
    const btn = (act, label, id = "") =>
      `<button type="button" data-act="${act}" data-key="${h(id)}">${tx(label)}</button>`;
    root.innerHTML = `<style>
 #fieldKit{margin:14px 0;overflow-wrap:anywhere}#fieldKit .fkgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:12px}
 #fieldKit article,#fieldKit fieldset{min-width:0;margin:10px 0;border:1px solid #bdd1d9;padding:14px;border-radius:12px;background:#f6fafc}
 #fieldKit article{border-top:4px solid #06715e}#fieldKit button,#fieldKit select{min-height:44px;margin:4px 4px 4px 0}
 #fieldKit button{padding:9px 14px;color:white;background:#075b62;border:0;border-radius:8px;font-weight:bold;cursor:pointer}
 #fieldKit button:disabled{opacity:.55}#fieldKit label{display:block;margin:8px 0}#fieldKit input,#fieldKit select,#fieldKit textarea{width:100%;box-sizing:border-box}
 #fieldKit .fail{border-left:6px solid #ba4119;background:#fff6eb}#fieldKit canvas{width:100%;max-width:450px;height:128px;touch-action:none;background:white;border:1px solid #467}
 #fieldKit output{display:block;color:#902c10;font-weight:bold;position:sticky;top:0;background:white;z-index:2}
 </style><div class="fkgrid"><label>Job / Obra<select id="fkJob"><option value="">—</option>${jobs.map((j) => `<option value="${h(j.id)}">${h(j.number)} · ${h(j.name)}</option>`).join("")}</select></label><label>Language / Idioma<select id="fkLang"><option>English</option><option>Español</option></select></label></div>
 <nav></nav><output role="status"></output><div id="fkMain"></div><div id="fkList"></div>`;
    const main = $("fkMain"),
      list = $("fkList"),
      picker = $("fkJob"),
      lang = $("fkLang"),
      msg = root.querySelector("output");
    const say = (s) => (msg.textContent = tx(s));
    async function rpc(op, extra = {}) {
      const version = epoch;
      if (!job || !active()) throw Error();
      const { data, error } = await cloud.rpc("installation_exchange_v1", {
        req: { company: "VALOR", job, op, ...extra },
      });
      if (error || data == null || version !== epoch || !active())
        throw Error();
      return data;
    }
    const key = (k) =>
      JSON.stringify(["installation-v1", "VALOR", uid, job, k]);
    const draft = (k) => JSON.parse(sessionStorage.getItem(key(k)) || "null");
    function cards() {
      main.innerHTML =
        '<div class="fkgrid">' +
        Object.entries(titles)
          .map(
            ([k, title]) =>
              `<article><h3>${tx(title)}</h3>${btn("start", draft(k) ? "Continue|Continuar" : "Start|Iniciar", k)}<br>${(k === "fire" ? ["fire-en", "fire-es"] : [k]).map((id) => btn("template", "Download DOCX|Descargar DOCX", id).replace("DOCX", "DOCX " + (k === "fire" ? id.slice(-2).toUpperCase() : ""))).join("")}</article>`,
          )
          .join("") +
        "</div>";
    }
    function home() {
      epoch++;
      editing = "";
      picker.disabled = lang.disabled = false;
      main.innerHTML = list.innerHTML = "";
      msg.textContent = "";
      root.querySelector("nav").innerHTML =
        btn("forms", "Inspections & permits|Inspecciones y permisos") +
        btn("docs", "Job documents|Documentos de obra") +
        btn("refresh", "Refresh|Actualizar");
      if (!job) return say("Choose an assigned job.|Elige una obra asignada.");
      if (mode === "forms") cards();
      else
        main.innerHTML = `<form id="fkUpload"><h3>${tx(safety ? "Official job files|Documentos oficiales de obra" : "Send to Safety|Enviar a Seguridad")}</h3>
  <label>${tx("Category · use the same title to replace a revision|Categoría · usa el mismo título para actualizar la versión")}<input name="category" maxlength="90" required list="fkTypes"></label><datalist id="fkTypes">${(safety ? ["SSSP", "JHA", "SOP", "Other"] : ["Photo", "Inspection", "Other"]).map((v) => "<option>" + v + "</option>").join("")}</datalist>
  <label>${tx("File|Archivo")} · PDF, DOCX, PNG, JPEG · 8 MiB<input type="file" name="file" required accept=".pdf,.docx,.jpg,.jpeg,.png"></label><button>${tx(safety ? "Publish revision|Publicar versión" : "Send|Enviar")}</button></form>`;
      refresh();
    }
    picker.onchange = () => {
      job = picker.value;
      items = [];
      home();
    };
    lang.onchange = () => {
      es = !!lang.selectedIndex;
      home();
    };
    function showList() {
      const docs = mode === "docs";
      list.innerHTML =
        `<h3>${tx(docs ? "Documents & inbox|Documentos y bandeja de entrada" : "Submitted for Safety review|Enviados a revisión de Seguridad")}</h3>` +
        items
          .filter((r) => docs === !!r.name)
          .map((r) => {
            const official = r.kind === "official",
              old =
                official &&
                items.some(
                  (i) => i.category === r.category && i.revision > r.revision,
                );
            return `<article><b>${official ? (old ? tx("Prior|Anterior") : tx("Current|Vigente")) + " · v" + r.revision : !r.seen && safety ? tx("New|Nuevo") : ""} ${h(r.category || tx(titles[r.kind]))}</b> · ${h(r.name || r.asset)} · ${h(r.date)}<p>${h(jobs.find((j) => j.id === job).name)} · ${h(r.actor)} · ${h(new Date(r.created).toLocaleString())}</p>
   ${docs ? btn("read", "Download|Descargar", r.id) : btn("report", "PDF / CSV", r.id)}
   ${r.kind === "trailer" ? btn("month", "Monthly grid|Tabla mensual", r.id) : ""}
   ${safety && !official && !r.seen ? btn("seen", "Mark reviewed|Marcar como revisado", r.id) : ""}</article>`;
          })
          .join("");
    }
    async function refresh() {
      if (!active() || !job || editing || loading) return;
      loading = true;
      const version = epoch;
      try {
        const next = await rpc("list");
        if (editing) return;
        if (JSON.stringify(items) !== JSON.stringify(next) || !list.innerHTML) {
          items = next;
          showList();
        }
      } catch {
        if (version === epoch)
          say(
            "List may be stale. Check connection and refresh.|La lista puede estar desactualizada. Revisa tu conexión y actualiza.",
          );
      } finally {
        loading = false;
        if (version !== epoch) refresh();
      }
    }
    const timer = setInterval(() => {
      if (!active()) clearInterval(timer);
      else refresh();
    }, 8000);

    let current;
    function start(k) {
      epoch++;
      editing = k;
      picker.disabled = lang.disabled = true;
      list.innerHTML = "";
      msg.textContent = "";
      const d = (current = draft(k) || {
        date: localDateInputValue(),
        inspector: state.auth.employeeName || state.auth.name || "",
        type: k === "trailer" ? "Trailer" : k === "sling" ? "chain" : "",
        checks: [],
        id: crypto.randomUUID(),
      });
      d.lang = es ? "es" : "en";
      const field = (name, label = fields[name], type = "text") =>
        `<label>${tx(label)}<input name="${name}" type="${type}" value="${h(d[name])}" maxlength="500" ${name === "comments" ? "" : "required"}></label>`;
      const select = (name, opts) =>
        `<label>${tx(fields[name])}<select name="${name}" required><option value="">—</option>${Object.entries(
          opts,
        )
          .map(
            ([v, l]) =>
              `<option value="${v}" ${v === d[name] ? "selected" : ""}>${tx(l)}</option>`,
          )
          .join("")}</select></label>`;
      main.innerHTML = `<form id="fkForm"><h2>${tx(titles[k])}</h2>
   <p>${tx("Draft in this tab only. Stop unsafe use and notify Safety directly. No alerts are sent.|Borrador solo en esta pestaña. Suspende el uso inseguro y avisa directamente a Seguridad. No se envían alertas.")}</p>
   ${k === "hot" ? '<p class="ifWarning">' + tx(hotWarning) + "</p>" : ""}
   <div class="fkgrid">${field("asset", { fire: "Extinguisher number|Número de extintor", trailer: "Trailer ID|ID del remolque", hot: "Work area / equipment ID|Área o equipo", sling: "Serial number|Número de serie" }[k])}
   ${field("date", fields.date, "date")}${field("location")}${field("inspector", k === "hot" ? "Competent person · print name|Persona competente · nombre completo" : fields.inspector)}
   ${k === "sling" ? select("type", { chain: "Chain|Cadena", wire: "Wire rope|Cable de acero", web: "Synthetic|Sintética" }) + select("interval", { D: "Daily|Diaria", M: "Monthly|Mensual", P: "Periodic · 1–12 months or per manufacturer|Periódica · 1–12 meses o según fabricante" }) + ["maker", "model", "length", "capacity"].map((n) => field(n)).join("") : k === "trailer" ? "" : field("type", k === "hot" ? "Type of hot work|Tipo de trabajo en caliente" : "Extinguisher type|Tipo de extintor")}
   ${k === "hot" ? ["contractor", "supervisor", "description", "measures", "authority"].map((n) => field(n)).join("") + field("handoff", fields.handoff, "datetime-local") : ""}</div>
   <div id="fkChecks"></div>${field("comments")}
   ${k === "trailer" ? "" : `<label>${tx("Signature|Firma")}</label><canvas id="fkSign"></canvas><button type="button" id="fkClear">${tx("Clear signature|Borrar firma")}</button>`}
   <div>${btn("forms", "Back · keep draft|Volver · conservar borrador")}${btn("discard", "Discard|Descartar")}<button type="submit">${tx("Send for review|Enviar a revisión")}</button></div></form>`;
      const form = $("fkForm"),
        canvas = $("fkSign");
      function build() {
        $("fkChecks").innerHTML = questions(k, d)
          .map((q, i) => {
            const n = i + 1,
              c = d.checks[i] || {},
              na = k === "fire" ? [7, 9] : [2, 7, 10, 12];
            const options =
              k === "sling"
                ? ["SAT", "ADJ", "REP"]
                : k === "trailer"
                  ? ["Pass", "Fail"]
                  : ["Yes", "No", ...(na.includes(n) ? ["NA"] : [])];
            return `<fieldset><legend>${n}. ${tx(q)} ${k === "sling" ? code(d.type, n) : ""}</legend>
     <label>${tx("Answer|Respuesta")}<select required><option value="">—</option>${[...options, "UNT"].map((v) => `<option value="${v}" ${v === c.answer ? "selected" : ""}>${tx(responses[v])}</option>`).join("")}</select></label>
     <div class="fkgrid"><label>${tx("Problem / comments|Problema o comentarios")}<input maxlength="500" value="${h(c.note)}"></label><label>${tx("Corrective action|Acción correctiva")}<input maxlength="500" value="${h(c.action)}"></label></div></fieldset>`;
          })
          .join("");
      }
      function persist() {
        Object.assign(d, Object.fromEntries(new FormData(form)));
        d.checks = Array.from(form.querySelectorAll("fieldset"), (box, i) => {
          const answer = box.querySelector("select").value,
            [note, action] = box.querySelectorAll("input"),
            bad = adverse(k, i + 1, answer);
          box.classList.toggle("fail", !!bad);
          note.required = action.required = !!bad;
          return { answer, note: note.value, action: action.value };
        });
        if (canvas)
          d.ink = canvas.dataset.hasInk === "true" ? canvas.toDataURL() : "";
        sessionStorage.setItem(key(k), JSON.stringify(d));
      }
      build();
      if (canvas) {
        bindSignaturePad("fkSign", "fkClear", 2);
        if (d.ink) {
          const img = new Image();
          img.onload = () => {
            if (form.isConnected) {
              canvas
                .getContext("2d")
                .drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.dataset.hasInk = "true";
            }
          };
          img.src = d.ink;
        }
        canvas.addEventListener("pointerup", persist);
        $("fkClear").addEventListener("click", persist);
      }
      form.oninput = (e) => {
        if (k === "sling" && e.target.name === "type") {
          if (
            d.checks.some((c) => c.answer || c.note || c.action) &&
            !confirm(
              tx("Reset component answers?|¿Borrar respuestas de componentes?"),
            )
          ) {
            e.target.value = d.type;
            return;
          }
          d.type = e.target.value;
          d.checks = [];
          build();
        }
        persist();
      };
      if (!d.ink) persist();
      else
        form.querySelectorAll("fieldset").forEach((box, i) => {
          if (adverse(k, i + 1, d.checks[i]?.answer)) {
            box.classList.add("fail");
            box.querySelectorAll("input").forEach((x) => (x.required = true));
          }
        });
      form.onsubmit = async (e) => {
        e.preventDefault();
        persist();
        if (canvas && !d.ink)
          return say("Sign before submitting.|Firma antes de enviar.");
        if (!form.reportValidity()) return;
        await save("submit", { id: d.id, kind: k, payload: d });
      };
    }
    let busy = false;
    async function save(op, args) {
      if (busy) return;
      busy = true;
      root
        .querySelectorAll("input,button,textarea,select")
        .forEach((el) => (el.disabled = true));
      try {
        if (!(await rpc(op, args)).ok) throw Error();
        if (editing) sessionStorage.removeItem(key(editing));
        home();
        say(
          "Recorded for review. No work authorization granted.|Registro recibido para revisión. No se autorizó el trabajo.",
        );
      } catch {
        say(
          "Not confirmed. Check fields, duplicate trailer date, revision and connection. Refresh before retrying.|Sin confirmar. Revisa campos, fecha duplicada, versión y conexión. Actualiza antes de reintentar.",
        );
      } finally {
        busy = false;
        root
          .querySelectorAll("input,button,textarea,select")
          .forEach((el) => (el.disabled = false));
        picker.disabled = lang.disabled = !!editing;
      }
    }
    main.addEventListener("submit", async (e) => {
      if (e.target.id !== "fkUpload") return;
      e.preventDefault();
      const f = e.target.elements,
        file = f.file.files[0],
        version = epoch,
        category = f.category.value.trim();
      if (
        file.size > 8388608 ||
        !/[.](jpg|jpeg|png|pdf|docx)$/i.test(file.name)
      )
        return say(
          "Unsupported file or over 8 MiB.|Archivo no permitido o mayor de 8 MiB.",
        );
      const previous = Math.max(
        0,
        ...items
          .filter((r) => r.category === category && r.kind === "official")
          .map((r) => r.revision),
      );
      if (
        safety &&
        previous &&
        !confirm(tx("Replace current revision?|¿Reemplazar la versión actual?"))
      )
        return;
      if (!category) return say("Enter category|Escribe la categoría");
      const filename = jobFileInfo({ name: file.name }).name;
      if (
        filename !== file.name &&
        !confirm(tx("Save as |Guardar como ") + filename + "?")
      )
        return;
      try {
        const bytes = (await readFileAsDataUrl(file)).split(",")[1];
        if (version === epoch && active())
          await save("upload", {
            id: crypto.randomUUID(),
            category,
            previous,
            bytes,
            filename,
            kind: safety ? "official" : "incoming",
          });
      } catch {
        say("File unreadable|No se pudo leer el archivo");
      }
    });

    async function report(r, monthly) {
      const matches = monthly
        ? items.filter(
            (i) =>
              i.kind === "trailer" &&
              i.asset.trim().toLowerCase() === r.asset.trim().toLowerCase() &&
              i.date.slice(0, 7) === r.date.slice(0, 7),
          )
        : [r];
      const docs = [];
      const version = epoch;
      for (const i of matches) {
        if (epoch !== version) return;
        docs.push({
          ...(await rpc("read", { id: i.id })).data,
          by: i.actor,
          received: i.created,
        });
      }
      const d = docs[0],
        k = r.kind;
      const rows = monthly
        ? [
            ["Trailer", d.asset, d.date.slice(0, 7)],
            ["Day", ...Array.from({ length: 31 }, (_, i) => i + 1)],
            ...groups.trailer.map((q, i) => [
              en(q),
              ...Array.from(
                { length: 31 },
                (_, j) =>
                  docs.find((a) => Number(a.date.slice(-2)) === j + 1)?.checks[
                    i
                  ].answer || "",
              ),
            ]),
          ]
        : [];
      for (const a of docs) {
        rows.push(
          ["Project", a.job, "Submitted by", a.by, a.received],
          ...Object.keys(fields)
            .filter((n) => n in a)
            .map((n) => [en(fields[n]), a[n]]),
          ["Original language", a.lang],
          [
            "Item",
            "Answer",
            "Problem / comments",
            "Corrective action",
            "Follow-up",
          ],
        );
        questions(k, a).forEach((q, i) => {
          const c = a.checks[i];
          rows.push([
            (k === "sling" ? code(a.type, i + 1) + " " : "") + en(q),
            c.answer,
            c.note,
            c.action,
            adverse(k, i + 1, c.answer) ? "Required" : "",
          ]);
        });
      }
      if (k === "hot") rows.unshift([en(hotWarning)]);
      const table =
        "<table>" +
        rows
          .map(
            (row) =>
              "<tr>" +
              row.map((x) => "<td>" + h(x) + "</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</table>";
      const reportHtml =
        "<h2>" +
        en(titles[k]) +
        " · Safety review</h2>" +
        table +
        (d.ink && /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(d.ink)
          ? '<p>Signature</p><img width="230" src="' + d.ink + '">'
          : "");
      main.innerHTML =
        btn("forms", "Back|Volver") +
        '<button id="fkPrint">PDF</button><button id="fkCsv">CSV</button><div style="overflow:auto">' +
        reportHtml +
        "</div>";
      $("fkCsv").onclick = () =>
        downloadSafetyCsv(k, r.id, r.date, rows[0], rows.slice(1));
      $("fkPrint").onclick = () => {
        const w = window.open("", "_blank");
        if (!w) return;
        w.document.body.innerHTML =
          "<style>@page{size:" +
          (monthly ? "landscape" : "portrait") +
          "}table{border-collapse:collapse;width:100%;font:11px sans-serif}td{border:1px solid #899;padding:4px;overflow-wrap:anywhere}tr{break-inside:avoid}tr:first-child{font-weight:bold}</style>" +
          reportHtml;
        Promise.all([...w.document.images].map((i) => i.decode())).then(() =>
          w.print(),
        );
      };
    }
    root.onclick = async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b || busy) return;
      const { act, key: id } = b.dataset;
      try {
        if (act === "forms" || act === "docs") {
          mode = act;
          home();
        }
        if (
          act === "discard" &&
          confirm(tx("Discard draft?|¿Descartar borrador?"))
        ) {
          sessionStorage.removeItem(key(editing));
          home();
        }
        if (act === "refresh" && !editing) refresh();
        if (act === "start") start(id);
        if (act === "report" || act === "month")
          await report(
            items.find((i) => i.id === id),
            act === "month",
          );
        if (act === "seen") {
          await rpc("seen", { id });
          refresh();
        }
        if (act === "template" || act === "read") {
          const file = await rpc(act, act === "read" ? { id } : { kind: id });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob(
              [Uint8Array.from(atob(file.bytes), (c) => c.charCodeAt(0))],
              { type: "application/octet-stream" },
            ),
          );
          a.download = file.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        }
      } catch {
        say(
          "Unable to load. Check job access and connection.|No se pudo cargar. Revisa el acceso a la obra y la conexión.",
        );
      }
    };
    home();
  }
  return { allowed, shell, bind };
})();
