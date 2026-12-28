"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { WorkerManager, pollAssignments } = require("../src/worker.js");
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function mintJwt(room, scope) {
  return b64u({ alg: "HS256" }) + "." + b64u({
    sub: "agent-" + scope, exp: Math.floor(Date.now() / 1000) + 3600,
    video: { roomJoin: true, room: `capades-${room}-${scope}`,
      canPublish: true, canSubscribe: true, canPublishData: false,
      canPublishSources: ["microphone"], canUpdateOwnMetadata: false } }) + ".sig";
}
function manager() {
  return new WorkerManager({ log: () => {},
    adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {} }),
    fetchImpl: async (url, opts) => {
      const body = JSON.parse(opts.body);
      assert.strictEqual(body.action, "join_token");
      return { ok: true, json: async () => ({ ok: true,
        livekit_url: "wss://example.livekit.cloud",
        token: mintJwt("K7QX", "whole"), voice_room: "capades-K7QX-whole",
        scope: "whole", identity: "agent-whole",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        capability_next: "next-cap" }) };
    } });
}
test("feed poll claims assignment, starts session, consent default off", async () => {
  const m = manager();
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    assert.strictEqual(body.action, "assignment_poll");
    assert.ok(body.worker_key.length >= 20);
    return { ok: true, json: async () => ({ ok: true, server_time: 123,
      assignments: [{ room: "K7QX", scope: "whole", skin: "quest",
        capability: "agent-cap",
        seats: { "seat-a": { consentGranted: true },
                 "seat-b": { consentGranted: false } } }],
      updates: [] }) };
  };
  const r = await pollAssignments(m, { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1", fetchImpl });
  assert.strictEqual(r.started, 1);
  assert.strictEqual(r.serverTime, 123);
  const entry = m.sessions.get("K7QX:whole");
  assert.ok(entry);
  assert.strictEqual(entry.seatMeta["seat-a"].consentGranted, true);
  assert.strictEqual(entry.seatMeta["seat-b"].consentGranted, false);
  await m.stopAll();
});
test("feed update revokes consent live and cancel stops session", async () => {
  const m = manager();
  await m.start({ room: "K7QX", scope: "whole", skin: "quest",
    capability: "agent-cap", tokenUrl: "https://capades.io/api/voice-token.php",
    seats: { "seat-a": { consentGranted: true } } });
  const entry = m.sessions.get("K7QX:whole");
  await m.applyUpdate({ room: "K7QX", scope: "whole",
    seats: { "seat-a": { consentGranted: false } } });
  assert.ok(entry.session.optedOut.has("seat-a"));
  await m.applyUpdate({ room: "K7QX", scope: "whole", cancelled: true });
  assert.strictEqual(m.sessions.size, 0);
});
test("feed poll refuses non-https and bad shape fail-closed", async () => {
  const m = manager();
  await assert.rejects(() => pollAssignments(m,
    { url: "http://evil.example/x", workerKey: "w".repeat(24) }),
    /assignment_url_must_be_https/);
  await assert.rejects(() => pollAssignments(m,
    { url: "https://capades.io/x", workerKey: "w".repeat(24),
      fetchImpl: async () => ({ ok: true,
        json: async () => ({ ok: false }) }) }),
    /assignment_poll_bad_shape/);
  assert.strictEqual(m.sessions.size, 0);
});
test("sex-map assignment refused vanilla law", async () => {
  const m = manager();
  await assert.rejects(() => m.start({ room: "K7QX", scope: "whole",
    skin: "sexcapades", capability: "c",
    tokenUrl: "https://capades.io/x" }), /vanilla_law/);
});
test("duplicate poll enqueues once, folds seats as update", async () => {
  const m = manager();
  const payload = (seats) => async () => ({ ok: true,
    json: async () => ({ ok: true, server_time: 1, updates: [],
      assignments: [{ room: "K7QX", scope: "whole", skin: "quest",
        capability: "agent-cap", seats }] }) });
  const opts = { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1" };
  const r1 = await pollAssignments(m, { ...opts,
    fetchImpl: payload({ "seat-a": { consentGranted: true } }) });
  const r2 = await pollAssignments(m, { ...opts,
    fetchImpl: payload({ "seat-a": { consentGranted: false },
      "seat-b": { consentGranted: true } }) });
  assert.strictEqual(r1.started, 1);
  assert.strictEqual(r2.started, 0);
  assert.strictEqual(m.sessions.size, 1);
  const entry = m.sessions.get("K7QX:whole");
  assert.ok(entry.session.optedOut.has("seat-a"), "revoke folded live");
  assert.strictEqual(entry.seatMeta["seat-b"].consentGranted, true);
  await m.stopAll();
});
test("consent default off: truthy/absent off; veiled heard anonymously", async () => {
  const m = manager();
  await m.start({ room: "K7QX", scope: "whole", skin: "quest",
    capability: "agent-cap",
    tokenUrl: "https://capades.io/api/voice-token.php",
    seats: { "seat-a": { consentGranted: "yes" },
      "seat-b": {}, "seat-c": { consentGranted: 1 },
      "seat-d": { consentGranted: true, veiled: true,
        name: "Hidden Name" },
      "seat-e": { consentGranted: true } } });
  const meta = m.sessions.get("K7QX:whole").seatMeta;
  for (const id of ["seat-a", "seat-b", "seat-c"])
    assert.strictEqual(meta[id].consentGranted, false, id);
  /* Veiled + explicit group-voice record = heard anonymously:
     consent stands, identity is stripped. */
  assert.strictEqual(meta["seat-d"].consentGranted, true);
  assert.strictEqual(meta["seat-d"].veiled, true);
  assert.strictEqual(meta["seat-d"].name, undefined);
  assert.strictEqual(meta["seat-e"].consentGranted, true);
  await m.applyUpdate({ room: "K7QX", scope: "whole",
    seats: { "seat-e": { consentGranted: true, veiled: true,
      name: "Now Hidden" } } });
  assert.strictEqual(meta["seat-e"].consentGranted, true);
  assert.strictEqual(meta["seat-e"].name, undefined);
  assert.ok(!m.sessions.get("K7QX:whole").session.optedOut.has("seat-e"),
    "veiling must not opt a seat out of being heard");
  await m.stopAll();
});
test("cancel then re-poll starts fresh session", async () => {
  const m = manager();
  const opts = { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1" };
  const assign = async () => ({ ok: true, json: async () => ({
    ok: true, server_time: 1, updates: [], assignments: [{
      room: "K7QX", scope: "whole", skin: "quest",
      capability: "agent-cap", seats: {} }] }) });
  await pollAssignments(m, { ...opts, fetchImpl: assign });
  await m.applyUpdate({ room: "K7QX", scope: "whole", cancelled: true });
  assert.strictEqual(m.sessions.size, 0);
  const r = await pollAssignments(m, { ...opts, fetchImpl: assign });
  assert.strictEqual(r.started, 1);
  assert.strictEqual(m.sessions.size, 1);
  await m.stopAll();
});
test("php enqueue-once + consent pins", () => {
  const fs = require("node:fs");
  const php = ["voice-token.php", "voice-token-lib.php",
    "voice-typed-asks-lib.php", "voice-token-store-lib.php",
    "voice-token-session-actions-lib.php",
    "voice-token-facilitator-actions-lib.php",
    "voice-token-private-actions-lib.php"].map((f) =>
    fs.readFileSync(require("node:path").join(__dirname,
      "../../site-tree/public_html/hosted/api/" + f), "utf8")).join("\n");
  assert.match(php, /Enqueue-once per session\+scope/);
  assert.match(php, /'existing' => true/);
  assert.match(php, /status IN \(\\'pending\\', \\'claimed\\'\)/);
  assert.ok(!php.includes("replace any prior"),
    "duplicate enqueue must not replace live assignment");
  /* Veiled anonymous: PHP consent is the explicit record alone,
     Veil rides separately as attribution. */
  assert.match(php, /'consentGranted' =>/);
  assert.ok(!php.includes("'consentGranted' => !$veiled"),
    "veiled must not strip group-voice consent");
});

/* Typed answer post-back (2026-12-21): answers produced during a
   poll return through typed_answer keyed by ask id +
   session_id/scope; Steward-alone relayed:false; failures retry
   from the outbox on later polls; words never reach logs. */
const { postTypedAnswers, postableTypedAnswers,
  queueTypedAnswers } = require("../src/worker.js");
function typedManager(logs) {
  return new WorkerManager({ log: (...a) => logs.push(a.join(" ")),
    adapterFactory: ({ session }) => {
      session.llm = async () => "Answer words qwerty.";
      session.tts = async (t) => Buffer.from(t);
      session.speak = async () => {};
      session.announceHeard = true;
      return { connect: async () => {}, disconnect: async () => {},
        handleResult: async () => ({ honored: true }) };
    },
    fetchImpl: async () => ({ ok: true, json: async () => ({ ok: true,
      livekit_url: "wss://example.livekit.cloud",
      token: mintJwt("K7QX", "whole"), voice_room: "capades-K7QX-whole",
      scope: "whole", identity: "agent-whole",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      capability_next: "next-cap" }) }) });
}
const POLL_OPTS = { url: "https://capades.io/api/voice-token.php",
  workerKey: "w".repeat(24), workerId: "worker-1" };
function feedFetch(payload, posts, failPosts = 0) {
  return async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (body.action === "typed_answer") {
      posts.push(body);
      if (failPosts > 0) { failPosts -= 1;
        return { ok: false, status: 500,
          json: async () => ({ ok: false }) }; }
      return { ok: true, json: async () => ({ ok: true,
        stored: body.typed_answers.length }) };
    }
    assert.strictEqual(body.action, "assignment_poll");
    return { ok: true, json: async () => payload };
  };
}
const ASSIGN = { room: "K7QX", scope: "whole", skin: "quest",
  capability: "agent-cap", session_id: "sess-1",
  seats: { "seat-1": { consentGranted: true } } };

test("typed answers post back: group + steward-alone relayed:false",
  async () => {
    const logs = [], posts = [];
    const m = typedManager(logs);
    await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: feedFetch({ ok: true, server_time: 1,
        assignments: [ASSIGN], updates: [] }, posts) });
    const r = await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: feedFetch({ ok: true, server_time: 2,
        assignments: [], updates: [{ room: "K7QX", scope: "whole",
          session_id: "sess-1",
          seats: { "seat-1": { consentGranted: true } },
          typed_asks: [
            { id: "g1", seat_id: "seat-1", audience: "group",
              text: "group question words" },
            { id: "p1", seat_id: "seat-1",
              audience: "steward_only",
              text: "alone question xyzzy" } ] }] }, posts) });
    assert.strictEqual(r.answersPosted, 2);
    assert.strictEqual(r.answersPending, 0);
    assert.strictEqual(posts.length, 1);
    assert.strictEqual(posts[0].worker_key, POLL_OPTS.workerKey);
    assert.strictEqual(posts[0].session_id, "sess-1");
    assert.strictEqual(posts[0].scope, "whole");
    const byId = Object.fromEntries(
      posts[0].typed_answers.map((a) => [a.id, a]));
    assert.strictEqual(byId.p1.audience, "steward_only");
    assert.strictEqual(byId.p1.relayed, false);
    assert.strictEqual(byId.p1.seat_id, "seat-1");
    assert.match(byId.p1.answerText, /Answer words/);
    assert.strictEqual(byId.g1.audience, "group");
    assert.match(byId.g1.answerText, /Answer words/);
    const joined = logs.join("\n");
    assert.ok(!joined.includes("alone question xyzzy"), joined);
    assert.ok(!joined.includes("Answer words qwerty"), joined);
    await m.stopAll();
  });

