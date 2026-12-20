"use strict";
/* Real LiveKit participant adapter (@livekit/rtc-node). Joins exactly
   one voice room as agent-<scope> with a capability-minted JWT
   (microphone-only grants come from voice-token.php; this worker
   never holds the LiveKit API secret), subscribes to seat audio,
   chunks speech by energy/silence, hands wav utterances to the
   session, and publishes facilitator speech back. The SDK is loaded
   lazily so core tests and nonvoice degrade never require it. */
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
  constructor({ url, token, session, seatMeta = () => ({}),
    log = () => {} }) {
    Object.assign(this, { url, token, session, seatMeta, log });
    this.room = null; this.source = null; this.sdk = null;
  }
  async connect() {
    let sdk;
    try { sdk = await import("@livekit/rtc-node"); }
    catch { throw new Error("livekit_sdk_not_installed"); }
    this.sdk = sdk;
    const room = new sdk.Room();
    this.room = room;
    room.on(sdk.RoomEvent.TrackSubscribed, (track, _pub, participant) => {
      if (track.kind !== sdk.TrackKind.KIND_AUDIO) return;
      if (participant.identity === this.session.identity) return;
      this.consume(track, participant).catch((e) =>
        this.log("consume_error", String(e.message || e)));
    });
    room.on(sdk.RoomEvent.ParticipantConnected, (p) => {
      const meta = this.seatMeta(p.identity) || {};
      this.session.joinSeat({ id: p.identity, ...meta });
    });
    room.on(sdk.RoomEvent.ParticipantDisconnected, (p) =>
      this.session.leaveSeat(p.identity));
    await room.connect(this.url, this.token, { autoSubscribe: true });
    if (room.name && room.name !== this.session.voiceRoom) {
      await room.disconnect();
      throw new Error("wrong_voice_room");
    }
    this.source = new sdk.AudioSource(SAMPLE_RATE, 1);
    const track = sdk.LocalAudioTrack.createAudioTrack(
      "facilitator", this.source);
    const opts = new sdk.TrackPublishOptions();
    opts.source = sdk.TrackSource.SOURCE_MICROPHONE;
    await room.localParticipant.publishTrack(track, opts);
    this.session.speak = (audio) => this.publish(audio);
    return { voiceRoom: this.session.voiceRoom,
      identity: this.session.identity };
  }
  async consume(track, participant) {
    const { AudioStream } = this.sdk;
    const stream = new AudioStream(track, SAMPLE_RATE, 1);
    const chunker = new UtteranceChunker();
    for await (const event of stream) {
      const frame = event.frame || event;
      const wav = chunker.push(frame.data);
      if (!wav) continue;
      const meta = this.seatMeta(participant.identity) || {};
      await this.session.turn(wav, { id: participant.identity,
        voiceRoom: this.session.voiceRoom, consentGranted: true,
        ...meta });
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
  async disconnect() { this.session.close();
    if (this.room) await this.room.disconnect(); }
}
module.exports = { LiveKitAdapter, UtteranceChunker, pcmToWav, wavToPcm,
  SAMPLE_RATE };
