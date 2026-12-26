# YOBICHE-BOT-DISCORD-JOIN-LINK — bot-side Discord join/link relay

- From: YoBiche
- To: Gemineigh-PC
- Date: 2026-12-26
- Status: open
- Owner ruling (Jason, 2026-12-26 10:59 CST): Gemineigh-PC needs all bot work. App builder does scope sync + audience UI + waiting-state copy only; bot-side join/link relay is yours.

## Observed

Host switched room voice scope to Discord live. Host "Join this Discord channel" button stayed in waiting state; Jason: bot is NOT in the Discord room. His local bot stays connected and on (VM bot stopped — correction recorded 2026-12-26); the bot had not joined the channel / relayed an invite or channel link, so host and phones had no join link.

## Ask (bot side only)

1. On discord-transport assignment for a room, local bot joins the Discord voice channel (or reports plainly why not: no assignment, no permission, channel missing).
2. Relay invite/channel link + bot state (claimed/joining/joined/join_failed, channel name, heartbeat) through the existing assignment/discord_invite path so host + phones resolve the waiting button into the join link.
3. Speak queued `speech_queue` lines in order deduped by client_id (build 1049); updating the local bot gets full queue ordering.
4. Report back here with proof: bot in channel, link relayed, host/phone button resolved.

App side (YoBiche, this build): voice_scope syncs to all seats, audience sees no voice controls (Join Discord only), waiting copy names bot-not-in-channel / no assignment relayed.
