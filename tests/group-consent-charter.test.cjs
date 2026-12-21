"use strict";
// Group consent charter (Jason group fold-in, 2026-12-21):
// recording/quoting/contact/topic boundaries/pause-stop/carry-out,
// live renegotiation with participant confirmation of the exact
// version, Veiled/Confidant/Sex gates, no emotion inference.
const assert = require("node:assert");
const charter = require(
  "../app/js/modules/10h5-group-consent-charter.js");

function group(terms, extra) {
  return charter.createCharter(Object.assign({
    sessionId: "s1", context: "group",
    participants: [{ id: "host" }, { id: "bob" }, { id: "carol" }],
    terms: terms || {},
  }, extra || {}));
}
function confirmAll(c, version) {
  ["host", "bob", "carol"].forEach((id) =>
    assert.strictEqual(c.confirm(id, version).ok, true));
}

// Defaults fail closed; joining confirms nothing.
let c = group({ recording: "audio", quoting: "verbatim-attributed",
  contact: "share-opt-in", carryOut: "quotes",
  allowedTopicIds: ["t1"], offLimitsTopicIds: ["t2"] });
assert.strictEqual(c.can("record").allowed, false,
  "no recording before everyone confirms");
assert.strictEqual(c.can("topic", { topicId: "t1" }).allowed, false,
  "no topic permission before activation");
c.confirm("host", 1); c.confirm("bob", 1);
assert.strictEqual(c.snapshot().status, "proposed",
  "two of three confirmations do not activate");
assert.strictEqual(c.can("record").allowed, false);
confirmAll(c, 1);
assert.strictEqual(c.snapshot().status, "active");
assert.deepStrictEqual(c.can("record"),
  { allowed: true, mode: "audio" });
assert.strictEqual(c.can("topic", { topicId: "t1" }).allowed, true);
assert.strictEqual(c.can("topic", { topicId: "t2" }).reason,
  "topic-off-limits", "off-limits wins");
assert.strictEqual(c.can("topic", { topicId: "t9" }).reason,
  "topic-not-in-boundary");
assert.strictEqual(c.can("contact", { participantId: "bob" }).reason,
  "contact-needs-own-opt-in",
  "charter confirmation is not contact opt-in");
c.setContactOptIn("bob", true);
assert.strictEqual(c.can("contact", { participantId: "bob" }).allowed,
  true);
assert.strictEqual(c.can("carryOut").allowed, true);

// Stale confirmation never counts.
assert.strictEqual(c.confirm("bob", 99).reason, "stale-version");
assert.strictEqual(c.confirm("mallory", 1).reason,
  "unknown-participant");

// Live renegotiation: loosening suspends only the loosened field.
c = group({ recording: "off", quoting: "paraphrase" });
confirmAll(c, 1);
let r = c.proposeChange("bob", { recording: "transcript" });
assert.strictEqual(r.ok, true);
assert.deepStrictEqual(r.loosened, ["recording"]);
assert.strictEqual(c.can("record").allowed, false,
  "loosened recording suspended until re-confirmed");
assert.strictEqual(c.can("quote").allowed, true,
  "untouched quoting keeps working during renegotiation");
assert.strictEqual(c.confirm("host", 1).reason, "stale-version",
  "old-version confirmation rejected after renegotiation");
confirmAll(c, r.version);
assert.strictEqual(c.can("record").mode, "transcript");

// Tightening binds immediately, unilaterally, no re-confirmation.
r = c.proposeChange("carol", { recording: "off",
  quoting: "none", offLimitsTopicIds: ["t1"] });
assert.deepStrictEqual(r.loosened, []);
assert.strictEqual(c.snapshot().status, "active");
assert.strictEqual(c.can("record").allowed, false);
assert.strictEqual(c.can("quote").allowed, false);
assert.strictEqual(c.can("topic", { topicId: "t1" }).reason,
  "topic-off-limits", "new off-limits topic binds at once");

// Dropping an off-limits topic is a loosening.
r = c.proposeChange("host", { offLimitsTopicIds: [] });
assert.ok(r.loosened.includes("topics"));
assert.strictEqual(c.can("topic", { topicId: "t1" }).reason,
  "topic-off-limits", "stays off-limits until all confirm");
confirmAll(c, r.version);
assert.strictEqual(c.can("topic", { topicId: "t1" }).allowed, true);

// Pause: anyone, immediate, no reason; resume needs everyone.
c = group({ recording: "audio" });
confirmAll(c, 1);
assert.strictEqual(c.pause("bob").ok, true);
assert.strictEqual(c.can("record").reason, "paused");
r = c.resume("host");
assert.strictEqual(c.can("record").allowed, false,
  "resume alone does not restore permissions");
