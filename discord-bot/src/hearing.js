// Discord hearing core (2026-12-22): pure/testable pieces for
// local Whisper STT. bot.js receives per-user Opus, prism-media
// decodes to 48 kHz stereo s16le PCM; here that becomes the
// 16 kHz mono WAV whisper.cpp wants, transcripts are cleaned of
// known silence hallucinations, and utterance energy/duration
// gates keep coughs/clicks from waking the facilitator.
// Audio is transcribed on the bot PC and never stored: bot.js
// writes a temp WAV, transcribes, deletes it. Words never logged.

export function hearingEnabled(env = process.env) {
  return !/^(0|false|off|no)$/i.test(
    String(env.CAPADES_DISCORD_HEARING ?? '1').trim());
}

// 48 kHz stereo s16le -> 16 kHz mono s16le WAV buffer.
// Downmix then average each 3-frame group (cheap anti-aliasing;
// Discord speech is band-limited well under 8 kHz already).
export function pcm48StereoToWav16Mono(pcm) {
  const frames = Math.floor(pcm.length / 4);
  const outFrames = Math.floor(frames / 3);
  const samples = new Int16Array(outFrames);
  let peak = 0, sumSq = 0;
  for (let i = 0; i < outFrames; i++) {
    let acc = 0;
    for (let j = 0; j < 3; j++) {
      const f = (i * 3 + j) * 4;
      acc += (pcm.readInt16LE(f) + pcm.readInt16LE(f + 2)) / 2;
    }
    const sample = Math.max(-32768, Math.min(32767,
      Math.round(acc / 3)));
    samples[i] = sample;
    peak = Math.max(peak, Math.abs(sample));
    sumSq += sample * sample;
  }
  // Quiet-mic normalization + silence padding: whisper
  // returns empty on low-level or edge-clipped short
  // utterances (live 23:21 empty_transcript with real
  // opus/pcm bytes). Scale peak toward 12000 (cap 8x so
  // noise stays noise), pad 200ms each side.
  const gain = peak > 0 && peak < 12000
    ? Math.min(8, 12000 / peak) : 1;
  const padFrames = 3200; // 200ms at 16kHz
  const data = Buffer.alloc((outFrames + padFrames * 2) * 2);
  for (let i = 0; i < outFrames; i++) {
    const v = Math.max(-32768, Math.min(32767,
      Math.round(samples[i] * gain)));
    data.writeInt16LE(v, (i + padFrames) * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8); header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22); header.writeUInt32LE(16000, 24);
  header.writeUInt32LE(32000, 28); header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34); header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return {
    wav: Buffer.concat([header, data]),
    durationMs: Math.round(outFrames / 16),
    peak,
    rms: outFrames ? Math.sqrt(sumSq / outFrames) : 0,
  };
}

// Too short / too quiet to be a spoken turn (click, cough, echo
// tail). Real speech at Discord levels clears these easily.
export function utteranceWorthTranscribing({ durationMs, peak, rms }) {
  return durationMs >= 250 && peak >= 400 && rms >= 50;
}

