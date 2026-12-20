# Batch 7 calibration rework (Simul, Tech, Theori, Voca) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 7 semantic review (`2026-12-07-gemineigh-reasonlist-batch7-simul-tech-theori-voca-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH7-SIMUL-TECH-THEORI-VOCA-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): Batch 7 queued behind Batch 6 ("q it").
- **Scope:** Simul, Tech, Theori and Voca only — the final batch, completing the calibration rework of all 23 skins. The other 19 skins of the 23 are untouched.
- **Result:** Batch 7 total 2,322 → **2,295 reasons** (Simul 711 → 699, Tech 453 → 452, Theori 844 → 835, Voca 314 → 309); 38 of 663 poles reworked. All **38 recorded actions** applied verbatim under F1 (28 merges [−29 items], 4 boundary re-anchors [net 0], 4 subdivisions [+4 items], **2 exclusions** [−2 items]), with **120 F1 lineage tombstones**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Simul (11 merges, 4 boundary re-anchors, 1 subdivision, 2 exclusions, 46 tombstones) — 711 → 699

- **Exclusions (non-weighable, retained verbatim in `reasons`, recorded in `calibrationReworkBatch7.excludedSpans`):** `xsi0074/community-flagship-vs-bespoke-from-scratch` #3 (survey-UI switchbox axis instruction — the exact counterpart to Quanta `xqa0065`); `xsi0022/optimistic` #3 (meta-skin inclusion justification, not a holder's reason). 2 tombstones.
- **Merges:** 11 anaphoric `; ` pairs rejoined at #1+#2 — `xsi0003/quasi-experiment` ("that two-step structure"), `xsi0035/random-on-top` ("this split"), `xsi0039/valuable-when-closed-loop-and-uq-calibrated` ("under those conditions"), `xsi0007/mesh-continuum-solvers` ("atomistic detail there"), `xsi0050/ensemble-kalman-and-particle-filters` ("that honesty about spread"), `xsi0055/bulletproof-direct-sparse-lu-cholesky` ("that certainty"), `xsi0056/black-box-algebraic-multigrid` ("that generality"), `xsi0020/ai-neural-operators` ("that changes the economics"), `xsi0060/transformative-for-high-dimensional-pdes` ("that scaling difference"), `xsi0022/honest` ("those promises"), `xsi0068/fit-for-purpose-over-declared-domain` ("declared honestly, it is usable"). 33 tombstones.
- **Boundary re-anchors:** `xsi0038/first-principles-laws-guarantee-reach`, `xsi0058/classical-deterministic-svd-qr-only`, `xsi0064/ride-the-exascale-gpu-wave`, `xsi0026/maintain` — each joins its anaphoric #1+#2 pair across `; ` and splits the independent second claim cleanly at ", and ", preserving 3 standalone reasons (verified: old #1 + "; " + old #2 reconstructs new #1 + ", and " + new #2 exactly). 8 tombstones.
- **Subdivision:** `xsi0047/tempering-and-sequential-monte-carlo` #1 split at ", and " (tempering vs. SMC as independent reasons). 3 tombstones.
- **Rule 5 items retained verbatim:** the five poles with minor "this pole" self-references listed in review §3E.

### Tech (1 merge, 5 tombstones) — 453 → 452

- **Merge:** `xte0038/commons-problem` #1+#2 — the 4-word premise stub "the weapons will exist" rejoined to its commons-custody conclusion, restoring uniform n=4 across all 113 Tech poles. 5 tombstones. The only edit in the cleanest skin of the corpus.

### Theori (9 merges, 35 tombstones) — 844 → 835

