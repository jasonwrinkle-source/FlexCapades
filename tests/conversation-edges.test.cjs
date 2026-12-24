// Conversation-edge enhancements (Jason ruling 2026-12-20):
// steelman restate-before-rebuttal counters, deference invitation
// from aggregates only, opt-in host-device follow-up check-ins,
// pace/tact signals from counters only. No emotion inference, no
// sincerity scoring, no content/private/Veil/free text in stats.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const Ledger = require("../app/js/modules/10h4-conversational-ledger.js");
const t0 = 2000000;

// --- Steelman counters + discussed-reason linkage ---
{
  const l = Ledger.create({ roomSkin: "questcapades",
    agendaTopicIds: ["alpha"], startedAt: t0 });
  l.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host", at: t0 });
  assert.strictEqual(l.recordSteelman({ state: "offered" }), true);
  assert.strictEqual(l.recordSteelman({ state: "declined" }), false,
    "declining is not a counter");
  l.recordReasonsDiscussed({ count: 3 });
  assert.strictEqual(l.recordSteelman({ state: "completed",
    discussedReasonCount: 2 }), true);
  // Vanilla law: Sex topic steelman never enters a vanilla ledger.
  assert.strictEqual(l.recordSteelman({ state: "offered",
    topicId: "secret", skin: "sexcapades" }), false);
  const s = l.summary(t0 + 60000, { admitted: [] });
  assert.strictEqual(s.steelman.offered, 1);
  assert.strictEqual(s.steelman.completed, 1);
  assert.strictEqual(s.steelman.reasons_discussed, 3);
  assert.strictEqual(s.steelman.reasons_discussed_linked, 2);
  assert.strictEqual(s.steelman.by_topic.alpha.completed, 1);
  assert.ok(!JSON.stringify(s).includes("secret"));
  assert.match(s.steelman.note, /own words/);
  assert.match(s.steelman.note, /no sincerity score/);
  const close = l.closeOut(t0 + 60000);
  assert.strictEqual(close.steelman_offered, 1);
  assert.strictEqual(close.steelman_completed, 1);
  assert.strictEqual(close.reasons_discussed_linked, 2);
  assert.ok(!JSON.stringify(close).includes("alpha"),
    "close-out carries no topic IDs");
}

// --- Deference: aggregates only, 5+ rule, invitation language ---
{
  const l = Ledger.create({ roomSkin: "questcapades",
    agendaTopicIds: ["alpha"], startedAt: t0 });
  l.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host", at: t0 });
  l.recordFloorHolder({ id: "seat-a", name: "Alex" }, t0 + 1000);
  l.recordFloorHolder(null, t0 + 101000); // 100 identified seconds, one seat
  const admitted4 = ["a", "b", "c", "d"].map(x =>
    ({ id: "seat-" + x, name: x.toUpperCase() }));
  let s = l.summary(t0 + 110000, { admitted: admitted4 });
  assert.strictEqual(s.deference.signal, "none",
    "no pattern named below five admitted seats");
  assert.strictEqual(s.deference.quiet_seats, null);
  assert.strictEqual(s.deference.invitation, null);
  const admitted6 = admitted4.concat([
    { id: "seat-e", name: null, anonymous: true },
    { id: "seat-f", name: "Fi" }]);
  s = l.summary(t0 + 110000, { admitted: admitted6 });
  assert.strictEqual(s.deference.signal, "invite-quiet-seats");
  assert.strictEqual(s.deference.quiet_seats, 5);
  assert.match(s.deference.invitation, /welcome/);
  assert.match(s.deference.invitation, /passing is complete/);
  assert.ok(!JSON.stringify(s.deference).includes("Alex"),
    "deference block carries no names");
  assert.ok(!JSON.stringify(s.deference).includes("seat-"),
    "deference block carries no seat IDs");
  assert.match(s.deference.note, /never as an accusation/);
  assert.match(s.deference.note, /quiet is not deference/);
  const text = l.text(t0 + 110000, { admitted: admitted6 });
  assert.match(text, /Deference pattern \(host\/facilitator only\)/);
  assert.strictEqual(l.closeOut(t0 + 110000).deference_invite_signal, 0,
    "close-out has no admitted context, so no named pattern persists");
}

// --- Pace/tact from counters only ---
{
  const l = Ledger.create({ roomSkin: "questcapades",
    agendaTopicIds: ["alpha", "beta"], startedAt: t0 });
  l.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host", at: t0 });
  let s = l.summary(t0 + 30000, { admitted: [] });
  assert.strictEqual(s.pace.recommendation, "steady");
  l.recordRepair({ topicId: "alpha" });
  l.recordRepair({ topicId: "alpha" });
  s = l.summary(t0 + 40000, { admitted: [] });
  assert.ok(s.pace.signals.includes("repair-cluster"));
  assert.strictEqual(s.pace.recommendation, "slow-and-recap");
  l.recordFocus({ topicId: "beta", skin: "questcapades", source: "host", at: t0 + 50000 });
  l.recordNudge({ choice: "next", focusTopicId: "beta", at: t0 + 51000 });
  l.recordNudge({ choice: "next", focusTopicId: "beta", at: t0 + 52000 });
  s = l.summary(t0 + 60000, { admitted: [] });
  assert.strictEqual(s.pace.recommendation, "consider-advancing");
  l.recordNudge({ choice: "stay", focusTopicId: "beta", at: t0 + 61000 });
  l.recordNudge({ choice: "stay", focusTopicId: "beta", at: t0 + 62000 });
  l.recordNudge({ choice: "stay", focusTopicId: "beta", at: t0 + 63000 });
  s = l.summary(t0 + 70000, { admitted: [] });
  assert.strictEqual(s.pace.recommendation, "stay-and-deepen");
  l.recordPause({ at: t0 + 71000 });
  s = l.summary(t0 + 80000, { admitted: [] });
  assert.strictEqual(s.pace.recommendation, "hold");
  assert.match(s.pace.note, /never a reading of feelings/);
}

