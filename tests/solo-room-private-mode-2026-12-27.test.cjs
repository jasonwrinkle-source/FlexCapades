"use strict";
/* Solo room keeps Companion/Confidant (Jason, 2026-12-27):
   occupancy, not the room surface, gates the private modes.
   Solo (host only admitted) -> chips enabled, brief rides,
   reply_mode private. Second admitted person -> chips disabled,
   effective Everyday, brief stripped from regenerated prompts,
   strip forwarded to Sage once. Stored private choice survives. */
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

// --- core: brief + effective mode + chip ---
const storeBag = {};
const sandbox = { console, URLSearchParams,
  location: { hostname: "capades.io", search: "" },
  SexcapadesRuntime: { Storage: { local: {
    get: (k) => (k in storeBag ? storeBag[k] : null),
    set: (k, v) => { storeBag[k] = v; },
    remove: (k) => { delete storeBag[k]; }
  } } } };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
function mkEl() {
  const el = { children: [], classList: { add() {} },
    setAttribute(k, v) { this[k] = v; },
    addEventListener(ev, fn) { this.__click = fn; },
    appendChild(ch) { this.children.push(ch); } };
  Object.defineProperty(el, "innerHTML", {
    get() { return ""; }, set() { el.children = []; } });
  return el;
}
sandbox.document = { createElement: mkEl };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), sandbox);
const SX = sandbox.window.SX;
const ratings = { "responsa:confidant:xra0001": -90,
  "responsa:companion:xra0068": 75 };

for (const mode of ["confidant", "companion"]) {
  assert.match(SX.SX_RESPONSA_BRIEF_TEXT(ratings, mode,
    { group: true, shared: true, solo: true }), new RegExp(mode, "i"),
    "solo room keeps " + mode + " brief");
  assert.equal(SX.SX_RESPONSA_BRIEF_TEXT(ratings, mode,
    { group: true, shared: true, solo: false }), "",
    "second person strips " + mode + " brief");
  assert.equal(SX.SX_RESPONSA_EFFECTIVE_MODE(mode, { group: true, solo: true }),
    mode, "effective " + mode + " while solo");
  assert.equal(SX.SX_RESPONSA_EFFECTIVE_MODE(mode, { group: true, solo: false }),
    "everyday", "effective falls back Everyday in a group");
}
assert.equal(SX.SX_RESPONSA_EFFECTIVE_MODE("research", { group: true }),
  "research", "non-private modes untouched");

// Chip: solo enabled + private active; group disabled + Everyday active,
// stored choice kept.
SX.SX_RESPONSA_SET_MODE_CHOICE("stager", "companion", { solo: true });
let chip = mkEl();
SX.SX_RESPONSA_RENDER_MODE_CHIP(chip, "stager",
  { group: false, shared: false, solo: true });
let btn = (m) => chip.children.find((c) => c["data-responsa-mode"] === m);
assert.equal(Boolean(btn("companion").disabled), false, "solo Companion chip enabled");
assert.equal(Boolean(btn("confidant").disabled), false, "solo Confidant chip enabled");
assert.equal(btn("companion")["aria-pressed"], "true", "solo Companion active");
chip = mkEl();
SX.SX_RESPONSA_RENDER_MODE_CHIP(chip, "stager",
  { group: true, shared: true, solo: false });
assert.equal(Boolean(btn("companion").disabled), true, "group Companion chip disabled");
assert.equal(Boolean(btn("confidant").disabled), true, "group Confidant chip disabled");
assert.equal(btn("everyday")["aria-pressed"], "true",
  "group chip shows Everyday effective, not the stored private choice");
assert.match(btn("companion").title, /only person admitted/,
  "disabled reason explains solo rule plainly");
assert.equal(SX.SX_RESPONSA_GET_MODE_CHOICE("stager", { solo: true }),
  "companion", "stored private choice survives the group fallback");

// Append: solo rides, group stripped from regenerated prompt.
const soloPrompt = SX.SX_RESPONSA_APPEND_BRIEF("PROMPT", "stager",
  { group: true, shared: true, solo: true, ratings, mode: "companion" });
assert.ok(soloPrompt.includes("HOW TO RESPOND TO THIS PERSON"),
  "solo regenerated prompt carries private brief");
const groupPrompt = SX.SX_RESPONSA_APPEND_BRIEF(soloPrompt, "stager",
  { group: true, shared: true, solo: false, ratings, mode: "companion" });
assert.ok(!groupPrompt.includes("HOW TO RESPOND TO THIS PERSON"),
  "group regenerated prompt strips private brief");

// --- room config: occupancy, effective, second-admit strip ---
const configModule = require("../app/js/modules/10h36-sentinel-config.js");
function hostSession(members) {
  return { role: "host", me: "host1", hostId: "host1", members,
    agenda: null, info: {}, post: () => Promise.resolve({}) };
}
const ui = { session: null, promptContext: {}, mcp: null };
let forwarded = 0, statuses = [];
const api = configModule.create({
  ui,
  uniq: (a) => [...new Set((a || []).filter(Boolean))],
  currentFacilitatorMode: () => "guide",
  setterEnabled: () => true,
  currentCarry: () => "both",
  hostAssignmentOf: () => ({ hostSeatId: null, cohostSeatIds: [] }),
  validSeatId: () => true,
  topicLabel: (id) => id,
  breakoutActive: () => false,
  status: (m) => statuses.push(m),
  renderLive: () => {},
  mcpPost: () => { forwarded++; return Promise.resolve({}); },
  persistMcpBinding: () => {},
  roomSkin: () => "flexcapades",
  topicCatalog: () => ({}),
  normalizeAgenda: (a) => ({ skin: a.skin, operation: a.operation,
    mode: a.mode, source: a.source, steps: a.steps || [],
    topicIds: a.topicIds || [] }),
  agendaQuestions: () => [],
  parseGuideSteps: () => [],
  agendaStepForTopic: () => 0,
  isMapTopic: () => true,
  cloneJson: (x) => JSON.parse(JSON.stringify(x)),
  applyHostAssignment: () => {},
  broadcastFocus: () => Promise.resolve(),
  setFacilitatorMode: () => {}
});
globalThis.window = sandbox; // stored choice = companion

