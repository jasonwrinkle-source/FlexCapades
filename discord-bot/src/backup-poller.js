// Discord backup facilitator poller (2026-12-22).
//
// Why: LiveKit minutes exhausted, and the YoBiche VM's proxy blocks
// Discord voice UDP — so this half runs on Jason's PC (Docker, direct
// UDP egress) as the backup voice transport. The server half stamps
// assignments transport=discord; this poller claims ONLY those by
// sending worker_kind:'discord' on every assignment_poll, exactly the
// way the LiveKit worker polls (steward-livekit/src/worker.js) but
// with no LiveKit anywhere: an assignment's LiveKit capability /
// livekit_url fields are ignored unread — never exchanged, never
// logged, no join_token call is ever made from here.
//
// What it does per claimed assignment (room+scope):
//   - verbatim director lines: spoken as written into the one
//     configured Discord voice channel (bot.js injects speak(), which
//     is the existing speak/TTS queue; this module stays Discord-free
//     and mock-testable).
//   - typed asks: answered by the injected steward session handler
//     (src/steward-session.js reuses the steward-livekit session core
//     without LiveKit deps) or, with no handler / no answer brain, a
//     plain unavailable answer. Group and start_cue answers are
//     spoken; steward_only answers are NEVER spoken — they post back
//     typed_answer relayed:false for the asker only — except a line
//     the asker explicitly asked the Steward to say to the room
//     (relaySpoken, steward voice; that ask is the consent).
//     Private scopes never speak into the configured channel.
//   - steering notes: forwarded to the session handler (deduped
//     there); with no handler they are kept, unused, never spoken.
//   - cancelled updates: session dropped, onCancel fired (bot leaves
//     voice), later updates for that assignment ignored — no re-pend
//     of a cancelled claim.
//   - dedupe: ask ids and verbatim ids are seen once per session;
//     replays ack server-side (typed_ask_acks) instead of re-answering.
//   - heartbeat: every poll reports running_assignment_ids; an update
//     for a session this process is not running (restart) re-pends
//     the assignment so the next claim restarts it with fresh state.
//   - typed answers post back through a bounded retry outbox, same
//     contract as the LiveKit worker (typed_answer, chunked, steward-
//     alone relayed forced false, words never logged).
//
// Hearing/STT: bot.js transcribes Discord voice locally (Whisper)
// and calls handleVoice() below; transcripts route as group voice
// turns, never steward_only. Recording remains the separate
// consent-gated /townhall record flow. See README "Discord backup".
//
// Chat sync (2026-12-23): whole-room group typed lines and
// spoken facilitator/steward lines mirror to Discord text via
// onRoomChat; Discord text messages enter via handleDiscordText
// as group asks (origin:'discord', never echoed back).
// Anonymous/Veiled, steward_only, private, and control lines
// never cross (src/chat-sync.js is the privacy lock).
import { assertVanillaRoom } from './core.js';
import { BACKUP_SPEECH_VERSION } from './speech-playback.js';
import { isSyncableRoomLine } from './chat-sync.js';

export const DEFAULT_VOICE_TOKEN_URL =
  'https://capades.io/hosted/api/voice-token.php';
export const BACKUP_POLL_MS = 120;
export const UNAVAILABLE_GROUP =
  "Discord voice is connected, but the Steward brain choice " +
  "hasn't reached the bot yet — host, re-pick the Steward " +
  'brain or type once in the room and ask again.';
export const UNAVAILABLE_STEWARD_ONLY =
  "The Discord Steward can't answer yet — the host Steward " +
  "brain choice hasn't reached the bot. Re-pick the Steward " +
  'brain in Voice controls, then ask again. ' +
  'Your question was not relayed.';
export const DORMANT_STEWARD_ONLY =
  'Steward is in voice-transport mode (no separate Steward ' +
  'brain). Speak in Discord or type to the room to reach ' +
  'the facilitator.';

const TYPED_ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const SCOPE_RE = /^(whole|group-[A-Za-z0-9_.:-]{1,40}|private-[A-Za-z0-9_.:-]{1,64})$/;
const CONTROL_AUDIENCES = new Set(
  ['byok_llm_result', 'byok_llm_partial', 'steward_model',
   'topic_context', 'voice_choice']);
const PENDING_TYPED_CAP = 100;
// Acked BYOK generation bound (Jason 2026-12-23 00:14,
// build 0008: llm_ms 4156 yet replies still timed out at
// the 20s watchdog): the host caps generation at 11s, so
// an acked-but-not-streaming turn gets ack + 16s (11s cap
// + delivery grace) before any failure line — never the
// generic bound, which chain-wait/relay pickup may have
// mostly spent before generation even started.
export const ACKED_GENERATION_GRACE_MS = 16000;
// Existing TTS queue caps a line at 600 chars (remainder.js); chunk
// spoken text at sentence boundaries well under that, words intact.
// 160 (was 240): smaller chunks synthesize faster, so first
// audio after an interrupt lands sooner and an orphaned
// pipeline chunk blocks the Kokoro daemon for less time.
const SPEAK_CHUNK_CHARS = 160;