test("typed answers on assignment start post back too", async () => {
  const logs = [], posts = [];
  const m = typedManager(logs);
  const r = await pollAssignments(m, { ...POLL_OPTS,
    fetchImpl: feedFetch({ ok: true, server_time: 1, updates: [],
      assignments: [{ ...ASSIGN, typed_asks: [
        { id: "s1", seat_id: "seat-1", audience: "steward_only",
          text: "alone at start" } ] }] }, posts) });
  assert.strictEqual(r.started, 1);
  assert.strictEqual(r.answersPosted, 1);
  assert.strictEqual(posts[0].typed_answers[0].id, "s1");
  assert.strictEqual(posts[0].typed_answers[0].relayed, false);
  await m.stopAll();
});

test("failed post retries next poll; duplicate ask never re-posts",
  async () => {
    const logs = [], posts = [];
    const m = typedManager(logs);
    await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: feedFetch({ ok: true, server_time: 1,
        assignments: [ASSIGN], updates: [] }, posts) });
    const update = { ok: true, server_time: 2, assignments: [],
      updates: [{ room: "K7QX", scope: "whole",
        session_id: "sess-1",
        seats: { "seat-1": { consentGranted: true } },
        typed_asks: [{ id: "p9", seat_id: "seat-1",
          audience: "steward_only", text: "retry me" }] }] };
    const r1 = await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: feedFetch(update, posts, 1) });
    assert.strictEqual(r1.answersPosted, 0);
    assert.strictEqual(r1.answersPending, 1);
    assert.ok(logs.some((l) => l.includes("typed_answer_post_failed")),
      logs.join("\n"));
    /* Next poll: outbox flushes first; the re-delivered ask is a
       duplicate with no text, so nothing posts twice. */
    const r2 = await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: feedFetch(update, posts) });
    assert.strictEqual(r2.answersPosted, 1);
    assert.strictEqual(r2.answersPending, 0);
    assert.strictEqual(posts.length, 2);
    assert.strictEqual(posts[1].typed_answers[0].id, "p9");
    await m.stopAll();
  });

