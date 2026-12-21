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
   CAPADES_LLM_PROVIDER=livekit-inference points at LiveKit's
   OpenAI-compatible inference endpoint with its key; free credits
   hard-cap, never bill. Default remains BYOK. */
function llmConfig(env = process.env) {
  if (env.CAPADES_LLM_PROVIDER === "livekit-inference")
    return { url: env.CAPADES_LLM_URL ||
        "https://api.livekit.cloud/v1/chat/completions",
      key: env.CAPADES_LIVEKIT_INFERENCE_KEY || "",
      model: env.CAPADES_LLM_MODEL || "default", pilot: true };
  return { url: env.CAPADES_LLM_URL || "",
    key: env.CAPADES_LLM_KEY || env.CAPADES_BROKER_KEY || "",
    model: env.CAPADES_LLM_MODEL || "default", pilot: false };
}
function makeLlm(env = process.env) {
  return async ({ system, speaker, text, transcript, maxTokens }) => {
    const cfg = llmConfig(env);
    if (!cfg.url) throw new Error("llm_not_configured");
    const messages = [{ role: "system", content: system },
      ...(transcript || []).slice(0, -1).map((t) => ({
        role: t.who === "facilitator" ? "assistant" : "user",
        content: t.who + ": " + t.text })),
      { role: "user", content: speaker + ": " + text }];
    const r = await fetchOrThrow(cfg.url, { method: "POST",
      headers: { "content-type": "application/json",
        ...authHeaders(cfg.key) },
      body: JSON.stringify({ model: cfg.model,
        messages, max_tokens: Math.max(1, Math.min(160,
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
function makeTts(env = process.env) {
  return async (text) => {
    if (!env.CAPADES_TTS_URL) return localTts(text);
    const r = await fetchOrThrow(env.CAPADES_TTS_URL, { method: "POST",
      headers: { "content-type": "application/json",
        ...authHeaders(env.CAPADES_TTS_KEY || env.CAPADES_BROKER_KEY) },
      body: JSON.stringify({ text }) });
    return Buffer.from(await r.arrayBuffer());
  };
}
module.exports = { makeStt, makeInferenceStt, makeLlm, makeTts, localTts,
  llmConfig, sttConfig, wavToPcm16 };
