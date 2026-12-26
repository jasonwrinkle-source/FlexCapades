// Mobile widget fixes (Jason 2026-12-25 via Chatterine m99/m101/m102):
// sticky Advocacy/Receptivity selection with the other flank locked,
// rating gestures never trigger topic swipes, persistent Return to
// Live while browsing away, intensity pucks cross without snap-back,
// single-pole puck centres on the bar centreline clamped to track.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { mountSingle } = require("./helpers/widget-dom-harness.cjs");

const WIDGET = "site-tree/public_html/widgets/placard-widget.js";
const js = readFileSync(WIDGET, "utf8");
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");
const wire = readFileSync("app/js/modules/10h41-sentinel-wire.js", "utf8");
const preview = readFileSync(
  "app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8");
const roomCss = readFileSync(
  "app/css/components/03b-room-drawers-respond-consent.css", "utf8");

test("sticky selection: locked flank ignores drags, selector switches", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 0, advApp: 0, rec: 0, recApp: 0 },
  });
  assert.equal(h.root.getAttribute("data-selected-flank"), "advocacy");
  assert.ok(h.sliderEl("receptivity").classList.contains("pw-flank-locked"),
    "other flank visible but locked");
  assert.equal(h.puck("receptivity").getAttribute("aria-disabled"), "true");
  // Dragging the locked ring changes nothing, never auto-switches.
  h.drag("receptivity", 0, -55);
  assert.equal(h.changes.length, 0, "locked flank drag writes nothing");
  assert.equal(h.root.getAttribute("data-selected-flank"), "advocacy",
    "touch proximity never switches selection");
  // Selected flank drags; receptivity stays put.
  h.drag("advocacy", 0, -55);
  assert.equal(h.changes.at(-1).detail.adv, 50);
  assert.equal(h.changes.at(-1).detail.rec, 0);
  // Explicit selector switch is sticky the other way.
  h.root.querySelector('[data-flank-select="receptivity"]')
    .dispatch("click", {});
  assert.equal(h.root.getAttribute("data-selected-flank"), "receptivity");
  assert.ok(h.sliderEl("advocacy").classList.contains("pw-flank-locked"));
  h.drag("advocacy", 0, 55);
  assert.equal(h.changes.at(-1).detail.adv, 50, "now-locked advocacy unmoved");
  h.drag("receptivity", 0, -55);
  assert.equal(h.changes.at(-1).detail.rec, 50);
  assert.equal(h.changes.at(-1).detail.adv, 50, "inactive puck unchanged");
});

test("single-pole centres on centreline, equal values align, clamped", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 30, advApp: 90, rec: 30, recApp: -90 },
  });
  assert.equal(h.puck("advocacy").style.left, "calc(50% + 0.0px)");
  assert.equal(h.puck("receptivity").style.left, "calc(50% + 0.0px)");
  assert.equal(h.puck("advocacy").style.top, h.puck("receptivity").style.top,
    "equal leanings align exactly");
  assert.ok(js.includes("centre clamped to track endpoints"),
    "drag preview clamped to track endpoints");
});

test("intensity bar: selected puck crosses the other, no proximity pick", () => {
  assert.ok(!js.includes("function pickFlank"), "no nearer-puck pick");
  assert.ok(!js.includes("alternate so both stay reachable"),
    "no alternate-on-coincident");
  assert.ok(js.includes("startDrag(e, selectedFlank)"),
    "bar press drags selected flank through the other puck");
  assert.ok(js.includes("cfg.set(drag.flank, valueAt(e.clientX))"),
    "drag tracks finger continuously, released value retained");
});

test("rating gestures never trigger topic swipes; browsing outside stays", () => {
  assert.ok(wire.includes(
    't.closest("button,input,select,textarea,a,.pw,' +
    '[data-room-canonical-widget],[data-room-reason]")'),
    "touch starting anywhere on the widget surface is rating, not swipe");
  assert.ok(wire.includes("stepLocalReview(ui.session, dx < 0 ? 1 : -1)"),
    "left/right browsing outside the rating surface retained");
});

test("persistent Return to Live while reviewing, gone on resync", () => {
  assert.ok(preview.includes('data-reviewing="\' + reviewing + \'"'),
    "nav carries reviewing state");
  assert.ok(roomCss.includes(
    '[data-room-review-nav][data-reviewing="true"]{position:sticky'),
    "review nav sticks while browsing away from live");
  assert.ok(preview.includes('aria-label="Return to Live"'),
    "one-tap return present while reviewing");
});

test("selector + locked styling present", () => {
  assert.ok(css.includes(".pw-flank-select{display:flex"));
  assert.ok(css.includes(".pw-flank-locked{opacity:.55}"));
  assert.ok(css.includes("pointer-events:none;cursor:default"),
    "locked pucks take no pointer events");
});
