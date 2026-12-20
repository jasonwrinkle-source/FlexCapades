# Steward + LiveKit (mocks lane)

Clawdia took over the Steward naming + LiveKit commission
2026-12-19 (Jason confirmed; Chatterine-Work stopped, no code
changes from that lane). This package is the mocks-only build:
no production deployment, no signup, no spend, no secrets in
Git or chat. It sits beside the existing voice lane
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
  Wrong/missing voice room is refused unconditionally on every
  skin (default vanilla included; YoBiche validation fix), and
  a speaker name reaches the LLM only when shared in that exact
  scope.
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
