"use strict";
/* Phase 3 pulse render seam (2026-12-22): profile heat, pulse
   sliders and depth control extracted from the room module. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const pulse = require(
  "../app/js/modules/10h25-sentinel-pulse-render.js").create({
    esc,
    ownProfileHeat: (s) => s.heat || null,
    depthValue: (v) => (v == null ? null : v)
  });

test("profile heat: none, veiled, aggregate", () => {
  assert.equal(pulse.profileHeatHtml({}), "");
  const veiled = pulse.profileHeatHtml({ veil: true,
    heat: { noun: "Heat", zone: "warm" } });
  assert.match(veiled, /data-room-profile-heat/);
  assert.match(veiled, /never leaves this device/);
  const open = pulse.profileHeatHtml(
    { heat: { noun: "Heat", zone: "warm", isGroup: true } });
  assert.match(open, /anonymous aggregate only/);
  assert.match(open, /group level, lower of members/);
});

test("endurance noun + thumb colors", () => {
  assert.equal(pulse.pulseEnduranceNoun(), "Capacity");
  assert.equal(pulse.pulseThumbColor(null),
    "var(--line-strong)");
  assert.equal(pulse.pulseThumbColor(-50), "var(--red-deep)");
  assert.equal(pulse.pulseThumbColor(50), "var(--green-deep)");
  assert.equal(pulse.pulseThumbColor(0), "var(--curious)");
});

test("pulse slider: unset and set", () => {
  const unset = pulse.pulseSliderHtml({ myPulse: {} },
    "enjoyment", "Enjoyment", "Low", "High");
  assert.match(unset, /data-room-pulse-item="enjoyment"/);
  assert.match(unset, /<em>not set<\/em>/);
  assert.match(unset, /class="is-unrated"/);
  const set = pulse.pulseSliderHtml(
    { myPulse: { enjoyment: 35 } },
    "enjoyment", "Enjoyment", "Low", "High");
  assert.match(set, /data-room-pulse="enjoyment" value="35"/);
  assert.doesNotMatch(set, /is-unrated/);
});

test("depth control: unset defaults to middle level", () => {
  const unset = pulse.depthControlHtml({ myPulse: {} });
  assert.match(unset, /data-room-depth value="3"/);
  assert.match(unset, /<em>not set<\/em>/);
  const set = pulse.depthControlHtml(
    { myPulse: { depth: 4 } });
  assert.match(set, /data-room-depth value="4"/);
  assert.match(set, /Rigorous/);
});

test("bundle order + body moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py",
    "utf8");
  assert.equal(bundle.split(
    '"10h25-sentinel-pulse-render.js"').length - 1, 2);
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.match(room, /_sentinelPulseRenderApi\.pulseSliderHtml/);
  assert.doesNotMatch(room, /data-room-profile-heat/);
  assert.doesNotMatch(room, /outline-trilinear-slider-row/);
  /* setDepth, the action: lost/pulse seam 10h51. */
  assert.match(fs.readFileSync(
    "app/js/modules/10h51-sentinel-lost-pulse.js", "utf8"),
    /function setDepth\(value\)/);
});
