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
