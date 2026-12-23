// Discord speech playback proof (2026-12-22 heard-nothing fix).
//
// Live failure: typed group answers appeared in the Capades
// transcript but nothing was heard in Discord General. The old
// speak() awaited player Idle and logged "spoke" — Idle also fires
// when a resource errors/ends instantly, and nothing checked that
// anyone was in the channel, that the bot was not server-muted /
// stage-suppressed, or that audio actually played for a plausible
// duration. Every one of those paths returned "success" quickly,
// so the typed answer posted and the room heard silence.
//
// This module is the testable core of the fix: listener counting,
// the wait-for-a-listener gate, bot audibility blockers, a player
// wait that requires Playing before Idle and a plausible playing
// duration, and the unheard-line stash replayed when a listener
// joins. bot.js wires it to discord.js/@discordjs/voice. Words are
// never logged here — counts, chars, and durations only.

// Bump on every speech-path change; bot.js logs it at startup and
// backup start. If Jason's container log lacks this line (or shows
// an older stamp), he is running an old zip/image — rebuild.
export const BACKUP_SPEECH_VERSION = '2026-12-23-deterministic-voice-41';

// Voice-gateway debug lines carry live session material
// (token, secret_key, session_id) — live 2026-12-22 23:21
// they printed verbatim into Jason's log paste. Redact
// before ANY debug line is logged; keep the shape (op,
// close code, DAVE state) that makes the line useful.
export function redactVoiceDebug(msg) {
  return String(msg ?? '')
    .replace(/("(?:token|secret_key|secretKey|session_id|sessionId|secret|key)"\s*:\s*)"(?:[^"\\]|\\.)*"/gi,
      '$1"[redacted]"')
    .replace(/("(?:secret_key|secretKey|secret|key)"\s*:\s*)(\[[^\]]*\]|\{[^}]*\})/gi,
      '$1"[redacted]"')
    .replace(/\b(token|secret_key|secretKey|session_id|sessionId|secret|key)\b(\s*[:=]\s*)\S+/gi,
      '$1$2[redacted]');
}


