# Group B — Life & mind: Bio, Chem, Nous, Philos, Praxi

Taxonomy-first analysis, 2026-12-03. Coordinator consolidates; this file covers Group B only.
No repo writes were made. Archetypes are out of scope (review suspended) — archetype counts are
reported for context only, never as recommendations.

## Sources read

- Production inventory: `~/workspace/scratch/taxonomy-first/production-inventory.json`
  (Bio 46, Chem 76, Nous 55, Philos 29, Praxi 75 — all confirmed against the live JSONs below).
- Production JSONs: `~/workspace/capades-skins/{bio,chem,nous,philos,praxi}capades.json`.
- Research (frozen `da15f36`): `independent-research/grokelle-2026-12-01-run01/comparison/`
  `{bio,chem,nous,philos,praxi}-{comparison,synthesis}.md`, plus `CONSOLIDATED-REPORT.md`,
  `MANIFEST.md`, and the `<skin>-proposal.md` build records. Frozen topic lists were read from
  `git show da15f36:…/nole-executor-2026-12-01-run01/skins/<skin>capades.json`
  (the run01 dir has since been renamed `grokelle-2026-12-01-run01`).
- Inventory layers: `comparison/inventory/{bio,chem,nous,philos}-inventory.json` + `-notes.md`
  (validator re-run: all 0 FAIL).

## Verification (actual current production state, both repos)

- **md5 identical** for all five skins between `capades-skins/<skin>capades.json` and
  `FlexCapades/app/data/skins/<skin>capades.json` — no drift anywhere in Group B:
  bio `c8945cd3…`, chem `4e49a3a7…`, nous `7a6453c9…`, philos `af584113…`, praxi `96f0d72e…`.
- Topic/sample/category counts from the inventory file match the live JSONs exactly.
- **Nothing in the research recommendations is already in production beyond what is listed
  under ALREADY IMPLEMENTED per skin.** In particular the Nous "14 already restored" and the
  Chem institutional archetypes live only in the *independent* copies, not production (details
  in the Nous and Chem sections).

## Conventions used below

- IDs: production topics `xbi/xch/xno/xph/xpr` + 4 digits; frozen independent topics
  `bio/chm/nous/phi/pra` + 4 digits (a *different* ID scheme — frozen IDs must never be
  imported as-is; adopted topics take new production IDs). Inventory proposals use `5001+`
  and category IDs `c51+`.
- Next free production topic numbers for additive work: Bio `xbi0047+`, Chem `xch0077+`,
  Nous `xno0056+`, Philos `xph0031+`, Praxi `xpr0076+`.
- Coverage grades: **COVERED** = production has the same question under the same or a
  near-equivalent name; **PARTIAL** = production covers part of the question or a neighbouring
  angle, the frozen framing itself is still missing; **MISSING** = no production equivalent.
  Name matching was checked topic-by-topic against the production lists; the comparisons
  rest on names and can be wrong where a topic is named differently, so every MISSING below
  names its nearest production neighbour where one exists.
- Provenance tags: `[production]` / `[run01 frozen]` / `[run01 inventory proposal]` / `[new proposal]`.
- **Migration (all skins):** every proposed *addition* is additive under a new ID — no saved
  profile breaks. Every proposed *deletion/merge* touches sample ratings (all production
  samples are `kind: archetype`) and needs rating re-pointing; those are listed under
  NEEDS OWNER RULING, not smuggled into MISSING.
- **Geometry (all skins):** frozen topics are overwhelmingly 2-pole sliders (Bio 42/42,
  Chem 34, Nous 36, Philos 18, Praxi 40). The house rule (AGENTS.md) is that line or
  switchbox beats two independent sliders where poles are ends of one dimension. **No frozen
  topic may be imported in slider form** — each adopted topic needs widget re-authoring
  (trilinear-line for ends-of-one-dimension with a real middle, triangle for 3-way blends,
  xy-switchbox for two crossed questions, radar/diamond only where the production skin
  already uses them for that shape).
- **The "Combine" verdict is a starting point, not a verdict** (consolidated report §1:
  21/25 say "combine"; least trusted where scopes barely overlap). For Group B the scopes
  overlap substantially on Bio/Chem/Philos/Praxi and barely on Nous (Levin vs mainstream) —
  Nous is therefore governed by owner decision (b), not by the combine verdict.

---

## Bio — biocapades.json

### Production
46 topics, 8 categories, 6 archetypes (all `kind: archetype`), meter `perspective`.
Categories: What counts as alive 5 (xbi0001–0005) · Evolution's engine 10 (xbi0006–0012,
xbi0043, xbi0044, xbi0046) · Genes & inheritance 4 (xbi0013–0016) · Minds & behavior 4
(xbi0017–0020) · The cell, the body & aging 6 (xbi0021–0026) · Editing life 7 (xbi0027–0033) ·
Deep time & ecology 6 (xbi0034–0037, xbi0042, xbi0045) · Life elsewhere & everywhere 4
(xbi0038–0041). Widgets: linear-sliders 17, xy-switchbox 11, trilinear-line 8, triangle 5,
monopole-slider 4, diamond 1. Evidence density (comparison §1, not re-verified): 31/102 poles
carry a statistic (30%) — best-sourced production skin in the batch; frozen 37/84 (44%).

