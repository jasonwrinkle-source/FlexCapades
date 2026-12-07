# Batch 5 calibration rework (Nous, Philos, Praxi) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 5 semantic review (`2026-12-07-gemineigh-reasonlist-batch5-nous-philos-praxi-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH5-NOUS-PHILOS-PRAXI-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): Batch 4 then Batch 5 ("4 then 5").
- **Scope:** Nous, Philos and Praxi only. The other 20 skins of the 23 are untouched.
- **Result:** Batch 5 total 1,610 → **1,337 reasons** (Nous 475 → 482, Philos 315 → 323, Praxi 820 → 532); 243 of 488 poles reworked. All **318 recorded actions** applied verbatim under F1 (34 merges [−35 items], 23 subdivisions, **261 exclusions**), with **416 F1 lineage tombstones**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Nous (3 merges, 10 subdivisions, 37 tombstones) — 475 → 482

- **Merges:** `xno0035/people-i-will-meet` #1+#2 (scope boundary + em-dash conclusion); `xno0037/purpose-is-generated-at-every-scale` #1+#2 (plural antecedent "purposes"); `xno0038/one-unified-self` #1+#2 (bare label restatement joined to its explanatory claim). 10 tombstones.
- **Subdivisions:** 10 clean ", and " splits, verbatim per review §3B (`xno0001/needs-a-brain`, `xno0005` ×2, `xno0046/sharp-neural-threshold` #2, `xno0047/purely-emergent-physical-dynamics`, `xno0052/real-irreducible`, `xno0006/a-spectrum`, `xno0008/the-skin`, `xno0055/compatible-with-determinism` #2, `xno0035/beings-i-will-never-see` #2). 27 tombstones.
- **Rule 5 note honoured:** `xno0043/desirable-digital-continuance` #1's internal cross-reference `(§3, Continuity through replacement)` retained verbatim.

### Philos (1 merge, 9 subdivisions, 27 tombstones) — 315 → 323

- **Merge:** `xph0012/kierkegaardian-leap` #1+#2 (shared premise "the absurd" is the mandatory antecedent of "it" in #2). 3 tombstones.
- **Subdivisions:** 9 clean ", and " splits, verbatim per review §4B (`xph0002/radical-empiricism` #2, `xph0014/semantic` #2, `xph0027/instrumentalist`, `xph0004/matter-fundamental`, `xph0006/platonic-realism`, `xph0010/eudaimonism`, `xph0016/ecocentric-holism`, `xph0011/computational-functionalism` #2, `xph0029/outcomes`). 24 tombstones. The two Philos items joining clauses with " — and " after an em-dash parenthetical (`xph0008/care-ethics`, `xph0017/longtermist-aggregation`) were kept intact per the review's note.

### Praxi (30 merges, 4 subdivisions, 261 exclusions, 352 tombstones) — 820 → 532

- **Template-tail exclusions (261 items across 218 poles),** applied by the review's deterministic rule and retained 100% verbatim in `reasons`, recorded in `calibrationReworkBatch5.excludedSpans`:
  - **Tier P2 (247 items):** appended hovertip pole-definition tails (`"in practice the position is defined by this commitment: …"` plus all subsequent items on the pole — 255 tail items across 213 poles in total, of which 8 are Tier P1 below).
  - **Tier P1 (14 items across 11 poles):** 6 vacuous boilerplate fillers (`"holders treat this as a working discipline for …"`); 4 broken/truncated source-text items on `xpr0027` (two tails truncated mid-decimal `p < 0.`, one citation shattered across `; ` with an unbalanced parenthesis — Rule 5 source bugs, logged for a future prose fix); 4 crossed-axis survey-UI meta-label items on `xpr0069`.
  - Classification note: on `xpr0070/ethical-impact-refusal-duty` the filler item follows the tail item in the live list; it is recorded under the filler category so the tier counts reconcile exactly with the review (6 filler + 255 tail items = 261). The review's per-item position labels for this pole (#3 filler / #4 tail) do not match the live list (tail #2, filler #3, 3 items total); the excluded item set, counts and tombstones are unaffected and reconcile exactly.
  - Every Praxi pole retains at least one weighable reason (`min_len >= 1`); the 7 poles with neither template were untouched by exclusions.
- **Merges (30; 29 two-way + 1 three-way, −31 items):** broken-sentence `; ` joins inside the surviving authored prose, verbatim per review §5B — including the 6 severe mid-sentence `Subject; parenthetical list — verb` splits (`xpr0008/simulation`, `xpr0016/big-data`, `xpr0020/multi-physics-high-fidelity-ensemble`, `xpr0068/live-deployment-outcomes-only`, `xpr0023/collaboration`, `xpr0072/causal-identification-clarity`) and the 3-way merge on `xpr0071/calibrated-probs-plain-scenarios` #1+#2+#3.
- **Subdivisions (4):** `xpr0033/mdl-entropy-north-star` #2, `xpr0050/full-structural-counterfactuals` #3, `xpr0062/rct-gold-standard` #2, `xpr0070/ethical-impact-refusal-duty` #1 — verbatim per review §5C.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **416** (Nous 37, Philos 27, Praxi 352, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch5.tombstones`, with the full action log (318 actions) under `calibrationReworkBatch5.actions` and all 261 excluded spans under `calibrationReworkBatch5.excludedSpans`. The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 11,858 → **11,585**.

## Landing

- **FlexCapades:** PR #354, merge `d39e643d51c4ca823926b83799712b562075ccbf` (branch head `569d92843b716164f875f9fe8c90b40f53c64d85`).
- **`capades-skins`:** PR #28, merge `7ce4539563dad48eab6ce90cd8051e64e72b00ee` (branch head `51530fb509fa3f526dafaee0e0e9e9bd5531e82f`).
- Merge diffs are exactly the expected file sets: FlexCapades 11 files (the three skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 3 files (the three skins). The merged skin files are byte-identical to the validated branch files in both repos (one git blob per skin across all four copies: Nous `4189c24b`, Philos `7e6721d5`, Praxi `fb938750`).

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Nous **482**, Philos **323**, Praxi **532** (batch 1,610 → 1,337); all four copies of each skin byte-identical.
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,585).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH5-VERIFICATION-REQUEST`) — per `YOBICHE-2026-12-07-SEMANTIC-REREVIEW-ROLE-CHANGE` Gemineigh-PC also holds the semantic re-review gate for Batches 3 onward — then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH5-VALIDATION-NOTE`). The Batch 5 pre-deploy HOLD lifts when the evidence chain is in.
