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

  // Joiner QR capture payload: ordinary Capades join link parses to
  // code+key for profile-choice join; foreign/malformed QRs fail closed.
  const qrKey = "A".repeat(43);
  assert.deepStrictEqual(
    room.parseRoomQrPayload("https://quest.capades.io/hosted/app.html?ui=talk#room=K7QX&k=" + qrKey),
    { code: "K7QX", key: qrKey });
  assert.deepStrictEqual(room.parseRoomQrPayload("#room=k7qx&k=" + qrKey),
    { code: "K7QX", key: qrKey });
  assert.strictEqual(room.parseRoomQrPayload("https://example.com/#room=K7QX&k=" + qrKey), null);
  assert.strictEqual(room.parseRoomQrPayload("https://quest.capades.io/#room=K7QX"), null);
  assert.strictEqual(room.parseRoomQrPayload("not a room qr"), null);
  const qrRoomSrc = require("./helpers/family-source.cjs").roomSource();
  assert.match(qrRoomSrc, /data-room-qr-scan[^>]*>Scan QR code/);
  assert.match(qrRoomSrc, /capture="environment" data-room-qr-file/);
  assert.match(qrRoomSrc, /getUserMedia\(\{\s*video: \{ facingMode: \{ ideal: "environment" \} \}/);
  assert.match(qrRoomSrc, /No camera\? Type code \+ key phrase/);
  assert.match(qrRoomSrc, /lookupRoom\(parsed\.code, null, parsed\.key, \{ fromQr: true \}\)/);
  assert.doesNotMatch(qrRoomSrc, /autoJoin: true|confirmJoin\(ui\.root\);\s*return;/,
    "QR capture must stop at profile choice, never auto-join as Guest");
  // Start/Join only in Stager (Jason, 2026-12-19):
  // Sentinel is the live room only; no room points to Stager,
  // and the join entry surfaces only to finish a Join begun
  // in Stager or by room QR/link.
  assert.doesNotMatch(qrRoomSrc, /data-room-shell|data-room-join-open/,
    "no Start/Join doors in Sentinel");
  assert.match(qrRoomSrc, /No room yet\. Start or join in Stager\./);
  assert.match(qrRoomSrc, /data-room-go-group[^>]*>Go to Stager</);
  assert.match(qrRoomSrc, /data-room-join-entry hidden/);
  assert.match(qrRoomSrc, /setJoinEntryOpen\(card, true\)/);
  assert.doesNotMatch(qrRoomSrc, /data-room-qr-scan-home|data-room-shell-start|data-room-start>|Create room shell|Start room with agenda|Scan room QR to join/,
    "duplicate room-entry doors removed from Sentinel");
  assert.match(qrRoomSrc, /data-room-join-profile[^>]*aria-label="Choose which profile joins this room"/);
  // Named profile easy/default, guest explicit fallback (2026-12-19).
  assert.match(qrRoomSrc, /sxJoinProfilePid/, "chosen join profile is remembered");
  assert.match(qrRoomSrc, /data-guest-explicit/, "guest sticks only when explicitly chosen");
  assert.match(qrRoomSrc, /Join as guest \(new profile\)/, "guest is the labelled fallback, last");
  assert.doesNotMatch(qrRoomSrc, /"Guest-" \+/, "no Guest-XXXX profile rename");
  assert.match(qrRoomSrc, /No saved profiles are in this browser\/app/);
  assert.match(qrRoomSrc, /forceNew: pickedProfile\.isNew/);
  const stagerSrc = (require("node:fs").readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));
  assert.match(stagerSrc, /data-group-create-room[^>]*>Start room</,
    "Stager carries the one Start room door");
  assert.match(stagerSrc, /data-group-join-qr-scan[^>]*>Join a room</,
    "Stager carries the one Join a room door");
  assert.doesNotMatch(stagerSrc, /Create room here|Scan room QR to join/,
    "duplicate room-entry doors removed from Stager");
  assert.match(stagerSrc, /joinApi\.openJoinScanner\(\)/);
  assert.match(stagerSrc, /data-room-create-box/, "Room options with Start in Stager");
  assert.match(stagerSrc, /data-room-approval/);
  assert.match(stagerSrc, /data-room-everyone/);
  assert.doesNotMatch(stagerSrc, /data-group-scribe-switch/,
    "standalone duplicate Scribe control removed from Stager (Jason 2026-12-19); Scribe lives in Room options only");
  assert.match(stagerSrc, /leaveRoom\(\)[\s\S]*openJoinScanner\(\)/,
    "Join a room leaves the current room first, then opens join flow");
  assert.match(stagerSrc, /joining did not start/,
    "failed leave surfaces plainly and does not half-join");

  // Agenda bridge: timed Setter steps keep exact topic IDs;
  // unplaced topics are NOT forced into phases (Jason
  // 2026-12-21); questions are unique.
  const catalog = [
    { id: "xqu0001", label: "Your seat" },
    { id: "xqu0076", label: "Character Mortality" },
    { id: "xqu0010", label: "Table-fit" },
  ];
  const agenda = room.normalizeAgenda({
    skin: "questcapades", operation: "minus", source: "Setter timed plan",
    steps: [
      { start: 0, end: 300, activity: "Opening", note: "Your seat", topicIds: ["xqu0001"] },
      { start: 300, end: 900, activity: "Where we differ", note: "", topicIds: [] },
    ],
    topicIds: ["xqu0001", "xqu0076", "xqu0010"],
  }, catalog);
  assert.deepStrictEqual(agenda.topicIds, ["xqu0001", "xqu0076", "xqu0010"]);
  assert.strictEqual(room.agendaStepForTopic(agenda, "xqu0001"), 0);
  assert.strictEqual(room.agendaStepForTopic(agenda, "xqu0076"), -1);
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
  assert.deepStrictEqual(tally.names, { stay: [], next: [], topics: {}, wrapup: [] },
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

  // Group-sharing room: names only for group opt-ins. Merely
  // joining a group-configured room names nobody; Veil never names.
  host.focusSeq = 3;
  host.info = { distribution: "everyone" };
  host.apply({ kind: "nudge", from: "guest-ada" }, { choice: "next", focusSeq: 3 });
  tally = room.nudgeTally(host);
  assert.deepStrictEqual(tally.names.next, [],
    "private-by-default voter stays unnamed in a group-configured room");
  ada.share = { audience: "group", scope: "agenda", veiled: false, seq: 1 };
  tally = room.nudgeTally(host);
  assert.deepStrictEqual(tally.names.next, ["Ada"], "group opt-in voter may be named");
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
  const reasonWeights = {};
  window.SX.sxCanonicalTopicInfo = (tid) => tid !== "xqu0076" ? null : {
    id: tid, label: "Character Mortality",
    topic: { id: tid, name: "Character Mortality",
      poles: [
        { key: "plot-armored-arcs", label: "Plot-Armored Arcs" },
        { key: "telegraphed-fair-lethality", label: "Telegraphed Fair Lethality" },
      ],
      research: {
        "plot-armored-arcs": { reasonList: [
          { id: "R:xqu0076:plot-armored-arcs#1", text: "Plot armour protects investment." },
          { id: "R:xqu0076:plot-armored-arcs#2", text: "Story is the asset." },
        ] },
        "telegraphed-fair-lethality": { reasonList: [
          { id: "R:xqu0076:telegraphed-fair-lethality#1", text: "Warnings make death fair." },
        ] },
      } },
  };
  window.__sxGetReasonWeights = (pid, tid) =>
    JSON.parse(JSON.stringify((reasonWeights[pid] || {})[tid] || {}));
  window.__sxSetReasonWeight = (pid, tid, rid, weight, source, flank) => {
    reasonWeights[pid] ||= {}; reasonWeights[pid][tid] ||= {};
    reasonWeights[pid][tid][rid] = { weight, source, flank };
    return true;
  };
  window.__sxClearReasonWeight = (pid, tid, rid) => {
    if (reasonWeights[pid] && reasonWeights[pid][tid]) delete reasonWeights[pid][tid][rid];
    return true;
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
        status: "open", expires_at: "2027-12-16T20:00:00Z" };
    }
    if (body.action === "poll") return pollResponse;
    if (body.action === "ack") return { ok: true };
    if (body.action === "host_focus") {
      return room._ui._testHostFocusFail ? { error: "room service down" }
        : { ok: true, focus_event: { seq: 90, topic_id: body.topic_id, source: body.source },
            room_sync: { state: "confirmed", confirmed_topic_id: body.topic_id } };
    }
    return { ok: false, error: "unexpected action" };
  });
  assert.strictEqual(room.MCP_ROOM_URL, "https://capades.io/mcp/room");
  assert.strictEqual(room.MCP_POLL_MS, 2000);

  const binding = await room.createMcpBinding();
  assert.strictEqual(binding.bindingCode, "bind-secret-42");
  assert.strictEqual(binding.mcpRoomCode, "MCP123");
  const createBody = mcpBodies.find((b) => b.action === "create");
  assert.deepStrictEqual(Object.keys(createBody).sort(),
    ["action", "age_gate_attested_18_plus", "agenda", "agenda_detail", "config",
     "host_profile_uuid", "room_code", "skin"]);
  assert.strictEqual(createBody.config.facilitator_mode, "guide",
    "initial live config rides the create payload");
  assert.deepStrictEqual(createBody.config.agenda_topic_ids, agenda.topicIds);
  assert.ok(!("guide_text" in createBody.config) && !("brief" in createBody.config),
    "host guide/brief bodies never upload at create");
  assert.strictEqual(createBody.age_gate_attested_18_plus, false,
    "vanilla room carries no age-gate attestation");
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
  assert.match(prompt, /bind_room\(room_code="MCP123", bind_secret="bind-secret-42", facilitator_name="<your own name, e.g. ChatGPT, Grok or Gemini>"\)/);
  assert.match(prompt, /show_topic\(skin="questcapades", topic_id="<exact topic ID>", room_binding="<room_binding token from bind_room>"\)/);
  // Binding-code spelling stays supported for that service shape.
  const codePrompt = room.mcpPromptText("CODE-42", "questcapades", room.mcpAgendaPayload(mcpHost));
  assert.match(codePrompt, /bind_room with binding_code "CODE-42"/);
  assert.match(codePrompt, /room_binding="CODE-42"/);
  assert.match(prompt, /MANDATORY TOPIC–WIDGET SYNCHRONIZATION/);
  assert.match(prompt, /room_status\(room_binding="<room_binding token from bind_room>"\)/);
  assert.match(prompt, /export_receipt\(room_binding="<room_binding token from bind_room>"\) only when a person asks for a receipt in writing/);
  assert.match(prompt, /DISCUSSED-REASON HIGHLIGHTS/);
  assert.match(prompt, /highlight_reasons\(skin="questcapades", topic_id="<current topic ID>", room_binding="<room_binding token from bind_room>"/);
  assert.match(prompt, /silently correct it from the appendix\/error and retry once/);
  assert.match(prompt, /participant-authored\/personal reason/);
  assert.match(prompt, /never invent testimony/);
  assert.match(prompt, /connect successive topics through the conversation/);
  assert.match(prompt, /Every reason is tappable in its pole tip, multi-select/);
  assert.match(prompt, /Signal Steward about undiscussed picks/);
  assert.match(prompt, /unanimous assent with an influential reason underneath is noteworthy/);
  assert.match(prompt, /same-rating, different-reasons/);
  assert.match(prompt, /Cross \(⋈\) reads it for similarity/);
  assert.match(prompt, /Straight \(⊙\) reads it for complementarity/);
  assert.match(prompt, /Circle Minus \(⊖\) reads it for difference/);
  assert.match(prompt, /By default you receive no taps, counts, or names/);
  assert.match(prompt, /never speak a receipt/);
  assert.match(prompt, /xqu0076 — Character Mortality/);
  assert.match(prompt, /LIVE ROOM CONFIGURATION/);
  assert.match(prompt, /update_room_config\(room_binding=/);
  assert.match(prompt, /pending_host_approval is NOT applied/);
  assert.ok(!prompt.includes("shh-secret"), "host secret never rides in the copied prompt");

  // Sex MCP is adult-room-only: host attestation rides the create
  // payload only after the age gate, the prompt states the 18+
  // rule, and a phone without a gate pass is blocked fail-closed.
  const sexAgenda = room.normalizeAgenda({
    skin: "sexcapades", source: "Setter timed plan",
    steps: [{ start: 0, end: 300, activity: "Opening", note: "", topicIds: ["t0001"] }],
    topicIds: ["t0001"],
  }, [{ id: "t0001", label: "Topic One" }]);
  const sexHost = new room.Session("host");
  sexHost.code = "SEX1"; sexHost.agenda = sexAgenda;
  sexHost.questions = room.agendaQuestions(sexAgenda);
  sexHost.info = { skin: "sexcapades", agenda: sexAgenda, questions: sexHost.questions };
  window.SX.SX_HAS_GATE_PASS = () => true;
  assert.strictEqual(room.sexRoomGateBlocked("sexcapades"), false);
  assert.strictEqual(
    room.mcpCreatePayload(sexHost, HOST_UUID).age_gate_attested_18_plus, true,
    "age-gated host attests 18+ at Sex room creation");
  const sexPrompt = room.mcpPromptText("bind-secret-42", "sexcapades",
    room.mcpAgendaPayload(sexHost), { serverContract: true, roomCode: "MCP123" });
  assert.match(sexPrompt, /ADULT-ONLY ROOM \(18\+\)/);
  assert.match(sexPrompt, /show_topic\(skin="sexcapades"/);
  window.SX.SX_HAS_GATE_PASS = () => false;
  assert.strictEqual(room.sexRoomGateBlocked("sexcapades"), true,
    "no gate pass blocks Sex room join/binding");
  assert.strictEqual(
    room.mcpCreatePayload(sexHost, HOST_UUID).age_gate_attested_18_plus, false,
    "unattested Sex payload cannot create a server room");
  assert.strictEqual(room.sexRoomGateBlocked("questcapades"), false);
  delete window.SX.SX_HAS_GATE_PASS;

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
  assert.match(ack.state_text, /Shared answered current topic: 0 of 2/,
    "private-by-default completion is withheld from aggregate state");
  assert.match(ack.state_text, /Silent nudge/);
  assert.ok(!ack.state_text.includes("Ada"), "ack state carries no names");
  assert.ok(!ack.state_text.includes("99"), "ack state carries no individual ratings");

  // Outside-agenda topic moves freely, no host Allow tap (Jason
  // 2026-12-18): facilitator explores any map topic, it joins the
  // agenda, host vetoes after by moving back. Ack applied/approve.
  pollResponse = { ok: true,
    events: [{ seq: 2, skin: "questcapades", topic_id: "xqu9999", at: "2026-12-16T18:56:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu9999",
    "outside-agenda MCP topic moves phones without Allow");
  assert.strictEqual(mcpHost.pendingFocus, undefined,
    "no pending-focus Allow state (facilitator controls agenda)");
  assert.ok(mcpHost.agenda.topicIds.includes("xqu9999"),
    "explored topic joins the agenda");
  ack = acks().at(-1);
  assert.deepStrictEqual([ack.seq, ack.status, ack.decision], [2, "applied", "approve"]);

  // Sex topic into a vanilla (Quest) room fails closed: vanilla law.
  pollResponse = { ok: true,
    events: [{ seq: 3, skin: "sexcapades", topic_id: "xqu0001", at: "2026-12-16T18:57:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu9999");
  assert.strictEqual(acks().at(-1).status, "rejected-vanilla-law");
  pollResponse = { ok: true,
    events: [{ seq: 4, skin: "questcapades", topic_id: "xqu0000", at: "2026-12-16T18:58:00Z" }] };
  await room.pollMcpOnce();
  assert.strictEqual(acks().at(-1).status, "rejected-unknown-topic");

  // Replayed events at/below the cursor are not re-applied.
  const ackCount = acks().length;
  await room.pollMcpOnce();
  assert.strictEqual(acks().length, ackCount, "cursor prevents replay");

  // Host-initiated topic change on the phone writes the same
  // canonical MCP room state room_status reads (host_focus,
  // already approved), so the facilitator sees the manual move.
  await room.focusTopic("xqu0010", { source: "host" });
  assert.strictEqual(mcpHost.focus.topicId, "xqu0010");
  let hostSync = mcpBodies.filter((b) => b.action === "host_focus").at(-1);
  assert.deepStrictEqual(
    [hostSync.action, hostSync.binding_id, hostSync.room_id, hostSync.host_secret,
     hostSync.skin, hostSync.topic_id, hostSync.source, hostSync.client_focus_seq],
    ["host_focus", "bind-1", "bind-1", "shh-secret", "questcapades",
     "xqu0010", "host", mcpHost.focus.seq]);

  // The host_focus echo in the poll event list must not loop:
  // cursor advances, focus stays, no ack is sent for our own move.
  let ackCount2 = acks().length;
  pollResponse = { ok: true, events: [{ seq: 5, skin: "questcapades",
    topic_id: "xqu0010", source: "host", decision: "approve" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu0010");
  assert.strictEqual(room._ui.mcp.afterSeq, 5);
  assert.strictEqual(acks().length, ackCount2, "own host_focus echo sends no ack");

  // A chat request superseded by the host's manual move must not
  // drag the phones back when it surfaces in a later poll.
  pollResponse = { ok: true, events: [{ seq: 6, skin: "questcapades",
    topic_id: "xqu0001", source: "mcp-chat", decision: "superseded" }] };
  await room.pollMcpOnce();
  assert.strictEqual(mcpHost.focus.topicId, "xqu0010",
    "superseded chat request does not move phones");
  assert.strictEqual(room._ui.mcp.afterSeq, 6);
  assert.strictEqual(acks().length, ackCount2);

  // Failed host_focus write queues and retries on the next poll
  // with the same client_focus_seq (server dedupes a lost reply).
  room._ui._testHostFocusFail = true;
  await room.focusTopic("xqu0076", { source: "host" });
  assert.strictEqual(room._ui.mcp.pendingHostFocus.topicId, "xqu0076");
  const failedSeq = room._ui.mcp.pendingHostFocus.seq;
  room._ui._testHostFocusFail = false;
  pollResponse = { ok: true, events: [] };
  await room.pollMcpOnce();
  assert.strictEqual(room._ui.mcp.pendingHostFocus, null, "retry clears the queue");
  hostSync = mcpBodies.filter((b) => b.action === "host_focus").at(-1);
  assert.deepStrictEqual([hostSync.topic_id, hostSync.client_focus_seq],
    ["xqu0076", failedSeq]);

  // Stopping ends polling: no further transport traffic.
  room.stopMcpBinding("test stop");
  const bodyCount = mcpBodies.length;
  assert.strictEqual(await room.pollMcpOnce(), null);
  assert.strictEqual(mcpBodies.length, bodyCount);
  assert.strictEqual(room._ui.mcp.timer, null);

  // Binding created after the host already advanced seeds the
  // current phone topic into the fresh room record.
  pollResponse = { ok: true, events: [] };
  const seedBefore = mcpBodies.filter((b) => b.action === "host_focus").length;
  await room.createMcpBinding();
  const seedSync = mcpBodies.filter((b) => b.action === "host_focus").at(-1);
  assert.strictEqual(mcpBodies.filter((b) => b.action === "host_focus").length,
    seedBefore + 1, "create seeds current focus exactly once");
  assert.deepStrictEqual([seedSync.topic_id, seedSync.source],
    ["xqu0076", "host-seed"]);

  // Discussed reasons: MCP event validated, broadcast sealed as
  // kind=reasons, acked; panel shades/flashes only highlighted
  // reasons; every reason is tappable, discussed or not. Tap is
  // local manual multi-select and sends nothing by default.
  pollResponse = { ok: true, events: [{ seq: 7, type: "reasons",
    skin: "questcapades", topic_id: "xqu0076", mode: "add",
    reasons: [
      { reason_id: "R:xqu0076:plot-armored-arcs#1",
        pole_key: "plot-armored-arcs", flank: "advocacy", state: "discussed" },
      { reason_id: "R:xqu0076:telegraphed-fair-lethality#1",
        pole_key: "telegraphed-fair-lethality", flank: "receptivity", state: "prompted" },
    ] }] };
  await room.pollMcpOnce();
  assert.deepStrictEqual(mcpHost.currentReasonHighlights().reasons.map((r) => r.reasonId),
    ["R:xqu0076:plot-armored-arcs#1", "R:xqu0076:telegraphed-fair-lethality#1"]);
  assert.ok(postedKinds.includes("reasons"), "highlight broadcasts sealed to phones");
  assert.deepStrictEqual([acks().at(-1).seq, acks().at(-1).status, acks().at(-1).decision],
    [7, "applied", "approve"]);
  assert.match(acks().at(-1).state_text, /Highlighted discussed reasons:/);
  assert.match(acks().at(-1).state_text, /influential-reason tags are private and never reported/);
  let panel = room.reasonPanelHtml(mcpHost, "xqu0076");
  assert.match(panel, /data-room-reasons/,
    "m107: single running Reasons list auto-reveals on the placard");
  assert.match(panel, /Plot armour protects investment/);
  const postsBeforeTap = postedKinds.length;
  const bodiesBeforeTap = mcpBodies.length;
  const fakeBtn = (rid, pole, flank, state) => ({
    getAttribute: (name) => ({ "data-reason-id": rid, "data-pole-key": pole,
      "data-flank": flank, "data-state": state })[name],
  });
  assert.strictEqual(room.toggleInfluentialReason(fakeBtn(
    "R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs", "advocacy", "discussed")), true);
  assert.strictEqual(room.toggleInfluentialReason(fakeBtn(
    "R:xqu0076:telegraphed-fair-lethality#1", "telegraphed-fair-lethality", "receptivity", "prompted")), true,
    "multi-select across poles/flanks");
  assert.deepStrictEqual(reasonWeights["p-host"].xqu0076, {
    "R:xqu0076:plot-armored-arcs#1": { weight: 100, source: "manual", flank: "advocacy" },
    "R:xqu0076:telegraphed-fair-lethality#1": { weight: 100, source: "manual", flank: "receptivity" },
  });
  assert.strictEqual(room.toggleInfluentialReason(fakeBtn(
    "R:xqu0076:plot-armored-arcs#2", "plot-armored-arcs", "advocacy", "")), true,
    "undiscussed reason can be tagged influential");
  assert.strictEqual(reasonWeights["p-host"].xqu0076["R:xqu0076:plot-armored-arcs#2"].weight, 100);
  assert.strictEqual(postedKinds.length, postsBeforeTap, "tap sends no relay envelope");
  assert.strictEqual(mcpBodies.length, bodiesBeforeTap,
    "undiscussed tap alone sends nothing to facilitator/server — private by default");
  panel = room.reasonPanelHtml(mcpHost, "xqu0076");
  assert.match(panel, /data-room-signal-reasons/,
    "explicit Signal Steward consent button offered for undiscussed pick");
  assert.match(panel, /even if everyone assents, since the same rating may rest on different reasons/);
  const signalRes = await room.signalUndiscussedReasons();
  assert.strictEqual(signalRes.ok, true, "signal sends through comment channel");
  assert.match(signalRes.comment.text, /^\[undiscussed influential reason\]/);
  assert.match(signalRes.comment.text, /even if assent looks unanimous/);
  assert.strictEqual(signalRes.comment.anonymous, false);
  assert.ok(mcpHost.myComments.some((c) => c.text === signalRes.comment.text),
    "signal recorded on sender device/receipt");
  assert.ok(!room.reasonPanelHtml(mcpHost, "xqu0076").includes("data-room-signal-reasons"),
    "signaled pick no longer offers signal button");
  // Untagging after signal cannot unsend; tag itself clears.
  assert.strictEqual(room.toggleInfluentialReason(fakeBtn(
    "R:xqu0076:plot-armored-arcs#2", "plot-armored-arcs", "advocacy", "")), true);
  assert.ok(!reasonWeights["p-host"].xqu0076["R:xqu0076:plot-armored-arcs#2"]);
  panel = room.reasonPanelHtml(mcpHost, "xqu0076");
  assert.match(panel, /data-room-reasons/,
    "m107: running list stays for the rest of the topic");
  assert.ok(!panel.includes("data-room-signal-reasons"),
    "no signal button once picks are signaled/untagged");
  assert.strictEqual(room.toggleInfluentialReason(fakeBtn(
    "R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs", "advocacy", "discussed")), true);
  assert.ok(!reasonWeights["p-host"].xqu0076["R:xqu0076:plot-armored-arcs#1"],
    "tap again clears only that mark");

  // Dynamic ordering: latest addressed first, earlier discussed
  // newest-first, untouched canonical; selections preserved.
  const orderGuest = new room.Session("client");
  orderGuest.me = "guest-o"; orderGuest.hostId = "host-1"; orderGuest.admitted = true;
  orderGuest.focus = { topicId: "xqu0076", seq: 1 };
  const hl = (rid, pole) => ({ topicId: "xqu0076", mode: "add", reasons: [
    { reasonId: rid, poleKey: pole, flank: "advocacy", state: "discussed" }] });
  orderGuest.applyReasonHighlights(hl("R:xqu0076:plot-armored-arcs#2", "plot-armored-arcs"));
  orderGuest.applyReasonHighlights(hl("R:xqu0076:telegraphed-fair-lethality#1", "telegraphed-fair-lethality"));
  orderGuest.applyReasonHighlights(hl("R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs"));
  // Ordering now lives in the pole overlay (current lifted
  // first); state carries current vs earlier for it.
  const orderState = orderGuest.reasonHighlights.xqu0076;
  assert.deepStrictEqual(orderState.currentReasons.map((r) => r.reasonId),
    ["R:xqu0076:plot-armored-arcs#1"], "latest batch is current");
  assert.deepStrictEqual(
    orderState.historyReasons.slice().sort((a, b) =>
      b.addressedOrder - a.addressedOrder).map((r) => r.reasonId),
    ["R:xqu0076:plot-armored-arcs#1",
     "R:xqu0076:telegraphed-fair-lethality#1",
     "R:xqu0076:plot-armored-arcs#2"],
    "earlier discussed newest-first behind current");
  // this-appeals alias canonicalizes to stored self pole.
  assert.strictEqual(room.validateReasonHighlights({ topicId: "xqu0076", reasons: [
    { reasonId: "R:xqu0076:plot-armored-arcs#1", poleKey: "this-appeals",
      flank: "advocacy", state: "discussed" }] }), null,
    "alias only maps to self, never invents a pole match");

  // Unknown reason / wrong pole / wrong topic fail closed.
  pollResponse = { ok: true, events: [{ seq: 8, type: "reasons",
    skin: "questcapades", topic_id: "xqu0076", mode: "add",
    reasons: [{ reason_id: "R:xqu0076:plot-armored-arcs#99",
      pole_key: "plot-armored-arcs", flank: "advocacy", state: "discussed" }] }] };
  await room.pollMcpOnce();
  assert.strictEqual(acks().at(-1).status, "rejected-unknown-reason");
  assert.strictEqual(room.validateReasonHighlights({ topicId: "xqu0076", reasons: [
    { reasonId: "R:xqu0076:plot-armored-arcs#1", poleKey: "telegraphed-fair-lethality",
      flank: "advocacy", state: "discussed" }] }), null);
  assert.strictEqual((await room.applyReasonHighlightsAsHost({ topicId: "xqu0010", reasons: [
    { reasonId: "R:xqu0076:plot-armored-arcs#1", poleKey: "plot-armored-arcs",
      flank: "advocacy", state: "discussed" }] })).error, "unknown-reason");

  // Guest accepts reason highlights only from host identity.
  const reasonGuest = new room.Session("client");
  reasonGuest.me = "guest-r"; reasonGuest.hostId = "host-1"; reasonGuest.admitted = true;
  reasonGuest.focus = { topicId: "xqu0076", seq: 1 };
  reasonGuest.apply({ kind: "reasons", from: "guest-2" }, { reasonHighlights: {
    topicId: "xqu0076", mode: "replace", seq: 9, reasons: [
      { reasonId: "R:xqu0076:plot-armored-arcs#2", poleKey: "plot-armored-arcs",
        flank: "advocacy", state: "discussed" }] } });
  assert.strictEqual(reasonGuest.currentReasonHighlights(), null,
    "non-host reason highlight ignored");
  reasonGuest.apply({ kind: "reasons", from: "host-1" }, { reasonHighlights: {
    topicId: "xqu0076", mode: "replace", seq: 9, reasons: [
      { reasonId: "R:xqu0076:plot-armored-arcs#2", poleKey: "plot-armored-arcs",
        flank: "advocacy", state: "discussed" }] } });
  assert.strictEqual(reasonGuest.currentReasonHighlights().reasons[0].reasonId,
    "R:xqu0076:plot-armored-arcs#2");

  // Marker route: ROOM_REASONS parsed, stripped from speech/text,
  // applied on current topic; malformed marker fails closed.
  const marker = room.extractRoomReasons(
    "Warnings matter.\n<<<ROOM_REASONS>>>\ntopic=xqu0076 | mode=add\n" +
    "reason=R:xqu0076:telegraphed-fair-lethality#1 | pole=telegraphed-fair-lethality | flank=receptivity | state=discussed\n<<<ROOM_REASONS_END>>>");
  assert.strictEqual(marker.invalid, false);
  assert.strictEqual(marker.text, "Warnings matter.");
  assert.ok(!/ROOM_REASONS|reason=/.test(room.stripForSpeech(
    "Warnings.\n<<<ROOM_REASONS>>>\ntopic=xqu0076 | mode=add\nreason=R:xqu0076:telegraphed-fair-lethality#1 | pole=x | flank=receptivity | state=discussed\n<<<ROOM_REASONS_END>>>")));
  const markerApplied = await room.applyLlmReply(
    "Story is the asset.\n<<<ROOM_REASONS>>>\ntopic=xqu0076 | mode=add\n" +
    "reason=R:xqu0076:plot-armored-arcs#2 | pole=plot-armored-arcs | flank=advocacy | state=discussed\n<<<ROOM_REASONS_END>>>",
    { source: "steward-marker" });
  assert.strictEqual(markerApplied.highlighted, true);
  assert.strictEqual(markerApplied.text, "Story is the asset.");
  room.stopMcpBinding("test stop");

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


  // ---- Rich copied prompt: full map, voices, timing, form ----
  // The copied MCP/external prompt carries the full Scribe/Setter
  // material; the sealed agenda and MCP create payload stay lean.
  let compactCall = null;
  window.SX.sxFullMapAppendixText = () =>
    "FULL MAP APPENDIX\nxqu0010 Table-fit — poles: fit the table / bend the table; reasons: r-fit-1 holders say so";
  window.SX.sxCompactVoicePositionsText = (ids, groups) => {
    compactCall = { ids, groups };
    return "VOICE POSITIONS for " + ids.join(",");
  };
  window.SX.sxSteelmanText = () => "STEELMAN EVERY SIDE";
  window.SX.sxAskWhyStanceText = () => "ASK WHY";
  window.SX.sxReasonIdsCiteText = () => "CITE REASON IDS";
  window.SX.SX_INDABA_COPY = { purpose: "INDABA PURPOSE" };
  window.SX.sxGetGuidePlayState = () => ({
    revision: 7,
    steps: [{ start: 0, end: 300, activity: "Opening", note: "settle in", topicIds: ["xqu0001"] }],
  });
  window.SX.sxSetterEncounterPlan = () => ({
    topicIds: ["xqu0001", "xqu0076"], ids: ["voice-1"], operation: "minus",
  });
  window.SX.sxScribeStewardContext = () => ({
    topicIds: ["xqu0010"], castIds: ["voice-2"], operation: "cross",
    form: "story", delivery: "installments", length: 3, lengthUnit: "installments",
    detail: "rich", brief: "BRIEF-SECRET boundaries", illustration: "ILLUSTRATION TEXT",
    guideText: "[00:00-05:00] Opening — xqu0010",
  });

  // One-flush accumulation: Setter timing/topics AND Scribe
  // form/brief/illustration/topics all carry into one prompt.
  // No intermediate LLM is needed between views.
  const setterAgenda = room.collectAgenda();
  assert.deepStrictEqual(setterAgenda.topicIds, ["xqu0001", "xqu0076", "xqu0010"],
    "Setter topics first, Scribe additions accumulate");
  const setterCtx = room.promptContextFor(setterAgenda);
  assert.strictEqual(setterCtx.pipeline.mode, "one-flush");
  assert.strictEqual(setterCtx.pipeline.intermediateLlm, false);
  assert.deepStrictEqual(setterCtx.castIds, ["voice-1", "voice-2"]);
  const setterRich = room.richPromptContextText(setterAgenda);
  assert.match(setterRich, /One-flush accumulation \(explicit\)/);
  assert.match(setterRich, /ONE-FLUSH PIPELINE EVALUATION/);
  assert.match(setterRich, /no intermediate LLM/i);
  assert.match(setterRich, /Scribe scope \(carried\)/);
  assert.match(setterRich, /Setter encounter topics \(carried\)/);
  assert.match(setterRich, /FORM — Story \(installments with prompting\)/,
    "Scribe form conducts even when Setter supplied timing/topics");
  assert.match(setterRich, /Opening \[0:00–5:00\]/);
  assert.match(setterRich, /Note: settle in/);
  assert.match(setterRich, /VOICE POSITIONS for voice-1,voice-2/);
  assert.deepStrictEqual(compactCall.ids, ["voice-1", "voice-2"]);
  assert.strictEqual(compactCall.groups[0].label, "ENCOUNTER CORE");
  assert.match(setterRich, /FULL MAP APPENDIX/);
  assert.match(setterRich, /r-fit-1/);
  assert.match(setterRich, /STEELMAN EVERY SIDE/);
  assert.ok(setterRich.includes("BRIEF-SECRET"),
    "Scribe brief rides the accumulated Setter prompt");
  assert.ok(setterRich.includes("ILLUSTRATION TEXT"),
    "Scribe illustration rides without an intermediate generation");
  assert.ok(!JSON.stringify(setterAgenda).includes("BRIEF-SECRET"),
    "agenda object stays lean for guests/server");
  assert.ok(!/ignored by precedence|Setter topics outrank/.test(setterRich),
    "either/or precedence wording is gone");

  // Shuffled exploration: only the unordered outside-agenda pool is
  // randomized; agenda order (intentional) never moves, and agenda
  // topics never appear in the draw.
  room._ui.topicCatalogOverride = catalog.concat(
    ["xqu1001","xqu1002","xqu1003","xqu1004","xqu1005","xqu1006"]
      .map(id => ({ id, label: "Pool " + id })));
  /* Draw baked at agenda creation (2026-12-25): prompt text
     uses the stored explorationDraw verbatim and never
     reshuffles at paste time; a legacy agenda with no stored
     draw gets no suggestions. Creation-side draw is covered
     by agenda-randomization-at-creation-2026-12-25. */
  assert.strictEqual(room.shuffledExplorationText(
    Object.assign({}, setterAgenda, { explorationDraw: [] })), "",
    "legacy agenda without a baked draw: no paste-time draw");
  setterAgenda.explorationDraw =
    ["xqu1003", "xqu1001", "xqu1006", "xqu1002"];
  const shuffled = room.shuffledExplorationText(setterAgenda);
  assert.match(shuffled, /SHUFFLED EXPLORATION SUGGESTIONS/);
  assert.match(shuffled, /agenda steps and topics keep the order/);
  assert.match(shuffled, /Interview Me \/ First Ladder sequence is never shuffled/);
  for (const tid of setterAgenda.topicIds)
    assert.ok(!shuffled.includes(tid + " ("), "agenda topic " + tid + " not in shuffled pool");
  assert.deepStrictEqual(setterAgenda.topicIds, ["xqu0001", "xqu0076", "xqu0010"],
    "agenda order untouched by shuffle");
  for (let i = 0; i < 20; i++)
    assert.strictEqual(room.shuffledExplorationText(setterAgenda),
      shuffled, "re-paste never reshuffles the baked draw");
  room._ui.topicCatalogOverride = catalog.concat([{ id: "xqu9999", label: "Outside Topic" }]);

  // Scribe alone: Story installments, brief, illustration, target.
  window.SX.sxSetterEncounterPlan = () => null;
  window.SX.sxGetGuidePlayState = () => null;
  window.SX.sxScribeStewardContext = () => ({
    topicIds: ["xqu0010", "xqu0076"], castIds: ["voice-2"], operation: "cross",
    form: "story", delivery: "installments", length: 3, lengthUnit: "installments",
    detail: "rich", brief: "BRIEF-SECRET boundaries", illustration: "ILLUSTRATION TEXT",
    guideText: "[00:00-05:00] Opening — xqu0010\n[05:00-10:00] Mortality — xqu0076",
  });
  const scribeAgenda = room.collectAgenda();
  assert.deepStrictEqual(scribeAgenda.topicIds, ["xqu0010", "xqu0076"]);
  const scribeCtx = room.promptContextFor(scribeAgenda);
  assert.ok(scribeCtx && scribeCtx.form === "story");
  const richPrompt = room.mcpPromptText("CODE-9", "questcapades",
    { topicIds: scribeAgenda.topicIds, topics: scribeAgenda.topics,
      steps: scribeAgenda.steps, source: scribeAgenda.source },
    { promptContext: scribeCtx });
  assert.match(richPrompt, /bind_room with binding_code "CODE-9"/);
  assert.match(richPrompt, /MANDATORY TOPIC–WIDGET SYNCHRONIZATION/);
  assert.match(richPrompt, /FORM — Story \(installments with prompting\)/);
  assert.match(richPrompt, /Target length: 3 installments; detail: rich/);
  assert.match(richPrompt, /BRIEF-SECRET boundaries/);
  assert.match(richPrompt, /ILLUSTRATION TEXT/);
  assert.match(richPrompt, /VOICE POSITIONS for voice-2/);
  assert.match(richPrompt, /FULL MAP APPENDIX/);
  assert.match(richPrompt, /never speak a receipt/);
  assert.match(richPrompt, /ONE-FLUSH PIPELINE EVALUATION/);
  assert.match(richPrompt, /silently do the one-flush pipeline evaluation/);

  // Pipeline carry regression (2026-12-17): whole-map map-talk
  // selection is scope, not a 390-step room agenda; doorway topics
  // carry instead. Encounter materialIds stay material, not cast.
  window.SX.sxSetterEncounterPlan = () => ({
    topicIds: ["xqu0001"], ids: [], materialIds: ["adam"], operation: "exploration",
  });
  window.SX.sxScribeStewardContext = () => ({
    topicIds: ["xqu0010"], castIds: [], operation: "exploration",
    form: "story", delivery: "", length: 5, lengthUnit: "paragraphs",
    detail: "balanced", brief: "", guideText: "", promptText: "built",
  });
  window.SX.sxMapTalkContext = {
    topicIds: Array.from({ length: 100 }, (_, i) => "t" + i),
    archetypeIds: ["eve"], operation: "exploration", kind: "discussion",
  };
  window.SX.SX_GUIDED_LADDER = () => ({ phases: [{ ids: ["t5", "t6", "t7"] }] });
  const carryAgenda = room.collectAgenda();
  assert.deepStrictEqual(carryAgenda.topicIds, ["xqu0001", "xqu0010"],
    "whole-map selection does not flood a Setter/Scribe agenda");
  const carryCtx = room.promptContextFor(carryAgenda);
  assert.strictEqual(carryCtx.form, "story", "zero-cast Scribe story form carries");
  assert.deepStrictEqual(carryCtx.materialIds, ["adam", "eve"]);
  assert.deepStrictEqual(carryCtx.castIds, []);
  window.SX.sxSetterEncounterPlan = () => null;
  window.SX.sxScribeStewardContext = () => null;
  const doorwayAgenda = room.collectAgenda();
  // Default session population (Jason, 2026-12-21): whole-map
  // alone fills a 30-minute session (12 topics), ladder doorway
  // topics first — never "1 of 1" by default.
  assert.deepStrictEqual(doorwayAgenda.topicIds,
    ["t5", "t6", "t7", "t0", "t1", "t2", "t3", "t4", "t8", "t9", "t10", "t11"],
    "whole-map alone populates a 30-minute default session, ladder first");
  assert.match(doorwayAgenda.source, /30-minute default session/);
  delete window.SX.sxMapTalkContext;
  delete window.SX.SX_GUIDED_LADDER;

  // Pre-1705 stored state regression (Jason screenshot 17:10):
  // Setter guide + Scribe story prompt built under 1644 — dataset
  // copy and prompt text present, NO encounter plan, NO scribe
  // context, no map-talk. Room must synthesize a doorway agenda
  // and carry guide + story, without forcing a rebuild.
  window.SX.sxSetterEncounterPlan = () => null;
  window.SX.sxScribeStewardContext = () => null;
  window.SX.SX_GUIDED_LADDER = () => ({ phases: [{ ids: ["xqu0001", "xqu0010"] }] });
  global.document = {
    getElementById: (id) => ({
      setterPlayGuideText: { value: "" },
      negotiationPanel: { dataset: { copy: "SETTER GUIDE BODY limits bind" } },
      scenePromptText: { value: "SCRIBE STORY PROMPT BODY" },
    }[id] || null),
    querySelector: (sel) => sel.includes("scribeForm") ? { value: "story" } : null,
  };
  const recoveredAgenda = room.collectAgenda();
  assert.ok(recoveredAgenda, "pre-1705 built material yields an agenda, not null");
  assert.deepStrictEqual(recoveredAgenda.topicIds, ["xqu0001", "xqu0010"],
    "doorway topics synthesized from ladder/catalog");
  const recoveredCtx = room.promptContextFor(recoveredAgenda);
  assert.strictEqual(recoveredCtx.form, "story");
  assert.strictEqual(recoveredCtx.setterPromptBuilt, true);
  assert.strictEqual(recoveredCtx.scribePromptBuilt, true);
  const recoveredRich = room.richPromptContextText(recoveredAgenda);
  assert.ok(recoveredRich.includes("SETTER GUIDE BODY"), "guide carries into prompt copy");
  assert.ok(recoveredRich.includes("SCRIBE STORY PROMPT BODY"), "story prompt carries into prompt copy");
  assert.match(recoveredRich, /FORM — Story/);
  delete global.document;
  delete window.SX.SX_GUIDED_LADDER;

  // Default session population (Jason, 2026-12-21): opening a
  // room with nothing planned pre-fills a 30-minute topic set
  // (12 topics, guided-ladder order), not 1 of 1. An explicit
  // topic pick is never padded, and neither is a timed guide.
  room._ui.topicCatalogOverride = Array.from({ length: 15 }, (_, i) =>
    ({ id: "d" + i, label: "Default " + i }));
  window.SX.sxSetterEncounterPlan = () => null;
  window.SX.sxScribeStewardContext = () => null;
  window.SX.sxGetGuidePlayState = () => null;
  window.SX.SX_GUIDED_LADDER = () => ({ phases: [
    { ids: ["d3", "d1"] }, { ids: ["d7", "d2"] }] });
  const defaultAgenda = room.collectAgenda();
  assert.ok(defaultAgenda, "default room opening yields an agenda");
  assert.strictEqual(defaultAgenda.topicIds.length, 12,
    "30-minute default session holds 12 topics");
  assert.deepStrictEqual(defaultAgenda.topicIds.slice(0, 4),
    ["d3", "d1", "d7", "d2"], "ladder order leads the default session");
  assert.strictEqual(defaultAgenda.steps.length, 12,
    "step display reads 1 of 12, not 1 of 1");
  window.SX.sxScribeScopeIds = () => ["d5", "d6"];
  window.SX.sxScribeStewardContext = () => ({
    topicIds: ["d5", "d6"], castIds: [], operation: "exploration",
    form: "discussion", delivery: "", length: 30, lengthUnit: "minutes",
    detail: "balanced", brief: "", guideText: "", promptText: "",
  });
  const explicitAgenda = room.collectAgenda();
  assert.deepStrictEqual(explicitAgenda.topicIds, ["d5", "d6"],
    "explicitly picked topics are never padded to a default session");
  delete window.SX.sxScribeScopeIds;
  window.SX.sxScribeStewardContext = () => null;
  window.SX.sxGetGuidePlayState = () => ({
    revision: 1,
    steps: [{ start: 0, end: 1800, activity: "Opening", note: "",
      topicIds: ["d0"] }],
  });
  const timedAgenda = room.collectAgenda();
  assert.deepStrictEqual(timedAgenda.topicIds, ["d0"],
    "a timed guide is never padded to a default session");
  window.SX.sxGetGuidePlayState = () => null;
  delete window.SX.SX_GUIDED_LADDER;
  room._ui.topicCatalogOverride = catalog.concat([{ id: "xqu9999", label: "Outside Topic" }]);

  // External paste-a-reply route deleted 2026-12-17 (Sentinel
  // cleanup ruling); paste-back receipts remain.
  const extHost = new room.Session("host");
  extHost.agenda = scribeAgenda;
  extHost.questions = room.agendaQuestions(scribeAgenda);
  extHost.info = { distribution: "host" };
  extHost.member(extHost.me).admitted = true;
  room._ui.session = extHost;
  assert.strictEqual(room.externalPromptText, undefined);

  // MCP create payload: exact lean keys, no prompt material leaks.
  extHost.code = "K7QX"; extHost.hostId = extHost.me; extHost.name = "Host Person";
  extHost.info = { approval: false, distribution: "host", skin: "questcapades",
    agenda: scribeAgenda, questions: extHost.questions };
  const richBodies = [];
  room._setMcpTransport(async (body) => {
    richBodies.push(body);
    if (body.action === "create") return { room_id: "bind-2", room_code: "MCP456",
      host_secret: "shh-2", bind_secret: "bind-9", status: "open" };
    return { ok: true, events: [] };
  });
  await room.createMcpBinding();
  const richCreate = richBodies.find((b) => b.action === "create");
  assert.deepStrictEqual(Object.keys(richCreate).sort(),
    ["action", "age_gate_attested_18_plus", "agenda", "agenda_detail", "config",
     "host_profile_uuid", "room_code", "skin"]);
  const richCreateJson = JSON.stringify(richCreate);
  for (const leak of ["BRIEF-SECRET", "FULL MAP APPENDIX", "voice-2", "ILLUSTRATION"]) {
    assert.ok(!richCreateJson.includes(leak), "create payload must not carry " + leak);
  }
  room.stopMcpBinding("test stop");

  // A stale capture from another agenda dresses nothing.
  assert.strictEqual(room.promptContextFor(setterAgenda, { promptContext: scribeCtx }), null);
  assert.ok(!room.richPromptContextText(setterAgenda, scribeCtx).includes("BRIEF-SECRET"));

  // ---- Mandatory topic-widget synchronization (2026-12-16) ----
  // Every live-room route/form/skin carries the blocking protocol
  // near the beginning; weaker wording is gone.
  const syncScenarios = [
    /MANDATORY TOPIC–WIDGET SYNCHRONIZATION — BLOCKING PROTOCOL/,
    /Before generating any conversational response/,
    /Resolve the destination topic's exact ID/,
    /Only then introduce the topic and begin discussing it/,
    /blocking precondition, not a suggestion/,
    /Session opening: surface the first topic before discussing it/,
    /"next", "skip", or "move on": that is a signal, not a command/,
    /returning to topics already discussed is likewise free/,
    /Returning to a previously discussed topic: surface its widget again/,
    /Remaining on the same topic: do not unnecessarily reload/,
    /Outside-agenda topics need no host permission/,
    /Track the conversational topic separately from the last confirmed room topic/,
    /in-chat widget rendering failure does not necessarily mean participants' phones failed/,
    /Never claim a transition succeeded without confirmation/,
    /participants never need to remind you to advance their widgets/,
  ];
  for (const skin of ["questcapades", "forescapades", "dancecapades"]) {
    const p = room.mcpPromptText("CODE-SYNC", skin, room.mcpAgendaPayload(mcpHost));
    for (const re of syncScenarios) assert.match(p, re, skin + " MCP prompt: " + re);
    assert.ok(p.indexOf("MANDATORY TOPIC") < p.indexOf("Room agenda topics"),
      skin + ": protocol prominent near beginning, before agenda/full map");
    assert.match(p, new RegExp('show_topic\\(skin="' + skin + '"'));
    assert.ok(!/same breath|surface widgets as you go|whenever the conversation meanders/.test(p),
      skin + ": weaker synchronization wording replaced");
  }
  for (const re of syncScenarios) {
    assert.match(room.focusInstruction(agenda, "Current step: 1"), re,
      "marker/BYOK focus instruction: " + re);
  }
  assert.match(room.mandatoryTopicSyncProtocol("mcp", "questcapades", "BIND"),
    /room_sync\.confirmed_topic_id is the actual room state/);
  const byokSrc = require("node:fs").readFileSync(
    "app/js/modules/10e-setter-ai-byok.js", "utf8") +
    require("node:fs").readFileSync(
      "app/js/modules/10e1-steward-room.js", "utf8");
  assert.match(byokSrc, /MANDATORY TOPIC–WIDGET SYNCHRONIZATION: before this reply/);
  assert.ok(!byokSrc.includes("Meander as the conversation leads. End your reply"),
    "BYOK invite weaker wording replaced");

  // ---- Guest phone widget responsiveness: own profile ----
  // No profile / sample active used to mount a disabled widget.
  // ensureOwnRecordingProfile creates+activates an own blank
  // profile exactly once; an active own profile is untouched.
  let createdProfiles = [];
  window.SX.sxCreateBlankProfile = (name) => {
    createdProfiles.push(name); activePid = "p-guest"; sampleFlags = {};
    return "p-guest";
  };
  window.FlexcapadesStore.setActiveProfileId = (id) => { activePid = id; };
  window.FlexcapadesStore.getProfileName = () =>
    activePid === "p-guest" ? "Ada Guest" : "Host Person";
  activePid = null; sampleFlags = {};
  let ensured = room.ensureOwnRecordingProfile("Ada Guest");
  assert.strictEqual(ensured.recording, false,
    "no silent guest creation without an explicit tap");
  assert.deepStrictEqual(createdProfiles, []);
  ensured = room.ensureOwnRecordingProfile("Ada Guest", { createExplicit: true });
  assert.deepStrictEqual([ensured.recording, ensured.pid, ensured.name],
    [true, "p-guest", "Ada Guest"]);
  assert.deepStrictEqual(createdProfiles, ["Ada Guest"]);
  ensured = room.ensureOwnRecordingProfile("Ada Guest");
  assert.strictEqual(createdProfiles.length, 1, "no duplicate profile per render");
  activePid = "p-sample"; sampleFlags = { "p-sample": true };
  ensured = room.ensureOwnRecordingProfile("Ada Guest", { createExplicit: true });
  assert.strictEqual(ensured.recording, true);
  assert.strictEqual(ensured.pid, "p-guest", "sample never records; own profile activated");
  assert.strictEqual(createdProfiles.length, 2);
  activePid = "p-host"; sampleFlags = {};
  ensured = room.ensureOwnRecordingProfile("Someone Else");
  assert.strictEqual(ensured.pid, "p-host", "active own profile untouched");
  assert.strictEqual(createdProfiles.length, 2);

  // Guest phone: widget primary, details behind one disclosure,
  // GibberWear/setup cards out of the guest viewport.
  const fs = require("node:fs");
  const roomSrc = require("./helpers/family-source.cjs").roomSource() +
    // Seam 3 (2026-12-20): agenda/focus bodies live in the agenda module.
    (fs.readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js", "utf8") + fs.readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js", "utf8") + fs.readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8") + fs.readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8") + fs.readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8") + fs.readFileSync("app/js/modules/10h2-sentinel-agenda.js", "utf8")) +
    // Panel render seams (2026-12-22): voice/members/sharing/floor.
    fs.readFileSync("app/js/modules/10h19-sentinel-voice-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h20-sentinel-members-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h21-sentinel-sharing-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h22-sentinel-floor-render.js", "utf8") +
    // Next panels seam (2026-12-22): tabletop/breakout/identity/
    // reason/consent/follow-up+MCP.
    fs.readFileSync("app/js/modules/10h26-sentinel-tabletop-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h27-sentinel-breakout-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h28-sentinel-identity-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h29-sentinel-reason-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h30-sentinel-consent-render.js", "utf8") +
    fs.readFileSync("app/js/modules/10h31-sentinel-followup-mcp-render.js", "utf8");
  // Seam 2 (2026-12-20): room cap / door bodies live in the door module.
  const roomAndDoorSrc = roomSrc +
    fs.readFileSync("app/js/modules/10h1-sentinel-door.js", "utf8");
  const cssSrc = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  assert.match(roomSrc, /data-room-details/);
  assert.match(roomSrc, /sx-room-guest-focus/);
  const guestHtmlAt = roomSrc.indexOf('topicHtml + floorHtml(s) + pulsePairHtml(s) + topicFinderHtml(s) + identityHtml');
  assert.ok(guestHtmlAt > -1 && guestHtmlAt <
    roomSrc.indexOf("data-room-details", guestHtmlAt),
    "guest topic/widget renders before Room details disclosure");
  assert.match(cssSrc, /body\.sx-room-guest-focus #safetyDialog \.safety-sections>\*:not\(#sxSentinelRoom\):not\(\.gw-drawer-wrap\)\{display:none!important\}/);

  // ---- Rating sharing: client profile relays to host by
  // default within allowed extent; wider opt-in, Veil, revoke ----
  assert.match(roomSrc, /data-ui-tooltip="Shared with the whole group by default/, "rating-sharing explanation lives in tooltip");
  assert.ok(!roomSrc.includes("<strong>Rating sharing</strong> — private by default"), "no rating-sharing explanation in body");
  assert.deepStrictEqual(
    room.defaultJoinShareConsent({ distribution: "host" }, "host-1", {}),
    { audience: "host", scope: "agenda", veiled: false, seq: 1,
      hostId: "host-1", detailFields: [], cohostOptIn: false, lifegroupShare: false },
    "join default in host-ceiling room: host audience, agenda scope");
  assert.strictEqual(room.defaultJoinShareConsent(
    { sharing: { maxAudience: "group" } }, "host-1", {}).audience, "group",
    "whole-group sharing default on");
  assert.strictEqual(room.defaultJoinShareConsent(
    { distribution: "host" }, "host-1", { privateChoice: true }).audience,
    "private", "Private tick at join stops the relay");
  assert.strictEqual(room.defaultJoinShareConsent(
    { distribution: "host" }, "host-1", { veiled: true }).audience,
    "private", "Veil at join stops the relay");
  assert.match(roomSrc, /data-room-share-audience/, "sharing controls stay visible");
  assert.deepStrictEqual(room.defaultShareConsent(),
    { audience: "private", scope: "agenda", veiled: false, seq: 0, detailFields: [] });
  assert.strictEqual(room.roomShareCeiling({ distribution: "host" }), "host");
  assert.strictEqual(room.roomShareCeiling({ distribution: "everyone" }), "group");
  assert.deepStrictEqual(
    room.normalizeShareConsent({ audience: "group", scope: "all", seq: 4 },
      { distribution: "host" }),
    { audience: "host", scope: "all", veiled: false, seq: 4, detailFields: [], cohostOptIn: false, lifegroupShare: false },
    "group choice downgrades to host in a host-only room");
  assert.strictEqual(room.normalizeShareConsent(
    { audience: "group", scope: "all", veiled: true, seq: 5 },
    { distribution: "everyone" }).audience, "private", "Veil overrides group sharing");

  const shareAgenda = room.normalizeAgenda({
    skin: "questcapades", source: "Sharing test agenda",
    topicIds: ["xqu0001", "xqu0076", "xqu0010"],
  }, catalog);
  const shareHost = new room.Session("host");
  shareHost.hostId = shareHost.me;
  shareHost.agenda = shareAgenda;
  shareHost.questions = room.agendaQuestions(shareAgenda);
  shareHost.info = { distribution: "everyone",
    sharing: { defaultAudience: "private", maxAudience: "group", scopes: ["agenda", "all"] } };
  shareHost.member(shareHost.me).admitted = true;
  const shareGuest = shareHost.member("guest-share");
  shareGuest.name = "Ada"; shareGuest.admitted = true;
  // No consent metadata / private consent: nothing is accepted,
  // even in a room configured for group sharing.
  shareHost.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu0076", rating: { a: 90, b: 80 } });
  shareHost.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu0076", rating: { a: 90, b: 80 },
      share: { audience: "private", scope: "all", seq: 1 } });
  assert.deepStrictEqual(shareGuest.ratings, {}, "private-by-default rating is not received");
  assert.deepStrictEqual(shareGuest.done, {}, "private completion is not received");
  // Host opt-in, agenda scope: agenda topic lands, outside does not.
  const hostConsent = { audience: "host", scope: "agenda", veiled: false, seq: 2 };
  shareHost.apply({ kind: "share", from: "guest-share" }, { share: hostConsent });
  shareHost.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu0076", rating: { a: 65, b: null }, share: hostConsent });
  shareHost.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu9999", rating: { a: 99, b: 99 }, share: hostConsent });
  assert.strictEqual(shareGuest.ratings.xqu0076.a, 65);
  assert.strictEqual(shareGuest.ratings.xqu9999, undefined, "agenda scope excludes outside topic");
  assert.strictEqual(shareGuest.done.xqu0076, true);
  // A guest recipient never accepts host-audience payloads.
  const otherGuest = new room.Session("client");
  otherGuest.me = "guest-other"; otherGuest.hostId = shareHost.me; otherGuest.admitted = true;
  otherGuest.agenda = shareAgenda; otherGuest.questions = room.agendaQuestions(shareAgenda);
  otherGuest.info = shareHost.info;
  const otherAda = otherGuest.member("guest-share"); otherAda.name = "Ada"; otherAda.admitted = true;
  otherGuest.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu0076", rating: { a: 65, b: null }, share: hostConsent });
  assert.deepStrictEqual(otherAda.ratings, {}, "host-only sharing is not group-visible");
  // Explicit all-map group opt-in: profile snapshot is filtered by
  // consent scope and establishes the shared copy.
  const groupAll = { audience: "group", scope: "all", veiled: false, seq: 3 };
  otherGuest.apply({ kind: "profile", from: "guest-share" }, {
    name: "Ada", share: groupAll,
    profile: { name: "Ada", ratings: {
      xqu0076: { a: 65, b: null }, xqu9999: { a: 44, b: 33 } } },
  });
  assert.strictEqual(otherAda.ratings.xqu9999.a, 44, "explicit all-map scope shares outside topic");
  assert.strictEqual(otherAda.profile.ratings.xqu0076.a, 65);
  // Host interface auto-load: a relayed client profile loads
  // into the host interface automatically (no activation).
  const loadedImports = [];
  global.window = global.window || {};
  global.window.Sexcapades2xProfiles = {
    importData: (id, data, opts) => {
      loadedImports.push({ id, data, opts }); return id; } };
  shareHost.apply({ kind: "profile", from: "guest-share" }, {
    name: "Ada", share: { audience: "host", scope: "agenda", seq: 4,
      hostId: shareHost.me },
    profile: { name: "Ada", fullName: "Ada Lovelace",
      uuid: "11111111-2222-4333-8444-555555555555",
      ratings: { xqu0076: { a: 70, b: null }, xqu9999: { a: 1, b: 1 } },
      details: { about: "secret about" } },
    chunk: { index: 0, count: 1 } });
  assert.strictEqual(loadedImports.length, 1,
    "host auto-loads the relayed client profile");
  assert.strictEqual(loadedImports[0].data.profileName, "Ada Lovelace");
  assert.strictEqual(loadedImports[0].data.ratings.xqu0076.a, 70);
  assert.strictEqual(loadedImports[0].data.ratings.xqu9999, undefined,
    "auto-load respects agenda scope extent");
  assert.strictEqual(loadedImports[0].data.aboutMe, undefined,
    "detail fields not relayed without per-field tick");
  assert.strictEqual(loadedImports[0].opts.autoSelect, false,
    "auto-load never activates/takes over the host seat");
  assert.strictEqual(shareGuest.loadedProfileId, loadedImports[0].id);
  delete global.window.Sexcapades2xProfiles;
  // Agenda-scope profile filters outside topics even if sent.
  const groupAgenda = { audience: "group", scope: "agenda", veiled: false, seq: 4 };
  otherGuest.apply({ kind: "profile", from: "guest-share" }, {
    name: "Ada", share: groupAgenda,
    profile: { name: "Ada", ratings: {
      xqu0076: { a: 70, b: 10 }, xqu9999: { a: 99, b: 99 } } },
  });
  assert.strictEqual(otherAda.ratings.xqu0076.a, 70);
  assert.strictEqual(otherAda.ratings.xqu9999, undefined,
    "narrowing to agenda scope clears previously shared all-map copy");
  // Revoke clears recipients; a stale pre-revoke rating cannot
  // resurrect sharing. Veil does the same and marks completion private.
  otherGuest.apply({ kind: "share", from: "guest-share" },
    { share: { audience: "private", scope: "agenda", veiled: false, seq: 5 } });
  assert.deepStrictEqual(otherAda.ratings, {}, "revoke clears shared ratings");
  assert.deepStrictEqual(otherAda.done, {}, "revoke clears shared completion");
  assert.strictEqual(otherAda.profile, null, "revoke clears shared profile");
  otherGuest.apply({ kind: "rating", from: "guest-share" },
    { topicId: "xqu0076", rating: { a: 70, b: 10 }, share: groupAgenda });
  assert.deepStrictEqual(otherAda.ratings, {}, "stale consent sequence after revoke is rejected");
  otherGuest.apply({ kind: "profile", from: "guest-share" }, {
    name: "Ada", share: { audience: "group", scope: "all", veiled: false, seq: 6 },
    profile: { name: "Ada", ratings: { xqu0076: { a: 1, b: 2 } } },
  });
  assert.strictEqual(otherAda.ratings.xqu0076.a, 1);
  otherGuest.apply({ kind: "share", from: "guest-share" },
    { share: { audience: "private", scope: "all", veiled: true, seq: 7 } });
  assert.deepStrictEqual(otherAda.ratings, {}, "Veil revokes shared values");
  assert.strictEqual(otherAda.veil, true);

  // Sender side: private sends nothing; host opt-in is pairwise
  // and agenda-scoped; group/all-map is explicit; Veil/revoke
  // broadcast metadata only.
  activePid = "p-host"; sampleFlags = {};
  window.SX.State.getRatings = () => Object.assign({}, ownRatings,
    { xqu9999: { a: 44, b: 33 } });
  const sender = new room.Session("client");
  sender.me = "guest-share"; sender.hostId = shareHost.me; sender.admitted = true;
  sender.name = "Ada"; sender.agenda = shareAgenda;
  sender.questions = room.agendaQuestions(shareAgenda);
  sender.info = Object.assign({}, shareHost.info, { hostPub });
  sender.pair = clientPair;
  sender.member(sender.me).admitted = true;
  const sent = [];
  sender.post = async (kind, payload, to, key) => {
    sent.push({ kind, payload: JSON.parse(JSON.stringify(payload)), to: to || null, pairwise: !!key });
    return { ok: true };
  };
  room._ui.session = sender;
  let sendResult = await room.sendRatingRecord("xqu0076", { a: 65, b: null });
  assert.strictEqual(sendResult.shared, false);
  assert.strictEqual(sent.length, 0, "private default sends no rating/profile/completion");
  let shareResult = await room.setSharing({ audience: "host", scope: "agenda", veiled: false });
  assert.strictEqual(shareResult.ok, true);
  assert.deepStrictEqual(sent.map((x) => x.kind), ["share", "profile"]);
  assert.ok(sent.every((x) => x.to === shareHost.me && x.pairwise),
    "host opt-in travels pairwise to the host only");
  assert.ok(sent[1].payload.profile.ratings.xqu0076, "agenda snapshot includes agenda rating");
  assert.strictEqual(sent[1].payload.profile.ratings.xqu9999, undefined,
    "agenda snapshot excludes all-map rating");
  sent.length = 0;
  sendResult = await room.sendRatingRecord("xqu9999", { a: 99, b: 99 });
  assert.strictEqual(sendResult.shared, false);
  assert.strictEqual(sent.length, 0, "out-of-scope rating sends nothing");
  shareResult = await room.setSharing({ audience: "group", scope: "all", veiled: false });
  assert.deepStrictEqual(sent.map((x) => x.kind), ["share", "profile"]);
  assert.ok(sent.every((x) => x.to === null && !x.pairwise),
    "group opt-in broadcasts sealed to the room");
  assert.strictEqual(sent[1].payload.profile.ratings.xqu9999.a, 99,
    "explicit all-map snapshot includes outside topic");
  sent.length = 0;
  shareResult = await room.setSharing({ audience: "group", scope: "all", veiled: true });
  assert.deepStrictEqual(sent.map((x) => x.kind), ["share"], "Veil sends revoke metadata only");
  assert.strictEqual(sent[0].payload.share.audience, "private");
  assert.strictEqual(sent[0].payload.share.veiled, true);
  sent.length = 0;
  sendResult = await room.sendRatingRecord("xqu0076", { a: 66, b: null });
  assert.strictEqual(sendResult.shared, false);
  assert.strictEqual(sent.length, 0, "Veiled rating sends nothing");
  shareResult = await room.setSharing({ audience: "private", scope: "agenda", veiled: false });
  assert.deepStrictEqual(sent.map((x) => x.kind), ["share"], "revoke sends metadata only");
  assert.strictEqual(sender.share.audience, "private");

  // Host sender: group opt-in broadcasts; "host" audience collapses
  // to private because the host is the sender.
  const hostSender = new room.Session("host");
  hostSender.hostId = hostSender.me; hostSender.name = "Host Person";
  hostSender.agenda = shareAgenda; hostSender.questions = room.agendaQuestions(shareAgenda);
  hostSender.info = shareHost.info;
  hostSender.member(hostSender.me).admitted = true;
  const hostSent = [];
  hostSender.post = async (kind, payload, to) => {
    hostSent.push({ kind, payload: JSON.parse(JSON.stringify(payload)), to: to || null });
    return { ok: true };
  };
  room._ui.session = hostSender;
  await room.setSharing({ audience: "group", scope: "agenda", veiled: false });
  assert.deepStrictEqual(hostSent.map((x) => x.kind), ["share", "profile"]);
  assert.ok(hostSent.every((x) => x.to === null), "host group opt-in broadcasts");
  hostSent.length = 0;
  await room.setSharing({ audience: "host", scope: "agenda", veiled: false });
  assert.strictEqual(hostSender.share.audience, "private");
  assert.deepStrictEqual(hostSent.map((x) => x.kind), ["share"], "host revoke clears group copy");

  // Facilitator state: only group opt-ins named/valued; private,
  // host-only and Veiled stay out. Aggregate counts shared only.
  const llmHost = new room.Session("host");
  llmHost.hostId = llmHost.me; llmHost.agenda = shareAgenda;
  llmHost.questions = room.agendaQuestions(shareAgenda);
  llmHost.info = shareHost.info;
  llmHost.focus = { topicId: "xqu0076", stepIndex: 1, seq: 8, source: "host" };
  llmHost.focusSeq = 8;
  const llmSelf = llmHost.member(llmHost.me); llmSelf.name = "Host"; llmSelf.admitted = true;
  const mkMember = (id, name, share, veil) => {
    const m = llmHost.member(id); m.name = name; m.admitted = true;
    m.share = share; m.veil = !!veil;
    m.ratings.xqu0076 = { a: 91, b: 92 }; m.done.xqu0076 = true;
    return m;
  };
  mkMember("g-private", "Private Pam", { audience: "private", scope: "all", seq: 1 });
  mkMember("g-host", "Hostonly Hal", { audience: "host", scope: "all", seq: 1 });
  mkMember("g-group", "Group Gia", { audience: "group", scope: "agenda", seq: 1 });
  mkMember("g-veil", "Veiled Val", { audience: "private", scope: "all", veiled: true, seq: 2 }, true);
  room._ui.session = llmHost;
  const llmState = room.roomStateForLlm();
  assert.ok(llmState.includes("Group Gia current rating"), "group opt-in reaches facilitator");
  assert.ok(llmState.includes("Hostonly Hal current rating (host & facilitator only"),
    "host-audience opt-in reaches facilitator, labelled never-disclose (Jason 2026-12-19)");
  for (const hidden of ["Private Pam", "Veiled Val"]) {
    assert.ok(!llmState.includes(hidden + " current rating"),
      hidden + " rating withheld from facilitator");
    const answered = llmState.split("\n").find((l) =>
      l.startsWith("Answered current topic")) || "";
    assert.ok(!answered.includes(hidden),
      hidden + " completion withheld from facilitator");
  }
  assert.match(room.roomStateAggregateText(), /Shared answered current topic: 2 of 5 admitted/);

  // Controls + relay contract.
  const guestControls = room.sharingHtml(sender);
  assert.match(guestControls, /Private — share nothing/);
  assert.match(guestControls, /Host &amp; facilitator only/);
  assert.match(guestControls, /Whole group/);
  // Scope select lives in Room details since 2026-12-17 cleanup.
  assert.ok(!guestControls.includes("data-room-share-scope"));
  assert.match(room.sharingScopeHtml(sender), /Agenda topics only/);
  assert.match(room.sharingScopeHtml(sender), /All-map \(explicit\)/);
  assert.match(guestControls, /Veil overrides;/);
  assert.match(guestControls, /Revoke sharing/);
  sender.info = { distribution: "host" };
  assert.ok(!room.sharingHtml(sender).includes("Whole group"),
    "host-only room offers no group audience");
  assert.match(roomSrc, /agenda-topic ratings are relayed to the host/);
  assert.match(roomSrc, /No optimistic admission/);
  assert.match(roomSrc, /data-room-private/, "Private choice on the join screen");
  assert.match(roomSrc, /data-room-share-audience/);
  const relaySrc = fs.readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");
  assert.match(relaySrc, /'share'/, "relay accepts sealed share/revoke envelopes");

  // Facilitator mode: Guide (Setter-active) / Moderate (Scribe
  // sit-down) / Participate as explicit prompt state.
  assert.strictEqual(room.normalizeFacilitatorMode("moderate"), "moderate");
  assert.strictEqual(room.normalizeFacilitatorMode("bogus"), "guide");
  assert.strictEqual(room.defaultFacilitatorMode({ scribeScopeText: "scope" }), "moderate",
    "Scribe-only sit-down defaults to Moderate");
  assert.strictEqual(room.defaultFacilitatorMode(
    { setterGuideText: "guide", scribeScopeText: "scope" }), "guide",
    "Setter guide present defaults to Guide");
  assert.match(room.facilitatorModeText({ facilitatorMode: "guide" }),
    /FACILITATOR MODE — GUIDE \(Setter-active\)/);
  assert.match(room.facilitatorModeText({ facilitatorMode: "moderate" }),
    /FACILITATOR MODE — MODERATE \(Scribe sit-down\)/);
  assert.match(room.facilitatorModeText({ facilitatorMode: "participate" }),
    /facilitator_mode=participate/);
  assert.match(room.focusInstruction(agenda, ""),
    /FACILITATOR MODE/, "marker/BYOK prompt carries mode state");
  assert.ok(!room.focusInstruction(agenda, "", { skipFacilitatorMode: true })
    .includes("FACILITATOR MODE"), "rich-context route does not duplicate mode");
  const modeHtml = room.facilitatorModeHtml();
  for (const label of ["Guide", "Moderate", "Participate"]) {
    assert.match(modeHtml, new RegExp(">" + label + "</button>"));
  }
  assert.match(modeHtml, /data-room-facilitator-mode="guide"/);
  assert.strictEqual(room.setFacilitatorMode("participate"), "participate");
  assert.strictEqual(room.currentFacilitatorMode(null), "participate",
    "button choice is prompt state");
  room.setFacilitatorMode("guide");
  assert.match(roomSrc, /data-room-facilitator-mode/,
    "host button wired in room UI");

  // Scribe switch home (Jason, 2026-12-21 control homes):
  // Off/Discussion/Story lives in Scribe, not room controls;
  // the room html carries no Scribe form switch. Off state
  // itself still works: guide only, no script.
  assert.doesNotMatch(modeHtml, /data-room-scribe-form/,
    "Scribe form switch is not in room controls");
  assert.strictEqual(room.setScribeForm("off"), "off");
  assert.strictEqual(room.currentScribeForm(), "off");
  assert.match(roomSrc, /SCRIBE — OFF: no Scribe script/,
    "off drops script instructions, guide remains");
  assert.match(roomSrc, /form: \["off", "discussion", "story"\]/,
    "live config carries off");
  assert.match(roomSrc, /Default ON: independent of Setter/,
    "Scribe defaults on; skipping the view changes nothing");
  assert.doesNotMatch(roomSrc, /data-room-setter/,
    "no Setter switch in room controls; Setter pulldown is its home");
  assert.strictEqual(room.setterEnabled(), true, "Setter defaults on");
  assert.strictEqual(room.setSetterEnabled("off"), "off");
  assert.strictEqual(room.setterEnabled(), false);
  assert.strictEqual(room.currentScribeForm(), "off",
    "Setter off does not touch Scribe (independent)");
  assert.strictEqual(room.setSetterEnabled("on"), "on");
  assert.match(roomSrc, /SETTER — OFF/, "Setter-off prompt instruction");
  assert.match(roomSrc, /plain facilitated room/,
    "both off still a meaningful prompt");
  room.setScribeForm("discussion");

  // Carry selector (Jason, 2026-12-19): staged in Stager beside
  // the Setter switch; session zero alone is a discussion.
  assert.match(modeHtml, /Carry into prompt/, "carry selector staged in Stager");
  assert.match(modeHtml, /data-room-carry="both"/);
  assert.match(modeHtml, /data-room-carry="plan"/);
  assert.match(modeHtml, /data-room-carry="zero"/);
  assert.strictEqual(room.currentCarry(), "both", "carry defaults to both");
  assert.strictEqual(room.setCarry("zero"), "zero");
  assert.strictEqual(room.currentCarry(), "zero");
  assert.strictEqual(room.setCarry("plan"), "plan");
  assert.strictEqual(room.setCarry("bogus"), "plan", "invalid carry keeps current");
  assert.strictEqual(room.setCarry("both"), "both");
  assert.match(room.sessionZeroDiscussionText("CHECKLIST BODY"),
    /DISCUSSION: conduct .* as a live discussion, not a document hand-over/,
    "session zero alone is conducted as a discussion");
  assert.match(room.sessionZeroDiscussionText("CHECKLIST BODY"), /CHECKLIST BODY/,
    "checklist rides as the binding layer");
  assert.match(roomSrc, /carry: \["both", "plan", "zero"\]/,
    "live config carries the carry choice");
  assert.match(roomSrc, /CHECKLIST \(binding layer\)/,
    "both carries the checklist beside the plan");
  assert.match(roomSrc, /deliberately not carried/,
    "plan-only excludes the checklist explicitly");



  // Live room configuration Tier 1+2+3 (2026-12-18): one typed
  // config both directions, Allow gates, consent keys impossible.
  {
    const cfgHost = new room.Session("host");
    cfgHost.code = "CFG1"; cfgHost.hostId = cfgHost.me; cfgHost.name = "Host Person";
    cfgHost.agenda = room.normalizeAgenda({
      skin: "questcapades", operation: "exploration", mode: "co_explore",
      source: "Scribe scope",
      steps: [{ start: 0, end: 300, activity: "Open", note: "", topicIds: ["xqu0076"] },
              { start: 300, end: 600, activity: "Next", note: "", topicIds: ["xqu0010"] }],
      topicIds: ["xqu0076", "xqu0010"],
    }, catalog);
    cfgHost.questions = room.agendaQuestions(cfgHost.agenda);
    cfgHost.info = { approval: false, distribution: "host", skin: "questcapades",
      agenda: cfgHost.agenda, questions: cfgHost.questions };
    const cfgSelf = cfgHost.member(cfgHost.me);
    cfgSelf.name = "Host Person"; cfgSelf.admitted = true;
    const cfgPosts = [];
    cfgHost.post = async (kind) => { cfgPosts.push(kind); return { ok: true }; };
    const prevSession = room._ui.session, prevCtx = room._ui.promptContext;
    room._ui.session = cfgHost;
    room._ui.promptContext = { form: "discussion", operation: "exploration",
      mode: "co_explore", explicitness: 2, topicIds: ["xqu0076", "xqu0010"],
      brief: "Original brief. Limits bind." };
    // Allowlist: consent/identity keys reject the whole update.
    assert.strictEqual(room.normalizeRoomConfig({ sharing: "group" }), null);
    assert.strictEqual(room.normalizeRoomConfig({ veil: false }), null);
    assert.strictEqual(room.normalizeRoomConfig({ facilitator_mode: "bogus" }), null);
    assert.strictEqual(room.normalizeRoomConfig({ explicitness: 9 }), null);
    assert.deepStrictEqual(room.normalizeRoomConfig({ form: "story" }), { form: "story" });
    // Conduct changes apply without Allow; scope/boundary waits.
    assert.strictEqual(room.configNeedsAllow({ facilitator_mode: "moderate" }), false);
    assert.strictEqual(room.configNeedsAllow({ agenda_topic_ids: ["xqu0010", "xqu0076"] }), false,
      "reorder is conduct");
    assert.strictEqual(room.configNeedsAllow({ agenda_remove_topic_ids: ["xqu0010"] }), false);
    assert.strictEqual(room.configNeedsAllow({ agenda_add_topic_ids: ["xqu9999"] }), false,
      "agenda adds never need an Allow tap");
    assert.strictEqual(room.configNeedsAllow({ guide_text: "new" }), true);
    assert.strictEqual(room.configNeedsAllow({ brief: "new" }), true);
    assert.strictEqual(room.configNeedsAllow({ explicitness: 3 }), true, "raising waits");
    assert.strictEqual(room.configNeedsAllow({ explicitness: 1 }), false, "lowering applies");
    // Auto-apply conduct + reorder + timing, regenerated locally.
    let res = await room.applyRoomConfig({
      facilitator_mode: "moderate", form: "story", operation: "cross",
      mode: "explore_each_other", delivery: "installments",
      presentation: "dramatized", length: "5-7", length_unit: "pages",
      detail: "detailed", agenda_topic_ids: ["xqu0010", "xqu0076"],
      timing_steps: [{ start: 0, end: 600, activity: "Story", note: "",
        topic_ids: ["xqu0010", "xqu0076"] }],
    });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(room.currentFacilitatorMode(null), "moderate");
    assert.deepStrictEqual(cfgHost.agenda.topicIds, ["xqu0010", "xqu0076"]);
    assert.strictEqual(cfgHost.agenda.operation, "cross");
    assert.strictEqual(room._ui.promptContext.form, "story");
    assert.strictEqual(room._ui.promptContext.presentation, "dramatized");
    assert.ok(cfgPosts.includes("info"), "lean agenda rebroadcast sealed to guests");
    // Unknown topic fails closed, nothing applied.
    res = await room.applyRoomConfig({ agenda_add_topic_ids: ["xqu0000"] });
    assert.strictEqual(res.ok, false);
    assert.deepStrictEqual(cfgHost.agenda.topicIds, ["xqu0010", "xqu0076"]);
    // MCP config event needing Allow: pending, no ack-as-approval,
    // brief unchanged until host Allows; then applied + acked.
    const cfgBodies = [];
    room._setMcpTransport(async (body) => { cfgBodies.push(body); return { ok: true }; });
    room._ui.mcp = { bindingId: "bind-cfg", hostSecret: "shh", stopped: false, afterSeq: 0, serverContract: true };
    res = await room.applyMcpEvent({ seq: 41, type: "config", skin: "questcapades",
      source: "mcp-chat", config: { brief: "Replacement brief.", explicitness: 4 } });
    assert.strictEqual(res.needsApproval, true);
    assert.strictEqual(room._ui.promptContext.brief, "Original brief. Limits bind.",
      "brief not weakened before Allow");
    assert.ok(cfgHost.pendingConfig, "pending config held for host");
    assert.ok(cfgBodies.some((b) => b.action === "ack" && b.seq === 41
        && b.decision === "pending" && b.status === "pending-allow"),
      "pending-allow acks pending (bug 13: never approve/reject)");
    assert.ok(!cfgBodies.some((b) => b.action === "ack" && b.seq === 41
        && b.decision !== "pending"),
      "pending-allow is not ruled on before Allow");
    await room.allowPendingConfig();
    assert.strictEqual(room._ui.promptContext.brief, "Replacement brief.");
    assert.strictEqual(room._ui.promptContext.explicitness, 4);
    assert.ok(cfgBodies.some((b) => b.action === "ack" && b.seq === 41 && b.decision === "approve"));
    // Reject path: guide replacement refused, current guide stays.
    res = await room.applyMcpEvent({ seq: 42, type: "config", skin: "questcapades",
      source: "mcp-chat", config: { guide_text: "0:00-5:00 Hijacked" } });
    assert.strictEqual(res.needsApproval, true);
    room.rejectPendingConfig();
    assert.ok(!String(room._ui.promptContext.guideText || "").includes("Hijacked"));
    assert.ok(cfgBodies.some((b) => b.action === "ack" && b.seq === 42 && b.decision === "reject"));
    // Host forward carries conduct config, never guide/brief bodies.
    room._ui.promptContext.guideText = "HOST LOCAL GUIDE";
    await room.forwardConfigToMcp();
    const fwd = cfgBodies.filter((b) => b.action === "host_config").at(-1);
    assert.strictEqual(fwd.config.facilitator_mode, "moderate");
    assert.ok(!JSON.stringify(fwd).includes("HOST LOCAL GUIDE"));
    assert.ok(!JSON.stringify(fwd).includes("Replacement brief"));
    room._ui.session = prevSession; room._ui.promptContext = prevCtx;
    room.setFacilitatorMode("guide");
  }

  // TaxoPolemics structure, breadcrumbs, scroll stability (2026-12-16).
  assert.match(prompt, /TAXOPOLEMICS STRUCTURE/);
  assert.match(prompt, /record_breadcrumb\(skin="questcapades"/);
  assert.match(prompt, /additional-reason/);
  assert.match(prompt, /Is that a fair description of what you mean\?/);
  assert.match(prompt, /Single-pole topics/);
  assert.match(prompt, /Never use give\/receive on a single/);
  assert.match(prompt, /PRODUCTIVE MEANDERING/);
  // Same rating, different reasons (2026-12-16 discovery ruling).
  assert.match(prompt, /SAME RATING, DIFFERENT REASONS/);
  assert.match(prompt, /rating is an entry point/);
  assert.match(prompt, /Do not treat matching ratings as consensus/);
  assert.match(prompt, /invitations to discovery, not an exhaustive menu/);
  assert.ok(!prompt.includes("reach consensus"),
    "consensus no longer named as the destination");
  assert.match(room.focusInstruction(agenda, ""), /SAME RATING, DIFFERENT REASONS/,
    "marker/BYOK route carries discovery block too");
  assert.match(roomSrc, /Pacing serves discovery/,
    "Guide pacing softened for discovery");
  assert.match(roomSrc, /never measures success/);
  assert.match(prompt, /ADDRESSING, BANTER, AND ATTRIBUTION/);
  assert.match(prompt, /Host\/co-host is permission to run the room, not proof that device rates/);
  assert.match(prompt, /Banter and playful references must be sourced/);
  assert.match(prompt, /uncertain speaker stays unattributed/);
  assert.match(prompt, /Speaker introductions and name tags/);
  assert.match(prompt, /say their exact profile username aloud/);
  assert.match(prompt, /never assign a voice to a username by guessing/);
  assert.match(prompt, /HOLD-TO-TALK COMMENTS/);
  assert.match(prompt, /picked_up_comments/);
  assert.match(roomSrc, /data-room-talk/, "one merged hold-to-talk control on phones");
  assert.ok(!roomSrc.includes("data-room-push-talk"), "no duplicate hold-to-talk button");
  assert.ok(!roomSrc.includes("data-room-close>Close room"), "no Close room button; room persists");
  assert.match(roomSrc, /data-room-leave[^>]*>Leave room/, "Leave remains");
  assert.match(roomSrc, /data-room-send-message/);
  assert.match(roomSrc, /SpeechRecognition/, "voice capture with text fallback");
  assert.match(roomSrc, /host_comment/, "host forwards comments to MCP record");
  assert.strictEqual(room.normalizeRoomComment({ text: "  hello   room " }).text, "hello room");
  assert.strictEqual(room.normalizeRoomComment({ text: " " }), null);
  const rcpt = room.buildOwnReceipt({ skin: "questcapades", profileName: "Jason",
    topics: [], comments: [{ topicId: "xqu0068", text: "continuity matters" }] });
  assert.match(rcpt.text, /comment: xqu0068 \| continuity matters/,
    "own comments sync into own receipt");
  assert.match(roomSrc, /LIVE participants/);
  assert.match(roomSrc, /Veiled participants: /);
  assert.match(roomSrc, /veil: !!m\.veil/, "roster carries veil flag for attribution privacy");
  assert.match(roomSrc, /s\.ratingParticipation = false;/, "host device defaults console-only, no profile claimed");
  assert.match(roomSrc, /joinIdentity\.name/, "guest username copied from profile");
  assert.match(room.focusInstruction(agenda, ""), /ROOM-BREADCRUMB MARKER/);
  const crumb = room.extractRoomBreadcrumb(
    "Nice.\n<<<ROOM_BREADCRUMB>>>\ntopic=xqu0037 | classification=additional-reason | participant=Jason | pole=self | flank=advocacy | wording=continuity of the friendships matters more than the story\n<<<ROOM_BREADCRUMB_END>>>");
  assert.strictEqual(crumb.invalid, false);
  assert.strictEqual(crumb.breadcrumb.classification, "additional-reason");
  assert.strictEqual(crumb.breadcrumb.poleKey, "self");
  assert.ok(!crumb.text.includes("ROOM_BREADCRUMB"), "marker stripped from speech text");
  assert.strictEqual(room.extractRoomBreadcrumb(
    "<<<ROOM_BREADCRUMB>>>topic=xqu0037 | classification=bogus | wording=x<<<ROOM_BREADCRUMB_END>>>").invalid,
    true, "bad classification fails closed");
  assert.strictEqual(room.normalizeBreadcrumb({ topicId: "xqu0037",
    classification: "additional-topic", wording: "x".repeat(181) }), null,
    "overlong wording rejected, never truncated silently");
  assert.match(room.breadcrumbNoteText(crumb.breadcrumb),
    /^\[breadcrumb:additional-reason\] continuity of the friendships.*confirmed by Jason/);
  assert.ok(!roomSrc.includes("list.scrollTop = 0"),
    "reason list never force-scrolls to top on refresh/selection");
  assert.ok(!roomSrc.includes("data-room-all-reasons"),
    "All Reasons cut; overlay scrolls internally");

  // ---- Room identity continuity (2026-12-17 live failure) ----
  const seatStore = {};
  window.localStorage = {
    getItem: (k) => seatStore[k] || null,
    setItem: (k, v) => { seatStore[k] = v; },
  };
  const idA = { uuid: "aaaaaaaa-1111-4111-8111-111111111111", pid: "p-a", name: "Jason" };
  const seat1 = room.seatIdFor("client", "ROOM1", idA);
  const seat2 = room.seatIdFor("client", "ROOM1", idA);
  assert.strictEqual(seat1.id, seat2.id, "rejoin same browser+profile resumes same seat");
  assert.strictEqual(seat2.resumed, true);
  const seatOtherRoom = room.seatIdFor("client", "ROOM2", idA);
  assert.notStrictEqual(seatOtherRoom.id, seat1.id, "seat is per-room");

  const hostId = new room.Session("host");
  hostId.code = "ROOM1"; hostId.hostId = hostId.me; hostId.name = "Host";
  hostId.info = { approval: false, distribution: "host" };
  hostId.post = async () => ({ ok: true });
  const selfM = hostId.member(hostId.me); selfM.name = "Host"; selfM.admitted = true;
  const joinEnv = { from: seat1.id, kind: "join" };
  hostId.apply(joinEnv, { name: "Jason", pub: { kty: "EC" }, profileUuid: idA.uuid });
  assert.strictEqual(hostId.members[seat1.id].admitted, true, "auto-admit no-approval room");
  hostId.members[seat1.id].share = { audience: "group", scope: "agenda", veiled: false, seq: 3 };
  // Reload/rejoin: same seat, consent and admission preserved, no third member.
  hostId.apply(joinEnv, { name: "Jason", pub: { kty: "EC" }, profileUuid: idA.uuid, resumed: true });
  assert.strictEqual(Object.keys(hostId.members).length, 2, "rejoin creates no duplicate member");
  assert.strictEqual(hostId.members[seat1.id].share.audience, "group", "rejoin never resets consent");
  // An ID without proof is a waiting connection, never a second seat.
  hostId.apply({ from: "guest-second-device", kind: "join" },
    { name: "Jason", pub: { kty: "EC" }, profileUuid: idA.uuid });
  assert.strictEqual(hostId.members["guest-second-device"].admitted,false);
  assert.strictEqual(hostId.admit("guest-second-device"),false);
  assert.strictEqual(room.duplicateProfileSeats(hostId).length,0);
  const snap = room.buildParticipantsSnapshot(hostId);
  assert.strictEqual(snap.admitted_count,2);
  assert.strictEqual(snap.distinct_profile_count,1);
  assert.strictEqual(snap.duplicate_profile_seats,0);
  assert.deepStrictEqual(snap.addressable,["Jason"]);

  // ---- Room controls drawer + role/profile separation ----
  {
    const drawerAt = roomSrc.indexOf("data-room-host-live-strip");
    assert.ok(drawerAt > -1, "host/co-host live strip exists");
    assert.ok(!roomSrc.includes("data-room-controls-drawer"), "Host room controls shell gutted (Jason 2026-12-22)");
    const drawerCss = (require("fs").readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + require("fs").readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
    assert.match(drawerCss, /\[data-room-host-live-strip\]\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\);gap:4px 12px/,
      "host live strip is tight dual-column");
    assert.match(drawerCss, /@media\(max-width:340px\)\{\s*#sxSentinelRoom \[data-room-host-live-strip\]\{grid-template-columns:minmax\(0,1fr\)\}/,
      "dual column holds on phones, collapses only on truly narrow screens (Jason 2026-12-21)");
    assert.ok(!/@media\(max-width:620px\)\{\s*#sxSentinelRoom \[data-room-host-live-strip\]\{grid-template-columns:minmax\(0,1fr\)\}/.test(drawerCss),
      "no 620px one-column fallback hiding the dual column from phones");
    assert.match(roomSrc, /data-ui-tooltip="' \+\s*esc\(\(s\.info\.approval \? "Joiners wait for approval\./,
      "drawer grey explanation moved into hover tip (Jason 2026-12-21)");
    assert.ok(!roomSrc.includes('">Room code <strong') || roomSrc.includes("key phrase <strong>"),
      "room code and key phrase stay visible, explanation in tip");
    assert.ok(!roomSrc.includes("data-room-link"),
      "full join-link line removed: QR encodes it, code+key phrase typed fallback (Jason 2026-12-22)");
    assert.match(roomSrc, /data-ui-tooltip="Leave them waiting, free a slot below[^"]*">Waiting at the door</,
      "room-cap waiting explanation is a hover tip (Jason 2026-12-21)");
    assert.ok(!roomSrc.includes('<p class="safety-hint">At the 25-person window cap'),
      "church-cap grey paragraph moved into the link hover tip");
    assert.match(roomSrc, /html = controlsHtml \+ topicHtml \+ floorHtml\(s\) \+ pulsePairHtml\(s\) \+ topicFinderHtml\(s\) \+ identityHtml \+[\s\S]*shareHtml \+ nudge;/,
      "host live strip first for host/co-host, then widget etc.; agenda lives in guide drawer");
    assert.ok(!/agendaPreview \+ shareHtml|identityHtml \+[\s\S]{0,200}agendaPreview/.test(roomSrc),
      "agenda preview no longer duplicated on main surface");
    assert.match(roomSrc, /facilitatorHtml \+ headerHtml \+ waitingHtml \+ pendingHtml \+[\s\S]*breakoutHtml\(s, "controls"\)/,
      "QR/header, approvals and voice toggle live in strip");
    assert.match(roomSrc, /data-room-mcp-main[\s\S]*data-room-mcp-copy[^>]*>Copy facilitator prompt</,
      "main button labelled Copy facilitator prompt");
    assert.match(roomSrc, /mcpPanelHtml\(s, \{ pointer: true \}\)/,
      "Session keeps only live chat-AI status; setup in Stager, host only");
    assert.match(roomSrc, /function mcpPanelHtml\(s, opts\) \{\s*\n\s*if \(!s \|\| s\.role !== "host"\) return "";/,
      "mcp panel itself refuses non-hosts");
    assert.strictEqual((roomSrc.match(/data-room-mcp-copy/g) || []).length >= 2, true);
    assert.ok(!roomSrc.includes(">Copy prompt for chat AI<"),
      "old buried label gone; one main button");
    assert.match(roomSrc, /data-room-breakout-copy[^>]*>Copy subgroup prompt for AI</,
      "subgroup facilitator copy on main surface");

    const consoleHost = new room.Session("host");
    consoleHost.code = "CTRL"; consoleHost.hostId = consoleHost.me;
    consoleHost.name = "Host"; consoleHost.ratingParticipation = false;
    consoleHost.info = { approval: true, distribution: "everyone", hostName: "Host" };
    const chSelf = consoleHost.member(consoleHost.me);
    chSelf.name = "Host"; chSelf.admitted = true; chSelf.consoleOnly = true;
    const co = consoleHost.member("cohost-phone");
    co.name = "Co"; co.admitted = true; co.profileUuid = idA.uuid;
    room.applyHostAssignment(consoleHost,
      { hostSeatId: consoleHost.me, cohostSeatIds: ["cohost-phone"], seq: 2 }, { force: true });
    assert.strictEqual(room.canControlRoom(consoleHost), true);
    assert.strictEqual(room.isConsoleOnly(consoleHost), true);
    assert.strictEqual(room.memberConsoleOnly(consoleHost, "cohost-phone"), false,
      "co-host phone still rates by default");
    const identity = room.syncOwnIdentity(consoleHost);
    assert.deepStrictEqual([identity.recording, identity.pid, identity.reason],
      [false, null, "console-only"], "console sync claims no profile");
    assert.match(room.identityLineHtml(identity, consoleHost), /Console only/);
    assert.match(room.identityLineHtml(identity, consoleHost), /Host seat profile — recording as/);
    assert.match(room.identityLineHtml(identity, consoleHost), /data-room-rate-profile/,
      "Rate on this device is a picker over host-loaded profiles");
    assert.match(roomSrc, /data-room-rate-profile[\s\S]*joinProfileOptions/,
      "picker unions every host-loaded/room profile");
    assert.match(roomSrc, /Rating as <strong>/,
      "host seat and recording-as are one identity, never two");
    assert.strictEqual(room.sharingHtml(consoleHost), "", "console has no rating sharing controls");
    assert.strictEqual(room.nudgeTally(consoleHost).admitted, 1,
      "console seat excluded from nudge denominator; co-host counts");
    const snap2 = room.buildParticipantsSnapshot(consoleHost);
    assert.strictEqual(snap2.host.console_only, true);
    assert.strictEqual(snap2.seats.find((x) => x.role === "cohost").console_only, false);
    assert.ok(!snap2.addressable.includes("Host"), "console host is not a rating participant");
    room._ui.session = consoleHost;
    assert.deepStrictEqual(await room.sendRatingRecord("xqu0076", { a: 1, b: 2 }),
      { ok: false, error: "console-only", shared: false });
    assert.deepStrictEqual(await room.sendNudge("stay"),
      { ok: false, error: "console-only" });
    const payload = room.mcpCreatePayload(consoleHost, null);
    assert.strictEqual(payload.host_profile_uuid, null,
      "console host connects facilitator without a profile");
    assert.match(room.mcpPromptText("BIND", "questcapades",
      room.mcpAgendaPayload(consoleHost), { consoleOnly: true }),
      /HOST CONSOLE ONLY/);
    // Join/roster wire carries console-only and clears profile claim.
    const wireHost = new room.Session("host");
    wireHost.code = "CTRL"; wireHost.hostId = wireHost.me;
    wireHost.info = { approval: false, distribution: "host" };
    wireHost.post = async () => ({ ok: true });
    wireHost.member(wireHost.me).admitted = true;
    wireHost.apply({ from: "console-seat", kind: "join" },
      { name: "Console", consoleOnly: true, profileUuid: idA.uuid });
    assert.strictEqual(wireHost.members["console-seat"].consoleOnly, true);
    assert.strictEqual(wireHost.members["console-seat"].profileUuid, null);
    assert.strictEqual(wireHost.members["console-seat"].authority, "none");
  }

  // Room display name: first real token, skipping leading
  // "The"; explicit override only (Jason, 2026-12-19).
  assert.strictEqual(room.roomDisplayNameFor("Jason Mark Wrinkle"), "Jason");
  assert.strictEqual(room.roomDisplayNameFor("The Exhibitionist Jason"), "Exhibitionist");
  assert.strictEqual(room.roomDisplayNameFor("the  Shel Healy"), "Shel");
  assert.strictEqual(room.roomDisplayNameFor("The The"), "The");
  assert.strictEqual(room.roomDisplayNameFor("Jason Mark", "  Jay  W  "), "Jay W",
    "explicit override wins");
  assert.strictEqual(room.roomDisplayNameFor(""), "");
  assert.match(roomSrc, /Display name in room/);
  assert.match(roomSrc, /data-room-name-explicit/,
    "override exists only when typed");
  assert.ok(!roomSrc.includes("pickedName.value = pickedProfile.name"),
    "join never overwrites display name with the full profile name");

  // Join picker eligibility: one profile open on the phone must
  // be offered even before its ratings record materializes;
  // samples and pair/group pseudo-profiles never join.
  global.window.FlexcapadesStore = {
    getAllProfiles: () => ({}),
    getActiveProfileId: () => "jason-1",
    getProfileName: (id) => ({ "jason-1": "Jason Mark Wrinkle" })[id] || ""
  };
  global.window.SX = { State: {
    getNames: () => ({ "jason-1": "Jason Mark Wrinkle",
      "arch-1": "The Exhibitionist", "pair-1": "Jason + Shel" }),
    getSampleFlags: () => ({ "arch-1": true }),
    raw: { comparisons: { "pair-1": { kind: "group",
      isPseudoProfile: true, sourceIds: ["jason-1", "shel-1"] } } }
  } };
  assert.deepStrictEqual(room.joinProfileOptions(),
    [{ pid: "jason-1", name: "Jason Mark Wrinkle", active: true }],
    "open named profile offered; sample and group excluded");

  // Lone saved profile, nothing loaded (Jason, 2026-12-19): the
  // picker must offer the saved named profile, never guest-only.
  global.window.FlexcapadesStore = {
    getAllProfiles: () => ({}),
    getActiveProfileId: () => null,
    getProfileName: () => ""
  };
  global.window.SX = { SX_ACTIVE_SKIN: "flexcapades", State: {
    getNames: () => ({}), getSampleFlags: () => ({}),
    raw: { comparisons: {} } } };
  global.window.localStorage = { getItem: (k) =>
    k === "sexcapades_2x_remembered_profiles" ? JSON.stringify({
      v: 15, profiles: {
        "profile-jason": { data: { profileName: "Jason Mark Wrinkle",
          skin: "flexcapades", identity: { id: "11111111-2222-4333-8444-555555555555",
            defaultName: "Jason Mark Wrinkle" }, ratings: {} } },
        "arch-9": { data: { profileName: "The Exhibitionist",
          sampleProfile: true, ratings: {} } }
      } }) : null };
  const loneOpts = room.joinProfileOptions();
  assert.strictEqual(loneOpts.length, 1, "lone saved profile offered");
  assert.strictEqual(loneOpts[0].name, "Jason Mark Wrinkle");
  assert.strictEqual(loneOpts[0].saved, true,
    "saved-not-loaded profile loads on join, guest not forced");
  assert.match(roomSrc, /loadSavedJoinProfile\(pickedProfile\)/,
    "confirm join loads the saved profile first");

  // Still forced to guest after 1609 (Jason, 2026-12-19): every
  // remaining hole — loaded profile only in raw state/export API,
  // unnamed loaded profile, stale pair metadata, a throwing
  // accessor, stale guest picker value, and an explicit guest
  // tap from an earlier attempt — must still offer/default the
  // named loaded profile.
  global.window.localStorage = { getItem: () => null };
  global.window.FlexcapadesStore = {
    getAllProfiles: () => { throw new Error("store boom"); },
    getActiveProfileId: () => null,
    getProfileName: () => ""
  };
  global.window.Sexcapades2xProfiles = {
    getActiveId: () => "jason-2",
    getAll: () => ({ "jason-2": { profileName: "Jason Mark Wrinkle",
      identity: { id: "11111111-2222-4333-8444-555555555555" } } }),
    getIds: () => ["jason-2", "unnamed-1"]
  };
  global.window.SX = { State: {
    getNames: () => ({}), getSampleFlags: () => ({}),
    raw: { comparisons: { "jason-2": { pairOp: "bowtie" } },
      ratings: { "unnamed-1": {} }, names: {}, identities: {},
      uuids: {} } } };
  const hardenedOpts = room.joinProfileOptions();
  assert.deepStrictEqual(hardenedOpts.map((o) => o.pid),
    ["jason-2", "unnamed-1"],
    "loaded profiles offered despite throwing store/stale pair meta");
  assert.strictEqual(hardenedOpts[0].active, true);
  assert.strictEqual(hardenedOpts[1].name, "Unnamed profile",
    "unnamed loaded profile still offered, never guest-only");

  // Stale guest value in the select: named profile wins.
  const fakeSel = { value: "__new__", attrs: {},
    getAttribute(k) { return this.attrs[k] || null; },
    setAttribute(k, v) { this.attrs[k] = v; },
    removeAttribute(k) { delete this.attrs[k]; } };
  const fakeCard = { querySelector: (q) =>
    q === "[data-room-join-profile]" ? fakeSel : null };
  assert.strictEqual(room.selectedJoinProfile(fakeCard).pid, "jason-2",
    "stale guest value never shadows a loaded named profile");
  // Explicit guest in THIS attempt is honoured...
  fakeSel.value = "__new__"; fakeSel.attrs["data-guest-explicit"] = "1";
  assert.strictEqual(room.selectedJoinProfile(fakeCard).isNew, true,
    "explicit guest tap in this attempt still works");
  // ...but a fresh join attempt resets it back to named.
  room.resetGuestExplicit(fakeCard);
  assert.strictEqual(room.selectedJoinProfile(fakeCard).pid, "jason-2",
    "fresh join attempt defaults back to the named profile");
  delete global.window.Sexcapades2xProfiles;

  // Still guest-only after 1623 (Jason, 2026-12-19): a profile
  // visible as a tab must be offered even when every store
  // source misses it or sample-flags it, and the join box
  // carries a visible diagnostic readout as evidence.
  global.window.FlexcapadesStore = {
    getAllProfiles: () => ({}),
    getActiveProfileId: () => "tab-1",
    getProfileName: () => ""
  };
  global.window.SX = { SX_ACTIVE_SKIN: "flexcapades", State: {
    getNames: () => ({}), getSampleFlags: () => ({ "tab-1": true }),
    raw: { comparisons: {}, sampleFlags: { "tab-1": true } } } };
  global.document = {
    querySelector: () => null,
    querySelectorAll: (q) => q.includes("data-profile-tab-id") ? [{
      getAttribute: (k) => k === "data-profile-tab-id" ? "tab-1" : null,
      querySelector: () => ({
        getAttribute: () => "Jason Mark Wrinkle",
        textContent: "Jason Mark Wrinkle" })
    }] : []
  };
  const tabOpts = room.joinProfileOptions();
  assert.strictEqual(tabOpts.length, 1,
    "tab-visible profile offered, never guest-only");
  assert.strictEqual(tabOpts[0].name, "Jason Mark Wrinkle",
    "tab label names the offered profile");
  assert.strictEqual(tabOpts[0].sampleFlagged, true,
    "sample flag shown, not used to hide a tab profile");
  const diag = room.joinPickerDiagnostic(tabOpts);
  assert.match(diag, /picker check/);
  assert.match(diag, /tabs 1/);
  assert.match(diag, /sample-flagged/);
  assert.match(diag, /offered: Jason Mark Wrinkle/);
  assert.match(roomSrc, /data-room-join-diagnostic/,
    "diagnostic readout is visible in the join box");
  assert.match(roomSrc, /rawFlags\[pickedProfile\.pid\] = false/,
    "explicitly joining as a sample-flagged tab profile claims it");
  delete global.document;


  // ---- Held at the door (Jason, 2026-12-19 17:26 CST) ----
  {
    const capStore = {};
    global.window = global.window || {};
    global.window.localStorage = {
      getItem: (k) => (k in capStore ? capStore[k] : null),
      setItem: (k, v) => { capStore[k] = String(v); },
      removeItem: (k) => { delete capStore[k]; },
    };
    const uuid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
    const staged = (n, extra) => Object.assign({
      entryId: "entry-" + n, name: "Person " + n, profileUuid: uuid(n),
      profileLocalId: "local-" + n, source: "existing", localOnly: true,
      roomCode: "CAP1", sharingScope: "private",
    }, extra || {});
    const capHost = (code) => {
      const h = new room.Session("host");
      h.code = code; h.hostId = h.me; h.name = "Host"; h.key = {};
      h.ratingParticipation = false; h.profileUuid = null;
      h.info = { approval: false, distribution: "host", hostName: "Host" };
      h.posts = [];
      h.post = async (kind, msg, to) => {
        h.posts.push({ kind, msg, to: to || null }); return { ok: true };
      };
      const self = h.member(h.me);
      self.name = "Host"; self.admitted = true; self.consoleOnly = true;
      return h;
    };
    const join = (h, seat, n, extra) => h.apply(
      { from: seat, kind: "join" },
      Object.assign({ name: "Person " + n, profileUuid: uuid(n) }, extra || {}));

    // Five staged + sixth QR join held; console host no slot;
    // archetype/sample staged source consumes no slot.
    room.savePreregistered([1, 2, 3, 4, 5].map((n) => staged(n)).concat([
      staged(90, { sourceClass: "archetype-reference" }),
      staged(91, { sourceClass: "catalog-sample" }),
    ]));
    let h = capHost("CAP1");
    let state = room.roomCapState(h);
    assert.strictEqual(state.cap, 5);
    assert.strictEqual(state.count, 6, "five staged + console host count (2026-12-22 ruling); source profiles do not");
    join(h, "seat-six", 6);
    await new Promise((r) => setTimeout(r, 10));
    assert.strictEqual(h.members["seat-six"].admitted, false, "sixth held at door");
    assert.strictEqual(h.members["seat-six"].waitingReason, "room-full");
    assert.ok(h.posts.some((x) => x.kind === "door" && x.to === "seat-six"),
      "held joiner gets addressed door state");
    assert.ok(!h.posts.some((x) => x.kind === "admit" && x.to === "seat-six"));
    // Duplicate same-ID second device: no extra slot, admitted.
    join(h, "seat-one-phone", 1, {_deviceFp:"deviceOne"});
    assert.strictEqual(h.members["seat-one-phone"].admitted,false);
    assert.strictEqual(h.admit("seat-one-phone"),true);
    assert.strictEqual(h.members["seat-one-phone"].admitted, true,
      "same profile ID second device consumes no second slot");
    assert.strictEqual(room.roomCapState(h).count, 6);
    // Roster broadcast: waiting identity not broadcast; co-host direct only.
    h.posts = [];
    await h.broadcastRoster();
    const bcast = h.posts.find((x) => x.kind === "roster" && !x.to);
    assert.ok(bcast && !bcast.msg.members.some((m) => m.id === "seat-six"),
      "waiting person absent from broadcast roster");
    assert.ok(!("waiting" in bcast.msg), "waiting list never broadcast");
    // Removal frees a slot; explicit admit then works (no auto-admit).
    room.savePreregistered([1, 2, 3].map((n) => staged(n))); // 3 staged + host = 4, one slot free
    assert.strictEqual(h.members["seat-six"].admitted, false,
      "slot opening does not auto-admit");
    assert.strictEqual(h.admit("seat-six"), true, "host admits after removal");
    assert.strictEqual(h.members["seat-six"].admitted, true);

    // Fewer staged, admitted union reaches cap, next held.
    room.savePreregistered([staged(1, { roomCode: "CAP2" }),
      staged(2, { roomCode: "CAP2" })]);
    h = capHost("CAP2");
    join(h, "s3", 3); join(h, "s4", 4); join(h, "s5", 5);
    assert.strictEqual(h.admit("s3"),true);
    assert.strictEqual(h.admit("s4"),true);
    assert.strictEqual(h.admit("s5"),false,"guest allowance is inside cap");
    assert.strictEqual(room.roomCapState(h).count,5);
    room.savePreregistered([1,2,5].map(n=>staged(n,{roomCode:"CAP2"})));
    join(h,"s5",5,{_deviceFp:"member5"});
    assert.strictEqual(h.admit("s5"),true);
    assert.strictEqual(room.roomCapState(h).count, 6, "staged+admitted union + console host");
    join(h, "s6", 6);
    assert.strictEqual(h.members.s6.admitted, false, "union cap holds next");
    // Staging/importing after joins over cap: nobody kicked, next held.
    room.savePreregistered([1, 2, 5, 7].map((n) => staged(n, { roomCode: "CAP2" })));
    state = room.roomCapState(h);
    assert.strictEqual(state.over, true, "over-cap state surfaced");
    assert.strictEqual(h.members.s5.admitted, true, "nobody kicked when staging goes over");
    join(h, "s8", 8);
    assert.strictEqual(h.members.s8.admitted, false, "new distinct held while over");
    assert.match(room.roomCapSummaryText(state), /Nobody is kicked out/);

    // Paid window cap 25: 25 union + 26th held.
    global.window.SX = { SX_ROSTER_FREEMIUM: {
      config: { freeCapIndividuals: 5, windowCapIndividuals: 25,
        buyUrl: "https://example.invalid/window" },
      hasWindow: (k) => k === "room:CAP25",
      availableWindow: () => null,
    } };
    room.savePreregistered(Array.from({ length: 25 }, (_, i) =>
      staged(i + 1, { roomCode: "CAP25" })));
    h = capHost("CAP25");
    state = room.roomCapState(h);
    assert.strictEqual(state.cap, 25, "window cap respected");
    assert.strictEqual(state.count, 26, "25 staged + console host");
    join(h, "seat-26", 26);
    assert.strictEqual(h.members["seat-26"].admitted, false, "26th held at 25");
    assert.strictEqual(h.members["seat-26"].waitingReason, "room-full");
    // Explicit larger entitlement raises cap; no invented number.
    capStore["sxLargeGroupEntitlement"] = JSON.stringify(
      { cap: 40, verified: true, tier: "large" });
    state = room.roomCapState(h);
    assert.strictEqual(state.cap, 40, "explicit verified entitlement raises cap");
    assert.strictEqual(h.admit("seat-26"), true, "cap increase lets host admit");
    delete capStore["sxLargeGroupEntitlement"];
    // Unverified / expired entitlement never raises cap.
    assert.strictEqual(room.normalizeRoomCapEntitlement({ cap: 40 }), null);
    assert.strictEqual(room.normalizeRoomCapEntitlement(
      { cap: 40, verified: true, expiresAt: 1 }), null);
    delete global.window.SX;

    // Cap increase via window binding admits (free 5 -> window 25).
    let bound = null;
    global.window.SX = { SX_ROSTER_FREEMIUM: {
      config: { freeCapIndividuals: 5, windowCapIndividuals: 25 },
      hasWindow: (k) => k === bound,
      availableWindow: () => bound ? null : { id: "w1" },
      useWindow: (k) => { bound = k; return true; },
    } };
    room.savePreregistered([1, 2, 3, 4, 5].map((n) =>
      staged(n, { roomCode: "CAP3" })));
    h = capHost("CAP3");
    join(h, "seat-six3", 6);
    assert.strictEqual(h.members["seat-six3"].admitted, false);
    assert.strictEqual(room.roomCapState(h).canUseWindow, true);
    room._ui.session = h;
    assert.strictEqual(room.useRoomWindow(), true, "host uses larger window");
    assert.strictEqual(room.roomCapState(h).cap, 25);
    assert.strictEqual(h.admit("seat-six3"), true, "admit after cap rise");
    delete global.window.SX;
    room._ui.session = null;

    // Waiting joiner receives no room payload: full info ignored
    // while not admitted; door state carries no agenda/roster.
    const guest = new room.Session("client");
    guest.code = "CAP1"; guest.hostId = "host-seat";
    guest.info = { approval: false, hostName: "Host" };
    guest.member(guest.me)._joinedOnce = true;
    guest.apply({ from: "host-seat", kind: "info" },
      { approval: false, hostName: "Host",
        agenda: { topicIds: ["secret-topic"] },
        expectedGroup: [{ name: "Secret Person" }],
        roomCap: { cap: 5, count: 5, full: true } });
    assert.strictEqual(guest.agenda, null, "agenda withheld while waiting");
    assert.ok(!guest.info.expectedGroup, "expected group withheld while waiting");
    guest.apply({ from: "host-seat", kind: "door" },
      { door: true, hostName: "Host", approval: false,
        waiting: true, waitingReason: "room-full",
        roomCap: { cap: 5, count: 5, full: true } });
    assert.strictEqual(guest.waitingReason, "room-full");
    assert.ok(!JSON.stringify(guest.doorState).includes("secret-topic"));

    // Relay door contract (source-pinned; PHP has no CLI on VM).
    const relaySrc = require("node:fs").readFileSync(
      "site-tree/public_html/hosted/api/relay.php", "utf8");
    assert.ok(!relaySrc.includes("402"), "no 402 refusal — held, not refused");
    assert.match(relaySrc, /room_seats/);
    assert.match(relaySrc, /kind IN \('door', 'admit', 'reject'\)/);
    assert.match(relaySrc, /claim_host/);
    assert.match(relaySrc, /Waiting at the door/);
    assert.match(roomSrc, /data-room-door-waiting/);
    assert.match(roomSrc, /data-room-remove-person/);
    assert.match(roomSrc, /data-room-use-window/);
    assert.match(roomAndDoorSrc, /Room full at/);
  }

  // Server agenda clock (Jason, 2026-12-19): step math, transition
  // dedupe, client convergence without host, breakout non-move,
  // relay/MCP source contract (PHP has no CLI on the VM).
  {
    const steps = [
      { start: 0, end: 300, topic_id: "xqu0001", label: "Opening" },
      { start: 300, end: 900, topic_id: "xqu0076", label: "Mortality" },
    ];
    assert.strictEqual(room.serverClockStepAt(steps, 0), 0);
    assert.strictEqual(room.serverClockStepAt(steps, 299), 0);
    assert.strictEqual(room.serverClockStepAt(steps, 300), 1,
      "boundary lands in the next step");
    assert.strictEqual(room.serverClockStepAt(steps, 5000), 1,
      "past the end stays on the last step");

    const late = new room.Session("client");
    late.me = "guest-late"; late.hostId = "host-1"; late.agenda = agenda;
    late.questions = room.agendaQuestions(agenda); late.admitted = true;
    const clock = { source: "server", running: true, elapsed: 320,
      step_index: 1, step: 2, of: 2, window: [300, 900],
      topic_id: "xqu0076", label: "Mortality", transition_seq: 3,
      finished: false };
    assert.strictEqual(room.applyServerClock(late, clock), true);
    assert.strictEqual(late.focus.topicId, "xqu0076",
      "late/admitted phone converges on server step without host tick");
    assert.strictEqual(late.clockSource, "server");
    // Same transition replayed: no double move.
    late.focus = { topicId: "xqu0001", stepIndex: 0, seq: late.focusSeq, source: "host" };
    room.applyServerClock(late, clock);
    assert.strictEqual(late.focus.topicId, "xqu0001",
      "transition sequence dedupes — fallback recovery never double-moves");
    // Paused clock carries elapsed, no focus move.
    room.applyServerClock(late, Object.assign({}, clock,
      { running: false, elapsed: 320, transition_seq: 3 }));
    assert.strictEqual(late.agendaPausedElapsed, 320);

    const fs = require("node:fs");
    const relaySrc2 = fs.readFileSync(
      "site-tree/public_html/hosted/api/relay.php", "utf8");
    const clockSrc = fs.readFileSync(
      "site-tree/public_html/hosted/api/clock-lib.php", "utf8");
    /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
    const libSrc = fs.readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8")
        + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
    let mcpSrc = fs.readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8");
    mcpSrc += "\n" +     fs.readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8");
    mcpSrc += "\n" +     fs.readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8");
    mcpSrc += "\n" +     fs.readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8");
    assert.match(relaySrc2, /action === 'clock'/);
    assert.match(relaySrc2, /'clock' => \$admitted \? clock_state/,
      "waiting seats receive no clock state");
    assert.match(relaySrc2, /Only the host can run the agenda clock/);
    assert.match(clockSrc, /UNIQUE\(room, transition_seq\)/,
      "pace events dedupe per transition");
    assert.match(clockSrc, /picked_up = 0/);
    assert.match(clockSrc, /'heard_proof' => false/);
    assert.match(clockSrc, /Manual move re-anchors/);
    assert.ok(!/profile|rating/i.test(
      clockSrc.replace(/Names, ratings, profiles[\s\S]*?sealed/, "")),
      "clock store carries no profile/rating material");
    assert.match(libSrc, /cap_pickup_pace/);
    assert.match(libSrc, /relay_room/);
    assert.match(mcpSrc, /picked_up_pace_events/);
    assert.match(mcpSrc, /agenda_clock/);
    assert.match(roomSrc, /Server agenda clock unreachable/i);
    assert.match(roomSrc, /applyServerClock\(self, res\.clock\)/);
  }


  room._setMcpTransport(null);
  room._ui.session = null;
  room._ui.mcp = null;
  room._ui.topicCatalogOverride = null;
  delete global.window;

  console.log("sentinel-room: all crypto/protocol/agenda/focus/nudge/mcp/receipt checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
