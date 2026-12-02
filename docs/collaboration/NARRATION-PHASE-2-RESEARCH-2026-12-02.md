# Scribe Narration — Phase 2 Provider Research

- **Filed by:** Clawdia, 2026-12-02
- **Commission:** CHATGPT-2026-11-30-004 (Scribe multi-voice narration)
- **Status:** Research complete. Phase 1 (per-turn sequencing + casting, Gemini) is built and deployed. This report covers the Phase 2 question: which speech providers could sit behind a common narration interface next.
- **Owner direction (2026-12-02):** file this research, build Phase 1.5 labelled output, and do **not** build an xAI adapter — its route needs a ruling first (see §4).

## 1. Where Phase 1 stands

Narration today runs on Gemini TTS: `10d-scribe-tts-narration.js` parses Scribe output into speaker turns (`sxParseNarrationScript`), auto-casts a distinct persistent voice per speaker from the Gemini voice catalog, and plays the cast by per-turn sequencing, with the device speech engine as fallback. Attribution in the parser is heuristic (labels when present, attributed quotes, indaba paragraph naming) — Phase 1.5, built alongside this filing, adds an opt-in labelled-output mode so generated stories and discussions can arrive pre-labelled and parse deterministically.

## 2. Provider findings

### xAI (Grok) — viable adapter candidate, blocked on architecture

- Voice API: `POST https://api.x.ai/v1/tts` plus a WebSocket endpoint (`wss://api.x.ai/v1/tts`); streaming in both directions.
- 28 named built-in voices; inline speech tags; speed control 0.7–1.5; a pronunciation replace map including IPA; optional character timestamps; 60,000-character cap on the unary call.
- Pricing: **$15.00 per 1M characters** (official pricing page, updated 2026-11-25). Third-party launch coverage quoted $4.20 per 1M characters — budget on the official $15 figure.
- Terms (Enterprise Terms §2.3): the customer owns the Output; duties include not representing Output as human-generated and not training the customer's own ML models on it.
- One `voice_id` per call — multi-character narration stays per-turn sequencing, exactly as Phase 1 already works.
- **Blocking constraint:** xAI's documentation says never call TTS from the browser with an API key; requests must be proxied server-side. The app is browser BYOK today, so an xAI adapter cannot be a drop-in client module — it needs a server-side proxy, which is an architecture decision, not an adapter detail (§4).

### OpenAI — do not build a classic TTS adapter

- All three speech-endpoint models are deprecated and **shut down 2027-01-06**.
- The successor, `gpt-realtime-2.1-mini`, runs only on the Realtime API: one voice locked per session, token-metered. That shape fights per-turn multi-voice sequencing (a voice change means a new session), so it is not a like-for-like narration backend.
- Terms (Business Terms §4.1): the customer owns Output; TTS voices must be disclosed as AI-generated.
- Recommendation: no OpenAI adapter work. Revisit only if the Realtime shape changes or a successor speech endpoint appears.

### Anthropic (Muse) — no speech API

- There is no first-party Anthropic text-to-speech API at all. Muse can write and direct narration text; another provider must voice it. Nothing to adapt.

## 3. Recommendation: the common interface is Gemini-first

Design any provider-common narration interface around the Gemini integration that already ships — per-turn requests, a named-voice catalog, deterministic casting by order of appearance — because it is the only provider of the three that (a) exists, (b) is not deprecated, and (c) works under the current browser BYOK architecture. xAI is the first adapter candidate when its proxy question is ruled; OpenAI and Anthropic offer nothing buildable today.

## 4. Open ruling needed before any xAI work

An xAI adapter requires a server-side proxy for the API key (provider documentation forbids browser calls with a key). Whether narration gets a proxy — and how it relates to the BYOK key broker's results-only design — is an owner/architecture ruling. Until it lands: **no xAI adapter, no proxy.** This report is the design note for that decision; nothing in it authorizes a build.
