// Control homes (Jason, 2026-12-21): each setup control one home;
// room controls are live in-session only.
const assert = require("assert");
const fs = require("fs");
const read = p => fs.readFileSync(p, "utf8");
const agenda = read("app/js/modules/10h2-sentinel-agenda.js");
const room = read("app/js/modules/10h-sentinel-room.js");
const cast = read("app/js/modules/10g-cast-builder-evaluate.js");
const views = read("app/html/03-views.html");
const compat = read("app/js/modules/05-compatibility.js");

// Stager bundle: facilitator mode + carry only (plus agenda).
const bundle = agenda.slice(agenda.indexOf("function facilitatorModeHtml"),
  agenda.indexOf("function setFacilitatorMode"));
assert.match(bundle, /data-room-facilitator-mode/);
assert.match(bundle, /carrySwitchHtml\(\)/);
assert.doesNotMatch(bundle, /presentationLevelHtml\(\)|setterSwitchHtml\(\)|scribeSwitchHtml\(\)/);
// Room controls: no setup bundle, no breakout presentation copy.
assert.doesNotMatch(room, /hostDetailsHtml \+= facilitatorModeHtml/);
assert.doesNotMatch(room, /if \(controls\) html \+= " " \+ presentationLevelHtml/);
// Homes: Setter pulldown in Setter strip (all skins), Scribe
// pulldown in Scribe strip, audience presentation in Scribe view.
assert.match(cast, /anchorId === "negotiationProfiles"\s*\n\s*\? '<select[^>]*data-setter-onoff/);
assert.match(cast, /anchorId === "scribeChoiceProfiles"[\s\S]{0,200}data-scribe-form-pulldown/);
assert.match(views, /id="audiencePresentationSelect"/);
assert.match(compat, /audiencePresentationSelect[\s\S]{0,600}sxPresentationLevel/);
// Hold-to-talk: short visible label, explanation in tooltip/aria.
assert.doesNotMatch(room, /Hold to talk \\u2014 identifies me as speaking/);
assert.match(room, /aria-label="Hold to talk — ' \+ tip/);
assert.doesNotMatch(room, /data-room-find-topic|data-room-choose-topic/,
  "bottom Find/Choose duplicate removed");
const picker = read("app/js/modules/04-topic-picker.js");
assert.match(picker, /room\.chooseRoomTopic\(id\)/,
  "top Choose wired to act in the room");
assert.match(picker, /room\.chooseRoomTopic\(e\.id\)/,
  "top Find wired to act in the room");
console.log("control-homes: ok");
