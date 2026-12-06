// Guided Socratic stage 1 — engine acceptance criteria (node-level, no page).
// Run: npx playwright test tests/130-guided-socratic-engine.spec.js
const { test, expect } = require("@playwright/test");
const gs = require("../../app/js/modules/10f-guided-socratic.js");
const fs = require("fs"), path = require("path"), vm = require("vm");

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

test("REPAIR-1: request bound to participant, authorized snapshot, provider/model, visibility", () => {
  const enc = gs.createEncounter({ participantId: "A", material: material() });
  gs.start(enc);
  const binding = {
    participantId: "A",
    authorizedDigest: gs.snapshotDigest(enc.material),
    provider: "gemini", model: "m1", visible: "v1",
  };
  const begun = gs.beginRequest(enc, binding);
  expect(gs.isRequestCurrent(enc, begun.request, binding)).toBe(true);
  // Veil now excludes the previously authorized topic: live snapshot differs.
  const veiled = gs.authorizedSnapshot([], "A").digest;
  expect(gs.isRequestCurrent(enc, begun.request, { ...binding, authorizedDigest: veiled })).toBe(false);
  expect(gs.isRequestCurrent(enc, begun.request, { ...binding, participantId: "B" })).toBe(false);
  expect(gs.isRequestCurrent(enc, begun.request, { ...binding, provider: "other" })).toBe(false);
  expect(gs.isRequestCurrent(enc, begun.request, { ...binding, model: "m2" })).toBe(false);
  expect(gs.isRequestCurrent(enc, begun.request, { ...binding, visible: "v2" })).toBe(false);
  // Reply arriving after the scope moved is discarded and consumed.
  const stale = gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text: "Late?",
  }, { ...binding, authorizedDigest: veiled });
  expect(stale.ok).toBe(false);
  expect(stale.reason).toBe("stale-live-binding");
  expect(enc.pendingRequest).toBeNull();
  expect(gs.beginRequest(enc, { ...binding, participantId: "B" })).toBeNull();
});

test("REPAIR-2: pair/sample/imported-source/other-owner material denied", () => {
  const enc = gs.createEncounter({ participantId: "A", material: [
    { topicId: "p1", label: "PairSecret", materialClass: "own-rating", authorized: true, pairOp: "straight" },
    { topicId: "p2", label: "SampleSecret", materialClass: "own-rating", authorized: true, kind: "sample" },
    { topicId: "p3", label: "PseudoSecret", materialClass: "own-rating", authorized: true, isPseudoProfile: true },
    { topicId: "p4", label: "ImportedSourceSecret", materialClass: "own-rating", authorized: true, source: "test:kinktest" },
    { topicId: "p5", label: "OtherOwnerSecret", materialClass: "own-rating", authorized: true, ownerId: "B" },
    { topicId: "p6", label: "Mine", materialClass: "own-rating", authorized: true, ownerId: "A", source: "manual" },
  ]});
  expect(enc.material.map((m) => m.label)).toEqual(["Mine"]);
  expect(gs.buildPrompt(enc).fullPrompt).not.toContain("PairSecret");
});

test("REPAIR-3: paraphrased dependent question removed on retract; review gate", () => {
  const enc = gs.createEncounter({ material: [] });
  gs.start(enc);
  expect(reply(enc, "What matters?").ok).toBe(true);
  const a = gs.answer(enc, "I recently moved to a cabin in the forest.");
  expect(reply(enc, "Does your woodland dwelling feel isolated?").ok).toBe(true);
  expect(gs.retract(enc, a.turn.id).ok).toBe(true);
  const prompt = gs.buildPrompt(enc).fullPrompt;
  expect(prompt).not.toContain("woodland dwelling");
  expect(prompt).not.toContain("cabin");
  expect(enc.reviewRequired).toBe(true);
  expect(gs.beginRequest(enc)).toBeNull();
  expect(gs.acknowledgeReview(enc).ok).toBe(true);
  expect(reply(enc, "What else matters?").ok).toBe(true);
});

test("REPAIR-4: provider failure clears only its request; retry possible", () => {
  const enc = gs.createEncounter({ material: material() });
  gs.start(enc);
  const begun = gs.beginRequest(enc);
  expect(gs.failRequest(enc, "req-other").ok).toBe(false);
  expect(enc.pendingRequest.id).toBe(begun.request.id);
  expect(gs.failRequest(enc, begun.request.id).ok).toBe(true);
  expect(reply(enc, "Retry question?").ok).toBe(true);
});

