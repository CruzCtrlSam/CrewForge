const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const context = globalThis; context.window = { ExcelJS: require("../vendor/exceljs-4.4.0.min.js") };
vm.runInThisContext(app.slice(app.indexOf("function csvCell("),app.indexOf("function downloadFile(")) +
  app.slice(app.indexOf("function trainingSignatureSource"),app.indexOf("function printTrainingResultCertificate")));

test("pending submissions cannot claim accreditation and preserve zero scores", () => {
  const record = {completedAt:"2026-04-12",score:0,accredited:true,accreditedAt:"2026-04-13",accreditedBy:"Reviewer"};
  const pending = context.rosterFields(record,true);
  assert.equal(pending[2],record.completedAt);
  assert.equal(pending[3],"0%");
  assert.match(pending[5],/^Pending/);
  assert.equal(pending[6]+pending[7],"");
  assert.equal(context.rosterFields(record,false)[7],record.accreditedAt);
  assert.equal(context.rosterFields({completionOnly:true},false)[3],"N/A");
});
test("CSV protects spreadsheet cells and never represents missing signatures as signed", async () => {
  assert.equal(context.trainingCsvCell(" =2+3"),"' =2+3");
  assert.equal(context.trainingCsvCell("Doe, Jane"),'"Doe, Jane"');
  assert.match((await context.rosterSignature("")).label,/Missing/);
  assert.match((await context.rosterSignature("https://example.com")).label,/Unreadable/);
});
test("spreadsheet anchors the signature to the correct employee after an unsigned row", async () => {
  const signature = {src:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",ratio:1};
  const bytes = await context.rosterWorkbook("Training",["Employee"],[
    {fields:context.rosterFields({employeeName:"A"}),signature:{label:"Missing"}},
    {fields:context.rosterFields({employeeName:"B"}),signature}
  ]);
  const book = new context.window.ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet = book.worksheets[0];
  assert.equal(sheet.getCell("J3").value,"Missing");
  assert.equal(sheet.getCell("A4").value,"B");
  assert.equal(sheet.getImages().length,1);
  assert.equal(sheet.getImages()[0].range.tl.nativeRow,3);
});

test("department exports exclude other departments and isolate legacy completions", () => {
  const rows = [{departmentId:"rebarInstall",departmentName:"Rebar Installation"}, {departmentId:"skids"}, {}];
  assert.deepEqual(context.trainingExportRows(rows, "rebarInstall"), [rows[0]]);
  assert.deepEqual(context.trainingExportRows(rows, "unassigned"), [rows[2]]);
  assert.equal(context.rosterFields(rows[0], false)[8], "Rebar Installation");
  assert.match(context.rosterFields(rows[2], true)[8], /^Unassigned/);
});

test("export choices only offer populated groups and prefer current department then unassigned", () => {
  const legacy = {employeeName:"Example"};
  const install = {departmentId:"rebarInstall",departmentName:"Rebar Installation"};
  const skids = {departmentId:"skids",departmentName:"Skids"};
  for (const records of [[],[legacy],[install,legacy],[legacy,install,skids,skids]]) {
    const scopes = context.trainingExportScopes(records,"skids");
    assert.equal(scopes[0]?.id,records.includes(skids)?"skids":records.length?"unassigned":undefined);
    for (const scope of scopes) {
      assert.ok(scope.count > 0);
      assert.equal(context.trainingExportRows(records,scope.id).length,scope.count);
    }
  }
});
