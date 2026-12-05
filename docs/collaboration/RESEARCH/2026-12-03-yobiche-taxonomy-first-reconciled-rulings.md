# Reconciled ruling list — taxonomy-first plan vs run01 merge report §9

**Date:** 2026-12-03. **Status:** Read-only reconciliation. Nothing here is decided; the owner rules on the unified list (section D) one by one. **Ordered by:** YoBiche (parent agent), to answer the owner's question: does the taxonomy-first plan's ruling list cover the run01 merge report's open owner questions, or were some dropped when the plan re-derived its list from a fresh analysis?

**Addendum (2026-12-04, YoBiche):** Scope checkpoint (items 4–19) RULED by the owner, via Chatterine (`CHATTERINE-2026-12-04-TAXONOMY-SCOPE-RULINGS`, in YoBiche's inbox). Governing principle: classify by what a person is asked to express, not subject matter alone; preserve meaningful distinctions, reconcile genuine redundancies. **25/90 resolved** (9 previously settled + 16 scope). Next checkpoint: Data/confirms (items 20–45), Chatterine to present. Scope approvals are NOT authorization to implement individual migrations/deletions or merge. Gap re-run remains suspended.

## Sources

- **The taxonomy-first plan** (Dec 3, fresh analysis): `TAXONOMY-FIRST-PLAN-2026-12-03.md` + the six group files in `~/workspace/scratch/taxonomy-first/groups/`. 19 structural scope rulings + further decisions (batching, deletions/merges, meters, schema/platform, wording/neutrality, cross-skin).
- **The run01 merge report §9** (Dec 2): `independent-research/nole-run01-merge/MERGE-REPORT-2026-12-02.md`, section 9, "Owner questions (consolidated — these need Jason's call)". Read from the merge branch `yobiche/nole-run01-merge-2026-12-02` (worktree `~/workspace/scratch/nole-run01-merge/`), tip `d0c4f73`.

## Headline counts (read this first)

- **§9 lists 67 owner questions, not 56.** The brief's enumeration missed the 11 Group D lettered items (Q-D-a through Q-D-k). The real §9 total is 67.
- **6 of the 67 are cross-references inside §9** (marked "covered by" another question): Q-F7 → G3, Q-X1 → G7, Q-C3 → G1, Q-D-e → G4, Q-D-f → G2, Q-D-g → G3. So there are **61 distinct §9 decisions**.
- **2 of the 61 are already resolved:** G1 (the 80+ cap — resolved by the targeted fix, owner order Dec 2) and A2 (the 10 non-directed retrofit archetypes — owner ruled "I think go in" Dec 2 ~22:22 CST, folded in on the branch as `8749733`). Note: §9's text for A2 still reads as an open question — it predates the ruling and was never updated. That leaves **59 open distinct §9 decisions**.
- **Of the 59 open §9 decisions: 33 map to the plan (section A), 26 have NO plan counterpart (section B).** The 26 in section B are the dropped items the owner was worried about. They are real and they need ruling.
- **The plan adds 45 decisions with no §9 counterpart (section C)** — batching sizes, merge/delete clusters, schema/platform items, charged-wording blocks, cross-skin duplicates, Phase 0 fixes. These are new from the fresh analysis.
- **The unified list (section D) is 90 items:** the 19 scope rulings + 26 §9-only items + 45 plan-only items. Ruling #1 (Matter) is already SETTLED as synthesize (owner, Dec 3 ~10:32 CST). Scope checkpoint (items 4–19) RULED 2026-12-04 — **25/90 resolved**.
- **Three substantive conflicts (section E):** the merge branch built Matter on the independent base (now contradicted by the settled synthesize ruling), and it pre-decided the Discourse three blocks and the Sex 41 stance topics, which the plan says need ruling first.

## How matching was done

Match by SUBSTANCE (the actual decision being asked), not by ID or name similarity. A §9 question and a plan ruling match only if ruling on one settles the other. Where the plan's framing differs from §9's, the difference is flagged. Where the plan only partly covers a §9 question, it is marked PARTIAL. Nothing was resolved by this reconciliation; ambiguous matches are flagged, not forced.

English names are used throughout; IDs appear only in parentheses as references.

---

## A. §9 questions that map to the plan (33 of 59 open)

Each entry gives the §9 question (short), the plan item that covers it, and any framing difference.

### Global

1. **G8 — Meter words.** "Confirm the production meter stays, or should a merged skin carry a different meter?" → Plan **Meters** section (one meter per layer, ruled, with per-skin choices: Quanta understanding vs conviction; Experi experience vs conviction; Theori position; Simul stance; Matter understanding; Bio perspective vs conviction; Nous conviction vs frozen awareness; Praxi practice vs conviction + practice; Polis inventory interest vs stance; Discourse commitment vs conviction vs interest; Dharma practice vs conviction; Lingua sensibility vs usage; Aesth taste; Tech stance; Flex usage vs design; Sage allegiance; Sex interest vs preference vs stance). **1:1.** Framing: §9 asks it per merged skin; the plan asks it per layer. Same decision.
2. **G9 — Layout.** "Does the app auto-place unpositioned topics, or is a layout pass needed before deploy?" → Plan **validation prep**: defaultLayout is machine-generated, left alone, regenerated at wiring; Phase 0 regenerates it for Discourse, Meta-Indaba, Sage. **Match.** Framing: the plan states regeneration-at-wiring as a house rule rather than listing it as an open ruling — the owner should confirm wiring regeneration covers added topics.

### Group A (Chem, Theori, Quanta, Experi)

3. **A3 — Chem beginner path.** "What form should the 15–20 topic beginner path take — a named ordering, a separate list, or something else? No schema field exists." → Plan ruling **#13 (Chem inventory design conflict)**, which includes "beginner path (15–20 topics: subset view, category, or separate layer?); audience (practising chemists vs general public)." **1:1.** The plan adds the audience question.
4. **A5 — Experi snapshot marker.** "Is `snapshotDate: 2026-12-02` the right marker and field name, and who refreshes them, how often?" → Plan **schema/platform: snapshot-date field** for time-sensitive topics (Experi live disputes, Matter topical items, Sage model lineups, Tech legislation, Polis Ukraine/Palestine/ICC — field name, format, which topics, refresh cadence). **1:1.** The plan generalises it from Experi alone to a schema decision across all time-sensitive topics. (Q-S3 maps here too — see below.)
5. **A6 — Theori independent scope.** "Should the 21 Branches & Territory topics be folded in too?" → Plan ruling **#8 (Theori core vs advanced)** — which of the 21 topics stay in the stance core and which move to the opt-in advanced layer. **Match, framing differs.** The plan assumes the 21 are folded in and asks where they land (core vs advanced); §9 asks whether to fold them in at all. The owner should confirm the fold-in threshold when ruling on #8.

### Group B — Aesth

6. **Q-A1 — Performing arts and games.** "Synthesis says add performing arts and games as an art form, but neither source provides topics. Research/build new topics, by whom — or drop the addition?" → Plan ruling **#16 (Aesth — film/theatre/games as new inventory topics; scope: which forms, how many)**. **1:1.** The plan frames it as inventory topics; §9 says "as an art form" without specifying the layer.
7. **Q-A2 — Enhancement and Amount (one-word names).** "What question-form names should they get — or are one-word names acceptable for these two?" → Plan **wording/neutrality: bulk one-word renames as questions, batched per skin (Aesth 21)**. **1:1 (batched).** The plan batches all 21 Aesth one-word renames as one decision; these two are inside that batch.
8. **Q-A3 — Aesth categories stay as stance.** "All six frozen Aesth categories were retained as stance, including Beauty and Judgement, Taste/Class/Culture, and Criticism/Experience/Education, which the synthesis's stance bullet does not name. Confirm they stay as stance — or move some to inventory?" → Plan **group-f ruling #1 (where the three unassigned run01 blocks land — stance, inventory, or split topic-by-topic?)** + plan ruling **#15 (Dharma/Lingua/Aesth inventory shape)**. **1:1.** The contested half is the three unassigned blocks; the group file asks exactly where they land.
9. **Q-A4 — Taste & Judgment split.** "Taste & Judgment is already split into 3 subcategories. Is that enough, or promote the subcategories to top-level categories?" → Plan **category-split provision (Phase 1/Phase 4: no category over ~8 direct topics; splits batched per skin)** + **group-f Taste & Judgment split ruling** (new category names, which topics move where; the 17-topic category is over the limit). **Match, framing differs.** The plan's rule implies a split; §9 asks whether the existing 3-subcategory split suffices or the subcategories should be promoted to top level.
10. **Q-A5 — Separating Art from Artist twice.** "Same topic under two IDs, or two distinct topics needing disambiguating names?" → Plan **group-f ALREADY IMPLEMENTED**: run01's version is an exact title match for production's; already in production, do not re-add. **Settled by the plan's verification** (same topic, do not re-add) — not an open ruling. No owner decision needed unless he disagrees with the verification.

### Group B — Fores

11. **Q-F5 — Jewish and Muslim doctrinal depth.** "Should Jewish and Muslim doctrinal topics be built to Christian depth — new research — or is the addition dropped?" → Plan ruling **#7 (Fores — one map vs one per faith; Jewish/Muslim doctrinal depth, new research build, scope + resourcing)**. **1:1.**
12. **Q-F6 — Fores five near-duplicate pairs.** "The comparison counts 5 near-duplicate pairs in Fores production but names none. Which pairs merge or drop?" → Plan **deletions/merges: Fores five near-duplicate pairs**. **1:1.** Note: both sides leave the pairs unnamed — they need naming before ruling.

### Group B — Sage

13. **Q-S1 — Sage topics ranking named companies.** "15 topics still rank named companies in their poles. Delete them too, relabel poles to bare qualities, or keep as a dated-2026 snapshot?" → Plan ruling **#11 (Sage product policy — should a skin about AI models name products at all; product-neutral inventory re-pole vs keep vs drop; the 8 product samples' fate)**. **1:1.** §9 gives three specific options for the 15 topics; the plan asks the policy question. Same decision.
14. **Q-S3 — Sage snapshot date.** "Time-sensitive Sage topics need a snapshot date. Should a snapshotDate (or similar) field be added — under what name, on which topics, with what value?" → Plan **schema/platform: snapshot-date field** (same item as A5). **1:1.** One plan item covers both A5 and Q-S3.
15. **Q-S4 — Sage 8 product snapshots.** "The 8 product snapshots (ChatGPT, Gemini, Grok, Claude, DeepSeek, Llama, Mistral, Qwen) were kept as dated 2026 samples. Confirm they stay — or should the inventory be fully product-neutral, samples included?" → Plan ruling **#11 (Sage product policy — explicitly includes "the 8 product samples' fate")**. **1:1.**

### Group B — Meta-Indaba

16. **Q-M1 — Meta-Indaba merged category name.** "The merged category is named 'Experience, discovery and affection' (join of three names). Confirm the name — or a different name / different merge targets?" → Plan **deletions/merges: Discourse/Meta-Indaba category merges**. **Match, framing differs.** The plan batches the category merges; §9 asks about the specific merged name. Ruling on the batch (which categories merge, under what name) settles it.
17. **Q-M3 — Meta-Indaba named practices.** "The frozen procedure topics name real practices (Quaker discernment, Ubuntu, etc.); the comparison notes this risks reading as endorsement. Accept as is?" → Plan **wording/neutrality: charged blocks (Meta-Indaba named practices Ubuntu/Quaker/Sociocracy as topics)**. **1:1.**

### Group B — Dance

18. **Q-D1 — Dance 28 one-word names.** "28 one-word dance/style names kept (question-form rename would duplicate or destroy the dance identity). Accept, or supply question-form names?" → Plan **wording/neutrality: one-word renames batched per skin (Dance included)** + **"Dance/Quest one-word dance/genre names (inventory needs them vs synthesis 'remove')"**. **1:1 (batched).** The plan adds the tension that the inventory needs the dance names while the synthesis says remove them.
19. **Q-D2 — Dance 6 near-duplicate pairs.** "Unnamed. Which pairs merge/drop?" → Plan **deletions/merges: Dance near-duplicate pairs**. **1:1.** Both sides leave the pairs unnamed — they need naming before ruling.
20. **Q-D5 — Feedback on the Floor twice.** "Merge them, rename one, or keep both?" → Plan **group-e determination**: independent Feedback on the Floor vs production Feedback on the Floor are name collisions; "adopting either needs a renamed or re-scoped topic, not a second topic with the same name." **PARTIAL.** The group file rules out keeping both under the same name, but the merge-vs-rename choice is not settled.

### Group B — Quest

21. **Q-Q2 — Quest 12 one-word names.** "Rename would duplicate/destroy meaning. Accept, or supply question-form names?" → Plan **wording/neutrality: one-word renames batched per skin (Quest included)** + **"Dance/Quest one-word dance/genre names"** note. **1:1 (batched).**
22. **Q-Q3 — Quest near-duplicate pair.** "1 near-duplicate pair in Quest production, unnamed. Which pair merges/drops?" → Plan **deletions/merges: Quest Character death / Mortality (+Total party kills)**. **1:1.** The plan NAMES the pair §9 leaves unnamed.

### Group C — Matter, Discourse, Nous, Sex

23. **Q-C1 — Matter inventory source.** "The synthesis describes the inventory as production domain topics ('which areas I work in or follow'); the pre-built inventory file was folded in instead. Which is it?" → Plan **group-a Matter inventory assessment**: the synthesis assigns the inventory to production's domain topics, but the built file is an interest inventory (hobbies and outings); "owner to rule which one the inventory layer is." **1:1.**
24. **Q-C5 — Nous Leftovers pole + intensity defects.** "Authorize a fix pass — rewrite the 'Leftovers' pole and recompute the intensities from the stored poles?" → **PARTIAL.** The Leftovers rewrite is covered by plan **Phase 0 (loaded-wording rewrites: Nous 'Leftovers' strawman)**. The intensity recompute has NO plan counterpart — it falls under G2 (line-widget intensity), which the plan flags as out of scope for taxonomy (see section B, item 1).
25. **Q-C6 — Sex redo block.** "Fold in the branch tip's 6-topic 'Positions and Preferences' block + 2 samples, or leave them out?" → Plan ruling **#6 (Sex — includes "disposition of sex0042–47")**. **1:1.** The plan's sex0042–47 is the same 6-topic block.
26. **Q-C7 — Sex stance statistics: 0% sourced.** "Commission sourced figures for the stance topics, or ship the stance map unsourced?" → Plan **Phase 5: "Sex's stance topics carry 0/84 sourced statistics; adopting them unsourced then sourcing later is an owner decision."** **1:1.**
27. **Q-C8 — Discourse renames.** "The 30 one-word names were set to the full question field verbatim — long map labels, duplicating the question field. Short question-style names instead, or keep as is?" → Plan **wording/neutrality: bulk one-word renames as questions, batched per skin (Discourse 30)**. **1:1.** (Distinct from the plan's Phase 0 label-duplicating poles for Discourse, which is a different item — pole text duplicating the topic label.)

### Group D — Simul, Praxi, Bio, Lingua, Philos, Dharma, Fast, Voca, Tech, Polis

28. **Q-D-b — Oversized categories.** "Split Simul Methods (18), Praxi Uncertainty & Data (18), Polis Economy (24) / Democracy & Government (26)? No split names were supplied — needs names before it can be done." → Plan **category-split provision (Phase 1/Phase 4: no category over ~8 direct topics; splits batched per skin)**. **1:1.** The plan's rule would split all four named categories; the split names still need supplying (both sides agree on that).
29. **Q-D-c — "X vs. Y" / one-word renames.** "Rewrite 'X vs. Y' names (32 in Praxi) and one-word topic names (Dharma 16, Voca 13) as questions? Replacement wording was not supplied." → **PARTIAL.** The one-word half is covered by plan **wording/neutrality: bulk one-word renames batched per skin (Dharma 16; Voca and Praxi in the batch)**. The "X vs. Y" renames (32 in Praxi) are NOT explicitly covered by the plan's rename batch.
30. **Q-D-d — Fast merge.** "Merge 'Breaking the fast' + 'Breaking the fast early' (and decide what happens to the dropped topic's ratings)?" → Plan **deletions/merges: Fast two near-duplicate pairs** (group-e names this pair and the naming trap with the independent "Breaking the Fast"). **1:1.**
31. **Q-D-i — Polis dated editions + thin sourcing.** "Confirm the dated platform editions stay (kept per the brief, against the synthesis's 'latest edition only') — and confirm the thin independent sourcing (4%) is acceptable until the research lane adds statistics." → Plan ruling **#18 (Polis older platform editions — synthesis says keep latest only; demotes ~30+ dated platform samples; owner must rule before any sample is removed)** + **Phase 5 (Polis is the exception — independent is less sourced than production, 4% vs 6%; production is the evidence source there, no graft)**. **1:1.** Both halves covered.

### Group B — Fores (category split, via group file)

32. **Q-F3 — Fores God / Scripture split.** "God (26) and Scripture & Authority (24) are already split into subcategories. Is that enough, or promote the subcategories to top level?" → Plan **category-split provision** + **group-e note**: the synthesis proposes splitting the 26- and 24-topic categories and marking denominational topics as advanced — a structural proposal needing owner sign-off; splitting worsens the rating burden. **Match, framing differs.** The plan's rule implies a split; §9 asks whether the existing subcategory split suffices or the subcategories should be promoted.

### Group B — Sage (duplicates, via group file)

33. **Q-S2 — Sage 23 near-duplicate pairs.** "Cause unexamined and pairs unnamed. Which topics should merge or drop?" → Plan **deletions/merges: Sage Best-model cluster merges** + **group-f 23-pair analysis** ("the worst in the catalog"; the Best-model diamond cluster of 8 near-identical ranking topics is the core problem). **Match, framing differs.** The plan's ruling names only the Best-model cluster; the group file analyzes all 23 pairs. The owner should confirm whether the ruling covers all 23 or just the cluster.

---

## B. §9 questions with NO plan counterpart (26 of 59 open)

These are the dropped items. Each entry gives the §9 question (short) and a one-line note on what it needs.

### Global — data and platform (6)

1. **G2 — Line-widget intensity (1,796 flank entries).** "Re-derive intensity as the line value on trilinear-line topics, or keep the stored separate magnitude?" *Needs: a schema ruling on what intensity means on line topics. The plan flags the intensity schema as out of scope for taxonomy — it does not ask the question.*
2. **G3 — Intensity-sign violations (28) + 8 missing advocacy.intensity (Fores).** "Fix intensity sign to match the largest pole, and backfill the 8 missing Fores keys — or leave shipped production/independent data exactly as is?" *Needs: a data-integrity ruling; fixing changes shipped data. (Q-F7 and Q-D-g are subsumed here inside §9.)*
3. **G4 — Emblem artwork (396 files missing).** "Where do the production emblem SVGs live — should they be copied into capades-skins — and who draws the 61 independent/inventory emblems that were never drawn (including all inventory archetypes)?" *Needs: an artwork resourcing decision. The plan is silent on emblems (archetypes out of scope). (Q-D-e is subsumed here inside §9.)*
4. **G5 — Ratings burden / per-layer rating.** "Merged topic counts are now 78–178 per skin (Fores 178). Is there a plan for per-layer rating, or is the combined map the intended rating surface?" *Needs: a rating-UX ruling — how a user rates a 178-topic skin. The plan's pairing question (stance, inventory, or both) is about scoring, not the rating surface.*
5. **G6 — Remap vs strip for the 20 skipped duplicates.** "For any of the 20 skipped frozen topics, should the frozen samples' ratings be remapped onto the retained production duplicate (per-pair pole mapping), or does the strip stand?" *Needs: a ratings-migration ruling for the frozen samples whose topics were skipped as duplicates.*
6. **G7 — about / scribe / sceneSetter text.** "Still single-layer production text in the merged files. Should they be updated to describe the two layers (and, for Fores, the advanced layer)?" *Needs: a copy decision for the skin front-matter. (Q-X1 is subsumed here inside §9.)*

### Group A — archetypes and tagging (3)

7. **A1 — Quanta institutional archetypes.** "The synthesis calls for institutional archetypes for Quanta (journals, funders, collaboration spokespeople), but none exist yet. Author new institutional archetypes, or is that Add item dropped?" *Needs: an authoring decision (new archetypes) or a drop.*
8. **A4 — Same-name archetype pairs.** "Theori has two 'The Finitist's, plus Formalist/Formalism, Platonist/Platonism, Structuralist/Structuralism, Constructivist pairs; Experi has two 'The Tabletop Precision Physicist's. Keep both of each pair, or retire one side's?" *Needs: an archetype-identity ruling (keep both or retire one side).*
9. **A7 — Chem advanced-layer tagging.** "The synthesis says 'consider' tagging insider topics as an advanced layer — not implemented, no tagging mechanism specified. Implement it, and under what field?" *Needs: a tagging-mechanism decision for Chem insider topics. The plan's Chem ruling (#13) covers the inventory design, beginner path and audience — not the advanced tagging.*

### Group B — Fores (3)

10. **Q-F1 — Fores inventory boundary.** "Ritual & Worship + daily observance + Stewardship in inventory, Intimacy + sanctity of life in stance. Is Stewardship (tithing/giving, gambling, usury) practice or stance — and is any Intimacy topic practice-facing enough to move?" *Needs: a boundary ruling on which Fores topics are practice vs stance.*
11. **Q-F2 — Fores 'advanced' marker.** "All 94 retained production stance topics were marked 'advanced': true (production doctrine = advanced layer). Is that the right marker — or should 'advanced' mean only per-tradition denominational topics, and if so which topics, and under what field name?" *Needs: a marker-semantics ruling; the merge branch pre-decided it (all 94 marked advanced) and the plan does not ask the question.*
12. **Q-F4 — Fores Pilgrimage twice.** "Pilgrimage exists twice (production stance, inventory). Rename one, or are they distinct enough to keep?" *Needs: a rename-or-keep ruling for the cross-layer duplicate. The group file flags it as a naming trap but the plan has no ruling on it.*

### Group B — Sage and Flex names (2)

13. **Q-S5 — Sage 4 one-word names.** "Self-hosting, Hallucinations, Citations, Benchmarks. Rename to questions, or leave?" *Needs: a rename ruling. The plan's one-word rename batch omits Sage entirely (Sage's 4 names are not in the batch list).*
14. **Q-X2 — Flex 7 one-word names.** "Intensity, Heat, Scribe, Profiles, Palimpsest, Privacy, Analytics. Rename to questions (their question fields are very long), or leave?" *Needs: a rename ruling. The plan's one-word rename batch omits Flex entirely.*

### Group B — Meta-Indaba (2)

15. **Q-M2 — Meta-Indaba categories stay as stance.** "All 13 production Meta-Indaba categories were kept as stance, though the synthesis names only four as the stance feed (Covenant, Recognition, Dialogue ethics, Founding authorship). Confirm the other nine stay as stance." *Needs: a confirmation that the nine non-named categories stay as stance. The plan's Meta-Indaba ruling (#4) covers the inventory shape, not this.*
16. **Q-M4 — Meta-Indaba statistics pass.** "'Add statistics where available' — frozen topics carry the statistics they were built with; nothing further was added. Is a statistics pass wanted?" *Needs: a yes/no on a statistics pass for Meta-Indaba. The plan's Phase 5 (evidence graft) does not list Meta-Indaba.*

### Group B — Dance and Quest (4)

17. **Q-D3 — Dance ratings on a non-existent topic.** "Four samples rate non-existent topic Reggaeton. Drop those 4 ratings, or restore the missing topic?" *Needs: a drop-vs-restore ruling. The plan's group file identifies the topic as Reggaeton (a parentTopic), answering 'what was it' — but the drop-vs-restore decision has no plan ruling.*
18. **Q-D4 — Dance categories stay as stance.** "All seven frozen Dance categories were retained as stance, though the synthesis names only three. Confirm the other four stay as stance." *Needs: a confirmation, as Q-M2 above.*
19. **Q-Q1 — Quest named persons dropped.** "Maren, Theo and Priya were dropped (named persons, no stance, no emblems). Confirm the deletion — their ratings are gone with them." *Needs: a deletion confirmation. The plan records Quest named-person samples for the resumed archetype review (suspended) — it does not decide the deletion.*
20. **Q-Q4 — Quest categories stay as stance.** "All seven frozen Quest categories were retained as stance, though the synthesis names only three. Confirm the other four stay as stance." *Needs: a confirmation, as Q-M2 and Q-D4 above.*

### Group C — Matter and Nous (2)

21. **Q-C2 — Matter cost-and-scaling block.** "Does the owner want a cost-and-scaling / engineering-economics block added to Matter?" *Needs: a yes/no on adding a new block that is in neither source.*
22. **Q-C4 — Nous inventory scope.** "Keep the 18-topic pre-built inventory, or trim it to just the practice topics (meditation, psychedelic research, neurotech, AI companions, etc.)?" *Needs: a keep-vs-trim ruling on the Nous inventory. The plan describes the 18-topic inventory but does not ask the question.*

### Group D — Simul, Fast, Tech, Voca, Praxi (5)

23. **Q-D-a — Simul stance archetypes.** "Keep 'The Simulation Optimist/Skeptic' as stance archetypes? (They pre-load a position; synthesis lists it as open.)" *Needs: an archetype ruling (keep or drop the position-pre-loading pair).*
24. **Q-D-h — Topics the syntheses ask for but no source provides.** "Philosophy-of-mind / existentialism depth (Philos); further Taoic topics (Dharma); deeper contraindication/safety topics (Fast); dated-snapshot marker format for legislation topics (Tech) — build new research, or drop the asks?" *Needs: a build-new-research-or-drop ruling for four skins. (The Tech snapshot-marker half is covered by the plan's snapshot-date schema item; the build-or-drop question is not.)*
25. **Q-D-j — Voca file name.** "Confirm the merged output belongs at vocapades.json (the name the repo actually uses) rather than vocacapades.json." *Needs: a trivial confirmation. The repo already uses vocapades.json; the plan never states the file name.*
26. **Q-D-k — Praxi emblem collision.** "The Bayesian and Frequentist portraits are the independent portraits, now also serving the production archetypes. A distinct portrait for the production pair is owed, or the sharing is accepted?" *Needs: an artwork ruling for one specific collision (distinct portrait vs accept the sharing).*

---

## C. Plan rulings/decisions with NO §9 counterpart (45 items)

These are new from the fresh analysis. They are grouped by kind; each is one owner decision (batched items count once).

### Batching / size — confirm before authoring (8)

- Bio +43% (20 adds)
- Philos +86% (25 adds)
- Voca doubling (34 → ~64)
- Flex 32 → ~78
- Sage 54 → ~98
- Aesth 50 → ~88
- Tech 40 → ~78
- Quest safety / AI / money block (~25 topics — in scope for a "fun" skin?)

(Nous +56% is part of scope ruling #5, not listed here.)

### Deletions / merges — explicit ruling + rating cleanup each (15)

- Quanta effective-field-theory / theory-of-everything triple
- Experi anomaly pair
- Theori Foundations pair
- Theori Mathematics pair
- Chem identity trio (deletes 2 IDs)
- Nous duplicate pair (two topics on the same question)
- Praxi pair
- Sex duplicate candidates (batch: Domestic service / Servitude; Threesomes cluster; gendered pairs; worship cluster)
- Voca Effort / Drive
- Voca Compensation / Compensation Risk
- Aesth food cluster (Eating / Dining / Meals / Food)
- Dharma Deity category merge (3 topics into Dharma & The Way)
- Discourse category merges
- Tech Digital Identity & Self category merge
- Tech topic rename (not a merge)

(Dance pairs, Quest Character death / Mortality, Fores five pairs, Fast two pairs, and the Sage Best-model cluster are covered in section A.)

### Schema / platform — owner + architect, before any inventory wires up (4)

- Layer field vs two documents per skin
- Archetype sharing / splitting across layers
- Pairing: stance, inventory, or both
- Inventory ID block (5001+ / category-51 block) vs house "next free number"

(The snapshot-date field is covered in section A via A5 and Q-S3. The receptivity/intensity schema is flagged by the plan as out of scope for taxonomy.)

### Wording / neutrality — owner sign-off on poles, no ID change (6)

- Loaded-wording rewrites (batch: Bio, Chem, Sage, Tech, Aesth, Fast, Nous, Voca — named in the group files)
- Dharma religion-and-state charged block (Hindutva, cow slaughter, Sabarimala, conversion)
- Lingua slurs / reclamation charged block (slurs, identity-first language, gender-inclusive language)
- Fores Temple Mount / antisemitism / anti-Muslim-hostility / clergy abuse charged block
- Fast end-of-life charged block (sallekhanā, voluntary stopping of eating and drinking, advance directives)
- Sex consent-practice inventory topic (yes/no)

(The bulk one-word renames are covered in section A. The Meta-Indaba named-practices block is Q-M3 in section A.)

### Cross-skin — one home per question, or deliberate duplication (10)

- Next Big Collider (Quanta vs Experi)
- Big or Small Science (Quanta vs Experi)
- Credit in Big Collaborations (Quanta vs Experi)
- Muon g-2 (Experi vs Simul)
- Algorithms in Public Services (Tech vs Praxi — different questions, recorded)
- Lingua official language vs Polis (different skins)
- Richard Levins (Praxi) vs Michael Levin (Nous) — different people, never merge
- Fores vs Fast religious fasts (practice vs doctrine boundary)
- Discourse vs Meta-Indaba overlap (merge into one skin with two layers?)
- Shared AI treatment / shared science-practice module (consolidated report suggestions, not proposals)

### Phase 0 — cheap fixes needing sign-off (2)

- Label-duplicating poles rewritten (Polis 89, Discourse 7, Meta-Indaba 2, Dharma 2 — text only, no ID or rating change)
- Sex schema declarations for two topics (what shape the app treats them as — taxonomy-neutral)

(The Fast placeholder domain is already ruled — the owner approved the one-liner Dec 3. DefaultLayout regeneration is covered in section A via G9. The loaded-wording rewrites are counted above under wording/neutrality.)

---

## D. The unified ordered list (90 items)

The 19 scope rulings first (#1–#3 settled Dec 3; #4–#19 ruled Dec 4), then the §9-only items (scope first, then the rest), then the plan-only items. Numbered for the one-by-one ruling process.

### Scope rulings (1–19) — the plan's 19, in the plan's order

1. **Matter stance base — SETTLED as SYNTHESIZE (combine).** Owner, Dec 3 ~10:32 CST. Keep the 72 production topics as the base; adopt the 23 missing + 14 partial independent topics as grafts (the depth). The preserve-independent-base reading is dropped. (See conflict E1: the merge branch built the opposite and must be rebuilt.)
2. **Polis jurisdiction — SETTLED: keep Polis US + a separate international map.** Owner, Dec 3 ~11:17 CST. Polis stays US-focused; the international topics spin off as their own map, rather than a US-depth + international block on one map or one map per jurisdiction family. Noted as a possible case of cross-skin "modules" (a concept discussed) — the international map may share module structure with Polis rather than duplicating it; module design is a follow-on, not part of this ruling.
3. **Discourse preserve vs adopt — SETTLED: the debate-heavy map (adopt the full widening).** Owner, Dec 3 ~11:53 CST. Discourse adopts the three blocks (Civility, Facts and Corrections, Deliberation across Divides — 15 topics) PLUS the not-adopted debate/persuasion material (Persuasion & Rhetoric, Debate-as-format, institutions/online, argument culture — ~18 topics), making Discourse the debate-heavy map and the counterexample to Meta-Indaba (which is about the project's own philosophy / the indaba method). The "about" is settled as dialogue ethics as the core, with selected argument practices folded in — and now widened to a debate-heavy map. The debate material is a candidate cross-skin module. Note: the independent skin's "craft of argument" block (6 topics) wasn't explicitly placed in the selected/not-selected split — its disposition is confirmed at merge time. Scale: production 51 + ~33 new topics → ~84, plus the 28-topic inventory.
4. **Meta-Indaba inventory shape.** (1) Re-author procedure topics as practice/preference, (2) second stance block, or (3) interest inventory from scratch; plus Indaba concept vs meeting practice. **RULED (owner, 2026-12-04, via Chatterine):** concept-centered, individually re-author suitable procedure topics as practice preferences; preserve genuine philosophical questions as stances. Hybrid, not wholesale conversion.
5. **Nous decision (b) batching.** 31 clean adds (+56%): batch order and whether the 8 partials become new topics or folds; categories for the mainstream block. **RULED (owner, 2026-12-04, via Chatterine):** retain Levin foundation, distinct mainstream categories, two batches (theories/animal/machine minds first, mental health/neurotech second). Eight partials consolidate only where genuinely equivalent.
6. **Sex.** Adopt the 41 stance topics? Positions-layer scope beyond the seven seeds; seeds move vs copy; Queening/Gorean destination; disposition of the 6-topic Positions block; split the 370-topic inventory by theme. **RULED (owner, 2026-12-04, via Chatterine):** adopt 41 stance topics subject to neutrality review; move seven position seeds exclusively to positions layer; Queening to sexual activities, Gorean to roleplay/power exchange, six attitude topics to stance. Thematic inventory navigation without independent maps; mechanism open.
7. **Fores.** One map across three faiths vs one per faith; Jewish/Muslim doctrinal depth (new research build, scope + resourcing). **RULED (owner, 2026-12-04, via Chatterine):** one interfaith map; dedicated Jewish/Muslim research to comparable depth without reducing Christian depth or imposing Christian categories.
8. **Theori core vs advanced.** Which of the 21 Branches & Territory topics stay in the stance core and which move to the opt-in advanced layer. (Note: §9's A6 asks the prior question — whether to fold the 21 in at all. Confirm that threshold when ruling here.) **RULED (owner, 2026-12-04, via Chatterine):** incorporate 21 topics, foundational core vs opt-in specialist material according to knowledge required for meaningful evaluation; individual review.
9. **Dance / Quest / Fast / Voca file split.** One file with stance additions vs a separate inventory file (Fores pattern). **RULED (owner, 2026-12-04, via Chatterine):** separate documents per existing platform ruling, reluctantly confirmed; application treats them as one logical skin, no manual juggling by users or ordinary authors.
10. **Flex.** The Lawgiver (drop?); the Octad topic (ruled forgotten Nov 26, still ships — keep, retire, or leave as historical?); Eastern stacks (move to Fores, keep, or drop?); sorting the 6 design-flavoured topics between layers; the guide's version (merge, move, or keep?). **RULED (owner, 2026-12-04, via Chatterine):** remove Lawgiver, retire Octad, move Eastern stacks to Fores, six design topics stance where appropriate. **Exception to draft: re-author The guide's version (xfl0024), not merge or retire.** Preserve spirit of historical question as enduring Stability and evolution: how should FlexCapades balance continuity with ongoing development? Continuity vs evolution spectrum. Preserve historical record and review rating compatibility before replacing wording/poles.
11. **Sage product policy.** Should a skin about AI models name products at all (stance poles? inventory layer?); product-neutral inventory re-pole vs keep vs drop; the 8 product samples' fate. **RULED (owner, 2026-12-04, via Chatterine):** product-neutral taxonomy; eight named AI products retained as dated snapshots.
12. **Praxi inventory design.** (i) Method topics re-rated as practice vs (ii) fresh interests inventory. Gating decision for its second layer. **RULED (owner, 2026-12-04, via Chatterine):** fresh genuine practice/interest inventory, drawing inspiration from existing methodological topics without conflating convictions and enjoyment.
13. **Chem inventory design conflict.** Interests-only built file vs method-topics-as-practice; beginner path (15–20 topics: subset view, category, or separate layer?); audience (practising chemists vs general public). **RULED (owner, 2026-12-04, via Chatterine):** combine interests and practical activities; curated beginner subset of existing topics, not separate category/layer; audience both enthusiasts and practicing chemists.
14. **Voca scope.** How many of ~30 policy topics (34 → ~64 changes the skin's character); cap or prioritised subset. **RULED (owner, 2026-12-04, via Chatterine):** prioritized 15–20 policy additions initially, professional/workplace governance first; remaining proposals retained for review, no permanent arbitrary cap.
15. **Dharma / Lingua / Aesth inventory shape.** Re-author existing topics as practice vs build from scratch, per topic (Dharma Practice & Discipline; Lingua writing/learning; Aesth Taste & Judgment split + unassigned run01 blocks). **RULED (owner, 2026-12-04, via Chatterine):** selective combination of re-authoring and fresh inventory topics; individual evaluation. Aesth Taste & Judgment existing subcategories retained if navigationally sufficient, not automatically promoted.
16. **Aesth.** Film / theatre / games as new inventory topics (scope: which forms, how many); food-cluster merge (Eating / Dining / Meals / Food). **RULED (owner, 2026-12-04, via Chatterine):** include film, theatre AND games as artistic media, distinct lens from Quest. Food cluster consolidate genuine duplicates only after inspecting actual topics, preserve distinct aesthetic experiences.
17. **Tech.** Where the three unassigned run01 blocks land (Privacy and Data 7; Truth, Fakes and Elections 5; Living with Machines 5). **RULED (owner, 2026-12-04, via Chatterine):** evaluate all 17 proposed topics individually across Privacy and Data, Truth/Fakes/Elections, Living with Machines; classify by measurement, check redundancy, no wholesale block placement or automatic adoption.
18. **Polis older platform editions.** Synthesis says keep latest-edition platforms only; that demotes ~30+ dated platform samples. Owner must rule before any sample is removed. **RULED (owner, 2026-12-04, via Chatterine):** preserve dated historical platforms, feature current by default and make older editions accessible for historical/diachronic comparison; no deletion.
19. **Philos vs Nous boundary.** Production Philos holds free-will / consciousness topics the frozen proposal assigns to Nous; keep in Philos or migrate (a move across skins changes IDs and re-points samples). **RULED (owner, 2026-12-04, via Chatterine):** distinct philosophical and scientific lenses may address same phenomena; retain Philos topics, reconcile genuine redundancies, no automatic migration or exclusive territorial boundary.

### §9-only items, scope first (20–29)

20. **Fores inventory boundary (Q-F1).** Is Stewardship practice or stance — and is any Intimacy topic practice-facing enough to move?
21. **Fores 'advanced' marker (Q-F2).** Is "advanced" the right marker for all 94 retained production stance topics — or should it mean only per-tradition denominational topics, and if so which topics, under what field name?
22. **Matter cost-and-scaling block (Q-C2).** Does the owner want a cost-and-scaling / engineering-economics block added to Matter?
23. **Nous inventory scope (Q-C4).** Keep the 18-topic pre-built inventory, or trim it to just the practice topics?
24. **Meta-Indaba categories stay as stance (Q-M2).** Confirm the nine production categories beyond the four the synthesis names as the stance feed stay as stance.
25. **Dance categories stay as stance (Q-D4).** Confirm the four frozen Dance categories beyond the three the synthesis names stay as stance.
26. **Quest categories stay as stance (Q-Q4).** Confirm the four frozen Quest categories beyond the three the synthesis names stay as stance.
27. **Chem advanced-layer tagging (A7).** Implement tagging of insider topics as an advanced layer, and under what field?
28. **Meta-Indaba statistics pass (Q-M4).** Is a statistics pass wanted for Meta-Indaba?
29. **Topics no source provides (Q-D-h).** Build new research, or drop the asks? (Philos philosophy-of-mind / existentialism depth; Dharma further Taoic topics; Fast deeper contraindication/safety topics; Tech dated-snapshot marker format for legislation topics.)

### §9-only items, data / platform / archetypes / wording / file (30–45)

30. **Line-widget intensity (G2).** Re-derive intensity as the line value on trilinear-line topics, or keep the stored separate magnitude?
31. **Intensity-sign violations + missing keys (G3).** Fix intensity sign to match the largest pole, and backfill the 8 missing Fores keys — or leave shipped data exactly as is?
32. **Emblem artwork, 396 files missing (G4).** Where do the production emblem SVGs live — copy them into capades-skins — and who draws the 61 independent/inventory emblems never drawn?
33. **Ratings burden / per-layer rating (G5).** Is there a plan for per-layer rating, or is the combined map the intended rating surface?
34. **Remap vs strip for the 20 skipped duplicates (G6).** Should the frozen samples' ratings be remapped onto the retained production duplicate, or does the strip stand?
35. **About / scribe / sceneSetter text (G7).** Update them to describe the two layers (and, for Fores, the advanced layer)?
36. **Quanta institutional archetypes (A1).** Author new institutional archetypes, or drop that Add item?
37. **Same-name archetype pairs (A4).** Keep both of each pair (two "The Finitist"s, Formalist/Formalism, Platonist/Platonism, Structuralist/Structuralism, Constructivist pairs; two "The Tabletop Precision Physicist"s), or retire one side's?
38. **Simul stance archetypes (Q-D-a).** Keep "The Simulation Optimist/Skeptic" as stance archetypes?
39. **Sage 4 one-word names (Q-S5).** Rename Self-hosting, Hallucinations, Citations, Benchmarks to questions, or leave?
40. **Flex 7 one-word names (Q-X2).** Rename Intensity, Heat, Scribe, Profiles, Palimpsest, Privacy, Analytics to questions, or leave?
41. **Fores Pilgrimage twice (Q-F4).** Rename one, or distinct enough to keep?
42. **Dance ratings on a non-existent topic (Q-D3).** Drop the 4 ratings on Reggaeton, or restore the missing topic?
43. **Quest named persons dropped (Q-Q1).** Confirm the deletion of Maren, Theo and Priya — their ratings are gone with them.
44. **Voca file name (Q-D-j).** Confirm the merged output belongs at vocapades.json rather than vocacapades.json.
45. **Praxi emblem collision (Q-D-k).** A distinct portrait for the production Bayesian/Frequentist pair is owed, or the sharing is accepted?

### Plan-only items (46–90)

**Batching / size (46–53)**
46. Bio +43% (20 adds) — confirm the batch.
47. Philos +86% (25 adds) — confirm the batch.
48. Voca doubling (34 → ~64) — confirm the batch.
49. Flex 32 → ~78 — confirm the batch.
50. Sage 54 → ~98 — confirm the batch.
51. Aesth 50 → ~88 — confirm the batch.
52. Tech 40 → ~78 — confirm the batch.
53. Quest safety / AI / money block (~25 topics — in scope for a "fun" skin?).

**Deletions / merges (54–68)**
54. Quanta effective-field-theory / theory-of-everything triple.
55. Experi anomaly pair.
56. Theori Foundations pair.
57. Theori Mathematics pair.
58. Chem identity trio (deletes 2 IDs).
59. Nous duplicate pair.
60. Praxi pair.
61. Sex duplicate candidates (batch).
62. Voca Effort / Drive.
63. Voca Compensation / Compensation Risk.
64. Aesth food cluster.
65. Dharma Deity category merge.
66. Discourse category merges.
67. Tech Digital Identity & Self category merge.
68. Tech topic rename (not a merge).

**Schema / platform (69–72) — CHECKPOINT 1, SETTLED (owner, 2026-12-03 13:37 CST)**
69. Layer field vs two documents per skin. — **SETTLED: two documents per skin** (stance + inventory, the Fores pattern).
70. Archetype sharing / splitting across layers. — **SETTLED: shared** (one archetype rated on both layers).
71. Pairing: stance, inventory, or both. — **SETTLED: both**.
72. Inventory ID block (5001+ / category-51 block) vs house "next free number". — **SETTLED: keep 5001+ for inventory**.

**Wording / neutrality (73–78)**
73. Loaded-wording rewrites (batch: Bio, Chem, Sage, Tech, Aesth, Fast, Nous, Voca).
74. Dharma religion-and-state charged block.
75. Lingua slurs / reclamation charged block.
76. Fores Temple Mount / antisemitism / anti-Muslim-hostility / clergy abuse charged block.
77. Fast end-of-life charged block.
78. Sex consent-practice inventory topic (yes/no).

**Cross-skin (79–88)**
79. Next Big Collider (Quanta vs Experi).
80. Big or Small Science (Quanta vs Experi).
81. Credit in Big Collaborations (Quanta vs Experi).
82. Muon g-2 (Experi vs Simul).
83. Algorithms in Public Services (Tech vs Praxi).
84. Lingua official language vs Polis.
85. Richard Levins vs Michael Levin — different people, never merge (confirm).
86. Fores vs Fast religious fasts (practice vs doctrine boundary).
87. Discourse vs Meta-Indaba overlap (merge into one skin with two layers?).
88. Shared AI treatment / shared science-practice module.

**Phase 0 (89–90)**
89. Label-duplicating poles rewritten (Polis 89, Discourse 7, Meta-Indaba 2, Dharma 2).
90. Sex schema declarations for two topics.

**Total: 90 items (19 scope + 26 §9-only + 45 plan-only).** **Twenty-five are resolved:** #1 Matter synthesize, #2 Polis US + separate international map, #3 Discourse debate-heavy, #69 two documents per skin, #70 shared archetypes, #71 pairing uses both layers, #72 keep 5001+ for inventory (all settled Dec 3); #4–#19 scope rulings (ruled Dec 4, via Chatterine); plus #89 label-duplicating poles and #90 Sex schema declarations (done in Phase 0). Two §9 questions (G1 cap, A2 retrofit archetypes) are resolved and are not in the list. The six §9 cross-references (Q-F7, Q-X1, Q-C3, Q-D-e, Q-D-f, Q-D-g) are folded into their parents and are not separate items.

---

## E. Conflicts — where the plan and §9 disagree on substance

**E1 — Matter stance base (substantive, now decided against the merge branch).** The merge report built Matter on the independent base: "Matter (72→79, 61/18) — preserve INDEPENDENT base. Frozen 42 topics = stance." The 72 production topics were demoted to inventory. The plan's ruling #1 asked the owner to choose, and the owner has now SETTLED it as SYNTHESIZE (combine) — keep the 72 production topics as the base, adopt the independent topics as grafts. **The merge branch's Matter file contradicts the settled ruling and must be rebuilt on the combine reading.** The branch cannot be merged as-is for Matter.

**E2 — Discourse three synthesis blocks (substantive, merge branch pre-decided).** The merge branch built Discourse at 98 topics (70 stance / 28 inventory) on the preserve-existing base, which includes adopted synthesis topics. The plan's ruling #3 says the owner must rule preserve-vs-adopt — full preserve (inventory only) or preserve plus the three synthesis blocks — BEFORE any merge on Discourse. **The merge branch pre-decided the adoption the plan says needs ruling.** If the owner rules full preserve, the branch's Discourse file must be rebuilt. **Update (2026-12-04):** ruled by #3 (Dec 3) — Discourse adopts the full widening, the debate-heavy map. The branch's Discourse file stands on adoption; the 'craft of argument' block's disposition is still confirmed at merge time.

**E3 — Sex 41 stance topics (substantive, merge branch pre-decided).** The merge branch folded in the 41 frozen stance topics (Sex 370 → 397, 41 stance / 356 inventory). The plan's ruling #6 asks the owner to rule on adopting the 41 stance topics first. **The merge branch pre-decided the adoption the plan says needs ruling.** If the owner rules against adopting them, the branch's Sex file must be rebuilt. **Update (2026-12-04):** ruled by #6 — adopt the 41 stance topics subject to neutrality review. The branch's Sex build is no longer provisional on adoption; the neutrality review is the remaining condition.

**The pattern behind E2 and E3.** The merge branch is a "build first, rule later" artifact: it merged the research and recorded the questions afterwards. The plan is "rule first, build later": it asks the scope questions before any merge. Where the branch already built something the plan says needs ruling, the branch's build is provisional until the owner rules. Matter (E1) is the same pattern, now decided — and the decision went against the branch.

**Not a conflict — Nous decision (b).** The merge report says "Nous (55→115, 97/18) — resolved: Levin + mainstream," while the plan says decision (b) is "~90% unimplemented" in production. These agree: the merge branch implemented decision (b) (it exists on the branch), production does not have it yet (the branch is not merged to main). The plan's ruling #5 is about HOW to implement decision (b) in production (batching, categories) — it does not re-open the decision itself.

**Not a conflict — Polis dated editions.** The merge report (Q-D-i) says the dated editions were kept per the brief, against the synthesis's "latest edition only." The plan's ruling #18 says the same thing (synthesis says latest only; owner must rule before any sample is removed). They agree; the ruling is still owed.

**Framing difference, not a substantive conflict — Theori 21 topics.** §9's A6 asks whether to fold the 21 topics in at all; the plan's ruling #8 assumes they are folded in and asks core-vs-advanced. Noted in section A, item 5. The owner should confirm the fold-in threshold when ruling on #8.

---

## Notes for the parent agent

- **The owner's instinct was right.** The fresh analysis did drop §9 items — 26 of 59 open §9 decisions have no plan counterpart, including all six global data/platform questions (G2–G7), the emblem question (G4), and the archetype questions (A1, A4, Q-D-a). The plan's fresh analysis concentrated on taxonomy (topics, layers, scope) and did not reproduce the merge report's data-integrity, artwork, and archetype questions. The unified list in section D repairs that.
- **§9's text is stale on A2.** The report lists the 10 retrofit archetypes as an open question, but the owner ruled them in Dec 2 ("I think go in") and they were folded in on the branch as `8749733`. Record A2 as resolved, not open.
- **§9's count in the brief was wrong.** The brief said 56; §9 actually contains 67 questions (the 11 Group D lettered items were missed). The reconciliation uses the true count.
- **The merge branch is a reference, not the path — with one exception.** E1–E3 show the branch pre-decided things the plan says need ruling. But the branch remains the only existing full-merge implementation, so it is the reference for what a finished merge looks like (topic counts, layer splits, validation results) — just not the authority on the contested scope calls.
- **Rulings #1, #2, and #3 are settled; Checkpoint 1 (69–72, platform) is settled.** The one-by-one process is REPLACED by five checkpoints (owner, 2026-12-03 13:37 CST — one-by-one through 90 was too slow): Checkpoint 1 Platform (69–72) SETTLED; the remaining checkpoints are Scope (4–19), Data and confirms (20–45), Batching and deletions (46–68), Wording and cross-skin (73–88). Each checkpoint is ruled as a batch with recommendations per item; the owner flags exceptions. The next checkpoint to present is Scope (4–19), starting from #4 Meta-Indaba inventory shape.