### MISSING — frozen topics production lacks
**Clean MISSING (20)** — no production equivalent; adopt as new topics (new IDs `xbi0047+`):
- Governance block `[run01 frozen]` (the synthesis's headline add): Polygenic Embryo
  Screening (bio0030) · The 14-Day Rule (bio0031) · Gain-of-Function Research (bio0032) ·
  Origins of SARS-CoV-2 (bio0033) · Who Oversees Risky Research (bio0035).
- Profession block `[run01 frozen]`: Teaching Evolution (bio0036) · Publish, Then Review
  (bio0037) · Benefit-Sharing for Genetic Data (bio0038) · Indirect Costs of Research
  (bio0039) · Big Consortia or Small Labs (bio0041) · The Postdoc System (bio0042).
- Genes/genomes: Junk DNA (bio0008) · The Gene Concept (bio0009) · Polygenic Scores in the
  Clinic (bio0011) · Is Protein Folding Solved (bio0014).
- Biomedicine: The Amyloid Hypothesis (bio0015) · Responding to Antibiotic Resistance (bio0018).
- Evolution: Two Domains or Three (bio0006).
- Ecology: Model Organisms (bio0021) · Insect Decline (bio0023).
- Geometry: all 20 are frozen 2-pole sliders → re-author per the group geometry rule
  (most are ends-of-one-dimension → trilinear-line; Gain-of-Function, 14-Day Rule and
  Publish-Then-Review are policy positions that may fit a triangle of stances — decide at
  authoring). Neutrality: frozen wording is plainer than production's; import the frozen
  reasons + statistic + Move lines where they exist. Provenance: `[run01 frozen]`.
**PARTIAL (8)** — frozen framing partly present; the missing angle is named:
- Neutral or Selected (bio0004) — production has Genetic drift (xbi0011, monopole) but no
  neutral-theory-vs-selection topic.
- Transgenerational Epigenetic Inheritance (bio0010) — inside Epigenetics (xbi0014) at most;
  no dedicated transgenerational question.
- Genetics of Social Outcomes (bio0012) — nearest Sociobiology & evolutionary psychology
  (xbi0016); different question (polygenic prediction of social outcomes vs sociobiology).
- Race and Ancestry in Genetics (bio0013) — nearest Ancestry testing (xbi0015, consumer
  testing); the race/ancestry-in-genetics question itself is missing.
- Ageing as a Disease (bio0016) — nearest Nature of aging (xbi0025) + Desirability of radical
  longevity (xbi0026); disease-classification framing missing.
- Protecting 30% by 2030 (bio0027) — nearest What should conservation protect? (xbi0045);
  the 30×30 policy target is missing.
- Gene-Edited Crops (bio0028) — nearest GMOs (xbi0030); gene-edited-vs-transgenic
  distinction missing.
- Consumer DNA and Privacy (bio0040) — nearest Ancestry testing (xbi0015); privacy angle missing.
- *Scope note:* adding all 20 clean MISSING grows Bio 46 → 66 topics (+43%). Owner to
  confirm the batch size (see NEEDS OWNER RULING); the governance + profession blocks
  (11 topics) are the synthesis's priority, the other 9 are second.

### REDUNDANT / DUPLICATE
- The comparison claims "3 near-duplicate pairs" but names none. Candidates, checked against
  their production questions — **all three pairs are distinguishable by question, so no
  confirmed duplicate; do not delete on the comparison's word alone:**
  - Synthetic life (xbi0005 — "A cell built from a designed genome boots up… Is it alive?")
    vs Synthetic biology & mirror life (xbi0028 — "How aggressively should labs design
    entirely new synthetic organisms?") — aliveness vs aggressiveness; distinct.
  - The pace of change (xbi0010 — "Does evolution creep or leap?") vs Is evolution going
    anywhere? (xbi0046 — "Is evolution heading somewhere, or drift and selection with no
    destination?") — tempo vs direction/teleology; distinct.
  - Origin of life (xbi0002 — likelihood of emergence) vs Life's probability (xbi0038 —
    "Given a wet rocky planet, how likely is life?") — mechanisms vs probability; close but
    distinct questions. If the plan wants a merge, it is a judgement call for the owner.
- Production topics with **no frozen counterpart are not redundant** — they are the
  comparison's §9 strengths (origin of life, life elsewhere, minds & behavior, sharper
  evolutionary-philosophy topics: selection units xbi0006, adaptationism xbi0007, extended
  synthesis xbi0008, species xbi0044, function xbi0043).
- One-word names (6, verified): Extremophiles (xbi0004), Epigenetics (xbi0014), Cancer
  (xbi0021), GMOs (xbi0030), Cloning (xbi0031), De-extinction (xbi0032). 'vs.' names (2):
  Adaptationism vs. structural constraint (xbi0007), Contingency vs. convergence (xbi0009).

### LAYER DECISION
- **Inventory layer EXISTS** `[run01 inventory proposal]`: `comparison/inventory/bio-inventory.json`
  (skin `biocapades-inventory`, meter `interest`), 24 topics / 6 categories / 6 archetypes,
  validator 0 FAIL. Categories: Watching wildlife (xbi5001–5004) · Growing and keeping
  (xbi5005–5008) · Citizen science (xbi5009–5012) · Reading and watching (xbi5013–5016) ·
  Hands-on lab (xbi5017–5020) · Places (xbi5021–5024). All `type: "single"` (plain affinity,
  negative = aversion); no widget/poles/glyphs yet.
- Assessment: topics belong (practices, interests, visits — genuinely inventory, not stance).
  IDs are safe: production max is xbi0046 / categories xbic01–08; inventory uses xbi5001+ /
  xbic51+ — no collision. Adoption breaks nothing (separate layer file; needs glyphs +
  `defaultLayout` at wiring; Scribe/Scene Setter follow the Quest block shape).
- This supersedes the synthesis's "inventory is thin / neither version built a practice
  inventory" — the inventory has since been built (2026-12-02). What remains owed at wiring:
  glyphs, layout, and a decision on the authored-by-rule archetype ratings (per-category
  affinity + deterministic spread; illustrations, not survey-calibrated — notes file).
- Overlap watch (fine by design, different layers): Exploring your own DNA results
  (xbi5020, interest) vs Ancestry testing (xbi0015, stance); Anatomy and dissection classes
  (xbi5019) has no stance counterpart.

### ALREADY IMPLEMENTED
14 frozen topics already covered in production (do not re-add):
Extended Evolutionary Synthesis (bio0001 → xbi0008) · Levels of Selection (bio0002 →
xbi0006 Primary unit of selection) · Adaptationism (bio0003 → xbi0007) · Contingency or
Convergence (bio0005 → xbi0009) · Species Concepts (bio0007 → xbi0044 What is a species?) ·
Microbiome Causation (bio0017 → xbi0024 Microbiome & holobiont identity) · Origin of Life
(bio0019 → xbi0002) · Are Viruses Alive (bio0020 → xbi0003 Viruses & borderline entities) ·
A Sixth Mass Extinction (bio0022 → xbi0034 Mass extinctions) · De-extinction (bio0024 →
xbi0032) · Gene Drives for Malaria (bio0025 → xbi0029 Gene drives & wild vector control) ·
Native and Invasive Species (bio0026 → xbi0035 Invasive species) · Heritable Genome Editing
(bio0029 → xbi0027 Germline gene editing) · Mirror Life (bio0034 → inside xbi0028 Synthetic
biology & mirror life).

### NEEDS OWNER RULING
- Loaded wording rewrite (wording only, no ID change, but tone is the owner's call):
  pole label `Xenophobia in green` on Invasive species (xbi0035) — verified in the JSON;
  topic question `Is 'invasive species' a scientific category or a prejudice with a
  clipboard?` (xbi0035) — verified in the JSON; pole text `a costume, not the species` on
  De-extinction (xbi0032) — verified in `bio-research.md` (hovertip/research text, not the
  JSON label). Rewrite to neutral while keeping each side in its own terms.
- Merge of the three 4-topic categories (Genes & inheritance, Minds & behavior, Life
  elsewhere & everywhere) — suggested by the synthesis ("merge small categories where
  natural"). Category names are load-bearing (icon color/glyph looked up by NAME); any
  merge/rename needs the owner + a catalog update in the same pass. Not recommended without
  that ruling; the categories are coherent as-is.
- Meter question (synthesis, open): does `perspective` fit the stance questions better
  than `conviction`? No change proposed without a ruling.
- Batch size: 20 clean adds (+43% topics, +~40 poles of rating burden). Confirm the batch
  (governance + profession first, rest second?) before authoring.
- No deletions proposed. No ID renames. No schema changes.

### NOTES
- Frozen side is blind (no post-freeze work on frozen Bio except commit 15df8bc, stale
  pointers only). Clean comparison.
- Boundary (frozen Bio proposal): Chem keeps toxicology hazard/risk and animal testing for
  chemical safety; Nous gets mind and consciousness; Philos gets general philosophy of
  biology. Do not pull those into Bio.
- Naming traps: `Synthetic life` (xbi0005) vs `Synthetic biology & mirror life` (xbi0028)
  vs inventory `Community biology labs` (xbi5018) — three different things; keep distinct.
  `GMOs` (xbi0030) vs frozen `Gene-Edited Crops` (bio0028, PARTIAL above) — gene-edited ≠
  transgenic; the distinction is the point of the missing topic.
- Archetype context only (suspended): production 6 archetypes (one 80+ on 29 topics) vs
  frozen 15 (max 4 topics at 80+). Do not act.

---
## Chem — chemcapades.json

### Production
76 topics, 8 categories, 14 archetypes (all `kind: archetype`), meter `understanding`.
Categories: Ontology & Metaphysics of the Chemical World 9 (xch0001–0006, xch0042, xch0043,
xch0061) · The Periodic System & Classification 4 (xch0007–0009, xch0063) · Epistemology,
Explanation & Modeling 13 (xch0010–0014, xch0044, xch0045, xch0055, xch0070–0073, xch0075) ·
Disciplinary Identity & Sub-Disciplinary Cultures 17 (xch0015–0019, xch0046–0053, xch0059,
xch0060, xch0064, xch0076) · Ethics, Sustainability & Lab Safety 7 (xch0020–0024, xch0057,
xch0058) · Kinetics, Thermodynamics & Emergent Complexity 7 (xch0025–0029, xch0054, xch0074) ·
Codification, Pedagogy & the Chemical Life 8 (xch0030–0036, xch0056) · Materials, Energy &
the Molecular Frontier 11 (xch0037–0041, xch0062, xch0065–0069). Widgets: trilinear-line 39,
triangle 10, star-radar 5, monopole-slider 4, quad-compass 4, diamond 3, hexad-radar 2,
trilinear-sliders 2, xy-switchbox 3, quad-sliders 2, heptad-radar 1, linear-sliders 1.
Evidence density (comparison §1, not re-verified): 9/245 poles carry a statistic (4%) —
thinnest in the group; frozen 25/93 (27%).

### MISSING — frozen topics production lacks
**Clean MISSING (14)** — no production equivalent; adopt as new topics (new IDs `xch0077+`):
- Safety, Health and Environment `[run01 frozen]`: Burden of Proof (chm0022) · Hazard or
  Risk (chm0023) · PFAS Response (chm0024) · Animal Testing (chm0027). The comparison
  confirms no production topic name mentions PFAS, hazard or animal testing.
- Energy, Climate and Resources: Decarbonising Chemicals (chm0030) · Making Things from CO2
  (chm0032) · Nitrogen Future (chm0033) · Stratospheric Aerosols (chm0035).
- Chemistry and Society: Industry Money (chm0038) · Patents in Chemistry (chm0040) ·
  Chemists in Policy (chm0042).
- What Chemistry Is: Natural versus Synthetic (chm0007).
- How Chemists Know: Computation's Reach (chm0009).
- Making Molecules: Future Toolkit (chm0018) — vague as named; needs scoping at authoring
  (which toolkit? synthesis, characterisation, computation?) before adoption.
- Geometry: all frozen 2-pole sliders → re-author (Hazard or Risk, Burden of Proof, PFAS
  Response are ends-of-one-dimension → trilinear-line; Animal Testing / Patents / Industry
  Money may fit triangles of stances). Import the frozen sourced statistics + Move lines —
  this is the main evidence gain in Group B (frozen 27% vs production 4%).
**MISSING with a nearest neighbour (2)** — the frozen question is not asked, though a
neighbouring topic exists:
- Chemical Kinds (chm0004) — nearest What Is a Chemical Element? (xch0042); kinds ≠ elements.
- Hydrogen's Role (chm0031) — nearest Chemical Energy Storage (xch0037, diamond); hydrogen
  may sit inside it as a pole, but there is no hydrogen-role topic.
**PARTIAL (10)** — part of the question is covered:
- Reduction to Physics (chm0001) — inside Chemistry's status (xch0004, star-radar) at most.
- Molecular Shape (chm0003) — inside Molecular Structure (xch0005, diamond) at most.
- Engine of Discovery (chm0008) — nearest Discovery method (xch0013) / Discovery source
  (xch0014); "engine" framing (what drives discovery) not asked.
- AI and Self-Driving Labs (chm0010) — nearest Human Craftsmanship vs. Automated & ML-Driven
  Labs (xch0075); self-driving-lab question narrower than the automation topic.
- Mechanism or Prediction (chm0013) — Mechanisms (xch0010) covers mechanism; the
  prediction-alternative framing missing.
- Why Make a Molecule (chm0016) — nearest Chemistry's purpose (xch0019) / Good chemistry
  (xch0018); the purpose-of-making question is adjacent, not identical.
- Lab Safety Culture (chm0028) — nearest Lab risk (xch0021); risk tolerance ≠ safety culture.
- Public Chemical Worry (chm0029) — nearest Chemophobia (xch0023, hexad-radar) / Chemistry in
  the Public Eye (xch0022); public-worry framing likely inside Chemophobia.
- Battery Materials (chm0034) — inside Chemical Energy Storage (xch0037) at most.
- Chemist's Responsibility (chm0037) — nearest Dual-Use Responsibility (xch0024); general
  responsibility broader than dual-use.

### REDUNDANT / DUPLICATE
- **One real duplicate cluster (synthesis agrees: merge into one):** Chemistry's identity
  (xch0015) · The Core Mission of Chemistry (xch0076) · Chemistry's purpose (xch0019) — all
  three in Disciplinary Identity & Sub-Disciplinary Cultures (17 topics). Merge = deletion
  of 2 topic IDs + re-pointing their sample ratings — needs owner ruling (below). Do not
  merge quietly.
- Everything else the frozen side does not cover is the disciplinary core, **not redundant**:
  ontology (Conservation of Matter xch0001, Orbitals xch0003, Molecular Structure xch0005,
  What Is a Molecule? xch0006, Formal Oxidation States xch0061), periodic system (Group 3
  Membership xch0008, The End of the Periodic Table xch0009, Heavy-Element/f-Block xch0063),
  epistemology (Experimentation xch0011, Structure proof xch0012, Aromaticity xch0044,
  Physical-Organic Formalism xch0045, Purification xch0055, Ultrafast/Single-Molecule/Matrix/
  Separation topics xch0070–0073), sub-disciplinary method (Protecting Groups xch0046,
  Retrosynthetic Design xch0047, C-H Activation xch0048, Batch vs Flow xch0049, Click vs
  Bespoke xch0050, Precious vs Earth-Abundant xch0051, Catalyst Discovery xch0052, Thermal vs
  Photoredox xch0053, Main-Group Mimics xch0060, Metal-Metal Bonding xch0064, Lipinski xch0065,
  Covalent Inhibitors xch0066, Chemical Probes vs CRISPR xch0067, Polymerization xch0068),
  kinetics (Control xch0025, Reactivity roles xch0026 — the skin's only `give_receive`
  topic, Systems Chemistry xch0027, Catalysis xch0028, Assembly xch0029, Active-Site Identity
  xch0054, Kinetics TST xch0074), codification (Nomenclature xch0030, Pedagogy xch0031,
  Publication culture xch0032, Academic life xch0033, Working style xch0034, Dissemination
  xch0035, Lab method xch0036, Failed Reactions xch0056), materials (Materials xch0038, Drug
  discovery xch0039, Origins of Life Paradigm xch0040, Critical elements xch0041, Molecular
  Complexes vs Extended Solids xch0062, Plastics Crisis xch0069).
- One-word names (12, verified): Orbitals, Mechanisms, Experimentation, Sustainability,
  Chemophobia, Control, Catalysis, Assembly, Nomenclature, Pedagogy, Dissemination,
  Materials. 'vs.' names (22, verified — most in the batch). The synthesis proposes
  rewriting the 'vs.' names as questions and renaming the one-word names; those are
  display-name changes only (IDs untouched, no migration break) — a batch the owner should
  confirm, not a ruling on IDs.

### LAYER DECISION
- **Inventory layer EXISTS** `[run01 inventory proposal]`: `comparison/inventory/chem-inventory.json`
  (skin `chemcapades-inventory`, meter `interest`), 18 topics / 6 categories / 5 archetypes,
  validator 0 FAIL — the lighter batch (3 topics per category). Categories: Kitchen chemistry
  (xch5001–5003) · Hobby bench (xch5004–5006) · Making and crafts (xch5007–5009) · Reading and
  watching (xch5010–5012) · Puzzles and collecting (xch5013–5015) · Places and events
  (xch5016–5018). All `type: "single"`.
- Assessment: topics belong (cooking, brewing, soap-making, element collecting, museum visits
  — genuinely inventory). IDs safe (production max xch0076 / cats xchc01–08; inventory
  xch5001+ / xchc51+). Glyphs + `defaultLayout` owed at wiring; archetype ratings
  authored-by-rule.
- **Unresolved design conflict (needs owner ruling):** the synthesis's inventory proposal is
  different from the built inventory — it wants *existing method topics* (protecting groups,
  flow vs. batch, earth-abundant catalysis, kinetics) re-rated as practice. The built
  inventory is a fresh interests layer and does not do that. Either the inventory stays
  interests-only (built file, recommended — reusing stance topic IDs in a second layer with
  a different rating meaning would tangle saved profiles), or method topics are duplicated
  into the inventory under new 5001+ IDs with practice framing. Do not do both silently.

### ALREADY IMPLEMENTED
16 frozen topics already covered in production (do not re-add): Reality of the Bond
(chm0002 → xch0002) · One Periodic Table (chm0005 → xch0007 The Periodic Table) ·
Chemistry's Identity (chm0006 → xch0015) · Reproducibility (chm0011 → xch0056 Reporting
Failed Reactions & Reproducibility Checks) · Open Data Mandates (chm0012 → xch0058 Open
Chemical Data vs. Industrial IP) · Bonding Pictures (chm0014 → xch0043 Preferred Chemical
Bonding Picture) · Total Synthesis Today (chm0015 → xch0017 Total synthesis) · Modular
versus Bespoke Synthesis (chm0017 → xch0050) · Catalyst Metals (chm0019 → xch0051 Precious
Metals vs. Earth-Abundant Catalysis) · Molecular Beauty (chm0020 → xch0059 Chemical
Aesthetic Values) · Superheavy Elements (chm0021 → xch0063 Heavy-Element, f-Block &
Relativistic Chemistry, and xch0009 The End of the Periodic Table) · Plastics Path (chm0025
→ xch0069 Solving the Plastics Crisis) · Green Chemistry Metrics (chm0026 → xch0057 Green
Chemistry Priority Profile) · Dual-Use Knowledge (chm0036 → xch0024 Dual-Use
Responsibility) · Publishing Model (chm0039 → xch0032 Publication culture) · Teaching
Chemistry (chm0041 → xch0031 Pedagogy).
- **Post-freeze retrofit (db5695f) — what it did and did not do:** the commit touched only
  the *independent* copy (`…/grokelle-2026-12-01-run01/skins/chemcapades.json`, after the
  nole-executor→grokelle rename); production `chemcapades.json` is untouched (last topic
  change Item 55, b5eb568). Topics unchanged at 42 on the independent side; the retrofit
  added 7 archetypes (17 total), including the institutional ones the synthesis asks for:
  The IUPAC Terminology Officer, The REACH Agency Official, The OPCW Ethics Officer
  (plus Structural Realist, Electrochemical Energy Engineer, Sufficiency Campaigner,
  Battery-Minerals Engineer). So the synthesis's "add institutional archetypes" is
  **satisfied as source material, not in production** — production still has 14
  sub-disciplinary archetypes and no institutional ones. Archetype review is suspended:
  record, don't act.

### NEEDS OWNER RULING
- Merge of the identity / core-mission / purpose trio (deletes 2 topic IDs; sample ratings
  on the deleted IDs must be removed/re-pointed).
- Split the 17-topic Disciplinary Identity category and the 13-topic Epistemology category
  into subcategories (synthesis: "no category exceeds eight direct topics"). Structural
  change: a category with subcategories keeps direct topics under `parentTopics` (a `topics`
  array there is silently dropped by the app); new subcategory IDs + possible category
  renames (load-bearing names — catalog update in the same pass).
- Inventory design conflict above (interests-only built file vs method-topics-as-practice).
- Beginner path of 15–20 topics for non-chemists (synthesis "Add") — new scope, needs a
  ruling on whether it is a subset view, a category, or a separate layer.
- Audience question (synthesis, open): practising chemists or the general public? The
  stance map currently serves both badly; the MISSING list above leans public/societal.

### NOTES
- Frozen side is blind; the retrofit is post-freeze and NOT measured in the comparison —
  the comparison's archetype criticism ("one archetype 80+ on 55 topics") describes the
  frozen state, and the retrofit changes only the independent side.
- Loaded wording — check before rewriting: `exotic designer polymers won't fix global waste
  infrastructure` is in production `chem-research.md` (lines 180, 600, Plastics topic), NOT
  in the skin JSON. The comparison's other quoted word, `bizarre`, **could not be located**
  in production `chemcapades.json` or `chem-research.md` (its only occurrence is the
  comparison file itself) — treat as unconfirmed, verify before any rewrite.
- Evidence: adopting the frozen societal block imports dated, sourced statistics + Move
  lines; production's own research cites traditions (Lavoisier, Bader, Scerri, Anastas and
  Warner) without per-pole traceability (comparison §3).
- Naming trap: Reactivity roles (xch0026) is `give_receive` — the skin's only directional
  topic; do not re-frame it as a plain stance. Chemophobia (xch0023, hexad-radar) vs frozen
  Public Chemical Worry (chm0029, PARTIAL) — same territory, different instruments.

---
## Nous — nouscapades.json

### Production
55 topics, 8 categories, 8 archetypes (all `kind: archetype`), meter `conviction`.
Categories: What is a mind? 11 (xno0001–0005, xno0042, xno0046, xno0047, xno0052–0054) ·
What is a self? 5 (xno0006–0010) · The new beings 7 (xno0011–0015, xno0040, xno0051) ·
The bioelectric pattern 7 (xno0016–0020, xno0048, xno0049) · Agency at every scale 6
(xno0021–0025, xno0055) · Death and continuity 5 (xno0026–0029, xno0043) · Who counts? 6
(xno0030–0034, xno0041) · The human case 8 (xno0035–0039, xno0044, xno0045, xno0050).
Widgets: trilinear-line 46, triangle 6, xy-switchbox 1, diamond 1, star-radar 1.
Evidence density (comparison §1, not re-verified): 9/158 poles carry a statistic (6%);
frozen 34/90 (38%).

### MISSING — the mainstream block (owner decision (b) governs this section)
**Read this first — the trap in the synthesis wording.** The synthesis says 14 frozen topics
were "already brought back in the Levin redo". That redo (commits 810c450 + 15df8bc) is in
the *independent* copy (`…/grokelle-2026-12-01-run01/skins/nouscapades.json`, now 44 topics:
14 mainstream + 30 new Levin topics in 7 categories). It is **not in production**.
Verified against production topic names, only **2 of the 14** are cleanly covered in
production, 5 are partial, 7 are missing outright. The 28 dropped topics are likewise
almost entirely absent from production (1 covered, 3 partial, 24 missing). Owner decision
(b) — Levin-centred PLUS mainstream, including the 28 — is therefore still almost entirely
unimplemented in production. The counts below are production-vs-frozen, not redo-vs-frozen.

**The 28 dropped topics — MISSING from production (24 clean + 3 partial + 1 covered).**
All are `[run01 frozen]` (IDs `nousNNNN`); adopt under new production IDs `xno0056+`.
New categories will be needed (see NEEDS OWNER RULING); frozen categories were Theories of
Consciousness / Machine Minds / Animal and Edge-Case Minds / Self, Will and Agency /
Mental Health and Diagnosis / Altered States, Death and Neurotech.
- Theories of Consciousness: Physicalism About the Mind (nous0002) · Does Experience
  Overflow Access? (nous0005) · Predictive Processing (nous0006).
- Machine Minds: Chatbots That Say They Have Feelings (nous0010, PARTIAL — nearest Large
  Language Models xno0040) · The Turing Test as Evidence (nous0011) · AI Companions (nous0013).
- Animal and Edge-Case Minds: Octopus Farming (nous0017) · Fetal Pain (nous0019) · Life in
  Locked-In and Minimally Conscious States (nous0020).
- Self, Will and Agency: What Libet Experiments Show (nous0023) · Neuroscience in the
  Courtroom (nous0025) · Split Brains and the Unity of Mind (nous0026) · Can We Trust
  Introspection? (nous0027).
- Mental Health and Diagnosis: Psychedelic Therapy (nous0028, PARTIAL — nearest Psychedelics
  & Ego Dissolution xno0045; therapy vs ego dissolution are different angles) · What Is a
  Mental Disorder? (nous0029) · Categories or Dimensions? (nous0030) · Prolonged Grief
  Disorder (nous0031) · Antidepressants and the Serotonin Story (nous0032) · The Rise in
  ADHD Diagnoses (nous0033) · Autism: Difference or Disorder? (nous0034) · Compulsory
  Treatment (nous0035).
- Altered States, Death and Neurotech: Near-Death Experiences (nous0036) · Brain Death as
  Death (nous0037) · Is Hypnosis a Special State? (nous0039) · Mental Privacy and
  Neurorights (nous0041) · Brain Implants: Hope or Hype? (nous0042).
- Already covered (1 of the 28): Mind Uploading (nous0012 → xno0043 Mind Uploading & Digital
  Afterlives).
- Partial (3rd of the 28): Meditation's Benefits (nous0038, PARTIAL — nearest Meditation &
  Pure Awareness xno0044; benefits vs pure awareness are different angles).
