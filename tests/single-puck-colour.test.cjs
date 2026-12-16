// Single-puck colour: puck colour = appetite (canonical widget
// crossColor), pole colours = poles. Seed appetite derives from the
// leaning when no deliberate intensity is stored, so colour tracks
// the value set; deliberate arm/wheel/key appetite stores separately.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const test = require("node:test");
const canonical = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const host = readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");

test("puck colour is appetite; seed derives appetite from leaning", () => {
    assert.ok(canonical.includes('el.style.setProperty("--dir-color", crossColor(app))'));
    assert.ok(host.includes("typeof bag.intensity === \"number\" ? bag.intensity : bag.line"));
    assert.ok(host.includes("typeof rec[intKey] === \"number\" ? rec[intKey] : rec[flatKey]"));
});
