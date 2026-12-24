/* Steward Dance meta-feedback (2026-12-17): pole-tip reasons are the
   primary selection interface, synchronization is conversationally
   invisible, facilitation is map-driven, notes carry provenance, and
   Polis unified ratings archive-not-average.
   Run: node tests/dance-meta-feedback.test.cjs */
"use strict";
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const root = join(__dirname, "..");
const read = p => readFileSync(join(root, p), "utf8");

// --- Canonical placard widget: selectable pole-tip reasons ---
const widget = read("site-tree/public_html/widgets/placard-widget.js");
const widgetCss = read("site-tree/public_html/widgets/placard-widget.css");
assert.match(widget, /PRIMARY reason-selection interface/);
assert.match(widget, /opts\.getReasonState/, "host highlight/selection state hook");
assert.match(widget, /opts\.onReasonToggle/, "host toggle hook (tap sends nothing itself)");
assert.match(widget, /__sxRefreshPoleTipReasons/, "live highlight refresh handle");
assert.match(widget, /aria-pressed/, "reasons are toggle buttons");
assert.match(widget, /" is-highlighted is-highlighted-" \+ st\.highlightState/);
assert.match(widget, /is-selected/, "selection distinct from highlight");
assert.match(widget, /Steward is discussing this now/);
assert.match(widget, /you tagged it influential/);
assert.match(widget, /pw-tip-flanks/, "advocacy/receptivity flank toggle in tip (Jason 2026-12-19)");
assert.match(widget, /Mobile tap \(and click\) pins the pole tip/);
assert.match(widget, /ev\.key === "Escape"/, "escape closes, preserving selections");
assert.match(widget, /poleReasons\(tipState\.poleKey\)/, "per-pole reasons only");
assert.ok(!widget.includes("reasons are read-only here"), "read-only tip superseded");
assert.match(widgetCss, /min-height:44px/, "adequate touch targets");
assert.match(widgetCss, /\.pw-tip-reason\.is-selected/);
assert.match(widgetCss, /\.pw-tip-reason\.is-highlighted-discussed/);

// --- Canonical host: private manual weight default, pass-through ---
const host = read("app/js/modules/03f0-canonical-widget-host.js");
assert.match(host, /__sxSetReasonWeight\(pid, topicId, ref\.reasonId, 100, "manual", ref\.flank\)/);
assert.match(host, /container\.__sxRefreshPoleTipReasons/);

