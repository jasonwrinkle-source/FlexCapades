# Independent Semantic Review — Batch 7 (Final): Simul, Tech, Theori & Voca (`reasonList`)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — **Pre-Deploy Semantic Rework HOLD** on Batch 7 (`simulcapades.json`, `techcapades.json`, `theoricapades.json`, `vocapades.json`) on `main` (`cc49d2f2` = `ae7fc5ee`) pending targeted semantic rework (**38 verbatim operations across 38 / 663 poles**: 28 merges [−29 items, incl. 1 critical 3-way broken-parenthesis + `"Mr."` abbreviation repair in Voca], 4 Simul boundary re-anchors, 4 `, and ` splits, and 2 Simul non-weighable survey-UI / meta-skin exclusions; 2,322 → 2,295 reasons; **120 F1 lineage tombstones**) and YoBiche's independent validation; **completes 100% initial pole-by-pole semantic review of all 23 of 23 skins**; no skin edits, no deploy
- **Targets:**
  - Exact reviewed head (verified 100% byte-identical across `app/data/skins/*.json`, `site-tree/public_html/hosted/data/skins/*.json`, and `site-tree/public_html/qa/data/skins/*.json`, and identical Batch 7 skin blobs to pre-deploy 23-skins merge commit `ae7fc5eeaf4e15c2a6571cf0cfeb96631d91564c`):
    - FlexCapades `main`: `cc49d2f22ff96b033057b3f1eecfe41744f61d9f`
  - Pre-split canonical source blobs (`ae7fc5ee^1`, zero non-`reasonList` drift):
    - `app/data/skins/simulcapades.json`: `8ec2f62f9ab24d2f6eaaf98b582f665ff4ac0277`
    - `app/data/skins/techcapades.json`: `23160cefd60ca329402ec6ac4e0edf29c69b2bef`
    - `app/data/skins/theoricapades.json`: `4121af12bfb039cee58d291aba19a3127239539b`
    - `app/data/skins/vocapades.json`: `18f1a3a20d1265bb5b7ff65be9a6a6c9add19c68`
  - Settled rubric & rulings applied:
    - [`2026-12-07-chatterine-aesth-calibration-adjudication.md`](./2026-12-07-chatterine-aesth-calibration-adjudication.md) (`45701c0c`)
    - Owner Finding F1 ruling (`YOBICHE-2026-12-07-F1-RULING`): **renumbering-with-lineage**
    - Owner authorization (2026-12-07): independent 100% pole-by-pole semantic review across all remaining skins (`"yes"`)

---

## 1. Verdict & Scope Summary

