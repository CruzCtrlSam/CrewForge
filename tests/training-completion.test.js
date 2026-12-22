const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

test("courses open and close in Library without an Assessment tab", () => {
  const state = { selectedTrainingTab: "assessment", selectedTrainingCourse: "" };
  let focused = 0;
  const context = vm.createContext({ state, render() {}, $: () => ({ focus() { focused++; } }) });
  vm.runInContext(section("function trainingTabs", "function renderTrainingTabNav") +
    section("function selectTrainingCourse", "async function copyTrainingLink"), context);
  assert.equal(context.trainingTabs(true, true).some((tab) => tab.id === "assessment"), false);
  context.selectTrainingCourse("test");
  assert.equal(state.selectedTrainingTab, "library");
  assert.equal(state.selectedTrainingCourse, "test");
  assert.equal(focused, 1);
  context.selectTrainingCourse("test");
  assert.equal(state.selectedTrainingCourse, "");
});

test("certificate footers are optional, independent, and rendered as plain text", () => {
  const context = vm.createContext({
    state: { trainingCertificateText: { prior: { en: "<memo>", es: "   " }, byTopic: {
      forklift: { prior: { en: "Forklift wording", es: "" } },
      "rebar-bender": { prior: { en: "", es: "" } }
    } } },
    escapeHtml: (value) => value.replace(/</g, "&lt;").replace(/>/g, "&gt;")
  });
  vm.runInContext(section("function trainingCertificateTextFor", "function renderTrainingCertificateTextSettings") +
    section("function renderTrainingCertificateFooter", "function printPriorTrainingCertificate"), context);
  assert.equal(context.renderTrainingCertificateFooter("completion"), "");
  assert.match(context.renderTrainingCertificateFooter("prior"), /&lt;memo&gt;/);
  assert.doesNotMatch(context.renderTrainingCertificateFooter("prior"), /lang="es"|<memo>/);
  assert.match(context.renderTrainingCertificateFooter("prior", "forklift"), /Forklift wording/);
  assert.equal(context.renderTrainingCertificateFooter("prior", "rebar-bender"), "");
  assert.match(context.renderTrainingCertificateFooter("prior", "unknown"), /&lt;memo&gt;/);
});

test("Safety can correct unsigned prior records without changing their identity", () => {
  const record = { id: "record", title: "Original", qualificationDate: "2026-01-01", issuedBy: "Original Safety" };
  const person = { name: "Worker", manualBadges: [record] };
  const fields = new Map(Object.entries({ recordId: "record", title: "Corrected", date: "2026-01-02", evaluator: "Trainer", kind: "training", verified: "on" }));
  const context = vm.createContext({
    peopleForArea: () => [person], canAccreditTraining: () => true,
    FormData: function () { return fields; }, localDateInputValue: () => "2026-12-08",
    crypto: { randomUUID: () => "unused" }, actorName: () => "Current Safety", timestamp: () => "Today",
    logActivity() {}, saveState() {}, render() {}, showToast() {}
  });
  vm.runInContext(section("function recordPriorTraining", "function savePriorSignature"), context);
  context.recordPriorTraining({ preventDefault() {} });
  assert.equal(person.manualBadges.length, 1);
  assert.equal(record.title, "Corrected");
  assert.equal(record.issuedBy, "Original Safety");
  assert.equal(record.updatedBy, "Current Safety");
  record.employeeSignature = "signed";
  fields.set("title", "Must not change");
  context.recordPriorTraining({ preventDefault() {} });
  assert.equal(record.title, "Corrected");
});

test("prior signatures are saved only on the selected record and cannot be overwritten", () => {
  const first = { id: "first" };
  const second = { id: "second" };
  let allowed = false;
  let saves = 0;
  const context = vm.createContext({
    peopleForArea: () => [{ manualBadges: [first, second] }],
    canAccreditTraining: () => allowed,
    timestamp: () => "Signed today",
    saveState() { saves++; }
  });
  vm.runInContext(section("function priorSignatureRecord", "function openPriorSignature"), context);
  const png = "data:image/png;base64,AAAA";
  assert.equal(context.savePriorSignature("second", png), false);
  allowed = true;
  assert.equal(context.savePriorSignature("missing", png), false);
  assert.equal(context.savePriorSignature("second", ""), false);
  assert.equal(context.savePriorSignature("second", png), true);
  assert.equal(context.savePriorSignature("second", "data:image/png;base64,BBBB"), false);
  assert.equal(first.employeeSignature, undefined);
  assert.equal(second.employeeSignature, png);
  assert.equal(second.employeeSignedAt, "Signed today");
  assert.equal(saves, 1);
});