// --- Sentinel room: demoted list, Signal outside disclosure, wiring ---
const roomSrc = require("./helpers/family-source.cjs").roomSource() +
  read("app/js/modules/10h29-sentinel-reason-render.js") +
  read("app/js/modules/10h34-sentinel-reason-actions.js") +
  (read("app/js/modules/10h2a-sentinel-agenda-core.js") + read("app/js/modules/10h2b-sentinel-agenda-markers.js") + read("app/js/modules/10h2d-sentinel-agenda-preview.js") + read("app/js/modules/10h2c-sentinel-agenda-suggested.js") + read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js") + read("app/js/modules/10h2-sentinel-agenda.js")); // seam 3: agenda/focus moved out
assert.ok(!roomSrc.includes("<details data-room-all-reasons>"),
  "All Reasons cut; reasons only in pole tap overlay");
assert.match(roomSrc, /data-room-signal-reasons/,
  "Signal Steward consent button remains");
assert.match(roomSrc, /getReasonState: function/);
assert.match(roomSrc, /onReasonToggle: function \(ref\) \{\s*return toggleInfluentialReason\(ref\);/);
assert.match(roomSrc, /refreshPoleTipReasons\(\);/, "highlight arrival refreshes open tip");
assert.ok(widget.includes("a tap sends nothing)"), "tap sends nothing by itself");

// --- Prompt: invisible sync, map-driven, by-ear, provenance ---
for (const phrase of [
  /Synchronization is conversationally invisible/,
  /mention the widget only when genuinely helpful/i,
  /facilitation is map-driven, not bound to a single topic or (to )?agenda order/i,
  /meander across topics as the conversation discovers/,
  /recognizable reason language/,
  /natural paraphrases and illustrations/,
  /confirmed breadcrumbs are only for genuinely unmapped discoveries/i,
  /increasingly narrow questions at the expense of exploring the map/,
  /follow entirely by ear/,
  /never read receipts, markers, or IDs aloud/,
  /participant testimony, your own facilitator observation\/hypothesis, or canonical map material/,
  /confirmed or unconfirmed/,
  /Never present facilitator inference or a steelman as participant testimony/,
  /provenance-labelled, capped/,
  /blocking synchronization and verification/i,
  /outside-agenda topics move freely, host veto after/,
]) assert.match(roomSrc, phrase, String(phrase));

/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = read("site-tree/public_html/mcp-server/mcp.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-helpers-lib.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php")
  + "\n" + read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php")
  + read("site-tree/public_html/mcp-server/tool-schema.php")
  + read("site-tree/public_html/mcp-server/tool-registry.php")
for (const phrase of [
  /Synchronization is conversationally invisible/,
  /map-driven, not bound to a single topic or agenda order/,
  /pole tips/,
  /follow entirely by ear/,
  /provenance/,
  /facilitator inference or steelman is never participant testimony/,
]) assert.match(mcp, phrase, "mcp " + phrase);

const core = read("app/js/modules/05b0b-prompt-core.js");
assert.match(core, /canonical map drive exploration/);
assert.match(core, /provenance: who said it/);
const byok = ((read("app/js/modules/10e0a-neg-guide-generate.js") + read("app/js/modules/10e0b-neg-guide-esign-forms.js")) + read("app/js/modules/10e-setter-ai-byok.js") + read("app/js/modules/10e1-steward-room.js"));
assert.match(byok, /Synchronization is conversationally invisible/);
assert.match(byok, /map-driven, not bound to a single topic or agenda order/);
const companion = read("app/companion.html");
assert.match(companion, /tap a pole label to open that pole's reasons/);
assert.match(companion, /conversationally invisible/);
assert.match(companion, /provenance/);
const guide = read("docs/mcp-room-host-guide-2026-12-16.md");
assert.match(guide, /pole tips/);
assert.match(guide, /map-driven/);

// --- Polis unified migration: archive, never average/invent ---
const ingest = (read("app/js/modules/06c1a-import-result.js") + read("app/js/modules/06c1b-import-migrations.js") + read("app/js/modules/06c1c-apply-ratings.js") + read("app/js/modules/06c1d-ingest-dispatch.js"));
const fnStart = ingest.indexOf("function sxMigratePolisUnified");
const fnEnd = ingest.indexOf("\n        // Widget-fit shape migration", fnStart);
assert.ok(fnStart >= 0 && fnEnd > fnStart, "Polis import migration present");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(ingest.slice(fnStart, fnEnd), ctx);
{
  const profile = {
    skin: "poliscapades", taxonomyVersion: "2026-12-16.1",
    ratings: {
      xpo0015: { advocacy: { "higher-taxes": 40, intensity: 40 } }, // merged survivor
      xpo0098: { advocacy: { "keep-raise": 80, intensity: 80 } },   // retired
      xpo0001: { advocacy: { line: 10, intensity: 50 } },           // untouched
    },
    notes: { xpo0015: ["old tax note"] },
  };
  const dropped = [];
  ctx.sxMigratePolisUnified(profile, new Set(), [], dropped);
  assert.deepEqual(Object.keys(profile.ratings), ["xpo0001"],
    "changed-meaning Polis ratings archive, topics return unrated");
  assert.equal(profile.taxonomyVersion, "2026-12-17");
  assert.deepEqual(dropped.map(r => `${r.section}:${r.key}`).sort(),
    ["notes:xpo0015", "ratings:xpo0015", "ratings:xpo0098"]);
  assert.ok(dropped.every(r => r.kind === "retired" && r.label));
  // Post-integration exports and samples never archive.
  for (const extra of [{ taxonomyVersion: "2026-12-17" }, { sampleProfile: true }]) {
    const p = { skin: "poliscapades", ratings: { xpo0015: { advocacy: {} } }, ...extra };
    const d = [];
    ctx.sxMigratePolisUnified(p, new Set(), [], d);
    assert.ok(p.ratings.xpo0015 && d.length === 0, "post-Polis/sample untouched");
  }
}
// Storage v10 -> v11.
const storage = (read("app/js/modules/09a-profile-storage-migrations.js") + read("app/js/modules/09b-profile-storage-live.js") + read("app/js/modules/09c-profile-storage-menu.js"));
assert.match(storage, /PROFILE_STORAGE_VERSION = 18/);
const migStart = storage.indexOf("function migrateStoredProfilePayload");
const migEnd = storage.indexOf("\n  function readStoredProfilePayload", migStart);
const sctx = { console };
vm.createContext(sctx);
vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(migStart, migEnd), sctx);
{
  const out = sctx.migrateStoredProfilePayload({ v: 10, profiles: {
    p1: { data: { skin: "poliscapades", taxonomyVersion: "2026-12-16.1",
      ratings: { xpo0023: { advocacy: { "independent-central-bank": 30 } },
                 xpo0001: { advocacy: { line: 5 } } } }, savedAt: 1 },
  } });
  assert.equal(out.v, 18);
  assert.deepEqual(Object.keys(out.profiles.p1.data.ratings), ["xpo0001"]);
  assert.equal(out.profiles.p1.data.droppedKeys.length, 1);
  assert.equal(out.profiles.p1.data.taxonomyVersion, "2026-12-17");
}
// QR guard + MCP archive lineage.
assert.match((read("app/js/modules/05ca-share-qr-codec.js") + read("app/js/modules/05cb-share-export-card.js")),
  /printed before the Polis map was rebuilt/);
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-setup.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-sync.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-host.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
assert.match(lib, /CAP_POLIS_ARCHIVED_TOPICS/);
assert.match(lib, /cap_is_archived_polis_row\(\$row\)/);
assert.match(lib, /version < '2026-12-17'/);
assert.match(lib, /version < '2026-12-16\.1'/, "geometry threshold unchanged");

console.log("dance-meta-feedback: PASS");
