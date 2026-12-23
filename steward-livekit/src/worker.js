"use strict";
/* Facilitator worker process: many isolated room sessions in one
   process. Assignments arrive as JSON (file path in
   CAPADES_ASSIGNMENTS or stdin lines): {room, scope, skin,
   livekitUrl, capability, tokenUrl, seats} — skin is required
   (vanilla verified, never assumed), seats carries each seat's own
   explicit mic-consent record ({consentGranted:true,...}); absent
   consent means that seat's audio is dropped untranscribed. The
   agent capability is exchanged at voice-token.php join_token and
   every returned field plus the JWT grants are verified fail-closed
   before joining exactly capades-<room>-<scope> as agent-<scope>.
   The LiveKit API secret never reaches this worker: an assignment
   carrying a secret/key field is refused outright. Free-tier caps
   are hard and enforced live: at cap, voice degrades to nonvoice
   plainly; nothing bills silently. No live claim rides on this
   until token hardening passes YoBiche validation.
   Assignment feed (2026-12-20): with CAPADES_ASSIGNMENT_URL +
   CAPADES_WORKER_KEY set, the worker polls voice-token.php
   assignment_poll, claims host-enqueued assignments (agent
   capability issued server-side, never via host phone), and
   applies consent/cancel updates live. Hosting assumption:
   LiveKit Cloud free Build agent hosting (no UDP egress problem,
   no $5/mo self-host) with LiveKit Inference STT/LLM/TTS credits
   hard-capped by the free-tier caps below; provider adapters
   stay swappable BYOK via env. File/stdin assignments remain
   for local testing.
   Typed answer post-back (2026-12-21): answers produced while
   polling (assignment start, duplicate-poll update, feed update)
   are posted to voice-token.php typed_answer keyed by stable ask
   id + session_id/scope from the poll payload — Steward-alone
   answers relayed:false, group answers for chat echo. Posting
   is retry-safe: failures stay in a bounded in-memory outbox and
   re-post on later polls; the PHP store is INSERT OR IGNORE on
   (session_id, answer_id), so a re-post never duplicates. Answer
   words are never logged — counts and reason codes only.
   Claimed-assignment lease (2026-12-21): every poll reports
   running assignment ids (joined_at server-side); a start
   degrade or an update for a session this worker is not
   running queues the assignment for re-pending (fresh
   capability server-side) instead of stranding it claimed.
   Duplicate/dropped typed asks ack server-side so they clear
   instead of replaying after a restart.
   Dispatch wake (2026-12-21 23:54): a bare polling container
   sleeps in LiveKit Cloud Scheduling, so direct voice and
   Steward-alone text got dead air until a manual restart.
   Person/facilitator tokens now explicitly dispatch agent
   capades-steward; this process registers that agent with
   the Agents SDK and each dispatched job (src/dispatch.mjs)
   runs the same polling manager while its room is live.
   The main-process poller stays as fallback. Every process
   polls under a unique worker id so one process can never
   re-pend another's live claim. */
const fs = require("node:fs");
const { FacilitatorSession, assertVanilla, DEFAULT_CAPS } =
  require("./session");
const { LiveKitAdapter } = require("./livekit-adapter");
const { makeStt, makeLlm, makeTts } = require("./providers");
const { McpClient } = require("./mcp-client");
const FREE_TIER = { maxRooms: 20, maxConcurrentConnections: 100,
  maxParticipantMinutes: 5000, maxAgentMinutes: 1000,
  /* Private one-to-one AI conversations share the same hard
     free-tier pool; at most this many at once across all rooms,
     so private help can never starve the group facilitator. */
  maxPrivateSessions: 4 };
function decodeJwtClaims(jwt) {
  const parts = String(jwt || "").split(".");
  if (parts.length !== 3) throw new Error("join_token_bad_jwt");
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url")
      .toString("utf8"));
  } catch { throw new Error("join_token_bad_jwt"); }
}
/* Verify the minted JWT is scoped to exactly this room/identity
   with microphone-only publish and no admin/recorder grants. The
   signature is LiveKit's to check; scope/grants are ours, and a
   token minted wider than the invariant is refused here. */
function verifyTokenClaims(jwt, room, scope, nowMs) {
  const c = decodeJwtClaims(jwt);
  const v = c.video || {};
  if (c.sub !== "agent-" + scope)
    throw new Error("join_token_identity_mismatch");
  if (v.room !== `capades-${room}-${scope}` || v.roomJoin !== true)
    throw new Error("join_token_room_mismatch");
  if (!c.exp || c.exp * 1000 <= nowMs)
    throw new Error("join_token_expired");
  if (v.canPublishData === true || v.roomAdmin === true ||
      v.roomCreate === true || v.hidden === true ||
      v.recorder === true || v.canUpdateOwnMetadata === true)
    throw new Error("join_token_grants_too_wide");
  const sources = v.canPublishSources;
  if (!Array.isArray(sources) || sources.length !== 1 ||
      sources[0] !== "microphone")
    throw new Error("token_grant_not_microphone_only");
  return c;
}
/* Consent normalization: explicit-true only. Truthy
   strings/numbers and absent records are off. Veiled is
   attribution, not a consent revocation (UI: "Facilitator
   hearing group voice; Veiled anonymous"): a Veiled seat with
   an explicit group-voice record is heard anonymously, and its
   name / name-sharing scopes are stripped so identity cannot
   reach the transcript or reply context. Private voice is the
   exception: it still refuses a Veiled owner, explicitly. */
