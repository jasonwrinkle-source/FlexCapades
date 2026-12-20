# Conversational-ability extensions — design draft

Date: 2026-12-20. Author: YoBiche, at Jason's direction 04:38 CST.
Status: design draft for audit. No app code authorized by this document.
Audit owner: Clawdia (see INBOX/Clawdia.md, YOBICHE-2026-12-20-CONVERSATIONAL-EXTENSIONS-AUDIT).
Check date: 2026-12-22.

## Why

The instrument measures where people stand and why. It mostly leaves out how a
discussion actually moves: who holds the floor, who changes their mind and
after hearing whom, whether the facilitator herded the room, where
understanding broke and got repaired. The statistics build of 2026-12-20
(exposure, reasons, order/dwell, room aggregates, host statistics) closed the
researcher gaps. This draft covers the conversational gaps — data whose first
consumer is the live facilitator and the host, with research value second.

## Ground rules for every extension

- Counters and timestamps only. No content: no transcript, no private words,
  no Veiled material, no free text, ever, in any of these paths.
- Silence is not a position. Timing signals never write or infer a rating.
- Direction is never contracted; movement is recorded per flank, never averaged.
- Vanilla law: signals from a vanilla room never surface Sex topics or Sex-room
  data; Sex-room signals stay on Sex terms. Cross-map wandering boundaries
  apply unchanged.
- Analytics are never disabled, gated, or consent-walled (Jason's standing
  ruling); anything collected is disclosed in the privacy policy and explained
  in Methodology before it ships. Survey contribution remains opt-out and
  separate.
- Host sees aggregates for their own rooms only. Facilitator sees live room
  signals needed to conduct; nothing about a participant leaves the room
  except the aggregate counters already ruled.
- Each extension must degrade silently: no voice, no facilitator, solo room —
  the room still works, the signal is simply absent, never faked.

## Priority three (audit first)

### 1. Airtime and floor

- Collected: hold-to-talk press/release timestamps per seat; derived speaking
  seconds per seat, turn count, interruption count (press while another seat
  holds the floor), time since each seat last spoke, seats that have never
  spoken. Typed-comment counts per seat where hold-to-talk is not used.
- Facilitator live use: invite the quiet seat in by display name; notice one
  seat dominating and rebalance; pace topic changes against who has been heard.
- Host use: participation balance per room in host statistics; subgroup
  balance in breakouts.
- Privacy/consent: speaking is already public in the room; durations are
  counters about public acts. Disclose in privacy policy; no audio retained.
- Implementation surface: hold-to-talk already identifies the speaker and syncs
  every phone. Estimate: small — timestamp the existing floor events, aggregate
  in room state, surface counts to facilitator prompt/status and host stats.

### 2. Movement attribution

- Collected: rating-change events during a room — seat, topic, flank, before/
  after values, timestamp, current topic focus, and which seat most recently
  held the floor / which reasons were highlighted in the preceding window.
  Ghost confirm/adjust/dismiss already counted; this adds timing and context.
- Facilitator live use: "three people moved after that reason" — ask what
  landed; notice movement clustering on a topic and dwell there; notice a
  topic where nobody moves and name the stuckness.
- Host use: movement summary per session (how many moved, on which topics,
  direction of travel per flank, never averaged); before/after room shape.
- Privacy/consent: ratings shared in the room are already room-visible within
  sharing scope; attribution is timing correlation, labelled as such, never
  claimed causation. Veiled/private ratings excluded. Research export only
  through the existing opt-out/suppression path.
- Implementation surface: rating events and focus events exist; needs a room
  event log with a bounded retention (room life + aggregate close-out).
  Estimate: medium — event log, correlation window, facilitator status fields,
  host summary.

### 3. Steering audit

- Collected: facilitator interventions — topics proposed/shown/skipped,
  agenda steps taken vs skipped, time per topic vs agenda plan, wandering
  events (from-map/to-map), Stay/Next/Suggest totals per topic, host overrides
  (manual advance/back, vetoes).
