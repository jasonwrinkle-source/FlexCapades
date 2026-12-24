// Steward meta-feedback Phase A (Jason ruling 2026-12-17): live
// rating state on one event ledger — completion counts and
// group-shared plus host-audience (host & facilitator only,
// Jason 2026-12-19) advocacy/receptivity, existing opt-in reused,
// unrated absent never neutral, deltas since last check,
// encounter-ledger summary for close verification.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

const agenda = room.normalizeAgenda({
  skin: "questcapades", source: "test", topicIds: ["xqu0001", "xqu0076"],
}, [{ id: "xqu0001", label: "Your seat" }, { id: "xqu0076", label: "Character Mortality" }]);
const host = new room.Session("host");
host.hostId = host.me;
host.agenda = agenda;
host.questions = room.agendaQuestions(agenda);
host.info = { distribution: "everyone",
  sharing: { defaultAudience: "private", maxAudience: "group", scopes: ["agenda", "all"] } };
host.focus = { topicId: "xqu0001", stepIndex: 0, seq: 1 };

function member(id, name, share, veil) {
  const m = host.member(id);
  m.name = name; m.admitted = true; m.share = share; m.veil = !!veil;
  m.ratings = {}; m.done = {};
  return m;
}
const group = { audience: "group", scope: "agenda", veiled: false, seq: 1 };
const ada = member("g1", "Ada", group);
ada.ratings.xqu0001 = { advocacy: { run: 80, intensity: 80 }, receptivity: { play: 40, intensity: 40 } };
ada.done.xqu0001 = true;
const priv = member("g2", "Priv", { audience: "private", scope: "agenda", veiled: false, seq: 1 });
priv.ratings.xqu0001 = { advocacy: { run: -90 } }; priv.done.xqu0001 = true;
const hostOnly = member("g3", "HostOnly", { audience: "host", scope: "agenda", veiled: false, seq: 1 });
hostOnly.ratings.xqu0001 = { advocacy: { run: 10 } }; hostOnly.done.xqu0001 = true;
const veiled = member("g4", "Veiled", group, true);
veiled.ratings.xqu0001 = { advocacy: { run: 70 } }; veiled.done.xqu0001 = true;
const waiting = host.member("g5");
waiting.name = "Waiting"; waiting.admitted = false; waiting.share = group;
waiting.ratings = { xqu0001: { advocacy: { run: 5 } } }; waiting.done = { xqu0001: true };

const snap = room.buildRatingStateSnapshot(host);
assert.equal(snap.admitted_count, 4, "waiting member not admitted");
assert.equal(snap.group_shared_count, 1, "group opt-ins counted separately");
assert.equal(snap.host_shared_count, 1, "host-audience opt-in reaches facilitator");
assert.equal(snap.eligible_count, 2, "eligible = group + host-audience opt-ins");
assert.equal(snap.current_topic_id, "xqu0001");
assert.deepEqual(snap.topics.xqu0001, {
  eligible_count: 2, completed_count: 2,
  shared: [{ name: "Ada", audience: "group", rating: {
    advocacy: { run: 80, intensity: 80 },
    receptivity: { play: 40, intensity: 40 } } },
  { name: "HostOnly", audience: "host", rating: {
    advocacy: { run: 10 } } }],
}, "group + host-audience opt-ins named/valued with audience; private/Veiled/waiting absent");
assert.deepEqual(snap.topics.xqu0076,
  { eligible_count: 2, completed_count: 0, shared: [] },
  "unrated topic: zero completion, no shared values, never neutral");
const serialized = JSON.stringify(snap);
for (const leaked of ["Priv", "Veiled", "Waiting", "-90"]) {
  assert.ok(!serialized.includes(leaked), `snapshot must not carry ${leaked}`);
}

// Sanitizer: numbers clamped, junk dropped, flanks separate.
assert.deepEqual(room.sanitizeRatingForSteward(
  { give: 250, receive: -250, note: "x", advocacy: { a: 12.6, b: "no" } }),
  { give: 100, receive: -100, advocacy: { a: 13 } });
assert.equal(room.sanitizeRatingForSteward({ note: "only text" }), null);

// Server contract pins.
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
for (const needle of [
  "host_rating_state", "cap_sanitize_rating_state",
  "cap_encounter_ledger", "topic_changed_seq", "changed_topic_ids",
  "'rating_state' => cap_rating_state_public($room, $sinceSeq)",
  "'encounter_ledger' => cap_encounter_ledger($room)",
]) assert.ok(lib.includes(needle), `lib carries ${needle}`);
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8")
assert.ok(mcp.includes("rating_state is live completion plus shared ratings"));
assert.ok(mcp.includes("audience host = host and facilitator only"));
assert.ok(lib.includes("'host_shared_count'"));
assert.ok(lib.includes("$aud = ($person['audience'] ?? '') === 'host'"));
assert.ok(mcp.includes("'since_seq'"));
assert.ok(!mcp.includes("Contains no ratings."), "stale room_status claim retired");

// Client forwarding + prompt pins.
const client = require("./helpers/family-source.cjs").roomSource() +
  (readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js", "utf8") + readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js", "utf8") + readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8") + readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8") + readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8") + readFileSync("app/js/modules/10h2-sentinel-agenda.js", "utf8")); // seam 3: agenda/focus moved out
assert.ok(client.includes('action: "host_rating_state"'));
assert.ok(client.includes("LIVE RATING STATE"));
assert.ok(client.includes("encounter_ledger"));

console.log("steward-meta-phase-a: PASS");
