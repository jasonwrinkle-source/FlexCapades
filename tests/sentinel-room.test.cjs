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

  console.log("sentinel-room: all crypto/protocol/agenda/focus/nudge checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