// ---- Mocked UI: live scope changes during key resolution / provider wait ----
function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
async function flush() { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); }

function loadUi(state, core, metaFn) {
  const els = {};
  class El {
    constructor(tag) {
      this.tagName = tag; this.children = []; this.listeners = {};
      this.style = {}; this.value = ""; this.textContent = ""; this.checked = false;
      this.isConnected = true;
    }
    set innerHTML(v) { this._html = v; }
    get innerHTML() { return this._html || ""; }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    click() { (this.listeners.click || []).forEach((fn) => fn()); }
    appendChild(child) { this.children.push(child); if (child.id) els[child.id] = child; return child; }
  }
  ["gsStart", "gsPass", "gsDecline", "gsRetract", "gsYield", "gsResume", "gsClose",
   "gsAnswerBtn", "gsQuestioner", "gsAnswer", "gsTranscript", "gsSynthesis", "gsStatus",
   "scribeAiProvider", "scribeGeminiModel"].forEach((id) => { els[id] = new El("div"); els[id].id = id; });
  els.scribeGeminiModel.value = "m1";
  els.scribeChoiceDialog = new El("section"); els.scribeChoiceDialog.hidden = false;
  const radios = [
    Object.assign(new El("input"), { value: "map-led", checked: true }),
    Object.assign(new El("input"), { value: "question-led", checked: false }),
  ];
  const host = new El("div");
  global.window = {
    SexcapadesEngine: { State: state },
    __sxMeta: metaFn || ((id) => ({ label: state.labels[id] || id })),
    __sxTopicPassesVeil: (topicId) => state.passes[topicId] !== false,
    __sxAiByokCore: core,
    __sxInit: (fn) => fn(),
    prompt: () => null,
  };
  global.document = {
    readyState: "complete",
    querySelector: () => host,
    getElementById: (id) => els[id] || null,
    createElement: (tag) => {
      const el = new El(tag);
      el.querySelectorAll = () => radios;
      el.querySelector = (sel) => {
        if (sel.includes(":checked")) return radios.find((r) => r.checked) || null;
        const m = sel.match(/value="([^"]+)"/);
        return m ? radios.find((r) => r.value === m[1]) || null : null;
      };
      return el;
    },
    addEventListener: () => {},
  };
  const modulePath = require.resolve("../../app/js/modules/10f-guided-socratic.js");
  delete require.cache[modulePath];
  require(modulePath);
  return { els, radios };
}
function mockCore() {
  const core = { keys: [], streams: [], calls: [], provider: "gemini" };
  core.getActiveProvider = () => core.provider;
  core.resolveApiKey = () => { const d = deferred(); core.keys.push(d); return d.promise; };
  core.streamTextGeneration = (params) => {
    core.calls.push(params);
    const d = deferred(); core.streams.push(d); return d.promise;
  };
  return core;
}
function mockState() {
  return {
    active: "A", labels: { tSecret: "SecretTopic", tCalm: "CalmTopic" },
    ratings: { A: { tSecret: 90 }, B: { tCalm: 10 }, P: { tSecret: 90 } },
    comparisons: {}, veil: {}, passes: {}, raw: { sources: {}, importedChildren: {}, sampleFlags: {} },
    getActiveProfileId() { return this.active; },
    getRatings(id) { return this.ratings[id] || {}; },
    getComparisons(id) { return this.comparisons[id] || null; },
    getVeilEnabled(id) { return !!this.veil[id]; },
  };
}

test("REPAIR-UI-1: Veil exclusion during key resolution sends nothing; Resume retries clean", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els } = loadUi(state, core);
    els.gsStart.click();
    state.veil.A = true; state.passes.tSecret = false; // Veil excludes SecretTopic mid-key
    core.keys[0].resolve("key");
    await flush();
    expect(core.calls.length).toBe(0);
    expect(els.gsStatus.textContent).toContain("Authorized scope changed");
    els.gsResume.click();
    core.keys[1].resolve("key");
    await flush();
    expect(core.calls.length).toBe(1);
    expect(core.calls[0].fullPrompt).not.toContain("SecretTopic");
    core.streams[0].resolve({ totalText: "What matters?" });
    await flush();
    expect(els.gsTranscript.textContent).toContain("What matters?");
  } finally { delete global.window; delete global.document; }
});