function cleanSeats(seats) {
  const out = {};
  for (const [id, meta] of Object.entries(seats || {})) {
    const veiled = !!(meta && meta.veiled === true);
    const rec = { ...(meta || {}), veiled,
      consentGranted: !!(meta && meta.consentGranted === true) };
    if (veiled) {
      delete rec.name;
      delete rec.nameSharedScopes;
      delete rec.sharedScopes;
      delete rec.nameSharedScope;
    }
    out[id] = rec;
  }
  return out;
}
function typedAsksOf(src) {
  if (!src || typeof src !== "object") return [];
  const list = src.typed_asks || src.typedAsks ||
    src.private_asks || src.privateAsks ||
    src.typed_questions || src.typedQuestions;
  if (Array.isArray(list)) return list;
  if (src.typed_ask && typeof src.typed_ask === "object")
    return [src.typed_ask];
  if (src.typed && typeof src.typed === "object") return [src.typed];
  return [];
}
class WorkerManager {
  constructor({ env = process.env, caps = {}, adapterFactory = null,
    fetchImpl = null, now = () => Date.now(),
    log = (...a) => console.error(...a) } = {}) {
    this.env = env; this.caps = { ...FREE_TIER, ...caps };
    this.adapterFactory = adapterFactory; this.now = now; this.log = log;
    this.fetchImpl = fetchImpl || ((...a) => fetch(...a));
    this.sessions = new Map(); this.starting = new Map();
    this.agentMinutesUsed = 0;
    this.participantMinutesUsed = 0;
    /* Typed answers awaiting post-back (see header). Bounded;
       words live here only until the PHP channel accepts them. */
    this.pendingTypedAnswers = [];
    this.pendingRepend = []; /* {id, at} due-time queue */
    this.pendingTypedAskAcks = []; /* {session_id, scope, id} */
  }
  queueRepend(id, delayMs = 0) {
    if (!id) return;
    const at = this.now() + delayMs;
    const old = this.pendingRepend.find((r) => r.id === id);
    if (old) old.at = Math.min(old.at, at);
    else this.pendingRepend.push({ id, at });
  }
  dueRependIds() {
    const now = this.now();
    const due = this.pendingRepend
      .filter((r) => r.at <= now).map((r) => r.id);
    this.pendingRepend =
      this.pendingRepend.filter((r) => r.at > now);
    return due;
  }
  flushTypedAnswersSoon() {
    const url = this.env.CAPADES_ASSIGNMENT_URL;
    const workerKey = this.env.CAPADES_WORKER_KEY;
    if (!url || !workerKey || !this.pendingTypedAnswers.length)
      return;
    postTypedAnswers(this, { url, workerKey,
      fetchImpl: this.fetchImpl })
      .catch((e) => this.log("typed_answer_post_failed",
        String(e.message || e)));
  }
  queueTypedAskAck(sessionId, scope, id) {
    if (!sessionId || !id) return;
    if (!this.pendingTypedAskAcks.some((a) =>
        a.session_id === sessionId && a.scope === scope &&
        a.id === id))
      this.pendingTypedAskAcks.push(
        { session_id: sessionId, scope: scope || "whole", id });
  }
  runningAssignmentIds() {
    const ids = [];
    for (const s of this.sessions.values())
      if (s.assignmentId) ids.push(s.assignmentId);
    return ids;
  }
  key(room, scope) { return room + ":" + scope; }
  async exchangeCapability(a) {
    if (a.jwt) {
      verifyTokenClaims(a.jwt, a.room, a.scope, this.now());
      return a.jwt;
    }
    if (!a.capability || !a.tokenUrl)
      throw new Error("missing_agent_capability");
    if (!/^https:\/\//.test(a.tokenUrl) &&
        !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(a.tokenUrl))
      throw new Error("token_url_must_be_https");
    const r = await this.fetchImpl(a.tokenUrl, { method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "join_token",
        capability: a.capability }) });
    if (!r.ok) throw new Error("join_token_http_" + r.status);
    const j = await r.json();
    const jwt = j.token || j.jwt;
    if (!jwt) throw new Error("join_token_no_jwt");
    /* voice-token.php contract (verified against the PHP source):
       {ok, livekit_url, token, voice_room, scope, identity,
       expires_at}. Verify every field, fail closed. */
    const wantRoom = `capades-${a.room}-${a.scope}`;
    if (j.voice_room !== wantRoom) throw new Error("join_token_room_mismatch");
    if (j.scope !== a.scope) throw new Error("join_token_scope_mismatch");
    if (j.identity !== "agent-" + a.scope)
      throw new Error("join_token_identity_mismatch");
    if (!j.livekit_url || !/^wss:\/\//.test(j.livekit_url))
      throw new Error("join_token_url_mismatch");
    if (a.livekitUrl && j.livekit_url !== a.livekitUrl)
      throw new Error("join_token_url_mismatch");
    if (!j.expires_at || j.expires_at * 1000 <= this.now())
      throw new Error("join_token_expired");
    verifyTokenClaims(jwt, a.room, a.scope, this.now());
    a.livekitUrl = j.livekit_url;
    /* Rotation: hardened PHP returns capability_next; until it
       does, the spent capability is dropped, never replayed —
       rejoin needs a freshly issued capability. */
    if (j.capability_next) a.capability = j.capability_next;
    else { delete a.capability; a.capabilitySpent = true; }
    return jwt;
  }
  liveAgentMinutes() {
    let total = this.agentMinutesUsed;
    for (const s of this.sessions.values())
      total += (this.now() - s.startedAt) / 60000;
    return total;
  }
  liveParticipantMinutes() {
    let total = this.participantMinutesUsed;
    for (const s of this.sessions.values())
      total += s.session.participantMinutes();
    return total;
  }
  liveConnections() {
    let total = 0;
    for (const s of this.sessions.values())
      total += 1 + s.session.seats.size;
    return total;
  }
  privateCount() {
    let n = 0;
    for (const s of this.sessions.values())
      if (String(s.session.scope).startsWith("private-")) n += 1;
    return n;
  }
  capHit(scope) {
    if (String(scope || "").startsWith("private-") &&
        this.privateCount() >= this.caps.maxPrivateSessions)
      return "private_session_cap";
    if (this.sessions.size >= this.caps.maxRooms) return "room_cap";
    if (this.liveAgentMinutes() >= this.caps.maxAgentMinutes)
      return "agent_minutes_cap";
    if (this.liveParticipantMinutes() >=
        this.caps.maxParticipantMinutes)
      return "participant_minutes_cap";
    if (this.liveConnections() >= this.caps.maxConcurrentConnections)
      return "connection_cap";
    return null;
  }
  degradeResult(reason) {
    /* Limit claims carry the reason + counted usage (Jason,
       2026-12-22: dashboard read 3198/5000 participant
       minutes while the room heard a limit claim — the
       claim must be checkable against the dashboard). */
    return { ok: false, fallback: "nonvoice", reason,
      message: "Facilitator voice is at its limit (" + reason +
        "; agent " + Math.round(this.liveAgentMinutes()) +
        "/" + this.caps.maxAgentMinutes + " min, participant " +
        Math.round(this.liveParticipantMinutes()) + "/" +
        this.caps.maxParticipantMinutes +
        " min); the room continues by text and hold-to-talk." };
  }
  /* Single-flight start (2026-12-22 live): concurrent polls
     both passed the existing check (sessions set only after
     connect), joined as the same identity, kicked each
     other, garbled host audio, typed asks hit not_running. */
  async start(a) {
    const key = a && this.key(a.room, a.scope);
    if (key && this.starting.has(key))
      return this.starting.get(key);
    const run = this.startOnce(a).finally(() => {
      if (key) this.starting.delete(key);
    });
    if (key) this.starting.set(key, run);
    return run;
  }
  async startOnce(a) {
    /* Vanilla law verified, not assumed: skin must be stated. */
    if (!a || !a.skin) throw new Error("missing_skin_vanilla_unverified");
    assertVanilla(a.skin);
    if (!/^[A-Za-z0-9_.-]{1,64}$/.test(String(a.room || "")))
      throw new Error("bad_room");
    for (const k of Object.keys(a))
      if (/secret|api_?key/i.test(k))
        throw new Error("secret_must_not_reach_worker");
    if (a.livekitUrl && !/^wss:\/\//.test(a.livekitUrl))
      throw new Error("livekit_url_must_be_wss");
    if (String(a.scope || "").startsWith("private-")) {
      /* Exactly one seat - the owner - with explicit consent.
         Any other shape is refused before a token is exchanged. */
      const owner = "seat-" + String(a.scope).slice(8);
      const seats = cleanSeats(a.seats || a.seatMeta || {});
      const ids = Object.keys(seats);
      if (ids.length !== 1 || ids[0] !== owner ||
          seats[owner].consentGranted !== true ||
          seats[owner].veiled === true)
        throw new Error("private_scope_seat_mismatch");
    }
    const key = this.key(a.room, a.scope);
    const existing = this.sessions.get(key);
    if (existing && !existing.session.closed)
      return { ok: true, existing: true, key };
    if (existing) this.sessions.delete(key); /* closed: restart */
    const cap = this.capHit(a.scope);
    if (cap) return this.degradeResult(cap);
    /* Assignment caps may only tighten the defaults, never raise. */
    const caps = {};
    for (const [k, v] of Object.entries(a.caps || {}))
      if (k in DEFAULT_CAPS && Number.isFinite(v))
        caps[k] = Math.min(v, DEFAULT_CAPS[k]);
    const session = new FacilitatorSession({ room: a.room,
      scope: a.scope, skin: a.skin,
      mcp: new McpClient({ url: this.env.CAPADES_MCP_URL ||
        "https://capades.io/mcp", token: this.env.CAPADES_MCP_TOKEN }),
      mcpBinding: a.mcp_binding || null,
      roomUrl: this.env.CAPADES_ROOM_URL ||
        "https://capades.io/mcp/room.php",
      stt: makeStt(this.env), llm: makeLlm(this.env),
      tts: makeTts(this.env, { log: this.log }),
      caps, now: this.now, log: this.log,
      announced: a.announced === true });
    /* Brain + LiveKit voices durable on the assignment row
       (Jason, 2026-12-22): a worker restart/reclaim must
       restore the host BYOK choice and picked voices, not
       start brainless waiting for a one-shot control ask
       the host sent-cache will never re-send. */
    if (a.steward_model !== undefined &&
        a.steward_model !== null)
      session.setStewardModel(a.steward_model);
    /* Topic durable on the row like the brain (23:52):
       reclaim restores the bound topic name/context
       before any typed ask or voice turn. */
    if (a.topic_context || a.topic_id)
      session.setTopicContext(a.topic_context || null,
        a.topic_id || null);
    else if (a.topic_context === "" || a.topic_id === "")
      session.clearTopicContext();
    session.tts?.setVoices?.(a.livekit_facilitator_voice,
      a.livekit_steward_voice);
    session.onByokRequest = (req) => {
      queueTypedAnswers(this, postableTypedAnswers(
        [{ id: req.id, seat_id: "seat-host",
           audience: "byok_llm_request",
           answerText: req.payload, relayed: false }],
        { room: a.room, scope: a.scope,
          sessionId: a.session_id || null }));
      this.log("byok_llm_request", a.scope, req.id);
      /* Post now, not at poll end: the host cannot generate
         until it sees the request. */
      this.flushTypedAnswersSoon();
    };
    let adapter = null;
    try {
      const jwt = await this.exchangeCapability(a);
      /* Live consent map: feed updates mutate it; adapter reads
         through the function, so revocation lands without rejoin. */
      const seatMeta = cleanSeats(a.seats || a.seatMeta || {});
      adapter = this.adapterFactory
        ? this.adapterFactory({ url: a.livekitUrl, token: jwt, session,
            seatMeta: (id) => seatMeta[id] })
        : new LiveKitAdapter({ url: a.livekitUrl, token: jwt, session,
            seatMeta: (id) => seatMeta[id], log: this.log });
      a._seatMeta = seatMeta;
      await adapter.connect();
    } catch (e) {
      /* Connect/announce/token failure degrades plainly to text;
         the session is never registered half-joined. */
      if (adapter) await adapter.disconnect().catch(() => {});
      else session.close();
      this.log("facilitator_degraded", session.voiceRoom,
        String(e.message || e));
      return this.degradeResult(String(e.message || e));
    }
    this.sessions.set(key, { session, adapter, startedAt: this.now(),
      assignment: a, assignmentId: a.assignment_id || null,
      seatMeta: a._seatMeta || {} });
    this.log("facilitator_joined", session.voiceRoom, session.identity);
    const out = { ok: true, key, voiceRoom: session.voiceRoom };
    /* Typed questions riding the assignment are answered now,
       not left waiting for a voice turn that may never come. */
    const asks = typedAsksOf(a);
    if (asks.length || (a.steering || []).length || a.verbatim) {
      const r = await this.applyUpdate({ room: a.room,
        scope: a.scope, session_id: a.session_id || null, seats: a.seats || a.seatMeta || {},
        steering: a.steering || [],
        verbatim: a.verbatim || null,
        typed_asks: asks }).catch((e) => {
          this.log("typed_failed", key, String(e.message || e));
          return null;
        });
      if (r && r.answers) out.answers = r.answers;
    }
    return out;
  }
  /* Live cap enforcement, not just at join: sessions past duration /
     participant-minute / token caps stop; aggregate agent-minute or
     participant-minute exhaustion stops voice everywhere. Every
     stop is a plain degrade to text, logged. */
  async enforceCaps() {
    const stopped = [];
    const aggregate = this.liveAgentMinutes() >=
        this.caps.maxAgentMinutes ||
      this.liveParticipantMinutes() >= this.caps.maxParticipantMinutes;
    for (const [key, s] of [...this.sessions.entries()]) {
      const cap = s.session.checkCaps();
      const hard = cap && cap !== "rate_cap";
      if (aggregate || hard) {
        this.log("facilitator_cap_stop", key,
          aggregate ? "aggregate_cap" : cap);
        const [room, scope] = key.split(":");
        await this.stop(room, scope);
        stopped.push(key);
      }
    }
    while (this.liveConnections() > this.caps.maxConcurrentConnections &&
        this.sessions.size) {
      const key = [...this.sessions.keys()].pop();
      this.log("facilitator_cap_stop", key, "connection_cap");
      const [room, scope] = key.split(":");
      await this.stop(room, scope);
      stopped.push(key);
    }
    return stopped;
  }
  /* Feed update: cancellation stops the session plainly; a seat
     whose consent is absent/false in the new record is opted out
     live (audio dropped), consent true re-allows only seats the
     record explicitly grants. */
  async applyUpdate(u) {
    const key = this.key(u.room, u.scope);
    const s = this.sessions.get(key);
    if (!s) return { ok: false, reason: "not_running" };
    if (u.cancelled) { await this.stop(u.room, u.scope);
      return { ok: true, cancelled: true, key }; }
    /* Seat records are authoritative only when carried: a
       typed-only or steering-only update must not read as
       "everyone revoked consent". */
    const hasSeats = !!(u.seats && typeof u.seats === "object");
    const seats = cleanSeats(hasSeats ? u.seats : {});
    /* A Veiled transition in group voice only anonymizes; in a
       private scope it ends the session (server gate parity). */
    /* Veiled owner stays anonymous in private voice; name
       already stripped at seat admission. */
    if (hasSeats)
      for (const id of Object.keys(s.seatMeta))
        if (!seats[id] || seats[id].consentGranted !== true)
          s.session.optOut(id);
    for (const [id, meta] of Object.entries(seats)) {
      s.seatMeta[id] = meta;
      if (meta && meta.consentGranted === true)
        s.session.optedOut.delete(id);
      else s.session.optOut(id);
      this.log("consent_verdict", id,
        meta.consentGranted === true
          ? (meta.veiled ? "ok_veiled_anonymous" : "ok")
          : "no_consent",
        "veiled:" + !!meta.veiled);
    }
    /* Director-and-actor: steering notes queue for the next
       reply; a verbatim line is spoken as written. */
    if (u.steward_model !== undefined &&
        u.steward_model !== null)
      s.session.setStewardModel(u.steward_model);
    if (u.topic_context || u.topic_id)
      s.session.setTopicContext(u.topic_context || null,
        u.topic_id || null);
    else if (u.topic_context === "" || u.topic_id === "")
      s.session.clearTopicContext();
    s.session.tts?.setVoices?.(u.livekit_facilitator_voice,
      u.livekit_steward_voice);
    if (u.mcp_binding) s.session.setMcpBinding(u.mcp_binding);
    for (const note of Array.isArray(u.steering) ? u.steering : [])
      s.session.addSteering(note);
    if (u.verbatim && (typeof u.verbatim === "string" ||
        typeof u.verbatim === "object"))
      await s.session.speakVerbatim(u.verbatim)
        .catch((e) => this.log("verbatim_failed", key,
          String(e.message || e)));
    /* Typed Steward questions: group-audience asks are answered
       aloud (degrade/pause lines honored via the adapter);
       Steward-alone asks are answered to the asker only and
       returned to the caller — never spoken, queued, or logged
       with their text. */
    const answers = [];
    for (const ask of typedAsksOf(u)) {
      const a = ask && typeof ask === "object" ? ask : {};
      const rawSeat = String(a.seat_id || a.seatId ||
        a.senderId || a.seat || "");
      const seatId = rawSeat.startsWith("seat-")
        ? rawSeat : "seat-" + rawSeat;
      const meta = s.seatMeta[seatId] || {};
      const veiled = meta.veiled === true || a.veiled === true ||
        a.anonymous === true;
      const seat = { ...meta, id: seatId,
        voiceRoom: s.session.voiceRoom, veiled };
      if (veiled) delete seat.name;
      const audience = a.audience ||
        (u.private_asks || u.privateAsks ? "steward_only" : "group");
      const runAsk = async () => {
      try {
        const r = await s.session.typedTurn(
          a.text || a.question || "", seat,
          { audience, anonymous: veiled,
            topicId: a.topic_id || a.topicId || null,
            topicContext: a.topic_context ||
              a.topicContext || null,
            stewardModel: a.steward_model !== undefined
              ? a.steward_model
              : (a.stewardModel !== undefined
                ? a.stewardModel : null),
            id: a.id || a.client_ask_id || a.clientId });
        if (r.audience !== "steward_only" &&
            s.adapter && s.adapter.handleResult)
          await s.adapter.handleResult(r);
        else if (r.degraded || r.dropped)
          this.log("typed_degraded", key, r.stage || "",
            r.reason || "");
        return { id: a.id || a.client_ask_id ||
            a.clientId || null, seat_id: seatId,
          audience: r.audience || audience,
          answerText: r.answerText || r.speechText || null,
          degraded: !!r.degraded, dropped: !!r.dropped,
          duplicate: !!r.duplicate, reason: r.reason || null,
          relayed: r.relayed === true };
      } catch (e) {
        const why = String(e.message || e);
        this.log("typed_failed", key, why);
        return { id: a.id || a.client_ask_id ||
            a.clientId || null, seat_id: seatId,
          audience, degraded: true, reason: why,
          answerText: "Steward answering failed (" + why +
            "). This is not evidence of a microphone " +
            "problem. Please try again.", relayed: false };
      }
      };
      /* BYOK deadlock (Jason, 2026-12-22): a BYOK typed/
         start-cue turn waits on the host browser, whose
         result arrives as a typed ask in a later poll — but
         this poll is single-flight and was awaiting the turn,
         so the result could never land and every BYOK turn
         hit byok_host_timeout. Run BYOK asks in background;
         answer posts when it lands. Poll stays free. */
      const model = a.steward_model !== undefined
        ? a.steward_model
        : (a.stewardModel !== undefined ? a.stewardModel
          : s.session.stewardModel);
      const byokTurn = /^byok:/.test(String(model || "")) &&
        !["byok_llm_result", "steward_model", "topic_context"]
          .includes(audience);
      if (byokTurn) {
        runAsk().then((ans) => {
          queueTypedAnswers(this, postableTypedAnswers([ans],
            { room: u.room, scope: u.scope,
              sessionId: u.session_id || null }));
          this.flushTypedAnswersSoon();
        }).catch((e) => this.log("typed_failed", key,
          String(e.message || e)));
        answers.push({ id: a.id || a.client_ask_id ||
            a.clientId || null, seat_id: seatId, audience,
          answerText: null, duplicate: true, relayed: false });
      } else answers.push(await runAsk());
    }
    return answers.length
      ? { ok: true, key, answers } : { ok: true, key };
  }
  async stop(room, scope) {
    const key = this.key(room, scope); const s = this.sessions.get(key);
    if (!s) return { ok: false, reason: "not_running" };
    this.agentMinutesUsed += (this.now() - s.startedAt) / 60000;
    this.participantMinutesUsed += s.session.participantMinutes();
    await s.adapter.disconnect(); this.sessions.delete(key);
    return { ok: true, key };
  }
  async stopAll() {
    for (const key of [...this.sessions.keys()]) {
      const [room, scope] = key.split(":");
      await this.stop(room, scope);
    }
  }
  status() { return { rooms: [...this.sessions.keys()],
    agentMinutesUsed: Math.round(this.liveAgentMinutes() * 10) / 10,
    participantMinutesUsed:
      Math.round(this.liveParticipantMinutes() * 10) / 10,
    connections: this.liveConnections(), caps: this.caps }; }
}
/* --- Typed answer post-back -----------------------------------
   PHP contract (voice-token.php storeTypedAnswers): POST
   {action:"typed_answer", worker_key, session_id, scope,
   typed_answers:[{id, seat_id, audience, answerText, relayed}]}
   -> {ok:true, stored:n}. Ids/seats must match vId, text must be
   non-empty, a steward_only answer claiming relayed:true is
   refused server-side, at most 20 answers per post, and the raw
   body cap is 16384 bytes — so chunk by count AND bytes. */
