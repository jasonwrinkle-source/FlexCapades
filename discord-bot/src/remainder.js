// Discord remainder (2026-12-20): recording capture bookkeeping, two-QR
// landing links, and the facilitator-TTS pipeline. Dependency-free and
// mock-testable; bot.js wires these to discord.js/@discordjs/voice.
// Spec: docs/discord-bot-spec-2026-12-18.md. Nothing here creates accounts,
// tokens, invites, or spend — invites/recordings happen only on a host's
// explicit slash command in a guild the operator already runs the bot in.
import { RecordingGate, assertVanillaRoom } from './core.js';

// ---------- Recording capture ----------
// Consent law (spec): announce in-channel before recording starts, visible
// while it runs, anyone may leave or mute instead; local recording is the
// master, the bot copy is convenience. This session object is the ledger
// for one capture: who was recorded, who opted out (and when/how), and the
// manifest written beside the audio. Audio bytes are bot.js's job; this
// class decides who may be captured at all.
export class RecordingSession {
  constructor({ guildId, channelId, startedBy, now = () => Date.now() } = {}) {
    if (!guildId || !channelId) throw new Error('recording needs a guild and a voice channel');
    this.guildId = String(guildId);
    this.channelId = String(channelId);
    this.startedBy = startedBy ? String(startedBy) : null;
    this.now = now;
    this.gate = new RecordingGate();
    this.announcedAt = null;
    this.startedAt = null;
    this.stoppedAt = null;
    this.tracks = new Map(); // userId -> {userId,file,chunks,bytes,firstAt,lastAt,optedOutAt,optOutHow}
    this.optOuts = new Map(); // userId -> {at, how} — honoured even before they ever speak
  }
  announce() {
    const line = this.gate.announce();
    this.announcedAt = this.now();
    return line;
  }
  start() {
    const line = this.gate.start(); // throws unless announced first
    this.startedAt = this.now();
    return line;
  }
  get recording() { return this.gate.state === 'recording'; }
  get visible() { return this.gate.visible; }
  statusLine() {
    if (this.recording) {
      const n = [...this.tracks.values()].filter(t => !t.optedOutAt).length;
      return `🔴 Recording in <#${this.channelId}> — leave, mute, or /townhall record-optout to opt out. ${n} track(s) so far. Local recording remains the master; this is the convenience copy.`;
    }
    if (this.gate.state === 'announced') return 'Recording announced, not started. Leave or mute if you do not consent.';
    return 'Not recording.';
  }
  // May this user be captured right now? Only while recording, and never
  // after an opt-out (leave / mute / explicit command) in this session.
  mayCapture(userId) {
    return this.recording && !this.optOuts.has(String(userId));
  }
  trackFile(userId) {
    const safe = String(userId).replace(/[^A-Za-z0-9_-]/g, '_');
    return `${safe}.ogg`;
  }
  // Register a chunk of captured audio. Refuses (returns null) when the
  // gate is not recording or the user has opted out — capture code must
  // check mayCapture before subscribing, this is the second lock.
  noteChunk(userId, bytes = 0) {
    const id = String(userId);
    if (!this.mayCapture(id)) return null;
    let t = this.tracks.get(id);
    if (!t) {
      t = { userId: id, file: this.trackFile(id), chunks: 0, bytes: 0,
        firstAt: this.now(), lastAt: null, optedOutAt: null, optOutHow: null };
      this.tracks.set(id, t);
    }
    t.chunks++;
    t.bytes += Math.max(0, Number(bytes) || 0);
    t.lastAt = this.now();
    return t;
  }
  // Leave, mute, or explicit opt-out: capture for this user stops for the
  // rest of the session and the manifest says so. Already-captured audio
  // is flagged, not silently kept as consented.
  optOut(userId, how = 'command') {
    const id = String(userId);
    if (!this.optOuts.has(id)) this.optOuts.set(id, { at: this.now(), how });
    const t = this.tracks.get(id);
    if (t && !t.optedOutAt) { t.optedOutAt = this.now(); t.optOutHow = how; }
    return this.optOuts.get(id);
  }
  stop() {
    const line = this.gate.stop();
    this.stoppedAt = this.now();
    return line;
  }
  manifest() {
    return {
      kind: 'capades-discord-recording',
      version: 1,
      guildId: this.guildId,
      channelId: this.channelId,
      startedBy: this.startedBy,
      announcedAt: this.announcedAt,
      startedAt: this.startedAt,
      stoppedAt: this.stoppedAt,
      master: 'local recording is the master; this bot copy is convenience',
      consent: 'announced in-channel before start, visible while running; leave/mute/opt-out honoured',
      tracks: [...this.tracks.values()],
      optOuts: [...this.optOuts.entries()].map(([userId, o]) => ({ userId, ...o })),
    };
  }
}

