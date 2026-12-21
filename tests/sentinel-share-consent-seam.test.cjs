"use strict";
/* Phase 3 seam 2 (2026-12-21): share consent / privacy ceilings
   extracted to 10h9-sentinel-share-consent.js. Behavior harness:
   private by default, room distribution is only a ceiling, Veil
   overrides, detail fields sanitized to the consented set. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const shareMod = require("../app/js/modules/10h9-sentinel-share-consent.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const api = shareMod.create({
  ownProfileId: () => null,
  cloneJson: helpers.cloneJson, uniq: helpers.uniq,
  isCohost: () => false,
  admissionGate: () => ({ guest: false })
});

test("phase3 seam2: ceiling caps audience, veil and private win", () => {
  assert.equal(api.roomShareCeiling({ distribution: "host" }), "host");
  assert.equal(api.roomShareCeiling({ distribution: "everyone" }), "group");
  const capped = api.normalizeShareConsent(
    { audience: "group", scope: "all", seq: 4 }, { distribution: "host" });
  assert.equal(capped.audience, "private", "group choice fails closed in host-only room");
  const veiled = api.normalizeShareConsent(
    { audience: "group", veiled: true, detailFields: ["about"] },
    { distribution: "everyone" });
  assert.equal(veiled.audience, "private");
  assert.deepEqual(veiled.detailFields, []);
  assert.equal(api.defaultShareConsent().audience, "private");
  assert.equal(api.shareConsentLabel(veiled), "Veiled — private");
});

test("phase3 seam2: detail sanitization keeps only consented fields", () => {
  const out = api.sanitizeProfileDetails(
    { about: " hi ", terms: "x", contact: { email: "a@b.c", "bad key!": "y" } },
    ["about", "contact"]);
  assert.equal(out.about, "hi");
  assert.equal(out.terms, undefined);
  assert.deepEqual(out.contact, { email: "a@b.c" });
});

test("phase3 seam2: room re-exports; bundle order", () => {
  for (const name of ["normalizeShareConsent", "roomShareCeiling",
                      "shareAllowsTopic", "hostLoadClientProfile"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h9-sentinel-share-consent.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h9-sentinel-share-consent\.js/g) || []).length, 2);
});
