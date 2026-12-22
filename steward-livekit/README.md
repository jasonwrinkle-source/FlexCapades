# Steward + LiveKit facilitator worker

Clawdia took over the Steward naming + LiveKit commission
2026-12-19 (Jason confirmed; Chatterine-Work stopped, no code
changes from that lane). The facilitator worker is now a real participant service
(2026-12-20, Jason's order; YoBiche validates, check 2026-12-23):
no production deployment yet, no signup, no spend, no secrets in
Git or chat, no live-voice claim until real-phone proof passes. It sits beside the existing voice lane
(`docs/voice-breakout-livekit-2026-12-18.md`,
`site-tree/public_html/hosted/api/voice-token.php`,
`app/js/modules/10h-sentinel-room.js`) and does not edit it —
YoBiche confirmed ownership 2026-12-19 (Clawdia: this package,
Steward rename, facilitator worker; YoBiche: existing voice
lane + privacy validation) and cleared the label rename and
real-bundle vendoring. The two voice-lane files above are not
edited here; the loader diff is coordinated with YoBiche first
(see Ownership). QR and Discord contracts are preserved;
Discord voice stays an optional alternative, transports are
never bridged.

## What is built (`node --test test/*.cjs`)

- `src/tenant-admin.js` — host tenant administration: hashed
  admin key, server-side-only secrets (never serialized),
  tenant isolation, rotation by generation, revocation,
  auth lockout, rate limiter.
- `src/consent-limits.js` — explicit mic consent (prompt
  first, host cannot grant for a guest, mute one tap) and
  hard session/concurrency/usage limits that fall back to
  nonvoice, never to a paid upgrade.
- `src/worker.js` — worker process: many isolated room sessions
  at once, agent capability exchanged at `voice-token.php`
  `join_token` with every returned field and the JWT grants
  verified fail-closed (exact room/identity/scope, expiry,
  microphone-only publish, no data/admin/recorder grants; the
  LiveKit API secret never reaches the worker and an assignment
  carrying a secret field is refused). Skin is required —
  vanilla is verified, never assumed; sex maps are refused.
  Free-tier hard caps (20 rooms, 100 connections, 5,000
  participant-minutes, 1,000 agent-minutes) are enforced live
  (`enforceCaps` on a 30s timer, plus per-session participant/
  duration/token/rate caps), degrading plainly to nonvoice,
  never silently billing. Assignments JSON via
  `CAPADES_ASSIGNMENTS` file or stdin lines:
  `{room, scope, skin, livekitUrl, capability, tokenUrl, seats}`
  where `seats` maps seat identity to that seat's own explicit
  mic-consent record (`{consentGranted:true, name,
  nameSharedScopes, veiled}`); absent consent = that seat's
  audio dropped unbuffered and untranscribed. Veiled is
  attribution, not a consent revocation: a Veiled seat with an
  explicit group-voice record is heard anonymously (name and
  name-sharing scopes stripped worker-side), answered in the
  room, counted in aggregate, and never relayed verbatim to
  the flagship/host record. Private voice still refuses a
  Veiled owner.
- `src/livekit-adapter.js` — real LiveKit participant
  (`@livekit/rtc-node`, `npm install` in this directory): joins
  exactly `capades-<room>-<scope>` as `agent-<scope>`, refuses an
  unnamed/mismatched room or identity after connect (fail
  closed), consent is never fabricated (explicit seat record or
  strict participant-metadata consent only; display names never
  become speaker names), the consent announce must be spoken
  before any transcription and re-announces for late joiners,
  participant-cap refusals are honored (that seat is never
  consumed), degrade/opt-out/pause results are spoken or sent
  as room text via MCP, energy-VAD utterance chunking that
  flushes on silence, track mute (hold-to-talk release), track
  unsubscribe, participant disconnect, stream end, and a
  frame-gap timer when frames simply stop — a muted track
  delivers no quiet frames, so silence-only flushing stranded
  utterances unanswered (2026-12-21). Every drop/degrade logs
  its reason (`turn_dropped`/`turn_degraded`/`provider_degrade`
  with frames/peak/consent verdict where relevant),
  publishes facilitator speech as microphone-source audio.
- `src/session.js` — session core owning every invariant:
  wrong/missing voice room refused unconditionally on every skin,
  sex-map rooms refused (vanilla law), consent announce + opt-out
  drops audio before STT, speaker name to the LLM only when shared
  in that exact scope, Veiled counted-never-named, capped
  in-memory transcript ring cleared on close (nothing persisted),
  Pause stops advance with one-line resume recap, steelman before
  rebuttal, deference invitation only at 5+ seats unnamed,
  counters/clocks only (no emotion/sincerity inference), no
  hotline/referral peppering in prompt or output, participant/
  duration/token/rate caps, STT/LLM/TTS failure degrades to
  nonvoice text with stage + reason in the line and the log.
  Typed questions (`typedTurn`, or `typed_asks` riding an
  assignment/update): group-audience asks are answered aloud
  like a spoken turn (a typed question is explicit consent for
  that text; voice opt-out never eats it); Steward-alone asks
  (`audience:"steward_only"`, private asks) are answered to
  the asker only — never spoken to the room, queued, filed,
  or entered in the group transcript — and returned to the
  caller in `answers` for sealed delivery to that seat.
  `src/facilitator-worker.js` re-exports it.
- `src/providers.js` — real STT/LLM/TTS adapters, env-configured
  (`CAPADES_STT_PROVIDER=livekit-inference` for LiveKit Inference
  STT, default model `deepgram/nova-3`, or `CAPADES_STT_URL` BYOK;
  `CAPADES_LLM_URL`/`CAPADES_LLM_MODEL`
  OpenAI-compatible for the BYOK broker, `CAPADES_TTS_URL` or a
  local espeak-ng engine); keys env-only (`CAPADES_*_KEY` /
  `CAPADES_BROKER_KEY`), never repo/chat/logs.
- `src/mcp-client.js` — scoped MCP JSON-RPC client
  (`CAPADES_MCP_URL`, default `https://capades.io/mcp`); the
  session allowlist stamps room+scope on every call.
- `src/client-provider.js` — pinned client bundle hash
  verification (unvendored or mismatched = nonvoice),
  supported-provider config validation with keys never
  echoed, mock connection test, fallback decision.
- `src/steward-naming.js` — Share via Steward / Load via
  Steward label rename with an audit proving endpoint names,
  room names and bot commands are unchanged.

## Secure setup (when Jason/host tenant is ready)

1. Host tenant creates their own LiveKit account; nobody
   signs up or spends on their behalf.
2. Tenant config (LiveKit URL/API key/secret, tenant key
   hash, caps) goes only in private
   `~/domains/capades.io/capades-data/voice-tenants.json`
   (directory 700, file 600, outside public_html, never in
   repo/tar; `voice-tenants.example.json` ships beside it,
   older `~/domains/capades-data/` is a read fallback).
   Missing/placeholder config = 503
   `voice_not_configured`, room runs without voice.
3. Client vendored for real: livekit-client 2.26.3
   `dist/livekit-client.umd.js` at
   `app/vendor/livekit-client.umd.js`, SHA-256
   `d82d9d2075fd0b0dfb28d3f00f2e6149932f2f04289f00c29f0bbb18cc246eac`
   in `PIN` (`src/client-provider.js`), Apache-2.0 license
   beside the bundle. Placeholder/malformed pins and hash
   mismatches refuse and fall back to nonvoice. The app lazy-loads
   it on Join voice only, after fetching its bytes and matching
   this pin (YoBiche voice lane, 2026-12-19); mismatch/absent =
   nonvoice, never a CDN fallback.
4. Provider credentials for the facilitator worker are
   configured server-side per tenant; rotation bumps the
   tenant generation and kills old sessions.
5. Run the connection test per tenant before enabling voice.

## Token gate (Dec 22, YoBiche's voice lane — not done, not claimed)

The worker now refuses what the current `voice-token.php` mints:
its JWT has no `canPublishSources` (not microphone-only), the
capability is reusable (`used_at` set, never checked, no
`capability_next` rotation — the worker drops a spent capability
and needs a fresh issue to rejoin), and participant metadata
carries no consent flag. Remaining in the PHP lane: `php -l`
pass, single-use claim + `capability_next`, microphone-only
grants with `canUpdateOwnMetadata:false`, and the two starred
fixes (display-name plaintext storage, minted-JWT revocation).
Until those land the worker degrades to nonvoice at token
verification; no live-voice claim rides on it.

## Remaining real-phone checks (not done, not claimed)

- Real phones: whole-room voice, split to subgroup-only
  audio, reconvene; echo/turn-taking on phone speakers.
- Mic consent prompt and mute on iOS/Android browsers.
- QR share/load with no Discord login on a real phone
  (code path verified: QR code + device recipient key only);
  Steward labels landed in app, sync card, help and errors.
- Facilitator worker live STT/LLM/TTS latency and cost per
  tenant; usage-limit fallback under a full room.

## Ownership

Clawdia: this package, Steward rename, facilitator worker,
vendored client bundle + pin.
YoBiche: voice-lane/privacy coordination and validation.
Loader wired 2026-12-19 in `10h-sentinel-room.js` exactly as
coordinated (fetch bytes, match PIN SHA-256, then execute;
mismatch/absent = nonvoice, never a CDN fallback);
`voice-token.php` unchanged. Real-phone voice proof still owed.
Chatterine-Work: stopped, handoff complete. Check 2026-12-20
reconciles ack/ownership; nothing for Jason to do by then
unless he wants the free LiveKit account investigated sooner.

## Assignment feed (2026-12-20, stacked on token hardening)

Host enabling voice enqueues a facilitator assignment server-side
(`assign_facilitator` in voice-token.php): agent capability issued
by the server, encrypted at rest, claimed only by the authenticated
worker (`assignment_poll`, worker key hash in private
`voice-worker.json`, key itself worker-env only). Seat consent
records ride the assignment, explicit true only, default off;
`assignment_update` revokes/cancels live, host_close cancels.
Worker polls with `CAPADES_ASSIGNMENT_URL` + `CAPADES_WORKER_KEY`
(+ optional `CAPADES_WORKER_ID`, `CAPADES_TOKEN_URL`).

Hosting assumption (Jason, 2026-12-20): LiveKit Cloud free Build
agent hosting — no UDP-egress problem, no paid self-host — with
LiveKit Inference STT/LLM/TTS credits under the worker's hard
free-tier caps (degrade to nonvoice, never bill). Inference STT
adapter landed 2026-12-21 (`test/stt-inference.test.cjs`): on
LiveKit Cloud agent hosting the platform job token carries
inference claims; off platform set `LIVEKIT_INFERENCE_API_KEY`/
`SECRET` in worker env only. Inference LLM + TTS adapters landed
2026-12-21 (`test/voice-reply.test.cjs`): LLM via Agents SDK
`inference.LLM` (legacy model `default` maps to
`openai/gpt-4.1-mini`; raw-HTTP inference with an empty key was
the silence bug). TTS via `inference.TTS`, value default
`inworld/inworld-tts-1.5-mini` (~$15/1M chars Build/Ship), two
voices — facilitator `Selene` (replies, verbatim) vs Steward
housekeeping `Victoria` (announce, holds, degrade), overridable
via `CAPADES_TTS_VOICE_FACILITATOR`/`_STEWARD`,
`CAPADES_TTS_MODEL`, `CAPADES_TTS_PROVIDER=livekit-inference`.
STT + LLM + TTS share one $2.50/mo inference credit pool on the
free Build plan. Exhausted credits: STT/LLM degrade to nonvoice,
TTS degrades to the local espeak robot voice (never text-only,
never bill). Gateway system-default TTS fallback is disabled so
a pricier model cannot silently eat the pool. Provider adapters
remain swappable BYOK via env. Deployed to LiveKit Cloud
2026-12-21 (agent CA_YpZ2844G2ECK, Curious Commons); YoBiche validates;
seat consent UI still owed (records default off until a seat
explicitly grants), real-phone proof still owed.

## Director and actor (Jason ruling 2026-12-20 21:47 CST)

Flagship chat AI directs; worker model acts with ears. Steering
notes ride the
assignment row, reach the worker on its next poll, and land in
the next reply's system prompt. Transcript turns flow back as
MCP `record_note` records (consenting, non-Veiled seats only).
Worker room tools via `[[TOOL:...]]` directives: show_topic,
highlight_reasons, read_ratings (room_state), allowlisted and
room/scope-stamped. The actor answers every transcribed turn
itself (steering folded into its system prompt); no flagship
wake-up or text press is needed. Escalation: worker replies
`[[ESCALATE]]`, holds the floor in plain words for a bounded
window (`escalationTimeoutMs`, default 15s), flagship line
spoken verbatim via `verbatim` if it lands in time — otherwise
the actor answers the turn itself. Transcript notes do not wake
the flagship chat (only a user turn does), so an unbounded hold
was live silence (Jason, 2026-12-21). MCP-native `director_steer` tool (Jason
2026-12-20 21:57 CST): bound chat AI pushes notes directly
(room stamped from binding, scope whole/group, append-only,
10 notes x 500 chars, client_id dedupe, optional verbatim);
host-session `director_steer` action remains as fallback. Live brain host-chosen BYOK
(CAPADES_LLM_URL/MODEL); LiveKit Inference pilot-only
(CAPADES_LLM_PROVIDER=livekit-inference). Pilot test:
steward-livekit/test/director-actor.test.cjs (two steering notes
+ one verbatim escalation). Honest limit: flagship still cannot
hear or wake itself; per-turn spoken judgment is the worker's,
flagship judgment arrives as steering between turns.
