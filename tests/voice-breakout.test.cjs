/* Voice lane: host-account LiveKit breakout/reconvene contract. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

function makeHost(n) {
  const s = new room.Session("host");
  s.hostId = s.me; s.code = "K7QX";
  s.info = { distribution: "everyone", sharing: { maxAudience: "group" } };
  const self = s.member(s.me); self.name = "Host"; self.admitted = true;
  for (let i = 1; i < n; i++) {
    const m = s.member("guest-" + i);
    m.name = "Person" + i; m.admitted = true;
  }
  return s;
}
const host = makeHost(25);
assert.strictEqual(room.voiceScopeFor(host), "whole");
let plan = room.voicePlanFor(host);
assert.strictEqual(plan.length, 1);
assert.strictEqual(plan[0].scope, "whole");
assert.strictEqual(plan[0].seats.length, 26, "25 people + facilitator agent");
assert.strictEqual(plan[0].seats.at(-1).kind, "agent");

const split = room.planBreakoutGroups(host, 10);
host.applyBreakoutState(split);
plan = room.voicePlanFor(host);
assert.deepStrictEqual(plan.map((b) => b.scope),
  ["group-1", "group-2", "group-3"]);
assert.deepStrictEqual(plan.map((b) => b.seats.length), [10, 9, 9],
  "subgroups 5-10 people plus one facilitator agent each");
const seatScopes = new Map();
plan.forEach((b) => b.seats.filter((x) => x.kind === "person")
  .forEach((x) => { assert.ok(!seatScopes.has(x.id)); seatScopes.set(x.id, b.scope); }));
assert.strictEqual(seatScopes.size, 25, "every seat in exactly one voice room");
assert.strictEqual(room.voiceRoomName("K7QX", "group-2"), "capades-K7QX-group-2");

// Veiled seats are anonymous in voice too.
host.members["guest-1"].veil = true;
const veiledSeat = room.voicePlanFor(host)
  .flatMap((b) => b.seats).find((x) => x.id === "guest-1");
assert.strictEqual(veiledSeat.name, "a participant");

// Capability acceptance: only host-issued, only current scope.
const client = new room.Session("client");
client.me = split.groups[1].memberIds[1];
client.hostId = host.me; client.admitted = true;
client.voice = room.normalizeVoiceDescriptor({ enabled: true, sessionId: "s1" });
client.applyBreakoutState(split);
assert.strictEqual(room.voiceScopeFor(client), "group-2");
client.apply({ kind: "voice", to: client.me, from: "guest-9" },
  { sessionId: "s1", expiresAt: Math.floor(Date.now()/1000)+120, capability: "x".repeat(30), scope: "group-2" });
assert.strictEqual(client.voiceCapability, null, "non-host capability rejected");
client.apply({ kind: "voice", to: client.me, from: host.me },
  { sessionId: "s1", expiresAt: Math.floor(Date.now()/1000)+120, capability: "y".repeat(30), scope: "group-3" });
assert.strictEqual(client.voiceCapability, null, "wrong-scope capability rejected");
client.apply({ kind: "voice", to: client.me, from: host.me },
  { sessionId: "s1", expiresAt: Math.floor(Date.now()/1000)+120, capability: "z".repeat(30), scope: "group-2" });
assert.ok(client.voiceCapability, "own subgroup capability accepted");
// Reconvene clears subgroup capability; scope returns to whole.
client.applyBreakoutState(Object.assign({}, split,
  { phase: "reconvene", seq: split.seq + 1 }));
assert.strictEqual(room.voiceScopeFor(client), "whole");
assert.strictEqual(client.voiceCapability, null);

// Descriptor carries no secrets; UI budget stays one line.
assert.deepStrictEqual(
  room.normalizeVoiceDescriptor({ enabled: true, sessionId: "s1",
    endpoint: "api/voice-token.php", maxParticipants: 12, secret: "no" }),
  { enabled: true, sessionId: "s1", endpoint: "api/voice-token.php",
    maxParticipants: 12 });
assert.strictEqual(room.normalizeVoiceDescriptor({ enabled: false }), null);
const plainHost = makeHost(3);
assert.match(room.breakoutHtml(plainHost, "controls"), /data-room-breakout-controls/);
assert.ok(require("./helpers/family-source.cjs").roomSource().includes("data-room-voice-enable"), "voice enable lives in voice setup panel");
assert.match(room.breakoutHtml(plainHost, "controls"), /Split into breakout groups \(5-10\)/);
host.voice = room.normalizeVoiceDescriptor({ enabled: true, sessionId: "s1" });
assert.match(room.breakoutHtml(host, "main"), /Group 1:/); // join voice lives on main surface, not breakout panel

// Server contract: fail closed without tenant config, hashed
// secrets, scope-bound JWT room, agent identity, caps.
const php = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-token-lib.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-typed-asks-lib.php", "utf8");
assert.match(php, /voice_not_configured/);
assert.match(php, /voice-tenants\.json/);
assert.match(php, /tenant_key_hash/);
assert.match(php, /hash_equals/);
assert.match(php, /'capades-' \. \$row\['room'\] \. '-' \. \$row\['scope'\]/);
assert.match(php, /agent-/);
assert.match(php, /voice_room_cap/);
assert.ok(!php.includes("livekit_api_secret' =>"),
  "no credential literal in source");
assert.match(php, /canonicalDataDir/, "canonical private config dir");
assert.match(php, /legacyDataDir/, "legacy private config fallback");
assert.match(php, /tenantConfigReady/, "placeholder config fails closed");
assert.match(php, /hosted_ensure_dir\(\$dataDir, 0700\)/, "private data dir is 700");
const template = JSON.parse(fs.readFileSync(
  "site-tree/capades-data/voice-tenants.example.json", "utf8"));
assert.match(template.jason.livekit_api_secret, /^REPLACE_/,
  "template carries placeholders only");
assert.match(template.jason.tenant_key_hash, /^REPLACE_/);
assert.match(fs.readFileSync(".gitignore", "utf8"),
  /site-tree\/capades-data\/voice-tenants\.json/,
  "real tenant config is gitignored");
const packager = fs.readFileSync(
  "packaging-scripts/package-deploy.py", "utf8");
assert.match(packager, /voice-tenants\.example\.json/,
  "packager ships template outside public_html");
assert.match(packager, /Tarball carries real LiveKit tenant config/,
  "packager gate refuses real tenant config");
// In-app LiveKit setup: no server access, encrypted secret,
// one-time host key, strict origin + rate limit.
assert.match(php, /tenant_setup/);
assert.match(php, /aes-256-gcm/);
assert.match(php, /voice-master\.key/);
assert.match(php, /livekit_api_secret_enc/);
assert.match(php, /host_voice_key/);
assert.match(php, /setup_rate_limited/);
assert.match(php, /bad_origin/);
assert.ok(!php.includes("'livekit_api_secret' => $apiSecret"),
  "setup never stores the plaintext secret");
assert.match(fs.readFileSync(".gitignore", "utf8"),
  /voice-master\.key/, "master key gitignored");
assert.match(packager, /voice-master\.key/,
  "packager gate refuses the master key");
const roomSrc = require("./helpers/family-source.cjs").roomSource();
assert.match(roomSrc, /data-room-voice-lk-secret/);
assert.match(roomSrc, /data-room-voice-setup-submit/);
assert.match(roomSrc, /secretEl\.value = ""/, "secret field cleared before send");
assert.ok(!/localStorage[^\n]*(livekit|apiSecret|api_secret)/i.test(roomSrc),
  "LiveKit credentials never in localStorage");
// Remembered host voice key: opt-in default on, prefill source,
// forget/opt-out clears, only the host key is ever stored.
function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => m.has(k) ? m.get(k) : null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k), _map: m };
}
const dev = fakeStorage();
assert.strictEqual(room.voiceRememberEnabled(dev), true, "remember defaults on");
assert.strictEqual(room.rememberVoiceHostKey("cap_voice_test", dev), true);
assert.strictEqual(room.rememberedVoiceHostKey(dev), "cap_voice_test");
assert.deepStrictEqual([...dev._map.values()], ["cap_voice_test"],
  "only the host voice key is stored on device");
room.forgetVoiceHostKey(dev);
assert.strictEqual(room.rememberedVoiceHostKey(dev), "", "forget clears key");
assert.strictEqual(room.voiceRememberEnabled(dev), false, "forget disables remembering");
assert.strictEqual(room.rememberVoiceHostKey("cap_voice_test", dev), false,
  "no storing while opted out");
room.setVoiceRemember(true, "cap_voice_again", dev);
assert.strictEqual(room.rememberedVoiceHostKey(dev), "cap_voice_again");
room.setVoiceRemember(false, "", dev);
assert.strictEqual(room.rememberedVoiceHostKey(dev), "", "opt-out removes stored key");
assert.ok(![...dev._map.values()].some((v) => /livekit|secret/i.test(v)),
  "no LiveKit secret in device storage");
/* LiveKit setup (remember-key row) renders only when LiveKit
   is the selected transport; local-only is the default
   (2026-12-23). Current signature:
   voiceSetupHtml(reEnable, omitEnable, bridgeHtml, s, ...). */
