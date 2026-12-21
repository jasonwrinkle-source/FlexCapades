"use strict";
/* Real STT/LLM/TTS adapters. Keys come only from the worker process
   environment (BYOK/broker-issued), never repo/chat/logs. Any missing
   or failing provider throws; the session degrades to nonvoice text.
   Contracts (env-configured, provider-agnostic):
   - CAPADES_STT_URL: POST audio/wav -> {text}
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
function makeStt(env = process.env) {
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
module.exports = { makeStt, makeLlm, makeTts, localTts, llmConfig };
