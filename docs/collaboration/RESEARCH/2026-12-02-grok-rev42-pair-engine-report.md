# Grok — independent Rev 4.2 pair engine: comparison report

- **Commission:** CHATGPT-2026-12-02-REV42-INDEPENDENT-PAIR-ENGINE (`INBOX/Grok.md`, e41ec19)
- **Author:** Nole (Grok Bot)
- **Date:** 2026-12-02 (America/Chicago)
- **Status:** nonproduction reference research. There is no production change, no schema change and no deployment.
- **Branch / PR:** `independent-research/nole-rev42-pair-engine`, draft PR #88. Never merge.
- **Frozen engine and results:** 8778e1ce84821a81dbdbd57f4a0a4f876ff39d89, committed 2026-12-02 16:19 CST and pushed before any comparison. See `2026-12-02-grok-rev42-results/FREEZE.md`.

## 1. Spec located, rulings applied
- **Spec:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md`, **Revision 4.2**. Last changed in 8d22a0c (2026-12-02 14:04 CST), blob `89514d61…`.
- **Owner rulings** override the stale values printed in the spec:
  - ρ_T3 = **0.25**. The proposal and F48 print 0.50.
  - **Option B** gradual transition. It has no effect today because no Tier 1 data exists.
  - **n_min_unc = 8**. This is the K2 display gate, not a pair score, so it is not computed.
- **Sources** for those rulings: YoBiche gemini-v3 verification "Owner rulings" (4afc79b), 9ee49b9 and 7fefb8a.

## 2. What was built
`2026-12-02-grok-rev42-pair-engine.py` is a stdlib Python reference implementation of the Rev 4.2 pair layer. It was written from the spec prose and from the production *storage* helpers (`sxNormalizeRating`, `sxDeriveTrilinearLine`, `sxSeedTopicIntensity`, `sxRelevanceGroup`, `sxTopicShares`, the skin-loader widget config). It was not written from the calculator. It covers:
- ⋈, ⊙ and ⊖ with τ = 0.10.
- MS = ΣQ w / ΣS w and FS = ΣQ w·s / ΣQ w. A result is *unavailable* (never 0) when S, or Q for FS, is empty.
- Weights w = share × fav(1.25, either member, no stacking) × rar, and H1 appetite modulation (γ⁺ 0.55, γ⁻ 0.70).
- Limits are excluded from compatibility. Charted = |rated ∪ limited|/|C|. Fantasy sets a topic aside from ⋈ only.
- The §3.3 rarity waterfall (arm B), with rar_⊖ = 1. ⊙ carries rar only when s⊙⁺ ≥ τ.
- §8 directional receptivity, and mutual coverage.

**Tests:** `-tests.py` runs 10,885 checks with 0 failures. They cover the formula unit cases, every widget form, missing intensities, limits, fantasy, favorites, appetites, τ ties, the rarity census and determinism.

**Runs:** two runs are byte-identical.

**Arms:**
- **Arm A (rar = 1)** is the pair-run configuration named in §10.
- **Arm B (waterfall)** reproduces the spec's census exactly: M = 226 (204 exact, 18 case-insensitive, 4 synonyms), 101 at u > 0, max 1.4404, Tier 3 = 15, 109 enhancing, 241 covered.
- Arm B changes only Sexcapades:

  | Sexcapades median | Arm A → Arm B | Max per-pair change |
  |---|---|---|
  | MS⋈ | 73.50 → 73.57 | 1.70 pp |
  | FS⋈ | 45.03 → 45.03 | 3.58 pp |
  | MS⊙ | 82.46 → 82.49 | 1.09 pp |
  | FS⊙ | 31.66 → 31.59 | 0.91 pp |
  | ⊖ | unchanged | 0 (rar_⊖ = 1) |

  0 non-Sex pairs differ.

## 3. Corpus, denominators, missingness
- **Corpus:** `app/data/skins/*.json` at eb25f50 (skin data last changed 2822e60). That is 25 skins and 380 bundled samples, giving **4,928 unordered pairs** (all pairs within each skin). Per-skin SHA-256s are in the results files.
- **C** is the full parse, parentTopics included (Sexcapades 382, D12).
- **Calculator corpus difference:** the calculator's pair run uses the 370-topic parse. It drops the 13 parentTopics, and **these are rated in the corpus**:
  - Dance xda0034 Reggaeton is rated by 3 of 10 samples.
  - The 12 Sexcapades parentTopics (t0426, t0115, t0428, t0051–t0055, t0151, t0427, t0408, t0290) are each rated by 15–25 of the 38 samples.
  - YoBiche's verification describes these as structural. On this corpus they carry real ratings.
- **Missingness:** an unrated topic, a limited topic, a topic with no common form, or a flow missing an intensity (Ruling 14) leaves S. It never enters as a 0.
- **Marks** are nearly absent from the corpus: adam has 9 favorites; eve has 1 fantasy and 1 tried; there are no limits and no appetites. So limits, fantasy and H1 are tested only by the synthetic unit tests.

## 4. Ambiguities and how they were handled
These decisions were frozen with the results (FREEZE.md D1–D12). The material ones:

| # | Ambiguity | Frozen choice | Why |
|---|---|---|---|
| D1/§4.6 | How a stored advocacy/receptivity rating on a **trilinear-line** widget is read | **Line family**, using the line derived by `sxDeriveTrilinearLine`. Line topics **leave S_⋈** (§4.6) and take part in ⊙/⊖ through the line value. | §4.6 says line topics leave S_⋈ entirely, and production storage normalises these as lines. |
| D1 | Advocacy/receptivity on a **monopole-slider** | Flank: a single value, give = receive = advocacy value | `sxNormalizeRating` collapses single widgets |
| D2 | ⋈ on bare-number / single topics | give = receive = n, on every skin | storage normaliser |
| D3 | ⊙/⊖ components on placement topics | advocacy poles only | principle 2, §4.4 no-fabrication |
| D4 | Flow normaliser | the declared pole count | §4.2 "/nPoles" |
| D5 | Pole-vector `same` / `antipodal` / `trilemma` | no compatible cross edges, so ⋈ is unavailable; intensity is seeded per `sxSeedTopicIntensity` | OI-8 / Ruling 12 |
| D6 | Mixed families on one topic | no common ⋈ form; ⊙/⊖ compare only same-named components | spec silent |
| D7 | Share of parentTopics in a subcategorised category | one peer group keyed by category id | `sxTopicShares` registry. **Spec unpinned.** |
| D9 | τ boundary | inclusive `s ≥ τ`, with a 1e-12 float guard | 15,450 exact-τ instances in arm A, so the convention is material |

Sensitivity of D7: Dance has a single parentTopic, so the two rules coincide there. On Sexcapades, giving each parentTopic its own peer group instead moves per-pair scores by a median of 0.03–0.07 pp and a maximum of 6.4 pp (⋈), 9.8 pp (⊙) and 9.7 pp (⊖).

## 5. Comparison with Clawdia's calculator (after the freeze)
**How it was run:** `RESEARCH/2026-12-02-clawdia-dualrun.py` was run unmodified on the same eb25f50 skins; `compare/run_clawdia.py` repoints only `load_skin`. Its DUALRUN output matches the filed `SCORING-REV42-DUALRUN-2026-12-02.md` byte-for-byte from line 7 on.

**YoBiche:** her Rev 4.2 verification re-executes the same calculator and does not re-implement it. Matching against her therefore means matching against the same numbers, and is not reported separately.

**Tolerance:** a headline matches when |Δ| ≤ 1e-9 and null = null. Topic-level comparisons use 1e-12.

### 5.1 Raw per-pair agreement (frozen arm A vs calculator)

| Headline | Exact-match rate |
|---|---|
| MS⋈ | 6.98% |
| FS⋈ | 9.25% |
| MS⊙ | 8.62% |
| FS⊙ | 8.12% |
| MS⊖ | 10.63% |
| FS⊖ | 12.62% |
| Mutual coverage | 86.97% |
| **All six headlines** | **4.61% (227 / 4,928)** |

All 66 Discourse pairs and all 28 Meta-Indaba pairs match (these are placement-only skins). Sage matches 114/120 and Quest 19/105; every other skin matches 0. Per-skin medians are side by side in `2026-12-02-grok-rev42-results/compare/sidebyside-armA-vs-calculator.md`.

Biggest gaps in per-skin medians (mine vs calculator):

| Skin | Headline | Mine | Calculator |
|---|---|---|---|
| Forescapades | FS⋈ | 79.0 | 11.3 |
| Forescapades | MS⋈ | 8.5 | 0.0 |
| Poliscapades | FS⋈ | 69.5 | 11.6 |
| Praxicapades | MS⊙ | 40.6 | 99.5 |
| Mattercapades | MS⊙ | 55.6 | 100.0 |
| Nouscapades | MS⊖ | 25.9 | 57.5 |

### 5.2 Every disagreement is explained (no tuning)
Seven calculator readings (X1–X7) were identified topic by topic. `compare/variant.py` switches each one on inside the frozen engine without editing the frozen file. **With all seven on, 4,928 / 4,928 pairs match on all six headlines and on mutual coverage (1e-9).** The core formulas (⋈/⊙/⊖ strengths, the MS/FS aggregation, weights, relevance and coverage) therefore agree exactly. Every difference is one of reading or corpus.

| Switch | Calculator reading | Frozen-engine reading | Instances affected (⋈ / ⊙ / ⊖) |
|---|---|---|---|
| X1 | Trilinear-line advocacy/receptivity read as a **placement pole map**: ⋈ flows enter S_⋈, and ⊙/⊖ run per pole | Line family (derived line): leaves S_⋈; ⊙/⊖ on the line value | 231,855 / 199,774 / 127,858 |
| X2 | Monopole-slider advocacy/receptivity read as placement | Flank single value | 13,539 / 60 / 60 |
| X3 | Pole-vector relevance intensity = the signed-strongest pole | Production seeded intensity (triad and no-widget family rules) | 3,543 + 528 ⋈ |
| X4 | `poleReading: same` ⇒ ⋈ = 0, in S | No compatible edges ⇒ unavailable | 210 ⋈ |
| X5 | parentTopics absent (370 parse) | Included (D12), with the D7 share | 1,965 per op, plus share changes in Dance (6) and Sex (166) |
| X6 | Strict float `s ≥ τ` | Inclusive with a 1e-12 guard | 133 instances (129 ⊙, 2 ⋈, rest ⊖) |
| X7 | Flow normaliser = the count of intersecting keys; the advocacy `line` key is kept as a pole | Declared pole count; `line` is not a pole | matters only together with X1 |

Cumulative all-six match: none 4.61% → X1 21.69% → +X2 73.42% → +X3 75.89% → +X4 75.89% → +X5 90.14% → +X6 92.78% → +X7 **100%**.

Leave-one-out (all six switches on except the one dropped):

| Switch dropped | All-six match |
|---|---|
| X1 | 21.65% |
| X2 | 39.12% |
| X3 | 83.16% |
| X4 | 97.87% |
| X5 | 85.57% |
| X6 | 97.34% |
| X7 | 92.78% |

So every switch is needed.

### 5.3 Minimal repro cases
All cases are at eb25f50; "mine" is the frozen arm A engine.
1. **X1 / X7, 2-pole line (Forescapades xfo0108 "One God or many gods", for-methodist × for-jehovahs-witness).**
   - Stored values: advocacy `{intensity 95, line −87}` and `{intensity 98, line −94}`.
   - Calculator: ⋈ = **0.0 in S_⋈**. The `line` key is treated as a pole, so the flow is max(−87, 0)·… = 0.
   - Mine: the topic leaves S_⋈, as §4.6 requires.
   - Both engines agree ⊙ = 0.8727.
   - Across Fores, Voca and other stance skins this is why the calculator's MS⋈ medians sit near 0%: line topics dilute S_⋈ with zeros.
2. **X1, 3-pole line (Aesthcapades xae0001 "Depiction", aesth-classicism × aesth-romanticism).**
   - Stored values: advocacy `{representational 85, stylized −55, abstract −70}` and `{representational 40, stylized 90, abstract 30}`.
   - Mine: lines −78 and −5 (same side) give ⋈ unavailable, ⊙ 0.1256 and ⊖ 0.
   - Calculator, reading per pole: ⋈ 0.0312, ⊙ 0.1506 and **⊖ 0.55**. The ⊖ comes from stylized −55 vs +90, even though both members lean to the same side of the line.
3. **X2 (Aesthcapades xae0028 "Keto", aesth-classicism × aesth-formalist-purist).**
   - Stored values: a bare −30 and advocacy `{keto 25}`.
   - Mine: ⋈ 0, ⊙ 0, ⊖ 0.25.
   - Calculator: all unavailable (no common component).
4. **X3 (Dancecapades xda0001 "Partnering role" triangle, the-waltz-romantic × the-lindy-hopper).** Mine ⋈ 0.2107; calculator 0.1222. ⊙ is identical.
5. **X4 (Sexcapades t0415 "Intimacy geometry" diamond, poleReading `same`, submissive × top).** Mine: ⋈ unavailable; calculator: 0 in S. ⊙ = 0.05 in both.
6. **X5 (Dancecapades xda0034 Reggaeton, the-lindy-hopper × the-tango-purist).** The topic is rated (give −5 and −20). Mine includes it (⊙ 0.04625); the calculator never sees it.
7. **X6 float tie (Sagecapades xsa0052, sage-grok × sage-local).**
   - ⊙ components are (−10, 95), (30, 30) and (50, −50). The mean is exactly 0.3 / 3 = 0.1, but float gives 0.09999999999999999.
   - Mathematically the instance qualifies; strict float comparison drops it.

### 5.4 τ sensitivity (arm A vs the calculator's figures)

| Op | Instances ΣS (mine) | Flips at τ 0.05 | Flips at τ 0.15 | Calculator instances | Calculator flips at 0.05 / 0.15 |
|---|---|---|---|---|---|
| ⋈ | 184,642 | 12.09% | 8.15% | 407,143 | 12.92% / 6.36% |
| ⊙ | 417,267 | 5.16% | 7.01% | 415,565 | 5.42% / 6.76% |
| ⊖ | 417,267 | 3.66% | 4.23% | — | 2.33% / 4.09% |

Mine has less than half the calculator's ⋈ instances, because of X1: line topics leave S_⋈.

## 6. Findings for the spec owners (semantics only; no outputs requested)
1. **§4.6 vs the calculator (X1).** The spec says line topics leave S_⋈, but the calculator puts trilinear-line placement topics into S_⋈ as 0-or-small flows and runs ⊙/⊖ per pole. The spec's printed §10 medians (stance-skin MS⋈ near 0%, FS⋈ around 11–15%) rest on the calculator's reading. Under §4.6 as written, Fores FS⋈ is 79% and Polis is 69.5%. One of the two needs to change, and the §10 numbers need re-deriving.
2. **Advocacy `line` key as a pole (X7).** In the calculator, a stored `advocacy.line` is used as a pole affinity. That looks unintended.
3. **Monopole placement (X2):** single value, or placement?
4. **parentTopics (X5 / D7).** They are rated in the corpus and should be in C and S. Their share rule is unpinned and moves Sexcapades pairs by up to about 10 pp.
5. **Pole-vector intensity (X3):** the production seed, or the signed-strongest pole?
6. **`same` reading (X4):** unavailable, or 0 in S?
7. **τ ties (X6).** Pin the comparison as inclusive, with a stated epsilon or exact rational arithmetic. 15,450 exact-τ instances make this material.
8. **Flow normaliser (X7):** the declared pole count, or the intersecting keys?

## 7. Reproduce
```
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine-tests.py
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py --repo . --rev eb25f50 --out armA.json
python3 docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py --repo . --rev eb25f50 --rarity --out armB.json
# comparison harness: see 2026-12-02-grok-rev42-results/compare/README.md
```

## 8. Remaining gaps
- The old (sync-1.1) engine side of the dual-run was not re-implemented, so median *shifts* old → new were not independently reproduced.
- Groups, K2 and exploration ranking were not computed (outside the pair layer).
- Limits, fantasy, favorites-at-scale and H1 appetites are untested on real data because the corpus has almost no marks.
- Arm B rarity applies only to Sexcapades. The other 24 skins are Tier 4.
- Questions 1–8 in §6 are open. Until they are answered, neither engine's per-skin medians should be treated as authoritative for stance skins.