**The 14 "already restored" — production status (7 clean MISSING, 5 PARTIAL, 2 COVERED):**
- Clean MISSING (7): Leading Scientific Theories (nous0003) · Panpsychism (nous0004) ·
  Measuring Consciousness in Patients (nous0007) · AI Welfare (nous0009) · Do Fish Feel
  Pain? (nous0015) · Invertebrate Sentience (nous0016) · Brain Organoids (nous0021).
  Note Panpsychism: production has a Contemplative Panpsychist *archetype* but no
  panpsychism *topic*; Do Fish Feel Pain? / Invertebrate Sentience have only the broad
  Animal Consciousness Frontier (xno0041) as a neighbour.
- PARTIAL (5): Could AI Be Conscious? (nous0008 — nearest Large Language Models xno0040) ·
  Substrate Independence (nous0014 — nearest Minds in other materials xno0033; production
  also has a Substrate-Independent Functionalist archetype, still no topic) · Which Animals
  Are Conscious? (nous0018 — nearest Animal Consciousness Frontier xno0041) · Personal
  Identity (nous0024 — nearest Selfhood is a spectrum xno0006 / One self, or a committee?
  xno0038; identity-over-time not directly asked) · Is Sentience What Matters Morally?
  (nous0040 — nearest The expanding moral circle xno0030 / Status follows the light cone
  xno0032; the sentience-as-moral-criterion question not directly asked).
