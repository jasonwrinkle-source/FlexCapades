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
   never require it. */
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
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") sampleRate = buf.readUInt32LE(off + 12);
    if (id === "data") { data = buf.subarray(off + 8, off + 8 + size); break; }
    off += 8 + size + (size % 2);
  }
  if (!data) throw new Error("tts_wav_no_data");
  const pcm = new Int16Array(Math.floor(data.length / 2));
  for (let i = 0; i < pcm.length; i++) pcm[i] = data.readInt16LE(i * 2);
  return { pcm, sampleRate };
}
/* Energy VAD chunker: utterance ends after silenceMs of quiet or at
   maxMs; pure and unit-tested. */
class UtteranceChunker {
  constructor({ threshold = 500, silenceMs = 700, maxMs = 20000,
    sampleRate = SAMPLE_RATE } = {}) {
    Object.assign(this, { threshold, silenceMs, maxMs, sampleRate });
    this.buf = []; this.quiet = 0; this.speaking = false;
  }
  push(frame) { /* Int16Array -> wav Buffer | null */
    let peak = 0;
    for (const s of frame) peak = Math.max(peak, Math.abs(s));
    const ms = frame.length / this.sampleRate * 1000;
    if (peak >= this.threshold) { this.speaking = true; this.quiet = 0; }
    else if (this.speaking) this.quiet += ms;
    if (this.speaking) this.buf.push(...frame);
    const totalMs = this.buf.length / this.sampleRate * 1000;
    if (this.speaking && (this.quiet >= this.silenceMs ||
        totalMs >= this.maxMs)) return this.flush();
    return null;
  }
  flush() { if (!this.buf.length) return null;
    const wav = pcmToWav(Int16Array.from(this.buf), this.sampleRate);
    this.buf = []; this.quiet = 0; this.speaking = false; return wav; }
}
class LiveKitAdapter {
  /* seatMeta: function(id)->meta, or a plain map id->meta as carried
     in an assignment JSON ({seats:{...}}). Meta is the only consent
     source besides an explicit consent flag in participant metadata;
     absent meta means no consent, never an assumed grant. */
  constructor({ url, token, session, seatMeta = null,
    log = () => {}, sdkFactory = null }) {
    Object.assign(this, { url, token, session, seatMeta, log,
      sdkFactory });
    this.room = null; this.source = null; this.sdk = null;
    this.refusedSeats = new Set();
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
     naming needs the exact-scope sharing record in meta. */
  seatFor(participant) {
    const id = participant && participant.identity;
    if (!id || !/^seat-/.test(String(id))) return null;
    const meta = this.metaFor(id);
    let metadataConsent = false;
    if (participant.metadata) {
      try {
        const md = JSON.parse(participant.metadata);
        metadataConsent = md && md.consent === true &&
          (md.scope === undefined || md.scope === this.session.scope) &&
          (md.voiceRoom === undefined ||
            md.voiceRoom === this.session.voiceRoom);
      } catch { metadataConsent = false; }
    }
    return { id, voiceRoom: this.session.voiceRoom, ...meta,
      consentGranted: meta.consentGranted === true || metadataConsent };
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
    if (announce && this.session.announceHeard) {
      /* Late joiner has not heard the announce: re-announce before
         their audio can be transcribed; failure blocks STT. */
      this.session.noteSeatJoined();
      this.session.announceSpoken().then((a) => {
        if (!a.announced) this.log("announce_failed", a.stage || "");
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
    room.on(sdk.RoomEvent.TrackSubscribed, (track, _pub, participant) => {
      if (track.kind !== sdk.TrackKind.KIND_AUDIO) return;
      if (participant.identity === this.session.identity) return;
      this.consume(track, participant).catch((e) =>
        this.log("consume_error", String(e.message || e)));
    });
    room.on(sdk.RoomEvent.ParticipantConnected, (p) => this.admit(p));
    room.on(sdk.RoomEvent.ParticipantDisconnected, (p) => {
      this.refusedSeats.delete(p.identity);
      this.session.leaveSeat(p.identity);
    });
    if (sdk.RoomEvent.Disconnected)
      room.on(sdk.RoomEvent.Disconnected, () => this.session.close());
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
    await room.localParticipant.publishTrack(track, opts);
    this.session.speak = (audio) => this.publish(audio);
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
     by MCP speak_to_room. Nothing is silently discarded. */
  async handleResult(result) {
    if (!result) return { honored: false, reason: "empty" };
    if (result.dropped) {
      this.log("turn_dropped", result.reason || "");
      return { honored: true, via: "drop" };
    }
    if (result.speech || !result.speechText)
      return { honored: true, via: result.speech ? "speech" : "none" };
    const tag = result.degraded ? "turn_degraded" : "turn_notice";
    this.log(tag, result.stage || result.reason || "");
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
  async consume(track, participant) {
    const { AudioStream } = this.sdk;
    const stream = new AudioStream(track, SAMPLE_RATE, 1);
    let chunker = new UtteranceChunker();
    for await (const event of stream) {
      const frame = event.frame || event;
      const seat = this.seatFor(participant);
      /* Consent/opt-out/cap gate before buffering: unconsented
         audio is not retained, chunked, or transcribed. */
      if (!seat || this.refusedSeats.has(seat.id) ||
          seat.consentGranted !== true || seat.optedOut ||
          this.session.optedOut.has(seat.id) || this.session.closed) {
        chunker = new UtteranceChunker();
        continue;
      }
      if (!this.session.seats.has(seat.id) && !this.admit(participant))
        continue;
      const wav = chunker.push(frame.data);
      if (!wav) continue;
      const result = await this.session.turn(wav, seat);
      await this.handleResult(result);
    }
  }
  async publish(audio) {
    if (!this.source) throw new Error("not_connected");
    const { AudioFrame } = this.sdk;
    const { pcm, sampleRate } = wavToPcm(Buffer.from(audio));
    const frameSize = Math.floor(sampleRate / 50); /* 20ms */
    for (let i = 0; i < pcm.length; i += frameSize) {
      const slice = pcm.subarray(i, i + frameSize);
      await this.source.captureFrame(
        new AudioFrame(slice, sampleRate, 1, slice.length));
    }
  }
  async disconnect() {
    this.session.close(); this.session.speak = null;
    if (this.room) await this.room.disconnect();
  }
}
module.exports = { LiveKitAdapter, UtteranceChunker, pcmToWav, wavToPcm,
  SAMPLE_RATE };
