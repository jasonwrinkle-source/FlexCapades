"use strict";
/* Phase 3 group overlay render seam (2026-12-22): group-shared
   positions overlay extracted from the room module. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const overlay = require(
  "../app/js/modules/10h24-sentinel-group-overlay-render.js").create({
    ui: { session: null, root: null }, esc,
    sanitizeRatingForSteward: (r) => r,
    flankLabels: () => ["Give", "Receive"],
    agendaTopicIds: () => ["t1"],
    normalizeShareConsent: (share) => share ||
      { audience: "group", veiled: false },
    shareScopeAllows: () => true,
    ownSharedRatings: () => ({ t1: { give: 40 } }),
    topicLabel: (id) => "Topic " + id
  });
const host = { role: "host", admitted: true, me: "a",
  share: { audience: "group", veiled: false },
  info: {}, focus: { topicId: "t1" }, step: -1, questions: [],
  members: {
    a: { admitted: true, share: { audience: "group" },
      ratings: {} },
    b: { admitted: true, share: { audience: "group" },
      ratings: { t1: { give: 80 } } },
    c: { admitted: true, veil: true,
      share: { audience: "group" },
      ratings: { t1: { give: -90 } } }
  } };

test("flatten leaves: flank labels, numbers only", () => {
  const leaves = overlay.flattenRatingLeaves(
    { give: 40, receive: "x", nested: { a: 5 } },
    ["Advocacy", "Receptivity"]);
  assert.deepEqual(leaves, [
    { path: "Give", value: 40 },
    { path: "nested · Advocacy", value: 5 }]);
});

test("build overlay: group opt-ins only, Veiled excluded", () => {
  const built = overlay.buildGroupOverlay(host);
  assert.equal(built.contributors, 2);
  const t1 = built.topics[0];
  assert.equal(t1.label, "Topic t1");
  assert.equal(t1.contributors, 2);
  assert.equal(t1.series[0].path, "Give");
  assert.deepEqual(t1.series[0].values, [40, 80]);
  assert.equal(t1.series[0].mean, 60);
});

test("overlay html: section, mean tick, empty state", () => {
  const html = overlay.groupOverlayHtml(host);
  assert.match(html, /data-room-group-overlay/);
  assert.match(html, /2 sharing with the group/);
  assert.match(html, /n=2 · mean 60/);
  assert.equal(overlay.groupOverlayHtml(
    { role: "guest", admitted: false }), "");
  const empty = overlay.groupOverlayTopicHtml(
    { label: "Solo", series: [] });
  assert.match(empty, /No group-shared positions on Solo yet/);
});

test("multi-pole topic: per-pole readout rows not rendered", () => {
  // Jason 2026-12-25, Teleocapades Reasons to take the next
  // step (diamond, 4 poles): ~16 advocacy/receptivity pole
  // rows below the radar, no control surface. Header stays.
  const poles = ["enjoyment-along-the-way", "chosen-responsibility",
    "inner-demand", "external-incentive"];
  const series = [];
  for (const flank of ["Advocacy", "Receptivity"]) {
    for (const p of poles) series.push({ path: flank + " · " + p,
      values: [40], n: 1, mean: 40, min: 40, max: 40 });
    series.push({ path: flank + " · intensity",
      values: [40], n: 1, mean: 40, min: 40, max: 40 });
  }
  const html = overlay.groupOverlayTopicHtml(
    { label: "Reasons to take the next step", contributors: 1, series });
  assert.match(html, /Reasons to take the next step/);
  assert.match(html, /1 group-shared position/);
  assert.doesNotMatch(html, /data-room-overlay-series/);
  assert.doesNotMatch(html, /chosen-responsibility/);
  // A 2-pole topic keeps its rows.
  const two = overlay.groupOverlayTopicHtml({ label: "Pair",
    contributors: 1, series: [
      { path: "Advocacy · left", values: [10], n: 1, mean: 10, min: 10, max: 10 },
      { path: "Advocacy · right", values: [20], n: 1, mean: 20, min: 20, max: 20 },
      { path: "Advocacy · intensity", values: [20], n: 1, mean: 20, min: 20, max: 20 }
    ] });
  assert.match(two, /data-room-overlay-series/);
});

test("summary tip + panel update no-ops without root", () => {
  const tip = overlay.groupPositionsSummaryTip(
    [{ contributors: 2, series: [{ mean: 60, min: 40, max: 80 }] },
     { contributors: 0, series: [] }]);
  assert.match(tip, /1 of 2 other topics/);
  assert.match(tip, /row means 60 to 60, spread 40 to 80/);
  overlay.updateGroupOverlayPanel();
});

test("bundle order + body moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py",
    "utf8");
  assert.equal(bundle.split(
    '"10h24-sentinel-group-overlay-render.js"').length - 1, 2);
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.match(room, /_sentinelGroupOverlayRenderApi\.groupOverlayHtml/);
  assert.doesNotMatch(room, /No group-shared positions on/);
  assert.doesNotMatch(room, /data-room-overlay-series/);
});