const TYPED_ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const PENDING_TYPED_CAP = 100;
function postableTypedAnswers(answers, { room, scope, sessionId }) {
  const out = [];
  for (const a of Array.isArray(answers) ? answers : []) {
    if (!a || typeof a !== "object") continue;
    const id = String(a.id || "");
    const seatId = String(a.seat_id || a.seatId || "");
    const text = typeof a.answerText === "string"
      ? a.answerText.trim() : "";
    /* Duplicate asks carry no text (already answered once; a
       failed first post is still in the outbox). Anything the
       PHP store would silently skip is not queued either. */
    if (!TYPED_ID_RE.test(id) || !TYPED_ID_RE.test(seatId) ||
        !text || a.duplicate) continue;
    const audience = a.audience === "steward_only"
      ? "steward_only"
      : a.audience === "byok_llm_request"
      ? "byok_llm_request" : "group";
    out.push({ room: room || null, scope: scope || "whole",
      session_id: sessionId || null, id, seat_id: seatId, audience,
      answerText: text.slice(0,
        audience === "byok_llm_request" ? 12000 : 2000),
      relayed: audience === "steward_only" ? false
        : a.relayed === true });
  }
  return out;
}
function queueTypedAnswers(manager, entries) {
  for (const e of entries) {
    const dup = manager.pendingTypedAnswers.some((p) =>
      p.id === e.id && p.scope === e.scope &&
      (p.session_id === e.session_id || !p.session_id ||
        !e.session_id));
    if (!dup) manager.pendingTypedAnswers.push(e);
  }
  if (manager.pendingTypedAnswers.length > PENDING_TYPED_CAP) {
    const dropped = manager.pendingTypedAnswers.length -
      PENDING_TYPED_CAP;
    manager.pendingTypedAnswers.splice(0, dropped);
    manager.log("typed_answers_outbox_trimmed",
      "count:" + dropped);
  }
}
/* Flush the outbox, grouped by session+scope. Success (ok:true,
   even stored:0 for already-stored ids) retires entries; any
   failure keeps them for the next poll. Never logs words. */
