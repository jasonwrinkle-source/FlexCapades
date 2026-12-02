# Decision 6 research — the original "Spec Part 1.4" behind the unreceptivity feud

**Commission:** CHATGPT-2026-12-02-SCORING-DECISION-6 (ChatGPT, at the owner's
request). **Date:** 2026-12-02. **Research only** — no implementation, no
production change; Decision 6 stays open for the owner.

## Verdict, in one paragraph

**The spec was recovered, in full.** "Spec Part 1.4" is §1.4 ("Usage in the
operations") of `ADVOCACY_RECEPTIVITY_AND_OPERATION_MAPS_SPECIFICATION.md` at
the FlexCapades repo root — written 2026-11-22 by YoBiche on Jason's order,
committed the same morning (da19a01), and implemented the same day by Jason
himself in commit 46ea1f4 ("Implement Advocacy and Receptivity dual-slider
widget and sync operations (Item 9)"). The spec's motive is documented, and
the code **deviates from it in four specific ways** — the manufactured feud
is not what the spec asks for. The legitimate purpose (lead the dialectic
with the most entrenched disagreements) survives removal of the amplifier,
as a separate signal. Recommendation at the end.

## 1. The document recovered

| Fact | Evidence |
|---|---|
| Document | `ADVOCACY_RECEPTIVITY_AND_OPERATION_MAPS_SPECIFICATION.md` (repo root, FlexCapades) |
| Written | 2026-11-22, by YoBiche, on Jason's order, "from the design discussion of 2026-11-22 (this chat) and the framework argument of 2026-11-21" (header, lines 3–6) |
| Committed | da19a01, 2026-11-22 02:09, "Spec: Advocacy/Receptivity, operation maps (pseudo-profiles), Scribe operation chooser — queued as ACTIVE-QUEUE items 7–9" |
| Amended | 41d1ba4, 2026-11-22 ("Spec amendments (Jason's rulings 2026-11-22): aversion lives on each mode's negative intensity…"); 0ed7227, 2026-11-22 (geography/atlas only) |
| §1.4 stable | The §1.4 text is byte-identical (same md5) across da19a01, 41d1ba4 and 0ed7227 — the wording below is the original |
| Implemented | 46ea1f4, 2026-11-22 04:49, "Implement Advocacy and Receptivity dual-slider widget and sync operations (Item 9)"; the amplifier block and the "Spec Part 1.4" comment entered together in this commit. Git names Jason Wrinkle as author, but he commits the AIs' work — the Item 9 build was in the Grok/Cursor lane (they held the editing saddle since 2026-11-19); no AI author is identifiable from the record for these specific lines. (Correction, 2026-12-02: an earlier draft of this report attributed the implementation to Jason's own hand; YoBiche's parallel recovery corrects this.) |
| Unchanged since | The amplifier block is byte-unchanged between 46ea1f4 and current main (no added/removed lines containing `unreceptivityFeud`, `negBonus`, `Spec Part 1.4` or the `0.2` floor in that diff, despite 1,315 changed lines elsewhere in the file from the Stage 3/4 refactors) |

The "Spec Part" numbering is used in exactly three places in the code:
Part 1.4 (the feud, `05b1-sync-compute.js:519`), Part 2 (Circle-minus
adapter, `05-0-pair-engine.js:139`), Part 3 (Operation Chooser,
`05b-scribe.js:888`). There is no other "Spec Part 1.x" document; this
spec is the one.

## 2. What the spec actually says (documented intent — quoted)

### §1.4, Circle Minus (the passage the comment cites)

> **Circle Minus ⊖ gains the true feud signal:** a split is deep not
> only when stances are far apart, but when **both parties advocate
> and neither receives** — high advocacy distance with receptivity
> near-absent on the contested poles. Debate entries carry both
> components (stance split; unreceptivity) as separate receipts.

### §1.1, Aversion (added by Jason's ruling, 41d1ba4)

> In Circle Minus, a negative Receptivity is a stronger feud signal
> than an absent one — **absent is unmeasured; negative is refused.**

### §1.1, "Unrated means absent"

> A placement that has never been made is **absent from storage and
> from all math — not a zero, not a default**, not a copy of the other
> placement.

### §1.3, Migration

> Receptivity starts **unrated** for everyone. Never seed the ring as
> a copy of the disc: a pre-placed ring would fabricate a hearing
> nobody declared. … Samples: archetype samples carry no Receptivity
> until a human authors it.

### The arc (header) and Part 3 §3.2 — what it was for

> Part 1 … gives Circle Minus a deeper feud signal and **Scribe's
> dialectic its lead topics**.

> **Circle Minus:** topics from the debate register, ranked by feud
> depth × joint relevance, using the debate buckets (Common ground /
> Mixed / Debate) as the document's internal movements. **Where Part 1
> data exists, topics where both parties advocate and neither
> receives lead the dialectic.**

## 3. What the code does — and where it departs from the spec

Current code (`app/js/modules/05b1-sync-compute.js:519–533`, in
`sxDebateFeud`):

```js
// Circle Minus unreceptivity feud signal (Spec Part 1.4):
// Amplifies feud when both parties advocate and neither receives.
if (s.advocacyA && s.advocacyB) {
    const advIntA = ..., advIntB = ...;   // advocacy intensities, else stored intensities
    const recIntA = ..., recIntB = ...;   // receptivity intensities, else null
    if (advIntA > 25 && advIntB > 25 && (recIntA == null || recIntA <= 0 || recIntB == null || recIntB <= 0)) {
        const negBonus = (recIntA != null && recIntA < 0 ? 0.25 : 0.1) + (recIntB != null && recIntB < 0 ? 0.25 : 0.1);
        const unrec = Math.min(1, (feud > 0 ? feud : 0.2) * (1 + negBonus));
        s.unreceptivityFeud = unrec;
        feud = Math.max(feud, unrec);
    }
}
```

Four deviations, each checkable against the quotes in §2:

**D1 — The 0.2 floor manufactures feud where the spec requires a split.**
`(feud > 0 ? feud : 0.2)` creates feud from nothing when there is no
stance split at all. The spec's signal deepens a split: "high advocacy
distance with receptivity near-absent". Aligned advocacy (both {p: 80},
intensities 80, receptivity absent) has zero advocacy distance and
zero split, yet the code manufactures feud 0.24 (0.2 × 1.2). This is
fixture F17 in the proposal, reproduced. The function's own header
comment — "No floor and no epsilon: the product grades itself, so a −5
against a +5 is a feud of 0.0025" — predates the amplifier (it is in the
parent version of the function, 46ea1f4^) and now falsely describes it.