// Pre-room staging is solo; host alone admitted is solo.
assert.equal(api.roomOccupancy(null).solo, true, "pre-room solo");
ui.session = hostSession({ host1: { admitted: true, profileUuid: "U1" } });
assert.deepEqual(
  [api.roomOccupancy(ui.session).count, api.roomOccupancy(ui.session).solo],
  [1, true], "host alone solo");
// Waiting person does not strip yet.
ui.session.members.guest1 = { admitted: false, profileUuid: "U2" };
assert.equal(api.roomOccupancy(ui.session).solo, true,
  "waiting (unadmitted) person keeps solo");
// Second device, same profile: still solo.
ui.session.members.phone1 = { admitted: true, profileUuid: "u1" };
assert.equal(api.roomOccupancy(ui.session).solo, true,
  "same profile second device still solo");
// Second admitted person: group.
ui.session.members.guest1.admitted = true;
assert.deepEqual(
  [api.roomOccupancy(ui.session).count, api.roomOccupancy(ui.session).solo],
  [2, false], "second admitted person is group");
// Console-only host + one guest is two people (fail closed).
assert.equal(api.roomOccupancy(hostSession({
  host1: { admitted: true, consoleOnly: true },
  guest1: { admitted: true, profileUuid: "U2" } })).solo, false,
  "console host plus guest is not solo");
// Guest client is never the solo host.
assert.equal(api.roomOccupancy({ role: "client", me: "g", members: {} }).solo,
  false, "guest client never solo");

// Effective reply_mode in current config follows occupancy.
ui.session = hostSession({ host1: { admitted: true, profileUuid: "U1" } });
assert.equal(api.currentRoomConfig().reply_mode, "companion",
  "solo room config carries private mode");
ui.session.members.guest1 = { admitted: true, profileUuid: "U2" };
assert.equal(api.currentRoomConfig().reply_mode, "everyday",
  "group room config coerces private to Everyday");

// Second-admit strip fires once, forwards, keeps stored choice.
ui.mcp = { bindingId: "b1", hostSecret: "s", stopped: false };
ui.promptContext = { replyMode: "companion" };
assert.equal(api.enforceSoloReplyMode(), true, "strip fires on second admit");
assert.equal(ui.promptContext.replyMode, "everyday", "ctx falls back Everyday");
assert.equal(forwarded, 1, "strip forwarded to Sage once");
assert.match(statuses.join(" "), /second person was admitted/i,
  "host told plainly");
assert.equal(api.enforceSoloReplyMode(), false, "strip does not re-fire");
assert.equal(SX.SX_RESPONSA_GET_MODE_CHOICE("stager", { solo: true }),
  "companion", "stored private choice kept after strip");

// applyRoomConfig: private accepted solo, coerced (not rejected) in group.
ui.session = hostSession({ host1: { admitted: true, profileUuid: "U1" } });
ui.promptContext = {};
return api.applyRoomConfig({ reply_mode: "confidant" },
  { skipForward: true }).then((res) => {
  assert.equal(res.ok, true, "solo confidant config applies");
  assert.equal(ui.promptContext.replyMode, "confidant");
  ui.session.members.guest1 = { admitted: true, profileUuid: "U2" };
  return api.applyRoomConfig({ reply_mode: "confidant" },
    { skipForward: true });
}).then((res) => {
  assert.equal(res.ok, true, "group confidant coerced, not rejected");
  assert.equal(ui.promptContext.replyMode, "everyday",
    "group apply coerces to Everyday");
  assert.equal(SX.SX_RESPONSA_GET_MODE_CHOICE("stager", { solo: true }),
    "confidant", "coercion does not overwrite stored preference");

  // Server + schema carry private modes with the solo rule.
  const php = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8");
  assert.match(php, /'reply_mode' => \['confidant', 'companion', 'everyday'/);
  const schema = fs.readFileSync(
    "site-tree/public_html/mcp-server/tool-schema.php", "utf8");
  assert.match(schema, /'enum' => \['confidant', 'companion', 'everyday'/);
  assert.match(schema, /only while the host is the only admitted person/);
  // Stager chip + prompt are occupancy-aware, never hardcoded group.
  const stager = fs.readFileSync(
    "app/js/modules/10g0-cast-builder-group-builder.js", "utf8");
  assert.ok(stager.includes("{ group: !solo, shared: !solo, solo: solo"),
    "Stager chip occupancy-aware");
  assert.ok(stager.includes("enforceSoloReplyMode"),
    "Stager render enforces strip");
  const binding = fs.readFileSync(
    "app/js/modules/10h43-sentinel-mcp-binding.js", "utf8");
  assert.ok(binding.includes("{ group: !soloRoom, shared: !soloRoom, solo: soloRoom }"),
    "facilitator prompt brief occupancy-aware");
  assert.match(binding, /disregard the private how-to-respond brief/,
    "prompt tells Sage to disregard brief after second admit");
  console.log("solo-room-private-mode: ok");
});
