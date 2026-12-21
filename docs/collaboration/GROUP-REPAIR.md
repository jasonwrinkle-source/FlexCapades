# Group repair protocol — Slice C

Jason, 2026-12-21: group fold-in, converging with YoBiche's
privacy line. Branch `clawdia/group-repair-2026-12-21`.
Built disjoint; not merged, not deployed. Validation deferred
to YoBiche (no filing made from this slice).

## What existed

- **Repair signal** ("Say that again / I'm lost"): explicit,
  sealed pairwise to the facilitator, aggregate counter only,
  sender never stored.
- **Pause**: anyone may pause; facilitator holds place/topic,
  resumes with a one-line recap; pauser never named.
- **Steelman**: restate-and-check invited before rebuttal,
  host-marked counters only, declining complete.
- **Private ask / private voice help / Help & pulse**
  (restack): private channel to the facilitator, aggregate
  pulse cue, bands only, no names.

None of these gave the group a repair path when an exchange
itself needs one. This slice is that protocol, as a pure
state machine in `app/js/modules/10i1-group-repair.js`, kept
out of `10h-sentinel-room.js` so it restacks cleanly over
the MCP/private-voice union.

## Triggers — explicit only, no emotion inference

A repair offer starts only from an explicit act:

- `tension` — a participant taps the tension signal (their
  own self-report, on their own phone);
- `private-help` — a participant asks privately for help and
  chooses a repair step;
- `facilitator-offer` — the host/facilitator offers one.

Pulse, Heat, silence, ratings, voice, sentiment, pace, and
engagement are refused as triggers by name
(`inferred-trigger`). Nothing infers that anyone feels
anything, and no public or facilitator copy attributes an
emotion to anyone.

## Privacy — private options, no naming

- The six options render only on the asker's phone
  (`privateOptionsHtml`, `data-group-repair-panel`).
- State holds no seat, no name, and no free text from the
  triggerer; identity fields passed by a caller are dropped
  at `offerRepair`, never copied in.
- The group hears only the chosen step in generic words
  ("We're pausing here for a moment…"), never who asked or
  why. The facilitator cue carries step + guidance only.
- Words spoken inside a step are never stored — only that
  the step happened (counts via `repairAggregate`, the
  steelman-counter pattern).
- Sole public name: a parked topic's owner, who volunteers
  to bring it back. The owner is never derived from the
  triggerer.

## The six steps

1. **Pause** — facilitator/agenda hold; resume recaps one
   line and continues from the same point.
2. **Restate and confirm** — restate the point being
   answered; its holder confirms or corrects; rebuttal only
   after that. Declining is complete and unblocks.
3. **Mediated turns** — short uninterrupted turns,
   facilitator paraphrases neutrally; passing is complete;
   turns counted, speakers never stored.
4. **Apology and amends** — space is made, nothing required:
   no compelled apology, acceptance, or forgiveness.
   Apology/amends/response tracked as acts only; completing
   with none of them is valid.
5. **Boundary reset** — restate and adjust topic / pace /
   sharing / limits together, then confirm before resuming.
   Tightening a boundary needs no justification.
6. **Park, with an owner** — refused without a volunteered
   owner **and** a revisit point, so parking cannot become a
   quiet drop. Announcement names owner + revisit.

Offer lifecycle: 5-minute offer TTL, 60-second cooldown
between offers, one open repair at a time, "Not now"
(let-go) always available with no reason owed.

## Wiring contract (restack, mechanical)

Deliberately not wired into `10h-sentinel-room.js` in this
slice — that file is contended by the restack. At converge:

1. Add a tension button + "repair options" entry inside the
   one Help & pulse panel (no new scattered buttons); the
   private-help path offers the same panel.
2. Send the chosen step sealed pairwise to the facilitator
   phone (lost-signal/pulse pattern; breakout facilitator in
   their subgroup), kind `group-repair`, payload
   `{step, parked?}` only — no seat name in the payload, no
   trigger kind beyond the step.
3. Facilitator phone applies `facilitatorCue`, announces
   `publicAnnouncement`, and records `repairAggregate`
   counts in the conversational ledger.
4. Pause step reuses the existing pause state/clocks;
   restate-confirm reuses steelman marking.
5. Bundle the new module with the other `app/js/modules/`
   files; expose as `window.SX.sxGroupRepair` (already done
   in-module).

## Validation owed (YoBiche, deferred)

Full suite + bundle build; live: tension tap shows options
only on that phone; group hears generic step words with no
name; private-help path same; park refused without
owner/revisit and announced with both; restate-confirm
blocks rebuttal until confirm/correct/decline; apology step
completes with nothing offered; cooldown/TTL behaviour;
breakout routing; nothing in ratings/export/record beyond
counts; no emotion wording anywhere public.
