// Conversational-ability extensions (Jason ruling 2026-12-20,
// following Clawdia's audit): steering first, silence clocks +
// narrowed airtime same wave, movement aggregate-only, affect
// redesigned as activity counters, repair explicit-only, unasked
// narrowed, aftermath host-device aggregate only.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const Ledger = require("../app/js/modules/10h4-conversational-ledger.js");

const t0 = 1000000;
const l = Ledger.create({ roomSkin: "questcapades",
  agendaTopicIds: ["alpha", "beta", "gamma"], startedAt: t0 });

// Steering + silence: focus, first visible response, revisit,
// outside-agenda wandering, host override.
l.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host", at: t0 + 1000 });
l.recordNudge({ choice: "stay", focusTopicId: "alpha", at: t0 + 6000 });
l.recordFocus({ topicId: "delta", skin: "poliscapades", source: "mcp-chat",
  outsideAgenda: true, at: t0 + 31000 });
l.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host",
  hostOverride: true, at: t0 + 61000 });
let s = l.summary(t0 + 71000, { admitted: [] });
assert.strictEqual(s.steering.agenda_topics_original, 3);
assert.strictEqual(s.steering.agenda_topics_covered, 1);
assert.strictEqual(s.steering.outside_agenda_focuses, 1);
assert.strictEqual(s.steering.wandering_focuses, 1);
assert.strictEqual(s.steering.host_overrides, 1);
assert.strictEqual(s.steering.revisits, 1);
assert.strictEqual(s.steering.time_per_topic[0].seconds, 30);
assert.deepStrictEqual(s.silence.first_visible_response_seconds, [5]);
assert.strictEqual(s.silence.seconds_since_focus, 10);
assert.match(s.silence.note, /Silence is not a position/);
assert.deepStrictEqual(s.unasked.agenda_never_focused, ["beta", "gamma"]);

// Vanilla law: a Sex topic can never enter a vanilla room ledger.
assert.strictEqual(l.recordFocus({ topicId: "secret", skin: "sexcapades",
  source: "host", at: t0 + 72000 }), false);
assert.strictEqual(l.recordMovement({ topicId: "secret", skin: "sexcapades",
  before: { advocacy: 0 }, after: { advocacy: 10 } }), false);
s = l.summary(t0 + 73000, { admitted: [] });
assert.ok(!JSON.stringify(s).includes("secret"), "no Sex topic in vanilla counters");

// Narrowed airtime: identification seconds, transfers while held,
// never-identified naming suppressed below 5 and for Veiled.
l.recordFloorHolder({ id: "seat-a", name: "Alex" }, t0 + 80000);
l.recordFloorHolder({ id: "seat-b", name: "Bo" }, t0 + 90000);
l.recordFloorHolder(null, t0 + 100000);
l.recordComment({ senderId: "seat-a", source: "typed", at: t0 + 101000 });
l.recordComment({ senderId: "seat-b", source: "dictated", anonymous: true, at: t0 + 102000 });
const admitted3 = [{ id: "seat-a", name: "Alex" }, { id: "seat-b", name: "Bo" },
  { id: "seat-c", name: "Cy" }];
s = l.summary(t0 + 110000, { admitted: admitted3 });
assert.strictEqual(s.airtime.turns, 2);
assert.strictEqual(s.airtime.transfers_while_held, 1);
assert.strictEqual(s.airtime.identified_seconds_total, 20);
assert.strictEqual(s.airtime.seats_never_identified, 1);
assert.deepStrictEqual(s.airtime.never_identified_names, [],
  "small room: never-identified names withheld");
assert.deepStrictEqual(s.airtime.comments, { typed: 1, dictated: 1, unknown: 0 });
const admitted6 = admitted3.concat([{ id: "seat-d", name: "Di" },
  { id: "seat-e", name: null, anonymous: true }, { id: "seat-f", name: "Fi" }]);
