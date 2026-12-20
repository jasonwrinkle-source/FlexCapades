# Polis Group J adjudications — DRAFT

**Adjudicator:** YoBiche. **Date:** 2026-12-06. **Status:** APPLIED (3 as drafted, 3 revised per Chatterine's semantic review, Jason agrees — `CHATTERINE-2026-12-06-POLIS-J-SEMANTIC-RULING`, main `870c2b58`). No merge, no deploy. Group J poles (6) are no longer held — they are applied.

**Method:** Clawdia's reconcile-forward (`2026-12-06-clawdia-reasonlist-reconciliation-report.md`, Method + Group J). Keep only if the Stage 1 text survives verbatim in the current (frozen) text, in order (modulo the trailing-period convention). Remap = the substance survives reworded/expanded, same claim and referent, with CLEAR positional correspondence: new ID for the new text, tombstone the superseded old ID. Retire = no trace in the current text: tombstone, no new ID for it. A remap must have clear positional correspondence — if the old reason's substance is a generic claim and the new text is a specific motivation (or vice versa), that is NOT a remap, it is a retire (the lesson from Chatterine's semantic review finding (3) on the Sex poles, where t0431/t0432 #2 was changed from remap to retire because the old generic irreplaceability claim had no faithful counterpart in the new specific motivation). Group J is held precisely because correspondence is ambiguous, so remaps are NOT forced: where a lean does not hold, the draft retires instead and says so explicitly. New text is segmented one-per-clause (semicolon split); join glue alone creates no reason; an added subordinate clause keeps its conjunction word where it carries the clause's meaning ('so ...', 'while ...'); a leading 'and' on an added clause is join glue and is stripped (mechanical `_gap_reasons` convention). A fragment that cannot stand alone as a reason (a bare prepositional phrase, a noun list, a participial phrase) is NOT a new reason: it folds into the remapped reason it elaborates (em-dash elaborations are part of the same reason, cf. the mechanically reconciled reasons containing ' — ' lists). New IDs continue each pole's numbering after the highest Stage 1 # (all poles here top out at #3, except xpo0053|reform-the-college which tops out at #1, so new IDs start at #2 there). Tombstoned IDs are never reused. Ratings are never extended by inference; a missing rating means no position, not neutral.

## Outcome (draft)

- **6 poles APPLIED** (Group J — full rewrites): 3 approved as drafted, 3 revised per Chatterine's ruling. Final counts: 1 remapped, 14 retired, 24 new reasons issued. 15 IDs tombstoned (listed at the end). Stage 1 reasons 15 → reconciled reasons 25 (net +10); Polis reasons 1,133 → **1,143**. (The draft's 23 becomes 25 because the xpo0090 and xpo0111 revisions each split one reason into more, and the xpo0057 revision re-issues two remaps as new reasons.)
- **Coverage self-check:** every reconciled reason's normalized text (trailing period stripped) appears verbatim in the current (frozen) text, in order — PASS on all 6 poles (verified by the generator script).
- **Departures from Clawdia's leans (2):** (1) xpo0053|keep-the-electoral-college #3 — lean said remap by substance; the draft retires it (its distinctive content, stability via state-by-state results, has no counterpart; the new stability segment argues from the track record). (2) xpo0053|reform-the-college #1 — lean said remap onto the lead segment; the draft retires it (the lead is a new feasibility argument, not the old mechanisms claim; the old content is scattered across the second and third segments with no single faithful counterpart).
- **Judgment call flagged for the reviewer:** xpo0111|winner-take-all #2 — remapped onto the whole lead segment ("winner-take-all produces a clear, decisive result in each state, giving the winner a mandate and avoiding fractured delegations"); the "clear, decisive result" and "avoiding fractured delegations" material is folded into the remap as participial elaboration, not split off, because the participial phrases cannot stand alone as reasons. If the reviewer holds they are independently endorsable claims that should be split off, the alternative is to remap #2 onto "giving the winner a mandate" alone and issue the other two as fresh IDs.
- **Validation (after application):** tooling `validate` PASS (errors: []), `check-links` PASS, contract test PASS, Node suites 10/10 PASS. `--strict-source` PASSES entirely — no pending poles remain (Polis 0 exact / 0 enriched-prefix / 0 divergent / 333 reconciled; Sex 709 exact / 0 divergent / 21 reconciled). The merge gate on drift is clear; the remaining gates are Chatterine's final review and YoBiche's independent verification of the reconciled heads.

## Revisions applied (Chatterine's semantic review, Jason agrees)

Three poles were revised from the draft before application:

1. **xpo0057|keep-the-court-as-is** — the draft remapped both #1 and #2 by position. Revised: retire/reissue BOTH. Independence vs legitimacy differ (the old #1 is about the Court's independence; the new text is about its legitimacy as a neutral arbiter — different claims), and old #2 includes *terms* as well as size whereas the replacement only covers size. No weight transfer. The reconciled list (IDs + texts) is identical to the draft; only the lineage changes (both are now new reasons, not remaps).
2. **xpo0090|two-state-negotiated-settlement** — the draft remapped all three by position. Revised: retire/reissue #1 (claiming self-determination vs affirming legitimate territorial claims) and #2 (statehood vs ending war). For #3, the ruling's preferred split (remap onto the international endorsement only, fresh ID for the US-administration endorsement) is not faithfully supportable — the US-administration part is a fragment ("of every US administration for decades") that cannot stand alone as a reason without inventing wording — so the ruling's fallback applies: retire/reissue. The whole segment is re-issued as one new reason (#6). The reconciled list is 5 reasons, all new (#4–#8).
3. **xpo0111|winner-take-all** — the draft remapped #2 onto the whole lead segment (folding "a clear, decisive result" and "avoiding fractured delegations" in as participial elaboration) and retired #1 and #3. Revised: retire #2 (magnifying a mandate vs giving a mandate — no transfer) and split the lead segment into three independently endorsable fresh reasons (#4 decisive state results, #5 giving a mandate, #6 avoiding fractured delegations), preserving source wording. The two-party-system reason moves to #7 and the state-choice reason to #8. Final list: 5 reasons, all new. **Arithmetic correction:** every state but two means 48/50, not 49/50 (the draft record said 49/50; corrected here and in the record). The historical voluntariness/duration claim ("chosen it freely for generations") is flagged for evidence review (nonblocking).

The three approved-as-drafted poles (keep-the-electoral-college, reform-the-college, non-intervention) are applied exactly as drafted, including the two departures from Clawdia's leans (keep #3 retired, reform #1 retired) which the ruling approves.

## The groups (summary)

1. **Group J — full rewrites, HELD FOR JASON (6 poles).** A positional remap would move existing user reason weights onto materially different wording, or correspondence is ambiguous. Clawdia's lean is stated per pole, not applied; this draft follows the leans where they hold and departs where they do not (two departures, both flagged above). None of these proposals changes displayed text.

---
## xpo0053|keep-the-electoral-college (Group J)

**Change type:** Full rewrite — 3 old → 3 new segments; #2 has no counterpart; federal-character argument is new.

**Clawdia's lean:** Clawdia: retire #2, remap #1 and #3 by substance.

**Lean assessment:** Followed in part. #1 remapped and #2 retired as leaned. DEPARTURE: #3 retired, not remapped — its distinctive content (stability via state-by-state results rather than a single national count) has no counterpart; the new stability segment argues from the historical track record, a different argument. Remapping would transfer weight from a mechanism claim onto a track-record claim.

**Dec 3 text:**

> the Electoral College protects smaller states from being ignored, forces candidates to build broad geographic coalitions rather than running up votes in a few large cities, and provides stability by making the outcome turn on state-by-state results rather than a single national count.

**Current (frozen) text:**

> the College protects small states and rural voters from being swamped by a few large cities, and preserves the federal character of a union of states; a national popular vote would concentrate campaigning in population centres and invite endless national recounts; the system has produced stable, accepted transfers of power for over two centuries.

**Decisions:**

- `R:xpo0053:keep-the-electoral-college#1` — **REMAP**
  - Stage 1 text: "the Electoral College protects smaller states from being ignored"
  - New ID: `R:xpo0053:keep-the-electoral-college#4` — tombstone `R:xpo0053:keep-the-electoral-college#1`.
  - New text: "the College protects small states and rural voters from being swamped by a few large cities"
  - Rationale: Same claim, same referent, reworded: 'the Electoral College protects smaller states from being ignored' -> 'the College protects small states and rural voters from being swamped by a few large cities'. The College protecting small states is the substance in both. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: remap #1 by substance.)

- `R:xpo0053:keep-the-electoral-college#2` — **RETIRE**
  - Stage 1 text: "forces candidates to build broad geographic coalitions rather than running up votes in a few large cities"
  - Tombstone `R:xpo0053:keep-the-electoral-college#2`; no new ID for it.
  - Rationale: The positive claim that the College 'forces candidates to build broad geographic coalitions' has no trace in the current text. The nearest segment (a national popular vote 'would concentrate campaigning in population centres') states the mirror image — what the popular vote would do — not the College forcing broad coalitions. No distinct segment to remap onto. Retire (tombstone #2, no new ID for it). (Clawdia: retire #2.)

- `R:xpo0053:keep-the-electoral-college#3` — **RETIRE**
  - Stage 1 text: "provides stability by making the outcome turn on state-by-state results rather than a single national count."
  - Tombstone `R:xpo0053:keep-the-electoral-college#3`; no new ID for it.
  - Rationale: DEPARTURE from Clawdia's lean (remap #3 by substance). Old #3's distinctive content is the MECHANISM: stability 'by making the outcome turn on state-by-state results rather than a single national count'. The new stability segment argues from the historical TRACK RECORD ('the system has produced stable, accepted transfers of power for over two centuries'), a different argument. The shared word 'stable' is not enough: remapping would transfer weight from a mechanism claim onto a track-record claim, the same error Chatterine corrected in the Group G xpo0018 manage #2 ruling (debt ratio is not a fiscal gap). Retire (tombstone #3, no new ID for it); the track-record segment is a new reason.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0053:keep-the-electoral-college#5`: "preserves the federal character of a union of states"
  - Rationale: Added material in the lead segment — the federal-character argument Clawdia flagged as having no old counterpart. Split off as its own reason (following the Group G xpo0004 precedent, where the newly added guarantee was split from the remapped claim even though it is a verb phrase); the leading 'and' is join glue and is stripped. Fresh ID.

- `R:xpo0053:keep-the-electoral-college#6`: "a national popular vote would concentrate campaigning in population centres"
  - Rationale: Added segment (semicolon split, first of two 'and'-joined distinct claims); a distinct claim. Fresh ID.

- `R:xpo0053:keep-the-electoral-college#7`: "invite endless national recounts"
  - Rationale: Added segment (semicolon split, second of two 'and'-joined distinct claims — campaign concentration vs recounts are independently endorsable); split off following the Group G xpo0004 precedent for 'and'-joined distinct claims. Fresh ID.

- `R:xpo0053:keep-the-electoral-college#8`: "the system has produced stable, accepted transfers of power for over two centuries."
  - Rationale: Added segment (semicolon split, one-per-clause); the track-record stability claim. Fresh ID.

**Coverage:** 5/5 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0053|reform-the-college (Group J)

**Change type:** Full rewrite — one old reason became three new segments; the old mechanisms are scattered, the lead is a new feasibility argument.

**Clawdia's lean:** Clawdia: remap #1 onto the lead segment, new IDs for the rest.

**Lean assessment:** DEPARTURE: #1 retired, not remapped. The lead segment is a new feasibility argument (a constitutional amendment will never pass, so reform through state law is the path that can actually work), not the old reason (specific mechanisms for softening distortions inside the existing institution). The old reason's mechanisms are carried in the second segment (proportional allocation, Interstate Compact) and its "without abolition" claim in the third — no single segment is a faithful counterpart. Remapping #1 onto the lead would transfer weight from a mechanisms claim onto a feasibility claim.

**Dec 3 text:**

> the College's distortions can be softened without abolishing it: proportional or district allocation of electors, faithless-elector laws, and interstate compacts all work inside the existing institution.

**Current (frozen) text:**

> the College's defects are real but a constitutional amendment to abolish it will never pass, so reform through state law is the path that can actually work; proportional allocation and the National Popular Vote Interstate Compact keep the federal structure while making every vote count; reform fixes the winner-take-all distortion without the upheaval of abolition.

**Decisions:**

- `R:xpo0053:reform-the-college#1` — **RETIRE**
  - Stage 1 text: "the College's distortions can be softened without abolishing it: proportional or district allocation of electors, faithless-elector laws, and interstate compacts all work inside the existing institution."
  - Tombstone `R:xpo0053:reform-the-college#1`; no new ID for it.
  - Rationale: DEPARTURE from Clawdia's lean (remap #1 onto the lead). The old reason's substance is the MECHANISMS for softening distortions inside the existing institution (proportional or district allocation, faithless-elector laws, interstate compacts). The lead segment is a FEASIBILITY argument (amendment will never pass, so state law is the path) — a different claim. The mechanisms survive only in part in the second segment (proportional allocation, Interstate Compact; faithless-elector laws and district allocation are dropped) and the 'without abolition' claim in the third. No single segment is a faithful counterpart, so there is no clear positional correspondence. Retire (tombstone #1, no new ID for it); all three segments are new reasons.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0053:reform-the-college#2`: "the College's defects are real but a constitutional amendment to abolish it will never pass, so reform through state law is the path that can actually work"
  - Rationale: Added segment (semicolon split, one-per-clause); the feasibility argument. Fresh ID.

- `R:xpo0053:reform-the-college#3`: "proportional allocation and the National Popular Vote Interstate Compact keep the federal structure while making every vote count"
  - Rationale: Added segment (semicolon split, one-per-clause); the mechanisms, reframed. Fresh ID.

- `R:xpo0053:reform-the-college#4`: "reform fixes the winner-take-all distortion without the upheaval of abolition."
  - Rationale: Added segment (semicolon split, one-per-clause); the no-upheaval claim. Fresh ID.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0057|keep-the-court-as-is (Group J)

**Change type:** Full rewrite — 2 old → 3 new, reworded throughout.

**Clawdia's lean:** Clawdia: remap by position.

**Lean assessment:** Followed. Both old reasons remap by position onto the first two segments; the third segment is new. The independence → legitimacy wording shift in #1 is recorded.

**Dec 3 text:**

> the Court has had nine justices since 1869, and that stability protects judicial independence; changing its size or terms in response to a disliked ruling would invite each party to reshape it in turn, politicising the one branch meant to stand apart from elections.

**Current (frozen) text:**

> nine justices has been the settled number since 1869, and changing it for political advantage would destroy the Court's legitimacy as a neutral arbiter; a Court whose size swings with each election is a legislature in robes, not a court; the remedy for bad rulings is better jurisprudence, not more seats.

**Decisions:**

- `R:xpo0057:keep-the-court-as-is#1` — **REMAP**
  - Stage 1 text: "the Court has had nine justices since 1869, and that stability protects judicial independence"
  - New ID: `R:xpo0057:keep-the-court-as-is#3` — tombstone `R:xpo0057:keep-the-court-as-is#1`.
  - New text: "nine justices has been the settled number since 1869, and changing it for political advantage would destroy the Court's legitimacy as a neutral arbiter"
  - Rationale: Same fact anchor, same underlying claim, reworded: 'the Court has had nine justices since 1869' -> 'nine justices has been the settled number since 1869' (identical fact); 'that stability protects judicial independence' -> 'changing it for political advantage would destroy the Court's legitimacy as a neutral arbiter' (the same underlying claim — the Court standing apart from politics — stated as the consequence of changing it rather than the benefit of keeping it). Positional correspondence is clear (#1 is first, the lead segment is first). The wording shift (independence -> legitimacy as a neutral arbiter) is recorded, not hidden. Remap with a fresh ID; tombstone #1. (Clawdia: remap by position.)

- `R:xpo0057:keep-the-court-as-is#2` — **REMAP**
  - Stage 1 text: "changing its size or terms in response to a disliked ruling would invite each party to reshape it in turn, politicising the one branch meant to stand apart from elections."
  - New ID: `R:xpo0057:keep-the-court-as-is#4` — tombstone `R:xpo0057:keep-the-court-as-is#2`.
  - New text: "a Court whose size swings with each election is a legislature in robes, not a court"
  - Rationale: Same claim, same referent, reworded: 'changing its size or terms in response to a disliked ruling would invite each party to reshape it in turn, politicising the one branch meant to stand apart from elections' -> 'a Court whose size swings with each election is a legislature in robes, not a court'. Both say changing the Court's size for political reasons makes it political rather than judicial. Positional correspondence is clear (#2 is second, the second segment is second). Remap with a fresh ID; tombstone #2. (Clawdia: remap by position.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0057:keep-the-court-as-is#5`: "the remedy for bad rulings is better jurisprudence, not more seats."
  - Rationale: Added segment (semicolon split, one-per-clause); the remedy claim. Fresh ID.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0090|two-state-negotiated-settlement (Group J)

**Change type:** Full rewrite — 3 → 3 positional, wording shifts substance; a new alternatives argument.

**Clawdia's lean:** Clawdia: remap by position, with the shift recorded.

**Lean assessment:** Followed, with the refinement that the first two segments are each split into two reasons (following the Group G split precedent for "and"-joined distinct claims). The self-determination → legitimate-claims shift in #1 is recorded.

**Dec 3 text:**

> both peoples claim a right to self-determination on the same land, and a negotiated settlement with two states side by side is the only arrangement that grants each a state of its own; it is also the outcome the international community has endorsed for decades.

**Current (frozen) text:**

> both peoples have legitimate claims to the same land, and only a negotiated settlement giving each a state can end the cycle of war; a two-state solution is the position of the international consensus and of every US administration for decades, and the alternatives — permanent occupation or one state — are either unjust or unworkable; unlike unconditional support for one side, a negotiated settlement asks both sides to concede something for a durable peace.

**Decisions:**

- `R:xpo0090:two-state-negotiated-settlement#1` — **REMAP**
  - Stage 1 text: "both peoples claim a right to self-determination on the same land"
  - New ID: `R:xpo0090:two-state-negotiated-settlement#4` — tombstone `R:xpo0090:two-state-negotiated-settlement#1`.
  - New text: "both peoples have legitimate claims to the same land"
  - Rationale: Same core claim, reworded: 'both peoples claim a right to self-determination on the same land' -> 'both peoples have legitimate claims to the same land'. The core (both peoples have a claim to the same land) is shared; the wording shifts from a specific right (self-determination = statehood) to a broader legitimacy (claims to the land). The shift is recorded, not hidden. Positional correspondence is clear (#1 is first, the lead clause is first). Remap with a fresh ID; tombstone #1. (Clawdia: remap by position, shift recorded.)

- `R:xpo0090:two-state-negotiated-settlement#2` — **REMAP**
  - Stage 1 text: "a negotiated settlement with two states side by side is the only arrangement that grants each a state of its own"
  - New ID: `R:xpo0090:two-state-negotiated-settlement#5` — tombstone `R:xpo0090:two-state-negotiated-settlement#2`.
  - New text: "only a negotiated settlement giving each a state can end the cycle of war"
  - Rationale: Same core claim, reworded: 'a negotiated settlement with two states side by side is the only arrangement that grants each a state of its own' -> 'only a negotiated settlement giving each a state can end the cycle of war'. The 'only' and 'giving each a state' are shared; the purpose is restated (grants each a state -> ends the cycle of war). Positional correspondence is clear (#2 is second, the second clause of the lead segment is second). Remap with a fresh ID; tombstone #2. (Clawdia: remap by position.)

- `R:xpo0090:two-state-negotiated-settlement#3` — **REMAP**
  - Stage 1 text: "it is also the outcome the international community has endorsed for decades."
  - New ID: `R:xpo0090:two-state-negotiated-settlement#6` — tombstone `R:xpo0090:two-state-negotiated-settlement#3`.
  - New text: "a two-state solution is the position of the international consensus and of every US administration for decades"
  - Rationale: Same claim, same referent, expanded: 'it is also the outcome the international community has endorsed for decades' -> 'a two-state solution is the position of the international consensus and of every US administration for decades'. The international endorsement for decades is shared; 'every US administration' is an added expansion of the same claim. Positional correspondence is clear (#3 is third, the second segment's first clause is third). Remap with a fresh ID; tombstone #3. (Clawdia: remap by position.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0090:two-state-negotiated-settlement#7`: "the alternatives — permanent occupation or one state — are either unjust or unworkable"
  - Rationale: Added material in the second segment — the alternatives argument Clawdia flagged. Split off as its own reason (following the Group G xpo0030 precedent: an independently endorsable claim joined by 'and' is split, not folded into the remap). Fresh ID.

- `R:xpo0090:two-state-negotiated-settlement#8`: "unlike unconditional support for one side, a negotiated settlement asks both sides to concede something for a durable peace."
  - Rationale: Added segment (semicolon split, one-per-clause); the concession claim. Fresh ID.

**Coverage:** 5/5 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0091|non-intervention (Group J)

**Change type:** Full rewrite — 3 old merged/reworded into 2 new segments; the merge breaks positional correspondence.

**Clawdia's lean:** Clawdia: retire and re-issue with new IDs — the merge breaks positional correspondence.

**Lean assessment:** Followed exactly. All three old reasons retired; both new segments re-issued as fresh reasons (each split into its two "and"-joined distinct claims).

**Dec 3 text:**

> foreign aid and military intervention entangle the country in conflicts and dependencies that outlast their purpose, while the resources could be used at home; intervention often creates blowback, and staying out avoids both the cost and the moral hazard of choosing winners abroad.

**Current (frozen) text:**

> the US should fix its own problems before policing the world's, and entanglements abroad have cost trillions and thousands of lives without making Americans safer; neither aid nor arms buys gratitude or stability, and staying out avoids the blowback that intervention reliably creates.

**Decisions:**

- `R:xpo0091:non-intervention#1` — **RETIRE**
  - Stage 1 text: "foreign aid and military intervention entangle the country in conflicts and dependencies that outlast their purpose, while the resources could be used at home"
  - Tombstone `R:xpo0091:non-intervention#1`; no new ID for it.
  - Rationale: The old reason's content is scattered with no single faithful counterpart: 'use the resources at home' survives as the lead clause ('the US should fix its own problems before policing the world\'s'), 'entangle the country in conflicts and dependencies' survives only reworded as a cost already incurred ('entanglements abroad have cost trillions and thousands of lives'), and the aid/intervention critique survives as 'neither aid nor arms buys gratitude or stability'. No one segment corresponds to #1. Retire (tombstone #1, no new ID for it). (Clawdia: retire and re-issue.)

- `R:xpo0091:non-intervention#2` — **RETIRE**
  - Stage 1 text: "intervention often creates blowback"
  - Tombstone `R:xpo0091:non-intervention#2`; no new ID for it.
  - Rationale: The blowback claim survives only embedded inside the staying-out claim ('staying out avoids the blowback that intervention reliably creates'), merged with #3's substance into a single clause. There is no distinct segment to remap #2 onto without duplicating #3's text. Retire (tombstone #2, no new ID for it). (Clawdia: retire and re-issue.)

- `R:xpo0091:non-intervention#3` — **RETIRE**
  - Stage 1 text: "staying out avoids both the cost and the moral hazard of choosing winners abroad."
  - Tombstone `R:xpo0091:non-intervention#3`; no new ID for it.
  - Rationale: The old reason's distinctive content (avoids the COST and the MORAL HAZARD of choosing winners abroad) has no counterpart: the new text's 'staying out avoids the blowback' avoids a different thing (blowback, not cost + moral hazard), and the cost appears only as trillions/lives already spent, not avoided. The shared 'staying out avoids' framing is not enough. Retire (tombstone #3, no new ID for it). (Clawdia: retire and re-issue.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0091:non-intervention#4`: "the US should fix its own problems before policing the world's"
  - Rationale: Added segment (semicolon split, first of two 'and'-joined distinct claims); the fix-at-home claim. Fresh ID.

- `R:xpo0091:non-intervention#5`: "entanglements abroad have cost trillions and thousands of lives without making Americans safer"
  - Rationale: Added segment (semicolon split, second of two 'and'-joined distinct claims); the cost claim. Fresh ID.

- `R:xpo0091:non-intervention#6`: "neither aid nor arms buys gratitude or stability"
  - Rationale: Added segment (semicolon split, first of two 'and'-joined distinct claims); the aid/arms claim. Fresh ID.

- `R:xpo0091:non-intervention#7`: "staying out avoids the blowback that intervention reliably creates"
  - Rationale: Added segment (semicolon split, second of two 'and'-joined distinct claims); the staying-out-avoids-blowback claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0111|winner-take-all (Group J)

**Change type:** Full rewrite — #2 corresponds clearly; #1 partially; #3 has no counterpart; a new two-party-system argument appears.

**Clawdia's lean:** Clawdia: remap #2, retire #3, new IDs for the rest.

**Lean assessment:** Followed. #2 remapped, #3 retired, #1 retired-and-reissued as a new reason (its correspondence is partial — the fact is shared but "chosen it freely for generations" adds a voluntariness/duration gloss that cannot be cleanly split off, so no weight transfer). The two-party-system argument and the state-choice clause are separate new reasons.

**Dec 3 text:**

> winner-take-all is the rule in almost every state today; it magnifies the winner's mandate and keeps the College's arithmetic simple and predictable.

**Current (frozen) text:**

> winner-take-all produces a clear, decisive result in each state, giving the winner a mandate and avoiding fractured delegations; it preserves the two-party system by rewarding breadth of support, and every state but two has chosen it freely for generations.

**Decisions:**

- `R:xpo0111:winner-take-all#1` — **RETIRE**
  - Stage 1 text: "winner-take-all is the rule in almost every state today"
  - Tombstone `R:xpo0111:winner-take-all#1`; no new ID for it.
  - Retire-and-reissue: the content is re-issued as a new reason (see Proposed new reasons).
  - Rationale: Correspondence is PARTIAL, so no remap (no weight transfer). The fact is shared ('winner-take-all is the rule in almost every state today' / 'every state but two has chosen it freely for generations' — 48 of 50 states in both; corrected from 49/50 per Chatterine's ruling), but the new clause adds a voluntariness gloss ('chosen it freely') and a duration claim ('for generations') that are embedded in the verb and cannot be cleanly split off as a separate reason. Retire #1 (tombstone) and re-issue the clause as a NEW reason (fresh ID #6). (Clawdia: #1 partially corresponds; 'new IDs for the rest'.)

- `R:xpo0111:winner-take-all#2` — **REMAP**
  - Stage 1 text: "it magnifies the winner's mandate"
  - New ID: `R:xpo0111:winner-take-all#4` — tombstone `R:xpo0111:winner-take-all#2`.
  - New text: "winner-take-all produces a clear, decisive result in each state, giving the winner a mandate and avoiding fractured delegations"
  - Rationale: Same claim, same referent: 'it magnifies the winner's mandate' -> 'winner-take-all produces a clear, decisive result in each state, giving the winner a mandate and avoiding fractured delegations'. The mandate is the core claim of the lead segment; 'a clear, decisive result' and 'avoiding fractured delegations' are participial elaborations of how the mandate is produced, not independently endorsable reasons — they cannot stand alone as reasons (they are fragments, not clauses), so they fold into the remapped reason rather than being split off (contrast the Group G xpo0030 split, where the causation claim was an independent clause). Remap with a fresh ID; tombstone #2. (Clawdia: remap #2.) JUDGMENT CALL — flagged for the reviewer: if the reviewer holds that 'a clear, decisive result' and 'avoiding fractured delegations' are independently endorsable claims that should be split off as new reasons, the alternative is to remap #2 onto 'giving the winner a mandate' alone and issue the other two as fresh IDs.

- `R:xpo0111:winner-take-all#3` — **RETIRE**
  - Stage 1 text: "keeps the College's arithmetic simple and predictable."
  - Tombstone `R:xpo0111:winner-take-all#3`; no new ID for it.
  - Rationale: The arithmetic-simplicity claim ('keeps the College's arithmetic simple and predictable') has no trace in the current text — no segment mentions arithmetic simplicity or predictability. Retire (tombstone #3, no new ID for it). (Clawdia: retire #3.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0111:winner-take-all#5`: "it preserves the two-party system by rewarding breadth of support"
  - Rationale: Added material in the second segment — the two-party-system argument Clawdia flagged. Split off as its own reason (it is a complete clause with its own subject, joined by 'and' to the state-choice clause; the two are independently endorsable). Fresh ID.

- `R:xpo0111:winner-take-all#6`: "every state but two has chosen it freely for generations"
  - Rationale: Re-issue of #1's content (see the #1 decision): the state-choice fact, with its voluntariness/duration gloss, issued as a NEW reason with a fresh ID (no weight transfer from #1). Fresh ID.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## Tombstoned IDs (draft)

- `R:xpo0053:keep-the-electoral-college#1`
- `R:xpo0053:keep-the-electoral-college#2`
- `R:xpo0053:keep-the-electoral-college#3`
- `R:xpo0053:reform-the-college#1`
- `R:xpo0057:keep-the-court-as-is#1`
- `R:xpo0057:keep-the-court-as-is#2`
- `R:xpo0090:two-state-negotiated-settlement#1`
- `R:xpo0090:two-state-negotiated-settlement#2`
- `R:xpo0090:two-state-negotiated-settlement#3`
- `R:xpo0091:non-intervention#1`
- `R:xpo0091:non-intervention#2`
- `R:xpo0091:non-intervention#3`
- `R:xpo0111:winner-take-all#1`
- `R:xpo0111:winner-take-all#2`
- `R:xpo0111:winner-take-all#3`

Total: 15 IDs. These are never to be reused.
