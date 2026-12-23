import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../script.js",import.meta.url),"utf8");
const body=source.slice(source.indexOf("function availableTabs()"),source.indexOf("function canEditSheet("));
function tabs(role,area){
  const context={state:{selectedRole:role,selectedArea:area,auth:{role,area}},shopInspectionAreas:["rebarFab","solarPiles","skids"],hasWindFarmJobsForArea:()=>area==="rebarInstall",isShopForeman:()=>role==="Foreman"&&area!=="rebarInstall",canManageSafetyCases:()=>["Safety","Admin","Management"].includes(role),isFullWorkspaceRole:()=>["Admin","Management"].includes(role),canUseTimesheets:()=>["Admin","Payroll"].includes(role),canUseQualityControl:()=>["Admin","Management","Quality"].includes(role)};
  return Array.from(vm.runInNewContext(body+"\navailableTabs().map(([id])=>id)",context));
}
test("Safety sees only the safety pillar",()=>{const ids=tabs("Safety","rebarInstall");assert.ok(ids.includes("training"));assert.ok(!ids.includes("timesheet"));assert.ok(!ids.includes("setup"));assert.ok(!ids.includes("foundationProgress"));assert.ok(!ids.includes("documents"));});
test("Shop foreman receives only inbox, inspections, timesheets and people",()=>assert.deepEqual(tabs("Foreman","rebarFab"),["workerSafetyInbox","inspectionLog","timesheet","setup"]));
test("Field foreman retains foundation progress and timesheets",()=>{const ids=tabs("Foreman","rebarInstall");assert.ok(ids.includes("foundationProgress"));assert.ok(ids.includes("timesheet"));assert.ok(ids.includes("setup"));assert.ok(!ids.includes("training"));});
test("Production manager has all three pillars",()=>{const ids=tabs("Management","rebarInstall");for(const id of ["training","workerSafetyInbox","inspectionLog","timesheet","jobs","documents","setup","foundationProgress"])assert.ok(ids.includes(id),id);});

test("shared header week controls appear only in Production for authorized roles", () => {
  const state = { selectedRole: "Admin", selectedWeek: "2026-12-25" };
  const header = source.slice(source.indexOf("function renderWorkspaceWeekControls"), source.indexOf("function renderShell()"));
  const render = vm.runInNewContext(header + "\nrenderWorkspaceWeekControls", {
    state, selectedWeekStart: () => "2026-12-21",
    dateShiftControls: (_target, previous, next) => previous + " / " + next
  });
  for (const pillar of ["safety", "labor", ""]) {
    state.selectedPillar = pillar;
    assert.equal(render(), "");
  }
  state.selectedPillar = "production";
  for (const label of ["Week starting", "Week ending", "Back one week", "Forward one week"]) {
    assert.ok(render().includes(label));
  }
  state.selectedRole = "Foreman";
  assert.equal(render(), "");
});
test("Job Documents only appears for existing Installation packet roles", () => {
  for (const role of ["Admin","Management","Quality"]) {
    assert.ok(tabs(role,"rebarInstall").includes("documents"));
    for (const area of ["rebarFab","skids","solarPiles"]) {
      assert.ok(!tabs(role,area).includes("documents"));
    }
  }
  assert.ok(tabs("Safety","rebarFab").includes("safety"));
});
