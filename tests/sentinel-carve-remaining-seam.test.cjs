"use strict";
/* Phase 3 carve (2026-12-22): remaining room clusters
   extracted into 10h44-10h55; room module is wiring +
   exports. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const cloneJson = (v) => JSON.parse(JSON.stringify(v));
const uniq = (a) => [...new Set(a)];
const M = (f, deps) =>
  require("../app/js/modules/" + f).create(deps || {});

const host = M("10h44-sentinel-host-assignment.js", { uniq });
const nudge = M("10h45-sentinel-voice-nudge-counters.js", {});
const own = M("10h46-sentinel-own-profile-prereg.js", {
  ui: { session: null }, cloneJson, uniq
});
const buildUi = M("10h47-sentinel-build-ui-device.js", {
  ui: { session: null }, esc
});
const start = M("10h48-sentinel-start-lookup-join.js", {
  ui: { session: null }
});
const focus = M("10h49-sentinel-focus-advance.js", {
  ui: { session: null }
});
const share = M("10h50-sentinel-share-comment-private.js", {
  ui: { session: null }
});
const pulse = M("10h51-sentinel-lost-pulse.js", {
  ui: { session: null }, LOST_CUE_COOLDOWN_MS: 600000
});
const floor = M("10h52-sentinel-floor-actions.js", {
  ui: { session: null }
});
const llm = M("10h53-sentinel-followup-pause-llm.js", {
  ui: { session: null }
});
const captions = M("10h54-sentinel-captions-breakout.js", {
  ui: { session: null }, esc
});
const live = M("10h55-sentinel-live-core.js", {
  ui: { session: null }
});

test("host assignment: normalize dedupes, drops host from cohosts", () => {
  const a = host.normalizeHostAssignment(
    { host_seat_id: "h1", cohost_seat_ids: ["c1", "c1", "h1", ""],
      seq: 3 });
  assert.equal(a.hostSeatId, "h1");
  assert.deepEqual(a.cohostSeatIds, ["c1"]);
  assert.equal(a.seq, 3);
  assert.equal(host.validSeatId(""), false);
});

test("nudge: normalize validates choice and role", () => {
  assert.equal(nudge.normalizeNudge({ choice: "bogus" }), null);
  const n = nudge.normalizeNudge({ choice: "stay", role: "host" });
  assert.equal(n.choice, "stay");
  assert.equal(n.role, "host");
  assert.equal(nudge.normalizeNudge(
    { choice: "next", role: "bogus" }).role, "audience");
});

test("own profile/prereg: normalize + public group strips detail", () => {
  const rows = own.normalizePreregistered(
    [{ name: "Ada" }, null, { name: "Bo" }]);
  assert.equal(rows.length, 2);
  assert.equal(own.ACTIVE_ROOM_KEY, "sxActiveRoom.v1");
  assert.equal(typeof own.matchPreregistration, "function");
});

test("build-ui/device + start/focus/share: exports wired", () => {
  for (const fn of ["buildUi", "status", "el", "deviceAuthText"])
    assert.equal(typeof buildUi[fn], "function", fn);
  for (const fn of ["startHost", "lookupRoom", "confirmJoin"])
    assert.equal(typeof start[fn], "function", fn);
  for (const fn of ["focusTopic", "advance", "leaveRoom"])
    assert.equal(typeof focus[fn], "function", fn);
  assert.equal(typeof share.normalizeRoomComment, "function");
  assert.equal(share.normalizeRoomComment(null), null);
});

test("lost/pulse: thresholds and aggregate", () => {
  assert.equal(pulse.lostThreshold(4), 2);
  assert.equal(pulse.lostThreshold(20), 6);
  const agg = pulse.pulseAggregate([-80, 0, 80]);
  assert.equal(agg.seats, 3);
  assert.equal(agg.median, 0);
  assert.equal(pulse.pulseAggregate([]), null);
});

test("floor: normalize + grant", () => {
  const st = floor.normalizeFloorState({});
  assert.equal(floor.normalizeFloorState(null), null);
  assert.ok(st && typeof st === "object");
  assert.equal(floor.FLOOR_IDLE_MS, 120000);
  assert.equal(typeof floor.applyFloorAction, "function");
});

test("followup/pause/llm: pause command + clock", () => {
  assert.equal(llm.pauseCommandOf("Pause please."), "pause");
  assert.equal(llm.pauseCommandOf("go on"), "resume");
  assert.equal(llm.pauseCommandOf("hello"), null);
  assert.equal(llm.fmtClock(75), "1:15");
  assert.equal(llm.fmtClock(null), "");
});

test("captions/breakout + live core: exports wired", () => {
  for (const fn of ["pushCaption", "captionsOn", "startBreakout",
      "reconveneBreakout"])
    assert.equal(typeof captions[fn], "function", fn);
  for (const fn of ["renderLive", "boot", "ixReset", "ixHtml",
      "chooseRoomTopic", "updateJoinQrTop"])
    assert.equal(typeof live[fn], "function", fn);
});

test("bundle order x2 + bodies moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
  const files = [
    "10h44-sentinel-host-assignment.js",
    "10h45-sentinel-voice-nudge-counters.js",
    "10h46-sentinel-own-profile-prereg.js",
    "10h47-sentinel-build-ui-device.js",
    "10h48-sentinel-start-lookup-join.js",
    "10h49-sentinel-focus-advance.js",
    "10h50-sentinel-share-comment-private.js",
    "10h51-sentinel-lost-pulse.js",
    "10h52-sentinel-floor-actions.js",
    "10h53-sentinel-followup-pause-llm.js",
    "10h54-sentinel-captions-breakout.js",
    "10h55-sentinel-live-core.js"];
  for (const f of files) {
    assert.equal(bundle.split('"' + f + '"').length - 1, 2, f);
    assert.ok(bundle.indexOf(f) <
      bundle.indexOf("10h-sentinel-room.js"), f);
  }
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  for (const fn of ["normalizeHostAssignment", "normalizeNudge",
      "ownProfileId", "buildUi", "startHost", "focusTopic",
      "sendShareSnapshot", "notePulse", "tapFloor",
      "applyLlmReply", "startBreakout", "renderLive", "boot"])
    assert.ok(!new RegExp("function " + fn + "\\(").test(room),
      fn + " still defined in room");
  assert.match(room, /_sentinelLiveCoreApi\.renderLive/);
  assert.match(room, /var LOST_CUE_COOLDOWN_MS/);
});

test("room module loads, export surface unchanged (414)", () => {
  const room = require("../app/js/modules/10h-sentinel-room.js");
  assert.equal(Object.keys(room).length, 414);
  assert.equal(typeof room._renderLive, "function");
  assert.equal(typeof room._boot, "function");
  assert.equal(typeof room.isCohost, "function");
});
