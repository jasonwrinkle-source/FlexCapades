"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { WorkerManager, pollAssignments } = require("../src/worker.js");
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function mintJwt(room, scope) {
  return b64u({ alg: "HS256" }) + "." + b64u({
    sub: "agent-" + scope, exp: Math.floor(Date.now() / 1000) + 3600,
    video: { roomJoin: true, room: `capades-${room}-${scope}`,
      canPublish: true, canSubscribe: true, canPublishData: false,
      canPublishSources: ["microphone"], canUpdateOwnMetadata: false } }) + ".sig";
}
function manager() {
  return new WorkerManager({ log: () => {},
    adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {} }),
    fetchImpl: async (url, opts) => {
      const body = JSON.parse(opts.body);
      assert.strictEqual(body.action, "join_token");
      return { ok: true, json: async () => ({ ok: true,
        livekit_url: "wss://example.livekit.cloud",
        token: mintJwt("K7QX", "whole"), voice_room: "capades-K7QX-whole",
        scope: "whole", identity: "agent-whole",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        capability_next: "next-cap" }) };
    } });
}
test("feed poll claims assignment, starts session, consent default off", async () => {
  const m = manager();
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    assert.strictEqual(body.action, "assignment_poll");
    assert.ok(body.worker_key.length >= 20);
    return { ok: true, json: async () => ({ ok: true, server_time: 123,
      assignments: [{ room: "K7QX", scope: "whole", skin: "quest",
        capability: "agent-cap",
        seats: { "seat-a": { consentGranted: true },
                 "seat-b": { consentGranted: false } } }],
      updates: [] }) };
  };
  const r = await pollAssignments(m, { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1", fetchImpl });
  assert.strictEqual(r.started, 1);
  assert.strictEqual(r.serverTime, 123);
  const entry = m.sessions.get("K7QX:whole");
  assert.ok(entry);
  assert.strictEqual(entry.seatMeta["seat-a"].consentGranted, true);
  assert.strictEqual(entry.seatMeta["seat-b"].consentGranted, false);
  await m.stopAll();
});
test("feed update revokes consent live and cancel stops session", async () => {
  const m = manager();
  await m.start({ room: "K7QX", scope: "whole", skin: "quest",
    capability: "agent-cap", tokenUrl: "https://capades.io/api/voice-token.php",
    seats: { "seat-a": { consentGranted: true } } });
  const entry = m.sessions.get("K7QX:whole");
  await m.applyUpdate({ room: "K7QX", scope: "whole",
    seats: { "seat-a": { consentGranted: false } } });
  assert.ok(entry.session.optedOut.has("seat-a"));
  await m.applyUpdate({ room: "K7QX", scope: "whole", cancelled: true });
  assert.strictEqual(m.sessions.size, 0);
});
test("feed poll refuses non-https and bad shape fail-closed", async () => {
  const m = manager();
  await assert.rejects(() => pollAssignments(m,
    { url: "http://evil.example/x", workerKey: "w".repeat(24) }),
    /assignment_url_must_be_https/);
  await assert.rejects(() => pollAssignments(m,
    { url: "https://capades.io/x", workerKey: "w".repeat(24),
      fetchImpl: async () => ({ ok: true,
        json: async () => ({ ok: false }) }) }),
    /assignment_poll_bad_shape/);
  assert.strictEqual(m.sessions.size, 0);
});
test("sex-map assignment refused vanilla law", async () => {
  const m = manager();
  await assert.rejects(() => m.start({ room: "K7QX", scope: "whole",
    skin: "sexcapades", capability: "c",
    tokenUrl: "https://capades.io/x" }), /vanilla_law/);
});
test("duplicate poll enqueues once, folds seats as update", async () => {
  const m = manager();
  const payload = (seats) => async () => ({ ok: true,
    json: async () => ({ ok: true, server_time: 1, updates: [],
      assignments: [{ room: "K7QX", scope: "whole", skin: "quest",
        capability: "agent-cap", seats }] }) });
  const opts = { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1" };
  const r1 = await pollAssignments(m, { ...opts,
    fetchImpl: payload({ "seat-a": { consentGranted: true } }) });
  const r2 = await pollAssignments(m, { ...opts,
    fetchImpl: payload({ "seat-a": { consentGranted: false },
      "seat-b": { consentGranted: true } }) });
  assert.strictEqual(r1.started, 1);
  assert.strictEqual(r2.started, 0);
  assert.strictEqual(m.sessions.size, 1);
  const entry = m.sessions.get("K7QX:whole");
  assert.ok(entry.session.optedOut.has("seat-a"), "revoke folded live");
  assert.strictEqual(entry.seatMeta["seat-b"].consentGranted, true);
  await m.stopAll();
});
test("consent default off: truthy, absent, veiled never granted", async () => {
  const m = manager();
  await m.start({ room: "K7QX", scope: "whole", skin: "quest",
    capability: "agent-cap",
    tokenUrl: "https://capades.io/api/voice-token.php",
    seats: { "seat-a": { consentGranted: "yes" },
      "seat-b": {}, "seat-c": { consentGranted: 1 },
      "seat-d": { consentGranted: true, veiled: true },
      "seat-e": { consentGranted: true } } });
  const meta = m.sessions.get("K7QX:whole").seatMeta;
  for (const id of ["seat-a", "seat-b", "seat-c", "seat-d"])
    assert.strictEqual(meta[id].consentGranted, false, id);
  assert.strictEqual(meta["seat-e"].consentGranted, true);
  await m.applyUpdate({ room: "K7QX", scope: "whole",
    seats: { "seat-e": { consentGranted: true, veiled: true } } });
  assert.strictEqual(meta["seat-e"].consentGranted, false);
  assert.ok(m.sessions.get("K7QX:whole").session.optedOut.has("seat-e"));
  await m.stopAll();
});
test("cancel then re-poll starts fresh session", async () => {
  const m = manager();
  const opts = { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1" };
  const assign = async () => ({ ok: true, json: async () => ({
    ok: true, server_time: 1, updates: [], assignments: [{
      room: "K7QX", scope: "whole", skin: "quest",
      capability: "agent-cap", seats: {} }] }) });
  await pollAssignments(m, { ...opts, fetchImpl: assign });
  await m.applyUpdate({ room: "K7QX", scope: "whole", cancelled: true });
  assert.strictEqual(m.sessions.size, 0);
  const r = await pollAssignments(m, { ...opts, fetchImpl: assign });
  assert.strictEqual(r.started, 1);
  assert.strictEqual(m.sessions.size, 1);
  await m.stopAll();
});
test("php enqueue-once + consent pins", () => {
  const fs = require("node:fs");
  const php = fs.readFileSync(require("node:path").join(__dirname,
    "../../site-tree/public_html/hosted/api/voice-token.php"), "utf8");
  assert.match(php, /Enqueue-once per session\+scope/);
  assert.match(php, /'existing' => true/);
  assert.match(php, /status IN \(\\'pending\\', \\'claimed\\'\)/);
  assert.ok(!php.includes("replace any prior"),
    "duplicate enqueue must not replace live assignment");
  assert.match(php, /'consentGranted' => !\$veiled/);
});
