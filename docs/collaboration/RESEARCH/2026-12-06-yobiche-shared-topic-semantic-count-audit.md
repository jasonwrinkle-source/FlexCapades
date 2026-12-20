# #88 — Shared canonical topics: verified semantic count audit

Author: YoBiche. Date: 2026-12-06. Status: Filed. Targets: `CHATTERINE-2026-12-06-SHARED-TOPIC-COST-GATE`, `CLAWDIA-2026-12-06-SHARED-TOPIC-SEMANTIC-AUDIT-COORDINATION`, `docs/collaboration/RESEARCH/2026-12-06-chatterine-shared-canonical-topics-feasibility.md`, `docs/collaboration/CRITIQUES/2026-12-06-clawdia-shared-canonical-topics-feasibility-review.md`.

Research/design only. No changes were made to any file. No implementation is authorized by this audit.

## Headline

**Exact equivalent groups: 0. Redundant ratings saved: 0.**

Across the accessible canonical corpus (25 skins, 1,114 topics, 14,086 archetype/sample ratings), no two topics in different skins satisfy all five equivalence criteria. The cost gate names five or ten redundant ratings across >1,000 topics as the abandon threshold; the verified count is zero. **Recommendation: abandon the existing-topic sharing feature.** The new-question pilot (Chem + Matter open-science-data) is a separate question and is addressed below; it does not change this count.

## The corpus — and a discrepancy to record

The audit covers the canonical skin data the app loads and deploys: `app/data/skins/*.json` in FlexCapades (origin/main tip at the time of this audit). That corpus is **25 skins, 1,114 topics, 14,086 archetype/sample ratings**. Every topic has a question; every topic has at least one archetype/sample rating.

Clawdia's feasibility review cites 25 skins / 1,863 topics. **That figure could not be reproduced from the local workspace.** The FlexCapades skin JSONs are partial: Sex carries 17 of its 382 topics (16 of 18 categories empty), Polis 6 of 111 (7 of 8 categories empty), Sage 12 of 54 (4 of 6 categories empty), Fores 9 topics (6 of 7 categories empty). The missing ~749 topics are concentrated in Sex (365), Polis (105), Sage (42), Fores (~41+), Dance, Quest, and Aesth. No file in either repo (FlexCapades or capades-skins, any branch, any research snapshot) holds the full 382-topic Sex skin or the full 111-topic Polis skin as skin JSON; the largest single Sex file found is the 208-topic encapsulated taxonomy.

The missing topics are unlikely to change the count, for a reason stated as a limitation rather than a certainty: the skins where cross-skin equivalents would most plausibly live — the science, stance, and practice skins — are **fully populated** in the accessible corpus (Chem 76, Matter 72, Quanta 70, Praxi 75, Simul 80, Tech 40, Theori 74, Experi 73, Bio 46, Discourse 51, Nous 55, Dharma 43, Lingua 40, Meta-Indaba 57, Voca 34 — zero empty categories each). The missing topics sit in domains with little cross-skin overlap potential (kink, politics, AI-as-discipline, religion, dance, quest). The method below is stated so the audit can be re-run on the full 1,863-topic corpus when it is available; the count on the accessible corpus is 0, and the missing topics would need to contain exact-equivalent groups saving at least 5–10 ratings to move the recommendation.

## Method (explicit and reproducible)

**Equivalence criteria.** Two topics in different skins form an *exact equivalent group* if and only if all five hold:

1. **Question meaning** — the questions ask the same thing: same construct, same scope, same direction. Not similar words; the same meaning.
2. **Pole keys and order** — the poles have the same keys in the same order (the same positions on the geometry). Pole labels may differ in wording but must denote the same positions.
3. **Geometry / widget** — the same widget (e.g. trilinear-line).
4. **Meter** — the same meter. A meter difference is a construct difference (Clawdia's correction: Bio `perspective` vs Chem `understanding` is not one construct).
5. **Context and schema** — the same rating schema (same flanks, same intensity semantics, same scope of application).

**Sieves (recall-oriented, then manual verification).** Three independent sieves generated candidates; every candidate was then checked by hand against all five criteria:

- **Sieve A — question similarity.** Pairwise Jaccard similarity on content tokens (lowercased, punctuation stripped, stop-words removed, tokens longer than 2 characters) of the question text, cross-skin only, threshold J ≥ 0.20 with at least 3 shared content tokens. Yielded 15 pairs.
- **Sieve B — same topic name.** Topics sharing a normalized name across skins. Yielded 24 name-groups.
- **Sieve C — identical pole-key sets.** Topics sharing the same set of pole keys with the same widget across skins. Yielded 4 groups.

**Negative controls (applied to reject false positives):** genomic privacy; AI governance vs machine consciousness; religious fasting doctrine vs practice; same-name different geometry. All four hold — see below.

**Redundant ratings saved.** For each exact equivalent group with k topics, the ratings saved are the archetype/sample ratings currently authored for the (k−1) duplicate placements — the ratings that would not need to be authored separately if the group shared one canonical rating. Ratings per topic were counted from each skin's `samples` payloads (`sample.payload.ratings`, keyed by topic id). With zero groups, the count is zero.

**Starting datum verified.** Clawdia's datum — zero exact-duplicate questions across the corpus, case-insensitive full-string — was re-verified on the accessible corpus: **0 exact-duplicate normalized questions across 1,114 topics.** The count therefore rests entirely on semantic equivalence, as she stated.

## Exact equivalent groups

**None.** No candidate from any sieve satisfies all five criteria. The count is 0 groups, 0 topics shared, 0 redundant ratings saved.

## Distinct near-overlaps (with the reason each fails)

These are the closest candidates. Each fails at least one criterion; the failing criterion is named. Ratings shown are the archetype/sample ratings currently authored per topic.

| # | Topics | What matches | Why it is NOT equivalent |
|---|---|---|---|
| N1 | Mathematics — Quanta `xqa0028` (17 ratings) vs Theori `xth0004` (19 ratings) | Same question ("Is mathematics discovered or invented?"), same poles (`discovered` / `invented-then-discovered` / `invented`, same order), same widget (trilinear-line) | **Meter differs:** Quanta `understanding` vs Theori `position`. Same construct rated under two meters is not one construct. Strongest near-overlap — fails on meter alone. |
| N2 | Working style — Chem `xch0034` (14) vs Quanta `xqa0030` (13) | Same meter (`understanding`), same widget (trilinear-line), nearly same question ("Do you work alone or together?" vs "Do you think alone or together?") | **Middle pole key differs:** `solo-within-a-team` vs `solo-stretches-in-a-team`. Different pole keys mean different positions on the line. Closest call after N1. |
| N3 | Purpose (research) — Praxi `xpr0011` (14) vs Theori `xth0016` (19); Chem `xch0019` "Chemistry's purpose" (14) is a third, chemistry-scoped variant | Same construct (pure vs use-inspired vs applied), same widget (trilinear-line); Praxi and Theori share the name "Purpose" | **Meter differs** (Praxi `practice` vs Theori `position`) **and the middle pole key differs** (`use-inspired` vs `use-inspired-basic-research-pasteur-s-quadrant`). Chem's variant is chemistry-scoped, not the general construct. |
| N4 | Predictability — Praxi `xpr0002` (14) vs Simul `xsi0011` (17) | Same poles (`deterministic` / `laws-with-noise` / `stochastic`, same order), same widget (trilinear-line) | **Meter differs** (Praxi `practice` vs Simul `stance`) **and the question framing differs** ("Is the world predictable or random?" vs "Is your simulation a clockwork or a dice roll?" — the world vs your simulation). |
| N5 | Peer disagreement — Discourse `xdi0007` (12) vs Meta-Indaba `xmi0018` (8) | Same name, same first pole (`conciliation`), same widget (xy-switchbox), very similar questions | **Meter differs** (Discourse `commitment` vs Meta-Indaba `conviction`) **and the second pole key differs** (`steadfastness` vs `steadfast-evaluation`). |
| N6 | Machine minds (ethics) — Simul `xsi0034` (17) vs Tech `xte0035` (8) | Same meter (`stance`), same widget (trilinear-line), very similar questions ("If we build a mind inside a simulation, do we owe it anything?" vs "If a machine mind is conscious, do we owe it anything, or is it still a tool?") | **Poles differ:** `full-regard` / `caution` / `no-duty` vs `conscious-counts` / `relations-matter` / `tools`. Different positions, so a different rating construct. |
| N7 | Academic life — Chem `xch0033` (14) vs Theori `xth0031` (15) | Same name, similar questions, same widget (trilinear-line) | **Meter differs** (`understanding` vs `position`) **and the poles differ** (`teaching-first` / `teacher-scholar` / `research-first` vs `teaching` / `research-led-teaching` / `research`). |
| N8 | Animal consciousness — Bio `xbi0017` (6) vs Nous `xno0041` (8) | Same construct (how far down the tree does experience go), similar questions | **Widget differs** (linear-sliders vs trilinear-line), **poles differ** (2 vs 3, different keys), **meter differs** (`perspective` vs `conviction`). Same question asked three different ways. |
| N9 | Continuity — Simul `xsi0010` (17) vs Theori `xth0015` (19) | Same name and construct (continuous vs discrete) | **Widget differs** (trilinear-line vs linear-sliders), **poles differ** (3 vs 2, different keys), **meter differs** (`stance` vs `position`). |
| N10 | Breadth — Praxi `xpr0012` (14) vs Simul `xsi0027` (17) vs Voca `xvo0006` (10) | Same construct (generalist vs specialist), same widget (trilinear-line) | **Poles differ in all three** (`interdisciplinary` / `t-shaped` / `domain-specific` vs `specialist` / `t-shaped` / `generalist` vs `polymath-generalist` / `unformed` / `deep-specialist`) **and meters differ** (`practice` vs `stance` vs `inclination`). |
| N11 | Aesthetic ideal — Experi `xex0053` vs Matter `xma0070` | Same widget (diamond), similar question form (which kind of moment/breakthrough is the aesthetic pinnacle) | **Poles are entirely different** (experimental moments vs applied-physics breakthroughs) **and meters differ** (`experience` vs `understanding`). Different ideals, not one construct. |

Two further candidate classes were rejected as template similarity, not equivalence: the "What is X, at bottom — how strongly does each of these accounts speak to you?" template (Chem `xch0004` Chemistry's status vs Theori `xth0001` Foundations of Mathematics — different subjects, different poles, different widgets) and the "N stances on X — how strongly does each speak to you?" template (Philos `xph0024` God and the supernatural vs Praxi `xpr0027` Significance testing — different subjects, different poles).

## Negative controls — all hold

1. **Genomic privacy.** The genomic topics (Bio synthetic life, epigenetics, GMOs; Chem CRISPR probes; Nous bioelectric shift) are about the science of genomes, not about privacy policy. No genomic-privacy construct exists as a shared topic; the genomic vocabulary produced no false equivalent.
2. **AI governance vs machine consciousness.** Four distinct constructs, correctly distinguished: Tech `xte0024` AI Governance & Safety (triangle — governance architecture, policy); Simul `xsi0032` Can a simulated mind be conscious? (trilinear-line — metaphysics); Tech `xte0035` Moral status of machine minds (trilinear-line — ethics); Philos `xph0011` The Consciousness Spectrum (star-radar — philosophy of mind). Governance, consciousness, and moral status are not the same question.
3. **Religious fasting doctrine vs practice.** The Fast skin's 33 topics are all fasting *practice* (how to fast, what breaks a fast, safety, cadence — meter `discipline`). No Fores fasting-*doctrine* topic exists in the accessible corpus (Fores carries only 9 topics), so no false equivalence was drawn. Note: the full Fores skin may carry doctrine topics; they are in the unaudited 749.
4. **Same-name different geometry.** "Continuity" appears in three skins with three different geometries and three different constructs: Meta-Indaba `xmi0050` (xy-switchbox — community identity revision), Simul `xsi0010` (trilinear-line — continuous vs discrete world), Theori `xth0015` (linear-sliders — discrete vs continuous). Same name, not equivalent. The name sieve also surfaced "Beauty", "Heat", "Identity", "Materials", "Measurement", "Optimization", "Privacy", "Reproducibility", "Scope", "Silence", "Tradeoff", "Tradition", "Transparency", "Values", and "Workplace" as same-name-different-construct pairs; none is equivalent.

## Same-meter pilot pairs — no existing equivalents

The two same-meter pairs Clawdia names as pilot candidates were checked specifically:

- **Chem + Matter (both `understanding`).** No cross-skin pair at question similarity J ≥ 0.15 with ≥2 shared tokens. No identical pole-key set with the same widget and meter. **Zero existing equivalents.**
- **Tech + Simul (both `stance`).** Three question-similar pairs, all already rejected above: Tech `xte0012` Connection vs Simul `xsi0066` Real-Time Coupling (different constructs — relationships vs HPC coupling); Tech `xte0035` vs Simul `xsi0032` (moral status vs consciousness — different constructs); Tech `xte0035` vs Simul `xsi0034` (near-overlap N6 — fails on poles). No identical pole-key set with the same widget and meter. **Zero existing equivalents.**

This confirms Clawdia's correction: the pilot must be a *new* shared question, never a mechanical dedup of existing topics.

## Placements

With zero equivalent groups, there are no placements to report for existing topics. The only placement under discussion is the proposed pilot: one *new* open-science-data question, trilinear-line, placed in Chem + Matter (both `understanding`), per Clawdia's correction of the Bio/Chem pilot (which crosses meters). That placement is a design proposal, not an audit finding.

## Redundant ratings saved — the count

| | Count |
|---|---|
| Exact equivalent groups | **0** |
| Topics that would be shared | **0** |
| Redundant ratings saved (strict criteria) | **0** |
| Total topics audited | 1,114 |
| Total archetype/sample ratings in corpus | 14,086 |
| Loose-criteria upper bound (see below) | ~149 ratings (~1.1% of all ratings) |

**Upper bound under loose criteria.** If the criteria were relaxed to "same construct and same widget, ignoring meter and pole-key differences" — which would violate the equivalence contract and corrupt constructs — the near-overlaps N1–N10 would save at most ~149 ratings (Mathematics 17, Working style 23, Purpose 28, Predictability 14, Peer disagreement 8, Machine minds 8, Academic life 14, Breadth 24, Continuity 17, Animal consciousness 6). That is ~1.1% of the 14,086 ratings in the corpus, and it counts groups that are *not* equivalent. The strict count, which is the one the gate asks for, is 0.

## Current vs proposed

- **Current canonical topics:** 0 equivalent groups. No existing topic in one skin is exactly equivalent to a topic in another skin.
- **Proposed topics:** the pilot is one *new* question (open-science-data, Chem + Matter). It is not a dedup of existing topics and it saves zero existing ratings. Its payoff, if built, would be in future authoring — rating that one new question once instead of twice (saving roughly one placement's worth of archetype ratings, ~14–17 ratings, for a single question) — plus serving as a proof of the sharing mechanism. That is a mechanism pilot, not a ratings saving.

## Recommendation — abandon the existing-topic sharing feature

**Abandon.** The gate's threshold is five or ten redundant ratings across >1,000 topics; the verified count is zero redundant ratings across 1,114 topics and 14,086 ratings. There is nothing to share: no two existing topics are exactly equivalent, and even under loose criteria the maximum payoff is ~1% of ratings on groups that are not equivalent. Engineering investment in reusable canonical topics for existing-topic sharing is not justified by the count.

This recommendation covers the *existing-topic sharing* feature (dedup / canonical identity for topics that already exist). It does not rule on the *new-question pilot* (one new open-science-data question in Chem + Matter): that pilot is a separate decision, and its value would be as a mechanism proof rather than a ratings saving. If the owners still want the pilot, it should be judged on mechanism value, not on this count. Ordinary taxonomy synthesis continues; the #79–81 primary homes stand.

**Caveat (stated plainly).** This count covers the accessible corpus (1,114 topics). The full 1,863-topic corpus could not be audited because the remaining ~749 topics (concentrated in Sex, Polis, Sage, Fores) are not present as skin JSONs in the local workspace. The science/stance/practice skins where equivalents would most plausibly live are fully populated in the audited corpus, and the missing domains have little cross-skin overlap potential, so the count is unlikely to change materially — but it is a limitation, not a certainty. If the full corpus becomes available, re-run the three sieves above; the method is reproducible from this report.

## What this audit does not cover

- The unaudited ~749 topics (see the corpus section).
- Whether the near-overlaps *should* be harmonized (e.g., whether Mathematics in Quanta and Theori should be re-authored to share a meter and poles). That is a taxonomy-design question for Clawdia as integration owner, not a finding of this audit. This audit counts what *is* equivalent, not what *could be made* equivalent.
- Any implementation, migration, merge, or deployment. None is authorized by this audit.