// Directory name for one session's audio + manifest, filesystem-safe.
export function recordingDirName(session) {
  const stamp = new Date(session.startedAt ?? session.announcedAt ?? Date.now())
    .toISOString().replace(/[:.]/g, '-');
  return `${stamp}-${String(session.channelId).replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

// ---------- Two QR codes ----------
// Spec: (1) Room QR joins the Capades room; (2) Discord QR lands the person
// in the Discord server and the right channel. Discord login stays
// Discord's own step; nobody hands Capades Discord credentials.
export function validateRoomUrl(raw) {
  let u;
  try { u = new URL(String(raw ?? '')); } catch { throw new Error('room QR needs a valid room URL (the Capades room join link)'); }
  if (u.protocol !== 'https:') throw new Error('room QR URL must be https');
  if (/(^|\.)sex\.capades\.io$/i.test(u.hostname) || /^sex/i.test(u.searchParams.get('skin') ?? '')) {
    throw new Error('vanilla-law: sex-map rooms are not Discord townhall material');
  }
  assertVanillaRoom({ text: u.pathname });
  return u.toString();
}
export function validateDiscordInviteUrl(raw) {
  let u;
  try { u = new URL(String(raw ?? '')); } catch { throw new Error('Discord QR needs a valid Discord invite URL'); }
  const ok = u.protocol === 'https:' &&
    (u.hostname === 'discord.gg' || (u.hostname === 'discord.com' && u.pathname.startsWith('/invite/')));
  if (!ok) throw new Error('Discord QR URL must be a discord.gg / discord.com/invite link');
  return u.toString();
}
export function twoQrLinks({ roomUrl, discordInviteUrl } = {}) {
  return [
    { key: 'room', order: 1, label: '1 · Capades room',
      url: validateRoomUrl(roomUrl),
      instruction: 'Scan to join the Capades room — topic widgets, profile share, sharing scopes. Works whether you are in the room or on Discord.' },
    { key: 'discord', order: 2, label: '2 · Discord voice',
      url: validateDiscordInviteUrl(discordInviteUrl),
      instruction: 'Scan to land in the Discord server and the right channel. Discord login is Discord’s own step — Capades never sees your Discord credentials.' },
  ];
}
// Invite parameters for the Discord QR: channel-targeted (the invite is
// created on the target channel by bot.js), time-boxed, use-capped, unique
// per townhall so an old printed QR does not live forever.
export function inviteOptions({ maxAgeSeconds = 4 * 3600, maxUses = 100 } = {}) {
  const maxAge = Math.min(7 * 24 * 3600, Math.max(60, Math.floor(maxAgeSeconds) || 0));
  const uses = Math.min(100, Math.max(1, Math.floor(maxUses) || 0));
  return { maxAge, maxUses: uses, unique: true,
    reason: 'Capades townhall two-QR landing (Discord QR)' };
}

// ---------- Facilitator TTS ----------
// Contract (existing): CAPADES_TTS_CMD reads text on stdin, prints an audio
// file path on stdout. Without it, lines post as text and are flagged —
// never silently dropped. This layer adds: length cap, timeout, output
// validation, and a serial queue so subgroup/whole-room lines cannot talk
// over each other in one channel.
export const TTS_MAX_CHARS = 600;
export function validateTtsText(text) {
  const t = String(text ?? '').trim();
  if (!t) throw new Error('nothing to speak — empty facilitator line');
  if (t.length > TTS_MAX_CHARS) throw new Error(`facilitator line too long for TTS (${t.length}/${TTS_MAX_CHARS} chars) — split it`);
  assertVanillaRoom({ text: t });
  return t;
}
// Inspect a TTS output file: byte size always, and for RIFF/WAV
// (the bundled espeak adapter's output) duration + peak amplitude.
// An empty/tiny file, a sub-120ms blip, or a digitally silent WAV
// is a broken engine, not a spoken line — 2026-12-22 heard-nothing:
// the old check was exists() only, so any of those "spoke" fine.
// Returns {bytes, durationMs|null, maxAmplitude|null}.
export function inspectTtsAudio(buf, size = null) {
  const bytes = size ?? buf?.length ?? 0;
  const out = { bytes, durationMs: null, maxAmplitude: null };
  if (!buf || buf.length < 44) return out;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' ||
      buf.toString('ascii', 8, 12) !== 'WAVE') return out;
  // Walk chunks for fmt (byteRate, bitsPerSample) and data size.
  let byteRate = 0, bits = 0, dataBytes = 0, dataStart = -1;
  for (let off = 12; off + 8 <= buf.length;) {
    const id = buf.toString('ascii', off, off + 4);
    const len = buf.readUInt32LE(off + 4);
    if (id === 'fmt ' && off + 8 + 16 <= buf.length) {
      byteRate = buf.readUInt32LE(off + 8 + 8);
      bits = buf.readUInt16LE(off + 8 + 14);
    } else if (id === 'data') {
      dataBytes = Math.min(len, buf.length - (off + 8));
      dataStart = off + 8;
      break; // data is last for our purposes; peak scan below
    }
    off += 8 + len + (len % 2);
  }
  if (byteRate > 0 && dataBytes > 0)
    out.durationMs = Math.round(dataBytes / byteRate * 1000);
  if (bits === 16 && dataStart >= 0) {
    let peak = 0;
    const end = dataStart + dataBytes - 1;
    for (let i = dataStart; i < end; i += 2) {
      const v = Math.abs(buf.readInt16LE(i));
      if (v > peak) peak = v;
      if (peak > 1000) break; // clearly audible; stop scanning
    }
    out.maxAmplitude = peak;
  }
  return out;
}
export const TTS_MIN_BYTES = 128;
export const TTS_MIN_DURATION_MS = 120;

// A CAPADES_TTS_CMD copied from repo-root docs
// ("node discord-bot/scripts/tts-adapter.mjs") is wrong inside the
// Docker image (WORKDIR is discord-bot itself), and vice versa on
// a bare checkout. If the named adapter path does not exist but
// the other spelling does, rewrite it — loudly, via the returned
// note — instead of failing every line. exists(path) injected.
export function normalizeTtsCmd(cmd, exists) {
  const raw = String(cmd ?? '').trim();
  if (!raw || !exists) return { cmd: raw, note: null };
  const swaps = [
    ['discord-bot/scripts/tts-adapter.mjs', 'scripts/tts-adapter.mjs'],
    ['./discord-bot/scripts/tts-adapter.mjs', 'scripts/tts-adapter.mjs'],
    ['scripts/tts-adapter.mjs', 'discord-bot/scripts/tts-adapter.mjs'],
  ];
  for (const [from, to] of swaps) {
    if (!raw.split(/\s+/).includes(from)) continue;
    if (exists(from) || !exists(to)) return { cmd: raw, note: null };
    return { cmd: raw.split(/\s+/).map(t => t === from ? to : t).join(' '),
      note: `CAPADES_TTS_CMD adapter path ${from} not found here; ` +
        `using ${to} (check .env against the Docker WORKDIR)` };
  }
  return { cmd: raw, note: null };
}

// run(cmd, text) -> stdout string (injected; bot.js uses execFile).
// exists(path) -> boolean (injected). statFile(path) -> {size} and
// readFile(path) -> Buffer (injected, optional): when supplied the
// audio file is size/duration/silence-checked and the plan carries
// bytes/durationMs/maxAmplitude for the speak log. Returns a spoken
// plan or a flagged text fallback; a configured-but-broken TTS
// command is an error the host sees, not a silent fallback.
export async function planSpeech({ text, ttsCmd, run, exists, statFile,
  readFile, timeoutMs = 30000 } = {}) {
  const line = validateTtsText(text);
  if (!ttsCmd) return { spoken: false, fallback: 'text', text: line,
    reason: 'no TTS configured (CAPADES_TTS_CMD unset)' };
  let out;
  try {
    out = await Promise.race([
      run(ttsCmd, line),
      new Promise((_, rej) => {
        const timer = setTimeout(
          () => rej(new Error(`TTS command timed out after ${timeoutMs}ms`)), timeoutMs);
        timer.unref?.();
      }),
    ]);
  } catch (e) {
    throw new Error(`TTS command failed: ${e.message} — line not spoken; fix CAPADES_TTS_CMD or unset it for text fallback`);
  }
  const file = String(out ?? '').trim().split('\n').pop()?.trim();
  if (!file) throw new Error('TTS command printed no audio file path — line not spoken');
  if (exists && !exists(file)) throw new Error(`TTS command printed a path that does not exist: ${file}`);
  const plan = { spoken: true, file, text: line };
  if (statFile || readFile) {
    let buf = null, size = null;
    try { if (statFile) size = statFile(file)?.size ?? null; }
    catch (e) { throw new Error(`TTS audio file cannot be stat'ed: ${file} (${e.message}) — line not spoken`); }
    try { if (readFile) buf = readFile(file); }
    catch (e) { throw new Error(`TTS audio file cannot be read: ${file} (${e.message}) — line not spoken`); }
    const info = inspectTtsAudio(buf, size);
    Object.assign(plan, info);
    if (info.bytes < TTS_MIN_BYTES)
      throw new Error(`TTS audio file is only ${info.bytes} bytes: ${file} — engine produced no real audio; line not spoken`);
    if (info.durationMs !== null && info.durationMs < TTS_MIN_DURATION_MS)
      throw new Error(`TTS audio is only ${info.durationMs}ms long (${info.bytes} bytes): ${file} — line not spoken`);
    if (info.maxAmplitude !== null && info.maxAmplitude === 0)
      throw new Error(`TTS audio is digitally silent (${info.bytes} bytes, ${info.durationMs}ms): ${file} — line not spoken`);
  }
  return plan;
}
// Serial per-key queue: lines for one channel play in order; different
// channels (whole-room vs subgroups) proceed independently.
export class SpeechQueue {
  constructor() { this.tails = new Map(); this.depths = new Map(); }
  enqueue(key, task) {
    const k = String(key);
    this.depths.set(k, (this.depths.get(k) ?? 0) + 1);
    const prev = this.tails.get(k) ?? Promise.resolve();
    const run = async () => {
      try { return await task(); }
      finally {
        const d = (this.depths.get(k) ?? 1) - 1;
        if (d <= 0) this.depths.delete(k); else this.depths.set(k, d);
      }
    };
    const next = prev.then(run, run);
    // Keep the chain alive after a failure without swallowing the caller's.
    this.tails.set(k, next.catch(() => {}));
    return next;
  }
  // Lines waiting+playing for one channel — logged at enqueue so a
  // jammed queue is visible instead of silent (heard-nothing).
  depth(key) { return this.depths.get(String(key)) ?? 0; }
  get size() { return this.tails.size; }
}
// Bundled adapter engine search (scripts/tts-adapter.mjs): first local
// engine present wins; none present is a named operator step, not a crash
// loop. existsOnPath(name) injected for tests.
export const TTS_ENGINES = ['piper', 'espeak-ng', 'espeak', 'flite'];
export function findTtsEngine(existsOnPath) {
  for (const name of TTS_ENGINES) if (existsOnPath(name)) return name;
  return null;
}
export function ttsSetupHint() {
  return 'No local TTS engine found. Operator step: rebuild the Docker image (it ships Piper Amy) or install espeak-ng where the bot runs ' +
    '(the Docker image already ships it — rebuild if this appears there; or point ' +
    'CAPADES_TTS_CMD at your own engine: text on stdin, audio file path on stdout), ' +
    'then set CAPADES_TTS_CMD="node scripts/tts-adapter.mjs" inside Docker / ' +
    '"node discord-bot/scripts/tts-adapter.mjs" from the repo root. ' +
    'Until then facilitator lines post as text, flagged.';
}
