const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const rubrics = fs.readFileSync(require.resolve("../training-rubrics.js"), "utf8");
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));

test("training tabs navigate without saving the workspace and respect available tabs", () => {
  const state = { selectedTrainingTab: "library" };
  let renders = 0;
  const certificateForm = { dataset: {} };
  const context = vm.createContext({
    state, $: () => certificateForm, trainingTabs: () => [{ id: "library" }, { id: "results" }],
    canManageTrainingResources: () => false, canReviewTrainingResults: () => true,
    render: () => { renders++; }, confirm: () => false,
    saveState: () => { throw new Error("Storage quota"); }
  });
  vm.runInContext(section("function openTrainingTab", "function bindTrainingEvents"), context);
  context.openTrainingTab("builder");
  assert.equal(state.selectedTrainingTab, "library");
  certificateForm.dataset.dirty = "true";
  context.openTrainingTab("results");
  assert.equal(state.selectedTrainingTab, "library");
  delete certificateForm.dataset.dirty;
  context.openTrainingTab("results");
  assert.equal(state.selectedTrainingTab, "results");
  assert.equal(renders, 1);
});

test("every training template has a distinct rubric with bilingual stages, objectives, and sign-offs", () => {
  const templates = vm.runInNewContext(rubrics + section("const competencyTemplates", "const reimbursementCategories") +
    "\ncompetencyTemplates", { mc() {}, yn() {}, textq() {}, defaultTrainingQuestions: () => [] });
  const signatures = new Set();
  for (const { id, rubric } of templates) {
    assert.ok(rubric.length >= 3, id);
    assert.equal(new Set(rubric.map((stage) => stage.id)).size, rubric.length, id);
    assert.ok(rubric.every((stage) => stage.title && stage.titleEs && stage.objective && stage.objectiveEs &&
      stage.signoffBy && stage.signoffByEs), id);
    signatures.add(rubric.map((stage) => stage.objective).join("\n"));
  }
  assert.equal(signatures.size, templates.length);
});

test("the picker updates in place and cancelling preserves edited values", () => {
  const previous = { id: "forklift", title: "Forklift", equipment: "Truck", description: "Truck course" };
  const next = { id: "rigging", title: "Rigging", equipment: "Rigging", role: "Rigger", description: "Lift course", rubric: ["rigging"] };
  const fields = Object.fromEntries(["trainingTitle", "trainingEquipment", "trainingType", "trainingRole", "trainingDescription", "trainingRubricPreview"]
    .map((id) => [id, {}]));
  const state = { selectedTrainingTemplate: previous.id };
  const context = vm.createContext({ state, competencyTemplates: [previous, next], $: (id) => fields[id],
    confirm: () => false, renderCompetencyRubric: (rubric) => rubric.join("") });
  vm.runInContext(section("function trainingTemplateType", "const trainingBucket"), context);
  for (const [id, value] of Object.entries(context.trainingTemplateDefaults(previous))) fields[id].value = value;
  const select = { value: next.id };
  fields.trainingTitle.value = "Edited";
  context.loadTrainingTemplate({ currentTarget: select });
  assert.equal(select.value, previous.id);
  assert.equal(fields.trainingTitle.value, "Edited");
  fields.trainingTitle.value = previous.title;
  select.value = next.id;
  context.loadTrainingTemplate({ currentTarget: select });
  assert.equal(state.selectedTrainingTemplate, next.id);
  assert.equal(fields.trainingTitle.value, next.title);
  assert.equal(fields.trainingRole.value, next.role);
  assert.equal(fields.trainingRubricPreview.innerHTML, "rigging");
});
