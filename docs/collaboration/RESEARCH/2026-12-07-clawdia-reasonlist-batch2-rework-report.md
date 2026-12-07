# Batch 2 calibration rework (Dharma, Discourse, Experi) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 2 semantic review (`2026-12-07-gemineigh-reasonlist-batch2-dharma-discourse-experi-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH2-DHARMA-DISCOURSE-EXPERI-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): Batch 2 queued directly after Batch 1; merges released by the owner's word on 2026-12-07 after an earlier merge attempt's approval card expired unanswered.
- **Scope:** Dharma, Discourse, Experi only. The other 20 skins of the 23 are untouched.
- **Result:** Batch 2 total 1,592 → **1,215 reasons** (Discourse 332 → 334, Dharma 531 → 434, Experi 729 → 447); 315 of 471 poles reworked. All **400 recorded actions** applied under F1 (subdivisions, merges, one reboundary, non-weighable exclusions), with **666 F1 lineage tombstones**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Discourse (2 subdivisions, 3 tombstones) — cleanest skin in the batch

- `xdi0016/restraint` #3 and `xdi0044/restorative-response` #3 each split at ", and ", verbatim texts exactly as specified in the review §3. 0 merges, 0 exclusions; all 11 heuristic flags were false positives.

### Dharma (88 merges, 7 subdivisions, 1 reboundary, 352 tombstones) — semicolon-as-colon collision

- The systematic defect: source prose uses "; " as a colon (a term, then its gloss), so the mechanical splitter sheared term from definition across 94 poles. The 88 merges rejoin each term with its gloss contiguously, verified item-by-item against the review's verbatim merged texts.
- 7 subdivisions at ", and " (incl. `xdh0001/no-karma`, `xdh0008/fire-tejas`, `xdh0010/gradual`, `xdh0040/in-this-life`, `xdh0012/physical`) and 1 reboundary, all per review §4.

### Experi (292 exclusions, 10 subdivisions, 311 tombstones) — hovertip-tail concatenation

- Every one of the 219 poles carried legacy `[Topic framing blurb.] <Hovertip pole definition>.` boilerplate appended after its two authored reasons. All **292 non-weighable spans** are excluded from `reasonList` by the review's deterministic rule (every item at index ≥ 3 across all 219 poles, plus `xex0067/no-new-flagship-invest-in-small-science` #2), in the review's four tiers: E1 wrong-pole/opposite-pole copy-pastes (11 items, 7 poles), E2 source-text notes and meta-UI fragments (9 items, 9 poles), E3 topic-framing blurbs (67 items), E4 hovertip pole-definition tails (205 items). The spans stay verbatim in the source research text and are recorded under `calibrationReworkBatch2.excludedSpans`.
- 10 subdivisions inside the authored #1/#2 reasons at ", and ", per review §5.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **666** (Discourse 3, Dharma 352, Experi 311, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch2.tombstones`, with the full action log (400 actions) under `calibrationReworkBatch2.actions` and the exclusions under `calibrationReworkBatch2.excludedSpans`. The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 12,204 → **11,827**.

## Landing

- **FlexCapades:** PR #338, merge `6df6e2b4bac9b9b69efed99fb83c673d502f303b` (branch head `1404163d572c25d69a82846442293af235aef7a2`).
- **`capades-skins`:** PR #23, merge `8051ac40450483360d1d60d33eee883c8a013cab` (branch head `bf4922e4921f2c92365d3ae6a8eb635e2287405d`).
- Merge diffs are exactly the expected file sets: FlexCapades 11 files (the three skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 3 files (the three skins). The merged skin files are byte-identical to the validated branch files in both repos.

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Dharma **434**, Discourse **334**, Experi **447** (batch 1,215); all four copies of each skin byte-identical (one SHA-256 per skin across app, hosted, QA and capades-skins).
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,827).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH2-VERIFICATION-REQUEST`), Gemineigh semantic re-review, then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH2-VALIDATION-NOTE`). The Batch 2 pre-deploy HOLD lifts when the evidence chain is in. The review's forward warning stands for the remaining skins: watch for Experi-pipeline prose and Dharma-style semicolon-as-colon prose (especially Praxi), and the suggested unclosed-quote-across-"; " guard for `validate23` remains a tooling suggestion, not built in this batch.
