"use strict";
/* Phase 3 carve (2026-12-22): canonical candidates, whisper +
   tabletop actions, reason actions and prompt text extracted
   from the room module into 10h32-10h35. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const M = (f, deps) =>
  require("../app/js/modules/" + f).create(deps);

const canonical = M("10h32-sentinel-canonical.js", {
  esc,
  ownBreakoutGroup: () => null,
  pairwiseKey: async () => null,
  status: () => {},
  ui: { session: null },
  REASON_FLANKS: ["advocacy", "receptivity", "give", "receive"],
  copyTextWithFallback: async () => true
});
const whisper = M("10h33-sentinel-whisper-tabletop.js", {
  ui: { session: null },
  status: () => {},
  isCohost: () => false,
  isBreakoutFacilitator: () => false,
  ownBreakoutGroup: () => null,
  breakoutActive: () => false,
  directPeer: () => null,
  pairwiseKey: async () => null,
  mcpPost: async () => ({}),
  randId: (p) => p + "-1",
  renderLive: () => {},
  whisperTargets: () => []
});
const reason = M("10h34-sentinel-reason-actions.js", {
  ui: { session: null, root: null },
  esc,
  status: () => {},
  ownProfileId: () => null,
  topicLabel: (id) => id,
  ensureOwnRecordingProfile: () => null,
  sendRoomComment: async () => ({}),
  isConsoleOnly: () => false,
  displayedTopicId: () => null,
  isPersonRecipient: () => false,
  reasonPanelHtml: () => "",
  normalizeReasonRef: (r) => r,
  toggleGhostReason: () => false,
  topicReasonGroups: () => [],
  validateReasonHighlights: () => true,
  reasonHighlightKey: (r) => String(r && r.id)
});
const prompt = M("10h35-sentinel-prompt-text.js", {
  ui: { session: null, promptContext: null },
  facilitatorModeText: () => "MODE",
  flankLabels: () => ({ give: "give", receive: "receive" }),
  flattenRatingLeaves: () => [],
  fmtClock: (s) => String(s),
  loadPreregistered: () => [],
  normalizeShareConsent: () => ({}),
  preregisteredRosterText: () => "",
  shareScopeAllows: () => false,
  topicCatalog: () => [],
  topicLabel: (id) => id,
  uniq: (a) => [...new Set(a)]
});

test("canonical: topic + reason normalize, bad rejected", () => {
  const topic = canonical.normalizeCanonicalCandidate({
    kind: "topic", id: "local:abcd1234", question: "Q?",
    poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }]
  }, "G");
  assert.equal(topic.key, "topic:local:abcd1234");
  assert.equal(topic.groupLabel, "G");
  const r = canonical.normalizeCanonicalCandidate({
    classification: "additional_reason", wording: "because",
    topicId: "t1", flank: "advocacy"
  }, null);
  assert.equal(r.flank, "advocacy");
  assert.equal(canonical.normalizeCanonicalCandidate(
    { classification: "nope", wording: "x", topicId: "t1" }, null), null);
  assert.equal(canonical.canonicalCandidateKey(
    { kind: "topic", id: "local:abcd1234" }), "topic:local:abcd1234");
});

test("whisper/tabletop: roll bounds, whisper no session", async () => {
  const rolls = whisper.rollDigital({ count: 20, sides: 6 });
  assert.equal(rolls.length, 20);
  assert.ok(rolls.every((v) => v >= 1 && v <= 6));
  const res = await whisper.sendWhisper("seat1", "hello");
  assert.equal(res.ok, false);
});

test("reason actions: weights empty without profile, picks read", () => {
  assert.deepEqual(reason.ownReasonWeights("t1"), {});
  assert.deepEqual(reason.undiscussedReasonPicks(null, "t1"), []);
  assert.deepEqual(reason.undiscussedReasonPicks(
    { _undiscussedReasonPicks: { t1: { a: { signaled: false } } } },
    "t1"), [{ signaled: false }]);
  assert.equal(reason.updateReasonPanel(true), false);
});

test("prompt text: context capture/read, guide steps guard", () => {
  prompt.capturePromptContext({ form: "discussion" });
  assert.equal(prompt.promptContextFor().form, "discussion");
  assert.equal(typeof prompt.richPromptContextText, "function");
  assert.equal(typeof prompt.oneFlushPipelineText, "function");
});

test("bundle order + bodies moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const f of ["10h32-sentinel-canonical.js",
    "10h33-sentinel-whisper-tabletop.js",
    "10h34-sentinel-reason-actions.js",
    "10h35-sentinel-prompt-text.js"])
    assert.equal(bundle.split('"' + f + '"').length - 1, 2, f);
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.match(room, /_sentinelCanonicalApi\.canonicalFilterHtml/);
  assert.match(room, /_sentinelWhisperTabletopApi\.sendWhisper/);
  assert.match(room, /_sentinelReasonActionsApi\.updateReasonPanel/);
  assert.match(room, /_sentinelPromptTextApi\.richPromptContextText/);
  assert.doesNotMatch(room, /function normalizeCanonicalCandidate\(/);
  assert.doesNotMatch(room, /function sendWhisper\(/);
  assert.doesNotMatch(room, /function toggleInfluentialReason\(/);
  assert.doesNotMatch(room, /function richPromptContextText\(/);
  /* ix state and renderLive: live-core seam 10h55
     (2026-12-22). */
  const liveCore = fs.readFileSync(
    "app/js/modules/10h55a-sentinel-ix-cards.js", "utf8") +
    fs.readFileSync("app/js/modules/10h55-sentinel-live-core.js", "utf8");
  assert.match(liveCore, /var ixLocal = null, ixWaiting = null;/);
  assert.match(liveCore, /function renderLive\(force\)/);
  assert.doesNotMatch(room, /function renderLive\(force\)/);
});
