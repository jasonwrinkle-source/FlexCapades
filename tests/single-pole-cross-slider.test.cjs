// Single-pole cross slider (Jason 2026-12-20, live Quest room,
// Music & ambience "this appeals") + the highlight_reasons
// rejection on that topic. Settled spec: advocacy disc +
// receptivity ring on a cross, same semantics (negative =
// aversion, missing = no position, never give/receive), pucks
// centres ride the bar centreline (Jason 2026-12-25 m102,
// superseding opposing-side offsets; tap floor kept), vertical gradient red bottom
// to green top, each puck coloured by its current position
// live while dragging. Behavioral in the DOM harness
// (tests/helpers/widget-dom-harness.cjs), fresh mount per case.
const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { mountSingle, loadWidget } = require("./helpers/widget-dom-harness.cjs");

const WIDGET = "site-tree/public_html/widgets/placard-widget.js";
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");
const js = readFileSync(WIDGET, "utf8");

function xPx(el) {
  const m = /calc\(50% ([+-]) ([\d.]+)px\)/.exec(el.style.left || "");
  assert.ok(m, `puck left is a cross offset: ${el.style.left}`);
  return (m[1] === "-" ? -1 : 1) * parseFloat(m[2]);
}
function rgb(el, dir) {
  const s = el.sliderEl(dir).style.getPropertyValue("--dir-color");
  const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(s);
  assert.ok(m, `--dir-color is rgb: ${s}`);
  return m.slice(1).map(Number);
}

test("geometry: centres on the bar centreline, colour by height", () => {
  const { W } = loadWidget(WIDGET);
  const g = W.singleCrossGeometry;
  // Both centres on the centreline, equal values align (m102).
  assert.equal(g("advocacy", 0, 0).xPx, 0);
  assert.equal(g("receptivity", 0, 0).xPx, 0);
  assert.equal(g("advocacy", 0, 0).topPct, 50);
  assert.equal(g("advocacy", 100, 0).topPct, 0);
  assert.equal(g("advocacy", -100, 0).topPct, 100);
  // Appetite never pulls a centre off the track (m102).
  assert.equal(g("advocacy", 0, 100).xPx, 0);
  assert.equal(g("receptivity", 0, -100).xPx, 0);
  assert.equal(g("advocacy", 40, -100).xPx, g("receptivity", 40, 100).xPx);
  // Colour: green-leaning at top, red-leaning at bottom, curious
  // centre; ring same family, subtler (closer to centre colour).
  const top = g("advocacy", 100, 0).color, bottom = g("advocacy", -100, 0).color;
  assert.equal(top, "rgb(61,168,116)");
  assert.equal(bottom, "rgb(189,79,81)");
  assert.equal(g("advocacy", 0, 0).color, "rgb(215,189,85)");
  assert.notEqual(g("receptivity", 100, 0).color, top);
  // Appetite never changes the colour; height does.
  assert.equal(g("advocacy", 50, -100).color, g("advocacy", 50, 100).color);
});

test("CSS: gradient vertical, appetite rail, tap floor kept", () => {
  assert.ok(css.includes(
    ".pw-single-vertical .pw-xs-track{left:50%;right:auto;top:22px;bottom:22px;width:10px;height:auto;transform:translateX(-50%);background:linear-gradient(180deg,var(--green-deep),var(--curious),var(--red-deep))}"),
    "vertical gradient green top to red bottom");
  assert.ok(css.includes(
    "background:linear-gradient(90deg,var(--red-deep),var(--curious),var(--green-deep));border-radius:999px;opacity:.5"),
    "horizontal appetite rail red left to green right");
  assert.ok(css.includes(".pw-xs-puck{position:absolute;top:50%;width:34px;height:34px"),
    "disc tap floor 34px kept");
  assert.ok(css.includes(
    ".pw-single-vertical .pw-xs[data-dir=receptivity] .pw-xs-puck{width:44px;height:44px}"),
    "ring 44px, edge grabbable when coincident");
  assert.ok(!css.includes("translate(calc(-50% - 21px),-50%)"),
    "fixed side offsets gone; JS cross geometry positions pucks");
});

