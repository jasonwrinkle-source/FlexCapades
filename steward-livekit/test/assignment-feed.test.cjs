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
  const php = fs.readFileSync(require("node:path").join(__dirname,
    "../../site-tree/public_html/hosted/api/voice-token.php"), "utf8");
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
