"use strict";
/* Phase 3 UI render seam (Respond panel, 2026-12-22):
   flow ledger / wrap-up / private-ask / pulse pair /
   transcript wrapper / Respond tabs+surface / composer in
   10h18-sentinel-respond-render.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const mod = require("../app/js/modules/10h18-sentinel-respond-render.js");

function makeApi(ui) {
  return mod.create({
    ui: ui || {},
    esc: (t) => String(t),
    isBreakoutFacilitator: () => false,
    canControlRoom: (s) => s.role === "host",
    liveFlowMarkers: () => null,
    topicLabel: (id) => id,
    PULSE_CUE_COOLDOWN_MS: 600000,
    roomSkin: () => "flexcapades",
    pulseEnduranceNoun: () => "Endurance",
    pulseStale: () => false,
    pulseSliderHtml: (s, key) => "<slider " + key + ">",
    depthControlHtml: () => "<depth>",
    profileHeatHtml: () => "<heat>",
    transcriptFeedHtml: (s, scope, thread) =>
      "<feed scope=" + scope + " thread=" + thread + ">",
    breakoutDecisionHtml: (s, part, zone) =>
      "<decision " + part + " " + zone + ">",
    ixHtml: () => "<ix>",
    whisperTargets: () => [],
    whisperListHtml: () => "<whispers>"
  });
}
const host = () => ({ role: "host", admitted: true, members: {},
  whispers: [], myFlowQuestions: [], flowQuestions: [],
  flowGroupQuestions: [], myCommitmentProposals: [],
  flowCommitments: [] });

test("respond seam: tabs + message surface + scoped transcript", () => {
  const api = makeApi({});
  const html = api.respondHtml(host());
  assert.match(html, /data-room-respond-forms/);
  assert.match(html, /data-room-respond-tab="message"/);
  assert.match(html, /data-room-respond-tab="decision"/);
  assert.match(html, /<feed scope=message thread=__whole_room__>/);
  assert.match(html, /data-room-send-message/);
  assert.match(html, /<ix>/);
  assert.equal(api.respondTab(host()), "message");
  assert.equal(makeApi({ _respondTab: "moment" })
    .respondTab(host()), "moment");
  assert.equal(makeApi({ _respondTab: "bogus" })
    .respondTab(host()), "message");
});

test("respond seam: moment tab swaps history + entry panes", () => {
  const html = makeApi({ _respondTab: "moment" })
    .respondHtml(host());
  assert.match(html, /data-room-respond-history="moment"/);
  assert.match(html, /How this moment landed/);
  assert.doesNotMatch(html, /<feed/);
});

test("respond seam: gating, privacy text, person recipient", () => {
  const api = makeApi({});
  const guest = { role: "guest", admitted: false, members: {} };
  assert.equal(api.respondHtml(guest), "");
  assert.equal(api.transcriptHtml(guest), "");
  assert.equal(api.pulsePairHtml(guest), "");
  assert.equal(api.isPersonRecipient("seat-2"), true);
  assert.equal(api.isPersonRecipient("__steward__"), false);
  assert.match(api.respondPrivacyText("__steward__", host()),
    /Steward AI alone/);
  assert.match(api.respondPrivacyText("__whole_room__",
    { veil: true }), /anonymous, Veil on/);
  assert.match(api.respondPrivacyText("seat-2", host()),
    /sealed to that one phone/);
});

test("respond seam: queue strip, pulse pair, bring-agent", () => {
  const api = makeApi({});
  const s = host();
  s.myFlowQuestions = [{ id: "q1", status: "open",
    audience: "group", text: "my queued q" }];
  assert.match(api.flowLedgerHtml(s, "queue"), /my queued q/);
  assert.match(api.respondHtml(s), /data-room-respond-queue/);
  const pair = api.pulsePairHtml(host());
  assert.match(pair, /sx-pulse-pair/);
  assert.match(pair, /<slider enjoyment>/);
  assert.match(api.bringAgentHtml(host()),
    /data-room-bring-agent-copy/);
  assert.equal(api.wrapUpHtml(host()), "");
});

test("respond seam: bundle order x2; body moved from room", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.equal((build.match(
    /10h18-sentinel-respond-render\.js/g) || []).length, 2);
  assert.ok(build.indexOf("10h18-sentinel-respond-render.js") <
            build.indexOf("10h-sentinel-room.js"));
  const roomSrc = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  for (const name of ["flowLedgerHtml", "respondHtml",
      "messageHtml", "transcriptHtml", "pulsePairHtml"]) {
    assert.ok(!new RegExp("function " + name + "\\(")
      .test(roomSrc), name + " still defined in room");
  }
  /* sendWholeRoomMessage sends, not renders: flow seam 10h42. */
  assert.match(fs.readFileSync(
    "app/js/modules/10h42-sentinel-flow.js", "utf8"),
    /function sendWholeRoomMessage\(/);
  assert.match(fs.readFileSync(
    "app/js/modules/10h55-sentinel-live-core.js", "utf8"),
    /respondHtml\(s\)/);
});