- Facilitator live use: self-correction — the facilitator sees its own
  deviation from agenda and pace pressure before the room has to complain.
- Host use: whether the AI herded the room; agenda coverage already partly in
  host statistics, this adds the intervention trail behind it.
- Privacy/consent: about the facilitator and host actions, not participants.
  Lowest sensitivity of the eight.
- Implementation surface: agenda clock, pace events, and show_topic already
  exist server-side. Estimate: small-to-medium — log interventions at the MCP/
  relay layer, aggregate at room close, host summary view.

## Remaining five (audit all)

### 4. Silence timing

- Collected: time-to-first-response per topic (focus shown → first rating,
  comment, or floor press), long-silence episodes per topic, Stay/Next/Suggest
  timing distribution.
- Facilitator: which topics need air, which need moving on; do not fill a
  thinking silence, do not strand a dead one.
- Host: topics that consistently stall a group.
- Privacy: timing only; silence never becomes a position or a rating.
- Surface: focus timestamps exist; first-response detection small. Estimate: small.

### 5. Repair signals

- Collected: clarification requests (explicit control), reason re-highlight
  clusters, ghost-dismissal clusters per topic, repeated topic revisits,
  "say that again" style explicit signals only — no inferred confusion from
  content.
- Facilitator: slow down where understanding is failing; re-surface the reason
  under dispute; check comprehension before advancing.
- Host: where the group's shared vocabulary breaks.
- Privacy: explicit signals and counters only; no content analysis.
- Surface: needs one explicit clarification control plus clustering over
  existing highlight/ghost events. Estimate: medium.

### 6. Affect proxy

- Collected: heat changes during room, check-in pulse responses/timing,
  pace-vote swings, rating-velocity bursts. Self-reported signals only.
- Facilitator: barometer, not weather — notice tension rising and offer a
  pause or a lighter topic; never name an emotion for a participant.
- Host: session energy curve in aggregate.
- Privacy: heat/check-in are already room signals within scope; aggregate
  only beyond the room. Sex-room safety signals (safe signal, emergency
  check-in) are never repurposed as affect data.
- Surface: heat and pulse exist; aggregation and facilitator status fields.
  Estimate: small-to-medium.

### 7. Unasked questions

- Collected: proposed topics never taken up, exploration suggestions declined,
  agenda topics skipped, participant-proposed topics vetoed (count and topic
  id, host-visible), search-without-rating topics in room context.
- Facilitator: resurface the road not taken before closing; notice a pattern
  in what the room avoids.
- Host: what their group keeps not discussing.
- Privacy: topic ids within room scope; veto counts host-only. Vanilla law
  applies to every surfaced topic.
- Surface: proposal/veto/agenda events exist in tiers 1+2; needs persistence
  to room close and a resurface path. Estimate: medium.

### 8. Aftermath and retention

- Collected: return visits per roster, rating drift between sessions
  (append-only snapshots already landed), roster retention, guest-to-member
  conversion, session cadence per group.
- Facilitator: open a returning group where it left off; notice drift since
  last session and ask about it.
- Host: whether the group is becoming a group.
- Privacy: roster-level aggregates for the host of that roster only;
  cross-group linkage never exposed; researcher path stays opt-out/suppressed.
- Surface: snapshots and roster exist; needs group-level aggregation over
  time. Estimate: medium.

## Explicitly out of reach / not proposed

- Argument quality in the deep sense, sincerity, unreported status dynamics.
  The facilitator may track whether opposing reasons were discussed; it cannot
  certify understanding, and no signal here should claim to.
- Transcription or content analysis of speech. Airtime is durations, not words.
- Any use of Sex-room safety signals as engagement or affect data.

## Audit ask

Clawdia: audit all eight — feasibility against current code, implementation
cost, privacy/consent risk, vanilla-law exposure, and what each would take to
build well. Priority three first (airtime/floor, movement attribution,
steering audit). Assessments back in the inbox; Jason rules before any build.