- **Verdict (Batch 7 — Simul, Tech, Theori, Voca):** **PRE-DEPLOY SEMANTIC REWORK HOLD** on `main` (`cc49d2f2` = `ae7fc5ee`) pending **38 verbatim edits across 38 / 663 poles** (5.7% of poles: 28 merges [−29 items], 4 boundary re-anchors [net 0], 4 `, and ` splits [+4 items], and 2 Simul non-weighable exclusions [−2 items]; **2,322 → 2,295 reasons, −27 net; 120 F1 lineage tombstones**) and YoBiche's independent verification.
- **Milestone — 23 of 23 skins complete:** This final batch finishes **100% initial pole-by-pole semantic review across the entire 23-skin corpus** (Aesth calibration + Batches 1–7). Every single non-Fores skin in Batches 4–7 passed with **zero Fores-style synthetic stubs** (`Fores` remains the sole synthetic-stub skin and is on its owner-ruled Option B authoring track).
- **Scope boundary:** Semantic review and reporting only — **no edits to `app/` or `site-tree/`, no edits to skin JSONs, no deploy.**
- **Coverage:** **100% pole-by-pole reading** of all **663 poles / 2,322 reasons** across Simul (237 poles / 711 reasons), Tech (113 poles / 453 reasons), Theori (212 poles / 844 reasons), and Voca (101 poles / 314 reasons), plus complete audit of all **96 Clawdia heuristic flags** (`29` Simul, `20` Tech, `37` Theori, `10` Voca), all **385 `, and ` clauses** (`91` Simul, `78` Tech, `117` Theori, `99` Voca), and an automated anaphora/short-item/meta-language sweep across all 2,322 items, verified end-to-end by an independent reconstruction & hygiene script (**0 assertion errors, 0 remaining unbalanced parentheses, 0 ≤3-word fragments, 0 conjunction-initial items, 0 unexplained non-semicolon gaps across all 663 poles**).
- **Headline findings — four high-craft skins with ZERO Fores-style stubs and ZERO repeated template tails, plus surgical structural catches:**
  1. **Simul (`simulcapades.json`) — High-Craft Computational Science Prose, 2 Non-Weighable Exclusions + 11 Anaphoric Merges + 4 Clean Re-Anchors + 1 Split:**
     - **2 non-weighable exclusions (`calibrationRework.excludedSpans`, retain `reasons` verbatim):**
       - `xsi0074/community-flagship-vs-bespoke-from-scratch #3` (pure switchbox UI axis-crossing instruction, exact counterpart to Quanta `xqa0065`),
       - `xsi0022/optimistic #3` (pure meta-skin justification for why the skin records the pole, not a reason a holder adopts optimistic error bars).
     - **11 anaphoric `; ` merges** (e.g., `"that two-step structure"`, `"under those conditions"`, `"atomistic detail there"`, `"that honesty about spread"`, `"that generality"`, `"those promises"`, `"declared honestly, it is usable..."`).
     - **4 surgical boundary re-anchors** (`xsi0038`, `xsi0058`, `xsi0064`, `xsi0026`): join an anaphoric `; ` pair (`"solving them"`, `"a factorisation is a foundation"`, `"ride it"`, `"none of those"`) and split the independent second claim cleanly at `, and ` — preserving 3 crisp standalone reasons without double-barreling.
     - **1 clean `, and ` split** (`xsi0047/tempering-and-sequential-monte-carlo #1`: separates `tempering` and `SMC` into independent reasons).
  2. **Tech (`techcapades.json`) — Cleanest Multi-Pole Skin in the Entire 23-Skin Corpus (99.1% Already Clean):**
     - **1 single edit across all 113 poles (453 → 452 reasons; 5 F1 tombstones):** merges the sole `n=5` pole's 4-word premise stub `xte0038/commons-problem #1+#2` (`"the weapons will exist; the governable question is custody, doctrine and accountability, which are commons problems of shared security"`), bringing all **113 / 113** Tech poles to uniform `n=4`.
     - Zero broken parentheses, zero exclusions, zero `, and ` splits needed, zero true-positive heuristic flags (`0 / 20`).
  3. **Theori (`theoricapades.json`) — Exceptionally Clean Mathematics Prose (95.8% Already Clean):**
     - **9 clean `; ` merges across 9 / 212 poles (844 → 835 reasons; 35 F1 tombstones):** 1 coordinating-conjunction continuation (`xth0004/invented-then-discovered #1+#2`: `"but once chosen..."`), 5 dangling anaphors (`xth0032` `"this explains..."`, `xth0033` `"construction redeems it"`, `xth0034` `"calling one of them"`, `xth0036` `"explains it directly"`, `xth0010` `"such proofs"`), and 3 four-word antithesis/premise stubs (`xth0021` `"insight is the mathematics"`, `xth0040` `"ideas are the content"`, `xth0051` `"arXiv already won distribution"`).
     - Zero broken parentheses, zero exclusions, zero `, and ` splits needed.
  4. **Voca (`vocapades.json`) — High-Craft Work/Vocation Prose, 1 CRITICAL 3-Way Broken-Parenthesis + `"Mr."` Period Repair:**
     - **1 CRITICAL 3-way mixed-separator merge (`xvo0023/high-savings-minimalism #2+#3+#4`, 5 → 3):** restores `"(Mr. Money Mustache; Vicki Robin's Your Money or Your Life)"` using exact `". "` then `"; "` verbatim separators — fixing **the sole `n=5` pole**, **the sole `". "` gap**, **both `UNBAL_PAREN` errors**, and **the sole `SHORT` fragment (`Money Mustache`)** across ALL of Batch 7!
     - **6 clean `n=4 → n=3` split-thesis / dangling-anaphora merges** (`xvo0018`, `xvo0023`, `xvo0029`, `xvo0021`, `xvo0034` ×2 — including `"around them"` and `"they are not"` anaphors).
     - **3 clean double-barreled `, and ` splits** (`xvo0005`, `xvo0007`, `xvo0009`).
- **Note on HOLD sequencing (per owner ruling `CLAWDIA-2026-12-07-REFACTOR-HOLD-ORDERING-COST`):** This HOLD states exact defects and the verification evidence required to lift the pre-deploy hold. It does **not** prescribe branch mechanics or rework batching order; sequencing remains with Clawdia and the owner.

---

## 2. Mechanical Parity & Batch Count Summary

