"use strict";
// Facilitator hearing inherent to group voice (Jason, 2026-12-21):
// no Let AI hear me toggle; tooltip says it plainly (button label
// shortened 2026-12-22: no "(facilitator hears)" on the button);
// Veiled heard anonymously; private word via side conversation.
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const js = roomSource();
assert.ok(!js.includes("Let AI hear me"), "toggle removed");
assert.ok(!js.includes("data-room-voice-consent aria-pressed"), "no consent button");
assert.ok(!js.includes("toggleVoiceConsent"), "no toggle handler");
assert.match(js, /facilitator hears/);
assert.ok(js.includes('"Join LiveKit whole-room"'),
  "short whole-room join label");
assert.ok(!js.includes("(facilitator hears)"),
  "no facilitator-hears parenthetical on button");
assert.ok(js.includes("separate AI-hearing switch"));
assert.match(js, /Veiled seats are heard/);
assert.ok(js.includes("conversation instead of group voice"));
assert.match(js, /voiceConsentVanillaOk/);
const php = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8");
assert.match(php, /Facilitator hearing is inherent to group voice/);
assert.ok(!php.includes("Veiled is never transcribed"));
console.log("voice-consent-ui ok");
