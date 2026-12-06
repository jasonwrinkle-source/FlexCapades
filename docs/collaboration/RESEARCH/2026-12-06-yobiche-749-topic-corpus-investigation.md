# #88 — The 749-topic corpus discrepancy: investigation

Author: YoBiche. Date: 2026-12-06. Status: Filed. Targets: `CHATTERINE-2026-12-06-SHARED-TOPIC-COST-GATE`, `CLAWDIA-2026-12-06-SHARED-TOPIC-SEMANTIC-AUDIT-COORDINATION`, `docs/collaboration/RESEARCH/2026-12-06-yobiche-shared-topic-semantic-count-audit.md`.

Research only. No skin JSON, app code, or audit report was modified. The abandon ruling on #88 (Jason, 2026-12-06) stands regardless of this investigation's outcome; the consequence assessment in §7 is advisory only.

## Headline — verdict: METHOD ARTIFACT, not a real gap

**The 749 topics are present in the workspace.** They were never missing. The audit worker's extractor counted only topics stored directly under each category (`category['topics']`) and never descended into subcategories (`category['subcategories'][*]['topics']`) or parent topics (`category['parentTopics']`). That one-level-deep read yields exactly the audit's corpus — 1,114 topics — and exactly its per-skin numbers (Sex 17, Polis 6, Sage 12, Fores 9). The full corpus, read the way the app itself reads it, is **1,863 topics and 33,135 archetype/sample ratings** — exactly Clawdia's figure, reproduced to the topic.

The three sieves were re-run on the corrected 1,863-topic corpus. **The corrected count is still 0 exact equivalent groups, 0 redundant ratings saved.** The abandon recommendation is confirmed on the corrected corpus (advisory — the ruling already stands).

## 1. The schema: where topics live

A skin JSON carries topics in three locations, not one:

| Location | Shape | Skins that use it |
|---|---|---|
| Direct topics | `category['topics']` | All 25 (the only location in 18 skins) |
| Subcategory topics | `category['subcategories'][*]['topics']` | Sex, Polis, Sage, Fores, Dance, Quest, Aesth |
| Parent topics | `category['parentTopics']` | Sex (12), Dance (1) |

No skin uses `subcategory['parentTopics']` (zero occurrences across all 25 files). Topic IDs are unique within each skin; the per-skin entry sums equal the unique-ID counts exactly (no duplicates, no double-counting).

This is not an inferred schema. It is the app's own enumeration rule, used identically in every reader:

- `app/js/modules/02a-taxonomy-models.js` (`deriveTopicRecords`, the canonical Sex taxonomy loader): for a category with subcategories, the topic list is `(cat.parentTopics || []).concat(cat.subcategories.flatMap(sub => sub.topics || []))`; for a flat category, `(cat.topics || [])`.
- `app/js/modules/02g-definitions-ratings.js` (`sxSyncTopicGlyphs`, the flat topic list for the active skin): `cat.topics` + `cat.parentTopics` + `sub.topics` + `sub.parentTopics`, in that order.
- The same four-location walk appears in `02c-layout-solver.js` (branch/leaf counts), `02i-taxonomy-catalog.js` (role-label registration), and `02m-fit-targets.js` (generation targets).

A reader that stops at `category['topics']` sees a flat skin correctly and a branched skin almost entirely empty. That is exactly what happened.

## 2. Reproducing the counting error

The audit's corpus is `app/data/skins/*.json` at commit `1831aad6`. Counting **only** `category['topics']` on those exact files reproduces the audit's numbers to the topic, per skin and in total:

| Skin | Direct only (= audit count) | Subcategory | Parent | TRUE total | Missed by audit |
|---|---|---|---|---|---|
| Aesth | 33 | 17 | 0 | 50 | 17 |
| Bio | 46 | 0 | 0 | 46 | 0 |
| Chem | 76 | 0 | 0 | 76 | 0 |
| Dance | 23 | 62 | 1 | 86 | 63 |
| Dharma | 43 | 0 | 0 | 43 | 0 |
| Discourse | 51 | 0 | 0 | 51 | 0 |
| Experi | 73 | 0 | 0 | 73 | 0 |
| Fast | 33 | 0 | 0 | 33 | 0 |
| Flex | 32 | 0 | 0 | 32 | 0 |
| Fores | 9 | 109 | 0 | 118 | 109 |
| Lingua | 40 | 0 | 0 | 40 | 0 |
| Matter | 72 | 0 | 0 | 72 | 0 |
| Meta-Indaba | 57 | 0 | 0 | 57 | 0 |
| Nous | 55 | 0 | 0 | 55 | 0 |
| Philos | 29 | 0 | 0 | 29 | 0 |
| Polis | 6 | 105 | 0 | 111 | 105 |
| Praxi | 75 | 0 | 0 | 75 | 0 |
| Quanta | 70 | 0 | 0 | 70 | 0 |
| Quest | 34 | 48 | 0 | 82 | 48 |
| Sage | 12 | 42 | 0 | 54 | 42 |
| Sex | 17 | 353 | 12 | 382 | 365 |
| Simul | 80 | 0 | 0 | 80 | 0 |
| Tech | 40 | 0 | 0 | 40 | 0 |
| Theori | 74 | 0 | 0 | 74 | 0 |
| Voca | 34 | 0 | 0 | 34 | 0 |
| **TOTAL** | **1,114** | **736** | **13** | **1,863** | **749** |

