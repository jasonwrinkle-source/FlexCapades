// Steward session adapter for the Discord backup bot (2026-12-22).
//
// Reuse assessment: steward-livekit/src/session.js is a pure session
// core (transport/STT/LLM/TTS/MCP injected; its only require is
// node:crypto) and providers.js loads @livekit/agents lazily, only
// for the livekit-inference provider. So the Discord backup reuses
// the real FacilitatorSession + makeLlm + McpClient with zero LiveKit
// dependencies, as long as CAPADES_LLM_PROVIDER is not
// livekit-inference (minutes exhausted anyway — that provider is
// treated as unconfigured here, never loaded).
//
// How speech works without a LiveKit adapter: the session's tts is
// the identity (text in, text out) and its speak() collects lines
// per operation; the poller then speaks the collected lines through
// the Discord speak/TTS queue exactly once. A line produced outside
// an operation (director escalation fallback timer) goes to
// onLateSpeak instead of being lost. Steward-alone answers never
// reach speak() in the session core, and the poller refuses to speak
// them regardless — two locks.
//
// Answer brain, in order:
//   1. Host BYOK: a typed ask carrying steward_model byok:<provider>:
//      <model> generates in the host browser via the ai-keys broker
//      (session onByokRequest -> poller typed_answer post; result
//      returns as a byok_llm_result ask). No key on this PC.
//   2. CAPADES_LLM_URL (+ CAPADES_LLM_MODEL, CAPADES_LLM_KEY): any
//      OpenAI-compatible /chat/completions endpoint, env-only key.
//   3. Neither: answerAsk returns null and the poller posts/speaks
//      its plain unavailable answer. Verbatim director lines and
//      steering still work — they need no brain.
//
// Hearing: bot.js transcribes Discord voice locally (Whisper on
// the bot PC; audio never stored) and routes transcripts here as
// voice turns. bot.js posts the listening notice in-channel on
// claim (with opt-out), so sessions stay announced:true — the
// core's spoken announce would otherwise gate typed asks too. Recording stays the separate consent-gated
// /townhall record flow.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StreamCoalescer, stripStreamedPrefix }
  from './speech-playback.js';

const require = createRequire(import.meta.url);
const FALLBACK_CONTROL_AUDIENCES = new Set(
  ['byok_llm_result', 'byok_llm_partial', 'steward_model',
   'topic_context', 'voice_choice']);
let CONTROL_AUDIENCES = FALLBACK_CONTROL_AUDIENCES;
try {
  const protoPath = join(dirname(fileURLToPath(import.meta.url)),
    '..', '..', 'steward-livekit', 'src', 'voice-protocol-core.js');
  if (existsSync(protoPath))
    CONTROL_AUDIENCES = require(protoPath).CONTROL_AUDIENCES || FALLBACK_CONTROL_AUDIENCES;
} catch { /* fallback set above */ }

function loadStewardCore(env, deps) {
  if (deps.FacilitatorSession && deps.makeLlm && deps.McpClient)
    return deps;
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    env.CAPADES_STEWARD_CORE_DIR,
    join(here, '..', '..', 'steward-livekit', 'src'),
  ].filter(Boolean);
  for (const dir of candidates) {
    if (!existsSync(join(dir, 'session.js'))) continue;
    return {
      FacilitatorSession:
        require(join(dir, 'session.js')).FacilitatorSession,
      makeLlm: require(join(dir, 'providers.js')).makeLlm,
      McpClient: require(join(dir, 'mcp-client.js')).McpClient,
    };
  }
  return null;
}