test("the signature dialog keeps only a signature confirmed with Done", () => {
  const element = () => ({
    addEventListener(event, callback) { this[event] = callback; }
  });
  const fields = Object.fromEntries([
    "openTrainingSignature", "trainingSignaturePreview", "trainingSignatureError", "trainingSignatureAction",
    "trainingSignaturePad", "clearTrainingSignature", "cancelTrainingSignature", "doneTrainingSignature"
  ].map((id) => [id, element()]));
  const dialog = { showModal() { this.open = true; }, close() { this.open = false; } };
  fields.trainingSignatureDialog = dialog;
  fields.trainingSignaturePad.toDataURL = () => ink;
  let ink = "";
  let bindings = 0;
  const context = vm.createContext({
    $: (id) => fields[id], t: (en) => en, signaturePadHasInk: () => Boolean(ink),
    bindSignaturePad() { bindings++; fields.clearTrainingSignature.click = () => { ink = ""; }; }
  });
  vm.runInContext(section("function bindTrainingSignature", "function signaturePadHasInk"), context);
  context.bindTrainingSignature();
  fields.openTrainingSignature.click();
  fields.doneTrainingSignature.click();
  assert.equal(dialog.open, true);
  assert.equal(fields.trainingSignatureError.hidden, false);
  ink = "first";
  fields.doneTrainingSignature.click();
  assert.equal(dialog.open, false);
  assert.equal(fields.trainingSignaturePreview.src, "first");
  fields.openTrainingSignature.click();
  assert.equal(ink, "");
  ink = "discarded";
  fields.cancelTrainingSignature.click();
  assert.equal(dialog.open, false);
  assert.equal(fields.trainingSignaturePreview.src, "first");
  fields.openTrainingSignature.click();
  ink = "replacement";
  fields.doneTrainingSignature.click();
  assert.equal(fields.trainingSignaturePreview.src, "replacement");
  assert.equal(bindings, 1);
});

test("signed completion uses the selected company's address without a quiz score", () => {
  const fields = {
    submitTrainingResult: { dataset: { courseId: "test", publicTraining: "true" } },
    trainingReviewed: { checked: true },
    trainingEmployeeName: { value: "__manual__" },
    trainingEmployeeNameManual: { value: " Worker " },
    trainingInstructorName: { value: "Trainer" },
    trainingCompanyName: { value: "Valor Steel 2" },
    trainingLocation: { value: "Tampered" },
    trainingSignaturePreview: { getAttribute: () => signed ? "signed" : null }
  };
  const state = { trainingCourses: [{ id: "test", title: "Orientation" }] };
  let signed = false;
  let feedback;
  let inserted;
  const context = vm.createContext({
    state, $: (id) => fields[id], visibleAreaEntries: () => [["rebarInstall", {label:"Installation"}]],
    document: { querySelectorAll: () => [] }, collectTrainingEvaluationResponses: () => [],
    publicTrainingId: "test", timestamp: () => "2026-12-08",
    publicTrainingCourse: null, publicTrainingCompanyCode: "VALOR", publicTrainingSubmitted: false,
    crypto: { randomUUID: () => "sub-1" },
    cloud: { from: () => ({ insert: (row) => { inserted = row; return Promise.resolve({ error: null }); } }) },
    logActivity() {}, saveState() {}, renderPublicTraining() {}, showToast(message) { feedback = message; }
  });
  vm.runInContext(section("const trainingCompanyAddresses", "function renderTrainingRunner") +
    section("function submitTrainingResult", "function bindTrainingEvents"), context);
  context.submitTrainingResult();
  assert.equal(inserted, undefined);
  signed = true;
  context.submitTrainingResult(); assert.equal(inserted, undefined); fields.trainingDepartment = {value:"rebarInstall"};
  context.submitTrainingResult();
  const result = inserted.submission;
  assert.equal(result.departmentId,"rebarInstall");
  assert.equal(result.employeeName, "Worker");
  assert.equal(result.location, "500 Randall St, Rhome, TX 76078");
  assert.equal(result.completionOnly, true);
  assert.equal(result.score, null);
  assert.equal(result.passed, false);
  assert.equal(inserted.company_code, "VALOR");
  assert.equal(inserted.training_id, "test");
  assert.equal(vm.runInContext('trainingCompanyAddresses.get("Valor Steel")', context), "224 Capital Ln, Rhome, TX 76078");
  assert.equal(vm.runInContext('trainingCompanyAddresses.get("Reliable Rebar")', context), "224 Capital Ln, Rhome, TX 76078");
});

test("certificate records Safety's competence decision without rewriting a historical quiz", () => {
  const result = { id: "test", employeeName: "Worker", courseTitle: "Forklift", accredited: false, score: 50, passed: false };
  let certificate = "";
  const context = vm.createContext({
    state: { trainingResults: [result] }, canReviewTrainingResults: () => true,
    currentCompanyPrintBrand: () => ({ name: "Valor Steel", logo: "./assets/valor-steel-logo.png" }),
    window: { location: { href: "https://crewforgeapp.com/" } }, URL, escapeHtml: String,
    renderTrainingCertificateFooter: () => "",
    trainingCompletionCertificateTopic: () => "forklift",
    writePrintDocument(_title, body) { certificate = body; }
  });
  vm.runInContext(section("function renderTrainingCertificateLogos", "function renderTrainingResults") + section("function dateOnly", "function actorName"), context);
  context.printTrainingResultCertificate("test");
  assert.equal(certificate, "");
  result.accredited = true;
  context.printTrainingResultCertificate("test");
  assert.match(certificate, /Trained and competent/);
  assert.match(certificate, /valor-steel-logo\.png/);
  assert.doesNotMatch(certificate, /Quiz score|Needs review|authorization to operate/);
  assert.equal(result.score, 50);
});

