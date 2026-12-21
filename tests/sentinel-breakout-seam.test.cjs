"use strict";
/* Phase 3 seam 3 (2026-12-21): breakout planning extracted to
   10h10-sentinel-breakout.js. Behavior harness on the satellite. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const breakoutMod = require("../app/js/modules/10h10-sentinel-breakout.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const store = {};
const api = breakoutMod.create({
  cloneJson: helpers.cloneJson, uniq: helpers.uniq,
  sxLocalStore: () => ({
    get: (k) => store[k] || null,
    set: (k, v) => { store[k] = v; }
  }),
  normalizeShareConsent: room.normalizeShareConsent
});

test("phase3 seam3: balanced split and staged plan round-trip", () => {
  const split = api.balancedSplitKeys(["a", "b", "c", "d", "e"], 2);
  assert.deepEqual(split.groups.flat().sort(), ["a", "b", "c", "d", "e"]);
  assert.ok(split.groups.every((g) => g.length <= 3));
  const plan = api.normalizeStagedGroupPlan({ groups: [["a", "b"], ["c"]] });
  api.saveStagedGroupPlan(plan);
  assert.deepEqual(api.loadStagedGroupPlan(), plan);
  assert.equal(api.BREAKOUT_DEFAULT_SIZE, 10);
  assert.ok(api.GROUP_STRATEGIES.includes("balanced"));
});

test("phase3 seam3: room re-exports; bundle order", () => {
  for (const name of ["normalizeBreakout", "planBreakoutGroups",
                      "breakoutAggregateText"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h10-sentinel-breakout.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h10-sentinel-breakout\.js/g) || []).length, 2);
});
