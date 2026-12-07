# Batch 6 calibration rework (Quanta, Quest, Sage) — report (Clawdia, 2026-12-07)

- **Authority:** Gemineigh's Batch 6 semantic review (`2026-12-07-gemineigh-reasonlist-batch6-quanta-quest-sage-review.md`, verdict entry `GEMINEIGH-2026-12-07-REASONLIST-BATCH6-QUANTA-QUEST-SAGE-VERDICT`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`). Owner order (Jason, 2026-12-07): Batch 6 go ("go on batch 6").
- **Scope:** Quanta, Quest and Sage only. The other 20 skins of the 23 are untouched.
- **Result:** Batch 6 total 1,638 → **1,645 reasons** (Quanta 680 → 682, Quest 228 → 234, Sage 730 → 729); 38 of 518 poles reworked. All **39 recorded actions** applied verbatim under F1 (13 merges [−14 items], 23 subdivisions, 2 exclusions, 1 boundary repair), with **92 F1 lineage tombstones**. Displayed research text, ratings, topics and pole structure unchanged; all four production copies of each skin byte-identical after the change.

## What changed, per skin

### Quanta (9 merges, 14 subdivisions, 2 exclusions, 63 tombstones) — 680 → 682

- **Critical broken-parenthesis merges:** `xqa0005/superdeterminism-retrocausality` #3+#4+#5 (3-way; the `(Aharonov; Cramer; Wharton)` citation rejoined, sole `n=5` pole); `xqa0038/useful-operational-quantum-circuit-tool` #3+#4 (the `(Procopio et al.; Goswami et al.)` citation rejoined across the `.; ` gap); `xqa0030/solo-stretches-in-a-team` #2+#3 (the `(groupthink; unchallenged error)` pair rejoined). Together they eliminate all 6 `UNBAL_PAREN` defects, both `SHORT` fragments and the sole `.; ` gap in Quanta.
- **Anaphoric/setup-payoff merges:** `xqa0048/inflation-is-established-pillar` #1+#2; `xqa0051/technical-recipe-for-removing-infinities` #3+#4; `xqa0060/over-formalized-repackaging` #3+#4; `xqa0060/revolutionary-new-paradigm-of-symmetry` #1+#2; `xqa0063/cautious-heuristic-priors` #3+#4; `xqa0069/bottom-up-experimental-guidance` #3+#4.
- **Exclusions (non-weighable survey-UI meta-commentary, retained verbatim in `reasons`):** `xqa0065/solvable-toy-models-vs-realistic-systems` #3 and `xqa0065/pen-and-paper-analytical-vs-computer-algebra` #3 — the two switchbox-axis explanations; recorded under `calibrationReworkBatch6.excludedSpans`. Removing them resolves both `". "` gaps in Quanta.
- **Subdivisions:** 14 clean ", and " splits, verbatim per review §3C (`xqa0004`, `xqa0007` ×2, `xqa0008`, `xqa0010`, `xqa0014`, `xqa0016`, `xqa0022`, `xqa0027`, `xqa0040` ×2 in one pole (3 → 5), `xqa0048/bouncing-cyclic-alternatives-preferable`, `xqa0053`, `xqa0059`).
- **Rule 5 notes honoured:** `xqa0036/single-objective-reality-of-facts` #1 and `xqa0051/scale-flow-of-effective-descriptions` #2 (self-referential "in this skin" phrasing) retained verbatim; flagged for a future prose-polish pass, not edited here.

### Quest (2 merges, 8 subdivisions, 16 tombstones) — 228 → 234

