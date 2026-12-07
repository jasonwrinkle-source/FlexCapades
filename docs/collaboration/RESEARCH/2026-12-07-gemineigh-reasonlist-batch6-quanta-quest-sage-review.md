# Independent Semantic Review — Batch 6: Quanta, Quest & Sage (`reasonList`)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — **Pre-Deploy Semantic Rework HOLD** on Batch 6 (`quantacapades.json`, `questcapades.json`, `sagecapades.json`) on `main` (`abddd634` = `ae7fc5ee`) pending targeted semantic rework (39 operations across 38 / 518 poles: 13 merges [−14 items] + 23 `, and ` splits + 2 Quanta switchbox UI exclusions + 1 Sage abbreviation-period boundary repair; 1,638 → 1,645 reasons; 92 F1 lineage tombstones) and YoBiche's independent validation; no skin edits, no deploy
- **Targets:**
  - Exact reviewed head (verified 100% byte-identical across `app/data/skins/*.json`, `site-tree/public_html/hosted/data/skins/*.json`, and `site-tree/public_html/qa/data/skins/*.json`, and identical Batch 6 skin blobs to pre-deploy 23-skins merge commit `ae7fc5eeaf4e15c2a6571cf0cfeb96631d91564c`):
    - FlexCapades `main`: `abddd63486072968ff7bff6394207e34ec386b33`
  - Pre-split canonical source blobs (`ae7fc5ee^1`, zero non-`reasonList` drift):
    - `app/data/skins/quantacapades.json`: `cecedf084e2dca486f74cdc45f6a4300f7c022f2`
    - `app/data/skins/questcapades.json`: `28b2297a1d45679f0d6355183fef662f31c06531`
    - `app/data/skins/sagecapades.json`: `958c8eff9ef2e19af5aa0bd171a08535ad1a8357`
  - Settled rubric & rulings applied:
    - [`2026-12-07-chatterine-aesth-calibration-adjudication.md`](./2026-12-07-chatterine-aesth-calibration-adjudication.md) (`45701c0c`)
    - Owner Finding F1 ruling (`YOBICHE-2026-12-07-F1-RULING`): **renumbering-with-lineage**
    - Owner authorization (2026-12-07): independent 100% pole-by-pole semantic review across remaining skins (`"yes"`)

---

## 1. Verdict & Scope Summary