test("render: pucks at cross positions, receipt this-appeals never give", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 40, advApp: -60, rec: -30, recApp: 70 },
  });
  assert.ok(h.root.classList.contains("pw-single-vertical"));
  assert.equal(xPx(h.puck("advocacy")), 0, "disc centre on centreline");
  assert.equal(xPx(h.puck("receptivity")), 0, "ring centre on centreline");
  assert.equal(h.puck("advocacy").style.top, "30%");
  assert.equal(h.puck("receptivity").style.top, "65%");
  const [ar, ag] = rgb(h, "advocacy");
  assert.ok(ag > ar, "disc above centre reads green-leaning despite aversion appetite");
  const [rr, rg] = rgb(h, "receptivity");
  assert.ok(rr > rg, "ring below centre reads red-leaning despite appetite");
  assert.match(h.receipt(), /this-appeals@advocacy=40, this-appeals@receptivity=-30, appetite@advocacy=-60, appetite@receptivity=70/);
  assert.ok(!/give@|receive@/.test(h.receipt()), "never give/receive");
  assert.equal(h.changes.length, 0, "seed fires no onChange");
});

test("unrated flank: ghosted at centre, no position, no colour claim", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: null, rec: 20, recApp: 20 },
  });
  assert.ok(h.sliderEl("advocacy").classList.contains("pw-xs-unrated"));
  assert.equal(xPx(h.puck("advocacy")), 0);
  assert.equal(h.sliderEl("advocacy").style.getPropertyValue("--dir-color"), "#57534a");
  assert.ok(!/this-appeals@advocacy/.test(h.receipt()),
    "missing flank writes nothing, never neutral");
  assert.match(h.receipt(), /this-appeals@receptivity=20/);
});

test("drag: vertical moves appeal + colour live, sideways moves appetite + x", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 0, advApp: 0, rec: 0, recApp: 0 },
  });
  const before = rgb(h, "advocacy");
  h.drag("advocacy", 0, -55); // track 220px: +50 appeal
  let last = h.changes.at(-1);
  assert.equal(last.detail.adv, 50);
  assert.equal(last.detail.advApp, 0, "vertical drag leaves appetite alone");
  assert.equal(last.detail.rec, 0, "other flank untouched");
  const after = rgb(h, "advocacy");
  assert.ok(after[0] < before[0] && after[2] > before[2] &&
    after[1] > after[0],
    "colour moved from curious centre toward green with height");
  h.drag("advocacy", 76, 0); // sideways-first: appetite engages
  last = h.changes.at(-1);
  assert.ok(last.detail.advApp > 80, `appetite followed finger: ${last.detail.advApp}`);
  assert.equal(last.detail.adv, 50, "sideways drag leaves appeal alone");
  assert.equal(xPx(h.puck("advocacy")), 0,
    "sideways appetite drag keeps centre on the track (m102)");
  assert.ok(h.releases.length >= 2, "release settles through onRelease");
});

test("unrate: drag off the bottom and release clears only that flank", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 30, advApp: 30, rec: 30, recApp: 30 },
  });
  h.root.querySelector('[data-flank-select="receptivity"]').dispatch("click", {});
  h.drag("receptivity", 0, 320);
  const last = h.changes.at(-1);
  assert.equal(last.detail.rec, null, "receptivity unrated, not neutral");
  assert.equal(last.detail.adv, 30, "advocacy preserved");
  assert.ok(h.sliderEl("receptivity").classList.contains("pw-xs-unrated"));
  assert.ok(!/this-appeals@receptivity/.test(h.receipt()));
  assert.match(h.receipt(), /this-appeals@advocacy=30/);
});

test("ghost: provisional puck on the same cross, writes nothing", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: {
      adv: 10, advApp: 10, rec: null,
      ghost: { advocacy: { leaning: 80, appetite: -80 },
               receptivity: { leaning: -40, appetite: 60 } },
    },
  });
  const ghostAdv = h.root.querySelector(
    '.pw-xs[data-dir="advocacy"] .pw-xs-ghost-puck');
  assert.equal(ghostAdv.hidden, false);
  assert.equal(ghostAdv.style.top, "10%");
  assert.equal(xPx(ghostAdv), 0, "ghost centre on centreline");
  const ghostRec = h.root.querySelector(
    '.pw-xs[data-dir="receptivity"] .pw-xs-ghost-puck');
  assert.equal(ghostRec.hidden, false);
  assert.equal(xPx(ghostRec), 0);
  assert.equal(h.changes.length, 0, "ghost never enters onChange");
  assert.match(h.receipt(), /this-appeals@advocacy=10/);
  assert.ok(!/this-appeals@receptivity/.test(h.receipt()));
});