export function chunkForSpeech(text, max = 300,
  opening = true) {
  const clean = String(text ?? '').trim();
  if (!clean) return [];
  // Paragraph units (Jason 23:31): whole short reply as
  // ONE unit; longer replies split by paragraph / sentence
  // groups ~200-300 chars, first unit a short opening
  // sentence group for first-audio latency, never phrase
  // fragments. Synth-next-while-playing hides later synth.
  // First audio fast (live 23:38 synth 10-13s/chunk):
  // opening unit is the first complete sentence (clause
  // cut only if very long), even when the whole reply
  // would fit one paragraph — synth of the opening must
  // not wait on / pay for the whole paragraph. Later
  // units stay paragraph-sized and synth while it plays.
  if (opening && clean.length <= 140) return [clean];
  const firstSent = opening ? clean.match(
    /^[^.!?]+[.!?]+["'\u201d\u2019)]?\s*/)?.[0]?.trim() : null;
  if (firstSent && firstSent.length >= 12 &&
      firstSent.length < clean.length) {
    if (firstSent.length <= 120)
      return [firstSent,
        ...chunkForSpeech(clean.slice(firstSent.length)
          .trim(), max, false)];
    const head = firstSent.slice(0, 104);
    const cut = Math.max(head.lastIndexOf(', '),
      head.lastIndexOf('; '), head.lastIndexOf(' \u2014 '),
      head.lastIndexOf(' - '));
    const at = cut >= 50 ? cut + 1 : head.lastIndexOf(' ');
    if (at >= 50)
      return [firstSent.slice(0, at).trim(),
        ...chunkForSpeech(clean.slice(at).trim(), max, false)];
  }
  if (clean.length <= max) return [clean];
  const paras = clean.split(/\n\s*\n/).map(x => x.trim())
    .filter(Boolean);
  const units = [];
  for (const para of paras) {
    if (para.length <= max) { units.push(para); continue; }
    const sentences = para.match(
      /[^.!?]+[.!?]+["'\u201d\u2019)]?\s*|[^.!?]+$/g)
      ?.map(x => x.trim()).filter(Boolean) || [para];
    for (const sent of sentences) {
      if (sent.length <= max) { units.push(sent); continue; }
      let rest = sent;
      while (rest.length > max) {
        const head = rest.slice(0, max + 4);
        const cut = Math.max(head.lastIndexOf(', '),
          head.lastIndexOf('; '),
          head.lastIndexOf(' \u2014 '),
          head.lastIndexOf(' - '));
        const at = cut >= 120 ? cut + 1
          : head.lastIndexOf(' ');
        if (at < 120) break;
        units.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) units.push(rest);
    }
  }
  const chunks = [];
  let cur = '';
  const push = () => { if (cur) chunks.push(cur); cur = ''; };
  for (const u of units) {
    if (!cur) {
      cur = u;
      // Opening unit stays short: first sentence/paragraph
      // alone if it is already a sane opener.
      if (opening && chunks.length === 0 &&
          cur.length >= 60) push();
      continue;
    }
    if (cur.length < 200 &&
        cur.length + 1 + u.length <= max) {
      cur += ' ' + u;
      if (opening && chunks.length === 0 &&
          cur.length >= 60) push();
    } else { push(); cur = u; }
  }
  push();
  return chunks;
}

// Env contract (operator-supplied, never committed):
//   CAPADES_WORKER_KEY       required to enable; same worker key the
//                            LiveKit worker polls with. Absent = off.
//   CAPADES_VOICE_TOKEN_URL  assignment feed (default capades.io
//                            hosted voice-token.php). CAPADES_
//                            ASSIGNMENT_URL accepted as the LiveKit
//                            worker's name for the same endpoint.
//   DISCORD_VOICE_CHANNEL_ID the one voice channel to speak into, OR
//   DISCORD_GUILD_ID|DISCORD_GUILD_NAME + DISCORD_VOICE_CHANNEL_NAME
//                            (DISCORD_CHANNEL_NAME alias) to resolve
//                            it by name. No selector = do not claim:
//                            speaking into a guessed channel is worse
//                            than not claiming.
//   CAPADES_WORKER_ID        optional base id (default discord-backup)
//   CAPADES_BACKUP_POLL_MS   optional, default 2000
export function resolveBackupConfig(env = {}) {
  const workerKey = String(env.CAPADES_WORKER_KEY || '').trim();
  const url = String(env.CAPADES_VOICE_TOKEN_URL ||
    env.CAPADES_ASSIGNMENT_URL || DEFAULT_VOICE_TOKEN_URL).trim();
  if (!/^https:\/\//.test(url) &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(url))
    throw new Error('CAPADES_VOICE_TOKEN_URL must be https');
  const channelId = String(env.DISCORD_VOICE_CHANNEL_ID || '').trim();
  const guildId = String(env.DISCORD_GUILD_ID || '').trim();
  const guildName = String(env.DISCORD_GUILD_NAME || '').trim();
  const channelName = String(env.DISCORD_VOICE_CHANNEL_NAME ||
    env.DISCORD_CHANNEL_NAME || '').trim();
  const pollMs = Math.max(100,
    Math.floor(Number(env.CAPADES_BACKUP_POLL_MS)) || BACKUP_POLL_MS);
  const stewardBrainEnabled = /^(1|true|yes|on)$/i.test(
    String(env.CAPADES_STEWARD_BRAIN_ENABLED || '').trim()
  );
  const baseId = String(env.CAPADES_WORKER_ID || 'discord-backup')
    .replace(/[^A-Za-z0-9_.:-]/g, '-').slice(0, 40);
  return {
    enabled: !!workerKey,
    workerKey,
    url,
    channelId,
    guildId,
    guildName,
    channelName,
    channelConfigured: !!channelId ||
      (!!channelName && (!!guildId || !!guildName)),
    pollMs,
    stewardBrainEnabled,
    workerId: `${baseId}-${process.pid}-${Date.now().toString(36)}`,
  };
}

function cleanSeats(seats) {
  // Same consent/veil normalization as the LiveKit worker: explicit
  // true only; a Veiled seat's name never rides along.
  const out = {};
  for (const [id, meta] of Object.entries(seats || {})) {
    const veiled = !!(meta && meta.veiled === true);
    const rec = { ...(meta || {}), veiled,
      consentGranted: !!(meta && meta.consentGranted === true) };
    if (veiled) {
      delete rec.name;
      delete rec.nameSharedScopes;
      delete rec.sharedScopes;
      delete rec.nameSharedScope;
    }
    out[id] = rec;
  }
  return out;
}

function typedAsksOf(src) {
  if (!src || typeof src !== 'object') return [];
  const list = src.typed_asks || src.typedAsks ||
    src.private_asks || src.privateAsks ||
    src.typed_questions || src.typedQuestions;
  if (Array.isArray(list)) return list;
  if (src.typed_ask && typeof src.typed_ask === 'object')
    return [src.typed_ask];
  if (src.typed && typeof src.typed === 'object') return [src.typed];
  return [];
}

// A transcript ending on a function word is a cut-off
// fragment, not a turn (live 15:52: "If you" routed as a
// complete ask; the continuation never coalesced). Such
// fragments wait longer for the rest of the sentence and
// their app transcript posts joined, never as the stub.
const INCOMPLETE_END = new Set(('if you i we they he she it ' +
  'the a an and but or so because to of in on for with that ' +
  'this can could would should do does did are is was were ' +
  'my your our their me him her them us as at by from than ' +
  'then when what who how why just like').split(' '));
export function looksIncomplete(text) {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/[,;:]$/.test(t)) return true;
  if (/[.!?]$/.test(t)) return false;
  const words = t.toLowerCase().replace(/[^a-z' ]+/g, ' ')
    .trim().split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  const last = words[words.length - 1];
  // Strong function words end no sentence at any length;
  // weak ones (pronouns etc.) only mark a stub when the
  // fragment is short — "can you hear me" is complete,
  // "If you" is not.
  const STRONG = new Set(('if the a an and but or because ' +
    'to of in on for with that can could would should as at ' +
    'by from than then when').split(' '));
  return STRONG.has(last) ||
    (words.length <= 3 && INCOMPLETE_END.has(last));
}

export class DiscordBackupPoller {
  // speak(text, ctx) -> plan/anything; injected by bot.js (existing
  // speak/TTS queue into the configured channel). sessionHandler is
  // the steward-session adapter (or null). onCancel(ctx) lets bot.js
  // leave voice. fetchImpl/log/timers injected for tests.
  constructor({ config, env = process.env, fetchImpl = null,
    speak = null, sessionHandler = null, onCancel = null,
    onClaim = null, onInterrupt = null, onVoiceChoice = null,
    onRoomChat = null, getDiscordChannels = null,
    verifyDiscordChannel = null, doorbellWaker = null,
    log = (...a) => console.error(...a),
    setIntervalImpl = setInterval, clearIntervalImpl = clearInterval,
    now = () => Date.now(),
    voiceCoalesceMs = 800, voiceCoalesceMaxMs = 4000,
    voiceIncompleteCoalesceMs = 1400,
    voiceCompleteGraceMs = 50,
    turnTimeoutMs = 20000,
    ackedGraceMs = ACKED_GENERATION_GRACE_MS } = {}) {
    this.config = config || resolveBackupConfig(env);
    this.fetchImpl = fetchImpl || ((...a) => fetch(...a));
    this.speakLine = speak;
    this.sessionHandler = sessionHandler;
    this.onCancel = onCancel;
    this.onClaim = onClaim;
    this.onInterrupt = onInterrupt;
    this.onVoiceChoice = onVoiceChoice;
    // Chat sync out (bot.js posts to Discord text). Optional;
    // absent = no sync, voice/typed behavior unchanged.
    this.onRoomChat = onRoomChat;
    // Live Discord channel catalog + 18+ NSFW channel verification.
    this.getDiscordChannels = getDiscordChannels;
    this.verifyDiscordChannel = verifyDiscordChannel;
    // Steward doorbell waker (m134/m135): watches room event log and
    // prods non-self-waking Sage clients to check room_status (doorbell only).
    this.doorbellWaker = doorbellWaker;
    this.lastChannelsHash = null;
    this.lastChannelsSentAt = 0;
    this.log = log;
    this.setIntervalImpl = setIntervalImpl;
    this.clearIntervalImpl = clearIntervalImpl;
    this.now = now;
    this.sessions = new Map(); // room:scope -> ctx
    this.tombstones = new Set(); // room:scope:assignmentId cancelled
    this.pendingTypedAnswers = [];
    this.pendingTypedAskAcks = [];
    this.pendingRepend = []; // {id, at}
    this.background = new Set(); // BYOK turns running off-poll
    this.voiceCoalesceMs = voiceCoalesceMs;
    this.voiceIncompleteCoalesceMs =
      voiceIncompleteCoalesceMs;
    this.voiceCoalesceMaxMs = voiceCoalesceMaxMs;
    this.voiceCompleteGraceMs = voiceCompleteGraceMs;
    this.turnTimeoutMs = turnTimeoutMs;
    this.ackedGraceMs = ackedGraceMs;
    this.voicePending = new Map(); // room:scope:user -> coalesce
    this.since = 0;
    // Millisecond poll cursor (2026-12-23): since/server_time
    // are integer seconds, so a host update (BYOK partial)
    // landing in the same second as the previous 200ms poll
    // compared equal to the cursor and stayed invisible until
    // a later-second update -- partials + result arrived
    // together at generation end. Cursor on since_ms /
    // server_time_ms; since rides along for the server's
    // legacy-row replay fallback and older servers.
    this.sinceMs = 0;
    this.inflight = null;
    this.timer = null;
    this.polls = 0;
    // BYOK brain: the session asks the host browser to generate; the
    // request rides typed_answer (byok_llm_request) and the result
    // returns as a later typed ask. Wire the poster if the handler
    // supports it.
    if (this.sessionHandler?.setByokPoster) {
      this.sessionHandler.setByokPoster((ctx, req) =>
        this.queueExternalAnswer(ctx, {
          id: req.id, seat_id: 'seat-host',
          audience: 'byok_llm_request', answerText: req.payload,
          relayed: false }));
    }
  }

  key(room, scope) { return `${room}:${scope}`; }
  runningAssignmentIds() {
    const ids = [];
    for (const ctx of this.sessions.values())
      if (ctx.assignmentId) ids.push(ctx.assignmentId);
    return ids;
  }

  start() {
    if (this.timer) return this;
    if (!this.config.enabled)
      throw new Error('discord backup not enabled (CAPADES_WORKER_KEY unset)');
    if (!this.config.channelConfigured)
      throw new Error('discord backup channel not configured ' +
        '(DISCORD_VOICE_CHANNEL_ID, or guild + DISCORD_VOICE_CHANNEL_NAME)');
    const tick = () => this.pollOnce()
      .catch(e => this.log('discord_backup_poll_failed',
        String(e.message || e)));
    tick();
    this.timer = this.setIntervalImpl(tick, this.config.pollMs);
    this.timer?.unref?.();
    this.log('discord_backup_polling', this.config.workerId,
      `every:${this.config.pollMs}ms`,
      `speech_build:${BACKUP_SPEECH_VERSION}`);
    return this;
  }

  async stop() {
    if (this.timer) this.clearIntervalImpl(this.timer);
    this.timer = null;
    await Promise.allSettled([...this.background]);
    for (const ctx of this.sessions.values())
      this.sessionHandler?.close?.(ctx);
    this.sessions.clear();
    this.doorbellWaker?.clear?.();
  }

  // Single-flight: a slow poll (LLM turn, TTS) never overlaps the
  // next tick — concurrent callers share the in-flight poll.
  pollOnce() {
    if (this.inflight) return this.inflight;
    this.inflight = this.pollInner()
      .finally(() => { this.inflight = null; });
    return this.inflight;
  }

  async pollInner() {
    let answersPosted = 0;
    if (this.pendingTypedAnswers.length)
      answersPosted += (await this.flushTypedAnswers()).posted;
    const rependIds = this.dueRependIds();
    const askAcks = [...this.pendingTypedAskAcks];
    let discordChannelsPayload = null;
    let discordChannelsHash = null;
    if (typeof this.getDiscordChannels === 'function') {
      try {
        const list = this.getDiscordChannels();
        if (Array.isArray(list) && list.length) {
          const hash = JSON.stringify(list);
          if (hash !== this.lastChannelsHash ||
              this.now() - this.lastChannelsSentAt >= 60000) {
            discordChannelsPayload = list;
            discordChannelsHash = hash;
          }
        }
      } catch (e) {
        this.log('discord_backup_channels_list_failed',
          String(e?.message || e));
      }
    }
    let j;
    try {
      const bodyObj = {
        action: 'assignment_poll',
        worker_kind: 'discord', // claims transport=discord only
        worker_key: this.config.workerKey,
        worker_id: this.config.workerId,
        since: this.since,
        since_ms: this.sinceMs,
        running_assignment_ids: this.runningAssignmentIds(),
        repend_assignment_ids: rependIds,
        typed_ask_acks: askAcks,
      };
      if (discordChannelsPayload)
        bodyObj.discord_channels = discordChannelsPayload;
      const r = await this.fetchImpl(this.config.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(bodyObj),
        signal: AbortSignal.timeout?.(5000),
      });
      if (!r.ok) throw new Error('assignment_poll_http_' + r.status);
      j = await r.json().catch(() => null);
      if (!j || j.ok !== true || !Array.isArray(j.assignments))
        throw new Error('assignment_poll_bad_shape');
      if (discordChannelsHash) {
        this.lastChannelsHash = discordChannelsHash;
        this.lastChannelsSentAt = this.now();
      }
    } catch (e) {
      for (const id of rependIds) this.queueRepend(id);
      throw e; // sessions untouched; next tick retries, heartbeat resumes
    }
    const ackSent = new Set(askAcks);
    this.pendingTypedAskAcks =
      this.pendingTypedAskAcks.filter(a => !ackSent.has(a));
    this.polls += 1;

    /* Cursor advances only after every assignment/update
       in this response applied (Jason, 2026-12-23 00:32:
       ignoring him on 0018/partial-ms-26). Advancing on
       receipt meant one failed apply — or a throw mid-
       batch — skipped that update forever: typed asks /
       BYOK results in it never replayed, so a routed turn
       could wait on a result the cursor had already
       passed. Holding the cursor replays the batch next
       poll; ask/verbatim dedupe absorbs the replay. */
    let applyFailed = false;
    let started = 0, updated = 0, cancelled = 0, skipped = 0;
    for (const a of j.assignments) {
      const res = await this.applyAssignment(a)
        .catch(e => {
          applyFailed = true;
          this.log('discord_backup_assignment_failed',
            a?.room, a?.scope, String(e.message || e));
          return { ok: false, reason: String(e.message || e) };
        });
      if (res.started) started += 1;
      else if (res.updated) updated += 1;
      else if (res.cancelled) cancelled += 1;
      else skipped += 1;
    }
    for (const u of j.updates || []) {
      const res = await this.applyUpdate(u)
        .catch(e => {
          applyFailed = true;
          this.log('discord_backup_update_failed',
            u?.room, u?.scope, String(e.message || e));
          return { ok: false };
        });
      if (res.cancelled) cancelled += 1;
      else if (res.ok) updated += 1;
      else skipped += 1;
    }
    if (applyFailed) {
      this.log('discord_backup_cursor_held',
        `since_ms:${this.sinceMs}`,
        'reason:apply_failed_replay_next_poll');
    } else {
      this.since = j.server_time || this.since;
      this.sinceMs = j.server_time_ms || this.sinceMs;
    }
    // Evict expired / server-deleted zombie sessions (m132):
    // voice-token.php deletes expired rows without emitting a
    // cancelled update; stale rooms staying in this.sessions stole
    // Discord hearing & chat sync from newer active rooms.
    const liveIds = Array.isArray(j.live_assignment_ids)
      ? new Set(j.live_assignment_ids.map(String)) : null;
    const serverSec = Number(j.server_time) || Math.floor(Date.now() / 1000);
    for (const [k, ctx] of [...this.sessions.entries()]) {
      const missingOnServer = liveIds !== null && !applyFailed &&
        ctx.assignmentId && !liveIds.has(String(ctx.assignmentId));
      const expiredLocally = Number(ctx.expiresAt) > 0 &&
        Number(ctx.expiresAt) < serverSec - 15;
      if (missingOnServer || expiredLocally) {
        this.sessions.delete(k);
        this.sessionHandler?.close?.(ctx);
        this.doorbellWaker?.forget?.(ctx.room, ctx.scope);
        this.log('discord_backup_expired', k,
          'reason:' + (missingOnServer ? 'not_live_on_server' : 'ttl_expired'),
          ctx.assignmentId || 'no-assignment-id');
        try { await this.onCancel?.(ctx); }
        catch (e) { this.log('discord_backup_cancel_hook_failed',
          k, String(e.message || e)); }
        cancelled += 1;
      }
    }
    // Steward doorbell tick (m135): off-poll so slow room.php polls never
    // stall assignment_poll; watches event log and prods non-self-waking Sage.
    if (this.doorbellWaker && this.sessions.size > 0) {
      const runDoorbell = Promise.resolve(
        this.doorbellWaker.tick([...this.sessions.values()])
      ).catch(e => this.log('steward_doorbell_tick_failed',
        String(e?.message || e)))
       .finally(() => this.background.delete(runDoorbell));
      this.background.add(runDoorbell);
    }
    // Join retry sweep + state heartbeat: a failed join
    // retries here even if no new assignment/update ever
    // arrives; joined state re-emits every ~20s so the
    // app can tell live from stale.
    for (const ctx of this.sessions.values()) {
      if (ctx.joinState !== 'joined') this.kickJoin(ctx);
      else if (Date.now() - (ctx.discordStateAt || 0) > 20000)
        this.emitDiscordState(ctx, 'joined');
    }
    if (this.pendingTypedAnswers.length)
      answersPosted += (await this.flushTypedAnswers()).posted;
    if (this.polls === 1 || started || updated || cancelled ||
        this.polls % 30 === 0)
      this.log('discord_backup_poll_ok',
        `started:${started}`, `updated:${updated}`,
        `cancelled:${cancelled}`,
        `answers_posted:${answersPosted}`,
        `answers_pending:${this.pendingTypedAnswers.length}`,
        'rooms:' + [...this.sessions.keys()].join(','));
    return { started, updated, cancelled, skipped, answersPosted,
      answersPending: this.pendingTypedAnswers.length,
      serverTime: this.since, serverTimeMs: this.sinceMs };
  }

  // Claim (or fold a duplicate claim into the running session).
  // LiveKit capability fields on the payload are ignored entirely.
  async applyAssignment(a) {
    // No silent gates (Jason 2026-12-23 15:13: hearing/reply
    // a crapshoot): every refused claim names its reason in
    // the log, so a missing join is diagnosable in one grep.
    if (!a || !a.room || !a.scope) {
      this.log('discord_backup_skip_claim',
        'reason:no_room_or_scope');
      return { skipped: true };
    }
    if (a.cancelled) return this.applyUpdate(a);
    if (!a.skin) {
      this.log('discord_backup_skip_claim', a.room, a.scope,
        'reason:no_skin');
      return { skipped: true };
    }
    if (a.transport && a.transport !== 'discord') {
      // Server should never offer this to worker_kind discord; if it
      // does, it is not ours to claim or speak for.
      this.log('discord_backup_skip_transport', a.room, a.scope,
        String(a.transport));
      return { skipped: true };
    }
    if (!SCOPE_RE.test(String(a.scope))) {
      this.log('discord_backup_skip_claim', a.room, a.scope,
        'reason:bad_scope');
      return { skipped: true };
    }
    let isVanilla = true;
    try {
      assertVanillaRoom({ skin: String(a.skin) });
    } catch {
      isVanilla = false;
    }
    let verifiedChannelId = a.discord_channel_id
      ? String(a.discord_channel_id).trim() : null;
    let nsfwChannelVerified = false;
    if (!isVanilla) {
      // Adult (sex*) maps: ONLY allowed on whole/group Discord
      // assignments when the bot independently verifies the target
      // Discord channel is age-restricted (nsfw === true).
      if (String(a.scope).startsWith('private-') ||
          typeof this.verifyDiscordChannel !== 'function') {
        this.log('discord_backup_refused', a.room, a.scope,
          'vanilla_law_sex_map_refused');
        return { skipped: true };
      }
      const check = await this.verifyDiscordChannel({
        room: a.room, scope: a.scope, skin: a.skin,
        discordChannelId: verifiedChannelId,
      });
      if (!check || check.ok !== true || check.nsfw !== true ||
          !check.channelId) {
        this.log('discord_backup_refused', a.room, a.scope,
          check?.reason || 'discord_nsfw_channel_required');
        return { skipped: true };
      }
      verifiedChannelId = String(check.channelId);
      nsfwChannelVerified = true;
    } else if (verifiedChannelId &&
        typeof this.verifyDiscordChannel === 'function') {
      const check = await this.verifyDiscordChannel({
        room: a.room, scope: a.scope, skin: a.skin,
        discordChannelId: verifiedChannelId,
      });
      if (!check || check.ok !== true || check.nsfw === true) {
        this.log('discord_backup_refused', a.room, a.scope,
          check?.reason || 'discord_vanilla_channel_required');
        return { skipped: true };
      }
      verifiedChannelId = String(check.channelId);
    }
    const key = this.key(a.room, a.scope);
    let ctx = this.sessions.get(key);
    const fresh = !ctx;
    if (fresh) {
      const nowMs = Date.now();
      ctx = {
        room: a.room, scope: a.scope, skin: a.skin,
        discordChannelId: verifiedChannelId,
        nsfwChannelVerified,
        assignmentId: a.assignment_id || null,
        sessionId: a.session_id || null,
        claimedAt: nowMs,
        updatedAt: nowMs,
        expiresAt: Number(a.expires_at) || 0,
        seats: {}, mcpBinding: a.mcp_binding || null,
        stewardModel: a.steward_model || a.stewardModel || null,
        topicId: a.topic_id ?? a.topicId ?? null,
        topicContext: a.topic_context ?? a.topicContext ?? null,
        announced: a.announced === true,
        seenAskIds: new Set(), seenVerbatimIds: new Set(),
        steering: [],
      };
      try {
        // Validate/create the steward session up front so a bad skin
        // or broken core fails the claim plainly, not mid-question.
        this.sessionHandler?.ensure?.(ctx);
      } catch (e) {
        this.log('discord_backup_claim_failed', a.room, a.scope,
          String(e.message || e));
        this.queueRepend(a.assignment_id, 5000);
        return { skipped: true };
      }
      this.sessions.set(key, ctx);
      this.log('discord_backup_claimed', key,
        'room:' + ctx.room, 'scope:' + ctx.scope,
        'channel_id:' + (ctx.discordChannelId || 'default'),
        'nsfw_verified:' + ctx.nsfwChannelVerified,
        'session:' + (ctx.sessionId ? 'set' : 'MISSING'),
        ctx.assignmentId || 'no-assignment-id');
      ctx.joinState = 'unjoined';
      ctx.joinAttempts = 0;
      ctx.nextJoinRetryAt = 0;
      this.emitDiscordState(ctx, 'claimed');
    } else if (a.assignment_id) {
      ctx.assignmentId = a.assignment_id; // re-claim: heartbeat new id
      ctx.claimedAt = Date.now();
      ctx.updatedAt = ctx.claimedAt;
      if (Number(a.expires_at) > 0) ctx.expiresAt = Number(a.expires_at);
      if (verifiedChannelId && verifiedChannelId !== ctx.discordChannelId) {
        ctx.discordChannelId = verifiedChannelId;
        ctx.nsfwChannelVerified = nsfwChannelVerified;
        ctx.joinState = 'unjoined';
        ctx.nextJoinRetryAt = 0;
        ctx.discordInvite = null;
      } else if (ctx.joinState === 'joined') {
        if (ctx.discordInvite?.url) {
          this.queueExternalAnswer(ctx, {
            id: 'discord-invite-' + ctx.room + '-' +
              Date.now().toString(36),
            seat_id: 'seat-discord-bot',
            audience: 'discord_invite',
            answerText: JSON.stringify(ctx.discordInvite),
            relayed: true });
        }
        this.emitDiscordState(ctx, 'joined');
      }
    }
    // Join NOW, on claim — not on first spoken line
    // (claimed-but-absent read as dead, 2026-12-22) — but
    // OFF-poll: awaiting a 15-30s join inside the
    // single-flight poll starved BYOK results/typed asks
    // in the same batch and stalled the heartbeat, so the
    // join itself read as way-late and replies timed out
    // behind it (2026-12-23 15:08). A failed join retries
    // on later polls/re-claims with backoff until joined:
    // before, re-claim never rejoined, so one failed or
    // dropped connection meant hearing dead for the whole
    // session with the claim looking healthy — the
    // crapshoot. Private scopes never join shared channel.
    this.kickJoin(ctx);
    await this.applyPayload(ctx, a);
    return fresh ? { started: true } : { updated: true };
  }

  // Visible bot state for the app (Jason 2026-12-23
  // 15:13): claimed/joining/joined(+hearing)/join_failed
  // ride typed answers like the invite, so the room shows
  // the bot's real state instead of "Using Discord voice"
  // whether she is there or not. Heartbeat re-emit in
  // pollInner lets the app call stale state stale.
  emitDiscordState(ctx, state, extra = {}) {
    if (!ctx || ctx.scope.startsWith('private-')) return;
    ctx.discordState = state;
    ctx.discordStateAt = Date.now();
    this.queueExternalAnswer(ctx, {
      id: 'discord-state-' + ctx.room + '-' +
        ctx.discordStateAt.toString(36) + '-' +
        (this.stateSeq = (this.stateSeq || 0) + 1),
      seat_id: 'seat-discord-bot',
      audience: 'discord_state',
      answerText: JSON.stringify({ state,
        hearing: extra.hearing ?? ctx.hearingAttached ?? null,
        channel: extra.channel || ctx.discordChannel || null,
        invite_url: ctx.discordInvite?.url || null,
        invite_kind: ctx.discordInvite?.kind || null,
        error: extra.error !== undefined ? extra.error
          : (state === 'join_failed' ? (ctx.lastJoinError || null) : null),
        attempt: ctx.joinAttempts || 0,
        at: ctx.discordStateAt }),
      relayed: true });
  }

  kickJoin(ctx) {
    if (!ctx || ctx.scope.startsWith('private-') ||
        !this.onClaim) return;
    if (ctx.joinState === 'joined' ||
        ctx.joinState === 'joining') return;
    if (Date.now() < (ctx.nextJoinRetryAt || 0)) return;
    ctx.joinState = 'joining';
    ctx.joinAttempts = (ctx.joinAttempts || 0) + 1;
    this.emitDiscordState(ctx, 'joining');
    const run = (async () => {
      try {
        const res = await this.onClaim(ctx);
        if (!this.sessions.has(this.key(ctx.room, ctx.scope)))
          return; // cancelled mid-join: onCancel owns leaving
        ctx.joinState = 'joined';
        ctx.lastJoinError = null;
        ctx.nextJoinRetryAt = 0;
        if (res && typeof res === 'object') {
          if (res.channel) ctx.discordChannel = res.channel;
          if (res.hearing !== undefined)
            ctx.hearingAttached = res.hearing === true;
        }
        this.log('discord_backup_joined', ctx.room, ctx.scope,
          'attempt:' + ctx.joinAttempts,
          'hearing:' + (ctx.hearingAttached ?? 'unknown'));
        this.emitDiscordState(ctx, 'joined');
      } catch (e) {
        ctx.joinState = 'failed';
        ctx.lastJoinError = String(e.message || e).slice(0, 180);
        const backoff = Math.min(30000,
          5000 * 2 ** Math.min(3, ctx.joinAttempts - 1));
        ctx.nextJoinRetryAt = Date.now() + backoff;
        this.log('discord_backup_join_failed',
          this.key(ctx.room, ctx.scope),
          ctx.lastJoinError,
          'attempt:' + ctx.joinAttempts,
          'retry_in_ms:' + backoff);
        this.emitDiscordState(ctx, 'join_failed',
          { error: ctx.lastJoinError });
      }
    })().finally(() => this.background.delete(run));
    this.background.add(run);
  }

  // Connection dropped under a live claim (Discord
  // disconnect, watchdog destroy, bot moved): bot.js
  // self-heal calls this so the next poll rejoins and
  // the app sees the gap instead of silent deafness.
  markJoinLost(ctx, reason) {
    if (!ctx || ctx.joinState !== 'joined') return;
    ctx.joinState = 'failed';
    ctx.nextJoinRetryAt = 0;
    this.log('discord_backup_join_lost', ctx.room, ctx.scope,
      'reason:' + reason);
    this.emitDiscordState(ctx, 'join_failed');
    this.kickJoin(ctx);
  }

  async applyUpdate(u) {
    if (!u || !u.room || !u.scope) return { ok: false };
    const key = this.key(u.room, u.scope);
    const ctx = this.sessions.get(key);
    if (u.cancelled) {
      this.tombstones.add(
        `${key}:${u.assignment_id || ctx?.assignmentId || ''}`);
      if (!ctx) return { ok: true, cancelled: true }; // repeat: no-op
      this.sessions.delete(key);
      this.sessionHandler?.close?.(ctx);
      this.doorbellWaker?.forget?.(ctx.room, ctx.scope);
      this.log('discord_backup_cancelled', key);
      try { await this.onCancel?.(ctx); }
      catch (e) { this.log('discord_backup_cancel_hook_failed',
        key, String(e.message || e)); }
      return { ok: true, cancelled: true };
    }
    if (!ctx) {
      if (this.tombstones.has(`${key}:${u.assignment_id || ''}`))
        return { ok: true, ignored: true }; // cancelled: stay dead
      // Restart / dead session: updates alone cannot restart it.
      // Re-pend so the next claim carries the full assignment.
      this.log('discord_backup_not_running', key);
      this.queueRepend(u.assignment_id);
      return { ok: false, reason: 'not_running' };
    }
    await this.applyPayload(ctx, u);
    return { ok: true, updated: true };
  }

  // Shared assignment/update payload: seats, binding, steering,
  // verbatim, typed asks. Order matches the LiveKit worker.
  async applyPayload(ctx, p) {
    if (p.session_id) {
      ctx.sessionId = p.session_id;
      for (const e of this.pendingTypedAnswers)
        if (!e.session_id && e.room === ctx.room &&
            e.scope === ctx.scope)
          e.session_id = p.session_id;
    }
    if (p.discord_channel_id) {
      const nextChan = String(p.discord_channel_id).trim();
      if (nextChan && nextChan !== ctx.discordChannelId) {
        let allowed = true;
        let resolvedId = nextChan;
        if (typeof this.verifyDiscordChannel === 'function') {
          const check = await this.verifyDiscordChannel({
            room: ctx.room, scope: ctx.scope, skin: ctx.skin,
            discordChannelId: nextChan,
          });
          const wantsNsfw = ctx.nsfwChannelVerified === true;
          if (!check || check.ok !== true ||
              (wantsNsfw ? check.nsfw !== true : check.nsfw === true)) {
            allowed = false;
            this.log('discord_backup_channel_switch_refused',
              ctx.room, ctx.scope, 'target:' + nextChan,
              check?.reason || 'channel_policy_mismatch');
          } else {
            resolvedId = String(check.channelId || nextChan);
          }
        }
        if (allowed && resolvedId !== ctx.discordChannelId) {
          this.log('discord_backup_channel_switching',
            ctx.room, ctx.scope,
            'from:' + (ctx.discordChannelId || 'default'),
            'to:' + resolvedId);
          ctx.discordChannelId = resolvedId;
          ctx.discordInvite = null;
          ctx.joinState = 'unjoined';
          ctx.nextJoinRetryAt = 0;
          this.kickJoin(ctx);
        }
      }
    }
    if (p.seats && typeof p.seats === 'object')
      ctx.seats = cleanSeats(p.seats);
    if (p.mcp_binding) ctx.mcpBinding = p.mcp_binding;
    if (Number(p.expires_at) > 0) ctx.expiresAt = Number(p.expires_at);
    ctx.updatedAt = Date.now();
    if (p.steward_model !== undefined && p.steward_model !== null)
      ctx.stewardModel = p.steward_model;
    // Bound topic durable on assignment row (23:52 no topic):
    // copy claim/update topic onto ctx so updateContext
    // restores it instantly after bot rebuild; empty = clear.
    if (p.topic_id !== undefined || p.topicId !== undefined)
      ctx.topicId = p.topic_id ?? p.topicId ?? null;
    if (p.topic_context !== undefined ||
        p.topicContext !== undefined)
      ctx.topicContext =
        p.topic_context ?? p.topicContext ?? null;
    // Brain + picked voices are durable on the server
    // assignment row and ride claim/update payloads, so a
    // bot rebuild/reclaim restores them (2026-12-22 live
    // break: one-shot control ask acked+cleared, fresh
    // session brainless, host sent-cache never re-sent).
    if (p.facilitator_voice || p.steward_voice)
      this.onVoiceChoice?.({
        facilitator: p.facilitator_voice || null,
        steward: p.steward_voice || null });
    this.sessionHandler?.updateContext?.(ctx);
    for (const note of Array.isArray(p.steering) ? p.steering : []) {
      if (this.sessionHandler?.addSteering)
        this.sessionHandler.addSteering(ctx, note);
      else ctx.steering.push(note);
    }
    if (p.verbatim && (typeof p.verbatim === 'string' ||
        typeof p.verbatim === 'object')) {
      // Background: awaiting speech here blocks the single-
      // flight poll, so a typed interrupt could not even be
      // seen until the current line finished (interrupt lag).
      const run = this.speakVerbatim(ctx, p.verbatim)
        .catch(e => this.log('discord_backup_verbatim_failed',
          ctx.room, ctx.scope, String(e.message || e)))
        .finally(() => this.background.delete(run));
      this.background.add(run);
    }
    // speak_to_room lines routed via this local bot (Jason
    // correction 2026-12-26: VM bot stopped, local bot on).
    // Sequential chain preserves order; speakVerbatim dedupes
    // by id (= client_id) across poll replays.
    const speechQueue = Array.isArray(p.speech_queue)
      ? p.speech_queue : [];
    if (speechQueue.length) {
      const run = (async () => {
        for (const line of speechQueue) {
          if (line && typeof line === 'object' && line.text)
            await this.speakVerbatim(ctx, line);
        }
      })().catch(e => this.log('discord_backup_speech_queue_failed',
        ctx.room, ctx.scope, String(e.message || e)))
        .finally(() => this.background.delete(run));
      this.background.add(run);
    }
    for (const ask of typedAsksOf(p))
      await this.handleAsk(ctx, ask);
  }

  async speakVerbatim(ctx, verbatim) {
    const obj = verbatim && typeof verbatim === 'object'
      ? verbatim : null;
    const text = String(obj ? obj.text || '' : verbatim || '').trim();
    if (!text) return { ok: false, reason: 'empty_line' };
    const vid = obj?.id ? String(obj.id).slice(0, 80)
      : 'legacy:' + text;
    if (ctx.seenVerbatimIds.has(vid))
      return { ok: true, duplicate: true };
    ctx.seenVerbatimIds.add(vid);
    if (ctx.scope.startsWith('private-')) {
      // A private line must never land in the shared channel.
      this.log('discord_backup_verbatim_private_refused',
        ctx.room, ctx.scope);
      return { ok: false, reason: 'private_scope' };
    }
    let lines = [text];
    if (this.sessionHandler?.speakVerbatim) {
      const r = await this.sessionHandler.speakVerbatim(ctx, verbatim);
      if (r?.duplicate) return { ok: true, duplicate: true };
      if (r?.spokenLines?.length) lines = r.spokenLines;
    }
    if (this.sessions.get(this.key(ctx.room, ctx.scope)) !== ctx)
      return { ok: false, reason: 'cancelled_before_speak' };
    const prevSeq = ctx.turnSeq;
    ctx.turnSeq = (ctx.turnSeq || 0) + 1; // supersede pending turn
    if (prevSeq !== undefined)
      this.sessionHandler?.cancelPending?.(ctx, { tag: prevSeq });
    this.onInterrupt?.('verbatim');
    const spoken = await this.speakLines(ctx, lines);
    return { ok: spoken, verbatim: true };
  }

  // Chat sync out: fire-and-forget, errors logged (words
  // never logged), never thrown into speech/ask routing.
  emitRoomChat(line) {
    if (!this.onRoomChat || !line?.text) return;
    try {
      const r = this.onRoomChat(line);
      if (r && typeof r.catch === 'function')
        r.catch(e => this.log('discord_chat_sync_out_failed',
          String(e?.message || e)));
    } catch (e) {
      this.log('discord_chat_sync_out_failed',
        String(e?.message || e));
    }
  }

  async speakLines(ctx, lines) {
    // One speak unit per voice run: speakBackup chunks,
    // merges, and pipelines synth internally. Chunk-by-
    // chunk serial awaits here made every fragment pay
    // full queue+synth+audibility (live 23:21 pauses).
    const chunks = [];
    for (const line of lines) {
      const text = String(typeof line === 'string'
        ? line : line?.text || '').trim();
      if (!text) continue;
      const voice = line?.voice === 'steward'
        ? 'steward' : 'facilitator';
      const last = chunks[chunks.length - 1];
      if (last && last.voice === voice)
        last.text += ' ' + text;
      else chunks.push({ text, voice });
    }
    this.log('discord_backup_speaking', ctx.room, ctx.scope,
      `lines:${lines.length}`, `chunks:${chunks.length}`,
      `chars:${chunks.reduce((n, c) => n + c.text.length, 0)}`,
      'voices:' + [...new Set(chunks.map(c => c.voice))].join(','));
    // Chat sync: facilitator/steward group lines mirror to
    // Discord text, whole scope only (private/group scopes
    // never cross). Steward-alone answers never reach
    // speakLines (runAsk suppresses them), except an
    // explicit consented "say:" line, which is a room line.
    if (ctx.scope === 'whole')
      for (const { text: chunk, voice } of chunks)
        this.emitRoomChat({
          name: voice === 'steward' ? 'Steward' : 'Facilitator',
          text: chunk, origin: 'room' });
    if (!this.speakLine) {
      this.log('discord_backup_no_speak_wired', ctx.room, ctx.scope);
      return false;
    }
    let ok = true;
    for (const { text: chunk, voice } of chunks) {
      try {
        const r = await this.speakLine(chunk, ctx, { voice });
        // Heard-nothing hole: speak() returning plan.spoken=false
        // (no TTS / no listener / muted -> text fallback) used to
        // count as spoken here, so the typed answer posted
        // relayed:true while Discord heard nothing. Only an
        // explicit spoken:false fails; a bare/undefined return
        // from older wiring still counts as spoken.
        if (r && r.reason === 'interrupted') {
          this.log('discord_backup_speak_interrupted', ctx.room,
            ctx.scope, 'remaining chunks dropped');
          return false;
        }
        if (r && r.spoken === false) {
          ok = false;
          this.log('discord_backup_speak_not_spoken', ctx.room,
            ctx.scope, `chars:${chunk.length}`,
            'fallback:' + (r.fallback || 'none'),
            'reason:' + (r.reason || 'unspecified'));
        } else {
          this.log('discord_backup_spoke_chunk', ctx.room,
            ctx.scope, `chars:${chunk.length}`,
            ...(r?.playingMs !== undefined
              ? [`playing_ms:${r.playingMs}`] : []),
            ...(r?.listeners !== undefined
              ? [`listeners:${r.listeners}`] : []));
        }
      } catch (e) {
        ok = false;
        this.log('discord_backup_speak_failed', ctx.room,
          ctx.scope, `chars:${chunk.length}`,
          String(e.message || e));
      }
    }
    this.log('discord_backup_speak_done', ctx.room, ctx.scope,
      `spoken:${ok}`, `chunks:${chunks.length}`);
    return ok;
  }

  async handleAsk(ctx, ask) {
    const a = ask && typeof ask === 'object' ? ask : {};
    const id = a.id || a.client_ask_id || a.clientId || null;
    const rawSeat = String(a.seat_id || a.seatId || a.senderId ||
      a.seat || '');
    const seatId = rawSeat.startsWith('seat-')
      ? rawSeat : 'seat-' + rawSeat;
    const audienceRaw = String(a.audience || 'group').toLowerCase();
    const stewardOnly = ctx.scope.startsWith('private-') ||
      ['steward_only', 'steward-alone', 'steward_alone', 'private']
        .includes(audienceRaw);
    const audience = CONTROL_AUDIENCES.has(audienceRaw)
      ? audienceRaw
      : stewardOnly ? 'steward_only'
      : audienceRaw === 'start_cue' ? 'start_cue' : 'group';
    const norm = { ...a, id, seat_id: seatId, audience,
      text: a.text || a.question || '' };
    // Words never logged; audience proves the ask routed.
    if (!CONTROL_AUDIENCES.has(audience))
      this.log('discord_backup_ask', ctx.room, ctx.scope,
        'audience:' + audience);
    if (id) {
      if (ctx.seenAskIds.has(String(id))) {
        this.queueTypedAskAck(ctx, id); // replay: ack, never re-answer
        return { duplicate: true };
      }
      ctx.seenAskIds.add(String(id));
    }
    // Chat sync out: a human whole-room typed line mirrors
    // to Discord text. isSyncableRoomLine is the privacy
    // lock — group audience + whole scope only, never
    // anonymous/Veiled (seat veil checked too, in case the
    // ask flag and seat state disagree), never voice turns
    // (already heard in channel), never steward_only /
    // private / control, never Discord-origin (echo loop).
    // After dedupe, so a replayed ask never re-posts.
    if (String(norm.text || '').trim() &&
        isSyncableRoomLine({ audience, scope: ctx.scope,
          anonymous: a.anonymous === true,
          veiled: a.veiled === true ||
            ctx.seats?.[seatId]?.veiled === true ||
            ctx.seats?.[rawSeat]?.veiled === true,
          origin: a.origin, voice: a.voice === true }))
      this.emitRoomChat({
        name: a.name || a.speaker_name || 'Room',
        text: String(norm.text).trim(), origin: 'room' });
    if (audience === 'steward_model' &&
        (a.steward_model !== undefined || a.stewardModel !== undefined))
      ctx.stewardModel = a.steward_model ?? a.stewardModel;
    // Host voice picker (Jason, 2026-12-22): control ask,
    // applies to the next spoken line; bot validates
    // female-only against its picker list.
    if (audience === 'voice_choice')
      this.onVoiceChoice?.({
        facilitator: a.facilitator_voice || null,
        steward: a.steward_voice || null });
    // Steward brain dormant by default (Jason 2026-12-26 12:29-12:31 CST):
    // transport-only (ears/mouth) + dumb fallback waker relay. Keep brain
    // code dormant & reactivatable via CAPADES_STEWARD_BRAIN_ENABLED=1.
    if (!this.brainEnabled() && !CONTROL_AUDIENCES.has(audience)) {
      if (audience === 'group' || audience === 'start_cue') {
        this.log('discord_backup_ask_dormant_acked', ctx.room, ctx.scope,
          'audience:' + audience);
        if (id) this.queueTypedAskAck(ctx, id);
        return { ok: true, dormantBrain: true, audience };
      }
      if (audience === 'steward_only') {
        const deterministic =
          /^\s*(?:please\s+)?(?:say\b|announce\b|tell\s+(?:the\s+)?(?:room|everyone|group)\b|speak\s*[.!]?\s*$)/i
            .test(norm.text || '') ||
          /\b(?:can|could|are you able to)\b[^.?!]{0,40}\b(?:speak|talk|use your voice)\b/i
            .test(norm.text || '');
        if (!deterministic) {
          this.log('discord_backup_steward_only_dormant', ctx.room, ctx.scope);
          this.queueTypedAnswers(ctx, [{
            id, seat_id: seatId, audience: 'steward_only',
            answerText: DORMANT_STEWARD_ONLY, relayed: false }]);
          return { ok: true, dormantBrain: true, audience };
        }
      }
    }
    // Dialog interrupt (Jason 2026-12-22): a new whole-room
    // message cuts off whatever is currently being spoken
    // instead of queueing behind a long reply. Steward-alone
    // and control asks never interrupt room speech.
    if (audience === 'group' || audience === 'start_cue') {
      // Supersede any pending/playing turn: cancel its BYOK
      // generation (frees the session chain now, not at the
      // 60s byok_host_timeout) and stamp this ask's sequence
      // so a stale answer that still lands is never spoken.
      const prevSeq = ctx.turnSeq;
      ctx.turnSeq = (ctx.turnSeq || 0) + 1;
      norm.turnSeq = ctx.turnSeq;
      norm.queuedAt = Date.now();
      // Cancel only the superseded turn's generation: an
      // untagged cancel also killed steward-alone BYOK
      // riding the same session (cancelPending killing
      // current/other work, 23:52 audit).
      if (prevSeq !== undefined)
        this.sessionHandler?.cancelPending?.(ctx,
          { tag: prevSeq });
      this.onInterrupt?.('new_ask');
    }
    // BYOK turn: generation happens in the host browser and the
    // result arrives as a typed ask on a LATER poll. Awaiting it
    // inside this single-flight poll would deadlock that delivery
    // (the LiveKit worker's 2026-12-22 byok_host_timeout), so BYOK
    // asks run in background; answer speaks/posts when it lands.
    const model = a.steward_model ?? a.stewardModel ??
      ctx.stewardModel;
    // Group/start_cue turns ALWAYS run off-poll (was BYOK
    // only): generation + speech awaiting inside the single-
    // flight poll meant the next interrupt ask was not even
    // delivered until the current reply finished speaking.
    const byokTurn = (audience === 'group' ||
      audience === 'start_cue') &&
      !CONTROL_AUDIENCES.has(audience);
    if (byokTurn) {
      this.log('discord_stage', 'stage:routed',
        ctx.room, ctx.scope, 'audience:' + audience);
      this.log('discord_backup_turn_started', ctx.room, ctx.scope,
        'audience:' + audience,
        'voice:' + (norm.voice ? 'true' : 'false'),
        `chars:${String(norm.text || '').length}`,
        `turn_seq:${norm.turnSeq}`);
      // Bounded reply-or-plain-failure, stage-aware (23:52:
      // llm itself 3.3-5.9s yet replies timed out at 20s —
      // the budget also pays chain-wait behind the prior
      // turn, BYOK post, host relay pickup, and result
      // delivery by poll, any one slow hop ate it whole).
      // Check at 60% of the bound: if this turn (by turnSeq,
      // never stale prior-turn progress) has streamed or
      // finished generating, never fail it — recheck only.
      // If its BYOK request posted but no partial landed,
      // repost once under a new id, then allow a bounded
      // grace. If it never left the chain, name that stage.
      let settled = false;
      let retried = 0;
      let speechBoundLogged = false;
      let ackSeenAt = null;
      // Unacked failure bound: generic turn bound, extended
      // to 1.5x only by a successful lost-request repost.
      let unackedFailAt = null;
      const startedAt = norm.queuedAt || Date.now();
      const hardCapAt = startedAt + this.turnTimeoutMs * 3;
      let watchdog = null;
      const arm = ms => {
        watchdog = setTimeout(check, Math.max(1, ms));
        watchdog.unref?.();
      };
      const fail = (prog, stage) => {
        const now = Date.now();
        ctx.turnSeq = (ctx.turnSeq || 0) + 1;
        this.sessionHandler?.cancelPending?.(ctx,
          { tag: norm.turnSeq });
        const byok = prog?.byok?.[0];
        this.log('discord_backup_turn_failed', ctx.room,
          ctx.scope, 'stage:' + stage,
          `after_ms:${now - startedAt}`,
          `chain_wait_ms:${prog?.chainStartedAt
            ? prog.chainStartedAt - startedAt
            : now - startedAt}`,
          `generation_ms:${prog?.chainStartedAt
            ? now - prog.chainStartedAt : 0}`,
          `streamed_lines:${prog?.streamedLines || 0}`,
          `byok_age_ms:${byok ? byok.ageMs : -1}`,
          `ack_age_ms:${byok?.ackAgeMs ?? -1}`,
          `since_activity_ms:${byok?.sinceActivityMs ?? -1}`,
          `heartbeats:${byok?.heartbeats || 0}`,
          `byok_partials:${byok ? byok.partials : 0}`,
          'retried:' + (retried ? 'true' : 'false'),
          'reposts:' + retried,
          'voice:' + (norm.voice ? 'true' : 'false'));
        const failText = stage === 'host_not_acked'
          ? 'I heard you, but the host browser never ' +
            'picked up my reply. Keep the room tab open ' +
            'and focused, then ask again.'
          : 'I heard you, but my reply timed out ' +
            'before it finished. Please ask again.';
        const failRun = (async () => {
          const spoken = await this.speakLines(ctx,
            [{ text: failText, voice: 'steward' }])
            .catch(() => false);
          this.queueTypedAnswers(ctx, [{
            id: norm.id, seat_id: norm.seat_id,
            audience: 'group', answerText: failText,
            relayed: spoken }]);
          await this.flushTypedAnswers().catch(() => {});
        })().finally(() => this.background.delete(failRun));
        this.background.add(failRun);
      };
      const check = () => {
        if (settled || norm.turnSeq !== ctx.turnSeq) return;
        const now = Date.now();
        const prog = this.sessionHandler?.turnProgress?.(
          ctx, norm.turnSeq);
        const streaming = !!(prog &&
          (prog.streamedLines > 0 || prog.generationDone ||
           (prog.byok || []).some(b => b.partials > 0)));
        if (streaming) {
          // Never timeout while streaming/speaking.
          if (!speechBoundLogged) {
            speechBoundLogged = true;
            this.log('discord_backup_turn_speech_bound',
              ctx.room, ctx.scope,
              `streamed_lines:${prog.streamedLines || 0}`,
              `after_ms:${now - startedAt}`,
              'generation landed; no failure line spoken');
          }
          if (now < hardCapAt) arm(this.turnTimeoutMs / 2);
          else this.log('discord_backup_turn_failed',
            ctx.room, ctx.scope,
            'stage:speech_bound_exceeded',
            `after_ms:${now - startedAt}`,
            `streamed_lines:${prog.streamedLines || 0}`,
            'reply already streaming; no failure line');
          return;
        }
        const elapsed = now - startedAt;
        // Acked but not streaming: generation is running in
        // the host browser under its own 11s cap. Never fail
        // before ack + grace (16s: cap + delivery), however
        // much of the generic bound chain-wait/relay pickup
        // already spent; after it, name the acked stage so
        // the log separates a hung generation from a lost
        // request. Ack age comes from the session progress.
        const byok0 = (prog?.byok || [])[0];
        if (byok0?.acked) {
          const ackAgeMs = byok0.ackAgeMs == null
            ? NaN : Number(byok0.ackAgeMs);
          const ackAt = Number.isFinite(ackAgeMs)
            ? now - ackAgeMs
            : (ackSeenAt ??= now);
          // Activity extends the acked bound (live
          // 2026-12-23 14:39: heard, then reply timed
          // out before finishing): host heartbeats /
          // partials prove generation still running, so
          // deadline is last activity + grace, never
          // ack + grace alone. Silence after activity
          // still fails plainly. Hard cap bounds a
          // heartbeat that never delivers a reply.
          const actAgeMs = byok0.sinceActivityMs == null
            ? NaN : Number(byok0.sinceActivityMs);
          const lastActivityAt = Number.isFinite(actAgeMs)
            ? now - actAgeMs : ackAt;
          const ackDeadline = Math.min(hardCapAt,
            Math.max(ackAt, lastActivityAt) +
              this.ackedGraceMs);
          if (now < ackDeadline) {
            arm(Math.min(ackDeadline - now, 5000));
            return;
          }
          fail(prog, 'generation_timeout_acked');
          return;
        }
        // Repost ONLY a request the host never acked (lost
        // in relay), and check early (~5s) so a lost request
        // costs seconds, not 60% of the bound. An acked
        // generation is running: reposting aborted it host-
        // side and restarted from zero — 12s + second
        // generation = live 21.8s llm_ms (2026-12-23).
        if (retried < 2 && prog?.chainStartedAt &&
            (prog.byok || []).length &&
            !prog.byok[0].acked &&
            (retried === 0 || elapsed >= 10000)) {
          retried += 1;
          const n = this.sessionHandler?.retryPending?.(
            ctx, norm.turnSeq) || 0;
          this.log('discord_backup_turn_stage', ctx.room,
            ctx.scope, 'stage:byok_repost',
            `after_ms:${elapsed}`,
            `chain_wait_ms:${prog.chainStartedAt - startedAt}`,
            `byok_age_ms:${prog.byok[0].ageMs}`,
            `reposted:${n}`);
          if (n > 0) {
            // Unacked bound 15s, not 30 (live 15:04:
            // two turns burned 30s each on a host that
            // never picked up). Ack normally lands <1s;
            // reposts at ~5s and ~10s, then plain named
            // failure. Ack switches to acked bound.
            unackedFailAt = startedAt + Math.min(
              this.turnTimeoutMs * 1.5, 15000);
            arm(Math.min(unackedFailAt - now, 5000));
            return;
          }
        }
        const failAt = unackedFailAt ??
          startedAt + this.turnTimeoutMs;
        if (now < failAt) {
          // Recheck in <=5s while unacked, so a turn that
          // leaves the chain late still gets the early
          // lost-request repost, and a late ack switches
          // the bound to ack + grace instead of failing on
          // the generic clock.
          arm(Math.min(failAt - now, 5000));
          return;
        }
        fail(prog, prog && !prog.chainStartedAt
          ? 'chain_blocked'
          : (prog?.byok || []).length &&
              !prog.byok[0].acked
            ? 'host_not_acked' : 'generation_timeout');
      };
      arm(Math.min(this.turnTimeoutMs * 0.6, 5000));
      const run = this.runAsk(ctx, norm)
        .then(() => this.flushTypedAnswers())
        .catch(e => this.log('discord_backup_turn_failed',
          ctx.room, ctx.scope, 'stage:run_ask',
          String(e.message || e)))
        .finally(() => {
          settled = true; clearTimeout(watchdog);
          this.background.delete(run);
        });
      this.background.add(run);
      return { pending: true, run };
    }
    if (audience === 'steward_only') {
      // Off-poll like group turns: awaiting a steward-alone
      // BYOK generation inside the single-flight poll blocked
      // delivery of its own byok_llm_result (and every group
      // result behind it) until the 60s host timeout — a
      // whole reply budget burned before generation started.
      const run = this.runAsk(ctx, norm)
        .then(() => this.flushTypedAnswers())
        .catch(e => this.log('discord_backup_turn_failed',
          ctx.room, ctx.scope, 'stage:steward_only',
          String(e.message || e)))
        .finally(() => this.background.delete(run));
      this.background.add(run);
      return { pending: true, run };
    }
    return this.runAsk(ctx, norm);
  }

  // One transcribed Discord utterance. Routes through the same
  // runAsk speak/post path as a typed group ask, with a synthetic
  // id; the session handler runs it as a voice turn (consent /
  // opt-out / announce gates in the session core). Private scopes
  // never hear the shared channel.
  async handleVoice(ctx, { text, userId = null, name = null,
    complete = false, stage = null, at = null } = {}) {
    const clean = String(text || '').trim();
    if (!clean || !ctx || ctx.scope.startsWith('private-'))
      return { ok: false, reason: 'empty_or_private' };
    if (this.sessions.get(this.key(ctx.room, ctx.scope)) !== ctx)
      return { ok: false, reason: 'not_claimed' };
    if (/^\s*(opt out|stop listening)\b/i.test(clean))
      return { ok: true, optedOut: true }; // never transcribed
      // into the app, never answered
    // Loop-back guard: speaker echo / replay routing the
    // exact same words from the same speaker again inside
    // 12s is one turn, not a new ask (live 2026-12-23
    // repeated-sentence transcript loop). No transcript
    // post, no facilitator reply to itself.
    ctx._recentVoice = ctx._recentVoice || new Map();
    const voiceKey = String(userId || name || 'guest') +
      '\n' + clean.toLowerCase().replace(/\s+/g, ' ');
    const voiceNow = Date.now();
    for (const [k, at] of ctx._recentVoice)
      if (voiceNow - at > 12000) ctx._recentVoice.delete(k);
    if (ctx._recentVoice.has(voiceKey)) {
      this.log('discord_backup_voice_duplicate_dropped',
        ctx.room, ctx.scope, `chars:${clean.length}`);
      return { ok: true, duplicate: true };
    }
    ctx._recentVoice.set(voiceKey, voiceNow);
    ctx.voiceTurnAt = Date.now();
    this.log('discord_backup_heard', ctx.room, ctx.scope,
      `chars:${clean.length}`);
    this.log('discord_stage', 'stage:hearing_routed',
      ctx.room, ctx.scope, `chars:${clean.length}`);
    const seatId = 'seat-discord-' +
      String(userId || 'guest').replace(/[^A-Za-z0-9_.:-]/g, '')
        .slice(-24);
    // Coalesce rapid routed fragments from the same speaker
    // into ONE turn (live 23:27: restart churn routed
    // fragments every ~1s; each handleAsk superseded +
    // cancelled the prior BYOK generation, so no reply ever
    // landed). Debounce ~800ms only while fragments are
    // actually arriving; a silence-ended complete utterance
    // waits just a 150ms grace for a fragment already in
    // STT (live 23:43: fragments:1 waited_ms:801 was pure
    // added latency). App transcript posts immediately.
    const ckey = this.key(ctx.room, ctx.scope) + ':' + seatId;
    let pend = this.voicePending.get(ckey);
    if (!pend) {
      pend = { ctx, seatId, name: name || null, texts: [],
        firstAt: Date.now(), timer: null, waiters: [],
        heardAt: Number(at) || Number(stage?.speechEndAt) ||
          Date.now() };
      this.voicePending.set(ckey, pend);
    }
    pend.texts.push(clean);
    pend.ctx = ctx;
    if (name) pend.name = name;
    const done = new Promise(resolve => pend.waiters.push(resolve));
    const flush = () => {
      if (this.voicePending.get(ckey) !== pend) return;
      this.voicePending.delete(ckey);
      clearTimeout(pend.timer);
      const text = pend.texts.join(' ').slice(0, 1000);
      // App transcript posts at flush, joined: posting each
      // fragment immediately left the cut-off stub ("If
      // you") in the feed as if that was all he said.
      this.queueExternalAnswer(pend.ctx, {
        id: 'voice-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2, 8) + '-heard',
        seat_id: pend.seatId, audience: 'voice_transcript',
        answerText: JSON.stringify({
          name: String(pend.name || 'a participant')
            .slice(0, 80),
          text, at: pend.heardAt }),
        relayed: true });
      this.log('discord_backup_voice_coalesced', ctx.room,
        ctx.scope, `fragments:${pend.texts.length}`,
        `chars:${text.length}`,
        `waited_ms:${Date.now() - pend.firstAt}`,
        `coalesce_ms:${Date.now() - pend.firstAt}`);
      if (!this.brainEnabled()) {
        // Voice-transport + dumb fallback waker relay (Jason 2026-12-26):
        // forward heard speech straight to room.php (host_comment) so
        // room_wait / MCP Events wake the facilitator; never invoke a
        // Steward brain or speak an "unavailable" error line.
        this.onInterrupt?.('voice_barge_in');
        const relayed = this.sessionHandler?.relayVoiceTurn?.(pend.ctx, {
          name: pend.name || 'a participant', text,
          anonymous: false, source: 'voice' }) || null;
        this.flushTypedAnswers().catch(() => {});
        pend.waiters.forEach(w =>
          w({ ok: true, coalesced: true, dormantBrain: true,
            relayedToRoom: !!relayed?.relayedToRoom,
            fragments: pend.texts.length }));
        return;
      }
      const ask = {
        id: 'voice-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2, 8),
        seat_id: pend.seatId, audience: 'group', text,
        voice: true, speaker_name: pend.name,
      };
      Promise.resolve(this.handleAsk(pend.ctx, ask))
        .then(r => (r?.run || Promise.resolve()).then(() => r))
        .then(r => pend.waiters.forEach(w =>
          w({ ok: true, pending: true, coalesced: true,
            fragments: pend.texts.length })))
        .catch(e => {
          this.log('discord_backup_turn_failed', ctx.room,
            ctx.scope, 'stage:voice_dispatch',
            String(e.message || e));
          pend.waiters.forEach(w =>
            w({ ok: false, reason: 'voice_dispatch_failed' }));
        });
    };
    clearTimeout(pend.timer);
    const incomplete = looksIncomplete(clean);
    if (incomplete) this.log(
      'discord_backup_voice_incomplete_hold', ctx.room,
      ctx.scope, `chars:${clean.length}`);
    const debounce = incomplete
      ? this.voiceIncompleteCoalesceMs
      : complete ? this.voiceCompleteGraceMs
      : this.voiceCoalesceMs;
    const wait = Math.max(0, Math.min(debounce,
      pend.firstAt + this.voiceCoalesceMaxMs - Date.now()));
    pend.timer = setTimeout(flush, wait);
    pend.timer.unref?.();
    return done;
  }
  // One typed Discord text-channel message (chat sync in).
  // Whole scope only, never steward_only/private: the line
  // shows in the app feed attributed "Name (Discord)" via
  // the voice_transcript path (host renders + broadcasts
  // with the flag that stops re-queue), then routes as a
  // group ask with origin:'discord' so the facilitator
  // answers (spoken + synced back as a Facilitator line)
  // while the ask itself never echoes back to Discord.
  async handleDiscordText(ctx, { text, name = null,
    userId = null, messageId = null, at = null } = {}) {
    const clean = String(text || '').trim().slice(0, 1000);
    if (!clean || !ctx || ctx.scope !== 'whole')
      return { ok: false, reason: 'empty_or_not_whole' };
    if (this.sessions.get(this.key(ctx.room, ctx.scope)) !== ctx)
      return { ok: false, reason: 'not_claimed' };
    if (messageId != null) {
      ctx.seenDiscordMessageIds =
        ctx.seenDiscordMessageIds || new Set();
      const mid = String(messageId);
      if (ctx.seenDiscordMessageIds.has(mid))
        return { ok: true, duplicate: true };
      ctx.seenDiscordMessageIds.add(mid);
      if (ctx.seenDiscordMessageIds.size > 500)
        ctx.seenDiscordMessageIds.delete(
          ctx.seenDiscordMessageIds.values().next().value);
    }
    const seatId = 'seat-discord-' +
      String(userId || 'guest').replace(/[^A-Za-z0-9_.:-]/g, '')
        .slice(-24);
    const display = (String(name || 'Discord participant')
      .replace(/\s+/g, ' ').trim().slice(0, 70) ||
      'Discord participant') + ' (Discord)';
    const askId = 'discord-' + (messageId != null
      ? String(messageId).replace(/[^A-Za-z0-9_.:-]/g, '')
          .slice(0, 60)
      : Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 8));
    this.log('discord_chat_sync_received', ctx.room, ctx.scope,
      `chars:${clean.length}`);
    this.queueExternalAnswer(ctx, {
      id: askId + '-heard', seat_id: seatId,
      audience: 'voice_transcript',
      answerText: JSON.stringify({
        name: display.slice(0, 80),
        text: clean, at: Number(at) || Date.now() }),
      relayed: true });
    // Prove the transcript actually posted to the server
    // (live 2026-12-23 00:50: Discord text never reached
    // the app, no log said why). flushTypedAnswers skips
    // entries with no session_id silently — name it.
    const flushed = await this.flushTypedAnswers()
      .catch(e => ({ posted: 0, pending: -1,
        error: String(e.message || e) }));
    const stillQueued = this.pendingTypedAnswers.some(
      e => e.id === askId + '-heard');
    if (stillQueued)
      this.log('discord_chat_sync_failed', ctx.room,
        ctx.scope, 'reason:transcript_not_posted',
        'session:' + (ctx.sessionId ? 'set' : 'MISSING'),
        `pending:${flushed.pending}`,
        flushed.error ? 'error:' + flushed.error : '');
    else
      this.log('discord_chat_sync_posted', ctx.room,
        ctx.scope, `chars:${clean.length}`,
        `posted:${flushed.posted}`);
    if (!this.brainEnabled()) {
      const relayed = this.sessionHandler?.relayVoiceTurn?.(ctx, {
        name: display, text: clean, anonymous: false,
        source: 'discord' }) || null;
      return { ok: true, dormantBrain: true,
        relayedToRoom: !!relayed?.relayedToRoom };
    }
    const r = await this.handleAsk(ctx, {
      id: askId, seat_id: seatId, audience: 'group',
      text: clean, voice: false, origin: 'discord',
      name: display, speaker_name: display });
    return { ok: true, ...r };
  }

  brainEnabled() {
    return this.config?.stewardBrainEnabled === true;
  }

  activeWholeCtx(channelId = null) {
    // Route hearing and chat-sync to the live room actually bound
    // to this Discord voice channel, preferring the most recently
    // claimed/updated whole-room session over older rooms (m132).
    const nowSec = Math.floor(Date.now() / 1000);
    const live = [...this.sessions.values()].filter(ctx =>
      !(Number(ctx.expiresAt) > 0 && Number(ctx.expiresAt) < nowSec - 15));
    const wantChan = channelId ? String(channelId).trim() : '';
    const pickNewest = list => {
      let best = null;
      let bestTs = -1;
      for (const ctx of list) {
        const ts = Math.max(Number(ctx.claimedAt) || 0, Number(ctx.updatedAt) || 0);
        if (!best || ts >= bestTs) { best = ctx; bestTs = ts; }
      }
      return best;
    };
    const pickByScope = pool => {
      const whole = pool.filter(ctx => ctx.scope === 'whole');
      if (whole.length) return pickNewest(whole);
      const nonPriv = pool.filter(ctx => !String(ctx.scope || '').startsWith('private-'));
      return nonPriv.length ? pickNewest(nonPriv) : null;
    };
    if (wantChan) {
      const exact = live.filter(ctx => String(ctx.discordChannelId || '') === wantChan);
      const hit = pickByScope(exact);
      if (hit) return hit;
      const untargeted = live.filter(ctx => !ctx.discordChannelId);
      const fallback = pickByScope(untargeted);
      if (fallback) return fallback;
    }
    return pickByScope(live);
  }

  async runAsk(ctx, ask) {
    const { id, seat_id: seatId, audience } = ask;
    const askStarted = Date.now();
    let answer = null;
    try {
      answer = this.sessionHandler?.answerAsk
        ? await this.sessionHandler.answerAsk(ctx, ask) : null;
    } catch (e) {
      this.log('discord_backup_ask_failed', ctx.room, ctx.scope,
        String(e.message || e));
      answer = null;
    }
    if (ask.turnSeq !== undefined &&
        ask.turnSeq !== ctx.turnSeq) {
      // Superseded by a newer interrupt while generating:
      // never speak or post the stale answer (it used to
      // capture a fresh speech epoch and play in full,
      // delaying the interrupting reply by a whole turn).
      this.log('discord_backup_turn_superseded', ctx.room,
        ctx.scope, 'stale answer dropped, not spoken');
      if (id) this.queueTypedAskAck(ctx, id);
      return { ok: true, superseded: true };
    }
    if (CONTROL_AUDIENCES.has(audience)) {
      // byok_llm_result / steward_model / topic_context: state only,
      // nothing spoken, nothing posted; ack so it clears.
      if (id) this.queueTypedAskAck(ctx, id);
      return { ok: true, control: audience };
    }
    if (answer?.duplicate || answer?.dropped && !answer?.answerText) {
      if (id) this.queueTypedAskAck(ctx, id);
      return { ok: true, duplicate: !!answer?.duplicate };
    }
    const stewardOnly = audience === 'steward_only';
    const answerText = String(answer?.answerText ||
      answer?.speechText || '').trim() ||
      (stewardOnly ? UNAVAILABLE_STEWARD_ONLY : UNAVAILABLE_GROUP);
    // Speak group/start_cue answers; steward_only NEVER speaks, even
    // if a handler wrongly returned spoken lines for it.
    let lines = answer?.spokenLines?.length
      ? answer.spokenLines : [answerText];
    if (stewardOnly && !answer?.relaySpoken) {
      if (answer?.spokenLines?.length)
        this.log('discord_backup_steward_only_speech_suppressed',
          ctx.room, ctx.scope);
      lines = [];
    } else if (stewardOnly && answer?.relaySpoken) {
      // Explicit "say: ..." — asker consented to that one line
      // aloud in the Steward voice; the direct answer itself
      // still posts private, relayed:false below.
      this.log('discord_backup_steward_explicit_say_spoken',
        ctx.room, ctx.scope, `lines:${lines.length}`);
    }
    // A cancel landing mid-answer (BYOK background especially) must
    // not speak into the channel afterwards; the typed answer still
    // posts, the server decides what a cancelled room does with it.
    if (lines.length &&
        this.sessions.get(this.key(ctx.room, ctx.scope)) !== ctx) {
      this.log('discord_backup_answer_after_cancel_not_spoken',
        ctx.room, ctx.scope);
      lines = [];
    }
    const llmMs = Date.now() - askStarted;
    const spoken = lines.length
      ? await this.speakLines(ctx, lines) : false;
    if (!CONTROL_AUDIENCES.has(audience)) {
      this.log('discord_stage', 'stage:reply',
        ctx.room, ctx.scope, 'audience:' + audience,
        `llm_ms:${llmMs}`,
        ...(answer?.timing?.llmFirstMs !== undefined
          ? [`llm_first_ms:${answer.timing.llmFirstMs}`]
          : []));
      this.log('discord_backup_turn_timing', ctx.room, ctx.scope,
        'audience:' + audience, `llm_ms:${llmMs}`,
        ...(ctx.voiceTurnAt
          ? [`since_voice_ms:${Date.now() - ctx.voiceTurnAt}`]
          : []),
        `speak_ms:${Date.now() - askStarted - llmMs}`,
        `streamed_lines:${answer?.streamedLines || 0}`,
        ...(answer?.timing?.firstUnitMs !== undefined
          ? [`first_unit_ms:${answer.timing.firstUnitMs}`]
          : []),
        ...(answer?.timing?.relayPickupMs !== undefined
          ? [`relay_pickup_ms:${answer.timing.relayPickupMs}`]
          : []),
        ...(answer?.timing?.llmFirstMs !== undefined
          ? [`llm_first_ms:${answer.timing.llmFirstMs}`]
          : []),
        ...(answer?.timing?.chainWaitMs !== undefined
          ? [`chain_wait_ms:${answer.timing.chainWaitMs}`]
          : []),
        ...(answer?.timing?.generationMs !== undefined
          ? [`generation_ms:${answer.timing.generationMs}`]
          : []),
        // Which model/thinking actually generated (host ack
        // carries both; no silent swap hides in llm_ms).
        ...(/^[A-Za-z0-9][A-Za-z0-9._:\/-]*$/
            .test(String(answer?.timing?.model || ''))
          ? [`model:${answer.timing.model}`] : []),
        ...(/^[A-Za-z0-9][A-Za-z0-9\/-]*$/
            .test(String(answer?.timing?.thinking || ''))
          ? [`thinking:${answer.timing.thinking}`] : []));
    }
    // Speak-before-post is deliberate (transcript appearing is not
    // proof of audio); this line pairs the two so a live log shows
    // exactly whether the posted answer was actually heard.
    if (!stewardOnly)
      this.log('discord_backup_answer_spoken', ctx.room, ctx.scope,
        'audience:' + audience, `spoken:${spoken}`,
        `answer_chars:${answerText.length}`,
        'posting typed answer next');
    this.queueTypedAnswers(ctx, [{
      id, seat_id: seatId,
      audience: stewardOnly ? 'steward_only' : 'group',
      answerText,
      relayed: stewardOnly ? false
        : answer?.relayed !== undefined ? answer.relayed === true
        : spoken,
    }]);
    return { ok: true, audience, spoken };
  }

  // ---- typed answer outbox (worker contract, retry-safe) ----
  queueExternalAnswer(ctx, entry) {
    this.queueTypedAnswers(ctx, [entry]);
    // Post now, not at poll end: a BYOK request gates host generation.
    this.flushTypedAnswers().catch(e =>
      this.log('discord_backup_typed_post_failed',
        String(e.message || e)));
  }

  queueTypedAnswers(ctx, answers) {
    for (const a of answers) {
      const id = String(a.id || '');
      const seatId = String(a.seat_id || '');
      const text = String(a.answerText || '').trim();
      if (!TYPED_ID_RE.test(id) || !TYPED_ID_RE.test(seatId) || !text) {
        if (id) this.queueTypedAskAck(ctx, id);
        continue;
      }
      const audience = a.audience === 'steward_only'
        ? 'steward_only'
        : a.audience === 'byok_llm_request'
        ? 'byok_llm_request'
        : a.audience === 'voice_transcript'
        ? 'voice_transcript'
        : a.audience === 'discord_invite'
        ? 'discord_invite'
        : a.audience === 'discord_state'
        ? 'discord_state' : 'group';
      const entry = {
        room: ctx.room, scope: ctx.scope,
        session_id: ctx.sessionId || null,
        id, seat_id: seatId, audience,
        answerText: text.slice(0,
          audience === 'byok_llm_request' ? 12000 : 2000),
        relayed: audience === 'steward_only' ? false
          : a.relayed === true,
      };
      const dup = this.pendingTypedAnswers.some(p =>
        p.id === entry.id && p.scope === entry.scope &&
        (p.session_id === entry.session_id || !p.session_id ||
          !entry.session_id));
      if (!dup) {
        // Priority lane: a BYOK request gates generation;
        // it must not queue behind voice-transcript/ack
        // posts (audit 2026-12-22 head-of-line blocking).
        if (entry.audience === 'byok_llm_request') {
          const at = this.pendingTypedAnswers.findIndex(
            p => p.audience !== 'byok_llm_request');
          if (at === -1) this.pendingTypedAnswers.push(entry);
          else this.pendingTypedAnswers.splice(at, 0, entry);
        } else this.pendingTypedAnswers.push(entry);
      }
    }
    if (this.pendingTypedAnswers.length > PENDING_TYPED_CAP) {
      const dropped = this.pendingTypedAnswers.length -
        PENDING_TYPED_CAP;
      this.pendingTypedAnswers.splice(0, dropped);
      this.log('discord_backup_outbox_trimmed', 'count:' + dropped);
    }
  }

  queueTypedAskAck(ctx, id) {
    if (!ctx.sessionId || !id) return;
    if (!this.pendingTypedAskAcks.some(a =>
        a.session_id === ctx.sessionId && a.scope === ctx.scope &&
        a.id === id))
      this.pendingTypedAskAcks.push(
        { session_id: ctx.sessionId, scope: ctx.scope, id });
  }

  // Single-flight flush: BYOK-request posts race poll-end posts
  // otherwise (server dedupes, but no reason to send twice).
  flushTypedAnswers() {
    const run = (this.flushChain || Promise.resolve())
      .then(() => this.flushTypedAnswersInner());
    this.flushChain = run.catch(() => {});
    return run;
  }

  async flushTypedAnswersInner() {
    let posted = 0;
    const groups = new Map();
    let unroutable = 0;
    for (const e of this.pendingTypedAnswers) {
      if (!e.session_id) { unroutable += 1; continue; }
      const k = e.session_id + '\n' + e.scope;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    }
    for (const entries of groups.values()) {
      let rest = entries;
      while (rest.length) {
        const chunk = [];
        let bytes = 256;
        for (const e of rest) {
          const n = JSON.stringify(e).length + 1;
          if (chunk.length && (chunk.length >= 20 ||
              bytes + n > 12000)) break;
          chunk.push(e); bytes += n;
        }
        const acks = this.pendingTypedAskAcks.filter(a =>
          a.session_id === chunk[0].session_id &&
          a.scope === chunk[0].scope);
        let ok = false, why = '';
        try {
          const r = await this.fetchImpl(this.config.url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              action: 'typed_answer',
              worker_key: this.config.workerKey,
              session_id: chunk[0].session_id,
              scope: chunk[0].scope,
              typed_answers: chunk.map(e => ({ id: e.id,
                seat_id: e.seat_id, audience: e.audience,
                answerText: e.answerText, relayed: e.relayed })),
              typed_ask_acks: acks.map(a => a.id),
            }),
            signal: AbortSignal.timeout?.(4000),
          });
          if (!r.ok) why = 'typed_answer_http_' + r.status;
          else {
            const j = await r.json().catch(() => null);
            if (j?.ok === true) ok = true;
            else why = 'typed_answer_bad_shape';
          }
        } catch (e) {
          why = 'typed_answer_post_error';
        }
        if (!ok) {
          this.log('discord_backup_typed_post_failed',
            chunk[0].scope, 'count:' + chunk.length, why);
          break; // stays queued for the next poll
        }
        const done = new Set(chunk);
        this.pendingTypedAnswers =
          this.pendingTypedAnswers.filter(p => !done.has(p));
        const ackDone = new Set(acks);
        this.pendingTypedAskAcks =
          this.pendingTypedAskAcks.filter(a => !ackDone.has(a));
        posted += chunk.length;
        rest = rest.slice(chunk.length);
      }
    }
    if (unroutable)
      this.log('discord_backup_typed_unroutable',
        `count:${unroutable}`,
        'reason:no_session_id_on_claim');
    return { posted, pending: this.pendingTypedAnswers.length,
      unroutable };
  }

  queueRepend(id, delayMs = 0) {
    if (!id) return;
    const at = this.now() + delayMs;
    const old = this.pendingRepend.find(r => r.id === id);
    if (old) old.at = Math.min(old.at, at);
    else this.pendingRepend.push({ id, at });
  }

  dueRependIds() {
    const now = this.now();
    const due = this.pendingRepend
      .filter(r => r.at <= now).map(r => r.id);
    this.pendingRepend = this.pendingRepend.filter(r => r.at > now);
    return due;
  }
}
