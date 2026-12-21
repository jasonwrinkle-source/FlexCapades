# Private voice conversation (Jason, 2026-12-21) — converged

One design, superseding the parallel `private-ai-voice` and
`private-help-voice` branches. A participant can have a
full-duplex voice conversation with the AI — interface help,
private questions, talking something through — independent of
the group, without monopolizing the room channel. Host
broadcast (`whole` / `group-*`, `speak_to_room`) is unchanged
and remains the host/facilitator path. Co-hosts use the same
private path as participants; no broadcast rights come with it.

## Shape

- Scope `private-<seatId>`; LiveKit room
  `capades-<room>-private-<seatId>` holding exactly two
  participants: that seat and `agent-private-<seatId>`.
  Isolation is the room itself — no other seat, host included,
  has a token for it.
- Worker runs one isolated session per private scope on the
  existing assignment feed; session refuses other seats at
  join and at turn.

## Starting (one flow)

1. Seat taps "Private voice". UI states plainly: private,
   room cannot hear, nothing recorded, ten minutes, mic on in
   that channel only. Veiled seats and adult skins: button
   hidden / refused.
2. Client ensures it holds a voice pass (requesting one the
   same way Join voice does if needed), then POSTs
   `{action:"private_start", capability, consent:true}`.
   No host relay for content: the seat proves itself
   with its own single-use capability, so the host neither
   hears nor approves content.
3. Response `{scope, private_capability, capability_next, …}`.
   Client stores `capability_next` for group voice, then
   `join_token` with `private_capability` and joins the
   two-person room. Room mic mutes while private (one live
   mic scope at a time).
4. Stop: leave the room and POST `private_stop` with the
   current capability; store the returned `capability_next`.
   "Opt out" stops transcription in-session.

## Mixing (participant's ears, participant's choice)

- Duck latched by default: room/host held at 0.15 for the
  whole private session, never pumping up between AI
  comments. Isolate mutes the room; Follow keeps the room
  full and ducks the AI under host speech. Toggle persists
  per device, switchable mid-session.
- Host priority (topic change, being addressed, session
  ending): AI pauses locally, room full, banner names why;
  resume continues the private session, never ends it.
- Leaving offers catch-up: current topic / room state.
  Mixing only sets levels on tracks the seat already
  subscribes to; it never widens who hears whom.

## Guardrails and caps (reconciled)

- Consent explicit-true in the start act. Veil and vanilla
  are derived server-side from host-authenticated room/seat
  records (session skin + per-seat Veil state, recorded at
  host_register / issue / assign / assignment_update and on
  every Veil transition); private_start veiled/skin claims
  are ignored, unknown gate state fails closed, and a Veil
  or adult-skin transition cancels live private assignments.
  Vanilla law also verified in the worker.
- Transcript in-memory ring only, cleared on close. No
  `record_note`, no flagship readback, no director steering,
  no room tools, no escalation. Host sees no content and may
  only cancel the assignment, never write the seat's consent.
- Caps, degrade plainly, never bill: 10 minutes per session
  (tenant `private_minutes`, max 30), 4 concurrent private
  sessions per room session and across the worker, 6 starts
  per seat per hour, session ceilings 1 seat / 4000 tokens /
  12 transcript turns. Private minutes draw from the same
  hard free-tier pools; private help cannot starve the
  group facilitator.

## Conflicts resolved in convergence

- Naming: `private-<seat>` (not `help-<seat>`) — the
  conversation is broader than interface help.
- Start flow: direct `private_start` (not sealed host
  relay) — host neither hears nor approves.
- Caps: 10 min / 4000 tokens / 12 turns / 1 seat (not
  30 min / 6000 / 2) — free-tier protection wins.
- Kept from help build: client UI, room-mic mute, join-seat
  guard, interface-help prompt detail, token `private` flag.
- Kept from AI build: server start/stop, rate caps,
  director/tool/escalation refusals, worker concurrency cap.

## Not proven / YoBiche list

php -l, full suite, bundle build, live two-phone proof:
private inaudible in room, duck/isolate/follow levels, room
mic mute/restore, priority pause/resume, catch-up, busy cap,
veiled/adult refusals incl. forged private_start claims and
mid-session Veil transition cancelling private voice, host
broadcast unchanged. Worker
deploy + Jason's account word still gate any live AI voice.
