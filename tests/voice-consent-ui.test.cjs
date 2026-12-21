"use strict";
// Facilitator hearing inherent to group voice (Jason, 2026-12-21):
// no Let AI hear me toggle; Join label/tooltip say it plainly;
// Veiled heard anonymously; private word via side conversation.
const assert = require("node:assert");
const fs = require("node:fs");
const js = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
assert.ok(!js.includes("Let AI hear me"), "toggle removed");
assert.ok(!js.includes("data-room-voice-consent aria-pressed"), "no consent button");
assert.ok(!js.includes("toggleVoiceConsent"), "no toggle handler");
assert.match(js, /facilitator hears/);
assert.ok(js.includes("separate AI-hearing switch"));
assert.match(js, /Veiled seats are heard/);
assert.ok(js.includes("conversation instead of group voice"));
assert.match(js, /voiceConsentVanillaOk/);
const php = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8");
assert.match(php, /Facilitator hearing is inherent to group voice/);
assert.ok(!php.includes("Veiled is never transcribed"));
console.log("voice-consent-ui ok");
