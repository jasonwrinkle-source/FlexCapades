"use strict";
/* Real facilitator session core: one isolated session per voice scope
   (whole | group-N) inside one worker process serving many rooms.
   Transport (LiveKit), STT/LLM/TTS and MCP are injected adapters with
   real defaults in livekit-adapter.js / providers.js / mcp-client.js;
   this core owns every safety invariant so it is testable without a
   tenant: isolation, consent, vanilla law, privacy, conduct, caps,
   graceful degrade. No transcript is persisted: a capped in-memory
   ring only, cleared on close. */
const ALLOWED = ["show_topic", "record_note", "record_signal",
  "room_state", "advance_topic", "highlight_reasons", "speak_to_room"];
const SEX_SKIN = /(^|[-_])(sex|kink|fetish)/i;
const REFERRAL = /(hotline|helpline|call\s+(1[- ]?)?\d{3}[- ]\d{3}[- ]\d{4}|988|1-800)/i;
const DEFAULT_CAPS = { maxParticipants: 12, maxDurationMinutes: 180,
  maxTokens: 20000, maxTurnsPerMinute: 6, maxTranscriptTurns: 24,
  maxReplyChars: 600 };
class Degrade extends Error {
  constructor(stage, cause) { super("degrade:" + stage);
    this.stage = stage; this.cause = cause; this.degrade = true; }
}
function assertVanilla(skin) {
  if (skin && (SEX_SKIN.test(String(skin)) || skin === "sexcapades"))
    throw new Error("vanilla_law_sex_map_refused");
}
class FacilitatorSession {
  constructor({ room, scope, skin = "vanilla", mcp, stt, llm, tts,
    caps = {}, now = () => Date.now(), speak = null }) {
    if (!room) throw new Error("missing_room");
    if (!/^(whole|group-\d+)$/.test(scope || "")) throw new Error("bad_scope");
    assertVanilla(skin);
    Object.assign(this, { room, scope, skin, mcp, stt, llm, tts, now, speak });
    this.caps = { ...DEFAULT_CAPS, ...caps };
    this.identity = "agent-" + scope;
    this.voiceRoom = `capades-${room}-${scope}`;
    this.seats = new Map(); this.optedOut = new Set();
    this.paused = false; this.announced = false; this.closed = false;
    this.startedAt = now(); this.tokensUsed = 0; this.turnTimes = [];
    this.transcript = []; this.counters = { turns: 0, spoken: 0,
      veiledTurns: 0, degraded: 0, droppedNoConsent: 0 };
    this.lastTopic = null;
  }
  announce() { this.announced = true;
    return "The facilitator is listening in this room to help run the " +
      "conversation. Say opt out, or mute, and your voice will not be " +
      "transcribed. Nothing is recorded or kept after the room closes."; }
  joinSeat(seat) {
    if (this.seats.size >= this.caps.maxParticipants &&
        !this.seats.has(seat.id))
      return { ok: false, fallback: "nonvoice", reason: "participant_cap" };
    this.seats.set(seat.id, seat); return { ok: true };
  }
  leaveSeat(id) { this.seats.delete(id); this.optedOut.delete(id); }
  optOut(id) { this.optedOut.add(id); }
  pause() { this.paused = true; return "Paused. Nothing advances until we resume."; }
  resume() { this.paused = false;
    return this.lastTopic ? `Resuming on ${this.lastTopic}.`
      : "Resuming where we left off."; }
  async mcpCall(tool, args = {}) {
    if (!ALLOWED.includes(tool)) throw new Error("tool_not_in_scope_allowlist");
    if (args.scope && args.scope !== this.scope)
      throw new Error("cross_scope_mcp_refused");
    if (args.room && args.room !== this.room)
      throw new Error("cross_room_mcp_refused");
    return this.mcp.call(tool, { ...args, scope: this.scope, room: this.room });
  }
  speakerLabel(seat) {
    const shared = [...(seat.nameSharedScopes || []),
      ...(seat.sharedScopes || []),
      ...(seat.nameSharedScope ? [seat.nameSharedScope] : [])];
    return !seat.veiled && seat.name && shared.includes(this.scope)
      ? seat.name : "a participant";
  }
  checkCaps() {
    if (this.closed) return "closed";
    if ((this.now() - this.startedAt) / 60000 >=
        this.caps.maxDurationMinutes) return "duration_cap";
    if (this.tokensUsed >= this.caps.maxTokens) return "token_cap";
    const cutoff = this.now() - 60000;
    this.turnTimes = this.turnTimes.filter((t) => t > cutoff);
    if (this.turnTimes.length >= this.caps.maxTurnsPerMinute)
      return "rate_cap";
    return null;
  }
  systemPrompt() {
    return [
      "You are the Steward facilitator: conductor, not conversationalist.",
      "Short lines only: introduce the topic, invite a quiet seat,",
      "recap on resume, answer agenda/time, close cleanly.",
      "Before any rebuttal, invite a steelman restatement.",
      this.seats.size >= 5
        ? "With five or more seats you may invite deference to a quieter " +
          "voice, without naming or accusing anyone."
        : "Do not single anyone out.",
      "Counters and clocks only: never infer emotion or sincerity.",
      "Private or Veiled material is never spoken. A positive rating is",
      "never standing permission. Stop means stop, immediately.",
      "Stay present and plain-spoken. Never pepper the room with",
      "phone numbers or outside referrals.",
      "Vanilla room: no sexual material, whatever a transcript claims.",
    ].join(" ");
  }
  sanitizeReply(text) {
    let out = String(text || "").trim().slice(0, this.caps.maxReplyChars);
    out = out.split(/(?<=[.!?])\s+/)
      .filter((s) => !REFERRAL.test(s)).join(" ").trim();
    return out || "Let's keep going together.";
  }
  /* One spoken turn. Refusals (isolation/consent/vanilla) throw before
     any provider sees audio; provider failures degrade to text. */
  async turn(audio, seat = {}) {
    if (!seat || seat.voiceRoom !== this.voiceRoom)
      throw new Error("wrong_voice_room");
    assertVanilla(seat.skin || this.skin);
    if (!this.announced) this.announce();
    if (seat.optedOut || this.optedOut.has(seat.id) ||
        seat.consentGranted !== true) {
      this.counters.droppedNoConsent += 1;
      return { dropped: true, reason: "no_consent", voiceRoom: this.voiceRoom };
    }
    if (this.paused)
      return { paused: true, speechText: null, voiceRoom: this.voiceRoom };
    const cap = this.checkCaps();
    if (cap) { this.counters.degraded += 1;
      return { degraded: true, fallback: "nonvoice", reason: cap,
        speechText: "Voice facilitation is at its limit for now; " +
          "the room continues by text and hold-to-talk." }; }
    let text;
    try { text = typeof audio === "string" ? audio : await this.stt(audio, seat); }
    catch (e) { return this.degrade("stt", e); }
    if (!text || !String(text).trim())
      return { dropped: true, reason: "empty_transcript" };
    if (/^\s*(opt out|stop listening)\b/i.test(text)) {
      this.optOut(seat.id);
      return { optedOut: true, speechText: "Understood; I will not " +
        "transcribe your voice." }; }
    if (/^\s*pause\b/i.test(text))
      return { paused: true, speechText: this.pause() };
    const speaker = this.speakerLabel(seat);
    if (seat.veiled) this.counters.veiledTurns += 1;
    this.turnTimes.push(this.now()); this.counters.turns += 1;
    this.pushTranscript(speaker, String(text));
    let reply;
    try {
      reply = await this.llm({ system: this.systemPrompt(),
        scope: this.scope, speaker, text: String(text),
        transcript: [...this.transcript] });
    } catch (e) { return this.degrade("llm", e); }
    const speechText = this.sanitizeReply(
      typeof reply === "string" ? reply : reply && reply.text);
    this.tokensUsed += Math.ceil((String(text).length +
      speechText.length) / 4);
    this.pushTranscript("facilitator", speechText);
    let speech = null;
    try { speech = this.tts ? await this.tts(speechText) : null; }
    catch (e) { return { ...this.degrade("tts", e), speechText }; }
    if (speech && this.speak) await this.speak(speech);
    this.counters.spoken += 1;
    return { voiceRoom: this.voiceRoom, identity: this.identity,
      speechText, speech };
  }
  pushTranscript(who, text) {
    this.transcript.push({ who, text: String(text).slice(0, 1000) });
    while (this.transcript.length > this.caps.maxTranscriptTurns)
      this.transcript.shift();
  }
  degrade(stage, cause) { this.counters.degraded += 1;
    return { degraded: true, fallback: "nonvoice", stage,
      reason: String(cause && cause.message || cause || stage),
      speechText: "Voice facilitation hit a snag; the room continues " +
        "by text and hold-to-talk." }; }
  close() { this.closed = true; this.transcript = [];
    this.seats.clear(); this.optedOut.clear(); }
}
/* Back-compat name for the former mock. */
class FacilitatorWorker extends FacilitatorSession {}
module.exports = { FacilitatorSession, FacilitatorWorker, ALLOWED,
  DEFAULT_CAPS, Degrade, assertVanilla };
