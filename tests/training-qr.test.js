const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const encoder = fs.readFileSync(require.resolve("../vendor/training-qr.min.js"), "utf8");

function setup(publishError = "") {
  const calls = [];
  const page = { document: { body: {} } };
  const context = vm.createContext({
    URL, TextEncoder, console, escapeHtml: String,
    window: {
      location: { href: "https://crewforgeapp.com/?unrelated=1#library" },
      open() { calls.push("open"); return page; }
    },
    state: { companyCode: "VALOR", trainingCourses: [{ id: "course-1", title: "Rigging" }] },
    async publishTrainingShare(course, company) {
      calls.push(["publish", course.id, company]);
      return publishError;
    },
    writePrintDocument(title, body, target) {
      calls.push("print");
      Object.assign(target, { title, body });
    }
  });
  const fn = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));
  vm.runInContext(encoder + "\n" +
    fn("function trainingShareUrl", "function trainingTemplateType") +
    fn("async function showTrainingAccess", "async function deleteTrainingCourse"), context);
  return { context, calls, page };
}

test("the course share sheet publishes first and renders a local QR and matching link", async () => {
  const { context, calls, page } = setup();
  const url = "https://crewforgeapp.com/?training=course-1";
  await context.showTrainingAccess("course-1");
  assert.deepEqual(calls, ["open", ["publish", "course-1", "VALOR"], "print"]);
  assert.match(page.title, /Rigging/);
  assert.ok(page.body.includes('href="' + url + '"'));
  const expected = await context.TrainingQRCode.toString(url, { margin: 4, errorCorrectionLevel: "M" });
  assert.match(expected, /<svg[^>]+viewBox=/);
  assert.ok(page.body.includes(expected));
});

test("a publish failure shows an error instead of an unusable QR", async () => {
  const { context, calls, page } = setup("Not permitted");
  await context.showTrainingAccess("course-1");
  assert.deepEqual(calls, ["open", ["publish", "course-1", "VALOR"]]);
  assert.match(page.document.body.textContent, /Could not publish.*Not permitted/);
});
