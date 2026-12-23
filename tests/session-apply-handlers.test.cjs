"use strict";
/* Session.prototype.apply handler map (2026-12-22): per-kind
   behavior after extracting the 44-case switch into
   applyHandlers in 10h38-sentinel-session.js. Loaded the way
   tests/sentinel-carve-wire-session-seam.test.cjs loads it:
   require the module, create(deps) with stub deps. */
const test = require("node:test");
const assert = require("node:assert/strict");

const cloneJson = (v) => JSON.parse(JSON.stringify(v));

function harness(role) {
  const calls = [];
  const rec = (name) => (...args) => { calls.push([name, ...args]); };
  const state = { breakout: false };
  const deps = {
    ui: { session: null },
    randId: (p) => p + "-1",
    cloneJson,
    defaultShareConsent: () => ({ audience: "private",
      scope: "agenda", veiled: false, seq: 0 }),
    normalizeShareConsent: (raw) => Object.assign(
      { audience: "private", scope: "agenda", veiled: false, seq: 0 },
      raw || {}),
    normalizeAgenda: (a) => a,
    agendaQuestions: () => [],
    agendaStepForTopic: (agenda, id, fallback) =>
      fallback == null ? 0 : fallback,
    registerProposedTopic: rec("registerProposedTopic"),
    breakoutActive: () => state.breakout,
    ownBreakoutGroup: () => null,
    breakoutGroupFor: () => null,
    breakoutWithoutMember: () => null,
    isCohost: () => false,
    isBreakoutFacilitator: () => false,
    status: rec("status"),
    renderLive: rec("renderLive"),
    pushCaption: rec("pushCaption"),
    clearAgendaPreview: rec("clearAgendaPreview"),
    applyPauseRequest: rec("applyPauseRequest"),
    applyFlowAsFacilitator: rec("applyFlowAsFacilitator"),
    applyFlowConfirm: rec("applyFlowConfirm"),
    applyCarrybackAsHost: rec("applyCarrybackAsHost"),
    applyDecisionAsHost: rec("applyDecisionAsHost"),
    applyGhostProposalAsParticipant: rec("ghostProposal"),
    forwardGhostStateToMcp: rec("forwardGhostStateToMcp"),
    forwardNudgeToMcp: rec("forwardNudgeToMcp"),
    normalizeNudge: (m) => m,
    convRecord: () => {},
    claimAuthority: () => "none",
    loadProfileDevices: () => [],
    loadPreregisteredForRoom: () => [],
    loadPreregistered: () => [],
    savePreregistered: () => {},
    matchPreregistration: () => ({ status: "none",
      entry: null, warning: "" }),
    clearSharedMember: (m) => { m.ratings = {}; m.done = {};
      m.profile = null; },
    voiceConsentVeilRevoke: rec("voiceConsentVeilRevoke"),
    voiceConsentOwnVeilRevoke: rec("voiceConsentOwnVeilRevoke"),
    hostClearLoadedClientProfile: rec("hostClearLoaded"),
    admissionGate: () => ({ allowed: true, manual: false,
      guest: false }),
    capTokenForKey: () => Promise.resolve(null),
    postDoorState: () => Promise.resolve(),
    postAdmittedRoomState: () => Promise.resolve(),
    voiceAfterAdmission: () => Promise.resolve(),
    syncRoomCapInfo: () => ({ cap: 0, tier: "x", count: 0,
      full: false, over: false }),
    cohostPreselectIds: () => [],
    hostAssignmentOf: (s) => s.hostAssignment ||
      { hostSeatId: s.me, cohostSeatIds: [], seq: 0 },
    applyHostAssignment: rec("applyHostAssignment"),
    exchangeProfileSync: rec("exchangeProfileSync"),
    normalizeVoiceDescriptor: (v) => v || null,
    leaveVoiceRoom: rec("leaveVoiceRoom"),
    validateVisual: (raw) => raw,
    validateReasonHighlights: (raw) => raw,
    reasonHighlightKey: (r) => r.id,
    roomSkin: () => "skin",
    wanderingAllowed: () => true,
    noteLiveFocus: () => {},
    ensureForeignTopic: () => {},
    normalizeFloorState: (raw) => raw,
    handleFloorIntent: rec("handleFloorIntent"),
    handleHostDeparture: rec("handleHostDeparture"),
    acceptProfileSync: rec("acceptProfileSync"),
    applyPackUpdate: rec("applyPackUpdate"),
    seal: () => Promise.resolve({ iv: "", ct: "" }),
    relay: () => Promise.resolve({ ok: true }),
    orderedMemberIds: (s) => Object.keys(s.members),
    ratingSurface: () => null,
    packMember: () => null
  };
  const api = require("../app/js/modules/10h38-sentinel-session.js")
    .create(deps);
  const s = new api.Session(role);
  s.code = "ABCD";
  const named = (name) => calls.filter((c) => c[0] === name);
  const admit = (id, extra) => {
    const m = s.member(id);
    m.admitted = true;
    Object.assign(m, extra || {});
    return m;
  };
  return { s, calls, named, state, admit };
}

