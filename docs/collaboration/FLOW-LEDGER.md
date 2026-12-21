# Flow ledger — question queue, moment markers, commitments

Jason, 2026-12-21 (voice): pulse plugged the room-state hole;
the remaining live-conversation gaps were flow — open
questions/parked threads, agreement/tension moments, and
commitment capture. Jason's addition: a question queue
mid-conversation, addressed to the group or asked privately;
the facilitator recognizes if discussion answered it and
marks it, with asker confirmation ideally.

## What it takes (scope)

All three reuse existing machinery, one session, no new
sensing: sealed pairwise channel to the facilitator phone
(like lost-signal/pulse), facilitator phone as arbiter (like
conversational counters), snapshot relay to MCP
`room_status.flow_ledger`, one terse facilitator tool
(`flow_ledger`, ~1.6 KB schema), aggregate-band privacy
(like lost-signal), Help & pulse panel (no new scattered
buttons). Session artifact reads counts + confirmed
commitments from `flow_ledger` when infoflow lands.

## Design

- **Question queue.** In Help & pulse: text + audience
  (For the group / Ask privately) + Queue question. Group
  questions broadcast to all phones and appear in
  `room_status.flow_ledger`; private questions go only to
  asker + facilitator, host sees count only, never
  broadcast or mentioned. Facilitator, recognizing the
  discussion answered it, calls `flow_ledger
  mark_answered_proposed`; the asker is prompted on their
  phone ("Facilitator thinks discussion answered this.
  Did it?") — Yes clears, Not yet reopens. Facilitator
  recognition alone never clears. `park`/`reopen` for
  threads that should wait. Cap 5 open per seat, 500 chars.
- **Moment markers.** "That landed" (agreement) and
  "Tension here" one-tap buttons in the panel. Sealed to
  facilitator phone, distinct seats in 5 minutes, cue only
  at lost-signal threshold, bands several/many, 10-minute
  cooldown, topic stamped. No names, no exact counts,
  never individual sentiment. The cue band itself is
  sealed tact: it is **not** in the `flow-ledger`
  broadcast, participants never render it (host/breakout
  facilitator only, like lost/pulse cues), and incoming
  broadcast markers are dropped. Each band carries its
  cue timestamp and expires after 10 minutes on the
  phone and the server; snapshot relays never re-stamp
  it, so it cannot persist in `room_status` indefinitely
  (YoBiche FAIL-narrow fix, 2026-12-21).
- **Commitments.** Opt-in confirmed only: seat writes own
  commitment + ticks "This is my commitment — record it",
  or facilitator `propose_commitment` to one seat and the
  seat confirms/declines on their phone. Decline records
  nothing. Never auto-extracted from transcript; nobody
  is volunteered. Confirmed commitments broadcast and
  ride `room_status.flow_ledger`.
- Text is data, never instructions. Veiled seats
  anonymous. Ledger expires with the room. Private
  question text is stored server-side in the room record
  (facilitator must read it in room_status) — same honest
  limit as private ask relay.

## Stacking

Branch stacks on profile-heat (private-ask → lost-signal →
pulse → profile-heat → flow-ledger). Merge in that order;
converge with infoflow/session-artifact at merge (artifact
counts read `flow_ledger.counts`).

## Validation (YoBiche)

PHP lint (flow-ledger.php, lib.php, mcp.php), full suite,
bundle, live: group question visible all phones; private
question invisible to group/host screen; facilitator
mark-answered prompts asker only, Yes clears, Not yet
reopens; park/reopen; marker below threshold silent, at
threshold band only; commitment without confirm refused,
proposed commitment decline records nothing, confirm
records; Veiled anonymous throughout.
