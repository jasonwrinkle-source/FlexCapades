"use strict";
/* Phase 3 next panels seam (2026-12-22): tabletop, breakout,
   identity/seat-profile, reason/sources, consent popup and
   follow-up/MCP panels extracted from the room module. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const M = (f, deps) =>
  require("../app/js/modules/" + f).create(deps);

const tabletop = M("10h26-sentinel-tabletop-render.js", { esc });
const breakout = M("10h27-sentinel-breakout-render.js", {
  esc,
  splitSettings: () => ({ primary: "viewpoint", mix: "mixed", size: 8 }),
  ownBreakoutGroup: () => null,
  breakoutActive: () => false,
  memberLabel: (s, m) => m.name,
  isBreakoutFacilitator: () => false,
  normalizeShareConsent: () => ({}),
  roomShareCeiling: () => "host",
  canonicalFilterHtml: () => "<!--canonical-->"
});
const identity = M("10h28-sentinel-identity-render.js", {
  esc,
  canControlRoom: () => false,
  joinProfileOptions: () => [],
  isConsoleOnly: () => false,
  profileUuidFor: () => null,
  isCohost: () => false
});
const reason = M("10h29-sentinel-reason-render.js", {
  esc,
  fillDiscussedSources: () => {},
  isConsoleOnly: () => false,
  undiscussedReasonPicks: () => [{ signaled: false }]
});
const consent = M("10h30-sentinel-consent-render.js", { esc });
const followMcp = M("10h31-sentinel-followup-mcp-render.js", {
  esc,
  followupApi: () => null,
  loadFollowups: () => [],
  ui: { mcp: null },
  mcpStatusText: () => "Not connected",
  mcpStatusTip: () => "tip"
});

test("tabletop: empty, panel, choice", () => {
  assert.equal(tabletop.tabletopHtml({ tabletop: [] }), "");
  const html = tabletop.tabletopHtml({ tabletop: [
    { kind: "panel", title: "Door", body: "Locked" },
    { kind: "choice", prompt: "Pick", clientId: "c1",
      options: [{ id: "a", label: "Left" }] }
  ] });
  assert.match(html, /data-room-tabletop/);
  assert.match(html, /For the party/);
  assert.match(html, /data-room-tabletop-choice="c1"/);
});

test("breakout: split controls + host start + guest main empty", () => {
  assert.match(breakout.splitControlsHtml(), /data-room-split-primary/);
  assert.match(breakout.splitControlsHtml(), /data-room-split-mix/);
  assert.match(breakout.breakoutHtml({ role: "host" }, "controls"),
    /data-room-breakout-start/);
  assert.equal(breakout.breakoutHtml({ role: "guest", admitted: true }, "main"), "");
  assert.equal(breakout.breakoutHtml(null, "controls"), "");
});

test("identity: recording, sample, details", () => {
  assert.match(identity.identityLineHtml(
    { recording: true, name: "Alex" }, { role: "guest" }),
    /Rating as <strong>Alex<\/strong>/);
  assert.match(identity.identityLineHtml(
    { recording: false, reason: "sample" }, { role: "guest" }),
    /Not recording/);
  assert.match(identity.identityDetailsHtml(
    { recording: true, uuid: "u1" }), /Profile ID <code>u1<\/code>/);
  assert.equal(identity.identityDetailsHtml({ recording: false }), "");
});

test("reason/sources: empty sources + signal button", () => {
  assert.match(reason.sourcesDisclosureHtml({}, "t1", null),
    /No reasons are being discussed yet/);
  assert.match(reason.reasonPanelHtml(
    { role: "host" }, "t1"), /Signal Steward about 1 undiscussed pick</);
  assert.equal(reason.reasonPanelHtml({ role: "host" }, null), "");
});

test("consent popup: host/guest gating, no convergence no popup", () => {
  assert.equal(consent.consentCharterPopupHtml(null), "");
  assert.equal(consent.consentCharterPopupHtml({ role: "host" }), "");
});

test("follow-up/MCP: host only", () => {
  assert.equal(followMcp.followupHtml({ role: "guest" }), "");
  assert.match(followMcp.followupHtml({ role: "host" }),
    /data-room-followup/);
  assert.equal(followMcp.mcpPanelHtml({ role: "guest" }), "");
  const html = followMcp.mcpPanelHtml({ role: "host" });
  assert.match(html, /Connect chat AI \(optional, recommended\)/);
  assert.match(html, /Copy a prompt, paste into your chat AI/);
  assert.doesNotMatch(html, /runs topics on every phone/);
  const pointer = followMcp.mcpPanelHtml({ role: "host" },
    { pointer: true });
  assert.match(pointer, /data-room-connect-ai-pointer/);
  assert.match(pointer, /setup in Stager/);
  assert.ok(!pointer.includes("data-room-mcp-copy"),
    "Session pointer carries no setup buttons");
  assert.match(html, /Not connected/);
  assert.match(html, /data-room-mcp-stop hidden/);
});

test("bundle order + bodies moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const f of ["10h26-sentinel-tabletop-render.js",
    "10h27-sentinel-breakout-render.js",
    "10h28-sentinel-identity-render.js",
    "10h29-sentinel-reason-render.js",
    "10h30-sentinel-consent-render.js",
    "10h31-sentinel-followup-mcp-render.js"])
    assert.equal(bundle.split('"' + f + '"').length - 1, 2, f);
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.match(room, /_sentinelTabletopRenderApi\.tabletopHtml/);
  assert.match(room, /_sentinelBreakoutRenderApi\.breakoutHtml/);
  assert.match(room, /_sentinelIdentityRenderApi\.identityLineHtml/);
  assert.match(room, /_sentinelReasonRenderApi\.reasonPanelHtml/);
  assert.match(room, /_sentinelConsentRenderApi\.consentCharterPopupHtml/);
  assert.match(room, /_sentinelFollowupMcpRenderApi\.mcpPanelHtml/);
  assert.doesNotMatch(room, /function tabletopHtml\(s\)/);
  assert.doesNotMatch(room, /function breakoutHtml\(s, surface\)/);
  assert.doesNotMatch(room, /function identityLineHtml\(identity, s\)/);
  assert.doesNotMatch(room, /function reasonPanelHtml\(s, topicId\)/);
  assert.doesNotMatch(room, /function consentCharterPopupHtml\(s\)/);
  assert.doesNotMatch(room, /function mcpPanelHtml\(s\)/);
  /* Actions: breakout in captions/breakout seam 10h54,
     follow-up in 10h53 (2026-12-22). */
  assert.match(fs.readFileSync(
    "app/js/modules/10h54-sentinel-captions-breakout.js",
    "utf8"), /function startBreakout\(size\)/);
  assert.match(fs.readFileSync(
    "app/js/modules/10h43-sentinel-mcp-binding.js", "utf8"),
    /function createMcpBinding\(opts\)/);
  assert.match(fs.readFileSync(
    "app/js/modules/10h53-sentinel-followup-pause-llm.js",
    "utf8"), /function scheduleFollowup\(\)/);
});
