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
   ring only, cleared on close.
   Answering fixes (2026-12-21): Veiled group seats are heard
   anonymously (Veil is attribution, not a consent revocation) and
   their words are never relayed to the flagship/host record;
   typed questions addressed to the Steward alone are answered to
   the asker only — never spoken to the room, never queued,
   never entered in the group transcript; every provider degrade
   and drop logs stage + reason and carries a visible line, so
   failure is never silence.
   Facilitator echo (2026-12-21): every worker-spoken group
   line relays via host_comment (source worker-facilitator,
   unique per-session-instance client id) so the host phone
   echoes it in chat + transcript feed. Veiled participant
   text still never relays; Steward-alone and private lines
   never relay. */
/* Announce once per room+scope per worker process
   (Jason, 2026-12-22: 35 duplicate listening lines from
   session rejoins). Deterministic echo id lets the server
   dedupe across restarts too. */
const ANNOUNCED_ROOMS = new Set();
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
    fetchImpl = null, log = () => {}, sessionId = null }) {
    if (!room) throw new Error("missing_room");
    if (!/^(whole|group-[A-Za-z0-9_.:-]{1,40}|private-[A-Za-z0-9_.:-]{1,64})$/
        .test(scope || "")) throw new Error("bad_scope");
    this.private = String(scope).startsWith("private-");
    this.ownerSeat = this.private ? "seat-" + String(scope).slice(8) : null;
    assertVanilla(skin);
    Object.assign(this, { room, scope, skin, mcp, stt, llm, tts, now, speak, log });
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
    this.transcript = []; this.counters = { turns: 0, spoken: 0, typedTurns: 0,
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
    /* Unique per session instance: relay client ids must not
       collide across worker restarts (server dedupes on them,
       and a reused id silently ate the line). */
    this.instanceId = sessionId ||
      require("node:crypto").randomUUID().slice(0, 8);
    this.escalationTimer = null;
    this.seenSteeringIds = new Set(); this.seenVerbatimIds = new Set();
    this.seenTypedIds = new Set();
    this.directorLog = [];
  }
  announce() { /* Pure text: announced only once actually spoken. */
    if (this.private) return "This is a private voice conversation " +
      "between you and the AI. The group cannot hear it, nothing " +
      "is recorded or kept, and it ends in ten minutes or when " +
      "you say stop. Say opt out, or mute, and your voice will " +
      "not be transcribed.";
    return "The facilitator is listening in this room to help run the " +
      "conversation. Veiled seats are heard anonymously. Say opt out, " +
      "or mute, and your voice will not be transcribed. Nothing is " +
      "recorded or kept after the room closes."; }
  logEvent(...args) {
    try { this.log(...args); } catch { /* logging never breaks a turn */ }
  }
  /* Provider errors surface as a short code, never raw text that
     could carry a URL or credential into logs or speech. */
  safeReason(cause) {
    const msg = String(cause && cause.message || cause || "").trim();
    if (/^[a-z][a-z0-9_:-]{0,80}$/i.test(msg)) return msg;
    const code = msg.match(/\b(provider_http_\d+|[a-z]+_credits_exhausted|[a-z]+_not_configured|[a-z]+_timeout|[a-z]+_bad_response)\b/i);
    return code ? code[1].toLowerCase() : "provider_error";
  }
  drop(reason, extra = {}) {
    this.logEvent("turn_dropped", reason, this.scope);
    return { dropped: true, reason, voiceRoom: this.voiceRoom, ...extra };
  }
  capDegrade(reason) {
    this.counters.degraded += 1;
    this.logEvent("turn_degraded", "cap", reason, this.scope);
    return { degraded: true, fallback: "nonvoice", reason, stage: "cap",
      speechText: "Voice facilitation is at its limit for now (" +
        reason + "); the room continues by text and hold-to-talk." };
  }
  /* voice: "facilitator" for conversation replies and verbatim
     director lines, "steward" (default) for housekeeping —
     announce, holds, degrade/opt-out notices. Two distinct
     voices so the room can tell conductor from conversation. */
  async speakText(text, voice = "steward", idHint = null) {
    const speech = this.tts ? await this.tts(text, { voice }) : null;
    if (!speech || !this.speak) throw new Error("speech_unspoken");
    await this.speak(speech);
    this.queueFacilitatorLine(text, idHint);
    return speech;
  }
  /* Relay one worker-spoken facilitator line for chat/feed
     echo. Group scopes only: private and Steward-alone lines
     never pass through speakText/deliverReply relay. */
  queueFacilitatorLine(text, idHint = null) {
    if (this.private) return;
    const clean = String(text || "").trim().slice(0, 1200);
    if (!clean) return;
    const clientId = idHint
      ? String(idHint).replace(/[^A-Za-z0-9_.:-]/g, "-")
          .slice(0, 80)
      : "fac-" + this.instanceId + "-" + (++this.voiceSeq);
    if (this.voiceQueue.some((q) => q.clientId === clientId))
      return;
    this.voiceQueue.push({ name: "Facilitator", text: clean,
      anonymous: false, source: "worker-facilitator",
      clientId });
    while (this.voiceQueue.length > 50) this.voiceQueue.shift();
    this.flushVoiceQueue().catch(() => null);
  }
  /* Announce is not done until it is spoken: the text is synthesized
     and published, and turn() refuses audio until that succeeds.
     A failed announce degrades the session closed, never silently. */
  async announceSpoken() {
    const announceKey = this.room + ":" + this.scope;
    if (!this.private && ANNOUNCED_ROOMS.has(announceKey)) {
      this.announced = true; this.announceHeard = true;
      return { announced: true, speechText: this.announce(),
        deduped: true };
    }
    if (this.announceHeard)
      return { announced: true, speechText: this.announce() };
    if (this.announcePromise) return this.announcePromise;
    const text = this.announce();
    this.announcePromise = (async () => {
      try { await this.speakText(text, "steward",
        "announce-" + this.room + "-" + this.scope);
        if (!this.private) ANNOUNCED_ROOMS.add(announceKey); }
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
  noteSeatJoined() {
    /* Late joiner re-announce must not re-close the STT gate
       (2026-12-21 23:29 inbound deafness): resetting
       announceHeard made the next turn wait on a fresh TTS
       announce, and a TTS failure dropped the speech
       untranscribed. First announce still gates; re-announce
       is queued non-blocking in turn(). */
    if (this.announceHeard) this.pendingReannounce = true;
  }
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
      /* The fallback result must be honored, not swallowed: a
         degrade here was silence after the hold line. */
      this.escalationFallback(seat)
        .then((r) => this.deliverNotice(r))
        .catch((e) => this.logEvent("escalation_fallback_error",
          this.safeReason(e)));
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
  /* Speak a degrade/notice line, else send it as room text.
     Steward-alone answers never pass through here. */
  async deliverNotice(result) {
    if (!result || result.speech || !result.speechText ||
        result.dropped || result.relayed === false)
      return { honored: !!result, via: "none" };
    try {
      await this.speakText(result.speechText);
      return { honored: true, via: "speech" };
    } catch (e) {
      this.logEvent("degrade_unspoken", this.safeReason(e));
    }
    try {
      await this.mcpCall("speak_to_room", { text: result.speechText });
      return { honored: true, via: "text" };
    } catch (e) {
      this.logEvent("degrade_undelivered", this.safeReason(e));
      return { honored: false, via: "none" };
    }
  }
  async deliverReply(rawReply, speaker, text, seat = {}, opts = {}) {
    const directed = await this.runToolDirectives(rawReply);
    const speechText = this.sanitizeReply(directed.text);
    for (const n of this.steering) n.applied = true;
    this.tokensUsed += Math.ceil((String(text).length +
      speechText.length) / 4);
    this.pushTranscript("facilitator", speechText);
    /* Relay participant words to the flagship record BEFORE
       speaking, so order holds and a TTS failure does not eat
       them: consenting, non-Veiled group seats only. Veiled
       words are answered in the room and counted in aggregate,
       never filed or relayed verbatim; private and
       Steward-alone words never leave the asker. The
       facilitator's own spoken line relays via speakText
       (echo), including when answering a Veiled seat — the
       group heard it; only the participant's words are held. */
    if (!this.private && !seat.veiled && !opts.stewardOnly)
      this.queueVoiceTurn(speaker, text, false);
    let speech = null;
    try {
      speech = await this.speakText(speechText, "facilitator",
        opts.typedAskId ? "typed-" + opts.typedAskId : null);
    } catch (e) { return { ...this.degrade("tts", e), speechText }; }
    this.counters.spoken += 1;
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
      text: clean, anonymous: !!anonymous, source: "voice",
      clientId: "voice-" + this.instanceId + "-" +
        (++this.voiceSeq) });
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
            source: c.source || "voice",
            topic_id: this.lastTopic, text: c.text,
            client_comment_id: c.clientId }) });
        const j = await r.json().catch(() => null);
        if (!r.ok || !j || j.error) {
          this.counters.recordFailed =
            (this.counters.recordFailed || 0) + 1;
          this.logEvent("voice_record_failed",
            "http_" + (r.status || 0),
            "queued:" + this.voiceQueue.length);
          break; // stays queued; next turn/update retries
        }
        this.voiceQueue.shift();
      }
    } catch (e) { this.counters.recordFailed =
      (this.counters.recordFailed || 0) + 1;
      this.logEvent("voice_record_failed", this.safeReason(e),
        "queued:" + this.voiceQueue.length); }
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
    await this.speakText(line, "facilitator",
      "verbatim-" + vid);
    this.pushTranscript("facilitator", line);
    this.pendingEscalation = null; this.counters.spoken += 1;
    this.directorLog.push({ kind: "verbatim", text: line });
    return { ok: true, speechText: line, verbatim: true };
  }
  /* Worker room actions: LLM may emit [[TOOL:name {json}]] lines;
     only allowlisted, room/scope-stamped, consent-scoped calls run.
     read_ratings maps to room_state (ratings read, never invented). */
  async runToolDirectives(reply, opts = {}) {
    if (this.private || opts.stewardOnly) {
      /* A private conversation must never move the group's map:
         directives are stripped and refused, never executed. */
      const results = [];
      const text = String(reply || "").replace(
        /\[\[TOOL:([a-z_]+)(\s+\{[^}]*\})?\]\]/g,
        (m, name) => { results.push({ tool: name, ok: false,
          reason: this.private ? "private_scope_no_room_tools"
            : "steward_only_no_room_tools" }); return ""; });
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
      "Veiled seats are heard anonymously: answer them as a",
      "participant, never name, identify, or relay their words.",
      "Private or Steward-alone material is never spoken or relayed.",
      "A positive rating is never standing permission.",
      "Stop means stop, immediately.",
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
  /* Scrub a newly-Veiled seat's name out of the transcript ring
     so identity cannot ride into later reply context. */
  scrubIdentity(seat) {
    if (!seat || !seat.veiled || !seat.name) return;
    for (const t of this.transcript)
      if (t.who === seat.name) t.who = "a participant";
  }
  /* One spoken (or typed-to-the-room) turn. Refusals
     (isolation/vanilla) throw before any provider sees audio;
     consent/opt-out drops and provider failures log their reason
     and, where the room should hear it, carry a visible line.
     Veiled group seats are heard anonymously: consent is the
     group-voice record, Veil only removes attribution. A typed
     question is explicit consent for that text, so voice opt-out
     or a missing mic record never silently eats it. */
  async turn(audio, seat = {}, opts = {}) {
    const typed = opts.typed === true;
    if (!seat || seat.voiceRoom !== this.voiceRoom)
      throw new Error("wrong_voice_room");
    if (this.private && seat.id !== this.ownerSeat)
      throw new Error("private_scope_wrong_seat");
    assertVanilla(seat.skin || this.skin);
    if (seat.skin && seat.skin !== this.skin)
      throw new Error("skin_mismatch_refused");
    if (this.private && seat.veiled && !typed) {
      /* Private voice needs an unveiled seat (server gate); a
         typed Steward-alone question from a Veiled seat is
         answered anonymously by typedTurn instead. */
      this.counters.droppedNoConsent += 1;
      return this.drop("private_veiled_refused");
    }
    if (!typed && (seat.optedOut || this.optedOut.has(seat.id) ||
        seat.consentGranted !== true)) {
      this.counters.droppedNoConsent += 1;
      return this.drop(seat.optedOut || this.optedOut.has(seat.id)
        ? "opted_out" : "no_consent");
    }
    if (typed)
      this.logEvent("consent_verdict", seat.id,
        seat.veiled ? "typed_ok_veiled_anonymous" : "typed_ok");
    if (this.paused) {
      this.logEvent("turn_dropped", "paused", this.scope);
      return { paused: true, reason: "paused",
        speechText: typed
          ? "Paused. Nothing advances until we resume." : null,
        answerText: typed
          ? "Paused. Nothing advances until we resume." : null,
        voiceRoom: this.voiceRoom };
    }
    if (!this.seats.has(seat.id) &&
        this.seats.size >= this.caps.maxParticipants)
      return this.capDegrade("participant_cap");
    const cap = this.checkCaps();
    if (cap) return this.capDegrade(cap);
    /* Announce failure = no audio reaches STT, ever. Typed room
       questions keep the same gate; the degrade line is spoken
       or sent as room text by the caller, never silence. */
    if (!this.announceHeard) {
      const a = await this.announceSpoken();
      if (!a.announced) return a;
    } else if (this.pendingReannounce) {
      /* No re-announce: once per room (above). Late joiners
         get the consent charter popup on their own phone. */
      this.pendingReannounce = false;
    }
    /* Rate cap counts every transcription attempt, opt-outs too. */
    this.turnTimes.push(this.now());
    let text;
    try { text = typeof audio === "string" ? audio : await this.stt(audio, seat); }
    catch (e) { return this.degrade("stt", e); }
    if (!text || !String(text).trim())
      return this.drop("empty_transcript");
    if (!typed && /^\s*(opt out|stop listening)\b/i.test(text)) {
      this.optOut(seat.id);
      this.logEvent("seat_opted_out", seat.id);
      return { optedOut: true, speechText: "Understood; I will not " +
        "transcribe your voice." }; }
    if (/^\s*pause\b/i.test(text))
      return { paused: true, speechText: this.pause() };
    if (this.tokensUsed + Math.ceil(String(text).length / 4) >=
        this.caps.maxTokens)
      return this.capDegrade("token_cap");
    this.scrubIdentity(seat);
    const speaker = this.speakerLabel(seat);
    if (seat.veiled) this.counters.veiledTurns += 1;
    if (typed) this.counters.typedTurns += 1;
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
        veiled: !!seat.veiled, at: this.now() };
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
        speechText: hold, answerText: hold,
        pendingEscalation: this.pendingEscalation };
    }
    /* Autonomous actor reply: every transcribed or typed turn is
       answered by the worker's own LLM (director steering folded
       in via systemPrompt), no flagship wake-up needed. Relay
       inside deliverReply is consenting non-Veiled seats only. */
    const out = await this.deliverReply(
      rawReply, speaker, String(text), seat,
      { typedAskId: typed ? opts.id : null });
    if (typed) { out.typed = true; out.answerText = out.speechText; }
    return out;
  }
  /* Typed question path. Audience "group" answers aloud like a
     spoken turn. Audience "steward_only" (private ask / words
     for the Steward alone) is answered to the asker only: never
     spoken to the room, never queued to the flagship record,
     never entered in the group transcript, no room tools, no
     escalation hold. Veiled askers stay anonymous. The caller
     owns delivering answerText back to that one seat. */
  async typedTurn(text, seat = {}, opts = {}) {
    const audience = String(opts.audience ||
      (this.private ? "steward_only" : "group")).toLowerCase();
    const stewardOnly = this.private ||
      ["steward_only", "steward-alone", "steward_alone", "private"]
        .includes(audience);
    const clean = String(text || "").trim().slice(0, 1000);
    const id = opts.id ? String(opts.id).slice(0, 80) : null;
    if (id && this.seenTypedIds.has(id)) {
      this.logEvent("typed_duplicate", this.scope);
      return { ok: true, duplicate: true, typed: true,
        audience: stewardOnly ? "steward_only" : "group",
        answerText: null, relayed: false };
    }
    if (!stewardOnly) {
      if (!clean) {
        this.logEvent("typed_dropped", "empty_typed_question",
          this.scope);
        return { ok: false, dropped: true, typed: true,
          reason: "empty_typed_question", audience: "group",
          answerText: "Write your question and I will answer it.",
          speechText: null, relayed: false };
      }
      if (id) this.seenTypedIds.add(id);
      return this.turn(clean, seat, { typed: true, id });
    }
    const fail = (reason, answerText) => {
      this.logEvent("typed_dropped", reason, this.scope);
      return { ok: false, dropped: true, typed: true, reason,
        audience: "steward_only", answerText,
        speechText: null, relayed: false };
    };
    if (!clean)
      return fail("empty_typed_question",
        "Write your question and I will answer it here.");
    if (!seat || !seat.id)
      return fail("bad_seat",
        "I could not tell which seat asked; please try again.");
    if (seat.voiceRoom && seat.voiceRoom !== this.voiceRoom)
      return fail("wrong_voice_room",
        "That question reached the wrong room; please try again.");
    if (this.private && seat.id !== this.ownerSeat)
      return fail("private_scope_wrong_seat",
        "That question reached the wrong room; please try again.");
    try {
      assertVanilla(seat.skin || this.skin);
      if (seat.skin && seat.skin !== this.skin)
        throw new Error("skin_mismatch_refused");
    } catch (e) {
      return fail(this.safeReason(e),
        "I cannot answer in this room; please try again.");
    }
    const cap = this.checkCaps();
    if (cap) {
      const d = this.capDegrade(cap);
      return { ok: false, degraded: true, typed: true,
        reason: cap, stage: "cap", audience: "steward_only",
        answerText: "I am at my limit for now (" + cap +
          "); please try again shortly.",
        speechText: null, relayed: false, fallback: d.fallback };
    }
    if (this.tokensUsed + Math.ceil(clean.length / 4) >=
        this.caps.maxTokens) {
      const d = this.capDegrade("token_cap");
      return { ok: false, degraded: true, typed: true,
        reason: "token_cap", stage: "cap",
        audience: "steward_only",
        answerText: "I am at my limit for now (token_cap); " +
          "please try again shortly.",
        speechText: null, relayed: false, fallback: d.fallback };
    }
    if (id) this.seenTypedIds.add(id);
    this.turnTimes.push(this.now());
    this.scrubIdentity(seat);
    const anonymous = !!(seat.veiled || opts.anonymous);
    const speaker = anonymous ? "a participant"
      : this.speakerLabel(seat);
    if (seat.veiled) this.counters.veiledTurns += 1;
    this.counters.typedTurns += 1;
    this.counters.turns += 1;
    this.logEvent("typed_question", this.scope,
      anonymous ? "anonymous" : "named", "audience:steward_only");
    /* Group context, anonymized: helps a catch-up answer without
       carrying any participant identity into this reply. The
       asker's own words join no transcript and no queue. */
    const context = this.transcript.map((t) => ({
      who: t.who === "facilitator" ? "facilitator" : "a participant",
      text: t.text }));
    let reply;
    try {
      reply = await this.llm({
        system: [
          "You are the Steward answering a typed question",
          "addressed to you alone. Answer only the asker,",
          "briefly and plainly. Their words are never relayed:",
          "do not mention this question to the group, emit no",
          "tool directives and no escalation marker, and never",
          "name or identify a Veiled asker. Help with the",
          "interface, the map, and catching up on the topic.",
          "Vanilla room: no sexual material. Never pepper them",
          "with phone numbers or outside referrals.",
        ].join(" "),
        scope: this.scope, speaker, text: clean,
        maxTokens: Math.max(1, Math.min(160,
          this.caps.maxTokens - this.tokensUsed)),
        transcript: context });
    } catch (e) {
      const reason = this.safeReason(e);
      this.counters.degraded += 1;
      this.logEvent("provider_degrade", "llm", reason, this.scope);
      return { ok: false, degraded: true, typed: true,
        stage: "llm", reason, audience: "steward_only",
        answerText: "I hit a snag answering that (llm: " +
          reason + "). Please try again.",
        speechText: null, relayed: false };
    }
    const raw = typeof reply === "string" ? reply
      : reply && reply.text;
    let answerText;
    if (/^\s*\[\[ESCALATE\]\]\s*$/.test(String(raw || "")) ||
        (reply && reply.escalate === true)) {
      answerText = "I do not have a careful answer for that " +
        "yet. Say more about what matters most in it.";
    } else {
      const directed = await this.runToolDirectives(
        raw, { stewardOnly: true });
      answerText = this.sanitizeReply(directed.text);
    }
    this.tokensUsed += Math.ceil(
      (clean.length + answerText.length) / 4);
    this.logEvent("typed_answered", this.scope,
      "audience:steward_only", "relayed:false");
    return { ok: true, typed: true, audience: "steward_only",
      answerText, speechText: null, relayed: false,
      anonymous, voiceRoom: this.voiceRoom };
  }
  pushTranscript(who, text) {
    this.transcript.push({ who, text: String(text).slice(0, 1000) });
    while (this.transcript.length > this.caps.maxTranscriptTurns)
      this.transcript.shift();
  }
  degrade(stage, cause) {
    this.counters.degraded += 1;
    const reason = this.safeReason(cause);
    this.logEvent("provider_degrade", stage, reason, this.scope);
    return { degraded: true, fallback: "nonvoice", stage, reason,
      speechText: "Voice facilitation hit a snag (" + stage +
        ": " + reason + "); the room continues by text and " +
        "hold-to-talk." };
  }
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
