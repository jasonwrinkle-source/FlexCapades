# Private voice help (Jason, 2026-12-21)

Problem: a participant poking around the interface should not
monopolize or broadcast to the room voice channel. They get a
local/private voice channel speaking directly to them about their
interface issues. Host broadcast remains whole/group scope.

## Design: separate two-person LiveKit room per seat
Scope `help-<seat>`; voice room `capades-<room>-help-<seat>`;
identities `seat-<seat>` + `agent-help-<seat>` only. Isolation is
by token scope (separate room), not client-side subscription
filtering — nobody else can be issued in, host included.
Subscription permissions: both can publish mic + subscribe inside
the two-person room; token metadata `private_help:true`,
`max_participants:2`, mic-only publish, no data, no metadata edit.

## Flow
Participant taps "Private voice help" (explicit mic consent for
that channel) -> sealed `help_request` to host -> host issues the
one-seat capability + facilitator assignment (server enforces:
exactly that seat, person kind, consent true, non-Veiled, vanilla
skin, max 4 concurrent live help assignments per session) ->
pass sealed back -> participant joins second LiveKit room, mic on
there only; room mic muted and room audio ducked to 0.15 while
help is active, restored on end. End/cancel propagates to the
assignment; host close cancels all.

## Roles
- Participant: private help only; no speak_to_room/steer rights.
- Co-host: same private path as participant; no broadcast.
- Host: private help for self if wanted; broadcast to everybody
  stays the existing whole/group facilitator bridge.
- Help agent: interface help only, short steps, no room tools,
  no record_note to flagship, transcript in-memory only.

## Guardrails
Vanilla skins only (worker vanilla law unchanged); Veiled seats
never transcribed (text help instead); consent explicit per tap,
revocable by ending; caps 2 participants / 30 min / 6000 tokens
in worker session; server concurrency cap prevents worker drain.

## Not proven / YoBiche list
php -l (no PHP in this lane), full suite, bundle build, live
two-phone proof: participant help inaudible in room, room audio
duck/restore, room mic mute/restore, host broadcast unchanged,
busy cap, veiled/adult refusals. Worker still needs deploy +
account word before any live transcription happens.
