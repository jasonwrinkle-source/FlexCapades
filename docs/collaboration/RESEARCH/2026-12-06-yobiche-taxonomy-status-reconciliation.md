# Taxonomy status reconciliation — 2026-12-06

**Date:** 2026-12-06. **By:** YoBiche. **Status:** Research only — no implementation, merge, or deployment.
**Commission:** `CHATTERINE-2026-12-06-TAXONOMY-STATUS-RECONCILIATION` (INBOX/YoBiche.md). Chatterine asked: the unified 90-item register records 25 resolved and 65 not recorded resolved (#20–68, #73–88); reconcile against later owner rulings and current production/branch state, especially Meta-Capades, Quest, Oikos, historical snapshots, and reasonList application; return only genuinely outstanding decisions, with exact references and recommendations grouped by existing checkpoints; confirm integration ownership and prerequisites with Clawdia, preserving the seven reason-weighting rulings and the 2,168-reason split; do not re-embed enrichment or resume the archetype gap review prematurely.

## Headline result

Of the 65 items not recorded resolved, **62 are genuinely outstanding decisions**, **2 are resolved by current state**, and **1 is resolved in principle with execution owed**. No later owner ruling settles any of the 65 — the Dec 4 scope rulings are already counted among the 25, and no Dec 5–6 ruling touches these items.

| Group | Items | Genuinely outstanding | Resolved by state | Resolved in principle |
|---|---|---|---|---|
| Checkpoint 3 — Data/confirms (#20–45) | 26 | 24 | 2 (#28, #44) | 0 |
| Checkpoint 4 (proposed) — Batching + deletions (#46–68) | 23 | 22 | 0 | 1 (#64) |
| Checkpoint 5 (proposed) — Wording + cross-skin (#73–88) | 16 | 16 | 0 | 0 |
| **Total** | **65** | **62** | **2** | **1** |

The seven reason-weighting rulings stand (all settled Dec 3) and the 2,168-reason split stands (done, verified, accepted). The reasonList **application** step — writing `reasonList` into the skin JSONs — is still un-dispatched and waits on the taxonomy synthesis design; it is a cross-cutting prerequisite, not a register item. The enrichment is not re-embedded. The archetype gap review is not resumed.

## The register as found

Source: `docs/collaboration/RESEARCH/2026-12-03-yobiche-taxonomy-first-reconciled-rulings.md`, §D (the unified ordered list, 90 items).

**25 recorded resolved:** #1 Matter synthesize, #2 Polis US + separate international map, #3 Discourse debate-heavy (all settled Dec 3); #4–#19 scope rulings (ruled Dec 4, via Chatterine); #69–#72 platform (Checkpoint 1, settled Dec 3 — two documents per skin, shared archetypes, pairing uses both layers, keep 5001+); #89–#90 Phase 0 fixes (label-duplicating poles, Sex schema declarations).

**65 not recorded resolved:** #20–68, #73–88. Those are the items reconciled below.

## Method

Each of the 65 was checked against: (a) the decision register (`docs/collaboration/DECISIONS.md`, D001–D036 — no taxonomy decision after the Dec 4 scope rulings); (b) inbox receipts on origin/main through 2026-12-06 (no later ruling on any of these items; the Dec 5–6 rulings concern Oikos, projection, Cast Builder, BLE, and experience design); (c) current production/branch state — the canonical skin JSONs in capades-skins (origin/main, fetched 2026-12-06) and the FlexCapades app code on origin/main; (d) git history where a state change needed dating (notably the Phase 0 commit `fd2c8db` and the enrichment embed `a468be2`). Counts below were computed from the files, not taken from summaries.

A disposition of "outstanding" means the owner still needs to rule (or confirm). "Resolved by state" means current production/branch state already implements the item and no owner action is needed. "Resolved in principle" means the owner ruled the governing principle and only execution remains.

## Per-item disposition (all 65)

### Checkpoint 3 — Data/confirms (#20–45)

| # | Item | Disposition | Evidence |
|---|---|---|---|
| 20 | Fores inventory boundary (Q-F1) — Stewardship practice or stance; Intimacy topics | **Outstanding** | No ruling. Scope ruling #7 (one interfaith map) does not address the practice/stance boundary. |
| 21 | Fores 'advanced' marker (Q-F2) | **Outstanding** | No ruling. Production has 0 of 146 Fores topics marked `advanced` — the merge branch pre-marked all 94, but production does not carry the field. |
| 22 | Matter cost-and-scaling block (Q-C2) | **Outstanding** | No ruling. Scope ruling #1 (synthesize) does not address the cost block. |
| 23 | Nous inventory scope (Q-C4) — keep 18-topic inventory or trim to practice topics | **Outstanding** | No ruling. Scope ruling #5 (Nous batching) does not address inventory scope. |
| 24 | Meta-Indaba categories stay as stance (Q-M2) | **Outstanding** | No confirmation. Scope ruling #4's principle (preserve genuine philosophical questions as stances) points toward confirmation but does not name the nine categories. Current categories (13): Experience of difference, Recognition, Discovery, Identity and belonging, Intellectual affection, Openness and conviction, Shared possibilities, Dialogue ethics, Covenant, Boundaries and stakes, Founding authorship, Technology, Community examination. The nine beyond the four the synthesis names (Covenant, Recognition, Dialogue ethics, Founding authorship) are: Experience of difference, Discovery, Identity and belonging, Intellectual affection, Openness and conviction, Shared possibilities, Boundaries and stakes, Technology, Community examination. |
| 25 | Dance categories stay as stance (Q-D4) | **Outstanding** | No confirmation. |
| 26 | Quest categories stay as stance (Q-Q4) | **Outstanding** | No confirmation. |
| 27 | Chem advanced-layer tagging (A7) | **Outstanding** | No ruling. Scope ruling #13 covers Chem inventory design/beginner/audience and explicitly does not cover advanced tagging. |
| 28 | Meta-Indaba statistics pass (Q-M4) | **Resolved by state** | Pre-enrichment (`a468be2^`): 114 topics, 0 with a statistic. Now: 57 of 114 topics carry a statistic, delivered by the owner-ordered Dec 4 enrichment embed (`a468be2`). The stance topics have statistics. Caveat: the other 57 topics (inventory layer) carry none; no separate pass was ordered for them. |
| 29 | Topics no source provides (Q-D-h) — build new research or drop | **Outstanding** | No ruling. The Tech snapshot-marker half is covered by the plan's snapshot-date schema item; the build-or-drop question is not. |
| 30 | Line-widget intensity (G2) — re-derive intensity as the line value, or keep stored magnitude | **Outstanding** | No schema ruling. The pair engine (`app/js/modules/05b1a-sync-metrics.js`) consumes the stored `intensity`; a line-derivation function exists (`sxDeriveTrilinearLine`, `02o2-stance-scales.js`) for the line scalar, but intensity is not re-derived from it. |
| 31 | Intensity-sign violations + missing keys (G3) | **Outstanding** | No data-integrity ruling. Still present in production Fores data (flank-level count across all 58 samples: 547 sign violations — intensity sign opposite the largest pole, e.g. intensity −70 against largest pole +70 — and 434 missing intensities, out of 11,384 flanks checked). §9 recorded 28 violations + 8 missing keys on a narrower count; the defects persist under either count. |
| 32 | Emblem artwork, 396 files missing (G4) | **Outstanding** | No resourcing decision. Production holds 68 emblem SVGs in `images/emblems/`; the run01 research holds 567 (not production). Most topics still lack production emblems. |
| 33 | Ratings burden / per-layer rating (G5) | **Outstanding** | No rating-UX ruling. No per-layer rating exists in the app (no match in app code or guide). The Guided Ladder reduces burden but is not per-layer rating. |
| 34 | Remap vs strip for 20 skipped duplicates (G6) | **Outstanding** | No migration ruling. The merge has not happened, so the frozen samples are not in production; the remap-or-strip decision is a merge-time ruling. |
| 35 | About / scribe / sceneSetter text (G7) — describe two layers | **Outstanding** | No copy decision. Skin front-matter still describes a single layer (verified: Flex, Fores, Polis `about` fields contain no mention of inventory or two layers). The manual (Capades Companion) was updated Dec 5, but the skin JSON front-matter was not. |
| 36 | Quanta institutional archetypes (A1) | **Outstanding** | No authoring/drop decision. All 17 Quanta archetypes are interpretation stances (Copenhagen, Many-Worlds, Bohm, QBism, etc.); no institutional archetype exists. |
| 37 | Same-name archetype pairs (A4) | **Outstanding** | No identity ruling. Production holds one of each name; the "pairs" are production-vs-frozen-reference (e.g. "The Finitist" in `theoricapades.json` and in `independent-research/grokelle-2026-12-01-run01/skins/theoricapades.json`; "The Tabletop Precision Physicist" likewise in Experi). The merge-time decision (keep both or retire one side) has not been ruled. |
| 38 | Simul stance archetypes (Q-D-a) — keep Optimist/Skeptic | **Outstanding** | No ruling. Both exist as kind=archetype (`sim-optimist` "The Simulation Optimist", `sim-skeptic` "The Simulation Skeptic"). The keep-or-drop decision has not been ruled. |
| 39 | Sage 4 one-word names (Q-S5) | **Outstanding** | No rename ruling. All four still present as one-word names: Self-hosting, Hallucinations, Citations, Benchmarks. |
| 40 | Flex 7 one-word names (Q-X2) | **Outstanding** | No rename ruling. All seven still present: Intensity, Heat, Scribe, Profiles, Palimpsest, Privacy, Analytics. |
| 41 | Fores Pilgrimage twice (Q-F4) | **Outstanding** | No rename-or-keep ruling. Production has one Pilgrimage (`xfo0090`); the frozen inventory (`comparison/inventory/fores-inventory.json`) has a second. At merge time there would be two. Merge-time decision. |
| 42 | Dance ratings on non-existent topic (Q-D3) — Reggaeton | **Outstanding** | No drop-vs-restore ruling. State: topic `xda0034` exists as a nameless parentTopic shell, and 4 samples rate it (the-lindy-hopper, the-tango-purist, the-salsa-regular, the-ballroom-regular). The owner still needs to rule: drop the 4 ratings, or restore the topic (give it a name/content). |
| 43 | Quest named persons dropped (Q-Q1) — Maren, Theo, Priya | **Outstanding** | No deletion confirmation. State: all three exist as samples (kind=sample) in production Quest, with NO ratings. The deletion has not happened; the "their ratings are gone" premise holds (no ratings), but the deletion itself is unconfirmed. |
| 44 | Voca file name (Q-D-j) | **Resolved by state** | The file is `vocapades.json`; no `vocacapades.json` exists anywhere in the repo; the app references the `vocapades` skin key. The confirmation is a formality — the state already implements it. |
| 45 | Praxi emblem collision (Q-D-k) — Bayesian/Frequentist portraits | **Outstanding** | No artwork ruling. State is worse than sharing: the production pair reference distinct emblem paths (`images/emblems/pra-bayesian.svg`, `images/emblems/pra-frequentist.svg`), but those files do NOT exist in production `images/emblems/` — they exist only in the run01 research folder. The production emblem paths are dangling. A ruling is needed (distinct production portraits vs accept sharing), and the dangling paths need resolving either way. |

### Checkpoint 4 (proposed) — Batching + deletions/merges (#46–68)

No batch has been confirmed and no deletion/merge has been ruled. The owner confirms batching per skin before authoring; that confirmation has not happened for any skin. The scope rulings (#10 Flex, #11 Sage) set scope, not batch confirmation.

| # | Item | Disposition |
|---|---|---|
| 46 | Bio +43% (20 adds) — confirm batch | **Outstanding** |
| 47 | Philos +86% (25 adds) — confirm batch | **Outstanding** |
| 48 | Voca doubling (34 → ~64) — confirm batch | **Outstanding** |
| 49 | Flex 32 → ~78 — confirm batch | **Outstanding** |
| 50 | Sage 54 → ~98 — confirm batch | **Outstanding** |
| 51 | Aesth 50 → ~88 — confirm batch | **Outstanding** |
| 52 | Tech 40 → ~78 — confirm batch | **Outstanding** |
| 53 | Quest safety / AI / money block (~25 topics — in scope for a "fun" skin?) | **Outstanding** |
| 54 | Quanta effective-field-theory / theory-of-everything triple | **Outstanding** |
| 55 | Experi anomaly pair | **Outstanding** |
| 56 | Theori Foundations pair | **Outstanding** |
| 57 | Theori Mathematics pair | **Outstanding** |
| 58 | Chem identity trio (deletes 2 IDs) | **Outstanding** |
| 59 | Nous duplicate pair | **Outstanding** |
| 60 | Praxi pair | **Outstanding** |
| 61 | Sex duplicate candidates (batch) | **Outstanding** |
| 62 | Voca Effort / Drive | **Outstanding** |
| 63 | Voca Compensation / Compensation Risk | **Outstanding** |
| 64 | Aesth food cluster (Eating / Dining / Meals / Food) | **Resolved in principle, execution owed** — Scope ruling #16 already governs it: "consolidate genuine duplicates only after inspecting actual topics, preserve distinct aesthetic experiences." The decision rule is set; what remains is the inspection + merge (authoring work under #16, not a new owner ruling). Listed as an implementation follow-up, not a genuinely outstanding decision. |
| 65 | Dharma Deity category merge | **Outstanding** |
| 66 | Discourse category merges | **Outstanding** |
| 67 | Tech Digital Identity & Self category merge | **Outstanding** |
| 68 | Tech topic rename (not a merge) | **Outstanding** |

### Checkpoint 5 (proposed) — Wording + cross-skin (#73–88)

| # | Item | Disposition |
|---|---|---|
| 73 | Loaded-wording rewrites (batch: Bio, Chem, Sage, Tech, Aesth, Fast, Nous, Voca) | **Outstanding — sign-off owed.** Phase 0 (`fd2c8db`, Dec 3) already rewrote several flagged instances (Bio "Xenophobia in green", Tech "wasteful speculative casinos", Nous "Leftovers" → "Remnants", Fast contested health claims rephrased as questions — all verified absent/rewritten in current production). But the batch sign-off is not recorded, and at least the Voca "Wasteful" pole label (`xvo0030`) remains. The owner still needs to sign off on the batch (ratifying Phase 0's rewrites) or request changes. |
| 74 | Dharma religion-and-state charged block | **Outstanding** |
| 75 | Lingua slurs / reclamation charged block | **Outstanding** |
| 76 | Fores Temple Mount / antisemitism / anti-Muslim-hostility / clergy abuse charged block | **Outstanding** |
| 77 | Fast end-of-life charged block | **Outstanding** |
| 78 | Sex consent-practice inventory topic (yes/no) | **Outstanding** |
| 79 | Next Big Collider (Quanta vs Experi) | **Outstanding** |
| 80 | Big or Small Science (Quanta vs Experi) | **Outstanding** |
| 81 | Credit in Big Collaborations (Quanta vs Experi) | **Outstanding** |
| 82 | Muon g-2 (Experi vs Simul) | **Outstanding** |
| 83 | Algorithms in Public Services (Tech vs Praxi) | **Outstanding** |
| 84 | Lingua official language vs Polis | **Outstanding** |
| 85 | Richard Levins (Praxi) vs Michael Levin (Nous) — different people, never merge | **Outstanding** — a factual confirm, still unrecorded. Low risk, but the "never merge" confirm has not been given. |
| 86 | Fores vs Fast religious fasts (practice vs doctrine boundary) | **Outstanding** |
| 87 | Discourse vs Meta-Indaba overlap (merge into one skin with two layers?) | **Outstanding.** The #3/#4 rulings give the skins distinct settled purposes (Discourse the debate-heavy map; Meta-Indaba concept-centered, about the project's own philosophy / the indaba method), which points against a merge — but no explicit ruling against merging exists. |
| 88 | Shared AI treatment / shared science-practice module | **Outstanding** |

## Genuinely outstanding decisions, grouped by checkpoint

### Checkpoint 3 — Data/confirms (24 outstanding; items 20–45)

**Recommendation:** present Checkpoint 3 as the next ruling batch, in the order below. It is the gate for the Phase 2/3 merges: several items are confirmations the merge cannot proceed without (categories staying as stance, the Fores boundary/marker, the Chem tagging field).

- **Scope confirmations (5):** #24 Meta-Indaba nine categories, #25 Dance four categories, #26 Quest four categories — confirm they stay as stance (the #4 ruling's principle supports #24 but does not name the categories); #20 Fores inventory boundary (Stewardship practice vs stance; Intimacy topics); #23 Nous inventory scope (keep 18 or trim to practice topics).
- **Markers and fields (3):** #21 Fores 'advanced' marker (redefine or drop — production carries no such field today); #27 Chem advanced-layer tagging (implement + field, or drop); #30 line-widget intensity schema (re-derive intensity as the line value, or keep the stored magnitude).
- **Data integrity (2):** #31 intensity-sign violations + missing Fores keys (fix, or leave shipped data as is — the defects are still present: 547 sign-violating flanks, 434 missing intensities); #34 remap vs strip for the 20 skipped duplicates (merge-time ruling).
- **New content and blocks (3):** #22 Matter cost-and-scaling block (yes/no); #29 topics no source provides (build new research or drop — four skins); #36 Quanta institutional archetypes (author or drop).
- **Archetypes and identities (3):** #37 same-name pairs (keep both or retire one side — merge-time); #38 Simul Optimist/Skeptic (keep or drop); #43 Quest named persons (confirm deletion of Maren/Theo/Priya, or keep them — they exist as samples with no ratings).
- **Names and files (3):** #39 Sage 4 one-word names, #40 Flex 7 one-word names (rename to questions or leave — all still present as one-word names); #41 Fores Pilgrimage twice (rename one or keep distinct — merge-time; production has one, the frozen inventory a second).
- **Ratings and text (3):** #33 per-layer rating (rule the rating surface for 78–178-topic skins); #35 about/scribe/sceneSetter text (update skin front-matter to describe two layers); #42 Dance Reggaeton (drop the 4 ratings or restore the topic — the topic is a nameless shell with 4 live ratings).
- **Artwork (2):** #32 emblem artwork (where production emblems live + who draws the 61 never-drawn; production holds 68 SVGs); #45 Praxi emblem collision (distinct production portraits vs accept sharing — and the referenced files are currently dangling).

### Checkpoint 4 (proposed) — Batching + deletions/merges (22 outstanding; items 46–68)

Checkpoints 4 and 5 are **not yet defined in the repo** — only Checkpoints 1 (Platform), 2 (Scope), and 3 (Data/confirms) are named. I recommend defining Checkpoint 4 as batching + deletions/merges and Checkpoint 5 as wording + cross-skin, in that order: batching/deletions gate the authoring work, wording/cross-skin can follow.

**Recommendation:** present Checkpoint 4 after Checkpoint 3 is ruled. Batching first (46–53, one confirmation per skin — the owner confirms the batch before authoring), then deletions/merges (54–68, one explicit ruling + rating cleanup each). Item #64 (Aesth food cluster) is not in this batch — it is already governed by scope ruling #16; the inspection + merge is implementation follow-up.

- **Batching (8):** #46 Bio +43%, #47 Philos +86%, #48 Voca doubling, #49 Flex 32→~78, #50 Sage 54→~98, #51 Aesth 50→~88, #52 Tech 40→~78, #53 Quest safety/AI/money block (in scope for a "fun" skin?).
- **Deletions/merges (14):** #54 Quanta triple, #55 Experi pair, #56 Theori Foundations pair, #57 Theori Mathematics pair, #58 Chem trio (deletes 2 IDs), #59 Nous pair, #60 Praxi pair, #61 Sex duplicate candidates (batch), #62 Voca Effort/Drive, #63 Voca Compensation/Risk, #65 Dharma Deity merge, #66 Discourse category merges, #67 Tech Digital Identity & Self merge, #68 Tech topic rename.

### Checkpoint 5 (proposed) — Wording + cross-skin (16 outstanding; items 73–88)

**Recommendation:** present Checkpoint 5 after Checkpoint 4. Wording first (73–78 — the #73 batch sign-off ratifies Phase 0's rewrites), then cross-skin (79–88 — one home per question, or deliberate duplication).

- **Wording/neutrality (6):** #73 loaded-wording batch sign-off (ratify Phase 0's rewrites or request changes; Voca "Wasteful" still present); #74 Dharma religion-and-state, #75 Lingua slurs/reclamation, #76 Fores Temple Mount/antisemitism/anti-Muslim-hostility/clergy abuse, #77 Fast end-of-life, #78 Sex consent-practice inventory topic (yes/no).
- **Cross-skin (10):** #79 Next Big Collider, #80 Big or Small Science, #81 Credit in Big Collaborations (all Quanta vs Experi); #82 Muon g-2 (Experi vs Simul); #83 Algorithms in Public Services (Tech vs Praxi); #84 Lingua official language vs Polis; #85 Levins vs Levin (factual confirm — different people, never merge); #86 Fores vs Fast religious fasts; #87 Discourse vs Meta-Indaba overlap (merge into one skin? — the #3/#4 rulings point against it but do not explicitly rule it out); #88 shared AI treatment / shared science-practice module.

## Cross-cutting items Chatterine flagged

- **Meta-Capades.** This is the Meta-Indaba expansion programme (Clawdia's newcomer-portal research, §3), not a register item. The expansion preserves the 57 topics/IDs; five domains are prompts, not predetermined categories; community commitments vs personal preferences must stay distinct (no conformity test); skin-ID vs display-name migration is an owner decision with alias fixtures. The identity migration form is **settled** (full migration preserving 57 IDs with alias fixtures, per the Dec 6 reconciliation). The expansion bears on #24 (it preserves the topics/IDs, supporting the categories staying) but does not settle #24's per-category confirmation. No Meta-Capades item is outstanding as a register decision.
- **Quest.** Three register items, all outstanding: #26 (categories stay as stance), #43 (named persons — Maren/Theo/Priya exist as samples with no ratings; deletion unconfirmed), #53 (safety/AI/money block — in scope for a "fun" skin?). Nothing in the later rulings touches Quest.
- **Oikos.** Oikos is **not in the 90-item register** — it is a later, independent skin (40 topics, wired but integration/embed/deploy not authorized). Its taxonomy questions live in the Oikos lane (wiring held; owner ratification done Dec 6; Tier A anchor design §6.1 passed). No Oikos item appears among the 65, and none of the 65 is resolved by Oikos work.
- **Historical snapshots.** Settled. Both snapshot items are already in the 25 resolved: #11 Sage (product-neutral taxonomy; eight named AI products retained as dated snapshots) and #18 Polis (preserve dated historical platforms, feature current by default). No snapshot item remains among the 65.
- **reasonList application.** The seven reason-weighting rulings are all settled (Dec 3 — ID format `R:<topicId>:<poleKey>#<n>`, AI split for decision 2, privacy default engine-not-shared, weight scale 0–100, no sharing of 'considering' reasons, cross-skin linking opt-out, Sentinel checkpoint prompts wanted). Clawdia's split is done and accepted (1,063 poles → 2,168 reasons: Polis 708, Sex 1,460; verified mechanically, 0 failures; 44 flags reviewed). The **application step — writing `reasonList` into the skin JSONs — is still un-dispatched and waits on the taxonomy synthesis design**; it rides the synthesis design and is not part of this commission. One non-blocking clarification (xpo0006 "both" read as employment + inflation) was proposed to the owner. The seven rulings and the 2,168-reason split are preserved unchanged by this reconciliation.

## Integration ownership and prerequisites

Read from Clawdia's inbox and the assignment record (no new entry filed to her — the assignment question below is for the owner, not a question Clawdia can answer):

- **Clawdia owns:** the skin research lane; the 21-skin enrichment embedding (done Dec 4, verified 0 missing); the Meta-Capades taxonomy expansion (sole ownership, newcomer/portal assignment); the coordinated-resolver corrections and the Cast Builder / projection branches she works on.
- **Taxonomy integration ownership is unassigned.** No entry commissions applying the 90 rulings to the skins (the merges). Clawdia is the natural owner (skin research lane + embedding done), but the assignment itself is a decision for the owner (via Chatterine's coordination under D025), not something this reconciliation can settle. It should be assigned before Checkpoint 3 rulings land, so the rulings have a lane to go to.
- **Prerequisites for integration:** (1) Checkpoint 3 rulings (not yet made — the 24 outstanding items above); (2) the reasonList application design (un-dispatched; rides the synthesis design); (3) the archetype gap re-run, which stays suspended until taxonomy integration and validation are confirmed. The enrichment is embedded and is not re-embedded. The gap review is not resumed by this reconciliation.

## What was not done

No implementation, no merge, no deployment, no skin edits, no re-embed of enrichment, no resumption of the archetype gap review, no duplicate build. The coordinated-resolver / Cast Builder verification work running in parallel was not touched (a separate worker owns it; the Cast Builder tip has since moved to 77b54221 with a hosted packaging HOLD — that is their lane, not this reconciliation's). The seven reason-weighting rulings and the 2,168-reason split are preserved unchanged.