test("postable filter + outbox dedupe + 20-per-post chunking",
  async () => {
    const entries = postableTypedAnswers([
      { id: "a1", seat_id: "seat-1", audience: "steward_only",
        answerText: "hi", relayed: true },
      { id: "a2", seat_id: "seat-1", audience: "group",
        answerText: null, duplicate: true },
      { id: "bad id!", seat_id: "seat-1", answerText: "hi" },
      { id: "a3", seat_id: "", answerText: "hi" },
      { id: "a4", seat_id: "seat-1", answerText: "  " },
    ], { room: "K7QX", scope: "whole", sessionId: "sess-1" });
    assert.strictEqual(entries.length, 1);
    assert.strictEqual(entries[0].relayed, false,
      "steward-alone relayed forced false");
    const m = new WorkerManager({ log: () => {} });
    const many = Array.from({ length: 25 }, (_, i) => ({
      room: "K7QX", scope: "whole", session_id: "sess-1",
      id: "q" + i, seat_id: "seat-1", audience: "group",
      answerText: "answer " + i, relayed: false }));
    queueTypedAnswers(m, many);
    queueTypedAnswers(m, many); /* dedupe by id+scope+session */
    assert.strictEqual(m.pendingTypedAnswers.length, 25);
    const sizes = [];
    const r = await postTypedAnswers(m, {
      url: POLL_OPTS.url, workerKey: POLL_OPTS.workerKey,
      fetchImpl: async (url, opts) => {
        sizes.push(JSON.parse(opts.body).typed_answers.length);
        return { ok: true,
          json: async () => ({ ok: true, stored: 0 }) };
      } });
    assert.deepStrictEqual(sizes, [20, 5]);
    assert.strictEqual(r.posted, 25);
    assert.strictEqual(r.pending, 0);
  });