test("authorization: client rejects hostControl from non-host", () => {
  const { s } = harness("client");
  s.hostId = "host-1";
  for (const kind of ["door", "info", "admit", "reject", "roster",
      "step", "focus", "reasons", "visual"]) {
    s.apply({ kind, from: "mallory" },
      { who: s.me, step: 3, focus: { topicId: "t9", seq: 9 },
        hostName: "Mallory", members: [{ id: "mallory",
          admitted: true }],
        reasonHighlights: { topicId: "t9", reasons: [] },
        visual: { kind: "card" } });
  }
  assert.equal(s.doorState, undefined);
  assert.equal(s.info, null);
  assert.equal(s.admitted, undefined);
  assert.deepEqual(s.members, {});
  assert.equal(s.step, -1);
  assert.equal(s.focus, null);
  assert.deepEqual(s.reasonHighlights, {});
  assert.equal(s.visual, null);
  /* Same kinds from the host identity are accepted. */
  s.apply({ kind: "door", from: "host-1" },
    { hostName: "Host", skin: "skin", approval: true });
  assert.equal(s.info.hostName, "Host");
  assert.equal(s.doorState.hostName, "Host");
});

test("authorization: host rejects hostControl not from itself", () => {
  const { s } = harness("host");
  s.questions = [{ id: "t1" }, { id: "t2" }];
  s.apply({ kind: "step", from: "guest-9" }, { step: 1 });
  s.apply({ kind: "info", from: "guest-9" }, { hostName: "Fake" });
  assert.equal(s.step, -1);
  assert.equal(s.info, null);
  s.apply({ kind: "step", from: s.me }, { step: 1 });
  assert.equal(s.step, 1);
  assert.equal(s.focus.topicId, "t2");
});

test("door/info: held at the door until admitted", () => {
  const { s } = harness("client");
  s.hostId = "host-1";
  s.member(s.me)._joinedOnce = true;
  const info = { hostName: "Host", hostPub: "pub", skin: "skin",
    approval: true, distribution: "host", sharing: "x",
    roomCap: { cap: 4 }, agenda: { id: "ag" },
    questions: [{ id: "t1" }],
    focus: { topicId: "t1", seq: 1 } };
  s.apply({ kind: "info", from: "host-1" }, info);
  /* Only door-safe fields land; agenda/questions/focus held. */
  assert.equal(s.info.hostName, "Host");
  assert.equal(s.info.agenda, undefined);
  assert.equal(s.agenda, null);
  assert.deepEqual(s.questions, []);
  assert.equal(s.focus, null);
  s.admitted = true;
  s.apply({ kind: "info", from: "host-1" }, info);
  assert.deepEqual(s.agenda, { id: "ag" });
  assert.deepEqual(s.questions, [{ id: "t1" }]);
  assert.equal(s.focus.topicId, "t1");
});

test("join: identity switch on admitted seat is rejected whole", () => {
  const { s, admit } = harness("host");
  const m = admit("guest-9", { name: "Ann",
    profileUuid: "uuid-a", deviceFp: "fp-a", _joinedOnce: true });
  s.apply({ kind: "join", from: "guest-9" },
    { name: "Mallory", profileUuid: "uuid-b", _deviceFp: "fp-a" });
  assert.equal(m.name, "Ann");
  assert.equal(m.profileUuid, "uuid-a");
  /* Device fingerprint mismatch alone also rejects. */
  s.apply({ kind: "join", from: "guest-9" },
    { name: "Mallory", profileUuid: "uuid-a", _deviceFp: "fp-b" });
  assert.equal(m.name, "Ann");
  assert.equal(m.deviceFp, "fp-a");
  /* Same identity rejoins: name refreshes, seat stays admitted. */
  s.apply({ kind: "join", from: "guest-9" },
    { name: "Ann B", profileUuid: "uuid-a", _deviceFp: "fp-a" });
  assert.equal(m.name, "Ann B");
  assert.equal(m.admitted, true);
  assert.equal(m.profileUuid, "uuid-a");
});

