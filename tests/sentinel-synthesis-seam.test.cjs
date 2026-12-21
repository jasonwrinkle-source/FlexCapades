"use strict";
/* Phase 3 seam 4 (2026-12-21): breakout synthesis + decision
   protocol extracted to 10h11-sentinel-synthesis.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const synthMod = require("../app/js/modules/10h11-sentinel-synthesis.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const api = synthMod.create({
  ui: { session: null }, esc: helpers.esc, randId: helpers.randId,
  admittedCount: () => 0, advance: () => {}, directPeer: () => null,
  mcpPost: () => {}, renderLive: () => {}, status: () => {}
});

test("phase3 seam4: decision stages and carryback normalization", () => {
  assert.ok(api.DECISION_STAGES.length >= 2);
  assert.equal(api.normalizeDecisionState(null), null);
  const theme = api.normalizeCarrybackTheme(
    { id: "t1", consented: true, text: "  we agree  ",
      stance: api.CARRYBACK_STANCES[0] });
  assert.ok(theme && theme.text.includes("we agree"));
  assert.equal(typeof api.carrybackSynthesisText([theme]), "string");
});

test("phase3 seam4: room re-exports; bundle order", () => {
  for (const name of ["normalizeDecisionState", "breakoutDecisionHtml"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h11-sentinel-synthesis.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h11-sentinel-synthesis\.js/g) || []).length, 2);
});
