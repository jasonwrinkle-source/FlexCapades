// Session layout regression (Jason, 2026-12-21, repeated):
// two columns where width allows, no reserved drawer void.
// Pins the actual layout rules, not just their presence:
// the old 290-360px reserved left column must be gone, the
// room must span full width, live disclosures must grid
// two-column, and open drawers must shrink main.
const fs = require("fs");
const assert = require("assert");
const css03 = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
const css09 = fs.readFileSync("app/css/components/09-talk-ui.css", "utf8");
assert.ok(!/minmax\(290px,\s*360px\)/.test(css03 + css09),
  "reserved 290-360px left column is gone (drawer void)");
assert.ok(!/#sxSentinelRoom\s*\{\s*grid-column:\s*2/.test(css09),
  "room no longer pinned to right pane");
assert.match(css03, /#safetyDialog \.safety-sections\{grid-template-columns:minmax\(0,1fr\)\}/,
  "safety-sections one column, main expands full width");
assert.match(css03, /#safetyDialog #sxSentinelRoom\{grid-column:1\/-1\}/,
  "room card full width, widget gets freed space");
assert.match(css03, /\[data-room-live\]\{display:block;columns:2;column-gap:12px\}/,
  "live disclosures packed in two adjacent columns, no row voids");
assert.match(css03, /\[data-room-live\]>\*\{[^}]*break-inside:avoid;width:100%\}/,
  "each disclosure fills its column, packed under the previous");
assert.match(css03, /\[data-room-live\]>\[data-room-widget-disclosure\][\s\S]{0,400}column-span:all/,
  "topic widget spans both columns");
assert.match(css03, /\.sx-pulse-stack\{grid-column:1\/-1/,
  "pulse sliders span disclosure width, not double-gridded quarter");
assert.match(css03, /\[data-room-host-live-strip\]\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/,
  "host live strip itself two-column inside (shell gutted 2026-12-22)");
assert.match(css03, /:has\(\.gw-drawer\.is-open\) \.safety-sections\{margin-left:min\(400px,92vw\)\}/,
  "open drawer shrinks main; closed expands (no margin)");
console.log("session-two-column-no-void ok");
assert.match(css03, /\[data-room-pulse-disclosure\]\[open\]::details-content,[\s\S]{0,200}display:contents/,
  "::details-content display:contents — real children are grid items (root cause)");
