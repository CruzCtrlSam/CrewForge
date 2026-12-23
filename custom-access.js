// No permission or password is persisted by this UI. Every read or write is authorized server-side.
const CustomAccess = (() => {
  const h = (v) => escapeHtml(String(v ?? ""));
  const labels = {
    jobs: ["Jobs", "Obras"],
    foremen: ["Foremen", "Capataces"],
    crews: ["Crews", "Cuadrillas"],
    timesheets: ["Timesheets", "Hojas de horas"],
    inspections: ["Inspection notes", "Notas de inspección"],
  };
  const verbs = {
    view: ["View", "Ver"],
    create: ["Create", "Crear"],
    edit: ["Edit", "Editar"],
    approve: ["Approve", "Aprobar"],
  };
  const button = (id, en, es) => `<button type="button" id="${id}">${t(en, es)}</button>`;
  function password(message) {
    return new Promise((resolve) => {
      const d = document.createElement("dialog");
      d.className = "panel";
      d.innerHTML = `<form method="dialog"><h2>${t("Verify owner password", "Verificar contraseña del propietario")}</h2>
       <p>${h(message)}</p><label>${t("Current password", "Contraseña actual")}<input type="password" required autocomplete="off" maxlength="512"></label>
       <div class="button-group"><button value="ok">${t("Confirm", "Confirmar")}</button>
       <button value="cancel" formnovalidate>${t("Cancel", "Cancelar")}</button></div></form>`;
      document.body.append(d);
      const uid = state.auth.uid;
      d.onclose = () => {
        const input = d.querySelector("input");
        const answer = uid === state.auth?.uid && d.returnValue === "ok" ? input.value : "";
        input.value = "";
        d.remove();
        resolve(answer);
      };
      d.showModal();
    });
  }
  function owner() {
    const root = $("roleManager");
    if (!root || !isOwnerAccount()) return;
    const options = ownerAdminData.companies
      .map((c) => `<option value="${h(c.code)}">${h(c.name)} (${h(c.code)})</option>`)
      .join("");
    root.innerHTML = `<summary style="cursor:pointer;font-size:1.2rem;font-weight:800">${t("Roles & Permissions", "Roles y permisos")}</summary>
     <p>${t("Worker positions stay separate. Assigning a custom role replaces the account’s existing clearance.", "El puesto no cambia. Asignar un rol personalizado reemplaza el acceso anterior de la cuenta.")}</p>
     <label>${t("Company", "Empresa")}<select id="roleCompany"><option value="">—</option>${options}</select></label>
     <div id="roleContent"></div>`;
    const company = root.querySelector("select"),
      content = root.querySelector("#roleContent");
    company.onchange = async () => {
      const companyCode = company.value;
      content.replaceChildren();
      if (!companyCode) return;
      try {
        const {
          result: { roles, jobs, assigned },
        } = await ownerAdminRequest("roles_list", { companyCode });
        if (!root.isConnected || company.value !== companyCode) return;
        const users = ownerAdminData.users.filter(
          (u) => u.company_code === companyCode && !u.protected && u.id !== state.auth.uid,
        );
        const groups = [...new Set(jobs.map((j) => j.area))];
        content.innerHTML = `<div class="section-gap"><label>${t("Access role", "Rol de acceso")}
        <select id="rolePick"><option value="">+ New / Nuevo</option>${roles.map((r) => `<option value="${h(r.id)}">${h(r.title)} / ${h(r.spanish)}</option>`).join("")}</select></label>
        ${button("generalTemplate", "Start with General Foreman", "Usar Capataz general")}
        <form id="roleForm">
        <div class="form-grid"><label>English<input name="title" required maxlength="60"></label><label>Español<input name="spanish" required maxlength="60"></label></div>
        <h3>${t("Department & job scope", "Departamentos y obras permitidas")}</h3>
        ${
          groups
            .map(
              (
                area,
              ) => `<fieldset><legend>${h(areas[area]?.label || area)} / ${h(areas[area]?.es || area)}</legend>
         ${jobs.map((j, i) => (j.area === area ? `<label class="checkbox-tile"><input type="checkbox" name="job" value="${i}">${h(j.name || j.job)}</label>` : "")).join("")}</fieldset>`,
            )
            .join("") || t("No active jobs", "Sin obras activas")
        }
        <div class="table-wrap section-gap"><table><thead><tr><th>${t("Module", "Módulo")}</th>${Object.values(
          verbs,
        )
          .map((v) => `<th>${t(...v)}</th>`)
          .join("")}</tr></thead><tbody>
        ${Object.entries(labels)
          .map(
            ([key, text]) =>
              `<tr><td>${t(...text)}</td>${Object.entries(verbs)
                .map(
                  ([verb, v]) =>
                    `<td>${key === "inspections" || verb === "view" ? `<input style="width:22px" aria-label="${text[0]} ${v[0]} / ${text[1]} ${v[1]}" type="checkbox" name="right" value="${key}.${verb}">` : "—"}</td>`,
                )
                .join("")}</tr>`,
          )
          .join("")}
        </tbody></table></div>
        <p class="sub">${t("Inspection permissions apply to field notes. Signed audits are read-only summaries. Changes affect everyone assigned to this role.", "Los permisos de inspección se aplican a notas de campo. Las auditorías firmadas son de solo lectura. Los cambios afectan a todos los usuarios de este rol.")}</p>
        <div class="button-group"><button class="primary-action">${t("Save role", "Guardar rol")}</button>${button("deleteRole", "Delete role", "Eliminar rol")}</div></form>
        <h3>${t("Employee access", "Acceso de empleados")}</h3>
        <label>${t("Employee account and current role", "Cuenta y rol actual")}<select id="accessTarget"><option value="">—</option>
        ${users.map((u, i) => `<option value="${i}">${h(u.display_name)} · ${h(u.email)} · ${h(roles.find((r) => r.id === assigned[u.id])?.title || u.role)}</option>`).join("")}</select></label>
        <p>${t("Select a saved role above. Removing access leaves the custom account without permissions.", "Elija un rol guardado arriba. Al quitar el acceso, la cuenta personalizada queda sin permisos.")}</p>
        <div class="button-group">${button("assignRole", "Assign saved role", "Asignar rol guardado")}${button("removeRole", "Remove custom access", "Quitar acceso personalizado")}</div></div>`;
        const f = $("roleForm"),
          pick = $("rolePick"),
          target = $("accessTarget");
        const selected = () => roles.find((r) => r.id === pick.value);
        const employee = () => users[target.value];
        function edit(r) {
          f.reset();
          f.elements.title.value = r?.title || "";
          f.elements.spanish.value = r?.spanish || "";
          for (const box of f.querySelectorAll("[name=job]")) {
            const j = jobs[box.value];
            box.checked = !!r?.scope?.some((s) => s.area === j.area && s.job === j.job);
          }
          for (const box of f.querySelectorAll("[name=right]")) box.checked = !!r?.rights.includes(box.value);
          $("deleteRole").disabled = !r?.id;
          $("assignRole").disabled = !r?.id;
        }
        pick.onchange = () => edit(selected());
        edit();
        $("generalTemplate").onclick = () => {
          pick.value = "";
          edit({
            title: "General Foreman",
            spanish: "Capataz general",
            rights: Object.keys(labels).map((k) => k + ".view"),
          });
        };
        f.oninput = () => {
          $("assignRole").disabled = true;
        };
        async function change(action, r, payload = {}, who = "") {
          try {
            const name = payload.title || r?.title;
            const actionText = {
              role_save: "Save role / Guardar rol",
              role_delete: "Delete role / Eliminar rol",
              role_assign: "Replace clearance / Reemplazar acceso",
              role_remove: "Remove access / Quitar acceso",
            };
            const message = [companyCode, actionText[action], who, name].filter(Boolean).join(" · ");
            await ownerAdminRequest(
              action,
              { companyCode, id: r?.id, revision: r?.revision, ...payload },
              message,
            );
            await loadOwnerAdmin(true);
            if ($("roleManager") && $("roleCompany")) {
              $("roleManager").open = true;
              $("roleCompany").value = companyCode;
              await $("roleCompany").onchange();
            }
            showToast("Saved / Guardado");
          } catch (e) {
            showToast(e.message);
          }
        }
        f.onsubmit = (e) => {
          e.preventDefault();
          const values = new FormData(f),
            rights = values.getAll("right"),
            scope = values.getAll("job").map((i) => ({ job: jobs[i].job, area: jobs[i].area }));
          if (!scope.length) return showToast("Select a job / Seleccione una obra");
          if (rights.some((v) => v.startsWith("inspections.")) && !rights.includes("inspections.view"))
            return showToast("Select inspection view / Seleccione Ver inspecciones");
          if (rights.includes("inspections.create") && !rights.includes("jobs.view"))
            return showToast("Select job view / Seleccione Ver obras");
          change("role_save", selected(), {
            title: values.get("title"),
            spanish: values.get("spanish"),
            scope,
            rights,
          });
        };
        $("deleteRole").onclick = () => {
          if (Object.values(assigned).includes(pick.value))
            return showToast("Remove assignments first / Quite las asignaciones primero");
          if (selected()) change("role_delete", selected());
        };
        for (const [id, action] of [
          ["assignRole", "role_assign"],
          ["removeRole", "role_remove"],
        ]) {
          $(id).onclick = () => {
            const u = employee(),
              r = action === "role_assign" ? selected() : roles.find((x) => x.id === assigned[u?.id]);
            if (!u || !r) return showToast("Choose an account and role / Elija una cuenta y un rol");
            change(
              action,
              r,
              { userId: u.id, previousRole: u.role, previousId: assigned[u.id] || null },
              u.email,
            );
          };
        }
      } catch (e) {
        showToast(e.message);
      }
    };
  }
  async function work() {
    const uid = state.auth?.uid;
    const app = $("app");
    app.innerHTML = `<main class="owner-console-screen"><section class="panel owner-console-shell">
   <div class="button-group">${button("customRefresh", "Refresh", "Actualizar")}${button("customLogout", "Log out", "Salir")}</div>
   <div id="customWork" aria-live="polite"></div></section></main>`;
    $("customLogout").onclick = logoutUser;
    $("customRefresh").onclick = work;
    const root = $("customWork");
    const call = async (action, fields = {}) => {
      const { data, error } = await cloud.functions.invoke("owner-admin", { body: { action, ...fields } });
      if (error || !data?.ok) throw Error();
      return data.result;
    };
    try {
      const d = await call("custom_read");
      if (!root.isConnected || state.auth?.uid !== uid) return;
      const can = (k) => d.rights.includes(k);
      const job = (area, id) => h(d.jobs.find((j) => j.job === id && j.area === area)?.name || id);
      const section = (key, rows) =>
        can(key + ".view")
          ? `<h3>${t(...labels[key])}</h3>${rows.map((x) => `<p>${x}</p>`).join("") || "—"}`
          : "";
      root.innerHTML = `<h2>${h(d.title)} / ${h(d.spanish)}</h2>
       ${section(
         "jobs",
         d.jobs.map((j) => h(j.name) + " · " + h(areas[j.area]?.label || j.area)),
       )}
       ${section("foremen", [...new Set(d.records.filter((r) => r.foreman).map((r) => job(r.area, r.job) + " · " + h(r.foreman)))])}
       ${section("crews", [...new Set(d.records.filter((r) => r.crew).map((r) => job(r.area, r.job) + " · " + h(r.crew.join(", "))))])}
       ${section(
         "timesheets",
         d.records
           .filter((r) => r.status || r.week || r.hours != null)
           .map((r) => [job(r.area, r.job), h(r.week), h(r.status), h(r.hours ?? 0) + " h"].join(" · ")),
       )}
       ${section(
         "inspections",
         d.inspections.map(
           (r, i) =>
             `${job(r.area, r.job)} · ${h(r.date.slice(0, 10))} · ${h(r.note)} ${r.approved ? t("Approved", "Aprobado") : r.mine && can("inspections.edit") ? button("editCheck" + i, "Edit", "Editar") : !r.mine && can("inspections.approve") ? button("approveCheck" + i, "Approve", "Aprobar") : t("Pending", "Pendiente")}`,
         ),
       )}
       ${
         can("inspections.create")
           ? `<form><select required>${d.jobs.map((j, i) => `<option value="${i}">${h(j.name || j.job)}</option>`).join("")}</select>
       <label>${t("Inspection note", "Nota de inspección")}<textarea maxlength="800" required></textarea></label><button>${t("Create", "Crear")}</button></form>`
           : ""
       }
       ${d.fieldAudits?.length ? `<h3>${t("Field audits", "Auditorías de campo")}</h3>${d.fieldAudits.map((r) => `<p>${job(r.area, r.job)} · ${h(r.date)} · ${h(r.type)} · ${h(r.status)}</p>`).join("")}` : ""}
       ${d.audits.length ? `<h3>${t("Safety audits", "Auditorías de seguridad")}</h3>${d.audits.map((r) => `<p>${job("rebarInstall", r.job)} · ${h(r.date)} · ${h(r.shift)} · v${h(r.version)} · ${h(r.decision)}</p>`).join("")}` : ""}`;
      async function save(action, input) {
        try {
          await call(action, input);
        } catch {
          showToast("Could not save / No se pudo guardar");
        }
        if (root.isConnected) work();
      }
      const form = root.querySelector("form");
      if (form)
        form.onsubmit = (e) => {
          e.preventDefault();
          const { area, job } = d.jobs[form.querySelector("select").value];
          form.querySelector("button").disabled = true;
          save("check_create", { area, job, note: form.querySelector("textarea").value });
        };
      d.inspections.forEach(({ id, revision, note }, i) => {
        $("editCheck" + i)?.addEventListener("click", () => {
          const updated = prompt("Inspection note / Nota de inspección", note);
          if (updated) save("check_edit", { id, revision, note: updated });
        });
        $("approveCheck" + i)?.addEventListener("click", () => {
          if (confirm("Approve inspection note? / ¿Aprobar nota de inspección?"))
            save("check_approve", { id, revision });
        });
      });
    } catch {
      root.innerHTML = t(
        "Access unavailable. Refresh or contact the owner.",
        "Acceso no disponible. Actualice o contacte al propietario.",
      );
    }
  }
  return { owner, password, work };
})();