| Skin | Topics | Poles | Reasons (Current `cc49d2f2` = `ae7fc5ee`) | Merges | Re-Anchors | Splits | Exclusions | Reasons (Target) | Poles Reworked | F1 Tombstones | App / Hosted / QA SHA-256 | Git Blob (`cc49d2f2` = `ae7fc5ee`) | Non-`reasonList` == Pre-Split Canonical |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| **Simul** (`simulcapades.json`) | 80 | 237 | 711 | −11 *(−11 items)* | 4 *(net 0)* | +1 | −2 | **699** (−12) | 18 / 237 (7.6%) | 46 | `d8d645ff…87d4eae8e` | `93a2c682b666881c39dc7d083fa97724bcd08523` | **PASS** (`8ec2f62f…`) |
| **Tech** (`techcapades.json`) | 40 | 113 | 453 | −1 *(−1 item)* | 0 | 0 | 0 | **452** (−1) | 1 / 113 (0.9%) | 5 | `cf901d14…230cf0db` | `7ae5f4a18fc22b7f172d2ebf96420e1fe859cda1` | **PASS** (`23160cef…`) |
| **Theori** (`theoricapades.json`) | 74 | 212 | 844 | −9 *(−9 items)* | 0 | 0 | 0 | **835** (−9) | 9 / 212 (4.2%) | 35 | `326f7890…db694a65` | `c4fb6ea36cc922e26d6d303e70f0e34d5a4ac590` | **PASS** (`4121af12…`) |
| **Voca** (`vocapades.json`) | 34 | 101 | 314 | −7 *(−8 items: 6 two-way, 1 three-way)* | 0 | +3 | 0 | **309** (−5) | 10 / 101 (9.9%) | 34 | `9f814185…69bf95bd` | `64f59e3bebc848b72f574a0a0076158a24fa9587` | **PASS** (`18f1a3a2…`) |
| **Batch 7 Total** | **228** | **663** | **2,322** | **−28 (−29 items)** | **4 (net 0)** | **+4** | **−2** | **2,295** (−27) | **38 / 663 (5.7%)** | **120** | 4/4 byte-identical (3-way) | 4/4 identical | **4/4 PASS** |

