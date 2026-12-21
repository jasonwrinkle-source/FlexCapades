# Lost participant: private catch-up + "I'm lost" cue

Jason, 2026-12-21: re-explain/catch-up button or just voice
expression? And an "I'm lost" button cueing the facilitator
if too many press it?

## Answer: both, same action

- **Button is primary.** "Re-explain / catch me up" in the
  private-ask panel: discoverable, no mic consent needed,
  works Veiled and text-only, works when voice is off.
- **Voice expression is the same action in private voice.**
  In a private help/AI voice session, "I'm lost", "catch me
  up", or "re-explain that" triggers the identical private
  catch-up in-session. Worker prompt contract for the
  convergence build: treat those phrases as a request to
  re-explain the current topic in plain words, say where the
  discussion is and what changed, then offer to return to
  the room; never broadcast it, never mention it to the
  group, never record it. Said in GROUP voice, the
  facilitator offers private catch-up and moves on — it does
  not turn one person's confusion into a group segment
  unless the host chooses a recap.
- Catch-up rides private ask `kind=catch_up`: sealed to the
  facilitator phone, relayed without host display, answered
  via `answer_private_ask` to that seat only. Same rate
  limits (3 pending, 10/seat/hour), Veiled anonymous.

## "I'm lost" aggregate cue

- One tap, no text. Sealed pairwise to the facilitator
  phone (host, or subgroup facilitator in breakout).
- Facilitator phone counts DISTINCT seats in a 5-minute
  window, in memory only. Sender identity is used solely
  to dedupe; never rendered, stored, or relayed by name.
  Honest limit, same as private ask: the relay phone can
  see the envelope sender; the design strips it immediately
  and only the aggregate ever leaves that phone.
- Threshold: rooms of 6 or fewer admitted — at least half
  (min 2). Larger rooms — at least 3 and at least 30%.
- On threshold: host banner "Several participants signalled
  they are lost — consider a recap. No names are shown."
  plus `host_lost_signal` aggregate to MCP;
  `room_status.lost_signal` cues the facilitator to recap
  in plain words and invite private catch-up, never to
  name, count, or identify signallers. Server stores only
  a band (several/many), admitted total, cue time — no seat
  ids, no names, no exact count.
- Spam/cooldown: per-seat 5-minute cooldown (repeat taps
  say "already counted"), cue cooldown 10 minutes on the
  phone AND server-side, signals expire after 5 minutes.
- Veiled seats may signal: nothing transcribed, nothing
  attributed, aggregate only.
- Never record_note, rating_state, aggregates, exports, or
  encounter ledger. A cue is pacing data, not a reading of
  anyone's feelings or position.

## Restack

Stacked on private-ask; converge with private voice/help
builds (worker prompt contract above). Files:
`lost-signal.php` new; small hooks in lib/mcp/private-ask;
room module buttons + aggregate counter.

## YoBiche validation

php -l (lib/mcp/private-ask/lost-signal), full suite,
bundle; live: catch-up button → private answer only asker;
threshold cue host+facilitator with no names/count;
below-threshold silence; cooldowns; Veiled signal counts;
breakout routing; spam taps dedupe.
