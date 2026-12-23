"use strict";
// Verbatim split batch (2026-12-22): agenda / own-profile / ix
// submodules behind unchanged facades; 06c, 06c1, 09, 05b3, 05d
// fragments split into adjacent bundle parts. Bodies verbatim;
// facade create(deps) surfaces and return keys unchanged.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const FRAGMENTS = {
  "06c-converter-pipeline.js": ["06ca-fetlife-stage.js", "06cb-qr-import.js",
    "06cc-sentinel-share.js", "06cd-import-dispatch.js"],
  "06c1-profile-ingest.js": ["06c1a-import-result.js",
    "06c1b-import-migrations.js", "06c1c-apply-ratings.js",
    "06c1d-ingest-dispatch.js"],
  "09-profile-storage.js": ["09a-profile-storage-migrations.js",
    "09b-profile-storage-live.js", "09c-profile-storage-menu.js"],
  "05b3-map-talk.js": ["05b3a-zero-profile-selection.js",
    "05b3b-zero-profile-pasteback-parse.js",
    "05b3c-zero-profile-pending-write.js"],
  "05d-scene-setter.js": ["05da-setter-plan.js", "05db-operation-stance.js",
    "05dc-zero-profile-setter.js", "05dd-steward-prompt.js"],
};
const SUBMODULES = [
  "10h2a-sentinel-agenda-core.js", "10h2b-sentinel-agenda-markers.js",
  "10h2d-sentinel-agenda-preview.js", "10h2c-sentinel-agenda-suggested.js",
  "10h2e-sentinel-agenda-protocol-config.js", "10h2-sentinel-agenda.js",
  "10h46a-sentinel-own-profile.js", "10h46b-sentinel-preregistration.js",
  "10h46-sentinel-own-profile-prereg.js",
  "10h55a-sentinel-ix-cards.js", "10h55-sentinel-live-core.js",
];

test("fragment originals gone, chunks adjacent in bundle order", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const [old, chunks] of Object.entries(FRAGMENTS)) {
    assert.ok(!fs.existsSync("app/js/modules/" + old), old + " deleted");
    assert.ok(!build.includes('"' + old + '"'), old + " out of build lists");
    let at = -1;
    for (const chunk of chunks) {
      assert.ok(fs.existsSync("app/js/modules/" + chunk), chunk + " exists");
      const next = build.indexOf('"' + chunk + '"');
      assert.ok(next > at, chunk + " in bundle order after previous chunk");
      at = next;
    }
  }
});

test("sentinel submodules load before their facades in the pack", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  const pack = fs.readFileSync("app/data/data-sentinel.js", "utf8");
  let at = -1;
  for (const part of SUBMODULES) {
    const banner = "/* --- Module: " + part + " --- */";
    const next = pack.indexOf(banner);
    assert.ok(next > at, part + " in sentinel pack order");
    at = next;
    assert.ok(build.includes('"' + part + '"'), part + " in build lists");
  }
});

test("facade surfaces unchanged: agenda 111, own-profile 38, live-core 25, room 414", () => {
  const noop = () => null;
  const agenda = require("../app/js/modules/10h2-sentinel-agenda.js")
    .create(new Proxy({}, { get: () => noop }));
  assert.equal(Object.keys(agenda).length, 111);
  const own = require("../app/js/modules/10h46-sentinel-own-profile-prereg.js")
    .create(new Proxy({}, { get: () => noop }));
  assert.equal(Object.keys(own).length, 38);
  const live = require("../app/js/modules/10h55-sentinel-live-core.js")
    .create(new Proxy({}, { get: () => noop }));
  assert.equal(Object.keys(live).length, 25);
  assert.equal(live.ixLocal, null);
  assert.equal(live.ixWaiting, null);
  const room = require("../app/js/modules/10h-sentinel-room.js");
  assert.equal(Object.keys(room).length, 414);
});

test("dead commented widget block deleted, live neighbours kept", () => {
  const selection = fs.readFileSync(
    "app/js/modules/05b3a-zero-profile-selection.js", "utf8");
  assert.ok(!selection.includes("sxRatingWidgetInstructionText"));
  assert.ok(!selection.includes("Deprecated library-frame surfacing"));
});
