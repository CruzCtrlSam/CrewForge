const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

function renderReport(record, summaryOnly = false) {
  let html = "";
  const context = vm.createContext({
    record, summaryOnly, URL,
    window: { location: { href: "https://crewforgeapp.com/" }, open: () => ({
      document: { write(value) { html = value; }, close() {} }
    }) },
    currentCompanyPrintBrand: () => ({ name: "Valor Steel", logo: "./assets/valor-steel-logo.png" }),
    accidentYesNoFields: [["called", "911 called", "Se llamo al 911"], ["continuedWork", "Employee able to continue work", "Empleado pudo seguir trabajando"]],
    fileSize: () => "1 KB",
    escapeHtml: (value) => String(value).replace(/</g, "&lt;").replace(/>/g, "&gt;")
  });
  vm.runInContext(section("function incidentDisplayLabel", "function renderLogin") +
    section("const accidentBodyPartCatalog", "const qcMachineTypes") +
    section("function accidentBodyPartLabel", "function renderAccidentBodySelector") +
    section("function accidentSummaryFields", "function findJobDocument") +
    "\nprintAccidentReport(record, { summaryOnly })", context);
  return html;
}

test("incident printing uses compact rows and preserves narrative text", () => {
  const html = renderReport({ type: "Accident Report", date: "2026-12-08", location: "Shop", notes: "", files: [],
    accident: { employee: "Worker", whatHappened: "First line\nSecond <line>", witnesses: "None" } });
  assert.match(html, /@page\s*\{ size: letter portrait/);
  assert.match(html, /<title>Incident Report - Worker<\/title>/);
  assert.match(html, /First line\nSecond &lt;line&gt;/);
  assert.match(html, /911 called/);
  assert.match(html, /valor-steel-logo\.png/);
  assert.doesNotMatch(html, /<dt>Notes|>Attachments<|min-height/);
});

test("historical incident printouts do not use accident labels", () => {
  const html = renderReport({ type: "Accident Report", historicalSource: "original.docx", location: "Shop",
    accident: { employee: "Worker" } });
  assert.match(html, /<title>Historical Incident - Worker<\/title>/);
  assert.doesNotMatch(html, /Accident Report/);
});

test("printed summary comes first, and the standalone summary excludes investigation data", () => {
  const record = { type: "Accident Report", date: "2026-12-08", location: "Private incident location", notes: "Investigator notes",
    files: [{ name: "evidence.png", size: 1024 }],
    accident: { status: "Draft", employee: "Worker", department: "Skids", treatment: "First aid",
      yesNo: { continuedWork: "Yes" }, bodyPartSelections: ["rightIndexTip"],
      whatHappened: "Worker reported a cut.", cause: "Investigated cause", witnesses: "Witness name" } };
  const full = renderReport(record);
  const summary = renderReport(record, true);
  assert.match(summary, /Incident Management Summary/);
  for (const html of [full, summary]) {
    assert.match(html, /First aid/);
    assert.match(html, /Employee able to continue work<\/strong><br>Yes/);
    assert.match(html, /nail area/);
    assert.match(html, /Worker reported a cut/);
    assert.doesNotMatch(html, /Draft/);
  }
  assert.ok(full.indexOf("Worker reported a cut") < full.indexOf("Investigation Details"));
  assert.match(full, /accident-right-hand\.png/);
  assert.match(full, /class="injury-marker" style="left:/);
  assert.doesNotMatch(full, /accident-left-hand\.png/);
  assert.match(full, /evidence\.png/);
  assert.doesNotMatch(summary, /Investigation Details|Investigated cause|Investigator notes|Witness name|Private incident location|evidence\.png|<figure>/);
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

test("email drafts present only summary facts in paragraphs", () => {
  const record = { date: "2026-12-09", location: "Private location", notes: "Investigation notes",
    files: [{ name: "evidence.png" }],
    accident: { employee: "Worker", department: "Skids", treatment: "First aid",
      yesNo: { continuedWork: "Yes", fatality: "No" }, bodyPartSelections: ["rightIndexTip"],
      whatHappened: "First line\nSecond <line>", witnesses: "Witness name", cause: "Investigated cause" } };
  const draft = vm.runInNewContext(section("const accidentBodyPartCatalog", "const qcMachineTypes") +
    section("function accidentBodyPartLabel", "function renderAccidentBodySelector") +
    section("function accidentSummaryFields", "function openAccidentEmailDraft") +
    "\naccidentEmailDraft");
  const { subject, body } = draft(record);
  assert.equal(subject, "Incident summary | Skids | 2026-12-09");
  assert.match(body, /2026-12-09\. The report identifies the employee as Worker\. The department was recorded as Skids\./);
  assert.match(body, /treatment as First aid\. The employee was able to continue working\./);
  assert.match(body, /nail area/);
  assert.match(body, /\n\nThe report describes what happened as follows: "First line\nSecond <line>"/);
  assert.doesNotMatch(body, /Private location|Investigation notes|evidence.png|Witness name|Investigated cause|Fatality/);
  assert.match(draft({}).body, /does not say whether the employee could continue working/);
  assert.match(draft({ accident: { yesNo: { continuedWork: "No" } } }).body, /was not able to continue working/);
  assert.match(draft({ accident: { yesNo: { continuedWork: "N/A" } } }).body, /was marked not applicable/);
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
  vm.runInContext(section("function incidentDisplayLabel", "function renderLogin") +
    section("let accidentReportEdit", "function renderSafetyForms") +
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

test("legacy incident and delay values keep their selected state under the new labels", () => {
  const { setOptions, incidentDisplayLabel } = vm.runInNewContext(
    section("function setOptions", "function renderLogin") +
    "\n({ setOptions, incidentDisplayLabel })"
  );
  assert.equal(setOptions(["JHA", "Accident Report"], "Accident Report", incidentDisplayLabel),
    '<option value="JHA" >JHA</option><option value="Accident Report" selected>Incident Report</option>');
  assert.equal(setOptions(["Accident"], "Accident", incidentDisplayLabel),
    '<option value="Accident" selected>Incident</option>');
});