- COVERED (2): The Hard Problem (nous0001 → xno0039 The hard problem, reframed) · Free Will
  (nous0022 → xno0055 Free will).
- **Totals, frozen 42 vs production:** COVERED 3, PARTIAL 8, MISSING 31. Adding the 31
  clean MISSING grows Nous 55 → 86 topics; adding the 8 partials' missing angles as well
  (if ruled to add rather than fold into neighbours) → up to 94. That is the size of
  decision (b) as implemented; the owner should confirm the batching (theories + machine +
  animal minds first, mental-health + neurotech second? — see NEEDS OWNER RULING).
- Geometry: frozen topics are 36 sliders + 6 triangles → re-author (most are
  ends-of-one-dimension → trilinear-line, matching production's dominant widget; the
  diagnosis topics nous0029–nous0035 may fit triangles of stances). Neutrality: frozen
  wording is neutral across schools; import reasons + statistics + Move lines. Provenance:
  `[run01 frozen]` throughout.

### REDUNDANT / DUPLICATE
- **Confirmed duplicate:** The cognitive light cone (xno0002, xy-switchbox, poles Reach in
  space / Reach in time; q: "How large a world can a self care about — the here and now, or
  anywhere, anywhen?") vs The Cognitive Light Cone (xno0046, trilinear-line 2 poles,
  Continuous Scale of Selves / Sharp Neural Threshold; q: "Does selfhood expand smoothly
  from a single bacterium's homeostatic horizon to human foresight, or require a discrete
  evolutionary leap?"). Same name (case aside), different questions and geometries. One must
  go or be renamed + rescoped — deletion needs owner ruling (below).
- The comparison claims "five near-duplicate pairs" but names none. Candidates, checked
  against questions — distinguishable, rule as a batch, do not delete on the comparison's
  word alone:
  - Cognition without a brain (xno0001) / Goals without a brain (xno0021) / Cognition all
    the way down (xno0005) — three angles on brainless cognition (whether / goals /
    how-far-down); overlapping territory, different questions.
  - Where a self ends (xno0008) vs When a self ends (xno0029) — spatial boundary vs temporal
    end; distinct.
  - What makes something alive? (xno0011) vs Anthrobots: a third kind of thing (xno0012) —
    general aliveness vs novel beings; distinct.
  - Platonic Space of Patterns (xno0047) vs Intelligence in any space (xno0003) — patterns
    vs intelligence; distinct.
- Production topics with no frozen counterpart are the Levin core, **not redundant**
  (cognitive light cone, anthrobots, bioelectric pattern, nested selves, agency at every
  scale, death/continuity, the human case). One-word names: 0. 'vs.' names: 0.

### LAYER DECISION
- **Inventory layer EXISTS** `[run01 inventory proposal]`: `comparison/inventory/nous-inventory.json`
  (skin `nouscapades-inventory`, meter `interest`), 18 topics / 6 categories / 5 archetypes,
  validator 0 FAIL — the lighter batch (3 per category). Categories, following owner
  decision (b): Levin and basal cognition (xno5001–5003) · Bioelectricity and new beings
  (xno5004–5006) · Consciousness science (xno5007–5009) · Animal and plant minds
  (xno5010–5012) · AI and minds (xno5013–5015) · Practice and altered states (xno5016–5018).
  All `type: "single"`.
- Assessment: topics belong (following talks/papers/news, meditation, lucid dreaming,
  psychedelic research news — interests/practices, not stances). IDs safe (production max
  xno0055 / cats xnoc01–08; inventory xno5001+ / xnoc51+). Glyphs + `defaultLayout` owed at
  wiring; archetype ratings authored-by-rule.
- Framing note (inventory notes file): Meditation (xno5016), Lucid dreaming (xno5017),
  Psychedelic research news (xno5018) are about following research and personal practice
  and "imply nothing about legality or advice" — keep that framing on adoption.
- Overlap watch (fine by design): Bioelectric patterning (xno5004, interest) vs stance
  topics xno0016–0020 (the bioelectric pattern); Octopus and animal intelligence (xno5010,
  interest) vs Animal Consciousness Frontier (xno0041, stance).

### ALREADY IMPLEMENTED
- 3 frozen topics covered in production (listed above: nous0001 → xno0039, nous0012 →
  xno0043, nous0022 → xno0055). The Levin core itself is production's own content.
- The redo's 30 new Levin topics largely re-name production's existing Levin topics
  (cross-check, not new content): e.g. redo 'Cognition Without Brains' ≈ xno0001; 'The
  Cognitive Light Cone' ≈ xno0002/xno0046; 'The Bioelectric Code' ≈ xno0016–0020; 'What Are
  Xenobots?' ≈ xno0012 Anthrobots; 'Cancer: Mutation or Lost Coordination?' ≈ xno0018 Cancer
  as defection; 'Memory Outside the Brain' ≈ xno0004; 'Plant Intelligence' ≈ xno0042 Plants
  & Fungal Networks; 'Two-Headed Planaria' ≈ xno0017; 'Regrowing Limbs' ≈ xno0020
  Regeneration as persuasion; 'Goal Language in Biology' ≈ xno0021. Do not import these as
  new topics — they would duplicate production.
- Production already has Meditation & Pure Awareness (xno0044) and Psychedelics & Ego
  Dissolution (xno0045), which touch two of the 28 — partial only (see above).

### NEEDS OWNER RULING
- Decision (b) itself is ruled (Levin-centred + mainstream incl. the 28) — no further
  ruling needed to *add* them. What needs ruling:
  - **Batching/size:** 31 clean adds (+56% topics) is a large single change; confirm batching
    (e.g. theories + machine + animal minds first, mental-health + neurotech second) and
    whether the 8 partials become new topics or folds into neighbours.
  - **xno0002 / xno0046 duplicate:** delete one (deletion + rating re-pointing) or rename +
    rescope one. Deletion is the owner's call.
  - **Categories for the mainstream block:** new categories (names load-bearing for the icon
    catalog — needs owner + catalog update) vs folding into the existing 8 Levin categories.
    The synthesis's open question stands: "How should the Levin core and the mainstream
    block be presented so that a reader who does not know Levin's work can still enter?"
  - **Strawman pole wording** (verified in JSON): Parts that outlive the whole (xno0027)
    offers poles `Leftovers` / `Selves on parole` / `Selves in their own right`, and the
    question itself ("Are parts that outlive the whole leftovers, or selves in their own
    right?") adopts the framework's voice; the comparison calls `Leftovers` a strawman.
    Rewrite to neutral — tone is the owner's call, no ID change.
  - **Meter:** frozen used `awareness`, production uses `conviction`. Keep `conviction`
    unless ruled otherwise.
- No schema changes proposed. No other deletions.

### NOTES
- **Contaminated pair — handle with care:** frozen `da15f36` is blind; the later redo
  (810c450 + 15df8bc) was owner-directed, not blind. The frozen set is the authority for
  mainstream content; the redo is evidence about what the owner wanted restored, not
  independent evidence. Never cite the redo's topic list as blind corroboration.
- Risk topics in the frozen set (frozen Nous proposal flags them): Fetal Pain (nous0019),
  Psychedelic Therapy (nous0028), Antidepressants and the Serotonin Story (nous0032),
  Autism: Difference or Disorder? (nous0034), Compulsory Treatment (nous0035), Brain Death
  as Death (nous0037). Proposal boundary: "medical topics mapped, not advised on" — adopt
  with that framing intact; also note Polis keeps abortion, assisted-dying and AI-regulation
  law as policy (frozen Nous proposal boundary), so Fetal Pain stays a consciousness
  question here, not a policy one.
- Evidence: production 9/158 poles (6%) vs frozen 34/90 (38%) — the mainstream block is
  the evidence gain.
- Archetype context only (suspended): production 8 archetypes (six over the cap per
  comparison; one 80+ on 32 topics) vs frozen 17 (none over the cap, incl. 4 institutional).
  Do not act.

---
## Philos — philoscapades.json

### Production
29 topics, 6 categories, 13 archetypes (all `kind: archetype`), meter `position`.
Categories: Epistemology & Theory of Truth 8 (xph0001, xph0002, xph0014, xph0015, xph0018,
xph0019, xph0021, xph0027) · Metaphysics & Ontology 8 (xph0004–0007, xph0024–0026, xph0030) ·
Axiology & Normative Ethics 5 (xph0008–0010, xph0016, xph0017) · Philosophy of Mind &
Consciousness 3 (xph0011, xph0022, xph0023) · Existentialism & The Human Condition 3
(xph0012, xph0020, xph0028) · Political Philosophy & Justice 2 (xph0013, xph0029). Widgets:
trilinear-line 10, diamond 7, triangle 6, heptad-radar 2, star-radar 2, octad-radar 1,
xy-switchbox 1. Evidence density (comparison §1, not re-verified): 3/105 poles carry a
statistic (3%); frozen 37/119 (31%). Comparison §6: the most neutral production skin in
the batches read so far (sampled poles stated plainly, each side in its own terms).

### MISSING — frozen topics production lacks
**Clean MISSING (25)** — no production equivalent; adopt as new topics (new IDs `xph0031+`):
- God and Ultimate Questions `[run01 frozen]`: The Best Argument for God (phi0009) · The
  Problem of Evil (phi0010) · Religious Experience as Evidence (phi0011) · Faith and
  Evidence (phi0012) · Why Is There Something Rather Than Nothing? (phi0013). (Production
  has only God and the supernatural, xph0024, star-radar — the whole philosophy-of-religion
  block is otherwise absent; this is the synthesis's headline add.)
- Reality and Being: Do Questions of Existence Have Deep Answers? (phi0001, meta-ontology) ·
  Laws of Nature (phi0005) · When Do Parts Make a Whole? (phi0006, mereology).
- Knowledge and Inquiry: Trusting Testimony (phi0017) · Disagreeing with Equals (phi0018) ·
  Does Philosophy Make Progress? (phi0019) · Philosophy in Schools (phi0020).
- Right and Wrong: Killing One to Save Five (phi0022, trolley-style cases) · How Much Must
  We Give? (phi0023) · Partiality (phi0024) · Is Lying Ever Permissible? (phi0026).
- Foundations of Morality: Moral Judgement and Motivation (phi0029, internalism/externalism) ·
  Does Evolution Debunk Morality? (phi0031) · Morality and God (phi0032).
- Justice and the State: Global Justice (phi0036) · What Liberty Is (phi0037) · Should the
  State Be Neutral About the Good Life? (phi0038) · Democracy, Epistocracy or Lottery?
  (phi0039).
- The Good Life and Death: The Experience Machine (phi0041) · Would Immortality Be Good?
  (phi0044).
- Geometry: frozen 18 sliders + 25 triangles + 2 switchboxes → re-author (trolley cases,
  giving, lying, experience machine are stance choices that fit triangles or lines
  depending on pole count; keep production's diamond/radar forms only where a topic is
  genuinely multi-way like the existing quartets). Neutrality: frozen wording is neutral
  with Move lines; theism/atheism/agnosticism given equal weight per the frozen proposal.
  Provenance: `[run01 frozen]`.
**PARTIAL (8)** — part of the question is covered:
- Does God Exist? (phi0008) — inside God and the supernatural (xph0024) at most.
- Can We Know the External World? (phi0014) — nearest The Agrippan Trilemma (xph0001) /
  Epistemic Grounds (xph0002); scepticism covered in trilemma form, external-world question
  not directly asked.
- A Priori Knowledge (phi0015) — inside Epistemic Grounds (xph0002) at most.
- What Moral Judgements Are (phi0028) — inside Meta-Ethics Compass (xph0009;
  cognitivism/expressivism as compass poles) at most.
- Moral Relativism (phi0030) — inside Meta-Ethics Compass (xph0009) at most.
- Moral Principles (phi0033) — inside Grand Normative Ethical Quartet (xph0008) /
  Meta-Ethics Compass (xph0009) at most; particularism-vs-generalism not a dedicated topic.
- Is Death Bad for the One Who Dies? (phi0043) — nearest Death & Annihilation (xph0020);
  deprivation question distinct.
- Is It Wrong to Have Children? (phi0045) — inside Population & Future Ethics (xph0017) at
  most; antinatalism not a dedicated topic.
- *Scope note:* adding all 25 clean MISSING grows Philos 29 → 54 topics (+86%) and roughly
  doubles the rating burden. The synthesis's priority is the religion block (5) + applied
  ethics (phi0022, phi0023, phi0024, phi0026) + justice expansion (4); the rest second.
  Owner to confirm batching (see NEEDS OWNER RULING).

### REDUNDANT / DUPLICATE
- **None confirmed.** Comparison: "no near-duplicates" in production — verified by the
  topic list; the 29 topics are distinct questions.
- Production topics with no frozen counterpart are the well-formed multi-position core,
  **not redundant**: Theories of Truth (xph0014, heptad-radar) · The Epistemological Octad
  (xph0015, octad-radar) · Meaning & Reference (xph0018) · Logic & Paradox (xph0019) ·
  Relation to Science (xph0021) · Scientific realism (xph0027) · The Mind-Body Ontology
  Matrix (xph0004, triangle) · Leading Neural Theory (xph0022, diamond) · Causal Power of
  Qualia (xph0023) · Scope of Moral Circle (xph0016). The synthesis says retain the four
  big ones (Grand Normative Ethical Quartet xph0008, Meta-Ethics Compass xph0009, Four
  Theories of Justice xph0013, Responses to the Absurd xph0012) — all status quo.
- Thin categories are a coverage gap, not redundancy: Philosophy of Mind & Consciousness 3,
  Existentialism & The Human Condition 3, Political Philosophy & Justice 2. The frozen
  MISSING list above fills the justice gap (4 topics) and the good-life gap (2); mind and
  existentialism stay thin (frozen covers them less too — comparison §13).
- One-word names (1, verified): Causation (xph0025). 'vs.' names: 0.

### LAYER DECISION
- **Inventory layer EXISTS** `[run01 inventory proposal]`: `comparison/inventory/philos-inventory.json`
  (skin `philoscapades-inventory`, meter `interest`), 26 topics / 6 categories / 7 archetypes,
  validator 0 FAIL. Categories: Reading (xph5001–5005) · Subjects that pull you in
  (xph5006–5010) · Discussing (xph5011–5014) · Listening and watching (xph5015–5018) ·
  Practising (xph5019–5022) · Studying and writing (xph5023–5026). All `type: "single"`.
- Assessment: topics belong (reading traditions, cafés, podcasts, Stoic practice,
  journaling, teaching — interests/practices, not stances). IDs safe (production max
  xph0030 / cats xphc01–06; inventory xph5001+ / xphc51+). Glyphs + `defaultLayout` owed at
  wiring; archetype ratings authored-by-rule.
- This supersedes the synthesis's "inventory is thin / neither version built an inventory".
- Strongest true-practice topics in the layer: Stoic practice (xph5019), Reflective
  journaling (xph5020), Contemplative practice (xph5021). Overlap watch (fine by design):
  Mind and consciousness (xph5007, interest in a subject) vs The Consciousness Spectrum
  (xph0011, stance); Political philosophy (xph5008, interest) vs Four Theories of Justice
  (xph0013, stance).

### ALREADY IMPLEMENTED
12 frozen topics already covered in production (do not re-add): Properties and Universals
(phi0002 → xph0006 The Ontology of Universals) · Do Past and Future Exist? (phi0003 →
xph0007 The Metaphysics of Time) · What Causation Is (phi0004 → xph0025 Causation) ·
Possible Worlds (phi0007 → xph0030 Modal realism) · What Justifies a Belief (phi0016 →
xph0002 Epistemic Grounds) · The Best Moral Theory (phi0021 → xph0008 Grand Normative
Ethical Quartet) · Obligations to Future Generations (phi0025 → xph0017 Population & Future
Ethics) · Are There Objective Moral Facts? (phi0027 → xph0009 Meta-Ethics Compass) ·
Distributive Justice (phi0034 → xph0013 Four Theories of Justice) · Political Authority
(phi0035 → xph0029 Political legitimacy) · What Makes a Life Go Well? (phi0040 → xph0010
Intrinsic Value — hedonism / eudaimonism / desire / objective list) · The Meaning of Life
(phi0042 → xph0028 Meaning of a life).

### NEEDS OWNER RULING
- **Boundary tension — Philos vs Nous (not a deletion proposal):** production Philos holds
  Free Will & Agency (xph0005) and The Consciousness Spectrum (xph0011) plus Leading Neural
  Theory (xph0022) and Causal Power of Qualia (xph0023), while the frozen Philos proposal
  boundary assigns free will, personal identity, consciousness, physicalism, panpsychism,
  introspection, brain death and moral status to NOUS. Owner to rule whether Philos keeps
  its mind/free-will topics, or they migrate to Nous (a move across skins is an ownership
  decision, not a quiet edit — IDs would change skin, samples would need re-pointing).
  Note the same boundary question bites the other way for Philos MISSING: do not add
  free-will/personal-identity topics to Philos — they belong to Nous.
- Merge of the 2-topic Political Philosophy & Justice category into the frozen frame
  (synthesis "Reorganise") — category rename/merge, load-bearing names, catalog update.
- Batching: 25 clean adds (+86%). Confirm the batch (religion + applied ethics + justice
  first?).
- PhilPapers survey as an archetype-rating check (synthesis open question) — parked: the
  archetype review is suspended.
- No other deletions. No ID renames. No schema changes.

### NOTES
- Frozen side is blind (no post-freeze work on frozen Philos). Clean comparison.
- Evidence: production 3/105 poles (3%) vs frozen 37/119 (31%); PhilPapers mentioned 5×
  in production research vs 39× in frozen (crude text counts from the comparison, not a
  check of use). For a conceptual skin, statistics matter less than coverage — the frozen
  gain here is breadth + sourced figures on the applied topics, not statistics on the canon.
- Naming traps: The Epistemological Octad (xph0015, octad-radar, 8 poles) vs Theories of
  Truth (xph0014, heptad-radar, 7 poles) — distinct, keep both. `Causation` (xph0025) is
  the skin's only one-word name. `Meaning & Reference` (xph0018) belongs to Philos; Lingua
  keeps meaning/reference in language (frozen Philos proposal boundary) — do not move it.
- Archetype context only (suspended): production 13 archetypes (comparison says 8, all over
  the cap — the extra 5, Coherentist / Error Theorist / Expressivist / Infinitist /
  Longtermist, post-date the comparison's count) vs frozen 18 (none over the cap, incl. 3
  institutional). Do not act.

---

## Praxi — praxicapades.json

### Production
75 topics, 6 categories, 14 archetypes (all `kind: archetype`), meter `practice`.
Categories: The Art of Modeling 13 (xpr0001–0005, xpr0028–0035) · Computation & Method 12
(xpr0006–0009, xpr0036–0043) · Domains & Arenas 11 (xpr0010–0012, xpr0044–0050, xpr0075) ·
Uncertainty & Data 18 (xpr0013–0016, xpr0027, xpr0051–0061, xpr0073, xpr0074) · Rigor &
Validation 12 (xpr0017–0021, xpr0062–0068) · The Applied Life 9 (xpr0022–0026, xpr0069–0072).
Widgets: trilinear-line 51, triangle 7, diamond 6, monopole-slider 5, linear-sliders 2,
star-radar 2, hexad-radar 1, xy-switchbox 1. Evidence density (comparison §1, not
re-verified): 6/225 poles carry a statistic (3%); frozen 44/87 (51%) — the best-evidenced
independent in Group B and the widest evidence gap in the group.

### MISSING — frozen topics production lacks
**Clean MISSING (28)** — no production equivalent; adopt as new topics (new IDs `xpr0076+`):
- Mathematics and AI `[run01 frozen]` (6): AI at Olympiad Level (pra0022) · Shapley-Value
  Explanations (pra0024) · Benchmark Contamination (pra0025) · Formal Guarantees for AI
  (pra0026) · Conformal Prediction (pra0027) · Algorithms in Public Decisions (pra0028).
- Mathematics in Public Life (6): Differential Privacy in the Census (pra0029) · Measuring
  Gerrymandering (pra0030) · Voting Systems (pra0031) · Post-Quantum Migration (pra0032) ·
  Climate Stress Tests (pra0034) · Independence of Official Statistics (pra0035). The
  comparison confirms production has no topic named for privacy or voting.
- Profession, Industry and Education (7): Industrial Study Groups (pra0036) · Statistics
  Before Calculus (pra0037) · Data Science and Statistics (pra0038) · Research Impact
  Assessment (pra0039) · Standing Modelling Units (pra0040) · Open Policy Models (pra0041) ·
  Numeracy of Policymakers (pra0042).
- Numerics and Optimisation (5): Convergence Proofs (pra0015) · Low-Precision Arithmetic
  (pra0016) · Theory of Deep Learning (pra0017) · Quantum Optimisation (pra0018) ·
  Differentiable Programming (pra0019).
- Modelling Practice (3): Ensemble Forecasting (pra0010) · Macroeconomic Models (pra0013) ·
  The Modeller's Responsibility (pra0014).
- Statistics and Evidence (1): Weak Effects and Precaution (pra0003).
- Geometry: frozen 40 sliders + 1 triangle + 1 switchbox → re-author (Voting Systems is
  a switchbox in frozen form — keep a switchbox or triangle; the AI/public-life topics are
  mostly ends-of-one-dimension → trilinear-line). Import frozen statistics + Move lines —
  the main evidence gain on this skin. Provenance: `[run01 frozen]`.
**PARTIAL (4)** — part of the question is covered:
- Bayesian or Frequentist (pra0002) — nearest Bayesian Prior Philosophy (xpr0051,
  triangle); the full Bayes-vs-frequentist stance question is split, not asked as one topic.
  (Production has The Bayesian / The Frequentist archetypes but no dedicated topic.)
- Causes of the Replication Crisis (pra0006) — nearest Reproducibility, Data Hygiene &
  Computational Workflows (xpr0067, monopole); practices vs causes-of-crisis diagnosis.
- Agent-Based Models (pra0012) — inside Mean-Field & Continuum Equations vs. Network &
  Agent Complexity (xpr0032) as one pole; no dedicated topic.
- Financial Risk Models (pra0033) — inside Quantitative Finance (xpr0048); risk-model
  stance within, not a dedicated topic.
- *Scope note:* adding all 28 clean MISSING grows Praxi 75 → 103 topics (+37%) and ~56
  poles. The synthesis's priority is the AI + public-life blocks (12 topics); numerics (5)
  and profession (7) second. Owner to confirm batching.

### REDUNDANT / DUPLICATE
- The comparison claims "two near-duplicate pairs" but names none. Candidates, checked
  against their production questions:
  - **Genuine merge candidate:** Purpose (xpr0011 — "The skin-defining divide — where do
    you stand, from the applied side?") vs Modeling goal (xpr0021 — "Do you model to
    understand mechanisms or to forecast outcomes?"). Both ask why you model; xpr0011's
    question is also oddly self-referential ("skin-defining divide"). Merge = deletion of
    one ID + rating re-pointing — needs owner ruling (below).
  - Modeling values (xpr0017 — "Does applied math require rigorous proofs or working
    solutions?") vs Values (xpr0018 — "Do you value a beautiful model or an effective
    one?") — both ask what you value in a model, but different axes (rigor vs
    beauty/effectiveness); distinguishable, keep both unless the owner rules otherwise.
  - Models (xpr0003 — "Do you model with continuous flows or discrete systems?") vs
    Modeling philosophy (xpr0004 — "Should models be derived from conservation laws or
    learned from data?") — different axes (representation vs derivation); distinct.
- Production topics with no frozen counterpart are the practitioner's method core, **not
  redundant**: Levins' Grand Model Trilemma (xpr0001), Predictability (xpr0002), Linearity
  (xpr0005), Computational Architecture Quartet (xpr0006), Solution method (xpr0007),
  Approach (xpr0008), Optimization (xpr0009), Applied Domain Star (xpr0010), Breadth
  (xpr0012), Epistemic Uncertainty Quartet (xpr0013), The Inverse Problem (xpr0014),
  Statistics (xpr0015), Data (xpr0016), Scope (xpr0019), Model complexity (xpr0020), Habitat
  (xpr0022), Social Working Style (xpr0023), Computational craft (xpr0024),
  Interdisciplinary role (xpr0025), Outcome (xpr0026), the xpr0028–0035 modelling topics,
  xpr0036–0043 computation topics, xpr0044–0050 domains topics, xpr0052–0061 uncertainty
  topics, xpr0062–0066 rigor topics, xpr0069–0072 applied-life topics.
- One-word names (13, verified): Predictability, Models, Linearity, Approach, Optimization,
  Purpose, Breadth, Statistics, Data, Values, Scope, Habitat, Outcome. 'vs.' names (32,
  verified — most in the batch). Uncertainty & Data holds 18 topics — over the 8-direct-topics
  guidance the synthesis invokes for Chem; split proposed (see NEEDS OWNER RULING).

### LAYER DECISION
- **NO inventory layer file exists for Praxi.** This is the one Group B skin without one.
- The synthesis assigns the inventory as *existing* Art of Modeling + Uncertainty & Data +
  computation-and-method categories (trimmed), "as how one models and computes" — but those
  topics are currently stance-framed (advocacy/receptivity) in production. Two designs are
  on the table and they are **not equivalent**:
  - (i) `[new proposal — recommended]` Build a fresh interests inventory on the pattern of
    the other four Group B skins (new 5001+ IDs, `type: "single"`, meter `interest`):
    practices, tools, languages, reading, events — scope not yet written; needs a scoping
    pass before authoring.
  - (ii) `[synthesis proposal]` Re-frame existing method topics as practice. Needs
    re-authoring of questions/ratings and a decision on whether the same topic IDs serve
    both layers (do not assume this — reusing stance IDs in a second layer with a different
    rating meaning tangles saved profiles) or the topics are duplicated under new 5001+ IDs
    with practice framing.
- **Unresolved — needs owner ruling before any build.** Do not start an inventory on either
  design without it.
- Meter question (synthesis, open): "Is 'practice' a better meter than 'conviction' for the
  inventory? Conviction still fits the stance map." Note production's meter is already
  `practice` — the stance map carries a practice meter today, so the meter question is
  really: does the *stance* map want `conviction` and the inventory keep `practice`, or
  stay as-is? Owner to rule.

### ALREADY IMPLEMENTED
10 frozen topics already covered in production (do not re-add): The Significance Threshold
(pra0001 → xpr0027 Significance testing) · Causal Inference from Observational Data
(pra0004 → xpr0062 Randomized Experiments vs. Observational Causal Identification +
xpr0049 Causal Inference Framework Allegiance) · Preregistration (pra0005 → xpr0063
Preregistration & Multiverse Analysis vs. EDA) · Big Data or Probability Samples (pra0007 →
xpr0056 The "Big Data Paradox": Sample Size vs. Data Quality) · Simple or Complex Models
(pra0008 → xpr0020 Model complexity) · Mechanistic or Data-Driven Models (pra0009 → xpr0004
Modeling philosophy) · Communicating Model Uncertainty (pra0011 → xpr0071 Communicating
Deep Uncertainty to Decision-Makers) · Exact or Heuristic Optimisation (pra0020 → xpr0041
Exact Discrete Optimization vs. Metaheuristics) · Benchmark Culture (pra0021 → xpr0068
Open Benchmark Competitions vs. Real-World Deployment Validation) · Fairness Definitions
(pra0023 → xpr0070 Algorithmic Fairness, Accountability & "Weapons of Math Destruction").
Production also already has the one fairness topic and the control-theory topic
(xpr0038 Classical Optimal Control & MPC vs. Reinforcement Learning) the comparison credits
it with; the frozen side has no control-theory topic (comparison §13).

### NEEDS OWNER RULING
- Inventory design (i) vs (ii) above — the gating decision for this skin's second layer.
- Merge candidate Purpose (xpr0011) / Modeling goal (xpr0021) — deletion of one topic ID +
  rating re-pointing.
- Split Uncertainty & Data (18 topics) into subcategories — structural change
  (`parentTopics` rule; new subcategory IDs; possible renames, load-bearing names).
- 32 'vs.' names rewritten as questions (synthesis) — display-name batch, no ID impact;
  owner to confirm the batch.
- Meter: `practice` (stance, today) vs `conviction` (stance) + `practice` (inventory)?
- No schema changes proposed. No other deletions.

### NOTES
- Frozen side is blind (no post-freeze work on frozen Praxi). Clean comparison.
- Boundary (frozen Praxi proposal): Theori keeps pure mathematics, proof culture and human
  competitions; Simul keeps physics simulation practice and HPC; Experi keeps physics
  measurement and reproducibility; Matter keeps materials and devices; Bio gets living
  systems and epidemiology *beyond modelling method*. So Macroeconomic Models (pra0013),
  Financial Risk Models (pra0033, partial), Post-Quantum Migration (pra0032) stay Praxi;
  Post-Quantum Migration has a possible Tech overlap — note, don't move.
- Naming trap (do not "fix" by merging): Levins' Grand Model Trilemma (xpr0001) is
  **Richard Levins** the modeller; Nous's Levin is **Michael Levin** (basal cognition).
  Different Levins, different skins.
- Loaded wording (verified in JSON): Mechanism Design & Social Choice Paradoxes (xpr0045)
  states its first pole as `Taking Impossibility Theorems (Arrow / Gibbard–Satterthwaite)
  & Incentive Compatibility Seriously` — advocate-angle pole wording, per comparison §6;
  verify the remaining poles before rewriting (pole texts live in the research doc).
- Archetype context only (suspended): production 14 archetypes (all over the cap per
  comparison; one 80+ on 72 of 75 topics) vs frozen 15 (none over the cap, incl. 3
  institutional). Do not act.

---

## Group B summary for the plan

| Skin | Production | Clean MISSING (frozen) | Partial | Inventory layer | Headline owner decision still owed |
|---|---|---|---|---|---|
| Bio | 46 topics / 6 arch. | 20 | 8 | EXISTS (24 topics, 0 fail) | Loaded-wording rewrite; batch size (+43%); small-category merges |
| Chem | 76 topics / 14 arch. | 14 (+2 w/ nearest) | 10 | EXISTS (18 topics, 0 fail) | Identity-trio merge (2 deletions); category splits; inventory design conflict |
| Nous | 55 topics / 8 arch. | 31 (24 of the 28 + 7 of the 14) | 8 | EXISTS (18 topics, 0 fail) | Batching (+56%); xno0002/xno0046 duplicate; mainstream categories; strawman pole |
| Philos | 29 topics / 13 arch. | 25 | 8 | EXISTS (26 topics, 0 fail) | Philos-vs-Nous boundary (mind/free will); batching (+86%) |
| Praxi | 75 topics / 14 arch. | 28 | 4 | **NONE — must be built** | Inventory design (i) vs (ii) — gating; xpr0011/xpr0021 merge; 18-topic split; meter |

- **Total clean MISSING across Group B: 118 frozen topics** (Bio 20, Chem 14, Nous 31,
  Philos 25, Praxi 28) + 38 partials. All are additive under new IDs; none breaks a saved
  profile. Every adopted frozen topic needs widget re-authoring out of slider form.
- **Inventory layers:** 4 of 5 exist as proposals (Bio 24, Chem 18, Nous 18, Philos 26
  topics; all 0 FAIL; IDs safe in every case). Praxi has none — its design is the group's
  one gating owner decision. Chem's synthesis-proposed method-topics-as-inventory conflicts
  with its built interests inventory — second gating decision.
- **Already implemented (do not redo):** 55 frozen topics already covered in production
  (Bio 14, Chem 16, Nous 3, Philos 12, Praxi 10) + the Nous Levin core + the Chem
  institutional archetypes as source material in the independent copy (not production).
- **Verified-but-unconfirmed comparison claims (do not act on without checking):** Bio's
  "3 near-duplicate pairs" (candidates listed, all distinguishable by question); Chem's
  `bizarre` (not found in production files); Nous's "five near-duplicate pairs" (1 confirmed
  + 4 candidates); Praxi's "two near-duplicate pairs" (1 genuine merge candidate + 2
  distinguishable pairs). The comparisons also rest on names — every MISSING above was
  re-checked topic-by-topic against the production lists, with nearest neighbours named.
- **Cross-group boundaries touched (for the coordinator):** Bio ↔ Chem (animal testing,
  hazard/risk stay Chem); Bio ↔ Philos (philosophy of biology stays Philos); Bio ↔ Nous
  (mind/consciousness stay Nous); Philos ↔ Nous (free will, personal identity,
  consciousness, physicalism, panpsychism, introspection, brain death, moral status stay
  Nous — production Philos currently holds free-will/consciousness topics, flagged);
  Praxi ↔ Theori/Simul/Experi/Matter/Bio (pure maths, simulation, measurement, materials,
  epidemiology-beyond-method stay out); Nous ↔ Polis (abortion, assisted-dying, AI-regulation
  law stay Polis); Praxi xpr0001 (Richard Levins) vs Nous (Michael Levin) — different people.
- **No new skins proposed. No archetype work done or proposed (suspended). No repo writes made.**