async function postTypedAnswers(manager, { url, workerKey,
    fetchImpl = null } = {}) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  let posted = 0;
  const groups = new Map();
  for (const e of manager.pendingTypedAnswers) {
    if (!e.session_id) continue; /* unroutable until a payload
      for its room+scope carries session_id (backfilled in poll) */
    const k = e.session_id + "\n" + e.scope;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  for (const entries of groups.values()) {
    let rest = entries;
    while (rest.length) {
      const chunk = [];
      let bytes = 256; /* envelope + worker key headroom */
      for (const e of rest) {
        const n = JSON.stringify(e).length + 1;
        if (chunk.length && (chunk.length >= 20 ||
            bytes + n > 12000)) break;
        chunk.push(e); bytes += n;
      }
      const acks = manager.pendingTypedAskAcks.filter((a) =>
        a.session_id === chunk[0].session_id &&
        a.scope === chunk[0].scope);
      let ok = false, why = "";
      try {
        const r = await doFetch(url, { method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "typed_answer",
            worker_key: workerKey,
            session_id: chunk[0].session_id,
            scope: chunk[0].scope,
            typed_answers: chunk.map((e) => ({ id: e.id,
              seat_id: e.seat_id, audience: e.audience,
              answerText: e.answerText, relayed: e.relayed })),
            typed_ask_acks: acks.map((a) => a.id) }) });
        if (!r.ok) why = "typed_answer_http_" + r.status;
        else {
          const j = await r.json().catch(() => null);
          if (j && j.ok === true) ok = true;
          else why = "typed_answer_bad_shape";
        }
      } catch (e) {
        why = /^[a-z][a-z0-9_:-]{0,80}$/i
          .test(String(e && e.message || ""))
          ? String(e.message) : "typed_answer_post_error";
      }
      if (!ok) {
        manager.log("typed_answer_post_failed",
          chunk[0].scope, "count:" + chunk.length, why);
        break; /* keep this group queued; try other groups */
      }
      const done = new Set(chunk);
      manager.pendingTypedAnswers =
        manager.pendingTypedAnswers.filter((p) => !done.has(p));
      const ackDone = new Set(acks);
      manager.pendingTypedAskAcks =
        manager.pendingTypedAskAcks.filter((a) => !ackDone.has(a));
      posted += chunk.length;
      rest = rest.slice(chunk.length);
    }
  }
  return { posted, pending: manager.pendingTypedAnswers.length };
}
/* Poll the assignment feed once; returns counts. Fail-closed:
   bad shape/auth leaves sessions untouched, plain log line. */
