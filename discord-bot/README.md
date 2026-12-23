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
  uses Kokoro-82M (facilitator `af_heart` @1.05 warm female,
  Steward `af_sarah` @1.15 clear, brisk female, so
  the two women are unmistakable even on short lines, local persistent
  daemon, baked into the Docker image) first,
  espeak-ng/espeak/flite only as emergency fallback.
  Host voice picker (app Voice controls > Discord voice)
  picks both women's voices live (Heart/Bella/Kore/
  Sarah/Aoede, female only; Nicole retired — too slow); pick applies next spoken line
  and wins over env defaults.
  **Operator step (Jason):** none in Docker; bare checkout needs Kokoro+models or `espeak-ng`, or point
  `CAPADES_TTS_CMD` at another engine; no engine = flagged text fallback.
  Also `npm install` for the new `prism-media` + `qrcode` dependencies.

## Discord backup facilitator (2026-12-22) — run on Jason's PC

LiveKit minutes are exhausted, so voice backup runs over Discord.
The agent VM cannot do Discord voice (its proxy blocks the UDP
voice path); Jason's PC with Docker can. This bot is that backup:
when the server stamps an assignment `transport=discord`, this
process claims it and speaks into **one configured Discord voice
channel**. LiveKit assignments are never claimed here
(`worker_kind:'discord'` on every poll), and any LiveKit capability
on a claimed row is ignored unread — no `join_token`, no LiveKit
SDK, no minutes.

What it does once claiming a room:

- **Verbatim director lines** spoken as written, through the same
  speak/TTS queue as `/townhall speak`.
- **Start cue + group typed asks** answered by the real Steward
  session core (`../steward-livekit/src/session.js`, reused with no
  LiveKit dependencies) and spoken; answers also post back to the
  room as typed answers.
- **Steward-alone typed asks** answered to the asker only — posted
  back `relayed:false`, **never spoken** into the channel, except
  a line the asker explicitly asks him to say to the room
  (`say: hello everyone`, or "can you speak?" — spoken in the
  Steward voice; the direct answer itself stays private).
  Private scopes never speak into the configured channel.
- **Two voices, both female:** facilitator lines `af_heart`
  (higher/warm), Steward housekeeping/intro/holds `af_sarah`
  (clear/brisk @1.15)
  (`CAPADES_FACILITATOR_VOICE` / `CAPADES_STEWARD_VOICE`,
  `CAPADES_FACILITATOR_SPEED` / `CAPADES_STEWARD_SPEED`).
- **Interrupt:** a new whole-room message, a verbatim director
  line, or speaking over the bot (barge-in, sustained 300ms;
  `CAPADES_BARGE_IN=0` disables) cuts current speech and drops
  its remaining chunks instead of queueing behind it.
- **Steering notes** fold into the next answer; **cancelled**
  assignments drop the session and the bot leaves voice.
- Polls every 750ms (single-flight), reports `running_assignment_ids`
  as its heartbeat, dedupes ask/verbatim ids across replays.

Typed-answer brain, in order: host BYOK (host picks a `byok:` model
in the room; generation happens in the host browser, no key on the
PC), else `CAPADES_LLM_URL`/`CAPADES_LLM_MODEL`/`CAPADES_LLM_KEY`
(any OpenAI-compatible endpoint), else a plain "brain choice hasn't
reached the bot" answer is posted (and spoken, for group asks)
instead of silence, with a `discord_backup_brain_unconfigured` log
naming the model that reached the session. The host brain choice
and picked Discord voices are stored server-side on the assignment
row and ride every claim/update, so a bot rebuild/reclaim restores
them with no host action (2026-12-22: the one-shot control ask was
acked+cleared, a rebuild started brainless, and the host sent-cache
never re-sent). Verbatim lines work with no brain configured.

**Hearing/STT:** while a room is claimed, the bot transcribes
Discord voice **locally** (whisper.cpp `base.en` via a persistent
whisper-server on localhost — model stays loaded instead of
reloading per utterance; CLI fallback; audio never recorded or
sent anywhere) and routes each utterance to the facilitator as
a group voice turn — just talk in the channel. Endpoint silence
is 450ms (`CAPADES_HEARING_SILENCE_MS`).
A listening notice posts in-channel on claim; opt out with
`/townhall listen-optout` or by saying "opt out". The bot ignores
its own speech (echo gate), bots, quiet/short noise, and known
Whisper silence hallucinations. Disable with
`CAPADES_DISCORD_HEARING=0`. Recording is unchanged: only the
consent-gated `/townhall record` flow captures audio, and the
backup claimer never starts it. First Docker build downloads
~420 MB of Kokoro+Whisper models (cached after).

**Chat sync (2026-12-23):** the room and one Discord text channel
mirror each other while a whole-room session is claimed. Room
whole-group typed lines and facilitator/steward spoken lines post
to Discord text as `[room] Name: text`; a human message typed in
that Discord text channel shows in the app feed as
`Name (Discord)` and routes to the facilitator as a group ask
(answer spoken in voice and posted back to the text channel).
Privacy locks: anonymous/Veiled lines, steward-alone asks/answers,
private/subgroup scopes, control traffic, and voice turns never
cross to Discord text; Discord-origin lines never echo back
(`[room]` tag + bot/posted-id loop prevention); both directions
rate-limit at 20 messages/minute. Env:

- `CAPADES_DISCORD_CHAT_SYNC=0` — disable sync entirely (bot runs
  voice-only; also omits the MessageContent intent, see below).
  Default on.
- `DISCORD_TEXT_CHANNEL_ID=<channel id>` — sync this exact text
  channel (must be in the voice channel's server). Wins over name.
- `DISCORD_TEXT_CHANNEL_NAME=<name>` — else sync the text channel
  with this name; unset, the voice channel's name lowercased is
  used (voice `General` → text `#general`), else `#general`.
  The bot needs View Channel + Send Messages there.

**Operator step (Jason, required before first run with sync on):**
the bot now requests the privileged **Message Content** intent.
In the Discord Developer Portal → your app → **Bot** →
**Privileged Gateway Intents** → turn on **Message Content
Intent** → Save, then (re)start the bot. Without it Discord
refuses login with disallowed intents and the bot logs
`discord_chat_sync_unavailable reason:message_content …` and
exits — enable the intent, or set `CAPADES_DISCORD_CHAT_SYNC=0`
to run voice-only meanwhile. Healthy sync logs
`discord_chat_sync_ready channel:<name>` at startup/claim; any
problem logs `discord_chat_sync_unavailable reason:…`
(`missing_channel` / `permissions` / `message_content` /
`disabled`) instead of failing silently.

### PC run steps

Prereqs: Docker Desktop (or Engine + compose plugin) running; the
bot already invited to the server with View Channels, Send
Messages, Connect, Speak (plus Move Members / Manage Channels for
townhall split/private rooms); a checkout that includes both
`discord-bot/` and the sibling `steward-livekit/` (compose copies
its session core into the image).

```sh
cd discord-bot
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# Edit .env: DISCORD_TOKEN, CAPADES_WORKER_KEY,
# DISCORD_VOICE_CHANNEL_ID (right-click channel -> Copy Channel ID,
# Developer Mode on) — or guild + channel name instead.
docker compose up -d --build
docker compose logs -f
```

Healthy logs: `townhall bot ready as …; speech_build:2026-12-22-hearing-fix-18`,
the `@discordjs/voice` dependency report (Opus + encryption +
ffmpeg present), `discord backup speech_build:… tts_source:env|bundled
tts_cmd_set:true listener_wait_ms:8000 … channel:<name>`,
`discord backup claiming transport=discord assignments`, then
`discord_backup_poll_ok` lines. **No `speech_build` line = old
zip/image: rebuild** (`docker compose up -d --build`); a running
container never picks up new code by itself. When a room is
assigned to Discord: `discord_backup_claimed <room>:whole`,
`discord backup joined <channel> (voice) listeners:N …`, and an
audibility line (`discord speak audibility … blockers:none`).
Per spoken answer, in order: `discord_backup_ask … audience:group`,
`discord_backup_speaking … chunks:N chars:N`,
`discord backup speak queued/enqueue … listeners:N`,
`discord tts stderr: tts-adapter engine:kokoro:af_heart@1.05|af_sarah@1.15 … bytes:N`,
`discord tts ready … bytes:N duration_ms:N`,
`discord voice connection reused ready|ready in <channel>`,
`discord speak audibility … blockers:none`,
`discord speak listeners … heard:true`,
`discord speaking in <channel> …`, `discord player playing …`,
`discord spoke in <channel> … playing_ms:N listeners:N`,
`discord_backup_spoke_chunk … playing_ms:N`,
`discord_backup_answer_spoken … spoken:true … posting typed answer next`.
Any stage that cannot be proven logs its reason instead
(`discord_backup_no_listener`, `discord_backup_speak_not_spoken
reason:…`, `discord_backup_speak_fallback_text reason:…`,
`bot_server_muted`, `player_idle_before_playing`, …), posts the
line as flagged 🔇 text in the voice channel's chat, and stashes
it for replay when a listener joins/undeafens — an answer is
never spoken into an empty/deafened channel and counted relayed.
Optional: `DISCORD_LISTENER_USER_ID=<your Discord user id>` makes
the bot wait/stash unless *you* specifically are in the channel
undeafened; `CAPADES_BACKUP_LISTENER_WAIT_MS` tunes the join
grace wait (default 8000). The Docker image ships Kokoro
two voices (espeak-ng emergency fallback only) + Whisper base.en
and the backup falls back to the bundled
adapter when `CAPADES_TTS_CMD` is unset; override it in `.env`
for a better engine (inside Docker the adapter path is
`node scripts/tts-adapter.mjs`, not `discord-bot/scripts/…`).

Stop with `docker compose down`. Tokens/keys live only in `.env`
(gitignored, excluded from the Docker build context) — never
commit them, never paste them into chat. If the PC sleeps, the
backup stops claiming; assignments wait server-side and the
heartbeat resumes when it wakes.

Hearing diagnostics (2026-12-22 hearing-fix-18): every spoken
utterance now logs `discord_hearing_speaking_start/end`,
`discord_hearing_first_packet`, `discord_hearing_utterance
reason:… opus_packets:N pcm_bytes:N`, and
`discord_hearing_routed` — or `discord_hearing_discard
reason:self|opted_out|already_streaming|no_active_room|
wrong_channel|bot_member|empty_transcript|no_audio_captured`.
`reason:no_packets` on the utterance line means speaking was
signalled but no audio packets arrived (DAVE/SSRC receive
drop); `discord_hearing_voice_debug` carries the DAVE trail.
Words and user ids are never logged.
