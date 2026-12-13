// Single-puck slider colour (2026-12-13, Jason report): Hot List
// single-row sliders and trilinear-line pucks did not show their
// colours when set. Root cause: a horizontal set persisted a DERIVED
// appetite (0, or the first small value of the drag) as explicit
// intensity, freezing puck colour near neutral. Derived appetite
// must never be stored; it re-derives from the value being set, so
// colour tracks live and after reload. Deliberate appetite (arm,
// wheel, up/down) still stores. Behavioral proof is the headless
// probe; these pin the mechanism in source.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const test = require("node:test");

const cross = readFileSync("app/js/modules/03f3-cross-slider.js", "utf8");
const outline = readFileSync("app/js/modules/03d-outline.js", "utf8");
const timer = readFileSync("app/js/modules/03d2-outline-timer.js", "utf8");

test("flank state distinguishes deliberate from derived appetite", () => {
    assert.ok(cross.includes("appKnown"));
    // Deliberate = intensity stored on the placement itself, not the
    // decode mirror's derived advocacyIntensityKnown.
    assert.ok(cross.includes("Number.isFinite(Number(rec[dir].intensity))"));
    assert.ok(cross.includes("Number.isFinite(Number(bag.intensity))"));
});

test("derived appetite is not persisted by cross-slider writes", () => {
    assert.ok(cross.includes("value.appKnown === false ? null : app"));
    assert.ok(cross.includes("if (value.appKnown !== false) extra.intensity = app;"));
});

test("horizontal drag derives appetite from leaning until arm engages", () => {
    assert.ok(cross.includes("drag.startAppKnown ? drag.startApp : leanNow"));
    assert.ok(cross.includes("appKnown: drag.armEngaged || drag.startAppKnown"));
});

test("outline range appetite is per side, not the shared blend", () => {
    assert.ok(timer.includes('if (dir === "give" || dir === "receive") return l;'));
    // Horizontal outline write persists only deliberate intensity.
    assert.ok(outline.includes("rec.advocacy.intensity"));
    assert.ok(!outline.includes('sxPersistAdvocacyReceptivity(topicId, "advocacy", vals, rec.advocacyIntensity'));
});
