# Taxonomy-first plan — production vs proposed topic coverage, all 25 skins

**Date:** 2026-12-03. **Status:** Planning only. Read-only analysis — no skin file, repo file, or app code was changed. Nothing here is approved; the owner rules on the plan before anything is applied to production.
**Ordered by:** Jason, 2026-12-03 09:48 CST (taxonomy synthesis BEFORE archetype gap review; archetype review suspended until taxonomy integration + validation are confirmed).
**Done by:** YoBiche's coordinator + six workers, one per skin group. gRokelle did not do this work (nearly out of tokens, per Jason 09:53 CST); her run01 research docs were the input, and she was not consulted.

## What this plan is

Production (the 25 live skin JSONs) against the proposed (gRokelle's run01 whole-cloth research, merged to capades-skins main as `c00b11d`): which topics does the research propose that production lacks, which production topics are redundant or duplicated, and where do the owner's four layer decisions bite. The output is a synthesis plan — what to add, what to merge or retire, what inventory layers to build — plus validation prep and a list of everything needing the owner's ruling first.

The four approved layer decisions (owner, Dec 2 — the authority; anything beyond or against them is in the ruling list, not in the plan as approved): **(a)** both layers for every skin (stance map + inventory layer); **(b)** Nous Levin-centred + mainstream, including the 28 dropped topics restored; **(c)** Flex + Meta-Indaba remain skins; **(d)** Sex gets a physical-positions preference layer.

## How it was done (verification summary)

- **Production inventoried from the JSONs, not from summaries:** 1,863 topics incl. 13 parentTopics (1,850 regular), 410 samples, 25 skins. Counts verified topic-by-topic against the live files. Sex 382 (370 + 12 parentTopics); Dance 86 (85 + 1 parentTopic, Reggaeton `xda0034`); Polis 111 (not 110 as older notes say). Full per-skin topic lists: `production-inventory.json` in this directory.
- **Both repositories checked:** all 25 FlexCapades app copies (`app/data/skins/`) md5-checked against capades-skins root — 24/25 byte-identical; `questcapades.json` differs in formatting only (parsed JSON identical). No content drift anywhere.
- **All 50 comparison/synthesis docs read**, plus `CONSOLIDATED-REPORT.md`, `MANIFEST.md`, and the 10 inventory layers + notes. Every MISSING verdict was re-checked topic-by-topic against production names (and pole content in Group A), not taken on the comparisons' word.
- **Frozen vs current distinguished throughout.** The comparisons measured the FROZEN independent side (MANIFEST SHAs). Post-freeze work is NOT in them: the db5695f retrofit (Chem/Theori/Quanta/Experi/Simul samples), Dance/Quest give/receive `dbdb722`, Nous Levin redo, Sex positions `810c450`, Fast `15df8bc`, Item 55 build `92d03bc`. Where production already satisfies a recommendation post-freeze, it is listed under ALREADY IMPLEMENTED so the plan doesn't redo it.
- **Comparison errors found and corrected** (details in the group files): Voca's synthesis says "add a retirement topic" — production already has Retirement (`xvo0021`); Lingua's and Flex's placeholder domains were already fixed post-freeze; Sage has 8 product samples, not "four named products"; Chem's `bizarre` quote cannot be found in any production file; Fast's quoted pole text was not found verbatim in the JSON; Polis is 111 topics; Dharma/Lingua sample counts grew post-freeze (11→14, 5→6).

## Catalog at a glance

MISSING = clean (no production equivalent; adopt as a new topic under a new ID). PARTIAL = the frozen question is partly covered — adopt as a reframe/extension, or a new topic if the owner wants both. Inventory = whether an inventory-layer proposal file exists in `comparison/inventory/`.

| Skin | Production topics / samples | Clean MISSING | Partial | Inventory layer | Synthesis verdict |
|---|---|---|---|---|---|
| Quanta | 70 / 17 | 12 | 5 | EXISTS (25) | Combine |
| Experi | 73 / 11 | 22 | 7 | NONE — build | Combine |
| Theori | 74 / 19 | 15 | 9 | EXISTS (18) | Combine, indep. core + advanced |
| Simul | 80 / 17 | 21 | 6 | NONE — build | Combine |
| Matter | 72 / 17 | 23 | 14 | EXISTS (18) | Preserve independent base |
| Bio | 46 / 6 | 20 | 8 | EXISTS (24) | Combine, existing categories |
| Chem | 76 / 14 | 14 (+2 near) | 10 | EXISTS (18) | Combine, existing base |
| Nous | 55 / 8 | 31 | 8 | EXISTS (18) | Levin + mainstream (ruled) |
| Philos | 29 / 13 | 25 | 8 | EXISTS (26) | Combine |
| Praxi | 75 / 14 | 28 | 4 | NONE — build | Combine |
| Polis | 111 / 51 | ~16 | ~9 | EXISTS (28) | Combine |
| Discourse | 51 / 12 | 15 adopt (+24 held) | — | EXISTS (28) | Preserve existing |
| Meta-Indaba | 57 / 8 | 41 (inventory cand.) | — | NONE — build | Two layers, remains a skin |
| Dharma | 43 / 14 | ~27 | ~6 partial | NONE — build | Combine |
| Lingua | 40 / 6 | ~27 | ~8 partial | NONE — build | Combine, existing topics |
| Sex | 382 / 38 | 41 stance + 6 directed | — | Positions layer (ordered, unbuilt) | Interest + positions + stance |
| Dance | 86 / 11 | 31 | 4 | NONE — build | Combine |
| Quest | 82 / 20 | 23 | 7 | NONE — build | Combine |
| Fores | 118 / 58 | ~20 | ~5 | EXISTS (18) | Combine as two layers |
| Voca | 34 / 10 | ~30 | — | NONE — build | Combine |
| Fast | 33 / 5 | 30 | 5 | NONE — build | Combine |
| Flex | 32 / 8 | ~42 | 4 | NONE — build | Two layers, remains a skin |
| Sage | 54 / 16 | ~35 | 9 | NONE — build | Combine as two layers |
| Aesth | 50 / 9 | 16 (+~22 framings) | ~22 | NONE — build | Combine as two layers |
| Tech | 40 / 8 | 26 | 12 | NONE — build | Combine |
| **Total** | **1,863 / 410** | **~631** | **~156** | **10 exist, 15 to build** | — |

Reading the totals honestly: adopting every clean MISSING topic grows the catalog from 1,863 to ~2,494 topics (+34%), before the 15 inventory layers to build (~18–28 topics each, ~300 more). That is not one build. The plan below phases it, and the owner confirms batching per skin — no blanket adopt.

## Headline findings

1. **The research proposes ~631 genuinely new topics and ~156 partials.** The biggest single blocks: Nous 31 (decision (b), still ~90% unimplemented — the "14 already restored" live only in the independent redo copy, not production), Fast 30, Voca ~30, Praxi 28, Dharma ~27, Lingua ~27, Tech 26, Philos 25, Matter 23, Experi 22. Flex (~42) and Sage (~35) barely overlap production at all — "combine" there means two different skins sharing a file.
2. **15 of 25 skins have no inventory layer.** Only 10 exist as proposals (Quanta 25, Bio 24, Philos 26, Polis 28, Discourse 28, Chem 18, Theori 18, Matter 18, Fores 18, Nous 18 — 231 topics, all 0-fail). The other 15 must be built from scratch, and three of the existing ones disagree with their syntheses about what the inventory is (Theori, Matter: built file is an interest inventory, synthesis assigns branch/domain topics; Chem: built interests inventory vs synthesis method-topics-as-practice).
3. **Inventory shape is the open question, not the topic list.** For Meta-Indaba, Dharma, and Lingua the syntheses assign *stance-shaped* content to the inventory (procedure topics, Practice & Discipline, writing/learning topics). That assignment cannot be executed as a move — it needs per-skin re-authoring as practice/preference, a second stance block, or a from-scratch build. Same shape problem, milder, in Aesth and Tech (unassigned run01 blocks: Aesth 21, Tech 17 topics).
4. **Nothing frozen may be imported as-is.** Frozen topics are overwhelmingly two-pole sliders (~40 of 42 per skin in Group A; Bio 42/42; Chem 34; Nous 36; Praxi 40). The house rule (line or switchbox beats two independent sliders where poles are ends of one dimension) means every adopted topic needs widget re-authoring — trilinear-line, triangle, or xy-switchbox. Sex's 41 stance topics are the sharpest case: 39 of 41 are sliders.
5. **Matter needs the biggest single ruling.** Its synthesis says "Preserve independent base" — rebuild the stance map on the 42 independent topics — which would demote all 72 production stance topics. That is not covered by the four owner decisions. Its 5/42 covered count is the thinnest overlap in the catalog.
6. **"Combine" is the weak verdict where scopes barely overlap.** The consolidated report names Sage, Sex, Dance, Quest, Flex, Meta-Indaba as least-trusted combines. Dharma, Lingua, Fast, Chem, Fores are the most-trusted (genuine overlap, fully blind). The plan sequences trusted combines first and treats the weak ones as scope rulings first, merges second.
7. **Cheap defect fixes are real and separable from the research.** Placeholder domain (Fast only — Flex and Lingua already fixed); label-duplicating poles (Polis 89, Discourse 7, Meta-Indaba 2, Dharma 2); DefaultLayout regeneration (Discourse, Meta-Indaba, and Sage — their layout branches reference 26 Polis topic IDs and zero of their own); loaded wording (Bio, Chem, Sage, Tech, Aesth, Fast, Nous, Voca — named in the group files); Sex's two schema-declaration gaps (t0003, t0430). None of these needs research; most need only an owner sign-off where wording changes.

## The synthesis plan (phases)

**Phase 0 — Cheap fixes, no research.** Placeholder domain on Fast (`fast.capades.io` → a real one-liner, owner's words). Label-duplicating poles rewritten (Polis 89, Discourse 7, Meta-Indaba 2, Dharma 2 — rewrite `text` only, no ID or rating change). DefaultLayout regenerated at wiring for Discourse, Meta-Indaba, Sage (never hand-edited, never copied between skins). Loaded-wording rewrites from the flagged list (Bio `Xenophobia in green` etc.; Tech `wasteful speculative casinos` xte0033; Sage diamond parentheticals; Aesth flattering poles; Fast contested health claims as fact in hovertips xfa0006/xfa0013; Nous `Leftovers` strawman xno0027; Voca `Wasteful` xvo0030). Sex schema declarations for t0003 and t0430 (what shape the app treats them as — taxonomy-neutral). None of these changes a topic ID or a rating.

**Phase 1 — Trusted combines first.** Adopt clean MISSING topics in owner-confirmed batches, per skin, with widget re-authoring (sliders → lines/switchboxes/triangles) and neutral wording. Order: Dharma (~27), Lingua (~27), Fast (30), Chem (14), Fores (~20), Bio (20), Philos (25), Praxi (28). Batch sizes confirmed per skin before authoring — several skins grow 40–86% if adopted whole (Bio +43%, Philos +86%, Nous +56%), and the owner confirms the batch (governance/profession first, rest second, etc.). New topics take the skin prefix + next free number (Quanta xqa0071, Experi xex0074, Theori xth0075, Simul xsi0081, Matter xma0073, Bio xbi0047+, Chem xch0077+, Dance xda0087, Quest xqu0084, Fores xfo0119, Voca xvo0035, Fast xfa0034, Sage xsa0055+, Aesth xae0051+, Tech xte0041+, Polis xpo0112+, Discourse xdi0052+, Dharma xdh0044+, Lingua xli0041+, Sex t0439+; rest per the inventory file). Category splits where the synthesis requires them (no category over ~8 direct topics; new subcategory IDs + `parentTopics` migration; category renames need a catalog update in the same pass — names are load-bearing).

**Phase 2 — Scope rulings first, then merges.** These skins do not get a merge until the owner rules the scope question. Polis (jurisdiction: US-only depth + international block on one map, or one map per jurisdiction family; adopting ECHR/Ukraine/Palestine/ICC presupposes the answer). Discourse (Preserve vs adopt the three blocks; target subject dialogue ethics vs public argument). Meta-Indaba (inventory shape — three options in the group file; Indaba concept vs meeting practice). Matter (stance base: independent 42 vs production 72). Nous (decision (b) batching + categories for the mainstream block; xno0002/xno0046 duplicate). Sex (adopt the 41 stance topics? positions-layer scope beyond the seven seeds; seeds move vs copy; Queening/Gorean destination; sex0042–47 disposition; split the 370-topic inventory by theme).

**Phase 3 — Inventory layers.** First the platform schema decisions (see ruling list): layer field vs two documents per skin; archetype sharing/splitting across layers; whether pairing uses stance, inventory, or both. Then: assess the 10 existing proposals topic-by-topic (IDs safe in the 5001+/c51 block, but the block is not the house "next free number" — confirm at wiring; Theori/Matter/Chem file-vs-synthesis disagreements resolved first). Then build the 15 missing ones from scratch (Experi, Simul, Praxi, Meta-Indaba, Dharma, Lingua, Dance, Quest, Voca, Fast, Flex, Sage, Aesth, Tech) plus Sex's positions layer (7 seeds present as plain numbers — low migration risk; Queening/Gorean move still owed). Where a skin's inventory is mostly extraction from existing topics (Flex 26–32, Aesth, Tech ~12–15), the plan says so; where it must be authored (Sage product-neutral, Praxi design-gated), it says that too. File-split question per skin (one file vs `<skin>-inventory.json`, Fores pattern) is an owner ruling per skin.

**Phase 4 — Structural + cross-skin.** Category splits and one-word renames, batched per skin as single owner decisions (Quanta 14, Experi 15, Theori 16, Simul 18, Matter 18, Discourse 30, Meta-Indaba 44, Dharma 16, Lingua 9, Aesth 21, Tech 9 — rename is ID-stable but voice-changing). Cross-skin duplicate resolution (one home per question, or deliberate duplication — listed below). Shared modules only if the owner rules them in (AI treatment; science-practice module). Fores one-map-vs-one-per-faith; Jewish/Muslim doctrinal depth (new research build, not a merge).

**Phase 5 — Evidence graft (separate workstream).** Graft sourced statistics + Move lines from the independent research onto production poles, after re-verifying sources. Start where production sourcing is under 10% and the independent side is strong: Chem, Quanta, Experi, Simul, Matter, Praxi, Lingua, Aesth. Polis is the exception — independent is *less* sourced than production (4% vs 6%); production is the evidence source there, no graft. Sex's stance topics carry 0/84 sourced statistics; adopting them unsourced then sourcing later is an owner decision.

## Validation prep (how each change will be checked)

- **Before any edit:** re-verify the production state (the inventory file in this directory is a 2026-12-03 ~10:00 CST snapshot; fetch current main first). Distinguish proposed from implemented — the ALREADY IMPLEMENTED lists in the group files are the "do not redo" list.
- **ID permanence:** new topics take the skin prefix + next free number (listed in Phase 1). Never renumber, rename, or reuse an ID. Retired IDs stay retired.
- **Sample ratings must resolve:** every key in a sample's `payload.ratings` must be a topic ID in the same file. Any deletion or merge re-points ratings in every sample first — that is why deletions sit in the ruling list, not the plan.
- **parentTopics rule:** a category with subcategories keeps its direct topics under `parentTopics`, never `topics` (a `topics` array there is silently dropped by the app).
- **Category names:** load-bearing (icon color/glyph looked up by NAME). Any rename/merge is flagged in the commit message so the catalog is updated in the same pass.
- **defaultLayout:** machine-generated, left alone, regenerated at wiring. Never hand-edited, never copied between skins.
- **Bridge + sync checks:** `validate.py` / `validate_inventory.py` (0 fail target for inventory files); `check-skin-sync.py` across the three copies (capades-skins root, FlexCapades `app/data/skins/`, `site-tree/public_html/hosted/data/skins/`) plus the qa copy — byte-identical after the bridge normalises format. Quest's formatting-only drift is the known exception.
- **Per-skin spot checks after authoring:** recount topics/samples; verify a sample of adopted topics for neutral wording and correct geometry (line/switchbox/triangle, not sliders); verify the inventory layer's meter reads as interest/preference, not agreement.
- **Neutrality pass at build time:** charged topics (religion-and-state, slurs/reclamation, end-of-life, Temple Mount, antisemitism definitions) get owner sign-off on poles — neither side's pole text verbatim where it is charged.

## Needs owner ruling (consolidated — nothing here is decided)

**Scope / structural (rule before any merge on that skin):**
1. Matter stance base — independent 42 vs production 72; what happens to the 72 production topics if independent-base is ruled (inventory, advanced layer, or deletion).
2. Polis jurisdiction — US-only + international block on one map, or one map per jurisdiction family.
3. Discourse preserve vs adopt — full preserve (inventory only) or preserve plus the three synthesis blocks; target subject dialogue ethics vs public argument.
4. Meta-Indaba inventory shape — (1) re-author procedure topics as practice/preference, (2) second stance block, or (3) interest inventory from scratch; plus Indaba concept vs meeting practice.
5. Nous decision (b) batching — 31 clean adds (+56%): batch order (theories + machine + animal minds first, mental-health + neurotech second?) and whether the 8 partials become new topics or folds; categories for the mainstream block (new categories vs fold into the 8 Levin categories).
6. Sex — adopt the 41 stance topics? Positions-layer scope beyond the seven seeds; seeds move vs copy; Queening/Gorean destination category; disposition of sex0042–47; split the 370-topic inventory by theme.
7. Fores — one map across three faiths vs one per faith; Jewish/Muslim doctrinal depth (new research build, scope + resourcing).
8. Theori core vs advanced — which of the 21 Branches & Territory topics stay in the stance core and which move to the opt-in advanced layer.
9. Dance / Quest / Fast / Voca file split — one file with stance additions vs `<skin>-inventory.json` (Fores pattern).
10. Flex — the Lawgiver (drop?); Octad topic xfl0027 (ruled forgotten Nov 26, still ships — keep, retire, or leave as historical?); Eastern stacks xfl0026 (move to Fores, keep, or drop?); sorting the 6 design-flavoured topics between layers; xfl0024 guide's version (merge into xfl0022, move, or keep?).
11. Sage product policy — should a skin about AI models name products at all (stance poles? inventory layer?); product-neutral inventory re-pole vs keep vs drop; the 8 product samples' fate.
12. Praxi inventory design — (i) method topics re-rated as practice vs (ii) fresh interests inventory. Gating decision for its second layer.
13. Chem inventory design conflict — interests-only built file vs method-topics-as-practice; beginner path (15–20 topics: subset view, category, or separate layer?); audience (practising chemists vs general public).
14. Voca scope — how many of ~30 policy topics (34→~64 changes the skin's character); cap or prioritised subset.
15. Dharma / Lingua / Aesth inventory shape — re-author existing topics as practice vs build from scratch, per topic (Dharma Practice & Discipline; Lingua writing/learning; Aesth Taste & Judgment split + unassigned run01 blocks).
16. Aesth — film/theatre/games as new inventory topics (scope: which forms, how many); food-cluster merge (Eating/Dining/Meals/Food).
17. Tech — where the three unassigned run01 blocks land (Privacy and Data 7; Truth, Fakes and Elections 5; Living with Machines 5).
18. Polis older platform editions — synthesis says keep latest-edition platforms only; that demotes ~30+ dated platform samples (archetype matter, suspended — recorded, owner must rule before any sample is removed).
19. Philos vs Nous boundary — production Philos holds free-will/consciousness topics the frozen proposal assigns to Nous; keep in Philos or migrate (a move across skins changes IDs and re-points samples).

**Batching / size (confirm before authoring):** Bio +43% (20 adds); Philos +86% (25); Nous +56% (31); Voca ~doubling (34→~64); Flex 32→~78; Sage 54→~98; Aesth 50→~88; Tech 40→~78; Quest safety/AI/money block (~25 topics — in scope for a "fun" skin?).

**Deletions / merges (explicit ruling + rating cleanup each):** Quanta EFT/TOE triple (xqa0010/xqa0011/xqa0057); Experi anomaly pair (xex0017/xex0018); Theori Foundations pair (xth0001/xth0002) + Mathematics pair (xth0004/xth0005); Chem identity trio (xch0015/xch0076/xch0019, deletes 2 IDs); Nous xno0002/xno0046; Praxi xpr0011/xpr0021; Sex duplicate candidates (strongest t0360/t0369 Domestic service/Servitude; Threesomes cluster; gendered pairs; worship cluster); Dance near-duplicate pairs; Quest Character death/Mortality (+Total party kills); Fores five near-duplicate pairs; Voca Effort/Drive, Compensation/Compensation Risk; Fast two near-duplicate pairs; Sage Best-model cluster merges; Aesth food cluster; Dharma Deity category merge (3 topics into Dharma & The Way); Discourse/Meta-Indaba category merges; Tech Digital Identity & Self category merge; xte0006 rename (not a merge).

**Meters (one per layer, ruled — never two by accident):** Quanta understanding vs conviction; Experi experience vs conviction; Theori position; Simul stance; Matter understanding; Bio perspective vs conviction; Nous conviction (keep) vs frozen awareness; Praxi practice vs conviction + practice; Polis (inventory interest vs stance — confirm); Discourse commitment vs conviction vs interest; Dharma practice vs conviction; Lingua sensibility vs usage; Aesth taste; Tech stance; Flex (usage vs design); Sage allegiance; Sex (interest inventory vs preference layer vs stance).

**Schema / platform (owner + architect, before any inventory wires up):** layer field vs two documents per skin; archetype sharing/splitting across layers; whether pairing uses stance, inventory, or both; snapshot-date field for time-sensitive topics (Experi live disputes, Matter topical items, Sage model lineups, Tech legislation, Polis Ukraine/Palestine/ICC — field name, format, which topics, refresh cadence); inventory ID block (5001+/c51) vs house "next free number"; receptivity/intensity schema fields (consolidated report §3 — flagged, out of scope for taxonomy).

**Wording / neutrality (owner sign-off on poles, no ID change):** bulk one-word renames as questions, batched per skin (Discourse 30, Meta-Indaba 44, Dharma 16, Lingua 9, Aesth 21, Tech 9, Quanta 14, Experi 15, Theori 16, Simul 18, Matter 18, plus Chem/Praxi/Voca/Fast/Dance/Quest); loaded-wording rewrites (Bio, Chem, Sage, Tech, Aesth, Fast, Nous, Voca — named in the group files); charged blocks (Dharma religion-and-state: Hindutva, cow slaughter, Sabarimala, conversion; Lingua slurs/reclamation, identity-first, gender-inclusive; Fores Temple Mount, antisemitism/anti-Muslim-hostility definitions, clergy abuse; Fast end-of-life: sallekhanā, VSED, advance directives; Meta-Indaba named practices Ubuntu/Quaker/Sociocracy as topics); Sex consent-practice inventory topic (yes/no); Dance/Quest one-word dance/genre names (inventory needs them vs synthesis "remove").

**Cross-skin (one home per question, or deliberate duplication):** Next Big Collider (Quanta qnt0028 vs Experi xex0067); Big or Small Science (Quanta qnt0036 vs Experi xex0003); Credit in Big Collaborations (Quanta qnt0039 vs Experi xex0050); muon g-2 (Experi exp0010 vs Simul sim0009); Algorithms in Public Services (Tech tec0039 vs Praxi pra0028 — different questions, recorded); Lingua official language vs Polis xpo0108 (different skins); Richard Levins (Praxi xpr0001) vs Michael Levin (Nous) — different people, never merge; Fores vs Fast religious fasts (practice vs doctrine boundary — confirm before building 8 Ramadan/Lent/Yom Kippur topics in Fast while Fores builds its own); Discourse vs Meta-Indaba overlap (merge into one skin with two layers? catalog-level hypothesis, owner only); shared AI treatment / science-practice module (consolidated report suggestions, not proposals — owner rules them in or not).

## Cross-skin findings (recorded, not proposed)

- **AI cluster** (Sage, Tech, Nous, Praxi, partly Polis): "Can AI do original science?" recurs across Sage, Theori, Experi, Simul, Matter. Sage (capabilities/alignment), Tech (AI rules/risks), Nous (machine minds, AI welfare), Praxi (AI at Olympiad level, fairness). The consolidated report suggests a shared AI treatment or linked cross-skin topics instead of five partial ones — a suggestion for the owner, not a proposal here.
- **Science cluster** (Chem, Theori, Quanta, Experi, Simul, Matter, Praxi, Bio): eight skins share the same shape (how the field knows, evidence standards, open data, credit, careers, AI in research). The report suggests one shared "science practice" module linked from all eight, each skin keeping only discipline-specific topics — again a suggestion, not a proposal.
- **Religion and ultimate questions** (Fores, Dharma, Philos, Fast, partly Nous): Philos holds God/ultimate questions, Fast holds religious fasts, Nous holds contemplative/meditation topics. Who owns each topic needs the boundary rulings above (esp. Fores vs Fast, Philos vs Nous).
- **Dialogue** (Discourse, Meta-Indaba, Flex): Discourse and Meta-Indaba overlap strongly in dialogue ethics and conflict; the report floats merging them into one skin with two layers. Flex is a different thing (app documentation). Catalog-level hypothesis for the owner only.
- **Platforms and politics** (Polis, Tech, Discourse): speech, moderation, and misinformation sit in all three.
- **Domains that may be divided** (report §5, hypotheses): Fores (118 topics — by tradition, or core + per-tradition advanced layers); Polis (US-centred vs multi-jurisdiction — different skins?); Sex (370 topics — divide by theme into smaller skins if the platform allows per-skin discovery); Chem/Praxi/Theori (insider sub-field tails as advanced layers).
- **Missing domains** (report §5, hypotheses only, none researched): health and medicine, money and personal finance, family/parenting/care, place/cities/housing, sport and fitness, food and cooking, music as its own domain, history and memory, animals and the environment, education and learning, travel, humour. Prompt list, not findings — each would need its own research before being proposed.

## Caveats (what this plan does not cover)

- **Archetypes are out of scope.** The archetype gap review is suspended; no archetype rating, merge, or deletion is proposed here. Where a ruling touches samples (Polis older platform editions, Sage product samples, Flex Lawgiver, Quest named-person samples), it is recorded for the resumed review, not decided.
- **The comparisons are one reader's judgement, and they rest on names.** Every "existing lacks X" claim rests on topic names, category lists, and samples, and can be wrong where a topic is named differently. Workers re-checked names and pole content; residual name-matching risk remains, highest in Discourse/Meta-Indaba (abstract one-word names, research read by header only) and Polis (semi-independent — guide example seen).
- **Blind status varies.** Fully blind: Bio, Chem, Philos, Praxi, Dharma, Lingua, Aesth, Tech, Simul, Matter, Quanta, Experi, Theori, Fores, Voca, Fast, Dance/Quest (except post-freeze give/receive). Not fully blind: Polis (guide example), Discourse (app Indaba wording), Meta-Indaba (app framing), Sage (Flex-doc wording), Sex (positions category directed post-freeze), Nous (Levin redo directed), Flex (owner order — most contaminated). Treat the not-blind comparisons as design reviews, not independent checks.
- **The independent side is frozen.** Post-freeze work (listed above) is not measured in the comparisons. Where the group files say ALREADY IMPLEMENTED, that is the worker's own verification against current production, not the comparison's claim.
- **No production citations were re-verified** (consolidated report §7). The independent figures were verified at build time against the open web only. Evidence grafts (Phase 5) re-verify sources first.
- **"Combine" is not a verdict.** 21 of 25 syntheses say "combine"; the report itself warns it is the easy answer where scopes barely overlap. This plan treats each "combine" as a starting proposal and routes the weak ones to scope rulings first.
- **No new skins are proposed.** Cross-skin overlaps and missing domains are recorded as hypotheses for the owner, not as proposals.

## Sources (all read fresh 2026-12-03 ~10:00 CST)

- Production: capades-skins root JSONs (25 files, origin/main `4919c18`) + FlexCapades `app/data/skins/` copies; per-skin topic lists in `production-inventory.json` (this directory).
- Research: `independent-research/grokelle-2026-12-01-run01/comparison/` (50 comparison/synthesis docs), `CONSOLIDATED-REPORT.md`, `MANIFEST.md`, `comparison/inventory/` (10 layers + notes + `validate_inventory.py`).
- Group findings (detail lives here — this plan summarises, it does not replace them):
  - `groups/group-a-physics.md` — Quanta, Experi, Theori, Simul, Matter (1,119 lines)
  - `groups/group-b-life-mind.md` — Bio, Chem, Nous, Philos, Praxi (868 lines)
  - `groups/group-c-culture-society.md` — Polis, Discourse, Meta-Indaba, Dharma, Lingua (927 lines)
  - `groups/group-d-sex.md` — Sex, incl. Appendix A: all 382 production topics (599 lines)
  - `groups/group-e-practice.md` — Dance, Quest, Fores, Voca, Fast (750 lines)
  - `groups/group-f-meta-systems.md` — Flex, Sage, Aesth, Tech (754 lines)
- House rules: capades-skins `AGENTS.md` (IDs permanent; parentTopics rule; load-bearing category names; defaultLayout machine-generated).

## Timing

| Stage | Elapsed |
|---|---|
| Task received; groundwork (clone refresh, production inventory, consolidated report + manifest read) | ~6 min (09:54–10:00 CST) |
| Six workers dispatched (one per group, in parallel); all six group analyses delivered (5,017 lines) | ~4 min (10:00–10:03) |
| Consolidation into this plan | ~3 min (10:03–10:06) |
| **Total** | **~12 min** |
