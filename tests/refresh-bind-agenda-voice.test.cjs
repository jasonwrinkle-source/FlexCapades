"use strict";
/* Jason, 2026-12-21: refresh kept room+LiveKit but orphaned the
   facilitator chat bind; agenda bound/topped-up after binding
   stayed 0 facilitator-side; voice before bind never reached
   the facilitator. */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const store = new Map();
global.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const room = require("../app/js/modules/10h-sentinel-room.js");
const src = fs.readFileSync(path.join(__dirname,
  "../app/js/modules/10h-sentinel-room.js"), "utf8");

// Binding record is room-keyed; wrong room / cleared = no restore.
assert.strictEqual(room.readMcpBinding("AB2C"), null);
store.set(room.MCP_BIND_KEY, JSON.stringify({
  v: 1, roomCode: "AB2C", bindingId: "b1", hostSecret: "s3cret00",
  bindingCode: "code1", ts: Date.now(),
}));
assert.strictEqual(room.readMcpBinding("AB2C").bindingId, "b1");
assert.strictEqual(room.readMcpBinding("ZZZZ"), null,
  "binding never crosses rooms");
room.clearMcpBinding();
assert.strictEqual(room.readMcpBinding("AB2C"), null);

// Wiring pins.
assert.match(src, /persistMcpBinding\(\);\s*\n\s*relayVoiceConsent\(s\);/,
  "create persists + relays binding to voice");
assert.match(src, /restoreMcpBinding\(\);\s*\n\s*renderLive\(\);/,
  "host restore reattaches binding");
assert.match(src, /forwardAgendaToMcp\(\);\s*\n\s*renderLive\(true\);/,
  "agenda bind forwards to facilitator");
assert.match(src, /forwardAgendaToMcp\(\);[\s\S]{0,400}m\.inFlight = true;/,
  "poll forwards agenda top-ups");
assert.match(src, /mcp_binding: bind/, "voice update carries binding");

// LiveKit facilitator survives refresh/reconnect (Jason, 2026-12-21).
assert.match(src, /RoomEvent\.Disconnected/,
  "LiveKit disconnect handled, stale room cleared for rejoin");
assert.match(src, /vr\.manualLeave = true/,
  "manual leave does not auto-rejoin");
assert.match(src, /_voiceAutoJoinAt/,
  "auto-join guard is a retry throttle, not one-shot");
assert.match(src, /sxFacilitatorBridge\.v1/,
  "facilitator bridge-on persisted per room");
assert.match(src, /facilitatorBridgeWanted\(s\.code\)/,
  "bridge auto-restarts after refresh when voice returns");
assert.match(src, /addEventListener\("online"/,
  "network return reattaches binding + voice");

// Worker: voice turns queue before bind, flush after.
const { FacilitatorSession } = require("../steward-livekit/src/session.js");
(async () => {
  const sent = [];
  const s = new FacilitatorSession({
    room: "AB2C", scope: "whole", skin: "questcapades",
    fetchImpl: async (url, opts) => {
      sent.push(JSON.parse(opts.body));
      return { ok: true, json: async () => ({ ok: true }) };
    },
  });
  s.queueVoiceTurn("Jason", "hello before bind", false);
  await new Promise((r) => setTimeout(r, 10));
  assert.strictEqual(sent.length, 0, "queued, not dropped");
  assert.strictEqual(s.voiceQueue.length, 1);
  s.setMcpBinding({ binding_id: "b1", host_secret: "s3cret00" });
  await new Promise((r) => setTimeout(r, 10));
  assert.strictEqual(sent.length, 1, "flushes on bind");
  assert.strictEqual(sent[0].action, "host_comment");
  assert.strictEqual(sent[0].text, "hello before bind");
  assert.strictEqual(s.voiceQueue.length, 0);
  console.log("refresh-bind-agenda-voice ok");
})().catch((e) => { console.error(e); process.exit(1); });

/* Facilitator assignment heartbeat: relay must repeat while
   host voice is on, or the 15-min assignment expiry leaves
   the facilitator deaf in a quiet/refreshed room. */
assert(src.includes("assignment heartbeat"),
  "assignment heartbeat present");
assert(src.includes("ui._voiceRelayTimer") &&
  src.includes("240000"),
  "heartbeat timer re-relays every 4 minutes");
assert(src.includes("relayVoiceConsent(cur)"),
  "heartbeat relays for the current host session");
