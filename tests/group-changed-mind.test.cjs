// Group changed-mind capture, Slice F (Jason group fold-in
// 2026-12-21; converge YoBiche privacy): participant-confirmed
// "I moved / I learned / I'm unconvinced because ..." with the
// reason or evidence that mattered, aggregate bands group-side,
// session artifact + carryover hooks. No emotion inference, no
// auto-detection from rating movement.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const cm = require("../app/js/modules/10h6-changed-mind.js");

function entry(over) {
  return Object.assign({
    confirmed: true, kind: "moved", topicId: "t1",
    because: "the counterexample held up",
    mattered: { type: "evidence", reasonId: "r-evidence-1" },
    participantKey: "seat-a", clientId: "cm-1",
    at: "2026-12-21T12:00:00Z",
  }, over || {});
}

// Participant-confirmed only: unconfirmed, facilitator-observed,
// and inferred records never become entries.
assert.equal(cm.normalizeChangedMindEntry(entry({ confirmed: false })), null);
assert.equal(cm.normalizeChangedMindEntry(entry({ confirmed: undefined })), null);
assert.equal(cm.normalizeChangedMindEntry(
  entry({ provenance: "facilitator-observation" })), null);
assert.equal(cm.normalizeChangedMindEntry(
  entry({ provenance: "inferred-from-ratings" })), null);
assert.equal(cm.normalizeChangedMindEntry(entry({ kind: "angry" })), null,
  "no emotion kinds");
assert.equal(cm.normalizeChangedMindEntry(entry({ topicId: "" })), null);
assert.equal(cm.normalizeChangedMindEntry(
  entry({ because: " ", mattered: {} })), null,
  "a because or a mattered reason/evidence is required");

// Happy path, private by default; unknown/emotion fields dropped.
const own = cm.normalizeChangedMindEntry(entry({
  emotion: "frustrated", sentiment: -0.8, mood: "tense",
  persuadedBy: "Bob", name: "Ada",
}));
assert.equal(own.audience, "private", "private by default");
assert.equal(own.provenance, "participant-confirmed");
for (const dropped of ["emotion", "sentiment", "mood", "persuadedBy", "name"]) {
  assert.ok(!(dropped in own), `${dropped} never stored`);
}
assert.deepEqual(own.mattered,
  { type: "evidence", reasonId: "r-evidence-1", text: "" });

// All three kinds; mattered by own words when no reason picked.
for (const kind of ["moved", "learned", "unconvinced"]) {
  assert.equal(cm.normalizeChangedMindEntry(entry({ kind })).kind, kind);
}
assert.equal(cm.normalizeChangedMindEntry(entry({
  because: "", mattered: { type: "question", text: "who bears the cost?" },
})).mattered.type, "question");

// Veiled forces private even if group was requested.
assert.equal(cm.normalizeChangedMindEntry(
  entry({ audience: "group", veiled: true })).audience, "private");

// Dedupe by clientId.
assert.equal(cm.normalizeChangedMindEntries(
  [entry(), entry(), entry({ clientId: "cm-2" })]).length, 2);

// Aggregate bands: below the respondent floor, nothing but
// "too few to report" — no counts, no keys.
const small = cm.changedMindBands([
  entry({ audience: "group" }),
  entry({ audience: "group", participantKey: "seat-b", clientId: "cm-2" }),
]);
assert.deepEqual(small, [{ topicId: "t1", bands: {
  moved: "too few to report", learned: "too few to report",
  unconvinced: "too few to report" } }]);