test("reason tip: one This Appeals pole, advocacy/receptivity flanks", async () => {
  const toggles = [];
  const h = await mountSingle(WIDGET, {
    mountOpts: {
      adv: 10, advApp: 10, rec: 10, recApp: 10,
      getReasonState: (reasonId, poleKey, flank) => ({
        current: reasonId === "R:xqu0062:self#1" && flank === "receptivity",
        highlightState: "discussed", highlightSeq: 7,
      }),
      onReasonToggle: (ref) => toggles.push(ref),
    },
  });
  const btn = h.root.querySelector(".pw-single-appeals");
  assert.equal(btn.getAttribute("data-tip-pole"), "self",
    "canonical pole key, never the leaked give");
  assert.ok(btn.classList.contains("is-pole-flash"),
    "discussed single pole pulses");
  btn.dispatch("click", {});
  const tip = h.root.querySelector('[data-pw="tip"]');
  assert.equal(tip.hidden, false);
  assert.deepEqual(
    tip.querySelectorAll("[data-tip-flank-toggle]")
      .map((e) => e.getAttribute("data-tip-flank-toggle")),
    ["advocacy", "receptivity"],
    "flank toggle is advocacy/receptivity, never give");
  const reasons = tip.querySelectorAll(".pw-tip-reason");
  assert.equal(reasons.length, 2);
  assert.ok(reasons.every((r) =>
    r.getAttribute("data-tip-reason-pole") === "self"));
  reasons[0].dispatch("click", {});
  assert.equal(toggles.length, 1);
  assert.equal(toggles[0].poleKey, "self");
  assert.ok(["advocacy", "receptivity"].includes(toggles[0].flank));
});

test("persistence round-trip: detail reseeds the same cross position", async () => {
  const h = await mountSingle(WIDGET, {
    mountOpts: { adv: 0, advApp: 0, rec: 0, recApp: 0 },
  });
  h.drag("advocacy", 0, -44);
  h.drag("advocacy", -38, 0);
  const d = h.changes.at(-1).detail;
  const h2 = await mountSingle(WIDGET, {
    mountOpts: { adv: d.adv, advApp: d.advApp, rec: d.rec, recApp: d.recApp },
  });
  assert.equal(h2.puck("advocacy").style.left, h.puck("advocacy").style.left);
  assert.equal(h2.puck("advocacy").style.top, h.puck("advocacy").style.top);
  assert.equal(h2.receipt(), h.receipt());
});

test("compact (Hot List) and disabled (host console) keep the cross", async () => {
  const compact = await mountSingle(WIDGET, {
    mountOpts: { adv: 60, advApp: 60, rec: -60, recApp: -60, compact: true },
  });
  assert.ok(compact.root.classList.contains("pw-compact"));
  assert.equal(xPx(compact.puck("advocacy")), 0);
  assert.equal(xPx(compact.puck("receptivity")), 0,
    "compact centres on the centreline too");
  const disabled = await mountSingle(WIDGET, {
    mountOpts: { adv: 60, advApp: 60, rec: 60, recApp: 60, disabled: true },
  });
  assert.ok(disabled.root.classList.contains("pw-disabled"));
  assert.equal(disabled.puck("advocacy").getAttribute("tabindex"), "-1");
  // Pole stays live read-only: tip still opens.
  disabled.root.querySelector(".pw-single-appeals").dispatch("click", {});
  assert.equal(disabled.root.querySelector('[data-pw="tip"]').hidden, false);
});

