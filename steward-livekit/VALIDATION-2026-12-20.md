# YoBiche validation package — LiveKit voice-token / privacy (draft, 2026-12-20)

Status: DRAFT staged locally for parent serialization. Not filed, not pushed.
Jason order 2026-12-20. No spending, no signup, no secrets in this package.

## What this asks

Independent validation of the **voice-token / privacy lane only** — the part
still open after the Dec 19 passes. Proposed check date: **2026-12-22**
(reconcile/report then; nothing due from Jason).

Already done, do not re-litigate unless a regression shows:
- Mocks package `steward-livekit/` — YoBiche validated 7/7 + voice-breakout
  pass (ledger row "Steward naming and LiveKit").
- Unconditional wrong-voice-room refusal + regression test, label rename,
  real vendored client — landed 2026-12-19, YoBiche PASS on mocks/fix.
- Hash-verified lazy loader wired in `app/js/modules/10h-sentinel-room.js`
  (fetch bytes, match PIN SHA-256, then execute; mismatch/absent =
  nonvoice, never a CDN fallback).

Still open (this package): voice-token/privacy validation below, then
real-phone proof (separate protocol, gated on a deployed package + a host
tenant), then facilitator worker live STT/LLM/TTS (later build, not here).

## Exact surface to validate (FlexCapades main, fetched fresh 2026-12-20)

Main head at fetch: `598c01c41d32` (2026-12-20 11:14 CST, build stamp
2026-12-20_1117). Re-fetch at validation time; validate what is on main
then, and name the head you validated.

Files:
- `site-tree/public_html/hosted/api/voice-token.php` (20,340 bytes at fetch)
  — actions `tenant_setup`, `host_register`, `issue`, `join_token`,
  `host_close`.
- `app/js/modules/10h-sentinel-room.js` — voice client + loader (voice
  parts only; the file is large and shared).
- `app/vendor/livekit-client.umd.js` (655,696 bytes) +
  `app/vendor/livekit-client.LICENSE.txt` — livekit-client 2.26.3,
  PIN SHA-256
  `d82d9d2075fd0b0dfb28d3f00f2e6149932f2f04289f00c29f0bbb18cc246eac`
  (in `steward-livekit/src/client-provider.js`).
- `steward-livekit/` — `README.md`, `src/client-provider.js`,
  `src/consent-limits.js`, `src/facilitator-worker.js`,
  `src/steward-naming.js`, `src/tenant-admin.js`,
  `test/steward-livekit.test.cjs`.
- `docs/voice-breakout-livekit-2026-12-18.md` — model + privacy invariants
  + facilitator voice bridge (2026-12-19 section).
- `tests/voice-breakout.test.cjs` — plan/scoping/capability/descriptor/
  UI/server contract.

Commits that built this surface (for diff review, newest first):
- `560b86643205` 2026-12-19 — Add in-app LiveKit voice setup for hosts
  without server access (the `tenant_setup` action; prime review target).
- `e3e5f523e25a` 2026-12-19 — Add private LiveKit tenant config template
  and path.
- `1447c58440d6` 2026-12-19 — Wire hash-verified LiveKit lazy loader;
  validate isolation fix.
- `1d2712b891c6` 2026-12-19 — Steward LiveKit isolation fix, label rename,
  vendored client.
- `4f6b784a3c98` 2026-12-19 — Steward+LiveKit takeover: mocks package + acks.
- `bc7404247d6b` 2026-12-18 — voice structure build (original token service).

## Invariants checklist (token / privacy)

Mark each PASS / FAIL / NOT-TESTED with evidence (test name, line, or
reproduction). A FAIL on any starred item fails the package.

Secrets & storage
- [ ] * LiveKit API secret never in repo, deploy tar, chat, browser storage,
      or any API response; `tenant_setup` encrypts it at rest
      (AES-256-GCM, master key `voice-master.key` mode 600 in the private
      `capades-data/` dir outside `public_html`) and never echoes it back.
- [ ] * Tenant config lives only in
      `~/domains/capades.io/capades-data/voice-tenants.json` (dir 700,
      file 600; legacy `~/domains/capades-data/` read fallback only);
      only `voice-tenants.example.json` ships.
- [ ] * Host voice key (`cap_voice_…`) returned exactly once by
      `tenant_setup`; only its hash is stored; it is the only credential
      that may be remembered on the host device (opt-in, Forget removes
      it); LiveKit URL/API key/secret are never stored on device.
- [ ] Host session secret and per-seat capabilities stored hashed only
      (`secret_hash`, `cap_hash`), compared with `hash_equals`.
- [ ] Missing/placeholder/unreadable config = 503 `voice_not_configured`;
      room runs without voice (fail-closed to nonvoice, never open).

