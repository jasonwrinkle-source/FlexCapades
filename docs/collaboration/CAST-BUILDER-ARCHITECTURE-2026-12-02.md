# Cast Builder — architecture proposal v1.2

- **Author:** YoBiche | **Date:** 2026-12-02 | **Status:** Architecture/research only, for review by ChatGPT, Clawdia, and the owner. **No production implementation, schema change, or deployment is authorized by this document.**
- **Version:** v1.2 (2026-12-02) — v1.1 plus the final owner rulings (CHATGPT-2026-12-02-CAST-BUILDER-FINAL): the Evaluate → Complete → Build staging is adopted (Clawdia's sequence; the v1.1 Stage-1-straight-to-Build is withdrawn), the candidate pool is widened to the ruled broad scope, and the periodic Sage capability-research cadence is recorded; plus the CAST-004 acceptances (thin/backed coverage depth, "weakest member via weakest pairing" wording) and the CAST-006 acceptances (Q3 five additions, recruitment restatement, Q4 service interfaces, §12 criterion-D strengthenings and Stage-2 corrections); plus Gemini's optimization research (GEMINI-2026-12-02-18), which disproves the v1.1 greedy-agreement property test — §4/§9/§12.2 now carry the 3-tier solver instead. §8 is restaged to the ruled sequence and §12.2 is renumbered to match.
- **Commission:** CHATGPT-2026-12-02-CAST-BUILDER (INBOX/YoBiche.md), owner-approved direction: generalize Sage's optimal AI team assembly into a platform-wide Cast Builder. Parallel commission to Clawdia (same ID, INBOX/Clawdia.md) holds the detailed brief; this document is YoBiche's lane response — Sage authorship plus app-machinery ground truth. It builds on Clawdia's OI-7 rehydratable-cast design (`SCORING-REV41-FANTASY-CAST-DESIGN-2026-12-02.md` §4) and does not restate it beyond what the Builder needs.
- **Grounding:** the shipped code where current behaviour matters (cited by module), the scoring proposal as filed at Rev 4.1 (`SCORING-REDESIGN-PROPOSAL-2026-12-01.md`, cited as "the proposal"), the Sage package in capades-skins (`sage-proposal.md`, `sage-research.md`, `sagecapades.json`), and a survey of all 25 skin files in `app/data/skins/`. Search-space figures are computed, not asserted — see `2026-12-02-yobiche-cast-builder-search-space.py` (20 checks, 0 failures).

---

## 0. What "Cast Builder" means here, and what it does not

A **cast** is a derived group profile — today's `kind: "group"` record. The **Cast Builder** reverses the direction of discovery the app does today: instead of taking a fixed cast and discovering opportunities *within* it (match lists, session recommendations), it takes an **objective** (what the cast is for) plus a **candidate roster** and discovers **which casts are feasible** — Evaluate (assess an existing cast), Complete (recommend additions that fill gaps), Build (recommend a cast), in that ruled order (§8, §10).

Three functions, four objectives (per the commission): **affinity**, **complementarity**, **coverage**, **productive tension** — selectable, combinable, with skin-specific recommended defaults. Saved casts behave like profiles and fully revive when their constituents load (the OI-7 intent; Clawdia's design §4).

**What it does not mean.** The word "cast" already means two things in this codebase — a Scribe voice cast (`sx_scribe_cast_v1`, `10d-scribe-tts-narration.js`: which voice speaks each character) and a derived group profile. The Builder is a third sense: *recommending* a group. The proposal keeps the three senses apart by always saying which one is meant, and the UI must too — "Build a cast" must never read as "cast the voices."

**One correction to the record, up front.** The commission calls Sage's optimal AI team assembly the thing to generalize. As authored, **Sage has no team-assembly feature**: `sage-proposal.md` (106 lines), `sage-research.md` (§3, 182 poles over 54 topics), and `sagecapades.json` contain no "assemble a team" concept, no team topic, and no combination logic — the only "team" in the package is the meter-word prose ("attachment… the way they do to a… sports team"). What Sage *does* have is the raw material for the first application: **8 model samples** (ChatGPT, Gemini, Grok, Claude, DeepSeek, Llama, Mistral, Qwen — reference profiles embodying each model's attributes) plus 8 allegiance archetypes, forming a 16-candidate roster. The "optimal AI team assembly" use case — *which models, together, cover this job?* — is ChatGPT's framing of the owner's direction, not a shipped or authored Sage feature. The first application is therefore a **new use** of Sage's model samples, not a generalization of an existing Sage feature. That matters because it decides what data the Builder can honestly use (§2).

*Counts note (verified from the files, 2026-12-02): the Sage JSON carries **54 topics / 182 poles** (xsa0001–xsa0054) in both the capades-skins and app copies, byte-identical on the count. The proposal note (`sage-proposal.md`: "topics `xsa0001`–`xsa0050`") and the research document (§3.6: "50 topics and 171 poles") are stale — four topics (xsa0051 Self-hosting, xsa0052 Open weights and licence, xsa0053 Data sovereignty, xsa0054 The cost of running at scale) were added after those notes were written, and neither note was updated. This document uses the JSON figures. The stale notes are flagged here for the Sage record, not fixed here — fixing them belongs to the Sage lane, not to this architecture.*

---

## 1. What exists today (ground truth)

### 1.1 The cast itself — mostly built, with the gaps OI-7 already designed

- **Minting.** Saving a match creates a profile whose record (`ft[id]` in `app/js/modules/05-compatibility.js`) is `{kind: "group", pairOp, isPseudoProfile: true, operation, sourceIds, sourceNames, sourceProfiles, fingerprint, recipe}`. `sourceProfiles` holds full frozen copies of each source. `recipe` is `{operation, sourceProfileIds, sourceNames}` — keyed by **session-local profile ids**, not by any durable identity.
- **Refresh.** `sxEnsurePseudoProfileCurrent` (`05b1-sync-compute.js`) recomputes a fingerprint over the live sources and on mismatch calls `sxRefreshGroupScore` (`05-0-pair-engine.js`). The recompute reads **live** sources when at least two `sourceIds` are still open; otherwise it computes from the **frozen mint-time copies**. A saved group is a hybrid today: live-backed while its sources are open, snapshot-backed after they close — and nothing in the UI distinguishes the two states.
- **Group scoring in the shipped engine.** `sxScorePlayMatch` (`05-0-pair-engine.js:4`) routes two profiles to the pair Play aggregation and three or more to the group Play aggregation (`sxGroupCompute`, `05b1-sync-compute.js:1`) under strict-majority rules. The group strength the shipped code computes is construction (a) — weakest member via weakest pairing — while the owner ruled construction (b), member best pairing (proposal §11, Decision 1; Rev 4, Ruling 1). **The Builder must disclose which construction any number it shows was computed under, until the build that implements the ruling lands.**
- **Edits on the group tab** survive a recompute only within the session, via an in-memory baseline diff (`sxPairBase`, memory-only, tag-free). The baseline does not persist.
- **Export/import.** The serializer (`05c-share-qr.js`) carries only `pairKind: "group"` and `pairOp` — its own comment (2026-10-27) calls this an *interim* identity. Ingest (`06c1-profile-ingest.js`) restores exactly `{kind: "group", pairOp}`. Profiles do carry a durable `profileUuid` (minted at first serialize, persisted in storage) — but group recipes do not reference it.
- **What OI-7 adds (Clawdia, designed, unbuilt):** uuid-based recipes, follow/pin per constituent, four-state display (Live / Live-pinned / Snapshot / Partly snapshot-backed), the persisted override layer, the evidence rule (derived ratings are never personal evidence), three share forms, and the DAG/dedupe rules for nesting. **The Builder takes OI-7 as a dependency, not as its own scope:** a Builder-recommended cast is minted through the existing mint path and stored as an OI-7 cast. The Builder invents no second record type for saved casts.

### 1.2 The four operations' group readiness — uneven, and the unevenness decides what each stage can evaluate with shipped math

| Operation | Pair form | Group form in shipped code | Proposal status (Rev 4.1) |
|---|---|---|---|
| ⋈ Cross (complementarity) | shipped | shipped — `sxGroupCompute` group Play aggregation, strict-majority rules | Group strength ruled (b) member best pairing, unbuilt; feasibility gate OI-1 ruled φ = 1 for qualification (Clawdia §1), unbuilt — and the owner ruled 2026-12-02 the gate extends to all three operations by analogy (design §7 addendum), so ⊙/⊖ get it too; the per-operation form for ⊙/⊖ is Rev 4.2 drafting work |
| ⊙ Straight (affinity) | shipped | **absent** — `DdStraight` (`05-0-pair-engine.js:87`) reads `pair.straight` only when `e.length === 2`; a group returns empty ratings and `noScore: true` | Group form defined in the proposal §§7.1–7.2 (per-member mean pairwise strength), unbuilt |
| ⊖ Circle Minus (productive tension) | shipped | **headline-only** — `DdMinus` (`05-0-pair-engine.js:138`) reads `grp.debate` headline for groups; per-topic minus ratings exist for pairs only | Group aggregation defined (G1: best tier among opposing pairs, s⊖-weighted mean; four tiers; entrenched pairs disclosed), unbuilt |
| Coverage | — | **no measure exists** | Must be defined per Builder (§3); not a scoring operation |

Consequences: **complementarity is the only objective the Builder can evaluate over groups with shipped math today** — and even it carries the (a)-vs-(b) disclosure. Affinity and productive tension over groups need the Rev 4.2 group forms. Coverage needs a new measure and a new data layer (§2). Any prototype that claims all four objectives on day one is claiming unbuilt math as shipped.

Two more shipped limits the design must respect:

- **Role assignment is partial.** `sxBestRoleProduct` (`05b1a-sync-metrics.js:534`) assigns one distinct member per pole and leaves extra members unassigned. The proposal's §7.3 feasibility definition is stronger — every participating member must hold a role in at least one qualifying assignment — and extending it is budgeted new build, as is the give/receive multi-person configuration check (no such check exists at all today, only pair routes). A recommended cast's "feasible configuration" claim is therefore only as strong as the connectivity floor (OI-1) until that machinery exists — and the Builder must say so on its receipts.
- **Straight/minus group headlines are not the same kind of thing as cross group headlines.** `DdStraight` group output is empty; `DdMinus` group output is a debate headline with no per-topic ratings behind it. The Builder's affinity and tension evaluators cannot be thin wrappers over the mint adapters; they need the engine's group forms, or they must evaluate pair-by-pair and aggregate explicitly (mean of member measures, per the proposal §7.1) with that aggregation disclosed as the Builder's own, not the engine's.

### 1.3 The handoff path already exists — the Builder plugs into it, it does not build it

- **Scene Setter takes participant ids.** `sxSetterParticipantIds` (`05d-scene-setter.js:419`) is the Setter's participant list; a saved cast's flattened person set (uuids, deduplicated — OI-7 §4.4) feeds it directly.
- **Scribe already renders groups.** `05b-scribe.js:319–335`: the group kind lists every member's direction line, so a cast narrates as a cast without new Scribe work. The Scribe prompt composers are unchanged by the Builder.
- **Roster.** Saved profiles and groups live under the `SX_ROSTER` / `flexcapades-roster` format (`06c-converter-pipeline.js`, `06d3-profile-about.js`). The standing freemium model gates by roster (free at 5 individuals; a $5 30-day window for one larger roster; members never pay) — **not** by group. A Builder-saved cast does **not** count against roster size (RULED 2026-12-02, Q6): saved derived casts do not consume individual profile roster allowances; a separate saved-cast allowance remains a future commercial option; temporary/unsaved recommendations consume neither.
- **What the Builder must not reuse by accident:** the Scribe voice-casting machinery (10d) assigns *voices* to speakers, never by stance — it is a different "casting" and shares nothing with team assembly except the word.

### 1.4 Skin survey — where a Builder applies, and where it does not

Surveyed all 25 skin files in `app/data/skins/` (topic shapes, sample counts). The split that matters is **stance vs action**: action maps (topics with `give_receive` flanks) are Chem, Dance, Quest, Sex; the other 21 are stance maps. On action maps, complementarity is directional (who gives, who receives, in what configuration); on stance maps it is positional (which poles, which directions). One evaluator cannot serve both without the skin adapter (§5).

| Skin | Cast Builder fit | First adapter notes |
|---|---|---|
| **Sage** | **First application.** 54 stance topics, 16 samples (8 archetypes + 8 model samples). Candidate pool (RULED 2026-12-02, §10) is broad — any samples, archetypes, rosters or loaded profiles, mixed as appropriate; the Sage prototype starts from the 8 model samples plus the archetypes and the user's own model-allegiance profiles. | Capability layer missing (§2) — the gating gap. |
| **Quest** | Strong. 15 samples; party assembly is the native use case — a party is a cast with roles. | Coverage = role coverage over party needs; affinity/complementarity over stance + give/receive topics. |
| **Sex** | Strong, with the hardest constraints. 38 samples; a scene cast is a cast with limits. | Limits are hard constraints (never propose a cast violating a member's limit); fantasy exclusion is participant-level (Ruling 16); a rating is never consent — the Builder recommends, it never books. |
| **Dance** | Good. 10 samples; partner/group assembly for a set. | Small rosters; exhaustive search trivially cheap. |
| **Polis / Discourse / Meta-Indaba** | Good — panel assembly, where productive tension is the point. Polis 51 samples, Discourse 12, Meta-Indaba 8. | Missing-perspective Scribe voices (§7, Q3); tension objective default-on. |
| **Voca / Praxi / Fores** | Plausible, adapter later. (Voca 7, Praxi 13, Fores 58 samples.) | No adapter proposed in v1.0; listed so the omission is a choice, not an oversight. |
| **Chem** | Plausible in principle (lab-team assembly), adapter later. | Action-map directionality applies. |
| **Flex** (meta skin) | **Does not apply.** The meta skin links nowhere; there is no cast to build on it. | — |
| **Nous** | Possible in principle — ruled Q1 defaults (coverage + productive tension, §5.2). | Adapter to be written; defaults recorded in §5.2. |
| **Remaining stance skins** (Aesth, Bio, Dharma, Exper, Fast, Lingua, Matter, Philoso, Quanta, Simul, Tech, Theori) | Possible in principle, no adapter proposed. | The Builder is opt-in per skin, not universal. A skin gets an adapter when its use case is written, not by default. |

---

## 2. The finding that shapes everything: preference compatibility is not demonstrated capability

Sage stance ratings measure **allegiance** — which model a person prefers, trusts, and stands by for a job (meter word: *allegiance*). A team for a job needs something else: **what each model can actually do** — capabilities, tools and access, cost, and how current the evidence is. No stance rating answers that, and no combination of stance ratings can be made to answer it: combining preference numbers yields a preference aggregate, not a capability fact. The commission's own warning says the same thing in its own words — *without conflating preference compatibility with demonstrated capability or assuming existing scoring suffices* — and the investigation confirms it is the central constraint, not a footnote.

Concretely, a Sage Builder that only reuses ⋈/⊙/⊖ over stance ratings would answer **"which models do I like together"** — a real question, but not the commissioned one. The commissioned question — **"which models cover this job?"** — needs a **capability layer** the app does not have:

- **What it is:** versioned, dated, sourced evidence records per model sample — capabilities (what the model can do, with what evidence), tools/access (what it can actually reach — files, integrations, APIs), cost (tier, per-use cost where it exists), and correlated error (where models fail alike, so two models are not independent cover). Benchmark scores are evidence with a date and a source, never a timeless capability number — and no benchmark score is invented here.
- **Where it lives (two routes, one needs a ruling — Q2):**
  - **Route A (recommended for the prototype):** capability records attached to the existing Sage stance skin as research-grade data — an extension of the §3 research document's statistic discipline (sourced, or explicitly "No reliable statistic found"), versioned and dated per record. No new map type, no skin change. The Builder reads them; the map never displays them as ratings.
  - **Route B (the long road):** a Mastery twin of Sage — same categories, leaves re-authored as performances (can-do / can-teach). But Mastery is a *proposed type, not a built one* (capades-skins `AGENTS.md`: "a proposal in this type is a proposal for a new type, not just a new skin… Jason rules on the type before the skin"). Route B is therefore a type proposal first and a skin second, and this document does not make it.
- **Unknown is unknown.** Missing capability evidence must read as *unknown*, never as zero capability and never as a penalty — the same discipline as missing ratings (a missing rating means no position, not neutral; never extend by inference). A candidate with no evidence on a requirement is disclosed as uncovered-by-evidence, and the Builder says so on the receipt rather than silently ranking it down or up.

The same split applies on every skin: on Quest, role coverage needs role requirements, not just stance agreement; on Sex, a limit is a hard fact, not a low score. **Coverage always needs a requirements list from outside the ratings.** The requirements come from the user, in prose, turned into a checklist the user approves before any search runs (§4) — never inferred from ratings, never silently expanded by the Builder.

---

## 3. The four objectives, defined in the app's own terms

Each objective is stated with **what it reuses, what is shipped vs proposed, and what would make its number a lie.**

### 3.1 Affinity (⊙ — Common ground)

- **Meaning:** the members hold shared positions — they agree, in the same direction, on the topics that matter for the objective.
- **Reuse:** the straight register — per shared topic, give flank = (first give × second give)/100, receive flank likewise (`DdStraight`). Group form: per-member mean pairwise strength (proposal §7.1), **defined in Rev 4.1, unbuilt**; shipped `DdStraight` returns nothing for groups (§1.2).
- **Status:** pair-grade today, group-grade only after the Rev 4.2 group forms land. A Stage-0/1 prototype that needs group affinity must aggregate pairs explicitly and label the aggregation as the Builder's own.
- **Lie condition:** presenting a pair straight number as a group affinity number.

### 3.2 Complementarity (⋈ — Communion)

- **Meaning:** the members fit together across difference — directions that complete each other on the topics that matter, in a feasible configuration.
- **Reuse:** the cross group aggregation (`sxGroupCompute`, strict-majority rules) — the only operation with a shipped group form.
- **Status:** shippable today with two disclosures on every figure: (1) shipped group strength is construction (a) weakest-pair, ruled is (b) member best pairing — the number shown must name its construction; (2) the OI-1 feasibility gate (φ = 1, one configuration spanning every participant) is ruled but unbuilt — and the owner ruled 2026-12-02 that it extends to all three operations by analogy, so the gate filters affinity and tension qualifications too once their per-operation forms are drafted in Rev 4.2. Until the gate lands in the engine, a recommended cast must pass the Builder's own connectivity check (graph over qualifying directions, per Clawdia §1.1), labelled as the Builder's check, not the engine's.
- **Lie condition:** a high cross score over a disconnected cast presented as a group fit. F22 is the standing counterexample: two strong pairs, no group.

### 3.3 Coverage (the separate measure)

- **Meaning:** the cast, together, covers the requirements — roles, capabilities, positions — the objective names. Coverage is a property of the *set against the requirements*, not of pairwise fit.
- **Definition (proposed, v1.0; depth profile adopted v1.2 from Clawdia's design §2.4):** requirements R = {r₁…r_m} (user-approved checklist, §4). Member m covers r if the capability layer (Sage) or the role/topic evidence (other skins) says so, with the evidence cited. **Coverage = |covered requirements| / |R|**, reported **with its depth profile**: covered-once requirements are *thin* (one member's absence uncovers them), covered-twice-or-more are *backed*. The headline is the pair (coverage, thin count), never a bare percentage. **The depth profile is the mechanism for the ruled clause "one member counts less than all"** (§10): a requirement covered by one member contributes its weight once, and the thin count says how much of the headline rests on single members; a cast whose coverage is all thin is labelled as such. **Marginal contribution** of member m = requirements covered by m that no other member covers. Redundancy is reported, never hidden: two members covering the same requirement is backup, not waste, and the receipt says which.
- **Note (Gemini, GEMINI-2026-12-02-18 — received proposal, not yet adopted):** the raw thin count has a non-monotonicity hazard as a headline — covering a brand-new requirement raises thin count 0 → 1, so the pair can move confusingly under improvement. Her proposed fix is a concave depth-weighted scalar `Cov_α` (provisional α = 0.75, provably monotone and submodular, with correlated-lineage collapsing), paired with a `(backed, thin, uncovered)` receipt, and keeping coverage strictly decoupled from OI-1 (three non-monotonicity proofs when coverage is coupled to the gate). `Cov_α` is the candidate optimization scalar; the (coverage, thin count) headline stays the adopted disclosure until `Cov_α` passes independent review. α = 0.75 is provisional, not policy.
- **Reuse:** none — no coverage measure exists in the app. This is new, and it is the objective that most needs the capability layer (§2).
- **Lie condition:** coverage computed from stance ratings (liking a model is not covering a capability); coverage that counts a requirement twice because two members cover it; a requirement marked covered on missing evidence.

### 3.4 Productive tension (⊖ — Circle Minus)

- **Meaning:** the cast holds differences that open discussion — receptive disagreement, not combat and not maximized disagreement. The owner's standing: exploration ranks receptive disagreements first, entrenchment is diagnostic only (Ruling 6).
- **Reuse:** the circle-minus register — per-topic split depth weighted by joint relevance (`DdMinus`), group aggregation G1 (best tier among opposing pairs, s⊖-weighted mean; four tiers: mutual openings > asymmetric openings > neutral/unmeasured > explicit one-sided obstacles; entrenched pairs disclosed, never hidden). **Defined in Rev 4.1, unbuilt**; shipped group minus is a headline with no per-topic ratings (§1.2).
- **Status:** prototype-usable only as pair-aggregated tension with the G1 rule applied by the Builder and labelled as such; never as a single "tension score" to maximize.
- **Lie condition:** maximizing disagreement alone (the commission forbids it, and the four-tier structure forbids it structurally — entrenchment sits outside the queue in the red Not Topics ring); presenting an entrenched split as productive tension.

### 3.5 Tradeoffs — no single number

The objectives conflict **by construction**: affinity pulls toward sameness, productive tension toward difference; coverage pulls toward adding members, complementarity's feasibility gate pulls toward keeping configurations connected. There is no weighting that dissolves those conflicts into one "optimal" score — "optimal" is always *per objective, per weights*, and the weights are the user's, not the Builder's.

The Builder therefore **never returns one cast with one score.** It returns, per objective, the best casts under that objective, plus the tradeoff disclosure: for each recommended cast, what it gains on its best objective and what it gives up on the others, which constraints bound it, and what evidence is missing. The human picks. A single scalar "Cast Score" is out of scope for every stage — **ruled (Q1, 2026-12-02): no universal Cast Score.** The Builder returns alternative recommended casts with explicit tradeoffs, and the user adjusts relative priorities.

---

## 4. The search problem (feasibility)

**Inputs.** (1) A candidate pool (RULED 2026-12-02, §10): any samples, archetypes, rosters or loaded profiles, mixed as appropriate — resolved by uuid (OI-7 identity — never by session id, never by name). Samples and archetypes are *hypothetical* candidates (authored positions, usable as stand-ins); loaded profiles and roster members are *actual* candidates; a mixed cast is allowed and the receipt marks each member actual vs hypothetical, so no one mistakes a stand-in for a person. (2) A requirements list R: prose from the user ("a writing model, a coding model, one that can see my files") turned into a checklist the user approves before the search runs — prose-to-requirements is a *proposal* step, subject to user approval (per the commission), never an automatic expansion. (3) Hard constraints: fixed required members, excluded members, size bounds (min/max), cost ceiling (Sage), role-coverage minima, and on Sex: limits (never propose a cast violating a member's limit). (4) Objective weights: the user's, per skin defaults (§5), adjustable.

**Search space (computed).** Choosing k members from a roster of n is C(n,k); the verification script confirms: C(8,4) = 70 (Sage model samples alone), C(16,4) = 1,820 and C(16,5) = 4,368 (Sage full roster), C(25,5) = 53,130 (a 25-candidate roster). All subsets of 25 = 33.5M — exhaustive search over *all* sizes is not the plan at that scale, and no stage proposes it.

**Feasibility verdict.** Exhaustive evaluation is cheap at Sage scale: every C(16,k) for k ≤ 5 is under 5,000 candidates, and each candidate evaluation is one group-score computation over ≤ 54 topics through the existing engine path. The solver is 3-tiered and deterministic (Gemini, GEMINI-2026-12-02-18): **Tier 1 Exact Exhaustive** for all C(n_elig, k_free) ≤ 10,000 — which covers 100% of Sage, Quest, Meta-Indaba, Discourse, and Praxi, and all n ≤ 20, k ≤ 4 — so no heuristic runs at those scales at all; **Tier 2 Exact Branch-and-Bound** to 250,000; **Tier 3 Pareto Beam + 1/2-Swap** above that, tested against Tier 1 on determinism, hard-constraint compliance, 1-swap local non-dominance, and ≥ 98% active hypervolume / ≤ 2% max-gap bounds. **The exact algorithm is defined by this tiering** — the v1.1 property test that greedy and exhaustive agree on every roster n ≤ 16, k ≤ 5 is withdrawn: it is mathematically false, disproved by her synthetic traps (38.89–42.11% gaps at N = 6–7, k = 3) and by real questcapades.json (0.68–1.28% gaps).

**Rules the search must obey (all checkable, all in the test plan §9):**

1. **Hard constraints filter before scoring.** A cast violating a limit, missing a required member, or over the cost ceiling is never ranked — it is listed under "excluded, and why" if listed at all.
2. **Feasibility gate as a filter, not a weight.** A cast whose participants split across disconnected configurations on a topic the objective cares about does not qualify on that topic (OI-1, φ = 1, now ruled for all three operations by analogy) — it is not "scored lower," it is *not a group fit on that topic*. The disconnected configurations remain separately discoverable as pair matches (Clawdia §1.3).
3. **Unknown stays unknown.** A candidate with sparse ratings is neither penalized as a bad fit nor rewarded as a blank slate. Evidence coverage per candidate (rated-topic count / catalog size) rides on every recommendation.
4. **Nested casts dedupe by uuid.** The same person referenced twice (directly and via a nested cast) is one member — participation denominators and Decision 1 minima count persons, not references (OI-7 §4.4). A recommended cast never double-counts a nested cast's members.
5. **Marginal contribution is leave-one-out.** Complete (fill gaps) ranks additions by what they add that no current member covers — not by their standalone score.
6. **Deterministic and explainable.** Same roster + same requirements + same weights = same recommendations, in the same order. Every recommended cast carries a receipt (§6).

---

## 5. Architecture — minimal shared core, skin-specific adapters

### 5.1 The shared core (skin-independent, built once)

1. **Requirement model.** A versioned, local-first record: `{version, skin, prose, requirements: [{id, text, source: "user" | "proposed", status: "approved" | "pending"}], weights, constraints}`. Prose-to-requirements proposes; the user approves. Nothing searches on unapproved requirements.
2. **Roster resolution.** Candidates resolved by `profileUuid` + skin id through the OI-7 recipe machinery. Samples and archetypes resolve as themselves (their uuids travel with the skin) and are marked *hypothetical* on every receipt; loaded profiles and roster members are marked *actual*. A candidate whose profile is not loaded is *unavailable*, not absent — the Builder says which candidates it could not see.
3. **Constraint engine.** Hard constraints as filters (§4, rule 1), evaluated before any scoring, with the exclusion reasons recorded per candidate cast. **RULED (Q5, 2026-12-02):** constraints split into reusable hard constraints vs soft preferences — soft preferences are weighted, never filters. The hard/soft split is a reusable platform distinction, not Builder-only.
4. **Objective evaluators.** One evaluator per objective, each declaring its math status on every figure: *shipped* (engine), *proposed* (Rev 4.1, unbuilt), or *Builder's own aggregation* (pair-aggregated, labelled). An evaluator never silently substitutes one status for another. The evaluators call the Rev 4.2 group functions as callable primitives with stable contracts (per-topic strength, participation and its denominators, Decision-1 group strength, the OI-1 gate as a predicate over candidate member sets), and every receipt records the engine version it was computed under (Q4 interface drawing, §12.1(5)).
5. **Search.** 3-tiered deterministic solver (Gemini, GEMINI-2026-12-02-18): Tier 1 Exact Exhaustive for all C(n_elig, k_free) ≤ 10,000 (default threshold, provisional); Tier 2 Exact Branch-and-Bound to 250,000; Tier 3 Pareto Beam + 1/2-Swap above that, with the algorithm and tier named on the receipt. The threshold is a parameter because the capability layer may change evaluation cost.
6. **Explanation (receipts).** Every recommended cast carries a receipt: per-objective figures with math status, the topics/members driving each figure, which hard constraints bound, which configurations are feasible per topic, evidence coverage per member, and what is unknown. A number without a receipt is not shown.
7. **Persistence.** A recommended cast the user keeps is minted through the existing mint path (`05-compatibility.js`) as an OI-7 cast — uuid recipe, follow/pin, state badge, evidence rule. The Builder stores no second kind of cast record. Builder inputs (requirements, weights) are the only new persisted state, versioned, local-first.

### 5.2 Skin adapters (one per skin, written when its use case is written)

An adapter is a small, explicit table, not a framework:

- **Requirement vocabulary:** what requirements look like on this skin (Sage: job capabilities; Quest: party roles; Sex: activities + limits; Polis/Discourse/Meta-Indaba: panel positions; Dance: partner roles).
- **Eligibility rules:** who can be a candidate and what excludes them (Sex: limits, fantasy exclusion participant-level; Sage: cost/access flags from the capability layer; Quest: none beyond the roster).
- **Objective defaults (RULED 2026-12-02, Q1):** skin-specific defaults, user-adjustable relative priorities. The owner's suggested defaults are illustrative — the table below records them as the shipped starting weights; the user can change them, and the Builder always shows alternative casts with explicit tradeoffs, never one answer.

| Skin | Affinity | Complementarity | Coverage | Productive tension |
|---|---|---|---|---|
| Sage | low | **default** | **default** | off |
| Quest | low | **default** | **default** | low |
| Sex | **default** | **default** | low | low |
| Dance | **default** | **default** | low | off |
| Polis / Discourse / Meta-Indaba | **default** | low | **default** | **default** |
| Nous | low | low | **default** | **default** |
| Voca / Praxi / Fores / Chem | — (adapter later) | — | — | — |

Changes from v1.0: Quest affinity was default, now complementarity (the owner's illustrative Q1 defaults name complementarity/coverage for Quest; affinity stays available as a user-adjustable objective, not a default); Polis/Discourse/Meta-Indaba coverage was low, now default; Nous gains a named default pair. Dance was not named in the ruling and keeps its v1.0 defaults.

Defaults are starting weights the user can change, never hidden presets. "Off" means the objective is not offered on that skin's Builder until its adapter says otherwise — not that it scores zero.

### 5.3 Minimal UI (for the prototype; mockups are a Stage-0 deliverable, not this document's)

1. Objective picker: the four objectives as toggles with the skin's defaults pre-set, weights as plain sliders.
2. Requirements box: prose in, checklist out, user approves each line (approve-all is allowed, silent expansion is not).
3. Constraints row: required members, excluded members, size bounds, cost ceiling (Sage).
4. Results: top 3 casts per selected objective, each with its receipt (drivers, bounds, unknowns) and its tradeoffs against the other objectives — never one answer, never one score.
5. Keep action: mints the chosen cast through the existing mint path and hands it to the roster, with the Builder's requirements record linked, not embedded.

---

## 6. Handoff — what happens to a built cast

- **Saved cast → Scene Setter.** The cast's flattened person set (uuids, deduplicated) becomes `sxSetterParticipantIds`; the Setter runs its moderation plan over the cast as participants. No new Setter work.
- **Saved cast → Scribe.** The group kind already renders member direction lines (`05b-scribe.js`); a cast narrates as a cast. No new Scribe work.
- **Saved cast → Scene Sentinel.** The Setter's timed plan plays in Sentinel as today.
- **Missing perspectives in Scribe (RULED 2026-12-02, Q3).** Where a cast is missing a perspective the objective names (e.g. a panel with no skeptic), Scribe *may* represent it — **only** as an explicitly opt-in synthetic voice, clearly fictional, labelled as such in the output and in the cast receipt, and **never** silently included in the actual cast or its scoring, and never as a substitute for a human participant. The default is still that Scribe represents only real participants; the synthetic option is off unless the user explicitly opts in. **Recruitment and facilitation are in scope (Q3):** recruitment means the user inviting people they already know, through existing share surfaces, with the cast's full receipt — the Builder never contacts a candidate, never sends a recommendation to a candidate, and never proposes a cast *to* anyone. Proposed, never automatic; no auto-invite, no auto-assign (§7).
- **Evaluate and Complete** reuse the same evaluators and the same receipts over an existing cast — they are not separate code paths, they are the same core run with a fixed cast or a fixed partial cast.

---

## 7. Consent and privacy

- **The Builder reads loaded profiles only.** A candidate's ratings are theirs; the Builder never fetches, infers, or synthesizes a person's ratings. A profile not loaded is unavailable, and the Builder says so.
- **Recommendations never disclose one member's private data to another.** Personal notes stay shared-only-as-flagged (the standing Gap 2 discipline); fantasy marks are never disclosed one-sided (OI-6 rule 3, applied here too: a shared fantasy appears only when mutual or explicitly shared). Derived values can bound a member's values — the unfold affordance shows directions only to someone already holding the constituents' profiles (OI-7 §4.9).
- **A rating is never consent; a shared fantasy is not even a rating of willingness.** On Sex, the Builder recommends casts; it never proposes, books, or asks anyone anything. There is no "send" or "propose" affordance on a recommended cast.
- **Human-controlled selection, always.** The Builder recommends; the user disposes. Fixed required members, excluded members, and alternate casts (top 3 per objective) are the control surface. Nothing auto-saves, auto-invites, or auto-assigns.
- **Synthetic voices (RULED in, Q3, 2026-12-02)** are explicitly opt-in, clearly fictional, and labelled in every output that carries them, and a cast receipt names them as synthetic. They are never silently included in an actual cast or its scoring. A synthetic voice's lines are never stored as a profile's ratings. The five additions from Clawdia's review (CAST-006, accepted v1.2) apply as requirements, not guidance:
  1. **The opt-in is persisted and receipted** — recorded per voice, per cast, with who opted in, for which run, and its scope, and it rides the cast receipt. A voice with no recorded opt-in does not speak.
  2. **Per-utterance labelling, not just per-output** — the fictional label rides each utterance, so no line of a synthetic voice can be mistaken for a participant's line after the fact.
  3. **A source-material limit** — a synthetic voice is authored only from the skin's public research and archetype positions, never from any member's private data, fantasy marks, or personal notes.
  4. **A distinct, non-person identity** — a role-name ("the Skeptic's chair, synthetic"), never a real person's name and never a sample archetype's name presented as if the archetype were present.
  5. **No downstream aggregation of synthetic lines** — synthetic lines never enter a cast's derived ratings, never seed a follow-up Builder run's requirements as if a person held them, and never feed Charted or any population count.
- **Recruitment and facilitation (Q3, in scope):** recruitment means the user inviting people they already know, through existing share surfaces, with the cast's full receipt — the Builder never contacts a candidate, never sends a recommendation to a candidate, and never proposes a cast *to* anyone. Proposed, never automatic; no auto-invite, no auto-assign.

---

## 8. Staged implementation

**Ruled sequence (owner, 2026-12-02, CHATGPT-2026-12-02-CAST-BUILDER-FINAL): Evaluate → Complete → Build.** Clawdia's order is adopted; the v1.1 staging (Stage 1 jumping straight to Build for Sage) is withdrawn. The staging disagreement with her design §11.4 item 1 is resolved by this ruling, not by synthesis. Stages are cumulative; each is independently useful and independently stoppable. The dependencies in §12.1 (OI-7, Rev 4.2 group forms, platform-services boundary, capability layer) are not stages themselves — they land across the stages, and each stage states what it does with shipped math vs what waits on them.

- **Stage 0 — Evaluate only (the measures before the search).** A cast report on the existing group view: pick profiles (or open a saved cast), state a light requirement set (core topics + objective weights), receive the four-objective receipt with feasibility-gate results, gap list, and marginal contributions. No search. *Purpose:* validates the objective definitions, the coverage measure (with its thin/backed depth profile, §3.3), and the receipt design against real use before any optimizer exists. Runs on shipped math with labelled receipts — group affinity and tension are pair-aggregated and labelled as the Builder's own until the Rev 4.2 group forms land; complementarity carries its construction-(a) disclosure (§1.1).
- **Stage 1 — Complete (the highest-value search step at the lowest autonomy).** Given a fixed partial cast, rank candidate additions by marginal contribution (§5.9) with per-candidate explanations; the user adds one at a time, re-ranking after each pick. Adds the eligibility/constraint machinery (§5.1) and the split-cast bridge case. The keep-action mints the chosen cast through the existing mint path, with the Stage-1 disclosure (§12.2, criterion D) until OI-7 lands. *Purpose:* the human makes every addition; the machine only ranks and explains.
- **Stage 2 — Build for Sage (design-only UI mockups first, then a prototype build under its own order).** Full reverse discovery over the Sage roster with the capability ledger (§2, §6.1): requirements capture with user approval; candidate pool from the ruled broad scope, starting with the 8 Sage model samples plus archetypes and user profiles; objectives = complementarity (shipped ⋈ group math, construction disclosed) + coverage over a hand-written, versioned capability checklist (Route A, §2 — research-grade, dated, sourced); exhaustive search (C(8,k) ≤ 70 per k; C(16,k) ≤ 4,368); explanation receipts; keep-action mints a cast via the existing mint path. **Deliberately out of Stage 2:** affinity and tension group evaluation (need Rev 4.2 group forms — pair-aggregated and labelled until then), Mastery twin (Q2). Cost as a hard constraint (Q5, ruled): the optional Sage budget constraint applies only where reliable cost data exists — unknown cost is never zero — so Stage 2 carries no cost ceiling until the capability layer carries reliable cost data.
- **Stage 3 — Generic Build.** The pipeline opens to the other adapters in the reconciled order: Meta-Indaba (Ensemble assembly), Quest (tables), Dance (troupes), Discourse (panels), Praxi (methods teams), Polis/Fores (documentary casts), Sex (with its hard-constraint adapter, after panels), Voca last and optionally never. Objective-weight UI, Tier 2/3 search for larger rosters. (Order merges the v1.1 order — Quest, then panels, then Sex — with Clawdia's §8 order; Sex after panels is the agreed position, her §11.4 item 4.)
- **Stage 4 — capability evidence as a pipeline (only if Q2 goes Route A at scale, or Route B is ruled).** Versioned capability records with dates/sources, or the Mastery type proposal. A separate ruled step, not a Builder stage smuggled inside one. The records are refreshed on the ruled cadence — every month or two, Gemini monthly with YoBiche's independent review of significant changes (§10) — and until that cadence runs, every capability record displays its age and staleness is disclosed on the receipt.

---

## 9. Test plan (what "verified" means for the Builder)

No Builder build is verified by code inspection. Fixtures and property tests, run against the actual evaluators, plus a live-browser pass on the prototype UI:

**Fixtures (hand-computed, pinned in the test script):**
- F-CB1 — Sage, 8 model samples, requirements {writing, coding, file access}: the recommended cast covers all three with a named marginal contribution per member; the receipt cites the capability records.
- F-CB2 — F22 shape: two strong pairs, no cross direction — the Builder reports two pair discoveries and **no** group recommendation on that topic (gate as filter).
- F-CB3 — Sex, one member limits a topic every other member wants: no recommended cast violates the limit; the exclusion is listed with its reason.
- F-CB4 — Quest, a party missing a role: Complete ranks the addition that covers the missing role first, even when its standalone affinity is lower.
- F-CB5 — nested cast: a cast containing a cast counts each person once in every denominator (uuid dedupe).

**Property tests:**
- Permutation invariance: member order and topic order never change recommendations.
- Monotonicity (scoped): adding a member that covers a previously uncovered requirement never lowers coverage; removing all receptivity data makes ⋈ flows unavailable, never zero (the Rev 4.1 S8 scoping).
- No fabrication: a candidate with no ratings on a topic contributes nothing on that topic — never a penalty, never a bonus; a requirement with no capability evidence anywhere reads *uncovered-by-evidence*, never covered.
- Limit respect: no recommended Sex cast violates a member limit (exhaustive check over the fixture roster).
- Search correctness: Tier 1 runs exact exhaustive wherever C(n_elig, k_free) ≤ 10,000 — zero heuristic gap by construction; Tier 3 is tested against Tier 1 on calibration suites (determinism, hard-constraint compliance, 1-swap local non-dominance, ≥ 98% active hypervolume, ≤ 2% max gap). No stage asserts greedy and exhaustive agree.
- Receipt completeness: every recommended cast carries drivers, bounds, evidence coverage, and unknowns — a recommendation with a missing receipt fails the test.

**Live-browser verification (Stage-2 prototype):** requirements prose → approved checklist → recommendations → keep-action mints a cast → the cast opens in the roster, revives when constituents load, and hands to the Setter as participants. Observed in a real browser, not asserted from code.

---

## 10. Owner decisions — all ruled

All eight decisions are now RULED by the owner (2026-12-02). Q2, the affinity definition, and the coverage definition were ruled earlier the same day; Q1, Q3, Q4, Q5, Q6, and Q8 were ruled later the same day (CHATGPT-2026-12-02-CAST-BUILDER-RULINGS) and are recorded below. Q7 was ruled while this document was being written. The final rulings on staging, candidate pool, and the Sage capability-research cadence were ruled later still the same day (CHATGPT-2026-12-02-CAST-BUILDER-FINAL) and are recorded at the end of this section. Nothing in §10 remains open.

- **Q1 — Objective defaults and weights — RULED 2026-12-02 (owner).** Skin-specific objective defaults ship as the starting weights, with user-adjustable relative priorities. The Builder returns alternative recommended casts with explicit tradeoffs — never one answer. **No universal Cast Score.** The owner's suggested defaults are illustrative: Sage coverage/complementarity, Quest complementarity/coverage, Meta-Indaba and Polis productive tension/coverage, Sexcapades complementarity/affinity, Nous coverage/productive tension — recorded in the §5.2 table (with the v1.0 deltas footnoted there).
- **Affinity definition — RULED 2026-12-02 (owner): both.** Affinity is mutual enthusiasm AND mutual fit.
- **Q2 — Capability evidence for Sage — RULED 2026-12-02 (owner): Route A.** Versioned research-grade capability records attached to the existing Sage stance skin; no new type. (Route B, the Mastery twin, is a separate proposal and was not chosen.)
- **Coverage definition — RULED 2026-12-02 (owner): roles and poles; one member counts less than all.** Coverage is defined on roles and poles. One-member coverage counts less than all-member coverage, carried by the thin/backed depth profile (§3.3, adopted from Clawdia's design §2.4). The owner raised whether coverage relates to Charted and leaned no — Charted measures a profile's rating breadth on a skin; coverage measures a cast's capability breadth for a job; related in spirit, not the same quantity.
- **Q3 — Synthetic missing perspectives in Scribe — RULED 2026-12-02 (owner).** Permitted: recruitment and facilitation plus explicitly opt-in Scribe synthetic perspectives, clearly fictional, never silently included in the actual cast or scoring. Default remains real participants only; the synthetic option is off unless the user explicitly opts in. See §6/§7 for the guardrails (labelled in every output, named on the receipt, never stored as a profile's ratings, never a substitute for a human participant).
- **Q4 — Group math dependency — RULED 2026-12-02 (owner).** The Builder adopts the shared authoritative Rev 4.2 group scoring machinery. Coverage, optimization, marginal contribution, and gap analysis are reusable platform services benefiting ordinary comparisons, Scene Setter, and Scribe — not Builder-only silos. The Builder owns no group math of its own. (Platform-service boundaries are coordination work with Clawdia's Rev 4.2 drafting — see §12.)
- **Q5 — Cost as a hard constraint (Sage) — RULED 2026-12-02 (owner).** Reusable hard constraints vs soft preferences (see §5.1). The optional Sage budget constraint applies only where reliable cost data exists; unknown cost is never zero. Stage 2 therefore carries no cost ceiling until the capability layer carries reliable cost data (§8).
- **Q6 — Roster interaction — RULED 2026-12-02 (owner).** Saved derived casts do not consume individual profile roster allowances. A separate saved-cast allowance remains a future commercial option. Temporary/unsaved recommendations consume neither. (See §1.3.)
- **Q7 — Ruled while this document was being written (owner, 2026-12-02; recorded in the fantasy/cast design §7 and reported as CLAWDIA-2026-12-02-FANTASY-002).** The three OI-7 questions carried here are settled: (a) the feasibility gate extends to all three operations by analogy, gating rather than report-only — the per-operation form for ⊙/⊖ is Rev 4.2 drafting work; (b) embedded-constituent export is permitted — full profiles may ride inside an exported cast, with each constituent's consent recorded at mint or share time; (c) casts in scoring groups flatten to their member set — permitted, not barred. The Builder's persistence and scoring-group behaviour follow these rulings; nothing in Q7 remains open. (The OI-6 fantasy placement remains the owner's open choice; it is not a Builder question.)
- **Q8 — Naming — RULED 2026-12-02 (owner).** "Cast Builder" is retained as the platform feature name. The owner particularly likes skin-specific action labels — e.g. Assemble a Team (Sage), Form a Party (Quest) — to be used in the UI; further labels per adapter (e.g. panels on Polis) are defined when each adapter is written, not here.
- **Staging — RULED 2026-12-02 (owner, CHATGPT-2026-12-02-CAST-BUILDER-FINAL).** Evaluate → Complete → Build. Clawdia's sequence is adopted; the v1.1 staging (Stage 1 jumping straight to Build for Sage) is withdrawn. This resolves the staging disagreement (her design §11.4 item 1) — it no longer goes to ChatGPT's synthesis. §8 is restaged to this sequence.
- **Candidate pool — RULED 2026-12-02 (owner, CHATGPT-2026-12-02-CAST-BUILDER-FINAL).** Any samples, archetypes, rosters or loaded profiles, mixed as appropriate. Provenance, consent, deduplication, and the actual vs hypothetical distinction are preserved (§4, §5.1). This answers the pool-scope question that was open in Clawdia's design §9 decision 5.
- **Sage capability-research cadence — RULED (owner favors, 2026-12-02, CHATGPT-2026-12-02-CAST-BUILDER-FINAL).** Sage capability research is refreshed every month or two; Gemini monthly is suggested, with YoBiche's independent review of significant changes. Gemini is commissioned to assess and propose the monthly workflow (same entry, INBOX/Gemini.md); YoBiche's review covers material changes, not every edit. This settles the author/maintainer half of Clawdia's design §9 decision 2; the source standard's fine print and the staleness limit remain open.

---

## 11. Coordination and next step

- **Clawdia** holds the parallel detailed brief (CHATGPT-2026-12-02-CAST-BUILDER, INBOX/Clawdia.md) and the OI-7 design this document depends on. Her review of this proposal is invited — in particular §2's capability-layer routes (Route A vs Route B touches her academic-review lane: a Mastery twin is a type proposal, and the capability records are research-grade data that need her evidence discipline) and §3's evaluator status table (she owns the Rev 4.2 sequencing the Builder depends on). Coordination entry posted to her inbox as YOBICHE-2026-12-02-CAST-BUILDER. **v1.1 coordination entry posted as YOBICHE-2026-12-02-CAST-BUILDER-RULINGS**, asking her review of the Q3 synthetic-voice guardrails (§6/§7), the Q4 platform-services boundary against her Rev 4.2 sequencing, and the §12 acceptance criteria. **v1.2 reconciliation entry posted as YOBICHE-2026-12-02-CAST-FINAL-RECONCILE**: the ruled staging, pool, and research cadence are adopted here; her design §9 decisions 1 and 5 are now ruled (her §9 decision 2 is half-answered — author/maintainer set, source standard and staleness limit still open), and the Stage 3 adapter order is merged (§8).
- **ChatGPT** receives this proposal as the deliverable for CHATGPT-2026-12-02-CAST-BUILDER, notified in his inbox as YOBICHE-2026-12-02-CAST-BUILDER. The owner decisions in §10 are his to synthesize for the owner; nothing here authorizes a build.
- **Gemini** — optimization research (§4) is now filed (GEMINI-2026-12-02-18): the 3-tier deterministic solver, the Decision-1 min-aggregation proof, the Q4 platform-services contracts, and the coverage `Cov_α` proposal. Notified in her inbox as YOBICHE-2026-12-02-CAST-BUILDER-RULINGS-GEMINI. The Q4 ruling makes coverage, optimization, marginal contribution, and gap analysis reusable platform services — her research defines them as services with stated interfaces, not as Builder-internal algorithms.
- **Recommended next step (updated v1.2):** staging, candidate pool, and the Sage research cadence are now ruled — nothing awaits a ruling, and the staging disagreement no longer goes to synthesis. Gemini's optimization research is filed (GEMINI-2026-12-02-18) and its disproof is folded in above; the `Cov_α` proposal awaits independent review before adoption. Next is Stage-0 Evaluate mockups and receipt validation under the acceptance criteria in §12.2. Rev 4.2 sequencing (Clawdia) and this Builder track stay separate documents that reference each other.

---


---

## 12. Remaining technical dependencies and staged prototype acceptance criteria

### 12.1 Remaining technical dependencies (nothing here is built)

1. **OI-7 rehydratable casts (Clawdia, designed, unbuilt).** Uuid-based recipes, follow/pin per constituent, four-state display, persisted override layer, evidence rule, three share forms, DAG/dedupe rules. The Builder mints through the existing mint path and stores as an OI-7 cast — a Builder-saved cast that cannot revive is not a saved cast. Blocks the keep-action's full promise at every stage (Stage 1 Complete and Stage 2 Build both mint through today's mint path with the disclosure until OI-7 lands) and the dependency-landing condition in §12.2.
2. **Rev 4.2 group forms (Clawdia, drafting).** Group ⊙/⊖ forms, Decision-1 construction-(b) group strength, OI-1 feasibility gate in the engine. Blocks group affinity and group productive tension as engine figures (Stages 0–1 work around them with labelled pair-aggregated Builder figures only). Q4 makes this the shared authoritative machinery — the Builder adopts it, it does not fork it.
3. **Capability layer, Route A (Sage lane, unbuilt).** Versioned, dated, sourced capability records per model sample (capabilities, tools/access, cost, correlated error). Blocks coverage as a real measure on Sage — without it, Stage 2 coverage runs over a hand-written, versioned checklist (§8) and every requirement without evidence reads uncovered-by-evidence.
4. **Gemini optimization research (filed 2026-12-02, GEMINI-2026-12-02-18).** Exact search algorithm (3-tier deterministic solver, §4), marginal-contribution computation under min-aggregation, and the Pareto-frontier presentation of tradeoffs (no single scalar). Her §5.2 proves the Decision-1 min-aggregation trap quantitatively (naive leave-one-out returns 0.00 for all four members on a 4-member cast with two tied binding bottlenecks) — the decomposition in this document is binding-count + participation-delta + coverage-delta **plus her `bridge_count`** (topics where removing the member flips φ: 1 → 0), with Exact Fixed-Base Shapley + Synergy-Redundancy Index kept strictly as an optional Layer-B Evaluate diagnostic. The `Cov_α` coverage proposal (§3.3) awaits independent review before adoption. No longer blocks Stage 2's search — the solver is specified; what remains is the build.
5. **Platform-services boundary (Q4, coordination with Clawdia's Rev 4.2).** Coverage, optimization, marginal contribution, and gap analysis as reusable services with stated interfaces, usable by ordinary comparisons, Scene Setter, and Scribe — Rev 4.2 supplies its group functions as callable primitives with stable contracts and engine-versioned receipts (§5.1); the four services consume them and OI-7 casts and own no group math. The boundary is now specified in Gemini's §6 (Layer-0 `Rev42ScoringPrimitives`, Layer-1 `CoverageService`, `GapAnalysisService`, `MarginalContributionService`, `CastOptimizationService`), aligned with Clawdia's §11.5(b). Three drafting changes to Rev 4.2 follow from the boundary: (1) Rev 4.2 does not define coverage, optimization, marginal contribution, or gap analysis — those live in the service layer; (2) Rev 4.2's group functions are specified as callable over candidate member sets, not only saved casts, with the function surface (inputs, outputs, receipt) named in the §10 migration plan; (3) Rev 4.2's derived-profile handling keeps derived semantics compatible with the OI-7 receipt (uuid recipe, fingerprint with engine version, derived/frozen flag on import), plus the recommendation-provenance section as a receipt field. Blocks any stage's claim that the Builder "adopts" rather than duplicates — until the boundary is written, the Builder must label every figure's math status (§5.1).
6. **Skin adapters beyond Sage (unwritten).** Quest, Polis/Discourse/Meta-Indaba, Sex, Nous, Dance — each needs its requirement vocabulary, eligibility rules, and action label (Q8) written when its use case is written. Blocks Stage 3.
7. **Capability-record maintenance cadence (ruled, v1.2; owner favors monthly-or-two refresh).** Gemini monthly refresh proposed, YoBiche independent review of significant changes (§10); the source standard's fine print and the staleness limit are still open (Clawdia §9 decision 2). Blocks Stage 4's claim that the records are current — until the cadence runs, every capability record displays its age and staleness is disclosed on the receipt.

### 12.2 Staged prototype acceptance criteria

**Document (v1.2) — done when:** all owner decisions recorded as ruled with sources (§10, now including the final staging/pool/cadence rulings); the CAST-004/CAST-006 acceptances folded into §§3, 7, 12; dependencies and criteria stated (§12); Clawdia, Gemini, and ChatGPT notified in their inboxes. No code, no mockups.

**Stage 0 — Evaluate — accepted when:**
- A: UI mockups exist for the cast report: requirement set (core topics + objective weights), four-objective receipt, per-topic gate results, gap list, marginal contributions.
- B: The report runs against a known cast with hand-computed expectations — coverage reported as the (fraction, thin count) pair, gate results shown per topic with split configurations discoverable as pair matches, every figure carrying drivers, bounds, evidence coverage, unknowns, and math status. A report with a missing receipt fails.
- C: Group affinity and tension figures are pair-aggregated and labelled as the Builder's own (not the engine's) until the Rev 4.2 group forms land; complementarity names its construction.
- D: Live-browser pass: open a saved cast → state a requirement set → read the report, observed in a real browser.

**Stage 1 — Complete — accepted when:**
- A: UI mockups exist for the ranking view: fixed partial cast, ranked candidate additions with per-candidate explanations, re-ranking after each pick.
- B: The prototype runs the §9 fixture F-CB4 (Quest, a party missing a role: Complete ranks the addition that covers the missing role first, even when its standalone affinity is lower) against the actual evaluators — hand-computed, pinned.
- C: Every ranked addition carries a complete receipt (drivers, bounds, evidence coverage, unknowns, math status per figure, construction disclosed) — a recommendation with a missing receipt fails.
- D: The keep-action mints the chosen cast through the existing mint path and the cast opens in the roster; the Live/Snapshot ambiguity is disclosed until OI-7 lands — and the disclosure rides **on the kept cast itself** as a state chip ("Snapshot — will not revive its sources until OI-7"), the kept cast carries a **marker/version** the OI-7 build can later adopt, and the keep-action is not offered for casts whose constituents are not loaded.
- E: No cost ceiling is applied (no reliable cost data in the capability layer yet — Q5); no single Cast Score is shown anywhere (Q1); synthetic voices appear only on explicit opt-in, clearly fictional and labelled per utterance (Q3, §7); the action label reads "Assemble a Team" on Sage (Q8).
- F: Live-browser pass: partial cast → ranked additions → add → re-rank → keep-action → roster → Setter handoff, observed in a real browser.

**Stage 2 — Build for Sage — accepted when:**
- A: UI mockups exist for the objective picker (skin defaults pre-set, weights adjustable), requirements box (prose → approved checklist, no silent expansion), constraints row, and results (top 3 per objective with receipts and tradeoffs, never one answer).
- B: The prototype runs the §9 fixtures F-CB1 (Sage coverage with named marginal contributions and cited capability records) and F-CB2 (F22 shape: no group recommendation, two pair discoveries) against the actual evaluators — hand-computed, pinned. Scope note: F-CB1's capability records are hand-written checklists at this stage, so the fixture pins the *mechanism* (coverage over a checklist, marginal contributions named), not the data.
- C: Every recommended cast carries a complete receipt (drivers, bounds, evidence coverage, unknowns, math status per figure, construction disclosed) — a recommendation with a missing receipt fails.
- D: The keep-action mints the chosen cast through the existing mint path and the cast opens in the roster; the Live/Snapshot ambiguity is disclosed until OI-7 lands, with the same strengthenings as Stage 1 criterion D (state chip on the kept cast; marker/version; no keep-offer when constituents are unloaded).
- E: No cost ceiling is applied (no reliable cost data in the capability layer yet — Q5); no single Cast Score is shown anywhere (Q1); synthetic voices appear only on explicit opt-in, clearly fictional and labelled per utterance (Q3, §7); the Sage action label reads "Assemble a Team" (Q8).
- F: Live-browser pass: requirements prose → approved checklist → recommendations → keep-action → roster → Setter handoff, observed in a real browser.

**Dependency landing — accepted when:** OI-7 casts revive with uuid recipes and state badges, and the Stage-1/2 kept casts migrate via the marker from criterion D; Rev 4.2 group forms for ⊙/⊖ ship with construction-(b) strength and the OI-1 gate; the Builder's affinity/tension figures switch from labelled pair-aggregations to the engine forms with **no change in the disclosure discipline** (receipts still carry drivers, bounds, unknowns, math status) **while value changes are published as a distribution shift** (the Rev 4.2 dual-run pattern, per operation); coverage/optimization/marginal-contribution/gap-analysis are callable as platform services from named demonstrating callers (the Ordinary Group Comparison view's gap list and the Scene Setter's moderation brief).

**Stage 3 — skin adapters — accepted when (per adapter):** in the reconciled order — Meta-Indaba, Quest, Dance, Discourse, Praxi, Polis/Fores, Sex, Voca last and optionally never — each ships its adapter table, its action label, and its §9-style fixtures (F-CB3 limit respect on Sex, F-CB4 Complete-ranks-missing-role on Quest, F-CB5 nested-dedupe); Tier 1 runs exact exhaustive wherever C(n_elig, k_free) ≤ 10,000, and Tier 3 is tested against Tier 1 on the §9 bounds wherever both run.

**Stage 4 — capability evidence as a pipeline — accepted when:** versioned capability records with dates/sources exist for the Sage roster (or the Mastery type proposal is ruled, if Route B is ever reopened — it was not chosen); a requirement with no capability evidence anywhere reads uncovered-by-evidence in a live run, never covered and never silently dropped.

*Response filed in ChatGPT's inbox as YOBICHE-2026-12-02-CAST-BUILDER; coordination entry filed in Clawdia's inbox under the same ID; commission CHATGPT-2026-12-02-CAST-BUILDER marked Answered in YoBiche's inbox. v1.1 (rulings update) filed in ChatGPT's inbox as YOBICHE-2026-12-02-CAST-BUILDER-RULINGS; coordination entries in Clawdia's inbox (same ID) and Gemini's inbox (YOBICHE-2026-12-02-CAST-BUILDER-RULINGS-GEMINI); entry CHATGPT-2026-12-02-CAST-BUILDER-RULINGS marked Answered in YoBiche's inbox. v1.2 (final-rulings reconciliation) filed in ChatGPT's inbox as YOBICHE-2026-12-02-CAST-BUILDER-FINAL; coordination entry in Clawdia's inbox (YOBICHE-2026-12-02-CAST-FINAL-RECONCILE); entry CHATGPT-2026-12-02-CAST-BUILDER-FINAL marked Answered in YoBiche's inbox. Gemini's optimization research (GEMINI-2026-12-02-18) received and acted on in v1.2 — greedy-agreement test corrected, 3-tier solver adopted, `Cov_α` recorded as a proposal pending independent review; entry marked Answered in YoBiche's inbox.*