test("REPAIR-UI-2: profile A to B during key resolution sends nothing", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els } = loadUi(state, core);
    els.gsStart.click();
    state.active = "B";
    core.keys[0].resolve("key");
    await flush();
    expect(core.calls.length).toBe(0);
    expect(els.gsStatus.textContent).toContain("Active profile changed");
  } finally { delete global.window; delete global.document; }
});

test("REPAIR-UI-3: derived pair profile material never sends", async () => {
  const state = mockState(), core = mockCore();
  state.active = "P";
  state.comparisons.P = { pairOp: "straight" };
  try {
    const { els } = loadUi(state, core);
    els.gsStart.click();
    core.keys[0].resolve("key");
    await flush();
    expect(core.calls.length).toBe(1);
    expect(core.calls[0].fullPrompt).not.toContain("SecretTopic");
    core.streams[0].resolve({ totalText: "What matters?" });
    await flush();
  } finally { delete global.window; delete global.document; }
});

test("REPAIR-UI-4: paraphrased dependent question pruned; next prompt clean", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els, radios } = loadUi(state, core);
    radios[0].checked = false; radios[1].checked = true;
    els.gsStart.click();
    core.keys[0].resolve("key"); await flush();
    core.streams[0].resolve({ totalText: "What matters?" }); await flush();
    els.gsAnswer.value = "I recently moved to a cabin in the forest.";
    els.gsAnswerBtn.click();
    core.keys[1].resolve("key"); await flush();
    core.streams[1].resolve({ totalText: "Does your woodland dwelling feel isolated?" }); await flush();
    expect(els.gsTranscript.textContent).toContain("woodland dwelling");
    els.gsRetract.click();
    expect(els.gsTranscript.textContent).not.toContain("woodland dwelling");
    expect(els.gsTranscript.textContent).not.toContain("cabin");
    els.gsResume.click();
    core.keys[2].resolve("key"); await flush();
    expect(core.calls.length).toBe(3);
    expect(core.calls[2].fullPrompt).not.toContain("woodland dwelling");
    expect(core.calls[2].fullPrompt).not.toContain("cabin");
    core.streams[2].resolve({ totalText: "What else?" }); await flush();
  } finally { delete global.window; delete global.document; }
});

test("REPAIR-UI-5: overlapping controllers and provider-failure retry", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els, radios } = loadUi(state, core);
    radios[0].checked = false; radios[1].checked = true;
    els.gsStart.click();
    core.keys[0].resolve("key"); await flush();
    expect(core.calls.length).toBe(1); // stream 0 in flight
    els.gsAnswer.value = "An answer.";
    els.gsAnswerBtn.click(); // aborts stream 0's controller, begins request 2
    expect(core.calls[0].signal.aborted).toBe(true);
    core.keys[1].resolve("key"); await flush();
    expect(core.calls.length).toBe(2);
    expect(core.calls[1].signal.aborted).toBe(false);
    core.streams[1].resolve({ totalText: "Fresh question?" }); await flush();
    expect(els.gsTranscript.textContent).toContain("Fresh question?");
    core.streams[0].reject(new Error("aborted")); await flush(); // stale finally
    expect(els.gsTranscript.textContent).toContain("Fresh question?");
    expect(els.gsStatus.textContent).not.toContain("Generation failed");
    // Provider failure: pending cleared, Resume retries.
    els.gsAnswer.value = "More.";
    els.gsAnswerBtn.click();
    core.keys[2].resolve("key"); await flush();
    core.streams[2].reject(new Error("boom")); await flush();
    expect(els.gsStatus.textContent).toContain("Resume to retry");
    els.gsResume.click();
    core.keys[3].resolve("key"); await flush();
    expect(core.calls.length).toBe(4);
    core.streams[3].resolve({ totalText: "Recovered?" }); await flush();
    expect(els.gsTranscript.textContent).toContain("Recovered?");
  } finally { delete global.window; delete global.document; }
});

// ---- Retest 2: snapshot-dependency invalidation on scope withdrawal ----
function twoTopicMaterial() {
  return [
    { topicId: "tSecret", label: "SECRET_CANARY", value: 90, materialClass: "own-rating", authorized: true },
    { topicId: "tPublic", label: "Public topic", value: 10, materialClass: "own-rating", authorized: true },
  ];
}

