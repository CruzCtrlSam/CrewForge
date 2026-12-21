const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const code = app.slice(app.indexOf("function trainingEvaluationChecklistForCourse"), app.indexOf("function trainingCourseCard"));
const escapeHtml = (str) => String(str).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
test("legacy bilingual sections are editable and a short preview does not expose the whole course", () => {
  const c = vm.createContext({escapeHtml, URL, competencyTemplates: []});
  vm.runInContext(code, c);
  const course = {description: "Fall protection\\n\\nENGLISH — Content\\n" + "A".repeat(500) + "\\n\\nESPAÑOL — Contenido\\nSpanish body"};
  course.description = course.description.replaceAll("\\n", "\n");
  assert.equal(c.trainingContentSections(course).length, 3);
  assert.match(c.renderTrainingCourseContent(course), /Spanish body/);
  assert.ok(c.trainingCoursePreview(course).length <= 180);
  assert.equal(c.trainingContentSections({contentSections: [], description: "old text"}).length, 0);
  assert.equal(c.trainingResourceUrl("javascript:alert(1)"), "");
  assert.equal(c.trainingResourceUrl("https://osha.gov"), "https://osha.gov/");
  assert.match(c.renderTrainingCourseContent({contentSections: [{body: "<script>", url: "https://osha.gov"}]}), /&lt;script>/);
});
function setup(allowed = true, saveFails = false) {
  const course = {id:"one", title:"Original", description:"old", area:"rebarFab", jobId:"", files:[{id:"keep",name:"old.pdf"},{id:"remove",name:"unused.pdf"}], rubric:[{id:"old"}], createdAt:"original", questions:[]};
  const state = {auth:{uid:"user"},companyCode:"VALOR",trainingCourses:[course,{id:"other"}],trainingResults:[{courseId:"one",id:"result"}],activityLog:[],jobs:[]};
  const formValues = {editTrainingCategory:"quality",editTrainingTitle:"Revised",editTrainingEquipment:"Topic",editTrainingRole:"All employees",editTrainingType:"Safety training",editTrainingArea:"all",editTrainingJob:""};
  const dialog = {dataset:{},isConnected:true,close(){this.isConnected=false;},querySelector(selector){return selector==="#editTrainingFiles"?{files:[{name:"new.pdf"}]}:selector==="#saveTrainingEdits"?{}:{value:formValues[selector.slice(1)]};},querySelectorAll(selector){
    if(selector.includes("data-keep-training-file")) return [{dataset:{keepTrainingFile:"keep"}}];
    if(selector.includes('"content"')) return [{dataset:{rowId:"content-1"},querySelectorAll(){return [{dataset:{editField:"title"},value:"English"},{dataset:{editField:"body"},value:"Edited body"}];}}];
    return [];
  }};
  const c = vm.createContext({state,URL,escapeHtml,canManageTrainingResources:()=>allowed, uploadTrainingAttachments:async()=>[{id:"new",name:"new.pdf"}],removeTrainingUploads:async()=>{},showToast(){},render(){},logActivity:(action)=>state.activityLog.push(action),saveState(){if(saveFails)throw Error("quota");},competencyTemplates:[{id:"template",evaluationChecklist:[{id:"fallback"}]}]});
  vm.runInContext(code,c);
  return {c,state,dialog,course};
}
test("saving edits preserves course ID, unrelated courses, existing results and selected files", async()=>{
  const {c,state,dialog}=setup();
  await c.saveTrainingCourseEdits(dialog,"one");
  const updated=state.trainingCourses[0];
  assert.equal(updated.libraryCategory,"quality");
  assert.equal(updated.id,"one"); assert.equal(updated.title,"Revised"); assert.equal(updated.createdAt,"original");
  assert.equal(updated.area,"all"); assert.equal(updated.description,"English\nEdited body");
  assert.equal(updated.files.map(f=>f.id).join(","),"keep,new");
  assert.equal(updated.rubric.length,0);
  assert.equal(c.trainingEvaluationChecklistForCourse({...updated,templateId:"template"}).length,0);
  assert.equal(state.trainingResults[0].id,"result");
  assert.equal(state.trainingCourses[1].id,"other");
});
test("permission denial and failed save keep original course unchanged",async()=>{
  for(const [allowed,fail] of [[false,false],[true,true]]) {
    const {c,state,dialog,course}=setup(allowed,fail);
    await c.saveTrainingCourseEdits(dialog,"one");
    assert.equal(state.trainingCourses[0],course);
    assert.equal(state.activityLog.length,0);
  }
});

test("each course section has its own disclosure with a bilingual fallback title", () => {
  const {c} = setup();
  const html = c.renderTrainingCourseContent({contentSections:[{title:"Reading",body:"Intro"},{body:"More"}]});
  assert.equal(html.match(/<details /g).length, 2);
  assert.equal(html.match(/ open>/g).length, 1);
  assert.match(html, /Section 2 \/ Sección 2/);
});