// Returns a handler for DiscordBackupPoller, or null when the
// steward core is not beside this bot (poller then answers typed
// asks with its plain unavailable line; verbatim still speaks).
export function createStewardSessionHandler({
  env = process.env, log = (...a) => console.error(...a),
  onLateSpeak = null, deps = {},
} = {}) {
  let core = null;
  try { core = loadStewardCore(env, deps); }
  catch (e) {
    log('discord_backup_steward_core_failed', String(e.message || e));
    return null;
  }
  if (!core) {
    log('discord_backup_steward_core_missing',
      'steward-livekit/src not found beside discord-bot; ' +
      'typed asks get the plain unavailable answer');
    return null;
  }
  // Jason 2026-12-26 12:29-12:31 CST: Steward brain out of default
  // path (kept dormant, reactivatable via CAPADES_STEWARD_BRAIN_ENABLED=1).
  // Default mode is voice transport (ears/mouth) + dumb fallback waker
  // relay to room.php; BYOK for STT/TTS remains separate and active.
  const brainEnabled = /^(1|true|yes|on)$/i.test(
    String(env.CAPADES_STEWARD_BRAIN_ENABLED || '').trim()
  );
  const inferenceProvider =
    env.CAPADES_LLM_PROVIDER === 'livekit-inference';
  if (brainEnabled && inferenceProvider)
    log('discord_backup_llm_inference_ignored',
      'CAPADES_LLM_PROVIDER=livekit-inference is not used on the ' +
      'Discord backup (no LiveKit deps/minutes); set CAPADES_LLM_URL ' +
      'or rely on host BYOK');
  const llmConfigured = brainEnabled && !!env.CAPADES_LLM_URL && !inferenceProvider;
  // Never let makeLlm reach for the LiveKit SDK from this process.
  const llmEnv = { ...env };
  if (inferenceProvider) delete llmEnv.CAPADES_LLM_PROVIDER;
  const sessions = new Map(); // room:scope -> entry
  let byokPoster = null;

  function ensure(ctx) {
    const key = `${ctx.room}:${ctx.scope}`;
    let entry = sessions.get(key);
    if (entry) { entry.ctx = ctx; updateContext(ctx); return entry; }
    const mcp = new core.McpClient({
      url: env.CAPADES_MCP_URL || 'https://capades.io/mcp',
      token: env.CAPADES_MCP_TOKEN || null,
    });
    entry = { ctx, collector: null, chain: Promise.resolve(),
      session: null, progress: null };
    const session = new core.FacilitatorSession({
      room: ctx.room, scope: ctx.scope, skin: ctx.skin,
      allowAdultNsfwChannel: ctx.nsfwChannelVerified === true,
      mcp,
      mcpBinding: ctx.mcpBinding || null,
      // NOT CAPADES_ROOM_URL: in discord-bot that env is the room
      // join link for the two-QR flow. This is the room API the
      // session relays facilitator lines to.
      roomUrl: env.CAPADES_ROOM_API_URL ||
        'https://capades.io/mcp/room.php',
      stt: async () => { throw new Error('stt_not_configured'); },
      llm: brainEnabled
        ? core.makeLlm(llmEnv)
        : async () => { throw new Error('steward_brain_dormant'); },
      // Voice-tagged identity TTS: the session core already
      // chooses facilitator vs steward per line (Selene/Ashley
      // on LiveKit); carry that choice through the collector
      // instead of flattening every line to one Discord voice
      // (Jason 2026-12-22: only hear one voice).
      tts: async (text, opts = {}) => ({
        text: String(text || '').trim(),
        voice: opts.voice === 'steward' ? 'steward' : 'facilitator',
      }),
      speak: async audio => {
        const line = typeof audio === 'string'
          ? { text: audio.trim(), voice: 'facilitator' }
          : { text: String(audio?.text || '').trim(),
              voice: audio?.voice === 'steward'
                ? 'steward' : 'facilitator' };
        if (!line.text) return;
        if (entry.collector && entry.streamLive && onLateSpeak) {
          // Streaming audio: first fragment speaks NOW;
          // later fragments coalesce to sane units before
          // enqueue (live 23:21: 11-53 char fragments each
          // a queue unit, depth 7, long pauses). Flagged
          // streamed so the poller never repeats them.
          // Await only ENQUEUE, never playback.
          line.streamed = true;
          entry.collector.push(line);
          const prog = entry.activeProgress || entry.progress;
          if (prog) {
            prog.streamedLines += 1;
            if (!prog.firstStreamAt)
              prog.firstStreamAt = Date.now();
          }
          if (!entry.coalescer) {
            entry.coalescer = new StreamCoalescer({
              emit: merged => {
                Promise.resolve(onLateSpeak(
                  merged.text, entry.ctx, merged))
                  .catch(e => log(
                    'discord_backup_stream_speak_failed',
                    String(e?.message || e)));
              } });
          }
          const first = !entry.coalescer.emittedFirst;
          let finishFirst = null;
          if (first) {
            const waited = new Promise(resolve => {
              let done = false;
              finishFirst = () => { if (!done) {
                done = true; resolve(); } };
              line.onEnqueued = finishFirst;
              setTimeout(finishFirst, 1500).unref?.();
            });
            entry.coalescer.push(line);
            await waited;
          } else entry.coalescer.push(line);
        }
        else if (entry.collector) entry.collector.push(line);
        else if (onLateSpeak)
          Promise.resolve(onLateSpeak(line.text, entry.ctx, line))
            .catch(e => log('discord_backup_late_speak_failed',
              String(e?.message || e)));
        else log('discord_backup_late_line_unspoken', key);
      },
      announced: true, // bot.js posts listening notice on claim
      log,
    });
    entry.session = session;
    session.onByokRequest = req => {
      if (!byokPoster) throw new Error('byok_host_unavailable');
      byokPoster(entry.ctx, req);
    };
    sessions.set(key, entry);
    updateContext(ctx);
    return entry;
  }

  function updateContext(ctx) {
    const entry = sessions.get(`${ctx.room}:${ctx.scope}`);
    if (!entry) return;
    entry.ctx = ctx;
    if (ctx.mcpBinding) entry.session.setMcpBinding(ctx.mcpBinding);
    if (ctx.stewardModel !== undefined && ctx.stewardModel !== null)
      entry.session.setStewardModel(ctx.stewardModel);
    // Bound topic durable on the assignment row like the
    // brain (23:52: facilitator said no topic set yet —
    // voice turns carry no topic, and the one-shot
    // topic_context ask was acked/cleared before a bot
    // rebuild). Apply whenever the poller hands it over;
    // empty string is the host's explicit "none set".
    const topicContext = ctx.topicContext ?? ctx.topic_context;
    const topicId = ctx.topicId ?? ctx.topic_id;
    if (topicContext || topicId)
      entry.session.setTopicContext(topicContext || null,
        topicId || null);
    else if (topicContext === '' || topicId === '')
      entry.session.clearTopicContext?.();
  }

  // Serialize spoken operations per session so collectors cannot
  // interleave. Control asks bypass the chain: a byok_llm_result
  // must resolve the turn that is holding it.
  function serialized(entry, run, opts = {}) {
    // Progress is PER TURN (replies timeout 23:52): one shared
    // slot meant a queued turn inherited the prior turn's
    // generationDone/streamedLines (watchdog stood down
    // forever) or reset them while prior speech still played
    // (failure line over speech). Keyed by turnSeq; created
    // at queue time so chain-wait is a named stage.
    const progress = { turnSeq: opts.turnSeq ?? null,
      queuedAt: opts.queuedAt || Date.now(),
      chainStartedAt: null, streamedLines: 0,
      firstStreamAt: null, generationDone: false,
      generationDoneAt: null };
    if (progress.turnSeq !== null) {
      entry.progressBySeq = entry.progressBySeq || new Map();
      entry.progressBySeq.set(progress.turnSeq, progress);
      while (entry.progressBySeq.size > 8)
        entry.progressBySeq.delete(
          entry.progressBySeq.keys().next().value);
    }
    const task = async () => {
      // Superseded/watchdog-failed while queued: skip without
      // generating. Running it anyway held the chain for a
      // whole extra BYOK generation behind the current turn.
      if (progress.turnSeq !== null &&
          entry.ctx.turnSeq !== undefined &&
          entry.ctx.turnSeq !== progress.turnSeq) {
        log('discord_backup_turn_stage', entry.ctx.room,
          entry.ctx.scope, 'stage:chain_skipped_superseded',
          `chain_wait_ms:${Date.now() - progress.queuedAt}`);
        return { dropped: true, superseded: true,
          spokenLines: [], streamedLines: 0, timing: {
            chainWaitMs: Date.now() - progress.queuedAt } };
      }
      const collector = [];
      entry.collector = collector;
      entry.streamLive = !!opts.streamLive;
      entry.progress = progress;
      entry.activeProgress = progress;
      progress.chainStartedAt = Date.now();
      entry.session.byokTag = progress.turnSeq;
      // Per-turn BYOK timing/identity: a prior turn's
      // model/thinking must never label this turn.
      entry.session.byokTiming = {};
      log('discord_backup_turn_stage', entry.ctx.room,
        entry.ctx.scope, 'stage:chain_started',
        `chain_wait_ms:${progress.chainStartedAt -
          progress.queuedAt}`);
      try {
        const r = await run();
        progress.generationDone = true;
        progress.generationDoneAt = Date.now();
        entry.coalescer?.flush();
        entry.coalescer = null;
        const streamed = collector.filter(l => l.streamed)
          .map(l => l.text);
        const rest = collector.filter(l => !l.streamed)
          .map(l => ({ ...l,
            text: stripStreamedPrefix(l.text, streamed) }))
          .filter(l => l.text);
        const timing = { chainWaitMs:
          progress.chainStartedAt - progress.queuedAt,
          generationMs: progress.generationDoneAt -
            progress.chainStartedAt };
        if (progress.firstStreamAt)
          timing.firstUnitMs =
            progress.firstStreamAt - progress.queuedAt;
        const meta = entry.session.byokTiming || {};
        if (meta.relayPickupMs !== undefined)
          timing.relayPickupMs = meta.relayPickupMs;
        if (meta.llmFirstMs !== undefined)
          timing.llmFirstMs = meta.llmFirstMs;
        if (meta.provider !== undefined)
          timing.provider = meta.provider;
        if (meta.model !== undefined)
          timing.model = meta.model;
        if (meta.thinking !== undefined)
          timing.thinking = meta.thinking;
        return { ...r, spokenLines: rest, timing,
          streamedLines: streamed.length };
      } finally {
        if (entry.collector === collector) {
          entry.collector = null; entry.streamLive = false;
        }
        if (entry.activeProgress === progress)
          entry.activeProgress = null;
        if (entry.session.byokTag === progress.turnSeq)
          entry.session.byokTag = null;
      }
    };
    const next = entry.chain.then(task, task);
    entry.chain = next.catch(() => {});
    return next;
  }

  function seatFor(entry, ctx, ask) {
    const seatId = ask.seat_id;
    const meta = (ctx.seats || {})[seatId] || {};
    const veiled = meta.veiled === true || ask.veiled === true ||
      ask.anonymous === true;
    const seat = { ...meta, id: seatId,
      voiceRoom: entry.session.voiceRoom, veiled };
    if (veiled) delete seat.name;
    return seat;
  }

  return {
    brainEnabled,
    llmConfigured,
    setByokPoster(fn) { byokPoster = fn; },
    turnProgress(ctx, turnSeq) {
      const entry = sessions.get(`${ctx.room}:${ctx.scope}`);
      if (!entry) return null;
      const prog = turnSeq !== undefined && turnSeq !== null
        ? entry.progressBySeq?.get(turnSeq) || null
        : entry.progress || null;
      if (!prog) return null;
      return { ...prog,
        byok: entry.session.byokPendingInfo?.(prog.turnSeq)
          || [] };
    },
    retryPending(ctx, turnSeq) {
      const entry = sessions.get(`${ctx.room}:${ctx.scope}`);
      return entry?.session.retryByokPending?.(turnSeq) || 0;
    },
    ensure(ctx) { ensure(ctx); },
    updateContext,
    addSteering(ctx, note) {
      return ensure(ctx).session.addSteering(note);
    },
    async speakVerbatim(ctx, verbatim) {
      const entry = ensure(ctx);
      return serialized(entry,
        () => entry.session.speakVerbatim(verbatim));
    },
    // Dumb fallback waker relay (Jason 2026-12-26): posts heard Discord
    // voice / Discord text straight to room.php (host_comment ->
    // picked_up_comments -> wakes room_wait & fires MCP Events) with
    // zero Steward-brain LLM generation. Private & Veiled locks held.
    relayVoiceTurn(ctx, { name = '', text = '', anonymous = false,
      veiled = false, source = 'voice' } = {}) {
      if (!ctx || String(ctx.scope || '').startsWith('private-'))
        return { ok: false, reason: 'private_scope' };
      if (veiled === true)
        return { ok: false, reason: 'veiled_refused' };
      const clean = String(text || '').trim().slice(0, 500);
      if (!clean) return { ok: false, reason: 'empty' };
      const entry = ensure(ctx);
      const speaker = anonymous ? '' : String(name || 'a participant').slice(0, 80);
      entry.session.queueVoiceTurn(speaker, clean, !!anonymous);
      log('discord_backup_waker_relay', ctx.room, ctx.scope,
        'source:' + String(source || 'voice'),
        'binding:' + (entry.session.mcpBinding ? 'set' : 'pending'),
        `chars:${clean.length}`);
      return { ok: true, relayedToRoom: !!entry.session.mcpBinding,
        queued: !entry.session.mcpBinding };
    },
    async answerAsk(ctx, ask) {
      const entry = ensure(ctx);
      const audience = ask.audience;
      const seat = seatFor(entry, ctx, ask);
      const opts = {
        audience,
        anonymous: seat.veiled,
        topicId: ask.topic_id || ask.topicId || null,
        topicContext: ask.topic_context || ask.topicContext || null,
        stewardModel: ask.steward_model !== undefined
          ? ask.steward_model
          : (ask.stewardModel !== undefined ? ask.stewardModel : null),
        id: ask.id,
      };
      if (CONTROL_AUDIENCES.has(audience)) {
        const r = await entry.session.typedTurn(
          ask.text || '', seat, opts);
        return { ...r, spokenLines: [] };
      }
      const model = opts.stewardModel ?? entry.session.stewardModel;
      // Capability / explicit-say direct Steward asks are
      // deterministic in the core and need no answer brain.
      const deterministicSteward = audience === 'steward_only' &&
        (/^\s*(?:please\s+)?(?:say\b|announce\b|tell\s+(?:the\s+)?(?:room|everyone|group)\b|speak\s*[.!]?\s*$)/i
          .test(ask.text || '') ||
         /\b(?:can|could|are you able to)\b[^.?!]{0,40}\b(?:speak|talk|use your voice)\b/i
          .test(ask.text || ''));
      if (!brainEnabled && !deterministicSteward) {
        return { ok: true, dormant: true, answerText: null,
          speechText: null, spokenLines: [] };
      }
      if (!deterministicSteward && !llmConfigured &&
          !/^byok:/.test(String(model || ''))) {
        // Plain log so the next live break names itself:
        // model here is the host choice that reached this
        // session (provider:model, never a key).
        log('discord_backup_brain_unconfigured', ctx.room,
          ctx.scope, 'audience:' + audience,
          'model:' + (String(model || '') || 'none'),
          'llm_url:' + (llmConfigured ? 'set' : 'unset'));
        return null; // poller: plain unavailable answer
      }
      const streamLive = (audience === 'group' ||
        audience === 'start_cue') &&
        !ctx.scope.startsWith('private-');
      return await serialized(entry, async () => {
        // Discord voice transcript: real voice turn — consent /
        // opt-out phrase / announce gates live in the core. The
        // seat is consentGranted because bot.js announced
        // listening in-channel on claim and honours opt-outs
        // (slash command + "opt out" phrase) before routing.
        const r = ask.voice
          ? await entry.session.turn(ask.text || '',
              { ...seat, consentGranted: true,
                name: ask.speaker_name || seat.name,
                nameSharedScopes: [ctx.scope] }, opts)
          : await entry.session.typedTurn(
              ask.text || '', seat, opts);
        return {
          ...r,
          answerText: r.answerText || r.speechText || null,
          audience: r.audience || audience,
        };
      }, { streamLive, turnSeq: ask.turnSeq ?? null,
        queuedAt: ask.queuedAt || null });
    },
    // Interrupt: free the serialized chain from a superseded
    // BYOK generation instead of waiting out byok_host_timeout.
    cancelPending(ctx, opts = {}) {
      const entry = sessions.get(`${ctx.room}:${ctx.scope}`);
      return entry?.session.cancelByokPending?.(
        'byok_superseded', opts) || 0;
    },
    close(ctx) {
      const key = `${ctx.room}:${ctx.scope}`;
      const entry = sessions.get(key);
      if (entry) {
        entry.session.close();
        sessions.delete(key);
      }
    },
  };
}
