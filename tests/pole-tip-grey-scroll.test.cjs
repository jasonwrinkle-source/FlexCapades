// Pole-tip grey text + no scroll (Jason 2026-12-20 02:42 CST,
// live Quest room, Music & ambience "this appeals"): a lot of
// grey text in the pole tip and the tip did not scroll.
//
// Grey text identified: the per-reason muted meta line under
// EVERY reason, defaulting to "not discussed yet" — roughly
// doubling each reason's height. Definition/legend grey text
// was already out of the reasons window (2026-12-19); the meta
// line was what remained. Fix: meta renders only when it says
// something (discussed/prompted, selected, inferred); the
// default state is carried by the ○ mark + no shading, and the
// aria-label keeps the full state either way.
//
// No-scroll / never-pins root cause (behavioral, Playwright
// fresh-profile phone viewport, before/after): a touch tap's
// compat mouseenter/focus opened the hover tip between
// pointerup and click, covering the pole, so the click
// retargeted onto a reason under the finger (tagging it
// influential unasked) and the tip never pinned as the
// scrollable overlay. Fix: suppress hover/focus show briefly
// after a touch press; a hover re-show of the pinned tip no
// longer strips the overlay class. Rows are also pinned
// (head 1, flank toggle 2, list 3) so a no-toggle tip
// (give/receive poles) keeps the list in the constrained
// minmax(0,1fr) row instead of an auto row.
//
// Behavioral evidence (390x844 touch + 1280x800, 30 reasons,
// single/give-receive/triangle): before — meta lines 30/30,
// tap tagged a reason, tip unpinned; after — meta lines 3/30
// (discussed/inferred/selected only), tap pins overlay, touch
// drag scrolls the list, no accidental tag, last reason
// reachable. Node suite asserts the source contract; layout
// itself is only provable in a real viewport (above).
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const js = readFileSync(
  "site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync(
  "site-tree/public_html/widgets/placard-widget.css", "utf8");

test("grey meta line only when it says something", () => {
  assert.ok(js.includes(
    "if (st.highlightState || st.selected || st.inferred) {"),
    "meta gated on discussed/prompted, selected, or inferred");
  assert.ok(!js.includes(
    'meta.textContent = stateText + (st.selected'),
    "unconditional meta line gone");
  // Meaningful state words survive; default chrome does not
  // render, but stays in the aria-label for assistive tech.
  assert.ok(js.includes('"Steward is discussing this now"'),
    "discussed-now words kept");
  assert.ok(js.includes('"Steward is prompting this for consideration"'),
    "prompted words kept (discussed vs prompted distinction)");
  assert.ok(js.includes('"✓ influential in your pole selection"'),
    "selected confirmation kept");
  assert.ok(js.includes('"◐ inferred influential — unconfirmed"'),
    "inferred confirmation kept");
  assert.ok(js.includes(': "not discussed yet";') &&
    js.includes('b.setAttribute("aria-label", r.text + " — " + stateText'),
    "default state still spoken in aria-label");
  // Shading/checkmarks/pulse untouched by the meta cut.
  assert.ok(css.includes(
    ".pw button.pw-tip-reason.is-highlighted-discussed{"),
    "discussed shading kept");
  assert.ok(css.includes(
    ".pw button.pw-tip-reason.is-highlighted-prompted{"),
    "prompted shading kept");
  assert.ok(css.includes(
    ".pw button.pw-tip-reason.is-selected .pw-tip-reason-mark{"),
    "influential checkmark kept");
});

test("touch tap pins the scrollable overlay, tags nothing", () => {
  assert.ok(js.includes(
    'if (ev.pointerType === "touch") touchPressAt = Date.now();'),
    "touch press recorded on the pole");
  assert.ok(js.includes(
    "if (Date.now() - touchPressAt < 800) return;"),
    "compat hover/focus show suppressed after touch press");
  assert.ok(js.includes(
    'el.addEventListener("mouseenter", hoverShow);') &&
    js.includes('el.addEventListener("focus", hoverShow);'),
    "hover and focus both go through the guard");
  assert.ok(js.includes(
    "var overlay = !!((pin || (same && tipState.pinned)) &&"),
    "hover re-show cannot strip the pinned overlay");
  assert.ok(js.includes("else show(true);"),
    "tap/click still pins");
});

test("reasons list pinned to the constrained grid row", () => {
  for (const surface of [".pw-tip--reasons", ".pw-tip--overlay"]) {
    assert.ok(css.includes(
      `.pw ${surface} .pw-tip-reasons-head{grid-row:1}`),
      `${surface} head row 1`);
    assert.ok(css.includes(
      `.pw ${surface} .pw-tip-flanks{grid-row:2}`),
      `${surface} flank toggle row 2`);
    assert.ok(css.includes(
      `.pw ${surface} .pw-tip-reasons-list{grid-row:3;`),
      `${surface} list row 3 even without a flank toggle`);
  }
  assert.ok(css.includes(
    "grid-template-rows:auto auto minmax(0,1fr)"),
    "list row is the constrained 1fr row");
  assert.ok(css.includes("overflow-y:auto") &&
    css.includes("touch-action:pan-y"),
    "list scrolls internally on touch");
});