// At/above the floor: bands, never exact counts or names/keys.
// 4 respondents: 3 moved (most), 1 learned (some), 0 unconvinced.
const group = [
  entry({ audience: "group", participantKey: "seat-a", clientId: "g1" }),
  entry({ audience: "group", participantKey: "seat-b", clientId: "g2" }),
  entry({ audience: "group", participantKey: "seat-c", clientId: "g3" }),
  entry({ audience: "group", kind: "learned",
    participantKey: "seat-d", clientId: "g4" }),
  // Private, host-only, Veiled, and withdrawn never enter bands.
  entry({ audience: "private", participantKey: "seat-e", clientId: "g5" }),
  entry({ audience: "host", participantKey: "seat-f", clientId: "g6" }),
  entry({ audience: "group", veiled: true,
    participantKey: "seat-g", clientId: "g7" }),
  entry({ audience: "group", withdrawn: true,
    participantKey: "seat-h", clientId: "g8" }),
];
const bands = cm.changedMindBands(group);
assert.deepEqual(bands, [{ topicId: "t1", bands: {
  moved: "most", learned: "some", unconvinced: "none" } }]);
assert.ok(!JSON.stringify(bands).includes("seat-"),
  "participant keys never leave the aggregate");

// One participant, several entries on a topic: counted once.
assert.deepEqual(cm.changedMindBands([
  entry({ audience: "group", participantKey: "seat-a", clientId: "h1" }),
  entry({ audience: "group", kind: "learned",
    participantKey: "seat-a", clientId: "h2" }),
  entry({ audience: "group", participantKey: "seat-b", clientId: "h3" }),
  entry({ audience: "group", participantKey: "seat-c", clientId: "h4" }),
]), [{ topicId: "t1", bands: {
  moved: "most", learned: "some", unconvinced: "none" } }]);

// Withdrawal and audience downgrade honored by later aggregates.
const withdrawn = cm.withdrawChangedMindEntry(group, "g3");
assert.equal(cm.changedMindBands(withdrawn)[0].bands.moved, "about half");
const downgraded = cm.setChangedMindAudience(group, "g4", "private");
assert.equal(cm.changedMindBands(downgraded)[0].bands.learned, "none");

// Session artifact: own verbatim, others only inside bands,
// carryover from own entries only.
const artifact = cm.buildChangedMindArtifact([
  entry({ audience: "group", participantKey: "seat-a", clientId: "a1" }),
  entry({ kind: "unconvinced", audience: "private",
    because: "the cost case was never answered",
    mattered: { type: "reason", reasonId: "r-cost-2" },
    participantKey: "seat-a", clientId: "a2" }),
  entry({ audience: "group", participantKey: "seat-b", clientId: "b1",
    because: "bob secret words" }),
  entry({ audience: "group", participantKey: "seat-c", clientId: "c1" }),
  entry({ audience: "group", kind: "learned",
    participantKey: "seat-d", clientId: "d1" }),
], { viewerKey: "seat-a", sessionId: "sess-1" });
assert.equal(artifact.own.length, 2);
assert.equal(artifact.groupBands[0].bands.moved, "most");
assert.ok(artifact.carryover.some((h) =>
  h.type === "revisit-topic" && h.topicId === "t1"));
assert.ok(artifact.carryover.some((h) =>
  h.type === "reason-revisit" && h.reasonId === "r-cost-2"));
const text = cm.changedMindArtifactText(artifact);
assert.ok(text.startsWith("<<<CHANGED_MIND_SESSION>>>"));
assert.ok(text.includes("own: t1 | I moved because the counterexample held up"));
assert.ok(text.includes("own: t1 | I'm unconvinced because " +
  "the cost case was never answered"));
assert.ok(text.includes("group: t1 | moved most"));
assert.ok(!text.includes("bob secret words"),
  "another participant's words never enter my artifact");
assert.ok(!text.includes("seat-b"), "no other participant keys");
// No viewer: no own entries, no carryover; bands still safe.
const anon = cm.buildChangedMindArtifact(group, {});
assert.deepEqual(anon.own, []);
assert.deepEqual(anon.carryover, []);

// Bundle wiring pins: sentinel pack carries the module in both
// lists, before the room module.
const bundle = readFileSync("app/data/build-bundle.py", "utf8");
assert.equal(bundle.split('"10h6-changed-mind.js"').length - 1, 2,
  "module in parts and SENTINEL_PARTS");
assert.ok(bundle.indexOf('"10h6-changed-mind.js"') <
  bundle.indexOf('"10h-sentinel-room.js"'));

console.log("group-changed-mind: PASS");
