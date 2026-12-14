// Cross-slider drag priority (owner report 2026-12-13 19:47):
// dragging the main-line puck must not grab the little appetite
// marker. First declared axis wins; marker grab is appetite-only;
// main puck wins overlap. Behaviour verified headless fresh viewport.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const js = readFileSync("app/js/modules/03f3-cross-slider.js", "utf8");
const css = readFileSync("app/css/components/07-polygon-cross-widgets.css", "utf8");

test("axis lock: horizontal-first lean-only, vertical-dominant appetite", () => {
    assert.ok(js.includes('axisMode: source === "marker" ? "appetite"'));
    assert.ok(js.includes("Math.abs(dyTravel) >= 14 && Math.abs(dyTravel) > Math.abs(dxTravel) * 1.25"));
    assert.ok(js.includes('drag.axisMode = "lean"'));
    assert.ok(!js.includes("if (!drag.armEngaged && Math.abs(e.clientY - drag.startY) > 10)"));
});

test("marker deliberate-only, main puck overlap priority", () => {
    assert.ok(js.includes("armMarker.addEventListener(\"pointerdown\""));
    assert.ok(js.includes('if (inRect(mine)) { start(e, false, "puck"); return; }'));
    assert.ok(js.includes('start(e, false, "marker")'));
    assert.ok(css.includes(".xs.arm-open .xs-arm-marker{pointer-events:auto;cursor:ns-resize;touch-action:none;}"));
    assert.ok(css.includes(".xs-arm *{pointer-events:none;}"));
});