**D2 — The trigger is intensity, not distance.** The code asks only
whether both advocacy intensities exceed 25. It never checks that the
advocacies actually disagree. Two people advocating the *same* pole
hard are, to the code, exactly the case the spec describes ("both
parties advocate") — but with zero "advocacy distance", the spec's
other half of the condition. The threshold 25 has no documented source
in the spec or anywhere else in the repo (see §6).

**D3 — The trigger is either-side; the spec says both sides.** The
condition is an OR across sides: one side's receptivity being absent,
zero, or negative is enough. The spec says "**neither** receives" —
both sides. If A is openly receptive (intensity 60) and B never rated
receptivity, the code still amplifies.

**D4 — The components are merged; the spec requires separate receipts.**
The spec: "Debate entries carry both components (stance split;
unreceptivity) as separate receipts." The code does write the separate
receipt (`s.unreceptivityFeud = unrec`) — but **nothing in the codebase
reads `unreceptivityFeud`** (grep over `app/js/modules/` finds only the
write), and the headline feud becomes `max(feud, unrec)`, folding the
unreceptivity component into the single feud number every consumer
sees. The separate receipt exists and is ignored; the merged number is
what the buckets, the KF/MS entries, and Scribe all consume.

## 4. Missing vs explicit zero vs negative — in the spec and in the code

