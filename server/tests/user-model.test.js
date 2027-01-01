const { test } = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");

test("Mongoose save middleware hashes changed passwords only and supports OAuth accounts", async (t) => {
  // Exercise actual Mongoose save middleware; replace only database I/O.
  t.mock.method(User.collection, "insertOne", async (doc) => ({
    acknowledged: true, insertedId: doc._id,
  }));
  t.mock.method(User.collection, "updateOne", async () => ({
    acknowledged: true, matchedCount: 1, modifiedCount: 1,
  }));
  const user = new User({ email: "test@example.invalid", password: "original-password" });
  await user.save();
  assert.notEqual(user.password, "original-password");
  assert.equal(await user.comparePassword("original-password"), true);
  assert.equal(user.tokenVersion, 1);
  const hashedPassword = user.password;
  user.firstName = "Test";
  await user.save();
  assert.equal(user.password, hashedPassword);
  assert.equal(user.tokenVersion, 1);
  user.password = "changed-password";
  await user.save();
  assert.equal(await user.comparePassword("original-password"), false);
  assert.equal(await user.comparePassword("changed-password"), true);
  assert.equal(user.tokenVersion, 2);
  const oauthUser = new User({ email: "oauth@example.invalid" });
  await oauthUser.save();
  assert.equal(oauthUser.password, undefined);
  assert.equal(oauthUser.tokenVersion, 0);
  assert.equal(await oauthUser.comparePassword("any-password"), false);
});
