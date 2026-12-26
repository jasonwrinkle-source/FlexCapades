// m110 (2026-12-26): Teleocapades single-pole suggested rating.
// Server classified a one-pole monopole-slider as 'shape', rejected
// leaning/appetite, accepted poles/intensity; the phone draws
// single-pole from leaning/appetite, so the purple confirmation
// panel showed with NO suggested puck. Advocacy-only suggestion,
// receptivity omitted. Mobile-simulated: real placard bytes in the
// DOM harness at phone width, live __sxSetGhost after mount (the
// phone path), confirm/dismiss through the room module.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { mountSingle } = require("./helpers/widget-dom-harness.cjs");
const WIDGET = "site-tree/public_html/widgets/placard-widget.js";
const topic = {
  id: "xtel0001", name: "Making Sense of Events",
  widget: "monopole-slider",
  poles: [{ key: "sense", label: "Making sense" }],
  question: "How much does making sense of events appeal?",
  research: { self: { reasonList: [] } },
};
function ghostPuck(root, dir) {
  return root.querySelector(`.pw-xs[data-dir="${dir}"] .pw-xs-ghost-puck`);
}
test("poles/intensity advocacy-only suggestion draws puck, receptivity unset", async () => {
  const env = await mountSingle(WIDGET, { topic, mountOpts: {
    skin: "teleocapades", adv: null, rec: null,
    ghost: { label: "Suggested rating — unconfirmed",
             advocacy: { poles: { sense: 60 }, intensity: 45 } },
  }});
  const adv = ghostPuck(env.root, "advocacy");
  const rec = ghostPuck(env.root, "receptivity");
  assert.equal(adv.hidden, false, "suggested advocacy puck visible before confirmation");
  assert.ok(adv.style.top, "puck positioned on the line");
  assert.equal(rec.hidden, true, "omitted receptivity stays unset, no puck invented");
  const hint = env.root.querySelector('[data-pw="hint"]').innerHTML;
  assert.match(hint, /suggested rating/);
  assert.ok(!/ghost/i.test(hint.replace(/class="[^"]*"/g, "")), "hint wording has no ghost");
  assert.equal(env.changes.length, 0, "suggestion alone writes nothing");
});
test("live setGhost after mount (phone arrival) + sole-pole alias + dismiss clears", async () => {
  const env = await mountSingle(WIDGET, { topic, mountOpts: {
    skin: "teleocapades", adv: 10, rec: null } });
  assert.equal(ghostPuck(env.root, "advocacy").hidden, true);
  env.container.__sxSetGhost({
    advocacy: { poles: { self: -30 } } }); // alias key, no intensity
  const adv = ghostPuck(env.root, "advocacy");
  assert.equal(adv.hidden, false, "live suggestion draws without remount");
  assert.equal(ghostPuck(env.root, "receptivity").hidden, true);
  env.container.__sxSetGhost(null); // dismiss path clears overlay
  assert.equal(ghostPuck(env.root, "advocacy").hidden, true);
  assert.equal(env.changes.length, 0, "dismiss writes nothing");
});
test("server + confirm conversion pins", () => {
  const helpers = readFileSync(
    "site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8");
  assert.ok(helpers.includes(
    "if ($widget === 'monopole-slider' && count($keys) === 1) return 'single';"),
    "one-pole monopole is single server-side, leaning accepted");
  assert.ok(helpers.includes("Accept poles+intensity on a line topic too"),
    "poles form normalized, not stranded");
  const host = readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");
  assert.ok(host.includes("var lineFlank = function (flank)"),
    "confirm derives leaning/appetite from poles, omitted flank preserved");
  const panel = readFileSync(
    "app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8");
  assert.ok(panel.includes("Confirm suggested rating"));
  assert.ok(panel.includes("Dismiss suggested rating"));
  assert.ok(!panel.includes("Confirm ghost"));
});