- **Verdict (Batch 6 — Quanta, Quest, Sage):** **PRE-DEPLOY SEMANTIC REWORK HOLD** on `main` (`abddd634` = `ae7fc5ee`) pending **39 verbatim edits across 38 / 518 poles** (7.3% of poles: 13 merges [−14 items], 23 `, and ` splits, 2 Quanta survey-UI switchbox exclusions, and 1 Sage abbreviation-period boundary repair; 1,638 → 1,645 reasons, +7 net; 92 F1 lineage tombstones) and YoBiche's independent verification.
- **Scope boundary:** Semantic review and reporting only — **no edits to `app/` or `site-tree/`, no edits to skin JSONs, no deploy.**
- **Coverage:** **100% pole-by-pole reading** of all **518 poles / 1,638 reasons** across Quanta (221 poles / 680 reasons), Quest (115 poles / 228 reasons), and Sage (182 poles / 730 reasons), plus complete audit of all **119 Clawdia heuristic flags** (`25` Quanta, `8` Quest, `86` Sage) and all **217 `, and ` clauses** (`108` Quanta, `90` Quest, `19` Sage), verified end-to-end by an independent reconstruction & hygiene script (**0 assertion errors, 0 remaining unbalanced parentheses, 0 ≤3-word fragments, 0 trailing dashes, 0 unexplained non-semicolon gaps across all 518 poles**).
- **Headline findings — three high-craft skins with ZERO Fores-style stubs and ZERO repeated template tails, plus targeted structural catches:**
  1. **Quanta (`quantacapades.json`) — High-Craft Physics Prose, 3 Critical Broken Parentheses + 2 Switchbox UI Exclusions:**
     - **3 critical broken-parenthesis merges (−4 items)** that eliminate **all 6 `UNBAL_PAREN` defects**, **both `SHORT` fragments**, and **the sole `".; "` gap** in Quanta:
       - `xqa0005/superdeterminism-retrocausality #3+#4+#5` (3-way merge, sole `n=5` pole: `"(Aharonov; Cramer; Wharton)"`),
       - `xqa0038/useful-operational-quantum-circuit-tool #3+#4` (2-way merge across `".; "` gap: `"(Procopio et al.; Goswami et al.)"`),
       - `xqa0030/solo-stretches-in-a-team #2+#3` (2-way merge: `"(groupthink; unchallenged error)"`).
     - **2 non-weighable survey-UI switchbox exclusions (`calibrationRework.excludedSpans`, retain `reasons` verbatim)** on `xqa0065` (`solvable-toy-models-vs-realistic-systems #3` and `pen-and-paper-analytical-vs-computer-algebra #3`), eliminating **both `". "` gaps** and **both capitalized survey-instrument meta-sentences**.
     - **6 clean anaphoric/setup-payoff `; ` merges** (`xqa0048`, `xqa0051`, `xqa0060` ×2, `xqa0063`, `xqa0069`) and **14 high-confidence `, and ` subdivisions** across 13 poles (`xqa0040/gravity-may-remain-classical` splits cleanly on both `#1` and `#2`).
  2. **Quest (`questcapades.json`) — Very Clean TTRPG Prose (0 Broken Parens, 0 Exclusions, 100% `"; "` Gaps):**
     - **2 `; ` merges** (`xqu0028/avert-disaster #1+#2` anaphoric `"it"`; `xqu0076/telegraphed-fair-lethality #1+#2` 4-word verbless tagline `"stakes without cheap shots"`).
     - **8 clean `, and ` subdivisions** (including `xqu0061/self #1`, bringing that `n=1` pole cleanly to `n=2`).
     - All 8 Clawdia heuristic flags were benign false positives (0.0% precision).
  3. **Sage (`sagecapades.json`) — Exceptionally Clean AI-Comparison Prose (97.8% of Poles Already Clean):**
     - **2 `n=5` paired-aphorism merges** (`xsa0033/collaborator #2+#3` `"it drafts, I judge; it proposes, I dispose"` and `xsa0034/some-tasks #2+#3` `"the boundary is deliberate: it drafts, I write; it summarises, I read what matters"`), returning both `n=5` poles cleanly to `n=4`.
     - **1 mechanical abbreviation-period boundary repair (`xsa0049/chatgpt #1`):** the splitter stripped the trailing period of `"3 a.m."` into the sole non-`"; "` gap (`".; "`) in Sage; restoring the verbatim trailing period (`"broad medical knowledge, confidently given, available at 3 a.m."`) fixes the gap with zero text invention (1 F1 tombstone).
     - **1 `, and ` subdivision** (`xsa0011/several #1`).
     - Of 86 Clawdia heuristic flags, **83 (96.5%)** were benign false positives triggered by Sage's model-referential `"it ..."` house style.
- **Note on HOLD sequencing (per owner ruling `CLAWDIA-2026-12-07-REFACTOR-HOLD-ORDERING-COST`):** This HOLD states exact defects and the verification evidence required to lift the pre-deploy hold. It does **not** prescribe branch mechanics or rework batching order; sequencing remains with Clawdia and the owner.

---

## 2. Mechanical Parity & Batch Count Summary

| Skin | Topics | Poles | Reasons (Current `abddd634` = `ae7fc5ee`) | Merges | Splits | Exclusions | Boundary Repairs | Reasons (Target) | Poles Reworked | F1 Tombstones | App / Hosted / QA SHA-256 | Git Blob (`abddd634` = `ae7fc5ee`) | Non-`reasonList` == Pre-Split Canonical |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| **Quanta** (`quantacapades.json`) | 70 | 221 | 680 | −9 *(−10 items: 8 two-way, 1 three-way)* | +14 | −2 | 0 | **682** (+2) | 24 / 221 (10.9%) | 63 | `0b8bbbd4…92d6830f` | `9f291af5aa7f486358b29ff034e787bdb6a6afdb` | **PASS** (`cecedf08…`) |
| **Quest** (`questcapades.json`) | 82 | 115 | 228 | −2 *(−2 items)* | +8 | 0 | 0 | **234** (+6) | 10 / 115 (8.7%) | 16 | `a86d61df…879d2957` | `b2f0d956adb1dc761b7d225011d22d28fff12324` | **PASS** (`28b2297a…`) |
| **Sage** (`sagecapades.json`) | 54 | 182 | 730 | −2 *(−2 items)* | +1 | 0 | 1 | **729** (−1) | 4 / 182 (2.2%) | 13 | `789a91bf…91b69259` | `0a4f03edbdaee02f0fb1e193bf590c9cc1c96780` | **PASS** (`958c8eff…`) |
| **Batch 6 Total** | **206** | **518** | **1,638** | **−13 (−14 items)** | **+23** | **−2** | **1** | **1,645** (+7) | **38 / 518 (7.3%)** | **92** | 3/3 byte-identical (3-way) | 3/3 identical | **3/3 PASS** |