s = l.summary(t0 + 110000, { admitted: admitted6 });
assert.deepStrictEqual(s.airtime.never_identified_names.sort(), ["Cy", "Di", "Fi"],
  "room >=5 names non-Veiled never-identified only");

// Movement aggregate-only, per flank, never averaged; absent flank
// is no position (new/unrated), unchanged not counted.
l.recordMovement({ topicId: "alpha", skin: "questcapades",
  before: { advocacy: 10, receptivity: 0 }, after: { advocacy: 20, receptivity: -5 } });
l.recordMovement({ topicId: "alpha", skin: "questcapades",
  before: null, after: { give: 30 } });
l.recordMovement({ topicId: "alpha", skin: "questcapades",
  before: { give: 30 }, after: null });
l.recordMovement({ topicId: "alpha", skin: "questcapades",
  before: { advocacy: 20 }, after: { advocacy: 20 } });
s = l.summary(t0 + 120000, { admitted: [] });
assert.deepStrictEqual(s.movement.totals_by_flank.advocacy,
  { up: 1, down: 0, new: 0, unrated: 0 });
assert.deepStrictEqual(s.movement.totals_by_flank.receptivity,
  { up: 0, down: 1, new: 0, unrated: 0 });
assert.deepStrictEqual(s.movement.totals_by_flank.give,
  { up: 0, down: 0, new: 1, unrated: 1 });
assert.ok(!JSON.stringify(s.movement).includes("seat-"),
  "movement carries no seat attribution");
assert.match(s.movement.note, /never averaged/);

// Repair explicit-only + unasked suggested/vetoed.
l.recordRepair({ topicId: "alpha" });
l.recordNudge({ choice: "topic", topicId: "gamma", focusTopicId: "alpha" });
l.recordNudge({ choice: "topic", topicId: "beta", focusTopicId: "alpha" });
l.recordProposed({ state: "surfaced" });
l.recordProposed({ state: "vetoed" });
s = l.summary(t0 + 130000, { admitted: [] });
assert.strictEqual(s.repair.explicit_signals, 1);
assert.deepStrictEqual(s.unasked.suggested_never_focused.sort(), ["beta", "gamma"]);
assert.strictEqual(s.unasked.vetoed_count, 1);
assert.match(s.unasked.note, /never be resurfaced/);

// Activity counters: counts of acts, never emotion.
assert.strictEqual(s.activity_counters.paceVotes, 3);
assert.strictEqual(s.activity_counters.comments, 2);
assert.strictEqual(s.activity_counters.floorClaims, 2);
assert.strictEqual(s.activity_counters.sharedRatingChanges, 3);
assert.match(s.activity_counters.note, /Not an emotion measure/);
const ledgerSrc = read("app/js/modules/10h4-conversational-ledger.js");
assert.ok(!/sxHeat|heatValue|checkIn|safeSignal|emergencyCheck/.test(ledgerSrc),
  "ledger never reads heat or safety signals");

// Close-out: aggregate only — no names, seat IDs, topic IDs.
const close = l.closeOut(t0 + 140000);
const closeJson = JSON.stringify(close);
for (const forbidden of ["Alex", "Bo", "seat-a", "alpha", "beta", "gamma"]) {
  assert.ok(!closeJson.includes(forbidden), "close-out excludes " + forbidden);
}
assert.strictEqual(close.topics_focused, 2);
assert.strictEqual(close.repair_signals, 1);
assert.strictEqual(close.first_response_avg_seconds, 5);

// Facilitator text framing.
const text = l.text(t0 + 140000, { admitted: admitted3 });
for (const needle of ["Silence is not a position", "Invite the quiet seat",
  "never averaged", "not emotion", "never resurface"]) {
  assert.ok(text.toLowerCase().includes(needle.toLowerCase()), "text has " + needle);
}

