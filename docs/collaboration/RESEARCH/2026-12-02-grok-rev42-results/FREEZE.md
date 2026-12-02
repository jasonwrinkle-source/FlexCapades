# Freeze record — Grok independent Rev 4.2 pair engine (initial results)

Commission: CHATGPT-2026-12-02-REV42-INDEPENDENT-PAIR-ENGINE (INBOX/Grok.md, e41ec19). Nonproduction research code only.

**Frozen before any comparison.** At the moment of this commit the author had NOT opened
`RESEARCH/2026-12-02-clawdia-dualrun.py`, any `*-verification-tests.py`, any results JSON, or the per-skin
tables of `SCORING-REV42-DUALRUN-2026-12-02.md`. Disclosure of what *was* seen: the Rev 4.2 proposal itself
(the spec) prints aggregate dual-run headlines in its §10 paragraph ("Full dual-run, run for Rev 4.2": median
MS shifts per operation, ranges of per-skin medians, τ flip percentages and instance counts) and its Feasible-subset
paragraph; those were read while reading the spec and are not per-pair outputs. The DUALRUN report's
header paragraph (calculator path, "rar(t)=1 in the pair run", engine options) was read for corpus selection.
Nothing was tuned toward any of those figures; known divergences from them are left in the frozen results.

## Inputs
- Spec: `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md`, Revision 4.2, last changed in 8d22a0c
  (2026-12-02 14:04 CST), blob 89514d6189d1842f32d8ef09ea5e5d6f0183f11b.
- Later owner rulings applied: ρ_T3 = 0.25 (not the 0.50 the proposal/F48 print), Option B transition (no effect
  today: no Tier 1 data exists), n_min_unc = 8 (K2 display gate; personal metric, not a pair score — not computed).
  Sources: CRITIQUES/2026-12-02-yobiche-gemini-v3-verification.md "Owner rulings" (4afc79b), 9ee49b9, 7fefb8a.
- Corpus: `app/data/skins/*.json` at FlexCapades eb25f50 (skin data last changed 2822e60, before the Rev 4.2
  closeout run) — 25 skins, 380 bundled samples, **4,928 unordered pairs** (all pairs within each skin,
  samples in stored key order). Per-skin SHA-256 of the exact bytes are inside each results file (`skins.*.sha256`).

## Commands (reproducible; Python 3 stdlib)
```
cd <FlexCapades clone>
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine-tests.py
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py --repo . --rev eb25f50 --out armA.json
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py --repo . --rev eb25f50 --rarity --out armB.json
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py --repo . --rev eb25f50 --tau 0.05 --out t05.json   # and --tau 0.15
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine-summary.py armA.json
```
Two runs produce byte-identical output (checked with `cmp`).

## Arms
- **Arm A (rar = 1):** the configuration the spec's §10 names for the pair run. Exactly Rev 4.2 for the 24 skins
  with no credible rarity data (Tier 4 everywhere).
- **Arm B (waterfall):** §3.3 waterfall on Sexcapades (Tier 2 FetLife Q1, ρ_T2 0.75; Tier 3 Joyal R1, ρ_T3 0.25;
  CAP 1.6; rar_⊖ = 1; ⊙ carries rar only when s⊙⁺ ≥ τ). Census reproduced from the data: M = 226 clean Tier 2
  mappings (204 exact, 18 case-insensitive, 4 audited synonyms), 101 at u > 0, max rar 1.4404, 15 Tier 3,
  109 enhancing, 241 covered — identical to the spec's printed census.

## Interpretive decisions frozen with the results (spec silent or ambiguous — see the report for each)
- D1 Storage → family: follows `sxNormalizeRating`: bare number ⇒ give = receive = n (flank family) on any widget;
  advocacy/receptivity on a `trilinear-line` widget, or with a stored `line`, ⇒ line family (line derived by
  `sxDeriveTrilinearLine`); on a `monopole-slider` ⇒ flank (single value); otherwise ⇒ placement; bare pole map ⇒
  pole-vector; `{line}` ⇒ line.
- D2 ⋈ on flank topics includes bare-number/single topics (give = receive = n), on every skin.
- D3 ⊙/⊖ components on placement topics are the **advocacy** poles only (receptivity never enters ⊙/⊖ —
  principle 2, §4.4, and the scoped no-fabrication property of §10).
- D4 Placement flow normaliser nPoles = the topic's declared pole count (union of keys if undeclared);
  relevance = sxRelevancePair(sender advocacy intensity, receiver receptivity intensity), 0 on aversion/opposition;
  missing either intensity ⇒ flow unavailable (Ruling 14); both flows unavailable ⇒ topic leaves S_⋈.
- D5 Pole-vector ⋈: cross over ordered pairs (i ≠ j) of poles known on each side, compatible per `poleReading`
  (default complement; declared enemies removed); `same`, `antipodal`, `trilemma` ⇒ zero compatible cross edges ⇒
  unavailable (OI-8). Relevance uses the stored intensity, else the production seeded intensity (sxSeedTopicIntensity);
  Ruling 14 read as applying to placement intensities only.
- D6 Pair with different families on one topic (e.g. one bare number, one placement map) ⇒ no common ⋈ form
  (leaves S_⋈); ⊙/⊖ compare only same-named components.
- D7 Hierarchy shares follow `sxTopicShares` with the node registry's parentId: a subcategorised category's
  parentTopics share one peer group keyed by the category id.
- D8 ⊙ positive-component strength s⊙⁺ = mean of component strengths over components with both values > 0
  (0 if none); used only for the arm-B rarity scope.
- D9 Qualification is `s ≥ τ` inclusive, with a 1e-12 float guard; exact-τ instances are frequent on this corpus
  (component values that are multiples of 10), so the boundary convention is material (counted in `ties`).
- D10 §8 receptivity: direction-known = placement topics where the flow is available (map + both intensities);
  weight = share × fav; intrinsic = mean over the receiver's receptivity poles of max(0, v)/100.
- D11 Marks: annotations with ancestor scope topic → subcategory → category; Limit cancels Favorite; fantasyOnly with
  ancestor scope; Tried and notInterested have no baseline effect.
- D12 Charted(P) = |rated ∪ limited| / |C| with C = the full parse (parentTopics included; Sexcapades 382).
