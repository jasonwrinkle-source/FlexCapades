"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = fs.readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = fs.readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8")
  + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8")
  + fs.readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
  + fs.readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8")
const sentinel = require("./helpers/family-source.cjs").roomSource() +
  (fs.readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js", "utf8") + fs.readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js", "utf8") + fs.readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8") + fs.readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8") + fs.readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8") + fs.readFileSync("app/js/modules/10h2-sentinel-agenda.js", "utf8")); // seam 3: agenda/focus moved out
const host = fs.readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");
const companion = fs.readFileSync("app/companion.html", "utf8");

// Vanilla law directions (phone defense in depth).
assert.strictEqual(room.wanderingAllowed("questcapades", "sexcapades"), false);
assert.strictEqual(room.wanderingAllowed("sexcapades", "questcapades"), true);
assert.strictEqual(room.wanderingAllowed("questcapades", "poliscapades"), true);
assert.strictEqual(room.wanderingAllowed("sexcapades", "sexcapades"), true);
assert.strictEqual(room.homeMapAddress("questcapades"), "quest.capades.io");

// Mixed agenda keeps home skins through normalize + questions.
const agenda = room.normalizeAgenda({ skin: "questcapades", topics: [
  { id: "xqu0001", label: "Seat", skin: "questcapades" },
  { id: "xpo0001", label: "Foreign", skin: "poliscapades" }] }, []);
const qs = room.agendaQuestions(agenda);
assert.strictEqual(qs.find(q => q.id === "xpo0001").skin, "poliscapades");

// Server: vanilla law on focus/agenda/propose/receipt paths.
assert.ok(lib.includes("function cap_wandering_allowed"));
assert.ok((lib.match(/cap_wandering_allowed\(\$room, \$skin\)/g) || []).length >= 5,
  "focus/reasons/breadcrumb/note/ghost record paths check wandering");
assert.ok(lib.includes("cap_is_adult_skin($skin) && !cap_is_adult_skin($defaultSkin)"),
  "agenda creation refuses Sex into vanilla");
assert.ok(mcp.includes("vanilla law: a vanilla room may never surface"),
  "show_topic/propose paths refuse Sex into vanilla");
assert.ok(mcp.includes("Cross-map wandering"), "facilitator prompt explains wandering");

// Phone: foreign fetch/render/home partition.
assert.ok(sentinel.includes("/hosted/data/skins/"), "phones fetch home skin data");
assert.ok(sentinel.includes("data-room-foreign-home"), "placard labelled with home map");
assert.ok(sentinel.includes("homeProfilePid(foreignRec.skin)"),
  "rating writes home-map partition");
assert.ok(sentinel.includes("createIdentityProfile(ident"),
  "home partition created same UUID, not selected");
assert.ok(host.includes("sxForeignTopicInfo"), "canonical host builds foreign info");
assert.ok(sentinel.includes("CROSS-MAP WANDERING"), "room prompt explains wandering");
assert.ok(companion.includes("Cross-map wandering"), "Companion updated");
console.log("foreign-widget-wandering ok");
