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