// Wiring pins: both facilitator surfaces, repair path, docs.
const room = read("app/js/modules/10h-sentinel-room.js");
for (const needle of ["convLedger", "forwardConvCountersToMcp",
  "host_conversational_counters", "data-room-repair", "sendRepairSignal",
  'case "repair"', "recordMovement", "recordFloorHolder",
  "conversational: _close", "topics_focused: _close ? _close.topics_focused"]) {
  assert.ok(room.includes(needle), "sentinel wiring has " + needle);
}
assert.ok(room.includes("var convLine = convText(s)"),
  "host-device facilitator surface carries counters");
const bundle = read("app/data/build-bundle.py");
assert.ok(bundle.includes('"10h4-conversational-ledger.js"'), "ledger in bundle");
assert.ok(bundle.indexOf("10h4-conversational-ledger.js") <
  bundle.indexOf('"10h-sentinel-room.js"'), "ledger loads before sentinel room");
const relay = read("site-tree/public_html/hosted/api/relay.php");
assert.ok(relay.includes("'repair'"), "relay accepts repair kind");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
for (const needle of ["cap_host_conversational_counters",
  "cap_sanitize_conv_value", "'conversational_counters' =>",
  "sexcapades"]) {
  assert.ok(lib.includes(needle), "mcp lib has " + needle);
}
const mcp = read("site-tree/public_html/mcp-server/mcp.php");
assert.ok(mcp.includes("Conversational counters"), "room_status text carries counters");
assert.ok(mcp.includes("silence is not a position"), "room_status framing");
const collect = read("site-tree/public_html/hosted/api/collect.php");
assert.ok(collect.includes("conv_floor_turns"), "collect stores conv counters");
assert.ok(collect.includes(">= 5"), "collect suppresses small rooms");
const stats = read("app/js/modules/02a2-stats-collection.js");
assert.ok(stats.includes("h.conversational"), "host stats accumulate conv aggregates");
const privacy = read("site-tree/public_html/hosted/privacy.html");
assert.ok(privacy.includes("Conversational counters in live rooms"),
  "privacy discloses conversational counters");
assert.ok(privacy.includes("silence is never treated as a position"));
const methodology = read("site-tree/public_html/hosted/methodology.html");
assert.ok(methodology.includes("<strong>Conversational counters.</strong>"),
  "methodology explains conversational counters");
assert.ok(methodology.includes("never as emotion"));

console.log("conversational-counters: all checks pass");

// Pause (Jason 2026-12-20): anyone pauses, clocks hold, counters only.
{
  const p = Ledger.create({ roomSkin: "questcapades",
    agendaTopicIds: ["alpha"], startedAt: t0 });
  p.recordFocus({ topicId: "alpha", skin: "questcapades", source: "host", at: t0 });
  assert.strictEqual(p.recordPause({ at: t0 + 10000 }), true);
  assert.strictEqual(p.recordPause({ at: t0 + 11000 }), false);
  let ps = p.summary(t0 + 40000, { admitted: [] });
  assert.strictEqual(ps.pause.paused, true);
  assert.strictEqual(ps.pause.count, 1);
  assert.strictEqual(ps.pause.current_seconds, 30);
  assert.strictEqual(ps.silence.seconds_since_focus, 10);
  assert.strictEqual(ps.room_seconds, 10);
  assert.match(p.text(t0 + 40000, {}), /PAUSED/);
  assert.strictEqual(p.recordResume({ at: t0 + 40000 }), true);
  ps = p.summary(t0 + 50000, { admitted: [] });
  assert.strictEqual(ps.pause.paused, false);
  assert.strictEqual(ps.pause.total_seconds, 30);
  assert.strictEqual(ps.silence.seconds_since_focus, 20);
  const co = p.closeOut(t0 + 50000);
  assert.strictEqual(co.pause_count, 1);
  assert.strictEqual(co.pause_seconds, 30);
  const room = read("app/js/modules/10h-sentinel-room.js");
  assert.match(room, /data-room-pause/);
  assert.match(room, /pauseCommandOf/);
  assert.match(room, /one-line recap/);
  assert.match(read("site-tree/public_html/hosted/api/relay.php"),
    /pause_request.*pause_state/);
}