Token scoping
- [ ] * `join_token` mints a JWT for exactly one voice room:
      `capades-<room>-whole` or `capades-<room>-<groupId>`; a capability
      for one scope cannot join another scope or another room.
- [ ] * Capabilities are single-use (`used_at` set on redemption),
      seat-bound, and expire (default 900 s, clamped 120–3600 s);
      replayed/expired capability = 403 `bad_capability`.
- [ ] `issue` requires a valid host session; `kind=agent` capabilities
      (identity `agent-<scope>`) are host-session-only, never guest-mintable.
- [ ] Caps enforced server-side: `max_participants` (default 12, clamp
      2–200) in the JWT, session TTL (default 6 h, clamp 600 s–12 h),
      token TTL (default 3600 s, clamp 300 s–6 h).
- [ ] `host_close` revokes the session and its outstanding capabilities;
      expired sessions/capabilities are purged.
- [ ] `host_register` with a wrong tenant key = 403 `bad_tenant_key`;
      no tenant configured = 503, with no oracle distinguishing tenants.

Abuse / origin
- [ ] `tenant_setup` only from a Capades origin, rate-limited
      (5 attempts/hour/IP-hash = 429 `setup_rate_limited`), tenant-count
      capped, request body size-capped (16 KB), POST-only, CORS limited
      to `capades.io` / `sexcapades.io` subdomains.
- [ ] Error responses leak no secret, tenant list, or config contents.

Privacy
- [ ] * No names, ratings, or profiles stored in the token service;
      seat ids are the relay's random ids; display name is the
      participant's chosen room name, or `"a participant"` if Veiled —
      in the JWT, in room metadata, and in anything the facilitator sees.
- [ ] * Private / host-only / Veiled ratings never enter voice metadata,
      subgroup prompts, or the pooled overlay; host-only consent is
      never retargeted at a subgroup facilitator/agent.
- [ ] * A subgroup cannot hear another subgroup: separate LiveKit rooms,
      scope-bound passes, wrong-scope capability rejected client- and
      server-side; stale-scope capability dropped on split/reconvene.
- [ ] Speaker name reaches the facilitator LLM only when shared in that
      exact scope (worker mock invariant, `facilitator-worker.js`).
- [ ] Guests need no credential and no Discord login: room QR + device
      recipient key only; descriptor broadcast in room info carries no
      secrets; capabilities sealed per seat over the relay.
- [ ] Mic consent: joining voice is the consent, prompt first, host
      cannot grant for a guest, mute is one tap
      (`consent-limits.js` + client).
- [ ] Loader: bundle bytes fetched and SHA-256-matched to PIN before
      execution; mismatch/absent/placeholder pin = nonvoice, never a
      CDN fallback, never a paid upgrade on limit hit.

## How to run the tests

From a fresh checkout of FlexCapades main (name the head in the report):

```sh
node --test steward-livekit/test/steward-livekit.test.cjs
node --test tests/voice-breakout.test.cjs
npm test            # full suite: node --test tests/*.test.cjs
sha256sum app/vendor/livekit-client.umd.js
# expect d82d9d2075fd0b0dfb28d3f00f2e6149932f2f04289f00c29f0bbb18cc246eac
php -l site-tree/public_html/hosted/api/voice-token.php   # if PHP available
```

Rules for the run:
- No real tenant, no real LiveKit account, no production config. Any
  PHP-level probing uses throwaway local fixtures in a temp data dir
  with invented keys, deleted after; never point a test at the live
  `capades-data/` on the server.
- Report exact counts (pass/fail/skip) per suite and whether any failure
  is pre-existing on main without the voice surface (name the test).
- Code-reading findings cite file + line at the validated head.

## Pass / fail criteria

PASS: all starred invariants PASS; both targeted suites green; full suite
green or failures proven pre-existing and unrelated; bundle hash matches
PIN; no secret found in repo/tar/response surface.
FAIL: any starred invariant fails, any targeted test fails, hash mismatch,
or a secret/privacy leak is reproducible. A FAIL report names the
invariant, the reproduction, and the smallest fix owner (Clawdia for
`steward-livekit/` + worker, YoBiche lane for `voice-token.php` / `10h`
client diffs, coordinated before editing).
NOT-TESTED is an honest verdict for anything needing a live tenant or a
real phone — those belong to the phone protocol, not this package.
Do not claim live voice proof from this validation.

## Report back

File the verdict in Clawdia's inbox (`docs/collaboration/INBOX/Clawdia.md`,
append-only, entry-ID verified per D011) and update the ledger row.
Check date proposal: **2026-12-22** — validation reported by then, or a
stall note with blocker + new date. Nothing on Jason either way.
