"use strict";
// Seat consent UI (2026-12-20): explicit grant/revoke, default
// off, joining voice never implies, Veiled/vanilla guards, host
// sees state without override, revocation relays live via feed.
const assert = require("node:assert");
const fs = require("node:fs");
const js = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
assert.match(js, /data-room-voice-consent/);
assert.match(js, /Off by default\. Joining voice or unmuting does not turn this on/);
assert.match(js, /Stop anytime with the same button; stopping takes/);
assert.match(js, /Veiled\/private seats are never/);
assert.match(js, /host cannot override/);
assert.match(js, /action: "consent"/);
assert.match(js, /msg\.consentGranted === true/);
assert.match(js, /action: "assignment_update"/);
assert.match(js, /voiceConsentVanillaOk/);
assert.match(js, /sexcapades/);
assert.ok(!/voiceConsentOwn = true;[^]*joinVoice/.test(js));
console.log("voice-consent-ui ok");
