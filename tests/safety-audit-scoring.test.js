const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
const { score, responseChoices } = require("../safety-audit-scoring");

const policy = { rollup: "legacy", gate: "program", emptyCompliance: "review", industrial: "binary" };
const section = (id, mode, entries) => ({
  id, mode, items: entries.map(([itemId, band, row]) => ({ id: itemId, band, row }))
});
const responses = (values) => Object.fromEntries(Object.entries(values).map(([id, answer]) => [id, { answer }]));

test("a compliance failure zeros only the affected program's commitment points", () => {
  const template = { policy, sections: [
    section("A", "core", [["ac", "compliance", 2], ["ai", "commitment", 4], ["an", "commitment", 5]]),
    section("B", "core", [["bc", "compliance", 2], ["bi", "commitment", 4]])
  ] };
  const result = score(template, responses({ ac: "fail", ai: "pass", an: "na", bc: "pass", bi: "pass" }));
  assert.deepEqual(result.possible, { compliance: 2, commitment: 2, overall: 4 });
  assert.deepEqual(result.totals, { compliance: 1, commitment: 1, overall: 2 });
  assert.deepEqual(result.problems, []);
});

test("all-N/A compliance holds any applicable commitment, including a failing response", () => {
  const template = { policy, sections: [section("A", "core", [["ac", "compliance", 2], ["ai", "commitment", 4]])] };
  const values = responses({ ac: "na", ai: "fail" });
  assert.equal(score(template, values).results[0].rows[1].held, true);
  assert.equal(score(template, values, ["ai"]).problems.length, 0);
  assert.deepEqual(score(template, responses({ ac: "pass" })).missing, ["ai"]);
  assert.deepEqual(score(template, responses({ ac: "pass" }), ["ai"]).missing, []);
});

test("legacy rollups preserve the Rail, Medical Records and Respirator exceptions", () => {
  const template = { policy, sections: [
    section("Rail Safety", "core", [["rc", "compliance", 2], ["omitted", "commitment", 9], ["ri", "commitment", 13]]),
    section("Medical Records", "core", [["mc", "compliance", 2]]),
    section("Respirator Program", "core", [["pc", "compliance", 2], ["pi", "commitment", 10]]),
    section("Industrial Hygiene", "industrial", [["ih", "industrial", 2]])
  ] };
  const result = score(template, responses({ rc: "pass", omitted: "pass", ri: "pass", mc: "pass", pc: "pass", pi: "pass", ih: "pass" }));
  assert.deepEqual(result.possible, { compliance: 3, commitment: 3, overall: 4 });
  assert.deepEqual(result.totals, result.possible);
  assert.equal(result.results[0].possible, 2);
  assert.equal(result.results[3].earned, 1);
  assert.deepEqual(responseChoices(template.sections[3], policy), ["pass", "fail", "na"]);
});

test("the guided audit gates every program and records skipped items as N/A for this audit", () => {
  const app = fs.readFileSync(require.resolve("../safety-audits.js"), "utf8");
  let message = "";
  const context = vm.createContext({
    SafetyAuditScoring: { responseChoices }, $: () => null,
    showToast: (value) => { message = value; }, CSS: { escape: (value) => value }
  });
  vm.runInContext(app + "\nsafetyAuditSaveDraft = () => {}; safetyAuditRefresh = () => {};", context);
  const source = { policy, sections: [
    section("A", "core", [["a1", "compliance", 2]]),
    section("Water", "water", [["water1", "water", 2]])
  ] };
  const draft = { responses: { a1: { answer: "pass", finding: "Existing draft" } } };
  const workspace = { draft, template: { source }, hidden: [] };
  context.safetyAuditMove(workspace, "program-no");
  assert.equal(draft.programStep, 1);
  context.safetyAuditMove(workspace, "program-yes");
  context.safetyAuditMove(workspace, "next-program");
  assert.equal(draft.programStep, 1);
  assert.match(message, /Answer each question/);
  draft.responses.water1 = { answer: "pass" };
  context.safetyAuditMove(workspace, "next-program");
  assert.equal(draft.programStep, 2);
  const submitted = context.safetyAuditSubmissionResponses(source, draft);
  assert.equal(submitted.a1.answer, "na");
  assert.equal(submitted.a1.finding, undefined);
  assert.equal(draft.responses.a1.finding, "Existing draft");
  assert.equal(submitted.__programApplicability.A, "no");
  assert.equal(score(source, submitted).possible.overall, 0);
});