// Fuzzy near-duplicate sentences (live 2026-12-23 12:36:
// facilitator echoed/duplicated "more or less" in Discord
// transcript AND vocally). Streamed partials are sanitized
// sentence-by-sentence, the final whole reply sanitized as
// one text: a word dropped/added/reordered, punctuation or
// a truncated clause tail makes exact dedupe miss and the
// same thought speaks + mirrors twice. Near-duplicate =
// normalized equal, one a word-prefix of the other (clause
// cut), or strong token overlap. Short lines (<3 words)
// only match exactly, so "Yes." / "Thank you." interjections
// are never fuzzy-swallowed.
export function normWords(text) {
  return String(text || '').toLowerCase()
    .replace(/[^a-z0-9']+/g, ' ').trim().split(/\s+/)
    .filter(Boolean);
}
export function splitSentences(text) {
  return String(text || '').match(
    /[^.!?]+[.!?]+["'\u201d\u2019)]?\s*|[^.!?]+$/g)
    ?.map(x => x.trim()).filter(Boolean) || [];
}
export function nearDuplicateSentence(a, b) {
  const wa = Array.isArray(a) ? a : normWords(a);
  const wb = Array.isArray(b) ? b : normWords(b);
  if (!wa.length || !wb.length) return false;
  if (wa.join(' ') === wb.join(' ')) return true;
  const [short, long] = wa.length <= wb.length
    ? [wa, wb] : [wb, wa];
  if (short.length < 3) return false;
  // Clause-cut prefix: streamed fragment is the head of
  // the final sentence (allow last word partial-cut).
  if (short.every((w, i) => long[i] === w ||
      (i === short.length - 1 && long[i] &&
        (long[i].startsWith(w) || w.startsWith(long[i])))))
    return true;
  const counts = new Map();
  for (const w of wb) counts.set(w, (counts.get(w) || 0) + 1);
  let hit = 0;
  for (const w of wa) {
    const n = counts.get(w) || 0;
    if (n > 0) { hit += 1; counts.set(w, n - 1); }
  }
  // Strong overlap of the longer sentence, or near-total
  // containment of the shorter inside the longer.
  return hit / Math.max(wa.length, wb.length) >= 0.7 ||
    (short.length >= 5 && hit / short.length >= 0.9);
}

// Remainder-only strip: streamed clauses speak live, then
// the final whole reply arrives as one line whose
// punctuation/spacing differs from the fragments, so an
// exact startsWith strip missed and the whole reply queued
// again (live 23:21 queue_depth:7, exact dedupe dropped
// only fragment one). Compare normalized word sequences:
// drop the longest streamed word-prefix from the final.
export function stripStreamedPrefix(finalText, streamedTexts) {
  const norm = s => String(s || '').toLowerCase()
    .replace(/[^a-z0-9']+/g, ' ').trim().split(' ')
    .filter(Boolean);
  const streamedWords = (streamedTexts || [])
    .flatMap(norm);
  if (!streamedWords.length) return String(finalText || '').trim();
  const finalWords = String(finalText || '').trim()
    .split(/\s+/).filter(w => norm(w).length);
  const finalNorm = finalWords.map(w => norm(w)[0]);
  let i = 0;
  while (i < streamedWords.length && i < finalNorm.length &&
      streamedWords[i] === finalNorm[i]) i += 1;
  // Only strip when the streamed text really is a prefix
  // (allow last streamed word to be a clause-cut partial).
  const matched = i >= streamedWords.length - 1 &&
    i >= Math.min(3, streamedWords.length);
  const wordRest = matched
    ? finalWords.slice(i).join(' ')
      .replace(/^[\s,;:—-]+/, '').trim() : null;
  if (!matched || i < streamedWords.length) {
    // Sentence-level fallback: one differing word used to
    // fail the prefix test and re-speak the whole reply.
    const streamedSents = (streamedTexts || [])
      .flatMap(t => String(t).match(
        /[^.!?]+[.!?]+["'”’)]?\s*|[^.!?]+$/g) || [])
      .map(s => norm(s));
    const sents = String(finalText || '').match(
      /[^.!?]+[.!?]+["'”’)]?\s*|[^.!?]+$/g)
      ?.map(x => x.trim()).filter(Boolean) || [];
    const rest = sents.filter(sent => {
      const w = norm(sent);
      if (w.length < 1) return false;
      return !streamedSents.some(pw =>
        nearDuplicateSentence(w, pw));
    });
    const sentRest = rest.join(' ').trim();
    return wordRest !== null &&
      wordRest.length < sentRest.length
      ? wordRest : sentRest;
  }
  return wordRest;
}

// Coalesce streamed fragments before enqueue: first
// fragment speaks immediately (first-audio latency);
// later fragments merge until minChars or flushMs so the
// speech queue holds sane units, not 11-char slivers each
// paying synth+audibility+drain (live 23:21 long pauses).
export class StreamCoalescer {
  constructor({ minChars = 220, maxChars = 300,
    flushMs = 700, emit, setTimer = setTimeout,
    clearTimer = clearTimeout } = {}) {
    this.minChars = minChars; this.maxChars = maxChars;
    this.flushMs = flushMs; this.emit = emit;
    this.setTimer = setTimer; this.clearTimer = clearTimer;
    this.pending = null; this.timer = null;
    this.emittedFirst = false;
  }
  push(line) {
    const text = String(line?.text || '').trim();
    if (!text) return;
    if (!this.emittedFirst && !this.pending &&
        (/[.!?]["'\u201d\u2019)]?$/.test(text) ||
         text.length >= 40 ||
         (text.length >= 28 &&
          /[,;:\u2014-]["'\u201d\u2019)]?$/.test(text)))) {
      // First unit is a complete sentence (Jason 23:30);
      // a phrase fragment waits and merges into its
      // sentence instead of speaking as a phrase.
      this.emittedFirst = true;
      this.emit({ ...line, text });
      return;
    }
    if (this.pending &&
        this.pending.voice !== line.voice) this.flush();
    if (!this.pending) {
      this.pending = { ...line, text };
    } else if (this.pending.text.length + 1 + text.length
        <= this.maxChars) {
      this.pending.text += ' ' + text;
      this.pending.merged = (this.pending.merged || 1) + 1;
    } else {
      this.flush();
      this.pending = { ...line, text };
    }
    if (!this.emittedFirst &&
        /[.!?]["'\u201d\u2019)]?$/.test(this.pending.text)) {
      this.emittedFirst = true;
      this.flush();
    } else if (this.pending.text.length >= this.minChars)
      this.flush();
    else this.arm();
  }
  arm() {
    if (this.timer) return;
    this.timer = this.setTimer(() => this.flush(),
      this.flushMs);
    this.timer?.unref?.();
  }
  flush() {
    if (this.timer) { this.clearTimer(this.timer);
      this.timer = null; }
    if (!this.pending) return;
    const line = this.pending; this.pending = null;
    this.emit(line);
  }
}

// Conservative floor for how long a line must actually be in the
// Playing state. espeak speaks ~12-15 chars/sec; 18ms/char is
// ~55 chars/sec, far faster than any real TTS, so a genuine line
// never trips it — but an instantly-idle resource always does.
export function minPlayingMs(chars) {
  return Math.max(250, Math.floor(Number(chars) || 0) * 18);
}
// Playback ceiling: a hung/paused player (no subscriber, dropped
// connection) must fail loudly instead of jamming the speech queue
// forever. ~90ms/char is ~11 chars/sec, slower than espeak.
export function maxPlayingMs(chars) {
  return Math.max(30000, Math.floor(Number(chars) || 0) * 90 + 15000);
}

function memberList(members) {
  if (!members) return [];
  if (Array.isArray(members)) return members;
  if (typeof members.values === 'function') return [...members.values()];
  if (typeof members[Symbol.iterator] === 'function') return [...members];
  return [];
}


// Merge tiny streamed fragments (live 2026-12-22 23:13: reply
// arrived as 30-70 char fragments, each a separate player
// resource; tails clipped and several fragments never heard).
// First chunk is never merged (first-audio latency); later
// chunks merge up to minChars, capped at maxChars.
export function mergeTinyChunks(chunks, { minChars = 72,
  maxChars = 160, keepFirst = true } = {}) {
  const list = (chunks || []).map(c => String(c || '').trim())
    .filter(Boolean);
  if (list.length < 2) return list;
  const out = keepFirst ? [list[0]] : [];
  let cur = '';
  for (const c of list.slice(keepFirst ? 1 : 0)) {
    if (!cur) { cur = c; continue; }
    if (cur.length < minChars &&
        cur.length + 1 + c.length <= maxChars) cur += ' ' + c;
    else { out.push(cur); cur = c; }
  }
  if (cur) out.push(cur);
  return out;
}

// Pad a 16-bit PCM WAV with head/tail silence. Kokoro WAVs
// start/end abruptly; ffmpeg->Opus + Discord jitter buffer
// eats the edges (clipped first/last syllable). Returns a
// new Buffer, or null when not a parseable PCM WAV.
// Tail/head defaults restored toward the pre-latency values
// (live 23:52 replies cut off after drain 300->80ms and pad
// 60/300->30/120): Discord's jitter buffer eats the last
// ~200ms+ when speech stops, so the pad must be silence the
// buffer can eat instead of the final syllable.
export function padWavSilence(buf, { headMs = 60,
  tailMs = 250 } = {}) {
  if (!buf || buf.length < 44 ||
      buf.toString('ascii', 0, 4) !== 'RIFF' ||
      buf.toString('ascii', 8, 12) !== 'WAVE') return null;
  let fmt = null, dataStart = -1, dataLen = 0;
  for (let off = 12; off + 8 <= buf.length;) {
    const id = buf.toString('ascii', off, off + 4);
    const len = buf.readUInt32LE(off + 4);
    if (id === 'fmt ' && off + 24 <= buf.length) fmt = {
      channels: buf.readUInt16LE(off + 10),
      sampleRate: buf.readUInt32LE(off + 12),
      byteRate: buf.readUInt32LE(off + 16),
      bits: buf.readUInt16LE(off + 22) };
    else if (id === 'data') {
      dataStart = off + 8;
      dataLen = Math.min(len, buf.length - dataStart);
      break;
    }
    off += 8 + len + (len % 2);
  }
  if (!fmt || fmt.bits !== 16 || !fmt.byteRate ||
      dataStart < 0) return null;
  const frame = fmt.channels * 2;
  const head = Math.floor(fmt.byteRate * headMs / 1000 / frame) * frame;
  const tail = Math.floor(fmt.byteRate * tailMs / 1000 / frame) * frame;
  const data = Buffer.concat([
    Buffer.alloc(head),
    buf.subarray(dataStart, dataStart + dataLen),
    Buffer.alloc(tail)]);
  const headPart = Buffer.from(buf.subarray(0, dataStart));
  headPart.writeUInt32LE(data.length, dataStart - 4);
  headPart.writeUInt32LE(36 + (dataStart - 44) + data.length, 4);
  return Buffer.concat([headPart, data]);
}

// Duration of a PCM WAV buffer in ms, or null when not
// parseable. Used as the expected playback length: Idle
// arriving far before this means the line was cut off,
// however plausible it looks against a chars/sec floor.
export function wavDurationMs(buf) {
  if (!buf || buf.length < 44 ||
      buf.toString('ascii', 0, 4) !== 'RIFF' ||
      buf.toString('ascii', 8, 12) !== 'WAVE') return null;
  let byteRate = 0;
  for (let off = 12; off + 8 <= buf.length;) {
    const id = buf.toString('ascii', off, off + 4);
    const len = buf.readUInt32LE(off + 4);
    if (id === 'fmt ' && off + 20 <= buf.length)
      byteRate = buf.readUInt32LE(off + 16);
    else if (id === 'data') {
      if (!byteRate) return null;
      const dataLen = Math.min(len, buf.length - (off + 8));
      return Math.round(dataLen * 1000 / byteRate);
    }
    off += 8 + len + (len % 2);
  }
  return null;
}

// Count who could actually hear the bot in a channel. A human who
// is self- or server-deafened cannot hear it; bots never count.
// requiredUserId (optional DISCORD_LISTENER_USER_ID): when set,
// only that person counts as "the listener is here" — speaking to
// a channel Jason has not joined yet is the timing failure this
// guards, even if someone else happens to be present.
export function countListeners(members, { botId = null,
  requiredUserId = null } = {}) {
  let humans = 0, deafenedHumans = 0, listeners = 0;
  let mutedHumans = 0;
  let requiredPresent = false, requiredListening = false;
  for (const m of memberList(members)) {
    if (!m) continue;
    const id = String(m.id ?? m.user?.id ?? '');
    const isBot = m.user?.bot === true || (botId && id === String(botId));
    if (isBot) continue;
    const voice = m.voice || m.voiceState || {};
    const deafened = voice.selfDeaf === true || voice.serverDeaf === true;
    humans += 1;
    if (voice.selfMute === true ||
        voice.serverMute === true) mutedHumans += 1;
    if (deafened) deafenedHumans += 1;
    else listeners += 1;
    if (requiredUserId && id === String(requiredUserId)) {
      requiredPresent = true;
      requiredListening = !deafened;
    }
  }
  return {
    humans, deafenedHumans, mutedHumans, listeners,
    requiredPresent, requiredListening,
    // The gate verdict: someone who can hear is present (and, when
    // a required listener is configured, that person specifically).
    heard: requiredUserId ? requiredListening : listeners > 0,
  };
}

// Poll the listener snapshot for up to timeoutMs. Covers the
// join-in-progress race (answer lands seconds before Jason clicks
// into General / his voice state reaches the bot). Returns the
// last snapshot plus waitedMs; heard:false means stash + text
// fallback + replay-on-join, never speak into an empty channel
// and call it relayed.
export async function waitForListener({ snapshot, timeoutMs = 8000,
  pollMs = 500, sleep = ms => new Promise(r => setTimeout(r, ms)),
  now = () => Date.now(), log = null, label = 'channel' } = {}) {
  const started = now();
  let snap = snapshot();
  if (snap.heard || timeoutMs <= 0)
    return { ...snap, waitedMs: 0, timedOut: !snap.heard };
  log?.('discord_backup_waiting_for_listener', label,
    `listeners:${snap.listeners}`, `humans:${snap.humans}`,
    `deafened:${snap.deafenedHumans}`,
    `required_present:${snap.requiredPresent}`,
    `wait_ms:${timeoutMs}`);
  while (now() - started < timeoutMs) {
    await sleep(Math.min(pollMs, timeoutMs - (now() - started)));
    snap = snapshot();
    if (snap.heard) {
      const waitedMs = now() - started;
      log?.('discord_backup_listener_arrived', label,
        `listeners:${snap.listeners}`, `waited_ms:${waitedMs}`);
      return { ...snap, waitedMs, timedOut: false };
    }
  }
  const waitedMs = now() - started;
  log?.('discord_backup_no_listener', label,
    `listeners:${snap.listeners}`, `humans:${snap.humans}`,
    `deafened:${snap.deafenedHumans}`,
    `required_present:${snap.requiredPresent}`,
    `waited_ms:${waitedMs}`,
    'line stashed for replay on join + posted as text');
  return { ...snap, waitedMs, timedOut: true };
}

// Why the bot itself might be inaudible even while "playing".
// permissions: {connect, speak} booleans, or null when unknown
// (unknown never blocks — only a definite false does). voice is
// the bot's own voice state; stage suppress only blocks on stage.
export function botAudibilityBlockers({ voice = null,
  permissions = null, stage = false,
  expectedChannelId = null } = {}) {
  const blockers = [];
  // Bot dragged to another channel by an admin: the connection
  // still claims this channel, but audio lands where the bot is.
  if (expectedChannelId && voice?.channelId &&
      String(voice.channelId) !== String(expectedChannelId))
    blockers.push('bot_in_wrong_channel');
  if (permissions?.connect === false) blockers.push('missing_connect_permission');
  if (permissions?.speak === false) blockers.push('missing_speak_permission');
  if (voice?.serverMute === true) blockers.push('bot_server_muted');
  if (voice?.selfMute === true) blockers.push('bot_self_muted');
  if (stage && voice?.suppress === true) blockers.push('bot_stage_suppressed');
  return blockers;
}

export class PlaybackError extends Error {
  constructor(code, message, { nonRetryable = false } = {}) {
    super(message);
    this.code = code;
    this.nonRetryable = nonRetryable;
  }
}

// Play one resource and prove it played. Listeners attach BEFORE
// play() (an instant resource error must not race past them),
// Idle before any Playing is a failure (not a spoken line), an
// Idle after implausibly little Playing is a failure, and a
// player that never finishes times out and is stopped instead of
// jamming the queue. player is an @discordjs/voice AudioPlayer
// (EventEmitter with play/stop/state); statuses injected so this
// stays dependency-free and mock-testable.
export function playAndWait({ player, resource, chars = 0,
  playingStatus = 'playing', idleStatus = 'idle',
  timeoutMs = null, now = () => Date.now(), log = null,
  label = 'channel', isInterrupted = null, drainMs = 0,
  expectedMs = null,
  sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  const minMs = minPlayingMs(chars);
  const capMs = timeoutMs ?? maxPlayingMs(chars);
  return new Promise((resolve, reject) => {
    const startedAt = now();
    let playingAt = null;
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      player.removeListener?.(playingStatus, onPlaying);
      player.removeListener?.(idleStatus, onIdle);
      player.removeListener?.('error', onError);
      player.removeListener?.('stateChange', onState);
    };
    const fail = err => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };
    const onPlaying = () => {
      if (playingAt === null) {
        playingAt = now();
        log?.('discord player playing', label,
          `chars:${chars}`, `after_ms:${playingAt - startedAt}`);
      }
    };
    const onState = (oldState, newState) => {
      log?.('discord player state', label,
        `${oldState?.status ?? '?'}->${newState?.status ?? '?'}`);
      if (newState?.status === playingStatus) onPlaying();
    };
    const onIdle = () => {
      if (settled) return;
      // Barge-in / dialog interrupt: player was stopped on
      // purpose. Not a failure — no retry, no text fallback,
      // remaining chunks dropped by the caller.
      if (isInterrupted?.())
        return fail(new PlaybackError('interrupted',
          `speech interrupted in ${label} (chars:${chars})`,
          { nonRetryable: true }));
      const totalMs = now() - startedAt;
      const playingMs = playingAt === null ? 0 : now() - playingAt;
      const playbackDuration = resource?.playbackDuration ?? null;
      if (playingAt === null)
        return fail(new PlaybackError('player_idle_before_playing',
          `audio player went idle without ever playing in ${label} ` +
          `(chars:${chars} total_ms:${totalMs}) — resource/ffmpeg/` +
          'connection dropped the line; not spoken'));
      // Cut-off detection (live 23:52): the chars/sec floor
      // above passes a paragraph that lost its last third.
      // Against the synth WAV's real duration, Idle far
      // early is a truncation — fail (retryable: caller
      // replays once on a fresh connection, then text-posts)
      // instead of counting a clipped line as spoken.
      const cutOffMs = expectedMs ? expectedMs - playingMs : 0;
      if (expectedMs && cutOffMs >
          Math.max(600, expectedMs * 0.15))
        return fail(new PlaybackError('player_cut_off',
          `audio player idle ${cutOffMs}ms before the line ` +
          `ended in ${label} (chars:${chars} ` +
          `playing_ms:${playingMs} expected_ms:${expectedMs} ` +
          `resource_playback_ms:${playbackDuration}) — ` +
          'reply was cut off; not counted as spoken'));
      if (expectedMs && cutOffMs > 250)
        log?.('discord player tail_short', label,
          `chars:${chars}`, `playing_ms:${playingMs}`,
          `expected_ms:${expectedMs}`,
          `cut_off_ms:${cutOffMs}`);
      if (playingMs < minMs)
        return fail(new PlaybackError('player_idle_too_fast',
          `audio player idle after only ${playingMs}ms of playing ` +
          `for ${chars} chars in ${label} (floor ${minMs}ms, ` +
          `resource_playback_ms:${playbackDuration}) — line was ` +
          'cut off or silent; not counted as spoken'));
      // Drain margin: Idle means the resource stream ended,
      // not that listeners heard the tail — Discord's jitter
      // buffer still holds the last packets, and replacing
      // the player/subscription immediately clips them
      // (live 2026-12-22 clipped fragments). Hold the queue
      // unit for drainMs before the next chunk may play.
      settled = true;
      cleanup();
      const finish = () => resolve({ playingMs, totalMs,
        playbackDuration, minMs, drainMs, expectedMs,
        cutOffMs: expectedMs ? expectedMs - playingMs : 0 });
      if (drainMs > 0) {
        log?.('discord player drain', label,
          `chars:${chars}`, `drain_ms:${drainMs}`);
        sleep(drainMs).then(finish, finish);
      } else finish();
    };
    const onError = e => fail(new PlaybackError('player_error',
      `audio player error in ${label}: ${e?.message || e}`));
    const timer = setTimeout(() => {
      try { player.stop(true); } catch { /* already gone */ }
      fail(new PlaybackError('player_timeout',
        `audio player never finished in ${label} after ${capMs}ms ` +
        `(chars:${chars} playing:${playingAt !== null}) — stopped ` +
        'it so the speech queue cannot jam silently'));
    }, capMs);
    timer.unref?.();
    player.once(playingStatus, onPlaying);
    player.once(idleStatus, onIdle);
    player.once('error', onError);
    player.on?.('stateChange', onState);
    try {
      player.play(resource);
    } catch (e) {
      fail(new PlaybackError('player_play_threw',
        `audio player play() threw in ${label}: ${e.message || e}`));
    }
  });
}

// Lines that could not be heard (nobody listening, bot muted, …)
// are stashed — bounded, expiring — and replayed once when a
// listener joins the backup channel. Group/start_cue/verbatim
// lines only ever reach here (the poller never speaks
// steward_only); cleared on assignment cancel.
export class UnheardLineQueue {
  constructor({ cap = 6, ttlMs = 10 * 60 * 1000,
    now = () => Date.now() } = {}) {
    this.cap = cap;
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = []; // {text, at, attempts, reason}
  }
  push(text, { attempts = 0, reason = 'no_listener' } = {}) {
    const line = String(text ?? '').trim();
    if (!line) return null;
    const entry = { text: line, at: this.now(), attempts, reason };
    this.entries.push(entry);
    while (this.entries.length > this.cap) this.entries.shift();
    return entry;
  }
  // Take everything still fresh for replay; expired lines drop
  // (their text fallback already posted in the channel chat).
  takeAll() {
    const cutoff = this.now() - this.ttlMs;
    const fresh = this.entries.filter(e => e.at >= cutoff);
    const expired = this.entries.length - fresh.length;
    this.entries = [];
    return { entries: fresh, expired };
  }
  clear() {
    const n = this.entries.length;
    this.entries = [];
    return n;
  }
  get size() { return this.entries.length; }
}

// Doubling safety net (Jason 2026-12-22: "she is doubling
// everything said"): streamed sentences speak live, and any
// path that then re-speaks the same chunk (final-reply prefix
// strip miss, duplicate host tab generation, replay) must not
// reach the channel twice. Chunk-level, voice-tagged, 25s
// window; an interrupt clears it so a deliberately re-asked
// line still speaks. Exact normalized text only — a genuinely
// new sentence is never suppressed.
export class RecentSpeechDedupe {
  constructor({ windowMs = 25000, now = () => Date.now() } = {}) {
    this.windowMs = windowMs; this.now = now;
    this.seen = new Map(); // key -> at
    this.entries = []; // {voice, words, at} fuzzy layer
  }
  key(text, voice) {
    return (voice || 'facilitator') + '\n' + String(text || '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  filterWithDropped(chunks, voice) {
    const kept = [], dropped = [];
    const at = this.now();
    for (const [k, t] of this.seen)
      if (at - t > this.windowMs) this.seen.delete(k);
    this.entries = this.entries.filter(
      e => at - e.at <= this.windowMs);
    for (const c of chunks || []) {
      // Sentence-level (live 23:38 repeating herself): a
      // streamed opening sentence reappears inside the
      // final paragraph unit, so exact-chunk dedupe missed
      // it. Drop already-spoken sentences from the unit,
      // keep the rest; short interjections never dedupe.
      const sents = String(c || '').match(
        /[^.!?]+[.!?]+["'\u201d\u2019)]?\s*|[^.!?]+$/g)
        ?.map(x => x.trim()).filter(Boolean) || [c];
      const fresh = [];
      for (const sent of sents) {
        const k = this.key(sent, voice);
        const words = k.split('\n')[1]?.split(' ')
          .filter(Boolean).length || 0;
        const sentWords = normWords(sent);
        if (words >= 1 && (this.seen.has(k) ||
            this.entries.some(e => e.voice ===
              (voice || 'facilitator') &&
              nearDuplicateSentence(sentWords, e.words)))) {
          dropped.push(sent); continue;
        }
        if (words >= 1) {
          this.seen.set(k, at);
          this.entries.push({ voice: voice || 'facilitator',
            words: sentWords, at });
        }
        fresh.push(sent);
      }
      if (fresh.length) kept.push(fresh.join(' '));
    }
    return { kept, dropped };
  }
  // Echo check: transcript that mostly repeats a recently
  // spoken chunk is the bot hearing itself through speakers,
  // not a person — routing it interrupts queued speech and
  // generates a reply to itself. Token overlap >= 70% of the
  // transcript's distinct tokens (min 4) against one chunk.
  isEcho(text, opts = {}) {
    // Over-bot: mangled speaker echo overlaps less; a
    // missed echo barges in and cuts the reply off
    // (live cutoffs 2026-12-23). Lower bar only while
    // the bot is actually speaking.
    const singleBar = opts.overBot ? 0.5 : 0.7;
    const unionBar = opts.overBot ? 0.6 : 0.8;
    const toks = [...new Set(String(text || '').toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
      .filter(t => t.length > 2))];
    const at = this.now();
    const union = new Set();
    for (const [k, t] of this.seen) {
      if (at - t > this.windowMs) continue;
      for (const w of (k.split('\n')[1]?.split(' ') || []))
        union.add(w);
    }
    // Short echo fragment over the bot ("turning point
    // tonight" from her own sentence) used to pass as a
    // human line: every content token just spoken, while
    // she is speaking, is echo. Explicit interrupts are
    // checked by the caller before this gate matters.
    if (toks.length < 4)
      return !!(opts.overBot && toks.length >= 2 &&
        toks.every(x => union.has(x)));
    for (const [k, t] of this.seen) {
      if (at - t > this.windowMs) continue;
      const spoken = new Set(k.split('\n')[1]?.split(' ') || []);
      for (const w of spoken) union.add(w);
      const hit = toks.filter(x => spoken.has(x)).length;
      if (hit / toks.length >= singleBar) return true;
    }
    // Paragraph units (live 23:52 cut-off): speaker echo of
    // a whole paragraph transcribes as several sentences,
    // so it matches no ONE stored sentence at 70% — it was
    // routed as a human barge/new ask and interrupted the
    // bot's own reply. Long transcripts that are almost
    // entirely words the bot just said (union of recent
    // sentences) are echo. Short interjections keep the
    // single-sentence test only, so a real follow-up that
    // reuses topic words is never swallowed here.
    if (toks.length >= 8) {
      const hit = toks.filter(x => union.has(x)).length;
      if (hit / toks.length >= unionBar) return true;
    }
    return false;
  }
  // Returns chunks not spoken recently; marks the kept ones.
  filter(chunks, voice) {
    const at = this.now();
    for (const [k, t] of this.seen)
      if (at - t > this.windowMs) this.seen.delete(k);
    const kept = [];
    for (const c of chunks || []) {
      const k = this.key(c, voice);
      if (!k.endsWith('\n') && this.seen.has(k)) continue;
      this.seen.set(k, at); kept.push(c);
    }
    return kept;
  }
  clear() { this.seen.clear(); this.entries = []; }
}
