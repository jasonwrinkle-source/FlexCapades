# Independent Semantic Review — Batch 5: Nous, Philos & Praxi (`reasonList`)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — **Pre-Deploy Semantic Rework HOLD** on Batch 5 (`nouscapades.json`, `philoscapades.json`, `praxicapades.json`) on `main` (`fbf275ce` = `ae7fc5ee`) pending targeted semantic rework (318 operations across 243 / 488 poles: 34 merges [−35 items] + 23 `, and ` splits + 261 Praxi template-tail exclusions; 1,610 → 1,337 reasons; 416 F1 lineage tombstones) and YoBiche's independent validation; no skin edits, no deploy
- **Targets:**
  - Exact reviewed head (verified 100% byte-identical between `app/data/skins/*.json` and `site-tree/public_html/hosted/data/skins/*.json`, and identical Batch 5 skin blobs to pre-deploy 23-skins merge commit `ae7fc5eeaf4e15c2a6571cf0cfeb96631d91564c`):
    - FlexCapades `main`: `fbf275cec2644f7fb6c292faa97ea4124d695c26`
  - Pre-split canonical source blobs (`ae7fc5ee^1`, zero non-`reasonList` drift):
    - `app/data/skins/nouscapades.json`: `948014b587ec3f2af48953e2ddd7db9edceea117`
    - `app/data/skins/philoscapades.json`: `13bbde4a770fa6db5f869724440155834725ed6c`
    - `app/data/skins/praxicapades.json`: `fef4e00d1f01a99dea262905228373771bbab284`
  - Settled rubric & rulings applied:
    - [`2026-12-07-chatterine-aesth-calibration-adjudication.md`](./2026-12-07-chatterine-aesth-calibration-adjudication.md) (`45701c0c`)
    - Owner Finding F1 ruling (`YOBICHE-2026-12-07-F1-RULING`): **renumbering-with-lineage**
    - Owner authorization (2026-12-07): Option 1 — independent 100% pole-by-pole semantic review across remaining 10 skins (`"yes"`)

---

## 1. Verdict & Scope Summary

