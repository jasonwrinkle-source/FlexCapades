// Widget library settled form + receipt grammar (2026-12-12):
// dark background, line/single two pucks on one line, hidden
// receipt + numbers with a Copy receipt affordance, single topic
// one self pole labelled "this appeals" (never invented
// give/receive), leaning vs appetite labelled separately, stable
// appetite-arm hover, and appetites carried in the authoritative
// grammar (appetite@advocacy/appetite@receptivity,
// appetite@give/appetite@receive) — never dropped, never in the
// reason text. Source-level guards; behaviour is verified
// headless against the anchored library page.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const js = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");

test("receipt carries appetite in the authoritative grammar, every shape", () => {
    assert.ok(js.includes('"line@" + flank + "=" + lean'), "line leaning assignment");
    assert.ok(js.includes('"appetite@" + flank + "=" + app'), "appetite@advocacy/receptivity assignment");
    assert.ok(js.includes('"appetite@" + role + "=" + app'), "appetite@give/receive assignment");
    assert.ok(js.includes('? "this-appeals" : poles[0].key'), "single pole human receipt key this-appeals / named sole pole key");
    assert.ok(!js.includes("self@"), "no self@ emitted or taught in widget");
    assert.ok(!js.includes("line-appetite@"), "no superseded line-appetite grammar");
});

test("single topics get one self pole labelled this appeals, no give/receive fallback", () => {
    assert.ok(js.includes('topic.type === "single"'), "single detection by type");
    assert.ok(js.includes('{ key: "self", label: "This Appeals" }'), "one self pole, This Appeals label");
    assert.ok(js.includes("less appeal"), "far end of the single line is less appeal");
    assert.ok(js.includes("up the vertical track: This Appeals"), "single axis vertical, This Appeals at top");
    assert.ok(js.includes("separate from appeal"), "appetite labelled separate from appeal");
    assert.ok(js.includes("separate from leaning"), "appetite labelled separate from leaning");
});

test("settled form: dark, one line, hidden receipt/numbers, copy affordance, hovertips", () => {
    assert.ok(css.includes("background:var(--paper);color:var(--ink)"), "dark background, light text");
    assert.ok(css.includes(".pw-one-line .pw-sliders{position:relative;height:44px}"), "compact one-line stage");
    assert.ok(css.includes(".pw-one-line .pw-xs-track{pointer-events:none}"), "pucks are the handles on the shared line");
    assert.ok(css.includes(".pw-xs-vals,.pw-pole-slider-val,.pw-intensity-val{display:none}"), "numbers row hidden");
    assert.ok(css.includes(".pw-receipt{display:none}"), "receipt block hidden");
    assert.ok(js.includes('data-pw="receipt" hidden'), "receipt hidden in the template");
    assert.ok(js.includes("Copy receipt"), "copy affordance present");
    assert.ok(js.includes("navigator.clipboard.writeText"), "copy writes the receipt to the clipboard");
    assert.ok(js.includes('titleWrap.setAttribute("data-tip-def", question)'), "question rides in the title hovertip");
    assert.ok(js.includes("pw-one-line"), "one-line form class applied");
    assert.ok(js.includes('isCross && !isGiveReceive ? " pw-one-line"'), "pair/line/single share one line; give/receive keeps two independent lines");
    assert.ok(js.includes('axisMode: fromLine ? "lean" : "undecided"'), "drag axis lock ported from app cross-slider");
    assert.ok(!js.includes("move(e);\n      if (e.preventDefault)"), "press does not jump puck to pointer");
});

test("appetite arm hover is stable (no flicker loop)", () => {
    assert.ok(js.includes("hoverBoundsContains"), "hover tracked over stage + arm bounds");
    assert.ok(js.includes("scheduleHoverClose"), "close grace, not instant mouseleave close");
    assert.ok(!js.includes('puck.addEventListener("mouseleave"'), "puck mouseleave no longer closes the arm");
});