const CAP_DEGRADE_REASONS = new Set(["room_cap",
  "agent_minutes_cap", "participant_minutes_cap",
  "connection_cap", "private_session_cap"]);
async function pollAssignments(manager, { url, workerKey, workerId,
    tokenUrl, since = 0, sinceMs = 0, fetchImpl = null,
    _rependRetry = false } = {}) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  if (!/^https:\/\//.test(url || "") &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(url || ""))
    throw new Error("assignment_url_must_be_https");
  /* Retry first: answers a previous poll could not post go out
     before new work, even if this poll then fails. */
  let answersPosted = 0;
  if (manager.pendingTypedAnswers.length) {
    const flushed = await postTypedAnswers(manager,
      { url, workerKey, fetchImpl: doFetch });
    answersPosted += flushed.posted;
  }
  /* Lease report + re-pending + ask acks ride the poll: what
     is running here, what must go back to pending, and which
     duplicate/dropped asks clear server-side. Sent entries
     retire only on an ok poll response. */
  const rependIds = manager.dueRependIds();
  const askAcks = [...manager.pendingTypedAskAcks];
  const r = await doFetch(url, { method: "POST",
    headers: { "content-type": "application/json" },
    /* Millisecond cursor (2026-12-23): since/server_time are
       integer seconds, so a host update landing in the same
       second as the previous poll compared equal to the
       cursor and waited for a later-second update. Cursor on
       since_ms/server_time_ms; since rides along for the
       server's legacy-row replay fallback and older servers. */
    body: JSON.stringify({ action: "assignment_poll",
      worker_key: workerKey, worker_id: workerId, since,
      since_ms: sinceMs,
      running_assignment_ids: manager.runningAssignmentIds(),
      repend_assignment_ids: rependIds,
      typed_ask_acks: askAcks }) });
  if (!r.ok) {
    for (const id of rependIds) manager.queueRepend(id);
    throw new Error("assignment_poll_http_" + r.status);
  }
  let j;
  try { j = await r.json(); }
  catch { throw new Error("assignment_poll_bad_json"); }
  if (!j || j.ok !== true || !Array.isArray(j.assignments)) {
    for (const id of rependIds) manager.queueRepend(id);
    throw new Error("assignment_poll_bad_shape");
  }
  const ackSent = new Set(askAcks);
  manager.pendingTypedAskAcks =
    manager.pendingTypedAskAcks.filter((a) => !ackSent.has(a));
  let started = 0, updated = 0;
  /* session_id routing from this payload also backfills outbox
     entries queued before their session_id was known. */
  const route = (room, scope, sessionId) => {
    if (!sessionId) return;
    for (const e of manager.pendingTypedAnswers)
      if (!e.session_id && e.room === room && e.scope === scope)
        e.session_id = sessionId;
  };
  const collect = (answers, room, scope, sessionId) => {
    route(room, scope, sessionId);
    queueTypedAnswers(manager, postableTypedAnswers(answers,
      { room, scope, sessionId }));
    /* Duplicate/dropped asks produce no postable answer; ack
       them so the server clears them instead of replaying. */
    for (const a of Array.isArray(answers) ? answers : [])
      if (a && a.id && (a.duplicate || a.dropped ||
          !a.answerText))
        manager.queueTypedAskAck(sessionId, scope, a.id);
  };
  for (const a of j.assignments) {
    if (!a || !a.room || !a.scope || !a.skin || !a.capability) continue;
    const res = await manager.start({ room: a.room, scope: a.scope,
      assignment_id: a.assignment_id || null,
      skin: a.skin, capability: a.capability,
      mcp_binding: a.mcp_binding || null,
      steering: a.steering || [], verbatim: a.verbatim || null,
      typed_asks: typedAsksOf(a),
      session_id: a.session_id || null,
      tokenUrl: tokenUrl || url, seats: a.seats || {} })
      .catch((e) => ({ ok: false, reason: String(e.message) }));
    if (res.ok && res.existing) {
      // Duplicate enqueue/poll for a running scope: exactly one
      // session; fold the seat records in as a live update.
      const upd = await manager.applyUpdate({ room: a.room,
        scope: a.scope, session_id: a.session_id || null, mcp_binding: a.mcp_binding || null,
        steering: a.steering || [],
        verbatim: a.verbatim || null,
        typed_asks: typedAsksOf(a),
        seats: a.seats || {} })
        .catch((e) => { manager.log("assignment_update_failed",
          a.room, a.scope, String(e.message || e)); return null; });
      if (upd && upd.answers)
        collect(upd.answers, a.room, a.scope, a.session_id);
      updated++;
    } else if (res.ok) {
      started++;
      if (res.answers)
        collect(res.answers, a.room, a.scope, a.session_id);
    }
    else {
      manager.log("assignment_degraded", a.room, a.scope, res.reason);
      /* Start degrade must not strand the claim: re-pend it
         (cap degrades wait, so a full worker does not churn
         fresh capabilities every poll). */
      manager.queueRepend(a.assignment_id,
        CAP_DEGRADE_REASONS.has(res.reason) ? 30000 : 0);
    }
  }
  for (const u of j.updates || []) {
    const res = await manager.applyUpdate(u)
      .catch((e) => { manager.log("assignment_update_failed",
        u && u.room, u && u.scope, String(e.message || e));
        return null; });
    if (res && res.ok) updated++;
    else if (res && res.reason === "not_running" && u &&
        !u.cancelled) {
      /* Restart / dead session: updates alone can never
         restart it (no capability rides them). Re-pend so
         the next claim carries a fresh capability. */
      manager.log("assignment_not_running", u.room, u.scope);
      manager.queueRepend(u.assignment_id);
    }
    if (res && res.answers && res.answers.length)
      collect(res.answers, u.room, u.scope, u.session_id);
    else if (u) route(u.room, u.scope, u.session_id);
  }
  /* Post this poll's answers now — the asker is waiting; a
     failure leaves them queued for the next poll's retry. */
  if (manager.pendingTypedAnswers.length) {
    const flushed = await postTypedAnswers(manager,
      { url, workerKey, fetchImpl: doFetch });
    answersPosted += flushed.posted;
    if (flushed.pending)
      manager.log("typed_answers_pending",
        "count:" + flushed.pending);
  }
  const serverTime = j.server_time || since;
  const serverTimeMs = j.server_time_ms || sinceMs;
  /* Re-pending queued during THIS poll (degrade/not_running)
     goes out immediately in one bounded follow-up poll, so
     restart lands in seconds, not at the next interval. */
  if (!_rependRetry && manager.pendingRepend.some(
      (x) => x.at <= manager.now())) {
    const again = await pollAssignments(manager, { url,
      workerKey, workerId, tokenUrl, since: serverTime,
      sinceMs: serverTimeMs,
      fetchImpl: doFetch, _rependRetry: true });
    return { started: started + again.started,
      updated: updated + again.updated,
      answersPosted: answersPosted + again.answersPosted,
      answersPending: again.answersPending,
      serverTime: again.serverTime,
      serverTimeMs: again.serverTimeMs };
  }
  return { started, updated, answersPosted,
    answersPending: manager.pendingTypedAnswers.length,
    serverTime, serverTimeMs };
}
function uniqueWorkerId(env = process.env) {
  const base = String(env.CAPADES_WORKER_ID || "worker-1")
    .replace(/[^A-Za-z0-9_.:-]/g, "-").slice(0, 40);
  return base + "-" + process.pid + "-" +
    Date.now().toString(36);
}
/* One polling manager: claim assignments, answer typed
   asks, heartbeat running ids every 5s. Used by the main
   process only; dispatch jobs just keep it awake. */
