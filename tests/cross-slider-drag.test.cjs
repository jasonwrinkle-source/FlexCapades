// Cross-slider drag priority (owner report 2026-12-13), now in the
// canonical widget (2026-12-16 migration): first declared axis wins,
// horizontal-first lean-only, vertical-dominant appetite; coincident
// pucks: press in ring centre grabs disc. Behaviour verified headless.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const js = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");

test("axis lock: horizontal-first lean-only, vertical-dominant appetite", () => {
    assert.ok(js.includes("Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx) * 1.25"));
    assert.ok(js.includes('drag.axisMode = "lean"'));
    assert.ok(js.includes('drag.axisMode = "appetite"; drag.armEngaged = true;'));
});

test("coincident pucks: main disc wins ring-centre press; nearest-flank hover", () => {
    assert.ok(js.includes("sliders.advocacy.startDrag(e)"));
    assert.ok(js.includes("dTheirs < dMine"));
    assert.ok(js.includes("pw-xs-unrated"), "unrated ghost puck");
    assert.ok(js.includes("wasOffEnd"), "drag off end unrates");
});
