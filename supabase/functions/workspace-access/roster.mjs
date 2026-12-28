import { editProfile } from "./profile.mjs";

const rows = value => Array.isArray(value) ? value : [];
const normalize = value => typeof value === "string" ? value.trim().toLowerCase() : "";
const labels = { rebarFab: "Rebar Fabrication", solarPiles: "Solar Piles Fabrication", rebarInstall: "Rebar Installation", skids: "Skids" };
const shopRoles = ["Machine Operator", "Helper", "Quality Control", "Cleaning", "Unassigned"];
const fieldRoles = ["Ironworker", "Rodbuster", "Unassigned"];
const shopShifts = ["Day Shift", "Night Shift"];

export const canUseRoster = (ctx, company = ctx.company) => Boolean(ctx.uid && ctx.company && company === ctx.company &&
  (ctx.role === "Payroll" || (ctx.role === "Admin" && ctx.company === "VALOR" && ctx.platformOwner === true)));
const canAssignForeman = ctx => canUseRoster(ctx) && ctx.role === "Admin" && ctx.platformOwner === true;
const supervisory = position => /(^|[^a-z])foreman([^a-z]|$)/i.test(position) || normalize(position) === "team lead";

function departmentRows(data, ctx) {
  const known = Object.entries(labels).map(([id, label]) => ({ id, label, archived: false }));
  for (const p of rows(data.customDepartments)) {
    if (p?.id && p.label && !known.some(d => d.id === p.id)) known.push({ id: p.id, label: p.label, archived: p.archived === true });
  }
  return known.map(d => ({ ...d, mode: d.id === "rebarInstall" ? "crew" : "shift",
    positions: [...new Set([...(canAssignForeman(ctx) ? ["Foreman"] : []), ...(d.id === "rebarInstall" ? fieldRoles : shopRoles),
      ...rows(data.workerPositions).filter(p => p?.area === d.id && !p.archived && typeof p.name === "string").map(p => p.name)])]
      .filter(p => !supervisory(p) || (canAssignForeman(ctx) && (p === "Foreman" || normalize(p) !== "foreman"))),
    groups: d.id === "rebarInstall" ? rows(data.people).filter(p => p?.area === d.id && p.role === "Foreman" && typeof p.name === "string")
      .map(p => p.name + " Crew").sort() : shopShifts
  }));
}

export function readRoster(data, ctx) {
  if (!canUseRoster(ctx)) return null;
  return { departments: departmentRows(data, ctx), people: rows(data.people).filter(p => typeof p?.name === "string" && p.name.trim()).map(p => ({
    ...(p.rosterId ? { id: p.rosterId } : {}), name: p.name, area: p.area || "", position: p.role || "", group: p.group || ""
  })) };
}

export function editRoster(data, ctx, edit, now = new Date()) {
  if (!canUseRoster(ctx)) return { status: 403, error: "Roster access denied." };
  const { original, changes } = edit || {};
  if (!original || !changes || Array.isArray(changes) || typeof changes !== "object" ||
      Object.keys(changes).some(k => !["name", "area", "position", "group"].includes(k)) ||
      typeof original.name !== "string" || typeof original.area !== "string") {
    return { status: 400, error: "Invalid employee change." };
  }
  const people = rows(data.people);
  const matching = people.filter(p => p && (original.id ? p.rosterId === original.id : p.name === original.name && (p.area || "") === original.area));
  const person = matching[0];
  if (matching.length !== 1 || person.name !== original.name || (person.area || "") !== original.area || (person.rosterId || "") !== (original.id || "")) {
    return { status: 409, conflict: true, error: "Employee changed. Reload the roster before saving." };
  }
  const before = { name: person.name, area: person.area || "", position: person.role || "", group: person.group || "" };
  const after = { ...before, ...changes };
  if (Object.values(after).some(value => typeof value !== "string" || value.length > 160)) return { status: 400, error: "Invalid employee details." };
  after.name = after.name.trim();
  const transfer = before.area !== after.area;
  const positionChanged = before.position !== after.position;
  const supervisoryChange = positionChanged && (supervisory(before.position) || supervisory(after.position)) ||
    transfer && (supervisory(before.position) || supervisory(after.position));
  const reason = typeof edit.reason === "string" ? edit.reason.trim() : "";
  const department = departmentRows(data, ctx).find(d => d.id === after.area);
  if (supervisoryChange && !canAssignForeman(ctx)) return { status: 403, error: "Only the Platform Owner can change a supervisory position." };
  if (!after.name || after.name.length > 120 || /[:<>\x00-\x1f]/.test(after.name) || Object.hasOwn(Object.prototype, after.name) ||
      (after.name !== before.name && people.some(p => p && p !== person && normalize(p.name) === normalize(after.name))) ||
      (transfer && (!department || department.archived)) ||
      ((transfer || supervisoryChange) && (!reason || reason.length > 500)) ||
      (before.position === "Foreman" && (transfer || before.name !== after.name)) ||
      ((transfer || before.position !== after.position) && !department?.positions.includes(after.position)) ||
      ((transfer || before.group !== after.group) && after.group !== "" && !department?.groups.includes(after.group))) {
    return { status: 400, error: "Check the name, department, position, shift or crew, and transfer reason. Use department setup for foreman assignments." };
  }
  if (before.position === "Foreman" && !positionChanged && before.group !== after.group && department?.mode === "crew") {
    return { status: 400, error: "A field foreman's crew follows their name." };
  }
  if (before.position === "Foreman" && positionChanged && department?.mode === "crew" &&
      (people.some(p => p !== person && p?.area === before.area && p.group === before.name + " Crew") ||
        after.group === before.name + " Crew")) {
    return { status: 400, error: "Reassign the employees in this crew before changing its foreman." };
  }
  if (after.position === "Foreman" && department?.mode === "crew") after.group = after.name + " Crew";
  const fields = Object.keys(before).filter(k => before[k] !== after[k]);
  if (!fields.length) return { data };

  let next = structuredClone(data);
  const index = people.indexOf(person);
  if (after.name !== before.name) {
    // Use the existing name correction path to keep name-keyed operational records linked.
    try {
      const corrected = editProfile(data, { area: person.area, original: person.name, name: after.name,
        role: person.role, group: person.group || "" }, ctx, { roster: true, now });
      next = corrected;
    } catch { return { status: 400, error: "This name correction conflicts with an existing employee or crew." }; }
  }
  const updated = next.people[index];
  Object.assign(updated, { rosterId: person.rosterId || crypto.randomUUID(), name: after.name, area: after.area, role: after.position, group: after.group });
  const linked = rows(next.drugTestingRoster).filter(r => person.drugTestingId ? r.id === person.drugTestingId : normalize(r.name) === normalize(after.name));
  if (linked.length === 1 && (transfer || before.group !== after.group)) {
    const drugDepartment = after.area === "solarPiles" ? "Solar Piles" : department?.label;
    if (drugDepartment) linked[0].department = updated.drugTestingDepartment = drugDepartment;
    if (shopShifts.includes(after.group)) linked[0].shift = updated.drugTestingShift = after.group === "Night Shift" ? "Night" : "Day";
  }
  const audit = { employeeId: updated.rosterId, actorId: ctx.uid, actor: ctx.employeeName || ctx.role, at: now.toISOString(),
    changes: Object.fromEntries(fields.map(field => [field, { from: before[field], to: after[field] }])), ...((transfer || supervisoryChange) ? { reason } : {}) };
  next.employeeRosterAudit = [...rows(data.employeeRosterAudit), audit];
  return { data: next };
}