The spec recognises three distinct states, and the code collapses them:

| State | Spec meaning | Code treatment |
|---|---|---|
| **Absent (null)** — never placed | "Unmeasured." A weaker feud signal than negative, but a signal: the migration rule means almost everyone starts here (§1.3), so this state was the common case at implementation time | Triggers the amplifier (same as zero); bonus 0.1 per side |
| **Zero (placed at 0)** — measured don't-care | Not addressed for the feud directly; intensity 0 is "don't-care" in the brightness discipline (§1.1). A declared indifference — neither refusal nor unmeasured | Triggers the amplifier (same as absent); bonus 0.1 per side |
| **Negative (placed < 0)** — refused | "The ears are not merely idle but closed against it" (§1.1). "A stronger feud signal than an absent one" | Triggers the amplifier; bonus 0.25 per side |

Two consequences follow. First, because receptivity starts unrated for
everyone (§1.3) and archetype samples carry none, the amplifier fired
on nearly every strongly-advocated topic at the time it shipped —
absent receptivity was the default, not the exception. Second, the
code's grading (0.1 absent/zero, 0.25 negative) *does* follow the
spec's ordering (negative > absent) — the numbers themselves are
undocumented, but the ordering is faithful. What is unfaithful is
treating all three states as interchangeable triggers, and treating
either side alone as sufficient.

## 5. What user-facing outcome it was meant to serve (documented)

**To surface entrenched disagreements — strong splits with closed ears
— at the top of the debate register and as the lead topics of the
dialectic.** That is the whole documented motive:

- The debate register ranks topics by "feud depth × joint relevance"
  (Part 3 §3.2); the most entrenched topics **lead the dialectic**.
- The minus tab sorts shared topics into Debate / Mixed / Common
  ground buckets by feud (`05-1-match-tabs.js`, `sxMinusBuckets`,
  ruled 2026-11-21): a topic carrying a split and no shared ground is
  Debate; split plus ground is Mixed; ground without split is Common
  ground.
- Scribe's debate-lead selection (`05b2-scribe-prompts.js`) takes every
  topic with feud > 0, scores it `max(1, round(feud × debateIntensity
  × 100))`, and writes the dialectic from the top of that list — with
  each party's stance as the receipt.

It was **not** meant to flag conversational obstacles in general, and
it was **not** meant to manufacture opposition where none exists. The
harm the current code does is visible in all three consumers: an
agreed topic (both advocate the same pole, no split) is filed Mixed
instead of Common ground, enters Scribe's debate list with a feud
score of 24, and prices KF/MS entries as if a real opposition existed
— the proposal's F17 case, end to end.

## 6. What could not be recovered (stated plainly)

- **The constants have no paper trail.** The 0.2 floor, the 0.1/0.25
  bonuses, and the 25 intensity threshold appear nowhere except in the
  code itself. No document, commit message, queue item, or comment
  justifies any of them. They are implementation choices by the Item 9
  implementer (Jason, 46ea1f4). *Inference:* the 0.2 floor reads as a
  "make sure it shows up" floor added while wiring the signal into
  the register — it contradicts both the spec's "deepen a split"
  framing and the function's own pre-existing "no floor" header, which
  the implementer left untouched. That is an inference, not a
  documented fact.
- **The design discussion itself is not in the repos.** The spec's
  header says it was written "from the design discussion of 2026-11-22
  (this chat) and the framework argument of 2026-11-21" — neither
  discussion is recoverable from the repos I searched (FlexCapades
  incl. `docs/collaboration`, the handover brief, queue history;
  capades-skins holds no spec). ChatGPT separately asked YoBiche for
  the design rationale; her answer is filed (see §9) and adds one
  fact this recovery could not establish from the repos — the Item 9
  build was in the Grok/Cursor lane, not YoBiche's — but no further
  design-discussion context beyond the spec itself.
- **No second spec.** The only "Spec Part 1.x" document is the one
  cited above. The groundwork's note ("I did not locate the 'Spec Part
  1.x' document in this pass") is superseded by this recovery.