test("RETEST2-1: partial withdrawal prunes paraphrased question, accepted synthesis, transitive question", () => {
  const enc = gs.createEncounter({ material: twoTopicMaterial() });
  gs.start(enc);
  // Paraphrase: never names the withdrawn label.
  expect(reply(enc, "What does that guarded part of you protect?").ok).toBe(true);
  gs.answer(enc, "First expressed answer.");
  gs.answer(enc, "Second expressed answer.");
  gs.answer(enc, "Third expressed answer.");
  const r = reply(enc,
    "SYNTHESIS (tentative, inferred): the guarded part shapes the rest.\n\nWhat follows from that?");
  expect(r.ok).toBe(true);
  gs.resolveSynthesis(enc, r.synthesis.id, "accept");
  expect(gs.buildReceipt(enc).syntheses.length).toBe(1);
  const transitive = reply(enc, "And how does that shape your days?");
  expect(transitive.ok).toBe(true);
  // Simulate a derived item whose only link to the withdrawn scope is
  // through prior derived dialogue: transitive invalidation must catch it.
  transitive.turn.dependsOnMaterialKeys = [];
  const switched = gs.switchInquirySource(enc, "map-led", [twoTopicMaterial()[1]]);
  expect(switched.ok).toBe(true);
  expect(switched.dependentRemoved).toBeGreaterThanOrEqual(3);
  const prompt = gs.buildPrompt(enc).fullPrompt;
  expect(prompt).toContain("Public topic");
  expect(prompt).not.toContain("SECRET_CANARY");
  expect(prompt).not.toContain("guarded part");
  expect(prompt).not.toContain("shape your days");
  // Participant-expressed turns are preserved.
  expect(prompt).toContain("First expressed answer.");
  expect(r.synthesis.state).toBe("invalidated");
  expect(JSON.stringify(gs.buildReceipt(enc))).not.toContain("guarded part");
  // Pruned transcript requires review before the next request.
  expect(enc.reviewRequired).toBe(true);
  expect(gs.beginRequest(enc)).toBeNull();
  expect(gs.acknowledgeReview(enc).ok).toBe(true);
  expect(reply(enc, "What about the public side?").ok).toBe(true);
  expect(gs.buildPrompt(enc).fullPrompt).not.toContain("SECRET_CANARY");
});

test("RETEST2-2: complete withdrawal and manual source switch prune derived dialogue", () => {
  const enc = gs.createEncounter({ material: twoTopicMaterial() });
  gs.start(enc);
  expect(reply(enc, "What does SECRET_CANARY mean to you?").ok).toBe(true);
  gs.answer(enc, "I prefer not to elaborate.");
  // Manual switch to question-led, no material argument: retained
  // material must not keep the derived question alive.
  const switched = gs.switchInquirySource(enc, "question-led");
  expect(switched.ok).toBe(true);
  expect(enc.material).toEqual([]);
  const prompt = gs.buildPrompt(enc).fullPrompt;
  expect(prompt).toContain("No map material is authorized");
  expect(prompt).not.toContain("SECRET_CANARY");
  expect(prompt).toContain("I prefer not to elaborate.");
  expect(gs.acknowledgeReview(enc).ok).toBe(true);
  expect(reply(enc, "What matters in your own words?").ok).toBe(true);
});

test("RETEST2-3: withdrawal during pending reply stales it and prunes prior question", () => {
  const enc = gs.createEncounter({ material: twoTopicMaterial() });
  gs.start(enc);
  expect(reply(enc, "What does SECRET_CANARY mean to you?").ok).toBe(true);
  gs.answer(enc, "An answer.");
  const begun = gs.beginRequest(enc);
  expect(begun).not.toBeNull();
  expect(gs.switchInquirySource(enc, "map-led", [twoTopicMaterial()[1]]).ok).toBe(true);
  const stale = gs.acceptProviderReply(enc, {
    requestId: begun.request.id, revision: begun.request.revision,
    digest: begun.request.digest, text: "More about SECRET_CANARY?",
  });
  expect(stale.ok).toBe(false);
  const prompt = gs.buildPrompt(enc).fullPrompt;
  expect(prompt).not.toContain("SECRET_CANARY");
  expect(prompt).toContain("An answer.");
});

