"use strict";
/* Jason 2026-12-19: Stager spacing tightened so QR stays
   in first viewport; prose in hover tips, controls preserved. */
const assert = require("node:assert");
const fs = require("node:fs");
const js = (fs.readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + fs.readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));
const html = fs.readFileSync("app/html/03-views.html", "utf8");
const css = fs.readFileSync("app/css/components/09-talk-ui.css", "utf8");

// QR beside controls in a two-column top, sticky, scannable size.
assert.match(js, /stager-top"><div class="stager-top-controls"/);
assert.match(js, /data-group-room-cap class="safety-hint"><\/p><\/div>' \+\s*'<div data-group-room-qr><\/div><\/div>/,
  "QR slot is sibling of controls column, not stacked below profiles");
assert.match(css, /\.stager-top\{display:grid;grid-template-columns:minmax\(0,1fr\) auto/);
assert.match(css, /\[data-group-room-qr\]\{position:sticky;top:0/);
assert.match(js, /width: 200, margin: 2/);
assert.match(js, /width="200" height="200"/);
assert.doesNotMatch(js, /width: 240/);
assert.match(css, /@media\(max-width:720px\)\{\s*\.stager-top\{grid-template-columns:1fr\}/,
  "single compact column on phone");

// Compact spacing.
assert.match(css, /#sceneScoutDialog>\.dialog-body\{padding:8px 14px 12px;gap:8px\}/);
assert.match(css, /#groupBuilderPanel p\{margin:2px 0/);
assert.match(css, /#groupBuilderPanel \.action-btn\{min-height:34px/);

// Prose moved to tooltips; labels stay.
assert.match(html, /id="sceneScoutTitle" data-ui-tooltip="Room \+ QR/);
assert.doesNotMatch(html, /Room &amp; QR · profiles, top is Host/,
  "redundant subtitle dropped 2026-12-20; selector names the view");
assert.doesNotMatch(js, /Stager — room &amp; profiles/,
  "redundant in-view heading dropped 2026-12-20");
assert.doesNotMatch(js, /\["sceneScoutProfiles", "negotiationProfiles"/,
  "no Stager profile chips; list below carries selection/host/co-host");
assert.match(js, /data-group-profile-name/, "name click activates profile");
assert.match(js, /title="Off \(default\): everyone with the code joins straight in up to capacity/);
assert.match(js, /<span>Host approves each joiner first<\/span>/);
assert.match(js, /title="Off: opt-in sharing with host/);
assert.match(js, /capSlot\.title = "Archetype\/sample source profiles/);
assert.doesNotMatch(js, /Transient pair\/reference recommendations for six roles over the approved objectives\. Manual selection always possible; nothing is added automatically\. Complete\/Build are not ready\.<\/p>/);

// Every control preserved.
for (const sel of ["data-group-create-room", "data-group-join-qr-scan",
  "data-room-create-box", "data-group-room-options", "data-room-approval",
  "data-room-everyone", "data-group-room-shell", "data-group-room-cap",
  "data-group-room-qr", "data-group-profiles", "data-group-add-profile",
  "data-group-breakout-builder", "data-group-contributed", "data-group-status",
  "data-group-host-profile", "data-group-cohost-profile",
  "data-group-scope-profile", "data-breakout-autosplit"]) {
  assert.ok(js.includes(sel), "control preserved: " + sel);
}
console.log("stager-density: ok");
