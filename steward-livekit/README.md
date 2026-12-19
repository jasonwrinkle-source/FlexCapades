# Steward + LiveKit (mocks lane)

Clawdia took over the Steward naming + LiveKit commission
2026-12-19 (Jason confirmed; Chatterine-Work stopped, no code
changes from that lane). This package is the mocks-only build:
no production deployment, no signup, no spend, no secrets in
Git or chat. It sits beside the existing voice lane
(`docs/voice-breakout-livekit-2026-12-18.md`,
`site-tree/public_html/hosted/api/voice-token.php`,
`app/js/modules/10h-sentinel-room.js`) and does not edit it —
app-file edits wait on YoBiche confirming voice-lane ownership,
per the handoff. QR and Discord contracts are preserved;
Discord voice stays an optional alternative, transports are
never bridged.

## What is built (all mock-tested, `node --test`)

- `src/tenant-admin.js` — host tenant administration: hashed
  admin key, server-side-only secrets (never serialized),
  tenant isolation, rotation by generation, revocation,
  auth lockout, rate limiter.
- `src/consent-limits.js` — explicit mic consent (prompt
  first, host cannot grant for a guest, mute one tap) and
  hard session/concurrency/usage limits that fall back to
  nonvoice, never to a paid upgrade.
- `src/facilitator-worker.js` — isolated per-scope worker
  (`whole` | `group-N`), scoped MCP allowlist, cross-scope
  refusal, Veiled seats unnamed, injected STT/LLM/TTS mocks.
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
   `capades-data/voice-tenants.json` (mode 600, outside
   public_html, never in repo/tar). Missing config = 503
   `voice_not_configured`, room runs without voice.
3. Vendor the LiveKit JS client bundle, record its version
   and SHA-256 in `PIN` (`src/client-provider.js`); a hash
   mismatch refuses to load and falls back to nonvoice.
4. Provider credentials for the facilitator worker are
   configured server-side per tenant; rotation bumps the
   tenant generation and kills old sessions.
5. Run the connection test per tenant before enabling voice.

## Remaining real-phone checks (not done, not claimed)

- Real phones: whole-room voice, split to subgroup-only
  audio, reconvene; echo/turn-taking on phone speakers.
- Mic consent prompt and mute on iOS/Android browsers.
- QR share/load with no Discord login; Steward labels in
  app, sync cards, help and errors after the rename lands.
- Facilitator worker live STT/LLM/TTS latency and cost per
  tenant; usage-limit fallback under a full room.

## Ownership

Clawdia: this package, Steward rename, facilitator worker.
YoBiche: voice-lane/privacy coordination and validation.
Chatterine-Work: stopped, handoff complete. Check 2026-12-20
reconciles ack/ownership; nothing for Jason to do by then
unless he wants the free LiveKit account investigated sooner.
