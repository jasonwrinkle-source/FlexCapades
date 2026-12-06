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
