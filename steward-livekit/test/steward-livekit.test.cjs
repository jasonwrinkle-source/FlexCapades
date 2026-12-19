"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { TenantAdmin, RateLimiter } = require("../src/tenant-admin.js");
const { MicConsent, UsageLimits } = require("../src/consent-limits.js");
const { FacilitatorWorker } = require("../src/facilitator-worker.js");
const { verifyPinnedClient, validateProviderConfig,
  connectionTest, fallbackDecision } = require("../src/client-provider.js");
const { renameLabels, audit } = require("../src/steward-naming.js");
const crypto = require("node:crypto");

test("tenant secrets never serialize; isolation, rotation, revocation", () => {
  const a = new TenantAdmin();
  const v = a.register("church-1", "admin-key",
    { livekitUrl: "wss://example.livekit.cloud", apiKey: "K", apiSecret: "S3CR3T" });
  assert.ok(!JSON.stringify(v).includes("S3CR3T"));
  assert.ok(!JSON.stringify(a).includes("S3CR3T"));
  assert.strictEqual(a.authenticate("church-1", "wrong").ok, false);
  assert.strictEqual(a.authenticate("church-1", "admin-key").ok, true);
  assert.throws(() => a.withTenant("church-1", "church-2", () => {}),
    /tenant_isolation/);
  const gen = a.rotate("church-1", "admin-key", { apiKey: "K2", apiSecret: "S2" });
  assert.strictEqual(gen.generation, 2);
  assert.strictEqual(a.revoke("church-1", "admin-key").revoked, true);
  assert.strictEqual(a.authenticate("church-1", "admin-key").ok, false);
});
test("rate limiter and auth lockout", () => {
  const rl = new RateLimiter({ limit: 2 });
  assert.ok(rl.allow("ip") && rl.allow("ip") && !rl.allow("ip"));
  const a = new TenantAdmin({ maxFails: 2 });
  a.register("t", "k", { livekitUrl: "wss://x", apiKey: "K", apiSecret: "S" });
  a.authenticate("t", "no"); a.authenticate("t", "no");
  assert.strictEqual(a.authenticate("t", "k").error, "locked");
});
test("mic consent: prompt first, host cannot grant, mute one tap", () => {
  const c = new MicConsent("seat-1");
  assert.throws(() => c.grant("seat-1"), /not_prompted/);
  c.prompt();
  assert.throws(() => c.grant("host"), /host_cannot_grant/);
  c.grant("seat-1"); assert.ok(c.micLive);
  c.toggleMute(); assert.ok(!c.micLive);
  c.revoke(); assert.strictEqual(c.state, "idle");
});
test("hard limits fall back to nonvoice, never upgrade", () => {
  const u = new UsageLimits({ maxConcurrent: 1 });
  assert.ok(u.join().ok);
  assert.deepStrictEqual(u.join(),
    { ok: false, fallback: "nonvoice", reason: "concurrency_cap" });
});
test("facilitator worker scope isolation and Veiled anonymity", async () => {
  const calls = [];
  const w = new FacilitatorWorker({ room: "K7QX", scope: "group-2",
    mcp: { call: async (t, a) => { calls.push([t, a]); return {}; } },
    stt: async () => "hello", llm: async ({ speaker }) => "hi " + speaker,
    tts: async (s) => "audio:" + s });
  assert.strictEqual(w.voiceRoom, "capades-K7QX-group-2");
  await assert.rejects(() => w.mcpCall("show_topic", { scope: "group-3" }),
    /cross_scope/);
  await assert.rejects(() => w.mcpCall("delete_room"), /allowlist/);
  const out = await w.turn("x", { veiled: true, name: "Real Name" });
  assert.strictEqual(out.speech, "audio:hi a participant");
});
test("pinned client, provider config, connection test, fallback", async () => {
  const bundle = Buffer.from("bundle-bytes");
  const pin = { version: "2.9.0",
    sha256: crypto.createHash("sha256").update(bundle).digest("hex") };
  assert.ok(verifyPinnedClient(bundle, pin).ok);
  assert.strictEqual(verifyPinnedClient(Buffer.from("tampered"), pin).reason,
    "client_hash_mismatch");
  assert.strictEqual(verifyPinnedClient(bundle).reason, "client_not_vendored");
  assert.deepStrictEqual(validateProviderConfig(
    { provider: "anthropic", apiKey: "secret" }),
    { provider: "anthropic", configured: true });
  assert.throws(() => validateProviderConfig({ provider: "nope" }),
    /unsupported_provider/);
  assert.ok((await connectionTest({ ping: async () => ({ ok: true }) },
    { livekitUrl: "wss://x" })).ok);
  assert.strictEqual((await connectionTest(
    { ping: async () => { throw new Error("down"); } },
    { livekitUrl: "wss://x" })).fallback, "nonvoice");
  assert.strictEqual(fallbackDecision({ voiceConfigured: true,
    clientOk: true, limitsOk: true, consent: "prompted" }).mode, "listen_only");
});
test("Steward rename touches labels only, contracts preserved", () => {
  const before = "Share to Discord / Load from Discord via api/voice-token.php " +
    "room capades-K7QX-whole command /topic";
  const after = renameLabels(before);
  assert.match(after, /Share via Steward/);
  assert.ok(audit(before, after).ok);
  assert.ok(!audit(before, after.replace("voice-token.php", "steward.php")).ok);
});
