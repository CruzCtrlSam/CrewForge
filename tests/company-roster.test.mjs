import test from "node:test";
import assert from "node:assert/strict";
import { canUseRoster, readRoster, editRoster, matchesForemanLogin } from "../supabase/functions/workspace-access/roster.mjs";
import { mergeWorkspace, project } from "../supabase/functions/workspace-access/policy.mjs";

const payroll = { uid: "synthetic-payroll", role: "Payroll", company: "VALOR", employeeName: "Payroll User" };
const owner = { ...payroll, uid: "synthetic-owner", role: "Admin", platformOwner: true };
const data = {
  people: [
    { name: "Test Worker", role: "Helper", area: "rebarFab", group: "Day Shift", hourlyRate: 20, drugTestingId: "test", certs: ["Example"] },
    { name: "Test Lead", role: "Foreman", area: "rebarInstall", group: "Test Lead Crew" },
    { name: "Test Shop Lead", role: "Foreman", area: "skids", group: "Night Shift" },
    { name: "Test Solar Worker", role: "Machine Operator", area: "solarPiles", group: "Night Shift" }
  ],
  workerPositions: [{ area: "rebarInstall", name: "Installer" }, { area: "rebarFab", name: "Old Position", archived: true }],
  sheets: { history: { area: "rebarFab", status: "Approved", rows: [{ employee: "Test Worker", hours: 8 }] } },
  drugTestingRoster: [{ id: "test", name: "Test Worker", department: "Rebar Fabrication", shift: "Day", active: false }],
  safetyForms: [{ id: "synthetic-case" }]
};
const original = { name: "Test Worker", area: "rebarFab" };
const change = (changes, reason) => ({ original, changes, reason });

test("roster permissions use trusted role and company and return a minimal company directory", () => {
  for (const ctx of [payroll, owner, { ...payroll, company: "OTHER" }]) assert.ok(canUseRoster(ctx));
  for (const role of ["Admin", "Safety", "Management", "Foreman", "Quality"]) {
    const ctx = { ...payroll, role };
    assert.equal(readRoster(data,ctx), null);
    assert.equal(editRoster(data,ctx,change({name:"Changed"})).status,403);
  }
  assert.equal(canUseRoster(owner, "OTHER"), false);
  assert.equal(canUseRoster({ ...owner, company:"OTHER" }), false);
  assert.equal(canUseRoster(payroll, "OTHER"), false);
  const roster = readRoster(data, payroll);
  assert.equal(roster.people.length, 4);
  assert.deepEqual(roster.people[0], { ...original, position:"Helper", group:"Day Shift" });
  assert.deepEqual(roster.departments.find(d => d.id === "rebarInstall").groups, ["Test Lead Crew"]);
  assert.equal(roster.departments.find(d => d.id === "rebarFab").positions.includes("Old Position"), false);
});

