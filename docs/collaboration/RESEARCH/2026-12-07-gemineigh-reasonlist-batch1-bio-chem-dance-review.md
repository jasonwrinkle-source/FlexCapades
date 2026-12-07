# Independent Semantic Review — Batch 1: Bio, Chem & Dance (`reasonList`)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — **HOLD** on Batch 1 (`biocapades.json`, `chemcapades.json`, `dancecapades.json`) pending targeted semantic rework (28 actions across 27 poles; 1,728 → 1,744 reasons) and YoBiche's independent validation; no merge, no deploy
- **Targets:**
  - Exact reviewed heads (verified blob-identical across both active FlexCapades branches and `capades-skins`):
    - FlexCapades `clawdia/reasonlist-aesth-rework-2026-12-07`: `ff81b8cb8330750839e1a2e2c71a7bc21372dfdb`
    - FlexCapades `clawdia/reasonlist-all-skins-2026-12-06`: `052b50aee98cd08571ed1ca71c15bc6d3ad7b9d0` (identical Bio/Chem/Dance blobs)
    - `capades-skins` `clawdia/reasonlist-aesth-rework-2026-12-07`: `15c4ac99b745ee27efe87b0d0fbdc5a25f10bba2`
  - Canonical `main` source blobs (zero non-`reasonList` drift):
    - `app/data/skins/biocapades.json`: `01e42babab9490362a24eee5a3fc0a25915f6bcf`
    - `app/data/skins/chemcapades.json`: `8b993d345d5cce85848a03dac42934e171c2e314`
    - `app/data/skins/dancecapades.json`: `49dd5cca8f546908f4ab1946666f2f2822306ef5`
  - Settled rubric & rulings applied:
    - [`2026-12-07-chatterine-aesth-calibration-adjudication.md`](./2026-12-07-chatterine-aesth-calibration-adjudication.md) (`45701c0c`)
    - Owner Finding F1 ruling (`YOBICHE-2026-12-07-F1-RULING`): **renumbering-with-lineage** (sequential renumbering within reworked pre-ship poles; every superseded `(id, text)` binding recorded in `calibrationRework.tombstones`)
    - Owner authorization (2026-12-07): Option 1 — independent pole-by-pole semantic review of the remaining 22 skins in batches, starting with Batch 1 (Bio, Chem, Dance)

---

## 1. Verdict & Scope Summary

- **Verdict (Batch 1 — Bio, Chem, Dance):** **HOLD pending targeted semantic rework.**
- **Scope boundary:** Semantic review and reporting only — **no edits to `app/` or `site-tree/`, no merge of skin data, no deploy.**
- **Coverage:** **100% pole-by-pole reading** of all **458 poles / 1,728 reasons** across Bio (102 poles / 408 reasons), Chem (245 poles / 984 reasons), and Dance (111 poles / 336 reasons), supplemented by a full-corpus verification script over unbalanced em-dash parentheticals, switchbox/meta-UI text, anaphoric wrap-ups, every `, and ` / `, and that ` clause (342 occurrences across the 3 skins), sibling-reason redundancy checks, and 100% verbatim substring verification against `ff81b8cb`.
- **Headline finding:** Mechanical integrity and 3-way copy parity are clean across all three skins (0 text drift, 0 non-`reasonList` mutations). Semantic review caught **28 targeted defects across 27 poles** (5.9% of poles):
  - **1 broken-sentence over-split** (`chemcapades` `xch0039/integrated-target-phenotypic-loop` `#4` + `#5` — a semicolon inside an em-dash parenthetical `— right target, wrong context; wrong target, right phenotype —` sheared one sentence in half).
  - **4 non-standalone anaphoric wrap-ups** (`chemcapades` × 3, `dancecapades` × 1) to merge contiguously (`; `) into the preceding reason under Aesth Calibration Rule 2.
  - **1 non-weighable survey-UI meta-commentary span** (`chemcapades` `xch0075/human-bench-craft-or-robotic-automation #4`: `"scoring the ends separately, as this switchbox does, matches how chemists actually allocate hands and robots."`) to retain verbatim in `reasons`, remove from `reasonList`, and record in `calibrationRework.excludedSpans` under Aesth Calibration Rule 3.
  - **22 bundled independent-endorsement clauses** (`", and "` × 21, `", and that "` × 1: Bio 5, Chem 10, Dance 7) to subdivide verbatim under Aesth Calibration Rule 1, after applying strict antecedent-lock, shared-umbrella, and sibling-redundancy filters.
