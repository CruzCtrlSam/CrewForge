import test from "node:test";
import assert from "node:assert/strict";
import {editProfile,resolveProfileLogin} from "../supabase/functions/workspace-access/profile.mjs";
import {mergeWorkspace,project} from "../supabase/functions/workspace-access/policy.mjs";
const area="rebarInstall", ctx={uid:"actor",role:"Management",area};
const lead={name:"Sample",role:"Foreman",area,group:"Sample Crew",hourlyRate:23};
const edit={original:"Sample",name:"Corrected",role:"Foreman",area,group:""};
const data={people:[lead,{name:"Helper",area,role:"Ironworker",group:"Sample Crew"},{name:"Other",role:"Foreman",area,group:"Other Crew"}],
 sheets:{"rebarInstall:w:Sample":{area,week:"w",foreman:"Sample",rows:[{employee:"Sample",hours:8}]}},production:[{area,foreman:"Sample"}],
 trainingResults:[{employeeName:"Sample",signature:"signed"}]};
test("Admin and Management rename a foreman without losing crew, login, hours, pay or original signatures",()=>{
 for(const role of ["Admin","Management"]){
  const updated=editProfile(data,{...edit,hourlyRate:99},{...ctx,role});
  assert.equal(updated.people[0].hourlyRate,23);
  assert.equal(updated.people[1].group,"Corrected Crew");
  assert.equal(updated.sheets["rebarInstall:w:Corrected"].rows[0].hours,8);
  assert.equal(updated.production[0].foreman,"Corrected");
  assert.deepEqual(updated.trainingResults,data.trainingResults);
  const f=resolveProfileLogin(updated,{...ctx,role:"Foreman",employeeName:"Sample"});
  assert.deepEqual(project(updated,f).people.map(p=>p.name),["Corrected","Helper"]);
 }
});
test("No unauthorized profile edits, duplicates or invalid crews",()=>{
 for(const role of ["Foreman","Safety","Quality","Payroll"])assert.throws(()=>editProfile(data,edit,{...ctx,role}));
 for(const patch of [{area:"other"},{name:"Other"},{role:"Admin"},{role:"Ironworker",group:"Fake Crew"}])
   assert.throws(()=>editProfile(data,{...edit,...patch},ctx));
 const next=editProfile(data,{...edit,role:"Ironworker",group:"Other Crew"},ctx);
 assert.equal(next.people[1].group,"");
 assert.equal(next.people[0].group,"Other Crew");
 assert.equal(lead.name,"Sample");
});
test("Management checkboxes persist without changing badges or installation pay",()=>{
 const updated=mergeWorkspace(data,{people:[{...lead,certs:["Rigging"],machines:["Bender"],manualBadges:["bad"],hourlyRate:100}]},ctx);
 assert.deepEqual(updated.people[0],{...lead,certs:["Rigging"],machines:["Bender"]});
});
test("shift changes survive linked directory sync and preserve Safety contact lookup",()=>{
 const input={people:[{name:"Tech",area:"skids",role:"Helper",drugTestingId:"link",group:"Day Shift"}],drugTestingRoster:[{id:"link",name:"Tech",shift:"Day"}]};
 const updated=editProfile(input,{original:"Tech",area:"skids",name:"Worker",role:"Machine Operator",group:"Night Shift"},ctx);
 assert.equal(updated.people[0].profileContactName,"Tech");
 assert.deepEqual(updated.drugTestingRoster,[{id:"link",name:"Worker",shift:"Night"}]);
});
