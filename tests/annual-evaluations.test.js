const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const code = fs.readFileSync(require.resolve("../annual-evaluations.js"), "utf8");

test("annual evaluation includes ten selectable programs with bilingual checklist items", () => {
  const topics = vm.runInNewContext(code + "\nObject.keys(annualEvaluationTopics).map(annualEvaluationItems)");
  assert.equal(topics.length, 10);
  for (const items of topics) {
    assert.ok(items.length >= 2);
    assert.equal(new Set(items.map((item) => item.key)).size, items.length);
    assert.ok(items.every((item) => item.en && item.es));
  }
});

test("completion requires every answer and all three named signatures", () => {
  const context = vm.createContext({});
  vm.runInContext(code, context);
  const answers = Object.fromEntries(context.annualEvaluationItems("hotWork").map((item) => [item.key, "na"]));
  const signer = { name: "Example", image: "data:image/png;base64,AAAA" };
  const record = { topic: "hotWork", answers, signatures: { inspector: signer, supervisor: signer } };
  assert.equal(context.annualEvaluationComplete(record), false);
  record.signatures.manager = signer;
  assert.equal(context.annualEvaluationComplete(record), true);
  record.answers["0-0"] = "";
  assert.equal(context.annualEvaluationComplete(record), false);
});
