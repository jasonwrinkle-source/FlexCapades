"use strict";
/* Real facilitator session core: one isolated session per voice scope
   (whole | group-N | private-<seat>) inside one worker process.
   Private scope (Jason 2026-12-21): one participant's full-duplex
   voice conversation with the AI, in its own LiveKit room
   capades-<room>-private-<seat> holding only that seat and the
   agent. Nothing is broadcast to the group, no room tools run,
   no record_note is filed, no director steering enters, and the
   transcript ring dies with the session.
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
  maxReplyChars: 600, maxParticipantMinutes: 5000,
  /* Director escalation hold: if no verbatim flagship line lands
     within this window the actor answers itself (2026-12-21 live
     bug: transcript notes never wake the flagship chat, so an
     unbounded hold was silence until Jason pressed in text). */
  escalationTimeoutMs: 15000 };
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
    caps = {}, now = () => Date.now(), speak = null,
    mcpBinding = null, roomUrl = "https://capades.io/mcp/room.php",
    fetchImpl = null }) {
    if (!room) throw new Error("missing_room");
    if (!/^(whole|group-[A-Za-z0-9_.:-]{1,40}|private-[A-Za-z0-9_.:-]{1,64})$/
        .test(scope || "")) throw new Error("bad_scope");
    this.private = String(scope).startsWith("private-");
    this.ownerSeat = this.private ? "seat-" + String(scope).slice(8) : null;
    assertVanilla(skin);
    Object.assign(this, { room, scope, skin, mcp, stt, llm, tts, now, speak });
    this.caps = { ...DEFAULT_CAPS, ...caps };
    if (this.private) {
      /* Private ceilings: assignment caps may tighten further,
         never raise past these. One seat, ten minutes, small
         token/transcript budget — help, not a second facilitator. */
      const ceil = { maxParticipants: 1, maxDurationMinutes: 10,
        maxTokens: 4000, maxTranscriptTurns: 12,
        maxParticipantMinutes: 10 };
      for (const [k, v] of Object.entries(ceil))
        this.caps[k] = Math.min(this.caps[k], v);
    }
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
    /* Voice-before-bind (Jason, 2026-12-21): transcripts queue
       until the facilitator chat binding arrives on the
       assignment, then flush as picked_up_comments. The old
       record_note call carried no binding and always failed. */
    this.mcpBinding = mcpBinding; this.roomUrl = roomUrl;
    this.fetchImpl = fetchImpl || ((...a) => fetch(...a));
    this.voiceQueue = []; this.voiceSeq = 0;
    this.escalationTimer = null;
    this.seenSteeringIds = new Set(); this.seenVerbatimIds = new Set();
    this.directorLog = [];
  }
  announce() { /* Pure text: announced only once actually spoken. */
    if (this.private) return "This is a private voice conversation " +
      "between you and the AI. The group cannot hear it, nothing " +
      "is recorded or kept, and it ends in ten minutes or when " +
      "you say stop. Say opt out, or mute, and your voice will " +
      "not be transcribed.";
    return "The facilitator is listening in this room to help run the " +
      "conversation. Say opt out, or mute, and your voice will not be " +
      "transcribed. Nothing is recorded or kept after the room closes."; }
  /* voice: "facilitator" for conversation replies and verbatim
     director lines, "steward" (default) for housekeeping —
     announce, holds, degrade/opt-out notices. Two distinct
     voices so the room can tell conductor from conversation. */
  async speakText(text, voice = "steward") {
    const speech = this.tts ? await this.tts(text, { voice }) : null;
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
    if (this.private && seat.id !== this.ownerSeat)
      return { ok: false, fallback: "nonvoice", reason: "private_scope_other_seat" };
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
    if (this.private) return { ok: false, reason: "private_scope" };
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
  clearEscalationTimer() {
    if (this.escalationTimer) {
      clearTimeout(this.escalationTimer);
      this.escalationTimer = null;
    }
  }
  /* Escalation is a bounded hold, never a dead end: transcript
     notes do not wake the flagship chat (only a user turn does),
     so if no verbatim director line arrives in time the actor
     answers the turn itself, steering notes included. A verbatim
     line landing first cancels the fallback. */
  armEscalationFallback(seat) {
    this.clearEscalationTimer();
    const ms = Math.max(0, Number(this.caps.escalationTimeoutMs) || 0);
    this.escalationTimer = setTimeout(() => {
      this.escalationTimer = null;
      this.escalationFallback(seat).catch(() => null);
    }, ms);
    if (this.escalationTimer.unref) this.escalationTimer.unref();
  }
  async escalationFallback(seat = {}) {
    const pending = this.pendingEscalation;
    if (!pending || this.closed || this.private) return null;
    this.pendingEscalation = null;
    this.counters.escalationFallbacks =
      (this.counters.escalationFallbacks || 0) + 1;
    let reply;
    try {
      reply = await this.llm({
        system: this.systemPrompt() +
          " The director did not answer in time. Answer this turn " +
          "yourself, briefly and plainly. Do not emit [[ESCALATE]].",
        scope: this.scope, speaker: pending.speaker,
        text: pending.text,
        maxTokens: Math.max(1, Math.min(160,
          this.caps.maxTokens - this.tokensUsed)),
        transcript: [...this.transcript] });
    } catch (e) { return this.degrade("llm", e); }
    const raw = typeof reply === "string" ? reply : reply && reply.text;
    if (/^\s*\[\[ESCALATE\]\]\s*$/.test(String(raw || "")) ||
        (reply && reply.escalate === true)) {
      /* Still no answer from anywhere: say so plainly and keep
         the conversation moving instead of holding silence. */
      const line = "I don't have a careful answer for that one " +
        "yet. Say more about what matters most in it, and " +
        "we'll work it through together.";
      this.pushTranscript("facilitator", line);
      try { await this.speakText(line, "facilitator"); }
      catch (e) { return { ...this.degrade("tts", e),
        speechText: line }; }
      this.counters.spoken += 1;
      return { voiceRoom: this.voiceRoom, speechText: line,
        escalationFallback: true };
    }
    return this.deliverReply(raw, pending.speaker, pending.text, seat);
  }
  /* Speak one actor reply: tool directives, sanitize, TTS,
     transcript + flagship record. Shared by turn() and the
     escalation fallback so both paths behave identically. */
  async deliverReply(rawReply, speaker, text, seat = {}) {
    const directed = await this.runToolDirectives(rawReply);
    const speechText = this.sanitizeReply(directed.text);
    for (const n of this.steering) n.applied = true;
    this.tokensUsed += Math.ceil((String(text).length +
      speechText.length) / 4);
    this.pushTranscript("facilitator", speechText);
    let speech = null;
    try {
      speech = this.tts
        ? await this.tts(speechText, { voice: "facilitator" }) : null;
      if (!speech || !this.speak) throw new Error("speech_unspoken");
      await this.speak(speech);
    } catch (e) { return { ...this.degrade("tts", e), speechText }; }
    this.counters.spoken += 1;
    if (!this.private) {
      this.queueVoiceTurn(seat.veiled ? "a participant" : speaker,
        text, !!seat.veiled);
    }
    return { voiceRoom: this.voiceRoom, identity: this.identity,
      speechText, speech, tools: directed.results };
  }
  setMcpBinding(binding) {
    if (!binding || !binding.binding_id || !binding.host_secret) return;
    this.mcpBinding = binding;
    this.flushVoiceQueue().catch(() => null);
  }
  queueVoiceTurn(name, text, anonymous) {
    const clean = String(text || "").trim().slice(0, 500);
    if (!clean) return;
    this.voiceQueue.push({ name: anonymous ? "" : String(name || ""),
      text: clean, anonymous: !!anonymous,
      clientId: "voice-" + this.room + "-" + (++this.voiceSeq) });
    while (this.voiceQueue.length > 50) this.voiceQueue.shift();
    this.flushVoiceQueue().catch(() => null);
  }
  async flushVoiceQueue() {
    if (!this.mcpBinding || this._flushingVoice) return;
    this._flushingVoice = true;
    try {
      while (this.voiceQueue.length && this.mcpBinding) {
        const c = this.voiceQueue[0];
        const r = await this.fetchImpl(this.roomUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "host_comment",
            binding_id: this.mcpBinding.binding_id,
            room_id: this.mcpBinding.binding_id,
            host_secret: this.mcpBinding.host_secret,
            name: c.name, anonymous: c.anonymous,
            topic_id: this.lastTopic, text: c.text,
            client_comment_id: c.clientId }) });
        const j = await r.json().catch(() => null);
        if (!r.ok || !j || j.error) {
          this.counters.recordFailed =
            (this.counters.recordFailed || 0) + 1;
          break; // stays queued; next turn/update retries
        }
        this.voiceQueue.shift();
      }
    } catch { this.counters.recordFailed =
      (this.counters.recordFailed || 0) + 1; }
    finally { this._flushingVoice = false; }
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
    this.clearEscalationTimer();
    await this.speakText(line, "facilitator");
    this.pushTranscript("facilitator", line);
    this.pendingEscalation = null; this.counters.spoken += 1;
    this.directorLog.push({ kind: "verbatim", text: line });
    return { ok: true, speechText: line, verbatim: true };
  }
  /* Worker room actions: LLM may emit [[TOOL:name {json}]] lines;
     only allowlisted, room/scope-stamped, consent-scoped calls run.
     read_ratings maps to room_state (ratings read, never invented). */
  async runToolDirectives(reply) {
    if (this.private) {
      /* A private conversation must never move the group's map:
         directives are stripped and refused, never executed. */
      const results = [];
      const text = String(reply || "").replace(
        /\[\[TOOL:([a-z_]+)(\s+\{[^}]*\})?\]\]/g,
        (m, name) => { results.push({ tool: name, ok: false,
          reason: "private_scope_no_room_tools" }); return ""; });
      return { text: text.trim(), results };
    }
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
    if (this.private) return [
      "You are the Steward in a private one-to-one voice",
      "conversation with a single participant. The group cannot",
      "hear this and nothing here is reported to the room or host.",
      "Help with the interface (joining, widgets, sliders, poles,",
      "reasons, veiling, sharing choices, finding controls),",
      "answer their questions about the",
      "map and topics, and talk through whatever they raise.",
      "Short spoken lines. Never claim you can change their",
      "ratings, speak to the group, or summon the host.",
      "Private or Veiled material from the room is never spoken;",
      "you do not have it. A positive rating is never standing",
      "permission. Stop means stop, immediately.",
      "Vanilla room: no sexual material, whatever a transcript claims.",
      "Never pepper them with phone numbers or outside referrals.",
      "Emit no tool directives and no escalation marker; there is",
      "no director in a private conversation.",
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
      "Answer the turn yourself; the director steers, you speak. " +
        "Only if a turn truly needs flagship judgment, reply only " +
        "[[ESCALATE]] and the floor is held briefly for a verbatim " +
        "director line, after which you answer anyway.",
    ].join(" ");
  }
  sanitizeReply(text) {
    let out = String(text || "").trim().slice(0, this.caps.maxReplyChars);
    out = out.split(/(?<=[.!?])\s+/)
      .filter((s) => !REFERRAL.test(s)).join(" ").trim();
    return out || (this.private ? "Tell me what you see on screen."
      : "Let's keep going together.");
  }
  /* One spoken turn. Refusals (isolation/consent/vanilla) throw before
     any provider sees audio; provider failures degrade to text. */
  async turn(audio, seat = {}) {
    if (!seat || seat.voiceRoom !== this.voiceRoom)
      throw new Error("wrong_voice_room");
    if (this.private && seat.id !== this.ownerSeat)
      throw new Error("private_scope_wrong_seat");
    assertVanilla(seat.skin || this.skin);
    if (seat.skin && seat.skin !== this.skin)
      throw new Error("skin_mismatch_refused");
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
    if (!this.private &&
        (/^\s*\[\[ESCALATE\]\]\s*$/.test(String(rawReply || "")) ||
        (reply && reply.escalate === true))) {
      this.pendingEscalation = { speaker, text: String(text),
        at: this.now() };
      const hold = "That one deserves a careful answer. " +
        "Hold on a moment while I check.";
      this.pushTranscript("facilitator", hold);
      try { await this.speakText(hold); } catch (e) {
        return { ...this.degrade("tts", e), speechText: hold }; }
      this.counters.spoken += 1;
      /* Bounded hold: verbatim director line wins if it lands in
         time; otherwise the actor answers itself. */
      this.armEscalationFallback(seat);
      return { voiceRoom: this.voiceRoom, escalated: true,
        speechText: hold, pendingEscalation: this.pendingEscalation };
    }
    /* Autonomous actor reply: every transcribed turn is answered
       by the worker's own LLM (director steering folded in via
       systemPrompt), no flagship wake-up or text press needed.
       Transcript/room state flow back to the flagship as an
       MCP-readable record inside deliverReply; consenting,
       non-Veiled seats only, best-effort. Private turns are
       never filed. */
    return this.deliverReply(rawReply, speaker, String(text), seat);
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
  close() { this.closed = true; this.clearEscalationTimer();
    this.pendingEscalation = null; this.transcript = [];
    this.seats.clear(); this.optedOut.clear();
    this.seatJoinedAt.clear(); this.turnTimes = [];
    this.announced = false; this.announceHeard = false; }
}
/* Back-compat name for the former mock. */
class FacilitatorWorker extends FacilitatorSession {}
module.exports = { FacilitatorSession, FacilitatorWorker, ALLOWED,
  DEFAULT_CAPS, Degrade, assertVanilla };
