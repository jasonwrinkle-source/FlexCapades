# Group A — Physics: taxonomy-first analysis

**Skins:** Quanta, Experi, Theori, Simul, Matter. **Date:** 2026-12-03.
**Sources read (not re-fetched):** `production-inventory.json`; production JSONs
(`capades-skins/<skin>capades.json`); frozen independent JSONs (`git show da15f36:…/skins/`,
pre-rename path `independent-research/nole-executor-2026-12-01-run01/skins/`);
`comparison/<prefix>-comparison.md` + `<prefix>-synthesis.md` for all five;
`CONSOLIDATED-REPORT.md`, `MANIFEST.md`; `comparison/inventory/<skin>-inventory.json` +
`<skin>-inventory-notes.md` (Quanta, Theori, Matter); `comparison/inventory/README.md`.

## How this was verified (read this first)

- **Production counts check out against the JSONs.** Quanta 70 topics / 221 poles,
  Experi 73 / 219, Theori 74 / 212, Simul 80 / 237, Matter 72 / 216 — exactly the
  inventory file's totals. Samples (all `kind: archetype`, stored as a dict keyed by
  sample id): Quanta 17, Experi 11, Theori 19, Simul 17, Matter 17.
- **App copies are byte-identical to capades-skins root** for all five skins
  (`md5sum` match on `FlexCapades/app/data/skins/<skin>capades.json`). No content
  drift. (Quanta `f56286fac66aa113c3bc5580739412c3`, Experi
  `87e1418532f4aa22e513e44de32e71f9`, Theori `36cdb85b6f2c40b56480fb168b931e11`,
  Simul `403406968acad6339770aca3818a05db`, Matter `244736c3eb6be26b8a0de518b18dfb53`.)
- **Topic IDs are contiguous 1..N with no gaps in all five skins.** Next free numbers
  for grafts: `xqa0071`, `xex0074`, `xth0075`, `xsi0081`, `xma0073`. Grafts are pure
  ADDs: no topic ID breaks, no saved-profile breakage.
- **Every production topic is rated by at least one archetype** in all five skins,
  but ratings are sparse per archetype: Quanta archetypes rate 65 or 70 topics,
  Theori 72 or 74, Matter 71 or 72; Experi and Simul archetypes rate all topics.
- **COVERED / PARTIAL / MISSING below are my own verdicts from pole content, not
  name matching.** The comparisons rest on names and are wrong in detail: e.g. the
  name-match calls Experi "Muon g-2" missing (correct) but would also call Theori
  "Continuum Hypothesis" missing (wrong — it is the motivating question of
  production `xth0035`), and Matter "Perovskite Solar" missing (wrong — it is a pole
  of production `xma0054`). Every FUZZY name-match was checked against production
  pole labels and questions. "PARTIAL" = the question lives as a pole, a question
  clause, or body text inside a production topic, not as its own topic.
- **Counts of COVERED / PARTIAL / MISSING (of 42 frozen independent topics each):**
  Quanta 25 / 5 / 12; Experi 13 / 7 / 22; Theori 18 / 9 / 15; Simul 15 / 6 / 21;
  Matter 5 / 14 / 23. Total graft candidates: **93 MISSING + 41 PARTIAL**.
- **"Combine" caution.** The consolidated report warns "combine" is least trusted
  where scopes barely overlap. That warning names Sage, Sex, Dance, Quest, Flex,
  Meta-Indaba — **not** this group. Group A scopes genuinely overlap on a shared
  physics core (see COVERED counts), so "Combine" here means grafting, not keeping
  two skins. Matter is the thinnest overlap in the group (5/42 covered), which is
  consistent with its "Preserve independent base" verdict — see Matter notes.

## The db5695f retrofit — verified scope (applies to all five skins)

- `db5695f` ("Rules retrofit of Chem, Theori, Quanta, Experi, Simul", 2026-12-02)
  changed **archetypes/samples only** in the independent skins. Verified by diffing
  frozen (`da15f36`) vs current independent JSONs: **no topic added, removed or
  renamed, no category changed** in any of the five. Sample counts moved:
  Quanta 12→17, Experi 13→18, Theori 11→17, Simul 14→18; **Matter unchanged (15)**.
  Consequence: every topic-level verdict below is unaffected by the retrofit; only
  the comparisons' archetype/cap claims are stale (they describe frozen archetypes).
- **Two record errors found.** (1) `MANIFEST.md` says Simul has "none" for later
  commits, but `db5695f` did touch `skins/simulcapades.json` (samples 14→18).
  (2) The task brief's retrofit list (Chem/Theori/Quanta/Experi) omits Simul, though
  the commit message and the file diff include it. Matter is the only Group A skin
  with no post-freeze retrofit.
- **Archetypes are out of scope for this analysis** (review suspended). Cap/over-cap
  figures are quoted from the comparisons for context only, and for Quanta/Experi/
  Theori/Simul they describe the frozen archetypes, not the retrofitted ones.

## Geometry rule for every graft (all five skins)

- The frozen independent topics are almost all **2-pole sliders** (Quanta 40/42,
  Experi 40/42, Theori 38/42, Simul 39/42, Matter 40/42; remainder triangles, plus
  one switchbox in Matter). Per house rule, a 2-pole slider must **not** be copied
  as-is: where the poles are ends of one dimension, graft as **trilinear-line**
  (middle = a real position); where they are two crossed yes/no questions, graft as
  **xy-switchbox**. Triangles stay triangles. Every MISSING topic below is a
  2-pole slider unless marked (triangle). This re-geometry is build work on every
  graft, not a copy-paste.
- **Neutrality:** all MISSING topics below are two-sided questions as written in
  the frozen research; pole wordings are quoted where the charge matters (see
  NOTES per skin). No graft needs a stance taken; the build must keep the
  independent wording neutral and add a real middle pole on conversion to line.

## Cross-skin recurrences (for the coordinator — same question in several skins)

- **AI in research:** Quanta `qnt0032`, Theori `thr0028`–`thr0031`, Simul
  `sim0015`–`sim0021`, Matter `mat0008`, Experi `exp0024` (already covered by
  production `xex0023`). The consolidated report (§"AI cluster") suggests a shared
  treatment instead of five partial ones. Not my proposal — needs an owner ruling
  on whether these stay per-skin grafts or become a shared module.
- **Credit / authorship / careers:** Quanta `qnt0039`, Experi `exp0036`/`exp0037`/
  `exp0038`, Theori `thr0031`, Simul `sim0029`/`sim0030`, Matter `mat0036`.
- **Funding, priorities, industry:** Quanta `qnt0036`/`qnt0042`, Experi
  `exp0029`–`exp0034`, Theori `thr0034`, Simul `sim0036`/`sim0041`, Matter
  `mat0011`/`mat0017`/`mat0037`.
- **Openness, data, facilities:** Experi `exp0023`/`exp0027` (covered), Simul
  `sim0007` (covered) / `sim0028` / `sim0030`, Matter `mat0010`/`mat0014`/
  `mat0038`/`mat0039`. The consolidated report proposes a shared 'science
  practice' module (evidence standards, openness, credit, AI) linked from all
  eight science skins. Again: the report's suggestion, needs an owner ruling.
- **Dating risk:** live-dispute topics age (Experi `exp0008`–`exp0015`, Simul
  `sim0009`, Matter `mat0001`/`mat0029`/`mat0030`). The Experi synthesis proposes
  a dated-snapshot marker — that is a **schema change**, needs an owner ruling
  (see Experi NEEDS OWNER RULING). The frozen muon g-2 poles already hedge
  ("Still a hint / Resolved"); grafts should keep that hedging, not hard-code a
  2026 verdict.

## Evidence graft (separate workstream from topic grafts)

Sourced-statistic density, independent (frozen) vs production, per comparison
(production figures **not** independently re-verified): Quanta 33% vs 8%
(28/86 vs 18/221 poles); Experi 48% vs 4% (41/86 vs 8/219); Theori 15% vs 3%
(13/88 vs 7/212); Simul 38% vs 2% (33/87 vs 5/237); Matter 62% vs 9% (54/87 vs
19/216). Consolidated recommendation 4 is to graft the independent statistics
and Move lines onto production poles **after re-verifying the sources**. That is
research-text work, not topic work, and it applies even to COVERED topics. It is
listed here so the plan does not confuse "topic already exists" with "evidence
already exists" — on all five skins the evidence does not.

---

# 1. Quanta (quantacapades.json)

## Production — 70 topics, 17 samples (all archetype)

Categories: Foundations & Interpretation 14 (`xqac01`), Quantum Gravity &
Spacetime 14 (`xqac02`), Cosmology & the Universe 11 (`xqac03`), Emergence &
Information 8 (`xqac04`), Symmetry & Fine-Tuning 14 (`xqac05`), The Life of a
Theorist 9 (`xqac06`). Meter `understanding`. Widgets: trilinear-line 39,
diamond 11, triangle 6, linear-sliders 5, star-radar 3, monopole-slider 3,
hexad-radar 2, xy-switchbox 1. Two categories have 14 topics each (synthesis:
split into subcategories).

## MISSING — 12 (all frozen-independent 2-pole sliders → graft as trilinear-line)

Method & Evidence block (independent `qnt0028`–`qnt0035`, of which `qnt0029`,
`qnt0030`, `qnt0033`, `qnt0034` are already covered — see below):
- **Time Travel** (`qnt0015`) — poles Possible (closed timelike curves allowed) /
  Forbidden (chronology protection). Zero hits anywhere in production, including
  research text. Genuinely new. Provenance: run01.
