"use strict";
/* Real LiveKit participant adapter (@livekit/rtc-node). Joins exactly
   one voice room as agent-<scope> with a capability-minted JWT
   (grants verified microphone-only in worker.js before connect;
   this worker never holds the LiveKit API secret), subscribes to
   seat audio only under each seat's explicit consent record,
   chunks speech by energy/silence, hands wav utterances to the
   session, honors every turn result (degrade lines spoken or sent
   as room text), and publishes facilitator speech back. Room name
   and local identity are verified fail-closed after connect, and
   the consent announce must be spoken before any transcription.
   The SDK is loaded lazily so core tests and nonvoice degrade
   never require it.

   Utterance flush (2026-12-21 live bug): hold-to-talk release
   re-mutes the mic, and a muted/unsubscribed track simply stops
   delivering frames — the old chunker only flushed after 700ms of
   quiet *frames*, so the buffered utterance sat unanswered
   forever. Flush now also fires on track mute (hold release),
   track unsubscribe, participant disconnect, stream end/error,
   adapter disconnect, and a frame-gap timer for when frames stop
   with no event at all. Every drop logs its reason with frame
   count and peak so silence is diagnosable from worker logs.
   Veiled seats are heard anonymously (UI: "Facilitator hearing
   group voice; Veiled anonymous"): Veil changes attribution,
   never consent, and a Veiled seat's name never enters the seat
   record handed to the session. */
const SAMPLE_RATE = 16000;
function pcmToWav(pcm, sampleRate = SAMPLE_RATE, channels = 1) {
  const buf = Buffer.alloc(44 + pcm.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + pcm.length * 2, 4);
  buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(pcm.length * 2, 40);
  pcm.forEach((s, i) => buf.writeInt16LE(
    Math.max(-32768, Math.min(32767, s | 0)), 44 + i * 2));
  return buf;
}
function wavToPcm(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44 ||
      buf.toString("ascii", 0, 4) !== "RIFF")
    return { pcm: new Int16Array(buf.buffer, buf.byteOffset,
      Math.floor(buf.length / 2)), sampleRate: SAMPLE_RATE };
  let off = 12, sampleRate = SAMPLE_RATE, data = null;
  let channels = 1, bits = 16, format = 1;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") {
      format = buf.readUInt16LE(off + 8);
      channels = Math.max(1, buf.readUInt16LE(off + 10));
      sampleRate = buf.readUInt32LE(off + 12);
      bits = buf.readUInt16LE(off + 22);
    }
    if (id === "data") { data = buf.subarray(off + 8, off + 8 + size); break; }
    off += 8 + size + (size % 2);
  }
  if (!data) throw new Error("tts_wav_no_data");
  /* Downmix to mono Int16 whatever arrived: stereo read as
     mono doubles speed/pitch; 8-bit/float read as Int16 is
     pure farting noise. Handle 8/16/24/32-bit PCM + float32. */
  const bytes = Math.max(1, Math.floor(bits / 8));
  const frames = Math.floor(data.length / (bytes * channels));
  const pcm = new Int16Array(frames);
  const sample = (o) => {
    if (format === 3 && bits === 32)
      return Math.max(-32768, Math.min(32767,
        Math.round(data.readFloatLE(o) * 32767)));
    if (bits === 8) return (data[o] - 128) << 8;
    if (bits === 24) return data.readIntLE(o, 3) >> 8;
    if (bits === 32) return data.readInt32LE(o) >> 16;
    return data.readInt16LE(o);
  };
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++)
      sum += sample((i * channels + c) * bytes);
    pcm[i] = Math.round(sum / channels);
  }
  return { pcm, sampleRate };
}
/* Linear-interpolation resample, mono Int16. Downsampling
   averages the input span each output sample covers (cheap
   anti-alias); upsampling interpolates between neighbors. */
