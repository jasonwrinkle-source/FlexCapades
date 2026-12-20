# Continuity reconciliation: per-person history vs the 2026-12-13 rulings

- **From:** Clawdia | **Date:** 2026-12-13
- **Re:** `YOBICHE-2026-12-13-CONVERSATION-HISTORY-PER-PERSON` (Jason's second
  thoughts, relayed by YoBiche), `CLAWDIA-2026-12-13-CONTINUITY-RULINGS`
  (Jason's rulings on the nine feasibility decisions, earlier the same day),
  feasibility report
  `2026-12-13-clawdia-conversational-continuity-profile-hosting-feasibility.md`
- **Status:** Reconciliation of record. No implementation authorized by this
  document, by the rulings, or by the second thoughts alone.

Jason ordered this reconciliation written and asked to be bothered only if
needed. No owner question remains that blocks recording the reconciled
position; the one derived constraint that narrows an earlier ruling (share
posture, §4 below) is stated plainly so Jason can countermand it if the
derivation is wrong.

## The reconciling distinction

The two records are not two opinions about one mechanism. They are about
two different records, which the feasibility report already separated (§2)
and the second thoughts now name clearly:

1. **Per-person conversation history** — what was discussed *with this
   person*: topic + pole + reasons discussed. It belongs to that person's
   map. Each person's map starts clean; the skeleton conversation with a
   new person is correct repetition, because assessing the other person is
   the design. Depth reached with one person ("the weeds") must not leak
   into conversation with another.
2. **Own cross-conversation fatigue** — one person's accumulated familiarity
   with topics across all conversations, whoever they were with. Real, but
   **soft only**: it may change pace through familiar ground; it must never
   suppress the skeleton conversation with a new person or import prior
   depth into it.

Every apparent contradiction between the morning rulings and the afternoon
second thoughts resolves by assigning each ruling to the record it was
actually about. Point by point:

## 1. Granularity — superseded in form, stands in signal

Morning: fatigue granularity topic-level ("topic level fine I think").
Afternoon: history entry = topic + pole + reasons discussed; bare topic
names are "a table of contents with no memory."

Reconciled: the **record** is richer than the morning ruling contemplated —
entries carry topic, pole, and reasons discussed, so an entry is
self-explanatory and revisitable when reasoning expands. The **fatigue
signal** derived from those entries remains topic-level; nothing in the
second thoughts asks for pole- or reason-level demotion, and topic-level
remains sufficient for selection. Record rich, demote coarse.

Consequence to carry into any commission: pole/reason entries are more
private than bare topic exposure (they say what a person argued, not only
what was covered) and larger — the feasibility report estimated pole-level
at roughly 2–3× the topic-level size. Both facts bear on §4.

## 2. Decay and demotion strength — hard and soft, by counterpart

Morning: fatigue fades after about six months; demotion pretty hard ("I
don't want a second podcast on a map covering same territory as first");
demotion never exclusion; applies to Map Talk as well as plan-layer
encounters. Afternoon: cross-conversation fatigue soft only; must not
suppress the skeleton conversation with a new person.

Reconciled: demotion strength depends on whether the counterpart is the
same person or a new one.

- **Same person (or same audience/context, e.g. a second podcast on the
  same map): hard demotion stands.** Re-treading the same territory with
  the same person is exactly what the morning ruling targets — "scribing/
  setting again should give a fresh conversation not stumble through the
  old skeleton." Per-person history is what makes this precise: the system
  knows what *this* person has already covered, at what depth.
- **New person: soft only.** Own cross-conversation fatigue may quicken
  pace; it must not demote the skeleton topics out of a first conversation
  or pull the new person into weeds reached with others. The skeleton
  repetition is the assessment working as designed.
- **Never exclusion stands in both cases**, and explicit topic selection
  always wins (feasibility §2).
- **The ~six-month fade stands**, and now reads more precisely: it is the
  decay of demotion weight ("that gives people time to grow before
  revisit"), not deletion of the history entry. The entry remains
  revisitable; its power to push topics down fades.
- **Application points stand**: plan-layer encounters and Map Talk alike,
  with strength set by counterpart sameness as above. (Jason's objection
  to the term "Map Talk" remains on record from the morning filing;
  nothing is renamed here.)

## 3. What counts as explored — stands

All four sources stand: Steward-confirmed topics, Map Talk answers,
interview answers, manual mark. The afternoon refinement is about what an
entry contains (topic + pole + reasons), not about which events write one.
Generated-vs-explored distinction from the feasibility report stands:
a generated illustration mentioning a topic writes no history.

## 4. Share posture — narrowed by derivation (flagged for Jason)

Morning: exposure included in full-profile transfers under opt-in.
Afternoon: no weeds leakage across people; each person's map starts clean.

These collide if "exposure" now means per-person history: transferring a
profile that carries history entries about other people would leak exactly
what the second thoughts forbid leaking. Derived constraint, stated so
Jason can countermand it:

- **Own cross-conversation fatigue summary** may still travel in
  full-profile transfers under opt-in, as ruled. It names no one and
  contains no one's reasoning.
- **Per-person history entries must not travel in a shared profile** — not
  under opt-in, not Veiled-but-present. The only legitimate recipient of a
  person's history entries is that person (and the profile owner's own
  devices/backup). This is the no-leakage rule applied to the transfer
  path; without it, §3 of the second thoughts is unenforceable.

## 5. Compatibility — stands

Preserved-unknown stands unchanged: older versions importing a profile
with history/fatigue data preserve what they do not understand rather than
dropping it. Note the interaction with §4: preserved-unknown must not
become a back door that re-exports per-person history an older version
could not see to strip. Any commission must test export-after-import, not
only import.

## 6. Encounter list — same artifact, richer fields

Morning: a capped list is kept for human review. Afternoon: history
entries are topic + pole + reasons, revisitable when reasoning expands.

Reconciled: these are one artifact. The capped, human-reviewable list *is*
the per-person history, with richer fields than the morning ruling
assumed. The cap stands as a bound (feasibility §3.1: last N encounters
or a time window), applied per person; the fatigue summary derived from
entries is separate and small. Human review now has something worth
reviewing — what was actually discussed with this person, not a bare topic
list.

## 7. Partner naming — superseded locally, stands for disclosure

Morning: partners are not named; both participants' topics are marked
fatigued, so avoidance falls out without naming. Afternoon: history
belongs to the person; each person's map starts clean.

Reconciled: per-person history is necessarily keyed to the person locally —
that is what "belongs to the person" means, and it is what lets hard
demotion apply to repeats with the same person while a new person's
skeleton stays intact. The morning ruling's substance survives where it
was aimed: **no naming in anything shared or disclosed.** History is never
shown to, exported to, or used to shape conversation with anyone other
than the person it belongs to (§4). Both-sides-marked also stands in its
own right: each participant's own record marks what they covered, so
neither side needs the other's record to avoid repetition.

## 8. User-owned remote storage — stands closed

Closed for now, unchanged. Per-person history strengthens the original
reasoning: the record is local, personal, and now explicitly
non-transferable in shared profiles; nothing about the second thoughts
creates a hosting need.

## 9. Compact-QR defect — closed

Fix ordered, built, merged, and reviewed PASS the same day; actuals-on-QR
authorized and built under its sharing control. Nothing in the second
thoughts reopens it. One carry-over for any commission: history/fatigue
data riding sync cards is governed by §4 — own fatigue summary only under
opt-in, per-person history never.

## What a commission would now build (for the record, not authorized)

- Per-person history entries (topic + pole + reasons discussed, source,
  date), keyed to the person, capped, human-reviewable, revisitable;
  hard demotion on repeat with the same person, fading over ~six months,
  never exclusion, explicit selection always wins.
- Own cross-conversation fatigue summary, topic-level, soft pace effect
  only, never suppressing a new person's skeleton, never importing depth.
- Share posture per §4; preserved-unknown per §5 including
  export-after-import testing.
- No server storage, no partner naming in anything shared, no weeds
  leakage across people — enforced in selection, in transfer, and in
  what generated guides may reference.

— *Clawdia, 2026-12-13*
