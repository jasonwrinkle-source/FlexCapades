/* Inbound hearing + transcript drawer (Jason, 2026-12-21
   23:29): facilitator heard outbound, not hearing him;
   transcript own drawer tab; mobile only Respond tab. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const room = fs.readFileSync(
  "app/js/modules/10h-sentinel-room.js", "utf8");
const views = fs.readFileSync("app/html/03-views.html", "utf8");
const wire = fs.readFileSync(
  "app/js/scene-sentinel/02-watch-link.js", "utf8");
const css = fs.readFileSync(
  "app/css/components/03-scene-sentinel-layout-editor.css",
  "utf8");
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

test("transcript own drawer and typewriter paper above Respond composer", () => {
  assert.match(views, /id="gwTranscriptDrawerHandle"/);
  assert.match(views, /id="gwTranscriptSlot"/);
  assert.match(wire, /gwTranscriptDrawerHandle/);
  assert.match(room, /function transcriptHtml\(s, scope\)/);
  assert.match(room, /getElementById\("gwTranscriptSlot"\)/);
  const respond = room.slice(room.indexOf("function respondHtml"),
    room.indexOf("function bringAgentHtml"));
  assert.match(respond, /data-room-respond-transcript/);
  assert.ok(respond.indexOf("transcriptHtml(s, tab)") <
    respond.indexOf("data-room-respond-surface"),
    "tabs, transcript paper, composer below newest line");
});

test("mobile tabs: bottom bar, every tab visible", () => {
  const mobile = css.slice(css.indexOf(
    "Mobile is just tabs, not a drawer"));
  for (const [sel, left] of [
    [".main-view-handle", "left:0"],
    ["#gwDrawerHandle", "left:16.66vw"],
    [".guide-drawer-handle", "left:33.33vw"],
    [".respond-drawer-handle", "left:50vw"],
    [".transcript-drawer-handle", "left:66.66vw"],
    [".checkin-drawer-handle", "left:83.33vw"]]) {
    assert.ok(mobile.includes(sel + "{") &&
      mobile.includes(left), sel + " " + left);
  }
  assert.match(mobile, /bottom:0/);
  assert.match(mobile, /opacity:1/);
  assert.match(mobile, /z-index:990/);
});

test("bridge vs Steward hearing state distinguished", () => {
  assert.match(room, /function stewardWorkerPresent\(s\)/);
  assert.match(room,
    /Steward hearing group voice; Veiled anonymous \(chat facilitator bridge off\)/);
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
