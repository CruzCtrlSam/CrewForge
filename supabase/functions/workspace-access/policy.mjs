const arr = v => Array.isArray(v) ? v : [];
const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const name = v => String(v || "").trim().toLowerCase();
const personKey = p => name(p.name);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const copy = v => structuredClone(v);
const pick = (x, keys) => Object.fromEntries(keys.filter(k => Object.hasOwn(x,k)).map(k=>[k,copy(x[k])]));
const arrayKeys = ["weeks","people","customDepartments","workerPositions","jobs","foundationMaps","production","safetyForms","employeeIncidents","fieldAudits","shopInspections","qualityChecks","trainingCourses","trainingResults","deletedTrainingResultIds","iraApprentices","drugTestingRoster","drugTestingDraws","reimbursementRequests","hiddenForemen","activityLog","deletedSeedIds"];
const objectKeys = ["sheets","jobLists","bundlePlanner","trainingCertificateText","foremanAliases","oshaAnnual"];
const flags = ["employeeRosterClearedV126","employeeDirectoryLinkedV141"];
export const keys = [...arrayKeys,...objectKeys,...flags];
const safetyKeys = ["safetyForms","employeeIncidents","fieldAudits","shopInspections","trainingCourses","trainingResults","deletedTrainingResultIds","trainingCertificateText","iraApprentices","drugTestingRoster","drugTestingDraws","oshaAnnual"];
const basicPerson = ["name","role","area","group","dol","hourlyRate"];
const publicJob = ["id","area","name","number","jobType","status","foreman","location","town","state"];
const inspectionTypes = new Set(["Fire Extinguisher Inspection","Equipment Inspection","Client Safety Inspection","Rigging Form"]);
const canUseOsha = ctx => ctx.company === "VALOR" && (ctx.role === "Safety" || (ctx.role === "Admin" && ctx.platformOwner === true));
const oshaAreas = new Set(["rebarFab", "solarPiles", "skids", "rebarInstall"]);
const oshaRemovalReasons = new Set(["duplicate", "erroneous", "nonrecordable"]);
const retainedOsha = r => r?.osha?.number || Array.isArray(r?.osha?.logHistory) && r.osha.logHistory.length;

