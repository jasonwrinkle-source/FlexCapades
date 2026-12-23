"use strict";
/* Real STT/LLM/TTS adapters. Keys come only from the worker process
   environment (BYOK/broker-issued), never repo/chat/logs. Any missing
   or failing provider throws; the session degrades to nonvoice text.
   Contracts (env-configured, provider-agnostic):
   - CAPADES_STT_URL: POST audio/wav -> {text} (BYOK), or
     CAPADES_STT_PROVIDER=livekit-inference: LiveKit Inference STT
     via @livekit/agents inference.STT (free credits hard-cap;
     exhausted credits degrade to nonvoice, never bill)
   - CAPADES_LLM_URL: OpenAI-compatible /chat/completions
     (point at the BYOK broker or a provider); CAPADES_LLM_MODEL
   - CAPADES_TTS_URL: POST {text} -> audio/wav|pcm; otherwise a local
     espeak-ng/espeak/flite engine if installed (no key, no spend). */
const { execFile } = require("node:child_process");
const fs = require("node:fs"); const os = require("node:os");
const path = require("node:path");
function authHeaders(key) { return key
  ? { authorization: "Bearer " + key } : {}; }
async function fetchOrThrow(url, opts, timeoutMs = 20000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    if (!r.ok) throw new Error("provider_http_" + r.status);
    return r;
  } finally { clearTimeout(t); }
}
/* LiveKit Inference STT adapter. The worker hands over one wav
   utterance (energy-chunked, max 20s); the Agents SDK inference
   stream wants PCM frames and emits interim/final transcript
   events. Credentials: on LiveKit Cloud agent hosting the platform
   job token carries inference claims and no key is needed; off
   platform, LIVEKIT_INFERENCE_API_KEY/SECRET (or LIVEKIT_API_KEY/
   SECRET) in the worker environment only. Missing credentials or
   exhausted free credits throw; the session degrades to nonvoice.
   Never a billing path: free Build plan credits hard-cap. */