c.confirm("host", r.version); c.confirm("bob", r.version);
assert.strictEqual(c.can("record").allowed, false,
  "resume needs every participant");
c.confirm("carol", r.version);
assert.strictEqual(c.can("record").allowed, true);

// Stop is terminal.
assert.strictEqual(c.stop("carol").ok, true);
assert.strictEqual(c.can("record").reason, "stopped");
assert.strictEqual(c.resume("host").ok, false);
assert.strictEqual(c.confirm("host", c.snapshot().version).reason,
  "stopped");
assert.strictEqual(c.proposeChange("host",
  { recording: "audio" }).reason, "stopped");

// Veiled gate: material never leaves; group capture blocked.
c = charter.createCharter({ context: "group",
  participants: [{ id: "host" }, { id: "bob" },
    { id: "quiet-seat", veiled: true }],
  terms: { recording: "audio",
    quoting: "verbatim-attributed", carryOut: "quotes",
    contact: "share-opt-in" } });
["host", "bob", "quiet-seat"].forEach((id) => c.confirm(id, 1));
assert.strictEqual(c.snapshot().status, "active");
assert.strictEqual(c.can("record").reason, "veiled-seat-present");
assert.strictEqual(c.can("quote").reason, "veiled-seat-present");
assert.strictEqual(c.can("carryOut").allowed, false,
  "quotes carry-out blocked with a Veiled seat");
assert.strictEqual(
  c.can("contact", { participantId: "quiet-seat" }).reason,
  "veiled-material-never-leaves");
const view = c.publicView();
assert.strictEqual(view.veiledSeatPresent, true);
assert.ok(!JSON.stringify(view).includes("quiet-seat"),
  "public view counts a Veiled seat, never names it");
assert.strictEqual(view.confirmedCount, 3);

// Confidant gate: solo only, never a group charter.
c = charter.createCharter({ context: "confidant",
  participants: [{ id: "host" }, { id: "bob" }],
  terms: { carryOut: "agreed-summary" } });
c.confirm("host", 1); c.confirm("bob", 1);
assert.notStrictEqual(c.snapshot().status, "active");
assert.ok(c.snapshot().blockers
  .includes("confidant-is-solo-never-group"));
assert.strictEqual(c.can("carryOut").allowed, false);
c = charter.createCharter({ context: "group",
  participants: [{ id: "host" },
    { id: "bob", confidant: true }], terms: {} });
c.confirm("host", 1); c.confirm("bob", 1);
assert.notStrictEqual(c.snapshot().status, "active",
  "a Confidant seat blocks group activation");

// Sex gate: separate explicit opt-in from every participant.
c = charter.createCharter({ context: "sexcapades",
  participants: [{ id: "host", sexOptIn: true }, { id: "bob" }],
  terms: { quoting: "paraphrase" } });
c.confirm("host", 1); c.confirm("bob", 1);
assert.notStrictEqual(c.snapshot().status, "active",
  "charter confirmation is not Sex-context opt-in");
assert.ok(c.snapshot().blockers
  .includes("sex-context-needs-every-opt-in"));
c.setSexOptIn("bob", true);
assert.strictEqual(c.snapshot().status, "active");
c.setSexOptIn("bob", false);
assert.strictEqual(c.snapshot().status, "paused",
  "withdrawing Sex opt-in suspends at once");
assert.strictEqual(c.can("quote").allowed, false);

// Carry-out summary needs an active, confirmed charter.
c = group({ carryOut: "agreed-summary" });
assert.strictEqual(c.can("carryOut").allowed, false);
confirmAll(c, 1);
assert.strictEqual(c.can("carryOut").mode, "agreed-summary");

// No emotion inference: fields refused, nothing inferred stored.
assert.throws(() => group({ emotion: "calm" }),
  /no emotion inference/);
assert.throws(() => charter.createCharter({
  participants: [{ id: "a", mood: "tense" }] }),
  /no emotion inference/);
c = group({ recording: "audio" });
confirmAll(c, 1);
assert.throws(() => c.can("record", { sentiment: "positive" }),
  /no emotion inference/);
assert.ok(!/emotion|affect|mood|sentiment/i
  .test(JSON.stringify(c.publicView())),
  "public view carries no inferred state");

// Invalid term values fall back to the restrictive floor.
c = group({ recording: "everything", quoting: "shout-it",
  contact: "all", carryOut: "all" });
confirmAll(c, 1);
assert.deepStrictEqual(
  [c.can("record").allowed, c.can("quote").allowed,
   c.can("contact").allowed, c.can("carryOut").allowed],
  [false, false, false, false]);

console.log("group-consent-charter ok");
