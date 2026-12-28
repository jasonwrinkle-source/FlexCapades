// Author drag-arrange secret mode (Jason, 2026-12-21):
// pseudo-secret like the layout editor, NOT documented for
// users in the Companion (layout editor doc removed too).
const assert = require("assert");
const fs = require("fs");
const read = p => fs.readFileSync(p, "utf8");
const arrange = require("../app/js/modules/10h12-sentinel-arrange.js");
const src = read("app/js/modules/10h12-sentinel-arrange.js");
const { roomSource } = require("./helpers/family-source.cjs");
const room = roomSource();
const bundle = read("app/data/build-bundle.py");
const companion = read("app/companion.html");

// Secret combo, same pattern as layout editor Ctrl+Shift+L.
assert.match(src, /ctrlKey && ev\.shiftKey && \(k === "a"/);
assert.match(src, /sxRoomArrangeLayoutV1/, "layout remembered on device");
assert.match(src, /data-arrange-export/, "export for cementing");
assert.match(src, /data-arrange-reset/, "reset");
assert.match(src, /DEFAULT_LAYOUT/, "cemented default home");
assert.match(src, /pointerdown[\s\S]*data-arrange-handle/, "drag by handle");
assert.match(room, /__SX_SENTINEL_ARRANGE\.apply\(live\)/,
  "layout re-applied after every room rewrite");
assert.strictEqual((bundle.match(/10h12-sentinel-arrange\.js/g) || []).length, 2,
  "registered in module order and sentinel pack");
// Neither secret mode is documented for users.
assert.doesNotMatch(companion, /layout editor/i);
assert.match(companion, /Ctrl\+Shift\+S/, "widget toggle documented");
assert.doesNotMatch(companion, /Ctrl\+Shift\+[LMA]/,
  "layout/FetLife/drag combos not documented");
assert.doesNotMatch(companion, /drag-arrange|arrange room/i);

// Pure layout merge: saved order/columns win, unknown panels
// keep natural place, full-width defaults stay full.
const merged = arrange.mergeLayout(
  { version: 1, panels: [
    { id: "help", col: 2 }, { id: "topic-widget", col: 0 },
    { id: "ghost-panel", col: 1 }] },
  ["topic-widget", "floor", "help", "notes"]);
assert.deepStrictEqual(merged, [
  { id: "help", col: 2 },
  { id: "topic-widget", col: 0 },
  { id: "floor", col: 0 },
  { id: "notes", col: 1 }]);
assert.strictEqual(arrange.cleanLayout({ panels: "nope" }), null);
assert.deepStrictEqual(
  arrange.cleanLayout({ panels: [{ id: "a", col: 9 }, { id: "a", col: 1 }] }).panels,
  [{ id: "a", label: "a", col: 0 }]);
console.log("room-arrange: ok");