- **The Next Big Collider** (`qnt0028`) — Build (e.g. FCC) / Wait (money
  elsewhere). No production Quanta topic; cross-skin note: Experi production
  `xex0067` covers the collider question, so a Quanta graft would duplicate it
  across skins — coordinator to decide whether it belongs on Quanta, Experi, or
  both. Provenance: run01.
- **State of Fundamental Physics** (`qnt0031`) — Crisis (decades without new
  foundations) / Healthy (normal hard progress). No production topic asks this;
  `xqa0067` (mainstream vs contrarian strategy) is adjacent, not the same.
- **AI in Theoretical Physics** (`qnt0032`) — Discoverer (AI will find new laws)
  / Tool (AI assists, humans theorise). The 4 "AI" hits in production are in
  front-matter only, not topics. Genuinely new on this skin.
- **Philosophy and Physics** (`qnt0035`) — Useful (philosophy sharpens physics) /
  Useless. No production topic; `xqa0039` (paradoxes) is adjacent.
Community block (independent `qnt0036`–`qnt0042` — **all 7 missing**; this is the
whole graft the synthesis asks for):
- **Big or Small Science** (`qnt0036`) — Big science (flagships) / Small science
  (many small groups). Production `xex0003` (Experi Scale) covers the same
  question cross-skin; on Quanta itself it is missing.
- **String Theory's Dominance** (`qnt0037`) — Earned (leads on merit) /
  Monoculture (crowded out rivals). String exists only as a pole of production
  `xqa0006` (Quantum Gravity Crossroads hexad); the dominance/monoculture
  question is never asked.
- **Preprints and Journals** (`qnt0038`) — Preprints suffice (arXiv is the
  record) / Journals needed (peer review matters). No hit in production.
- **Credit in Big Collaborations** (`qnt0039`) — Collective (alphabetical) /
  Individual (credit specific contributions). No hit in production; cross-skin:
  Experi production `xex0050` covers authorship/credit.
- **Public Communication** (`qnt0040`) — Engage boldly / Restrain hype. No hit.
- **Representation in Physics** (`qnt0041`) — Structural barriers (culture must
  change) / Individual choices (gap reflects preferences and early pipeline).
  Most charged poles in the group — neutrality check required at build (see NOTES).
- **Setting Priorities** (`qnt0042`) — Community roadmap (P5, European Strategy)
  / Open competition (fund the best ideas as they come). `xqa0067` is about
  individual strategy, not community priority-setting.

## REDUNDANT / DUPLICATE

- **Real redundancy (pole-verified): the EFT/TOE triple.** `xqa0010` Theory scope
  (GUT / EFT now, GUT as horizon / EFT), `xqa0011` Ambition (Grand Unified
  Ambition (TOE) / Hedged ambition / Pragmatic EFT), `xqa0057` Effective Field
  Theory vs. UV Completion (EFT Is All / EFT + Swampland / Complete UV Theory
  Required) — three topics on one axis. Candidates for demotion/merge; any
  deletion needs an owner ruling and sample-rating cleanup (AGENTS.md rule 2).
- **Not duplicates (name-similarity false friends):** `xqa0013` Dark matter vs
  `xqa0050` Dark Matter Theory Landscape — different questions (particle vs
  modified gravity; then *which* particle candidate). But note the coverage gap:
  a modified-gravity holder has no honest pole on `xqa0050` (all four poles are
  particle candidates). `xqa0020` Information vs `xqa0026` Black hole information
  — different questions (it-from-bit vs fate of BH information).
- **One-word names (14):** Wavefunction (`xqa0002`), Measurement (`xqa0003`),
  Determinism (`xqa0004`), Spacetime (`xqa0007`), Singularities (`xqa0009`),
  Ambition (`xqa0011`), Universes (`xqa0016`), Time (`xqa0018`), Micro-macro
  (`xqa0019`), Information (`xqa0020`), Symmetry (`xqa0022`), Fine-Tuning
  (`xqa0023`), Beauty (`xqa0025`), Mathematics (`xqa0028`). Synthesis says
  demote/rename; renaming a topic is ID-stable (name change only) but is still a
  user-visible change — owner ruling if any are renamed.
- **'vs.' names (13)** — listed in the comparison; the style itself is flagged,
  not individual topics.

## LAYER DECISION

- **Stance map:** production core as-is (interpretations, quantum gravity,
  symmetry/fine-tuning, programme-named archetypes) + the 12 MISSING topics
  above (Method & Evidence + Physics Community grafts). Synthesis fit: "Poor —
  theoretical physics is almost entirely a stance domain."