Direct-only total: **1,114** — the audit's corpus, exactly. Missed: 736 subcategory topics + 13 parent topics = **749** — the audit's "~749", exactly. The audit's per-skin claims reproduce too: Sex 17 with 16 of 18 categories holding zero direct topics (only Positions, 9, and Primal & pursuit, 8, store topics directly); Polis 6 with 7 of 8 categories empty of direct topics; Sage 12 with 4 of 6 empty; Fores 9 with 6 of 7 empty. The categories were never empty — their topics sit one level down, in subcategories.

Two audit statements are therefore corrected by this finding:

- "That figure [1,863] could not be reproduced from the local workspace." It can: direct (1,114) + subcategory (736) + parent (13) = **1,863**, exactly Clawdia's figure.
- "No file in either repo holds the full 382-topic Sex skin or the full 111-topic Polis skin as skin JSON." The files hold them: Sex is 382 topics (17 + 353 + 12) and Polis is 111 (6 + 105 + 0), counted from the skin JSONs themselves. All 25 capades-skins files are byte-identical to the FlexCapades files.

The audit's "Fores ~41+" missing estimate was a guess; the exact number is 109. The audit's missing breakdown (Sex 365, Polis 105, Sage 42) was exact for those three skins.

## 3. The workspace is not stale vs live

The skin JSONs the audit read are the ones the live site serves, byte for byte:

- Live `https://capades.io/hosted/data/skins/sexcapades.json` MD5 `e1234cec4543aff9f62a53ad2c4a902e` — identical to the workspace file. Counted from the live file itself: 17 direct + 353 subcategory + 12 parent = **382**.
- Live Polis, Sage, and Fores skins are likewise byte-identical to the workspace files (MD5-verified).
- The live data bundle (`hosted/app-assets/data-bootstrap.js`, 3,656,321 bytes) is byte-identical to the workspace bundle (MD5 `170bfe4472fabf8b8e8005ced478906f`).
- The site-tree hosted skins match the app skins.

The 1,863-topic corpus **is** the live corpus. There is no staleness, no missing file, and no second copy holding the "real" topics. The 749 were in the files the audit worker read; its extractor stopped one level short.

## 4. The corrected corpus

- **Topics: 1,863** (25 skins; per-skin counts in §2).
- **Archetype/sample ratings: 33,135** (counted from `sample.payload.ratings` across all samples in all 25 skins; every rating key is a real topic ID — zero orphan ratings). The audit's 14,086 is exactly the ratings keyed to its 1,114 direct-only topic IDs; it undercounted ratings by 19,049 for the same reason it undercounted topics.
- **Exact-duplicate questions (normalized, case-insensitive full-string): 0** across all 1,863 topics. Clawdia's datum re-verified on the full corpus.

## 5. Sieves re-run on the corrected corpus

Same methods as the audit (Sieve A: Jaccard ≥ 0.20, ≥3 shared content tokens, cross-skin; Sieve B: same normalized name, cross-skin; Sieve C: identical pole-key set + same widget, cross-skin).

- **Sieve A: 23 pairs** (audit: 15). The 8 new pairs all involve the 749 previously-missed topics. None is an exact equivalent (see §6).
- **Sieve B: 29 name-groups** (audit: 24). The 5 new groups all involve the missed topics. None is an exact equivalent (see §6).
- **Sieve C: 4 groups** (audit: 4 — identical). No new pole-key group emerges from the 749. The four are Mathematics (Quanta/Theori), Purpose (Chem/Praxi), Predictability (Praxi/Simul), and Working Style (Praxi/Quanta — same pole-key *set*, different *order*, so it fails criterion 2 on order as well as on meter).

## 6. Manual verification of the new candidates

Every new candidate was checked by hand against all five equivalence criteria. All fail.

**New near-overlaps (documented, failing criterion named):**

