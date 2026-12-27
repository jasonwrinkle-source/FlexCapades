// LLM-proposed topics Tiers 1+2 (Jason rulings 2026-12-17):
// surface directly, host veto after; any participant promotes
// into own local skin; Tier 3 filter-up NOT built.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const read = (p) => readFileSync(p, "utf8");

// --- local registry behavior ---
const store = {};
global.window = {
  SX: { SX_ACTIVE_SKIN: "questcapades",
        SX_SKIN_TOPICS: [{ id: "xqu0001", name: "Your seat",
          question: "Who runs the game at the table?",
          poles: [{ key: "gm", label: "Game master" }, { key: "player", label: "Player" }] }] },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
};
global.localStorage = global.window.localStorage;
global.SexcapadesRuntime = { Storage: { local: {
  get: (k) => global.window.localStorage.getItem(k),
  set: (k, v) => global.window.localStorage.setItem(k, v),
  remove: (k) => { delete store[k]; }
} } };
eval(read("app/js/modules/03f2-local-topics.js"));
const SX = global.window.SX;

const rec = SX.sxRegisterRoomTopic({
  id: "local:12345678-1234-1234-1234-123456789abc",
  name: "Who holds the map",
  question: "Who should hold the map when the party splits?",
  widget: "triangle",
  poles: [{ key: "guide", label: "Guide" }, { key: "scout", label: "Scout" },
          { key: "party", label: "Whole party" }],
  research: { guide: { reasonList: [{ id: "R:local-x#r1", text: "One holder, no argument" }] } },
  provenance: { source: "facilitator-proposed", why: "No topic asks map custody",
                roomCode: "ABC123", at: "2026-12-17T19:00:00Z", lineage: [] },
});
assert.ok(rec, "room topic registers");
assert.equal(SX.sxIsPromotedLocalTopic(rec.id), false);
const info = SX.sxLocalTopicInfo(rec.id);
assert.equal(info.topic.widget, "triangle");
assert.equal(info.poles.length, 3);

// dedup: overlapping question/poles surface a candidate
const dupe = SX.sxRegisterRoomTopic({
  id: "local:87654321-1234-1234-1234-123456789abc",
  name: "Your seat at the table",
  question: "Who runs the game at the table, game master or player?",
  poles: [{ key: "gm", label: "Game master" }, { key: "player", label: "Player" }],
  provenance: { source: "facilitator-proposed", why: "test", lineage: [] },
});
const candidates = SX.sxLocalDedupCandidates(dupe);
assert.ok(candidates.some((c) => c.id === "xqu0001"), "dedup warns on near-duplicate");

// promote persists + export labels yours
const promoted = SX.sxPromoteLocalTopic(rec.id, {});
assert.equal(promoted.ok, true);
assert.equal(SX.sxIsPromotedLocalTopic(rec.id), true);
assert.ok(store["sxLocalTopics:questcapades"].includes(rec.id), "promotion persists per skin");
const exported = SX.sxLocalTopicsForExport(new Set([rec.id]));
assert.equal(exported.length, 1);
assert.equal(exported[0].local, true);
assert.equal(exported[0].yours, true);

// merge into canonical never moves ratings
const merged = SX.sxPromoteLocalTopic(dupe.id, { mergeInto: "xqu0001" });
assert.equal(merged.ok, true);
assert.equal(merged.ratingsMoved, false);

// invalid records fail closed
assert.equal(SX.sxRegisterRoomTopic({ id: "xqu9999", question: "q",
  poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }] }), null);
assert.equal(SX.sxRegisterRoomTopic({ id: "local:12345678-1234-1234-1234-123456789abc",
  question: "q", poles: [{ key: "a", label: "A" }] }), null, "poles 2-5 enforced");

// --- server contract (static pins; no PHP runtime in VM) ---
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = read("site-tree/public_html/mcp-server/mcp.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-helpers-lib.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php")
  + read("site-tree/public_html/mcp-server/tool-schema.php")
  + read("site-tree/public_html/mcp-server/tool-registry.php")
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-setup.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-sync.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-host.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
assert.ok(mcp.includes("'name' => 'propose_topic'"), "propose_topic tool listed");
assert.ok(mcp.includes("'propose_topic' => ['scope' => 'capades.write'"), "write scope");
assert.ok(mcp.includes("why_no_existing_topic"), "why statement required");
assert.ok(mcp.includes("give-receive shape poles must be exactly give then receive"),
  "flank vocabulary validated");
assert.ok(mcp.includes("cap_require_adult_room_binding($args['room_binding'], $skin)"),
  "Sex attested adult room only");
assert.ok(mcp.includes("find_topic_or_proposed"), "ghost/show resolve proposed topics");
assert.ok(lib.includes("cap_record_proposed_topic_event"), "room record stores proposed topic");
assert.ok(lib.includes("surface_directly_host_veto_after"), "no Allow gate");
assert.ok(lib.includes("vetoed_by_host"), "veto state reported");
assert.ok(!mcp.includes("filter_up") && !lib.includes("filter_up"),
  "Tier 3 filter-up not built");

// --- client contract ---
const room = require("./helpers/family-source.cjs").roomSource();
assert.ok(room.includes('ev.type === "proposed_topic"'), "host applies proposed_topic event");
assert.ok(room.includes("data-room-veto-topic"), "host veto control");
assert.ok(room.includes("data-room-promote-topic"), "any participant promote control");
const proto = read("site-tree/public_html/mcp-server/sage-protocol.php");
assert.ok(proto.includes("propose_topic with name, question, shape, poles, why_no_existing_topic"), "Sage protocol carries the tool");
assert.ok(proto.includes("Never announce the tool or any ID"), "protocol: no ID announcement");
const host = read("app/js/modules/03f0-canonical-widget-host.js");
assert.ok(host.includes("sxLocalTopicInfo"), "canonical host mounts local topics");
const exp = (read("app/js/modules/05ca-share-qr-codec.js") + read("app/js/modules/05cb0-profile-serialize.js") + read("app/js/modules/05cb-share-export-card.js"));
assert.ok(exp.includes("out.localTopics"), "export carries labelled local topics");
const imp = (read("app/js/modules/06c1a-import-result.js") + read("app/js/modules/06c1b-import-migrations.js") + read("app/js/modules/06c1c-apply-ratings.js") + read("app/js/modules/06c1d-ingest-dispatch.js"));
assert.ok(imp.includes("Import it into your local skin too?"), "import opt-in per topic");

console.log("proposed-topics: all assertions passed");