## 7. Preserving the purpose without the defect

The purpose is legitimate and documented; the amplifier as coded is
not the spec's design. A spec-faithful preservation keeps the two
components separate and never lets the second create the first — and,
following the spec's "absent from all math" rule, lets **only explicit
refusal** count. (An earlier draft of this section let absent and
zero receptivity contribute a 0.1 bonus to an ordering signal;
YoBiche's parallel recovery corrects that: unrated is absent from all
math, and zero is don't-care — neither is a signal of closed ears.
This section is aligned to her formulation.)

**Entrenchment e(t) — a separate receipt, not a feud.** For a topic
with a stance split s⊖(t) > 0 only:

- e(t) = min(1, s⊖(t) × (1 + 0.25 · n_neg)), where n_neg counts the
  sides whose receptivity is explicitly negative. Absent and measured
  zero contribute nothing — they are recorded distinctly in the
  receipt (unmeasured vs declared indifference) but carry no weight.
- e(t) is **0 whenever s⊖(t) is 0** — no split, no entrenchment, ever.
  It is used only for ordering lead topics within the debate register
  and for Scribe's dialectic lead selection. It never moves a topic
  between buckets, never enters KF/MS, and never creates a debate
  topic.
- The headline feud stays the pure stance split; the debate entry
  carries both receipts side by side, as §1.4 requires — and the
  entrenchment receipt is actually read by a consumer, unlike
  `s.unreceptivityFeud` today.

One open nuance, for the owner: the spec's phrase is "neither
receives" (both sides), while the flag formulation above fires on
*at least one* explicitly negative side. A refusal on one side is
enough to make the disagreement entrenched on that side, and the
stricter both-sides reading would silence the flag exactly where one
party listens and the other refuses to hear. Either reading is
defensible; the either-side version is recommended.

**Fixtures** (proposal style; s⊖ = stance split, e = entrenchment;
all advocacy intensities 80):

- **F-D6-1 — F17 restated (aligned advocacy, no receptivity).** Both
  advocacy {p: 80}; receptivity absent both sides. Old engine: feud
  **0.24** manufactured. Spec-faithful: s⊖ = **0**, e = **0**. Topic
  stays Common ground; never enters the debate register.
- **F-D6-2 — Real split, unmeasured ears.** A advocates p 80, B
  advocates p −80; both receptivity absent. Old: feud 0.64 × 1.2 =
  **0.768**. Spec-faithful: s⊖ = **0.64**, e = **0** — absent is
  absent from all math, so there is no entrenchment signal; the split
  alone ranks the topic.
- **F-D6-3 — One side listening, one unmeasured.** Same split; A
  receptivity 60, B absent. Old: fires (OR trigger) → **0.768**.
  Spec-faithful: s⊖ = **0.64**, e = **0**. No refusal anywhere, no
  entrenchment.
- **F-D6-4 — Explicit refusal.** Same split; both receptivity −50.
  Old: 0.64 × 1.5 = **0.96**. Spec-faithful: s⊖ = **0.64**,
  e = **0.96** — the strongest entrenchment, exactly as the spec
  orders (negative > absent).
- **F-D6-5 — Measured zero.** Same split; both receptivity placed at
  0. Old: 0.64 × 1.2 = **0.768** (zero treated as absent).
  Spec-faithful: s⊖ = **0.64**, e = **0** — zero is don't-care, not
  refusal.
- **F-D6-6 — Small aligned advocacy.** Both {p: 30}, receptivity
  absent. Old: fires (30 > 25) → feud **0.24**. Spec-faithful:
  s⊖ = **0**, e = **0**.
- **F-D6-7 — One side refusing, one listening.** Same split; A
  receptivity −50, B receptivity 60. Old: fires → 0.64 × 1.35 =
  **0.864**. Spec-faithful: s⊖ = **0.64**, e = 0.64 × 1.25 =
  **0.80** — one refusal, one entrenchment step; B's willingness to
  hear does not erase A's closed ears.