test("RETEST2-UI-1: post-question withdrawal prevents retransmission on Resume", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els } = loadUi(state, core);
    els.gsStart.click(); core.keys[0].resolve("key"); await flush();
    core.streams[0].resolve({ totalText: "What does SecretTopic mean to you?" }); await flush();
    expect(els.gsTranscript.textContent).toContain("SecretTopic");
    state.veil.A = true; state.passes.tSecret = false;
    els.gsAnswer.value = "I prefer not to elaborate."; els.gsAnswerBtn.click();
    expect(els.gsStatus.textContent).toContain("Authorized scope changed");
    expect(els.gsTranscript.textContent).not.toContain("SecretTopic");
    els.gsResume.click(); core.keys[1].resolve("key"); await flush();
    expect(core.calls.length).toBe(2);
    expect(core.calls[1].fullPrompt).not.toContain("SecretTopic");
    core.streams[1].resolve({ totalText: "What matters?" }); await flush();
  } finally { delete global.window; delete global.document; }
});

test("RETEST2-UI-2: manual source switch prunes derived question from next prompt", async () => {
  const state = mockState(), core = mockCore();
  try {
    const { els, radios } = loadUi(state, core);
    els.gsStart.click(); core.keys[0].resolve("key"); await flush();
    core.streams[0].resolve({ totalText: "What does SecretTopic mean to you?" }); await flush();
    expect(els.gsTranscript.textContent).toContain("SecretTopic");
    radios[0].checked = false; radios[1].checked = true;
    (radios[1].listeners.change || []).forEach((fn) => fn());
    expect(els.gsTranscript.textContent).not.toContain("SecretTopic");
    core.keys[1].resolve("key"); await flush();
    expect(core.calls.length).toBe(2);
    expect(core.calls[1].fullPrompt).not.toContain("SecretTopic");
    core.streams[1].resolve({ totalText: "What matters?" }); await flush();
  } finally { delete global.window; delete global.document; }
});


test("RETEST3-UI-1: third-profile colliding import label never enters prompt", async () => {
  const state = mockState(), core = mockCore();
  state.labels.tSecret = "Canonical label";
  state.ratings.A.tForeign = 80;
  state.raw.importedChildren = {
    A: {},
    B: {
      tSecret: { id: "tSecret", label: "FOREIGN_PRIVATE_COLLISION" },
      tForeign: { id: "tForeign", label: "FOREIGN_PRIVATE_COLLISION" },
    },
  };
  const extract = (file, name) => {
    const src = fs.readFileSync(path.join(__dirname, "../../app/js/modules", file), "utf8");
    const start = src.indexOf("function " + name + "(");
    expect(start).toBeGreaterThanOrEqual(0);
    let i = src.indexOf("{", src.indexOf(")", start)), depth = 0, str = null, esc = false;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (str) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === str) str = null; continue; }
      if (ch === '"' || ch === "'" || ch === "`") { str = ch; continue; }
      if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) return src.slice(start, i + 1);
    }
    throw new Error(name);
  };
  const ctx = vm.createContext({
    window: {},
    sxNodeById: (id) => id === "tSecret" ? { id, label: "Canonical label" } : null,
    sxNodeRegistry: {
      tSecret: { id: "tSecret", label: "FOREIGN_PRIVATE_COLLISION" },
      tForeign: { id: "tForeign", label: "FOREIGN_PRIVATE_COLLISION" },
    },
    at: state.raw.importedChildren,
  });
  vm.runInContext(
    extract("02o1-node-engine.js", "sxResolveNode") + "\n" +
    extract("05b1a-sync-metrics.js", "sxMeta"), ctx);
  expect(ctx.sxResolveNode("tSecret", "A").label).toBe("Canonical label");
  expect(ctx.sxResolveNode("tForeign", "A")).toBeUndefined();
  try {
    const { els } = loadUi(state, core, (id, profiles) => ctx.sxMeta(id, profiles));
    els.gsStart.click(); core.keys[0].resolve("key"); await flush();
    expect(core.calls.length).toBe(1);
    expect(core.calls[0].fullPrompt).toContain("Canonical label");
    expect(core.calls[0].fullPrompt).not.toContain("FOREIGN_PRIVATE_COLLISION");
    core.streams[0].resolve({ totalText: "What matters?" }); await flush();
  } finally { delete global.window; delete global.document; }
});
