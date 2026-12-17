const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const app = fs.readFileSync(require.resolve("../script.js"), "utf8");
const functions = app.slice(app.indexOf("const trainingBucket ="), app.indexOf("async function saveTrainingCourse()"));

test("uploads large training files, retaining only their storage reference", async () => {
  const file = { name: "Training.MP4", size: 60 * 1024 * 1024 };
  let sent;
  const result = await vm.runInNewContext(functions + '\nuploadTrainingAttachments([file], "VALOR")', {
    file,
    navigator: { onLine: true },
    crypto: { randomUUID: () => "file-id" },
    cloud: { storage: { from(bucket) {
      assert.equal(bucket, "crewforge-training");
      return { async upload(path, body, options) {
        sent = body;
        assert.equal(path, "VALOR/file-id.mp4");
        assert.equal(options.contentType, "video/mp4");
        assert.equal(options.upsert, false);
        return {};
      } };
    } } }
  });
  assert.equal(sent, file);
  assert.equal(result[0].storagePath, "VALOR/file-id.mp4");
  assert.equal(result[0].size, file.size);
  assert.equal(result[0].dataUrl, undefined);
});

test("opens uploaded resources from shared courses without a workspace", async () => {
  const file = { id: "file", storagePath: "VALOR/file.pdf", mime: "application/pdf" };
  const course = { id: "course", files: [file] };
  const state = { trainingCourses: [] };
  const opened = [];
  const downloads = [];
  const notices = [];
  const context = vm.createContext({
    state, publicTrainingId: "course", publicTrainingCourse: course,
    trainingBucket: "crewforge-training", navigator: { onLine: true },
    showToast: (message) => notices.push(message),
    window: { open: () => ({ location: { replace: (url) => opened.push(url) }, close() {} }) },
    document: { createElement: () => ({ click() { downloads.push([this.href, this.download]); } }) },
    cloud: { storage: { from(bucket) {
      assert.equal(bucket, "crewforge-training");
      return { async createSignedUrl(path) {
        assert.equal(path, "VALOR/file.pdf");
        return { data: { signedUrl: "https://example.test/signed-file" } };
      } };
    } } }
  });
  const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));
  vm.runInContext(section("async function openTrainingAttachment", "async function deleteTrainingFile") +
    section("function getPublicTrainingCourse", "function renderPublicTraining"), context);

  await context.openTrainingAttachment("course", "file", true);
  assert.deepEqual(opened, ["https://example.test/signed-file"]);
  await context.openTrainingAttachment("another-course", "file", true);
  assert.equal(opened.length, 1);
  state.trainingCourses.push(course);
  await context.openTrainingAttachment("course", "file");
  assert.equal(opened.length, 2);

  course.files.push({ id: "legacy", name: "legacy.pdf", dataUrl: "data:application/pdf;base64,AAAA" });
  await context.openTrainingAttachment("course", "legacy", true);
  assert.deepEqual(downloads, [["data:application/pdf;base64,AAAA", "legacy.pdf"]]);
  await context.openTrainingAttachment("course", "missing", true);
  assert.match(notices[0], /unavailable/);
});