test("transfer validates the destination, requires a reason, and preserves history and private fields", () => {
  const transfer = { area:"rebarInstall", group:"Test Lead Crew", position:"Installer", name:"Test Worker Corrected" };
  assert.equal(editRoster(data,payroll,change(transfer)).status,400);
  assert.equal(editRoster(data,payroll,change({ ...transfer, group:"Test Shop Lead Crew" },"Transfer")).status,400);
  assert.equal(editRoster(data,payroll,change({ position:"Foreman" })).status,400);
  assert.equal(editRoster(data,payroll,{ original:{ name:"Test Lead", area:"rebarInstall" }, changes:{ name:"Different Login Name" } }).status,400);
  assert.equal(editRoster(data,payroll,change({ hourlyRate:99 })).status,400);
  assert.equal(editRoster(data,payroll,change({ name:"test lead" })).status,400);
  const now = new Date("2026-12-28T12:00:00Z");
  const result = editRoster(data,payroll,change(transfer,"Crew transfer"),now).data;
  const person = result.people[0];
  assert.equal(person.area,"rebarInstall");
  assert.equal(person.group,"Test Lead Crew");
  assert.equal(person.hourlyRate,20);
  assert.deepEqual(person.certs,["Example"]);
  assert.equal(result.sheets.history.area,"rebarFab");
  assert.equal(result.sheets.history.rows[0].employee,person.name);
  assert.deepEqual(result.safetyForms,data.safetyForms);
  assert.equal(result.drugTestingRoster[0].active,false);
  const [event] = result.employeeRosterAudit;
  assert.equal(event.employeeId,person.rosterId);
  assert.equal(event.actorId,payroll.uid);
  assert.equal(event.at,now.toISOString());
  assert.equal(event.reason,"Crew transfer");
  assert.deepEqual(event.changes.area,{ from:"rebarFab", to:"rebarInstall" });
  assert.equal(editRoster(result,payroll,change({ name:"Stale edit" })).status,409);
  const second = editRoster(result,owner,{ original:{ id:person.rosterId, name:person.name, area:person.area },
    changes:{ position:"Ironworker" } }).data;
  assert.equal(second.people[0].rosterId,person.rosterId);
  const snapshot = mergeWorkspace(second,{ people:second.people.map(p=>({...p,rosterId:"forged"})), employeeRosterAudit:[] },owner);
  assert.equal(snapshot.people[0].rosterId,person.rosterId);
  assert.deepEqual(snapshot.employeeRosterAudit,second.employeeRosterAudit);
});

test("Payroll and Platform Owner can assign supervisory titles with an audit reason and no login changes", () => {
  const sample = { ...data, companyMembers:[{ uid:"account", role:"Payroll" }],
    workerPositions:[...data.workerPositions,{ area:"rebarInstall",name:"General Foreman" },{ area:"rebarInstall",name:"Team Lead" }],
    people:[...data.people,{ name:"Test Installer",area:"rebarInstall",role:"Ironworker",group:"Test Lead Crew" }] };
  const install = ctx => readRoster(sample,ctx).departments.find(d=>d.id==="rebarInstall").positions;
  for (const ctx of [payroll,owner]) for (const title of ["Foreman","General Foreman","Team Lead"]) {
    assert(install(ctx).includes(title));
    const request = { original:{ name:"Test Installer",area:"rebarInstall" }, changes:{ position:title } };
    assert.equal(editRoster(sample,ctx,request).status,400);
    const valid = { ...request, reason:"Personnel assignment" };
    const verified = editRoster(sample,ctx,valid);
    if (title === "Foreman") assert.deepEqual(verified.verifyForeman,{ area:"rebarInstall",names:["Test Installer","Test Installer"] });
    const applied = editRoster(sample,ctx,valid,new Date(),false).data;
    assert.equal(applied.people.at(-1).role,title);
    assert.deepEqual(applied.companyMembers,sample.companyMembers);
    assert.deepEqual(applied.profileLogins,sample.profileLogins);
    assert.equal(applied.employeeRosterAudit.at(-1).actorId,ctx.uid);
  }
  const request={ original:{name:"Test Installer",area:"rebarInstall"}, changes:{position:"Foreman"},reason:"Assign crew lead" };
  const result=editRoster(sample,payroll,request,new Date(),false).data;
  assert.equal(result.people.at(-1).group,"Test Installer Crew");
  assert.equal(result.people.at(-1).role,"Foreman");
  assert.deepEqual(result.companyMembers,sample.companyMembers);
  assert.deepEqual(result.profileLogins,sample.profileLogins);
  assert.equal(result.employeeRosterAudit.at(-1).reason,"Assign crew lead");
  assert.equal(editRoster(sample,owner,{ original:{name:"Test Lead",area:"rebarInstall"},
    changes:{position:"Ironworker",group:""},reason:"Remove crew lead" },new Date(),false).status,400);
  const scope=editRoster(sample,payroll,request).verifyForeman;
  const metadata={role:"Foreman",company_code:"VALOR",area:"rebarInstall",employee_name:"Old Name"};
  const linked={...sample,profileLogins:[{area:"rebarInstall",original:"Old Name",current:"Test Installer"}]};
  assert(matchesForemanLogin(linked,"VALOR",scope,{app_metadata:metadata}));
  assert(!matchesForemanLogin(linked,"VALOR",scope,{app_metadata:{...metadata,company_code:"OTHER"}}));
  assert(!matchesForemanLogin(linked,"VALOR",scope,{app_metadata:{...metadata,role:"Payroll"}}));
  assert.equal(editRoster(linked,payroll,request,new Date(),true).status,409);
  assert.deepEqual(project(result,{...payroll,role:"Payroll",employeeName:"Test Installer"}).safetyForms,[]);
});