// --- Follow-up check-ins: consent, host-device, cancel, drift ---
{
  const F = Ledger.followup;
  assert.ok(F, "followup factory exported");
  assert.strictEqual(F.createRecord({ consent: false, days: [7],
    roomSkin: "questcapades", at: t0 }), null, "explicit consent required");
  assert.strictEqual(F.createRecord({ consent: true, days: [3],
    roomSkin: "questcapades", at: t0 }), null, "only 2/7 days");
  const rec = F.createRecord({ consent: true, days: [7, 2],
    roomSkin: "questcapades", at: t0, topicsFocused: 4,
    baselineMovement: { advocacy: { up: 2, down: 1, new: 0, unrated: 0 },
      receptivity: { up: 0, down: 0, new: 1, unrated: 0 } } });
  assert.deepStrictEqual(rec.days, [2, 7]);
  assert.strictEqual(F.dueRecords([rec], t0 + 86400000).length, 0);
  assert.strictEqual(F.dueRecords([rec], t0 + 2 * 86400000).length, 1);
  const ret = F.recordReturn(rec, { day: 2, at: t0 + 2 * 86400000,
    returnedSeats: 5,
    currentMovement: { advocacy: { up: 5, down: 1, new: 1, unrated: 0 },
      receptivity: { up: 1, down: 0, new: 1, unrated: 0 } } });
  assert.strictEqual(ret.returned_seats, 5);
  assert.strictEqual(ret.drift.by_flank.advocacy.up, 3);
  assert.strictEqual(ret.drift.by_flank.advocacy.new, 1);
  assert.strictEqual(ret.drift.by_flank.receptivity.up, 1);
  assert.strictEqual(ret.drift.total_changes, 5);
  assert.strictEqual(F.recordReturn(rec, { day: 2 }), null,
    "one return per scheduled day");
  assert.strictEqual(F.dueRecords([rec], t0 + 2 * 86400000).length, 0,
    "recorded return clears that due day");
  assert.strictEqual(F.dueRecords([rec], t0 + 7 * 86400000).length, 1);
  assert.deepStrictEqual(F.cancelRecord([rec], rec.id), [],
    "cancel deletes the record");
  const recJson = JSON.stringify(rec);
  for (const bad of ["seat-", "private", "veil", "transcript"]) {
    assert.ok(!recJson.toLowerCase().includes(bad),
      "follow-up record excludes " + bad);
  }
}

// --- Wiring pins ---
const core = read("app/js/modules/05b0b-prompt-core.js");
assert.match(core, /restate that reason in their own words first/);
assert.match(core, /no one is scored for sincerity/);
const room = read("app/js/modules/10h-sentinel-room.js");
for (const needle of ["data-room-steelman-offered",
  "data-room-steelman-completed", "markSteelman", "recordReasonsDiscussed",
  "data-room-followup-schedule", "data-room-followup-consent",
  "sx-followup-checkins-v1", "No server push",
  "DEFERENCE:", "PACE:", "STEELMAN IN THE ROOM"]) {
  assert.ok(room.includes(needle), "sentinel wiring has " + needle);
}
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
assert.ok(lib.includes("$clean['steelman']['by_topic']"),
  "mcp whitelist vanilla-filters steelman topics");
const mcp = read("site-tree/public_html/mcp-server/mcp.php");
for (const needle of ["Steelman: offered", "Deference pattern",
  "never an accusation", "Pace: "]) {
  assert.ok(mcp.includes(needle), "room_status text has " + needle);
}
const collect = read("site-tree/public_html/hosted/api/collect.php");
assert.ok(collect.includes("conv_steelman_completed"), "collect stores steelman");
const stats = read("app/js/modules/02a2-stats-collection.js");
assert.ok(stats.includes("steelman_completed"), "host stats accumulate steelman");
assert.ok(stats.includes("Follow-up check-in due on this device"),
  "due follow-up surfaces in host stats");
const privacy = read("site-tree/public_html/hosted/privacy.html");
assert.ok(privacy.includes("<strong>Follow-up check-ins.</strong>"));
assert.ok(privacy.includes("no sincerity is scored"));
assert.ok(privacy.includes("never an accusation"));
const methodology = read("site-tree/public_html/hosted/methodology.html");
assert.ok(methodology.includes("Steelman counters"));
assert.ok(methodology.includes("no server push exists"));

console.log("conversation-edges: all checks pass");