| # | Topics | What matches | Why it is NOT equivalent |
|---|---|---|---|
| N12 | Abortion — Fores `xfo0042` (29 ratings) vs Polis `xpo0065` (51 ratings) | Same name, same subject | **Question differs** (moral permission — "Is abortion ever permitted, and if so, in what circumstances?" — vs legal accessibility plus federalism — "Whether and how abortion should be legal and accessible — and whether that decision belongs to the federal government or to the states"); **widget differs** (trilinear-line vs diamond); **poles differ** (3 vs 4, different keys); **meter differs** (`belief` vs `conviction`). Same name, two different constructs: the theological question and the legal question. |
| N13 | Fasting — Fast `xfa0027` (5) vs Fores `xfo0058` (58) | Same subject area (fasting), similar question shape | **Question differs** (practice mode — "Is fasting a solitary discipline or a communal one?" — vs doctrinal prescription — "Are there prescribed communal fasts, or is fasting a voluntary private discipline?"); **widget differs** (xy-switchbox vs trilinear-line); **poles differ** (2 vs 3, different keys); **meter differs** (`discipline` vs `belief`). Doctrine vs practice, correctly distinguished. |

**New same-name pairs (same name, different construct — not near-overlaps, recorded for the record):**

- Historical — Quest `xqu0025` (run/play a historical game setting; meter `fun`) vs Sex `t0142` (direct/act a period sex scene; meter `interest`). Different questions, different meters.
- Superheroes — Quest `xqu0023` (capes, secret identities, saving the city; `fun`) vs Sex `t0145` (hero or villain, power/costume/capture; `interest`). Different questions, different meters.
- Trust — Discourse `xdi0040` (default trust for a new member with no track record; xy-switchbox, `commitment`) vs Sex `t0259` (how much trust a scene asks of you; `interest`). Different questions, widgets, meters.
- Privacy — Flex `xfl0018` (who sees your map; `stake`), Meta-Indaba `xmi0047` (who controls circulation of profiles; `conviction`), Polis `xpo0062` (what the government may collect and watch; `conviction`). Three different questions (map visibility vs profile circulation vs government surveillance), different widgets and poles. Not one construct.

**Template similarity (same shared wording, different subjects — not equivalence):**

- "What is X, at bottom — how strongly does each of these accounts speak to you?" — Fores `xfo0037` The Lord's Supper ↔ Theori `xth0001` Foundations of Mathematics ↔ Chem `xch0004` Chemistry's status. Different subjects (Eucharist vs mathematics vs chemistry), different poles, different widgets (star-radar vs hexad-radar).
- "Six stances on X — how strongly does each speak to you?" — Polis `xpo0009` Macro Political Matrix Hexad ↔ Praxi `xpr0027` Significance testing. Different subjects, different poles.

**Spurious token overlap (generic shared words, unrelated questions):**

- Sex `t0075` Corset Piercing / `t0428` Erotic asphyxiation ↔ Tech `xte0018` Automation — shared tokens are "give / take / back" ("Do you give it or take it" vs "take your job, or give you your life back"). Unrelated constructs.
- Fores `xfo0039` Marriage ↔ Sex `t0286` FMF threesomes — shared "man / one / two". Unrelated questions (what marriage is vs threesome shape).
- Aesth `xae0032` Objectivity of Beauty ↔ Fores `xfo0039` Marriage — shared "one / people / two". Unrelated questions.

## 7. Corrected count and consequence for the abandon decision

| | Audit (1,114 topics) | Corrected (1,863 topics) |
|---|---|---|
| Exact equivalent groups | **0** | **0** |
| Topics that would be shared | **0** | **0** |
| Redundant ratings saved (strict) | **0** | **0** |
| Total topics | 1,114 | 1,863 |
| Total ratings | 14,086 | 33,135 |
| Loose-criteria upper bound | ~149 (~1.1%) | **193** (audit method, N1–N10 + N12 + N13) — **0.58%** of 33,135; 204 (0.62%) if N11 Aesthetic ideal is included |

The loose bound grew by 34 ratings (Abortion 29 + Fasting 5) while the denominator more than doubled, so the loose payoff *fell* in relative terms, from ~1.1% to ~0.6% of the corpus. The strict count is unchanged at zero.

**Consequence (advisory only — the abandon ruling stands):** the corrected corpus does not move the count above the 5–10 threshold. No exact-equivalent group exists among the 749 previously-missed topics, and the two new near-overlaps fail on four of the five criteria each. The abandon recommendation is confirmed on the full corpus, not merely on the accessible one. The audit's caveat is now closed: the full corpus has been audited, and the answer is the same.

