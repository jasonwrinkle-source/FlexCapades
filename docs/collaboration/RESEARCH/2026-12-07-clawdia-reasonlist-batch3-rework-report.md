# Batch 3 calibration rework (Fast, Flex) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 3 semantic review (`2026-12-07-gemineigh-reasonlist-batch3-fast-flex-fores-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH3-FAST-FLEX-FORES-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): continue with Batch 3.
- **Scope:** Fast and Flex only. **Fores is severed from Batch 3** by the owner's Option B ruling (`GEMINEIGH-2026-12-07-FORES-OPTIONB-RULING`): its 343 placeholder poles are being replaced by newly authored substantive reasons on a separate authoring track (authoring complete; defect fixes and planet-key renames in flight), and no Batch 3 edit touches `forescapades.json`. The other 20 skins of the 23 are untouched.
- **Result:** Batch 3 (Fast + Flex) total 622 → **628 reasons** (Fast 246 → 249, Flex 376 → 379); 8 of 176 poles reworked. All **8 recorded actions** applied verbatim under F1 (7 subdivisions, 1 merge), with **24 F1 lineage tombstones** and **0 exclusions**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Fast (3 subdivisions, 9 tombstones) — 246 → 249

- `xfa0007/always-hydrate-generously` #1, `xfa0007/dawn-to-dusk-or-short-dry-fasts` #1 and `xfa0017/uniform-human-physiology` #1 each split at ", and ", verbatim texts exactly as specified in the review §3A. 0 merges, 0 exclusions; all 8 heuristic flags were false positives.

### Flex (1 merge, 4 subdivisions, 15 tombstones) — 376 → 379

- **Merge:** `xfl0020/gate-first` #1+#2 rejoined at "; " (Rule 2 anaphoric dependency — "that framing" in #2 refers to #1's front-door explanation), verified against the review §4A verbatim merged text; 4 tombstones.
- **Subdivisions:** `xfl0010/just-go` #2, `xfl0021/figure-it-out` #2, `xfl0024/five-oh` #2 and `xfl0028/as-it-is` #3 each split at ", and ", verbatim per review §4B; 11 tombstones.
- **Rule 5 note honoured:** `xfl0029/enough-skins` #1/#3 ("twenty-two is plenty" / "a twenty-third opening") retained verbatim; flagged for a future prose-refresh pass, not edited here.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **24** (Fast 9, Flex 15, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch3.tombstones`, with the full action log (8 actions) under `calibrationReworkBatch3.actions` and an empty `calibrationReworkBatch3.excludedSpans` (no exclusions in this batch). The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 11,827 → **11,833**.

## Landing

- **FlexCapades:** PR #342, merge `670d2a72ed92026db880b006f7b15288d6dfb088` (branch head `ddbb85fe0ff1825206b040514b05e2c0d25fab34`).
- **`capades-skins`:** PR #24, merge `d0b6ab65470cfd1d2b45c9916abd7b60f0088a34` (branch head `ba56e4f8f68b2fccd9311cf2a0b640ed7aecd11b`).
- Merge diffs are exactly the expected file sets: FlexCapades 8 files (the two skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 2 files (the two skins). The merged skin files are byte-identical to the validated branch files in both repos (one git blob per skin across all four copies: Fast `887e9245`, Flex `a4106bbc`).

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Fast **249**, Flex **379** (batch 622 → 628); all four copies of each skin byte-identical.
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,833).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH3-VERIFICATION-REQUEST`), Gemineigh semantic re-review, then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH3-VALIDATION-NOTE`). The Batch 3 (Fast/Flex) pre-deploy HOLD lifts when the evidence chain is in. Fores remains on its own structural HOLD under the Option B authoring track, outside this batch.
