"use strict";
/* Phase 3 UI render seam (Guide panel, 2026-12-22):
   play-by-play assembly + nudge tally in
   10h16-sentinel-guide-render.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const guideMod = require("../app/js/modules/10h16-sentinel-guide-render.js");

function makeApi(canControl) {
  return guideMod.create({
    agendaPreviewHtml: (agenda, opts) =>
      "<preview open=" + !!(opts && opts.open) + ">",
    agendaPreviewOpts: (s, open) => ({ open: !!open }),
    agendaClockResetHtml: () => "<clock-reset>",
    canControlRoom: () => canControl,
    isBreakoutFacilitator: (s) => !!s.breakoutFacilitator,
    nudgeTally: () => ({ voters: 0, topics: {}, topicWeight: {},
      topicRoles: {}, admitted: 2, namesAllowed: false, names: {} }),
    esc: (t) => String(t), topicLabel: (id) => id,
    isCohost: () => false
  });
}

test("guide seam: host gets preview+reset+flow signals", () => {
  const api = makeApi(true);
  const html = api.guidePlayByPlayHtml(
    { role: "host", agenda: { topicIds: ["a"] } }, true);
  assert.match(html, /<preview open=true><clock-reset>/);
  assert.match(html, /data-room-flow-signals/);
  assert.match(html, /No nudges yet/);
});

test("guide seam: admitted guest preview, no flow signals", () => {
  const api = makeApi(false);
  const html = api.guidePlayByPlayHtml(
    { admitted: true, agenda: { topicIds: ["a"] } }, false);
  assert.equal(html, "<preview open=false><clock-reset>");
});

test("guide seam: no agenda guest gets empty state", () => {
  const api = makeApi(false);
  const html = api.guidePlayByPlayHtml({ admitted: true }, false);
  assert.match(html, /data-room-agenda-empty/);
  assert.match(html, /No session agenda yet/);
});

test("guide seam: open-state + slot write read slot DOM", () => {
  const api = makeApi(false);
  const slot = { innerHTML: "",
    querySelector: () => ({ open: true }) };
  const doc = { getElementById: () => slot };
  assert.equal(api.guideAgendaWasOpen(doc), true);
  assert.equal(api.writeGuideSlot("<x>", doc), true);
  assert.equal(slot.innerHTML, "<x>");
  assert.equal(api.guideAgendaWasOpen(
    { getElementById: () => null }), false);
});

test("guide seam: bundle order x2; body moved from room", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.equal((build.match(/10h16-sentinel-guide-render\.js/g) || []).length, 2);
  assert.ok(build.indexOf("10h16-sentinel-guide-render.js") <
            build.indexOf("10h-sentinel-room.js"));
  const roomSrc = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  assert.ok(!/function nudgeTallyHtml\(/.test(roomSrc));
  assert.match(fs.readFileSync(
    "app/js/modules/10h55-sentinel-live-core.js", "utf8"),
    /guidePlayByPlayHtml\(s, agendaWasOpen\)/);
});
