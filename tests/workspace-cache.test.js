const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
const root = "valor-ops-demo-v7";

function setup(initial = []) {
  const store = new Map(initial);
  const localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
    key: (i) => [...store.keys()][i] ?? null,
    get length() { return store.size; }
  };
  const context = vm.createContext({
    localStorage, structuredClone, defaultState: { companyCode: "" },
    upgradeState: (state) => state, companyDirectory: {},
    STORAGE_KEY: root, COMPANY_STATE_PREFIX: root + ":company:"
  });
  vm.runInContext(section("function companyStateKey", "function cacheWorkspaceForAccess") +
    section("function loadState", "function upgradeState"), context);
  return { store, context };
}

test("persistLocalState stores only the company pointer, not workspace records", () => {
  const { store, context } = setup();
  context.persistLocalState({
    companyCode: "VALOR", companyName: "Valor Steel",
    trainingCourses: [{ title: "Secret course" }], safetyForms: [{ notes: "confidential" }]
  });
  const pointer = JSON.parse(store.get(root));
  assert.equal(pointer.workspacePointer, true);
  assert.equal(pointer.companyCode, "VALOR");
  // Company safety/payroll records are never written to the device.
  assert.ok(!store.get(root).includes("Secret course"));
  assert.ok(!store.get(root).includes("confidential"));
  assert.equal([...store.keys()].some((k) => k.startsWith(root + ":company:")), false);
});

test("no company workspace is cached on the device", () => {
  const { context } = setup();
  context.persistLocalState({ companyCode: "VALOR" });
  assert.equal(context.readCompanyCache("VALOR"), null);
});