export function reviseOshaLog(data, ctx, edit, now = new Date()) {
  if (!canUseOsha(ctx) || !ctx.uid) return { status: 403, error: "Not allowed" };
  const { id, operation, category } = edit || {};
  const reason = typeof edit?.reason === "string" ? edit.reason.trim() : "";
  if (typeof id !== "string" || !["remove", "restore"].includes(operation) || !reason || reason.length > 500 ||
      (operation === "remove" && !oshaRemovalReasons.has(category))) {
    return { status: 400, error: "Select a reason and enter an explanation (1–500 characters)." };
  }
  const record = arr(data.safetyForms).find(r => r?.id === id && r.type === "Accident Report" && oshaAreas.has(r.area));
  if (!record?.osha?.number) return { status: 404, error: "OSHA entry not found." };
  const history = arr(record.osha.logHistory);
  const removed = history.at(-1)?.operation === "remove";
  if ((operation === "remove" && (removed || record.recordability !== "recordable")) || (operation === "restore" && !removed)) {
    return { status: 409, error: "The OSHA entry status has changed. Refresh and try again." };
  }
  if (operation === "restore" && record.recordability !== "recordable") {
    return { status: 409, error: "Confirm recordability in the investigation before restoring." };
  }
  const { logHistory, ...fields } = record.osha;
  const event = { operation, reason, at: now.toISOString(), by: ctx.employeeName || ctx.role, actorId: ctx.uid };
  if (operation === "remove") {
    event.category = category;
    event.snapshot = copy({ date: record.date, area: record.area, classification: record.recordability,
      employee: fields.employee ?? record.accident?.employee ?? "", fields });
  }
  return { data: { ...data, safetyForms: data.safetyForms.map(r => r === record ?
    { ...r, osha: { ...r.osha, logHistory: [...history, event] } } : r) } };
}
const moneyFields = ["perDiem","reimbursement","reimbursementNote","hourlyRate","payRate","rate","amount","payAmount","totalPay"];
const statuses = ["Not Started","Started","Bottom","Top","Pedestal","Completed"];
export function identity(meta, uid) {
  const company = String(meta.company_code || "").toUpperCase();
  const platformOwner = meta.is_owner === true && company === "VALOR";
  const role = platformOwner ? "Admin" : meta.role;
  if (!uid || !company || !["Admin","Management","Safety","Quality","Payroll","Foreman"].includes(role)) throw Error("Invalid workspace role");
  return {uid,company,role,platformOwner,area: String(meta.area || ""),employeeName: String(meta.employee_name || meta.display_name || ""),jobIds: arr(meta.job_ids).map(String)};
}
export function moneyAllowed(ctx, area) {
  return ctx.role === "Payroll" || (ctx.role === "Management" && Boolean(area) && area !== "rebarInstall") || (ctx.role === "Foreman" && ctx.area === "rebarInstall" && area === ctx.area);
}
function foremanPerson(data,ctx) {
  const matches = arr(data.people).filter(p=>(p.role==="Foreman" || (ctx.generalInstallation===true && ctx.area==="rebarInstall" && p.role==="General Foreman")) && p.area===ctx.area && name(p.name)===name(ctx.employeeName));
  return matches.length===1 ? matches[0] : null;
}
function allowedPerson(data,ctx,p) {
  if (ctx.role!=="Foreman") return true;
  const f=foremanPerson(data,ctx);
  if (!f || p.area!==ctx.area) return false;
  return ctx.area!=="rebarInstall" || name(p.name)===name(f.name) || name(p.group)===name(f.name+" Crew");
}
function allowedSheet(data,ctx,s) {
  if(ctx.role!=="Foreman") return true;
  const f=foremanPerson(data,ctx);
  return !!f && s.area===ctx.area && (ctx.area!=="rebarInstall" || name(s.foreman)===name(f.name));
}
function allowedJob(data,ctx,j) {
  if(ctx.role!=="Foreman") return true;
  const lead=foremanPerson(data,ctx);
  if(!lead || j.area!==ctx.area) return false;
  if(ctx.area!=="rebarInstall") return true;
  if(ctx.generalInstallation===true && lead.role==="General Foreman") return !!j.id && (j.status??"Active")==="Active";
  return ctx.jobIds.includes(String(j.id));
}
export function project(data,ctx) {
  const out={};
  for(const k of keys) out[k]=copy(data[k]??(arrayKeys.includes(k)?[]:objectKeys.includes(k)?{}:false));
  if (!canUseOsha(ctx)) {
    out.oshaAnnual = {};
    out.safetyForms = out.safetyForms.map(r => r && typeof r === "object" ?
      Object.fromEntries(Object.entries(r).filter(([key]) => key !== "osha")) : r);
  }
  if(["Admin","Management"].includes(ctx.role)) return out;
  const keep=new Set(["weeks","people","customDepartments","workerPositions","jobs","employeeRosterClearedV126","employeeDirectoryLinkedV141","deletedSeedIds"]);
  if(ctx.role==="Safety") safetyKeys.forEach(k=>keep.add(k));
  if(ctx.role==="Quality") ["qualityChecks","fieldAudits","shopInspections","foundationMaps","production","bundlePlanner","jobLists"].forEach(k=>keep.add(k));
  if(ctx.role==="Payroll") ["sheets","reimbursementRequests","foremanAliases","hiddenForemen"].forEach(k=>keep.add(k));
  if(ctx.role==="Foreman") ["sheets","shopInspections","fieldAudits","safetyForms","foundationMaps"].forEach(k=>keep.add(k));
  for(const k of keys) if(!keep.has(k)) out[k]=arrayKeys.includes(k)?[]:objectKeys.includes(k)?{}:false;
  if(ctx.role==="Safety" || ctx.role==="Quality"){
    out.people=out.people.map(p=>pick(p,[...basicPerson.filter(k=>k!=="hourlyRate"),"profileContactName","certs","machines","manualBadges","drugTestingEligible","drugTestingDepartment","drugTestingId","drugTestingShift","drugTestingExcluded"]));
    if(ctx.role==="Safety") out.jobs=out.jobs.map(j=>pick(j,[...publicJob,"iraRequired","iraRoster","iraRosterSeedVersion","iraRosterSourceDate","iraMinimumPercent","iraMaximumPercent","foundationIds"]));
  }
  if(ctx.role==="Payroll") out.jobs=out.jobs.map(j=>pick(j,publicJob));
  if(ctx.role==="Foreman"){
    out.people=out.people.filter(p=>allowedPerson(data,ctx,p)).map(p=>pick(p,basicPerson.filter(k=>k!=="hourlyRate" || moneyAllowed(ctx,p.area))));
    out.jobs=out.jobs.filter(j=>allowedJob(data,ctx,j)).map(j=>pick(j,publicJob));
    out.workerPositions=out.workerPositions.filter(p=>p.area===ctx.area);
    out.sheets=Object.fromEntries(Object.entries(out.sheets).filter(([,s])=>allowedSheet(data,ctx,s)).map(([k,s])=>[k, moneyAllowed(ctx,s.area)?s:{...s,rows:arr(s.rows).map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>!moneyFields.includes(k))))}]));
    out.shopInspections=out.shopInspections.filter(r=>r.area===ctx.area);
    out.fieldAudits=out.fieldAudits.filter(r=>r.area===ctx.area);
    out.safetyForms=out.safetyForms.filter(r=>r.area===ctx.area && inspectionTypes.has(r.type));
    out.foundationMaps=out.foundationMaps.filter(m=>m.published && out.jobs.some(j=>j.id===m.jobId));
    out.customDepartments=out.customDepartments.filter(d=>d.id===ctx.area);
  }
  return out;
}
function protectMoney(next,old,allowed) {
  if(allowed) return copy(next);
  const n=copy(next);
  for(const k of moneyFields) {
    if(old && Object.hasOwn(old,k)) n[k]=copy(old[k]);
    else delete n[k];
  }
  return n;
}
function hasMoney(row) {return moneyFields.some(k=>row?.[k] && row[k]!==0);}
function mergePeople(data,incoming,ctx) {
  const old=arr(data.people), proposed=arr(incoming.people);
  if(ctx.role==="Admin"){
    return proposed.map(p=>{
      const saved=old.find(x=>personKey(x)===personKey(p) && x.area===p.area) || old.find(x=>personKey(x)===personKey(p));
      const next=protectMoney(p,saved,false);
      // Additional assignments are changed only through audited roster edits.
      delete next.additionalAreas;
      if(saved?.additionalAreas)next.additionalAreas=saved.additionalAreas;
      delete next.rosterId;
      if(saved?.rosterId)next.rosterId=saved.rosterId;
      return next;
    });
  }
  return old.map(p=>{
    if(!allowedPerson(data,ctx,p)) return p;
    const n=proposed.find(x=>personKey(x)===personKey(p)&&x.area===p.area);
    if(!n)return p;
    if(ctx.role==="Management") {
      const fields = moneyAllowed(ctx,p.area) ? ["hourlyRate"] : [];
      for (const field of ["certs","machines"]) {
        if(Array.isArray(n[field]) && n[field].length<=100 && n[field].every(v=>typeof v==="string" && v.length<=120)) fields.push(field);
      }
      return {...p,...pick(n,fields)};
    }
    if(moneyAllowed(ctx,p.area)) return {...p,...pick(n,["hourlyRate"])};
    if(["Safety","Quality"].includes(ctx.role)) return {...p,...pick(n,["certs","machines","manualBadges","drugTestingEligible","drugTestingDepartment","drugTestingId","drugTestingShift","drugTestingExcluded"])};
    return p;
  });
}
function sheetKeyValid(k,s) {
  const parts=k.split(":");
  return parts[0]===s.area && parts[1]===s.week && name(parts[2])===name(s.foreman) && (parts.length===3 || (parts.length===4 && parts[3]===s.group));
}
function editableWeek(week) {
  const d=new Date(week+"T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.getTime()>=Date.now()-8*86400000 && d.getTime()<=Date.now()+14*86400000;
}
function mergeSheets(data,incoming,ctx){
  const old=obj(data.sheets), proposed=obj(incoming.sheets), result={...old};
  for(const [k,s] of Object.entries(proposed)){
    if(!s || typeof s!=="object" || !allowedSheet(data,ctx,s))continue;
    const previous=old[k];
    if(previous && (!allowedSheet(data,ctx,previous)||previous.area!==s.area)) continue;
    if(!previous && !sheetKeyValid(k,s))continue;
    if(ctx.role==="Management" && (previous?.status==="Approved" || s.status==="Approved"))continue;
    if(ctx.role==="Foreman"){
      if(!editableWeek(s.week)||previous?.status==="Approved"||s.status==="Approved")continue;
      if(!["Draft","Submitted"].includes(s.status))continue;
    }
    const money=moneyAllowed(ctx,s.area);
    const previousRows=arr(previous?.rows);
    const permittedNames=new Set(arr(data.people).filter(p=>p.area===s.area && allowedPerson(data,ctx,p)).map(personKey));
    let rows=arr(s.rows).filter(r=>ctx.role!=="Foreman"||permittedNames.has(name(r.employee))||previousRows.some(p=>name(p.employee)===name(r.employee)));
    rows=rows.map(r=>protectMoney(r,previousRows.find(p=>name(p.employee)===name(r.employee)),money));
    if(!money) for(const r of previousRows)if(hasMoney(r)&&!rows.some(n=>name(n.employee)===name(r.employee))) rows.push(r);
    result[k]={...protectMoney(s,previous,money),rows};
  }
  // Deletes of entire timesheets are intentionally not available through a snapshot.
  return result;
}
function mergeMaps(data,incoming,ctx) {
  if(ctx.role==="Admin")return arr(incoming.foundationMaps);
  if(!["Foreman","Quality","Management"].includes(ctx.role)) return arr(data.foundationMaps);
  return arr(data.foundationMaps).map(m=>{
    if(!m.published || (ctx.role==="Foreman"&&!arr(data.jobs).some(j=>j.id===m.jobId&&allowedJob(data,ctx,j))))return m;
    const n=arr(incoming.foundationMaps).find(x=>x.id===m.id && x.jobId===m.jobId);
    if(!n)return m;
    return {...m,hotspots:arr(m.hotspots).map(h=>{
      const nh=arr(n.hotspots).find(x=>x.id===h.id);
      if(!nh)return h;
      const history=arr(h.history), proposed=arr(nh.history);
      if(proposed.length<=history.length||!history.every((v,i)=>same(v,proposed[i])))return h;
      let status=h.status||"Not Started", entries=[];
      for(const e of proposed.slice(history.length)){
        const next=statuses[statuses.indexOf(status)+1];
        if(!next||e.correction||e.previousStatus!==status||e.newStatus!==next||e.userId!==ctx.uid||e.mapId!==m.id||e.projectId!==m.jobId||e.foundationId!==(h.foundationId||h.id))return h;
        status=next;entries.push(e);
      }
      const last=entries.at(-1);
      return {...h,status,history:[...history,...entries],updatedAt:last.at,updatedBy:last.by,updatedByUserId:ctx.uid};
    })};
  });
}
export function mergeWorkspace(data,incoming,ctx){
  if(!incoming||typeof incoming!=="object"||Array.isArray(incoming))throw Error("Invalid workspace snapshot");
  const result=copy(data);
  const replace=ks=>{for(const k of ks)if(Object.hasOwn(incoming,k)){
    const v=incoming[k]; if(arrayKeys.includes(k)&&Array.isArray(v)||objectKeys.includes(k)&&v&&typeof v==="object"&&!Array.isArray(v)||flags.includes(k)&&typeof v==="boolean")result[k]=copy(v);
  }};
  if(ctx.role==="Admin")replace(keys.filter(k=>!["people","sheets","reimbursementRequests","foundationMaps"].includes(k)));
  if(ctx.role==="Management")replace(keys.filter(k=>!["people","sheets","reimbursementRequests","foundationMaps","customDepartments","workerPositions","foremanAliases","hiddenForemen"].includes(k)));
  if(ctx.role==="Safety")replace(safetyKeys);
  if(ctx.role==="Quality")replace(["qualityChecks","fieldAudits","shopInspections","production","bundlePlanner","jobLists"]);
  const canEditOsha = canUseOsha(ctx);
  if (!canEditOsha) result.oshaAnnual = copy(data.oshaAnnual || {});
  // Narrow existing write access; this does not grant access to any additional roles.
  if(["Admin","Management"].includes(ctx.role) && !ctx.platformOwner && Array.isArray(incoming.safetyForms)){
    const savedCases = new Map(arr(data.safetyForms).filter(record => record?.id).map(record => [record.id, record]));
    const protectedFields = ["recordability","recordabilityNotes","historicalSource","osha"];
    result.safetyForms = result.safetyForms.map(record => {
      if(!record || typeof record!=="object") return record;
      const saved = savedCases.get(record.id);
      for(const field of protectedFields){
        delete record[field];
        if(saved && Object.hasOwn(saved,field)) record[field]=copy(saved[field]);
      }
      if(saved && protectedFields.some(field => Object.hasOwn(saved,field))) record.type = saved.type;
      if(saved?.osha) {
        record.area = saved.area;
        record.date = saved.date;
      }
      return record;
    });
    const included = new Set(result.safetyForms.map(record => record?.id));
    for(const [id, saved] of savedCases){
      if(!included.has(id) && protectedFields.some(field => Object.hasOwn(saved,field))) result.safetyForms.push(copy(saved));
    }
  }
  if (!canEditOsha && ctx.role === "Safety" && Array.isArray(incoming.safetyForms)) {
    const saved = new Map(arr(data.safetyForms).filter(r => r?.id && r.osha).map(r => [r.id, r]));
    result.safetyForms = result.safetyForms.map(r => {
      if (!r || typeof r !== "object") return r;
      if (saved.has(r.id)) {
        const existing = saved.get(r.id);
        saved.delete(r.id);
        return copy(existing);
      }
      delete r.osha;
      return r;
    });
    result.safetyForms.push(...saved.values());
  }
  if (canEditOsha && Array.isArray(incoming.safetyForms)) {
    // Only the version-checked correction action may change lifecycle history.
    const saved = new Map(arr(data.safetyForms).filter(retainedOsha).map(r => [r.id, r]));
    const included = new Set();
    result.safetyForms = result.safetyForms.filter(r => {
      if (!r?.id || !saved.has(r.id)) return true;
      if (included.has(r.id)) return false;
      included.add(r.id);
      return true;
    }).map(r => {
      if (!r || typeof r !== "object") return r;
      const original = saved.get(r.id);
      const history = original?.osha.logHistory;
      if (history?.at(-1)?.operation === "remove") {
        return { ...r, area: original.area, date: original.date, type: original.type, osha: copy(original.osha) };
      }
      if (!r.osha && !original) return r;
      const fields = { ...obj(r.osha) };
      delete fields.logHistory;
      if (original) {
        fields.number = original.osha.number;
        if (history) fields.logHistory = copy(history);
      }
      return { ...r, ...(original ? { type: original.type,
        ...(original.recordability === "recordable" ? { recordability: original.recordability } : {}) } : {}),
        osha: original && !r.osha ? copy(original.osha) : fields };
    });
    for (const [id, original] of saved) if (!included.has(id)) result.safetyForms.push(copy(original));
  }
  if(["Admin","Management","Safety","Quality","Payroll","Foreman"].includes(ctx.role)&&Array.isArray(incoming.people)) result.people=mergePeople(data,incoming,ctx);
  if(["Admin","Management","Payroll","Foreman"].includes(ctx.role)&&Object.hasOwn(incoming,"sheets"))result.sheets=mergeSheets(data,incoming,ctx);
  if(["Admin","Management","Quality","Foreman"].includes(ctx.role)&&Array.isArray(incoming.foundationMaps))result.foundationMaps=mergeMaps(data,incoming,ctx);
  if(ctx.role==="Payroll"&&Array.isArray(incoming.reimbursementRequests))result.reimbursementRequests=copy(incoming.reimbursementRequests);
  if(ctx.role==="Management"&&Array.isArray(incoming.reimbursementRequests)){
    const old=arr(data.reimbursementRequests);
    result.reimbursementRequests=[...old.filter(r=>!moneyAllowed(ctx,r.area)),...incoming.reimbursementRequests.filter(r=>moneyAllowed(ctx,r.area)&&(ctx.role!=="Foreman"||name(r.foreman)===name(ctx.employeeName)))];

  }
  return result;
}
