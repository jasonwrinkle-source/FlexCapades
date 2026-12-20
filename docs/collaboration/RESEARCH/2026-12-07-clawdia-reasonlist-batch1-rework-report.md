# Batch 1 calibration rework (Bio, Chem, Dance) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 1 semantic review (`2026-12-07-gemineigh-reasonlist-batch1-bio-chem-dance-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH1-BIO-CHEM-DANCE-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner sequencing ruling (Jason, 2026-12-07): merge the 23-skins split first, apply the Batch 1 rework on main after.
- **Scope:** Bio, Chem, Dance only. The other 20 skins of the 23 are untouched. Applied directly on post-merge main in both repos.
- **Result:** Batch 1 total 1,728 → **1,744 reasons** (Bio 408 → 413, Chem 984 → 989, Dance 336 → 342); 458 poles unchanged. All **28 verbatim actions** applied: 22 subdivisions, 5 merges (1 broken-sentence over-split + 4 anaphoric wrap-ups), 1 non-weighable exclusion. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Bio (5 subdivisions, 4 poles, 12 tombstones)

- `xbi0026/generational-turnover` #1 split at ", and " (funeral/assumption-renewal vs. immortal power entrenchment).
- `xbi0029/deploy-drives` #2 and #3 each split at ", and " (reach vs. taxonomic specificity; cage-trial efficacy vs. staged-release governance).
- `xbi0035/xenophobia-in-green` #2 split at ", and " (benign base rate vs. functional replacement).
- `xbi0037/teleological-organism` #3 split at ", and " (cross-cultural convergence vs. mainstream concession trajectory).

### Chem (10 subdivisions, 4 merges, 1 exclusion, 15 poles, 53 tombstones)

- **Broken-sentence merge (blocking):** `xch0039/integrated-target-phenotypic-loop` #4+#5 rejoined — the splitter had sheared one sentence at a semicolon *inside* an em-dash parenthetical ("— right target, wrong context; wrong target, right phenotype —").
- **Anaphoric wrap-up merges (blocking):** `xch0073/high-resolution-untargeted-omics-and-imaging` #1+#2, `xch0072/correlating-idealized-and-working-states` #1+#2, `xch0015/the-creative-inventive-science` #1+#2 — each merged contiguously with "; " under Calibration Rule 2.
- **Non-weighable exclusion:** `xch0075/human-bench-craft-or-robotic-automation` #4 ("scoring the ends separately, as this switchbox does, matches how chemists actually allocate hands and robots.") — survey-UI meta-commentary (Rule 3). The span stays verbatim in the source research text, is removed from `reasonList`, and is recorded under `calibrationReworkBatch1.excludedSpans` with category `survey-ui-meta-commentary-non-weighable`. Remaining reasons renumber #1–#3 unchanged in text.
- **Subdivisions** at ", and ": `xch0007/long-form` #2, `xch0011/bench-supremacy` #2, `xch0072/ambient-liquid-and-operando-reality` #1, `xch0016/organic-chemistry` #1, `xch0020/unfettered-fundamental-inquiry` #1, `xch0023/focus-on-the-science` #1, `xch0033/teacher-scholar` #1, `xch0034/collaboration` #1, `xch0037/electrochemical-battery-dominance` #1, `xch0037/green-hydrogen-ammonia-carriers` #1 — verbatim texts exactly as specified in the review §4C.

### Dance (7 subdivisions, 1 merge, 8 poles, 20 tombstones)

- **Anaphoric wrap-up merge (blocking):** `xda0045/self` (Contra dancing) #1+#2 merged contiguously with "; " ("…prize exactly that institutional hospitality").
- **Subdivisions:** `xda0008/self` #1, `xda0035/self` #2 (at ", and that "), `xda0038/self` #2, `xda0050/self` #1, `xda0058/self` #2, `xda0074/close-chest-to-chest` #1, `xda0080/clean-minimalist-lines` #2 — verbatim texts exactly as specified in the review §5B.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **85** (Bio 12, Chem 53, Dance 20, matching the review's per-action counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch1.tombstones`, with the full action log under `calibrationReworkBatch1.actions` and the exclusion under `calibrationReworkBatch1.excludedSpans`. The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 12,188 → 12,204.

## Validator changes (tooling only)

- **`_gap_is_allowed` tightened** (Gemineigh's note from both the Aesth and Batch 1 reviews): after removing recorded excluded spans, a gap's remaining word tokens must be *exactly* nothing, "and", or "and that" — and connective glue is now accepted only in interior gaps between two reasons, never in the head gap before the first reason or the tail gap after the last. Verified with 13 targeted controls (recorded span passes; unrecorded span, doubled connective, bare "that", content gap, and head/tail glue all fail) and a full-corpus `validate23` pass with zero regressions across all 23 skins.
- **`_excluded_spans_by_pole`** now reads every `calibrationRework*` section of the record, so each batch's recorded exclusions are honoured without disturbing the Aesth section. No skin-schema change, no runtime change.
- **Em-dash parenthetical guard — flagged, not built.** A corpus scan shows the naive forms false-positive at scale: single em-dashes are pervasive as ordinary punctuation, and 552 source spans match "em-dash parenthetical containing '; '" only because the house style runs long em-dash asides across several reasons legitimately. The `xch0039` defect (a short paired-item parenthetical sheared at its internal semicolon) is not mechanically separable from that house style at acceptable risk. The instance itself is fixed by the merge above; a future guard would need a narrower, separately-validated signature. Recorded here so the decision is visible rather than silent.

## Validation

- `validate23` (all 23 skins, base = current main, both repos): **PASS**, 0 errors — including the base comparison proving nothing beyond `reasonList` changed in any skin.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 12,204).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.
- All four copies of each reworked skin byte-identical (one MD5 per skin across app, hosted, QA and capades-skins).

## Gates

No deploy. Next: Gemineigh semantic re-review of the reworked heads; YoBiche independent technical validation after. The Batch 1 HOLD lifts when both are in.
