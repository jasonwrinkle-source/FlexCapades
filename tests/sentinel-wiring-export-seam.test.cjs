"use strict";
/* Phase 3 carve (2026-12-22): seam wiring extracted into
   four scope-threading stages (10h56-10h59) and the export
   api object into 10h60; room module only threads the
   scope, publishes the api, and boots. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const STAGES = ["10h56-sentinel-wiring-a.js",
  "10h57-sentinel-wiring-b.js", "10h58-sentinel-wiring-c.js",
  "10h59-sentinel-wiring-d.js"];

test("wiring stages thread one scope; export api unchanged (420)", () => {
  const scope = {};
  for (const f of STAGES)
    require("../app/js/modules/" + f).create(scope);
  assert.equal(typeof scope.ui, "object");
  assert.equal(scope.ui.session, null);
  assert.equal(typeof scope.esc, "function");
  assert.equal(typeof scope.renderLive, "function");
  assert.equal(typeof scope.boot, "function");
  assert.equal(typeof scope.cueRoomStart, "function");
  assert.equal(typeof scope.syncRoomStore, "function");
  const api = require("../app/js/modules/10h60-sentinel-export-api.js")
    .create(scope);
  assert.equal(Object.keys(api).length, 420);
  assert.equal(api._ui, scope.ui);
  assert.equal(api.roomStore, scope.roomStore);
  assert.deepEqual(Object.keys(api.domains),
    ["store", "session", "hostSeat", "mcp", "voice", "agenda", "breakout"]);
  assert.equal(api.MCP_ROOM_URL, "https://capades.io/mcp/room");
  assert.equal(api.FREE_JOINERS, 5);
  assert.equal(typeof api.Session, "function");
  assert.equal(typeof api.copyPromptForAi, "function");
});

test("room module loads; export surface unchanged (420)", () => {
  const room = require("../app/js/modules/10h-sentinel-room.js");
  assert.equal(Object.keys(room).length, 420);
  assert.equal(typeof room._renderLive, "function");
  assert.equal(typeof room._boot, "function");
  assert.equal(typeof room.roomStore.subscribe, "function");
});

test("bundle order x2; wiring/api bodies moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const f of STAGES.concat("10h60-sentinel-export-api.js")) {
    assert.equal(bundle.split('"' + f + '"').length - 1, 2, f);
    assert.ok(bundle.indexOf(f) <
      bundle.indexOf("10h-sentinel-room.js"), f);
  }
  const room = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  assert.ok(room.split("\n").length < 200, "room is threading + boot");
  assert.doesNotMatch(room, /_sentinelLiveCoreApi\.renderLive/);
  assert.doesNotMatch(room, /copyPromptForAi: function/);
  const wiringD = fs.readFileSync(
    "app/js/modules/10h59-sentinel-wiring-d.js", "utf8");
  assert.match(wiringD, /_sentinelLiveCoreApi\.renderLive/);
  const exportApi = fs.readFileSync(
    "app/js/modules/10h60-sentinel-export-api.js", "utf8");
  assert.match(exportApi, /copyPromptForAi: function/);
});
