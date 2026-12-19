# Voice structure: breakout / reconvene (LiveKit lane)

Jason, 2026-12-18. Built as far as possible without credentials;
no signup, no spend, package held for Jason's word.

## Model

- **Host account pays.** A church/host tenant holds the LiveKit
  account. Guests scan the room QR, get admitted, and join voice
  from their own phone speaker/mic. No guest credential, no guest
  setup, nothing coming out of Jason's pocket by default: each
  host tenant's usage bills to that tenant.
- **Whole room first.** Everyone hears one voice room
  (`capades-<room>-whole`); the facilitator agent's voice is
  piped into it.
- **Split.** Host splits into subgroups of 5–10. Each subgroup
  gets its own voice room (`capades-<room>-group-N`); phones
  leave the whole-room voice and join only their subgroup's.
  Each subgroup's facilitator agent joins that subgroup's voice
  room (identity `agent-group-N`), so its voice reaches only
  that subgroup. Ratings keep pooling through the existing
  group-shared opt-in overlay.
- **Reconvene.** Host reconvenes; subgroup voice passes expire,
  everyone rejoins whole-room voice, and the whole-room
  facilitator discusses what the subgroups found across groups
  from the pooled group-shared shape.

Church shape: one church host account, ten subgroups under it
for Sunday school, one bill, pooled ratings across all of them.

## Pieces built

1. `site-tree/public_html/hosted/api/voice-token.php` — token
   service. Tenant config (LiveKit URL/API key/secret, tenant
   key hash, caps) lives only in private
   `capades-data/voice-tenants.json` (mode 600, outside
   public_html, never in repo/tar). Missing config = 503
   `voice_not_configured`, room runs without voice.
   - `host_register`: tenant key → short-lived host session.
   - `issue`: host session → per-seat, scope-bound capabilities
     (subgroup cap enforced, default 12 incl. agent).
   - `join_token`: capability → LiveKit JWT for exactly one
     voice room; identity `seat-<id>` or `agent-<scope>`.
   - `host_close`: revokes session + capabilities.
   Secrets hashed at rest; no names/ratings/profiles stored
   (Veiled seats join as "a participant").
2. Client (`10h-sentinel-room.js`): host Enable voice (masked
   key field, cleared after use), descriptor broadcast in room
   info (no secrets), capabilities sealed per seat over the
   relay (`voice` kind; relay also now forwards `breakout`),
   Join/Leave/Mute one line in the breakout row, automatic
   leave + fresh passes on split and reconvene, stale-scope
   capability dropped. LiveKit JS client used via
   `window.LivekitClient` adapter; audio tracks attach on
   subscribe. Joining voice is the consent; mic live, Mute one
   tap.
3. `tests/voice-breakout.test.cjs` — plan/scoping/capability/
   descriptor/UI/server contract.

## Still needed to go live (credentials + agent worker)

1. A LiveKit account (host/church tenant) and the private
   `voice-tenants.json` on the server. Jason/church creates it;
   agents never sign up or spend. Entry steps (secrets are
   typed only on the server / in the app, never in chat):
   host the current deploy-all, then in LiveKit Cloud open the
   project settings and note its WebSocket URL, API key and
   API secret. SSH to the server, copy
   `~/domains/capades.io/capades-data/voice-tenants.example.json`
   to `voice-tenants.json` in that same folder, `chmod 700`
   the folder and `chmod 600` the file, and edit the copy:
   replace the URL/key/secret placeholders with the LiveKit
   values. Generate a separate host voice key (32+ random
   characters, kept in a password manager), put only its
   SHA-256 hex digest in `tenant_key_hash`, and enter the key
   itself once in the room's Host voice key field before
   Enable voice. Guests enter nothing.
2. ~~Vendoring the LiveKit JS client bundle~~ Done
   2026-12-19: pinned bundle lazy-loads on Join voice after
   SHA-256 verification; mismatch/absent = nonvoice.
3. Facilitator agent worker: a small service that takes an
   `agent-<scope>` capability, joins the voice room, runs
   speech-to-text → facilitator LLM (same MCP room connection
   the subgroup already uses) → text-to-speech piped back.
   Token/identity/scope for it are built; the worker itself is
   the remaining build, and its model/voice costs bill to the
   host tenant (~5¢/facilitator-minute all-in at Dec 2026
   rates; participant minutes ~$0.0005 each).
4. Live proof: real phones, split → subgroup-only audio →
   reconvene, echo/turn-taking on phone speakers.

## Privacy invariants

- Private, host-only and Veiled ratings never enter voice
  metadata, subgroup prompts, or the pooled overlay (unchanged).
- A subgroup cannot hear another subgroup: separate LiveKit
  rooms, scope-bound passes, wrong-scope capability rejected
  client- and server-side.
- Host-only consent is never retargeted at a subgroup
  facilitator or agent.