## 8. Negative controls on the full corpus — all hold

1. **Genomic privacy.** Still no genomic-privacy construct. The new topics add none (they sit in Sex/Polis/Sage/Fores/Dance/Quest/Aesth; the genomic vocabulary lives in Bio/Chem/Nous, fully audited before).
2. **AI governance vs machine consciousness.** Still four distinct constructs (Tech governance, Simul consciousness, Tech moral status, Philos consciousness spectrum). Unchanged.
3. **Religious fasting doctrine vs practice.** Now **stronger**: the full Fores skin carries exactly one fasting topic, `xfo0058` Fasting — and it is a *doctrine* topic (prescribed vs voluntary), correctly distinguished from all 33 Fast *practice* topics (N13 above). The audit's caveat ("the full Fores skin may carry doctrine topics; they are in the unaudited 749") is resolved: it carries one, and it does not create an equivalent group.
4. **Same-name different geometry.** Still holds (Continuity in three skins, three geometries); the new same-name pairs (Historical, Superheroes, Trust, Privacy, Abortion) extend the pattern — same name, different constructs.

## 9. Same-meter pilot pairs — unchanged

Chem + Matter (both `understanding`) and Tech + Simul (both `stance`) were fully counted in the audit (those skins have no subcategories), so the pilot checks are unchanged: **zero existing equivalents** for both pairs. The pilot remains a new question, never a dedup. (On the full corpus: no Chem↔Matter pair survives Sieve A at all; the Tech↔Simul pairs are the same three the audit already rejected.)

## 10. Two small corrections to the audit's arithmetic (for the record)

- The audit's loose bound lists per-group numbers that sum to **159**, not the ~149 stated (17 + 23 + 28 + 14 + 8 + 8 + 14 + 24 + 17 + 6 = 159). The per-group numbers are correct — Working style is 23, not 13, because the group has three members (Chem 14, Quanta 13, Voca 10; the two smaller sum to 23) — but the stated total used 13. The corrected N1–N10 loose sum is 159.
- The audit excluded N11 Aesthetic ideal (Experi 11, Matter 17; loose saved 11) from its loose sum without saying so. Including it, the audit-corpus loose bound would have been 170, and the corrected-corpus bound 204.

Neither correction affects the strict count (0) or the recommendation.

## 11. What the audit got right

The audit's method, sieves, near-overlap analysis, and negative controls were all sound — only its extractor was one level short. Every finding that did not depend on the undercount reproduces exactly on the corrected corpus: the 15 original Sieve A pairs, the 24 original Sieve B groups, all 4 Sieve C groups, the zero-exact-duplicate datum, the per-topic rating counts for the 1,114 direct topics, and the pilot-pair results. The 749-topic caveat was the only defect, and it is now closed.

## Method (reproducible)

Corpus: `app/data/skins/*.json` at commit `1831aad6` (byte-identical to current origin/main and to the live site — §3). Extraction: per category, `topics` + `parentTopics` + `subcategories[*].topics` (+ `subcategories[*].parentTopics`, zero occurrences) — the app's own rule (§1). Ratings: `sample.payload.ratings` keyed by topic id, summed over all samples. Sieves: same thresholds as the audit (A: Jaccard ≥ 0.20, ≥3 shared content tokens, cross-skin; B: normalized name; C: pole-key set + widget). Every new candidate was checked by hand against all five criteria; the full topic records for the new near-overlaps and same-name pairs are quoted in §6.

## Timing table (America/Chicago, 2026-12-06)

| Step | Time (CST) | Elapsed |
|---|---|---|
| Task received; read AGENTS.md; created clean worktree; read audit report | ~11:47 | — |
| Counted topics per skin at 1831aad6; direct-only total reproduces 1,114 exactly | ~11:48 | ~1 min |
| Found the three-location schema; parentTopics account for the remaining 12 in Sex | ~11:49 | ~2 min |
| Four-location count reconciles to 1,863 = Clawdia's figure exactly | ~11:50 | ~3 min |
| Confirmed the app's enumeration rule in 02a/02g/02c/02i/02m; verified live skins byte-identical to workspace | ~11:51 | ~4 min |
| Re-ran all three sieves on the corrected 1,863-topic corpus; computed true ratings (33,135) | ~11:52 | ~5 min |
| Manually verified all new candidates (N12, N13, same-name pairs, template/spurious pairs); computed corrected loose bound | ~11:53 | ~6 min |
| Wrote report; filed Responses + receipts; verified diff; committed, pushed, verified by read-back; worktree removed | ~11:54 | ~7 min |
| **Total** | | **~7 min** |

Work ran under 15 minutes, so no interim status report was due.
