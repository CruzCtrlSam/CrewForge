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
  assert.equal(state.people[1].skipTrialPayRate, true);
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
