# Nous architecture batch — automated recommendations implemented

Date: 2026-12-16 (America/Chicago)
Owner: YoBiche
Branch: `yobiche/nous-batch-repairs-2026-12-16` (retained until merge/package closeout; expiry 2026-12-23)

## Jason's ruling

Nous is a **general philosophy-of-mind map**. It was already Levin-scoped; Levin's work now supplies forcing examples, not the boundary. Jason asked for more automation and recommendations where feasible, not topic-by-topic rulings. The eight pilot decisions were therefore resolved from standing model law and implemented as one batch.

## Automated decisions

1. **Scope:** general philosophy of mind; metaphysics fork is a real gap and is added; aging was dropped after independent review (false damage/programmed spectrum, weakest philosophy-of-mind fit).
2. **Whose light cone:** both, separated — a being's capacity (`xno0002`, descriptive, anchored space/time) and your own concern (`xno0035`, normative conviction, anchored space/time).
3. **Descriptive vs normative:** separate topics. LLM cognition vs machine-sentience precaution, upload identity vs upload choice, and moral-circle forecast vs ought are split or reworded.
4. **Threshold/gradient:** `xno0046` is re-scoped to the distinct question whether the cognitive light cone is a good measure of a self; it no longer duplicates the selfhood spectrum.
5. **First-person report:** scored as conviction ("how far should your concern reach?"), not as a behaviour report.
6. **Holes:** four of five filled — moral-criteria profile, collectives above the human, consent to reprogramming, metaphysics fork. Aging dropped after independent review. Retirements fund part of the growth.
7. **Ambiguous old ratings:** archive exact old rating + provenance in `droppedKeys`, topic returns unrated. Never average, never silently reinterpret. Undo is restore the pre-batch skin/profile export; archived values remain in the profile.
8. **Empirical Levin claims:** rate interpretation of the evidence, not whether the reported result occurred (`xno0016`–`xno0020` hovertips); ratings preserved.

## Result

- Topics: **60 → 63**
- Poles: **168 → 172**
- Reasons: **342 → 347**
- Retired as duplicates: Target Morphology (`xno0048`, covered by body-remembers-shape), Ethics of Synthetic Morphology (`xno0051`, covered by creating/release topics), Qualia real-or-illusion (`xno0052`, decomposed into appearance/reduction/causal-power topics). Retired IDs are tombstoned, never reused.
- Split children: Precaution for possible machine sentience (`xno0061`), Would you choose to upload? (`xno0062`).
- Additions: What is mind, fundamentally? (`xno0063`, star-radar incl. idealism pole), What makes a being count morally? (`xno0064`, star-radar), Can a collective be a self? (`xno0065`), Consent to being reprogrammed (`xno0066`).
- Repairs: capacity/concern anchors; independent intelligence spaces and self boundaries; niche removed as false midpoint; moral circle as ought; LLM cognition only; plant experience only; upload identity only; meditation, psychedelics, and Platonic patterns as independent claims; light-cone measure validity; hybrid-mind ought; cognition/feeling without epiphenomenal far end; combination split into micro-experience and combination-possible; free will split into real and indeterminacy-required.
- Samples: all 8 samples now rate all 63 topics (previously missing `xno0056`–`xno0060`), with persona-authored advocacy and receptivity scaled by each sample's established openness factor, never mirrored.

## Migration

- `taxonomyVersion` bumped to `2026-12-16`. Pre-batch Nous imports archive the 19 changed/retired topics' ratings, rating sources, annotations, notes, note-sharing flags, fantasy/tried flags, actual ratings, reason weights, and conversation-history/future-question entries in `droppedKeys` with old labels; sound-topic data is preserved. `xno0008` archives because triangle allocation is not independent endorsement.
- Remembered profiles migrate at storage v8 → v9 with the same archive, unwrapping the current `{data, savedAt}` save shape.
- Post-batch exports and authored samples carry the current taxonomy version and are never archived. Compact QR cards now stamp `tv`; a pre-batch compact Nous card refuses loudly because positional indices/pole order cannot be decoded safely against the rebuilt catalog. Share-links remain checksum-guarded.
- Reason weights on changed topics archive with the rating; weights keyed to retired reason IDs elsewhere remain orphaned/ignored on read and never transfer to different text.
- MCP server-side ratings: new rows stamp `taxonomy_version`; pre-batch rows on changed Nous topics stay in the private file as archive and are skipped by get/export reads, never exported under the new meaning.
- Anchored reach/concern topics define 0 (body/nearby/moment/present only) and negative (active aversion to widening), and capacity no longer double-counts whether collectives are selves.

## Validation

- `tests/nous-architecture-batch.test.cjs`: counts, retirements/additions, idealism pole, anchored zero/negative wording, independent widgets, sample completeness/pole resolution/intensity/receptivity, import + storage archive incl. notes/history/reason weights, post-batch/sample preservation, compact-QR refusal/stamp, MCP archive contract, freeze lineage.
- Taxonomy freeze snapshot/record updated surgically for Nous only (no `split23`, no whole-corpus `freeze23`); corpus totals 3,970 poles / 12,834 reasons.
- Conversational validation is represented as homeless-position checks: world models without patiency vs parrots with precaution; gradient cognition with threshold consciousness; own concern in space vs time; meditation/psychedelic both-high; compatibilist/libertarian/illusionist as distinct combinations; combination with and without micro-experience; metaphysics mixtures.

## Not done here

Not merged or packaged from this branch. Current MCP/Talk build work is uncommitted in its retained worktree, so packaging from this clean origin/main branch would regress live features. Coordinate merge onto that build line, then package/host/verify served bytes. Capades-skins sync carries the same Nous bytes on its own branch.