test("additional departments are scoped, audited and independent of pay and shift",()=>{
 const original=readRoster(data,owner).people[0];
 const edit={original,changes:{additionalAreas:["solarPiles","rebarInstall"]},reason:"Site coverage"};
 const next=editRoster(data,owner,edit).data;
 assert.deepEqual(readRoster(next,payroll).people[0].additionalAreas,edit.changes.additionalAreas);
 assert.equal(next.people[0].area,"rebarFab");
 assert.equal(next.people[0].group,"Day Shift");
 assert.equal(next.people[0].hourlyRate,20);
 assert.deepEqual(next.employeeRosterAudit.at(-1).changes.additionalAreas.from,[]);
 for(const extra of [["skids","skids"],["rebarFab"],["unknown"],"solarPiles",null])
   assert.equal(editRoster(data,owner,{...edit,changes:{additionalAreas:extra}}).status,400);
 assert.equal(editRoster(data,owner,{...edit,reason:""}).status,400);
 assert.equal(editRoster(data,{...payroll,role:"Management"},edit).status,403);
 const proposed=next.people.map(p=>({...p,additionalAreas:["skids"]}));
 assert.deepEqual(mergeWorkspace(next,{people:proposed},owner).people[0].additionalAreas,edit.changes.additionalAreas);
});

test("Only the owner can consolidate compatible linked duplicates then promote",()=>{
  const first={name:"Synthetic Installer",role:"Rodbuster",area:"rebarInstall",group:"Crew A",drugTestingId:"link",certs:["A"],drugTestingExcluded:false};
  const second={...first,role:"Ironworker",group:"Crew B"};
  delete second.drugTestingExcluded;
  const source={people:[first,second],trainingResults:[{name:first.name,signature:"unchanged"}]};
  const edit={action:"mergeDuplicate",keepSlot:1,dropSlot:0,name:first.name,area:first.area};
  assert.equal(readRoster(source,owner).people[1].otherSlot,0);
  for(const ctx of [payroll,{...owner,platformOwner:false},{...owner,company:"OTHER"}]){
    assert(!editRoster(source,ctx,edit).data);
    assert.equal(readRoster(source,ctx)?.people[0].slot,undefined);
  }
  for(const changed of [{drugTestingId:"other"},{certs:[]},{role:"Foreman"},{rosterId:"existing"},{hourlyRate:10},{area:"skids"}])
    assert(!editRoster({people:[first,{...second,...changed}]},owner,edit).data);
  assert(!editRoster(source,owner,{...edit,dropSlot:1}).data);
  const merged=editRoster(source,owner,edit).data;
  assert.equal(merged.people.length,1);
  assert.equal(merged.people[0].group,"Crew B");
  assert.equal(merged.employeeRosterAudit[0].mergedFrom.group,"Crew A");
  const original=readRoster(merged,owner).people[0];
  assert(original.id);
  const promoted=editRoster(merged,owner,{original,changes:{position:"Foreman"},reason:"promoted"},new Date(),false).data;
  assert.equal(promoted.people[0].group,first.name+" Crew");
  assert.deepEqual(promoted.trainingResults,source.trainingResults);
  assert.equal(source.people.length,2);
});