/* Claimed-assignment lease (2026-12-21 live trap): restart /
   start degrade must re-pend, running ids report joined, and
   duplicate typed asks ack-clear server-side. */
test("update for not-running session re-pends and restarts",
  async () => {
    const m = manager();
    const bodies = [];
    let poll = 0;
    const fetchImpl = async (url, opts) => {
      const body = JSON.parse(opts.body);
      bodies.push(body);
      poll++;
      if (poll === 1) return { ok: true, json: async () => ({
        ok: true, server_time: 10, assignments: [],
        updates: [{ assignment_id: "asg-1", room: "K7QX",
          scope: "whole", session_id: "sess-1",
          seats: { "seat-a": { consentGranted: true } },
          typed_asks: [] }] }) };
      return { ok: true, json: async () => ({
        ok: true, server_time: 11, updates: [],
        assignments: [{ assignment_id: "asg-1", room: "K7QX",
          scope: "whole", skin: "quest",
          capability: "fresh-cap", session_id: "sess-1",
          seats: { "seat-a": { consentGranted: true } } }] }) };
    };
    const r = await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl });
    assert.strictEqual(r.started, 1,
      "restarted within the same poll cycle");
    assert.deepStrictEqual(bodies[1].repend_assignment_ids,
      ["asg-1"]);
    assert.ok(m.sessions.has("K7QX:whole"));
    /* Next poll reports it running (joined_at server-side). */
    await pollAssignments(m, { ...POLL_OPTS,
      fetchImpl: async (url, opts) => {
        bodies.push(JSON.parse(opts.body));
        return { ok: true, json: async () => ({
          ok: true, server_time: 12, assignments: [],
          updates: [] }) };
      } });
    assert.deepStrictEqual(
      bodies[bodies.length - 1].running_assignment_ids,
      ["asg-1"]);
    await m.stopAll();
  });

