"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const render = require("../app/js/modules/10h29-sentinel-reason-render.js");
const esc = s => String(s).replace(/[&<>"]/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const api = render.create({
  esc, fillDiscussedSources() {}, isConsoleOnly: () => false,
  undiscussedReasonPicks: () => [],
  topicReasonGroups: () => [
    { poleKey: "stand", poleLabel: "Standing out", poleColor: "#e06c5a",
      reasons: [{ reasonId: "r2", text: "To be seen" }] },
    { poleKey: "belong", poleLabel: "Belonging", poleColor: "#5a8fe0",
      reasons: [{ reasonId: "r1", text: "To fit in" }] },
  ],
  ownReasonWeights: () => ({ r1: { source: "manual", weight: 100, flank: "advocacy" } }),
  reasonHighlightKey: r => `${r.poleKey}|${r.flank}|${r.reasonId}`,
});
const s = { role: "host", admitted: true, _flashReasonKeys: {},
  reasonHighlights: { t1: {
    historyReasons: [
      { reasonId: "r2", poleKey: "stand", flank: "advocacy", addressedOrder: 2 },
      { reasonId: "r1", poleKey: "belong", flank: "advocacy", addressedOrder: 1 },
    ],
    currentReasons: [{ reasonId: "r2", poleKey: "stand", flank: "advocacy" }],
    reasons: [],
  } } };

test("m107: single running list, discussion order across poles", () => {
  const html = api.reasonPanelHtml(s, "t1");
  assert.ok(html.indexOf("To fit in") < html.indexOf("To be seen"),
    "earlier-discussed first regardless of pole");
  assert.equal((html.match(/data-room-reason /g) || []).length, 2,
    "both tappable");
  assert.ok(html.includes('style="color:#5a8fe0">Belonging'));
  assert.ok(html.includes('style="color:#e06c5a">Standing out'));
  assert.ok(/is-current[^>]*data-reason-id="r2"/.test(html), "current highlighted");
  assert.ok(/is-influential[^>]*data-reason-id="r1"/.test(html), "personal pick distinct");
  assert.ok(html.includes("your pick"));
  assert.ok(!/pulse|scrollIntoView/.test(html), "no pulsing/scroll jump");
});
test("m107: hidden until reasons come up", () => {
  assert.equal(api.reasonPanelHtml({ role: "host", reasonHighlights: {} }, "t1"), "");
});
test("m107: prompt describes running list, not pole-only", () => {
  const cfg = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h2e-sentinel-agenda-protocol-config.js"), "utf8");
  assert.ok(cfg.includes("single running Reasons list"));
  assert.ok(!cfg.includes("no all-reasons list"));
});
