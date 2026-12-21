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
   for local testing. */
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
/* Consent normalization: explicit-true only, Veiled never
   transcribed. Truthy strings/numbers and absent records are off. */
function cleanSeats(seats) {
  const out = {};
  for (const [id, meta] of Object.entries(seats || {})) {
    const veiled = !!(meta && meta.veiled === true);
    out[id] = { ...(meta || {}), veiled,
      consentGranted: !veiled && !!(meta && meta.consentGranted === true) };
  }
  return out;
}
class WorkerManager {
  constructor({ env = process.env, caps = {}, adapterFactory = null,
    fetchImpl = null, now = () => Date.now(),
    log = (...a) => console.error(...a) } = {}) {
    this.env = env; this.caps = { ...FREE_TIER, ...caps };
    this.adapterFactory = adapterFactory; this.now = now; this.log = log;
    this.fetchImpl = fetchImpl || ((...a) => fetch(...a));
    this.sessions = new Map(); this.agentMinutesUsed = 0;
    this.participantMinutesUsed = 0;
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
    return { ok: false, fallback: "nonvoice", reason,
      message: "Facilitator voice is at its limit; the room " +
        "continues by text and hold-to-talk." };
  }
  async start(a) {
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
          seats[owner].consentGranted !== true)
        throw new Error("private_scope_seat_mismatch");
    }
    const key = this.key(a.room, a.scope);
    if (this.sessions.has(key)) return { ok: true, existing: true, key };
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
      tts: makeTts(this.env), caps, now: this.now });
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
      assignment: a, seatMeta: a._seatMeta || {} });
    this.log("facilitator_joined", session.voiceRoom, session.identity);
    return { ok: true, key, voiceRoom: session.voiceRoom };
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
    const seats = cleanSeats(u.seats || {});
    for (const id of Object.keys(s.seatMeta))
      if (!seats[id] || seats[id].consentGranted !== true)
        s.session.optOut(id);
    for (const [id, meta] of Object.entries(seats)) {
      s.seatMeta[id] = meta;
      if (meta && meta.consentGranted === true)
        s.session.optedOut.delete(id);
      else s.session.optOut(id);
    }
    /* Director-and-actor: steering notes queue for the next
       reply; a verbatim line is spoken as written. */
    if (u.mcp_binding) s.session.setMcpBinding(u.mcp_binding);
    for (const note of Array.isArray(u.steering) ? u.steering : [])
      s.session.addSteering(note);
    if (u.verbatim && (typeof u.verbatim === "string" ||
        typeof u.verbatim === "object"))
      await s.session.speakVerbatim(u.verbatim).catch(() => null);
    return { ok: true, key };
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
/* Poll the assignment feed once; returns counts. Fail-closed:
   bad shape/auth leaves sessions untouched, plain log line. */
async function pollAssignments(manager, { url, workerKey, workerId,
    tokenUrl, since = 0, fetchImpl = null } = {}) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  if (!/^https:\/\//.test(url || "") &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(url || ""))
    throw new Error("assignment_url_must_be_https");
  const r = await doFetch(url, { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "assignment_poll",
      worker_key: workerKey, worker_id: workerId, since }) });
  if (!r.ok) throw new Error("assignment_poll_http_" + r.status);
  let j;
  try { j = await r.json(); }
  catch { throw new Error("assignment_poll_bad_json"); }
  if (!j || j.ok !== true || !Array.isArray(j.assignments))
    throw new Error("assignment_poll_bad_shape");
  let started = 0, updated = 0;
  for (const a of j.assignments) {
    if (!a || !a.room || !a.scope || !a.skin || !a.capability) continue;
    const res = await manager.start({ room: a.room, scope: a.scope,
      skin: a.skin, capability: a.capability,
      mcp_binding: a.mcp_binding || null,
      tokenUrl: tokenUrl || url, seats: a.seats || {} })
      .catch((e) => ({ ok: false, reason: String(e.message) }));
    if (res.ok && res.existing) {
      // Duplicate enqueue/poll for a running scope: exactly one
      // session; fold the seat records in as a live update.
      await manager.applyUpdate({ room: a.room, scope: a.scope,
        mcp_binding: a.mcp_binding || null,
        seats: a.seats || {} }).catch(() => null);
      updated++;
    } else if (res.ok) started++;
    else manager.log("assignment_degraded", a.room, a.scope, res.reason);
  }
  for (const u of j.updates || []) {
    const res = await manager.applyUpdate(u).catch(() => null);
    if (res && res.ok) updated++;
  }
  return { started, updated, serverTime: j.server_time || since };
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
  if (feedUrl && workerKey) {
    let since = 0; let polls = 0;
    const poll = async () => {
      try {
        const r = await pollAssignments(manager, { url: feedUrl,
          workerKey, workerId: process.env.CAPADES_WORKER_ID || "worker-1",
          tokenUrl: process.env.CAPADES_TOKEN_URL || feedUrl, since });
        since = r.serverTime; polls += 1;
        if (polls === 1 || r.started || r.updated || polls % 12 === 0)
          console.error("assignment_poll_ok", "started:" + r.started,
            "updated:" + r.updated,
            "rooms:" + manager.status().rooms.join(","));
      } catch (e) {
        console.error("assignment_poll_failed", String(e.message || e));
      }
    };
    await poll();
    setInterval(poll, 5000).unref();
  }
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
    console.error("assignment", a.room, a.scope, JSON.stringify(r));
  }
  const shutdown = async () => { await manager.stopAll(); process.exit(0); };
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  setInterval(() => { manager.enforceCaps().catch((e) =>
    console.error("enforce_caps_error", String(e.message || e))); },
    30000).unref();
  setInterval(() => {}, 1 << 30);
}
if (require.main === module)
  main().catch((e) => { console.error("worker_fatal", e.message);
    process.exit(1); });
module.exports = { WorkerManager, FREE_TIER, verifyTokenClaims, pollAssignments };
