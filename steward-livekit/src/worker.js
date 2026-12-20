"use strict";
/* Facilitator worker process: many isolated room sessions in one
   process. Assignments arrive as JSON (file path in
   CAPADES_ASSIGNMENTS or stdin lines): {room, scope, skin, livekitUrl,
   capability, tokenUrl} — the agent capability is exchanged at
   voice-token.php join_token for a microphone-only JWT scoped to
   exactly capades-<room>-<scope>; rotation (capability_next) is kept
   in memory for rejoin. The LiveKit API secret never reaches here.
   Free-tier caps are hard: at cap, new rooms degrade to nonvoice
   plainly; nothing bills silently. */
const fs = require("node:fs");
const { FacilitatorSession, assertVanilla } = require("./session");
const { LiveKitAdapter } = require("./livekit-adapter");
const { makeStt, makeLlm, makeTts } = require("./providers");
const { McpClient } = require("./mcp-client");
const FREE_TIER = { maxRooms: 20, maxConcurrentConnections: 100,
  maxParticipantMinutes: 5000, maxAgentMinutes: 1000 };
class WorkerManager {
  constructor({ env = process.env, caps = {}, adapterFactory = null,
    now = () => Date.now(), log = (...a) => console.error(...a) } = {}) {
    this.env = env; this.caps = { ...FREE_TIER, ...caps };
    this.adapterFactory = adapterFactory; this.now = now; this.log = log;
    this.sessions = new Map(); this.agentMinutesUsed = 0;
  }
  key(room, scope) { return room + ":" + scope; }
  async exchangeCapability(a) {
    if (a.jwt) return a.jwt;
    if (!a.capability || !a.tokenUrl)
      throw new Error("missing_agent_capability");
    const r = await fetch(a.tokenUrl, { method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "join_token",
        capability: a.capability }) });
    if (!r.ok) throw new Error("join_token_http_" + r.status);
    const j = await r.json();
    const jwt = j.token || j.jwt;
    if (!jwt) throw new Error("join_token_no_jwt");
    /* voice-token.php contract (verified against the PHP source):
       {ok, livekit_url, token, voice_room, scope, identity,
       expires_at} — no capability_next rotation exists yet; that
       plus php -l is the Dec 22 token-hardening gate (YoBiche),
       and no live claim rides on this worker until it passes.
       Verify every field the PHP does return, fail closed. */
    const wantRoom = `capades-${a.room}-${a.scope}`;
    if (j.voice_room !== wantRoom) throw new Error("join_token_room_mismatch");
    if (j.scope !== a.scope) throw new Error("join_token_scope_mismatch");
    if (j.identity !== "agent-" + a.scope)
      throw new Error("join_token_identity_mismatch");
    if (a.livekitUrl && j.livekit_url && j.livekit_url !== a.livekitUrl)
      throw new Error("join_token_url_mismatch");
    if (j.capability_next) a.capability = j.capability_next;
    return jwt;
  }
  liveAgentMinutes() {
    let total = this.agentMinutesUsed;
    for (const s of this.sessions.values())
      total += (this.now() - s.startedAt) / 60000;
    return total;
  }
  liveConnections() {
    let total = 0;
    for (const s of this.sessions.values())
      total += 1 + s.session.seats.size;
    return total;
  }
  async start(a) {
    /* Vanilla law verified, not assumed: skin must be stated. */
    if (!a.skin) throw new Error("missing_skin_vanilla_unverified");
    assertVanilla(a.skin);
    const key = this.key(a.room, a.scope);
    if (this.sessions.has(key)) return { ok: true, existing: true, key };
    if (this.sessions.size >= this.caps.maxRooms ||
        this.liveAgentMinutes() >= this.caps.maxAgentMinutes ||
        this.liveConnections() >= this.caps.maxConcurrentConnections)
      return { ok: false, fallback: "nonvoice", reason: "free_tier_cap",
        message: "Facilitator voice is at its free-tier limit; the " +
          "room continues by text and hold-to-talk." };
    const session = new FacilitatorSession({ room: a.room,
      scope: a.scope, skin: a.skin,
      mcp: new McpClient({ url: this.env.CAPADES_MCP_URL ||
        "https://capades.io/mcp", token: this.env.CAPADES_MCP_TOKEN }),
      stt: makeStt(this.env), llm: makeLlm(this.env),
      tts: makeTts(this.env), caps: a.caps || {}, now: this.now });
    const jwt = await this.exchangeCapability(a);
    const adapter = this.adapterFactory
      ? this.adapterFactory({ url: a.livekitUrl, token: jwt, session })
      : new LiveKitAdapter({ url: a.livekitUrl, token: jwt, session,
          seatMeta: a.seatMeta, log: this.log });
    await adapter.connect();
    this.sessions.set(key, { session, adapter, startedAt: this.now(),
      assignment: a });
    this.log("facilitator_joined", session.voiceRoom, session.identity);
    return { ok: true, key, voiceRoom: session.voiceRoom };
  }
  async stop(room, scope) {
    const key = this.key(room, scope); const s = this.sessions.get(key);
    if (!s) return { ok: false, reason: "not_running" };
    this.agentMinutesUsed += (this.now() - s.startedAt) / 60000;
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
    agentMinutesUsed: Math.round(this.agentMinutesUsed * 10) / 10,
    caps: this.caps }; }
}
async function main() {
  const manager = new WorkerManager();
  const file = process.env.CAPADES_ASSIGNMENTS;
  const lines = file ? fs.readFileSync(file, "utf8").split("\n")
    : fs.readFileSync(0, "utf8").split("\n");
  for (const line of lines.filter((l) => l.trim())) {
    const a = JSON.parse(line);
    const r = await manager.start(a).catch((e) =>
      ({ ok: false, fallback: "nonvoice", reason: String(e.message) }));
    console.error("assignment", a.room, a.scope, JSON.stringify(r));
  }
  const shutdown = async () => { await manager.stopAll(); process.exit(0); };
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  setInterval(() => {}, 1 << 30);
}
if (require.main === module)
  main().catch((e) => { console.error("worker_fatal", e.message);
    process.exit(1); });
module.exports = { WorkerManager, FREE_TIER };
