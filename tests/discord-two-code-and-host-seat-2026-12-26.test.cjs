"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ownProfileMod = require("../app/js/modules/10h46a-sentinel-own-profile.js");
const liveCoreMod = require("../app/js/modules/10h55-sentinel-live-core.js");
const focusAdvanceMod = require("../app/js/modules/10h49-sentinel-focus-advance.js");
const agendaPlayMod = require("../app/js/modules/10h14-sentinel-agenda-play.js");

function makeMemoryLocalStore(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    get: (k) => (map.has(k) ? map.get(k) : null),
    set: (k, v) => { map.set(k, String(v)); },
    remove: (k) => { map.delete(k); },
    _dump: () => Object.fromEntries(map.entries()),
  };
}

function makeFakeSessionClass() {
  return class Session {
    constructor(role) {
      this.role = role;
      this.me = "seat-0";
      this.hostId = null;
      this.members = {};
      this.posts = [];
      this.focus = null;
      this.focusSeq = 0;
      this.step = -1;
      this.questions = [];
      this.agenda = null;
      this.info = null;
    }
    member(id) {
      if (!this.members[id]) this.members[id] = { id };
      return this.members[id];
    }
    applyFocus(focus) {
      this.focus = focus;
      this.step = typeof focus.stepIndex === "number" ? focus.stepIndex : this.step;
    }
    post(kind, msg) {
      this.posts.push({ from: this.me, kind, msg });
      return Promise.resolve({ ok: true });
    }
    startPolling() {}
    broadcastRoster() { return Promise.resolve(); }
  };
}

// =========================================================================
// Bug #1 (m116 / m117 / m118): MCP two-code lookup for Discord speech + steer
// =========================================================================