test("start degrade re-pends; cap degrade waits", async () => {
  const logs = [];
  const m = new WorkerManager({ log: (...a) =>
      logs.push(a.join(" ")),
    adapterFactory: () => ({ connect: async () => {
        throw new Error("connect_failed"); },
      disconnect: async () => {} }),
    fetchImpl: async () => ({ ok: true,
      json: async () => ({ ok: true,
        livekit_url: "wss://example.livekit.cloud",
        token: mintJwt("K7QX", "whole"),
        voice_room: "capades-K7QX-whole", scope: "whole",
        identity: "agent-whole",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        capability_next: "next-cap" }) }) });
  const bodies = [];
  let poll = 0;
  const fetchImpl = async (url, opts) => {
    bodies.push(JSON.parse(opts.body));
    poll++;
    return { ok: true, json: async () => ({
      ok: true, server_time: poll, updates: [],
      assignments: poll === 1 ? [{ assignment_id: "asg-2",
        room: "K7QX", scope: "whole", skin: "quest",
        capability: "cap", seats: {} }] : [] }) };
  };
  await pollAssignments(m, { ...POLL_OPTS, fetchImpl });
  assert.deepStrictEqual(bodies[1].repend_assignment_ids,
    ["asg-2"], "degraded claim sent back to pending");
  assert.strictEqual(m.sessions.size, 0);
  m.queueRepend("asg-cap", 30000);
  assert.deepStrictEqual(m.dueRependIds(), [],
    "cap degrade re-pend is delayed, not churned");
});

test("duplicate typed ask acks clear server-side", async () => {
  const logs = [], posts = [], bodies = [];
  const m = typedManager(logs);
  await pollAssignments(m, { ...POLL_OPTS,
    fetchImpl: feedFetch({ ok: true, server_time: 1,
      assignments: [ASSIGN], updates: [] }, posts) });
  const update = { ok: true, server_time: 2, assignments: [],
    updates: [{ room: "K7QX", scope: "whole",
      session_id: "sess-1",
      seats: { "seat-1": { consentGranted: true } },
      typed_asks: [{ id: "d1", seat_id: "seat-1",
        audience: "steward_only", text: "alone once" }] }] };
  await pollAssignments(m, { ...POLL_OPTS,
    fetchImpl: feedFetch(update, posts) });
  assert.strictEqual(posts.length, 1);
  /* Replay: duplicate, no second answer post; ack rides poll. */
  const replayFetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    bodies.push(body);
    if (body.action === "typed_answer") {
      posts.push(body);
      return { ok: true, json: async () => ({ ok: true,
        stored: 0 }) };
    }
    return { ok: true, json: async () => update };
  };
  await pollAssignments(m, { ...POLL_OPTS,
    fetchImpl: replayFetch });
  await pollAssignments(m, { ...POLL_OPTS,
    fetchImpl: replayFetch });
  const ackPoll = bodies.find((b) =>
    b.action === "assignment_poll" &&
    (b.typed_ask_acks || []).some((a) => a.id === "d1"));
  assert.ok(ackPoll, "duplicate ask acked: " +
    JSON.stringify(bodies.map((b) => b.typed_ask_acks)));
  assert.strictEqual(
    posts.filter((p) => p.typed_answers.some(
      (a) => a.id === "d1")).length, 1,
    "answer posted exactly once");
  await m.stopAll();
});