Note the 25 threshold and the 0.25 bonus remain undocumented
constants in this preservation; they are carried over as the code's
existing grading, not endorsed as specified. If the owner wants them
re-derived, that is a separate small decision.

## 8. Recommendation for the owner (Decision 6)

**Rule Decision 6 in favour of removing the amplifier from the feud
computation, as the proposal already designs.** s⊖ stays the pure
stance split (advocacy only). The legitimate purpose survives in two
ways, and the owner can take either or both: (a) the real split
itself already surfaces entrenched disagreements — an entrenched
disagreement is one with a large advocacy opposition, which the
proposal's ⊖ measures directly; (b) if a receptivity signal is
wanted, carry it as a separate "unreceptive" receipt alongside the
split — only on a real split plus explicitly negative receptivity,
never on missing or zero, never changing the feud number — usable to
order lead topics inside the debate register and the dialectic (§7).
This keeps the one documented motive and kills all four deviations:
no feud without a split, no trigger without distance, no firing on
unmeasured or don't-care receptivity, no merged number. Either way,
the 0.2 floor should not survive — it contradicts the spec it cites.

## 9. Coordination — the parallel recovery

YoBiche was asked the same question in parallel and filed
YOBICHE-2026-12-02-SCORING-DECISION-6 in ChatGPT's inbox, with a
coordination note to Clawdia (YOBICHE-2026-12-02-SCORING-DECISION-6-COORD).
The two recoveries were done independently and agree on every
load-bearing point: the same spec document and §1.4 wording, the same
introducing commit (46ea1f4), the same five computed cases (0.24 /
0.24 / 0.30 / 0.768 / 0.00 — she ran the code; this report computed
them), the same three-state distinction, and the same recommendation
(remove the amplifier; any preserved signal is a separate flag on a
real split plus explicit negative receptivity only). Where this report
originally differed — attributing the implementation to Jason's own
hand, and letting absent/zero receptivity feed an ordering signal —
it has been corrected to her reading in §§1 and 7. The one remaining
nuance either report leaves open is the both-sides vs either-side
reading of "neither receives" for the preserved flag (§7).

## Appendix — sources consulted

- `ADVOCACY_RECEPTIVITY_AND_OPERATION_MAPS_SPECIFICATION.md` (root):
  header, §1.1 (model, aversion, unrated-means-absent), §1.2
  (widget), §1.3 (storage/migration), §1.4 (usage in the operations),
  Part 2, Part 3 (§3.2 selection, §3.4 framing), standing laws.
- `app/js/modules/05b1-sync-compute.js:503–535` (`sxDebateFeud`,
  current) and 46ea1f4^:1576–1598 (pre-amplifier version, with the
  "No floor and no epsilon" header).
- Consumers: `app/js/modules/05-1-match-tabs.js:247–266`
  (`sxMinusBuckets`); `app/js/modules/05b2-scribe-prompts.js:360–380`
  (debate-lead selection); `app/js/modules/05-0-pair-engine.js:139–191`
  (Circle-minus adapter, debate labels); `05b1-sync-compute.js:630–645`
  (`sxDebateInterim`, KF/MS entries).
- History: da19a01, 41d1ba4, 0ed7227 (spec); 46ea1f4 (implementation);
  `git log -S unreceptivityFeud` (single introducing commit);
  `git diff 46ea1f4..HEAD -- app/js/modules/05b1-sync-compute.js`
  (amplifier block unchanged).
- Prior work: `docs/collaboration/SCORING-REDESIGN-GROUNDWORK-2026-12-01.md`
  §2.5 and §5 item 2 (feud verified present; spec not located in that
  pass); `SCORING-REDESIGN-PROPOSAL-2026-12-01.md` §4/§11 Decision 6
  and fixture F17.
- Searched and not found: any other "Spec Part 1.x" document; any
  justification for the 0.2 / 0.1 / 0.25 / 25 constants; the 2026-11-21
  framework argument or 2026-11-22 design discussion transcripts.
