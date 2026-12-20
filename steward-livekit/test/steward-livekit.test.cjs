"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { TenantAdmin, RateLimiter } = require("../src/tenant-admin.js");
const { MicConsent, UsageLimits } = require("../src/consent-limits.js");
const { FacilitatorWorker } = require("../src/facilitator-worker.js");
const { PIN, verifyPinnedClient, validateProviderConfig,
  connectionTest, fallbackDecision } = require("../src/client-provider.js");
const { renameLabels, audit } = require("../src/steward-naming.js");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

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
    tts: async (s) => "audio:" + s, speak: async () => {} });
  assert.strictEqual(w.voiceRoom, "capades-K7QX-group-2");
  await assert.rejects(() => w.mcpCall("show_topic", { scope: "group-3" }),
    /cross_scope/);
  await assert.rejects(() => w.mcpCall("delete_room"), /allowlist/);
  // Default skin is vanilla: isolation must not depend on skin.
  assert.strictEqual(w.skin, "vanilla");
  await assert.rejects(() => w.turn("x",
    { voiceRoom: "capades-K7QX-group-3", name: "Wrong Group",
      nameSharedScopes: ["group-2"] }), /wrong_voice_room/);
  await assert.rejects(() => w.turn("x",
    { name: "Missing Room", nameSharedScopes: ["group-2"] }),
    /wrong_voice_room/);
  const out = await w.turn("x", { voiceRoom: w.voiceRoom, consentGranted: true,
    veiled: true, name: "Real Name", nameSharedScopes: ["group-2"] });
  assert.strictEqual(out.speech, "audio:hi a participant");
  // Speaker name only when shared in this exact scope.
  const unshared = await w.turn("x", { voiceRoom: w.voiceRoom, consentGranted: true,
    name: "Private Name" });
  assert.strictEqual(unshared.speech, "audio:hi a participant");
  const otherScope = await w.turn("x", { voiceRoom: w.voiceRoom, consentGranted: true,
    name: "Whole Only", nameSharedScopes: ["whole"] });
  assert.strictEqual(otherScope.speech, "audio:hi a participant");
  const shared = await w.turn("x", { voiceRoom: w.voiceRoom, consentGranted: true,
    name: "Shared Name", nameSharedScopes: ["group-2"] });
  assert.strictEqual(shared.speech, "audio:hi Shared Name");
});
test("pinned client, provider config, connection test, fallback", async () => {
  const bundle = Buffer.from("bundle-bytes");
  const pin = { version: "2.9.0",
    sha256: crypto.createHash("sha256").update(bundle).digest("hex") };
  assert.ok(verifyPinnedClient(bundle, pin).ok);
  assert.strictEqual(verifyPinnedClient(Buffer.from("tampered"), pin).reason,
    "client_hash_mismatch");
  assert.strictEqual(verifyPinnedClient(bundle,
    { version: "x", sha256: null }).reason, "client_not_vendored");
  assert.strictEqual(verifyPinnedClient(bundle,
    { version: "x", sha256: "placeholder" }).reason,
    "client_not_vendored");
  // The shipped pin is the real vendored bundle, byte-for-byte.
  const vendored = fs.readFileSync(path.join(__dirname, "..", "..",
    PIN.path));
  assert.strictEqual(crypto.createHash("sha256").update(vendored)
    .digest("hex"), PIN.sha256);
  assert.deepStrictEqual(verifyPinnedClient(vendored),
    { ok: true, version: PIN.version });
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
  const before = "Share to Discord / Load from Discord / Scan to load from Discord / Revoke Discord share via api/voice-token.php " +
    "room capades-K7QX-whole command /topic";
  const after = renameLabels(before);
  assert.match(after, /Share via Steward/);
  assert.match(after, /Scan to load via Steward/);
  assert.match(after, /Revoke Steward share/);
  assert.ok(audit(before, after).ok);
  assert.ok(!audit(before, after.replace("voice-token.php", "steward.php")).ok);
});
