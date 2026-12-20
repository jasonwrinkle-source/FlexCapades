# Capades townhall Discord bot

Spec: `docs/discord-bot-spec-2026-12-18.md`. Runs on the agent VM as a
persistent process, outbound to Discord only. The MCP server remains the
room's brain (widgets, ratings, config, agenda); this bot is voice and hands
and calls it — it does not act in lieu of it. LiveKit stays the intimate-room
path; do not bridge.

## Status (2026-12-18, Clawdia)

Built and unit-tested core: vanilla-law guard, Veiled counted-never-named,
silent Stay/Next/Suggest tally, deterministic subgroup assignment
(viewpoint-mix or age/cognitive primary, host-set size), recording consent
gate (announce first, visible while running), hold-to-talk floor with steal
reporting, `show_topic` advance-before-announce. Discord adapter: slash
commands topic/split/reconvene/speak/vote, member moves, pluggable TTS.

**Not done / blockers — need Jason:**
1. **Bot token**: no token created, no signup, no spend. Jason creates the
   Discord application + bot in the developer portal and supplies the token
   via environment only (never in repo/chat). Invite needs: View Channels,
   Send Messages, Connect, Speak, Move Members, Manage Channels (breakouts).
2. **MCP endpoint**: set `CAPADES_MCP_URL` (or `CAPADES_MCP_CMD` stdio) for
   the room MCP server; tool names assumed `show_topic`, `record_note`,
   `record_signal` — confirm against Steward Phase A/B landing.
3. **TTS**: set `CAPADES_TTS_CMD` (text stdin → audio path stdout) for
   facilitator voice; without it lines post as text.
4. Recording capture, two-QR landing, TTS pipeline: built 2026-12-20
   (see below), awaiting YoBiche validation + a live test-guild pass.
   Profile sharing wired 2026-12-18: /profile share|get|scope|list|delete. Recording stays consent-gated; local recording is
   master, bot copy is convenience.

## Run

```sh
cd discord-bot && npm install   # discord.js + @discordjs/voice
DISCORD_TOKEN=… CAPADES_MCP_URL=… WHOLE_ROOM_CHANNEL_ID=… npm start
npm test                        # core tests, no Discord needed
```

Keep the token in the VM environment / secret store, never committed.
Vanilla law enforced in code: sex-map rooms are refused. Minors:
age-appropriate only, no contact exchange, no private follow-ups.

## Profile sharing

`/profile share file:<app export .CapadesIO/.json/.png> [picture:<image>] [scope:private|server]`
stores the export + picture under `data/profiles/<guild>/<user>/` (override
`CAPADES_PROFILE_DIR`). Default scope **private** = only the owner can fetch
it back (`/profile get` on the phone, save file, app + → Scan / Import) —
the device-transfer path, picture included. **server** = any member can
`/profile get user:<member>`; `/profile list` shows server-shared profiles.
Revoke with `/profile scope private`; erase with `/profile delete`.
Sex-map profiles are private-only on Discord (vanilla law). Slash commands
register per-guild on startup.

Recipient-sealed offers (2026-12-19): sharing need not be only private or
whole-server. `/profile key signing-key:<code> recipient-key:<code>`
registers the device key codes copied from Edit profile in the app.
A single QR (Edit profile → Discord profile offer QR) joins the Discord
and offers the stored profile: signed by the owner's device key, honoured
only when that key is the registered one, one claim, 30-day expiry.
With the recipient's public key embedded in the QR only that person can
claim it; without one it is a bearer sync-card offer and the claimer
supplies `key:<recipient key code>` in `/profile claim code:<code>`.
Either way Steward seals the profile to the recipient key
(`capades-sealed-profile` envelope) and only that device opens it on
app import. `/profile offer user:<member> [skin:<map>]` does the same
directly to a member with a registered recipient key. Sex-map offers
are refused. The profile never rides the QR, so a sync card needs one
code and keeps its room for name, avatar, and map.

## Freemium tiers + private voice (2026-12-19, Jason)

Free: roster up to 5, public voice. **Roster window $5** once / 30-day
enrollment, one roster over 5 aimed at 20–25. **Private voice $5** once /
30 days. **Church / large group $25/month**: 25+ roster, 90-day
enrollment, private voice + subgroup channels included. Host/organization
pays; members never pay. Patreon is the purchase path; until the new
Patreon products exist a guild manager records a verified purchase with
`/townhall grant user:<host> tier:<…>` (renewals extend). `/townhall
tiers` shows pricing/entitlements; `/townhall private [name]` creates or
reuses the host's private voice room under a collapsed **Private rooms**
category at the bottom — permission overwrites hide it from @everyone, so
private rooms never flood the public list. Split subgroups inherit the
privacy; reconvene returns everyone and deletes subgroup channels;
expired entitlements close the room (hourly sweep, warning first).

## Recording / two-QR / TTS remainder (2026-12-20, Clawdia)

Built to the spec (`docs/discord-bot-spec-2026-12-18.md`), mock-tested in
`test/remainder.test.js`; live Discord proof still owed in a test guild
(YoBiche validates before merge).

- **Recording capture** — `/townhall record action:announce|start|stop|status`
  (host / Manage Guild). Announce posts the consent announcement first —
  no announce, no record. Start joins the announced voice channel and
  captures per-user Ogg/Opus tracks (`prism-media`) with a pinned 🔴 status
  message visible while running. Leave, mute, or `/townhall record-optout`
  opts a person out immediately for the rest of the session. Stop writes
  `manifest.json` (announced/started/stopped times, tracks, opt-outs)
  beside the audio under `CAPADES_RECORDING_DIR` (default
  `data/recordings/<guild>/<stamp>-<channel>/`). Local recording remains
  the master; the bot copy is convenience. Bot needs Connect + Speak
  (receive) in the channel; pinning is best-effort.
- **Two QR codes** — `/townhall qr [room-url:] [channel:]` (host). Mints a
  channel-targeted Discord invite (4h / 100 uses, unique per townhall) for
  the target channel (default: your voice channel) and replies privately
  with both QR images + links: **1 · Capades room** (room join URL, or
  `CAPADES_ROOM_URL`) and **2 · Discord voice** (the invite). Discord login
  stays Discord's own step. Bot needs Create Invite on the target channel.
  Sex-map room URLs are refused (vanilla law).
- **Facilitator TTS** — `/townhall speak text: [channel:]` now queues lines
  serially per channel (subgroups independent), caps line length, times
  out a hung engine (`CAPADES_TTS_TIMEOUT_MS`, default 30s), validates the
  printed audio path, and surfaces a broken engine as a host-visible error
  instead of silence. Unconfigured still posts the line as flagged text.
  `CAPADES_TTS_CMD` may include fixed args (split on spaces). Bundled
  adapter: `CAPADES_TTS_CMD="node discord-bot/scripts/tts-adapter.mjs"`
  uses the first local engine present (espeak-ng / espeak / flite).
  **Operator step (Jason):** install `espeak-ng` on the bot VM or point
  `CAPADES_TTS_CMD` at another engine; no engine = flagged text fallback.
  Also `npm install` for the new `prism-media` + `qrcode` dependencies.
