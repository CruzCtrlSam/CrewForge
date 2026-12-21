const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const app = require("node:fs").readFileSync(require.resolve("../script.js"), "utf8");
const library = vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const libraryCategories ="), app.indexOf("function renderTraining()")), library);

test("library assigns bilingual topics without modifying courses", () => {
  for (const [title, expected] of [
    ["Seguridad general", "general"], ["Montacargas", "equipment"], ["Grúas", "lifting"],
    ["Protección contra caídas", "fall"], ["Electrical safety", "electrical"],
    ["PPE", "ppe"], ["Primeros auxilios", "emergency"], ["Orientation", "orientation"],
    ["Supervisión", "leadership"], ["Quality", "quality"], ["Custom", "other"]
  ]) {
    const course = Object.freeze({title});
    assert.equal(library.libraryCategory(course)[0], expected);
  }
  assert.equal(library.libraryText(" GRÚAS "), "gruas");
});

test("explicit category overrides automatic grouping and unknown keys fall back", () => {
  const course = {title:"Crane operator", libraryCategory:"orientation"};
  assert.equal(library.libraryCategory(course)[0], "orientation");
  assert.equal(library.libraryCategory({...course, libraryCategory:"retired"})[0], "lifting");
});

test("course dropdowns start closed except for the active course", () => {
  Object.assign(library, { state: {selectedTrainingCourse:"b"}, escapeHtml: s => s, t: s => s, trainingCourseCard: c => c.title });
  const html = library.renderLibraryGroups([{id:"a",title:"Rigging"},{id:"b",title:"Crane",files:[{}]}]);
  assert.equal(html.match(/<details class="library-item"/g).length, 2);
  assert.equal(html.match(/<details class="library-item" open/g).length, 1);
  assert.match(html, /1 file \/ archivo/);
});
