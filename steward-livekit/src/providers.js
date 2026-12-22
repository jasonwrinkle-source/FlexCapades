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
    const collect = (async () => {
      for await (const ev of stream) {
        const text = ev && ev.alternatives && ev.alternatives[0] &&
          ev.alternatives[0].text;
        if (typeof text !== "string" || !text) continue;
        if (ev.type === 2) finals.push(text.trim());
        else if (ev.type === 1) interim = text.trim();
      }
    })();
    const frameSize = Math.floor(sampleRate / 50); /* 20ms */
    for (let i = 0; i < pcm.length; i += frameSize)
      stream.pushFrame(frameOf(pcm.subarray(i, i + frameSize)));
    if (stream.flush) stream.flush();
    stream.endInput();
    let timer;
    try {
      await Promise.race([collect, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("stt_timeout")),
          deps.timeoutMs || 20000); })]);
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
        throw new Error("stt_credits_exhausted");
      throw e;
    } finally { clearTimeout(timer); }
    const text = finals.filter(Boolean).join(" ") || interim;
    if (!text) throw new Error("stt_bad_response");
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
let inferenceLlmClient = null;
function loadInferenceLlm(env, deps = {}) {
  if (deps.createLlm) return deps.createLlm(env);
  if (inferenceLlmClient) return inferenceLlmClient;
  let agents;
  try { agents = require("@livekit/agents"); }
  catch { throw new Error("llm_sdk_not_installed"); }
  try { agents.initializeLogger({ pretty: false, level: "error" }); }
  catch { /* already initialized */ }
  const cfg = llmConfig(env);
  try {
    inferenceLlmClient = new agents.inference.LLM({
      model: cfg.model,
      modelOptions: { temperature: 0.4 },
      ...(cfg.key && cfg.secret
        ? { apiKey: cfg.key, apiSecret: cfg.secret } : {}) });
  } catch (e) {
    if (/apiKey is required/i.test(String(e && e.message)))
      throw new Error("llm_not_configured");
    throw e;
  }
  inferenceLlmClient._capadesAgents = agents;
  return inferenceLlmClient;
}
function makeInferenceLlm(env = process.env, deps = {}) {
  return async ({ system, speaker, text, transcript, maxTokens }) => {
    const client = loadInferenceLlm(env, deps);
    const agents = deps.agents || client._capadesAgents ||
      require("@livekit/agents");
    const chatCtx = agents.llm.ChatContext.empty();
    for (const m of llmMessages({ system, speaker, text, transcript }))
      chatCtx.addMessage({ role: m.role, content: m.content });
    let out = "";
    try {
      const stream = client.chat({ chatCtx,
        extraKwargs: { max_tokens: Math.max(1, Math.min(160,
          maxTokens || 160)) } });
      let timer;
      const collect = (async () => {
        for await (const chunk of stream) {
          const delta = chunk && chunk.delta && chunk.delta.content;
          if (typeof delta === "string") out += delta;
        }
      })();
      try {
        await Promise.race([collect, new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("llm_timeout")),
            deps.timeoutMs || 20000); })]);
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
  return async ({ system, speaker, text, transcript, maxTokens }) => {
    const cfg = llmConfig(env);
    if (!cfg.url) throw new Error("llm_not_configured");
    const r = await fetchOrThrow(cfg.url, { method: "POST",
      headers: { "content-type": "application/json",
        ...authHeaders(cfg.key) },
      body: JSON.stringify({ model: cfg.model,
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
   Two distinct female voices (Jason 2026-12-21: warm/sultry
   timbre, vanilla-appropriate delivery, content unchanged):
   facilitator Selene, soft/flirtatious (conversation replies,
   verbatim director lines) vs Steward Victoria, silky British
   housekeeping (announce,
   degrade, opt-out). Quota/429/any inference failure degrades to
   local espeak robot voice — never to text-only, never bills
   past the hard-capped credits. Gateway system-default fallback
   is disabled so a pricier model can't silently eat the pool;
   our fallback is the free robot. Credentials as STT/LLM: job
   token on Cloud hosting, else inference key/secret in env. */
const INFERENCE_TTS_DEFAULT_MODEL = "inworld/inworld-tts-1.5-mini";
function ttsConfig(env = process.env) {
  const inference = env.CAPADES_TTS_PROVIDER === "livekit-inference";
  return { provider: inference ? "livekit-inference"
      : (env.CAPADES_TTS_URL ? "byok-url" : "local"),
    model: env.CAPADES_TTS_MODEL || INFERENCE_TTS_DEFAULT_MODEL,
    voices: {
      facilitator: env.CAPADES_TTS_VOICE_FACILITATOR || "Selene",
      steward: env.CAPADES_TTS_VOICE_STEWARD || "Victoria" },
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
      if (ch === 1) frames.push(...frame.data);
      else for (let i = 0; i + ch <= frame.data.length; i += ch)
        frames.push(frame.data[i]);
    }
  })();
  let timer;
  try {
    await Promise.race([collect, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("tts_timeout")),
        deps.timeoutMs || 20000); })]);
  } catch (e) {
    const msg = String(e && e.message || e);
    if (/429|quota|credit|insufficient|rate.?limit/i.test(msg))
      throw new Error("tts_credits_exhausted");
    throw e;
  } finally { clearTimeout(timer); }
  if (!frames.length) throw new Error("tts_bad_response");
  return pcm16ToWav(Int16Array.from(frames), sampleRate);
}
function makeTts(env = process.env, deps = {}) {
  const local = deps.localTts || localTts;
  const stats = { inference: 0, fallback: 0, byok: 0,
    lastFallbackReason: null, voicesUsed: {} };
  const tts = async (text, opts = {}) => {
    const cfg = ttsConfig(env);
    const kind = opts.voice === "facilitator"
      ? "facilitator" : "steward";
    if (cfg.provider === "livekit-inference") {
      const voice = cfg.voices[kind];
      try {
        const wav = await inferenceTts(env, text, voice, deps);
        stats.inference += 1;
        stats.voicesUsed[kind + ":" + voice] =
          (stats.voicesUsed[kind + ":" + voice] || 0) + 1;
        return wav;
      } catch (e) {
        /* Credits gone or provider down: robot voice, plainly.
           Speech never degrades to text-only over TTS quota. */
        stats.fallback += 1;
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
  return tts;
}
module.exports = { makeStt, makeInferenceStt, makeLlm,
  makeInferenceLlm, makeTts, localTts,
  llmConfig, sttConfig, ttsConfig, wavToPcm16, pcm16ToWav,
  INFERENCE_LLM_DEFAULT_MODEL, INFERENCE_TTS_DEFAULT_MODEL };
