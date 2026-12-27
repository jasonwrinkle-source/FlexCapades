/* Inbound hearing + transcript drawer (Jason, 2026-12-21
   23:29): facilitator heard outbound, not hearing him;
   Transcript tab kept, full view fills panel. */
const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
/* Phase 3 Respond/Transcript seams (2026-12-22): read
   room + seam modules as one source. */
const room = roomSource();
const views = fs.readFileSync("app/html/03-views.html", "utf8");
const wire = (fs.readFileSync("app/js/scene-sentinel/02a-watch-journal-drawers.js", "utf8") + fs.readFileSync("app/js/scene-sentinel/02b-watch-mic-ble-link.js", "utf8"));
const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
const session = fs.readFileSync(
  "steward-livekit/src/session.js", "utf8");
const { FacilitatorSession } =
  require("../steward-livekit/src/session.js");

test("hold: render deferred, pointer capture, dictation final waited", () => {
  assert.match(room, /if \(ui\._talkHold\) \{ ui\._renderAfterTalk/);
  assert.match(room, /setPointerCapture\(ev\.pointerId\)/);
  assert.match(room, /hold\.onRecEnd = sendDictated/);
  assert.match(room, /rec\.onend = function/);
  assert.match(room, /setTimeout\(sendDictated, 1500\)/);
  assert.match(room, /var sendDictated = function/);
});

test("Transcript drawer kept, full view fills panel", () => {
  assert.match(views, /id="gwTranscriptDrawerHandle"/);
  assert.match(views, /id="gwTranscriptSlot"/);
  assert.match(wire, /gwTranscriptDrawerHandle/);
  assert.match(room, /function transcriptHtml\(s, scope\)/);
  assert.match(room, /getElementById\("gwTranscriptSlot"\)/);
  assert.match(css, /\.transcript-drawer\{[^}]*height:100dvh/);
  assert.match(css, /#gwTranscriptSlot\{flex:1 1 auto;min-height:0/);
  assert.match(css, /#gwTranscriptSlot \[data-room-transcript-feed\]\{flex:1 1 auto;min-height:0;max-height:none;height:100%;overflow-y:auto/);
  assert.match(css,
    /#safetyDialog:has\(\.transcript-drawer\.is-open\) \.gw-drawer-handle,\n#safetyDialog:has\(\.checkin-drawer\.is-open\) \.gw-drawer-handle\{left:min\(520px,94vw\)\}/,
    "drawer tabs ride transcript edge, never overlay its text");
  const respond = room.slice(room.indexOf("function respondHtml"),
    room.indexOf("function bringAgentHtml"));
  assert.match(respond, /data-room-respond-transcript/);
  assert.ok(respond.indexOf("transcriptHtml(s, tab)") <
    respond.indexOf("data-room-respond-surface"),
    "tabs, transcript paper, composer below newest line");
});

test("mobile tabs: right rail, every tab visible, no slide", () => {
  const mobile = css.slice(css.indexOf(
    "Mobile tabs right side"));
  for (const [sel, top] of [
    [".main-view-handle", "top:0"],
    ["#gwDrawerHandle", "top:16.66dvh"],
    [".guide-drawer-handle", "top:33.33dvh"],
    [".respond-drawer-handle", "top:50dvh"],
    [".transcript-drawer-handle", "top:66.66dvh"],
    [".checkin-drawer-handle", "top:83.33dvh"]]) {
    assert.ok(mobile.includes(sel + "{") &&
      mobile.includes(top), sel + " " + top);
  }
  assert.match(mobile, /right:0/);
  assert.match(mobile, /transform:none;transition:none;width:100vw/);
  assert.match(mobile, /opacity:1/);
  assert.match(mobile, /z-index:990/);
  /* guest-focus must not hide drawer wraps (Respond alone bug) */
  assert.match(css, /:not\(\.gw-drawer-wrap\)/);
});

test("bridge vs Steward hearing state distinguished", () => {
  assert.match(room, /function stewardWorkerPresent\(s\)/);
  assert.match(room,
    /LiveKit Steward hearing group voice; Veiled anonymous \(LiveKit Sage bridge off\)/);
  assert.doesNotMatch(room,
    /Facilitator not hearing group voice yet/);
});

test("worker re-announce does not re-close STT gate", async () => {
  assert.match(session, /pendingReannounce = true/);
  assert.doesNotMatch(session,
    /noteSeatJoined\(\) \{ if \(this\.announceHeard\) \{\s*this\.announceHeard = false/);
  let spoken = [];
  const s = new FacilitatorSession({
    room: "r1", scope: "whole", skin: "questcapades",
    mcp: { call: async () => ({}) },
    stt: async () => "hello steward",
    llm: async () => "I hear you.",
    tts: async (t) => Buffer.from(t),
    speak: async () => {},
    log: () => {},
  });
  s.announceHeard = true; s.announced = true;
  s.noteSeatJoined();
  assert.equal(s.announceHeard, true);
  const seat = { id: "seat-host", voiceRoom: s.voiceRoom,
    consentGranted: true, skin: "questcapades" };
  const out = await s.turn(Buffer.alloc(10), seat);
  assert.equal(out.speechText, "I hear you.");
});
