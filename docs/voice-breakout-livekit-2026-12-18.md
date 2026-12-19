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

1. A LiveKit account (host/church tenant). No server access
   needed: in Scene Sentinel the host opens "Set up voice with
   your LiveKit", pastes the project's wss:// URL, API key and
   API secret once, and gets a host voice key shown exactly
   once (save it in a password manager). The API secret is
   encrypted at rest on the server (AES-256-GCM; master key in
   the private capades-data folder, mode 600, never in the repo
   or a deploy tar) and is never echoed back or stored in the
   browser. Then Enable voice with the host voice key. Only
   that Capades host voice key may be remembered on the host
   device (opt-in checkbox, on by default; Forget removes it
   and disables remembering) so later rooms prefill it; the
   LiveKit URL, API key and API secret are never stored on the
   device. Guests
   enter nothing. Manual server-side tenant records in
   voice-tenants.json remain readable for migration.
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

## Facilitator voice bridge (2026-12-19)

Joining whole-room voice is only that device's mic and ears. The bound
chat AI in another tab talks to the room through `speak_to_room`
(MCP): its exact spoken words arrive on the host device, which
synthesizes them with broker Gemini TTS (results-only; the key stays
at ai-keys.capades.io) and publishes the audio into LiveKit as the
`agent-<scope>` Facilitator participant. Host steps: Enable voice,
**Start facilitator voice**, then Join voice yourself to hear it.
Room speech returns to the LLM as hold-to-talk comments in
`room_status.picked_up_comments`. `speech_sync` queued_on_host_device
is not proof the room heard it. Without broker TTS audio the bridge
falls back to this device's speakers only and says so; remote guests
do not hear browser synthesis. A long-lived facilitator worker
remains the proper later form; this host-device bridge is the first
working path and needs a real-phone proof.
