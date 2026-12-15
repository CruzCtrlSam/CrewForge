const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));

function setup({ allowed = true, confirmed = true, saveFails = false } = {}) {
  const events = [];
  const state = {
    trainingCourses: [{ id: "course" }],
    trainingResults: [{ id: "test", employeeName: "Example", courseTitle: "Rigging", accredited: true }, { id: "keep" }],
    deletedTrainingResultIds: [],
    activityLog: []
  };
  const context = vm.createContext({
    state, canAccreditTraining: () => allowed, console: { warn() {} },
    confirm: (prompt) => { events.push(prompt); return confirmed; },
    logActivity: (action, detail) => state.activityLog.push({ action, ...detail }),
    saveState: () => { if (saveFails) throw new Error("Storage quota"); },
    render() {}, showToast() {}
  });
  vm.runInContext(section("function applyTrainingResultDeletions", "function remoteNeedsIraRosterMigration") +
    section("function deleteTrainingResult", "function accreditTrainingResult"), context);
  return { context, state, events };
}

test("deletes only the selected result, records the action, and filters stale results", () => {
  const { context, state, events } = setup();
  context.deleteTrainingResult("test");
  assert.match(events[0], /Example \/ Rigging/);
  assert.match(events[0], /badge/);
  assert.deepEqual(state.trainingResults.map(({ id }) => id), ["keep"]);
  assert.equal(state.trainingCourses.length, 1);
  assert.equal(state.activityLog[0].recordId, "test");
  const stale = { trainingResults: [{ id: "test" }, { id: "fresh" }] };
  context.applyTrainingResultDeletions(stale, state.deletedTrainingResultIds);
  assert.deepEqual(stale.trainingResults.map(({ id }) => id), ["fresh"]);
});

test("permission denial, cancellation, and a failed save all preserve the record", () => {
  for (const settings of [{ allowed: false }, { confirmed: false }, { saveFails: true }]) {
    const { context, state, events } = setup(settings);
    context.deleteTrainingResult("test");
    assert.equal(events.length, settings.allowed === false ? 0 : 1);
    assert.equal(state.trainingResults.length, 2);
    assert.equal(state.deletedTrainingResultIds.length, 0);
    assert.equal(state.activityLog.length, 0);
  }
});