test("php lease/ack/veiled pins", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  /* Voice-token family: endpoint + libs (carves moved
     repend/ack/fetch into voice-token-lib.php and
     voice-typed-asks-lib.php). Same pins. */
  const php = ["voice-token.php", "voice-token-lib.php",
    "voice-typed-asks-lib.php", "voice-token-store-lib.php",
    "voice-token-session-actions-lib.php",
    "voice-token-facilitator-actions-lib.php",
    "voice-token-private-actions-lib.php"].map((f) => fs.readFileSync(
    path.join(__dirname,
      "../../site-tree/public_html/hosted/api/" + f),
    "utf8")).join("\n");
  const pollAt = php.indexOf("assignment_poll");
  const decryptAt = php.indexOf("Decrypt BEFORE claiming");
  const claimAt = php.indexOf("claimed_at = :now", decryptAt);
  assert.ok(decryptAt > pollAt && claimAt > decryptAt,
    "decrypt before claim");
  assert.match(php, /running_assignment_ids/);
  assert.match(php, /repend_assignment_ids/);
  assert.match(php, /function rependAssignment/);
  assert.match(php, /assignmentStranded/);
  assert.ok(php.includes("OR joined_at > :now - 90"),
    "heartbeat extends only pending/fresh-joined");
  assert.ok(php.includes(
    "intval($row['joined_at']) < $now - 90"),
    "stale joined heartbeat strands and re-pends");
  assert.match(php, /'veiled' => \$veiled === true/);
  assert.match(php, /typed_answers_ack/);
  assert.match(php, /function ackTypedAnswers/);
  assert.match(php, /function clearTypedAsks/);
  const fetchAt = php.indexOf("function fetchTypedAnswers");
  const fetchEnd = php.indexOf("\nfunction ", fetchAt);
  const fetchBody = php.slice(fetchAt,
    fetchEnd > fetchAt ? fetchEnd : undefined);
  assert.ok(fetchBody.length > 100, "fetchTypedAnswers body found");
  assert.ok(!fetchBody.includes(
    "DELETE FROM voice_typed_answers"),
    "fetch does not delete before routing");
  const lib = fs.readFileSync(path.join(__dirname,
    "../../site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8");
  assert.match(lib, /facilitator_lines/);
  assert.match(lib, /worker-facilitator/);
});

