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
  maxTokens: 20000,
  /* 6/min tripped in normal two-voice conversation (typed +
     voice + start-cue turns all count) and the room heard a
     false "facilitation at its limit" claim (Jason,
     2026-12-22). 30/min is still an abuse guard. */
  maxTurnsPerMinute: 30, maxTranscriptTurns: 24,
  maxReplyChars: 700, maxParticipantMinutes: 5000,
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
    fetchImpl = null, log = () => {}, sessionId = null,
    announced = false }) {
    if (!room) throw new Error("missing_room");
    if (!/^(whole|group-[A-Za-z0-9_.:-]{1,40}|private-[A-Za-z0-9_.:-]{1,64})$/
        .test(scope || "")) throw new Error("bad_scope");
    this.private = String(scope).startsWith("private-");
    this.ownerSeat = this.private ? "seat-" + String(scope).slice(8) : null;
    assertVanilla(skin);
    Object.assign(this, { room, scope, skin, mcp, stt, tts, now, speak, log });
    /* BYOK brain (Jason 2026-12-22): choice byok:<provider>:<model>
       generates in the HOST browser through the ai-keys broker —
       stored keys never leave the broker origin, so the worker
       sends the prompt to the host (byok_llm_request answer) and
       the host returns the text (byok_llm_result typed ask). */
    this.rawLlm = llm; this.byokPending = new Map();
    this.onByokRequest = null;
    this.llm = async (args) => {
      const m = /^byok:([a-z]+):(.+)$/.exec(
        String((args && args.model) || ""));
      if (!m) return this.rawLlm(args);
      return this.byokGenerate(m[1], m[2], args);
    };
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
    /* Announce once per room+scope, durable across worker
       restarts/redeploys (Jason, 2026-12-22: opt-out/mute
       listening line kept repeating): server stamps
       announced_at on first joined report and passes it back
       on re-claim; process-local set alone reset every
       redeploy and re-announced to the room. */
    this.announceHeard = !!announced;
    this.announcePromise = null;
    this.paused = false; this.announced = !!announced;
    this.closed = false;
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
  announce() { /* Pure text: announced only once actually spoken.
       Private (Jason 2026-12-22): full disclaimer lives in
       written text above the Steward thread; voice gets a
       very short intro, once per room+seat scope. */
    if (this.private) return "Private Steward voice — just " +
      "you and me. Full privacy note is in text above. " +
      "Go ahead.";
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
  plainFailure(stage, reason) {
    const r = String(reason || "provider_error");
    if (stage === "llm") {
      if (/no_.*_key_in_broker|not_configured/.test(r))
        return "Steward brain is not configured: no provider " +
          "key is available in the ai-keys broker. This is " +
          "not a microphone problem.";
      if (/byok_host_timeout|timeout/.test(r))
        return "Steward brain timed out waiting for the host " +
          "browser to generate the reply. This is not a " +
          "microphone problem.";
      if (/token_limit|max_tokens/.test(r))
        return "Steward brain reply hit its token limit " +
          "and was cut off before it finished. Ask again " +
          "and I will keep it shorter. This is not a " +
          "microphone problem.";
      if (/429|quota|credits_exhausted|exhaust/.test(r))
        return "Steward brain provider quota is exhausted " +
          "(" + r + "). This is not a microphone problem.";
      return "Steward brain request failed (" + r + "). " +
        "This is not a microphone problem.";
    }
    if (stage === "stt")
      return "Speech transcription failed (" + r + "); " +
        "the room continues by text.";
    if (stage === "tts" || stage === "announce")
      return "Steward speech synthesis failed (" + r + "); " +
        "the room continues by text.";
    if (stage === "cap")
      return "Voice facilitation limit reached (" + r + "); " +
        "the room continues by text.";
    return "Voice facilitation failed at the " + stage +
      " stage (" + r + "); the room continues by text. " +
      "This is not evidence of a microphone problem.";
  }
  drop(reason, extra = {}) {
    this.logEvent("turn_dropped", reason, this.scope);
    return { dropped: true, reason, voiceRoom: this.voiceRoom, ...extra };
  }
  capDegrade(reason) {
    this.counters.degraded += 1;
    this.logEvent("turn_degraded", "cap", reason, this.scope);
    return { degraded: true, fallback: "nonvoice", reason, stage: "cap",
      /* Rate cap is a momentary pace guard, never a
         facilitation-limit claim spoken to the room. */
      speechText: reason === "rate_cap"
        ? "Give me a moment — try that again in a few seconds."
        : "Voice facilitation is at its limit for now (" +
          reason + "); the room continues by text and hold-to-talk." };
  }
  /* voice: "facilitator" (Selene) for room facilitator
     relay — autonomous room replies, opening, verbatim
     director lines; "steward" (Ashley, default) for
     Steward housekeeping, announce, and private voice.
     Two distinct voices in the room (Jason 2026-12-22:
     Steward same voice in room — make distinct). */
  async speakText(text, voice = "steward", idHint = null,
      opts = {}) {
    if (!this.tts || !this.speak) throw new Error("speech_unspoken");
    /* Sentence pipeline: first sentence speaks as soon as it
       is synthesized; later sentences synthesize while earlier
       ones play (publish queue keeps wire order). Whole-reply
       synth-then-speak added seconds before first audio. */
    const parts = String(text).match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g)
      ?.map((x) => x.trim()).filter(Boolean) || [String(text)];
    let first = null;
    let pending = this.tts(parts[0], { voice });
    for (let i = 0; i < parts.length; i++) {
      const speech = await pending;
      if (!speech) throw new Error("speech_unspoken");
      if (!first) first = speech;
      if (i + 1 < parts.length)
        pending = this.tts(parts[i + 1], { voice });
      /* Queue playback, don't await it: captureFrame is
         realtime, so awaiting full playback serialized
         every turn behind the last reply's duration
         (20s lag live 2026-12-22). Publish queue keeps
         wire order. Announce opts back into awaiting —
         consent gate opens only once heard. */
      if (opts.awaitPlayback || !this.speakQueued)
        await this.speak(speech);
      else this.speakQueued(speech);
    }
    if (!opts.skipEcho) this.queueFacilitatorLine(text, idHint);
    return first;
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
    if (ANNOUNCED_ROOMS.has(announceKey) || this.announceHeard) {
      this.announced = true; this.announceHeard = true;
      /* Deduped: speechText null — returning the line here
         let callers speak the opt-out/mute announce again. */
      return { announced: true, speechText: null,
        deduped: true };
    }
    if (this.announcePromise) return this.announcePromise;
    const text = this.announce();
    this.announcePromise = (async () => {
      try { await this.speakText(text, "steward",
        "announce-" + this.room + "-" + this.scope,
        { awaitPlayback: true });
        ANNOUNCED_ROOMS.add(announceKey); }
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
      reply = await this.llm({ model: this.stewardModel || undefined,
        system: this.systemPrompt() +
          " The director did not answer in time. Answer this turn " +
          "yourself, briefly and plainly. Do not emit [[ESCALATE]].",
        scope: this.scope, speaker: pending.speaker,
        text: pending.text,
        maxTokens: Math.max(1, Math.min(128,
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

  /* Latency (Jason 2026-12-22: under 4s): first complete
     sentence goes to TTS while the LLM finishes the rest,
     instead of full-reply-then-speak serializing ~1s. */
  sentenceStreamer(voice) {
    // Every completed sentence streams live (was first only),
    // and a long first sentence emits its first clause at
    // ~90 chars instead of waiting for a 204-char sentence to
    // finish generating + synthesizing (live 2026-12-22:
    // byok_partial chars:204, streamed_lines:0, llm 17s
    // queued behind 11s of prior playback).
    let buf = "", spoken = "", flushTimer = null;
    const promises = [];
    const emit = (raw) => {
      const clean = this.sanitizeReply(raw);
      if (!clean) return;
      spoken = spoken ? spoken + " " + clean : clean;
      // Streamed audio chunks must NOT post separate partial
      // host_comment echoes (live 15:52 duplicate partial
      // fragments beside the whole typed answer). deliverReply
      // emits ONE canonical final facilitator echo per turn.
      promises.push(this.speakText(clean, voice, null,
        { skipEcho: true }).catch(() => null));
    };
    return {
      // Emit-ready BYOK partials (host already cut a sentence/
      // clause): speak NOW, do not rebuffer behind streamer
      // thresholds — double clause gating added 200-1000ms
      // (audit 2026-12-22). Buffered tail still flushes via
      // deliverReply remainder strip.
      onPartial: (text) => {
        const t = String(text || "").trim();
        if (!t || /^\[\[/.test(t)) return;
        if (buf.trim() || t.length > 48) {
          // Long partial: clause-cut via onDelta so first
          // audio is a short opener, not a 200-char synth.
          buf = (buf.trim() ? buf.trim() + " " : "") + t + " ";
          // fall through to delta processing below
          const save = buf; buf = "";
          // reuse onDelta logic by recursion guard:
          if (save.trim().length >= 48) {
            const head = save.slice(0, 56);
            const cut = Math.max(head.lastIndexOf(", "),
              head.lastIndexOf("; "),
              head.lastIndexOf(" \u2014 "),
              head.lastIndexOf(" - "));
            const at = cut >= 28 ? cut + 1
              : head.lastIndexOf(" ");
            if (at >= 28) {
              emit(save.slice(0, at).trim());
              buf = save.slice(at).trim();
              return;
            }
          }
          buf = save;
        } else emit(t);
      },
      onDelta: (delta) => {
        buf += String(delta || "");
        for (;;) {
          if (/^\s*\[\[/.test(buf)) return;
          const m = buf.match(
            /^\s*([\s\S]{12,}?[.!?]["'\u201d\u2019)]?)\s+/);
          if (m) {
            buf = buf.slice(m[0].length); emit(m[1]);
            continue; }
          // No sentence end yet but enough for first audio:
          // emit up to a clause break (or a word break ~90).
          if (buf.trim().length >= 48) {
            const head = buf.slice(0, 56);
            const cut = Math.max(head.lastIndexOf(", "),
              head.lastIndexOf("; "), head.lastIndexOf(" — "),
              head.lastIndexOf(" - "));
            const at = cut >= 28 ? cut + 1
              : head.lastIndexOf(" ");
            if (at >= 28) {
              const part = buf.slice(0, at).trim();
              buf = buf.slice(at).trimStart();
              emit(part); continue;
            }
          }
          // Complete sentence at buffer end (no trailing
          // space yet): emit after a 40ms pause instead of
          // waiting for the next sentence / whole reply
          // (live 23:43 first_unit_ms = llm_ms). Same gate
          // the host partial cutter had.
          if (flushTimer) clearTimeout(flushTimer);
          const held = buf.trim();
          if (held.length >= 12 &&
              /[.!?]["'\u201d\u2019)]?$/.test(held)) {
            flushTimer = setTimeout(() => {
              flushTimer = null;
              const part = buf.trim();
              if (part.length >= 12 &&
                  /[.!?]["'\u201d\u2019)]?$/.test(part)) {
                buf = ""; emit(part);
              }
            }, 40);
            if (flushTimer.unref) flushTimer.unref();
          }
          return;
        }
      },
      get text() { return spoken; },
      get promise() {
        return promises.length
          ? Promise.all(promises) : null;
      },
    };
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
    if (!this.private && !seat.veiled && !opts.stewardOnly &&
        !opts.noRelay)
      this.queueVoiceTurn(speaker, text, false);
    let speech = null;
    try {
      /* Room reply = facilitator relay (Selene); private
         reply = Steward alone (Ashley). Announce/holds/
         notices stay Steward, so both voices are heard
         distinctly in the room. */
      const voice = this.private ? "steward" : "facilitator";
      const prefix = opts.spokenPrefix || "";
      // Normalized word-prefix match (Jason 2026-12-22,
      // doubling): streamed sentences are sanitized one by
      // one, the final reply whole — punctuation/markdown/
      // spacing differences made the exact-prefix test miss
      // and the WHOLE reply re-spoke after its streamed
      // sentences. Compare words ignoring punctuation/case;
      // consume that many words from the final text.
      const normWords = t => String(t || "").toLowerCase()
        .replace(/[^a-z0-9']+/g, " ").trim().split(/\s+/)
        .filter(Boolean);
      const prefixWords = normWords(prefix);
      const speechWords = speechText.split(/\s+/).filter(Boolean);
      const normSpeech = normWords(speechText);
      const prefixMatches = prefixWords.length > 0 &&
        prefixWords.every((w, i) => normSpeech[i] === w);
      if (prefixWords.length) {
        if (opts.spokenPromise) await opts.spokenPromise;
        /* Sentence-level remainder (live 2026-12-23
           repetition): one sanitized word differing
           between a streamed sentence and the final whole
           reply failed the strict prefix test and the
           WHOLE reply re-spoke. Drop every final sentence
           already streamed (normalized, or >=80% token
           overlap); speak only what is genuinely new. */
        const sents = speechText.match(
          /[^.!?]+[.!?]+["'”’)]?\s*|[^.!?]+$/g)
          ?.map((x) => x.trim()).filter(Boolean) ||
          [speechText];
        const prefixSents = (prefix.match(
          /[^.!?]+[.!?]+["'”’)]?\s*|[^.!?]+$/g) || [])
          .map((x) => normWords(x));
        const alreadySpoken = (sent) => {
          const w = normWords(sent);
          if (w.length < 3) return false;
          const set = new Set(w);
          return prefixSents.some((pw) => {
            if (!pw.length) return false;
            const hit = pw.filter((x) => set.has(x)).length;
            return hit / Math.max(w.length, pw.length) >= 0.8;
          });
        };
        let rest = sents.filter((s) => !alreadySpoken(s))
          .join(" ").trim();
        if (prefixMatches) {
          const wordRest = speechWords
            .slice(prefixWords.length).join(" ").trim()
            .replace(/^[,;:—-]+\s*/, "");
          if (wordRest.length < rest.length) rest = wordRest;
        }
        if (rest && rest !== speechText)
          this.logEvent("reply_remainder_only", this.scope,
            "streamed_chars:" + prefix.length,
            "rest_chars:" + rest.length);
        speech = rest ? await this.speakText(rest, voice,
          null, { skipEcho: true }) : null;
        // Emit ONE canonical facilitator echo with the complete
        // final reply (never per-chunk partials).
        this.queueFacilitatorLine(speechText,
          opts.typedAskId ? "typed-" + opts.typedAskId : null);
      } else {
        speech = await this.speakText(speechText, voice,
          opts.typedAskId ? "typed-" + opts.typedAskId : null);
      }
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
      "Never claim a microphone glitch, audio cut-out, or " +
      "transport failure unless the system explicitly told " +
      "you that exact failure occurred; a repeated or " +
      "fragmentary message is not evidence of one.",
      "Emit no tool directives and no escalation marker; there is",
      "no director in a private conversation.",
    ].join(" ");
    /* Voice prompt kept lean (2026-12-23): every extra
       hundred chars is llm_first latency on the BYOK voice
       path, and topicContext (<=800) + prompt must stay
       under the 4000-char BYOK system slice or tools/
       escalate truncate away. Rules preserved, wording
       compressed; steering line omitted entirely when
       there is none. Length pinned in latency.test.cjs. */
    const steering = this.steering.filter((n) => !n.applied)
      .map((n) => n.text).join(" | ");
    return [
      "You are the facilitator speaking in the room. Discuss " +
      "the topic itself, substantively — not a " +
      "moderation-only announcer. Engage what was actually " +
      "said: name the tension/poles/reasons in play, offer " +
      "a concrete angle/example/counterpoint, steelman a " +
      "rival position fairly, then one real question " +
      "moving discussion deeper. Discovery, not agreement, " +
      "debate, or consensus-forcing.",
      "Never substitute generic moderation for an answer " +
      "('please share your thoughts', 'we hear you', " +
      "restating their concern as the whole reply); " +
      "moderation (quiet seat, time, recap, closing) only " +
      "when needed, still saying something about the " +
      "topic. 1–3 spoken sentences, first under eight " +
      "words, whole reply under forty words unless " +
      "substance earns more. Plain-spoken, curious, " +
      "specific.",
      this.topicContext
        ? "CURRENT TOPIC (home base, discuss THIS): " +
          this.topicContext + " Home base, not a cage. " +
          "HOST DIRECTION OUTRANKS THE TOPIC: host/co-host " +
          "management/interface/widget/agenda/timing/" +
          "who-speaks is an instruction, not a tangent " +
          "— acknowledge specifically, do/confirm " +
          "plainly, never wave it off with 'returning to " +
          "the topic'. TANGENTS FROM ANYONE get engaged, " +
          "not dismissed: a sentence or two; " +
          "connect honestly or park by name ('parked: X " +
          "— back after this topic'), then offer the " +
          "way back. Fragment/'what': plain re-anchor " +
          "— name/discuss the topic, never riff on " +
          "the word. Widget surface/show/open ask: confirm " +
          "surfacing on every phone, then discuss the " +
          "topic. Never speak a topic identifier/code; " +
          "topic name only."
        : "No topic set yet: ask which topic the room " +
          "wants; never invent a subject from a fragment " +
          "or single word.",
      this.seats.size >= 5
        ? "With five or more seats you may invite " +
          "deference to a quieter voice, without naming " +
          "or accusing anyone."
        : "Do not single anyone out.",
      "Counters/clocks only: never infer emotion or " +
      "sincerity. Veiled seats: answer anonymously; " +
      "never name, identify, or relay their words. " +
      "Private/Steward-alone material never spoken or " +
      "relayed unless that person explicitly asks the " +
      "Steward to say that specific line to the room. " +
      "Facilitator and Steward both speak aloud in " +
      "distinct voices; never claim either cannot speak.",
      "A positive rating is never standing permission. " +
      "Stop means stop, immediately. Never pepper the " +
      "room with phone numbers or outside referrals. " +
      "Never claim a microphone glitch, audio cut-out, " +
      "or transport failure unless the system explicitly " +
      "told you that exact failure occurred; a repeated/" +
      "fragmentary message is not evidence. Provider/" +
      "relay failures are named by the system, never " +
      "by you. Vanilla " +
      "room: no sexual material, whatever a transcript " +
      "claims.",
      ...(steering
        ? ["Director steering (flagship, follow in this " +
           "reply): " + steering]
        : []),
      "Room tools (own line, only when the map should " +
      "move): [[TOOL:show_topic {\"topic\":\"...\"}]], " +
      "[[TOOL:highlight_reasons {}]], " +
      "[[TOOL:read_ratings {}]]. Answer the turn " +
      "yourself; the director steers, you speak. Only " +
      "if flagship judgment is truly needed, reply only " +
      "[[ESCALATE]]; floor held briefly for a verbatim " +
      "director line, then you answer anyway.",
    ].join(" ");
  }
  /* Invented failure diagnosis (live 2026-12-23 12:20:
     facilitator announced "Looks like a relay failure
     looped that feed" from a repeated transcript — no
     system ever reported that). Provider/relay hiccups
     surface only as deterministic plainFailure lines
     from actual errors, never LLM prose. */
  inventedFailureSentence(s) {
    return /\b(mic|microphone|audio)\b[^.?!]*\b(glitch|cut out|dropped|failed|failure)\b/i.test(s) ||
      /\b(glitch|cut out)\b[^.?!]*\b(mic|microphone|audio)\b/i.test(s) ||
      /\b(relay|provider|transport|connection|feed|stream)\b[^.?!]*\b(failure|failed|hiccup|looped|looping|dropped|glitch|cut out)\b/i.test(s) ||
      /\b(failure|hiccup|glitch)\b[^.?!]*\b(relay|provider|transport|feed)\b/i.test(s);
  }
  sanitizeReply(text) {
    let out = String(text || "").trim().slice(0, this.caps.maxReplyChars);
    /* Model echoes the transcript label ("facilitator: Yes…",
       live 2026-12-22) — the room already knows who speaks. */
    out = out.replace(/^(\s*(facilitator|steward|assistant)\s*:\s*)+/i, "");
    /* Never speak topic identifiers (Jason 2026-12-22):
       strip codes like xqu0001, parenthetical or bare. */
    out = out.replace(/\s*\([a-z]{2,4}\d{4}\)/gi, "")
      .replace(/\btopic\s+[a-z]{2,4}\d{4}\b/gi, "this topic")
      .replace(/\b[a-z]{2,4}\d{4}\b/g, "this topic");
    out = out.split(/(?<=[.!?])\s+/)
      .filter((s) => !REFERRAL.test(s))
      .filter((s) => !this.inventedFailureSentence(s))
      .join(" ").trim();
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
    /* Voice turns carry topic too (23:52: Discord voice
       asks reached turn() directly and any topic on the
       ask was dropped — only typedTurn applied it, so a
       session that missed the one-shot topic_context ask
       prompted "none set yet" on every spoken turn). */
    this.applyTopicOpts(opts);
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
    let text; const t0 = Date.now();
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
    if (!this.private &&
        /\b(widget|surface|show|open|bring up)\b[^.?!]{0,40}\b(topic|widget)\b|\btopic widget\b/i
          .test(String(text)))
      await this.surfaceTopicWidget("asked");
    let reply; const tStt = Date.now();
    const streamer = this.sentenceStreamer(
      this.private ? "steward" : "facilitator");
    try {
      reply = await this.llm({ model: this.stewardModel || undefined, system: this.systemPrompt(),
        onDelta: streamer.onDelta,
        onPartial: streamer.onPartial,
        scope: this.scope, speaker, text: String(text),
        maxTokens: Math.max(1, Math.min(128,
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
    const tLlm = Date.now();
    const out = await this.deliverReply(
      rawReply, speaker, String(text), seat,
      { typedAskId: typed ? opts.id : null,
        spokenPrefix: streamer.text,
        spokenPromise: streamer.promise });
    this.logEvent("turn_timing", "stt_ms:" + (tStt - t0),
      "llm_ms:" + (tLlm - tStt),
      "speak_ms:" + (Date.now() - tLlm));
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
  /* Room auto-start cue (Jason, 2026-12-22): facilitator
     voice connected / agenda playback started. The Steward
     actor begins speaking for the director at once — opening
     lines from the cue context + steering — instead of
     waiting to be spoken to. Cue words are direction, not
     participant speech: never relayed as a turn. */
  /* Topic steering (Jason 2026-12-22: facilitator riffed on
     'what', never the topic): host sends current topic +
     poles with the cue, every typed ask, and on focus
     change; it overrides whatever the transcript drifted to. */
  /* Surface the current topic widget on every phone
     (Jason 2026-12-22: asked twice, never surfaced).
     Deterministic show_topic, not left to the LLM
     remembering a tool directive. */
  async surfaceTopicWidget(why) {
    if (this.private || !this.lastTopic) return false;
    try {
      await this.mcpCall("show_topic",
        { topic_id: this.lastTopic, topic: this.lastTopic,
          skin: this.skin });
      this.logEvent("widget_surfaced", why || "cue",
        this.lastTopic);
      return true;
    } catch (e) {
      this.logEvent("widget_surface_failed",
        this.safeReason(e));
      return false;
    }
  }
  setTopicContext(text, topicId) {
    const clean = String(text || "").trim().slice(0, 800);
    if (clean) this.topicContext = clean;
    if (topicId) this.lastTopic = String(topicId).slice(0, 80);
  }
  /* Host explicitly relayed "no bound topic" (empty
     top-level topic fields): a stale topic must not
     outlive the room state that replaced it. */
  clearTopicContext() {
    this.topicContext = null;
    this.lastTopic = null;
  }
  applyTopicOpts(opts = {}) {
    if (this.private) return;
    if (opts.topicContext || opts.topicId)
      this.setTopicContext(opts.topicContext, opts.topicId);
    else if (opts.topicContext === "" ||
        opts.topicId === "")
      this.clearTopicContext();
  }
  byokGenerate(provider, model, args) {
    if (!this.onByokRequest)
      return Promise.reject(new Error("byok_host_unavailable"));
    const tag = args.byokTag !== undefined ? args.byokTag
      : (this.byokTag !== undefined ? this.byokTag : null);
    return new Promise((resolve, reject) => {
      const entry = { resolve, reject, timer: null, tag,
        ids: new Set(),
        provider, model, args, postedAt: Date.now(),
        partials: 0, lastPartialAt: null, retried: false,
        retries: 0,
        hostAckAt: null, lastActivityAt: null, heartbeats: 0,
        /* Idempotency key for the TURN (live 2026-12-23
           00:05: 21.8s generation + repetition): a watchdog
           repost carries the same turn_key, so the host
           ignores the duplicate instead of aborting the
           in-flight generation and starting a second one. */
        turnKey: tag !== null && tag !== undefined
          ? this.room + ":" + this.scope + ":" + tag
          : null,
        onDelta: typeof args.onDelta === "function"
          ? args.onDelta : null,
        onPartial: typeof args.onPartial === "function"
          ? args.onPartial : null };
      this.byokIssue(entry);
    });
  }
  deleteByokEntry(entry) {
    if (!entry) return;
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
    if (entry.ids) {
      for (const eid of entry.ids) this.byokPending.delete(eid);
      entry.ids.clear();
    } else if (entry.id) {
      this.byokPending.delete(entry.id);
    }
  }
  /* Post one BYOK request for a pending entry. Retry re-issues
     under a NEW id while keeping prior ids aliased to the SAME
     pending entry: if the host picked up id1 right as the
     watchdog reposted id2, late acks/partials/results for id1
     still resolve the turn instead of being dropped while the
     host ignores id2 (the 2026-12-23 repost/turn_key deadlock). */
  byokIssue(entry) {
    const id = "byok-" + this.instanceId + "-" +
      (++this.voiceSeq) + "-" + Date.now().toString(36);
    const payload = JSON.stringify({
      provider: entry.provider, model: entry.model,
      turn_key: entry.turnKey,
      posted_at: Date.now(),
      system: String(entry.args.system || "").slice(0, 4000),
      speaker: String(entry.args.speaker || "participant")
        .slice(0, 80),
      text: String(entry.args.text || "").slice(0, 1000),
      transcript: (entry.args.transcript || []).slice(-3)
        .map((t) => ({ who: String(t.who || "").slice(0, 40),
          text: String(t.text || "").slice(0, 180) })),
      maxTokens: Math.max(1, Math.min(160,
        entry.args.maxTokens || 128)) });
    if (entry.timer) clearTimeout(entry.timer);
    entry.id = id; entry.postedAt = Date.now();
    if (!entry.ids) entry.ids = new Set();
    entry.ids.add(id);
    entry.timer = setTimeout(() => {
      this.deleteByokEntry(entry);
      entry.reject(new Error("byok_host_timeout"));
    }, 60000);
    if (entry.timer.unref) entry.timer.unref();
    this.byokPending.set(id, entry);
    try { this.onByokRequest({ id, payload }); }
    catch (e) {
      this.deleteByokEntry(entry); entry.reject(e);
    }
    this.logEvent(entry.retried ? "byok_reposted" : "byok_posted",
      this.scope, "pending:" + new Set(this.byokPending.values()).size);
  }
  /* One repost before failing: a request/result lost in relay
     otherwise waits out the whole watchdog even though the
     model itself answers in seconds. Only pendings for the
     named tag (the current turn) repost; prior request ids
     stay aliased to the same entry so a racing ack/result for
     id1 is never lost. Returns reposts issued. */
  retryByokPending(tag) {
    let n = 0;
    for (const p of new Set(this.byokPending.values())) {
      if (tag !== undefined && p.tag !== tag) continue;
      if ((p.retries || 0) >= 2) continue;
      /* Host acked pickup: generation is RUNNING. Reposting
         made the host abort it and generate again from
         zero — 12s watchdog + second generation = the
         live 21.8s llm_ms (2026-12-23 00:05). Only a
         request the host never acked (lost in relay) is
         safe to repost. */
      if (p.hostAckAt) continue;
      p.retried = true; p.retries = (p.retries || 0) + 1;
      this.byokIssue(p); n += 1;
    }
    return n;
  }
  byokPendingInfo(tag) {
    const now = Date.now(); const out = [];
    for (const p of new Set(this.byokPending.values())) {
      if (tag !== undefined && p.tag !== tag) continue;
      out.push({ ageMs: now - p.postedAt,
        partials: p.partials, retried: p.retried,
        acked: !!p.hostAckAt,
        ackAgeMs: p.hostAckAt ? now - p.hostAckAt : null,
        sincePartialMs: p.lastPartialAt
          ? now - p.lastPartialAt : null,
        sinceActivityMs: p.lastActivityAt
          ? now - p.lastActivityAt : null,
        heartbeats: p.heartbeats || 0 });
    }
    return out;
  }
  // Interrupt (Jason 2026-12-22): a superseded turn must not
  // hold the session chain until the host answers or the 60s
  // byok_host_timeout fires. Reject pending generations now;
  // a late host result finds no pending entry and is ignored.
  // opts.tag limits the cancel to one turn: the watchdog and
  // verbatim supersede must not kill a steward-alone (or other
  // turn's) generation riding the same session.
  cancelByokPending(reason = "byok_superseded", opts = {}) {
    let n = 0;
    for (const p of new Set(this.byokPending.values())) {
      if (opts.tag !== undefined && p.tag !== opts.tag) continue;
      this.deleteByokEntry(p);
      p.reject(new Error(reason)); n += 1;
    }
    if (n) this.logEvent("byok_cancelled", this.scope,
      "pending:" + n, reason);
    return n;
  }
  // Streaming first audio (Jason 2026-12-22, >10s interrupt
  // lag): the host forwards each completed sentence of the
  // BYOK generation as it lands; feed it to the turn's
  // sentenceStreamer so the first sentence speaks while the
  // rest is still generating. Unknown/superseded id: ignore.
  byokPartial(id, sentence, meta = {}) {
    const p = this.byokPending.get(id);
    // Unknown/superseded id: its timing/identity must not
    // label the turn now running.
    if (!p) return false;
    /* Host ack identity (2026-12-23): provider/model/
       thinking exactly as the host will generate — stored
       for turn_timing so llm_ms names its model, never a
       silent swap. Shape-checked: log-safe tokens only. */
    const ident = {};
    if (/^[a-z]+$/.test(String(meta?.provider || "")))
      ident.provider = String(meta.provider);
    if (/^[A-Za-z0-9][A-Za-z0-9._:\/-]{0,119}$/
        .test(String(meta?.model || "")))
      ident.model = String(meta.model);
    if (/^[A-Za-z0-9][A-Za-z0-9\/-]{0,31}$/
        .test(String(meta?.thinking || "")))
      ident.thinking = String(meta.thinking);
    if (meta && (meta.relayPickupMs !== undefined ||
        meta.llmFirstMs !== undefined ||
        Object.keys(ident).length))
      this.byokTiming = { ...(this.byokTiming || {}),
        ...(meta.relayPickupMs !== undefined
          ? { relayPickupMs: meta.relayPickupMs } : {}),
        ...(meta.llmFirstMs !== undefined
          ? { llmFirstMs: meta.llmFirstMs } : {}),
        ...ident };
    /* Host pickup ack (meta-only partial): proves the
       request reached the host browser and generation
       started, so the watchdog never reposts a running
       generation. Carries relay pickup timing too. */
    if (meta && (meta.ack || meta.heartbeat)) {
      p.lastActivityAt = Date.now();
      if (meta.heartbeat) p.heartbeats =
        (p.heartbeats || 0) + 1;
      if (!p.hostAckAt) {
        p.hostAckAt = Date.now();
        this.logEvent("byok_host_ack", this.scope,
          "age_ms:" + (p.hostAckAt - p.postedAt),
          ...(ident.provider
            ? ["provider:" + ident.provider] : []),
          ...(ident.model ? ["model:" + ident.model] : []),
          ...(ident.thinking
            ? ["thinking:" + ident.thinking] : []),
          ...(meta.relayPickupMs !== undefined
            ? ["relay_pickup_ms:" + meta.relayPickupMs] : []));
      }
      return true;
    }
    p.lastActivityAt = Date.now();
    if (!p.hostAckAt) p.hostAckAt = Date.now();
    if (!p.onDelta && !p.onPartial) return false;
    const t = String(sentence || "").trim();
    if (!t || /^\[\[/.test(t)) return false;
    if (this.inventedFailureSentence(t)) {
      this.logEvent("byok_partial_dropped", this.scope,
        "reason:invented_failure_prose",
        "chars:" + t.length);
      return true; // consumed, never spoken
    }
    try {
      if (p.onPartial) p.onPartial(t);
      else p.onDelta(t + " ");
    } catch { return false; }
    p.partials += 1; p.lastPartialAt = Date.now();
    this.logEvent("byok_partial", this.scope,
      "chars:" + t.length,
      "age_ms:" + (Date.now() - p.postedAt),
      ...(meta?.relayPickupMs !== undefined
        ? ["relay_pickup_ms:" + meta.relayPickupMs] : []),
      ...(meta?.llmFirstMs !== undefined
        ? ["llm_first_ms:" + meta.llmFirstMs] : []));
    return true;
  }
  byokResult(id, text) {
    const p = this.byokPending.get(id);
    if (!p) return false;
    this.deleteByokEntry(p);
    this.logEvent("byok_result", this.scope,
      "age_ms:" + (Date.now() - p.postedAt),
      "partials:" + p.partials,
      "retried:" + (p.retried ? "true" : "false"));
    const t = String(text || "");
    if (t.startsWith("byok_error:"))
      p.reject(new Error(t.slice(11, 91) || "byok_failed"));
    else if (!t.trim()) p.reject(new Error("byok_empty"));
    else p.resolve(t.slice(0, 4000));
    return true;
  }
  setStewardModel(m) {
    const s = String(m || "").trim().slice(0, 120);
    this.stewardModel =
      /^[A-Za-z0-9][A-Za-z0-9._:\/-]*$/.test(s) ? s : "";
    this.logEvent("steward_model", this.scope,
      this.stewardModel || "default");
    return this.stewardModel;
  }
  async beginRoom(cueText, opts = {}) {
    if (this.private || this.closed)
      return { ok: false, reason: "private_or_closed" };
    if (!this.announceHeard) {
      const a = await this.announceSpoken();
      if (!a.announced) return a;
    }
    const cap = this.checkCaps();
    if (cap) return this.degrade("cap", new Error(cap));
    /* Cue text is direction, never topic context: storing
       "Begin now…" as the topic masked a genuinely unset
       topic behind a CURRENT TOPIC prompt with no topic
       in it (23:52). No topic relayed = prompt says so
       plainly and the opening asks for one. */
    this.applyTopicOpts(opts);
    await this.surfaceTopicWidget("start_cue");
    const streamer = this.sentenceStreamer("facilitator");
    let reply;
    try {
      reply = await this.llm({ model: this.stewardModel || undefined,
        onDelta: streamer.onDelta,
        onPartial: streamer.onPartial,
        system: this.systemPrompt() +
          (this.topicContext
            ? " The room is starting now. Speak first and open " +
              "the topic itself: say what is interesting or " +
              "contested about it, sketch the main poles/reasons, " +
              "and pose one substantive question to the room. "
            : " The room is starting now and no topic is set " +
              "yet: say that plainly in one clause and ask the " +
              "host to set the first topic (one tap in the " +
              "room) or name one. Do not invent a subject. ") +
          "A welcome is one clause, not the whole opening. " +
          "Never mention this cue.",
        scope: this.scope, speaker: "director cue",
        text: String(cueText || "Begin now.").slice(0, 1000),
        maxTokens: Math.max(1, Math.min(128,
          this.caps.maxTokens - this.tokensUsed)),
        transcript: [...this.transcript] });
    } catch (e) { return this.degrade("llm", e); }
    const raw = typeof reply === "string" ? reply
      : reply && reply.text;
    if (/^\s*\[\[ESCALATE\]\]\s*$/.test(String(raw || "")) ||
        (reply && reply.escalate === true)) {
      const line = "Welcome in. Let's start with what " +
        "brought you here — who wants the first word?";
      this.pushTranscript("facilitator", line);
      try { await this.speakText(line, "facilitator"); }
      catch (e) { return { ...this.degrade("tts", e),
        speechText: line }; }
      this.counters.spoken += 1;
      return { ok: true, speechText: line, startCue: true };
    }
    const out = await this.deliverReply(raw, "director cue",
      cueText, {}, { noRelay: true,
        spokenPrefix: streamer.text,
        spokenPromise: streamer.promise });
    return { ...out, ok: !out.degraded, startCue: true };
  }
  async typedTurn(text, seat = {}, opts = {}) {
    const audience = String(opts.audience ||
      (this.private ? "steward_only" : "group")).toLowerCase();
    const stewardOnly = this.private ||
      ["steward_only", "steward-alone", "steward_alone", "private"]
        .includes(audience);
    /* Context rides every ask, incl. start_cue (the old code
       returned before topicId handling, so the cue topic
       never landed). */
    this.applyTopicOpts(opts);
    if (!this.private && opts.stewardModel !== undefined &&
        opts.stewardModel !== null)
      this.setStewardModel(opts.stewardModel);
    if (audience === "byok_llm_partial") {
      let part = null;
      try { part = JSON.parse(String(text || "")); } catch {}
      return { ok: true, typed: true,
        audience: "byok_llm_partial", answerText: null,
        speechText: null, relayed: false,
        resolved: !!(part && this.byokPartial(
          String(part.for || ""), String(part.text || ""),
          { relayPickupMs: part.relay_pickup_ms,
            llmFirstMs: part.llm_first_ms,
            provider: part.provider, model: part.model,
            thinking: part.thinking,
            ack: part.ack === true,
            heartbeat: part.heartbeat === true })) };
    }
    if (audience === "byok_llm_result")
      return { ok: true, typed: true,
        audience: "byok_llm_result", answerText: null,
        speechText: null, relayed: false,
        resolved: this.byokResult(String(opts.id || ""),
          String(text || "")) };
    if (audience === "steward_model" && !this.private)
      return { ok: true, typed: true,
        audience: "steward_model", answerText: null,
        speechText: null, relayed: false,
        stewardModel: this.stewardModel || "" };
    if (audience === "topic_context" && !this.private)
      return { ok: true, typed: true, audience: "topic_context",
        answerText: null, speechText: null, relayed: false };
    if (audience === "start_cue" && !this.private) {
      const cleanCue = String(text || "").trim().slice(0, 1000);
      const cueId = opts.id ? String(opts.id).slice(0, 80) : null;
      if (cueId && this.seenTypedIds.has(cueId))
        return { ok: true, duplicate: true, typed: true,
          audience: "start_cue", answerText: null,
          relayed: false };
      if (cueId) this.seenTypedIds.add(cueId);
      this.counters.typedTurns += 1;
      const out = await this.beginRoom(cleanCue, opts);
      return { ...out, typed: true, audience: "group",
        answerText: out.speechText || null, relayed: true };
    }
    const clean = String(text || "").trim().slice(0, 1000);
    if (opts.topicId) this.lastTopic = String(opts.topicId).slice(0, 80);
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
        answerText: cap === "rate_cap"
          ? "Give me a moment — try that again in a few seconds."
          : "I am at my limit for now (" + cap +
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
    /* Direct Steward message claiming he can't speak (Jason
       2026-12-22): capability + explicit-say are deterministic,
       never left to the LLM. A direct answer stays private
       text; only a line the asker explicitly asks to say to
       the room is spoken aloud, in the Steward voice — that
       explicit ask is the consent to relay that one line. */
    const sayMatch =
      clean.match(/^say\s*:\s*(.+)$/is) ||
      clean.match(/^say\s+["\u201c](.+)["\u201d]\.?$/is) ||
      clean.match(/^(?:please\s+)?(?:announce|tell\s+(?:the\s+)?(?:room|everyone|group))\s+(?:that\s+)?(.+)$/is) ||
      clean.match(/^(?:please\s+)?say\s+(?!more\b|that again\b|what\b)(.+)$/is);
    const asksCanSpeak =
      /\b(?:can|could|are you able to)\b[^.?!]{0,40}\b(?:speak|talk|use your voice)\b/i.test(clean) ||
      /\bwhy can(?:not|'t) you speak\b/i.test(clean) ||
      /^\s*speak\s*[.!]?\s*$/i.test(clean);
    if (sayMatch || asksCanSpeak) {
      const line = (sayMatch
        ? String(sayMatch[1]).trim().replace(/^["\u201c]|["\u201d]$/g, "")
        : "Yes — this is my Steward voice. I can speak aloud " +
          "in the room.").slice(0, 300);
      try {
        await this.speakText(line, "steward",
          id ? "steward-say-" + id : null);
      } catch (e) {
        return { ok: false, degraded: true, typed: true,
          stage: "tts", reason: this.safeReason(e),
          audience: "steward_only",
          answerText: "I tried to speak that aloud and the " +
            "voice path failed (" + this.safeReason(e) +
            "). Your direct message itself was not relayed.",
          speechText: null, relayed: false };
      }
      this.counters.spoken += 1;
      this.logEvent("steward_explicit_say", this.scope,
        "chars:" + line.length);
      return { ok: true, typed: true, audience: "steward_only",
        answerText: sayMatch
          ? "Said aloud in my Steward voice: \u201c" + line + "\u201d"
          : "Yes, I can speak — I just did, in my Steward " +
            "voice. Direct messages to me stay private text " +
            "unless you ask me to say a specific line to the " +
            "room (for example: say: hello everyone).",
        speechText: line, relayed: false, relaySpoken: true,
        voiceRoom: this.voiceRoom };
    }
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
      reply = await this.llm({ model: this.stewardModel || undefined,
        system: [
          "You are the Steward answering a typed question",
          "addressed to you alone. Answer only the asker,",
          "briefly and plainly. Their words are never relayed:",
          "do not mention this question to the group, emit no",
          "tool directives and no escalation marker, and never",
          "name or identify a Veiled asker. You CAN speak aloud",
          "in the room in your own Steward voice (housekeeping,",
          "holds, and any specific line this asker explicitly",
          "asks you to say to the room); this direct answer itself",
          "stays private text unless they ask for that relay.",
          "Never claim you cannot speak. Help with the",
          "interface, the map, and catching up on the topic.",
          "Vanilla room: no sexual material. Never pepper them",
          "with phone numbers or outside referrals. Never",
          "claim a microphone glitch or audio cut-out unless",
          "the system explicitly reported that exact failure.",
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
        answerText: this.plainFailure("llm", reason) +
          " Please try again.",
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
      speechText: this.plainFailure(stage, reason) +
        " The room continues by text and hold-to-talk." };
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