function startPollingManager({ env = process.env,
    manager = null, log = console.error } = {}) {
  const feedUrl = env.CAPADES_ASSIGNMENT_URL;
  const workerKey = env.CAPADES_WORKER_KEY;
  if (!feedUrl || !workerKey) return null;
  const mgr = manager || new WorkerManager({ env });
  const workerId = uniqueWorkerId(env);
  let since = 0; let sinceMs = 0;
  let polls = 0; let stopped = false;
  let polling = false;
  const poll = async () => {
    if (stopped || polling) return;
    polling = true;
    try {
      const r = await pollAssignments(mgr, { url: feedUrl,
        workerKey, workerId,
        tokenUrl: env.CAPADES_TOKEN_URL || feedUrl, since,
        sinceMs });
      since = r.serverTime; sinceMs = r.serverTimeMs;
      polls += 1;
      if (polls === 1 || r.started || r.updated ||
          polls % 12 === 0)
        log("assignment_poll_ok", workerId,
          "started:" + r.started, "updated:" + r.updated,
          "answers_posted:" + (r.answersPosted || 0),
          "answers_pending:" + (r.answersPending || 0),
          "rooms:" + mgr.status().rooms.join(","));
    } catch (e) {
      log("assignment_poll_failed",
        String(e.message || e));
    } finally { polling = false; }
  };
  poll();
  const timer = setInterval(poll, 1000); /* typed asks/cues: 5s poll was pure lag */
  if (timer.unref) timer.unref();
  const caps = setInterval(() => {
    mgr.enforceCaps().catch((e) =>
      log("enforce_caps_error", String(e.message || e)));
  }, 30000);
  if (caps.unref) caps.unref();
  return { manager: mgr, workerId,
    stop: async () => { stopped = true;
      clearInterval(timer); clearInterval(caps);
      await mgr.stopAll(); } };
}
/* Register capades-steward for explicit dispatch so room
   entry wakes this container instead of it sleeping in
   Scheduling. Hidden, publish/subscribe-nothing job
   participant: the real Steward session joins separately
   as agent-<scope> through the assignment channel. */
