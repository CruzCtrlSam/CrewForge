const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
const LZString = require("../vendor/lz-string.min.js");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
const root = "valor-ops-demo-v7";
const key = root + ":company:VALOR";

function setup(initial, quota) {
  const store = new Map(initial);
  const localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      const next = new Map(store).set(key, value);
      if ([...next].reduce((sum, [k, v]) => sum + k.length + v.length, 0) > quota) {
        throw new Error("Storage quota");
      }
      store.set(key, value);
    }
  };
  const context = vm.createContext({
    localStorage, LZString, structuredClone, defaultState: {}, upgradeState: (state) => state,
    STORAGE_KEY: root, COMPANY_STATE_PREFIX: root + ":company:"
  });
  vm.runInContext(section("function companyStateKey", "function cacheWorkspaceForAccess") +
    section("function loadState", "function upgradeState"), context);
  return { store, context };
}

test("a nearly full legacy cache becomes one compressed offline copy without dropping records", () => {
  const original = { companyCode: "VALOR", trainingCourses: [], safetyForms: [{ notes: "Example".repeat(1200) }] };
  const json = JSON.stringify(original);
  const { store, context } = setup([[root, json], [key, json]], json.length * 2 + 60);
  const updated = { ...original, trainingCourses: [{ title: "New course", files: [{ storagePath: "VALOR/test.pdf" }] }] };
  context.persistLocalState(updated);
  assert.equal(JSON.parse(store.get(root)).workspacePointer, true);
  assert.ok(store.get(key).startsWith("lz1:"));
  const reloaded = context.loadState();
  assert.equal(reloaded.safetyForms[0].notes, original.safetyForms[0].notes);
  assert.equal(reloaded.trainingCourses[0].title, "New course");
  context.persistLocalState({ companyCode: "" });
  assert.equal(context.readCompanyCache("VALOR").trainingCourses[0].title, "New course");
});

test("a failed write leaves the existing offline records intact", () => {
  const original = JSON.stringify({ companyCode: "VALOR", trainingCourses: [{ title: "Existing" }] });
  const { context, store } = setup([[root, original], [key, original]], 180);
  assert.throws(() => context.persistLocalState({
    companyCode: "VALOR", trainingCourses: Array.from({ length: 100 }, (_, i) => ({ title: `New course ${i}` }))
  }), /Storage quota/);
  assert.equal(store.get(key), original);
  assert.equal(context.loadState().trainingCourses[0].title, "Existing");
});