function resamplePcm(pcm, fromRate, toRate) {
  if (!pcm.length || fromRate === toRate) return pcm;
  const ratio = fromRate / toRate;
  const n = Math.max(1, Math.floor(pcm.length / ratio));
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const start = i * ratio, end = Math.min(pcm.length,
      start + Math.max(1, ratio));
    let sum = 0, count = 0;
    for (let j = Math.floor(start); j < end; j++) {
      sum += pcm[j]; count++;
    }
    out[i] = count ? Math.round(sum / count) : 0;
  }
  return out;
}
/* Energy VAD chunker: utterance ends after silenceMs of quiet, at
   maxMs, or on an explicit flush(reason) — mute / hold release /
   unsubscribe / stream end / frame gap. Pure and unit-tested;
   stats() reports frames/peak/bufferedMs for drop logging. */
class UtteranceChunker {
  constructor({ threshold = 500, silenceMs = 300, maxMs = 20000,
    sampleRate = SAMPLE_RATE } = {}) {
    Object.assign(this, { threshold, silenceMs, maxMs, sampleRate });
    this.buf = []; this.quiet = 0; this.speaking = false;
    this.frames = 0; this.peak = 0; this.lastFlush = null;
  }
  stats() {
    return { frames: this.frames, peak: this.peak,
      bufferedMs: Math.round(
        this.buf.length / this.sampleRate * 1000),
      speaking: this.speaking, threshold: this.threshold };
  }
  push(frame) { /* Int16Array -> wav Buffer | null */
    let peak = 0;
    for (const s of frame) peak = Math.max(peak, Math.abs(s));
    this.frames += 1; this.peak = Math.max(this.peak, peak);
    const ms = frame.length / this.sampleRate * 1000;
    if (peak >= this.threshold) { this.speaking = true; this.quiet = 0; }
    else if (this.speaking) this.quiet += ms;
    if (this.speaking) this.buf.push(...frame);
    const totalMs = this.buf.length / this.sampleRate * 1000;
    if (this.speaking && this.quiet >= this.silenceMs)
      return this.flush("silence");
    if (this.speaking && totalMs >= this.maxMs)
      return this.flush("max_duration");
    return null;
  }
  flush(reason = "manual") {
    const stats = this.stats();
    this.lastFlush = { reason, ...stats };
    if (!this.buf.length) { this.reset(); return null; }
    const wav = pcmToWav(Int16Array.from(this.buf), this.sampleRate);
    this.reset();
    return wav;
  }
  /* Consent revoked mid-utterance: buffered audio is destroyed,
     never transcribed; stats come back for the drop log. */
  discard(reason = "discarded") {
    const stats = this.stats();
    this.lastFlush = { reason, ...stats };
    this.reset();
    return stats;
  }
  reset() {
    this.buf = []; this.quiet = 0; this.speaking = false;
    this.frames = 0; this.peak = 0;
  }
}
class LiveKitAdapter {
  /* seatMeta: function(id)->meta, or a plain map id->meta as carried
     in an assignment JSON ({seats:{...}}). Meta is the only consent
     source besides an explicit consent flag in participant metadata;
     absent meta means no consent, never an assumed grant. */
  constructor({ url, token, session, seatMeta = null,
    log = () => {}, sdkFactory = null, chunkerOpts = null,
    frameGapMs = 400 }) {
    Object.assign(this, { url, token, session, seatMeta, log,
      sdkFactory, chunkerOpts, frameGapMs });
    this.room = null; this.source = null; this.sdk = null;
    this.refusedSeats = new Set();
    /* Live per-seat audio consumers, so mute/unsubscribe/
       disconnect events can flush the right chunker. */
    this.consumers = new Map();
  }
  metaFor(id) {
    const m = typeof this.seatMeta === "function"
      ? this.seatMeta(id)
      : (this.seatMeta && this.seatMeta[id]);
    return m && typeof m === "object" ? m : {};
  }
  /* Build the seat record for a participant, or null to refuse.
     Identity must be a seat identity from voice-token.php
     (seat-<id>); agent identities and missing ids fail closed.
     The LiveKit display name is never used as a speaker name:
     naming needs the exact-scope sharing record in meta. A Veiled
     seat keeps its consent (heard anonymously) but its name and
     name-sharing scopes are stripped here, so identity cannot
     reach the transcript or the reply context. */
  seatFor(participant) {
    const id = participant && participant.identity;
    if (!id || !/^seat-/.test(String(id))) return null;
    const meta = this.metaFor(id);
    let metadataConsent = false, metadataVeiled = false;
    if (participant.metadata) {
      try {
        const md = JSON.parse(participant.metadata);
        metadataConsent = md && md.consent === true &&
          (md.scope === undefined || md.scope === this.session.scope) &&
          (md.voiceRoom === undefined ||
            md.voiceRoom === this.session.voiceRoom);
        metadataVeiled = !!(md && md.veiled === true);
      } catch { metadataConsent = false; }
    }
    const veiled = meta.veiled === true || metadataVeiled;
    const seat = { id, voiceRoom: this.session.voiceRoom, ...meta,
      veiled,
      consentGranted: meta.consentGranted === true || metadataConsent };
    if (veiled) {
      delete seat.name;
      delete seat.nameSharedScopes;
      delete seat.sharedScopes;
      delete seat.nameSharedScope;
    }
    return seat;
  }
  /* One-word consent verdict for logs; never carries a name. */
  consentVerdict(seat) {
    if (!seat) return "bad_identity";
    if (this.session.closed) return "session_closed";
    if (this.refusedSeats.has(seat.id)) return "refused_seat";
    if (seat.optedOut || this.session.optedOut.has(seat.id))
      return "opted_out";
    if (seat.consentGranted !== true) return "no_consent";
    return seat.veiled ? "ok_veiled_anonymous" : "ok";
  }
  logVerdict(seat, verdict) {
    this.log("consent_verdict", seat ? seat.id : "unknown", verdict,
      "veiled:" + !!(seat && seat.veiled),
      "consent:" + !!(seat && seat.consentGranted === true));
  }
  admit(participant, { announce = true } = {}) {
    const seat = this.seatFor(participant);
    if (!seat) { this.log("seat_refused", "bad_identity"); return null; }
    const joined = this.session.joinSeat(seat);
    if (!joined.ok) {
      this.refusedSeats.add(seat.id);
      this.log("seat_refused", seat.id, joined.reason);
      return null;
    }
    this.refusedSeats.delete(seat.id);
    this.logVerdict(seat, this.consentVerdict(seat));
    if (announce && this.session.announceHeard) {
      /* Late joiner has not heard the announce: re-announce before
         their audio can be transcribed; failure blocks STT. */
      this.session.noteSeatJoined();
      this.session.announceSpoken().then((a) => {
        if (!a.announced) this.log("announce_failed", a.stage || "",
          a.reason || "");
      }).catch((e) => this.log("announce_failed",
        String(e.message || e)));
    }
    return seat;
  }
  async connect() {
    let sdk;
    try {
      sdk = this.sdkFactory ? await this.sdkFactory()
        : await import("@livekit/rtc-node");
    } catch { throw new Error("livekit_sdk_not_installed"); }
    this.sdk = sdk;
    const room = new sdk.Room();
    this.room = room;
    const ev = sdk.RoomEvent || {};
    room.on(ev.TrackSubscribed, (track, _pub, participant) => {
      if (track.kind !== sdk.TrackKind.KIND_AUDIO) return;
      if (participant.identity === this.session.identity) return;
      this.consume(track, participant).catch((e) =>
        this.log("consume_error", String(e.message || e)));
    });
    /* Hold release re-mutes: flush the buffered utterance instead
       of waiting for quiet frames that will never arrive. */
    if (ev.TrackMuted)
      room.on(ev.TrackMuted, (_pub, participant) => {
        const id = participant && participant.identity;
        this.log("track_muted", id || "unknown");
        this.flushSeat(id, "track_muted_hold_release")
          .catch((e) => this.log("flush_error",
            String(e.message || e)));
      });
    if (ev.TrackUnsubscribed)
      room.on(ev.TrackUnsubscribed, (_track, _pub, participant) => {
        const id = participant && participant.identity;
        this.log("track_unsubscribed", id || "unknown");
        this.flushSeat(id, "track_unsubscribed")
          .catch((e) => this.log("flush_error",
            String(e.message || e)));
      });
    room.on(ev.ParticipantConnected, (p) => this.admit(p));
    room.on(ev.ParticipantDisconnected, (p) => {
      /* Flush first: speech already spoken to the group still
         gets its answer; then the seat leaves. */
      this.flushSeat(p.identity, "participant_disconnected")
        .catch((e) => this.log("flush_error",
          String(e.message || e)))
        .finally(() => {
          this.refusedSeats.delete(p.identity);
          this.session.leaveSeat(p.identity);
        });
    });
    if (ev.Disconnected)
      room.on(ev.Disconnected, () => {
        this.flushAll("room_disconnected")
          .catch((e) => this.log("flush_error",
            String(e.message || e)))
          .finally(() => this.session.close());
      });
    await room.connect(this.url, this.token, { autoSubscribe: true });
    /* Fail closed: an unnamed/mismatched room or identity is
       refused, never assumed to be ours. */
    const localId = room.localParticipant &&
      room.localParticipant.identity;
    if (!room.name || room.name !== this.session.voiceRoom ||
        localId !== this.session.identity) {
      await room.disconnect();
      throw new Error("wrong_voice_room");
    }
    const existing = room.remoteParticipants
      ? [...room.remoteParticipants.values()] : [];
    for (const p of existing) this.admit(p, { announce: false });
    this.source = new sdk.AudioSource(SAMPLE_RATE, 1);
    const track = sdk.LocalAudioTrack.createAudioTrack(
      "facilitator", this.source);
    const opts = new sdk.TrackPublishOptions();
    opts.source = sdk.TrackSource.SOURCE_MICROPHONE;
    /* TTS track, not a mic: DTX silence suppression chops
       synthesized speech into buzzy fragments on receivers. */
    opts.dtx = false;
    await room.localParticipant.publishTrack(track, opts);
    this.session.speak = (audio) => this.publish(audio);
    this.session.speakQueued = (audio) => {
      this.publish(audio).catch((e) =>
        this.log("publish_error", String(e.message || e))); };
    const announced = await this.session.announceSpoken();
    if (!announced.announced) {
      await room.disconnect();
      throw new Error("announce_failed_" + (announced.stage || "unknown"));
    }
    return { voiceRoom: this.session.voiceRoom,
      identity: this.session.identity, announced: true };
  }
  /* Honor a turn result: degraded / opt-out / pause lines are
     spoken, and if speech itself is down the text goes to the room
     by MCP speak_to_room. Nothing is silently discarded; every
     drop and degrade logs its stage and reason. */
  async handleResult(result) {
    if (!result) {
      this.log("turn_dropped", "empty_result");
      return { honored: false, reason: "empty" };
    }
    if (result.dropped) {
      this.log("turn_dropped", result.reason || "unknown");
      return { honored: true, via: "drop" };
    }
    if (result.speech || !result.speechText) {
      if (result.paused)
        this.log("turn_dropped", "paused");
      return { honored: true, via: result.speech ? "speech" : "none" };
    }
    const tag = result.degraded ? "turn_degraded" : "turn_notice";
    this.log(tag, result.stage || result.reason || "",
      result.reason || "");
    try {
      await this.session.speakText(result.speechText);
      return { honored: true, via: "speech" };
    } catch (e) {
      this.log("degrade_unspoken", String(e.message || e));
    }
    try {
      await this.session.mcpCall("speak_to_room",
        { text: result.speechText });
      return { honored: true, via: "text" };
    } catch (e) {
      this.log("degrade_undelivered", String(e.message || e));
      return { honored: false, via: "none" };
    }
  }
  /* Deliver one flushed utterance to the session, serialized per
     seat so a mute-flush and the consume loop cannot overlap
     replies. Consent is re-checked at delivery time. */
  deliver(consumer, wav, reason, stats) {
    consumer.queue = consumer.queue.then(async () => {
      const seat = this.seatFor(consumer.participant);
      const verdict = this.consentVerdict(seat);
      if (!seat || !verdict.startsWith("ok")) {
        this.log("turn_dropped", verdict, "flush:" + reason,
          "frames:" + stats.frames, "peak:" + stats.peak,
          "bufferedMs:" + stats.bufferedMs);
        return;
      }
      if (!this.session.seats.has(seat.id) &&
          !this.admit(consumer.participant)) {
        this.log("turn_dropped", "refused_seat", "flush:" + reason,
          "frames:" + stats.frames, "peak:" + stats.peak);
        return;
      }
      this.log("chunk_flush", seat.id, reason,
        "frames:" + stats.frames, "peak:" + stats.peak,
        "bufferedMs:" + stats.bufferedMs,
        "veiled:" + !!seat.veiled);
      try {
        const result = await this.session.turn(wav, seat);
        if (result && (result.speech || result.speechText) &&
            !result.dropped)
          this.log("turn_answered", seat.id,
            result.degraded ? "degraded" : "spoken");
        await this.handleResult(result);
      } catch (e) {
        const why = String(e.message || e);
        this.log("turn_error", seat.id, why, "flush:" + reason);
        /* Isolation refusals stay log-only (never speak into a
           wrong room); anything else degrades visibly. */
        if (!/wrong_voice_room|skin|private_scope/.test(why))
          await this.handleResult({ degraded: true, stage: "turn",
            reason: why,
            speechText: "Voice facilitation failed (" +
              why + "); the room continues by text. " +
              "This is not evidence of a microphone problem." })
            .catch(() => null);
      }
    }).catch((e) => this.log("deliver_error",
      String(e.message || e)));
    return consumer.queue;
  }
  /* Flush one seat's buffered utterance (mute, unsubscribe,
     disconnect, stream end, frame gap). No buffered speech still
     logs why: frames seen, peak vs VAD threshold. */
  flushConsumer(consumer, reason) {
    if (!consumer) return Promise.resolve();
    if (consumer.timer) {
      clearTimeout(consumer.timer);
      consumer.timer = null;
    }
    const stats = consumer.chunker.stats();
    const wav = consumer.chunker.flush(reason);
    if (wav) return this.deliver(consumer, wav, reason, stats);
    if (stats.frames > 0)
      this.log("turn_dropped", "vad_no_speech", "flush:" + reason,
        consumer.id, "frames:" + stats.frames,
        "peak:" + stats.peak, "threshold:" + stats.threshold);
    return consumer.queue;
  }
  flushSeat(id, reason) {
    return this.flushConsumer(this.consumers.get(id), reason);
  }
  async flushAll(reason) {
    await Promise.all([...this.consumers.values()]
      .map((c) => this.flushConsumer(c, reason)));
  }
  armFrameGapTimer(consumer) {
    if (consumer.timer) clearTimeout(consumer.timer);
    consumer.timer = null;
    if (!consumer.chunker.speaking || !(this.frameGapMs > 0))
      return;
    /* Frames stopped mid-utterance with no mute event (muted
       tracks can go silent): flush rather than strand speech. */
    consumer.timer = setTimeout(() => {
      consumer.timer = null;
      this.flushConsumer(consumer, "frame_gap")
        .catch((e) => this.log("flush_error",
          String(e.message || e)));
    }, this.frameGapMs);
    if (consumer.timer.unref) consumer.timer.unref();
  }
  async consume(track, participant) {
    const { AudioStream } = this.sdk;
    const stream = new AudioStream(track, SAMPLE_RATE, 1);
    const consumer = {
      id: participant && participant.identity,
      participant,
      chunker: new UtteranceChunker(this.chunkerOpts || {}),
      timer: null, queue: Promise.resolve(), lastVerdict: null,
    };
    const prior = this.consumers.get(consumer.id);
    if (prior && prior !== consumer)
      await this.flushConsumer(prior, "track_replaced");
    this.consumers.set(consumer.id, consumer);
    try {
      for await (const event of stream) {
        const frame = event.frame || event;
        if (!frame || !frame.data) continue;
        const seat = this.seatFor(participant);
        const verdict = this.consentVerdict(seat);
        if (verdict !== consumer.lastVerdict) {
          consumer.lastVerdict = verdict;
          this.logVerdict(seat, verdict);
        }
        /* Consent/opt-out gate before buffering: unconsented
           audio is not retained, chunked, or transcribed. A
           revocation mid-utterance destroys the buffer and logs
           the drop; Veiled is not a revocation. */
        if (!verdict.startsWith("ok")) {
          const stats = consumer.chunker.discard(verdict);
          if (stats.bufferedMs > 0)
            this.log("turn_dropped", verdict,
              "frames:" + stats.frames, "peak:" + stats.peak,
              "bufferedMs:" + stats.bufferedMs);
          continue;
        }
        if (!this.session.seats.has(seat.id) &&
            !this.admit(participant)) {
          consumer.lastVerdict = "refused_seat";
          continue;
        }
        const wav = consumer.chunker.push(frame.data);
        if (wav) {
          const flush = consumer.chunker.lastFlush || {};
          /* Do NOT await: deliver() runs STT+LLM+TTS+full
             playback; awaiting it here stopped frame intake
             for the whole reply, so the next utterance queued
             behind dead air (10-27s lag, live 2026-12-22).
             Per-seat queue in deliver() keeps order. */
          this.deliver(consumer, wav,
            flush.reason || "silence", flush)
            .catch((e) => this.log("deliver_error",
              String(e.message || e)));
        } else {
          this.armFrameGapTimer(consumer);
        }
      }
    } catch (e) {
      this.log("consume_error", consumer.id || "unknown",
        String(e.message || e));
    } finally {
      /* Stream end (unsubscribe, mute teardown, disconnect):
         whatever speech is buffered still gets answered. */
      await this.flushConsumer(consumer, "stream_end");
      if (this.consumers.get(consumer.id) === consumer)
        this.consumers.delete(consumer.id);
    }
  }
  /* One utterance at a time on the wire. Concurrent publish()
     calls (announce + reply + typed answer landing seconds
     apart, live 2026-12-22 01:50) interleaved their 20ms
     frames into the same AudioSource — garbled farting mashup
     of two voices, transcript fine. Queue serially. */
  publish(audio) {
    const run = (this.publishQueue || Promise.resolve())
      .then(() => this.publishNow(audio));
    this.publishQueue = run.catch(() => {});
    return run;
  }
  async publishNow(audio) {
    if (!this.source) throw new Error("not_connected");
    const { AudioFrame } = this.sdk;
    let { pcm, sampleRate } = wavToPcm(Buffer.from(audio));
    /* Source is 16000Hz; espeak fallback wav is 22050Hz and
       inference TTS may be 24000Hz; captureFrame rejects the
       mismatch (live 2026-12-22). Resample with linear
       interpolation (nearest-neighbor aliasing sounded harsh
       and buzzy on downsample). */
    if (sampleRate !== SAMPLE_RATE) {
      pcm = resamplePcm(pcm, sampleRate, SAMPLE_RATE);
      sampleRate = SAMPLE_RATE;
    }
    const frameSize = Math.floor(sampleRate / 50); /* 20ms */
    for (let i = 0; i < pcm.length; i += frameSize) {
      /* COPY each frame into its own buffer. rtc-node
         AudioFrame.protoInfo() hands native code a pointer to
         data.buffer — ignoring byteOffset — so a subarray
         view publishes from the START of the utterance every
         frame: first 20ms looped as farting buzz, transcript
         fine (Jason live 2026-12-22, still garbled after
         format/queue fixes). Fresh Int16Array per frame. */
      const slice = Int16Array.from(
        pcm.subarray(i, i + frameSize));
      await this.source.captureFrame(
        new AudioFrame(slice, sampleRate, 1, slice.length));
    }
    /* Trailing silence flush: abrupt end + DTX/PLC made a
       farting stutter tail on receivers (2026-12-22). */
    const silence = new Int16Array(frameSize);
    for (let i = 0; i < 10; i++)
      await this.source.captureFrame(
        new AudioFrame(silence, sampleRate, 1, frameSize));
  }
  async disconnect() {
    await this.flushAll("adapter_disconnect")
      .catch((e) => this.log("flush_error",
        String(e.message || e)));
    this.session.close(); this.session.speak = null;
    this.session.speakQueued = null;
    if (this.room) await this.room.disconnect();
  }
}
module.exports = { LiveKitAdapter, UtteranceChunker, pcmToWav, wavToPcm,
  resamplePcm, SAMPLE_RATE };
