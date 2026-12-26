// Host/copy flow (Jason, 2026-12-22 22:09-22:11): hosting
// stays in Stager; the morphing copy button copies the
// facilitator prompt after hosting and the personal-agent
// invite after joining as audience; either copy opens
// Session only on success (manual fallback stays put);
// duplicate Session QR/code presentations removed; Host
// room controls shell gutted to a live strip.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const { roomSource } = require("./helpers/family-source.cjs");
const room = roomSource();
const stager = read(
  "app/js/modules/10g0-cast-builder-group-builder.js");
const wire = read("app/js/modules/10h41-sentinel-wire.js");

// 1. Hosting does not auto-switch to Session.
const startAt = stager.indexOf("data-group-create-room");
const startThen = stager.indexOf(
  "createRoomShell().then", startAt);
const startBlock = stager.slice(startThen,
  stager.indexOf("data-group-leave-room", startThen));
assert.ok(!/data-view-target=\\"safety\\"|nav\\.click/.test(
  startBlock), "Start room must not switch to Session");
assert.match(startBlock, /staying in Stager/,
  "host told they stay in Stager");
assert.doesNotMatch(startBlock, /connect-ai-box|\.open = true/,
  "no disclosure to open after hosting");
assert.match(stager,
  /data-group-connect-ai-box>[\s\S]{0,300}Connect chat AI \(optional, /,
  "Connect chat AI visible in Stager, optional but recommended");
assert.doesNotMatch(stager,
  /<details[^>]*data-group-(connect-ai|voice-setup)-box|data-group-(connect-ai|voice-setup)-box><summary/,
  "Connect chat AI + voice setup not under disclosure triangles");
assert.match(stager,
  /data-group-connect-voice-box>[\s\S]*data-group-connect-ai-box>[\s\S]*data-group-voice-setup-box>[\s\S]*<\/section>/,
  "one combined section: Connect first, voice setup below");
assert.match(stager, /required for voice/,
  "dependency wording visible");
assert.match(stager, /Voice requires this connected /,
  "dependency in concise hovertip");
assert.doesNotMatch(stager,
  /runs topics on every|gathers your ratings instead|You joined /,
  "no grey helper duplicating the hovertip in Stager");
assert.match(stager,
  /Facilitator: runs the room\. Interview: /,
  "one concise combined hovertip");
assert.match(startBlock, /data-room-mcp-copy/,
  "facilitator copy button surfaced after hosting");
// Explicit Session navigation still exists.
assert.match(read("app/html/09-tail.html"),
  /data-view-target="safety"[^>]*>[\s\S]{0,120}Session/,
  "explicit Session nav still switches");

// 2. Morphing button: role labels + distinct prompts.
assert.match(stager, /function renderConnectAi/,
  "Stager connect slot morphs by role");
assert.match(stager,
  /data-room-agent-copy-role="host"[\s\S]{0,400}Copy facilitator prompt/,
  "after hosting: facilitator prompt label");
assert.match(stager,
  /data-room-agent-copy-role="audience"[\s\S]{0,400}Copy invite for my personal agent/,
  "after joining: personal-agent invite label");
assert.match(room,
  /data-room-agent-copy-role="audience"[\s\S]{0,600}Copy invite for my personal agent \(optional\)/,
  "Session audience invite reachable");
assert.match(wire, /function copyAgentPrompt\(role, root, btn\)/,
  "one shared role-aware copy path");
assert.match(wire, /agent PARTICIPANT \(not facilitator, not co-host\)/,
  "audience prompt stays a participant invite");
assert.match(room, /Copy facilitator prompt/,
  "host prompt stays the facilitator prompt");
assert.match(room, /Copy interview prompt/,
  "interview secondary copy action remains");

// 3. Successful copy switches; failure keeps fallback.
assert.match(room, /if \(r && r\.copied\) switchToSession\(\)/,
  "host copy switches only when copied");
assert.match(wire,
  /writeText\(prompt\)\.then\(function \(\) \{[\s\S]{0,200}switchToSessionView\(\)/,
  "audience copy switches on success");
assert.match(wire, /data-room-agent-fallback/,
  "audience manual fallback exists");
assert.match(wire, /Staying here so " \+\s*"you do not lose it/,
  "blocked audience copy stays with fallback");
assert.match(room, /Staying here so you do not lose it/,
  "blocked host copy stays with fallback");
assert.match(room, /aria-checked"\) !==\s*"true"\) nav\.click\(\)/,
  "already on Session: no redundant nav click");

// Behavioral: real copyMcpPrompt success clicks Session nav,
// failure does not.
let clipboardOk = true;
Object.defineProperty(globalThis, "navigator", {
  value: { clipboard: { writeText: async () => {
    if (!clipboardOk) throw new Error("blocked");
  } } }, configurable: true });
let navClicks = 0;
const api = require("../app/js/modules/10h-sentinel-room.js");
// Stub after require: boot() must not see a half document.
global.window = { SX: { SX_ACTIVE_SKIN: "questcapades" },
  location: { hostname: "x" } };
global.document = { getElementById: () => null,
  querySelectorAll: () => [], querySelector: (sel) =>
  sel.includes("safety") ? {
    getAttribute: () => "false",
    click: () => { navClicks++; } } : null };
api._ui.session = { role: "host", agenda: null,
  questions: [], info: { skin: "questcapades" } };
api._ui.mcp = { bindingCode: "dummy", skin: "questcapades",
  stopped: false, serverContract: false, mcpRoomCode: null };
api._ui.root = null;
const card = { querySelector: () => null };

(async () => {
  const btn = { textContent: "Copy facilitator prompt" };
  const ok = await api._copyMcpPrompt(card, btn);
  assert.strictEqual(ok.copied, true);
  assert.strictEqual(navClicks, 1,
    "successful facilitator copy opens Session");
  clipboardOk = false;
  const bad = await api._copyMcpPrompt(card, btn);
  assert.strictEqual(bad.copied, false);
  assert.strictEqual(navClicks, 1,
    "blocked copy does not switch away from fallback");
  clearTimeout(btn._copyLabelTimer);

  // 4. Room QR out of Session (Jason 2026-12-22 23:48);
  // its one home is Stager, join code/key stays in Session.
  assert.ok(!room.includes("data-room-link"),
    "full join-link line removed");
  assert.ok(!room.includes("data-room-join-qr-top"),
    "no join QR node in Session");
  assert.ok(!room.includes("data-room-qr-slot"),
    "no QR slot in host live strip");
  assert.match(room, /Room code <strong/,
    "typed fallback code stays once");
  assert.ok(!/people join with room code/.test(room),
    "MCP status no longer repeats the room code");
  assert.match(room, /Chat AI code/,
    "distinct chat AI code still labelled");

  // 5. Host controls shell gutted.
  assert.ok(!room.includes("data-room-controls-drawer"),
    "no Host room controls drawer shell");
  assert.ok(!room.includes("data-room-controls-summary"),
    "no Host room controls summary");
  assert.match(room, /data-room-host-live-strip/,
    "compact host live strip remains");
  for (const keep of ["data-room-connect-ai-pointer",
      "Waiting at the door",
      "data-room-breakout-start",
      "Needs attention / Recent speakers", "Voice controls"]) {
    assert.ok(room.includes(keep),
      "live exception kept: " + keep);
  }
  assert.ok(!room.includes("data-room-pending-focus"),
    "no pending-focus Allow panel (facilitator controls agenda)");
  assert.ok(!room.includes("data-room-setup-in-stager"),
    "setup hint paragraph gutted");
})().catch((e) => { console.error(e); process.exit(1); });

// People merged in Stager, concepts distinct (Jason,
// 2026-12-22 22:13-22:15): profiles on this device vs
// live presence; audience can be live without sharing
// a profile with the host; live moderation in Session.
assert.match(stager, /Profiles on this device/);
assert.match(stager, /Live in this room/);
assert.match(stager, /data-group-live-presence/);
assert.match(stager,
  /Being live does not share a profile with the host/);
assert.match(room, /Veiled — private/);
assert.match(room, /sharing with " \+ \(consent\.audience === "group" \? "the group"/);
assert.match(room, /if \(m\.veil\) return "a participant";/,
  "veiled presence never renders a stored name");
assert.match(stager,
  /Moderation setup lives here \(co-hosts, cap\); live moderation stays in Session/);
assert.doesNotMatch(stager, /Make live|Leave live/,
  "no per-profile live toggle conflating device profiles with presence");
assert.match(room, /Presence is not profile sharing/,
  "Session roster states the distinction too");
assert.match(room, /data-room-mod-mute/,
  "live moderation (mute/nudge) stays with the roster");

// Session moderation scope (Jason, 2026-12-22 22:16):
// urgent/actionable only, full roster in Stager.
assert.match(room, /Needs attention \/ Recent speakers/);
assert.match(room, /data-room-all-people-stager/);
assert.match(room, /Show all in Stager/);
assert.match(room, /switching views does not leave or end the room/);
assert.match(stager, /Full roster moderation lives here; Session shows urgent\/recent only/);
assert.match(stager, /roomApi\.membersHtml\(psess, null\)/,
  "Stager renders the full roster with moderation controls");
assert.match(room, /_stagerPeopleWired/,
  "Stager moderation controls are document-delegated, not dead");
const membersApi = require(
  "../app/js/modules/10h20-sentinel-members-render.js");
const members = membersApi.create({
  esc: (x) => String(x), isCohost: () => false,
  orderedMemberIds: (s) => Object.keys(s.members),
  memberLabel: (s, m) => m.veil ? "a participant" : m.name,
  memberConsoleOnly: () => false,
  admissionGate: () => ({ guest: false }),
  packMember: () => null, ratingSurface: (s, id) => id,
  ratingSummary: () => "",
  normalizeShareConsent: (c) => c || { audience: "private" },
  shareConsentLabel: () => "private",
  shareAllowsTopic: () => false
});
const scopeSession = {
  role: "host", me: "host1", hostId: "host1",
  floor: { holder: { id: "cur" }, queue: [] },
  _lastSpoken: { a: 400, b: 300, c: 200, d: 100, cur: 500 },
  members: {
    host1: { name: "Host", admitted: true, done: {}, ratings: {} },
    cur: { name: "Cur", admitted: true, done: {}, ratings: {} },
    a: { name: "A", admitted: true, done: {}, ratings: {} },
    b: { name: "B", admitted: true, done: {}, ratings: {} },
    c: { name: "C", admitted: true, done: {}, ratings: {} },
    d: { name: "Dquiet", admitted: true, done: {}, ratings: {} },
    flagged: { name: "Flag", admitted: true, done: {}, ratings: {},
      profileUuid: "u1", authority: "new-device" },
    waiting1: { name: "Wait", admitted: false, done: {}, ratings: {} }
  },
  questions: [], step: -1, focus: null, info: {}
};
const scope = members.modScopeIds(scopeSession);
assert.deepEqual(scope.slice().sort(),
  ["a", "b", "c", "cur", "flagged"],
  "scope = current + last 3 speakers + flagged; quiet d excluded");
const scopedHtml = members.membersHtml(scopeSession, null, scope);
assert.doesNotMatch(scopedHtml, /Dquiet/,
  "quiet non-speaker not in Session scoped list");
const fullHtml = members.membersHtml(scopeSession, null);
assert.match(fullHtml, /Dquiet/,
  "quiet non-speaker reachable in Stager full roster");
assert.match(fullHtml, /data-room-mod-mute="d"/,
  "full roster keeps moderation actions for everyone");
console.log("host-copy-flow: ok");