const STT_MAX_SECONDS = 25;
function sttConfig(env = process.env) {
  const inference = env.CAPADES_STT_PROVIDER === "livekit-inference";
  return { provider: inference ? "livekit-inference"
      : (env.CAPADES_STT_URL ? "byok-url" : "none"),
    model: env.CAPADES_STT_MODEL || "deepgram/nova-3",
    language: env.CAPADES_STT_LANGUAGE || "en",
    sampleRate: 16000, pilot: inference };
}
function wavToPcm16(audio) {
  const buf = Buffer.isBuffer(audio) ? audio : Buffer.from(audio || []);
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF")
    return { pcm: new Int16Array(buf.buffer, buf.byteOffset,
      Math.floor(buf.length / 2)), sampleRate: 16000 };
  let off = 12, sampleRate = 16000, channels = 1, data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") { channels = buf.readUInt16LE(off + 10);
      sampleRate = buf.readUInt32LE(off + 12); }
    if (id === "data") { data = buf.subarray(off + 8, off + 8 + size); break; }
    off += 8 + size + (size % 2);
  }
  if (!data) throw new Error("stt_bad_audio");
  const frames = Math.floor(data.length / 2 / Math.max(1, channels));
  const pcm = new Int16Array(frames);
  for (let i = 0; i < frames; i++)
    pcm[i] = data.readInt16LE(i * Math.max(1, channels) * 2);
  return { pcm, sampleRate };
}
let inferenceSttClient = null;
function loadInferenceStt(env, deps = {}) {
  if (deps.createStt) return deps.createStt(env);
  if (inferenceSttClient) return inferenceSttClient;
  let agents;
  try { agents = require("@livekit/agents"); }
  catch { throw new Error("stt_sdk_not_installed"); }
  try { agents.initializeLogger({ pretty: false, level: "error" }); }
  catch { /* already initialized */ }
  const cfg = sttConfig(env);
  const apiKey = env.LIVEKIT_INFERENCE_API_KEY ||
    env.CAPADES_LIVEKIT_INFERENCE_KEY || env.LIVEKIT_API_KEY || "";
  const apiSecret = env.LIVEKIT_INFERENCE_API_SECRET ||
    env.CAPADES_LIVEKIT_INFERENCE_SECRET || env.LIVEKIT_API_SECRET || "";
  try {
    inferenceSttClient = new agents.inference.STT({
      model: cfg.model, language: cfg.language,
      sampleRate: cfg.sampleRate,
      ...(apiKey && apiSecret ? { apiKey, apiSecret } : {}) });
  } catch (e) {
    if (/apiKey is required/i.test(String(e && e.message)))
      throw new Error("stt_not_configured");
    throw e;
  }
  return inferenceSttClient;
}
function makeInferenceStt(env = process.env, deps = {}) {
  return async (audio) => {
    const { pcm, sampleRate } = wavToPcm16(audio);
    if (!pcm.length) throw new Error("stt_empty_audio");
    if (pcm.length / sampleRate > STT_MAX_SECONDS)
      throw new Error("stt_too_long");
    const client = loadInferenceStt(env, deps);
    const stream = client.stream();
    const frameOf = deps.frameOf || ((slice) => {
      const { AudioFrame } = require("@livekit/rtc-node");
      return new AudioFrame(slice, sampleRate, 1, slice.length); });
    const finals = []; let interim = "";
    /* Early exit: final transcript arrives long before the
       inference stream closes (live 2026-12-22 turn_timing
       stt_ms 4400-8000 for <2s audio — collect-until-close
       was most of the 20s lag). Resolve 250ms after the
       last final (grace for a trailing segment), or when
       the stream ends, whichever first. */
    let graceTimer = null, settle, collectError = null;
    const done = new Promise((r) => { settle = r; });
    const armGrace = () => { clearTimeout(graceTimer);
      graceTimer = setTimeout(settle, deps.finalGraceMs ?? 100); };
    const collect = (async () => {
      try {
        for await (const ev of stream) {
          const text = ev && ev.alternatives && ev.alternatives[0] &&
            ev.alternatives[0].text;
          if (typeof text !== "string" || !text) continue;
          if (ev.type === 2) { finals.push(text.trim()); armGrace(); }
          else if (ev.type === 1) interim = text.trim();
        }
      } catch (e) { collectError = e; }
      finally { settle(); }
    })();
    collect.catch(() => {});
    const frameSize = Math.floor(sampleRate / 50); /* 20ms */
    for (let i = 0; i < pcm.length; i += frameSize)
      /* Copy: rtc-node AudioFrame.protoInfo() points native
         code at data.buffer ignoring byteOffset, so subarray
         views all read from the utterance start — STT heard
         the first 20ms looped (stt_bad_response snags) and
         TTS published the same buzz. Fresh buffer per frame. */
      stream.pushFrame(frameOf(Int16Array.from(
        pcm.subarray(i, i + frameSize))));
    /* Trailing silence so endpointing emits a final for short
       utterances instead of nothing (live stt_bad_response
       snags on ~1s turns, 2026-12-22). */
    const silence = new Int16Array(frameSize);
    for (let i = 0; i < 5; i++) stream.pushFrame(frameOf(silence)); /* 100ms */
    if (stream.flush) stream.flush();
    stream.endInput();
    let timer;
    try {
      await Promise.race([done, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("stt_timeout")),
          deps.timeoutMs || 8000); })]);
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
        throw new Error("stt_credits_exhausted");
      throw e;
    } finally { clearTimeout(timer); clearTimeout(graceTimer); }
    if (collectError && !finals.length && !interim) {
      const msg = String(collectError.message || collectError);
      if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
        throw new Error("stt_credits_exhausted");
      throw collectError; }
    const text = finals.filter(Boolean).join(" ") || interim;
    /* No transcript = no speech heard, not a provider snag:
       return empty and the session drops it silently instead
       of announcing "hit a snag (stt: stt_bad_response)". */
    return text;
  };
}
function makeStt(env = process.env, deps = {}) {
  if (sttConfig(env).provider === "livekit-inference")
    return makeInferenceStt(env, deps);
  return async (audio) => {
    if (!env.CAPADES_STT_URL) throw new Error("stt_not_configured");
    const body = Buffer.isBuffer(audio) ? audio : Buffer.from(audio || []);
    const r = await fetchOrThrow(env.CAPADES_STT_URL, { method: "POST",
      headers: { "content-type": "audio/wav",
        ...authHeaders(env.CAPADES_STT_KEY || env.CAPADES_BROKER_KEY) },
      body });
    let j;
    try { j = await r.json(); }
    catch { throw new Error("stt_bad_response"); }
    if (!j || typeof j.text !== "string")
      throw new Error("stt_bad_response");
    return j.text;
  };
}
/* Live brain is host-chosen BYOK (CAPADES_LLM_URL/MODEL via the
   broker or provider direct). LiveKit Inference is pilot-only:
   CAPADES_LLM_PROVIDER=livekit-inference uses the Agents SDK
   inference.LLM, mirroring inference STT above. On LiveKit Cloud
   agent hosting the platform job token carries inference claims
   and no key is needed; off platform, LIVEKIT_INFERENCE_API_KEY/
   SECRET (or CAPADES_LIVEKIT_INFERENCE_KEY/SECRET, or
   LIVEKIT_API_KEY/SECRET) in the worker environment only.
   2026-12-21 live bug: the old path POSTed raw HTTP to the
   inference endpoint with an empty key and model "default" —
   every reply failed auth/model and the room heard silence.
   Free credits hard-cap, never bill; exhausted credits degrade
   to nonvoice plainly. Default remains BYOK. */