// --- highlight_reasons verdict -------------------------------------
// Root cause of the live rejection: canonical topic info carries
// poles=[{key:"give"}] for a type-single topic, topicReasonGroups
// took that as the group key, and validateReasonHighlights
// rejected the correct pole_key=self / this-appeals. Fixed by
// canonicalizing the single group to self (named monopole keeps
// its key), accepting legacy aliases, and mapping give/receive
// flank to advocacy/receptivity for single topics only.
const room = require("../app/js/modules/10h-sentinel-room.js");
global.window = {
  SX: {
    sxCanonicalTopicInfo: (tid) => {
      if (tid === "xqu0062") return {
        id: tid, single: true,
        poles: [{ key: "give", label: "this appeals" }],
        topic: { id: tid, type: "single",
          poles: [{ key: "give", label: "this appeals" }],
          research: { self: { reasonList: [
            { id: "R:xqu0062:self#1", text: "music" } ] } } },
      };
      if (tid === "xda0002") return {
        id: tid, single: false,
        poles: [{ key: "give" }, { key: "receive" }],
        topic: { id: tid, poles: [{ key: "give" }, { key: "receive" }],
          research: { give: { reasonList: [
            { id: "R:xda0002#lead", text: "leading" } ] } } },
      };
      return null;
    },
  },
};

test("highlight validation: single topic accepts self/this-appeals, canonicalizes legacy", () => {
  const groups = room.topicReasonGroups("xqu0062");
  assert.equal(groups.length, 1);
  assert.equal(groups[0].poleKey, "self");
  assert.equal(groups[0].poleLabel, "This Appeals");
  for (const poleKey of ["self", "this-appeals", "give", undefined]) {
    const msg = room.validateReasonHighlights({
      topicId: "xqu0062", mode: "add",
      reasons: [{ reasonId: "R:xqu0062:self#1", poleKey,
                  flank: "advocacy", state: "discussed" }],
    });
    assert.ok(msg, `pole_key=${poleKey} validates`);
    assert.equal(msg.reasons[0].poleKey, "self");
    assert.equal(msg.reasons[0].flank, "advocacy");
  }
  const legacyFlank = room.validateReasonHighlights({
    topicId: "xqu0062", mode: "add",
    reasons: [{ reasonId: "R:xqu0062:self#1", poleKey: "self",
                flank: "give", state: "discussed" }],
  });
  assert.equal(legacyFlank.reasons[0].flank, "advocacy",
    "give flank canonicalized on single topics");
  assert.equal(room.validateReasonHighlights({
    topicId: "xqu0062", mode: "add",
    reasons: [{ reasonId: "R:xqu0062:self#nope", poleKey: "self",
                flank: "advocacy" }],
  }), null, "unknown reason still rejects");
  assert.equal(room.validateReasonHighlights({
    topicId: "xqu0062", mode: "add",
    reasons: [{ reasonId: "R:xqu0062:self#1", poleKey: "player",
                flank: "advocacy" }],
  }), null, "wrong pole still rejects");
});

test("highlight validation: give/receive topics untouched", () => {
  const msg = room.validateReasonHighlights({
    topicId: "xda0002", mode: "add",
    reasons: [{ reasonId: "R:xda0002#lead", poleKey: "give",
                flank: "give", state: "discussed" }],
  });
  assert.ok(msg);
  assert.equal(msg.reasons[0].poleKey, "give");
  assert.equal(msg.reasons[0].flank, "give",
    "give/receive flank vocabulary preserved where it belongs");
  assert.equal(room.validateReasonHighlights({
    topicId: "xda0002", mode: "add",
    reasons: [{ reasonId: "R:xda0002#lead", poleKey: "self",
                flank: "give" }],
  }), null, "self alias does not leak onto give/receive topics");
});

test("source pins: cross wiring present, no new empty catches", () => {
  assert.ok(js.includes("function singleCrossGeometry(dir, lean, appetite)"));
  assert.ok(js.includes("rated ? geo.color : \"#57534a\""),
    "puck colour by height, unrated no colour claim");
  assert.ok(js.includes("hEff / SINGLE_CROSS.pxPerAppetite"),
    "appetite drag at puck cross scale");
  const agenda = roomSource();
  assert.ok(agenda.includes("poleAliases"), "alias canonicalization in agenda");
  assert.equal((js.match(/catch\s*\([^)]*\)\s*\{\s*\}/g) || []).length, 3,
    "no new empty catches (3 pre-existing pointer-capture guards)");
});
