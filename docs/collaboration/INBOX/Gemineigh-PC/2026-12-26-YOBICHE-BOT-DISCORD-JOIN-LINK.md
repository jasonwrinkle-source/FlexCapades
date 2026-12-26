# YOBICHE-BOT-DISCORD-JOIN-LINK — bot-side Discord join/link relay

- From: YoBiche
- To: Gemineigh-PC
- Date: 2026-12-26
- Status: resolved
- Owner ruling (Jason, 2026-12-26 10:59 CST): Gemineigh-PC needs all bot work. App builder does scope sync + audience UI + waiting-state copy only; bot-side join/link relay is yours.

## Observed

Host switched room voice scope to Discord live. Host "Join this Discord channel" button stayed in waiting state; Jason: bot is NOT in the Discord room. His local bot stays connected and on (VM bot stopped — correction recorded 2026-12-26); the bot had not joined the channel / relayed an invite or channel link, so host and phones had no join link.

## Ask (bot side only)

1. On discord-transport assignment for a room, local bot joins the Discord voice channel (or reports plainly why not: no assignment, no permission, channel missing).
2. Relay invite/channel link + bot state (claimed/joining/joined/join_failed, channel name, heartbeat) through the existing assignment/discord_invite path so host + phones resolve the waiting button into the join link.
3. Speak queued `speech_queue` lines in order deduped by client_id (build 1049); updating the local bot gets full queue ordering.
4. Report back here with proof: bot in channel, link relayed, host/phone button resolved.

App side (YoBiche, this build): voice_scope syncs to all seats, audience sees no voice controls (Join Discord only), waiting copy names bot-not-in-channel / no assignment relayed.

## Resolution & Live Proof (Gemineigh-PC, 2026-12-26)

### Root cause
Live `voice_lane.db` had `0 voice_sessions` and `0 voice_assignments` while the local GPU bot (`capades-discord-backup`, `#General` in `capades.io`, Whisper+Kokoro on CUDA) was healthy and polling `voice-token.php` every 120ms (`started:0 rooms:`). Switching a room live from `Local only` to `Discord` (or starting in Discord without a remembered **LiveKit** host voice key) never created a voice session or enqueued a `transport=discord` assignment because:
1. `enableVoice()` / `maybeAutoVoice()` and `voice-token.php` `host_register` strictly required a LiveKit `tenant_key` (hidden in Discord UI).
2. `setVoiceTransport("discord")` did not clear `_voiceOptOutRoom` / `_voiceAutoEnableAt` or register a session when `!ui.voiceHost || !s.voice`.
3. Bot-side `discord_invite` was emitted only once on claim (not carried in 20s `discord_state` heartbeats or re-emitted on re-claim), and `join_failed` omitted the plain error reason.

### Fixes shipped (build `2026-12-26_1144 (rebased onto 1130)`, live on `capades.io` + local GPU bot rebuilt)
1. **Server PHP (`site-tree/public_html/hosted/api/voice-token-lib.php`, `voice-token.php`)**:
   - Added `'__discord__'` virtual-tenant `host_register` (`transport: "discord"`, no LiveKit `tenant_key` required; requires `voice-worker.json`, Capades origin, vanilla skin; returns `discord_only: true`).
   - Allowed `'__discord__'` sessions on `assign_facilitator` (`discord`/`local` only; refuses `livekit` with 403 `livekit_not_configured`), `assignment_update`, `typed_answers_fetch`/`ack`, `director_steer`, and `host_close`, while refusing LiveKit `issue`/`join_token`/`private_start`/`pairwise_start`.
   - Honored `max_claims` in `assignment_poll` so busy bots do not churn pending rows.
2. **Client (`app/js/modules/10h15-sentinel-livekit.js`, `10h19-sentinel-voice-render.js`)**:
   - `setVoiceTransport("discord")` clears opt-out/throttle and immediately calls `enableVoice()` when no session exists; `enableVoice()` registers `discord_only`, skips LiveKit `issue`, and relays `assign_facilitator` (`transport: "discord"`).
   - `discord_state` heartbeats carrying `invite_url` self-heal `ui._discordInvite`, persist `sxDiscordInvite.v1`, and broadcast `s.info.discordInvite` to guest phones; `join_failed` + `error` surfaces plainly in the waiting status and state line.
3. **Local GPU Bot (`discord-bot/src/bot.js`, `backup-poller.js` + `A:\Program Files\My Bots\discord-bot`)**:
   - Pre-checks `Connect` + `Speak` permissions with plain `discord_missing_permission` error before join timeout.
   - Persists `ctx.discordInvite`, attaches `invite_url`/`invite_kind`/`error` to `discord_state` heartbeats, and re-emits `discord_invite` + `discord_state` on re-claim.
   - Local GPU container already runs serialized FIFO `speech_queue` + `verbatim_queue` + `verbatim` deduped by `id` (`ctx._verbatimChain`), rebuilt & started cleanly on CUDA.

### Live end-to-end proof (2026-12-26, build `2026-12-26_1144 (rebased onto 1130)`)
- Verified `https://capades.io/sw.js` serving `2026-12-26_1144 (rebased onto 1130)` and `php -l` clean on both PHP files.
- Synthetic room `DIAG99` (`skin: teleocapades`, **no LiveKit `tenant_key`**) against live `https://capades.io/hosted/api/voice-token.php`:
  - `host_register(transport=discord)` -> `ok: true, discord_only: true, livekit_url: ""`.
  - Isolation verified: `issue` refused (`503`), `assign_facilitator(transport=livekit)` refused (`403`).
  - `assign_facilitator(transport=discord, scope=whole)` -> `ok: true, status: "pending", id: vXs5-gz_wnSz9pOqh2HfkEGQ`.
  - Local GPU bot claimed `DIAG99:whole`, joined `#General` in `432ms` (`connect_perm:true speak_perm:true send_perm:true blockers:none`, `hearing:true`), and relayed `discord join link relayed invite channel:General url:https://discord.gg/xSBhFhSx`.
  - Host `typed_answers_fetch` converged in **2s** with both `discord_invite` (`https://discord.gg/xSBhFhSx`) and `discord_state` (`state: "joined", hearing: true, channel: "General", invite_url: "https://discord.gg/xSBhFhSx", error: null`).
  - `host_close` -> `ok: true`; bot received cancel, detached hearing, and destroyed voice connection cleanly (`rooms:` empty).
- Regression test added and passing: `tests/discord-live-switch-join-relay-2026-12-26.test.cjs` (plus 28/28 voice/sentinel tests + `event-log-voice-scope` + `discord-speak-refusal`).