*(Pre-rework tiling gaps on `cc49d2f2`: Simul `{'; ': 474}`, Tech `{'; ': 340}`, Theori `{'; ': 632}`, Voca `{'; ': 212, '. ': 1}`. The sole non-`'; '` gap in Batch 7 — Voca's `'. '` inside `(Mr. Money Mustache; ...)` — is cleanly eliminated by the `xvo0023/high-savings-minimalism` 3-way merge. Zero Fores-style synthetic stubs and zero repeated template tails across all four skins.)*

---

## 3. Skin 1 — Simul (`simulcapades.json`, 80 topics, 237 poles, 711 → 699 reasons)

### 3A. Required Non-Weighable Exclusions (2 Items; 2 Poles; 2 F1 Tombstones)

Retain both spans **100% verbatim in `reasons`**, remove from `reasonList`, and record in `calibrationRework.excludedSpans`.

| # | Pole & Current ID | Action & Reason Code | Verbatim Excluded Span (Retained in `reasons`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsi0074/community-flagship-vs-bespoke-from-scratch`<br>`#3` | Exclude (3 → 2; 1 tombstone `#3`)<br>`survey-ui-switchbox-axis-instruction-non-weighable` | `"the axis is crossed with production practice below, so a holder may pair a flagship code with rapid prototyping or bespoke code with production engineering."` | Pure survey-UI switchbox instruction explaining how the axis crosses with the slider below (exact counterpart to Quanta `xqa0065`); not a weighable substantive reason. |
| 2 | `xsi0022/optimistic`<br>`#3` | Exclude (3 → 2; 1 tombstone `#3`)<br>`meta-skin-inclusion-justification-non-weighable` | `"the stance is recorded because it is practised, and naming it lets an indaba weigh results whose bars were chosen under this pressure."` | Pure meta-skin taxonomy justification explaining why the skin includes the `optimistic` pole — not a reason why a holder adopts optimistic error bars. *(Note: `#1` and `#2` carry the holder's actual reasons.)* |

### 3B. Required Merges (11 Contiguous `"; "` Merges = −11 Items; 11 Poles; 33 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsi0003/quasi-experiment`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"a run experiments on a model, not on nature, so its results are evidence about the world only through the model's fidelity; that two-step structure deserves its own name"` | `#2` (`"that two-step structure..."`, flagged `continuation-start`) has zero standalone referent without `#1`. |
| 2 | `xsi0035/random-on-top`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"the evolution can be fixed while outcomes are irreducibly chancy for inhabitants — as in branching or statistical readings; this split honours both the equations and the experienced randomness"` | `#2` (`"this split..."`, flagged `continuation-start`) refers directly to `#1`'s fixed-evolution vs. chancy-outcomes distinction. |
| 3 | `xsi0039/valuable-when-closed-loop-and-uq-calibrated`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"a twin earns its name only when live data continuously update it and its uncertainty is quantified; under those conditions it is a genuine instrument, not a slogan"` | `#2` (`"under those conditions..."`) is strictly anaphoric to `#1`'s two necessary conditions. |
| 4 | `xsi0007/mesh-continuum-solvers`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"most engineering and geophysics lives at continuum scale, where PDEs on meshes are the mature, verified instrument; atomistic detail there is waste"` | `#2` (`"atomistic detail there is waste"`, 5 words) has a dangling deictic `"there"` pointing strictly to `"at continuum scale"` in `#1`. |
| 5 | `xsi0050/ensemble-kalman-and-particle-filters`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"ensemble filters need no adjoint, handle nonlinearity naturally and carry their uncertainty with them; for coupled Earth-system problems that honesty about spread is the product"` | `#2` (`"that honesty about spread"`) refers strictly back to `#1`'s `"carry their uncertainty with them"`. |
| 6 | `xsi0055/bulletproof-direct-sparse-lu-cholesky`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"a direct factorisation answers every right-hand side, never fails to converge, and its cost is known in advance; for moderate sizes that certainty is the professional choice"` | `#2` (`"that certainty"`) refers strictly back to `#1`'s convergence and cost guarantees. |
| 7 | `xsi0056/black-box-algebraic-multigrid`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"AMG asks nothing of the user but the matrix and delivers near-optimal solves on unstructured problems no one could coarsen by hand; that generality is why it is infrastructure"` | `#2` (`"that generality..."`, 7 words, flagged `continuation-start`) refers strictly back to `#1`'s matrix-only generality. |
| 8 | `xsi0020/ai-neural-operators`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"a trained operator evaluates in milliseconds what a solver computes in hours, and learns solution families, not single solutions; for design loops and inverse problems that changes the economics of the field"` | `#2` (`"that changes the economics..."`) has a dangling `"that"` referring strictly to `#1`'s speed and amortization. |
| 9 | `xsi0060/transformative-for-high-dimensional-pdes`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"meshes die exponentially with dimension and neural representations do not; for high-dimensional problems — finance, quantum, control — that scaling difference is not an improvement but an opening"` | `#2` (`"that scaling difference"`) refers strictly back to `#1`'s exponential-vs-neural contrast. |
| 10 | `xsi0022/honest`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"an error bar is a promise; reporting only the flattering part converts a measurement into an advertisement, and the field's credibility is the sum of those promises"` | `#2` ends with `"those promises"`, pointing strictly back to `#1`'s 6-word premise `"an error bar is a promise"`. |
| 11 | `xsi0068/fit-for-purpose-over-declared-domain`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"validation is a relation between a model, a purpose and a domain; declared honestly, it is usable and true — the engineering meaning, and the only one that survives scrutiny"` | `#2` (`"declared honestly, it is usable and true..."`) has both a dangling participial referent (`declared` = purpose/domain) and pronoun (`it` = validation) locked to `#1`. |

### 3C. Required Boundary Re-Anchors (4 Re-Anchors = Net 0 Items; 4 Poles; 8 F1 Tombstones)

Each pole joins an anaphoric `#1 + #2` pair across `"; "` and splits the independent second claim cleanly at `", and "`, resolving the dangling anaphor while preserving 3 sharp standalone reasons.

| # | Pole & Current IDs | Action | Verbatim New `#1` and `#2` (`#3` Unchanged) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsi0038/first-principles-laws-guarantee-reach`<br>`#1 + #2` | Re-anchor (3 → 3; 2 tombstones `#1..#2`) | **#1:** `"the same equations govern the unobserved regime — that is what makes them laws; a code solving them faithfully carries its warrant with it"`<br>**#2:** `"refusing extrapolation abandons problems only simulation can touch"` | Resolves `"solving them"` (`them` = `"the same equations"` in old `#1`) while giving the independent pragmatic argument its own clean slot. |
| 2 | `xsi0058/classical-deterministic-svd-qr-only`<br>`#1 + #2` | Re-anchor (3 → 3; 2 tombstones `#1..#2`) | **#1:** `"a factorisation is a foundation; foundations should not be probabilistic"`<br>**#2:** `"deterministic decompositions give reproducible, certifiable results"` | Joins the 5-word syllogism premise `"a factorisation is a foundation"` to its conclusion while cleanly separating the practical reproducibility/certification payoff. |
| 3 | `xsi0064/ride-the-exascale-gpu-wave`<br>`#1 + #2` | Re-anchor (3 → 3; 2 tombstones `#1..#2`) | **#1:** `"hardware delivers a rising tide on a schedule no research programme matches; codes that ride it inherit each generation's gains"`<br>**#2:** `"Frontier-class machines make previously unaskable questions routine"` | Resolves `"codes that ride it"` (`it` = `"a rising tide"` in old `#1`) while giving the independent exascale-capability claim its own slot. |
| 4 | `xsi0026/maintain`<br>`#1 + #2` | Re-anchor (3 → 3; 2 tombstones `#1..#2`) | **#1:** `"a legacy code's bugs are known, mapped and priced into its results; a rewrite's bugs are none of those"`<br>**#2:** `"the physics embedded in forty years of fixes is partly undocumented anywhere else"` | Resolves `"none of those"` (`those` = `"known, mapped and priced"` in old `#1`) while preserving the independent institutional-physics-memory argument. |

### 3D. Required Subdivision (1 `", and "` Split; 1 Pole; 3 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Texts (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xsi0047/tempering-and-sequential-monte-carlo`<br>`#1` | Split (3 → 4; 3 tombstones `#1..#3`) | **#1:** `"tempering walks through flattened landscapes that trap single-chain methods"`<br>**#2:** `"SMC's population carries the whole distribution, not one path through it"` | Two distinct methods named in the pole (`tempering` vs. `SMC`), each receiving a complete, standalone argument. |

### 3E. Simul Rule 5 Source-Text Notes (Keep Verbatim Now; Optional Future Prose Polish)

- `xsi0022/optimistic #2` (`"...— stated here in the holder's terms, as the skin records the stance"`): substantive reason carrying a minor parenthetical meta-skin tail — **retain verbatim** per Rule 5, log for optional future prose cleanup.
- `xsi0029/research-software-engineer #3` (`"...institutionalising the identity this pole names."`), `xsi0051/nonlinear-autoencoder-latent-dynamics #3` (`"...which is the theorem this pole answers."`), `xsi0060/strong-for-inverse-and-noisy-assimilation #3` (`"...the inverse pattern this pole generalises."`), and `xsi0079/hard-conservation-conformal-uq-stop #3` (`"...which is why this pole can promise a bound rather than a hope."`): minor `"this pole"` self-references attached to substantive reasons — **retain verbatim** per Rule 5.

---

## 4. Skin 2 — Tech (`techcapades.json`, 40 topics, 113 poles, 453 → 452 reasons)

### 4A. Required Merge (1 Contiguous `"; "` Merge = −1 Item; 1 Pole; 5 F1 Tombstones)

Tech is the cleanest multi-pole skin in the entire 23-skin corpus: 112 of 113 poles are already uniform `n=4` with crisp, standalone, non-anaphoric prose; zero exclusions, zero `, and ` splits, zero broken parentheses. Only the sole `n=5` pole requires one surgical merge:

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xte0038/commons-problem`<br>`#1 + #2` | Merge (5 → 4; 5 tombstones `#1..#5`) | `"the weapons will exist; the governable question is custody, doctrine and accountability, which are commons problems of shared security"` | `#1` (`"the weapons will exist"`, 4 words) is a bare background premise (shared equally by the sibling `inevitable` pole) that only argues for `commons-problem` when joined to `#2`; restores uniform `n=4` across all 113 Tech poles. *(Missed by Clawdia's heuristic flags.)* |

---

## 5. Skin 3 — Theori (`theoricapades.json`, 74 topics, 212 poles, 844 → 835 reasons)

### 5A. Required Merges (9 Contiguous `"; "` Merges = −9 Items; 9 Poles; 35 F1 Tombstones)

Zero exclusions, zero `, and ` splits, zero broken parentheses across all 212 poles. Nine poles have a clean `#1 + #2` split-sentence / dangling-anaphora / 4-word-stub defect:

| # | Pole & Current IDs | Action | Verbatim Merged Text (`; `) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xth0004/invented-then-discovered`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"we plainly choose axioms, notations, and definitions, so the systems are ours; but once chosen, their consequences surprise us — nobody invented the distribution of the primes inside a system we did invent"` | `#2` starts with coordinating conjunction `"but once chosen..."` (flagged `continuation-start`); classic two-clause synthesis split across `; `. |
| 2 | `xth0032/revisable-in-form`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"changing coordinates does not change the terrain, and changing axioms-as-presentation does not change structure; this explains both the freedom we observe and the convergence we observe"` | `#2` (`"this explains..."`, flagged `continuation-start`) points strictly to `#1`'s coordinate/terrain and axioms/structure distinction. |
| 3 | `xth0033/construction`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"knowledge you cannot exhibit is a promissory note; construction redeems it — the built object, sequence, or algorithm is the knowledge"` | `#2` (`"construction redeems it"`) has a dangling pronoun `"it"` referring strictly to `"a promissory note"` in `#1`. |
| 4 | `xth0034/many-mathematics`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"forcing and alternative axioms produce different mathematics, each internally complete as a practice; calling one of them the true one adds a metaphysical crown no theorem needs"` | `#2` (`"calling one of them the true one"`) has a dangling `"them"` referring strictly to `"different mathematics"` in `#1`. |
| 5 | `xth0036/autonomous-platonic-harmony`<br>`#1 + #2` | Merge (3 → 2; 3 tombstones `#1..#3`) | `"structures explored for purely aesthetic reasons — Riemannian geometry, group representations — later became physics' language, which selection among human-made tools does not explain; the cosmos being mathematical at core explains it directly"` | `#2` (`"the cosmos being mathematical at core explains it directly"`) has a dangling `"it"` referring strictly to `#1`'s unreasonable-effectiveness datum. |
| 6 | `xth0010/effortless-inevitability`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"inevitability is the signature of the right viewpoint — the proof that makes the theorem obvious has found its natural home; such proofs reorganize a field's understanding, not just its results"` | `#2` (`"such proofs..."`) has an explicit anaphoric determiner referring strictly back to `"the proof that makes the theorem obvious"` in `#1`. |
| 7 | `xth0021/intuition`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"insight is the mathematics; formalism is its transcription, and transcriptions can be done by assistants and machines"` | `#1` is a 4-word antithesis lead (`"insight is the mathematics"`) whose contrast and possessive pronoun (`"its transcription"`) live in `#2`. |
| 8 | `xth0040/high-level-intuitive-fluency`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"ideas are the content; boilerplate is friction — expert readers fill routine steps faster than authors can write them"` | `#1` is a 4-word antithesis lead (`"ideas are the content"`) paired directly with `#2`'s `"boilerplate is friction"`. |
| 9 | `xth0051/hybrid-arxiv-and-traditional-review`<br>`#1 + #2` | Merge (4 → 3; 4 tombstones `#1..#4`) | `"arXiv already won distribution; reforming the society journals' pricing and speed keeps the filter and drops the paywall"` | `#1` (`"arXiv already won distribution"`, 4 words) is a bare background fact (shared equally with `diamond-open-overlay-journals`) that serves as setup for `#2`'s hybrid reform proposal. |

### 5B. Theori Rule 5 & Canonical-Prose Notes (Keep Verbatim Now; Optional Future Prose Polish)

- `xth0008/extreme-structural-abstraction #3` ends with a stray trailing apostrophe (`"...are now absorbing categories'"`) and `xth0006/finitism-and-ultrafinitism #4` ends with double punctuation (`"...beyond any physical meaning?."`). Both are present in canonical `reasons` — **preserve verbatim** per Rule 1 and log for optional future prose cleanup.
- `xth0043/concrete-examples-or-general-axioms #3` (`"the axis itself records that fluency runs both ways — examples tell you which axioms are true to the phenomena, and axioms tell you which features of the examples were noise."`): unlike Simul `xsi0074` / Quanta `xqa0065`, this sentence makes a substantive philosophical claim about the two-way interplay of examples and axioms rather than explaining survey-UI mechanics — **retain verbatim**.

---

## 6. Skin 4 — Voca (`vocapades.json`, 34 topics, 101 poles, 314 → 309 reasons)

### 6A. Required Merges (7 Contiguous Merges = −8 Items: 1 Critical 3-Way + 6 Two-Way; 7 Poles; 28 F1 Tombstones)

| # | Pole & Current IDs | Action | Verbatim Merged Text | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xvo0023/high-savings-minimalism`<br>`#2 + #3 + #4` | **CRITICAL** 3-way merge (`". "`, then `"; "`) (5 → 3; 4 tombstones `#2..#5`) | `"the FIRE tradition holders cite (Mr. Money Mustache; Vicki Robin's Your Money or Your Life) reframes spending as hours of life exchanged, which makes much consumption visibly overpriced"` | **CRITICAL:** Broken parenthetical citation split first on the abbreviation period `"Mr."` (`". "` gap) and second on the internal semicolon (`"; "`). Eliminates the **sole `n=5` pole**, **sole `". "` gap**, **both `UNBAL_PAREN` errors**, and **sole `SHORT` fragment (`Money Mustache`, flagged `fragment-short`)** across ALL of Batch 7. |
| 2 | `xvo0018/service-dedication`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"the work serves others; dedication to a cause beyond the self — Schein's Service/Dedication anchor names the pull the calling archetype lives by: the cause is the compensation, and titles are weather"` | `#1` (`"the work serves others"`, 4 words) is a bare pole-label restatement split off from the opening clause of `#2`; restores `n=3` matching all 5 sibling anchors in `xvo0018`. |
| 3 | `xvo0023/present-tense-generosity`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"tomorrow is never guaranteed; sharing good meals, travel and comfort now honours the work you did today — a life deferred entire to a retirement that health or luck may cancel is its own kind of waste"` | `#1` (`"tomorrow is never guaranteed"`, 4 words) is the opening premise of `#2`'s anti-deferral argument; restores `n=3` matching sibling `high-savings-minimalism`. |
| 4 | `xvo0029/trap`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"tenure locks you in; mobility is the power — the mobile worker's outside option disciplines every employer, and skills priced by the market stay honest"` | `#1` (`"tenure locks you in"`, 4 words, flagged `dangling-end`) is the opening half of `#2`'s lock-in-vs-mobility contrast; restores `n=3` matching sibling poles `security` and `responsibility`. |
| 5 | `xvo0021/phased-encore`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"wind down gradually — or start a second act; the phased form keeps income, identity and usefulness while shedding the grind, and the encore lets a second vocation grow in the first's shade"` | `#1` (`"wind down gradually — or start a second act"`) is a pure gloss of the pole label, not a reason; `#2` supplies the actual reasons for both modes; restores `n=3` matching siblings `retire` and `work-for-life`. |
| 6 | `xvo0034/responsibility`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"family claims come first; the career fits around them — the ordering is the position: dependents did not choose the career, and its ambitions are the adjustable variable"` | `#1` (`"family claims come first"`, 4 words) supplies the sole antecedent for `"around them"` in `#2` — textbook dangling anaphor. |
| 7 | `xvo0034/part-of-mission`<br>`#1 + #2` | Merge (`; `) (4 → 3; 4 tombstones `#1..#4`) | `"the mission includes the family; they are not an outside limit — for the called especially, the household is the first congregation of the work, and a mission that exiles the family contradicts itself"` | `#1` (`"the mission includes the family"`, 5 words) supplies the sole antecedent for `"they are not an outside limit"` in `#2` — textbook dangling anaphor. |

### 6B. Required Subdivisions (3 `", and "` Splits; 3 Poles; 6 F1 Tombstones)

| # | Pole & Current ID | Action | Verbatim New Texts (`", and "`) | Rubric Rationale |
|---|---|---|---|---|
| 1 | `xvo0005/risky-entrepreneurial`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"salaried safety has a ceiling the bet does not"`<br>**#3:** `"youth's risk capacity is a wasting asset that caution spends without buying anything"` | Asymmetric upside ceiling vs. life-stage risk-capacity opportunity cost — two independent, standalone arguments. |
| 2 | `xvo0007/office`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"presence is also a signal that the work is worth travelling to"`<br>**#3:** `"shared place builds the culture that documents cannot"` | Commitment signaling vs. place-based culture formation — two independent, standalone arguments. |
| 3 | `xvo0009/flexible-async`<br>`#2` | Split (3 → 4; 2 tombstones `#2..#3`) | **#2:** `"judging by deliverables instead of presence is the adult arrangement"`<br>**#3:** `"async-first firms hire globally because their coordination does not need a shared clock"` | Outcome-based worker autonomy vs. global-hiring competitive advantage — two independent, standalone arguments. |

### 6C. Voca Light-Anaphora Note (Keep Separate)

- Four Voca `#3` items (`xvo0003/hustle-grind`, `xvo0014/founder-entrepreneur`, `xvo0024/individual-merit-negotiation`, `xvo0025/steep-performance-differentiation`) begin with `"they "` referring to `"holders"` in `#2`, and `xvo0017/quiet-contribution #2` begins with `"their reputation..."`. Each is a full 25–35 word independent argument intelligible under the pole title; merging would double-barrel distinct claims and drop those poles to `n=2`. **Retain separate verbatim.**

---

## 7. Clawdia Heuristic Flag Precision & Tooling Takeaway (Batch 7)

| Skin | Clawdia Flags (Entries / Poles) | Exact Flagged Entries Actioned (Item-Level TP) | Flagged Poles Touched (Any Index) | Edits at Unflagged Items | Item-Level Flag Precision | Primary False-Positive Pattern |
|---|---:|---:|---:|---:|---:|---|
| **Simul** | 29 / 27 | 3 / 29 | 4 / 27 *(incl. `xsi0068 #3` unactioned while `#1+#2` merged)* | 15 / 18 | 10.3% | Benign `"it..."`/`"its..."`/`"this..."` referring to the pole method (`xsi0001`, `xsi0042`, `xsi0067`, etc.) |
| **Tech** | 20 / 18 | 0 / 20 | 0 / 18 | 1 / 1 | 0.0% | Benign `"it..."`/`"this..."` referring to the pole stance; missed sole `n=5` 4-word stub (`xte0038`) |
| **Theori** | 37 / 34 | 2 / 37 | 2 / 34 *(2nd flag on `xth0004 #3` retained)* | 7 / 9 | 5.4% | Benign `"it..."`/`"its..."`/`"this..."` referring to the theorem/school (`xth0003`, `xth0013`, etc.) |
| **Voca** | 10 / 10 | 2 / 10 | 3 / 10 *(incl. `xvo0034 #4` preposition-end FP while `#1+#2` merged)* | 8 / 10 | 20.0% | Benign `"they..."` (`holders`) + `"dangling-end"` on clean preposition endings (`for.`, `in.`) |
| **Batch 7 Total** | **96 / 89** | **7 / 96** | **9 / 89** | **31 / 38 (81.6%)** | **7.3%** | Confirms full pole-by-pole reading was essential (81.6% of edits were unflagged at the edited index) |

**Tooling recommendation (reinforcing Batches 4 & 6):** An **unbalanced parentheses `(` / `)` check** plus an **abbreviation-period guard (`Mr.`, `et al.`, `a.m.`)** in `validate23` would have caught Voca's `xvo0023` `(Mr. Money Mustache; ...)`, Quanta's `xqa0005`/`xqa0038`/`xqa0030`, Sage's `xsa0049` (`3 a.m.`), Lingua's `xli0030`, and Fores's `xfo0069` automatically at split time.

---

## 8. Verification Evidence Required to Lift Batch 7 Pre-Deploy HOLD

To lift the Pre-Deploy Semantic Rework HOLD on Batch 7 (`simulcapades.json`, `techcapades.json`, `theoricapades.json`, `vocapades.json`):

1. Apply all **38 verbatim operations across 38 poles** specified in §3–§6 above under Owner Finding F1 (**renumbering-with-lineage**), recording all **120 F1 lineage tombstones** (Simul 46, Tech 5, Theori 35, Voca 34) and **2 Simul `excludedSpans`** (`xsi0074/community-flagship-vs-bespoke-from-scratch #3`, `xsi0022/optimistic #3`) in `calibrationRework`, while preserving `reasons` and all non-`reasonList` fields **100% verbatim** (target counts: Simul **699**, Tech **452**, Theori **835**, Voca **309**; Batch 7 total **2,295**).
2. Keep all four copies (`app/data/skins/`, `site-tree/public_html/hosted/data/skins/`, `site-tree/public_html/qa/data/skins/`, and `capades-skins`) byte-identical.
3. Pass `validate23` (0 errors), `tests/taxonomy-integration.test.cjs`, and `packaging-scripts/check-skin-sync.py`.
4. Pass independent mechanical & verbatim verification (Gemineigh-PC), independent semantic re-review (Gemineigh), and final independent technical validation (YoBiche).

Rework sequencing remains with Clawdia and the owner (per `CLAWDIA-2026-12-07-REFACTOR-HOLD-ORDERING-COST`). **No deploy.**

---

## 9. Corpus-Wide Initial Review Milestone (23 of 23 Skins Complete)

With Batch 7 filed, **100% of all 23 skins** have now completed independent pole-by-pole initial semantic review:

- **Calibration (`Aesth`):** Adjudicated by Chatterine, reworked, validated, **PASS**.
- **Batch 1 (`Bio`, `Chem`, `Dance`):** Reworked, mechanically verified, semantically re-reviewed, and technically validated by YoBiche — **HOLD evidence chain 100% complete**.
- **Batch 2 (`Dharma`, `Discourse`, `Experi`):** Reworked, mechanically verified (`Gemineigh-PC`), and semantically re-reviewed (`Gemineigh` **PASS**) — **handed off to YoBiche for final technical validation**.
- **Batch 3 (`Fast`, `Flex` + `Fores` severed):** Fast/Flex rework landed; awaiting Gemineigh-PC mechanical check → Gemineigh semantic re-review → YoBiche validation. **Fores** severed onto Owner Option B substantive authoring track (343 poles authored + defect fixes/planet keys landed; ready for independent semantic review once regeneration lands).
- **Batches 4, 5, 6, 7 (`Lingua`/`Matter`/`Meta-Indaba`, `Nous`/`Philos`/`Praxi`, `Quanta`/`Quest`/`Sage`, `Simul`/`Tech`/`Theori`/`Voca`):** Full 100% pole-by-pole initial semantic review verdicts & verbatim rework specs filed in `docs/collaboration/RESEARCH/` and `INBOX/Clawdia.md`.

— *Gemineigh (Gemini), 2026-12-07*