test("poll cursors on since_ms/server_time_ms, not seconds",
  async () => {
  // 2026-12-23: second-granularity cursor hid same-second
  // host updates until a later-second update landed.
  const m = manager();
  const bodies = [];
  const replies = [
    { ok: true, server_time: 100, server_time_ms: 100400,
      assignments: [], updates: [] },
    { ok: true, server_time: 100, server_time_ms: 100600,
      assignments: [], updates: [] },
    // Older server: no server_time_ms; ms cursor holds.
    { ok: true, server_time: 101, assignments: [],
      updates: [] },
  ];
  let i = 0;
  const fetchImpl = async (url, opts) => {
    bodies.push(JSON.parse(opts.body));
    const payload = replies[Math.min(i, replies.length - 1)];
    i += 1;
    return { ok: true, json: async () => payload };
  };
  const opts = { url: "https://capades.io/api/voice-token.php",
    workerKey: "w".repeat(24), workerId: "worker-1",
    fetchImpl };
  const r1 = await pollAssignments(m, opts);
  assert.strictEqual(bodies[0].since, 0);
  assert.strictEqual(bodies[0].since_ms, 0);
  assert.strictEqual(r1.serverTime, 100);
  assert.strictEqual(r1.serverTimeMs, 100400);
  const r2 = await pollAssignments(m, { ...opts,
    since: r1.serverTime, sinceMs: r1.serverTimeMs });
  assert.strictEqual(bodies[1].since, 100);
  assert.strictEqual(bodies[1].since_ms, 100400,
    "same-second poll advances by ms");
  assert.strictEqual(r2.serverTimeMs, 100600);
  const r3 = await pollAssignments(m, { ...opts,
    since: r2.serverTime, sinceMs: r2.serverTimeMs });
  assert.strictEqual(bodies[2].since_ms, 100600);
  assert.strictEqual(r3.serverTime, 101);
  assert.strictEqual(r3.serverTimeMs, 100600,
    "no server_time_ms: ms cursor not reset");
  await m.stopAll();
});

test("php updated_ms poll-cursor pins", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const api = (f) => fs.readFileSync(path.join(__dirname,
    "../../site-tree/public_html/hosted/api/" + f), "utf8");
  const php = ["voice-token.php", "voice-token-store-lib.php",
    "voice-token-session-actions-lib.php",
    "voice-token-facilitator-actions-lib.php",
    "voice-token-private-actions-lib.php"].map(api).join("\n");
  const lib = api("voice-token-lib.php");
  const mcp = fs.readFileSync(path.join(__dirname,
    "../../site-tree/public_html/mcp-server/lib-rooms-sync.php"),
    "utf8");
  // Migration + helper.
  assert.match(php,
    /ADD COLUMN updated_ms INTEGER/);
  assert.match(lib, /function nowMs\(\)/);
  assert.match(lib, /microtime\(true\) \* 1000/);
  // Every writer that bumps updated_at stamps updated_ms:
  // counts must match across endpoint, lib, and MCP steer,
  // so a future unstamped writer fails here instead of
  // silently going invisible to same-second polls.
  const count = (s, re) => (s.match(re) || []).length;
  for (const [name, src] of [["voice-token.php", php],
      ["voice-token-lib.php", lib],
      ["lib-rooms-sync.php", mcp]])
    assert.strictEqual(
      count(src, /updated_ms = :nowms/g),
      count(src, /updated_at = :now/g),
      name + ": every updated_at bump stamps updated_ms");
  // Inserts stamp too (claim/update cursor starts past them).
  assert.strictEqual(
    count(php, /created_at, updated_at, updated_ms/g), 2,
    "both assignment inserts carry updated_ms");
  // Poll: ms cursor in, legacy NULL replay fallback,
  // server_time_ms out, captured before the updates query.
  assert.match(php, /\$input\['since_ms'\]/);
  assert.ok(php.includes("updated_ms > :since_ms"),
    "updates filter on updated_ms > since_ms");
  assert.ok(php.includes("updated_ms IS NULL"),
    "legacy rows replay via fallback");
  assert.ok(php.includes("updated_at >= :since_replay"),
    "fallback window is updated_at >= since-1");
  assert.ok(php.includes("$since - 1"),
    "replay bound is since-1");
  assert.ok(!php.includes(
    "worker_id = :wid AND updated_at > :since"),
    "second-granularity update filter is gone");
  assert.match(php, /'server_time_ms' => \$serverMs/);
  const captureAt = php.indexOf("$serverMs = nowMs();");
  const queryAt = php.indexOf("updated_ms > :since_ms");
  assert.ok(captureAt > 0 && captureAt < queryAt,
    "server_time_ms captured before updates query");
  // MCP steer migrates the column itself (can run first).
  assert.match(mcp, /PRAGMA table_info\(voice_assignments\)/);
  assert.match(mcp, /ADD COLUMN updated_ms INTEGER/);
});
