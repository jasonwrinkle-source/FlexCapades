# Batch 4 calibration rework (Lingua, Matter, Meta-Indaba) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 4 semantic review (`2026-12-07-gemineigh-reasonlist-batch4-lingua-matter-metaindaba-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH4-LINGUA-MATTER-METAINDABA-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): Batch 4 then Batch 5 ("4 then 5").
- **Scope:** Lingua, Matter and Meta-Indaba only. The other 20 skins of the 23 are untouched.
- **Result:** Batch 4 total 1,357 → **1,382 reasons** (Lingua 364 → 366, Matter 649 → 668, Meta-Indaba 344 → 348); 39 of 420 poles reworked. All **40 recorded actions** applied verbatim under F1 (7 merges [−8 items], 33 subdivisions, **0 exclusions**), with **120 F1 lineage tombstones**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Lingua (3 merges, 6 subdivisions, 30 tombstones) — 364 → 366

- **Merges:** `xli0030/a-soft-slope` #1+#2 (the broken-parenthesis citation `(Vanhove; van der Slik and colleagues, 2022)` rejoined); `xli0028/a-good-story` #1+#2+#3 (3-way verbless etymology list before its em-dash conclusion); `xli0037/speech-primary` #1+#2 (premise-contrast pair before its em-dash conclusion). 15 tombstones across the three poles.
- **Subdivisions:** `xli0035/in-the-text` #1, `xli0021/ruining-writing` #2, `xli0037/speech-primary` #4 (same pole as the merge; pole stays 5 → 5 with 4 tombstones total, #5 unchanged), `xli0032/good-enough` #3, `xli0033/continuity` #2, `xli0034/a-different-kind` #2 — each split at ", and ", verbatim per review §3B. 15 tombstones.

### Matter (2 merges, 21 subdivisions, 67 tombstones) — 649 → 668

- **Merges:** `xma0037/earth-abundant-recyclable-mandate` #3+#4 (paired antithesis, antecedent-locked "them"); `xma0039/chip-scale-nonlinear-photonics` #1+#2 (Nobel background setup for "the same physics"). 5 tombstones.
- **Subdivisions:** 21 clean ", and " splits of dual-claim #1/#2 reasons, verbatim per review §4B (`xma0002` ×2, `xma0071`, `xma0032`, `xma0035`, `xma0041` ×2, `xma0009` ×2, `xma0044`, `xma0051`, `xma0013` ×2, `xma0014`, `xma0072`, `xma0057` ×2, `xma0061`, `xma0066`, `xma0024`, `xma0025`). 62 tombstones.
- **Rule 5 note honoured:** the 9 poles carrying internal research-memo cross-references (`§3.1`, `§3.3`, `§3.4`, listed in review §4C) are retained verbatim; flagged for a future prose-polish pass, not edited here.

### Meta-Indaba (2 merges, 6 subdivisions, 23 tombstones) — 344 → 348

- **Merges:** `xmi0017/avoid-affective-expectations` #1+#2 (VP-ellipsis: "affection cannot" elides "be asked of everyone"); `xmi0024/voluntary-accommodation` #2+#3 (paired antithesis with dangling "it"). 7 tombstones.
- **Subdivisions:** `xmi0010/independent-assessment` #1, `xmi0031/invitation-and-repair` #1, `xmi0038/founder-accountability` #2, `xmi0040/explicit-commitments` #1, `xmi0056/make-it-our-own` #2, `xmi0055/it-has-drifted` #1 — verbatim per review §5B. 16 tombstones.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **120** (Lingua 30, Matter 67, Meta-Indaba 23, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch4.tombstones`, with the full action log (40 actions) under `calibrationReworkBatch4.actions` and an empty `calibrationReworkBatch4.excludedSpans` (no exclusions in this batch). The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 11,833 → **11,858**.

## Landing

- **FlexCapades:** PR #351, merge `569cc1ae027cfec5844aca657ac07538173b8768` (branch head `26f1b39cf015bea5c891b1ea95d583196cc1e2a3`).
- **`capades-skins`:** PR #27, merge `c5b2a57b874c75302a8744a12559775dddb340af` (branch head `0ba2ee5a5d07ffd1e5b234d50e17e0b4e40c2bc1`).
- Merge diffs are exactly the expected file sets: FlexCapades 11 files (the three skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 3 files (the three skins). The merged skin files are byte-identical to the validated branch files in both repos (one git blob per skin across all four copies: Lingua `ae5918e0`, Matter `1ba43cf6`, Meta-Indaba `268e5d27`).
- **D011 note:** main moved during the build (the Fores defect-fix landing touched the reconciliation record). The Batch 4 record changes were rebuilt onto the fresh main copy before pushing — parsed-JSON comparison confirms the landed record differs from pre-batch main only in Batch 4 scope (39 pole entries, 3 skin counts, the new `calibrationReworkBatch4` section); the concurrent `foresKeyRename` section is intact.

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Lingua **366**, Matter **668**, Meta-Indaba **348** (batch 1,357 → 1,382); all four copies of each skin byte-identical.
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,858).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH4-VERIFICATION-REQUEST`), Gemineigh semantic re-review, then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH4-VALIDATION-NOTE`). The Batch 4 pre-deploy HOLD lifts when the evidence chain is in.
