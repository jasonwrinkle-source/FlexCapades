"use strict";
// Host voice leave/refresh/re-enable (Jason, 2026-12-21): the
// voice descriptor survives restore but the in-memory host
// secret does not. The host must get Re-enable + regenerate
// controls back, and auto re-register once from the remembered
// key instead of a dead voice block with no key controls.
const assert = require("node:assert");
const fs = require("node:fs");
const js = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
assert.match(js, /function voiceSetupHtml\(reEnable\)/);
assert.match(js, /function voiceHostSessionLost\(s, v\)/);
assert.ok(js.includes("Host voice session lost on this device."));
assert.ok(js.includes("Re-enable voice"));
assert.ok(js.includes("Regenerate host key with your LiveKit"));
assert.ok(js.includes("data-room-voice-key-lost"));
// Controls surface appends setup only when the session is lost.
assert.match(js, /voiceHostSessionLost\(s, v\) \? voiceSetupHtml\(true\) : ""/);
// Auto re-register is guarded once per room+session (no loop).
assert.match(js, /ui\._voiceReRegisterKey !== reKey/);
assert.match(js, /voiceHostSessionLost\(s, lostV\)/);
// Setup/regenerate stays host-only: participants never see it.
assert.ok(!/role !== "host"[\s\S]{0,200}voiceSetupHtml\(true\)/.test(js));
console.log("voice-host-key-regen ok");