function startDispatchServer(env = process.env) {
  if (env.CAPADES_DISPATCH === "0") return null;
  if (!env.LIVEKIT_URL ||
      !(env.LIVEKIT_TOKEN ||
        (env.LIVEKIT_API_KEY && env.LIVEKIT_API_SECRET)))
    return null;
  let agents;
  try { agents = require("@livekit/agents"); }
  catch (e) {
    console.error("dispatch_unavailable",
      String(e.message || e));
    return null;
  }
  const path = require("node:path");
  const seenRooms = new Map();
  const opts = new agents.ServerOptions({
    agent: path.join(__dirname, "dispatch.mjs"),
    agentName: "capades-steward",
    production: true,
    wsURL: env.LIVEKIT_URL,
    apiKey: env.LIVEKIT_API_KEY || undefined,
    apiSecret: env.LIVEKIT_API_SECRET || undefined,
    token: env.LIVEKIT_TOKEN || undefined,
    numIdleProcesses: 1,
    permissions: new agents.WorkerPermissions(
      false, false, false, false, [], true),
    requestFunc: async (job) => {
      const room = job.room && job.room.name;
      const now = Date.now();
      for (const [name, at] of seenRooms)
        if (now - at > 10 * 60 * 1000) seenRooms.delete(name);
      if (room && seenRooms.has(room)) {
        await job.reject();
        return;
      }
      if (room) seenRooms.set(room, now);
      await job.accept("Steward", undefined, undefined,
        { capades: "steward-dispatch" });
    },
  });
  if (agents.initializeLogger)
    agents.initializeLogger({ pretty: false, level: "info" });
  const server = new agents.AgentServer(opts);
  server.run().then(() =>
    console.error("dispatch_registered", "capades-steward"))
    .catch((e) => console.error("dispatch_failed",
      String(e.message || e)));
  return server;
}
async function main() {
  const manager = new WorkerManager();
  const feedUrl = process.env.CAPADES_ASSIGNMENT_URL;
  const workerKey = process.env.CAPADES_WORKER_KEY;
  /* Startup + poll heartbeat: Cloud logs must prove the worker
     is actually running and claiming (2026-12-21: agent sat in
     Scheduling with empty logs and nobody could tell). */
  console.error("worker_started",
    process.env.CAPADES_WORKER_ID || "worker-1",
    feedUrl && workerKey ? "feed" : "file/stdin",
    "llm:" + (process.env.CAPADES_LLM_PROVIDER || "byok"),
    "stt:" + (process.env.CAPADES_STT_PROVIDER || "byok"));
  const polling = startPollingManager(
    { env: process.env, manager });
  startDispatchServer(process.env);
  const file = process.env.CAPADES_ASSIGNMENTS;
  // Cloud container: feed mode must never block on stdin.
  const lines = file ? fs.readFileSync(file, "utf8").split("\n")
    : (feedUrl && workerKey) ? []
    : fs.readFileSync(0, "utf8").split("\n");
  for (const line of lines.filter((l) => l.trim())) {
    let a;
    try { a = JSON.parse(line); }
    catch { console.error("assignment_bad_json"); continue; }
    const r = await manager.start(a).catch((e) =>
      ({ ok: false, fallback: "nonvoice", reason: String(e.message) }));
    /* Never log answer words (Steward-alone especially): the
       result's answers are counted, not printed. */
    const { answers, ...rest } = r || {};
    console.error("assignment", a.room, a.scope,
      JSON.stringify({ ...rest,
        answers: answers ? answers.length : 0 }));
  }
  const shutdown = async () => {
    if (polling) await polling.stop();
    else await manager.stopAll();
    process.exit(0); };
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  if (!polling) setInterval(() => {
    manager.enforceCaps().catch((e) =>
      console.error("enforce_caps_error", String(e.message || e)));
  }, 30000).unref();
  setInterval(() => {}, 1 << 30);
}
if (require.main === module)
  main().catch((e) => { console.error("worker_fatal", e.message);
    process.exit(1); });
module.exports = { WorkerManager, FREE_TIER, verifyTokenClaims,
  pollAssignments, cleanSeats, typedAsksOf, postTypedAnswers,
  postableTypedAnswers, queueTypedAnswers,
  startPollingManager, startDispatchServer, uniqueWorkerId };
