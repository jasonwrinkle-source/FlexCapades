"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const conv = require("../app/js/modules/10j-convergence.js");
const room = fs.readFileSync(
  "app/js/modules/10h-sentinel-room.js", "utf8");
const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");

test("lost: single -> private clarify, share -> restate", () => {
  assert.equal(conv.lostAction(1, 20), "private-clarify");
  assert.equal(conv.lostAction(6, 20), "restate");
  assert.equal(conv.lostAction(0, 20), "none");
});
test("closure: facilitator proposes, never unilateral", () => {
  const p = conv.closureProposal({ saturated: true,
    capacityDropping: true, parkedEmpty: true });
  assert.equal(p.propose, true);
  assert.equal(p.needsHostConfirm, true);
  assert.equal(p.unilateral, false);
  assert.equal(conv.closureProposal({}).propose, false);
});
test("panel surfaces all convergence sections", () => {
  global.localStorage = { getItem: () => null,
    setItem: () => {} };
  const s = { role: "host", code: "TEST1", members: {},
    flowCommitments: [{ text: "Ship it" }],
    flowGroupQuestions: [{ text: "Why?", status: "open" }],
    focus: { topicId: "xqu0002" } };
  const html = conv.panelHtml(s, {});
  for (const marker of ["data-conv-mode-chip",
      "data-conv-closeout", "data-conv-charter-confirm",
      "data-conv-captions-toggle", "data-conv-parked-visible",
      "data-conv-aggregate", "data-conv-propose-close",
      "Ship it", "Why?"])
    assert.ok(html.includes(marker), marker);
  assert.ok(!html.includes("data-conv-closeout open"),
    "closeout disclosure closed initially");
  assert.ok(html.indexOf("data-conv-parked-visible") <
    html.indexOf("data-conv-closeout"),
    "parked questions visible outside closeout");
  s._conv.mode = "close";
  assert.ok(conv.panelHtml(s, {}).includes("data-conv-closeout open"),
    "closeout auto-opens at wrap-up");
});
test("room wires misheard beside lost + panel + bundle", () => {
  assert.ok(room.includes("data-conv-misheard"));
  assert.ok(room.includes("data-room-im-lost"));
  assert.ok(room.includes("sxConvergence.panelHtml"));
  assert.ok(room.includes("data-conv-close-confirm"));
  assert.equal(bundle.split("10j-convergence.js").length - 1, 2);
});
