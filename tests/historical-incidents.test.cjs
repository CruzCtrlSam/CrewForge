const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const feature = source.slice(source.indexOf("const safetyRecordabilityOptions"), source.indexOf("function isSafetyCase"));

test("historical cases default to reviewed independently of recordability", () => {
  const start = source.indexOf("function safetyCaseStatus(");
  const status = vm.runInNewContext(source.slice(start, source.indexOf("\n}", start) + 2) + "\nsafetyCaseStatus");
  assert.equal(status({ historicalSource: "original.docx", recordability: "review" }), "Reviewed");
  assert.equal(status({ historicalSource: "original.docx", caseReview: { status: "Investigating" } }), "Investigating");
  assert.equal(status({}), "Open");
});

test("historical import validates the entire batch and skips matching cases", () => {
  const state = { auth: { role: "Safety" }, companyCode: "VALOR", safetyForms: [] };
  let saves = 0;
  const context = vm.createContext({
    state, crypto: { randomUUID: () => "test" }, areas: { rebarFab: { label: "Rebar Fabrication" } },
    actorName: () => "Reviewer", timestamp: () => "Now", logActivity() {}, saveState() { saves++; }, render() {}
  });
  vm.runInContext(feature, context);
  const row = { area: "rebarFab", date: "2026-03-23", employee: "Example Worker", location: "Shop", whatHappened: "Example incident.", source: "example.docx" };
  assert.throws(() => context.importHistoricalIncidents([row, { ...row, date: "2026-02-31" }]), /Each incident/);
  assert.equal(state.safetyForms.length, 0);
  assert.equal(context.importHistoricalIncidents([row]).added, 1);
  assert.equal(context.safetyRecordability(state.safetyForms[0]), "review");
  state.safetyForms[0].recordability = "recordable";
  assert.equal(context.importHistoricalIncidents([{ ...row, employee: " EXAMPLE  WORKER ", source: "copy.pdf" }]).skipped, 1);
  assert.equal(state.safetyForms[0].recordability, "recordable");
  state.auth = { role: "Admin" };
  assert.throws(() => context.importHistoricalIncidents([row]), /Invalid incident import/);
  state.auth.platformOwner = true;
  assert.equal(context.importHistoricalIncidents([row]).skipped, 1);
  assert.equal(saves, 1);
});