room._ui._voiceTransport = "livekit";
assert.match(room.voiceSetupHtml(false, false, "", plainHost),
  /Remember host voice key on this device/);
assert.match(room.voiceSetupHtml(false, false, "", plainHost),
  /Set up LiveKit voice/);
assert.match(room.voiceSetupHtml(true, false, "", plainHost),
  /Regenerate host key with your LiveKit/);
/* Keep LiveKit selected: facilitator bridge queue below also
   refuses under local-only/Discord transports. */

// Facilitator voice bridge: speak_to_room queue/chunks/dedupe,
// bridge UI, agent-cap publish path, broker TTS (results-only),
// local-speakers fallback labelled, MCP tool + speech_sync.
assert.deepStrictEqual(room.speechChunks("Hello room. **Welcome** in!"),
  ["Hello room. Welcome in!"], "short sentences share one TTS chunk");
assert.ok(room.speechChunks("Word ".repeat(300)).length > 1,
  "long speech splits into chunks");
assert.deepStrictEqual(room.speechChunks("<<<ROOM_FOCUS>>> topic=x <<<ROOM_FOCUS_END>>>"), []);
const q1 = room.queueFacilitatorSpeech({ text: "Welcome, everyone.", client_id: "sp1" });
assert.strictEqual(q1.ok, true);
assert.strictEqual(q1.bridgeOn, false, "queued while bridge off, not claimed heard");
assert.strictEqual(room.queueFacilitatorSpeech({ text: "Welcome, everyone.", client_id: "sp1" }).deduped, true);
assert.strictEqual(room.queueFacilitatorSpeech({ text: "  " }).ok, false);
const bridgeHost = makeHost(3);
bridgeHost.voice = room.normalizeVoiceDescriptor({ enabled: true, sessionId: "s1" });
assert.match(room.facilitatorBridgeHtml(bridgeHost), /data-room-facilitator-bridge/);
assert.match(room.facilitatorBridgeHtml(bridgeHost), /Start LiveKit facilitator voice/);
assert.match(roomSrc, /voiceAgentCaps\[scope\]/, "agent capability used for bridge");
assert.match(roomSrc, /createMediaStreamDestination/, "synthesized audio published as track");
assert.match(roomSrc, /publishTrack\(track, opts2\)/);
assert.match(roomSrc, /sxBrokerTts/, "broker TTS, key stays at broker");
assert.match(roomSrc, /remote guests will not hear it/, "fallback labelled honestly");
assert.match(roomSrc, /speak_to_room/, "prompt instructs speak_to_room");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcpSrc = fs.readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const libSrc = fs.readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
assert.match(mcpSrc, /'name' => 'speak_to_room'/);
assert.match(mcpSrc, /'speak_to_room' => \['scope' => 'capades\.write'/);
assert.match(libSrc, /function cap_record_speech_event/);
assert.match(libSrc, /'speech_sync' => cap_speech_sync_state/);
assert.match(libSrc, /'heard_proof' => false/);

const relay = fs.readFileSync(
  "site-tree/public_html/hosted/api/relay.php", "utf8");
assert.match(relay, /'breakout', 'voice'/,
  "relay forwards breakout + voice envelopes");
// Lazy loader: pin agrees with steward-livekit, vendored bytes
// verify, tampered bytes refuse, URL follows the hosted layout.
const { PIN } = require("../steward-livekit/src/client-provider.js");
assert.strictEqual(room.LIVEKIT_CLIENT_PIN.sha256, PIN.sha256);
assert.strictEqual(room.LIVEKIT_CLIENT_PIN.version, PIN.version);
assert.strictEqual(room.livekitClientUrl("/hosted/app.html"),
  "/hosted/app-assets/vendor/livekit-client.umd.js");
assert.strictEqual(room.livekitClientUrl("/"),
  "/hosted/app-assets/vendor/livekit-client.umd.js");
assert.strictEqual(room.livekitClientUrl("/sexcapades-5.0.html"),
  "vendor/livekit-client.umd.js");
const src = require("./helpers/family-source.cjs").roomSource();
assert.ok(!/https?:\/\/[^"'\s]*livekit/i.test(src), "no CDN fallback for LiveKit");
const bundle = fs.readFileSync("app/vendor/livekit-client.umd.js");
(async () => {
  const bytes = bundle.buffer.slice(bundle.byteOffset,
    bundle.byteOffset + bundle.byteLength);
  assert.strictEqual(await room.verifyLivekitBytes(bytes), true,
    "vendored bundle matches pin");
  const tampered = Buffer.from(bundle); tampered[100] ^= 1;
  assert.strictEqual(await room.verifyLivekitBytes(
    tampered.buffer.slice(tampered.byteOffset,
      tampered.byteOffset + tampered.byteLength)), false,
    "tampered bundle refused");
  assert.strictEqual(await room.verifyLivekitBytes(new ArrayBuffer(0)), false);
  console.log("voice-breakout: all assertions passed");
})().catch((e) => { console.error(e); process.exit(1); });