test("pause/flow/carryback/decision: admitted + addressed only", () => {
  const { s, named, state, admit } = harness("host");
  admit("guest-9");
  s.apply({ kind: "pause_request", from: "guest-9" },
    { action: "pause" });
  s.apply({ kind: "pause_request", from: "stranger" },
    { action: "pause" });
  assert.equal(named("applyPauseRequest").length, 1);
  assert.deepEqual(named("applyPauseRequest")[0].slice(1),
    ["pause", "guest-9"]);
  s.apply({ kind: "pause_state", from: "guest-9" },
    { paused: true, at: 5 });
  assert.deepEqual(s.pauseState, { paused: true, at: 5 });
  s.apply({ kind: "flow", from: "guest-9", to: s.me },
    { text: "q" });
  s.apply({ kind: "flow", from: "guest-9", to: "someone-else" },
    { text: "q" });
  assert.equal(named("applyFlowAsFacilitator").length, 1);
  s.apply({ kind: "carryback", from: "guest-9", to: s.me },
    { themes: [] });
  s.apply({ kind: "decision", from: "guest-9", to: s.me },
    { choice: "x" });
  assert.equal(named("applyCarrybackAsHost").length, 1);
  assert.equal(named("applyDecisionAsHost").length, 1);
  /* During breakout the room host takes neither. */
  state.breakout = true;
  s.apply({ kind: "carryback", from: "guest-9", to: s.me }, {});
  s.apply({ kind: "decision", from: "guest-9", to: s.me }, {});
  assert.equal(named("applyCarrybackAsHost").length, 1);
  assert.equal(named("applyDecisionAsHost").length, 1);
});

test("step/focus/reasons/visual from host move the client", () => {
  const { s } = harness("client");
  s.hostId = "host-1";
  s.admitted = true;
  s.apply({ kind: "step", from: "host-1" },
    { step: 0, questions: [{ id: "t1" }, { id: "t2" }] });
  assert.equal(s.step, 0);
  assert.equal(s.focus.topicId, "t1");
  s.apply({ kind: "focus", from: "host-1" },
    { focus: { topicId: "t2", seq: 5 } });
  assert.equal(s.focus.topicId, "t2");
  assert.equal(s.step, 1);
  s.apply({ kind: "reasons", from: "host-1" },
    { reasonHighlights: { topicId: "t2", seq: 1,
      reasons: [{ id: "r1" }] } });
  assert.equal(s.reasonHighlights.t2.reasons[0].id, "r1");
  s.apply({ kind: "visual", from: "host-1" },
    { visual: { kind: "card", text: "hi" } });
  assert.equal(s.visual.kind, "card");
  s.apply({ kind: "visual", from: "host-1" },
    { visual: { kind: "clear" } });
  assert.equal(s.visual, null);
});

test("share: consent applies, stale replay rejected", () => {
  const { s, admit } = harness("host");
  const m = admit("guest-9");
  s.apply({ kind: "share", from: "guest-9" },
    { share: { audience: "group", scope: "agenda",
      veiled: false, seq: 2 } });
  assert.equal(m.share.audience, "group");
  assert.equal(m.share.seq, 2);
  /* Older sequence (a replayed revoke) does not land. */
  s.apply({ kind: "share", from: "guest-9" },
    { share: { audience: "private", scope: "agenda",
      veiled: false, seq: 1 } });
  assert.equal(m.share.audience, "group");
  /* Unadmitted sender is dropped entirely. */
  s.apply({ kind: "share", from: "stranger" },
    { share: { audience: "group", seq: 9 } });
  assert.equal(s.members.stranger.share.audience, "private");
});

test("ghost: proposal only from host, state only to host", () => {
  const { s, named } = harness("client");
  s.hostId = "host-1";
  s.admitted = true;
  s.apply({ kind: "ghost", from: "guest-9" },
    { action: "ghost-proposal", proposal: { topicId: "t1" } });
  assert.equal(named("ghostProposal").length, 0);
  s.apply({ kind: "ghost", from: "host-1" },
    { action: "ghost-proposal", proposal: { topicId: "t1" } });
  assert.equal(named("ghostProposal").length, 1);

  const h = harness("host");
  h.admit("guest-9");
  h.s.apply({ kind: "ghost", from: "guest-9" },
    { action: "ghost-state", clientId: "c1", state: "confirmed" });
  h.s.apply({ kind: "ghost", from: "guest-9" },
    { action: "ghost-state", clientId: "c1", state: "bogus" });
  h.s.apply({ kind: "ghost", from: "stranger" },
    { action: "ghost-state", clientId: "c2", state: "dismissed" });
  assert.deepEqual(h.named("forwardGhostStateToMcp")
    .map((c) => c.slice(1)), [["c1", "confirmed"]]);
});

