// Guided Socratic stage 1 — engine acceptance criteria (node-level, no page).
// Run: npx playwright test tests/130-guided-socratic-engine.spec.js
const { test, expect } = require("@playwright/test");
const gs = require("../../app/js/modules/10f-guided-socratic.js");

function material() {
  return [
    { topicId: "t1", label: "Curiosity", value: 80, materialClass: "own-rating", authorized: true },
    { topicId: "t2", label: "SecretTopic", value: 90, materialClass: "own-rating", authorized: true, veilExcluded: true },
    { topicId: "t3", label: "PrivateNote", value: null, materialClass: "private-note", authorized: true },
    { topicId: "t4", label: "OtherPerson", value: 70, materialClass: "other-profile", authorized: true },
    { topicId: "t5", label: "ActualLayer", value: 60, materialClass: "actual-layer", authorized: true },
  ];
}
function reply(enc, text) {
  const begun = gs.beginRequest(enc);
  return gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text,
  });
}

test("S1: only authorized allowed-class Veil-passing material informs inquiry", () => {
  const enc = gs.createEncounter({ material: material() });
  expect(enc.inquirySource).toBe("map-led");
  expect(enc.material.map((m) => m.label)).toEqual(["Curiosity"]);
  const prompt = gs.buildPrompt(enc);
  expect(prompt.fullPrompt).toContain("Curiosity");
  expect(prompt.fullPrompt).not.toContain("SecretTopic");
  expect(prompt.fullPrompt).not.toContain("PrivateNote");
});

test("S1: no authorized material forces question-led; leaks rejected", () => {
  const enc = gs.createEncounter({ material: material().slice(1) });
  expect(enc.inquirySource).toBe("question-led");
  gs.start(enc);
  const enc2 = gs.createEncounter({ material: material() });
  gs.start(enc2);
  const r = reply(enc2, "Tell me about SecretTopic?");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe("non-disclosure");
});

test("S2: role/source recorded; source switch is a revision event", () => {
  const enc = gs.createEncounter({ material: material(), questioner: { name: "Basil" } });
  expect(enc.role).toBe("guided");
  expect(enc.questioner.fictional).toBe(true);
  gs.start(enc);
  const rev = enc.revision;
  expect(gs.switchInquirySource(enc, "question-led").ok).toBe(true);
  expect(enc.revision).toBeGreaterThan(rev);
  expect(enc.events.at(-1).type).toBe("inquiry-source-switch");
});

test("S5/S6: synthesis tentative-inferred; rejected never in receipt; stale replies rejected", () => {
  const enc = gs.createEncounter({ material: material() });
  gs.start(enc);
  expect(reply(enc, "What draws you?").ok).toBe(true);
  gs.answer(enc, "Novelty.");
  gs.pass(enc);
  gs.answer(enc, "And mastery.");
  gs.answer(enc, "Both, in tension.");
  const r = reply(enc, "SYNTHESIS (tentative, inferred): novelty and mastery pull together.\n\nWhere do they conflict?");
  expect(r.ok).toBe(true);
  expect(r.synthesis.state).toBe("tentative");
  expect(r.synthesis.provenance).toBe("inferred");
  expect(gs.buildReceipt(enc).syntheses).toEqual([]);
  gs.resolveSynthesis(enc, r.synthesis.id, "reject");
  expect(gs.buildReceipt(enc).syntheses).toEqual([]);
  // stale: begin, yield, reply arrives late
  const begun = gs.beginRequest(enc);
  gs.yieldEncounter(enc);
  const stale = gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text: "Late question?",
  });
  expect(stale.ok).toBe(false);
  expect(gs.resume(enc).ok).toBe(true);
  expect(reply(enc, "Fresh question?").ok).toBe(true);
});

test("S6: retraction removes answer and stales pending reply; close is terminal", () => {
  const enc = gs.createEncounter({ material: [] });
  gs.start(enc);
  const a = gs.answer(enc, "Withdraw this.");
  const begun = gs.beginRequest(enc);
  expect(gs.retract(enc, a.turn.id).ok).toBe(true);
  expect(enc.turns.filter((t) => t.kind === "answer")).toEqual([]);
  const stale = gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text: "Q?",
  });
  expect(stale.ok).toBe(false);
  gs.close(enc);
  expect(gs.answer(enc, "x").ok).toBe(false);
});

test("HOLD-1: Close during pending key invalidates request before any send", () => {
  const enc = gs.createEncounter({ material: material() });
  gs.start(enc);
  const begun = gs.beginRequest(enc);
  expect(gs.isRequestCurrent(enc, begun.request)).toBe(true);
  gs.close(enc); // key resolves after this: UI egress gate must refuse
  expect(gs.isRequestCurrent(enc, begun.request)).toBe(false);
  expect(gs.beginRequest(enc)).toBeNull();
});

test("HOLD-2: derived group/imported ratings are never own material", () => {
  const enc = gs.createEncounter({ material: [
    { topicId: "g1", label: "GroupSecret", value: 90, materialClass: "own-rating", authorized: true, derived: true },
    { topicId: "g2", label: "ImportedSecret", value: 90, materialClass: "own-rating", authorized: true, provenance: "group" },
    { topicId: "g3", label: "Imported2", value: 90, materialClass: "explicit-topic", authorized: true, imported: true },
  ]});
  expect(enc.material).toEqual([]);
  expect(enc.inquirySource).toBe("question-led");
  expect(gs.buildPrompt(enc).fullPrompt).not.toContain("GroupSecret");
});

test("HOLD-3: retracted answer invalidates derived synthesis in prompt and receipt", () => {
  const enc = gs.createEncounter({ material: [] });
  gs.start(enc);
  expect(reply(enc, "What matters?").ok).toBe(true);
  const a = gs.answer(enc, "RETRACTED SECRET");
  gs.answer(enc, "Second.");
  gs.answer(enc, "Third.");
  const r = reply(enc, "SYNTHESIS (tentative, inferred): RETRACTED SECRET shapes this.\n\nNext?");
  expect(r.ok).toBe(true);
  gs.resolveSynthesis(enc, r.synthesis.id, "accept");
  expect(gs.buildReceipt(enc).syntheses.length).toBe(1);
  expect(gs.retract(enc, a.turn.id).ok).toBe(true);
  expect(r.synthesis.state).toBe("invalidated");
  expect(gs.buildPrompt(enc).fullPrompt).not.toContain("RETRACTED SECRET");
  expect(JSON.stringify(gs.buildReceipt(enc))).not.toContain("RETRACTED SECRET");
});

test("HOLD-4: failed map-led switch is atomic; pending reply stays bound", () => {
  const enc = gs.createEncounter({ material: material() });
  gs.start(enc);
  const begun = gs.beginRequest(enc);
  const rev = enc.revision, before = enc.material.map((m) => m.label);
  const r = gs.switchInquirySource(enc, "map-led", []);
  expect(r.ok).toBe(false);
  expect(enc.material.map((m) => m.label)).toEqual(before);
  expect(enc.revision).toBe(rev);
  expect(gs.isRequestCurrent(enc, begun.request)).toBe(true);
  const accepted = gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text: "Still valid?",
  });
  expect(accepted.ok).toBe(true);
});
