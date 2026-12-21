"use strict";
/* Real facilitator session core: one isolated session per voice scope
   (whole | group-N | help-<seat>) inside one worker process.
   help-<seat> (Jason 2026-12-21) is a private two-person channel:
   that seat + this agent only, for interface help that must not
   broadcast to or monopolize the room. Host broadcast remains
   whole/group scope. Help turns are never recorded to the
   flagship and room tools are disabled in help scope.
   Transport (LiveKit), STT/LLM/TTS and MCP are injected adapters with
   real defaults in livekit-adapter.js / providers.js / mcp-client.js;
   this core owns every safety invariant so it is testable without a
   tenant: isolation, consent, vanilla law, privacy, conduct, caps,
   graceful degrade. No transcript is persisted: a capped in-memory
   ring only, cleared on close. */
const ALLOWED = ["show_topic", "record_note", "record_signal",
  "room_state", "advance_topic", "highlight_reasons", "speak_to_room"];
const SEX_SKIN = /(^|[-_])(sex|kink|fetish|erotic|adult|nsfw|porn)/i;
const REFERRAL = /(hotline|helpline|call\s+(1[- ]?)?\d{3}[- ]\d{3}[- ]\d{4}|988|1-800)/i;
const DEFAULT_CAPS = { maxParticipants: 12, maxDurationMinutes: 180,
  maxTokens: 20000, maxTurnsPerMinute: 6, maxTranscriptTurns: 24,
  maxReplyChars: 600, maxParticipantMinutes: 5000 };