const HALLUCINATIONS = new Set([
  'thank you', 'thank you so much', 'thanks', 'thanks for watching',
  'thank you for watching', 'thanks for listening',
  'thank you for listening', 'please subscribe', 'subscribe',
  'like and subscribe', 'please like and subscribe',
  'see you next time', 'see you in the next video',
  'subtitles by the amara org community', 'amara org',
  'copyright', 'all rights reserved', 'you', 'bye', 'okay', 'ok',
  'blank audio', 'silence', 'music', 'applause', 'laughter',
  'foreign', 'speaking foreign language',
]);
// Whisper loop-back (live 2026-12-23 12:20 CST): one
// Discord utterance transcribed as the same full sentence
// ~10 times inside a single transcript entry. The old
// guard only caught 1-2 unique words. Collapse a run of
// >=3 consecutive identical sentences (plus a trailing
// partial prefix of it) to one; a deliberate double
// repeat for emphasis survives. Also collapse a word
// cycle repeated >=3 times covering most of the text
// (no-punctuation loop).
export function collapseRepeatedSentences(text) {
  const sents = String(text || '').match(
    /[^.!?]+[.!?]+["'\u201d\u2019)]?\s*|[^.!?]+$/g)
    ?.map(x => x.trim()).filter(Boolean) || [];
  if (sents.length >= 3) {
    const key = s => s.toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim();
    const out = [];
    for (let i = 0; i < sents.length;) {
      let j = i + 1;
      while (j < sents.length &&
          key(sents[j]) === key(sents[i])) j++;
      const run = j - i;
      if (run >= 3) {
        out.push(sents[i]);
        // Trailing partial prefix of the looped sentence
        // is loop tail, not new speech.
        if (j < sents.length &&
            key(sents[i]).startsWith(key(sents[j])) &&
            key(sents[j]).split(' ').length >= 3)
          j++;
      } else out.push(...sents.slice(i, j));
      i = j;
    }
    if (out.length < sents.length) return out.join(' ');
  }
  const words = String(text || '').trim().split(/\s+/)
    .filter(Boolean);
  const bare = words.map(w => w.toLowerCase()
    .replace(/[^a-z0-9]+/g, ''));
  for (let p = 4; p <= 20 && p * 3 <= words.length; p++) {
    const cycle = bare.slice(0, p).join(' ');
    let covered = 0;
    while (covered + p <= words.length &&
        bare.slice(covered, covered + p).join(' ') ===
          cycle) covered += p;
    if (covered >= p * 3 &&
        covered / words.length >= 0.8)
      return words.slice(0, p).join(' ');
  }
  return String(text || '');
}
export function cleanTranscript(raw) {
  let text = String(raw ?? '')
    .replace(/\[[^\]]*\]/g, ' ')       // [BLANK_AUDIO] etc.
    .replace(/\([^)]*\)/g, ' ')        // (music) etc.
    .replace(/\s+/g, ' ')
    .trim();
  const bare = text.toLowerCase().replace(/[^a-z ]/g, '')
    .replace(/\s+/g, ' ').trim();
  if (!bare || HALLUCINATIONS.has(bare)) return '';
  // Whisper loop hallucination: same short phrase repeated.
  const words = bare.split(' ');
  if (words.length >= 6 &&
      new Set(words).size <= 2) return '';
  // Trailing stock hallucination glued to real speech
  // ("...that is my point. Thank you for watching."):
  // strip only a final known-stock sentence, never words
  // a person plausibly ended on in context-free form.
  const sents = collapseRepeatedSentences(text)
    .match(/[^.!?]+[.!?]+["'\u201d\u2019)]?\s*|[^.!?]+$/g)
    ?.map(x => x.trim()).filter(Boolean) || [];
  while (sents.length > 1) {
    const last = sents[sents.length - 1].toLowerCase()
      .replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
    if (!HALLUCINATIONS.has(last)) break;
    sents.pop();
  }
  return sents.join(' ').slice(0, 1000);
}
// Invented-line gate (live 2026-12-23 15:27: transcript
// "invents things that were never said"): Whisper on
// noise/echo tails returns fluent sentences at impossible
// speaking rates for the captured audio. Real speech is
// ~2-3.5 words/sec; allow fast talk + endpoint trimming,
// drop only physically implausible density. Short
// interjections ("stop", "wait") always pass.
export function transcriptPlausible(text, durationMs) {
  const words = String(text || '').trim().split(/\s+/)
    .filter(Boolean).length;
  if (words <= 2) return true;
  const sec = Math.max(0, Number(durationMs) || 0) / 1000;
  if (!sec) return true;
  return words <= Math.max(4, sec * 5 + 2);
}

// Whisper encoder cost is set by audio context (1500 = the
// full 30s window), not utterance length: a 1.2s utterance
// paid full-window encode, stt_ms 1000-1600 live 23:27.
// Size the context to the utterance. Floor 192 (~3.84s
// window, still covers a short turn plus its 400ms padding):
// the old 512 floor (~10.2s) made every short turn encode
// double the positions it needed. Verified 2026-12-22:
// whisper-server (pinned v1.7.4) parses the audio_ctx form
// field in get_req_parameters and applies it per request,
// so this is not a CLI-only knob. Cap 1500.
export function whisperAudioCtx(durationMs) {
  const sec = Math.max(0, Number(durationMs) || 0) / 1000;
  return Math.min(1500, Math.max(160,
    Math.ceil((sec + 1.0) / 30 * 1500)));
}

// Adaptive endpoint (latency, Jason 2026-12-22 23:55: still
// 6-10s to first audio; flat 550ms silence was ~1/12 of
// it). The receiver subscription ends after the FAST
// silence; this decides whether that silence ends the turn
// or holds it open for a continuation (total slow silence
// ~700ms) when the ending looks unfinished. Fast when:
// over the bot (barge safety: interrupt sooner, the
// transcript echo check still guards self-interruption),
// loud speech, or a sentence-final energy decay (tail RMS
// well under utterance RMS). Hold when short, quiet, or
// cut off at full level — those are mid-thought pauses.
export function endpointDecision({ durationMs, peak,
    tailRatio, overBot }) {
  if (overBot) return { fast: true, reason: 'over_bot' };
  // Sub-700ms bursts ("If you" at 350ms, live 15:52) MUST
  // always hold for continuation — even when loud with a
  // soft tail decay (natural inter-word breath/drop). Only
  // over-bot barge-in fast-cuts a short fragment.
  if (durationMs < 700)
    return { fast: false, reason: 'short', holdMs: 760 };
  const decayed = tailRatio !== null &&
    tailRatio !== undefined && tailRatio <= 0.55;
  if (durationMs >= 700 && decayed)
    return { fast: true, reason: 'sentence_decay' };
  // Loud WITHOUT decay is a mid-sentence pause at full
  // level, not a finished turn: hold instead; only a
  // decayed >=700ms ending (or over-bot barge) is fast.
  if (peak < 2500)
    return { fast: false, reason: 'quiet', holdMs: 560 };
  return { fast: false, reason: 'no_decay', holdMs: 560 };
}

// Tail-vs-whole RMS ratio of 48kHz stereo s16le PCM chunks
// (sampled, mono mix of left channel is enough for a ratio).
export function pcmTailRatio(chunks, tailMs = 250) {
  let totalSq = 0, totalN = 0;
  for (const c of chunks)
    for (let i = 0; i + 1 < c.length; i += 16) {
      const v = c.readInt16LE(i);
      totalSq += v * v; totalN += 1;
    }
  if (!totalN) return null;
  const tailBytes = Math.round(tailMs * 192);
  let tailSq = 0, tailN = 0, seen = 0;
  for (let k = chunks.length - 1; k >= 0 && seen < tailBytes;
      k--) {
    const c = chunks[k];
    for (let i = c.length - 4; i >= 0 && seen < tailBytes;
        i -= 16) {
      const v = c.readInt16LE(i);
      tailSq += v * v; tailN += 1; seen += 16;
    }
  }
  if (!tailN) return null;
  const whole = Math.sqrt(totalSq / totalN);
  return whole > 0
    ? Math.sqrt(tailSq / tailN) / whole : null;
}
export function whisperArgs({ model, file, threads, durationMs }) {
  return ['-m', model, '-f', file, '-l', 'en',
    '-nt', '-np', '-t', String(threads || 4),
    '--no-fallback', '-bs', '1', '-bo', '1',
    '--audio-ctx', String(whisperAudioCtx(durationMs))];
}

// Frozen-receiver decision (live 2026-12-23 00:43 CST):
// humans:1, bot in channel, not deaf/muted/suppressed,
// perms ok, conn ready, speaking working — and
// speaking_events:0, never. The receiver/DAVE path can
// die silently (missed DAVE transition/epoch, stale
// SSRC map on a reused connection) while playback stays
// healthy, and nothing in the old code ever recreated
// the connection. Pure decision; bot.js owns the rejoin.
// Conservative: only zero-events-ever (or heavy decrypt
// failures) with a human present counts as frozen — a
// human who simply has not spoken yet costs at most one
// brief rejoin per cooldown, never a rejoin loop.
export function receiverFrozenDecision({
    attachAgeMs = 0, speakingEvents = 0,
    lastSpeakingAgoMs = null, humans = 0,
    botSelfDeaf = false, botServerDeaf = false,
    connStatus = 'unknown', decryptFailures = 0,
    udpPackets = null,
    sinceLastRecreateMs = Infinity } = {}) {
  const no = reason => ({ frozen: false, reason });
  if (connStatus !== 'ready') return no('conn_not_ready');
  if (!(humans >= 1)) return no('no_humans');
  if (botSelfDeaf || botServerDeaf) return no('bot_deaf');
  if (sinceLastRecreateMs < 600000) return no('cooldown');
  if (speakingEvents === 0 && decryptFailures >= 5 &&
      attachAgeMs >= 30000)
    return { frozen: true, reason: 'decrypt_failures' };
  // Raw UDP proof (2026-12-23 audit): speaking-start in
  // @discordjs/voice is packet-derived (SpeakingMap
  // .onPacket after parse/decrypt + SSRC->user mapping),
  // and DAVE decrypt drops can be silent (no debug line,
  // discord.js #11441) — decrypt_failures:0 therefore
  // proves nothing. Raw UDP packets arriving with zero
  // speaking events = packets dying in receiver/DAVE/
  // SSRC: recreate FAST (~15s, not 60). Zero UDP packets
  // = Discord is sending the bot nothing (mic muted /
  // push-to-talk / voice-activity threshold / not
  // transmitting): recreating cannot fix that, so never
  // rejoin blind — the status line names it instead.
  // udpPackets null = counter could not bind (library
  // internals moved); fall through to the old 60s rule.
  if (speakingEvents === 0 && udpPackets > 20 &&
      attachAgeMs >= 15000)
    return { frozen: true, reason: 'packets_no_speaking' };
  if (speakingEvents === 0 && udpPackets === 0)
    return no('no_udp_packets');
  if (speakingEvents === 0 && attachAgeMs >= 60000)
    return { frozen: true, reason: 'no_speaking_events' };
  if (decryptFailures >= 20 &&
      (lastSpeakingAgoMs === null ||
        lastSpeakingAgoMs >= 120000) &&
      attachAgeMs >= 120000)
    return { frozen: true, reason: 'decrypt_failures_stale' };
  return no('healthy_or_waiting');
}

// Early barge-in decision (Jason live 2026-12-23 12:46:
// "bot doesn't let herself get interrupted easily... just
// keeps on talking"). Root: the only interrupt was
// transcript-confirmed AFTER the human stopped talking
// (silence endpoint + STT), so a person talking over a
// paragraph unit waited out their own sentence plus
// ~600ms before she yielded; PCM level alone never
// interrupted (speaker echo). Fix: snapshot-transcribe
// the in-progress utterance at ~500ms over the bot (then
// every ~650ms), echo-check the partial, and interrupt
// while the human is still talking. Echo partials match
// recent speech and never interrupt; no partial is routed.
export function earlyBargeDecision({ pcmMs = 0, peak = 0,
    rms = 0, botPlaying = false, botAgeMs = 0,
    checks = 0 } = {}) {
  if (!botPlaying) return { check: false, reason: 'bot_quiet' };
  if (botAgeMs < 150)
    return { check: false, reason: 'bot_just_started' };
  if (checks >= 6) return { check: false, reason: 'check_cap' };
  const dueMs = 350 + checks * 450;
  if (pcmMs < dueMs)
    return { check: false, reason: 'too_short' };
  if (peak < 2000 && rms < 400)
    return { check: false, reason: 'too_quiet' };
  return { check: true, reason: 'snapshot_due' };
}
export function isExplicitInterrupt(text) {
  return /^\s*(stop|wait|hold on|no|hang on|pause)\b/i
    .test(String(text || ''));
}

// Attach the hearing pipeline to one voice connection.
//
// Live failure 2026-12-22 23:06 CST: bot speaking worked, Jason
// speaking in General produced NO hearing logs at all. Root
// causes in the old inline handler, all silent:
//  1. Speaking-start had no log line, and every early return
//     (opted out, no active room, wrong channel, bot member,
//     already streaming) discarded without a word — a filtered
//     log could not distinguish "never fired" from "discarded".
//  2. prism-media was dynamically imported AFTER speaking-start
//     and before subscribe, so early packets were dropped and a
//     short utterance could subscribe after it had ended.
//  3. The per-user stream entry was deleted only on decoder
//     'end'. A subscription that received zero packets (DAVE
//     decrypt drop / SSRC mismatch), an opus/decoder error, or
//     the 30s cap destroying the opus stream never emitted
//     decoder 'end' — the entry leaked and every later
//     speaking-start for that user hit "already streaming" and
//     was silently ignored. One bad first utterance = deaf to
//     that person for the life of the process.
// Fix: subscribe synchronously (decoder factory is preloaded by
// the caller), log speaking start/end and EVERY discard reason
// (counts/durations/bytes only, never words or user ids), and
// finalize exactly once from any terminal path — decoder end,
// opus/decoder error, max-duration cap, no-packet watchdog, or
// inactivity watchdog — always clearing the per-user entry.
export function attachDiscordHearing(conn, channel, deps = {}) {
  const log = deps.log || ((...a) => console.log(...a));
  const error = deps.error || ((...a) => console.error(...a));
  const streams = deps.streams || new Map();
  if (!deps.enabled) {
    if (!conn.__capadesHearingDisabledLogged) {
      conn.__capadesHearingDisabledLogged = true;
      log('discord_hearing_disabled', channel.name,
        'reason:CAPADES_DISCORD_HEARING_off');
    }
    return false;
  }
  if (conn.__capadesHearing) {
    // Re-attach on a reused connection must prove the
    // speaking listener is still registered, not assume
    // it: a dropped handler is exactly "hearing attached"
    // in the log and silence forever after (live
    // 2026-12-23 00:40, no speaking_start at all).
    const start = conn.__capadesHearingStart;
    const end = conn.__capadesHearingEnd;
    const speaking = conn.receiver?.speaking;
    if (speaking && start &&
        !speaking.listeners?.('start')?.includes(start)) {
      speaking.on('start', start);
      log('discord_hearing_listener_reregistered',
        channel.name, 'event:start');
    }
    if (speaking && end &&
        !speaking.listeners?.('end')?.includes(end)) {
      speaking.on('end', end);
      log('discord_hearing_listener_reregistered',
        channel.name, 'event:end');
    }
    conn.__capadesHearingStatus?.();
    return true;
  }
  conn.__capadesHearing = true;
  const silenceMs = deps.silenceMs ?? 320;
  // Adaptive endpoint: silenceMs is the FAST silence; an
  // unfinished-looking ending holds the utterance open this
  // much longer for a continuation (see endpointDecision).
  const graceMs = deps.endpointGraceMs ?? 380;
  // Continuous subscription floor (2026-12-23 cutoff fix):
  // @discordjs/voice AfterSilence at 240-320ms tore down the
  // Opus stream on every short pause, dropping packets during
  // drain and stranding held turns whenever SpeakingMap kept
  // the user active (never re-emitting speaking 'start'). Keep
  // the receiver subscription alive across silence + hold and
  // drive endpointing with an in-stream timer instead.
  const subscribeSilenceMs = deps.subscribeSilenceMs ??
    Math.max(silenceMs + Math.max(graceMs, 800) + 1200, 2600);
  const vadFloor = deps.vadFloor ?? 250;
  const maxMs = deps.maxMs ?? 30000;
  const noPacketMs = deps.noPacketMs ?? 2500;
  log('discord hearing attached in', channel.name,
    'whisper:' + (deps.whisperLabel || 'unknown'),
    `silence_ms:${silenceMs}`, `endpoint_grace_ms:${graceMs}`,
    `subscribe_silence_ms:${subscribeSilenceMs}`,
    `max_ms:${maxMs}`);
  deps.onAttach?.();
  const speakingUsers = () =>
    conn.receiver.speaking.users?.size ?? streams.size;
  // Plain periodic proof hearing is alive (live 2026-12-23
  // 00:40: attached + whisper warm, then NOTHING when Jason
  // spoke — the log could not distinguish bot deafened,
  // bot in a different same-named channel, or receiver
  // never firing). Counts/state only, never names or words:
  // humans:0 while someone speaks = wrong channel;
  // bot_self_deaf:true = deafened; speaking_events frozen
  // with humans present + not deaf = receiver/DAVE.
  const stats = { starts: 0, ends: 0, utterances: 0,
    lastSpeakingAt: 0, attachAt: Date.now(),
    // Raw inbound UDP count (null = could not bind to
    // the library's UDP socket; unknown, never read as
    // zero) + SSRC-map updates from voice-gateway
    // speaking opcodes. Counts only, never payloads:
    // udp_packets:0 while someone talks = Discord sends
    // the bot nothing (mic/PTT/VAD/not transmitting);
    // udp_packets climbing + speaking_events:0 = packets
    // die in DAVE decrypt / SSRC mapping. This is the
    // discriminator every 2026-12-23 log paste lacked.
    udpPackets: null, ssrcUpdates: 0 };
  let boundUdp = null;
  const bindPacketCounter = () => {
    try {
      const udp = conn.state?.networking?.udp;
      if (udp && udp !== boundUdp &&
          typeof udp.on === 'function') {
        boundUdp = udp;
        if (stats.udpPackets === null) stats.udpPackets = 0;
        udp.on('message', () => { stats.udpPackets += 1; });
      }
    } catch { /* counter is proof, never a blocker */ }
  };
  bindPacketCounter();
  try {
    conn.receiver?.ssrcMap?.on?.('update',
      () => { stats.ssrcUpdates += 1; });
  } catch { /* as above */ }
  // bot.js frozen-receiver watchdog reads this; counts
  // only, never words or ids.
  conn.__capadesHearingStats = () => ({ ...stats });
  const logStatus = () => {
    let snap = {};
    try { snap = deps.channelSnapshot?.() || {}; }
    catch { snap = {}; }
    if (snap.botSelfDeaf)
      deps.ensureUndeafened?.('status');
    log('discord_hearing_status', channel.name,
      'channel_id_tail:' + String(channel.id || '').slice(-4),
      'conn:' + (snap.connStatus || conn.state?.status ||
        'unknown'),
      `humans:${snap.humans ?? 'unknown'}`,
      `listeners:${snap.listeners ?? 'unknown'}`,
      `deafened:${snap.deafenedHumans ?? 'unknown'}`,
      `humans_muted:${snap.mutedHumans ?? 'unknown'}`,
      'bot_in_channel:' + (snap.botInChannel ?? 'unknown'),
      'bot_self_deaf:' + (snap.botSelfDeaf ?? 'unknown'),
      'bot_server_deaf:' + (snap.botServerDeaf ?? 'unknown'),
      `speaking_events:${stats.starts}`,
      `speaking_ends:${stats.ends}`,
      `utterances:${stats.utterances}`,
      `streams:${streams.size}`,
      `attach_age_ms:${Date.now() - stats.attachAt}`,
      'decrypt_failures:' +
        (deps.decryptFailures?.() ?? 'unknown'),
      'udp_packets:' + (stats.udpPackets ?? 'unknown'),
      `ssrc_updates:${stats.ssrcUpdates}`,
      'last_speaking_ago_ms:' + (stats.lastSpeakingAt
        ? Date.now() - stats.lastSpeakingAt : 'never'));
  };
  conn.__capadesHearingStatus = logStatus;
  logStatus();
  const statusMs = deps.statusMs ?? 30000;
  const statusTimer = statusMs > 0
    ? setInterval(logStatus, statusMs) : null;
  statusTimer?.unref?.();
  conn.on?.('stateChange', (oldState, newState) => {
    // Networking (and its UDP socket) is replaced on
    // reconnect/reconfigure; rebind the raw counter.
    bindPacketCounter();
    if (newState?.status !== 'destroyed') return;
    conn.__capadesHearing = false;
    conn.__capadesHearingStats = null;
    clearInterval(statusTimer);
    for (const state of [...streams.values()])
      state.finalize('connection_destroyed', { transcribe: false });
    log('discord_hearing_detached', channel.name,
      'reason:connection_destroyed',
      `speaking_events:${stats.starts}`);
  });
  const onSpeakingEnd = () => {
    stats.ends += 1;
    log('discord_hearing_speaking_end', channel.name,
      `users:${speakingUsers()}`, `streams:${streams.size}`);
  };
  conn.__capadesHearingEnd = onSpeakingEnd;
  conn.receiver.speaking.on('end', onSpeakingEnd);
  const onSpeakingStart = userId => {
    stats.starts += 1;
    stats.lastSpeakingAt = Date.now();
    log('discord_hearing_speaking_start', channel.name,
      `users:${speakingUsers()}`, `streams:${streams.size}`);
    const discard = reason => log('discord_hearing_discard',
      channel.name, 'reason:' + reason,
      `streams:${streams.size}`);
    if (userId === deps.selfId?.()) return discard('self');
    if (deps.optOuts?.has(userId)) return discard('opted_out');
    if (streams.has(userId)) {
      // Speaking-start flaps during continuous speech
      // (live 23:27: restart-finalize every ~420ms,
      // fragmenting one sentence into micro-utterances
      // that superseded each other's replies). A live
      // stream with recent packets EXTENDS: same
      // subscription, same utterance. Only a truly dead
      // stream (no packets inside the extend window)
      // restart-finalizes and resubscribes.
      const existing = streams.get(userId);
      // Held by the adaptive endpoint: if the subscription is
      // still live (continuous in-stream hold), simply cancel
      // the hold timer and keep capturing on the same stream;
      // otherwise resubscribe into the SAME utterance.
      if (existing.held && !existing.finalized) {
        log('discord_hearing_endpoint_resume', channel.name,
          `streams:${streams.size}`,
          `pcm_ms:${Math.round(existing.pcmBytes / 192)}`,
          'mode:' + (existing.streamAlive
            ? 'in_stream_speaking' : 'resubscribe'));
        if (existing.streamAlive && existing.resumeInStream?.())
          return;
        if (existing.resume?.()) return;
        existing.finalize('restarted');
      }
      const extendMs = deps.extendWindowMs ?? 2000;
      if (existing.opusPackets > 0 &&
          Date.now() - (existing.lastPacketAt || 0) < extendMs) {
        log('discord_hearing_extend', channel.name,
          `streams:${streams.size}`,
          `opus_packets:${existing.opusPackets}`);
        existing.extend?.();
        return;
      }
      log('discord_hearing_restart', channel.name,
        `streams:${streams.size}`);
      existing.finalize('restarted');
    }
    const ctx = deps.activeCtx?.();
    if (!ctx) return discard('no_active_room');
    if (deps.backupChannelId?.() !== channel.id)
      return discard('wrong_channel');
    const member = deps.memberFor?.(userId, channel);
    if (member?.user?.bot) return discard('bot_member');
    let opus, decoder;
    try {
      // Subscribe FIRST, synchronously, in the speaking-start
      // tick — packets arriving before a subscription exists
      // are dropped by the receiver.
      opus = conn.receiver.subscribe(userId, {
        end: { behavior: deps.afterSilenceBehavior,
          duration: subscribeSilenceMs },
      });
      decoder = deps.createDecoder();
    } catch (e) {
      error('discord_hearing_subscribe_failed:', e.message);
      return discard('subscribe_failed');
    }
    const started = Date.now();
    // Over-bot is judged at utterance START, not finalize:
    // a barge whose speaker keeps talking until the bot
    // finishes must still drop the queued remainder, and
    // an echo utterance that started over the bot must be
    // recognised as over-bot even if it finalizes in the
    // gap after the chunk ends.
    const botAtStart = deps.botSpeaking?.() || {};
    const chunks = [];
    const state = {
      started, opusPackets: 0, opusBytes: 0, pcmBytes: 0,
      lastPacketAt: 0, lastVoiceAt: 0, heardVoice: false,
      held: false, streamAlive: true, graceTimer: null,
      endpointTimer: null,
      barged: false, finalized: false, finalize: null, peak: 0,
      sumSq: 0, samples: 0, earlyChecks: 0,
      earlyInFlight: false,
    };
    streams.set(userId, state);
    let capTimer = null, watchdog = null;
    const armWatchdog = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        if (state.opusPackets === 0)
          state.finalize('no_packets', { transcribe: false });
        else
          state.finalize('inactivity');
      }, state.opusPackets === 0
        ? noPacketMs : subscribeSilenceMs + 2000);
      watchdog.unref?.();
    };
    const clearEndpointTimer = () => {
      if (state.endpointTimer) {
        clearTimeout(state.endpointTimer);
        state.endpointTimer = null;
      }
    };
    const armEndpointTimer = () => {
      clearEndpointTimer();
      if (state.finalized || state.held || !(silenceMs > 0))
        return;
      state.endpointTimer = setTimeout(() => {
        state.endpointTimer = null;
        if (!state.finalized && !state.held &&
            state.pcmBytes > 0)
          onSilenceEnd({ streamAlive: state.streamAlive });
      }, silenceMs);
      state.endpointTimer.unref?.();
    };
    state.finalize = (reason, { transcribe = true } = {}) => {
      if (state.finalized) return;
      state.finalized = true;
      state.held = false;
      state.streamAlive = false;
      clearTimeout(capTimer);
      clearTimeout(watchdog);
      clearTimeout(state.graceTimer);
      clearEndpointTimer();
      // Endpoint stage: last speech packet -> finalize.
      // This is the silence the turn actually waited.
      const endpointMs = state.lastPacketAt
        ? Date.now() - state.lastPacketAt : silenceMs;
      streams.delete(userId);
      stats.utterances += 1;
      try { opus.destroy?.(); } catch { /* already gone */ }
      try { decoder.destroy?.(); } catch { /* already gone */ }
      log('discord_hearing_utterance', channel.name,
        'reason:' + reason,
        `duration_ms:${Date.now() - started}`,
        `opus_packets:${state.opusPackets}`,
        `opus_bytes:${state.opusBytes}`,
        `pcm_bytes:${state.pcmBytes}`,
        `streams:${streams.size}`);
      if (!transcribe || state.pcmBytes === 0) {
        if (state.pcmBytes === 0 && reason !== 'no_packets')
          discard('no_audio_captured');
        return;
      }
      // Speech over the bot is transcribed first; only a
      // non-echo transcript interrupts (transcript-confirmed
      // barge-in). Pre-discarding short utterances as echo
      // ate real interjections, and PCM-level barge fired
      // on speaker echo (live 23:21 peak:8672).
      const bot = deps.botSpeaking?.() || {};
      const overBot = botAtStart.playing ||
        (bot.playing && started < bot.until);
      (async () => {
        try {
          const sttStarted = Date.now();
          const text = await deps.transcribePcm(
            Buffer.concat(chunks));
          const sttMs = Date.now() - sttStarted;
          if (!text) return discard('empty_transcript');
          if (deps.isEchoTranscript?.(text, overBot)) {
            // Bot hearing itself through speakers: routing
            // this interrupts queued fragments and replies
            // to itself (live 2026-12-22 msgs not spoken).
            log('discord_hearing_discard', channel.name,
              'reason:echo_transcript',
              `chars:${text.length}`);
            return;
          }
          if (overBot && !state.barged &&
              (text.trim().split(/\s+/).length >= 2 ||
               isExplicitInterrupt(text))) {
            state.barged = true;
            log('discord_hearing_barge_in', channel.name,
              'reason:transcript_confirmed',
              `chars:${text.length}`);
            deps.interruptSpeech?.('barge_in_transcript');
          }
          if (/^\s*(opt out|stop listening)\b/i.test(text)) {
            deps.optOuts?.add(userId);
            log('discord_hearing_opted_out');
            return; // opt-out words never routed/transcribed
          }
          const liveCtx = deps.activeCtx?.();
          if (!liveCtx) return discard('room_gone');
          const result = await deps.handleVoice(liveCtx, {
            text, userId,
            // Silence-ended = one complete utterance; the
            // poller must not debounce it 800ms waiting for
            // fragments that are not coming (live 23:43:
            // fragments:1 waited_ms:801). Restarted/max
            // fragments keep the coalesce debounce.
            complete: reason === 'silence' ||
              reason === 'silence_held' ||
              reason === 'inactivity',
            // Stage stamps for the first-audio breakdown
            // (bot.js logs the sum when audio starts).
            stage: { endpointMs, sttMs,
              speechEndAt: state.lastPacketAt || null },
            name: member?.displayName ||
              member?.user?.username || null,
          });
          log('discord_hearing_routed', channel.name,
            `chars:${text.length}`,
            'ok:' + (result?.ok ?? result?.pending ?? 'unknown'),
            ...(result?.reason
              ? ['reason:' + result.reason] : []));
        } catch (e) {
          error('discord_hearing_failed:', e.message);
        }
      })();
    };
    state.extend = () => armWatchdog();
    capTimer = setTimeout(
      () => state.finalize('max_duration'), maxMs);
    capTimer.unref?.();
    armWatchdog();
    // Fast silence reached: end the turn now, or hold it
    // open for a continuation (adaptive endpoint). When the
    // subscription is still live (in-stream silence), keep
    // listening continuously without tearing down Opus so the
    // very first continuation packet resumes with zero drop
    // and zero dependence on SpeakingMap re-firing start.
    const onSilenceEnd = ({ streamAlive = false } = {}) => {
      if (state.finalized) return;
      clearEndpointTimer();
      if (!streamAlive) state.streamAlive = false;
      if (state.held) return;
      const bot = deps.botSpeaking?.() || {};
      const decision = graceMs > 0
        ? endpointDecision({
            durationMs: state.pcmBytes / 192,
            peak: state.peak,
            tailRatio: pcmTailRatio(chunks),
            overBot: !!(botAtStart.playing || bot.playing),
          })
        : { fast: true, reason: 'grace_off' };
      const holdMs = Math.max(graceMs,
        decision.holdMs || 0);
      log('discord_hearing_endpoint', channel.name,
        'decision:' + (decision.fast ? 'fast' : 'hold'),
        'reason:' + decision.reason,
        `pcm_ms:${Math.round(state.pcmBytes / 192)}`,
        `peak:${state.peak}`,
        `silence_ms:${silenceMs}`,
        'stream_alive:' + (streamAlive ? 'true' : 'false'),
        ...(decision.fast ? []
          : [`grace_ms:${holdMs}`]));
      if (decision.fast) return state.finalize('silence');
      state.held = true;
      clearTimeout(watchdog);
      state.graceTimer = setTimeout(
        () => state.finalize('silence_held'), holdMs);
      state.graceTimer.unref?.();
    };
    state.resumeInStream = () => {
      if (state.finalized || !state.streamAlive) return false;
      clearTimeout(state.graceTimer);
      state.graceTimer = null;
      state.held = false;
      armWatchdog();
      armEndpointTimer();
      return true;
    };
    // Resume a held utterance whose subscription ended: new
    // subscription, same chunks/state. Returns false if
    // subscribe failed (caller restart-finalizes held audio).
    state.resume = () => {
      clearTimeout(state.graceTimer);
      state.graceTimer = null;
      state.held = false;
      state.streamAlive = true;
      try {
        const o = conn.receiver.subscribe(userId, {
          end: { behavior: deps.afterSilenceBehavior,
            duration: subscribeSilenceMs },
        });
        wireSegment(o, deps.createDecoder());
      } catch (e) {
        state.streamAlive = false;
        error('discord_hearing_resume_failed:', e.message);
        return false;
      }
      armWatchdog();
      return true;
    };
    const maybeEarlyBarge = () => {
      if (!deps.bargeEnabled || state.barged ||
          state.finalized || state.earlyInFlight) return;
      const bot = deps.botSpeaking?.() || {};
      const rms = state.samples
        ? Math.sqrt(state.sumSq / state.samples) : 0;
      const decision = earlyBargeDecision({
        pcmMs: state.pcmBytes / 192, peak: state.peak, rms,
        botPlaying: !!bot.playing,
        botAgeMs: bot.since ? Date.now() - bot.since : 0,
        checks: state.earlyChecks });
      if (!decision.check) return;
      state.earlyChecks += 1;
      state.earlyInFlight = true;
      const snapshot = Buffer.concat(chunks.slice());
      const pcmMs = Math.round(state.pcmBytes / 192);
      (async () => {
        try {
          const text = await deps.transcribePcm(snapshot);
          if (state.finalized || state.barged) return;
          const words = String(text || '').trim()
            .split(/\s+/).filter(Boolean).length;
          if (!text || words < 2) {
            log('discord_hearing_barge_early_check',
              channel.name, 'result:inconclusive',
              `pcm_ms:${pcmMs}`, `chars:${text?.length || 0}`);
            return;
          }
          if (deps.isEchoTranscript?.(text, true)) {
            log('discord_hearing_barge_early_check',
              channel.name, 'result:echo',
              `pcm_ms:${pcmMs}`, `chars:${text.length}`);
            return;
          }
          state.barged = true;
          log('discord_hearing_barge_in', channel.name,
            'reason:early_transcript_confirmed',
            `pcm_ms:${pcmMs}`, `chars:${text.length}`,
            `peak:${state.peak}`,
            `rms:${Math.round(rms)}`);
          deps.interruptSpeech?.('barge_in_early_transcript');
        } catch (e) {
          log('discord_hearing_barge_early_check',
            channel.name, 'result:stt_failed',
            `pcm_ms:${pcmMs}`);
        } finally { state.earlyInFlight = false; }
      })();
    };
    const wireSegment = (o, d) => {
      opus = o; decoder = d;
      state.streamAlive = true;
      o.on('data', chunk => {
      if (state.finalized) return;
      state.opusPackets += 1;
      state.opusBytes += chunk.length;
      state.lastPacketAt = Date.now();
      if (state.opusPackets === 1)
        log('discord_hearing_first_packet', channel.name,
          `after_ms:${Date.now() - started}`);
      if (state.held && !state.heardVoice) {
        log('discord_hearing_endpoint_resume', channel.name,
          `streams:${streams.size}`,
          `pcm_ms:${Math.round(state.pcmBytes / 192)}`,
          'mode:in_stream_opus');
        state.resumeInStream();
      }
      armWatchdog();
    });
      d.on('data', chunk => {
      if (state.finalized) return;
      state.pcmBytes += chunk.length;
      let chunkPeak = 0;
      for (let i = 0; i + 1 < chunk.length; i += 16) {
        const raw = chunk.readInt16LE(i);
        const v = Math.abs(raw);
        if (v > chunkPeak) chunkPeak = v;
        if (v > state.peak) state.peak = v;
        state.sumSq += raw * raw; state.samples += 1;
      }
      const hasVoice = chunkPeak >= vadFloor;
      if (hasVoice) {
        state.heardVoice = true;
        state.lastVoiceAt = Date.now();
        state.lastPacketAt = state.lastVoiceAt;
      }
      if (state.held && (hasVoice || !state.heardVoice)) {
        log('discord_hearing_endpoint_resume', channel.name,
          `streams:${streams.size}`,
          `pcm_ms:${Math.round(state.pcmBytes / 192)}`,
          'mode:in_stream_pcm');
        state.resumeInStream();
      } else if (!state.held && (hasVoice || !state.heardVoice)) {
        armEndpointTimer();
      }
      maybeEarlyBarge();
      if (state.pcmBytes <= 48000 * 4 * 35) chunks.push(chunk);
      // PCM level alone NEVER interrupts (live 23:52
      // replies cut off): paragraph units play 15-20s
      // continuously, so speaker echo of the bot sustains
      // any duration gate, and every peak threshold tried
      // (900, then 12000 at >=2s) is a guess at Jason's
      // speaker/mic levels that echo eventually clears —
      // the bot barging in on itself. The transcript-
      // confirmed path above is the interrupt: it can tell
      // echo words from human words. Log the candidate
      // (peak/duration only) so the live log proves what
      // level echo actually reaches before any PCM gate
      // is ever re-armed.
      const bot = deps.botSpeaking?.() || {};
      const bargeBytes = 192 * (deps.bargeMs ?? 700);
      if (deps.bargeEnabled && !state.pcmBargeLogged &&
          bot.playing && state.pcmBytes > bargeBytes &&
          state.peak >= 6000 &&
          Date.now() - (bot.since || 0) > 500) {
        state.pcmBargeLogged = true;
        log('discord_hearing_barge_candidate', channel.name,
          `pcm_ms:${Math.round(state.pcmBytes / 192)}`,
          `peak:${state.peak}`,
          'reason:pcm_level_only_transcript_confirms');
      }
    });
      o.on('error', e => {
        error('discord_hearing_opus_error:', e.message,
          `opus_packets:${state.opusPackets}`);
        state.finalize('opus_error');
      });
      d.on('error', e => {
        error('discord_hearing_decode_error:', e.message,
          `pcm_bytes:${state.pcmBytes}`);
        state.finalize('decode_error');
      });
      o.on('end', () => {
        // Decoder normally ends via the pipe; if it does
        // not (destroyed source), finalize here instead
        // of leaking. Held utterances are exempt: their
        // segment ended on purpose, grace/resume governs.
        setTimeout(() => {
          if (!state.held) state.finalize('opus_end');
        }, 250).unref?.();
      });
      d.on('end', () => onSilenceEnd({ streamAlive: false }));
      o.pipe(d);
    };
    wireSegment(opus, decoder);
  };
  conn.__capadesHearingStart = onSpeakingStart;
  conn.receiver.speaking.on('start', onSpeakingStart);
  return true;
}
