const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

test("bulk worker entry preserves existing records and links new workers to drug testing", () => {
  const existing = { name: "Existing Worker", area: "skids", role: "Welder", hourlyRate: 25 };
  const state = { selectedRole: "Admin", selectedArea: "rebarFab", people: [existing], drugTestingRoster: [] };
  const inputs = {
    bulkPeopleNames: { value: "  New Worker \r\n new worker\n\nExisting Worker\nMaria O'Neil" },
    bulkPeopleShift: { value: "Night Shift" }
  };
  let saves = 0;
  const context = vm.createContext({
    state, area: () => ({ mode: state.selectedArea === "rebarInstall" ? "crew" : "shift", label: "Test" }),
    groupOptions: () => ["Day Shift", "Night Shift"],
    drugDepartmentForArea: (id) => id === "rebarInstall" ? "Rebar Installation" : "Rebar Fabrication",
    drugTestingShifts: ["Day", "Night"], $: (id) => inputs[id],
    logActivity() {}, render() {}, showToast() {}, saveState() { saves++; }
  });
  vm.runInContext(section("function sameName", "function area()") +
    section("function canManagePeopleSetup", "function canEditPayRates") +
    section("function drugShiftForPerson", "function removePersonFromDrugTesting") +
    section("function addPeopleInBulk", "function savePerson"), context);
  const submit = () => context.addPeopleInBulk({ preventDefault() {} });
  submit();
  assert.deepEqual(state.people.map(({ name }) => name), ["Existing Worker", "New Worker", "Maria O'Neil"]);
  assert.equal(existing.hourlyRate, 25);
  assert.equal(existing.area, "skids");
  assert.equal(state.people[1].role, "Unassigned");
  assert.equal(state.people[1].hourlyRate, 0);
  assert.equal(Object.hasOwn(state.people[1], "skipTrialPayRate"), false);
  assert.equal(state.drugTestingRoster[0].shift, "Night");
  assert.equal(state.drugTestingRoster[0].department, "Rebar Fabrication");
  state.selectedRole = "Safety";
  inputs.bulkPeopleNames.value = "Crew Worker";
  submit();
  assert.equal(state.people.length, 3);
  state.selectedRole = "Admin";
  state.selectedArea = "rebarInstall";
  submit();
  assert.equal(state.people[3].group, "");
  assert.equal(state.drugTestingRoster[2].department, "Rebar Installation");
  assert.equal(saves, 2);
});

test("Safety Onboarding uses the employee profile certification checklist", () => {
  const person = { name: "Worker", certs: [] };
  let editsAllowed = false;
  const context = vm.createContext({
    selectedEmployeeProfile: () => person, canEditEmployeeProfiles: () => editsAllowed,
    logActivity() {}, saveState() {}, showToast() {}
  });
  const options = app.match(/^const employeeCertOptions = .*;$/m)[0];
  vm.runInContext(options + section("function updateEmployeeProfileList", "function awardManualEmployeeBadge"), context);
  assert.equal(vm.runInContext('employeeCertOptions.includes("Safety Onboarding")', context), true);
  context.updateEmployeeProfileList("certs", "Safety Onboarding", true);
  assert.equal(person.certs.length, 0);
  editsAllowed = true;
  context.updateEmployeeProfileList("certs", "Safety Onboarding", true);
  assert.equal(person.certs[0], "Safety Onboarding");
  context.updateEmployeeProfileList("certs", "Safety Onboarding", false);
  assert.equal(person.certs.length, 0);
});

test("installation keeps a removed member in the directory, not the crew view", () => {
  const foreman = { name: "Foreman A", role: "Foreman", area: "rebarInstall", group: "Foreman A Crew" };
  const member = { name: "Assigned Worker", role: "Ironworker", area: "rebarInstall", group: foreman.group };
  const other = { name: "Other Worker", role: "Ironworker", area: "rebarInstall", group: "Foreman B Crew" };
  const state = { selectedArea: "rebarInstall", people: [foreman, member, other] };
  const context = vm.createContext({
    state, t: (en) => en, escapeHtml: String, setOptions: () => "",
    roleOptionsForArea: () => ["Foreman", "Ironworker"], peopleForArea: () => state.people,
    foremenForArea: () => [foreman], crewNameForForeman: (name) => name + " Crew",
    setupForemanName: () => foreman.name, personForCurrentArea: (name) => state.people.find((p) => p.name === name),
    renderBulkPeopleForm: () => "", renderForemanCrewAdminTool: () => "", renderForemanRenameTool: () => "",
    canManagePeopleSetup: () => true, confirm: () => true,
    syncSheetsForCrew() {}, logActivity() {}, saveState() {}, showToast() {}, render() {}
  });
  vm.runInContext(section('let installationPeopleView', 'function renderShiftSetup') +
    section('function removeCrewPerson', 'function updatePersonField'), context);
  assert.match(context.renderInstallationCrews(true, false), /data-remove-crew-person="Assigned Worker"/);
  assert.doesNotMatch(context.renderInstallationCrews(true, false), /data-person-directory-row data-search-name="other worker"/);
  context.removeCrewPerson(member.name);
  assert.equal(member.group, "");
  assert.equal(member.role, "Ironworker");
  assert.doesNotMatch(context.renderInstallationCrews(true, false), /data-person-directory-row data-search-name="assigned worker"/);
  const directory = context.renderCrewSetup(true, false);
  assert.match(directory, /id="installationPeopleSearch"/);
  assert.match(directory, /data-remove-person="Assigned Worker"/);
  assert.match(directory, /data-remove-person="Other Worker"/);
  assert.doesNotMatch(directory, /data-remove-crew-person/);
});

test("crew changes only reconcile draft timesheets", () => {
  const draft = { area: "rebarInstall", group: "Crew A", status: "Draft" };
  const submitted = { ...draft, status: "Submitted" };
  const approved = { ...draft, status: "Approved" };
  const another = { ...draft, group: "Crew B" };
  const calls = [];
  const context = vm.createContext({
    state: { sheets: { draft, submitted, approved, another } },
    syncSheetCrewRows: (sheet) => { calls.push(sheet); return true; }
  });
  vm.runInContext(section("function syncSheetsForCrew", "function seedSheet"), context);
  assert.equal(context.syncSheetsForCrew("rebarInstall", "Crew A"), true);
  assert.deepEqual(calls, [draft]);
});