- **Inventory layer: EXISTS as a proposal** — `comparison/inventory/quanta-inventory.json`
  (skin `quantacapades-inventory`, meter `interest`, 25 topics in 6 categories,
  topics `xqa5001`–`xqa5025`, categories `xqac51`–`xqac56`, 6 archetype samples,
  0 fail / 0 warn). All topics `type: single` (plain affinity). Categories:
  Reading and learning 4, Big subjects you follow 5, Doing it yourself 4,
  Talking and watching 4, Places and events 4, History and culture 4.
  Assessment: topics belong — genuine activities/interests (popular-science
  books, textbooks, coding simulations, trying quantum computers, lab visits,
  citizen science), no invented statistics (every `statistic` reads "No reliable
  statistic found"), no glyphs yet, no `defaultLayout`, archetype ratings
  authored-by-rule, not survey-calibrated. No exact name collision with stance
  topics; nearest names are `xqa5006` Quantum foundations (~ stance `xqa0001`
  Quantum Interpretations) and `xqa5024` History of quantum theory — different
  semantics (interest vs stance) but the names will sit near each other if both
  layers are browsed together. ID safety: 5001-block cannot collide with stance
  IDs (max `xqa0070`), but 5001 is **not** the next free number (`xqa0071`) — a
  reserved-block proposal needing YoBiche/owner sign-off at wiring (see NEEDS
  OWNER RULING). The inventory `samples` field is a dict keyed
  `quantacapades-inventory-1…6`, all `kind: archetype`.
- **What breaks if adopted:** nothing structural — separate skin file, separate
  meter (`interest` vs `understanding`). Open questions: whether the app pairs
  stance+inventory or keeps them separate (consolidated report: pairing must say
  so); glyphs/emblems still to be drawn; the inventory archetypes are new
  personas (Armchair Cosmologist, Problem Solver, Code Tinkerer, Foundations
  Debater, Day-Tripper, History Buff) with no production counterpart.

## ALREADY IMPLEMENTED — 25 (research proposes, production already has; do not redo)

- Interpretation of Quantum Mechanics (`qnt0001`) → production `xqa0001` Quantum
  Interpretations (hexad-radar, 6 interpretations incl. all three of the
  independent triangle's poles + QBism/GRW/RQM). Production is richer.
- Reality of the Wavefunction (`qnt0002`) → `xqa0002` Wavefunction (trilinear-line;
  production adds a real middle pole, Relational & Perspectival State).
- Does Interpretation Matter (`qnt0005`) → `xqa0034` "Shut Up and Calculate!" vs.
  Foundational Realism (same question) + `xqa0033` testability angle.
- Determinism (`qnt0006`) → `xqa0004` Determinism (exact).
- The Observer's Role (`qnt0007`) → `xqa0031` What counts as an observer?
  (diamond, 4 poles — richer).
- Route to Quantum Gravity (`qnt0008`) → `xqa0006` The Quantum Gravity Crossroads
  (hexad, 6 programmes).
- Is Gravity Quantum (`qnt0009`) → `xqa0040` Must Gravity Actually Be Quantized?
  (exact). Status of Spacetime (`qnt0010`) → `xqa0007` Spacetime (exact).
- Black Hole Information (`qnt0011`) → `xqa0026` (exact, diamond vs slider).
  Dark Matter (`qnt0012`) → `xqa0013`. Dark Energy (`qnt0013`) → `xqa0014`.
- Passage of Time (`qnt0014`) → `xqa0018` Time (diamond: Block / Growing Block /
  Emergent / Presentism — richer).
- Cosmic Inflation (`qnt0016`) → `xqa0048` Cosmic Inflation vs. Bouncing & Cyclic
  Cosmologies. The Multiverse (`qnt0017`) → `xqa0016` Universes.
  Anthropic Explanation (`qnt0018`) → `xqa0024` Anthropic principle.
  Fine-Tuning (`qnt0019`) → `xqa0023`. Hubble Tension (`qnt0021`) → `xqa0049`.
  Arrow of Time (`qnt0022`) → `xqa0017`.
- Supersymmetry (`qnt0024`) → `xqa0008` Supersymmetry (SUSY) Stance.
  A Final Theory (`qnt0025`) → `xqa0011` Ambition (TOE pole).
  Symmetry as Foundation (`qnt0026`) → `xqa0022` Symmetry.
- Testability (`qnt0029`) → `xqa0063` Non-Empirical Theory Assessment vs. Strict
  Falsifiability. Mathematical Rigour (`qnt0030`) → `xqa0064` Mathematical Rigor
  in Quantum Field Theory.
- Reduction and Emergence (`qnt0033`) → `xqa0019` Micro-macro (diamond, 4 poles).
  Information as Fundamental (`qnt0034`) → `xqa0020` Information.
- **PARTIAL (5) — question lives as a pole, not a topic; promote-or-leave is a
  plan decision, not a new finding:** Objective Collapse (`qnt0003`) — GRW pole
  in `xqa0001`, Collapse pole in `xqa0003` Measurement; Nonlocality (`qnt0004`) —
  Non-Local Realism pole in `xqa0005` Bell's theorem; Beginning of the Universe
  (`qnt0020`) — `xqa0012` Cosmic origin triangle (Big Bang / Cyclic / Steady
  State) covers beginning-vs-cycle; Naturalness (`qnt0023`) — Naturalness Dogma
  pole in `xqa0023` Fine-Tuning; Beauty in Theory (`qnt0027`) — `xqa0025` Beauty
  pits beauty against falsifiability, a different second pole than the
  independent reliable-vs-misleading framing.

## NEEDS OWNER RULING

- Demote/merge/delete any of the EFT/TOE triple (`xqa0010`/`xqa0011`/`xqa0057`):
  deletion breaks sample ratings (AGENTS.md rule 2) — needs an explicit ruling
  and a rating-cleanup step.
- Rename of any one-word topic (14 listed above): name-only, ID-stable, but
  user-visible.
- Split of the two 14-topic categories (Foundations & Interpretation,
  Symmetry & Fine-Tuning) into subcategories: new subcategory IDs + `parentTopics`
  migration; `defaultLayout` must be left alone (regenerated at wiring).
- Meter word: production `understanding` vs independent `conviction` (synthesis
  outstanding question). Changing the meter is front-matter, Jason's voice —
  his call.
- Inventory ID block (`xqa5001+` / `xqac51+`): confirm the reserved-block scheme
  vs the house rule "next free number" at wiring.
- Cross-skin duplication: Next Big Collider (`qnt0028`) vs Experi `xex0067`;
  Big or Small Science (`qnt0036`) vs Experi `xex0003` Scale; Credit in Big
  Collaborations (`qnt0039`) vs Experi `xex0050` — one home per question, or
  deliberate duplication? Owner/coordinator call.

## NOTES

- **Naming trap:** "Time Travel" (`qnt0015`) has no production hit at all — do
  not confuse with `xqa0018` Time (block vs passage) or `xqa0017` Arrow of time.
  "Testability" (`qnt0029`) is covered by `xqa0063` under a different name.
- **Blind status:** independent built blind (baseline exposure only); no
  contamination found. The comparison's "three near-duplicate pairs" for Quanta
  could not be reproduced from the inputs (script not supplied); the EFT/TOE
  triple above is the pole-verified finding.
- **Post-freeze gap:** none at topic level — the retrofit touched archetypes
  only. The synthesis's "Add institutional archetypes" is already done by the
  retrofit (samples 12→17); archetype review is suspended, so do not re-do it
  here.

---

# 2. Experi (expericapades.json)

## Production — 73 topics, 11 samples (all archetype)

Categories: Mission & Discovery Strategy 19 (`xexc01`), Detectors & Instruments
20 (`xexc02`), Data, Noise & Standards of Discovery 11 (`xexc03`), Environment &
Extremes 4 (`xexc04`), Data, Analysis & Openness 6 (`xexc05`), The Experimental
Life & Lab Culture 13 (`xexc06`). Meter `experience`. Widgets: trilinear-line 50,
triangle 6, quad-compass 4, linear-sliders 4, diamond 4, monopole-slider 3,
hexad-radar 1, xy-switchbox 1. Two categories have 19–20 topics (synthesis:
split); Environment & Extremes has only 4.

## MISSING — 22 (all frozen-independent 2-pole sliders → graft as trilinear-line)

Evidence & Discovery (`exp0001`–`exp0007` mostly covered — see below; missing):
- **Policing Extraordinary Claims** (`exp0026`) — only a body-text mention inside
  production `xex0035`; no topic asks it. (Data and Integrity block.)
Open Questions under Test (`exp0008`–`exp0015` — **7 of 8 missing**; the block the
synthesis says to adopt wholesale):
- **Wide-Binary Test of Gravity** (`exp0008`) — MOND signal / Newtonian (no
  deviation). **The Distance Ladder** (`exp0009`) — Sound / Systematics remain.
  **Muon g-2** (`exp0010`) — Still a hint / Resolved (poles already hedge the
  2026 status — keep the hedge on graft). **Neutron Lifetime Puzzle**
  (`exp0011`) — New physics (dark decay channel) / Systematic. **Sterile
  Neutrinos** (`exp0012`) — Alive / Ruled out. **Quantum Gravity in the Lab**
  (`exp0014`) — Within reach (tabletop tests this generation) / Decades away.
  **Testing Collapse Models** (`exp0015`) — Worthwhile (cheap tests) / Low
  priority (adjustable models retreat). None has any hit in production (not even
  body text), except "anomaly" generally. All are live disputes: dating risk is
  the point — see NEEDS OWNER RULING on the snapshot marker.
Instruments and Scale (`exp0016`–`exp0022`):
- **Next Gravitational-Wave Detectors** (`exp0018`) — production has GW only as
  a pole of `xex0056` (Multi-Messenger compass); no next-generation-detector
  topic. **Satellite Constellations** (`exp0019`) — no hit anywhere.
  **Quantum Sensors** (`exp0021`) — body-text mention inside `xex0067` only; no
  topic. (Collider after LHC `exp0016` and Tabletop-or-Big-Machines `exp0017`
  are covered — see below.)
Data and Integrity (`exp0023`–`exp0028`):
- **Reviewing Collaboration Papers** (`exp0028`) — production `xex0025`
  Collaboration is about competition-vs-cooperation, not internal review.
Labs, Funding and Society (`exp0029`–`exp0035` — **6 of 7 missing**):
- **Fusion Timeline** (`exp0029`) — Soon (2030s–2040s) / Distant. **Public or
  Private Fusion** (`exp0030`) — Private lead / Public lead. ("Fusion" in
  production Experi occurs only as data-fusion in a detector pole.) **Military
  Funding of Physics** (`exp0031`) — Acceptable / Avoid. **Science across
  Sanctions** (`exp0032`) — Keep collaborating / Suspend. **Facilities' Carbon
  Footprint** (`exp0033`) — Priority / Secondary (science first). **Cost
  Overruns** (`exp0034`) — Accept (frontier science is uncertain) / Cap (strict
  limits and cancellation). All policy-charged; neutral wording required at
  build. (Access to User Facilities `exp0035` is covered.)
Careers and Training (`exp0036`–`exp0042`):
- **Postdoctoral Years** (`exp0037`) — Reform (shorten and stabilise) /
  Apprenticeship (necessary training). **Teaching Labs** (`exp0038`) — no hit
  anywhere. **Citizen Science** (`exp0041`) — Real research / Mainly outreach.
  **Leaving Academia** (`exp0042`) — Success / Loss. (Note: Quanta's inventory
  proposal has a Citizen science interest topic `xqa5021` — cross-skin, different
  layer and semantics.)

## REDUNDANT / DUPLICATE

- **Pole-verified near-duplicate (1 pair):** `xex0017` Anomaly status (Signal /
  Undecided / Systematics — "when something unexpected shows up, is it a signal
  or a systematic?") vs `xex0018` Anomaly reaction ("when a respected experiment
  reports a startling 3.5σ–4.5σ discrepancy…" — Assume Loose Cable / Disciplined
  Agnosticism / Treat as New-Physics Lead). Same trigger scenario, overlapping
  poles. Candidates for merge; deletion needs an owner ruling + rating cleanup.
- **Not duplicates:** `xex0009` Detector design (General / Hybrid / Specialized)
  vs `xex0040` Detector Design Priority Compass (which engineering constraint is
  uncompromisable) vs `xex0012` Detector future (Upgrade / Phased upgrade / New
  build) — three different questions sharing the word "detector". `xex0015` Blind
  Analysis vs `xex0022` Analysis (model-dependent vs model-independent) — different
  questions. `xex0001` Discovery strategy vs `xex0013` Discovery standard —
  different questions. The comparison's "two near-duplicate pairs" could not be
  reproduced from the inputs; the anomaly pair above is the solid one.
- **One-word names (15):** Measurement (`xex0002`), Scale (`xex0003`),
  Reproducibility (`xex0005`), Instruments (`xex0006`), Probing (`xex0007`),
  Signal-to-background (`xex0010`), Calibration (`xex0011`), Error (`xex0016`),
  Deployment (`xex0020`), Analysis (`xex0022`), Authorship (`xex0024`),
  Collaboration (`xex0025`), Credit (`xex0026`), Workplace (`xex0029`),
  Presence (`xex0030`). Note: my name-similarity pass scored
  Calibration/Collaboration 0.75 — a spelling false friend, not a duplicate.
- **'vs.' names (24)** — the highest count in the group; the insider "X vs. Y"
  style is the comparison's main readability flag for this skin.

## LAYER DECISION

- **Stance map:** independent Open Questions under Test + Labs, Funding and
  Society (the 22 MISSING, above) grafted onto production; production
  discovery-standard and analysis topics stay where they are claims about
  evidence. Synthesis fit: "Reasonable."
- **Inventory layer: DOES NOT EXIST — must be built from scratch.** No
  `experi-inventory.json` in `comparison/inventory/`. Per decision (a) (both
  layers for every skin) this is new work, not a proposal to assess. The
  synthesis's own assignment is the starting point: production Detectors &
  Instruments + Experimental Life already read as a practice inventory (which
  instruments, platforms, lab roles one practises) — the inventory layer can be
  built from them rather than from nothing, but that is a re-authoring job
  (stance topics re-cast as `single` interest/practice topics with new 5001-block
  IDs), not a copy. Owner/YoBiche to commission; no file exists to review.
- **What breaks if adopted:** nothing yet — no inventory file, no IDs reserved.
  When built, use the same 5001-block convention (proposed IDs `xex5001+` /
  `xexc51+`) and confirm the block vs "next free number" (`xex0074`) at wiring.

## ALREADY IMPLEMENTED — 13 (do not redo)

- Blind Analysis (`exp0002`) → `xex0015` (exact). Null Results (`exp0005`) →
  `xex0014` (exact). Statistical Framework (`exp0003`) → `xex0043` Statistical
  Inference Paradigm (Frequentist Profile Likelihood & CLs / Bayesian Posteriors
  & Priors / Feldman-Cousins — richer). Reading an Anomaly (`exp0004`) →
  `xex0017` Anomaly status + `xex0018` Anomaly reaction (two topics).
- Independent Replication (`exp0006`) → rated as a flank of `xex0035`
  Uncharted Discovery vs. Independent Replication (linear-sliders).
  Theory-Led or Exploratory (`exp0007`) → `xex0001` Discovery strategy
  (Theory-Driven / Test-then-explore / Discovery-Driven).
- Dark Matter Search Strategy (`exp0013`) → `xex0059` Dark Matter Search
  Complementarity Strategy (quad-compass of 4 strategies — richer).
  Collider after the LHC (`exp0016`) → `xex0067` Next Flagship Collider
  (diamond, 4 options incl. "No New Flagship"). Tabletop or Big Machines
  (`exp0017`) → `xex0003` Scale (Big Science / Medium-Scale / Tabletop).
- Open Data (`exp0023`) → `xex0021` (exact). Machine Learning in Analysis
  (`exp0024`) → `xex0023` Machine learning (Trust / Selective verification /
  Verify). Reproducibility in Physics (`exp0027`) → `xex0005` Reproducibility.
  Access to User Facilities (`exp0035`) → `xex0042` Local In-House Labs vs.
  National User Facilities (framed as lab strategy, not access policy — the
  access angle is the gap).
- **PARTIAL (7):** The Five-Sigma Rule (`exp0001`) — Strict 5-Sigma Dogma pole
  inside `xex0013` Discovery standard (whose question is 5σ vs Bayesian
  evidence); Detector R&D Funding (`exp0020`) — funding angle missing, design
  angle in `xex0009`, big-science funding in `xex0032`; Accelerator Technology
  (`exp0022`) — acceleration-method topics exist (e.g. Laser-Plasma Wakefield
  vs. Conventional RF Acceleration), no accelerator-strategy topic; Announcing
  Results (`exp0025`) — Embargoed Release pole inside `xex0021` Open Data;
  Credit for Instrument Builders (`exp0036`) — "Instrument Builders Are the
  Soul" pole inside `xex0041` Hardware Builders vs. Data Analysts Prestige;
  Careers in Mega-Collaborations (`exp0039`) — credit angle in `xex0050`
  Authorship & Credit, careers angle missing; Lab and Collaboration Culture
  (`exp0040`) — competition-vs-cooperation in `xex0025`, culture/norms missing.

## NEEDS OWNER RULING

- **Dated-snapshot marker for live-dispute topics** (synthesis proposal): a new
  schema field so stale open-question topics (muon g-2, wide binaries, distance
  ladder, neutron lifetime, sterile neutrinos) can be retired. Schema change —
  owner ruling. Without it, grafting 7 live-dispute topics creates unmaintained
  content the moment a result lands.
- **Refresh cadence** for those topics (same proposal): how often are they
  revisited, and who retires them? Unanswered in the synthesis.
- Merge/delete of the anomaly pair (`xex0017`/`xex0018`): deletion breaks sample
  ratings — explicit ruling + cleanup.
- Rename of one-word topics (15): ID-stable, user-visible.
- Split of the 19- and 20-topic categories (Mission & Discovery Strategy,
  Detectors & Instruments) into subcategories: new subcategory IDs +
  `parentTopics` migration; leave `defaultLayout` alone.
- Meter word: production `experience` vs independent `conviction`.
- Build of the missing inventory layer (new work, commission + scope).

## NOTES

- **Evidence density is the group's best on the independent side (48%) and worst
  on the production side (4%)** — the strongest case in Group A for the evidence
  graft (see header). Production's 153 KB research document carries 7 distinct
  author-year strings (per comparison, crude regex proxy).
- **Naming trap:** `xex0013` Discovery standard is about 5σ-vs-Bayesian (a
  standard), `xex0001` Discovery strategy is theory-vs-exploration (a strategy) —
  different topics despite the shared word. `xex0035` mentions "extraordinary
  claims" only in body text; it does not cover `exp0026` as a topic.
- **Blind status:** blind; no contamination. Post-freeze gap: retrofit
  archetypes only (samples 13→18).

---

# 3. Theori (theoricapades.json)

## Production — 74 topics, 19 samples (all archetype)

Categories: Foundations & Ontology 14 (`xthc01`), Method & Style 11 (`xthc02`),
Branches & Territory 21 (`xthc03`), Proof & Verification 10 (`xthc04`), Beauty &
Reality 8 (`xthc05`), The Mathematical Life 10 (`xthc06`). Meter `position`.
Widgets: trilinear-line 49, linear-sliders 9, diamond 5, monopole-slider 5,
triangle 3, hexad-radar 1, star-radar 1, xy-switchbox 1. Branches & Territory
(21 topics) is the largest single category in the group; the synthesis proposes
it as an opt-in advanced layer.

## MISSING — 15 (all frozen-independent 2-pole sliders except `thr0007` triangle)

What Mathematics Is (`thr0001`–`thr0007`; `thr0001`/`thr0002`/`thr0004`/`thr0005`
covered — see below):
- **What Mathematics Most Resembles** (`thr0007`, triangle) — A science (it
  finds truths) / An art (it creates beauty) / A language (it is a way to
  express). No production topic asks this (body-text "language" hits are false
  friends).
Foundations and Axioms (`thr0008`–`thr0014`):
- **Do Foundations Matter?** (`thr0013`) — production `xth0002` Foundations asks
  *which* framework (ZFC / Category / HoTT), not *whether* foundations matter.
  Question-level gap.
Proof and Knowledge (`thr0015`–`thr0021`):
- (No fully-missing topics here — `thr0018`/`thr0019`/`thr0021` are covered,
  `thr0020` partial. The gap in this block is the *profession/education* side,
  below.)
How Mathematics Is Done (`thr0022`–`thr0027`):
- **Peak Age** (`thr0027`) — Young peak (creativity peaks early) / Lifelong
  (depth grows with age). No hit in production.
Machines and Mathematics (`thr0028`–`thr0031` — **3 of 4 missing**; the block the
synthesis says production lacks):
- **Training for the AI Era** (`thr0030`) — Conceptual core (deep ideas) /
  Formal and tool skills (work with machines). **Credit for Machine
  Contributions** (`thr0031`) — Tools, not authors (credit humans) /
  Acknowledge contribution (be transparent). Production `xth0073` Authorship &
  Credit is human-only. (AI Proving Theorems `thr0028` is covered by `xth0050`.)
The Mathematical Profession (`thr0032`–`thr0037` — **4 of 6 missing**):
- **Fields Medal Age Limit** (`thr0033`) — Keep (encourage the young) / Drop
  (honour work at any age). Only a body-text mention inside `xth0029` Reward
  (whose poles are Private Aesthetic Epiphany / Institutional Immortality).
  **Funding Basis** (`thr0034`) — Curiosity (fund the best ideas) / Impact (fund
  what helps). Zero "funding" hits anywhere in production Theori. **Military
  and Intelligence Work** (`thr0035`) — Acceptable (public service) / Refuse
  (keep distance). **Gender Gap** (`thr0036`) — Structural barriers (culture and
  bias) / Preferences and choices. Charged poles — neutrality check at build.
  (Publishing `thr0032` is covered.)
- **Ethical Responsibility** (`thr0037`) — Duties (mathematicians are
  responsible) / Neutral (mathematics is neutral). Zero "ethic" hits in
  production.
Learning Mathematics (`thr0038`–`thr0042` — **4 of 5 missing**; the whole
education block is absent from production):
- **Mathematical Talent** (`thr0038`) — Innate / Developed. **Proof in School**
  (`thr0039`) — Proof early / Fluency first. **Calculators and Technology**
  (`thr0040`) — Embrace / Restrict. **Competitions** (`thr0041`) — Valuable /
  Distorting. **Mathematics Anxiety** (`thr0042`) — Teaching and culture (it is
  made) / Inherent difficulty (it is hard). No hits for any of these in
  production (not even body text), except the false-friend fuzzy match of
  `thr0038` to one-word `xth0004` Mathematics and `thr0041` to `xth0012`
  Intuition.

## REDUNDANT / DUPLICATE

- **Pole-verified candidates (2 pairs, both borderline — distinct questions,
  shared subject):** `xth0001` Foundations of Mathematics (hexad-radar of
  schools: Platonism / Formalism / Intuitionism / Logicism / Structuralism /
  Quine–Putnam) vs `xth0002` Foundations (triangle of frameworks: ZFC /
  Category Theory / Topoi / HoTT) — the comparison's named example; `xth0004`
  Mathematics (Discovered / Invented, then discovered / Invented) vs `xth0005`
  The Mathematical Universe (Radical Mathematical Realism / Structural realism /
  Epistemic Anti-Realism). In both pairs the questions differ; whether that is
  "two topics" or "one topic asked twice" is a judgment call for the owner.
- **Not duplicates:** `xth0008` Abstraction style (Extreme Structural Abstraction
  vs Exceptional Concrete Jewels — a taste question) vs `xth0009` Abstraction
  level (How abstract should math be? High / Problem-pitched / Low) — 0.82 name
  similarity, different questions. `xth0016` Purpose (Pure / Pasteur's Quadrant /
  Applied) vs `xth0022` Values (Elegance vs Power) — different questions.
- The comparison's "4 near-duplicate pairs" (consolidated report §Findings: "Theori
  4") could not be reproduced from the inputs — the script's measure is not in
  the files supplied. The two pairs above are the strongest pole-verified
  candidates; the remaining two are unidentified.
- **One-word names (16, the group's joint-highest):** Foundations (`xth0002`),
  Mathematics (`xth0004`), Infinity (`xth0006`), Method, Thinking, Intuition
  (`xth0012`), Combinatorics, Continuity, Purpose (`xth0016`), Proof, Values
  (`xth0022`), Results, Beauty, Instrument, Reward (`xth0029`), Output. Note
  `xth0001` Foundations of Mathematics vs `xth0002` Foundations sit side by side
  in the same category — the clearest rename candidate in the group.
- **'vs.' names (22).**

## LAYER DECISION

- **Stance map:** independent accessible core (what mathematics is, foundations,
  proof, machines, profession, education) + production foundations and school
  archetypes. Synthesis: "Combine, independent core plus advanced layer" —
  production's 21 branch topics become an **opt-in advanced layer**, not the
  stance core. That is the second axis the consolidated report warns not to
  conflate with stance-vs-inventory: core-vs-advanced is separate from
  stance-vs-inventory. Which branch topics (if any) stay in the core is
  undecided — see NEEDS OWNER RULING.
- **Inventory layer: EXISTS as a proposal** — `comparison/inventory/theori-inventory.json`
  (skin `theoricapades-inventory`, meter `interest`, 18 topics in 6 categories,
  topics `xth5001`–`xth5018`, categories `xthc51`–`xthc56`, 5 archetype samples,
  0 fail / 0 warn; batch 2, "lighter"). All `type: single`. Categories: Puzzles
  and problems 3, Reading 3, Watching and listening 3, Tools and computation 3,
  Art and making 3, Clubs and events 3. Assessment: topics belong (logic and
  number puzzles, competition problems, proof assistants, origami, maths
  circles, Pi Day); no invented statistics; no glyphs; no `defaultLayout`;
  archetype ratings authored-by-rule. **Fit problem (synthesis's own words):
  "Workable but awkward"** — the synthesis assigns the *branch topics* as the
  inventory ("which fields of mathematics one works in"), but the built inventory
  file is an *interest* inventory (puzzles, videos, craft), not a branch
  inventory. The two disagree: the file and the synthesis propose different
  inventories. Owner to rule which one the inventory layer is — or whether both
  (branch inventory + interest inventory) are wanted. No exact name collision
  with stance topics; nearest is `xth5018` Mathematics museums (~ stance
  `xth0004` Mathematics, a false friend by name only). ID safety as Quanta
  (5001-block vs max `xth0074`; next free `xth0075`).
- **What breaks if adopted:** same as Quanta (separate skin file/meter). Extra:
  the branch-as-inventory idea would need the 21 branch topics re-cast or
  cross-referenced, not copied — they are stance topics (e.g. "Soft Functional
  Analysis vs. Hard Harmonic & PDE Analysis") and do not read as practices
  without re-authoring.

## ALREADY IMPLEMENTED — 18 (do not redo)

- Existence of Mathematical Objects (`thr0001`) → `xth0001` Foundations of
  Mathematics (hexad of 6 schools — richer). Discovered or Invented (`thr0002`)
  → `xth0004` Mathematics (question verbatim: "Is math discovered or
  invented?"). Actual Infinity (`thr0004`) → `xth0006` Infinity (diamond incl.
  Actual infinity / Potential infinity / Finitism poles). Effectiveness in
  Science (`thr0005`) → `xth0036` Unreasonable Effectiveness & Indispensability.
- Foundational Framework (`thr0008`) → `xth0002` Foundations (ZFC / Category /
  HoTT). Law of Excluded Middle (`thr0009`) → `xth0003` Excluded middle.
  Axiom of Choice (`thr0010`) → `xth0019` Axiom of Choice (AC) Stance.
- Purpose of Proof (`thr0015`) → `xth0039` Primary Purpose of a Mathematical
  Proof (triangle: Certitude / Understanding / New Methods). Computer-Assisted
  Proofs (`thr0016`) → `xth0017` Computer Proof (Accept / Accept, with audit /
  Reject — on the Four Colour Theorem). Formal Verification (`thr0017`) →
  `xth0018` Proof verification. Experimental Evidence (`thr0018`) → `xth0046`
  Experimental Mathematics & Symbolic Pattern-Hunting (Pure Deductive /
  Computation Inspires Conjectures / Full Discovery Engine). Rigor and
  Speculation (`thr0019`) → `xth0041` Speculative "Theoretical Mathematics" &
  Heuristics (Jaffe–Quinn debate). Reliability of the Literature (`thr0021`) →
  `xth0074` Do You Trust the Published Literature?
- Beauty as a Guide (`thr0023`) → `xth0024` Beauty ("Is beauty in math a guide
  to truth, or just a pleasure?"). Abstraction (`thr0025`) → `xth0008`
  Abstraction style (see REDUNDANT — the style question, not the level
  question). Lone or Collaborative (`thr0026`) → `xth0027` Social mode
  (diamond incl. Erdős Mode / Perelman-Grothendieck solitude / Polymath).
- AI Proving Theorems (`thr0028`) → `xth0050` AI & Automated Theorem Proving in
  Pure Math (poles incl. Threat to Human Understanding — see PARTIAL below).
  Publishing (`thr0032`) → `xth0051` Legacy Prestige Journals vs. Open Overlay
  Publishing + `xth0030` Output (tempo: Publish quickly / Publish, then perfect).
- **PARTIAL (9):** Truth beyond Proof (`thr0003`) — "Truth Outruns Proof" pole
  inside `xth0071` What Do Gödel's Incompleteness Theorems Mean?; Universality
  of Mathematics (`thr0006`) — one-vs-many in `xth0034` One true mathematics or
  many?; Continuum Hypothesis (`thr0011`) — the motivating question clause of
  `xth0035` Set-Theoretic Universe vs. Multiverse (poles are universe stances,
  not CH stances); Large Cardinals (`thr0012`) — "Extrinsic Fruitfulness
  Justifies Large Cardinals" pole inside `xth0037` Adopting New Axioms Beyond
  ZFC; Consistency of Foundations (`thr0014`) — Gödel/incompleteness in
  `xth0037`/`xth0071`; When Is a Proof Accepted (`thr0020`) — acceptance poles
  in `xth0017` (Four Colour only) + `xth0042` Refereeing Duty & Verification of
  Ultra-Long Proofs (monopole); Pure versus Applied Worth (`thr0022`) —
  `xth0016` Purpose asks orientation (Pure / Pasteur's Quadrant / Applied), not
  worth; Problem Solvers or Theory Builders (`thr0024`) — Theory Builder pole
  inside `xth0020` Conjecture orientation; Proof without Understanding
  (`thr0029`) — "Threat to Human Understanding" pole inside `xth0050`.

## NEEDS OWNER RULING

- **Core vs advanced:** which of the 21 Branches & Territory topics stay in the
  stance core and which move to the opt-in advanced layer? The synthesis says
  "production's foundations and branches as an advanced layer" — read literally
  that demotes the whole branch category out of the core. That is a structural
  decision, not a topic edit.
- **Inventory identity:** interest inventory (the built file) vs branch inventory
  (the synthesis) — or both. See LAYER DECISION.
- Demote/merge/delete of the Foundations pair (`xth0001`/`xth0002`) and the
  Mathematics pair (`xth0004`/`xth0005`): deletion breaks sample ratings.
- Rename of one-word topics (16), above all `xth0002` Foundations sitting next
  to `xth0001` Foundations of Mathematics.
- Split of the 21-topic Branches category into subcategories by field
  (synthesis): new subcategory IDs + `parentTopics` migration.
- Meter word: production `position`; independent has no stated meter word in the
  comparison (its meter is not recorded there — do not assume).
- School archetypes: "remain philosophical positions or become person-types?"
  (synthesis outstanding question) — archetype review suspended; record only.

## NOTES

- **Naming trap:** `thr0038` Mathematical Talent is NOT covered by `xth0004`
  Mathematics (the fuzzy name-match is a false friend — `xth0004` asks
  discovered-vs-invented). `thr0041` Competitions is NOT covered by `xth0012`
  Intuition. `thr0007` What Mathematics Most Resembles has no production
  counterpart despite body-text "language" hits.
- **Non-Western mathematics:** both versions lack it beyond one ethnomathematics
  archetype in the independent skin (comparison §11). Out of scope for a
  taxonomy-first graft unless the owner orders new research.
- **Blind status:** blind. Post-freeze gap: retrofit archetypes only
  (samples 11→17, incl. institutional archetypes IMU/Clay/curriculum per the
  comparison — the synthesis's "Add institutional archetypes" is already done).

---

# 4. Simul (simulcapades.json)

## Production — 80 topics, 17 samples (all archetype)

Categories: The Epistemology of Simulation 16 (`xsic01`), Methods 18 (`xsic02`),
Scale, Discretization & Time 13 (`xsic03`), The Machine & The Code 13
(`xsic04`), Trust, Error & Reproducibility 11 (`xsic05`), The Computational Life
9 (`xsic06`). Meter `stance`. Widgets: trilinear-line 54, triangle 10, diamond 5,
linear-sliders 4, monopole-slider 3, star-radar 2, xy-switchbox 2. Largest skin
in the group (80 topics, 237 poles). Methods (18) is flagged for splitting.

## MISSING — 21 (all frozen-independent 2-pole sliders → graft as trilinear-line)

Trusting Simulations (`sim0001`–`sim0008`; `sim0001`–`sim0004`/`sim0007` covered):
- **Tuning Event Generators** (`sim0005`) — Legitimate (tuning encodes known
  physics) / Masks physics (tuning hides gaps). No hit in production.
  **Simulation-Based Inference** (`sim0006`) — Embrace (likelihood-free
  inference) / Caution (simulator errors propagate). No
  "simulation-based inference / likelihood-free" hit in production.
  **Peer Review of Code** (`sim0008`) — Review (referees check code) /
  Infeasible (referees cannot run big codes). No "code review / peer review of
  code" hit; production `xsi0067` is about verification *discipline*, not
  refereeing.
First Principles at Scale (`sim0009`–`sim0014`):
- **Lattice or Data for g-2** (`sim0009`, triangle) — Settled by lattice /
  Still a hint / Need both. Live dispute; dating risk (cf. Experi `exp0010` —
  same muon g-2 anomaly from the simulation side; coordinator to decide whether
  both skins carry it). **Ab Initio Nuclear Physics** (`sim0010`) — Predictive
  (first principles reach heavy nuclei) / Phenomenology still needed.
  Production `xsi0007`/`xsi0008` carry ab-initio poles only for electronic
  structure/DFT, not nuclear. (Quantum Simulation's Advantage `sim0012`,
  Simulating Turbulence `sim0013`, Understanding from Simulation `sim0014` are
  covered/partial — see below.)
Machine Learning in Simulation (`sim0015`–`sim0021` — **5 of 7 missing**; the
block the synthesis says production lacks, despite production's ML-adjacent
topics):
- **AI Weather Forecasting** (`sim0017`) — AI-led / Physics-led. Only a
  body-text mention inside `xsi0050` Data Assimilation. **ML Baselines and
  Hype** (`sim0018`) — Reform (strict baselines and negative results) /
  Self-correcting. No hit. **Interpretability of Learned Models** (`sim0021`)
  — Required (we must see why) / Accuracy suffices (validate outputs). No hit.
  (ML Surrogates `sim0015`, Physics-Informed ML `sim0016`, Foundation Models
  `sim0019` are covered — production already has `xsi0079`, `xsi0060`,
  `xsi0063`; see ALREADY IMPLEMENTED. That corrects any read that production
  Simul has "no ML".)
Climate, Plasma and the Cosmos (`sim0022`–`sim0028`):
- **Climate Models for Policy** (`sim0022`) — Fit for policy / Unfit (too
  uncertain). Only body-text mentions inside `xsi0036`/`xsi0038`/`xsi0076`.
  **Hot Models and Model Weighting** (`sim0023`) — Weight by performance /
  Model democracy (equal weights). No hit. **Fusion Plasma Codes**
  (`sim0025`) — Predictive (codes can design machines) / Experiment-led (codes
  follow devices). Production has plasma *methods* (PIC vs Vlasov) but no
  fusion-codes topic (partial via method — see below). **Physicists Modelling
  Society** (`sim0027`) — Welcome (physics tools travel well) / Overreach
  (people are not particles). No "society/social" hit. **Archiving Simulation
  Output** (`sim0028`) — Archive (keep and share output) / Regenerate (keep
  code and inputs). No "archiving/archive output" hit; production `xsi0073`
  Scientific Data Formats, Provenance & Archival Longevity is about formats and
  FAIR data, not the archive-vs-regenerate choice.
Software, Hardware and Energy (`sim0029`–`sim0035`):
- **Software Citation** (`sim0030`) — Cite software (credit code authors) /
  Papers suffice. No hit. **Cloud or National Centres** (`sim0033`) — no
  "cloud / national centre" topic in production (HPC topics exist, the
  cloud-vs-centre choice does not). (RSE `sim0029`, Legacy Codes `sim0031`,
  Energy Cost `sim0032`, Open/Commercial Codes `sim0035` are partial/covered.)
Institutions and Policy (`sim0036`–`sim0042` — **all 7 missing**; the block the
synthesis says to adopt wholesale):
- **Allocating Supercomputer Time** (`sim0036`) — Capability (few large
  allocations) / Broad access (many users). **Export Controls on
  Supercomputing** (`sim0037`) — Necessary (security first) / Harmful to
  science. **Weapons Simulation** (`sim0038`) — no "weapons" hit anywhere in
  production. **Models in Emergency Policy** (`sim0039`) — Rely (best available
  evidence) / Caution (models as one input). **Computation in Physics
  Curricula** (`sim0040`) — Core (integrated in every course) / Elective
  (specialist option). No "curriculum" hit. **Funding Balance** (`sim0041`) —
  More to computation / Experiments first. No hit. **Supercomputer Rankings**
  (`sim0042`) — Useful (stable long-run yardstick) / Misleading (wrong metric).
  No TOP500/rankings hit.

## REDUNDANT / DUPLICATE

- **None pole-verified.** The comparison says "no near-duplicates" and my
  pole-checked pass agrees. Closest pair: `xsi0069` Uncertainty Quantification
  (UQ) Rigor (how rigorous must UQ be — Deterministic / Sensitivity sweeps /
  Full Bayesian) vs `xsi0072` Multifidelity UQ & Control Variates (monopole:
  prioritize multifidelity control variates) — related, different questions
  (a standard vs a technique priority). Not duplicates.
- **Name-similarity false friends to ignore:** `xsi0006` Simulation Trust vs
  `xsi0009` Simulators; `xsi0011` Predictability vs `xsi0023` Reproducibility;
  `xsi0032` Can a simulated mind be conscious? vs `xsi0034` Ethics of simulated
  minds — all distinct questions.
- **One-word names (18, the group's highest):** Purpose (`xsi0002`), Tradeoff,
  Validation (`xsi0005`), Forces, Simulators (`xsi0009`), Continuity,
  Predictability (`xsi0011`), Integration, Scope, Convergence, Hardware,
  Processor, Language, Solvers, MLIPs (`xsi0021`), Reproducibility (`xsi0023`),
  Breadth, Role (`xsi0029`).
- **'vs.' names (24).**

## LAYER DECISION

- **Stance map:** production epistemology + Trust/Error/Reproducibility, plus
  the independent Institutions and Policy block and climate-for-policy topics
  (the 21 MISSING). Synthesis fit: "Reasonable."
- **Inventory layer: DOES NOT EXIST — must be built from scratch.** No
  `simul-inventory.json`. Per decision (a) this is new work. The synthesis's
  assignment is the starting point: production Methods + Machine & Code read as
  a practice inventory (which methods and stacks one uses), and independent
  first-principles/ML topics as practices where they describe tools rather than
  policy. Same re-authoring caveat as Experi (stance topics re-cast as `single`
  topics with new 5001-block IDs — `xsi5001+` / `xsic51+` proposed; next free
  stance number is `xsi0081`). Owner/YoBiche to commission.
- **What breaks if adopted:** nothing yet — no file, no IDs reserved.

## ALREADY IMPLEMENTED — 15 (do not redo)

- Verification and Validation (`sim0001`) → spread across production `xsi0005`
  Validation (Empirical Validation First / Internal Code Verification First),
  `xsi0067` Formal Code Verification Discipline, and the Verification pole of
  `xsi0002` Purpose. The independent single V&V topic is subsumed, not missing.
- Simulation as Experiment (`sim0002`) → `xsi0003` Computational experiment
  (Real / Quasi-experiment / Metaphor). Code Comparison Projects (`sim0003`) →
  `xsi0071` Blind Multi-Code Intercomparisons (monopole). Bitwise
  Reproducibility (`sim0004`) → `xsi0023` Reproducibility + the
  'Bitwise Determinism vs. Statistical Reproducibility' topic.
- Open Simulation Code (`sim0007`) → `xsi0025` Code Openness (Radical
  Open-Source / Open on publication / Protected Competitive Advantage).
- Simulating Turbulence (`sim0013`) → `xsi0040` Turbulence & Nonlinear Cascade
  Strategy. Understanding from Simulation (`sim0014`) → `xsi0036` Prediction
  Fidelity vs. Conceptual Understanding.
- ML Surrogates (`sim0015`) → `xsi0079` ML Surrogate Out-of-Distribution
  Guardrails (diamond, 4 poles) + `xsi0051` ROM neural-manifolds pole.
  Physics-Informed ML (`sim0016`) → `xsi0060` Physics-Informed Neural Networks
  (PINNs): Promise or Hype? Foundation Models for Physics (`sim0019`) →
  `xsi0063` AlphaFold & Scientific Foundation Models.
- Km-Scale Digital Twins (`sim0024`) → `xsi0039` Physics-Based "Digital Twins":
  Genuine Paradigm or Buzzword Hype? Subgrid Physics in Cosmology (`sim0026`)
  → `xsi0037` Subgrid Tuning & Parameterization Honesty (general subgrid
  topic; the cosmology-specific framing is the only gap).
- Legacy Codes and Languages (`sim0031`) → `xsi0026` Legacy code. Energy Cost
  of Computing (`sim0032`) → `xsi0076` Energy & Carbon Ethics of Exascale
  Computing. Open or Commercial Codes (`sim0035`) → 'Software Ecosystem:
  Commercial Certified Suites vs. Open Community Flagships vs. Bespoke Codes'.
- **PARTIAL (6):** Exascale Payoff (`sim0011`) — `xsi0064` Algorithmic Innovation
  vs. Hardware/GPU Scaling + `xsi0076` cover where speedups come from and what
  they cost, but no "was exascale worth it" topic; Quantum Simulation's
  Advantage (`sim0012`) — Analog & Digital Quantum Simulators pole inside
  `xsi0042` Quantum Many-Body Simulation Frontier; AI-Written Research Code
  (`sim0020`) — `xsi0065` Automatic Code Generation & DSLs vs. Hand-Tuned
  Kernels is code generation, not AI/LLM authorship; Fusion Plasma Codes
  (`sim0025`) — plasma *methods* exist (PIC vs Continuum Vlasov), fusion-codes
  strategy does not; Research Software Engineers (`sim0029`) — RSE pole inside
  `xsi0029` Role (diamond: Physicist First / Physicist who ships software /
  RSE / Software as First-Class Output); GPU Portability (`sim0034`) —
  Performance-Portable Abstractions (Kokkos/SYCL) pole inside `xsi0065`.

## NEEDS OWNER RULING

- Stance-named archetypes: production samples include `sim-optimist` ("The
  Simulation Optimist") and `sim-skeptic` — the synthesis says they pre-load the
  position and proposes field-specific archetypes instead. Archetype review is
  suspended — record only, no action here. (Note: one production archetype is
  80+ on 64 of 80 topics per the comparison — the highest in the batch — but
  that figure describes production archetypes, not the frozen independent ones,
  and is out of scope.)
- Split of the 18-topic Methods category (synthesis): new subcategory IDs +
  `parentTopics` migration.
- Rename of one-word topics (18): ID-stable, user-visible.
- Build of the missing inventory layer (new work, commission + scope).
- Cross-skin duplication: muon g-2 (`sim0009` here vs Experi `exp0010`) — one
  home or both?
- Meter word: production `stance`; the independent meter is not recorded in the
  comparison — do not assume it matches.

## NOTES

- **Production is the thinnest-sourced skin in the group (2%: 5/237 poles)** vs
  independent 38% — the evidence graft matters most here, alongside Experi.
- **Naming trap:** `sim0006` Simulation-Based Inference has no production hit
  despite the similar-sounding `xsi0006` Simulation Trust and `xsi0050` Data
  Assimilation (whose "weather forecast" mention is body text only).
  `xsi0021` MLIPs is machine-learned interatomic potentials — a method topic,
  not the ML-in-simulation block the independent skin proposes.
- **Blind status:** blind. Post-freeze gap: none at topic level — but note the
  MANIFEST discrepancy in the header: `db5695f` did touch Simul (samples
  14→18) although MANIFEST says "none".

---

# 5. Matter (mattercapades.json)

## Production — 72 topics, 17 samples (all archetype)

Categories: The Applied Physics Philosophy & Strategy 12 (`xmac01`), Domains &
Scale 9 (`xmac02`), Quantum Technology & Hardware 12 (`xmac03`), Energy, Power
& Clean Technology 14 (`xmac04`), Materials & Fabrication 15 (`xmac05`), Life,
Medicine & the Applied Life 10 (`xmac06`). Meter `understanding`. Widgets:
trilinear-line 49, triangle 7, monopole-slider 6, star-radar 4, diamond 3,
linear-sliders 2, hexad-radar 1. The synthesis verdict differs from the rest of
the group: **Preserve independent base** (not Combine).

## MISSING — 23 (all frozen-independent 2-pole sliders except `mat0012` triangle)

Quantum and Correlated Materials (`mat0001`–`mat0007`; `mat0003`–`mat0005`
covered/partial):
- **ML-Predicted Crystals** (`mat0008`) is in the next block; this block's
  missing item is **Quantum Technology Timelines** (`mat0007`) — partial, see
  below. (Room-Temperature Superconductivity `mat0001` and Cuprate Mechanism
  `mat0002` are PARTIAL — see below.)
Materials Discovery and Supply (`mat0008`–`mat0014` — **6 of 7 missing**):
- **ML-Predicted Crystals** (`mat0008`) — Breakthrough / Overstated. Production
  `xma0002` Materials discovery covers computational-vs-lab design generally;
  ML-predicted crystals specifically: no hit. **DFT for Materials** (`mat0009`)
  — Reliable enough / Systematically limited. Body-text mention inside `xma0002`
  only. **Open Materials Databases** (`mat0010`) — Open by default /
  Proprietary allowed. No hit. **Mission or Curiosity** (`mat0011`) —
  Mission-driven / Curiosity-driven. No hit. **Critical Materials**
  (`mat0012`, triangle) — Substitute (design them out) / Diversify supply /
  Recycle. No "critical material / rare earth / supply chain" hit anywhere.
  **Helium Security** (`mat0013`) — Conserve and recycle / Leave it to the
  market. No hit. **Facility Data Ownership** (`mat0014`) — Open after embargo
  / Experimenters own it. No hit.
Semiconductors and Photonics (`mat0015`–`mat0021`):
- **Lithography Concentration** (`mat0016`) — Acceptable (natural monopoly) /
  Dangerous single point. No hit. **Chips Industrial Policy** (`mat0017`) —
  Worth it / Wasteful. No hit. **Open Chip Design** (`mat0021`) — Open (RISC-V
  and open tools) / Proprietary ecosystems. No hit. (End of Moore's Law,
  Beyond-Silicon, Optical Interconnects, Neuromorphic are partial/covered.)
Energy Technologies (`mat0022`–`mat0028`):
- **Space-Based Solar Power** (`mat0028`) — Pursue / Impractical. No hit.
  (Perovskite, SMRs, Nuclear-in-Decarbonisation, Long-Duration Storage are
  partial — see below.)
Medical and Radiation Physics (`mat0029`–`mat0034` — **all 6 missing**; production
has one broad topic, `xma0024` Medical physics, diamond: Therapy / Diagnostics /
Bioelectronics / Frugal Point-of-Care — none of the six is a pole of it):
- **Proton Therapy** (`mat0029`) — Expand / Evidence first. **FLASH
  Radiotherapy** (`mat0030`) — Fast-track / Premature. ("FLASH" hits in
  production are Flash/DRAM memory, not radiotherapy.) **Linear No-Threshold**
  (`mat0031`) — Keep LNT / Threshold or hormesis. Live public-health dispute —
  neutrality check at build. **Low-Field MRI** (`mat0032`) — Democratising /
  Limited (quality matters). **Radiofrequency Exposure** (`mat0033`) — Safe
  within limits / Precaution. **Medical Isotope Supply** (`mat0034`) — Reactors
  / Accelerators. Isotopes are a body-text mention inside `xma0024` only.
Industry, Translation and Facilities (`mat0035`–`mat0042`):
- **Corporate Research Labs** (`mat0035`) — Revive / Universities and startups
  suffice. Body-text mention inside `xma0034` Bridging the Hardware "Valley of
  Death" only. **Deep-Tech Funding** (`mat0037`) — Venture capital fits /
  Patient public capital. Front-matter mention only, not a topic.
  **Neutron Source Strategy** (`mat0038`) — Flagship sources / Many compact
  sources. No hit (`xma0042` On-Chip Quantum Light Sources is a false friend —
  light sources, not neutron sources). **Light-Source Upgrades** (`mat0039`) —
  Upgrade the flagships / Spread across users. No hit; production has no
  facility/beamline strategy topic at all. **Applied Physics Prestige**
  (`mat0040`) — Applied undervalued / Fundamental first. Body-text mentions
  inside `xma0029` Triumph and `xma0043` only; the fuzzy match to `xma0070`
  Applied Physics Aesthetic Ideal is a false friend (aesthetic ≠ prestige).
  **Physics Degrees for Industry** (`mat0041`) — Add industry skills / Keep
  fundamentals. No hit. (Spin-out Equity `mat0036` is partial; Technology Hype
  `mat0042` is covered.)

## REDUNDANT / DUPLICATE

- **No pole-verified duplicates.** The comparison/consolidated report say "4
  near-duplicate pairs" (by the script's measure, not supplied), but every
  name-similar candidate checks out as a distinct question on pole reads:
  `xma0017` Materials (Natural / Biomimicry / Engineered — "nature's materials
  or build your own?") vs `xma0002` Materials discovery (computational vs lab)
  vs `xma0018` 2D materials (Revolution / Useful / Hype) vs `xma0020`
  Metamaterials (Active chips vs Passive geometric metasurfaces) — four
  different questions sharing one word. `xma0019` Superconductors vs `xma0022`
  Semiconductors — different subjects (0.83 name similarity is a spelling
  artifact). `xma0023` Biophysics (universal laws vs atomistic specificity) vs
  `xma0024` Medical physics (treat vs diagnose) — different questions.
  `xma0012` Energy vs `xma0015` Energy storage — storage is a sub-question with
  its own poles (Short / Layered / Long-Duration). **Verdict: the 4-pair count
  looks like a name-similarity artifact; do not delete on its strength.** If
  the coordinator wants deletions here, the script's pairs must be produced
  first.
- **One-word names (18, joint-highest):** Orientation (`xma0004`),
  Miniaturization, Tradeoff, Expectations (`xma0011`), Energy (`xma0012`),
  Fusion (`xma0013`), Baseload, Optimization, Materials (`xma0017`),
  Superconductors (`xma0019`), Metamaterials (`xma0020`), Nanofabrication,
  Semiconductors (`xma0022`), Biophysics (`xma0023`), Imaging, Sector,
  Identity, Triumph (`xma0029`).
- **'vs.' names (18).**

## LAYER DECISION

- **Stance map — the verdict that needs care.** The synthesis says "Preserve
  independent base": stance from the independent 42 concrete questions +
  cap-compliant archetypes, inventory from production domain topics. Read
  literally, that rebuilds the stance map on the independent base and demotes
  the 72 production stance topics — the largest structural change in Group A.
  It is **not** covered by the four owner decisions (decision (a) says both
  layers exist; it does not say which side supplies the stance map). **This
  needs an explicit owner ruling before any build:** preserve-independent-base
  vs combine-with-production-base (the other four skins' pattern). Until ruled,
  the plan should treat Matter as: independent 23 MISSING + 14 PARTIAL as graft
  candidates onto production (the combine reading), with the
  preserve-independent-base reading recorded as the synthesis's recommendation
  awaiting ruling.
- **Synthesis text error (flag, not a ruling):** the Matter synthesis's "Retain
  from the existing skin" line reads "All independent categories" and its
  "Retain from the independent skin" line reads "Production's fabrication and 2D-
  material topics…" — the two lines are swapped. Intended reading is evidently
  the reverse. The coordinator should confirm with the synthesis author rather
  than quote it as written.
- **Inventory layer: EXISTS as a proposal** — `comparison/inventory/matter-inventory.json`
  (skin `mattercapades-inventory`, meter `interest`, 18 topics in 6 categories,
  topics `xma5001`–`xma5018`, categories `xmac51`–`xmac56`, 5 archetype samples,
  0 fail / 0 warn; batch 2, "lighter"). All `type: single`. Categories:
  Electronics and building 3, Quantum, hands on 3, Energy at home 3, Materials
  and fabrication 3, Following the field 3, Places and events 3. Assessment:
  topics belong (electronics kits, amateur radio, programming real quantum
  computers, home solar, 3D printing, makerspaces, museum/lab open days); no
  invented statistics; no glyphs; no `defaultLayout`; archetype ratings
  authored-by-rule. **Fit problem:** the synthesis assigns the inventory to
  *production's domain topics* ("which areas I work in or follow"), but the
  built file is an *interest* inventory (hobbies and outings), like Theori's —
  the same file-vs-synthesis disagreement as Theori. Owner to rule which one the
  inventory layer is. No exact name collision with stance topics; nearest is
  `xma5008` Energy monitoring (~ stance `xma0015` Energy storage — different
  things). Note `xma5004` Programming real quantum computers sits close in
  subject to stance `xma0008` Quantum Computing Hardware — interest vs stance
  again, acceptable but visible side by side. ID safety as Quanta (5001-block vs
  max `xma0072`; next free `xma0073`).
- **What breaks if adopted:** same as Quanta (separate skin file/meter), plus the
  stance-base question above. If the independent base is adopted as the stance
  map, the inventory file's `mattercapades-inventory` skin id and the stance
  skin id must not collide with the existing `mattercapades` — they don't (new
  skin id), but the app's skin routing/wiring for a replaced stance map is a
  YoBiche decision.

## ALREADY IMPLEMENTED — 5 (do not redo; the thinnest overlap in the group)

- Majorana Qubits (`mat0003`) → `xma0044` Topological Qubits & Majorana Zero
  Modes (same subject as a topic; question is evaluation after contested
  signals/retractions). Quantum Hardware Race (`mat0004`) → `xma0008` Quantum
  Computing Hardware (hexad-radar of 6 modalities — richer). Twisted and 2D
  Materials (`mat0005`) → `xma0018` 2D materials + '2D Twistronics vs. Bulk 3D
  Crystals'. Neuromorphic and Analog AI Hardware (`mat0020`) → `xma0051`
  Neuromorphic & Memristive Hardware Physics. Technology Hype (`mat0042`) →
  `xma0033` Anti-Hype & Extraordinary-Claim Discipline (monopole-slider; same
  question, different name).
- **PARTIAL (14) — pole-level or framing-level coverage; promote-or-leave is a
  plan decision:** Room-Temperature Superconductivity (`mat0001`) — the
  contested-superconductor case (Dias retractions, LK-99 era) is the motivating
  question of `xma0033`, and Extreme-Pressure Hydrides is a pole of `xma0019`
  Superconductors; no standalone RTSC topic. The Cuprate Mechanism (`mat0002`)
  — Unconventional Cuprate / Nickelate Physics pole in `xma0019`. Topological
  Materials in Devices (`mat0006`) — `xma0044` covers topological qubits as
  hardware; broader devices angle is pole-level. Quantum Technology Timelines
  (`mat0007`) — `xma0011` Expectations (Breakthrough near / Cautious optimism /
  Oversold) is the timeline question in stance form; no dated timeline. End of
  Moore's Law (`mat0015`) — Dimensional Silicon Scaling (Moore's Law) pole in
  `xma0022` Semiconductors. Beyond-Silicon Channels (`mat0018`) —
  Beyond-Silicon Heterogeneous Integration pole in `xma0022`. Optical
  Interconnects (`mat0019`) — Optical Interconnects + Electronic Logic pole in
  `xma0061` Electrical Interconnects vs. Integrated Silicon Photonics.
  Perovskite Solar (`mat0022`) — Perovskite-on-Silicon Tandems pole in `xma0054`
  Photovoltaics. Cheap Solar and the Grid (`mat0023`) — Grid-Scale Batteries /
  Grid Transmission poles in `xma0012` Energy + Centralized grid pole in
  `xma0014` Baseload. HTS Magnets (`mat0024`) — Compact High-Field HTS Tokamaks
  pole in `xma0013` Fusion. Small Modular Reactors (`mat0025`) — SMR pole in
  `xma0072` Nuclear Fission Architecture. Nuclear in Decarbonisation
  (`mat0026`) — the framing question of `xma0072` ("If nuclear fission scales
  for decarbonization, which reactor architecture…"). Long-Duration Storage
  (`mat0027`) — Long-Duration pole in `xma0015` Energy storage. University
  Spin-out Equity (`mat0036`) — Commercial Patents & Spin-Out Startups pole in
  `xma0028` Intellectual property.

## NEEDS OWNER RULING

- **Stance base: independent 42 vs production 72** (see LAYER DECISION). The
  single biggest ruling in Group A. If independent-base is ruled: what happens
  to the 72 production stance topics — inventory, advanced layer, or deletion?
  Deletion breaks sample ratings in 17 archetypes; that alone forces an explicit
  ruling and a migration plan.
- **Inventory identity:** interest inventory (the built file) vs production-domain
  inventory (the synthesis) — or both. Same disagreement as Theori.
- **"Add cost-and-scaling topics, if the owner wants an engineering-economics
  angle"** (synthesis) — explicitly conditional; also "not checked whether
  production covers it". Production does cover cost/scale in places (`xma0012`
  Energy, `xma0034` Valley of Death) — check before adding anything.
- Rename of one-word topics (18): ID-stable, user-visible.
- Inventory ID block (`xma5001+` / `xmac51+`): confirm vs "next free number"
  (`xma0073`) at wiring.
- Meter word: production `understanding`; independent meter not recorded in the
  comparison — do not assume.
- Note the synthesis's own caveat: independent topics "may over-rely on topical
  items that will date" (RTSC claims, chips policy, proton therapy evidence) —
  the same dating risk as Experi's open questions, with no snapshot marker
  proposed for Matter.

## NOTES

- **Independent is the only cap-compliant frozen skin in the batch** (0 of 15
  archetypes over the cap, max 3 topics at 80+; comparison) and the best-evidenced
  (62%). Production is the mirror image (16/16 archetypes over the cap, one at
  80+ on 61 of 72 topics; 9% sourced). That asymmetry is *why* the synthesis
  says preserve-independent-base — but archetypes are out of scope here, so the
  ruling must be taken on topic/taxonomy grounds, not on the cap figures.
- **Naming traps:** "Room-Temperature" hits in production are Room-Temperature
  CMOS (`xma0049`), not superconductivity. "FLASH" hits are Flash/DRAM memory.
  "Light source" in `xma0042` is on-chip quantum light sources, not facility
  light sources (`mat0039`). "Hype" in `xma0018` is a question clause about 2D
  materials, not the technology-hype topic (`mat0042` → `xma0033`).
- **Blind status:** blind. Post-freeze gap: **none** — Matter is the only Group A
  skin with no post-freeze retrofit at all (samples still 15, topics untouched).
- **Consolidated-report cross-reference:** Matter is listed under "Preserve
  independent base" (1 of 25) and under the science-cluster shared-module
  suggestion. The "combine least trusted" warning does not name Matter, but its
  5/42 covered count is the group's thinnest overlap — the coordinator should
  treat the Matter verdict as the least name-supported in Group A and the most
  dependent on the owner's stance-base ruling.

---

## Group summary table (for the coordinator)

| Skin | Prod. topics / poles | Samples | Ind. COVERED / PARTIAL / MISSING (of 42) | Inventory layer | Verdict in synthesis |
|---|---|---|---|---|---|
| Quanta | 70 / 221 | 17 | 25 / 5 / 12 | EXISTS (proposal, 25 topics) | Combine |
| Experi | 73 / 219 | 11 | 13 / 7 / 22 | NONE — build from scratch | Combine |
| Theori | 74 / 212 | 19 | 18 / 9 / 15 | EXISTS (proposal, 18 topics) | Combine, independent core + advanced layer |
| Simul | 80 / 237 | 17 | 15 / 6 / 21 | NONE — build from scratch | Combine |
| Matter | 72 / 216 | 17 | 5 / 14 / 23 | EXISTS (proposal, 18 topics) | Preserve independent base |

**Totals:** 369 production topics, 81 samples, 93 MISSING graft candidates, 41
PARTIAL (pole-level) candidates, 3 inventory proposals to assess, 2 inventory
layers to build, 1 stance-base ruling (Matter), 1 schema proposal (Experi
dated-snapshot marker), 1 file-vs-synthesis inventory disagreement (Theori,
Matter — same shape in both).

**Nothing in this file proposes a new skin, touches archetypes, or writes to any
repo.** All IDs cited are production IDs (verified in the JSONs) or frozen
independent IDs (`qnt`/`exp`/`thr`/`sim`/`mat` + 4 digits). Graft IDs are the
next free numbers listed in the header.