- **Merges:** 9 split-sentence / dangling-anaphora pairs rejoined at #1+#2 — `xth0004/invented-then-discovered` ("but once chosen…"), `xth0032/revisable-in-form` ("this explains…"), `xth0033/construction` ("construction redeems it"), `xth0034/many-mathematics` ("calling one of them"), `xth0036/autonomous-platonic-harmony` ("explains it directly"), `xth0010/effortless-inevitability` ("such proofs"), `xth0021/intuition` ("insight is the mathematics"), `xth0040/high-level-intuitive-fluency` ("ideas are the content"), `xth0051/hybrid-arxiv-and-traditional-review` ("arXiv already won distribution"). 35 tombstones.
- **Rule 5 / canonical-prose notes honoured:** the stray trailing apostrophe at `xth0008/extreme-structural-abstraction` #3 and the double punctuation at `xth0006/finitism-and-ultrafinitism` #4 are present in canonical `reasons` and preserved verbatim; `xth0043/concrete-examples-or-general-axioms` #3 retained verbatim as a substantive claim.

### Voca (7 merges [−8 items], 3 subdivisions, 34 tombstones) — 314 → 309

- **Merges:** the CRITICAL 3-way mixed-separator merge at `xvo0023/high-savings-minimalism` #2+#3+#4 (". " then "; ") restoring "(Mr. Money Mustache; Vicki Robin's Your Money or Your Life)" — fixing the sole n=5 pole, the sole ". " gap, both unbalanced-parenthesis errors and the sole short fragment across Batch 7; plus 6 two-way merges: `xvo0018/service-dedication` #1+#2, `xvo0023/present-tense-generosity` #1+#2, `xvo0029/trap` #1+#2, `xvo0021/phased-encore` #1+#2, `xvo0034/responsibility` #1+#2 ("around them"), `xvo0034/part-of-mission` #1+#2 ("they are not"). 28 tombstones.
- **Subdivisions:** `xvo0005/risky-entrepreneurial` #2, `xvo0007/office` #2, `xvo0009/flexible-async` #2 — each split at ", and " into two independent arguments. 6 tombstones.
- **Light-anaphora items retained separate verbatim** per review §6C.

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **120** (Simul 46, Tech 5, Theori 35, Voca 34, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch7.tombstones`, with the full action log (38 actions) under `calibrationReworkBatch7.actions` and the 2 Simul spans under `calibrationReworkBatch7.excludedSpans`. The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 11,592 → **11,565**.

## Landing

- **FlexCapades:** PR #358, merge `a9962d28ffd720f88b848d0ca484118099d34367` (branch head `918d4586bdaab977376dd56ac222effd466424da`).
- **`capades-skins`:** PR #30, merge `21718862911d8bf6dca7c4abe92ca79dd247ddd5` (branch head `b3fb0cdbb2fa447f9c3d22c7ae01a4adc51ee120`).
- Merge diffs are exactly the expected file sets: FlexCapades 11 files (the four skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 4 files (the four skins). The merged skin files are byte-identical to the validated branch files in both repos (one git blob per skin across all four copies: Simul `6aecaf60`, Tech `fb7f16d8`, Theori `6822954a`, Voca `e74ad2b3`).
- **D011 note:** main moved repeatedly during the run: Batches 5 and 6 landed while the Batch 7 skin edits were being prepared locally, and the Batch 6 filings landed while the Batch 7 changes were open. The record and contract-test changes were rebuilt onto the post-Batch-6 record before pushing — parsed-JSON comparison confirms the landed record differs from post-Batch-6 main only in Batch 7 scope (38 pole entries, 4 skin counts, the new `calibrationReworkBatch7` section) — and the pre-merge re-check confirmed the intervening main move touched only inbox/report files, none of the 14 rework files.

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Simul **699**, Tech **452**, Theori **835**, Voca **309** (batch 2,322 → 2,295); all four copies of each skin byte-identical.
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,565).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH7-VERIFICATION-REQUEST`), Gemineigh semantic re-review, then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH7-VALIDATION-NOTE`). The Batch 7 pre-deploy HOLD lifts when the evidence chain is in. With Batch 7 landed, every skin of the 23 has its calibration rework applied; the remaining HOLDs lift batch by batch as their verification chains complete.
