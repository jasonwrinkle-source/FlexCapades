"use strict";
/* Item 20 (Jason, 2026-12-25): default reply mode Everyday —
   fresh Stager/room/profile, selector options Confidant
   Companion Research Instruction Creative Everyday None,
   persisted choice respected, reply_mode carried in room
   config and host-changeable live. */
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

// --- skin-catalog defaults in a fresh context (no stored choice) ---
const storeBag = {};
const sandbox = { console, URLSearchParams,
  SexcapadesRuntime: { Storage: { local: {
    get: (k) => (k in storeBag ? storeBag[k] : null),
    set: (k, v) => { storeBag[k] = v; },
    remove: (k) => { delete storeBag[k]; }
  } } } };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), sandbox);
const SX = sandbox.window.SX;
assert.strictEqual(
  SX.SX_RESPONSA_GET_MODE_CHOICE("stager", { group: true, shared: true }),
  "everyday", "fresh group Stager defaults Everyday, not Research");
assert.strictEqual(SX.SX_RESPONSA_GET_MODE_CHOICE("setter", {}), "everyday");
assert.strictEqual(SX.SX_RESPONSA_GET_MODE_CHOICE("scribe", {}), "everyday");
assert.strictEqual(SX.SX_RESPONSA_GET_CONTEXT(), null,
  "rating context blank semantics unchanged (Dec 20)");
assert.strictEqual(SX.SX_RESPONSA_CONTEXTS.join(","),
  "confidant,companion,research,instruction,creative,everyday",
  "selector options in Jason's order, None appended by chip");

// Persisted choice respected after user changes.
SX.SX_RESPONSA_SET_MODE_CHOICE("stager", "research", { group: true });
assert.strictEqual(
  SX.SX_RESPONSA_GET_MODE_CHOICE("stager", { group: true }), "research",
  "persisted choice beats default");

// --- room config carries reply_mode, default everyday ---
const configModule = require("../app/js/modules/10h36-sentinel-config.js");
const ui = { session: null, promptContext: {} };
const api = configModule.create({
  ui,
  uniq: (a) => [...new Set((a || []).filter(Boolean))],
  currentFacilitatorMode: () => "guide",
  setterEnabled: () => true,
  currentCarry: () => "both",
  hostAssignmentOf: () => ({ hostSeatId: null, cohostSeatIds: [] }),
  validSeatId: () => true,
  topicLabel: (id) => id
});
delete globalThis.window;
assert.strictEqual(api.currentRoomConfig().reply_mode, "everyday",
  "fresh room config shows everyday");
ui.promptContext.replyMode = "instruction";
assert.strictEqual(api.currentRoomConfig().reply_mode, "instruction",
  "host-changed reply mode carried live");
assert.deepStrictEqual(
  api.normalizeRoomConfig({ reply_mode: "creative" }),
  { reply_mode: "creative" }, "reply_mode accepted in config update");
assert.deepStrictEqual(api.normalizeRoomConfig({ reply_mode: "confidant" }),
  { reply_mode: "confidant" },
  "confidant rides room config for a solo room (Jason, 2026-12-27)");
assert.match(api.configSummaryText({ reply_mode: "everyday" }),
  /reply mode everyday/);
assert.match(api.liveConfigProtocolText("tok"), /reply_mode/);

// PHP whitelist + tool schema carry the field.
const php = fs.readFileSync(
  "site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8");
assert.match(php, /'reply_mode' => \['confidant', 'companion', 'everyday'/);
const schema = fs.readFileSync(
  "site-tree/public_html/mcp-server/tool-schema.php", "utf8");
assert.match(schema, /'reply_mode' => \['type' => 'string'/);

console.log("reply-mode-everyday-default: ok");