const INFERENCE_LLM_DEFAULT_MODEL = "openai/gpt-4.1-mini";
/* Host-chosen Steward brain (Jason 2026-12-22: mini is
   "pretty stupid"; selector in room setup). Inference ids
   verified in LiveKit catalog 2026-12-22; BYOK custom ids
   pass through for the worker-env endpoint/key — browser
   broker keys never travel to the worker. */
const STEWARD_INFERENCE_MODELS = [
  "openai/gpt-4.1-mini", "openai/gpt-5-mini",
  "openai/gpt-4.1", "openai/gpt-5"];
function cleanStewardModel(m) {
  const s = String(m || "").trim().slice(0, 120);
  return /^[A-Za-z0-9][A-Za-z0-9._:\/-]*$/.test(s) ? s : "";
}
function llmConfig(env = process.env) {
  if (env.CAPADES_LLM_PROVIDER === "livekit-inference") {
    const model = env.CAPADES_LLM_MODEL;
    return { provider: "livekit-inference",
      url: env.CAPADES_LLM_URL || "",
      key: env.CAPADES_LIVEKIT_INFERENCE_KEY ||
        env.LIVEKIT_INFERENCE_API_KEY || env.LIVEKIT_API_KEY || "",
      secret: env.CAPADES_LIVEKIT_INFERENCE_SECRET ||
        env.LIVEKIT_INFERENCE_API_SECRET ||
        env.LIVEKIT_API_SECRET || "",
      /* "default" is not an inference model id; map the legacy
         placeholder to a real cheap voice model. */
      model: !model || model === "default"
        ? INFERENCE_LLM_DEFAULT_MODEL : model,
      pilot: true };
  }
  return { provider: env.CAPADES_LLM_URL ? "byok-url" : "none",
    url: env.CAPADES_LLM_URL || "",
    key: env.CAPADES_LLM_KEY || env.CAPADES_BROKER_KEY || "",
    model: env.CAPADES_LLM_MODEL || "default", pilot: false };
}
function llmMessages({ system, speaker, text, transcript }) {
  return [{ role: "system", content: system },
    ...(transcript || []).slice(0, -1).map((t) => ({
      role: t.who === "facilitator" ? "assistant" : "user",
      content: t.who + ": " + t.text })),
    { role: "user", content: speaker + ": " + text }];
}
let inferenceLlmClients = {};
function loadInferenceLlm(env, deps = {}, modelOverride) {
  if (deps.createLlm) return deps.createLlm(env, modelOverride);
  const wantModel = modelOverride || llmConfig(env).model;
  if (inferenceLlmClients[wantModel])
    return inferenceLlmClients[wantModel];
  let agents;
  try { agents = require("@livekit/agents"); }
  catch { throw new Error("llm_sdk_not_installed"); }
  try { agents.initializeLogger({ pretty: false, level: "error" }); }
  catch { /* already initialized */ }
  const cfg = llmConfig(env);
  try {
    inferenceLlmClients[wantModel] = new agents.inference.LLM({
      model: wantModel,
      modelOptions: { temperature: 0.4 },
      ...(cfg.key && cfg.secret
        ? { apiKey: cfg.key, apiSecret: cfg.secret } : {}) });
  } catch (e) {
    if (/apiKey is required/i.test(String(e && e.message)))
      throw new Error("llm_not_configured");
    throw e;
  }
  inferenceLlmClients[wantModel]._capadesAgents = agents;
  return inferenceLlmClients[wantModel];
}
function makeInferenceLlm(env = process.env, deps = {}) {
  return async ({ system, speaker, text, transcript, maxTokens,
      onDelta, model }) => {
    const client = loadInferenceLlm(env, deps,
      cleanStewardModel(model));
    const agents = deps.agents || client._capadesAgents ||
      require("@livekit/agents");
    const chatCtx = agents.llm.ChatContext.empty();
    for (const m of llmMessages({ system, speaker, text, transcript }))
      chatCtx.addMessage({ role: m.role, content: m.content });
    let out = "";
    try {
      const stream = client.chat({ chatCtx,
        extraKwargs: { max_tokens: Math.max(1, Math.min(100,
          maxTokens || 100)) } });
      let timer;
      const collect = (async () => {
        for await (const chunk of stream) {
          const delta = chunk && chunk.delta && chunk.delta.content;
          if (typeof delta === "string") { out += delta;
            if (onDelta) try { onDelta(delta); } catch {} }
        }
      })();
      try {
        await Promise.race([collect, new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("llm_timeout")),
            deps.timeoutMs || 12000); })]);
      } finally { clearTimeout(timer); }
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
        throw new Error("llm_credits_exhausted");
      throw e;
    }
    if (!out.trim()) throw new Error("llm_bad_response");
    return out;
  };
}
function makeLlm(env = process.env, deps = {}) {
  if (llmConfig(env).provider === "livekit-inference")
    return makeInferenceLlm(env, deps);
  return async ({ system, speaker, text, transcript, maxTokens,
      model }) => {
    const cfg = llmConfig(env);
    if (!cfg.url) throw new Error("llm_not_configured");
    const r = await fetchOrThrow(cfg.url, { method: "POST",
      headers: { "content-type": "application/json",
        ...authHeaders(cfg.key) },
      body: JSON.stringify({ model: cleanStewardModel(model) || cfg.model,
        messages: llmMessages({ system, speaker, text, transcript }),
        max_tokens: Math.max(1, Math.min(160,
          maxTokens || 160)), temperature: 0.4 }) });
    let j;
    try { j = await r.json(); }
    catch { throw new Error("llm_bad_response"); }
    const out = j && j.choices && j.choices[0] && j.choices[0].message &&
      j.choices[0].message.content;
    if (!out) throw new Error("llm_bad_response");
    return out;
  };
}
function localTts(text) {
  return new Promise((resolve, reject) => {
    const engines = ["espeak-ng", "espeak", "flite"];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "capades-tts-"));
    const out = path.join(dir, "speech.wav");
    const tryEngine = (i) => {
      if (i >= engines.length) { fs.rmSync(dir, { recursive: true,
        force: true }); return reject(new Error("tts_not_configured")); }
      const args = engines[i] === "flite" ? ["-t", text, "-o", out]
        : ["-w", out, text];
      execFile(engines[i], args, { timeout: 15000 }, (err) => {
        if (err) return tryEngine(i + 1);
        try { const wav = fs.readFileSync(out);
          fs.rmSync(dir, { recursive: true, force: true });
          resolve(wav); } catch (e) { reject(e); }
      });
    };
    tryEngine(0);
  });
}
/* LiveKit Inference TTS (Jason 2026-12-21: try real voices, see
   the limits, robot fallback). Value default inworld-tts-1.5-mini
   (~$15/1M chars on Build/Ship) to stretch the shared $2.50/mo
   inference credit pool that STT + LLM + TTS all draw from.
   2026-12-22 live: inworld-tts-1.5-mini is not in the LiveKit
   Inference catalog (retired) — every synthesis errored on the
   websocket, SDK retried ~4x over ~6s, then espeak robot. That
   was both the horrible voice AND most of the 10-27s lag.
   Current catalog: inworld-tts-2 / inworld-tts-2-flash; flash
   is the low-latency value pick. Legacy env values migrate.
   Two distinct female voices (Jason 2026-12-21: warm/sultry
   timbre, vanilla-appropriate delivery, content unchanged):
   facilitator Selene, soft/flirtatious (conversation replies,
   verbatim director lines) vs Steward Ashley, warm natural American female (Jason 2026-12-22: British voice too snotty)
   housekeeping (announce,
   degrade, opt-out). Quota/429/any inference failure degrades to
   local espeak robot voice — never to text-only, never bills
   past the hard-capped credits. Gateway system-default fallback
   is disabled so a pricier model can't silently eat the pool;
   our fallback is the free robot. Credentials as STT/LLM: job
   token on Cloud hosting, else inference key/secret in env. */
