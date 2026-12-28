const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const pdf = require("../vendor/pdf-lib-1.17.1.min.js");
const { oshaLogCases, oshaRemovedCases, oshaCaseNumber, oshaCounts, buildOshaPdf } = require("../osha-recordkeeping");
const packet = fs.readFileSync(require.resolve("../assets/osha-recordkeeping-forms.pdf"));
const record = { id: "case", type: "Accident Report", area: "rebarInstall", date: "2026-05-01",
  recordability: "recordable", accident: { employee: "Example Worker" },
  osha: { number: "4", job: "Installer", location: "Site", description: "Cut", away: "0", restricted: "2",
    outcome: "Job transfer or restriction", category: "Injury", privacy: true, report301: { "What Happened": "Example narrative" } } };

test("one annual log includes all Valor departments and excludes cases without confirmed recordability", () => {
  const records = ["rebarFab", "rebarInstall", "solarPiles", "skids"].map(area => ({ ...record, area }));
  assert.equal(oshaLogCases([...records, { ...record, recordability: "review" }, { ...record, area: "other" }], "2026").length, 4);
  assert.equal(oshaLogCases(records, "2025").length, 0);
  assert.equal(oshaCaseNumber(records), "5");
  assert.deepEqual(oshaCounts([record]), [0, 0, 1, 0, 0, 2, 1, 0, 0, 0, 0, 0]);
});

test("all three official pages export with no hidden form widgets", async () => {
  for (const [kind, rows, expectedPages] of [["300", Array(11).fill(record), 2], ["300A", [record], 1], ["301", [record], 1]]) {
    const bytes = await buildOshaPdf(pdf, packet, kind, "2026", rows, { employeeCount: "20", hours: "38000" });
    const doc = await pdf.PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(), expectedPages);
    assert.equal(doc.getForm().getFields().length, 0);
    assert.ok(doc.getPages().every(page => page.getWidth() === 1008 && page.getHeight() === 612 && !page.node.Annots()));
  }
});

test("OSHA details and annual figures are visible and writable only to authorized workspace roles", async () => {
  const { project, mergeWorkspace } = await import("../supabase/functions/workspace-access/policy.mjs");
  const saved = { safetyForms: [record], oshaAnnual: { 2026: { hours: "38000" } } };
  const incoming = { safetyForms: [{ ...record, osha: { number: "99" } }], oshaAnnual: { 2026: { hours: "1" } } };
  for (const ctx of [
    ...["Admin", "Management", "Foreman", "Payroll", "Quality"].map(role => ({ role, company: "VALOR", platformOwner: false })),
    { role: "Safety", company: "OTHER" }, { role: "Admin", company: "OTHER", platformOwner: false }
  ]) {
    assert.deepEqual(project(saved, ctx).oshaAnnual, {});
    assert.equal(project(saved, ctx).safetyForms.some(r => r.osha), false);
    const next = mergeWorkspace(saved, incoming, ctx);
    assert.deepEqual(next.oshaAnnual, saved.oshaAnnual);
    assert.deepEqual(next.safetyForms[0].osha, record.osha);
  }
  for (const ctx of [{ role: "Safety", company: "VALOR" }, { role: "Admin", company: "VALOR", platformOwner: true }]) {
    assert.deepEqual(project(saved, ctx).oshaAnnual, saved.oshaAnnual);
    assert.deepEqual(mergeWorkspace(saved, incoming, ctx).oshaAnnual, incoming.oshaAnnual);
  }
});

test("OSHA correction retains the source, number, prior PDF data and server audit through restoration", async () => {
  const { project, mergeWorkspace, reviseOshaLog } = await import("../supabase/functions/workspace-access/policy.mjs");
  const ctx = { role: "Safety", company: "VALOR", uid: "verified-actor", employeeName: "Safety reviewer" };
  const now = new Date("2026-12-28T12:00:00Z");
  const annual = { 2026: { hours: "38000", priorCertified: "unchanged" } };
  const saved = { safetyForms: [record], oshaAnnual: annual };
  const req = { id: "case", operation: "remove", category: "duplicate", reason: "  Duplicate case 2  ", actorId: "forged", at: "forged" };
  for (const attempt of [{ ...ctx, company: "OTHER" }, { ...ctx, role: "Admin" }, { ...ctx, role: "Foreman" }, { ...ctx, uid: "" }]) {
    assert.equal(reviseOshaLog(saved, attempt, req, now).status, 403);
  }
  assert.equal(reviseOshaLog(saved, ctx, { ...req, reason: " " }, now).status, 400);
  assert.equal(reviseOshaLog(saved, ctx, { ...req, category: "other" }, now).status, 400);
  const removed = reviseOshaLog(saved, ctx, req, now).data;
  assert.deepEqual(removed.oshaAnnual, annual);
  assert.equal(removed.safetyForms[0].accident, record.accident);
  const [entry] = oshaRemovedCases(removed.safetyForms, "2026");
  const [event] = entry.osha.logHistory;
  assert.equal(event.actorId, ctx.uid);
  assert.equal(event.at, now.toISOString());
  assert.equal(event.reason, "Duplicate case 2");
  assert.deepEqual(event.snapshot.fields, record.osha);
  assert.equal(oshaLogCases(removed.safetyForms, "2026").length, 0);
  assert.deepEqual(oshaCounts(oshaLogCases(removed.safetyForms, "2026")), Array(12).fill(0));
  assert.equal(oshaCaseNumber(removed.safetyForms), "5");
  assert.equal(reviseOshaLog(removed, ctx, req, now).status, 409);
  assert.equal(reviseOshaLog(saved, ctx, { ...req, operation: "restore" }, now).status, 409);
  const resale = mergeWorkspace(removed, { safetyForms: [{ ...record, date: "2025-01-01", osha: { number: "888" } }] }, ctx);
  assert.deepEqual(resale.safetyForms[0], entry);
  assert.deepEqual(mergeWorkspace(removed, { safetyForms: [] }, ctx).safetyForms, [entry]);
  assert.deepEqual(project(removed, { ...ctx, role: "Admin" }).safetyForms, [Object.fromEntries(Object.entries(entry).filter(([k]) => k !== "osha"))]);
  const restored = reviseOshaLog(removed, { ...ctx, role: "Admin", platformOwner: true }, { ...req, operation: "restore" }, now).data;
  assert.equal(oshaLogCases(restored.safetyForms, "2026")[0].osha.number, "4");
  assert.equal(oshaRemovedCases(restored.safetyForms, "2026").length, 0);
  assert.equal(restored.safetyForms[0].osha.logHistory.length, 2);
  const forged = mergeWorkspace(restored, { safetyForms: [{ ...record, recordability: "nonrecordable", osha: { ...record.osha, logHistory: [] } }] }, ctx);
  assert.equal(oshaLogCases(forged.safetyForms, "2026").length, 1);
  assert.equal(forged.safetyForms[0].osha.logHistory.length, 2);
});
