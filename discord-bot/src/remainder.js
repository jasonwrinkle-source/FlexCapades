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
// run(cmd, text) -> stdout string (injected; bot.js uses execFile).
// exists(path) -> boolean (injected). Returns a spoken plan or a flagged
// text fallback; a configured-but-broken TTS command is an error the host
// sees, not a silent fallback.
export async function planSpeech({ text, ttsCmd, run, exists, timeoutMs = 30000 } = {}) {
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
  return { spoken: true, file, text: line };
}
// Serial per-key queue: lines for one channel play in order; different
// channels (whole-room vs subgroups) proceed independently.
export class SpeechQueue {
  constructor() { this.tails = new Map(); }
  enqueue(key, task) {
    const k = String(key);
    const prev = this.tails.get(k) ?? Promise.resolve();
    const next = prev.then(task, task);
    // Keep the chain alive after a failure without swallowing the caller's.
    this.tails.set(k, next.catch(() => {}));
    return next;
  }
  get size() { return this.tails.size; }
}
// Bundled adapter engine search (scripts/tts-adapter.mjs): first local
// engine present wins; none present is a named operator step, not a crash
// loop. existsOnPath(name) injected for tests.
export const TTS_ENGINES = ['espeak-ng', 'espeak', 'flite'];
export function findTtsEngine(existsOnPath) {
  for (const name of TTS_ENGINES) if (existsOnPath(name)) return name;
  return null;
}
export function ttsSetupHint() {
  return 'No local TTS engine found. Operator step: install espeak-ng on the bot VM ' +
    '(or point CAPADES_TTS_CMD at your own engine: text on stdin, audio file path on stdout), ' +
    'then set CAPADES_TTS_CMD="node discord-bot/scripts/tts-adapter.mjs". ' +
    'Until then facilitator lines post as text, flagged.';
}
