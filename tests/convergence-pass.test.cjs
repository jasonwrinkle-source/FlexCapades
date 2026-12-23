"use strict";
const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert");
const fs = require("node:fs");
const conv = require("../app/js/modules/10j-convergence.js");
/* Phase 3 Respond/Transcript seams (2026-12-22): read
   room + seam modules as one source. */
const room = roomSource();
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
      "data-conv-closeout", "data-conv-parked-visible",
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

test("mode: audience sees, host/co-host controls; charter/captions homes moved", () => {
  const s = { role: "guest", code: "TEST2", members: {},
    flowCommitments: [], flowGroupQuestions: [], focus: null };
  const audience = conv.panelHtml(s, {});
  assert.ok(audience.includes("Conversation mode:"));
  assert.ok(audience.includes("set by host/co-host"));
  assert.ok(!audience.includes("data-conv-mode=\""),
    "audience gets no mode buttons");
  assert.ok(!audience.includes("data-conv-charter-confirm"),
    "charter confirm lives in the join popup, not the panel");
  assert.ok(!audience.includes("data-conv-captions-toggle"),
    "captions toggle lives beside Join voice, not the panel");
  const host = conv.panelHtml(s, { canControlMode: true });
  for (const m of ["explore", "decide", "repair", "close"])
    assert.ok(host.includes('data-conv-mode="' + m + '"'), m);
  assert.ok(!conv.charterTipText().includes("in-room"),
    "charter wording carries no room framing");
});

/* Remember consent checkbox + clear (Jason, 2026-12-22). */
{
  const fs = require("fs");
  const conv = fs.readFileSync("app/js/modules/10j-convergence.js", "utf8");
  const popup = fs.readFileSync("app/js/modules/10h30-sentinel-consent-render.js", "utf8");
  const respond = fs.readFileSync("app/js/modules/10h18-sentinel-respond-render.js", "utf8");
  assert.match(popup, /data-conv-charter-remember[^>]*> <span>Remember on this device/);
  assert.match(popup, /consentRemembered\(\)/);
  assert.match(conv, /sx_consent_remember_v1/);
  assert.match(conv, /action === "charter-clear"/);
  assert.doesNotMatch(respond, /Clear remembered consent/,
    "clear moved out of audience row into Settings");
  assert.match(popup, /Clear it anytime in Settings \(gear in About\)/);
  const views = fs.readFileSync("app/html/03-views.html", "utf8");
  assert.match(views, /id="settingsClearConsent"[^>]*>Clear remembered consent/,
    "remembered-consent clear lives in Settings");
  console.log("convergence consent remember/clear: ok");
}
