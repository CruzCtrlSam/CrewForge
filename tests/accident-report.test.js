const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

test("accident printing uses compact rows and preserves narrative text", () => {
  let html = "";
  const record = { date: "2026-12-08", location: "Shop", notes: "", files: [],
    accident: { employee: "Worker", whatHappened: "First line\nSecond <line>", witnesses: "None" } };
  const context = vm.createContext({
    record, URL,
    window: { location: { href: "https://crewforgeapp.com/" }, open: () => ({
      document: { write(value) { html = value; }, close() {} }
    }) },
    currentCompanyPrintBrand: () => ({ name: "Valor Steel", logo: "./assets/valor-steel-logo.png" }),
    accidentYesNoFields: [["called", "911 called", "Se llamo al 911"]],
    escapeHtml: (value) => String(value).replace(/</g, "&lt;").replace(/>/g, "&gt;")
  });
  vm.runInContext(section("function printAccidentReport", "function findJobDocument") + "\nprintAccidentReport(record)", context);
  assert.match(html, /@page\s*\{ size: letter portrait/);
  assert.match(html, /First line\nSecond &lt;line&gt;/);
  assert.match(html, /911 called/);
  assert.match(html, /valor-steel-logo\.png/);
  assert.doesNotMatch(html, /<dt>Notes|<h2>Attachments|min-height/);
});

test("both hand diagrams offer individual fingers and nail areas", () => {
  const data = vm.runInNewContext(section("const accidentBodyPartCatalog", "const qcMachineTypes") +
    "\n({ views: accidentBodyDiagramViews, labels: accidentBodyPartCatalog })");
  for (const side of ["left", "right"]) {
    const keys = data.views.find((view) => view.id === side + "-hand").regions.map(([id]) => id);
    assert.equal(new Set(keys).size, 13);
    for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
      assert.ok(keys.includes(side + digit));
      assert.ok(keys.includes(side + digit + "Tip"));
      assert.match(data.labels[side + digit + "Tip"][0], /nail area/);
    }
  }
});

test("editing a submitted report preserves its status, identity, and existing evidence", async () => {
  const original = { id: "existing", type: "Accident Report", area: "skids", status: "Submitted",
    createdBy: "Reporter", files: [{ id: "evidence" }] };
  const state = { selectedRole: "Safety", selectedArea: "skids", companyCode: "VALOR",
    auth: { uid: "editor" }, safetyForms: [original] };
  const fields = { safetyLocation: { value: "Shop" }, safetyTypeSelect: { value: "Accident Report" }, safetyNotes: { value: "Corrected" } };
  const context = vm.createContext({
    state, $: (id) => fields[id], showToast() {}, saveState() {}, render() {}, logActivity() {},
    dateInputValue: () => "2026-12-08", timestamp: () => "Now", actorName: () => "Editor",
    collectAccidentReportData: () => ({ employee: "Worker", status: "Submitted", injuryTypes: ["Cut/laceration"], bodyPartSelections: ["rightIndexTip"] }),
    filesToStoredAttachments: async () => [], setLastEdited(record) { record.lastEditedBy = "Editor"; }
  });
  vm.runInContext(section("let accidentReportEdit", "function renderSafetyForms") +
    section("async function addSafetyFormRecord", "function useSafetyGpsLocation") +
    '\naccidentReportEdit = { id: "existing", company: "VALOR", user: "editor" };', context);
  await context.addSafetyFormRecord();
  assert.equal(state.safetyForms.length, 1);
  const report = state.safetyForms[0];
  assert.equal(report.id, original.id);
  assert.equal(report.status, "Submitted");
  assert.equal(report.createdBy, "Reporter");
  assert.equal(report.lastEditedBy, "Editor");
  assert.equal(report.files[0].id, "evidence");
  assert.equal(report.accident.bodyPartSelections[0], "rightIndexTip");
});