const INFERENCE_TTS_DEFAULT_MODEL = "inworld/inworld-tts-2-flash";
const RETIRED_TTS_MODELS = new Set(["inworld/inworld-tts-1.5-mini",
  "inworld/inworld-tts-1.5-max", "inworld/inworld-tts-1",
  "inworld/inworld-tts-1-max"]);
function ttsConfig(env = process.env) {
  const inference = env.CAPADES_TTS_PROVIDER === "livekit-inference";
  return { provider: inference ? "livekit-inference"
      : (env.CAPADES_TTS_URL ? "byok-url" : "local"),
    model: RETIRED_TTS_MODELS.has(env.CAPADES_TTS_MODEL)
      ? INFERENCE_TTS_DEFAULT_MODEL
      : (env.CAPADES_TTS_MODEL || INFERENCE_TTS_DEFAULT_MODEL),
    voices: {
      facilitator: env.CAPADES_TTS_VOICE_FACILITATOR || "Selene",
      /* Victoria (British) retired by Jason 2026-12-22:
         too snotty. Migrate stale env to Ashley, warm
         natural American female. */
      steward: !env.CAPADES_TTS_VOICE_STEWARD ||
        env.CAPADES_TTS_VOICE_STEWARD === "Victoria"
        ? "Ashley" : env.CAPADES_TTS_VOICE_STEWARD },
    sampleRate: 16000, pilot: inference };
}
function pcm16ToWav(pcm, sampleRate = 16000) {
  const buf = Buffer.alloc(44 + pcm.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + pcm.length * 2, 4);
  buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++)
    buf.writeInt16LE(Math.max(-32768,
      Math.min(32767, pcm[i] | 0)), 44 + i * 2);
  return buf;
}
const inferenceTtsClients = new Map();
function loadInferenceTts(env, voice, deps = {}) {
  if (deps.createTts) return deps.createTts(env, voice);
  const cfg = ttsConfig(env);
  const cacheKey = cfg.model + ":" + voice;
  if (inferenceTtsClients.has(cacheKey))
    return inferenceTtsClients.get(cacheKey);
  let agents;
  try { agents = require("@livekit/agents"); }
  catch { throw new Error("tts_sdk_not_installed"); }
  try { agents.initializeLogger({ pretty: false, level: "error" }); }
  catch { /* already initialized */ }
  const apiKey = env.LIVEKIT_INFERENCE_API_KEY ||
    env.CAPADES_LIVEKIT_INFERENCE_KEY || env.LIVEKIT_API_KEY || "";
  const apiSecret = env.LIVEKIT_INFERENCE_API_SECRET ||
    env.CAPADES_LIVEKIT_INFERENCE_SECRET ||
    env.LIVEKIT_API_SECRET || "";
  let client;
  try {
    client = new agents.inference.TTS({
      model: cfg.model, voice, language: "en",
      sampleRate: cfg.sampleRate,
      disableSystemDefaultFallback: true,
      ...(apiKey && apiSecret ? { apiKey, apiSecret } : {}) });
  } catch (e) {
    if (/apiKey is required/i.test(String(e && e.message)))
      throw new Error("tts_not_configured");
    throw e;
  }
  inferenceTtsClients.set(cacheKey, client);
  return client;
}
async function inferenceTts(env, text, voice, deps = {}) {
  const client = loadInferenceTts(env, voice, deps);
  const frames = []; let sampleRate = ttsConfig(env).sampleRate;
  /* Same stream-close lag as STT: frames finish, close
     trails seconds. Resolve after 150ms with no new frame
     once audio has started (synth streams faster than
     realtime; a 150ms gap means done). */
  let idleTimer = null, settleTts, collectError = null;
  const ttsDone = new Promise((r) => { settleTts = r; });
  const armIdle = () => { clearTimeout(idleTimer);
    idleTimer = setTimeout(settleTts, deps.idleMs ?? 150); };
  const collect = (async () => {
    /* Inference TTS synthesize() throws ChunkedStream-not-
       implemented (live 2026-12-22); streaming API only. */
    const stream = client.stream();
    stream.pushText(text); stream.flush(); stream.endInput();
    for await (const audio of stream) {
      const frame = audio && audio.frame;
      if (!frame || !frame.data) continue;
      if (frame.sampleRate) sampleRate = frame.sampleRate;
      const ch = Math.max(1, frame.channels || 1);
      /* Float frames (-1..1) cast straight to Int16 are
         near-silence garbage; scale them. */
      const isFloat = frame.data instanceof Float32Array;
      const val = (v) => isFloat
        ? Math.max(-32768, Math.min(32767, Math.round(v * 32767)))
        : v;
      if (ch === 1) for (const v of frame.data) frames.push(val(v));
      else for (let i = 0; i + ch <= frame.data.length; i += ch)
        frames.push(val(frame.data[i]));
      armIdle();
    }
  })().then(settleTts, (e) => { collectError = e; settleTts(); });
  let timer;
  try {
    await Promise.race([ttsDone, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("tts_timeout")),
        deps.timeoutMs || 8000); })]);
  } catch (e) {
    const msg = String(e && e.message || e);
    if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
      throw new Error("tts_credits_exhausted");
    throw e;
  } finally { clearTimeout(timer); clearTimeout(idleTimer); }
  if (!frames.length) {
    const msg = String(collectError && collectError.message ||
      collectError || "");
    if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
      throw new Error("tts_credits_exhausted");
    throw collectError || new Error("tts_bad_response"); }
  return pcm16ToWav(Int16Array.from(frames), sampleRate);
}
function makeTts(env = process.env, deps = {}) {
  const local = deps.localTts || localTts;
  const stats = { inference: 0, fallback: 0, byok: 0,
    lastFallbackReason: null, voicesUsed: {} };
  let inferenceDownUntil = 0;
  /* Host voice picker (Jason, 2026-12-22): per-session
     override of the env voices, female pair only; the
     worker sets tts.voices from the assignment payload. */
  const voiceOverride = {};
  const tts = async (text, opts = {}) => {
    const cfg = ttsConfig(env);
    const kind = opts.voice === "facilitator"
      ? "facilitator" : "steward";
    if (cfg.provider === "livekit-inference") {
      const voice = voiceOverride[kind] || cfg.voices[kind];
      /* Circuit breaker: a dead inference TTS costs ~6s of SDK
         websocket retries per line before robot fallback
         (live 2026-12-22). One failure -> robot immediately
         for 60s, then probe again. */
      if (Date.now() < inferenceDownUntil) {
        stats.fallback += 1; return local(text); }
      try {
        const wav = await inferenceTts(env, text, voice, deps);
        stats.inference += 1;
        if (deps.log) deps.log("tts_voice", kind + ":" + voice);
        stats.voicesUsed[kind + ":" + voice] =
          (stats.voicesUsed[kind + ":" + voice] || 0) + 1;
        return wav;
      } catch (e) {
        /* Credits gone or provider down: robot voice, plainly.
           Speech never degrades to text-only over TTS quota. */
        stats.fallback += 1;
        inferenceDownUntil = Date.now() + 60000;
        stats.lastFallbackReason = String(e.message || e);
        /* Visible degrade: robot voice, with the reason logged,
           never a silent quality drop. */
        if (deps.log) deps.log("tts_fallback",
          stats.lastFallbackReason, "voice:" + kind);
        return local(text);
      }
    }
    if (!env.CAPADES_TTS_URL) return local(text);
    stats.byok += 1;
    const r = await fetchOrThrow(env.CAPADES_TTS_URL, { method: "POST",
      headers: { "content-type": "application/json",
        ...authHeaders(env.CAPADES_TTS_KEY || env.CAPADES_BROKER_KEY) },
      body: JSON.stringify({ text, voice: kind }) });
    return Buffer.from(await r.arrayBuffer());
  };
  tts.stats = stats;
  tts.config = ttsConfig(env);
  tts.voices = voiceOverride;
  tts.setVoices = (facilitator, steward) => {
    for (const [kind, v] of [["facilitator", facilitator],
        ["steward", steward]])
      if (v === "Selene" || v === "Ashley")
        voiceOverride[kind] = v;
    return { ...voiceOverride };
  };
  return tts;
}
module.exports = { makeStt, makeInferenceStt, makeLlm,
  makeInferenceLlm, makeTts, localTts,
  llmConfig, sttConfig, ttsConfig, wavToPcm16, pcm16ToWav,
  INFERENCE_LLM_DEFAULT_MODEL, INFERENCE_TTS_DEFAULT_MODEL,
  STEWARD_INFERENCE_MODELS, cleanStewardModel };
