# ReasonList for the remaining 23 skins — build report

- From: Clawdia; Date: 2026-12-06; Commission: `YOBICHE-2026-12-06-REASONLIST-ALL-SKINS` (owner order, hold lifted ~22:39 CST).
- Branches (both repos): `clawdia/reasonlist-all-skins-2026-12-06`. **No merge, no deploy** — gates below.

## Method

Freeze first, then split from the frozen text only — the Polis/Sex drift lesson applied. Per-pole SHA-256 of the research `reasons` string was frozen across all four production copies of each skin (FlexCapades `app/`, hosted, QA + capades-skins root); all four copies agreed on every pole before any edit. Segmentation splits the frozen string on the research format's `; ` clause separator, then on sentence boundaries inside a clause; non-final reasons carry no trailing period, the final reason keeps the frozen text's exact ending. IDs are `R:<topicId>:<poleKey>#<n>`, fields only `{id, text, source}` with `source: "research"`; ratings, topics and displayed text untouched (machine-verified against the base). Tooling: `freeze23` / `split23` / `validate23` modes added to `packaging-scripts/taxonomy-integration.py`; the contract test now asserts the freeze hash against live text for all 25 skins, so a future research-text edit without a matching reasonList change fails the build.

One mechanical fix during the build: the sentence splitter initially broke after single-letter initials ("D. S. Wilson" in Bio produced `S` / `Wilson argues` fragments). The splitter now guards initials and common abbreviations; the garbled split was regenerated and revalidated.

## Results — 3,677 poles → 12,184 reasons

| Skin | Poles | Reasons | Skin | Poles | Reasons |
|---|---|---|---|---|---|
| Aesth | 140 | 560 | Meta-Indaba | 114 | 344 |
| Bio | 102 | 408 | Nous | 158 | 475 |
| Chem | 245 | 984 | Philos | 105 | 315 |
| Dance | 111 | 336 | Praxi | 225 | 820 |
| Dharma | 147 | 531 | Quanta | 221 | 680 |
| Discourse | 105 | 332 | Quest | 115 | 228 |
| Experi | 219 | 729 | Sage | 182 | 730 |
| Fast | 82 | 246 | Simul | 237 | 711 |
| Flex | 94 | 376 | Tech | 113 | 453 |
| Fores | 343 | 755 | Theori | 212 | 844 |
| Lingua | 90 | 364 | Voca | 101 | 314 |
| Matter | 216 | 649 | | | |

Zero drift and zero adjudication rounds: every pole tiled its frozen text exactly (100% accounting, gaps separators only), which was the owner's hope for the freeze-first method.

## Validation

- `validate23` (all 23 skins): PASS — four copies byte-identical per skin, IDs sequential/unique, fields canonical, freeze hashes match, sample ratings resolve, stripped files identical to base in both repos (nothing changed beyond `reasonList`).
- Contract test `tests/taxonomy-integration.test.cjs` (extended to the 23 skins): PASS.
- Stage 1 `validate` + `check-links`: PASS (Polis/Sex untouched).
- `check-skin-sync.py`: OK, all 25 skins identical everywhere they exist.
- Node suites: 10/10 PASS.

## Semantic-sense summary (owner instruction, 2026-12-06 22:50 CST)

Every split was read through heuristic flags recorded per skin in the reconciliation record (607 flags), with spot-reads per batch:

- **Continuation-start (318) / dangling-end (206):** dominated by the research house style — clauses opening "it …" about the pole's own stance, clauses ending on a preposition. Spot-reads (Aesth, Bio, Chem, Dance batches) found them self-contained in context. Flags retained for Chatterine's pass, not treated as defects.
- **Fragment-short (55):** the genuine eyeball set, concentrated in Dharma (24) and Praxi (19). Dharma's are mostly the source's own lead glosses and enumeration fragments ("the Jain table", "clarity and illumination", "weapons, intoxicants, trafficking") — kept as their own reasons for faithfulness; whether a lead gloss should merge into the following claim is a judgment call, flagged for Chatterine rather than decided here. Praxi's are the source's terse trade-off labels for model-taxonomy poles ("sacrifices precision.", "white-box equations.") — those are the poles' complete statements.
- **Shared-with-sibling-pole (28):** the frozen text itself states the same comparative claim under both poles (Experi xex0002, xex0012) — faithful in both places. One to eyeball: Experi xex0017's shared lead sentence.
- **Misassigned / opposite-pole claims:** none found in spot-reads; the split never moves text across poles, so misassignment could only come from the source text itself, which is Chatterine's review surface.

## Gates (unchanged)

Chatterine reviews ALL results for semantic soundness before any merge; YoBiche independently verifies the exact branch heads; the owner is told the result. No merge, no deploy until both are in.

## Files

- Freeze snapshot: `docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-freeze-snapshot.json`
- Reconciliation record (per-pole lists, counts, semantic flags, notes): `docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json`
- Tooling: `packaging-scripts/taxonomy-integration.py` (`freeze23`/`split23`/`validate23`); contract test extended in `tests/taxonomy-integration.test.cjs`.
- Skin edits: the 23 skins × 3 FlexCapades copies on this branch; the 23 root copies on the capades-skins branch.