test("Bug #1 contract: speak_to_room and director_steer resolve relay_room with room_code fallback", () => {
  const toolsPhp = fs.readFileSync(
    path.join(__dirname, "..", "site-tree/public_html/mcp-server/mcp-room-tools-lib.php"),
    "utf8"
  );
  const syncPhp = fs.readFileSync(
    path.join(__dirname, "..", "site-tree/public_html/mcp-server/lib-rooms-sync.php"),
    "utf8"
  );

  // cap_voice_room_code prefers relay_room (4-char voice room) over 6-char MCP room_code
  assert.match(toolsPhp, /function cap_voice_room_code\(array \$room\): string/);
  assert.match(toolsPhp, /\$relay = trim\(\(string\)\(\$room\['relay_room'\] \?\? ''\)\);/);

  // Both tool_speak_to_room and tool_director_steer use cap_voice_room_code
  const speakStart = toolsPhp.indexOf("function tool_speak_to_room");
  const steerStart = toolsPhp.indexOf("function tool_director_steer");
  const highlightStart = toolsPhp.indexOf("function tool_highlight_reasons");
  const speakBody = toolsPhp.slice(speakStart, steerStart);
  const steerBody = toolsPhp.slice(steerStart, highlightStart);

  assert.match(speakBody, /\$voiceRoom = cap_voice_room_code\(\$room\);/);
  assert.match(speakBody, /cap_discord_speech_queue\(\s*\$voiceRoom,/);
  assert.doesNotMatch(speakBody, /cap_discord_speech_queue\(\s*\(string\)\$room\['room_code'\]/);

  assert.match(steerBody, /\$voiceRoom = cap_voice_room_code\(\$room\);/);
  assert.match(steerBody, /cap_director_steer\(\$voiceRoom,/);
  assert.doesNotMatch(steerBody, /cap_director_steer\(\(string\)\$room\['room_code'\]/);

  // Both lib-rooms-sync.php writers accept optional altRoomCode and match either room or alt
  assert.match(syncPhp, /function cap_director_steer\([\s\S]*?\?string \$altRoomCode = null\): array/);
  assert.match(syncPhp, /function cap_discord_speech_queue\([\s\S]*?\?string \$altRoomCode = null\): array/);
  assert.match(syncPhp, /WHERE \(room = :room OR \(:alt != \\'\\' AND room = :alt\)\)/);
});

// =========================================================================
// Bug #2 (m119): Host seat ID stability across refresh & profile switches
// =========================================================================

test("Bug #2: host seatIdFor stays stable across consoleOnly -> loaded profile and migrates legacy key", () => {
  let seq = 0;
  const mem = makeMemoryLocalStore();
  const api = ownProfileMod.create({
    sxLocalStore: () => mem,
    randId: (prefix) => prefix + "-minted" + (++seq),
    ui: { session: null, mcp: null },
  });

  // 1. Host opens room console-only (no profile UUID yet)
  const first = api.seatIdFor("host", "HGFG", null);
  assert.equal(first.id, "host-minted1");
  assert.equal(first.resumed, false);

  // 2. After refresh, host profile loads with UUID & PID -> MUST return same seat ID
  const afterProfile = api.seatIdFor("host", "HGFG", {
    uuid: "b1396f2d-1111-4000-8000-000000000001",
    pid: "p_jason",
  });
  assert.equal(afterProfile.id, "host-minted1");
  assert.equal(afterProfile.resumed, true);
  assert.equal(seq, 1, "must not mint a second host seat ID");

  // 3. Legacy recovery: simulate exact live HGFG state where HGFG|guest had the
  //    real host seat and HGFG|<uuid> had the drifted seat
  const legacyMem = makeMemoryLocalStore({
    sxRoomSeats: JSON.stringify({
      "HGFG|guest": "host-8YHlEgYLUpFa",
      "HGFG|b1396f2d-1111-4000-8000-000000000001": "host-ItQyD7sBed3C",
    }),
  });
  const legacyApi = ownProfileMod.create({
    sxLocalStore: () => legacyMem,
    randId: (prefix) => prefix + "-shouldNotMint",
    ui: { session: null, mcp: null },
  });
  const recovered = legacyApi.seatIdFor("host", "HGFG", {
    uuid: "b1396f2d-1111-4000-8000-000000000001",
    pid: "p_jason",
  });
  assert.equal(recovered.id, "host-8YHlEgYLUpFa");
  assert.equal(recovered.resumed, true);
  const storedSeats = JSON.parse(legacyMem.get("sxRoomSeats"));
  assert.equal(storedSeats["HGFG|host"], "host-8YHlEgYLUpFa");

  // 4. persistActiveRoom saves seatId in sxActiveRoom.v1
  const ok = api.persistActiveRoom({
    code: "HGFG",
    role: "host",
    seatId: "host-minted1",
    phrase: "alpha-beta",
    name: "Jason",
  });
  assert.equal(ok, true);
  const saved = api.readActiveRoom();
  assert.equal(saved.seatId, "host-minted1");
});

test("Bug #2: restoreHostRoom prefers persisted seatId and self-heals drifted seat from relay door/info envelope", async () => {
  // Case A: persisted seatId wins even if seatIdFor would return something else
  {
    const mem = makeMemoryLocalStore({
      "sxActiveRoom.v1": JSON.stringify({
        v: 1, code: "HGFG", role: "host", seatId: "host-8YHlEgYLUpFa",
        phrase: "alpha-beta", name: "Jason", ts: Date.now(),
      }),
    });
    const ui = { session: null, _restoringRoom: true };
    const statuses = [];
    const pollCalls = [];
    const api = liveCoreMod.create({
      Session: makeFakeSessionClass(),
      ui,
      sxLocalStore: () => mem,
      ownProfileIdentity: () => ({ recording: true, name: "Jason", uuid: "00000000-0000-4000-8000-000000000042", pid: "p1" }),
      seatIdFor: () => ({ id: "host-WRONG-DRIFTED" }),
      keyFromPhrase: async () => "key",
      relay: async (body) => {
        pollCalls.push(body);
        return { ok: true, last: 5, envelopes: [] };
      },
      open: async () => ({}),
      normalizeAgenda: (a) => a,
      agendaQuestions: () => [],
      applyHostAssignment: () => {},
      makeKeyPair: async () => ({}),
      exportPub: async () => "pub",
      cloneJson: (x) => JSON.parse(JSON.stringify(x)),
      defaultShareConsent: () => ({ audience: "group" }),
      syncRoomCapInfo: () => {},
      sendShareSnapshot: () => {},
      postDoorState: async () => {},
      postJoin: async () => {},
      restoreMcpBinding: () => {},
      renderLive: () => {},
      status: (m) => statuses.push(m),
      clearActiveRoom: () => {},
      sxTimers: () => ({ setTimeout }),
    });
    api.restoreHostRoom({ code: "HGFG", seatId: "host-8YHlEgYLUpFa", phrase: "alpha-beta", name: "Jason" });
    for (let i = 0; i < 30 && !statuses.length; i++) await new Promise((r) => setImmediate(r));

    assert.equal(ui.session.me, "host-8YHlEgYLUpFa");
    assert.equal(ui.session.hostId, "host-8YHlEgYLUpFa");
    assert.equal(pollCalls[0].me, "host-8YHlEgYLUpFa");
  }

  // Case B: legacy sxActiveRoom.v1 (no seatId) + drifted seatIdFor -> self-heals from relay door.from
  {
    const mem = makeMemoryLocalStore({
      "sxActiveRoom.v1": JSON.stringify({
        v: 1, code: "HGFG", role: "host", phrase: "alpha-beta", name: "Jason", ts: Date.now(),
      }),
    });
    const ui = { session: null, _restoringRoom: true };
    const statuses = [];
    const doorPostSenders = [];
    const api = liveCoreMod.create({
      Session: makeFakeSessionClass(),
      ui,
      sxLocalStore: () => mem,
      ownProfileIdentity: () => ({ recording: true, name: "Jason", uuid: "00000000-0000-4000-8000-000000000042", pid: "p1" }),
      seatIdFor: () => ({ id: "host-ItQyD7sBed3C" }),
      keyFromPhrase: async () => "key",
      relay: async () => ({
        ok: true,
        last: 12,
        envelopes: [{ id: 12, kind: "door", from: "host-8YHlEgYLUpFa" }],
      }),
      open: async () => ({ door: true, count: 1 }),
      normalizeAgenda: (a) => a,
      agendaQuestions: () => [],
      applyHostAssignment: () => {},
      makeKeyPair: async () => ({}),
      exportPub: async () => "pub",
      cloneJson: (x) => JSON.parse(JSON.stringify(x)),
      defaultShareConsent: () => ({ audience: "group" }),
      syncRoomCapInfo: () => {},
      sendShareSnapshot: () => {},
      postDoorState: async (sess) => { doorPostSenders.push(sess.me); },
      postJoin: async () => {},
      restoreMcpBinding: () => {},
      renderLive: () => {},
      status: (m) => statuses.push(m),
      clearActiveRoom: () => {},
      sxTimers: () => ({ setTimeout }),
    });
    api.restoreHostRoom({ code: "HGFG", phrase: "alpha-beta", name: "Jason" });
    for (let i = 0; i < 30 && !statuses.length; i++) await new Promise((r) => setImmediate(r));

    assert.equal(ui.session.me, "host-8YHlEgYLUpFa", "self-healed from door.from");
    assert.equal(ui.session.hostId, "host-8YHlEgYLUpFa");
    assert.deepEqual(doorPostSenders, ["host-8YHlEgYLUpFa"], "door post uses reclaimed host seat");
    assert.equal(ui.session.posts[0].from, "host-8YHlEgYLUpFa", "info post uses reclaimed host seat");
    assert.equal(JSON.parse(mem.get("sxRoomSeats"))["HGFG|host"], "host-8YHlEgYLUpFa");
    assert.equal(JSON.parse(mem.get("sxActiveRoom.v1")).seatId, "host-8YHlEgYLUpFa");
  }

  // Case C: cohost door envelope (from: "guest-cohost1") must NEVER overwrite host-* seat ID
  {
    const ui = { session: null, _restoringRoom: true };
    const statuses = [];
    const api = liveCoreMod.create({
      Session: makeFakeSessionClass(),
      ui,
      ownProfileIdentity: () => ({ recording: false }),
      seatIdFor: () => ({ id: "host-OriginalHost1" }),
      keyFromPhrase: async () => "key",
      relay: async () => ({
        ok: true,
        last: 20,
        envelopes: [{ id: 20, kind: "door", from: "guest-cohost1" }],
      }),
      open: async () => ({ door: true, count: 2 }),
      normalizeAgenda: (a) => a,
      agendaQuestions: () => [],
      applyHostAssignment: () => {},
      makeKeyPair: async () => ({}),
      exportPub: async () => "pub",
      cloneJson: (x) => JSON.parse(JSON.stringify(x)),
      defaultShareConsent: () => ({ audience: "group" }),
      syncRoomCapInfo: () => {},
      sendShareSnapshot: () => {},
      postDoorState: async () => {},
      postJoin: async () => {},
      restoreMcpBinding: () => {},
      renderLive: () => {},
      status: (m) => statuses.push(m),
      clearActiveRoom: () => {},
      sxTimers: () => ({ setTimeout }),
    });
    api.restoreHostRoom({ code: "HGFG", phrase: "alpha-beta", name: "Host" });
    for (let i = 0; i < 30 && !statuses.length; i++) await new Promise((r) => setImmediate(r));

    assert.equal(ui.session.me, "host-OriginalHost1");
  }
});

// =========================================================================
// m120: Consecutive Sage auto-advances & skips with zero host interaction,
// while optional host suggestions continue to work
// =========================================================================

test("m120: Sage auto-advances consecutively, skips topics, and surfaces off-agenda topics with zero host approval; host suggestions still work", async () => {
  const Session = makeFakeSessionClass();
  const s = new Session("host");
  s.code = "HGFG";
  s.me = "host-8YHlEgYLUpFa";
  s.hostId = "host-8YHlEgYLUpFa";
  s.info = { skin: "sexcapades" };
  s.reasonHighlights = {};
  s.proposedTopics = {};
  const initialTopics = ["t0100", "t0101", "t0102", "t0103"];
  const catalog = {
    t0100: { id: "t0100", title: "Topic 1" },
    t0101: { id: "t0101", title: "Topic 2" },
    t0102: { id: "t0102", title: "Topic 3" },
    t0103: { id: "t0103", title: "Topic 4" },
    t0258: { id: "t0258", title: "Off-Agenda Topic" },
  };
  s.agenda = {
    source: "Room agenda",
    topicIds: initialTopics.slice(),
    topics: initialTopics.map((id) => ({ id, label: catalog[id].title, skin: "sexcapades" })),
    steps: initialTopics.map((id) => ({ activity: catalog[id].title, topicIds: [id] })),
  };
  s.questions = initialTopics.map((id) => ({ id, title: catalog[id].title }));

  const ui = { session: s };
  const nudges = [];
  const forwardConfigs = [];

  const focusApi = focusAdvanceMod.create({
    ui,
    roomSkin: () => "sexcapades",
    wanderingAllowed: () => true,
    isBreakoutFacilitator: () => false,
    breakoutActive: () => false,
    foreignTopicRecord: () => null,
    isMapTopic: (id) => Boolean(catalog[id]),
    proposedTopicRecord: () => null,
    normalizeAgenda: (a) => a,
    topicCatalog: () => catalog,
    agendaQuestions: (a) => (a ? a.topicIds.map((id) => ({ id, title: catalog[id].title })) : []),
    uniq: (arr) => Array.from(new Set(arr)),
    topicLabel: (id) => (catalog[id] ? catalog[id].title : id),
    agendaStepForTopic: (a, id) => (a ? a.topicIds.indexOf(id) : -1),
    convRecord: () => {},
    renderLive: () => {},
    status: () => {},
    forwardConfigToMcp: () => { forwardConfigs.push(true); },
    syncHostFocusToMcp: async () => ({ ok: true }),
  });

  const agendaApi = agendaPlayMod.create({
    ui,
    focusTopic: focusApi.focusTopic,
    agendaActorForSession: (sess) => (sess.role === "host" ? "host" : "guest"),
    agendaActorKind: (actor) => actor,
    topicLabel: (id) => (catalog[id] ? catalog[id].title : id),
    sendNudge: async (kind, topicId, opts) => {
      nudges.push({ kind, topicId, opts });
      return { ok: true };
    },
    renderLive: () => {},
    status: () => {},
  });

  // 1. Sage opens topic 1 (zero host approval)
  const r1 = await agendaApi.aiFocusTopic("t0100", { source: "mcp-chat", mcpSeq: 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.needsApproval, undefined);
  assert.equal(s.focus.topicId, "t0100");
  assert.equal(s.step, 0);

  // 2. Sage SKIPS t0101 and jumps directly to t0102 (zero host approval)
  const r2 = await agendaApi.aiFocusTopic("t0102", { source: "mcp-chat", mcpSeq: 2 });
  assert.equal(r2.ok, true);
  assert.equal(s.focus.topicId, "t0102");
  assert.equal(s.step, 2);

  // 3. Host optionally suggests t0101 -> sends suggestion without moving room focus
  const sug = await agendaApi.suggestTopicToFacilitator("t0101");
  assert.equal(sug.ok, true);
  assert.equal(sug.suggested, true);
  assert.equal(s.focus.topicId, "t0102", "host suggestion must not force-move focus");
  assert.equal(nudges.length, 1);
  assert.equal(nudges[0].topicId, "t0101");
  assert.equal(nudges[0].opts.hostSuggestion, true);

  // 4. Sage advances consecutively to t0103 (zero host approval)
  const r3 = await agendaApi.aiFocusTopic("t0103", { source: "mcp-chat", mcpSeq: 3 });
  assert.equal(r3.ok, true);
  assert.equal(s.focus.topicId, "t0103");
  assert.equal(s.step, 3);

  // 5. Sage surfaces off-agenda topic t0258 (zero host approval, auto-appended to agenda)
  const r4 = await agendaApi.aiFocusTopic("t0258", { source: "mcp-chat", mcpSeq: 4 });
  assert.equal(r4.ok, true);
  assert.equal(s.focus.topicId, "t0258");
  assert.equal(s.step, 4);
  assert.ok(s.agenda.topicIds.includes("t0258"));
  assert.equal(forwardConfigs.length, 1);

  assert.deepEqual(
    s.posts.filter((p) => p.kind === "focus").map((p) => [p.from, p.msg.focus.topicId, p.msg.focus.stepIndex]),
    [
      ["host-8YHlEgYLUpFa", "t0100", 0],
      ["host-8YHlEgYLUpFa", "t0102", 2],
      ["host-8YHlEgYLUpFa", "t0103", 3],
      ["host-8YHlEgYLUpFa", "t0258", 4],
    ]
  );
});
