const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

test("shops and installation share incident navigation, while foremen retain progress-only access", () => {
  const state = { activeTab: "safetyCases" };
  const context = vm.createContext({ state, hasWindFarmJobsForArea: () => true, canUseQualityControl: () => true, isFullWorkspaceRole: () => ["Admin", "Management"].includes(state.selectedRole), isShopForeman: () => ["rebarFab", "solarPiles", "skids"].includes(state.auth?.area) });
  vm.runInContext(section("function canUseTimesheets", "function canEditSheet"), context);
  vm.runInContext(section("function renderFieldAudits()", "function renderFieldAuditWorkspace()"), context);
  context.renderFieldAuditWorkspace = () => "Field audit form";
  context.renderShopInspectionWorkspace = () => "Shop inspection form";
  for (const department of ["rebarFab", "solarPiles", "skids", "rebarInstall"]) {
    state.selectedArea = department;
    state.selectedRole = "Admin";
    let tabs = context.availableTabs();
    assert.ok(tabs.some(([id]) => id === "timesheet"));
    assert.ok(tabs.some(([id]) => id === "safetyCases"));
    assert.ok(tabs.some(([id]) => id === "inspectionLog"));
    const installation = department === "rebarInstall";
    assert.equal(tabs.find(([id]) => id === "audits")[1], installation ? "Field Audits" : "Shop Inspections");
    assert.match(context.renderFieldAudits(), installation ? /Field audit form/ : /Shop inspection form/);
    assert.match(context.renderWorkspaceNavigation(tabs), /data-tab="safetyCases"[^>]*aria-current="page"/);
    state.selectedRole = "Safety";
    tabs = context.availableTabs();
    assert.ok(tabs.some(([id]) => id === "safetyCases"));
    assert.ok(tabs.some(([id]) => id === "inspectionLog"));
    assert.ok(!tabs.some(([id]) => id === "timesheet"));
    state.selectedRole = "Foreman";
    state.auth = { area: department };
    assert.equal(JSON.stringify(context.availableTabs().map(([id]) => id)), department === "rebarInstall"
      ? '["foundationProgress","workerSafetyInbox","toolboxTalks","inspectionLog","timesheet","setup"]'
      : '["workerSafetyInbox","toolboxTalks","inspectionLog","timesheet","setup"]');
    state.auth = undefined;
    state.selectedRole = "Quality";
    assert.ok(!context.availableTabs().some(([id]) => id === "inspectionLog"));
  }
});

test("shop timesheets retain the legacy shift and keep the other shift separate", () => {
  const day = { group: "Day Shift", status: "Submitted", weekStart: "2026-12-07", rows: [{ employee: "Day Worker", mon: 8 }] };
  const state = { selectedArea: "skids", activeTab: "timesheet", sheets: { legacy: day } };
  const context = vm.createContext({ state, area: () => ({ mode: "shift" }), sheetKey: () => "legacy",
    ensureAreaForeman() {}, groupOptions: () => ["Day Shift", "Night Shift"], foremenForArea: () => [],
    seedSheet: () => ({ status: "Draft", weekStart: "2026-12-07", rows: [] }),
    peopleForArea: () => [{ name: "Night Worker", group: "Night Shift" }],
    blankRow: (person) => ({ employee: person.name, mon: 0 }), syncSheetCrewRows: () => false, rowHasEnteredData: (row) => Boolean(row.mon) });
  vm.runInContext(section("function shopTimesheetKey", "function blankRow") + section("function currentSheet", "function rowHours"), context);
  assert.equal(context.currentSheet(), day);
  state.selectedTimesheetShift = "Night Shift";
  const night = context.currentSheet();
  assert.equal(night.group, "Night Shift");
  assert.equal(night.rows[0].employee, "Night Worker");
  night.rows[0].mon = 10;
  state.selectedTimesheetShift = "Day Shift";
  assert.equal(context.currentSheet().rows[0].mon, 8);
  state.selectedTimesheetShift = "Night Shift";
  assert.equal(context.currentSheet().rows[0].mon, 10);
});

test("the incident list reuses accident records and excludes other forms and areas", () => {
  const state = { selectedRole: "Safety", selectedArea: "rebarFab", safetyForms: [
    { id: "existing", area: "rebarFab", type: "Accident Report" },
    { id: "near", area: "rebarFab", type: "Near Miss" },
    { id: "permit", area: "rebarFab", type: "JHA" },
    { id: "other", area: "skids", type: "Accident Report" }
  ] };
  const context = vm.createContext({ state });
  vm.runInContext(section("function canManageSafetyCases", "const workspaceNavGroups") +
    section("const safetyCaseTypes", "function renderSafetyCases"), context);
  assert.deepEqual(context.safetyCasesForArea().map(({ id }) => id), ["existing", "near"]);
  assert.equal(context.safetyCaseStatus(state.safetyForms[0]), "Open");
  assert.equal(context.safetyCaseActionOverdue({ dueDate: "2026-12-08" }, "2026-12-09"), true);
  assert.equal(context.safetyCaseActionOverdue({ dueDate: "2026-12-08", completedAt: "done" }, "2026-12-09"), false);
  state.selectedRole = "Foreman";
  assert.equal(context.safetyCasesForArea().length, 0);
});

test("timesheets omit the job and crew fields but still distinguish shop shifts", () => {
  const sheet = { weekStart: "2026-12-07", week: "2026-12-11", foreman: "Foreman", group: "Day Shift", status: "Draft", rows: [] };
  let mode = "crew";
  const context = vm.createContext({
    state: {}, currentSheet: () => sheet, area: () => ({ mode }), canEditSheet: () => true,
    isFieldEntryMode: () => false, canManagePayrollAdjustments: () => false,
    foremenForArea: () => [], peopleForArea: () => [], roleOptionsForArea: () => ["Helper"],
    groupOptions: () => ["Day Shift", "Night Shift"], reportHeader: () => "", overlapNotice: () => "",
    setOptions: () => "", escapeHtml: String, t: (english) => english, totalHours: () => 0,
    number: String, canUseTimesheets: () => true
  });
  vm.runInContext(section("function renderTimesheet()", "function renderForemanTimeCards") +
    section("function renderWorkerAdder", "function renderTimesheetRow"), context);
  const installation = context.renderTimesheet();
  assert.match(installation, /id="sheetForeman"/);
  assert.doesNotMatch(installation, /id="(?:sheetJob|sheetGroup|manualGroup)"|Cuadrilla/);
  mode = "shift";
  const shop = context.renderTimesheet();
  assert.match(shop, /id="sheetGroup"/);
  assert.doesNotMatch(shop, /id="sheetJob"|Cuadrilla/);
});

test("Valor dashboard aggregates across shops but excludes installation and other years", () => {
  const context = vm.createContext({});
  vm.runInContext(section("const safetyCaseTypes", "function renderValorSafetyDashboard"), context);
  const departments = { rebarFab: { mode: "shift" }, solarPiles: { mode: "shift" },
    skids: { mode: "shift" }, rebarInstall: { mode: "crew" }, customShop: { mode: "shift" } };
  const records = Object.keys(departments).map((area) => ({ area, date: "2026-12-09", type: "Accident Report" }));
  records.push({ area: "skids", date: "2025-12-09", type: "Accident Report" },
    { area: "skids", date: "2026-12-09", type: "JHA" });
  assert.deepEqual(context.valorSafetyDashboardCases(records, departments, "2026").map(({ area }) => area),
    ["rebarFab", "solarPiles", "skids", "customShop"]);
});
