// Cross-slider drag priority (owner report 2026-12-13), now in the
// canonical widget (2026-12-16 migration): first declared axis wins,
// horizontal-first lean-only, vertical-dominant appetite; coincident
// pucks: press in ring centre grabs disc. Behaviour verified headless.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const js = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");

test("axis lock: horizontal-first lean-only, vertical-dominant appetite", () => {
    assert.ok(js.includes("Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx) * 1.25"));
    assert.ok(js.includes('drag.axisMode = "lean"'));
    assert.ok(js.includes('drag.axisMode = "appetite"; drag.armEngaged = true;'));
});

test("coincident pucks: sticky selectedFlank decides grab and hover (m99)", () => {
    assert.ok(js.includes("if (dir !== selectedFlank) return;"));
    assert.ok(js.includes("if (dir !== selectedFlank) return; // hover never switches flank"));
    assert.ok(js.includes("pw-xs-unrated"), "unrated ghost puck");
    assert.ok(js.includes("wasOffEnd"), "drag off end unrates");
});

test("drag-off unrates even from the unrated ghost (no settled intermediate)", () => {
    // Regression 2026-12-16: a ghost puck dragged off the end crossed
    // the track, intermediate commits wrote -85, and the release
    // suppressed the clear because the drag started unrated.
    assert.ok(js.includes("var wasOffEnd = drag.offEnd;"));
    assert.ok(!js.includes("drag.offEnd && !drag.wasUnrated"));
});

test("coincident ring rides on top: both one-line containers stack", () => {
    // Regression 2026-12-16: advocacy container had z-index auto, so
    // its puck (z 42) escaped above the receptivity container (z 2)
    // and the coincident ring could never be grabbed.
    assert.ok(css.includes(".pw-one-line .pw-xs[data-dir=advocacy]{z-index:1}"));
    assert.ok(css.includes(".pw-one-line .pw-xs[data-dir=receptivity]{z-index:2}"));
});