class Degrade extends Error {
  constructor(stage, cause) { super("degrade:" + stage);
    this.stage = stage; this.cause = cause; this.degrade = true; }
}
function assertVanilla(skin) {
  /* Verified, never assumed: an unstated or malformed skin is not
     vanilla by default in any path that reaches this check. */
  if (!skin || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(String(skin)))
    throw new Error("vanilla_law_skin_unverified");
  const id = String(skin).toLowerCase();
  if (SEX_SKIN.test(id) || id === "sexcapades" || id === "sex")
    throw new Error("vanilla_law_sex_map_refused");
}
class FacilitatorSession {
  constructor({ room, scope, skin = "vanilla", mcp, stt, llm, tts,
    caps = {}, now = () => Date.now(), speak = null }) {
    if (!room) throw new Error("missing_room");
    const helpMatch = /^help-([A-Za-z0-9_-]{1,64})$/.exec(scope || "");
    if (scope !== "whole" && !/^group-\d+$/.test(scope || "") && !helpMatch)
      throw new Error("bad_scope");
    this.privateHelp = !!helpMatch;
    this.helpSeatId = helpMatch ? "seat-" + helpMatch[1] : null;
    assertVanilla(skin);
    Object.assign(this, { room, scope, skin, mcp, stt, llm, tts, now, speak });
    this.caps = { ...DEFAULT_CAPS, ...caps,
      ...(this.privateHelp ? { maxParticipants: 2,
        maxDurationMinutes: Math.min(caps.maxDurationMinutes || 30, 30),
        maxTokens: Math.min(caps.maxTokens || 6000, 6000) } : {}) };
    this.identity = "agent-" + scope;
    this.voiceRoom = `capades-${room}-${scope}`;
    this.seats = new Map(); this.optedOut = new Set();
    this.seatJoinedAt = new Map(); this.participantMinutesUsed = 0;
    this.announceHeard = false; this.announcePromise = null;
    this.paused = false; this.announced = false; this.closed = false;
    this.startedAt = now(); this.tokensUsed = 0; this.turnTimes = [];
    this.transcript = []; this.counters = { turns: 0, spoken: 0,
      veiledTurns: 0, degraded: 0, droppedNoConsent: 0 };
    this.lastTopic = null;
    /* Director-and-actor (Jason 2026-12-20): flagship steering
       notes land in the next reply; escalation holds the floor
       for a verbatim flagship line. */
    this.steering = []; this.pendingEscalation = null;
    this.seenSteeringIds = new Set(); this.seenVerbatimIds = new Set();
    this.directorLog = [];
  }
  announce() { /* Pure text: announced only once actually spoken. */
    if (this.privateHelp) return "This is private voice help, just " +
      "between you and me. The room cannot hear us. I can hear and " +
      "transcribe your microphone to help with the interface. Say " +
      "stop, or end private help, anytime. Nothing is recorded.";
    return "The facilitator is listening in this room to help run the " +
      "conversation. Say opt out, or mute, and your voice will not be " +
      "transcribed. Nothing is recorded or kept after the room closes."; }
  async speakText(text) {
    const speech = this.tts ? await this.tts(text) : null;
    if (!speech || !this.speak) throw new Error("speech_unspoken");
    await this.speak(speech);
    return true;
  }
  /* Announce is not done until it is spoken: the text is synthesized
     and published, and turn() refuses audio until that succeeds.
     A failed announce degrades the session closed, never silently. */
  async announceSpoken() {
    if (this.announceHeard)
      return { announced: true, speechText: this.announce() };
    if (this.announcePromise) return this.announcePromise;
    const text = this.announce();
    this.announcePromise = (async () => {
      try { await this.speakText(text); }
      catch (e) {
        this.announced = false; this.announceHeard = false;
        return { ...this.degrade("announce", e), speechText: text };
      } finally { this.announcePromise = null; }
      this.announced = true; this.announceHeard = true;
      return { announced: true, speechText: text };
    })();
    return this.announcePromise;
  }
  /* A seat that joins after the announce has not heard it: the next
     turn re-announces before any transcription. */
  noteSeatJoined() { if (this.announceHeard) {
    this.announceHeard = false; this.announced = false; } }
  joinSeat(seat) {
    if (!seat || !seat.id || /^agent-/.test(String(seat.id)))
      return { ok: false, fallback: "nonvoice", reason: "bad_seat" };
    if (this.privateHelp && seat.id !== this.helpSeatId)
      return { ok: false, fallback: "nonvoice", reason: "private_help_other_seat" };
    if (this.seats.size >= this.caps.maxParticipants &&
        !this.seats.has(seat.id))
      return { ok: false, fallback: "nonvoice", reason: "participant_cap" };
    if (!this.seatJoinedAt.has(seat.id))
      this.seatJoinedAt.set(seat.id, this.now());
    this.seats.set(seat.id, seat); return { ok: true };
  }
  leaveSeat(id) {
    if (this.seatJoinedAt.has(id)) {
      this.participantMinutesUsed +=
        Math.max(0, this.now() - this.seatJoinedAt.get(id)) / 60000;
      this.seatJoinedAt.delete(id);
    }
    this.seats.delete(id); this.optedOut.delete(id);
  }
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
  participantMinutes() {
    let total = this.participantMinutesUsed;
    for (const t of this.seatJoinedAt.values())
      total += Math.max(0, this.now() - t) / 60000;
    return total;
  }
  checkCaps() {
    if (this.closed) return "closed";
    if (this.caps.maxParticipantMinutes &&
        this.participantMinutes() >= this.caps.maxParticipantMinutes)
      return "participant_minutes_cap";
    if ((this.now() - this.startedAt) / 60000 >=
        this.caps.maxDurationMinutes) return "duration_cap";
    if (this.tokensUsed >= this.caps.maxTokens) return "token_cap";
    const cutoff = this.now() - 60000;
    this.turnTimes = this.turnTimes.filter((t) => t > cutoff);
    if (this.turnTimes.length >= this.caps.maxTurnsPerMinute)
      return "rate_cap";
    return null;
  }
  /* Replay dedupe: poll re-delivers the assignment row every
     cycle, so notes carry ids; a seen id (or identical legacy
     string still queued/applied) is never queued or applied
     twice. Append semantics: new notes add, never replace. */
  addSteering(note) {
    const obj = note && typeof note === "object" ? note : null;
    const text = String(obj ? obj.text || "" : note || "")
      .trim().slice(0, 500);
    if (!text) return { ok: false, reason: "empty_note" };
    const id = obj && obj.id ? String(obj.id).slice(0, 80) : null;
    if (id && this.seenSteeringIds.has(id))
      return { ok: true, duplicate: true, queued: this.steering.length };
    if (!id && this.steering.some((n) => n.text === text))
      return { ok: true, duplicate: true, queued: this.steering.length };
    if (id) this.seenSteeringIds.add(id);
    this.steering.push({ id, text, at: this.now(), applied: false });
    if (this.steering.length > 10) this.steering.shift();
    return { ok: true, queued: this.steering.length };
  }
  async speakVerbatim(text) {
    const obj = text && typeof text === "object" ? text : null;
    const line = String(obj ? obj.text || "" : text || "")
      .trim().slice(0, this.caps.maxReplyChars);
    if (!line) return { ok: false, reason: "empty_line" };
    const vid = obj && obj.id ? String(obj.id).slice(0, 80)
      : "legacy:" + line;
    if (this.seenVerbatimIds.has(vid))
      return { ok: true, duplicate: true, verbatim: true };
    this.seenVerbatimIds.add(vid);
    await this.speakText(line);
    this.pushTranscript("facilitator", line);
    this.pendingEscalation = null; this.counters.spoken += 1;
    this.directorLog.push({ kind: "verbatim", text: line });
    return { ok: true, speechText: line, verbatim: true };
  }
  /* Worker room actions: LLM may emit [[TOOL:name {json}]] lines;
     only allowlisted, room/scope-stamped, consent-scoped calls run.
     read_ratings maps to room_state (ratings read, never invented). */
  async runToolDirectives(reply) {
    const tools = [];
    const text = String(reply || "").replace(
      /\[\[TOOL:([a-z_]+)(\s+\{[^}]*\})?\]\]/g,
      (m, name, json) => {
        /* Malformed model JSON degrades: directive stripped,
           tool refused plainly, spoken reply continues. */
        let args = {}, malformed = false;
        if (json) { try { args = JSON.parse(json); }
          catch { malformed = true; }
          if (!args || typeof args !== "object" ||
              Array.isArray(args)) malformed = true; }
        tools.push({ name, args: malformed ? {} : args, malformed });
        return ""; });
    const results = [];
    for (const t of tools.slice(0, 3)) {
      if (t.malformed) { results.push({ tool: t.name, ok: false,
        reason: "malformed_tool_json" }); continue; }
      const tool = t.name === "read_ratings" ? "room_state" : t.name;
      if (!["show_topic","highlight_reasons","room_state"].includes(tool)) {
        results.push({ tool: t.name, ok: false, reason: "not_director_tool" });
        continue;
      }
      try { results.push({ tool, ok: true,
        result: await this.mcpCall(tool, t.args) }); }
      catch (e) { results.push({ tool, ok: false,
        reason: String(e.message || e) }); }
    }
    return { text: text.trim(), results };
  }
  systemPrompt() {
    if (this.privateHelp) return [
      "You are private voice help for one participant, speaking",
      "only to them. The room cannot hear this channel.",
      "Help with the interface: joining, widgets, sliders, poles,",
      "reasons, veiling, sharing choices, finding controls.",
      "Short plain steps, one at a time. Never speak for the room,",
      "never relay their words to the host or room, never ask for",
      "ratings or private material. If they need the host, tell",
      "them how to get the host's attention in the room.",
      "Stop means stop, immediately. Vanilla room: no sexual",
      "material. No phone numbers or outside referrals.",
    ].join(" ");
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
      "Director steering (flagship, follow in this reply): " +
        (this.steering.filter((n) => !n.applied)
          .map((n) => n.text).join(" | ") || "none"),
      "Room tools: emit [[TOOL:show_topic {\"topic\":\"...\"}]], " +
        "[[TOOL:highlight_reasons {}]] or [[TOOL:read_ratings {}]] " +
        "on its own line when the map should move.",
      "If a turn needs flagship judgment, reply only [[ESCALATE]] " +
        "and the floor is held for a verbatim director line.",
    ].join(" ");
  }
  sanitizeReply(text) {
    let out = String(text || "").trim().slice(0, this.caps.maxReplyChars);
    out = out.split(/(?<=[.!?])\s+/)
      .filter((s) => !REFERRAL.test(s)).join(" ").trim();
    return out || (this.privateHelp ? "Tell me what you see on screen."
      : "Let's keep going together.");
  }
  /* One spoken turn. Refusals (isolation/consent/vanilla) throw before
     any provider sees audio; provider failures degrade to text. */
  async turn(audio, seat = {}) {
    if (!seat || seat.voiceRoom !== this.voiceRoom)
      throw new Error("wrong_voice_room");
    assertVanilla(seat.skin || this.skin);
    if (seat.skin && seat.skin !== this.skin)
      throw new Error("skin_mismatch_refused");
    if (this.privateHelp && seat.id !== this.helpSeatId) {
      this.counters.droppedNoConsent += 1;
      return { dropped: true, reason: "private_help_other_seat",
        voiceRoom: this.voiceRoom };
    }
    if (seat.optedOut || this.optedOut.has(seat.id) ||
        seat.consentGranted !== true) {
      this.counters.droppedNoConsent += 1;
      return { dropped: true, reason: "no_consent", voiceRoom: this.voiceRoom };
    }
    if (this.paused)
      return { paused: true, speechText: null, voiceRoom: this.voiceRoom };
    if (!this.seats.has(seat.id) &&
        this.seats.size >= this.caps.maxParticipants) {
      this.counters.degraded += 1;
      return { degraded: true, fallback: "nonvoice",
        reason: "participant_cap",
        speechText: "Voice facilitation is at its limit for now; " +
          "the room continues by text and hold-to-talk." };
    }
    const cap = this.checkCaps();
    if (cap) { this.counters.degraded += 1;
      return { degraded: true, fallback: "nonvoice", reason: cap,
        speechText: "Voice facilitation is at its limit for now; " +
          "the room continues by text and hold-to-talk." }; }
    /* Announce failure = no audio reaches STT, ever. */
    if (!this.announceHeard) {
      const a = await this.announceSpoken();
      if (!a.announced) return a;
    }
    /* Rate cap counts every transcription attempt, opt-outs too. */
    this.turnTimes.push(this.now());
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
    if (this.tokensUsed + Math.ceil(String(text).length / 4) >=
        this.caps.maxTokens) {
      this.counters.degraded += 1;
      return { degraded: true, fallback: "nonvoice", reason: "token_cap",
        speechText: "Voice facilitation is at its limit for now; " +
          "the room continues by text and hold-to-talk." };
    }
    const speaker = this.speakerLabel(seat);
    if (seat.veiled) this.counters.veiledTurns += 1;
    this.counters.turns += 1;
    this.pushTranscript(speaker, String(text));
    let reply;
    try {
      reply = await this.llm({ system: this.systemPrompt(),
        scope: this.scope, speaker, text: String(text),
        maxTokens: Math.max(1, Math.min(160,
          this.caps.maxTokens - this.tokensUsed)),
        transcript: [...this.transcript] });
    } catch (e) { return this.degrade("llm", e); }
    const rawReply = typeof reply === "string" ? reply
      : reply && reply.text;
    if (/^\s*\[\[ESCALATE\]\]\s*$/.test(String(rawReply || "")) ||
        (reply && reply.escalate === true)) {
      this.pendingEscalation = { speaker, text: String(text),
        at: this.now() };
      const hold = "That one deserves a careful answer. " +
        "Hold on a moment while I check.";
      this.pushTranscript("facilitator", hold);
      try { await this.speakText(hold); } catch (e) {
        return { ...this.degrade("tts", e), speechText: hold }; }
      this.counters.spoken += 1;
      return { voiceRoom: this.voiceRoom, escalated: true,
        speechText: hold, pendingEscalation: this.pendingEscalation };
    }
    const directed = this.privateHelp
      ? { text: String(rawReply || "").replace(/\[\[TOOL:[^\]]*\]\]/g, ""), results: [] }
      : await this.runToolDirectives(rawReply);
    const speechText = this.sanitizeReply(directed.text);
    for (const n of this.steering) n.applied = true;
    this.tokensUsed += Math.ceil((String(text).length +
      speechText.length) / 4);
    this.pushTranscript("facilitator", speechText);
    let speech = null;
    try {
      speech = this.tts ? await this.tts(speechText) : null;
      if (!speech || !this.speak) throw new Error("speech_unspoken");
      await this.speak(speech);
    } catch (e) { return { ...this.degrade("tts", e), speechText }; }
    this.counters.spoken += 1;
    /* Transcript/room state flow back to the flagship as an
       MCP-readable record; consenting, non-Veiled seats only,
       best-effort so a record failure never breaks the room. */
    if (!this.privateHelp && !seat.veiled && this.mcp) {
      try { await this.mcpCall("record_note", { kind: "voice_turn",
        speaker, text: String(text).slice(0, 1000),
        reply: speechText, topic: this.lastTopic,
        tools: directed.results.map((r) => r.tool) }); }
      catch { this.counters.recordFailed =
        (this.counters.recordFailed || 0) + 1; }
    }
    return { voiceRoom: this.voiceRoom, identity: this.identity,
      speechText, speech, tools: directed.results };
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
    this.seats.clear(); this.optedOut.clear();
    this.seatJoinedAt.clear(); this.turnTimes = [];
    this.announced = false; this.announceHeard = false; }
}
/* Back-compat name for the former mock. */
class FacilitatorWorker extends FacilitatorSession {}
module.exports = { FacilitatorSession, FacilitatorWorker, ALLOWED,
  DEFAULT_CAPS, Degrade, assertVanilla };