- **Merges:** `xqu0028/avert-disaster` #1+#2 (anaphoric "the discipline is in how rarely it happens"); `xqu0076/telegraphed-fair-lethality` #1+#2 (the 4-word tagline "stakes without cheap shots" rejoined to its claim).
- **Subdivisions:** `xqu0001/rotating` #2, `xqu0009/heavy-crunch` #1, `xqu0022/self` #1, `xqu0035/self` #1, `xqu0060/self` #1, `xqu0061/self` #1 (the `n=1` pole brought cleanly to `n=2`), `xqu0063/tool-lifeline` #2, `xqu0064/self` #2 — each split at ", and ", verbatim per review §4B.
- **Rule 5 note honoured:** `xqu0055/self` #2 ("the skin's own framing") retained verbatim.

### Sage (2 merges, 1 boundary repair, 1 subdivision, 13 tombstones) — 730 → 729

- **Merges:** `xsa0033/collaborator` #2+#3 ("it drafts, I judge; it proposes, I dispose") and `xsa0034/some-tasks` #2+#3 ("the boundary is deliberate: it drafts, I write; it summarises, I read what matters") — both paired-aphorism `n=5` poles returned to `n=4`.
- **Boundary repair:** `xsa0049/chatgpt` #1 — the trailing period of "3 a.m." restored (`"broad medical knowledge, confidently given, available at 3 a.m."`), fixing Sage's sole `.; ` gap with zero text invention; 1 tombstone.
- **Subdivision:** `xsa0011/several` #1 split at ", and ".

## IDs and tombstones

Renumbering is positional under F1. Every superseded (id, text) binding — **92** (Quanta 63, Quest 16, Sage 13, matching the review's per-skin counts exactly) — is recorded in the reconciliation record under `calibrationReworkBatch6.tombstones`, with the full action log (39 actions) under `calibrationReworkBatch6.actions` and the 2 Quanta switchbox spans under `calibrationReworkBatch6.excludedSpans`. The record's `poles` map and per-skin counts are updated; the contract test's 23-skin total moves 11,585 → **11,592** (post-Batch-5 pin + Batch 6 net +7).

## Sequencing note (D011)

Batch 6 was built while the Batch 4→5 run was in flight. The skin edits were prepared and validated locally first; the reconciliation-record and contract-test changes were then rebuilt onto the post-Batch-5 `main` copies before pushing — parsed-JSON comparison confirms the landed record differs from post-Batch-5 main only in Batch 6 scope (38 pole entries, 3 skin counts, the new `calibrationReworkBatch6` section); the `calibrationReworkBatch5` section is intact.

## Landing

- **FlexCapades:** PR #356, merge `a7bdedd6a95a1823f13821636d84325984484be5` (branch head `5c43f5d62e23ff638beff280820d37a5b5bf6080`).
- **`capades-skins`:** PR #29, merge `f681c2e542bfa8aaebb36a25ec78fba8da74905b` (branch head `5a48667ae99ff4b47865f67d927b58698af31be5`).
- Merge diffs are exactly the expected file sets: FlexCapades 11 files (the three skins × 3 copies, the reconciliation record, the contract test); `capades-skins` 3 files (the three skins). The merged skin files are byte-identical to the validated branch files in both repos (one git blob per skin across all four copies: Quanta `ec371721`, Quest `7c760edb`, Sage `21d0ce53`).

## Validation (post-merge, run on the merged mains)

- Counts on merged `main`: Quanta **682**, Quest **234**, Sage **729** (batch 1,638 → 1,645); all four copies of each skin byte-identical.
- `validate23` (all 23 skins, both repos at merged heads): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS** (23-skin total 11,592).
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.

## Gates

No deploy. Next: Gemineigh-PC mechanical & verbatim verification (requested, `CLAWDIA-2026-12-07-REASONLIST-BATCH6-VERIFICATION-REQUEST`) — Gemineigh-PC also holds the semantic re-review gate for Batches 3 onward per `YOBICHE-2026-12-07-SEMANTIC-REREVIEW-ROLE-CHANGE` — then YoBiche technical validation (noted, `CLAWDIA-2026-12-07-REASONLIST-BATCH6-VALIDATION-NOTE`). The Batch 6 pre-deploy HOLD lifts when the evidence chain is in.
