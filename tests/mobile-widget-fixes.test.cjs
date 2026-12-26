// Mobile widget fixes (Jason 2026-12-25 via Chatterine m99/m101/m102):
// sticky Advocacy/Receptivity selection with the other flank locked,
// rating gestures never trigger topic swipes, persistent Return to
// Live while browsing away, intensity pucks cross without snap-back,
// single-pole puck centres on the bar centreline clamped to track.
// Item 3 (Jason 2026-12-25): ONE smaller sticky selector on every
// shape — the duplicate larger full-width form and the radar
// stage's second selector are gone; radar syncs to the sticky
// selection (handles/emphasis redraw on switch, no drag needed).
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

test("one smaller selector only: no duplicate larger or radar selector", () => {
  assert.ok(!js.includes("data-mode"), "radar stage selector removed");
  assert.ok(!js.includes("pw-shape-mode"), "no second selector markup");
  assert.ok(!css.includes(".pw-shape-mode"), "no second selector styling");
  assert.ok(!css.includes(".pw-flank-select button{flex:1"),
    "larger full-width form removed");
  assert.ok(!css.includes(".pw-flank-select button{flex:1;min-height:44px}"),
    "smaller centred form kept (base button height, label width)");
});

function flankStrokes(ops) {
  // Radar flank outlines: advocacy green, receptivity blue;
  // the selected flank strokes thicker (2.4) with handles.
  const adv = ops.filter((o) => o.op === "stroke" && o.strokeStyle === "#3da874");
  const rec = ops.filter((o) => o.op === "stroke" && o.strokeStyle === "#38bdf8");
  return { adv: adv.at(-1), rec: rec.at(-1) };
}

test("diamond/radar: single sticky selector, radar syncs on switch", async () => {
  const topic = {
    id: "xdi0001", name: "Diamond topic", widget: "diamond",
    poles: ["a", "b", "c", "d"].map((k) => ({ key: k, label: k.toUpperCase() })),
    question: "Diamond?",
  };
  const h = await mountSingle(WIDGET, {
    topic,
    mountOpts: {
      advPoles: "a:80,b:40,c:0,d:20", recPoles: "a:10,b:20,c:30,d:40",
      advApp: 100, recApp: 100,
    },
  });
  assert.equal(h.root.querySelectorAll("[data-flank-select]").length, 2,
    "exactly one Advocacy/Receptivity selector (two buttons)");
  assert.equal(h.root.querySelectorAll("[data-mode]").length, 0,
    "no duplicate radar selector");
  assert.equal(h.root.querySelectorAll(".pw-shape-mode").length, 0);
  const canvas = h.root.querySelector("canvas");
  assert.ok(canvas, "radar canvas rendered");
  let s = flankStrokes(canvas._ctxOps);
  assert.equal(s.adv.lineWidth, 2.4, "advocacy emphasised first");
  assert.equal(s.rec.lineWidth, 1.4);
  // Switch via the one sticky selector: radar redraws at once.
  const mark = canvas._ctxOps.length;
  h.root.querySelector('[data-flank-select="receptivity"]')
    .dispatch("click", {});
  assert.equal(h.root.getAttribute("data-selected-flank"), "receptivity");
  assert.equal(h.root.querySelector('[data-flank-select="receptivity"]')
    .getAttribute("aria-checked"), "true");
  assert.ok(canvas._ctxOps.length > mark,
    "switch redraws the radar without a drag");
  s = flankStrokes(canvas._ctxOps.slice(mark));
  assert.equal(s.rec.lineWidth, 2.4, "receptivity handles/emphasis now");
  assert.equal(s.adv.lineWidth, 1.4, "advocacy locked flank de-emphasised");
  // Intensity inputs follow the same selection.
  assert.equal(h.root.querySelector('[data-intensity="advocacy"]').disabled, true);
  assert.equal(h.root.querySelector('[data-intensity="receptivity"]').disabled, false);
  // And back.
  const mark2 = canvas._ctxOps.length;
  h.root.querySelector('[data-flank-select="advocacy"]')
    .dispatch("click", {});
  s = flankStrokes(canvas._ctxOps.slice(mark2));
  assert.equal(s.adv.lineWidth, 2.4);
  assert.equal(s.rec.lineWidth, 1.4);
});

test("single + star-radar: same one sticky selector, no duplicate", async () => {
  const single = await mountSingle(WIDGET, {
    mountOpts: { adv: 0, advApp: 0, rec: 0, recApp: 0 },
  });
  assert.equal(single.root.querySelectorAll("[data-flank-select]").length, 2);
  assert.equal(single.root.querySelectorAll("[data-mode]").length, 0);
  const star = await mountSingle(WIDGET, {
    topic: {
      id: "xst0001", name: "Star topic", widget: "star-radar",
      poles: ["a", "b", "c", "d", "e"].map((k) => ({ key: k, label: k.toUpperCase() })),
      question: "Star?",
    },
    mountOpts: {
      advPoles: "a:50,b:50,c:50,d:50,e:50",
      recPoles: "a:20,b:20,c:20,d:20,e:20", advApp: 100, recApp: 100,
    },
  });
  assert.equal(star.root.querySelectorAll("[data-flank-select]").length, 2,
    "radar family keeps the one sticky selector");
  assert.equal(star.root.querySelectorAll("[data-mode]").length, 0);
  star.root.querySelector('[data-flank-select="receptivity"]')
    .dispatch("click", {});
  const s = flankStrokes(star.root.querySelector("canvas")._ctxOps);
  assert.equal(s.rec.lineWidth, 2.4, "star-radar syncs to sticky selection");
});