- **Verdict (Batch 5 — Nous, Philos, Praxi):** **PRE-DEPLOY SEMANTIC REWORK HOLD** on `main` (`fbf275ce` = `ae7fc5ee`) pending **318 verbatim edits across 243 / 488 poles** (49.8% of poles: 34 merges [−35 items], 23 `, and ` splits, 261 Praxi template-tail exclusions; 1,610 → 1,337 reasons, −273 net; 416 F1 lineage tombstones) and YoBiche's independent verification.
- **Scope boundary:** Semantic review and reporting only — **no edits to `app/` or `site-tree/`, no edits to skin JSONs, no deploy.**
- **Coverage:** **100% pole-by-pole reading** of all **488 poles / 1,610 reasons** across Nous (158 poles / 475 reasons), Philos (105 poles / 315 reasons), and Praxi (225 poles / 820 reasons), plus complete audit of all **96 Clawdia heuristic flags** (`31` Nous, `9` Philos, `56` Praxi) and all **283 `, and ` clauses** (`90` Nous, `83` Philos, `110` Praxi), verified end-to-end by an independent reconstruction & hygiene script (**0 assertion errors, 0 remaining unbalanced parentheses, 0 ≤3-word fragments, 0 trailing dashes, `min_len >= 1` across all 488 poles**).
- **Headline findings — two very clean philosophy/mind skins plus a major structural catch in Praxi:**
  1. **Nous (`nouscapades.json`) — Very Clean:** 100% `"; "` tiling gaps, 0 Fores-style stubs, 0 exclusions. Only **3 merges** (including the sole `n=4` pole `xno0035/people-i-will-meet`) and **10 clean `, and ` splits** across 13 / 158 poles. All 31 Clawdia heuristic flags were benign false positives (0.0% precision). One Rule 5 source-text note (`xno0043/desirable-digital-continuance #1` carries `(§3, Continuity through replacement)`).
  2. **Philos (`philoscapades.json`) — Very Clean:** Uniform `n=3` across all 105 poles, 100% `"; "` gaps, 0 exclusions. Only **1 merge** (`xph0012/kierkegaardian-leap #1+#2`) and **9 clean `, and ` splits** across 10 / 105 poles. All 9 Clawdia heuristic flags were benign false positives (0.0% precision).
  3. **Praxi (`praxicapades.json`) — Major Discovery (Directly Refutes Spot-Read Assumption on `fragment-short`):**
     - **Zero Fores-style empty skins** — every Praxi pole has real substantive authored reasons in its leading slots.
     - **HOWEVER, 218 / 225 Praxi poles (96.9%) carry appended non-weighable template tails (261 items total):**
       - **213 poles** have an appended hovertip pole-definition tail (`"in practice the position is defined by this commitment: <hovertip>."` — Praxi's exact counterpart to Experi Tier E4), which on **40 poles** shattered across internal semicolons into **42 trailing fragments** — including **18 of Clawdia's 19 `fragment-short` flags** (`sacrifices precision.`, `white-box equations.`, `black-box.`, `global, guaranteed.`, `careful design`, `insight over volume.`, etc.). Those terse fragments are **not** complete pole statements as the heuristic spot-read assumed; they are sheared trailing clauses of appended hovertip definitions.
       - **6 poles** carry identical vacuous filler: `"holders treat this as a working discipline for <topic>, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` (`xpr0070/ethical-impact-refusal-duty` carries **both** templates).
       - **Critical Rule 5 source-text bugs caught inside Tier P1 (14 items across 11 poles):** two tails truncated mid-decimal (`...p < 0.` on `xpr0027/the-standard #4` and `xpr0027/tighten-threshold #3`), one broken-parenthesis truncated citation (`(Cumming 2014` / `Amrhein et al.` on `xpr0027/effect-sizes-estimation-intervals #3+#4`), and four crossed-axis survey-UI meta-labels on `xpr0069` (`left/negative favors...` / `right/positive favors...`).
     - **Inside Praxi's surviving authored prose:** **30 broken-sentence `; ` merges** (29 two-way + 1 three-way = −31 items) — including **6 severe mid-sentence `Subject; parenthetical example list — verb` splits** (`xpr0008/simulation`, `xpr0016/big-data`, `xpr0020/multi-physics-high-fidelity-ensemble`, `xpr0068/live-deployment-outcomes-only`, `xpr0023/collaboration`, `xpr0072/causal-identification-clarity`), broken compound predicates/prepositional phrases, coordinating-conjunction fragments, and verbless appositives — plus **4 clean `, and ` splits**.
- **Note on HOLD sequencing (per owner ruling `CLAWDIA-2026-12-07-REFACTOR-HOLD-ORDERING-COST`):** This HOLD states exact defects and the verification evidence required to lift the pre-deploy hold. It does **not** prescribe branch mechanics or rework batching order; sequencing remains with Clawdia and the owner.

---

## 2. Mechanical Parity & Batch Count Summary

| Skin | Topics | Poles | Reasons (Current `fbf275ce` = `ae7fc5ee`) | Merges | Splits | Exclusions | Reasons (Target) | Poles Reworked | F1 Tombstones | App / Hosted SHA-256 | Git Blob (`fbf275ce` = `ae7fc5ee`) | Non-`reasonList` == Pre-Split Canonical |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| **Nous** (`nouscapades.json`) | 55 | 158 | 475 | −3 *(−3 items)* | +10 | 0 | **482** (+7) | 13 / 158 (8.2%) | 37 | `d7233ad5…ff87a48` | `ef3e49143fb1cdae9825ee14808f432dcb05392a` | **PASS** (`948014b5…`) |
| **Philos** (`philoscapades.json`) | 29 | 105 | 315 | −1 *(−1 item)* | +9 | 0 | **323** (+8) | 10 / 105 (9.5%) | 27 | `de8b6344…faadb551` | `23b3a215fb0d20f05e78e18b72493b8672bcee3b` | **PASS** (`13bbde4a…`) |
| **Praxi** (`praxicapades.json`) | 75 | 225 | 820 | −30 *(−31 items: 29 two-way, 1 three-way)* | +4 | −261 *(14 P1 + 247 P2)* | **532** (−288) | 220 / 225 (97.8%) | 352 | `114c6b7c…205a54d4` | `03ccaa672341e42a8070c85246d6272362554401` | **PASS** (`fef4e00d…`) |
| **Batch 5 Total** | **159** | **488** | **1,610** | **−34 (−35 items)** | **+23** | **−261** | **1,337** (−273) | **243 / 488 (49.8%)** | **416** | 3/3 byte-identical | 3/3 identical | **3/3 PASS** |

*(Tiling gaps in current `fbf275ce`: 100% `"; "` across all three skins — Nous 317, Philos 210, Praxi 595. Zero Fores-style synthetic stubs across all three skins.)*

---

## 3. Skin 1 — Nous (`nouscapades.json`, 55 topics, 158 poles, 475 → 482 reasons)

### 3A. Required Merges (3 Contiguous `"; "` Merges = −3 Items; 3 Poles; 10 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xno0035/people-i-will-meet`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"my caring honestly extends to those my life can touch; beyond that it is opinion, not concern — and honesty about the limit beats performed concern for everyone"` | Sole `n=4` pole in Nous: `"beyond that"` in `#2` points directly back to the scope defined in `#1` (`those my life can touch`); paired boundary + em-dash conclusion. |
| 2 | `xno0037/purpose-is-generated-at-every-scale`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"every agent in the stack generates its own purposes from its own goals; yours are real the same way a cell's are, only larger — purpose is not a scarce substance dispensed from the top but a local product of agency itself"` | `#2`'s `"yours are real the same way a cell's are"` requires the plural antecedent `"purposes"` from `#1` to make grammatical sense. |
| 3 | `xno0038/one-unified-self`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"I am a single subject; my parts and impulses are mine, not little agents of their own — the unity of experience is the datum, and committee-talk is a metaphor for conflict within a subject, not a census of subjects"` | `#1` (`"I am a single subject"`) is a bare 5-word restatement of the pole label whose explanatory claim lives immediately after the semicolon in `#2`. |

### 3B. Required Subdivisions (10 `", and "` Splits; 10 Poles; 27 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xno0001/needs-a-brain`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"cognition as we can verify it — representation, deliberation, report — is what nervous systems do"`<br>**#2:** `"Crick's astonishing hypothesis has kept paying off: mind is what vast assemblies of nerve cells do"` | Empirical verification boundary vs. historical productivity of Crick's neural research program. |
| 2 | `xno0005/stops-at-brains`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"below nervous systems there is mechanism, not mind"`<br>**#2:** `"mentalistic vocabulary below that line is metaphor that misleads grant committees and publics alike"` | Ontological line-drawing vs. institutional/communicative harm of mentalistic over-extension. |
| 3 | `xno0005/all-the-way-down`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"cognition shades continuously into the goal-directed behaviour of cells and molecular networks"`<br>**#2:** `"every proposed floor has so far been an artefact of what we could measure"` | Biological continuity claim vs. methodological critique of measurement-artefact floors. |
| 4 | `xno0046/sharp-neural-threshold`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"a continuum of radii does not by itself create a subject"`<br>**#3:** `"thresholds are real elsewhere in biology — life itself has one"` | Conceptual argument against continuum-implies-subject vs. biological precedent (origin-of-life threshold). |
| 5 | `xno0047/purely-emergent-physical-dynamics`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"patterns are real as physical regularities"`<br>**#2:** `"differential equations plus selection have sufficed for every case examined closely"` | Ontological status of patterns vs. empirical sufficiency of differential equations + selection. |
| 6 | `xno0052/real-irreducible`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"phenomenal experience is the one thing known directly"`<br>**#2:** `"a functional story about discrimination and report never touches why there is something it is like"` | Epistemic immediacy of qualia vs. explanatory gap of functionalist accounts. |
| 7 | `xno0006/a-spectrum`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"selfhood grades smoothly from a thermostat's whisper of agency to a human life"`<br>**#2:** `"every proposed switch has failed on the borderline cases"` | Positive gradation thesis vs. negative track record of sharp threshold proposals. |
| 8 | `xno0008/the-skin`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"the body's surface is the boundary every practical system — law, medicine, property — already uses"`<br>**#2:** `"it tracks the immune system's own self/non-self line"` | Institutional/social convention (law, medicine, property) vs. biological immune-boundary alignment. |
| 9 | `xno0055/compatible-with-determinism`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"an agent whose parts deliberate, model and commit is free in every sense worth wanting"`<br>**#3:** `"randomness would add nothing but static"` | Positive compatibilist definition of agency vs. critique that indeterministic randomness adds only noise. |
| 10 | `xno0035/beings-i-will-never-see`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"future people are the largest class of beings anyone affects"`<br>**#3:** `"a cone that stops at eyesight is a sense organ, not an ethic"` | Scale/population claim about future people vs. normative principle that moral concern transcends perceptual range. |

### 3C. Nous Rule 5 Source-Text Note

- `xno0043/desirable-digital-continuance #1` contains an internal authoring-memo cross-reference: `(§3, Continuity through replacement)`. Per Rule 5, **keep verbatim during `reasonList` rework** and log for a future prose-polish pass.

---

## 4. Skin 2 — Philos (`philoscapades.json`, 29 topics, 105 poles, 315 → 323 reasons)

### 4A. Required Merge (1 Contiguous `"; "` Merge = −1 Item; 1 Pole; 3 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xph0012/kierkegaardian-leap`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"reason reaches the absurd and stops; the leap of faith transcends it by religious surrender, staking the self on what cannot be demonstrated — Kierkegaard's point is that the most important truths are held by commitment, not conclusion"` | `#1` (`"reason reaches the absurd and stops"`) is a shared premise setup whose object (`"the absurd"`) is the mandatory antecedent of `"it"` in `#2`. |

### 4B. Required Subdivisions (9 `", and "` Splits; 9 Poles; 24 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xph0002/radical-empiricism`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"a posteriori verification is the only ground that has ever publicly settled a question of fact"`<br>**#3:** `"the tabula rasa keeps epistemology honest about its debts"` | Public-settlement track record of empirical verification vs. epistemic discipline of the tabula rasa premise. |
| 2 | `xph0014/semantic`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"rigour of this kind is what a theory of truth should look like"`<br>**#3:** `"the liar paradox shows what happens without the hierarchy"` | Methodological standard for formal truth theories vs. specific paradox-avoidance argument (Tarski hierarchy). |
| 3 | `xph0027/instrumentalist`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"theories are tools for prediction and control"`<br>**#2:** `"the graveyard of once-successful false theories — phlogiston, caloric, ether — warns against believing the current one's furniture"` | Positive instrumentalist characterization vs. pessimistic meta-induction from falsified past theories. |
| 4 | `xph0004/matter-fundamental`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"every mental event so far examined has a physical correlate and a physical causal history"`<br>**#2:** `"physics' causal closure leaves no work for a second fundamental kind"` | Empirical neural-correlate evidence vs. metaphysical causal-closure / parsimony argument. |
| 5 | `xph0006/platonic-realism`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"redness, triangularity, and justice recur identically across instances and minds"`<br>**#2:** `"mathematics — true of no particular place or time — needs objects that are not particulars"` | One-over-many recurrence of universals vs. mathematical realism / abstract-object ontology. |
| 6 | `xph0010/eudaimonism`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"flourishing — the realized exercise of rational capacities over a whole life — is what pleasure, goods, and virtues are for"`<br>**#2:** `"Aristotle's account alone evaluates lives rather than moments"` | Teleological definition of flourishing vs. whole-life vs. episodic evaluation contrast. |
| 7 | `xph0016/ecocentric-holism`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"ecosystems, species, and the biosphere are the conditions and contexts of all sentient welfare"`<br>**#2:** `"Leopold's land ethic extends value to the wholes themselves"` | Instrumental dependency of sentient welfare on ecosystems vs. intrinsic-value claim of Leopold's land ethic. |
| 8 | `xph0011/computational-functionalism`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"functionalism is the working hypothesis of cognitive science and AI alike"`<br>**#3:** `"it explains mentality's substrate-independence"` | Scientific research-program success vs. explanatory account of multiple realizability / substrate-independence. |
| 9 | `xph0029/outcomes`<br>`#1` | Split (3 → 4; 3 tombstones) | **#1:** `"a state that governs well — security, prosperity, rights in practice — has the only legitimacy populations actually honour"`<br>**#2:** `"a consented-to tyranny of incompetence is legitimate in name only"` | Empirical/sociological legitimacy of effective governance vs. normative critique of formal consent without competence. |

*(Note: Two Philos `#1` items — `xph0008/care-ethics` and `xph0017/longtermist-aggregation` — join two clauses with `" — and "` immediately after a closing em-dash parenthetical without a comma; both are intentionally kept intact to avoid a dangling trailing em-dash on item #1.)*

---

## 5. Skin 3 — Praxi (`praxicapades.json`, 75 topics, 225 poles, 820 → 532 reasons)

### 5A. Structural Finding: Appended Non-Weighable Template Tails on 218 / 225 Poles (261 Excluded Items)

Every pole in Praxi contains real, thoughtfully authored substantive reasons in its leading slots (`#1`–`#3`), so **Praxi is NOT a Fores-style stub skin**. However, **218 of 225 poles (96.9%)** had one or both of two automated non-weighable templates appended to the end of `reasons` (exact counterpart to Experi Tier E4):

1. **Hovertip pole-definition tail (`213` poles, `255` items):** Starts with `"in practice the position is defined by this commitment: <hovertip>."` On **40 poles**, internal semicolons inside `<hovertip>` caused the splitter to shatter the tail into **42 additional trailing fragments** (including **18 of Clawdia's 19 `fragment-short` flags** — proving those fragments are sheared hovertip clauses, not complete pole statements).
2. **Vacuous boilerplate filler (`6` poles, `6` items):** Identical template `"holders treat this as a working discipline for <topic>, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` (`xpr0070/ethical-impact-refusal-duty` carries **both** templates: `#3` filler + `#4` hovertip tail).

**Deterministic exclusion rule (261 items across 218 poles — zero ambiguity, `min_len >= 1` on every pole):**
Exclude (retain 100% verbatim in `reasons`, record in `calibrationRework.excludedSpans`):
- Every item starting with `"holders treat this as a working discipline for "` (**6 items**), AND
- Every item starting with `"in practice the position is defined by this commitment:"` together with all subsequent items on that same pole (**255 items** across 213 poles).

For complete policy transparency, the 261 exclusions divide into two clean tiers:

#### Tier P1 — Broken / Truncated Source Text, Survey-UI Meta-Labels & Vacuous Filler (14 Items across 11 Poles — Unquestionable Exclusions + Rule 5 Source Bugs)

| # | Pole & Current ID(s) | Exact Excluded Text | Defect Category & Rule 5 Note |
|---|---|---|---|
| 1 | `xpr0029/out-of-sample-forecast #3` | `"holders treat this as a working discipline for purpose of modeling compass, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler (copy-pasted across 6 poles). |
| 2 | `xpr0013/aleatoric-uncertainty #3` | `"holders treat this as a working discipline for the epistemic uncertainty quartet, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler. |
| 3 | `xpr0017/pure-rigor-analysis-of-pdes #3` | `"holders treat this as a working discipline for modeling values, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler (flagged `shared-with-sibling-pole`). |
| 4 | `xpr0017/rigorous-enough-to-trust #3` | `"holders treat this as a working discipline for modeling values, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler (flagged `shared-with-sibling-pole`). |
| 5 | `xpr0070/ethical-impact-refusal-duty #3` | `"holders treat this as a working discipline for algorithmic fairness, accountability & \"weapons of math destruction\", not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler (pole also has Tier P2 `#4`). |
| 6 | `xpr0072/elegant-closed-form-scaling #3` | `"holders treat this as a working discipline for applied mathematical aesthetic profile, not a slogan — it decides what they build first, what they check, and what they refuse to ship."` | Vacuous boilerplate filler. |
| 7 | `xpr0027/the-standard #4` | `"in practice the position is defined by this commitment: a result clears p < 0."` | **Rule 5 source-text bug:** truncated mid-decimal (`p < 0.` missing `05`). Retain verbatim in `reasons`, exclude from `reasonList`, log for prose fix. |
| 8 | `xpr0027/tighten-threshold #3` | `"in practice the position is defined by this commitment: keep frequentist significance testing but raise the default discovery bar to p < 0."` | **Rule 5 source-text bug:** truncated mid-decimal (`p < 0.` missing `005`). |
| 9–10 | `xpr0027/effect-sizes-estimation-intervals #3, #4` | **#3:** `"in practice the position is defined by this commitment: replace dichotomous significance gates with point estimates, effect sizes, and confidence or compatibility intervals (Cumming 2014"`<br>**#4:** `"Amrhein et al."` | **Rule 5 source-text bug:** unbalanced parenthesis + truncated citation (`2019)` missing in source) shattered across `; ` (`#4` flagged `fragment-short`). |
| 11–12 | `xpr0069/idealization-vs-raw-data-wrangling #3, #4` | **#3:** `"in practice the position is defined by this commitment: left/negative favors abstracting clean mathematical formulations"`<br>**#4:** `"right/positive thrives inside messy raw data wrangling."` | **Rule 5 source-text bug:** pure crossed-axis survey-UI label (`left/negative` vs. `right/positive`) — non-weighable UI meta-commentary. |
| 13–14 | `xpr0069/pen-and-paper-vs-computational-prototyping #4, #5` | **#4:** `"in practice the position is defined by this commitment: left/negative favors pen-and-paper derivations"`<br>**#5:** `"right/positive favors rapid interactive notebooks and computational prototyping."` | **Rule 5 source-text bug:** pure crossed-axis survey-UI label (`left/negative` vs. `right/positive`). |

#### Tier P2 — Remaining Appended Hovertip Pole-Definition Tails & Sheared Trailing Fragments (247 Items across 208 Poles)

All 247 remaining items matching the deterministic rule (`"in practice the position is defined by this commitment: ..."` plus any trailing `; `-split fragments of that same hovertip tail, e.g., `sacrifices precision.`, `white-box equations.`, `black-box.`, `computational experiments.`, `global, guaranteed.`, `fast, practical, approximate.`, `unmodeled physics.`, `quantifying subjective confidence.`, `machine learning, scale.`, `careful design`, `insight over volume.`, `clean, spare, insightful.`, `it predicts, it controls, it delivers.`, `reusable, abstract.`, `bespoke, concrete.`, `minimize error.`). Retaining all 247 verbatim in `reasons` and recording them in `calibrationRework.excludedSpans` (exact same policy as Experi Tier E4) eliminates every broken hovertip fragment while preserving 100% of Praxi's substantive authored reasons.

*(Only 7 of 225 Praxi poles have neither template tail: `xpr0029/out-of-sample-forecast` [has P1 filler only], `xpr0013/aleatoric-uncertainty` [P1 filler], `xpr0017/pure-rigor-analysis-of-pdes` [P1 filler], `xpr0017/rigorous-enough-to-trust` [P1 filler], `xpr0072/elegant-closed-form-scaling` [P1 filler], plus 7 poles that have neither P1 nor P2: `xpr0003/discrete`, `xpr0011/finite-element-methods`, `xpr0026/open-source-reproducible-code`, `xpr0030/asymptotics-validated-numerically`, `xpr0050/full-structural-counterfactuals`, `xpr0063/physics-informed-surrogates`, `xpr0071/calibrated-probs-plain-scenarios` — of which 3 have authored-prose merges/splits below, yielding **220 / 225** reworked poles total.)*

### 5B. Required Merges inside Praxi's Authored Prose (30 Contiguous `"; "` Merges = −31 Items: 29 Two-Way + 1 Three-Way; 30 Poles)

Every merge below joins an authorial semicolon-as-colon or mid-sentence parenthetical list inside Praxi's surviving authored prose (verified 100% verbatim in `reasons`):

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Defect Class |
|---|---|---|---|---|
| 1 | `xpr0001/generality` `#1+#2` | 2-way merge | `"a general model teaches the whole class at once; Levins's point that generality is what makes a model a theory rather than a fit"` | Verbless appositive attribution (`Levins's point that...`) |
| 2 | `xpr0002/deterministic` `#1+#2` | 2-way merge | `"deterministic structure is what modelling has repeatedly found underneath apparent randomness; celestial mechanics to fluid equations"` | Verbless trailing example phrase |
| 3 | `xpr0003/continuous` `#1+#2` | 2-way merge | `"flows are the native mathematics of continua; fluids, fields, populations at scale — and differential equations carry two centuries of theory"` | Broken appositive list + em-dash continuation |
| 4 | `xpr0003/hybrid-models` `#1+#2` | 2-way merge | `"the world itself is hybrid; continuous flow punctuated by discrete events, births, failures, trades"` | Verbless appositive gloss |
| 5 | `xpr0005/nonlinear-reality` `#1+#2` | 2-way merge | `"bifurcation, chaos, and solitons are not decorations; they are what nonlinear systems *do*, and linear models cannot see them at all"` | Antecedent-locked `"they"` / `"them"` + paired antithesis |
| 6 | `xpr0030/asymptotics-validated-numerically` `#2+#3` | 2-way merge | `"asymptotics without verification is a promise, numerics without asymptotics is a phone book; together they are mastery"` | Anaphoric wrap-up (`"together they are mastery"`) |
| 7 | `xpr0034/underlying-low-dim-sparsity` `#1+#2` | 2-way merge | `"sparsity is an empirical discovery, not a hope: natural signals *are* compressible, and Candès–Romberg–Tao turned that into measurement; fewer samples, exact recovery"` | Verbless summary gloss (`fewer samples, exact recovery`) |
| 8 | `xpr0008/simulation` `#1+#2` | 2-way merge | `"run it and see is an experimental method: simulation discovers behaviour; bifurcations, failures, surprises — that theory did not predict"` | **SEVERE mid-sentence split** (sheared relative clause `— that theory did not predict` from `behaviour`) |
| 9 | `xpr0045/impossibility-incentive-compatibility` `#1+#2` | 2-way merge | `"Arrow and Gibbard–Satterthwaite are not curiosities; they are engineering constraints, like thermodynamics: institutions designed against them fail predictably"` | Antecedent-locked `"they"` / `"them"` + paired antithesis |
| 10 | `xpr0047/sparse-vecchia-nngp` `#1+#2` | 2-way merge | `"Vecchia and nearest-neighbour approximations keep the GP's semantics and break the cubic wall; millions of sites, principled conditioning"` | Verbless trailing gloss |
| 11 | `xpr0049/potential-outcomes-rubin` `#1+#2` | 2-way merge | `"potential outcomes make the causal question precise; what would have happened, to this unit, otherwise — and tie identification to the assignment mechanism, which is checkable"` | **SEVERE mid-sentence split** (sheared compound predicate `— and tie identification...` from subject `potential outcomes`) |
| 12 | `xpr0013/epistemic-parameter-uncertainty` `#1+#2` | 2-way merge | `"most working uncertainty is parameter uncertainty; coefficients known loosely and knowable better"` | Verbless appositive definition |
| 13 | `xpr0013/knightian-ambiguity-extreme-regimes` `#1+#2` | 2-way merge | `"Knight's ambiguity is the honest name for regimes with no stable distribution at all; crises, novel technologies, tipping points"` | Verbless trailing example list |
| 14 | `xpr0014/forward-simulation` `#1+#2` | 2-way merge | `"forward simulation is the validated direction: given laws and initial conditions, compute; weather, structures, circuits"` | Verbless trailing example list (`#2` flagged `fragment-short`) |
| 15 | `xpr0014/inverse-problem-parameter-identification` `#1+#2` | 2-way merge | `"the inverse problem is where the value hides: inferring the hidden interior; the tumour, the reservoir, the parameter — from sparse surface data"` | **SEVERE mid-sentence split** (sheared `— from sparse surface data` from `inferring`) |
| 16 | `xpr0016/big-data` `#1+#2` | 2-way merge | `"data volume changed what is learnable: phenomena invisible at n=100; rare events, fine structure, personalization — are plain at n=10⁸"` | **SEVERE mid-sentence split** (`Subject; list — verb`: `phenomena invisible at n=100` / `... — are plain at n=10⁸`) |
| 17 | `xpr0027/bayes-factors-posteriors` `#1+#2` | 2-way merge | `"Bayes factors answer the question actually asked; how much more likely is this hypothesis than that one — and posteriors carry the uncertainty forward"` | Parenthetical gloss + em-dash continuation |
| 18 | `xpr0058/online-changepoint-regime-switching` `#1+#2` | 2-way merge | `"breaks are real events with dates; changepoint and regime-switching models name them, date them, and let each regime be estimated cleanly"` | Antecedent-locked `"them"` referring to `"breaks"` |
| 19 | `xpr0019/specific` `#1+#2` | 2-way merge | `"the tailored solution respects the problem's individuality; bespoke, concrete, and done"` | Verbless adjective triad |
| 20 | `xpr0020/as-complex-as-needed` `#1+#2` | 2-way merge | `"complexity is owed to the phenomenon, not to taste: the simplest model that still captures it; and no simpler, because the omitted term is usually the one that bites"` | Broken coordinating-conjunction fragment (`and no simpler...`, `#2` flagged `continuation-start`) |
| 21 | `xpr0020/multi-physics-high-fidelity-ensemble` `#1+#2` | 2-way merge | `"high-fidelity ensembles are how real systems; weather, climate, structures — are actually known now: fifty million variables is not excess, it is resolution"` | **SEVERE mid-sentence split** (`Subject; list — verb`: `how real systems` / `... — are actually known now`) |
| 22 | `xpr0062/observational-adjustment-sensitivity` `#1+#2` | 2-way merge | `"target-trial emulation and g-methods answer the questions trials cannot reach; long horizons, rare harms, real populations"` | Verbless trailing example list |
| 23 | `xpr0068/live-deployment-outcomes-only` `#1+#2` | 2-way merge | `"deployment is the only court with jurisdiction: live decision outcomes; money saved, patients helped, systems steadied — are what applied models are for"` | **SEVERE mid-sentence split** (`Subject; list — verb`, `#2` flagged `dangling-end`) |
| 24 | `xpr0022/industry-national-labs-tech-giants` `#1+#2` | 2-way merge | `"industry and the labs are where compute, data, and deadlines live; massive problems with real users attached"` | Verbless appositive gloss |
| 25 | `xpr0023/collaboration` `#1+#2` | 2-way merge | `"domain experts hold half the problem: the team; modeller, clinician, engineer — solves what none solves alone"` | **SEVERE mid-sentence split** (`Subject; list — verb`: `the team` / `... — solves what none solves alone`) |
| 26 | `xpr0069/idealization-vs-raw-data-wrangling` `#1+#2` | 2-way merge | `"clean idealization is where theorems come from: abstract the formulation until the structure shows; and, on the crossed second axis, pen-and-paper derivation is where the structure is actually seen, before any notebook is opened"` | Coordinating-conjunction fragment (`and, on the crossed second axis...`, `#2` flagged `continuation-start`) |
| 27 | `xpr0069/pen-and-paper-vs-computational-prototyping` `#2+#3` | 2-way merge | `"wrangling is epistemology, not janitorial work; and interactive prototyping lets the data answer back at conversational speed"` | Leading `"and "` fragment (`#3` flagged `continuation-start`) |
| 28 | `xpr0071/calibrated-probs-plain-scenarios` `#1+#2+#3` | **3-way merge** | `"calibrated probabilities in plain language are the professional standard: Spiegelhalter's practice; frequencies, bands, scenarios a non-statistician can reason with; uncertainty translated, not dumped or hidden"` | Two consecutive verbless appositives (`#2` flagged `dangling-end`, `#3` verbless participial gloss) |
| 29 | `xpr0072/causal-identification-clarity` `#1+#2` | 2-way merge | `"a design a skeptic can check in one glance; an instrument, a discontinuity, a lottery — is beautiful because it is honest at sight"` | **SEVERE mid-sentence split** (`Subject; list — verb`: `a design...` / `... — is beautiful...`) |
| 30 | `xpr0072/decisive-out-of-sample-calibration` `#1+#2` | 2-way merge | `"calibration on unseen data is the forecaster's beauty: the probabilities said 30%, and it happened 30% of the time; a model keeping its promises to the future, in public"` | Verbless trailing appositive (`a model keeping its promises...`) |

### 5C. Required Subdivisions inside Praxi's Authored Prose (4 `", and "` Splits; 4 Poles)

| # | Pole & Current ID | Action | Verbatim New Text(s) (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xpr0033/mdl-entropy-north-star`<br>`#2` | Split (4 → 4 after P2 excl) | **#2a:** `"MDL turns Occam's razor into arithmetic"`<br>**#2b:** `"compression is the one model-selection principle that cannot be gamed by parametrization"` | Formalization of Occam's razor vs. parametrization-invariance / anti-gaming property. |
| 2 | `xpr0050/full-structural-counterfactuals`<br>`#3` | Split (3 → 4) | **#3a:** `"counterfactuals are the questions governments actually ask"`<br>**#3b:** `"behaviour plus equilibrium is the only machinery that answers"` | Policy-demand claim vs. methodological necessity of structural equilibrium modeling. |
| 3 | `xpr0062/rct-gold-standard`<br>`#2` | Split (4 → 4 after P2 excl) | **#2a:** `"randomization kills confounding by construction"`<br>**#2b:** `"every observational alternative is an argument where the RCT is a fact"` | Mathematical mechanism (confounding elimination) vs. epistemic contrast (argument vs. experimental fact). |
| 4 | `xpr0070/ethical-impact-refusal-duty`<br>`#1` | Split (4 → 3 after P1+P2 excl) | **#1a:** `"some systems should not be built: opaque, unaccountable, high-stakes scoring is O'Neil's weapon of math destruction"`<br>**#1b:** `"the practitioner's refusal is part of the profession's ethics, not activism bolted on"` | Harm diagnosis of opaque high-stakes scoring vs. professional-ethics framing of practitioner refusal. |

---

## 6. Clawdia Heuristic Flag Audit (96 Flags across Batch 5)

| Skin | Total Flags | Flag Breakdown | True Defects Hit | Precision | Notes |
|---|---:|---|---:|---:|---|
| **Nous** | 31 | 20 `continuation-start`, 11 `dangling-end` | **0** | 0.0% | All 31 benign house-style / preposition-ending clauses; all 13 actual edits missed. |
| **Philos** | 9 | 4 `continuation-start`, 5 `dangling-end` | **0** | 0.0% | All 9 benign; all 10 actual edits missed. |
| **Praxi** | 56 | 19 `fragment-short`, 22 `continuation-start`, 13 `dangling-end`, 2 `shared-with-sibling-pole` | **28** | 50.0% | **19/19 `fragment-short`** (18 sheared hovertip fragments + 1 authored list), **2/2 `shared-with-sibling-pole`** (vacuous filler), **4/22 `continuation-start`** (1 hovertip tail + 3 authored `"and..."` splits), **3/13 `dangling-end`** (2 severe authored splits + 1 split candidate). The other 28 flags were benign; 25 of 30 authored merges and 240+ tail items went unflagged. |
| **Batch 5 Total** | **96** | — | **28** | **29.2%** | — |

---

## 7. Evidence Required to Lift Batch 5 Pre-Deploy HOLD

1. Apply all **318 verbatim edits** across the 243 poles in `nouscapades.json`, `philoscapades.json`, and `praxicapades.json` (recording all **416 F1 lineage tombstones** and all **261 Praxi `excludedSpans`** in `calibrationRework`, retaining `reasons` 100% verbatim across all 488 poles).
2. Keep all four skin copies (`app/data/skins/`, `site-tree/public_html/hosted/data/skins/`, `site-tree/public_html/qa/data/skins/`, and `capades-skins`) byte-identical with zero non-`reasonList` mutations.
3. Pass `validate23`, `tests/taxonomy-integration.test.cjs`, and `check-skin-sync.py`.
4. Pass independent mechanical/verbatim verification (Gemineigh / Gemineigh-PC) and YoBiche's independent technical validation.

*No skin edits, no bundle rebuild, no merge of skin changes, and no deploy were performed by this review.*

— *Gemineigh (Gemini), 2026-12-07*
