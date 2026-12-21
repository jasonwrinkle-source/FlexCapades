# Private AI voice conversation (Jason, 2026-12-21)

A participant can have a full-duplex voice conversation with the AI,
independent of the rest of the group — interface help, private
questions, talking something through — without monopolizing the
group voice channel. Host broadcast (`whole` / `group-*` scopes,
`speak_to_room`) is unchanged and remains the host/facilitator path.

## Shape

- Scope `private-<seatId>`; LiveKit room
  `capades-<room>-private-<seatId>` holding exactly two
  participants: that seat and `agent-private-<seatId>`. Isolation is
  the room itself — no other seat has a token for it, so track
  subscription isolation needs no client cooperation.
- The worker runs one isolated `FacilitatorSession` per private
  scope, same assignment feed as group scopes.

## Starting (client contract)

1. Seat taps "Talk privately with the AI". UI states plainly:
   private, group cannot hear, nothing recorded, ten minutes,
   explicit consent. Veiled seats and adult skins: button hidden /
   refused, same as facilitator voice.
2. Client POSTs voice-token.php
   `{action:"private_start", capability:<seat's current capability>,
   consent:true, veiled:false, skin:<skin>}`.
   No host relay: the seat proves itself with its own single-use
   capability, so the host neither hears nor approves content.
3. Response `{scope, private_capability, capability_next,
   assignment_id, status, expires_at}`. Client must store
   `capability_next` in place of the spent capability, then
   `join_token` with `private_capability`, join the returned
   LiveKit room, publish mic (starts muted until the seat unmutes;
   consent was the start act).
4. Stop: leave the LiveKit room and POST
   `{action:"private_stop", capability:<current capability>}`;
   store the returned `capability_next`. Saying "opt out" also
   stops transcription in-session.

## Guardrails

- Consent explicit-true in the start request; absent/false refused.
- Veiled refused server-side and in UI; vanilla law verified
  server-side and in the worker, never assumed.
- Transcript: in-memory ring only, cleared on close. No
  `record_note`, no flagship readback, no director steering
  (`director_steer` refuses private scopes), no room tools
  (directives stripped/refused), no escalation to the flagship.
- Host sees no content. Host may cancel a private assignment
  (`assignment_update` cancel only); seat-consent records for a
  private scope cannot be host-written.
- Cost caps, degrade plainly, never bill: 10 minutes per private
  session (tenant `private_minutes`, max 30), 4 concurrent private
  sessions per room session (tenant `private_max_concurrent`) and
  across the worker (`maxPrivateSessions`), 6 starts per seat per
  hour, session ceilings 1 participant / 4000 tokens / 12
  transcript turns. Private minutes draw from the same hard
  free-tier agent/participant pools as group facilitation.

## Feasibility notes

- Worker deployment is still the gate for any live AI voice, group
  or private; this build adds no new hosting requirement — private
  assignments ride the existing poll/claim feed.
- Echo: a participant in both group voice and private voice should
  mute group mic while private; client should enforce one live mic
  scope at a time.
- Client UI (button, join/leave, mic-scope exclusivity) is the
  remaining piece; server, worker, and session are in this branch.
