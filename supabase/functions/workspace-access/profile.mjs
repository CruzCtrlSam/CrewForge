const key = value => String(value || "").trim().toLowerCase();
function requireValid(ok) {
  if (!ok) throw Error("Invalid employee change");
}

// Keep the authentication identity separate from corrections to a foreman's name.
// These mappings are server-owned, never accepted from a workspace snapshot.
export function resolveProfileLogin(data,ctx) {
  if (ctx.role !== "Foreman") return ctx;
  const link = data.profileLogins?.find(l => l.area === ctx.area && key(l.original) === key(ctx.employeeName));
  return link ? {...ctx,employeeName:link.current} : ctx;
}

export function editProfile(data, edit, ctx, options = {}) {
  requireValid((["Admin","Management"].includes(ctx.role) || (ctx.role === "Payroll" && options.roster === true)) && ctx.uid);
  const next = structuredClone(data);
  const {area,original,role,group} = edit;
  const name = typeof edit.name === "string" ? edit.name.trim() : "";
  requireValid(name && name.length <= 120 && !/[:<>\x00-\x1f]/.test(name) && !Object.hasOwn(Object.prototype,name));
  const people = next.people.filter(p => p.area === area);
  const matches = people.filter(p => key(p.name) === key(original));
  requireValid(matches.length === 1 && original === matches[0].name);
  const person = matches[0];
  const crew = area === "rebarInstall";
  const roles = crew ? ["Ironworker","Rodbuster"] : ["Machine Operator","Helper","Quality Control","Cleaning"];
  requireValid([person.role,"Foreman","Unassigned",...roles].includes(role) ||
    next.workerPositions?.some(p=>p.area===area && !p.archived && p.name===role));
  const linked = (next.drugTestingRoster || []).find(e=>person.drugTestingId ? e.id===person.drugTestingId : key(e.name)===key(original));
  const wasLead = person.role === "Foreman";
  const oldGroup = original+" Crew";
  const newGroup = name+" Crew";
  const newLead = role === "Foreman";
  if (original !== name) {
    requireValid(!next.people.some(p=>p!==person && key(p.name)===key(name)));
    requireValid(!next.profileLogins?.some(l=>l.area===area && key(l.original)===key(name) && l.current!==original));
    if (wasLead) {
      const links = next.profileLogins ||= [];
      const prior = links.find(l=>l.area===area && l.current===original);
      if (prior) prior.current=name;
      else links.push({area,original,current:name});
    }
    const sheets = next.sheets || {};
    for (const [id,sheet] of Object.entries(sheets)) {
      if (sheet.area!==area) continue;
      for (const row of sheet.rows || []) if (row.employee===original) row.employee=name;
      if (wasLead && sheet.foreman===original) {
        const parts=id.split(":");
        parts[2]=name;
        if (crew && sheet.group===oldGroup) {
          sheet.group=newGroup;
          if (parts[3]===oldGroup) parts[3]=newGroup;
        }
        const updated=parts.join(":");
        requireValid(updated===id || !Object.hasOwn(sheets,updated));
        sheet.foreman=name;
        delete sheets[id];
        sheets[updated]=sheet;
      }
    }
    for (const item of next.production || []) if (wasLead && item.area===area && item.foreman===original) item.foreman=name;
    if (linked) linked.name=name;
    person.profileContactName ||= original;
    person.name=name;
  }
  if (crew && wasLead) {
    for (const member of people) if(member.group===oldGroup) member.group=newLead?newGroup:"";
  }
  if (crew && newLead) person.group=newGroup;
  else {
    requireValid(typeof group==="string" && (!group || group===person.group ||
      (crew ? people.some(p=>p!==person && p.role==="Foreman" && group===p.name+" Crew") : ["Day Shift","Night Shift"].includes(group))));
    person.group=group;
  }
  if (!crew && linked && group) {
    linked.shift=group==="Night Shift" ? "Night" : "Day";
    person.drugTestingShift=linked.shift;
  }
  person.role=role;
  if (!options.roster) next.activityLog=[{id:crypto.randomUUID(),at:new Date().toISOString(),actor:ctx.employeeName||ctx.uid,
    role:ctx.role,area,action:"Employee profile updated",employee:name,from:original,to:name},...(next.activityLog||[])].slice(0,300);
  return next;
}