test("admit/reject/roster on the client", () => {
  const { s } = harness("client");
  s.hostId = "host-1";
  s.apply({ kind: "admit", from: "host-1" }, { who: s.me });
  assert.equal(s.admitted, true);
  assert.equal(s.members[s.me].admitted, true);
  s.apply({ kind: "roster", from: "host-1" },
    { completeRoster: true, members: [
      { id: s.me, name: "Me", admitted: true },
      { id: "guest-9", name: "Ann", admitted: true }] });
  assert.equal(s.members["guest-9"].name, "Ann");
  /* Complete roster prunes admitted seats no longer listed. */
  s.apply({ kind: "roster", from: "host-1" },
    { completeRoster: true, members: [
      { id: s.me, name: "Me", admitted: true }] });
  assert.equal(s.members["guest-9"], undefined);
  s.apply({ kind: "reject", from: "host-1" }, { who: s.me });
  assert.equal(s.rejected, true);
  assert.equal(s.members[s.me], undefined);
});

test("room-message/whisper: admitted only, deduped, addressed", () => {
  const { s, named, admit } = harness("client");
  s.hostId = "host-1";
  s.admitted = true;
  admit("guest-9", { name: "Ann" });
  s.apply({ kind: "room-message", from: "guest-9" },
    { text: "hello", clientId: "m1" });
  s.apply({ kind: "room-message", from: "guest-9" },
    { text: "hello again", clientId: "m1" });
  s.apply({ kind: "room-message", from: "stranger" },
    { text: "spam", clientId: "m2" });
  assert.equal(s.roomMessages.length, 1);
  assert.equal(s.roomMessages[0].name, "Ann");
  assert.equal(typeof s.roomMessages[0].at, "number",
    "received room line stamped on arrival if sender omitted at");
  assert.equal(named("pushCaption").length, 1);
  s.apply({ kind: "whisper", from: "guest-9", to: s.me },
    { text: "psst", clientId: "w1" });
  s.apply({ kind: "whisper", from: "guest-9", to: "other" },
    { text: "psst", clientId: "w2" });
  s.apply({ kind: "whisper", from: "stranger", to: s.me },
    { text: "psst", clientId: "w3" });
  assert.equal(s.whispers.length, 1);
  assert.equal(s.whispers[0].name, "Ann");
});

test("nudge/floor/profile-sync dispatch", () => {
  const { s, named, admit } = harness("client");
  s.hostId = "host-1";
  s.admitted = true;
  admit("guest-9");
  s.apply({ kind: "nudge", from: "guest-9" },
    { choice: "stay" });
  assert.equal(s.nudges["guest-9"].choice, "stay");
  s.apply({ kind: "nudge", from: "stranger" },
    { choice: "stay" });
  assert.equal(s.nudges.stranger, undefined);
  s.apply({ kind: "nudge", from: "guest-9" },
    { choice: "clear" });
  assert.equal(s.nudges["guest-9"], undefined);
  s.apply({ kind: "floor", from: "host-1" },
    { floor: { holder: null, queue: [], seq: 3 } });
  assert.equal(s.floor.seq, 3);
  s.apply({ kind: "profile-sync", from: "guest-9" },
    { packUpdate: true });
  s.apply({ kind: "profile-sync", from: "guest-9" }, {});
  assert.equal(named("applyPackUpdate").length, 1);
  assert.equal(named("acceptProfileSync").length, 1);
});

test("bye: member removed; host departure handed off", () => {
  const { s, named, admit } = harness("client");
  s.hostId = "host-1";
  admit("guest-9");
  s.nudges["guest-9"] = { choice: "stay" };
  s.apply({ kind: "bye", from: "guest-9" }, {});
  assert.equal(s.members["guest-9"], undefined);
  assert.equal(s.nudges["guest-9"], undefined);
  assert.equal(named("handleHostDeparture").length, 0);
  admit("host-1");
  s.apply({ kind: "bye", from: "host-1" },
    { successorId: "guest-9" });
  assert.deepEqual(named("handleHostDeparture")
    .map((c) => [c[2], c[3]]), [["host-1", "guest-9"]]);
});

test("unknown and non-string kinds are no-ops", () => {
  const { s } = harness("client");
  s.hostId = "host-1";
  for (const kind of ["constructor", "__proto__", "toString",
      "hasOwnProperty", "nope", ["door"], 42, undefined, null]) {
    s.apply({ kind, from: "host-1" }, { hostName: "X" });
  }
  assert.equal(s.info, null);
  assert.deepEqual(s.members, {});
  /* Non-object msg is normalized, not thrown on. */
  s.apply({ kind: "pause_state", from: "host-1" }, null);
  assert.equal(s.pauseState.paused, false);
});
