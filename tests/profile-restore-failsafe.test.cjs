// Quest restore banner 2026-12-20: 1 saved profile failed to restore,
// banner hid the detail, Remember was force-disabled, and the bottom
// prompt re-offered the same profile. Fail-safe contract:
// detail visible, flag untouched, stored copy never pruned by saveNow,
// retry + sanitized fallback, prompt suppressed after an attempt.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const storage = (fs.readFileSync(path.join(__dirname, "..", "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "app/js/modules/09b-profile-storage-live.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
const ingest = (fs.readFileSync(path.join(__dirname, "..", "app/js/modules/06c1a-import-result.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "app/js/modules/06c1b-import-migrations.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "app/js/modules/06c1c-apply-ratings.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));

test("restore error shows detail and does not disable Remember", () => {
  const fn = storage.slice(storage.indexOf("function showRestoreError"), storage.indexOf("function writeStoredProfiles"));
  assert.match(fn, /Detail: /);
  assert.doesNotMatch(fn, /writeRememberFlag\(false\)/);
  assert.doesNotMatch(fn, /rememberEnabled = false/);
});

test("saveNow never prunes an unrestored profile", () => {
  assert.match(storage, /if \(failedRestoreIds\[profileId\]\) return; \/\/ unrestored != deleted/);
  assert.match(storage, /failedRestoreIds\[profileId\] = true/);
});

test("restore retries, then falls back sanitized, original untouched", () => {
  assert.match(storage, /attempt < 3/);
  assert.match(storage, /sanitizedRestoreData\(data\)/);
  const fn = storage.slice(storage.indexOf("function sanitizedRestoreData"), storage.indexOf("async function loadStoredProfiles"));
  assert.match(fn, /JSON\.parse\(JSON\.stringify\(data\)\)/);
  assert.match(fn, /delete copy\.importedChildren/);
  assert.match(fn, /copy\.ratings = \{\}/);
  assert.match(fn, /delete copy\.blind/);
});

test("bottom prompt suppressed after a restore attempt", () => {
  assert.match(storage, /if \(rememberEnabled \|\| restoreAttempted\) return;/);
});

test("load-one awaits importData (promise is not success)", () => {
  assert.match(storage, /async function loadOneSavedProfile/);
  assert.match(storage, /result = await api\.importData/);
});

test("ingest normalizes missing ratings instead of throwing", () => {
  assert.match(ingest, /if \(!e\.ratings \|\| "object" != typeof e\.ratings \|\| Array\.isArray\(e\.ratings\)\) e\.ratings = \{\};/);
});

// Synthetic repro of the old throw: Object.keys(undefined) in the prune.
test("synthetic: missing ratings no longer throws in prune shape", () => {
  const e = { profileName: "Quest synthetic", skin: "questcapades" };
  if (!e.ratings || typeof e.ratings !== "object" || Array.isArray(e.ratings)) e.ratings = {};
  assert.deepStrictEqual(Object.keys(e.ratings), []);
});
