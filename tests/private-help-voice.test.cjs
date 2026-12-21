"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const php = fs.readFileSync(path.join(root,
  "site-tree/public_html/hosted/api/voice-token.php"), "utf8");
const client = fs.readFileSync(path.join(root,
  "app/js/modules/10h-sentinel-room.js"), "utf8");
const { FacilitatorSession } = require(path.join(root,
  "steward-livekit/src/session.js"));

// Server: help scope is one consenting seat, 2-person token, capped.
assert.match(php, /function vHelpSeat/);
assert.match(php, /private_help_refused/);
assert.match(php, /private_help_busy/);
assert.match(php, /'private_help' => vHelpSeat\(\$scope\) !== null/);
assert.match(php, /vHelpSeat\(\(string\)\$row\['scope'\]\) !== null \? 2/);
// Client: private button, sealed request, duck + room-mic mute.
assert.match(client, /data-room-voice-help/);
assert.match(client, /action: "help_request"/);
assert.match(client, /setRoomAudioDucked\(true\)/);
assert.match(client, /The room cannot hear/);

(async () => {
  const spoken = [];
  const s = new FacilitatorSession({ room: "ABCD", scope: "help-seat1",
    skin: "questcapades",
    stt: async (a) => a,
    llm: async () => "Tap the green button. [[TOOL:show_topic {}]]",
    tts: async (t) => t, speak: async (a) => spoken.push(a),
    mcp: { call: async () => { throw new Error("must not record"); } } });
  assert.equal(s.privateHelp, true);
  assert.equal(s.voiceRoom, "capades-ABCD-help-seat1");
  assert.equal(s.identity, "agent-help-seat1");
  assert.equal(s.caps.maxParticipants, 2);
  assert.match(s.announce(), /private voice help/);
  assert.match(s.systemPrompt(), /only to them/);
  assert.equal(s.joinSeat({ id: "seat-other" }).ok, false);
  assert.equal(s.joinSeat({ id: "seat-seat1" }).ok, true);
  const seat = { id: "seat-seat1", voiceRoom: s.voiceRoom,
    consentGranted: true, skin: "questcapades" };
  const other = await s.turn("hello", { ...seat, id: "seat-other" });
  assert.equal(other.dropped, true);
  const r = await s.turn("how do I rate this?", seat);
  assert.match(r.speechText, /green button/);
  assert.doesNotMatch(r.speechText, /TOOL/);
  assert.equal(r.tools.length, 0);
  // Whole scope unchanged.
  const w = new FacilitatorSession({ room: "ABCD", scope: "whole",
    skin: "questcapades" });
  assert.equal(w.privateHelp, false);
  assert.throws(() => new FacilitatorSession({ room: "ABCD",
    scope: "help-bad:seat", skin: "questcapades" }), /bad_scope/);
  console.log("private-help-voice PASS");
})().catch((e) => { console.error(e); process.exit(1); });
