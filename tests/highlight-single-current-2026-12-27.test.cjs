"use strict";
/* Jason 2026-12-27: everything flashing at once is unhelpful.
   Granularity: only the pole/reason being talked about now
   pulses/flashes. A batch lands in history, but current and
   flash are single (the last reason); replace is the default
   mode everywhere Sage/Steward is told how to highlight. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const room = require("../app/js/modules/10h-sentinel-room.js");
global.window = { SX: { sxCanonicalTopicInfo: tid =>
  tid !== "xqu0076" ? null : { id: tid, topic: { id: tid,
    poles: [{ key: "plot-armored-arcs", label: "Plot-Armored" },
      { key: "telegraphed-fair-lethality", label: "Fair Lethality" }],
    research: {
      "plot-armored-arcs": { reasonList: [
        { id: "R:xqu0076:plot-armored-arcs#1", text: "a" },
        { id: "R:xqu0076:plot-armored-arcs#2", text: "b" } ] },
      "telegraphed-fair-lethality": { reasonList: [
        { id: "R:xqu0076:telegraphed-fair-lethality#1", text: "c" } ] },
    } } } } };
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const ref = (rid, pole) => ({ reasonId: rid, poleKey: pole,
  flank: "advocacy", state: "discussed" });

test("batch highlight: single current, single flash, history keeps all", () => {
  const s = new room.Session("client");
  s.admitted = true;
  const ok = s.applyReasonHighlights({ topicId: "xqu0076", reasons: [
    ref("R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs"),
    ref("R:xqu0076:telegraphed-fair-lethality#1", "telegraphed-fair-lethality"),
    ref("R:xqu0076:plot-armored-arcs#2", "plot-armored-arcs"),
  ] });
  assert.equal(ok, true);
  const hl = s.reasonHighlights.xqu0076;
  assert.deepEqual(hl.currentReasons.map(r => r.reasonId),
    ["R:xqu0076:plot-armored-arcs#2"], "only last reason current");
  assert.equal(hl.historyReasons.length, 3, "running list keeps batch");
  const flashing = Object.keys(s._flashReasonKeys)
    .filter(k => s._flashReasonKeys[k] > Date.now());
  assert.deepEqual(flashing,
    ["xqu0076|R:xqu0076:plot-armored-arcs#2|advocacy"],
    "only current reason flashes");
});

test("next highlight replaces current and clears prior flash", () => {
  const s = new room.Session("client");
  s.admitted = true;
  s.applyReasonHighlights({ topicId: "xqu0076", mode: "replace",
    reasons: [ref("R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs")] });
  s.applyReasonHighlights({ topicId: "xqu0076", mode: "replace",
    reasons: [ref("R:xqu0076:telegraphed-fair-lethality#1",
      "telegraphed-fair-lethality")] });
  const hl = s.reasonHighlights.xqu0076;
  assert.deepEqual(hl.currentReasons.map(r => r.poleKey),
    ["telegraphed-fair-lethality"], "only spoken pole current");
  assert.equal(hl.reasons.length, 1, "replace resets in-play set");
  assert.equal(hl.historyReasons.length, 2, "earlier stays in list");
  const flashing = Object.keys(s._flashReasonKeys)
    .filter(k => s._flashReasonKeys[k] > Date.now());
  assert.equal(flashing.length, 1);
  assert.ok(flashing[0].includes("telegraphed-fair-lethality"));
});

test("replace is default; prompts/tool say one at a time", () => {
  const markers = read("app/js/modules/10h2b-sentinel-agenda-markers.js");
  assert.ok(markers.includes('raw.mode || "replace"'));
  assert.ok(!markers.includes('mode = "add"'));
  const handler = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
  assert.ok(handler.includes("$args['mode'] ?? 'replace'"));
  for (const p of [
    "site-tree/public_html/mcp-server/tool-schema.php",
    "site-tree/public_html/mcp-server/sage-protocol.php",
    "site-tree/public_html/mcp-server/mcp.php",
    "app/js/modules/10h2e-sentinel-agenda-protocol-config.js",
    "app/js/modules/10h43-sentinel-mcp-binding.js",
    "app/js/modules/10h36-sentinel-config.js",
    "app/js/modules/10e1-steward-room.js",
  ]) {
    const src = read(p);
    assert.ok(/one reason/i.test(src), p);
    assert.ok(!/usually 1|1-4|1–4|mode=add|mode=\\"add\\"/.test(src), p);
  }
});