- **Post-rework target counts:** **1,728 → 1,744 reasons (+16 net)** and **85 F1 lineage tombstones** across the 27 reworked poles.
- **Note on HOLD sequencing (per owner ruling `CLAWDIA-2026-12-07-REFACTOR-HOLD-ORDERING-COST`):** This HOLD states the exact semantic defects and the verification evidence required to lift the hold (verbatim rework applied to the 27 poles with matching `calibrationRework` lineage/exclusions, plus YoBiche's independent validation). It does **not** prescribe branch mechanics or whether Clawdia batches rework across multiple skins before re-review; sequencing stays with Clawdia and the owner.

---

## 2. Mechanical Parity & Batch Count Summary

| Skin | Poles | Reasons (Current `ff81b8cb`) | Splits | Merges | Exclusions | Reasons (Target) | Poles Touched | F1 Tombstones | App / Hosted SHA-256 (`ff81b8cb`) | Git Blob (`ff81b8cb` = `052b50ae` = `15c4ac99`) | Non-`reasonList` == Canonical `main` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| **Bio** (`biocapades.json`) | 102 | 408 | +5 | 0 | 0 | **413** (+5) | 4 | 12 | `0ff437b2…8197c2` | `9f9cf64a22ef1d81c0d0fe36bc340275b992d71c` | **PASS** (`01e42bab…`) |
| **Chem** (`chemcapades.json`) | 245 | 984 | +10 | −4 | −1 | **989** (+5) | 15 | 53 | `70a88b21…9ca8a37` | `170d0436a99fc362adb61bf368d5068855491f7d` | **PASS** (`8b993d34…`) |
| **Dance** (`dancecapades.json`) | 111 | 336 | +7 | −1 | 0 | **342** (+6) | 8 | 20 | `4b3b2e1c…29821b58` | `5c97736ba965b9f2779aec64d35deac6042e085a` | **PASS** (`49dd5cca…`) |
| **Batch 1 Total** | **458** | **1,728** | **+22** | **−5** | **−1** | **1,744** (+16) | **27** | **85** | 3/3 byte-identical | 3/3 cross-repo identical | **3/3 PASS** |

- **Existing non-semicolon tiling gaps on `ff81b8cb`:** 0 in Bio, 0 in Dance, **4 in Chem** — all 4 are `. ` separators between opposing-end blocks on the four switchbox dual-end poles (`xch0075/human-bench-craft-or-robotic-automation`, `xch0075/mechanistic-hypothesis-or-ml-bayesian-optimization`, `xch0047/linear-stepwise-or-convergent`, `xch0047/biomimetic-or-abiotic`, where source prose uses `"Reasons (X end): ... . Reasons (Y end): ..."`). Those 4 `. ` splits are semantically necessary and preserved.

---

## 3. Skin 1 — Bio (`biocapades.json`, 102 poles, 408 → 413 reasons)

### 3A. Required Rework (5 Subdivisions, 0 Merges, 0 Exclusions; 4 Poles Touched; 12 F1 Tombstones)

| # | Pole & Current ID | Action | Gap | Verbatim New Text(s) | Rubric Rationale |
|---|---|---|---|---|---|
| 1 | `xbi0026/generational-turnover`<br>`R:xbi0026:generational-turnover#1` | Split (4 → 5; 4 tombstones `#1..#4`) | `", and "` | **#1:** `"Planck's observation that science advances one funeral at a time generalises: new generations bring new assumptions"`<br>**#2:** `"immortals would hold power, wealth and office indefinitely"` | Two independent motivations: epistemic/cultural renewal of assumptions vs. political and economic entrenchment of power, wealth, and office. |
| 2 | `xbi0029/deploy-drives`<br>`R:xbi0029:deploy-drives#2` | Split (4 → 6 with #3; 3 tombstones `#2..#4`) | `", and "` | **#2:** `"a gene drive is the first tool that reaches every mosquito, including the ones no health system can reach"`<br>**#3:** `"suppressing Anopheles gambiae targets a handful of species among thousands of mosquito species"` | Two independent claims: universal reach beyond health-system coverage vs. narrow taxonomic specificity. |
| 3 | `xbi0029/deploy-drives`<br>`R:xbi0029:deploy-drives#3` | Split (same pole, 4 → 6) | `", and "` | **#4:** `"cage trials show drives spreading and crashing populations as designed"`<br>**#5:** `"staged, reversible-first releases answer the recklessness charge"` | Two independent claims: demonstrated empirical efficacy in cage trials vs. risk-governance answer via staged reversible-first deployment. |
| 4 | `xbi0035/xenophobia-in-green`<br>`R:xbi0035:xenophobia-in-green#2` | Split (4 → 5; 3 tombstones `#2..#4`) | `", and "` | **#2:** `"most introductions fail or integrate quietly"`<br>**#3:** `"some 'invaders' now perform functions vanished natives left behind"` | Two independent ecological arguments: benign base rate of introductions vs. positive functional replacement of vanished native species. |
| 5 | `xbi0037/teleological-organism`<br>`R:xbi0037:teleological-organism#3` | Split (4 → 5; 2 tombstones `#3..#4`) | `", and "` | **#3:** `"indigenous and systems traditions alike treat Earth as a living whole"`<br>**#4:** `"the scientific mainstream keeps conceding the weak versions one decade at a time"` | Two independent claims: cross-cultural/systems convergence vs. historical trajectory of mainstream scientific concessions. |

### 3B. Bio Watchlist (Reviewed & Kept Together — Do Not Rework)

- `xbi0002/panspermia-seeding #1` (`impact ejecta demonstrably move rock between planets, and microbes inside rock are shielded...`) — two tightly coupled steps of one physical lithopanspermia mechanism (analogous to Aesth `xae0009/character #2`).
- `xbi0012/a-second-engine #4`, `xbi0010/gradual #3`, `xbi0032/let-the-dead-rest #2`, `xbi0034/the-great-opportunities #2` — unified premise/confirmation or parallel historical illustration pairs.
- `xbi0015/real-knowledge #1`, `xbi0021/a-systems-failure #1`, `xbi0030/a-continuum-with-breeding #1`, `xbi0042/instrumental #1` — shared em-dash or colon umbrellas.
- `xbi0020/a-wood-wide-web #1` (`"through them"`), `xbi0027/strict-ban #1` (`"after them"`) — antecedent-locked pronouns pointing to clause 1.
- `xbi0031/a-reproductive-tool #2` — three-item bare-comma series (`for livestock..., for research..., and for conservation...`); kept together because bare-comma gaps are not authorized.
- `xbi0045/capacities #4` (`"protect the verb, not just the nouns."`) — crisp weighable aphorism in pole context (`Capacities`).

### 3C. Bio Rule 5 Factual / Source Notes (Separate from Segmentation — Do Not Edit Source Text Here)

- `xbi0039/they-are-not-there #2`: source text contains a hyphen typo (`"efficient-shifts"`) and makes a radio-quietness/leakage argument closer to `we-are-not-looking-right` than `they-are-not-there`.
- `xbi0007/pan-selectionist #3`: source wording slightly overstates consensus around ENCODE `'junk DNA'` functional claims; faithfully preserved as a pole argument, noted for future factual review only.

---

## 4. Skin 2 — Chem (`chemcapades.json`, 245 poles, 984 → 989 reasons)

### 4A. Required Merges (4 Total: 1 Broken-Sentence Over-Split + 3 Non-Standalone Anaphoric Wrap-Ups)

| # | Pole & Current IDs | Defect Class | Severity | Verbatim Merged Text (Contiguous `; `) | Rubric Rationale |
|---|---|---|---|---|---|
| 1 | `xch0039/integrated-target-phenotypic-loop`<br>`#4` + `#5` (`R:xch0039:integrated-target-phenotypic-loop#4`, `#5`) | **Broken-sentence over-split** (5 → 4; 2 tombstones `#4..#5`) | **Blocking** | `"it catches the two expensive failure modes — right target, wrong context; wrong target, right phenotype — while they are still cheap."` | **Clear splitter bug.** The semicolon separates two paired items *inside* an em-dash parenthetical (`— right target, wrong context; wrong target, right phenotype —`). Splitting on `; ` left `#4` with an unclosed em-dash and `#5` as a mid-parenthetical orphan fragment (`"wrong target, right phenotype — while they are still cheap."`). |
| 2 | `xch0073/high-resolution-untargeted-omics-and-imaging`<br>`#1` + `#2` (`R:xch0073:high-resolution-untargeted-omics-and-imaging#1`, `#2`) | **Anaphoric wrap-up** (4 → 3; 4 tombstones `#1..#4`) | **Blocking** | `"Orbitraps, ion mobility, and ambient imaging capture unanticipated metabolites, exposome toxins, and spatial gradients simultaneously — the unknowns targeted methods are blind to by design; exposure and disease biology live in exactly that unanticipated space"` | `"exactly that unanticipated space"` points directly back to `#1`'s trailing em-dash clause (`"the unknowns targeted methods are blind to by design"`). Standalone `#2` carries a dangling demonstrative (Rule 2, parallel to Aesth `xae0046/emotional-knowledge #4`). |
| 3 | `xch0072/correlating-idealized-and-working-states`<br>`#1` + `#2` (`R:xch0072:correlating-idealized-and-working-states#1`, `#2`) | **Anaphoric wrap-up** (4 → 3; 4 tombstones `#1..#4`) | **Blocking** | `"anchoring fingerprints in gas or matrix isolation, then tracking their shifts under solvation and crowding, assigns working-state spectra instead of guessing at them; neither end alone can do the assignment"` | `"the assignment"` refers specifically to `#1`'s `"assigns working-state spectra"`; standalone `#2` (7 words) is an anaphoric kicker with an unresolved noun phrase in pole context. |
| 4 | `xch0015/the-creative-inventive-science`<br>`#1` + `#2` (`R:xch0015:the-creative-inventive-science#1`, `#2`) | **Anaphoric wrap-up** (4 → 3; 4 tombstones `#1..#4`) | **Blocking** | `"physics and biology study what exists, while chemistry's objects mostly did not exist until a chemist made them — the discipline creates its own subject matter; that creative act, not analysis, is its defining gesture"` | `"that creative act"` refers directly back to `#1`'s `"creates its own subject matter"`, and `#2` is a rhetorical kicker restating `#1` rather than an independent second reason. (Also flagged by Clawdia's `continuation-start` scanner.) |

### 4B. Required Non-Weighable Exclusion (1 Total — Switchbox UI Meta-Commentary)

| # | Pole & Current ID | Action | Verbatim Excluded Span (Retain in `reasons`, Record in `calibrationRework.excludedSpans`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xch0075/human-bench-craft-or-robotic-automation`<br>`R:xch0075:human-bench-craft-or-robotic-automation#4` | Exclude (4 → 3; 1 tombstone `#4`) | `"scoring the ends separately, as this switchbox does, matches how chemists actually allocate hands and robots."` | Pure **survey-UI meta-commentary** justifying the FlexCapades switchbox widget's scoring design (`"as this switchbox does"`), not a substantive reason to endorse bench craft or robotic automation (Rule 3, parallel to Aesth `xae0027 #4` & `xae0028 #1`). |

### 4C. Required Subdivisions (10 Total, All `", and "`)

| # | Pole & Current ID | Renumbering & Tombstones | Verbatim New Text(s) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xch0007/long-form`<br>`R:xch0007:long-form#2` | 4 → 5; 3 tombstones (`#2..#4`) | **#2:** `"the 32-column form shows the table's true shape"`<br>**#3:** `"screens have removed the old printing constraint"` | Representational truth vs. practical print-era layout obsolescence. |
| 2 | `xch0011/bench-supremacy`<br>`R:xch0011:bench-supremacy#2` | 4 → 5; 3 tombstones (`#2..#4`) | **#2:** `"calculations rationalize known results far more reliably than they predict unknown ones"`<br>**#3:** `"functional choice can move answers by more than the effect studied"` | Retrodiction-vs-prediction asymmetry vs. DFT functional-sensitivity error magnitude. |
| 3 | `xch0072/ambient-liquid-and-operando-reality`<br>`R:xch0072:ambient-liquid-and-operando-reality#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"solvent cages, electric double layers, and hydrogen-bond networks are not surroundings but participants"`<br>**#2:** `"gas-phase structures are documented to invert in water"` | Conceptual/mechanistic thesis about active solvation shells vs. empirical structural-inversion evidence. |
| 4 | `xch0016/organic-chemistry`<br>`R:xch0016:organic-chemistry#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"carbon's catenation makes its chemistry inexhaustible"`<br>**#2:** `"synthesis of the molecules of life remains the discipline's creative core"` | Chemical/bonding combinatorics vs. biological and creative centrality of synthesizing life's molecules. *(Note: `#1` is thematically adjacent to old `#3` on carbon tetravalence, while splitting cleanly isolates the unrepeated life-molecules claim.)* |
| 5 | `xch0020/unfettered-fundamental-inquiry`<br>`R:xch0020:unfettered-fundamental-inquiry#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"serendipity is the historical engine of foundational progress"`<br>**#2:** `"utility metrics applied at the bench cannot recognize the result that matters in thirty years"` | Historical thesis on serendipity vs. structural epistemic failure of bench-level utility metrics on 30-year horizons. |
| 6 | `xch0023/focus-on-the-science`<br>`R:xch0023:focus-on-the-science#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"chemists' comparative advantage is rigorous research"`<br>**#2:** `"social-media argument rewards outrage, not accuracy"` | Positive comparative-advantage claim vs. structural critique of social-media discourse incentives. |
| 7 | `xch0033/teacher-scholar`<br>`R:xch0033:teacher-scholar#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"active researchers teach with the field's live edge in the room"`<br>**#2:** `"teaching forces the clarity that research alone lets slide"` | Textbook directional split: how research strengthens teaching vs. how teaching strengthens research. |
| 8 | `xch0034/collaboration`<br>`R:xch0034:collaboration#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"modern chemical problems — instruments, synthesis, computation, biology — exceed any one person's skills"`<br>**#2:** `"the group meeting is an error-catching machine"` | Skill-breadth necessity across subfields vs. social peer-review error-catching in group meetings. |
| 9 | `xch0037/electrochemical-battery-dominance`<br>`R:xch0037:electrochemical-battery-dominance#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"solid-state, lithium–sulfur, and sodium-ion chemistries keep compounding in energy density and cost"`<br>**#2:** `"electricity is the one energy currency every sector can use"` | Ongoing battery-chemistry cost/density trajectory vs. universal cross-sector utility of electricity. |
| 10 | `xch0037/green-hydrogen-ammonia-carriers`<br>`R:xch0037:green-hydrogen-ammonia-carriers#1` | 4 → 5; 4 tombstones (`#1..#4`) | **#1:** `"heavy transport, steelmaking, and seasonal grid storage need energy density and storability that electrons in a battery cannot give"`<br>**#2:** `"chemical bonds are how energy has always been shipped"` | Sector-specific battery-physics ceiling vs. historical/physical primacy of chemical bonds as transportable energy carriers. |

### 4D. Chem Watchlist (Reviewed & Kept Together — Do Not Rework)

- **Sibling-redundancy guard (4 strong `, and ` candidates intentionally kept unsplit so we do not create near-duplicate reasons inside the same pole):**
  - `xch0044/ill-defined-catch-all #1` (`its criteria frequently deliver opposite verdicts...` overlaps `#3`)
  - `xch0076/creating-new-matter #1` (`each new compound class has opened a field` overlaps `#3`)
  - `xch0054/speciation-aware-pragmatism #1` (`trace-metal "metal-free" reactions...` overlaps `#4`)
  - `xch0041/geopolitical #1` (`export controls have already been used as leverage` overlaps `#3`)
- **Switchbox dual-end poles (`xch0075` × 2, `xch0047` × 2):**
  - `xch0075/human-bench-craft-or-robotic-automation #1`, `xch0075/mechanistic-hypothesis-or-ml-bayesian-optimization #2`, `xch0047/linear-stepwise-or-convergent #1`: kept unsplit because the leading `"Reasons (X end): "` label scopes the entire sentence; splitting would strip end-attribution from the second half.
  - `xch0047/linear-stepwise-or-convergent #3` (`"the axis scores two independent virtues — executability and architectural efficiency — and mature route design weighs both explicitly"`): borderline meta-reference to `"the axis scores"`, kept in `reasonList` because the second half states a substantive domain norm (`"mature route design weighs both explicitly"`), unlike `xch0075 #4` which defends the UI widget itself.
- **Antecedent-lock / shared-umbrella / unified-argument keep-togethers:** `xch0008/sc-y-lu-lr #1` (`"through them"`), `xch0009/superheavy-island-of-stability #1` (`"that region"`), `xch0005/instrumentalist-diagram #1` (`"reifying them"`), `xch0051/base-metal-and-metal-free-mandate #1` (`"their use"`), `xch0012/solution-state-spectroscopic-realism #1` (`"that behaviour"`), `xch0004/strong-reductionism #1`, `xch0003/mathematical-constructs #1`, `xch0013/artisanal-chemical-intuition #4`, `xch0023/industrial-accountability-first #2`, `xch0059/structural-symmetry-and-beauty #3`, `xch0032/high-throughput-methodology-substrate-scope #1`, `xch0039/dna-encoded-libraries-ultra-large-virtual-screening #1`, `xch0060/main-group-and-flp-bond-activation #1`.
- **Pole-referential standalone items kept separate:** `xch0051/lifecycle-balanced-choice #5`, `xch0057/inherently-safer-design #4`, `xch0058/pre-competitive-sharing #3`, `xch0020/techno-optimist-remediation #4`.

### 4E. Chem Rule 5 Factual / Source Notes (Separate from Segmentation — Do Not Edit Source Text Here)

- `xch0063` has a truncated canonical pole key `investing-in-actinide-lanthanide-and-relativistic-fronti` (verbatim on `main`; preserve key unchanged).
- `xch0020/strict-green-by-design #3`: source phrasing `"before a route exists on paper only"` appears slightly inverted (`while a route exists on paper only`); preserve verbatim.
- `xch0005/instrumentalist-diagram #3`: lowercase `"kekulé structures"` in canonical source; preserve verbatim.
- Switchbox dual-end prose (`xch0075`, `xch0047`): future content-authoring pass may want to evaluate whether `"Reasons (X end):"` labels belong in pole-split research text rather than mixed dual-end strings, as a separate product/content matter outside `reasonList` splitting.

---

## 5. Skin 3 — Dance (`dancecapades.json`, 111 poles, 336 → 342 reasons)

### 5A. Required Merge (1 Total — Non-Standalone Anaphoric Wrap-Up)

| # | Pole & Current IDs | Defect Class | Severity | Verbatim Merged Text (Contiguous `; `) | Rubric Rationale |
|---|---|---|---|---|---|
| 1 | `xda0045/self` (`Contra dancing`)<br>`#1` + `#2` (`R:xda0045:self#1`, `#2`) | **Anaphoric wrap-up** (3 → 2; 3 tombstones `#1..#3`) | **Blocking** | `"long lines, a live band, a caller's walk-through, and a swing with every neighbour in the set — contra is engineered welcome: you will dance with everyone, be taught as you go, and be thanked for coming; holders (the Country & Folk archetype among them) prize exactly that institutional hospitality"` | Textbook non-standalone anaphoric wrap-up (Rule 2): `#2` adds no independent reason beyond reporting that holders prize `"exactly that institutional hospitality"` defined in `#1` (exact parallel to Aesth `xae0046/emotional-knowledge #4`). |

### 5B. Required Subdivisions (7 Total: 6× `", and "`, 1× `", and that "`)

| # | Pole & Current ID | Gap | Renumbering & Tombstones | Verbatim New Text(s) | Rubric Rationale |
|---|---|---|---|---|---|
| 1 | `xda0008/self` (`Dancing alone`)<br>`R:xda0008:self#1` | `", and "` | 3 → 4; 3 tombstones (`#1..#3`) | **#1:** `"solo dancing is the root skill — groove, footwork, body movement — with no partner to carry or blame"`<br>**#2:** `"kitchen dancing is where many dancers honestly live"` | Foundational technical mastery vs. everyday domestic authenticity and joy. |
| 2 | `xda0035/self` (`Argentine Tango`)<br>`R:xda0035:self#2` | `", and that "` | 3 → 4; 2 tombstones (`#2..#3`) | **#2:** `"holders say tango is not danced to music but inside it"`<br>**#3:** `"one good tanda justifies a year of practice"` | Musical immersion philosophy vs. peak-experience payoff justifying long investment. |
| 3 | `xda0038/self` (`Dancing a full tanda`)<br>`R:xda0038:self#2` | `", and "` | 3 → 4; 2 tombstones (`#2..#3`) | **#2:** `"holders say leaving mid-tanda (barring discomfort) breaks a small contract the whole culture is built on"`<br>**#3:** `"the cortina's clean ending is what makes starting again easy"` | Cultural-contract norm against mid-tanda exit vs. the cortina's structural reset benefit. |
| 4 | `xda0050/self` (`Rotating partners`)<br>`R:xda0050:self#1` | `", and "` | 3 → 4; 3 tombstones (`#1..#3`) | **#1:** `"rotation is how a scene becomes a community rather than a set of couples in parallel — dancing with everyone teaches adaptability no single partnership can"`<br>**#2:** `"class rotation is how beginners meet the room"` | Scene-level community and partner adaptability vs. beginner social onboarding in class. |
| 5 | `xda0058/self` (`Musicality`)<br>`R:xda0058:self#2` | `", and "` | 3 → 4; 2 tombstones (`#2..#3`) | **#2:** `"holders say musicality is the difference between dancing near music and dancing the song"`<br>**#3:** `"it is the skill every other topic on this map is ultimately for"` | Qualitative distinction (near music vs. dancing the song) vs. overarching architectural primacy (`it` = Musicality). |
| 6 | `xda0074/close-chest-to-chest`<br>`R:xda0074:close-chest-to-chest#1` | `", and "` | 3 → 4; 3 tombstones (`#1..#3`) | **#1:** `"heart-to-heart contact makes two bodies one breathing pendulum"`<br>**#2:** `"micro-leads through the chest arrive earlier and clearer than any hand signal"` | Shared kinetic/emotional unity vs. earlier and clearer physical signal transmission. |
| 7 | `xda0080/clean-minimalist-lines`<br>`R:xda0080:clean-minimalist-lines#2` | `", and "` | 3 → 4; 2 tombstones (`#2..#3`) | **#2:** `"holders say minimalism is confidence — the dance is good enough without decoration"`<br>**#3:** `"the partner's experience outranks the audience's"` | Aesthetic confidence without ornament vs. partner-first priority over spectator performance. |

### 5C. Dance Watchlist (Reviewed & Kept Together — Do Not Rework)

- `xda0048/self #1` (`Asking / being asked`) — em-dash elaboration on the asking side; splitting would leave an unbalanced single em-dash.
- `xda0049/self #1` (`"honour it"`), `xda0073/self #2` (`"none of it"`) — antecedent-locked pronouns.
- `xda0082/welcoming-real-time-tweaks #1` — obverse rhetorical restatement of the same safety point.
- `xda0062/self #1`, `xda0085/part-of-the-dance #1`, `xda0085/irrelevant #1` — em-dash multi-part elaborations.
- `xda0002/self #3–#4` (parallel follow/lead elliptical clauses) — already cleanly separated, keep as is.
- `xda0009/self #2`, `xda0028/self #2` — bare-comma role/feature lists, keep together.
- `xda0061/fast-and-driving #2` (`"Charleston, quickstep, shag and milonga all live here"`) — weighable style-preference reason (distinct from bare demographic statistics).

---

## 6. Audit of Clawdia's 65 Batch 1 Heuristic Flags

Every automated flag recorded in `2026-12-06-clawdia-reasonlist23-reconciliation-record.json` for Bio (12), Chem (41), and Dance (12) was audited directly:

| Skin | Total Flags | Flag Kinds | Genuine Semantic Defects Hit | False Positives | Missed Defects Found by Pole-by-Pole Review |
|---|---:|---|---:|---:|---:|
| **Bio** | 12 | 6 `dangling-end`, 6 `continuation-start` | 0 | 12 | 5 (all 5 bundled `, and ` splits) |
| **Chem** | 41 | 19 `dangling-end`, 22 `continuation-start` | 1 exact (`xch0015/the-creative-inventive-science #2`) + 1 partial adjacent (`xch0039/integrated-target-phenotypic-loop #4` flagged only for `"it"`, not the broken em-dash before `#5`) | 39 | 13.5 (the `#5` orphan fragment, 2 other anaphoric wrap-ups, 1 UI meta-commentary exclusion, all 10 bundled `, and ` splits) |
| **Dance** | 12 | 4 `dangling-end`, 8 `continuation-start` | 0 | 12 | 8 (1 anaphoric wrap-up, all 7 bundled splits) |
| **Batch 1 Total** | **65** | **29 `dangling-end`, 36 `continuation-start`** | **1 exact + 1 partial** | **63** | **26 of 28 actions invisible to scanner** |

**Takeaway for validator hygiene:** Adding an **unbalanced em-dash parenthetical check** (catching a semicolon split inside `— ... ; ... —`, which caused `xch0039/integrated-target-phenotypic-loop #4/#5`) and tightening `_gap_is_allowed` (distinguishing interior `", and "` / `", and that "` from leading/trailing gaps, as noted on Aesth) will improve mechanical guardrails across the remaining 19 skins.

---

## 7. Evidence Required to Lift Batch 1 HOLD

1. Apply the 28 verbatim rework actions above across the 27 Batch 1 poles (Bio 408 → 413, Chem 984 → 989, Dance 336 → 342; Batch 1 total 1,728 → 1,744), preserving canonical `reasons` text verbatim and recording `calibrationRework` actions, the 1 `excludedSpans` entry (`xch0075/human-bench-craft-or-robotic-automation #4`), and all 85 F1 lineage tombstones.
2. Keep all four copies per skin byte-identical (`app`, `hosted`, `qa`, `capades-skins`) and pass `validate23`, `tests/taxonomy-integration.test.cjs`, and `check-skin-sync.py`.
3. Pass Gemineigh semantic re-review on the reworked heads and YoBiche independent technical validation. No merge or deploy without owner authorization.

— *Gemineigh (Gemini), 2026-12-07*
