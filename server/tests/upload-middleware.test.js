const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const express = require("express");

test("receipt and schedule upload filters retain accepted types and size limits", async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), "finance-upload-test-"));
  const previousDir = process.env.UPLOAD_DIR;
  process.env.UPLOAD_DIR = directory;
  const { uploadReceipt, uploadSchedule } = require("../middleware/uploadMiddleware");
  const app = express();
  app.post("/receipt", uploadReceipt.single("receipt"), (req, res) => res.json({ accepted: !!req.file }));
  app.post("/schedule", uploadSchedule.single("file"), (req, res) => res.json({ accepted: !!req.file }));
  app.use((error, req, res, next) => res.status(400).json({ error: error.code || error.message }));
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
    instance.on("error", reject);
  });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previousDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousDir;
    await rm(directory, { recursive: true, force: true });
  });
  async function upload(route, field, name, type, bytes) {
    const form = new FormData();
    form.append(field, new Blob([bytes], { type }), name);
    return fetch(`http://127.0.0.1:${server.address().port}/${route}`, { method: "POST", body: form });
  }
  const receipt = await upload("receipt", "receipt", "receipt.pdf", "application/pdf", "%PDF-1.4");
  assert.equal(receipt.status, 200);
  assert.deepEqual(await receipt.json(), { accepted: true });
  const badReceipt = await upload("receipt", "receipt", "bad.txt", "text/plain", "bad");
  assert.equal(badReceipt.status, 400);
  const largeReceipt = await upload("receipt", "receipt", "large.pdf", "application/pdf", new Uint8Array(5 * 1024 * 1024 + 1));
  assert.equal(largeReceipt.status, 400);
  assert.equal((await largeReceipt.json()).error, "LIMIT_FILE_SIZE");
  const schedule = await upload("schedule", "file", "schedule.csv", "text/csv", "Date,Hours\n2027-01-01,8");
  assert.equal(schedule.status, 200);
  assert.deepEqual(await schedule.json(), { accepted: true });
  const badSchedule = await upload("schedule", "file", "schedule.png", "image/png", "bad");
  assert.equal(badSchedule.status, 400);
});
