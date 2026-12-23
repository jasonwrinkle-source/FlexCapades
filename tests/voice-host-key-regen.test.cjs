"use strict";
// Host voice leave/refresh/re-enable (Jason, 2026-12-21): the
// voice descriptor survives restore but the in-memory host
// secret does not. The host must get Re-enable + regenerate
// controls back, and auto re-register once from the remembered
// key instead of a dead voice block with no key controls.
const assert = require("node:assert");
const fs = require("node:fs");
const js = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8") +
  fs.readFileSync("app/js/modules/10h15-sentinel-livekit.js", "utf8") +
  /* Voice render seam (10h19, 2026-12-22): setup/brain HTML. */
  fs.readFileSync("app/js/modules/10h19-sentinel-voice-render.js", "utf8");
assert.match(js, /function voiceSetupHtml\(reEnable, omitEnable,\s+livekitBridgeHtml, s, showConsent, opts\)/);
assert.match(js, /function voiceHostSessionLost\(s, v\)/);
assert.ok(js.includes("Host voice session lost on this device."));
assert.ok(js.includes("Re-enable LiveKit voice"));
assert.ok(js.includes("Regenerate host key with your LiveKit"));
assert.ok(js.includes("data-room-voice-key-lost"));
// LiveKit connection controls stay findable for the host after
// voice is on (Jason, 2026-12-22): plain header row, no
// disclosure, Remember checkbox in that header.
assert.ok(!js.includes("data-room-voice-lk-connection"));
assert.ok(js.includes("data-room-voice-lk-header"));
assert.ok(js.includes("<span>LiveKit connection</span>"));
assert.ok(js.indexOf("data-room-voice-lk-header") <
  js.indexOf("Remember host voice key on this device"));
assert.ok(js.indexOf("data-room-voice-lk-header") <
  js.indexOf("data-room-voice-lk-setup"));
assert.ok(js.indexOf("data-room-voice-lk-setup") <
  js.indexOf("Remember host voice key on this device"));
// Jason 2026-12-22: LiveKit setup fields one row inside the
// setup disclosure; Forget + Save buttons one line there too.
assert.ok(js.includes("data-room-voice-lk-setup-row"));
assert.ok(js.includes("data-room-voice-key-buttons"));
/* buttonsHtml is built before the return; DOM order is
   pinned by the render-seam tests, not source order here. */
// Auto re-register is guarded once per room+session (no loop).
assert.match(js, /ui\._voiceReRegisterKey = reKey/);
assert.match(js, /voiceHostSessionLost\(s, lostV\)/);
// Setup/regenerate stays host-only: participants never see it.
assert.ok(!/role !== "host"[\s\S]{0,200}voiceSetupHtml\(true\)/.test(js));
console.log("voice-host-key-regen ok");
// Jason 2026-12-22 room 6ZH5WY: Enable looked dead — button
// stayed "Enable voice" after success and re-registered on
// every tap. Enabled state shows instead; enable is
// single-flight with visible progress + beside-button error.
assert.ok(js.includes("data-room-voice-enabled"));
assert.ok(js.includes("LiveKit voice is already enabled for this room."));
assert.ok(js.includes("ui._voiceEnabling"));
assert.ok(js.includes("could not be delivered. Tap Enable"));
