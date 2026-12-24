// Steward meta-feedback Phase B (Jason ruling 2026-12-17):
// record_note (topic/session, host-private by default) and
// record_meta_feedback (queued host-device development export,
// no auto-send), stable IDs/idempotency, paste-back recovery only.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

// Normalizers fail closed.
assert.equal(room.normalizeRoomNote({ text: "  " }), null);
assert.deepEqual(room.normalizeRoomNote({
  text: "  keeps   coming back to continuity ", topic_id: "xqu0076",
  participant: "Ada", provenance: "participant-confirmed",
  client_id: "note-1",
}), { clientId: "note-1", topicId: "xqu0076",
  text: "keeps coming back to continuity", participant: "Ada",
  provenance: "participant-confirmed", shared: false },
  "host-private by default");
assert.equal(room.normalizeRoomNote({ text: "x", provenance: "guess" }).provenance,
  "participant-confirmed", "unknown provenance never upgrades to observation");
assert.equal(room.normalizeMetaFeedback({ category: "vibes", text: "x" }), null);
assert.deepEqual(room.normalizeMetaFeedback({
  category: "sync", text: "highlight landed late", topic_id: "xqu0076",
  client_id: "meta-1",
}), { clientId: "meta-1", category: "sync",
  text: "highlight landed late", topicId: "xqu0076" });
for (const category of ["capability", "sync", "usability", "facilitation",
  "pacing", "map-coverage", "cross-map", "research", "prompt"]) {
  assert.ok(room.normalizeMetaFeedback({ category, text: "obs" }), category);
}

// Development export carries notes + meta, nothing else.
const session = {
  sessionNotes: [{ topicId: "xqu0076", provenance: "participant-confirmed",
    participant: "Ada", text: "continuity matters" },
    { topicId: null, provenance: "facilitator-observation", text: "energy dipped" }],
  metaFeedback: [{ category: "pacing", topicId: "xqu0076", text: "dwelt too long" }],
};
const dev = room.developmentExportText(session);
assert.ok(dev.startsWith("<<<STEWARD_DEVELOPMENT_EXPORT>>>"));
assert.ok(dev.includes("note: xqu0076 | participant-confirmed | Ada | continuity matters"));
assert.ok(dev.includes("note: session | facilitator-observation | energy dipped"));
assert.ok(dev.includes("meta: pacing | xqu0076 | dwelt too long"));
assert.equal(room.developmentExportText({}), "");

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
  "cap_record_room_note_event", "cap_note_sync_state",
  "'note_sync' => cap_note_sync_state($room, 'note')",
  "'meta_sync' => cap_note_sync_state($room, 'meta_feedback')",
  "'deduped' => true", "cap_room_age_gate_ok($room)",
]) assert.ok(lib.includes(needle), `lib carries ${needle}`);
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8")
for (const needle of [
  "'name' => 'record_note'", "'name' => 'record_meta_feedback'",
  "'record_note' => ['scope' => 'capades.write'",
  "'record_meta_feedback' => ['scope' => 'capades.write'",
  "host-private by default", "Nothing auto-sends off the host device",
  "Paste-back is portable recovery only",
  "cap_require_adult_room_binding($args['room_binding'], $skin)",
]) assert.ok(mcp.includes(needle), `mcp carries ${needle}`);

// Client pins: host handling, ack, receipt export, prompt protocol.
const client = require("./helpers/family-source.cjs").roomSource() +
  (readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js", "utf8") + readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js", "utf8") + readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8") + readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8") + readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8") + readFileSync("app/js/modules/10h2-sentinel-agenda.js", "utf8")); // seam 3: agenda/focus moved out
for (const needle of [
  'ev.type === "note"', 'ev.type === "meta_feedback"',
  "sxStewardMetaQueue", "STEWARD_DEVELOPMENT_EXPORT",
  "RECORDING NOTES AND META-FEEDBACK",
  "appendNote(identity.pid, note.topicId, stored, note.shared)",
]) assert.ok(client.includes(needle), `client carries ${needle}`);

console.log("steward-meta-phase-b: PASS");