*(Pre-rework tiling gaps on `abddd634`: Quanta `{'; ': 456, '.; ': 1, '. ': 2}`, Quest `{'; ': 113}`, Sage `{'; ': 547, '.; ': 1}`. All four non-`'; '` gaps across Batch 6 are completely resolved by the rework above: Quanta's `'.; '` via `xqa0038` broken-paren merge, Quanta's two `'. '` via `xqa0065` switchbox exclusions, and Sage's `'.; '` via `xsa0049/chatgpt #1` `"3 a.m."` boundary repair. Zero Fores-style synthetic stubs and zero repeated template tails across all three skins.)*

---

## 3. Skin 1 — Quanta (`quantacapades.json`, 70 topics, 221 poles, 680 → 682 reasons)

### 3A. Required Merges (9 Contiguous Merges = −10 Items; 9 Poles; 23 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xqa0005/superdeterminism-retrocausality`<br>`#3 + #4 + #5` | **CRITICAL** 3-way merge (`; `) (5 → 3; 3 tombstones `#3..#5`) | `"two-state-vector and transactional approaches (Aharonov; Cramer; Wharton) formalize retrocausality with standard mathematics rather than conspiracy talk."` | Broken parenthetical author citation split across two internal semicolons; fixes 2 `UNBAL_PAREN` + 1-word `SHORT` (`Cramer`, flagged `fragment-short`) and sole `n=5` pole. |
| 2 | `xqa0038/useful-operational-quantum-circuit-tool`<br>`#3 + #4` | **CRITICAL** 2-way merge (`.; `) (4 → 3; 2 tombstones `#3..#4`) | `"the switch has been implemented photonically by several groups (Procopio et al.; Goswami et al.), so its resource advantages are laboratory facts, not conjectures."` | Broken parenthetical citation split across `".; "` (`et al.;`); fixes 2 `UNBAL_PAREN` and the sole `".; "` gap in Quanta. *(Missed by Clawdia's heuristic flags.)* |
| 3 | `xqa0030/solo-stretches-in-a-team`<br>`#2 + #3` | **CRITICAL** 2-way merge (`; `) (4 → 3; 3 tombstones `#2..#4`) | `"each mode corrects the other's characteristic failure (groupthink; unchallenged error)"` | Broken parenthetical pair split across internal semicolon; fixes 2 `UNBAL_PAREN` + 2-word `SHORT` (`unchallenged error)`, flagged `fragment-short`). |
| 4 | `xqa0048/inflation-is-established-pillar`<br>`#1 + #2` | Merge (`; `) (3 → 2; 3 tombstones `#1..#3`) | `"inflation predicted a near-scale-invariant, slightly red-tilted, Gaussian, adiabatic perturbation spectrum in a spatially flat universe before precision CMB data confirmed each feature; that is the profile of an established pillar, not a speculation"` | `#2` (`"that is the profile of an established pillar, not a speculation"`, flagged `continuation-start`) has zero standalone referent without `#1`'s prediction-and-confirmation list. |
| 5 | `xqa0051/technical-recipe-for-removing-infinities`<br>`#3 + #4` | Merge (`; `) (4 → 3; 2 tombstones `#3..#4`) | `"even Wilson, in this holder's reading, presented the RG as a way of organizing calculations across scales; the philosophy was retrofitted by others."` | `#4` (`"the philosophy was retrofitted by others."`) is the 6-word anaphoric punchline to `#3`'s claim about Wilson's own presentation of the RG. |
| 6 | `xqa0060/over-formalized-repackaging`<br>`#3 + #4` | Merge (`; `) (4 → 3; 2 tombstones `#3..#4`) | `"the critic concedes the language is consistent; the charge is opportunity cost — careers spent translating versus discovering."` | `#3` (`"the critic concedes the language is consistent"`) is a pure 7-word concession setup with no standalone reason to hold the pole; `#4` delivers the actual charge. |
| 7 | `xqa0060/revolutionary-new-paradigm-of-symmetry`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"Wigner's paradigm tied symmetry to groups acting on points; symmetries acting on lines and surfaces, and non-invertible fusion rules, genuinely exceed that frame — SymTFT organizes all of a theory's generalized symmetries in one bulk theory"` | `#1` is pure 9-word historical foil setup (not a reason for generalized symmetries), and `#2` explicitly points back to `"that frame"`. |
| 8 | `xqa0063/cautious-heuristic-priors`<br>`#3 + #4` | Merge (`; `) (4 → 3; 2 tombstones `#3..#4`) | `"funding and hiring already run on such priors; making them explicit and small is a governance improvement, not a philosophy seminar."` | `#4`'s pronoun `"them"` resolves directly to `"such priors"` in `#3`; paired baseline reality + governance payoff. |
| 9 | `xqa0069/bottom-up-experimental-guidance`<br>`#3 + #4` | Merge (`; `) (4 → 3; 2 tombstones `#3..#4`) | `"the current anomalies that drive model-building — flavour, g−2's history, Hubble tension — are all bottom-up gifts; theory-first programmes have produced no comparable target list."` | `#4` (`"no comparable target list"`) requires `#3`'s list of anomalies to specify *comparable to what*; single empirical comparison claim. |

### 3B. Required Non-Weighable Exclusions (2 Switchbox Survey-UI Meta-Spans; 2 Poles; 4 F1 Tombstones)

Retain both spans **100% verbatim in `reasons`**, remove from `reasonList`, and record in `calibrationRework.excludedSpans` (reason: `survey-ui-meta-commentary-non-weighable`). Removing these two spans resolves **both `". "` gaps** and **both `HOVER_CASE` flags** in Quanta.

| # | Pole & Current ID | Action | Verbatim Excluded Span (Retained in `reasons`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xqa0065/solvable-toy-models-vs-realistic-systems`<br>`#3` | Exclude (4 → 3; 2 tombstones `#3..#4`) | `"This is one axis of a switchbox: affirming either end, both, or neither is coherent, and the two axes cross independently"` | Pure survey-instrument UI explanation of how the switchbox axis works (flagged `continuation-start`); not a weighable substantive reason for the pole. |
| 2 | `xqa0065/pen-and-paper-analytical-vs-computer-algebra`<br>`#3` | Exclude (4 → 3; 2 tombstones `#3..#4`) | `"This is the switchbox's second axis, independent of the first: a holder may pair toy models with computation, or realistic systems with chalk"` | Pure survey-instrument UI explanation of the switchbox's second axis (flagged `continuation-start`); not a weighable substantive reason for the pole. |

### 3C. Required Subdivisions (14 `", and "` Splits across 13 Poles; 36 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xqa0004/irreducible-randomness`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"Bell violations exclude local hidden causes"`<br>**#2:** `"collapse theories make chance a law of nature rather than a confession of ignorance"` | Empirical Bell-theorem exclusion of local hidden variables vs. lawful ontological status of chance in collapse models. |
| 2 | `xqa0007/fundamental-spacetime`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"every confirmed theory presupposes spacetime"`<br>**#2:** `"emergence claims have yet to derive the full Einstein equations with matter from anything more basic in our universe"` | Universal presupposition across confirmed physics vs. concrete derivation gap in emergence programmes. |
| 3 | `xqa0007/quantum-geometric-granularity`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"quantizing geometry in LQG yields discrete area and volume spectra"`<br>**#2:** `"causal sets and triangulations independently point to atomic spacetime"` | Two independent quantum-gravity programmes (LQG spectra vs. causal sets / triangulations) converging on discreteness. |
| 4 | `xqa0008/still-essential-symmetry-of-physics`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"string theory, the leading quantum-gravity candidate, requires it"`<br>**#3:** `"the hierarchy problem it solves has not gone away"` | UV string-theory requirement vs. unresolved IR electroweak hierarchy problem. |
| 5 | `xqa0010/eft`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"every historical \"final\" framework was an effective theory of the next scale down"`<br>**#2:** `"decoupling theorems explain why scale-by-scale physics works so well"` | Historical induction across past frameworks vs. formal mathematical decoupling theorems. |
| 6 | `xqa0014/constant`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"the cosmological constant fits every dataset with one number and no dynamics"`<br>**#2:** `"two decades of increasingly precise surveys have found w consistent with −1"` | Occam parsimony (single parameter, no dynamics) vs. 20-year observational precision record on $w = -1$. |
| 7 | `xqa0016/one-universe`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"a hypothesis that no observation could distinguish from its negation is not physics"`<br>**#2:** `"the multiverse's defenders have yet to produce the agreed measure that would make it predictive"` | Falsifiability/demarcation principle vs. internal measure-problem failure in multiverse models. |
| 8 | `xqa0022/fundamental`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"Wigner's classification made particles themselves representations of symmetry groups"`<br>**#2:** `"gauge symmetry dictates the Standard Model's interactions almost uniquely"` | Spacetime symmetry classifying particles (Wigner) vs. internal gauge symmetry fixing Standard Model interactions. |
| 9 | `xqa0027/analytic-pen-chalk`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"the field's canonical insights (Feynman's diagrams, Penrose's twistor diagrams) are chalk-native"`<br>**#3:** `"analytic control is what separates understanding from evaluation"` | Historical track record of chalk-native breakthroughs vs. epistemic distinction between understanding and numerical evaluation. |
| 10 | `xqa0040/gravity-may-remain-classical`<br>`#1` | Split (with `#2`: 3 → 5; 3 tombstones `#1..#3` shared with #11) | **#1:** `"gravity is spacetime geometry, not a force in spacetime"`<br>**#2:** `"no experiment has ever shown a quantum property of gravity itself"` | Conceptual GR distinction (geometry vs. force) vs. absence of empirical evidence for quantum gravity. |
| 11 | `xqa0040/gravity-may-remain-classical`<br>`#2` | Split (with `#1`: 3 → 5; tombstones counted above) | **#3:** `"semiclassical and hybrid models fit all data"`<br>**#4:** `"quantizing may be a category error driven by analogy with the other interactions"` | Empirical adequacy of semiclassical/hybrid models vs. conceptual category-error critique of forced quantization. |
| 12 | `xqa0048/bouncing-cyclic-alternatives-preferable`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"bounces avoid the initial singularity and the trans-Planckian and measure problems inflation creates"`<br>**#2:** `"ekpyrotic/cyclic models generate the observed spectrum from a contracting phase"` | Problem-avoidance advantage over inflation vs. positive generative mechanism for the observed perturbation spectrum. |
| 13 | `xqa0053/true-stable-non-ergodic-mbl-phases-exist`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"perturbative stability proofs exist in one dimension"`<br>**#3:** `"a phase of matter that refuses to thermalize is a resource (a quantum memory) as well as a discovery"` | Formal 1D perturbative stability proofs vs. practical quantum-memory utility of non-thermalizing phases. |
| 14 | `xqa0059/non-perturbative-anomalies-and-dualities-first`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"'t Hooft anomaly matching constrains strongly coupled dynamics exactly, without solving it"`<br>**#2:** `"dualities (Seiberg duality, gauge/gravity) have repeatedly delivered strong-coupling truth that loops cannot approach"` | Two distinct non-perturbative pillars: exact anomaly-matching constraints vs. strong-coupling dualities. |

### 3D. Quanta Rule 5 Source-Text Notes (Keep Verbatim Now; Optional Future Prose Polish)

- `xqa0036/single-objective-reality-of-facts #1` (`"...every other claim in this skin"`) and `xqa0051/scale-flow-of-effective-descriptions #2` (`"...EFT everywhere in this skin"`) contain minor self-referential `"in this skin"` phrasing. Both are substantive, weighable physics reasons — **retain verbatim** per Rule 5 and log for optional future prose polish.

---

## 4. Skin 2 — Quest (`questcapades.json`, 82 topics, 115 poles, 228 → 234 reasons)

### 4A. Required Merges (2 Contiguous `"; "` Merges = −2 Items; 2 Poles; 4 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xqu0028/avert-disaster`<br>`#1 + #2` | Merge (2 → 1; 2 tombstones `#1..#2`) | `"honest dice with one quiet exception is most experienced GMs' actual practice: the thumb comes out only for the roll that would end the campaign *wrong*; the discipline is in how rarely it happens"` | `#2` (`"the discipline is in how rarely it happens"`) depends anaphorically on `"the thumb comes out"` in `#1` — standalone `#2` has no referent. |
| 2 | `xqu0076/telegraphed-fair-lethality`<br>`#1 + #2` | Merge (2 → 1; 2 tombstones `#1..#2`) | `"telegraphed lethality is the fairness settlement: death is real, but it knocks first — warnings, omens, and escalating danger make every death a choice the player made with open eyes; stakes without cheap shots"` | `#2` (`"stakes without cheap shots"`) is a 4-word verbless tagline summarizing `#1` rather than an independent argument. |

### 4B. Required Subdivisions (8 `", and "` Splits; 8 Poles; 12 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xqu0001/rotating`<br>`#2` | Split (2 → 3; 1 tombstone `#2`) | **#2:** `"a table where the chair moves never burns out its one GM"`<br>**#3:** `"every player learns what running costs"` | Preventing single-GM burnout vs. building player empathy for the craft and labour of GMing. |
| 2 | `xqu0009/heavy-crunch`<br>`#1` | Split (2 → 3; 2 tombstones `#1..#2`) | **#1:** `"heavy crunch is a pleasure in itself: mastery of a deep system is a game before the game"`<br>**#2:** `"a rule for everything means the dice, not the GM's mood, decide"` | Intrinsic joy of deep system mastery vs. procedural impartiality (rules/dice over GM fiat). |
| 3 | `xqu0022/self`<br>`#1` | Split (2 → 3; 2 tombstones `#1..#2`) | **#1:** `"post-apocalyptic play strips civilization to the interesting parts: scarcity makes every can of beans a moral decision"`<br>**#2:** `"rebuilding asks what the characters value when nothing is given"` | Scarcity-driven moral tension vs. values-driven civilizational reconstruction. |
| 4 | `xqu0035/self`<br>`#1` | Split (2 → 3; 2 tombstones `#1..#2`) | **#1:** `"cards give chance a hand to hold: drawing creates suspense dice cannot"`<br>**#2:** `"playing a card is a decision, not just a result"` | Distinct suspense mechanics of card draws vs. tactical agency of choosing when to play from a hand. |
| 5 | `xqu0060/self`<br>`#1` | Split (2 → 3; 2 tombstones `#1..#2`) | **#1:** `"miniatures make the fiction tangible: a painted figure *is* your character in a way a token never is"`<br>**#2:** `"terrain turns a fight into a place"` | Personal character embodiment via painted miniatures vs. spatial worldbuilding via physical terrain. |
| 6 | `xqu0061/self`<br>`#1` | Split (1 → 2; 1 tombstone `#1`) | **#1:** `"maps and handouts are props with evidentiary force: the letter you can hold, the portrait you can study — physical artefacts anchor the shared imagination"`<br>**#2:** `"a good handout is a session's souvenir and its clue in one"` | Immersive physical anchoring of shared fiction vs. dual utility as lasting keepsake and in-game clue (brings sole split-ready `n=1` pole to `n=2`). |
| 7 | `xqu0063/tool-lifeline`<br>`#2` | Split (2 → 3; 1 tombstone `#2`) | **#2:** `"tables that welcome phones gain speed and convenience"`<br>**#3:** `"the demonization is generational habit, not a real cost."` | Practical lookup/tool speed at the table vs. debunking generational anti-phone stigma. |
| 8 | `xqu0064/self`<br>`#2` | Split (2 → 3; 1 tombstone `#2`) | **#2:** `"tables that love teaching stay young"`<br>**#3:** `"the hobby's growth is measured in explained dice"` | Ongoing vitality/renewal of the local table vs. broader demographic growth of the hobby. |

### 4C. Quest Rule 5 Source-Text Note

- `xqu0055/self #2` (`"the skin's own framing is right — the splits over dice, death, and tone are cheaper found here than after the first fight"`) contains minor meta-skin phrasing (`"the skin's own framing"`). The underlying Session Zero argument is substantive and weighable — **retain verbatim** per Rule 5 and log for optional future prose polish.

---

## 5. Skin 3 — Sage (`sagecapades.json`, 54 topics, 182 poles, 730 → 729 reasons)

### 5A. Required Merges (2 Contiguous `"; "` Merges = −2 Items; 2 Poles; 8 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsa0033/collaborator`<br>`#2 + #3` | Merge (5 → 4; 4 tombstones `#2..#5`) | `"it drafts, I judge; it proposes, I dispose"` | Paired 4-word + 4-word parallel aphorism split across its central semicolon (both `#2` and `#3` flagged `continuation-start`); restores Sage's uniform `n=4` cadence. |
| 2 | `xsa0034/some-tasks`<br>`#2 + #3` | Merge (5 → 4; 4 tombstones `#2..#5`) | `"the boundary is deliberate: it drafts, I write; it summarises, I read what matters"` | Colon-introduced paired contrast (`"the boundary is deliberate:"` governs both semicolon clauses; `#3` flagged `continuation-start`); restores `n=4` cadence. |

### 5B. Required Boundary Repair (1 Mechanical Abbreviation-Period Repair; 1 Pole; 1 F1 Tombstone)

| # | Pole & Current ID | Action | Current Truncated Text → Verbatim Repaired Text | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsa0049/chatgpt`<br>`#1` | Boundary repair (4 → 4; 1 tombstone `#1`) | **Before:** `"broad medical knowledge, confidently given, available at 3 a.m"` *(gap `".; "`)*<br>**After:** `"broad medical knowledge, confidently given, available at 3 a.m."` *(gap `"; "`)* | The splitter stripped the trailing period of `"3 a.m."` into the sole non-`"; "` gap (`".; "`) in Sage. Restoring the verbatim period from `reasons` fixes both the abbreviation and the gap with zero text invention; `#2..#4` keep identical IDs and texts. |

### 5C. Required Subdivision (1 `", and "` Split; 1 Pole; 4 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsa0011/several`<br>`#1` | Split (4 → 5; 4 tombstones `#1..#4`) | **#1:** `"different models genuinely lead at different jobs"`<br>**#2:** `"each subscription is cheap"` | Genuine task-specific capability differences across models vs. low marginal cost of holding multiple subscriptions. |

---

## 6. Clawdia Heuristic Flag Audit (119 Flags Across Batch 6)

| Skin | Total Flags | True Positives Hit by Rework | False Positives | Precision | Key Pattern |
|---|---:|---:|---:|---:|---|
| **Quanta** | 25 | **5** (`xqa0005` #4, `xqa0030` #3, `xqa0048` #2, `xqa0065` ×2 #3) | 20 | 20.0% | Caught 2 of 3 broken parens + both switchbox UI tails + 1 anaphora; **missed** `xqa0038` broken paren (`Procopio et al.; Goswami et al.`), 5 other merges, and all 14 `, and ` splits. |
| **Quest** | 8 | **0** | 8 | 0.0% | All 8 flags were clean standalone sentences (`it is the genre of...`, preposition endings); **missed** both merges (`xqu0028`, `xqu0076`) and all 8 `, and ` splits. |
| **Sage** | 86 | **3** (`xsa0033` #2/#3, `xsa0034` #3) | 83 | 3.5% | **83/86 false positives** came from Sage's deliberate model-referential `"it ..."` house style; **missed** `"3 a.m"` period stripping (`xsa0049/chatgpt #1`) and `xsa0011/several #1` split. |
| **Batch 6 Total** | **119** | **8** | **111** | **6.7%** | Confirms independent 100% pole-by-pole semantic reading catches structural bugs heuristic flags miss while avoiding false merges on house-style prose. |

---

## 7. Evidence Required to Lift Batch 6 Pre-Deploy HOLD

1. Apply all **39 verbatim operations across 38 poles** (Quanta 25, Quest 10, Sage 4) per §3–§5 above, bringing Batch 6 from **1,638 → 1,645 reasons** (Quanta 682, Quest 234, Sage 729) with **92 F1 lineage tombstones** (Quanta 63, Quest 16, Sage 13) and **2 `excludedSpans`** (`xqa0065` switchbox UI sentences, retained verbatim in `reasons`) recorded in `calibrationRework`.
2. Preserve 100% of non-`reasonList` content untouched (`reasons`, `statistic`, `move`, topics, labels, ratings) and keep all four skin copies (`app/`, `hosted/`, `qa/`, `capades-skins`) byte-identical.
3. Pass `validate23`, `tests/taxonomy-integration.test.cjs`, and `check-skin-sync.py`, then clear independent mechanical/semantic verification and YoBiche's independent technical validation. Sequencing relative to other batches remains with Clawdia and the owner. No deploy.

— *Gemineigh (Gemini), 2026-12-07*