test("Safety can correct identifying details and reprint without changing the signed record", () => {
  const original = {
    id: "test", employeeName: "Samul Cruz", instructorName: "Trainr", companyName: "Valr Steel",
    courseTitle: "Forklift", signature: "original-signature", completedAt: "Original completion",
    accredited: true, accreditedBy: "Original approver", accreditedAt: "Original accreditation"
  };
  const other = { id: "other" };
  const state = { trainingResults: [original, other], activityLog: [] };
  const fields = new Map(Object.entries({
    employeeName: "  Samuel Cruz ", instructorName: "Trainer", companyName: "Valor Steel",
    completedAt: "changed", accreditedBy: "changed", signature: "changed"
  }));
  let allowed = false;
  let fail = false;
  let certificate = "";
  let saves = 0;
  const context = vm.createContext({
    area: () => ({label:"Test"}), state, canAccreditTraining: () => allowed, canReviewTrainingResults: () => true,
    t: (en) => en, escapeHtml: (value) => String(value ?? ""),
    saveState() { if (fail) throw Error("Storage full"); saves++; },
    logActivity(action, details) { state.activityLog.unshift({ action, ...details }); },
    console: { warn() {} }, showToast() {},
    currentCompanyPrintBrand: () => ({ name: "Workspace", logo: "./logo.png" }),
    window: { location: { href: "https://crewforgeapp.com/" } }, URL,
    renderTrainingCertificateFooter: () => "", trainingCompletionCertificateTopic: () => "forklift",
    writePrintDocument(_title, body) { certificate = body; }
  });
  vm.runInContext(section("function updateTrainingResultDetails", "function deleteTrainingResult") +
    section("function renderTrainingCertificateLogos", "function accreditedTrainingBadges") + section("function dateOnly", "function actorName"), context);
  assert.doesNotMatch(context.renderTrainingResults(), /data-edit-training-result/);
  assert.match(context.updateTrainingResultDetails("test", fields), /Only Safety/);
  allowed = true;
  assert.match(context.renderTrainingResults(), /data-edit-training-result="test"/);
  assert.match(context.updateTrainingResultDetails("test", new Map()), /Employee name is required/);
  fail = true;
  assert.match(context.updateTrainingResultDetails("test", fields), /Could not save/);
  assert.equal(state.trainingResults[0], original);
  assert.equal(state.activityLog.length, 0);
  fail = false;
  assert.equal(context.updateTrainingResultDetails("test", fields), "");
  assert.deepEqual({ ...state.trainingResults[0] }, {
    ...original, employeeName: "Samuel Cruz", instructorName: "Trainer", companyName: "Valor Steel"
  });
  assert.equal(state.trainingResults[1], other);
  assert.equal(state.activityLog[0].recordId, "test");
  assert.equal(context.updateTrainingResultDetails("test", fields), "");
  assert.equal(saves, 1);
  context.printTrainingResultCertificate("test");
  assert.match(certificate, /Samuel Cruz/);
  assert.match(certificate, /Trainer/);
  assert.match(certificate, /Valor Steel/);
  assert.match(certificate, /Original completion/);
  assert.match(certificate, /Original approver/);
  assert.doesNotMatch(certificate, /Samul|Trainr|Valr/);
});

test("Valor certificates use both corner logos while other workspaces keep their own branding", () => {
  const record = { id: "prior", kind: "training" };
  const state = { companyCode: "VALOR", trainingResults: [{ id: "new", accredited: true }] };
  let certificate = "";
  const context = vm.createContext({
    state, canReviewTrainingResults: () => true, areas: {},
    priorTrainingRoster: () => [{ name: "Worker", manualBadges: [record] }],
    currentCompanyPrintBrand: () => ({ name: "Workspace", logo: "./workspace.png" }),
    escapeHtml: (value) => String(value ?? ""), URL, window: { location: { href: "https://crewforgeapp.com/" } },
    renderTrainingCertificateFooter: () => "", trainingCertificateTopic: () => "",
    trainingCompletionCertificateTopic: () => "",
    writePrintDocument(_title, body) { certificate = body; }
  });
  vm.runInContext(section("function renderTrainingCertificateLogos", "function renderTrainingResults") + section("function dateOnly", "function actorName"), context);
  const assertCornerLogos = () => {
    assert.match(certificate, /certificate-corner-logos/);
    assert.match(certificate, /certificate-reliable-rebar\.png[\s\S]*certificate-valor-steel\.png/);
    assert.doesNotMatch(certificate, /workspace\.png/);
  };
  context.printTrainingResultCertificate("new");
  assertCornerLogos();
  context.printPriorTrainingCertificate(0, "prior");
  assertCornerLogos();
  record.kind = "evaluation";
  context.printPriorTrainingCertificate(0, "prior");
  assertCornerLogos();
  state.companyCode = "OTHER";
  context.printTrainingResultCertificate("new");
  assert.match(certificate, /workspace\.png/);
  assert.doesNotMatch(certificate, /certificate-corner-logos/);
});
