/* Sentinel room crypto/protocol unit tests (2026-12-16).
   Run: node tests/sentinel-room.test.cjs
   The two-browser behavioral check lives outside the repo harness;
   this file pins the sealing contract the relay depends on. */
"use strict";
const assert = require("node:assert");
const room = require("../app/js/modules/10h-sentinel-room.js");

(async () => {
  // Key phrase derives the same key on host and typed-code joiner.
  const hostKey = await room.keyFromPhrase("amber-cedar-lake-onyx", "K7QX");
  const joinKey = await room.keyFromPhrase("Amber-Cedar-Lake-Onyx", "K7QX");
  const env = await room.seal(hostKey, { name: "Alex", rating: { a: 40, b: null } });
  assert.ok(!env.ct.includes("Alex"), "ciphertext must not contain the name");
  const opened = await room.open(joinKey, env);
  assert.strictEqual(opened.name, "Alex");
  assert.strictEqual(opened.rating.a, 40);
  assert.strictEqual(opened.rating.b, null, "missing flank stays no-position, never neutral");

  // The short room code alone is not the key: wrong phrase cannot open.
  const wrong = await room.keyFromPhrase("amber-cedar-lake-ruby", "K7QX");
  await assert.rejects(() => room.open(wrong, env));

  // QR/link fragment key round-trips.
  const raw = await room.exportRoomKey(hostKey);
  const viaLink = await room.importRoomKey(raw);
  assert.strictEqual((await room.open(viaLink, env)).name, "Alex");

  // Host-only distribution: pairwise seal opens for host, not for a
  // third member who holds only the room key.
  const hostPair = await room.makeKeyPair();
  const clientPair = await room.makeKeyPair();
  const hostPub = await room.exportPub(hostPair);
  const clientPub = await room.exportPub(clientPair);
  const toHost = await room.pairwiseKey(clientPair.privateKey, hostPub);
  const profileEnv = await room.seal(toHost, { profile: { ratings: { q1: { a: -20, b: 65 } } } });
  await assert.rejects(() => room.open(hostKey, profileEnv), "room key must not open host-only payload");
  const hostSide = await room.pairwiseKey(hostPair.privateKey, clientPub);
  assert.strictEqual((await room.open(hostSide, profileEnv)).profile.ratings.q1.b, 65);

  // Codes/phrases have the promised shape.
  assert.match(room.roomCode(), /^[A-Z2-9]{4}$/);
  assert.match(room.keyPhrase(), /^[a-z]+-[a-z]+-[a-z]+-[a-z]+$/);
  assert.strictEqual(room.FREE_JOINERS, 5);

  // Agenda bridge: timed Setter steps keep exact topic IDs; encounter
  // topics spread into steps; questions are unique and in step order.
  const catalog = [
    { id: "xqu0001", label: "Your seat" },
    { id: "xqu0076", label: "Character Mortality" },
    { id: "xqu0010", label: "Table-fit" },
  ];
  const agenda = room.normalizeAgenda({
    skin: "questcapades", operation: "minus", source: "Scene Setter timed plan",
    steps: [
      { start: 0, end: 300, activity: "Opening", note: "Your seat", topicIds: ["xqu0001"] },
      { start: 300, end: 900, activity: "Where we differ", note: "", topicIds: [] },
    ],
    topicIds: ["xqu0001", "xqu0076", "xqu0010"],
  }, catalog);
  assert.deepStrictEqual(agenda.topicIds, ["xqu0001", "xqu0076", "xqu0010"]);
  assert.strictEqual(room.agendaStepForTopic(agenda, "xqu0001"), 0);
  assert.ok(room.agendaStepForTopic(agenda, "xqu0076") >= 0);
  assert.deepStrictEqual(room.agendaQuestions(agenda).map((q) => q.id).sort(),
    ["xqu0001", "xqu0010", "xqu0076"]);

  // Focus marker: exactly one, stripped from transcript, human step
  // number converted once; competing/malformed markers fail closed.
  const parsed = room.extractRoomFocus(
    "Let us take mortality.\n<<<ROOM_FOCUS>>>\ntopic=xqu0076 | step=2 | action=focus\n<<<ROOM_FOCUS_END>>>");
  assert.strictEqual(parsed.invalid, false);
  assert.strictEqual(parsed.focus.topicId, "xqu0076");
  assert.strictEqual(parsed.focus.stepIndex, 1);
  assert.ok(!parsed.text.includes("ROOM_FOCUS"));
  assert.strictEqual(room.extractRoomFocus(
    "<<<ROOM_FOCUS>>>topic=xqu0001<<<ROOM_FOCUS_END>>><<<ROOM_FOCUS>>>topic=xqu0076<<<ROOM_FOCUS_END>>>").invalid, true);
  assert.strictEqual(room.extractRoomFocus(
    "<<<ROOM_FOCUS>>>topic=not a topic | action=focus<<<ROOM_FOCUS_END>>>").invalid, true);
  assert.match(room.focusInstruction(agenda, "Current step: 1"),
    /xqu0076 — Character Mortality/);

  // Host authority + monotonic focus: a client accepts focus only
  // from the host identity, and a stale sequence cannot move it back.
  const client = new room.Session("client");
  client.me = "guest-1"; client.hostId = "host-1"; client.agenda = agenda;
  client.questions = room.agendaQuestions(agenda);
  client.apply({ kind: "focus", from: "guest-2" },
    { focus: { topicId: "xqu0010", stepIndex: 1, seq: 9, source: "steward" } });
  assert.strictEqual(client.focus, null, "non-host focus must be ignored");
  client.apply({ kind: "focus", from: "host-1" },
    { focus: { topicId: "xqu0076", stepIndex: 1, seq: 2, source: "steward" } });
  assert.strictEqual(client.focus.topicId, "xqu0076");
  client.apply({ kind: "focus", from: "host-1" },
    { focus: { topicId: "xqu0001", stepIndex: 0, seq: 1, source: "steward" } });
  assert.strictEqual(client.focus.topicId, "xqu0076", "stale focus must not move room back");

  // Silent democratic nudge: one vote per admitted person per focus,
  // aggregate counts only in host-only distribution, names only in
  // everyone distribution and never for a Veiled voter.
  assert.strictEqual(room.normalizeNudge({ choice: "bogus" }), null);
  assert.strictEqual(room.normalizeNudge({ choice: "topic", topicId: "bad id!" }), null);
  const host = new room.Session("host");
  host.hostId = host.me;
  host.info = { distribution: "host" };
  host.focusSeq = 3;
  const self = host.member(host.me); self.name = "Host"; self.admitted = true;
  const ada = host.member("guest-ada"); ada.name = "Ada"; ada.admitted = true;
  const bo = host.member("guest-bo"); bo.name = "Bo"; bo.admitted = true; bo.veil = true;
  const lurker = host.member("guest-lurk"); lurker.name = "Lurk"; lurker.admitted = false;
  host.nudges[host.me] = room.normalizeNudge({ choice: "stay", focusSeq: 3 });
  host.apply({ kind: "nudge", from: "guest-ada" }, { choice: "next", focusSeq: 3 });
  host.apply({ kind: "nudge", from: "guest-bo" },
    { choice: "topic", topicId: "xqu0076", focusSeq: 3, veiled: true });
  host.apply({ kind: "nudge", from: "guest-lurk" }, { choice: "next", focusSeq: 3 });
  let tally = room.nudgeTally(host);
  assert.deepStrictEqual([tally.stay, tally.next, tally.topics.xqu0076, tally.voters, tally.admitted],
    [1, 1, 1, 3, 3], "non-admitted vote must not count");
  assert.strictEqual(tally.namesAllowed, false);
  assert.deepStrictEqual(tally.names, { stay: [], next: [], topics: {} },
    "host-only distribution: no names in aggregate");
  assert.match(room.nudgeSummaryText(host), /Names withheld/);
  assert.ok(!room.nudgeSummaryText(host).includes("Ada"));

  // Changing a vote replaces it (still one person, one vote);
  // clear removes it; a fresh focus resets the tally.
  host.apply({ kind: "nudge", from: "guest-ada" }, { choice: "stay", focusSeq: 3 });
  tally = room.nudgeTally(host);
  assert.deepStrictEqual([tally.stay, tally.next, tally.voters], [2, 0, 3]);
  host.apply({ kind: "nudge", from: "guest-ada" }, { choice: "clear", focusSeq: 3 });
  assert.strictEqual(room.nudgeTally(host).voters, 2);
  host.focusSeq = 4;
  assert.strictEqual(room.nudgeTally(host).voters, 0, "stale-focus votes must not carry over");

  // Everyone distribution: names allowed, Veiled voter stays unnamed.
  host.focusSeq = 3;
  host.info = { distribution: "everyone" };
  host.apply({ kind: "nudge", from: "guest-ada" }, { choice: "next", focusSeq: 3 });
  tally = room.nudgeTally(host);
  assert.deepStrictEqual(tally.names.next, ["Ada"]);
  assert.deepStrictEqual(tally.names.topics, {}, "Veiled suggestion stays unnamed");
  assert.ok(!room.nudgeSummaryText(host).includes("Bo"));

  // Speech: the focus marker and machine blocks are silent, never spoken.
  const spoken = room.stripForSpeech(
    "**Welcome.** Let us begin.\n<<<ROOM_FOCUS>>>\ntopic=xqu0045 | step=1 | action=focus\n<<<ROOM_FOCUS_END>>>\nWhat draws you here?");
  assert.strictEqual(spoken, "Welcome. Let us begin. What draws you here?");
  assert.ok(!/ROOM_FOCUS|topic=/.test(spoken));

  // ---- Chat-AI MCP sync (host only) + own receipt ----
  // Fake browser globals: profile identity comes from the store,
  // the topic catalog is pinned, and the MCP transport is stubbed
  // so create/poll/ack bodies can be asserted exactly.
  const HOST_UUID = "123e4567-e89b-12d3-a456-426614174000";
  const ownRatings = {
    xqu0001: { advocacy: { line: 40, intensity: 55 }, receptivity: { line: -10, intensity: 20 } },
    xqu0076: { a: 65, b: null },
    // xqu0010 deliberately unrated: absent from the receipt.
  };
  let sampleFlags = {};
  let activePid = "p-host";
  global.window = {
    SX: {
      SX_ACTIVE_SKIN: "questcapades",
      State: { getSampleFlags: () => sampleFlags },
    },
    FlexcapadesStore: {
      getActiveProfileId: () => activePid,
      getProfileName: () => "Host Person",
      getProfileUuid: () => HOST_UUID,
      getRating: (pid, tid) => ownRatings[tid] || null,
    },
    location: { hostname: "quest.capades.io" },
  };
  room._ui.topicCatalogOverride = catalog.concat([{ id: "xqu9999", label: "Outside Topic" }]);

  const identity = room.ownProfileIdentity();
  assert.deepStrictEqual(
    [identity.recording, identity.name, identity.uuid, identity.reason],
    [true, "Host Person", HOST_UUID, ""]);
  sampleFlags = { "p-host": true };
  assert.strictEqual(room.ownProfileIdentity().reason, "sample",
    "active sample/archetype profile is not recording");
  assert.strictEqual(room.ownProfileIdentity().recording, false);
  sampleFlags = {}; activePid = null;
  assert.strictEqual(room.ownProfileIdentity().reason, "none");
  activePid = "p-host";

  const mcpHost = new room.Session("host");
  mcpHost.code = "K7QX";
  mcpHost.hostId = mcpHost.me;
  mcpHost.name = "Host Person";
  mcpHost.agenda = agenda;
  mcpHost.questions = room.agendaQuestions(agenda);
  mcpHost.info = { approval: false, distribution: "host", skin: "questcapades", agenda, questions: mcpHost.questions };
  const hostSelf = mcpHost.member(mcpHost.me);
  hostSelf.name = "Host Person"; hostSelf.admitted = true;
  const adaM = mcpHost.member("guest-ada2");
  adaM.name = "Ada Secretname"; adaM.admitted = true;
  adaM.done.xqu0076 = true;
  adaM.ratings.xqu0076 = { a: 99, b: 98 };
  const postedKinds = [];
  mcpHost.post = async (kind) => { postedKinds.push(kind); return { ok: true }; };
  room._ui.session = mcpHost;

  const mcpBodies = [];
  let pollResponse = { ok: true, events: [] };
  room._setMcpTransport(async (body) => {
    mcpBodies.push(body);
    if (body.action === "create") {
      // Room-service shape: no ok flag, server-minted room code,
      // bind_secret for bind_room, host_secret stays on the phone.
      return { room_id: "bind-1", room_code: "MCP123", skin: "questcapades",
        host_secret: "shh-secret", bind_secret: "bind-secret-42",
        status: "open", expires_at: "2026-12-16T20:00:00Z" };
    }
    if (body.action === "poll") return pollResponse;
    if (body.action === "ack") return { ok: true };
    return { ok: false, error: "unexpected action" };
  });
  assert.strictEqual(room.MCP_ROOM_URL, "https://capades.io/mcp/room.php");
  assert.strictEqual(room.MCP_POLL_MS, 2000);

  const binding = await room.createMcpBinding();
  assert.strictEqual(binding.bindingCode, "bind-secret-42");
  assert.strictEqual(binding.mcpRoomCode, "MCP123");
  const createBody = mcpBodies.find((b) => b.action === "create");
  assert.deepStrictEqual(Object.keys(createBody).sort(),
    ["action", "agenda", "agenda_detail", "host_profile_uuid", "room_code", "skin"]);
  assert.strictEqual(createBody.room_code, "K7QX");
  assert.strictEqual(createBody.skin, "questcapades");
  assert.strictEqual(createBody.host_profile_uuid, HOST_UUID);
  assert.deepStrictEqual(createBody.agenda,
    agenda.topicIds.map((tid) => ({ skin: "questcapades", topic_id: tid })));
  assert.deepStrictEqual(createBody.agenda_detail.topicIds, agenda.topicIds);
  assert.deepStrictEqual(createBody.agenda_detail.topics.map((t) => t.id), agenda.topicIds);
  assert.strictEqual(createBody.agenda_detail.steps.length, agenda.steps.length);
  assert.strictEqual(createBody.agenda_detail.source, agenda.source);
  assert.ok(!JSON.stringify(createBody).includes("Ada"), "create payload carries no participant data");

  const prompt = room.mcpPromptText("bind-secret-42", "questcapades",
    room.mcpAgendaPayload(mcpHost), { serverContract: true, roomCode: "MCP123" });
  assert.match(prompt, /bind_room\(room_code="MCP123", bind_secret="bind-secret-42"\)/);
  assert.match(prompt, /show_topic\(skin="questcapades", topic_id="<exact topic ID>", room_binding="<room_binding token from bind_room>"\)/);
  // Binding-code spelling stays supported for that service shape.
  const codePrompt = room.mcpPromptText("CODE-42", "questcapades", room.mcpAgendaPayload(mcpHost));
  assert.match(codePrompt, /bind_room with binding_code "CODE-42"/);
  assert.match(codePrompt, /room_binding="CODE-42"/);
  assert.match(prompt, /meanders to a map topic/);
  assert.match(prompt, /room_status\(room_binding="<room_binding token from bind_room>"\)/);
  assert.match(prompt, /export_receipt\(room_binding="<room_binding token from bind_room>"\) only when a person asks for a receipt in writing/);
  assert.match(prompt, /never speak a receipt/);
  assert.match(prompt, /xqu0076 — Character Mortality/);
  assert.ok(!prompt.includes("shh-secret"), "host secret never rides in the copied prompt");

  // Let the initial poll settle, then drive events by hand.
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  const acks = () => mcpBodies.filter((b) => b.action === "ack");

  pollResponse = { bound_clients: 1,
    events: [{ seq: 1, skin: "questcapades", topic_id: "xqu0076", at: "2026-12-16T18:55:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu0076");
  assert.strictEqual(mcpHost.focus.source, "mcp-chat");
  assert.ok(postedKinds.includes("focus"), "MCP focus broadcasts sealed to every phone");
  assert.strictEqual(room._ui.mcp.bound, true);
  assert.strictEqual(room._ui.mcp.afterSeq, 1);
  let ack = acks().at(-1);
  assert.deepStrictEqual([ack.action, ack.binding_id, ack.room_id, ack.host_secret, ack.seq, ack.status, ack.decision],
    ["ack", "bind-1", "bind-1", "shh-secret", 1, "applied", "approve"]);
  const pollBody = mcpBodies.filter((b) => b.action === "poll").at(-1);
  assert.deepStrictEqual([pollBody.binding_id, pollBody.room_id, pollBody.after_seq, pollBody.since_seq],
    ["bind-1", "bind-1", 0, 0]);
  assert.match(ack.state_text, /aggregate only/);
  assert.match(ack.state_text, /Answered current topic: 1 of 2/);
  assert.match(ack.state_text, /Silent nudge/);
  assert.ok(!ack.state_text.includes("Ada"), "ack state carries no names");
  assert.ok(!ack.state_text.includes("99"), "ack state carries no individual ratings");

  // Outside-agenda topic waits for the host's Allow. The room
  // service's ack IS the decision, so no ack is sent while pending;
  // the Allow sends the applied/approve ack for the same seq.
  const acksBeforePending = acks().length;
  pollResponse = { ok: true,
    events: [{ seq: 2, skin: "questcapades", topic_id: "xqu9999", at: "2026-12-16T18:56:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu0076", "outside-agenda MCP topic must not move phones yet");
  assert.strictEqual(mcpHost.pendingFocus.topicId, "xqu9999");
  assert.strictEqual(mcpHost.pendingFocus.source, "mcp-chat");
  assert.strictEqual(acks().length, acksBeforePending,
    "pending-allow must not ack as approval on the room service");
  await room.allowPendingFocus();
  assert.strictEqual(mcpHost.focus.topicId, "xqu9999");
  ack = acks().at(-1);
  assert.deepStrictEqual([ack.seq, ack.status, ack.decision], [2, "applied", "approve"]);

  // Wrong skin and unknown topic fail closed with named acks.
  pollResponse = { ok: true,
    events: [{ seq: 3, skin: "sexcapades", topic_id: "xqu0001", at: "2026-12-16T18:57:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu9999");
  assert.strictEqual(acks().at(-1).status, "rejected-wrong-skin");
  pollResponse = { ok: true,
    events: [{ seq: 4, skin: "questcapades", topic_id: "xqu0000", at: "2026-12-16T18:58:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(acks().at(-1).status, "rejected-unknown-topic");

  // Replayed events at/below the cursor are not re-applied.
  const ackCount = acks().length;
  await room.pollMcpOnce();
  assert.strictEqual(acks().length, ackCount, "cursor prevents replay");

  // Stopping ends polling: no further transport traffic.
  room.stopMcpBinding("test stop");
  const bodyCount = mcpBodies.length;
  assert.strictEqual(await room.pollMcpOnce(), null);
  assert.strictEqual(mcpBodies.length, bodyCount);
  assert.strictEqual(room._ui.mcp.timer, null);

  // Own receipt: flanks separate, unrated absent, identity named.
  const receipt = await room.ownReceiptText();
  assert.strictEqual(receipt.rated, 2);
  assert.match(receipt.text, /<<<ROOM_RECEIPT>>>\nmap: questcapades\nprofile: Host Person/);
  assert.ok(receipt.text.includes("profile_id: " + HOST_UUID));
  assert.ok(receipt.text.includes(
    "topic: xqu0001 | Your seat | advocacy: intensity=55, line=40 | receptivity: intensity=20, line=-10"));
  assert.ok(receipt.text.includes("topic: xqu0076 | Character Mortality | advocacy: 65"),
    "rated flank present, unrated flank absent — never zero");
  assert.ok(!receipt.text.includes("xqu0010"), "unrated topic absent from receipt");
  assert.ok(!receipt.text.includes("Ada"), "receipt carries only the owner's ratings");

  const giveReceive = room.buildOwnReceipt({
    skin: "sexcapades", profileName: "Host Person", profileId: HOST_UUID,
    labels: ["Give", "Receive"],
    topics: [
      { id: "s1", label: "One", rating: { give: 30, giveIntensity: 45, receive: null } },
      { id: "s2", label: "Two", rating: null },
    ],
  });
  assert.strictEqual(giveReceive.rated, 1);
  assert.ok(giveReceive.text.includes("topic: s1 | One | give: 30, intensity=45"));
  assert.ok(!giveReceive.text.includes("receive"), "missing receive flank stays absent");
  assert.ok(!giveReceive.text.includes("s2"));

  // No recording profile: binding creation refuses before any POST.
  activePid = null;
  const bodiesBeforeGate = mcpBodies.length;
  room._ui.session = mcpHost;
  assert.strictEqual(await room.createMcpBinding(), null);
  assert.strictEqual(mcpBodies.length, bodiesBeforeGate);
  assert.match(room._ui.mcp.error, /Not recording/);
  activePid = "p-host";

  room._setMcpTransport(null);
  room._ui.session = null;
  room._ui.mcp = null;
  room._ui.topicCatalogOverride = null;
  delete global.window;

  console.log("sentinel-room: all crypto/protocol/agenda/focus/nudge/mcp/receipt checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
