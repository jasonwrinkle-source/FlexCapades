# Widget-Fit Audit — Findings (2026-11-30)

**Commissioned by:** the owner, 2026-11-30 ("do systematic widget-fit audit across all 23 skins").
**Reviewer:** Clawdia, with eleven parallel per-skin review passes.
**Scope:** all 1,751 topics in the 23 production skins. Each topic's *effective* widget was resolved through the app's own assignment chain (skin JSON → skin-loader defaults → `sxWidgetConfig` → the placard's rendering branches) and judged against its question and poles. Quest's 82 topics are covered by reference: they received a full per-topic audit earlier the same day in the Quest rating-coherence audit, and its five outstanding geometry disagreements have since been ruled on and implemented.
**Result in one line:** the large majority of topics fit their widgets. Some 240 flags were raised (≈70 MISFIT, ≈165 CONTESTABLE, counting three class lines that cover 45 topics between them) — but the findings that matter most are not taste calls: they are a small set of *rendering defects*, verified in the code and, for one case, live in the app, where poles a topic declares cannot be reached on the rating placard at all.
**Nothing in this document changes any skin.** These are findings for the owner's rulings, in the pattern of the two rating-coherence audits.

## Method and rubric

Reviewers judged fit under a fixed rubric and a conservative bar (a difference of taste is not a misfit):

- **R1** A trilinear-line needs an ordered continuum with a genuine middle pole. Three independent alternatives on a line is a misfit.
- **R2** A triangle needs three competing pulls on relative emphasis. Stages, sequences, or two opposites plus an unrelated third are misfits or contestable.
- **R3** A two-pole switchbox's poles must be independently variable — rating both high must be coherent. Strict opposites of one dimension are contestable (one axis counted twice); a pole that is merely the absence of the other is a misfit.
- **R4** Give/receive geometry must match a genuinely directional question, and vice versa.
- **R5** A single-pole question naming two or more distinct objects is a misfit.
- **R6** Radar poles (4–10) must be parallel, independent affinities of one kind. Mutually exclusive choices on a radar are a misfit; mixed kinds are contestable.
- **R7** Diamond/quad poles should be two crossing dimensions or four parallel affinities.
- **R8** An exclusive "which one" question on an all-high widget is a misfit; a "how much" question with no degree axis is a misfit.

Mechanical checks ran first (unresolved widgets, type/pole-count mismatches, non-canonical widget names, missing give/receive labels); the judgment pass then confirmed or dismissed each flag against the question text.

## Part 1 — Rendering defects (verified; not matters of taste)

The placard (the rating dialog, `03e1a`) chooses its rendering branch by the widget **name string**, and each radar branch reads a **fixed number of poles**. The skin loader always supplies a widget name, so the placard's pole-count fallback (`03e1a`, the `shape.widget ||` chain) never rescues a topic whose name and pole count disagree. Two defect classes follow.

### D1. Named radars with more poles than the branch renders

The star-radar branch is hard-coded to five poles (it reads `ratings[0]`–`ratings[4]` and labels five pole elements). Topics that name `star-radar` with six or seven poles lose the extra poles on the placard — they are stored in profiles and counted in exports, but a user cannot see or rate them in the dialog:

- Quanta **xqa0001** Quantum Interpretations — 6 poles. **Verified live:** the placard shows the pentad wrap with five labels (Copenhagen, Many-Worlds, De Broglie-Bohm, QBism, GRW); the sixth pole, Relational Quantum Mechanics, does not appear.
- Quanta **xqa0006** Approaches to Quantum Gravity — 6 poles.
- Chemistry **xch0016** The Branches of Chemistry — 7 poles (two unreachable).
- Matter **xma0008** — 6 poles.
- Praxi **xpr0027** — 6 poles.
- Theori **xth0001** — 6 poles.

The same fixed-count pattern appears in the other radar branches (assignments read in code), which makes two more topics the same class: Dharma **xdh0019** carries 5 poles on a `diamond` (four rendered), and Fores **xfo0005** carries 8 poles on a `heptad-radar` (seven rendered; the topic's own question says "seven").

**Fix shape:** rename each topic's widget to the canonical name matching its pole count (hexad-radar, heptad-radar, octad-radar; star-radar only for five), or trim/merge poles where the count itself is wrong. No rating data changes: stored values for the hidden poles already exist and become reachable.

### D2. Non-canonical widget names fall through to the two-pole rendering

A widget name that matches no placard branch falls into the generic final branch, which renders the two-pole cross-slider path using the first two pole keys. Every pole after the second is unreachable on the placard:

- **Sage (20 topics):** the model-choice topics (xsa0001–xsa0007, xsa0017, xsa0025, xsa0035, xsa0038, xsa0041–xsa0046, xsa0048–xsa0050) declare widget `switchbox` with **four** poles (the rival models). Only the first two render. One further Sage topic declares `slider`. Sage's vocabulary is its builder's own; the skin was wired live on 2026-11-30 with its JSON otherwise intact, so this defect shipped with the wiring. (The list view and map render these topics; the *placard* is where poles 3–4 are lost.)
- **Lingua:** legacy widget names throughout — `line` (not `trilinear-line`) on three-pole topics, `switchbox`, `sliders`. A `line` topic also fails the loader's trilinear-line test, so its stance is stored per-pole rather than as the single `line` scalar the geometry intends. This is the vocabulary item left open as DP9 in the non-Quest coherence audit, now with rendering consequences attached.
- **Philos xph0022:** widget `puck` (4 poles) — same fall-through.
- **Fast xfa0010:** widget `radar` with 6 poles — same fall-through, on top of the count question.

**Fix shape:** canonicalise the names in the skin JSONs (Sage's four-pole topics to the four-pole polygon geometry their questions intend — see Part 2, item S1; Lingua's `line` → `trilinear-line`, with a stance-form check on existing profiles; `puck`/`radar` → the canonical name for their pole counts).

### D3. Two Sex topics where the geometry and the record disagree

- **t0118:** the give/receive labels are inverted against the question — give reads "on me", receive reads "on them". A label swap, no geometry change.
- **t0334 (Edge Play):** this audit's reviewer, judging from the question ("how far past safe you go" — a degree), calls the give/receive pair a misfit and suggests a monopole. The rating-coherence audit, judging from the data (18 archetypes rate it as `{give, receive}` dicts), had its type corrected *to* `give_receive` in fix pass 1. The two audits disagree because the question and the ratings genuinely point different ways. Recorded here as an open conflict for the owner's ruling; neither audit's fix should silently override the other.

### D4. Sex topics whose geometry lives only in code

52 Sex topics declare no widget, type or poles in the skin JSON; their geometry is supplied entirely by app code (the `sxWidgetConfig` hardcoded tables). 18 of them were flagged "contestable" by the reviewer for exactly one reason: fit cannot be verified from the skin file. **Recommendation:** declare type/widget in the JSON for these topics, so the portable file states its own geometry — the same self-containment principle the owner approved for sample ratings in the coherence audit.

## Part 2 — Questions for the owner's ruling

### Q1. The two-pole "strict opposites" class (~50 topics)

The single largest flag class: two-pole topics whose poles are opposite ends of one dimension (Polis ×5, Tech ×7, Voca ×3, Nous ×8, Philos ×5, Lingua ×8, Dance ×6, Flex ×2, Fores ×4, Bio ×1, Fast ×1, Aesth ×0 — the Aesth reviewer notably declined to flag its craft-commitment pairs). Under R3 these double-count one axis.

The counter-argument is the house model itself, and it is stated here fairly: the switchbox rates **advocacy and receptivity per pole independently**, and a person can coherently hold "strongly for A, somewhat open to B" — ambivalence and context-dependence are real stances in this system, and a single trilinear-line cannot express them. Several reviewers suggested a bipolar slider (a superseded name for the same geometry); others suggested a trilinear-line; they did not agree with each other, which is itself evidence this is a design-philosophy question rather than a defect list. **The owner is asked to rule the class once** (keep the switchbox as the house geometry for two-pole topics, or convert the class), rather than topic by topic. One member deserves individual attention regardless: Polis **xpo0111** (Proportional representation, created in the coherence fix pass) — winner-take-all advocacy was *defined* as the negation of proportional advocacy in that pass's fill rule, so for this topic the double-counting is not philosophical but arithmetic.

### Q2. Exclusive-choice questions on all-high widgets (~12 topics)

Radars and diamonds whose poles are mutually exclusive doctrines or regimes, where the question asks "which one" (Polis xpo0009 operating systems; Chemistry xch0007 periodic tables, xch0004 reduction–emergence; Simul xsi0030 truth-claims; Philos xph0024 God-belief; Fores xfo0037 presence doctrines; Theori xth0001; Praxi xpr0027; Aesth xae0027 dietary identities). Rating every pole high is formally possible and substantively incoherent. Whether that is a defect depends on the same philosophy as Q1 — an affinity map deliberately lets a holder express sympathy for several rivals — but the *question wording* on these topics asks for a single choice, which the widget cannot express. Ruling requested: reword the questions to affinity form, convert the topics to forced-choice geometry, or accept the mismatch as house style.

### Q3. Mis-ordered trilinear middles (reorder-only fixes)

Thirteen topics sit on a genuine continuum but declare the wrong pole in the middle (the middle is stored as a position on the line, so this misstates every rating's meaning along the axis). Reordering poles is a data-only change with a defined migration for stored line values, and under the owner's geometry ruling ("apply the obvious retrospective fixes") these are candidates for wholesale approval:

xpo0090, xpo0108 (Polis) · xex0009, xex0018 (Experi) · xma0030 (Matter) · xfo0116 (Fores) · xth0032 (Theori) · xph0027 (Philos) · xvo0030 (Voca — "Bounded" is the middle amount) · xfa0029 (Fast) · xfl0002 (Flex) · xbi0018 (Bio) · xae0046 (Aesth).

### Q4. Trilinear-lines carrying three independent alternatives

The largest MISFIT family after D1/D2: lines whose three poles are not a continuum at all (Tech xte0034, xte0037, xte0038, xte0039, xte0040; Voca xvo0029, xvo0031, xvo0033; Simul xsi0041; Chem xch0041; Polis xpo0091; Experi xex0032; Matter xma0031; Fores xfo0048; Dance xda0084, xda0085, xda0086; Flex xfl0001, xfl0005, xfl0012, xfl0019; Bio xbi0042, xbi0043; Aesth xae0039, xae0049, xae0050; Philos xph0025, xph0026, xph0030; Quanta xqa0033; Lingua xli0016, xli0029, xli0036, xli0037; Dharma xdh0041). The reviewers' suggested remedy is uniformly the triangle. Unlike Q3, converting a line to a triangle changes the stored stance form (one scalar → three values) and needs a migration ruling per the established pattern — but the *class* can be ruled once, with the per-topic list in the appendix as the schedule.

### S1. Sage's four-pole topics: which geometry?

Independently of the D2 naming defect, Sage's 20 model-choice topics need a geometry decision: four rival models as parallel affinities suggest the four-pole polygon (diamond/tetrad rendering); the reviewers suggested star-radar, which is the five-pole name and would repeat the D1 mistake. Recommendation: the four-pole polygon.

## Part 3 — Smaller certain items

- **Sex role-choice monopoles:** t0143 (pirate or prize), t0148 (robot or programmer), t0275 (modelling vs collecting) ask *which role* on a single slider — R5 misfits; a give/receive pair expresses them. t0436's triangle holds two opposite verdicts plus a qualifier — a monopole expresses it.
- **Questions asking two things on one widget:** Fores xfo0064 and xfo0034, Dance xda0049 (giving a refusal vs receiving one — a give/receive pair), Quanta xqa0065, Lingua xli0033 — each wants a split or a second slider.
- **Philos xph0015** has no question at all, only a title; its geometry cannot be judged until a question is authored.
- **Count/name mismatches** beyond Part 1: xph0019 (3 poles named as a switchbox), xdh0019 (also Part 1), xfa0010 (also Part 1).
- **Quest, by reference:** all 82 topics were verified in the Quest coherence audit; its geometry outcomes (triangles for Build optimisation/Advancement/Loot, give/receive for Teaching and Moral dilemmas, the Character voices conversion and the Traps label under the owner's five rulings of 2026-11-30) stand as that audit's record.

## Appendix — per-skin flagged topics

Verdict key: MISFIT = the geometry cannot express the question; CONTESTABLE = a reasonable holder of the current design could defend it, but the tension is real. Line format: topic — verdict — current geometry — problem — suggested geometry. Questcapades (82 topics) is covered by the Quest rating-coherence audit of 2026-11-30 (see Part 3) and is not repeated here.

## Sex A (191 reviewed)
- 18 topics CONTESTABLE only because code-resolved (t0002, t0003, t0006, t0007, t0045, t0097, t0106, t0107, t0108, t0127, t0131, t0140, t0152, t0153, t0176, t0181, t0196 + one more) — widget supplied by app code, not declared in the skin file; fit cannot be verified from the JSON. (Consolidate as ONE class finding, not 18 lines.)
- t0434 — CONTESTABLE — triangle — 24/7 and scene-only are scope endpoints; 'Depends (negotiated)' is a non-position, not a competing pull — trilinear-line (24/7 — negotiated — scene-only)
- t0118 — CONTESTABLE — give/receive pair — Labels inverted: give reads 'on me', receive 'on them', opposite the question's doer/feeler direction — swap labels
- t0143 — MISFIT — monopole (single) — Question asks which role, pirate or prize; one slider cannot express role choice — give/receive pair
- t0148 — MISFIT — monopole (single) — Question asks robot or programmer; one slider cannot express which role appeals — give/receive pair

## Sex B (191 reviewed)
- t0275 — MISFIT — monopole (single) — Two distinct roles (modelling for the camera vs collecting images) on one slider — give/receive pair
- t0334 — MISFIT — give/receive pair — Question asks how far past safe you go, a degree not a direction; no give/receive labels exist — monopole (single). NOTE: conflicts with fix pass 1, which set t0334's type to give_receive because its 18 sample ratings are {give, receive} dicts. Needs care in consolidation: the ratings say direction, the question says degree. Flag as a genuine tension for Jason.
- t0369 — CONTESTABLE — give/receive pair — Question asks lifestyle-vs-scene scope; pair captures who serves but not the scope axis — trilinear-line
- t0407 — CONTESTABLE — diamond — Versatile is a blend of Top and Bottom, not a fourth parallel pole — triangle
- t0414 — CONTESTABLE — diamond — Poles are alternative climax styles mixing process, outcome and quality — star-radar
- t0415 — CONTESTABLE — diamond — Five shapes listed for a four-pole diamond; exclusive alternatives of mixed kinds — star-radar
- t0425 — CONTESTABLE — heptad-radar — Seven poles are mutually exclusive combinations of three components, not independent affinities — triangle
- t0430 — CONTESTABLE — triangle — Poles form one ordered permeability continuum — trilinear-line
- t0433 — CONTESTABLE — triangle — Real, aspirational and not-real are belief/experience stances, not competing pulls — trilinear-line
- t0436 — MISFIT — triangle — Hot and Not-for-me are opposite verdicts, Situational a qualifier; none are competing pulls — monopole (single)

## Polis (111 reviewed)
- xpo0006 — CONTESTABLE — diamond — Rival macro doctrines as affinities; MMT/Keynesian and austerity/sound-money overlap — star-radar
- xpo0009 — MISFIT — hexad-radar — Question asks which single operating system should govern; radar lets mutually exclusive regimes all rate high — forced-choice single pick
- xpo0057 — CONTESTABLE — trilinear-line — Court size and term limits are independent reforms, not points on one continuum with keeping it — star-radar
- xpo0058 — CONTESTABLE — trilinear-line — Rights-protection, restraint, textualism are rival philosophies; restraint is not between the other two — triangle
- xpo0065 — CONTESTABLE — diamond — Three legality positions plus a jurisdiction pole; who decides is orthogonal — trilinear-line, states pole out
- xpo0090 — CONTESTABLE — trilinear-line — Two-state settlement is the genuine middle but sits at the end — trilinear-line, reordered
- xpo0091 — MISFIT — trilinear-line — Aid, military intervention, non-intervention are independent alternatives; intervention not between aid and abstention — triangle
- xpo0094 — CONTESTABLE — xy-switchbox — Agency autonomy vs elected control are strict opposites of one dimension — trilinear-line
- xpo0095 — CONTESTABLE — xy-switchbox — Counter-majoritarian checks vs direct mandate are strict opposites — trilinear-line
- xpo0096 — CONTESTABLE — xy-switchbox — State neutrality vs moral formation are strict opposites — trilinear-line
- xpo0098 — CONTESTABLE — trilinear-line — Middle pole swaps the tax's structure rather than sitting between raising and abolishing — triangle
- xpo0105 — CONTESTABLE — xy-switchbox — Popular election vs legislative selection of Senators are mutually exclusive opposites — trilinear-line
- xpo0107 — CONTESTABLE — trilinear-line — 'Harmful' and 'unnecessary' are both opposition, differing in rationale not degree — monopole-slider
- xpo0108 — CONTESTABLE — trilinear-line — Genuine middle (official-with-accommodation) sits at the end — trilinear-line, reordered
- xpo0109 — CONTESTABLE — trilinear-line — 'Harmful' and 'unnecessary' are two rationales for the same 'no' — monopole-slider
- xpo0110 — CONTESTABLE — trilinear-line — Middle pole 'shifted over time' states no holdable position; question is binary — xy-switchbox
- xpo0111 — CONTESTABLE — xy-switchbox — Winner-take-all and proportional are strict opposites; switchbox double-counts (NOTE: xpo0111 was authored in fix pass 1 as a switchbox following the skin's 2-pole pattern; the R3 objection applies to many Polis switchboxes — class finding.)

## Fores (118 reviewed)
- xfo0007 — CONTESTABLE — diamond — Four mutually exclusive doctrines; neither crossing dimensions nor parallel affinities — triangle
- xfo0064 — MISFIT — monopole-slider — Question asks two distinct things (how God is known; whether natural knowledge suffices for salvation) — two sliders / split
- xfo0108 — CONTESTABLE — xy-switchbox — Strict opposites of one dimension; high on both incoherent — monopole-slider
- xfo0009 — CONTESTABLE — diamond — Four mutually exclusive identity claims — triangle
- xfo0012 — CONTESTABLE — trilinear-line — Third pole 'manner not defined' exits the timescale continuum — triangle
- xfo0116 — MISFIT — trilinear-line — Declared middle 'Specially created' is an endpoint position; the hybrid belongs in the middle — reorder
- xfo0005 — MISFIT — heptad-radar — Eight poles listed on a seven-pole radar; the question itself says seven — octad-radar
- xfo0006 — CONTESTABLE — octad-radar — Poles mix practices, doctrines, sacraments, mystical paths — star-radar of parallel affinities
- xfo0118 — MISFIT — xy-switchbox — Poles are historical states (before 1978 / from 1978), not rateable stances — monopole-slider
- xfo0034 — MISFIT — monopole-slider — Question joins two objects (discipline; who counts as member) — two sliders / split
- xfo0096 — CONTESTABLE — xy-switchbox — 'Primary' is zero-sum; belief and practice cannot both be primary — trilinear-line
- xfo0025 — CONTESTABLE — trilinear-line — Prevenient grace concerns timing, not a further degree — triangle
- xfo0027 — CONTESTABLE — triangle — Third pole answers a different question (not how Christ's death saves) — star-radar
- xfo0037 — MISFIT — star-radar — Mutually exclusive doctrines as independent affinities; two poles overlap 'truly present' — trilinear-line
- xfo0090 — CONTESTABLE — trilinear-line — All poles positive, two near-duplicates; no not-required endpoint on an obligation question — add pole
- xfo0111 — CONTESTABLE — xy-switchbox — Strict opposites of one dimension — monopole-slider
- xfo0042 — CONTESTABLE — trilinear-line — Endpoint 'permitted as last resort' not clearly more permissive than middle — clarify endpoint
- xfo0109 — CONTESTABLE — xy-switchbox — Refuse and Permit are strict opposites — monopole-slider
- xfo0050 — CONTESTABLE — trilinear-line — First pole 'Games of chance' names the topic, not a position — define poles
- xfo0048 — MISFIT — trilinear-line — Three aspects (holiness, rest, worship) on one line; none between the others — linear-sliders
- xfo0063 — CONTESTABLE — diamond — Four mutually exclusive states — triangle
- xfo0105 — CONTESTABLE — trilinear-line — First pole denies the premise; other two answer location — xy-switchbox
- xfo0110 — MISFIT — xy-switchbox — Second pole 'Not possible' is merely the negation of the first — monopole-slider
- xfo0115 — CONTESTABLE — xy-switchbox — Strict opposites on one scope dimension — trilinear-line

## Experi + Matter (145 reviewed)
- xex0009 — CONTESTABLE — trilinear-line — Hybrid is the genuine midpoint yet sits at an end — reorder
- xex0013 — CONTESTABLE — diamond — Three poles form one strictness continuum; fourth is an unrelated early-reporting stance — line + separate monopole
- xex0018 — CONTESTABLE — trilinear-line — Two near-identical skeptic poles crowd one end; Agnosticism the true midpoint sits third — reorder
- xex0025 — CONTESTABLE — trilinear-line — Coopetition means doing both at once, not an extreme beyond Collaboration — xy-switchbox
- xex0032 — MISFIT — trilinear-line — 'Fund differently' is orthogonal, not the far end of generous–sparing — triangle
- xex0043 — CONTESTABLE — triangle — Feldman-Cousins is a frequentist technique, not a paradigm parallel to the other two — trilinear-line
- xex0045 — MISFIT — xy-switchbox — Each pole bundles two opposite alternatives; neither axis rates coherently — quad-compass of the four unbundled options
- xex0067 — CONTESTABLE — diamond — Three rival machines; fourth is a no-flagship opt-out of a different kind — triangle + separate monopole
- xma0008 — CONTESTABLE — star-radar — COUNT confirmed: 6 poles on a 5-named widget — hexad-radar
- xma0012 — CONTESTABLE — star-radar — Poles mix generation sources with storage and transmission — generation sources only
- xma0013 — CONTESTABLE — star-radar — 'Portfolio diversity' is a meta-strategy, not an architecture — architectures only
- xma0014 — CONTESTABLE — trilinear-line — Axis mixes source choice with grid topology; middle overlaps first pole — xy-switchbox
- xma0022 — CONTESTABLE — star-radar — Poles overlap ('scale silicon, integrate beyond' blends two others) — deduplicate
- xma0024 — CONTESTABLE — diamond — Functions, a technology area, and a diagnostics subset as sibling poles — star-radar
- xma0028 — CONTESTABLE — star-radar — Poles mix IP strategy, stewardship model, venture tempo — trilinear-line (commercial ↔ open)
- xma0030 — CONTESTABLE — trilinear-line — 'Real but grounded' is the logical midpoint but sits at an end — reorder
- xma0031 — MISFIT — trilinear-line — 'Proliferation is the real risk' answers a different question — triangle

## Praxi + Theori (149 reviewed)
- xpr0027 — MISFIT — star-radar, 6 poles — Six mutually exclusive stances on one ritual are not parallel affinities — diamond (also a COUNT case)
- xth0001 — MISFIT — star-radar, 6 poles — Six doctrines exceed the 5-pole name; largely mutually exclusive — diamond (also COUNT)
- xth0006 — CONTESTABLE — diamond — Four poles are ordered gradations of one stance on infinity — trilinear-line
- xth0032 — MISFIT — trilinear-line — Compromise pole sits at an end while 'not revisable' occupies the middle; order contradicts the continuum — reorder
- xth0058 — MISFIT — trilinear-line — Three independent branches of group theory; no pole lies between the others — triangle

## Chem + Simul (156 reviewed)
- xch0004 — MISFIT — star-radar — Mutually exclusive reduction–emergence doctrines as independent affinities; high on both strong reductionism and ontological emergence is incoherent — trilinear-line
- xch0005 — CONTESTABLE — diamond — Three determinacy stances form one axis; the fourth is an epistemic stance of a different kind — trilinear-line
- xch0007 — MISFIT — hexad-radar — Question asks which single table is right; radar lets mutually exclusive formats all score high — exclusive single-choice
- xch0011 — MISFIT — star-radar — Bench supremacy, computational vanguard and the synergistic loop contradict one another — trilinear-line
- xch0015 — CONTESTABLE — quad-compass — Identity poles mix kinds (position, character, function, trajectory) — star-radar
- xch0016 — MISFIT — star-radar — COUNT confirmed: 7 branch poles on a 5-named widget — 7-pole radar (reviewer claims two cannot render — VERIFY in consolidation; the polygon renderer may be generic-N)
- xch0017 — CONTESTABLE — star-radar — Opposing evaluations mixed with an alternative paradigm and a stress-test justification — trilinear-line
- xch0020 — CONTESTABLE — quad-compass — Three sustainability stances on one axis; techno-optimist remediation is a different kind — trilinear-line
- xch0031 — CONTESTABLE — quad-compass — Poles mix curriculum sequences, a reasoning style, a context approach — star-radar
- xch0041 — MISFIT — trilinear-line — Design, supply and geopolitical are independent causal attributions; supply not between the others — triangle
- xsi0030 — MISFIT — diamond — Four mutually exclusive truth-claims; ancestor simulation and base reality cannot both score high — exclusive single-choice
- xsi0041 — MISFIT — trilinear-line — Brute-force, biasing, path sampling are independent strategies; biasing not between the others — triangle
- xsi0019 — CONTESTABLE — diamond — Poles mix an era axis with two specific modern languages — star-radar
- xsi0029 — CONTESTABLE — diamond — Three poles form one identity spectrum; fourth is a value stance — trilinear-line
- xsi0073 — CONTESTABLE — trilinear-line — Poles are escalating levels of one investment dimension; rating each double-counts — trilinear-line
- xsi0079 — CONTESTABLE — diamond — Three combinable safeguards beside 'do not deploy', which excludes the others — star-radar

## Sage + Tech + Voca (124 reviewed)
- Sage switchbox class (20 topics: xsa0001–xsa0007, xsa0017, xsa0025, xsa0035, xsa0038, xsa0041–xsa0046, xsa0048–xsa0050) — CONTESTABLE — 'switchbox' named on 4-pole topics; four rival models/companies are parallel affinities needing relative-emphasis geometry — star-radar (or the 4-pole polygon). CLASS finding: Sage's widget vocabulary is the builder's own (switchbox/slider), and 4-pole topics fall through the placard's named branches.
- xsa0009 — MISFIT — switchbox, 4 poles — Price tiers are mutually exclusive and ordered; pay-per-use is a billing model, not a fourth tier — trilinear-line
- xsa0010 — CONTESTABLE — triangle — 'Generous enough' and 'Should be unlimited' point the same direction; poles are points on one generosity scale — trilinear-line
- xsa0039 — CONTESTABLE — triangle — Two near-duplicate conditional yeses opposite a single no — trilinear-line
- xsa0012 — CONTESTABLE — triangle — Context amounts are one ordered quantity (short, 200K, 1M+) — trilinear-line
- xsa0014 — CONTESTABLE — triangle — 'Both' is the union of the other two poles, not a third pull — xy-switchbox
- xte0025 — CONTESTABLE — xy-switchbox — Strict opposites of one consent dimension — trilinear-line
- xte0034 — MISFIT — trilinear-line — Safety, justice and price-worth-paying are independent framings — triangle
- xte0038 — MISFIT — trilinear-line — Ban, commons diagnosis and inevitability are independent stances — triangle
- xte0027 — CONTESTABLE — xy-switchbox — Rootable and sealed are strict opposites — trilinear-line
- xte0037 — MISFIT — trilinear-line — Harm claim, benefit claim and feasibility claim are independent assertions — triangle
- xte0029 — CONTESTABLE — xy-switchbox — Delay-and-ban vs guided early literacy are opposite ends of one exposure dimension — trilinear-line
- xte0030 — CONTESTABLE — xy-switchbox — Continuous tracking vs unmeasured intuition are strict opposites — trilinear-line
- xte0031 — CONTESTABLE — xy-switchbox — Spatial worlds vs screen-light presence are strict opposites — trilinear-line
- xte0036 — CONTESTABLE — triangle — Two poles are the same moderation policy with different rationales; only one pole opposes moderating — xy-switchbox
- xte0040 — MISFIT — trilinear-line — Middle pole 'They earned it' opposes both ends; break-up and danger poles point the same direction — triangle
- xte0021 — CONTESTABLE — xy-switchbox — Built-in logic vs human shaping are strict opposites — trilinear-line
- xte0032 — CONTESTABLE — xy-switchbox — Centralized vs distributed are strict opposites — trilinear-line
- xte0033 — CONTESTABLE — xy-switchbox — Censorship-resistant ledgers vs regulated sovereign money are opposite ends — trilinear-line
- xte0035 — CONTESTABLE — trilinear-line — 'Relations matter' is an alternative basis for moral status, not a midpoint — triangle
- xte0039 — MISFIT — trilinear-line — Exploitation, efficiency and power problem are independent framings — triangle
- xvo0031 — MISFIT — trilinear-line — Duty, cost and mission are independent framings; cost is not a midpoint — triangle
- xvo0006 — CONTESTABLE — trilinear-line — 'Unformed' is absence of formation, not a point on the breadth–depth continuum — remove pole
- xvo0030 — MISFIT — trilinear-line — Middle pole 'Wasteful' is a judgment, not the bounded middle amount named — Bounded as middle pole
- xvo0033 — MISFIT — trilinear-line — Allies and fellow travellers are unordered near-synonyms — triangle
- xvo0013 — CONTESTABLE — diamond — Ownership forms are mutually exclusive; corporate overlaps founder/private — star-radar
- xvo0014 — CONTESTABLE — star-radar — Employment shapes are largely exclusive life arrangements; public service is a sector, not a shape — split sector out
- xvo0024 — CONTESTABLE — xy-switchbox — Individual vs collective bargaining are opposite ends of one dimension — trilinear-line
- xvo0023 — CONTESTABLE — xy-switchbox — Saving lean vs spending now are strict opposites — trilinear-line
- xvo0025 — CONTESTABLE — xy-switchbox — Compressed vs steep pay are strict opposites — trilinear-line
- xvo0029 — MISFIT — trilinear-line — Trap, security and responsibility are independent framings of tenure — triangle
- xvo0032 — CONTESTABLE — trilinear-line — 'Distraction' means prestige pulls negatively; not a midpoint — triangle
- xvo0034 — CONTESTABLE — trilinear-line — Constraint, responsibility and mission-integration are different kinds of claim — triangle

## Lingua + Nous + Philos (124 reviewed)
- Lingua switchbox class (xli0004, xli0005, xli0006, xli0008, xli0011, xli0018, xli0023, xli0031) — CONTESTABLE — Legacy-named switchbox whose poles are opposite ends of one axis; endorsing both fully is incoherent — trilinear-line. CLASS finding (same R3 pattern as Polis/Tech/Voca switchboxes).
- xli0016 — MISFIT — line — Three independent bridging strategies; machine mediation not between global English and an auxiliary language — triangle
- xli0024 — CONTESTABLE — linear-sliders — Trusting drift vs holding the line are opposite responses to the same change — trilinear-line
- xli0025 — CONTESTABLE — linear-sliders — Adopt early vs make them earn it are opposite ends of one welcome-speed axis — trilinear-line
- xli0029 — MISFIT — trilinear-line — Middle pole is one method, ends are the other method and their synthesis; no continuum — triangle
- xli0030 — CONTESTABLE — linear-sliders — A real window and a soft slope are rival shapes of one decline curve — trilinear-line
- xli0033 — MISFIT — 'sliders' (2 poles) — Question compares human language against two different things; each pole covers only one comparison — split into two topics
- xli0036 — MISFIT — trilinear-line — Middle pole denies universals while both ends affirm different kinds; middle not between ends — triangle
- xli0037 — MISFIT — trilinear-line — Ends are one primacy claim and the synthesis; middle is the opposite primacy claim — triangle
- xli0039 — CONTESTABLE — trilinear-line — Third pole relocates error to society rather than extending the can-be-wrong scale — triangle
- xno0009 — CONTESTABLE — triangle — Two opposite verdicts plus a meta-refusal of the question — trilinear-line
- xno0014 — CONTESTABLE — triangle — Poles are graded degrees of one obligation scale — trilinear-line
- xno0040 — CONTESTABLE — trilinear-line — Third pole switches axis from cognitive capacity to moral status — triangle
- xno0042–xno0050 (7 topics) — CONTESTABLE — xy-switchbox — Poles are opposite ends of one axis (consciousness, identity, interpretation, continuity, metaphysics, control-locus, innovation-driver, policy) — trilinear-line. CLASS pattern.
- xno0053 — CONTESTABLE — trilinear-line — No-feeling is not between feeling-required and feeling-epiphenomenal — triangle
- xno0054 — CONTESTABLE — trilinear-line — Both ends deflate the problem (solved, illusory); the hard middle is not between them — triangle
- xph0002 — CONTESTABLE — diamond — Mixes two source-theories, a method, and a meta-stance of doubt — split into two topics
- xph0012 — CONTESTABLE — heptad-radar — Six responses to the Absurd beside a pole denying the Absurd exists — 6-pole radar; denial separate
- xph0015 — CONTESTABLE — octad-radar — Topic has no question, only a title; geometry cannot be judged — author the question first
- xph0017 — CONTESTABLE — xy-switchbox — Person-affecting focus vs longtermist aggregation are rival ends of one axis — trilinear-line
- xph0018 — CONTESTABLE — xy-switchbox — Internalism vs externalism are opposite ends of one content-locus axis — trilinear-line
- xph0019 — MISFIT — xy-switchbox (3 poles listed) — Switchbox holds two poles but three rival logics are listed — triangle (also a COUNT case)
- xph0020 — CONTESTABLE — xy-switchbox — Epicurean tranquility vs fierce refusal are opposite evaluations of one mortality axis — trilinear-line
- xph0021 — CONTESTABLE — xy-switchbox — Naturalized continuity vs autonomous first philosophy are opposite ends of one disciplinary axis — trilinear-line
- xph0022 — MISFIT — widget 'puck' (4 poles) — Question asks which single framework is best, but the widget allows rating all four highly — exclusive single-select (also VOCAB: 'puck' is not canonical)
- xph0023 — CONTESTABLE — xy-switchbox — Epiphenomenal passenger vs downward causation are opposite ends of one causal-efficacy axis — trilinear-line
- xph0024 — MISFIT — star-radar — Theist, atheist, pantheist, deist are mutually exclusive; radar allows endorsing all — trilinear-line (belief–agnostic–atheist)
- xph0025 — MISFIT — trilinear-line — Three rival accounts of causation with no ordering — triangle
- xph0026 — MISFIT — trilinear-line — Two identity criteria plus a denial of any self; no continuum — triangle
- xph0027 — MISFIT — trilinear-line — Structural realism is the recognised middle but sits at an end — reorder (structural realist middle)
- xph0029 — CONTESTABLE — diamond — Three parallel legitimacy grounds beside a pole denying any state is legitimate — grounds only; denial separate
- xph0030 — MISFIT — trilinear-line — Middle pole denies other worlds entirely while both ends posit them differently — triangle

## Dance + Quanta (156 reviewed)
- xda0075 — CONTESTABLE — xy-switchbox — Opposite ends of one connection-weight dimension; high-high incoherent — trilinear-line (R3 class)
- xda0076 — CONTESTABLE — triangle — Direction-vs-co-creation is one sharing axis; frequent role switching is an unrelated third pole — xy-switchbox + separate topic
- xda0077 — CONTESTABLE — xy-switchbox — Rooted-down vs lifted-up are opposite ends of one vertical axis — trilinear-line (R3 class)
- xda0049 — MISFIT — monopole (single) — Question asks two distinct things (giving a refusal, receiving one) on one slider — give/receive pair (give a no / take a no)
- xda0082 — CONTESTABLE — xy-switchbox — Zero teaching vs welcoming tweaks are opposite ends of one openness dimension — trilinear-line (R3 class)
- xda0086 — MISFIT — trilinear-line — Three independent practice methods on a line; Social is not between Drilling and Improvisation — triangle
- xda0083 — CONTESTABLE — xy-switchbox — Rooted lineage vs borderless fusion are opposite ends of one blending dimension — trilinear-line (R3 class)
- xda0084 — MISFIT — trilinear-line — Three unrelated floor formats on a line; Jam circle not between Ronda and Lanes — triangle
- xda0080 — CONTESTABLE — xy-switchbox — Minimalist lines vs solo flair are opposite ends of one embellishment dimension — trilinear-line (R3 class)
- xda0081 — CONTESTABLE — xy-switchbox — Earnest intimacy vs cheeky mischief are opposite ends of one leaning dimension — trilinear-line (R3 class)
- xda0085 — MISFIT — trilinear-line — Three distinct stances, not an ordered scale; Identity is not an extreme beyond Irrelevant — triangle
- xqa0001 — MISFIT (reviewer claim) — star-radar, 6 poles — COUNT case; reviewer claims the 6th pole cannot render — VERIFY (see xch0016 note)
- xqa0033 — MISFIT — trilinear-line — 'The question is misposed' is not on the yes–no testability continuum — triangle
- xqa0007 — CONTESTABLE — trilinear-line — Granularity keeps spacetime fundamental but discrete; not genuinely between Fundamental and Emergent — triangle
- xqa0045 — CONTESTABLE — trilinear-line — Third pole moots the question via quantum gravity rather than continuing the censorship continuum — triangle
- xqa0006 — MISFIT (reviewer claim) — star-radar, 6 poles — COUNT case; same rendering claim to verify
- xqa0058 — CONTESTABLE — diamond — Three mechanism poles beside a method stance (lattice/Dyson–Schwinger), mixing kinds — fourth mechanism pole
- xqa0065 — CONTESTABLE — xy-switchbox — Two separate questions packed into one topic; each pole is itself a bipolar axis — split into two trilinear-line topics

## Aesth + Bio + Dharma + Fast + Flex (204 reviewed)

xae0007 — CONTESTABLE — triangle — "Art" and "Classical" overlap; not three parallel competing pulls — trilinear-line
xae0008 — MISFIT — trilinear-line — poles name genre categories, not the story-versus-sentence axis the question asks — linear-sliders
xae0017 — CONTESTABLE — triangle — high, popular and low form a rank order, not three competing pulls — trilinear-line
xae0020 — CONTESTABLE — triangle — rejection is an exit, not a pull competing with sincere and ironic enjoyment — trilinear-line
xae0027 — MISFIT — heptad-radar — dietary identities are mutually exclusive; the radar allows rating all seven high — trilinear-line
xae0039 — MISFIT — trilinear-line — remix is not between singular aura and generative co-creation; three independent modes — triangle
xae0046 — MISFIT — trilinear-line — "no knowledge" is an extreme, not the middle; emotional knowledge is the actual middle — triangle
xae0047 — CONTESTABLE — trilinear-line — "the split is historical" is a meta-claim, not a point on the separate-versus-craft continuum — triangle
xae0048 — CONTESTABLE — trilinear-line — learned and socially constructed overlap; neither sits between innate and the other — triangle
xae0049 — MISFIT — trilinear-line — catharsis, affirmation and impossibility are three rival theories, not an ordered continuum — triangle
xae0050 — MISFIT — trilinear-line — superiority, incongruity and relief are three rival explanations, not points on one line — triangle
xbi0002 — MISFIT — trilinear-line — panspermia is an alternative mechanism, not a midpoint between inevitable and rare — triangle
xbi0003 — CONTESTABLE — xy-switchbox — poles are contradictories of one classification; independent sliders double-count a single yes/no — trilinear-line
xbi0010 — CONTESTABLE — trilinear-line — "it depends on the lineage" is a meta-answer, not a pace between gradual and punctuated — linear-sliders
xbi0018 — CONTESTABLE — trilinear-line — "instincts to learn" is the synthesis but sits at the end; the middle pole is an extreme — triangle
xbi0038 — CONTESTABLE — trilinear-line — "too early to say" is an epistemic stance, not a likelihood between inevitable and fluke — linear-sliders
xbi0042 — MISFIT — trilinear-line — instrumental, intrinsic and material are three distinct value grounds, not an ordered continuum — triangle
xbi0043 — MISFIT — trilinear-line — selected effect, organizational role and designable are rival theories, not points on one line — triangle
xbi0046 — CONTESTABLE — trilinear-line — increasing complexity is not between no direction and steerable; direction and control are different axes — triangle
xdh0003 — CONTESTABLE — triangle — religion, philosophy and way of life overlap rather than competing as three pulls — radar
xdh0019 — CONTESTABLE — diamond — five poles on a four-pole widget, and atheism overlaps materialism — star-radar
xdh0035 — CONTESTABLE — diamond — poles mix kinds: a person, an attitude, a truth-status and a structure — radar
xdh0037 — CONTESTABLE — diamond — "never" is absolute while the other poles are triggering conditions, not parallel affinities — trilinear-line
xdh0038 — CONTESTABLE — diamond — "the individual" and "the soul" overlap; scope and metaphysics are mixed as sibling poles — triangle
xdh0040 — CONTESTABLE — diamond — "both" duplicates its own sibling poles, double-counting the this-life-versus-beyond axis — trilinear-line
xdh0041 — CONTESTABLE — trilinear-line — "sect-dependent" is a meta-answer, not a midpoint between equal and restricted — triangle
xdh0042 — CONTESTABLE — diamond — poles mix a rule, a manner, a purity quality and a social mode — radar
xfa0007 — CONTESTABLE — xy-switchbox — poles are not opposites: a hydration rule paired with a bounded dry-fast practice — trilinear-line
xfa0010 — CONTESTABLE — radar — flag confirmed: 'radar' is not a canonical widget name; six mutually exclusive cadences under a five-pole count — star-radar
xfa0013 — CONTESTABLE — trilinear-line — "unmeasurable outside lab biopsies" is an epistemic claim, not a later timing point — linear-sliders
xfa0018 — CONTESTABLE — triangle — small, normal and feast are ordered meal sizes, a continuum rather than competing pulls — trilinear-line
xfa0025 — CONTESTABLE — trilinear-line — white-knuckle, waves and clarity are successive phases of a fast, not degrees of one quantity — triangle
xfa0028 — CONTESTABLE — triangle — "the body" is not parallel to the two scope answers; mixed kinds as competing pulls — radar
xfa0029 — CONTESTABLE — trilinear-line — "depends on intention" is the middle position but sits at the end; "counts" is an extreme — triangle
xfa0032 — CONTESTABLE — xy-switchbox — "separate" is merely the negation of "part of"; one dimension counted twice — trilinear-line
xfl0001 — MISFIT — trilinear-line — placard, map and hot list are three unrelated venues, not an ordered continuum — triangle
xfl0002 — CONTESTABLE — trilinear-line — "both, every time" is the synthesis but sits at the end; the middle pole is an extreme — triangle
xfl0003 — CONTESTABLE — xy-switchbox — two-lines versus one-number are exhaustive design opposites; independent sliders double-count one choice — trilinear-line
xfl0005 — MISFIT — trilinear-line — cross, straight and circle minus are three alternative views; the question asks which comes first — triangle
xfl0007 — CONTESTABLE — xy-switchbox — lower-wins and higher-wins are exhaustive opposite rules for a single quantity — trilinear-line
xfl0008 — CONTESTABLE — trilinear-line — two purposes plus non-use; "I don't open Minus" is not between fight and talking points — triangle
xfl0012 — MISFIT — trilinear-line — before is not between after and never; two timings plus a refusal — triangle
xfl0013 — CONTESTABLE — trilinear-line — one, many and none are not in continuum order as placed — triangle
xfl0014 — CONTESTABLE — trilinear-line — "current only" and "I don't look back" overlap; not a clean continuum — triangle
xfl0015 — CONTESTABLE — trilinear-line — whole-room loading, one-by-one and never loading are alternatives, not degrees — triangle
xfl0016 — CONTESTABLE — trilinear-line — QR, file-later and no sync are alternative methods, not an ordered continuum — triangle
xfl0017 — CONTESTABLE — trilinear-line — veiling by topic and by person are methods; "all open" is a different kind of answer — triangle
xfl0019 — MISFIT — trilinear-line — "no opinion" is off-axis and "count nothing" is an extreme placed as the middle — triangle
xfl0020 — CONTESTABLE — trilinear-line — "straight to the map" and "I skip it" nearly duplicate; no genuine middle — linear-sliders
xfl0021 — CONTESTABLE — trilinear-line — quickstart, guide-first and self-taught are three entry modes, not degrees — triangle
xfl0023 — CONTESTABLE — trilinear-line — two hosting locations plus indifference; "I don't care" is not a midpoint — triangle
xfl0024 — CONTESTABLE — trilinear-line — "version numbers don't matter" is a meta-stance, not between steady 5.0 and new 5.1 — triangle
xfl0026 — CONTESTABLE — trilinear-line — "not my question" is a refusal, not a midpoint between adding and keeping — triangle
xfl0027 — CONTESTABLE — trilinear-line — "I haven't followed it" is ignorance, not a position between homing and leaving out — triangle
xfl0029 — CONTESTABLE — trilinear-line — stance map and play map are kinds; "enough skins" is a stop, not a midpoint — triangle
xfl0030 — CONTESTABLE — trilinear-line — branch limits gating is a separate feature, not between branch-first and leaf-by-leaf rating — triangle

---

## Build record — owner rulings of 2026-11-30 and what was built (Clawdia, 2026-11-30)

Jason ruled on the headline report the same evening: **(1) fix** the Part 1 defects; **(2)** Sex — swap the t0118 labels, keep Edge Play directional, declare the code-only topics' geometry in the JSON; **(3.1)** the strict-opposites switchbox class — **use the house model** (no change); **(3.2)** the exclusive-choice questions — **reword to affinity**; **(3.3)** the mis-ordered middles — **reorder**; **(3.4)** the independent-alternatives lines — **convert** to triangles. Everything below is built, verified (skin-sync clean across all copies; bundles rebuilt; fleet registry probe and profile/prompt squads green), and pushed to both repos. It rides the next deploy.

### Corrections to this document (found while building)

- **xdh0019 (Dharma, "The Divine: Four Quadrants") is not a defect.** The topic carries exactly four poles on `diamond` — canonical. The five-pole claim in Part 1 was wrong.
- **xfo0005 (Fores, "The Seven Spheres") is not a defect.** The topic carries exactly seven poles on `heptad-radar`, and its question says "seven". The eight-pole claim in Part 1 was wrong.
- **xex0018 (Experi) needed no reorder.** Its stored pole order already places disciplined agnosticism in the middle; the appendix flag appears to have been a misread. Twelve of the thirteen Q3 topics were reordered; this one was left as it correctly stands.

### What was built

- **D1 renames (widget string only, no rating data touched):** xqa0001, xqa0006, xma0008, xpr0027, xth0001 → hexad-radar; xch0016 → heptad-radar.
- **D2 canonicalisations:** Sage's 22 four-pole "switchbox" topics → **diamond** (the S1 ruling) and xsa0008 "slider" → xy-switchbox; Lingua "line" → trilinear-line (xli0001, xli0010), "switchbox" → xy-switchbox (10 topics), "sliders" → xy-switchbox (xli0033); Fast xfa0010 "radar" → star-radar; Philos xph0022 "puck" → diamond.
- **Sex:** t0118 give/receive labels swapped ("on them" / "on me"); t0334 Edge Play keeps its give/receive type and gains directional labels ("push past safe" / "be pushed past safe"); the 51 topics whose geometry lived only in code now declare `type` in the JSON (single / give_receive, classified from their archetype rating shapes and the app's own monopole seed set — twelve of them are declared single on the seed set's authority, with Eve's anomalous pair-form ratings on them noted as a separate data question).
- **Q2 affinity rewords (9 topics):** xpo0009, xch0007, xch0004, xsi0030, xph0024, xfo0037, xth0001, xpr0027, xae0027 — question reworded to the "how strongly does each speak to you" form; the hovertip issue text was updated wherever it repeated the old question. One tension noted for the record: xth0001 and xpr0027 were also D1/Q3 topics, so they carry both a rename/reorder and a reword.
- **Q3 reorders (12 topics):** pole order changed in the topic and its hovertip; archetype line values in the Fast samples remapped exactly (see migration). xvo0030 was reordered only — its "Bounded" pole was not relabelled.
- **Q4 conversions (35 topics):** trilinear-line (and Lingua's legacy "line") → triangle, pole order unchanged; Dance's archetype line ratings converted to pole weights in the skin files.
- **Profile migration (storage v4 → v5, plus the import-path twin):** line-to-triangle conversions use the established line-to-weights rule; reorders remap a stored position p ≥ 0 to 100 − p exactly, and convert p < 0 positions (which mixed poles that are no longer adjacent) to pole weights under the old order; the two Lingua line topics convert stored per-pole cross-slider values to a line position by the balance between the first two poles — the one lossy conversion in the batch, since two independent values cannot survive in a single position.
- **Not built (not ruled):** the Part 3 smaller items — the Sex role-choice monopoles, the t0436 geometry question, the two-questions-one-widget splits, Philos xph0015's missing question, and the appendix's contestable items beyond the Part 2 lists — all stand as filed, awaiting rulings.

## Build record — WIDGET-001 rulings (2026-12-01, Clawdia)

Implemented on the owner's rulings relayed as YOBICHE-2026-11-30-WIDGET-001; full report to YoBiche as CLAWDIA-2026-12-01-WIDGET-003 in the collaboration inbox.

- **Q1 conversions (54 topics):** 53 two-pole strict-opposites topics moved from xy-switchbox to trilinear-line, both poles kept as the line's ends, sample stances converted per flank to {line} form (line = round((b − a) / 2), the established transform; 1,610 sample flanks): Polis ×5, Tech ×8, Voca ×3, Nous ×9 (xno0042–xno0050), Philos ×5, Lingua ×8, Dance ×6, Flex ×2, Fores ×5, Bio ×1, Fast ×1. One topic, xfo0110, moved to monopole-slider: its second pole was the bare negation of the first, so the pole is removed and sample intensities recomputed to the kept pole's value. Appendix count corrections: Tech qualifies 8 topics, not 7; the Nous range holds 9 topics, not 7; the class totals 54, not 50. Where the appendix suggested the line (under its superseded names) or monopole-slider for topics whose two poles are both substantive positions, the line was used — it is the one canonical form of the single-spectrum geometry, and per-pole sliders cannot fix the double-counting the audit names.
- **Q2:** settled on the reword branch for all nine — the build-1 affinity rewords stand; no geometry change.
- **Q4:** verified already complete — all 35 topics on triangle from build 1, and the stored-profile migration for them exists.
- **App side:** the placard's line branch now renders a two-pole line's labels at its ends with a blank centre (03e1a); stored profiles migrate at PROFILE_STORAGE_VERSION 6 (09) and on the import path in sxMigrateWidgetFitShapes (06c1), same transforms.
- **Not converted (need their own rulings):** xno0009 (triangle whose third pole is a meta-refusal), xfo0118 (poles are historical states, not rateable stances — a content problem), xli0024 / xli0025 / xli0030 (appendix suggests the line but they sit on linear-sliders, outside the ruled class).
- **Verification:** converter semantic gate over all 11 skin files; check-skin-sync passes; fleet probe tests/100-widget-001-probe.spec.js 3/3 (registry shapes, placard end labels, old-form import arriving as exact line values, write round-trip), 0 page errors.

## Build record — held-topic rulings and the naming pass (2026-12-01, Clawdia)

On the owner's rulings relayed as YOBICHE-2026-12-01-WIDGET-004/005 (confirmed by the owner in chat):

- **Conversions:** Semantic drift (xli0024), Neologisms (xli0025) and The critical period (xli0030) moved from linear-sliders to trilinear-line, both poles kept, sample stances converted per flank with the same transform (15 sample ratings). Dry fasting (xfa0007) converted the same way.
- **Dry fasting poles reworded** as true opposites matching the question, hazard first so existing ratings keep their direction (pole keys unchanged): "An unnecessary physiological hazard" / "A valid religious and metabolic practice"; hovertip texts re-aimed to match.
- **Migration:** stored profiles convert at PROFILE_STORAGE_VERSION 7 (the v6 step covers the first 54); the import path carries all 58 topics in sxMigrateWidgetFitShapes.
- **Confirmed, no work:** the worm cut in half (xno0009) keeps its triangle; the three Fores either-or pairs stay as named positions on the line, monopole rejected.
- **Priesthood and race (xfo0118):** new poles being drafted with the owner directly; the revelation-vs-social-pressure axis is his choice. Nothing lands until he approves the exact wording.
- **Naming pass (owner ruling: the canonical name is `trilinear-line`):** the appendix's superseded suggestion names (single-slider, single bipolar slider, bipolar slider, and linear-sliders where it meant the line) are standardized to `trilinear-line` instance by instance — 24 instances. Left standing, deliberately: `linear-sliders` where it names the real per-pole-sliders widget, in either slot (xfo0048, xae0008, xbi0010, xbi0038, xfa0013, xfl0020 as suggestions for independent per-pole rating; xli0024/xli0025/xli0030 and the build record as the widget those topics sat on). The xsi0073 current-widget instance of "trilinear-sliders" was judged a variant spelling — the topic is on trilinear-line in the skin file — and standardized.
- **Verification:** converter semantic gate; check-skin-sync passes; live-app probe — all four topics register as trilinear-line with their two labels, Dry fasting under its new pole labels, 0 page errors.
