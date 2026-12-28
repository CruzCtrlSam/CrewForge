const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), vm=require("node:vm");
const pdf=require("../vendor/pdf-lib-1.17.1.min.js"), Excel=require("../vendor/exceljs-4.4.0.min.js");
const logo=fs.readFileSync("assets/valor-steel-logo.png");
const signature="data:image/png;base64,"+logo.toString("base64");
const rows=[
  {sheet_date:"2026-12-28",area:"skids",worker_name:"Test One",shift:"Day",foreman:"Supervisor A",signature,created_at:"2026-12-28T13:00:00Z",source:"qr"},
  {sheet_date:"2026-12-28",area:"skids",worker_name:"Test Two",shift:"Night",foreman:"Supervisor B",signature:null,created_at:"2026-12-28T13:01:00Z",source:"manual"},
  {sheet_date:"2026-12-29",area:"skids",worker_name:"Test Three",shift:"Day",foreman:"Supervisor A",signature,created_at:"2026-12-29T13:00:00Z",source:"qr"},
  {sheet_date:"2026-12-28",area:"solarPiles",worker_name:"Test Four",shift:"Day",foreman:"Supervisor A",signature,created_at:"2026-12-28T13:00:00Z",source:"qr"}
];
const meta={sheet_date:"2026-12-28",area:"skids",title:"Safety training",location:"Shop",instructor:"Instructor A",notes:"Reviewed"};
const downloads=[];
const deps={areas:{skids:{label:"Skids"}},escapeHtml:s=>String(s??"").replace(/</g,"&lt;").replace(/"/g,"&quot;"),t:(en,es)=>en+" / "+es,localDateInputValue:()=>"2026-12-28",$:()=>null,state:{auth:{role:"Safety"},companyCode:"VALOR"},downloadFile:(name,data,type)=>downloads.push({name,data,type}),loadRosterExcel:async()=>Excel,fetch:async()=>({ok:true,arrayBuffer:async()=>new Uint8Array(logo).buffer}),btoa,console};
const context=new Function(...Object.keys(deps),fs.readFileSync("toolbox-talks.js","utf8")+"\nreturn {state,toolboxGroupedSheets,toolboxCanEdit,downloadToolboxCsv,toolboxCsvCell,makeToolboxPdf,downloadToolboxExcel,toolboxSignature,toolboxActiveRows,renderToolboxSheets};")(...Object.values(deps));
test("one daily sheet across shift and supervisor; separate days and departments",()=>{
  const groups=context.toolboxGroupedSheets(rows,[meta]);
  assert.equal(groups.length,3);
  const group=groups.find(g=>g.date===meta.sheet_date&&g.area===meta.area);
  assert.equal(group.rows.length,2);assert.equal(group.meta.title,"Safety training");
});
test("edits limited to Safety and protected Valor platform owner",()=>{
  assert.equal(context.toolboxCanEdit(),true);
  context.state.auth={role:"Foreman"};assert.equal(context.toolboxCanEdit(),false);
  context.state.auth={role:"Management"};assert.equal(context.toolboxCanEdit(),false);
  context.state.auth={role:"Admin",platformOwner:true};assert.equal(context.toolboxCanEdit(),true);
  context.state.companyCode="OTHER";assert.equal(context.toolboxCanEdit(),false);
  context.state.companyCode="VALOR"; context.state.auth={role:"Safety"};
});
test("CSV includes both signed and unsigned attendees and data URI",()=>{
  const group={date:meta.sheet_date,area:meta.area,rows:rows.slice(0,2)};
  context.downloadToolboxCsv(group,meta,"Skids","VALOR");
  const d=downloads.at(-1);assert.match(d.data,/Test One/);assert.match(d.data,/Test Two/);assert.match(d.data,/Signed.*data:image\/png;base64/);assert.match(d.data,/Unsigned/);assert.doesNotMatch(d.data,/Recorded at|2026-12-28T13:/);assert.match(d.data,/2026-12-28/);
  assert.equal(context.toolboxCsvCell("=1+1"),'"\'=1+1"');
});
test("PDF with Valor logo and signed entries generates actual downloadable multipage PDF",async()=>{
  const group={date:meta.sheet_date,area:meta.area,rows:Array.from({length:30},(_,i)=>({...rows[i%2],worker_name:"Test Worker "+i}))};
  const bytes=await context.makeToolboxPdf(group,meta,"Skids","VALOR",pdf,new Uint8Array(logo));
  const doc=await pdf.PDFDocument.load(bytes);
  assert.ok(doc.getPageCount()>2);assert.ok(bytes.length>15000);
});
test("Excel exports actual embedded logo/signature images",async()=>{
  const group={date:meta.sheet_date,area:meta.area,rows:rows.slice(0,2)};
  await context.downloadToolboxExcel(group,meta,"Skids","VALOR");
  const d=downloads.at(-1);const book=new Excel.Workbook();await book.xlsx.load(d.data);
  const sheet=book.getWorksheet("Attendance");assert.equal(sheet.getImages().length,2);assert.equal(sheet.getImages()[1].range.tl.nativeCol,5);assert.ok(sheet.getRows(1,sheet.rowCount).some(row=>row.values.includes("2026-12-28")));assert.ok(!sheet.getRows(1,sheet.rowCount).some(row=>row.values.some(v=>typeof v==="string"&&/Recorded at|2026-12-28T13:/.test(v))));
});
test("no unsafe signature source allowed",()=>{
  assert.equal(context.toolboxSignature("javascript:alert(1)"),"");
  assert.equal(context.toolboxSignature(signature),signature);
});


test("archived attendance is excluded from groups and CSV; active records preserved",()=>{
  const removed={...rows[0],voided_at:"2026-12-28T14:00:00Z"};
  const grouped=context.toolboxGroupedSheets([removed,rows[1]],[meta]);
  assert.equal(grouped[0].rows.length,1);assert.equal(grouped[0].rows[0].worker_name,"Test Two");
  assert.equal(context.toolboxGroupedSheets([removed],[{...meta,voided_at:"2026-12-28T14:00:00Z"}]).length,0);
  context.downloadToolboxCsv({date:meta.sheet_date,area:meta.area,rows:[removed,rows[1]]},meta,"Skids","VALOR");
  assert.doesNotMatch(downloads.at(-1).data,/Test One/);assert.match(downloads.at(-1).data,/Test Two/);
});
test("only Safety or platform owner sees both delete controls and restore archive",()=>{
  const container={isConnected:true,querySelectorAll:()=>[],innerHTML:""};
  const ctx={companyCode:"VALOR",area:"skids",uid:"test"};
  const archive={sheets:[{date:"2026-12-27",title:"Old",count:1,reason:"test"}],attendees:[{name:"Archived Example",date:"2026-12-27",shift:"Day",reason:"test"}]};
  context.state.auth={role:"Safety",uid:"test"};
  context.renderToolboxSheets(container,rows.slice(0,2),[meta],ctx,"",archive);
  assert.match(container.innerHTML,/data-delete-attendee/);assert.match(container.innerHTML,/data-delete-sheet/);
  assert.match(container.innerHTML,/data-restore-attendee/);assert.match(container.innerHTML,/data-restore-sheet/);
  context.state.auth={role:"Foreman",uid:"test"};
  context.renderToolboxSheets(container,rows.slice(0,2),[meta],ctx,"",archive);
  assert.doesNotMatch(container.innerHTML,/data-delete-|data-restore-|Archived Example/);
  context.state.auth={role:"Safety"};
});
test("archived rows are excluded from Excel signatures and PDF report",async()=>{
  const group={date:meta.sheet_date,area:meta.area,rows:[{...rows[0],voided_at:"2026-12-28T14:00:00Z"},rows[1]]};
  const bytes=await context.makeToolboxPdf(group,meta,"Skids","VALOR",pdf,new Uint8Array(logo));assert.equal((await pdf.PDFDocument.load(bytes)).getPageCount(),1);
  await context.downloadToolboxExcel(group,meta,"Skids","VALOR");
  const book=new Excel.Workbook();await book.xlsx.load(downloads.at(-1).data);const sheet=book.getWorksheet("Attendance");
  assert.equal(sheet.getImages().length,1);
  assert.ok(!sheet.getRows(1,sheet.rowCount).some(row=>row.values.includes("Test One")));
  assert.ok(sheet.getRows(1,sheet.rowCount).some(row=>row.values.includes("Test Two")));
});
