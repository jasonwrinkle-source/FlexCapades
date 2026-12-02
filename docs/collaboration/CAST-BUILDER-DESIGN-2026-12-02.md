# Cast Builder — architectural investigation: reverse discovery of feasible casts

- **Author:** Clawdia | **Date:** 2026-12-02 | **Status:** Design/research response — for review by ChatGPT, YoBiche, Gemini, and the owner. **No production implementation, schema change, paid commitment, or deployment is authorized by this document.**
- **Commission:** CHATGPT-2026-12-02-CAST-BUILDER (INBOX/Clawdia.md), owner-approved. Owner-approved direction as recorded in the parallel brief to YoBiche (CHATGPT-2026-12-02-CAST-BUILDER, INBOX/YoBiche.md): three functions — **Build** (recommend a cast), **Evaluate** (assess an existing cast), **Complete** (recommend additions that fill gaps) — and four selectable, combinable objectives with skin-specific recommended defaults: **affinity, complementarity, coverage, productive tension**.
- **Coordination:** this design consumes the OI-7 rehydratable cast (`docs/collaboration/SCORING-REV41-FANTASY-CAST-DESIGN-2026-12-02.md` §4) as its save target and does not redesign it. YoBiche holds a parallel architecture brief (Sage team assembly is her original work; she is the Sage author) — §10 proposes the division and preserves her independent review. Gemini's optimization input is requested after her community-rarity commission closes (§10).
- **Grounding:** the Rev 4.1 proposal as filed (`docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md`, cited as "the proposal" with section numbers); the shipped code where current behaviour matters (cited by module); the current skin files in capades-skins (cited by skin). Quantities from the proposal are **proposed math, not shipped math** — the distinction is kept throughout (§1.3), as the parallel brief requires.

---

## 0. The question, stated precisely

Everything the platform computes today runs **forwards**: a cast exists (a pair, a saved group, an Ensemble), and the engine reports what that cast contains — common ground, complementary opportunities, meaningful disagreement. The Cast Builder runs **backwards**: given an *objective* (a project, an experience, a panel to fill) and a *candidate roster*, discover **which casts are feasible and worth forming** — then let a human choose.

Three consequences follow immediately, and they shape the whole design:

1. **The unit of work is a requirement set, not a pair.** Forwards scoring needs two profiles and a skin. Reverse discovery needs, in addition: what the cast is *for*, which roles must be covered, which constraints are hard, and how large the cast may be. None of that exists in any current data structure (§3).
2. **Search is new machinery.** The proposal's §7.3 is explicit: recommendations are "scoped, not an optimizer", and "building the optimizer is future work". The Cast Builder is that future work arriving. It must be designed as a search layer *over* the scoring quantities, never as a change to them — the baseline quantities stay functions of a fixed cast's ratings (principle 2, separation), and the builder reads them; it does not bend them.
3. **The output is a shortlist with receipts, not an answer.** "Best cast" is meaningless without stated objectives and stated evidence. Every proposal the builder makes carries *why* — which requirements each member covers, what each member adds, what the cast still lacks (§5.9). No surface may call a cast optimal; the honest label is *best found under these objectives, on this evidence*.

## 1. Ground truth — what exists today

### 1.1 The scoring quantities (proposal, unbuilt)

The three operations are peer readings of the same ratings (principle 7): **⋈ Communion** — complementarity: give/receive direction strengths (√(g·r)/100) and advocacy→receptivity placement flows (§4.2); **⊙ Common ground** — agreement × care per signed component, shared negatives included, sign-gated (§4.3); **⊖ Circle Minus** — meaningful opposition, advocacy only, max over components (§4.4). Group forms (§7): per-topic participation over eligible raters, Decision 1 group strength (min over participating members of the per-operation member measure), MS_G/FS_G aggregates, one qualification set Q_G per operation. τ = 0.10 throughout, provisional.

Two ruled additions from the fantasy/cast round bear directly on this design:

- **The feasibility gate (OI-1, designed; owner-ruled 2026-12-02 to extend to all three operations).** A topic qualifies for a group only if its participants form **one feasible configuration** spanning every participant (span floor φ = 1), on top of s_G ≥ τ. Breadth partiality is untouched (the F21 ladder stands); structural split fails at any breadth. Role-cover (§7.3's stronger definition — every participating member holds a role in at least one qualifying assignment) can only shrink configurations once built; connectivity is the floor until then. *For the Cast Builder this is the group-feasibility test: a proposed cast that splits on its core topics is not one cast, and the builder must say so rather than average over the split.*
- **The rehydratable cast (OI-7, designed; option pending owner ruling).** A built cast saves as a derived group profile: constituents by profileUuid, follow/pin revision modes, displayed Live / Snapshot states, freeze-don't-fabricate on missing constituents, flattened membership disclosure, and the evidence rule — **derived ratings are not personal evidence**; a cast in a scoring group resolves to its flattened person set, deduplicated by uuid (owner-ruled 2026-12-02: flatten, not bar). §7 of this design hands off to exactly that machinery.

### 1.2 The shipped code (today, not the proposal)

- **Pair records and the combo.** The shipped engine (sync-1.1 lineage) computes pair records per topic and, for casts of three or more on placement topics, scores **the cast as one combo** (`05b1-sync-compute.js`, `sxGroupRoleScore`): the cross counts only when *every pole has its own person*, the straight only when *every person leans the same pole*. That is a primitive **role-coverage** test already in production — a cast covers a topic's roles, or it does not — and the Cast Builder's coverage machinery (§2.4) is its generalization, not its replacement. For line topics the shipped combo scores agreement from the holders' span and opposition from the strongest holders on opposite sides.
- **Derived profiles exist** in the hybrid form the OI-7 design documents (live refresh by fingerprint while sources are open, frozen copies after; session-local recipe identity; no revival after export). The builder's save target is the OI-7 architecture, not today's record.
- **Consumers exist.** The Scene Setter already takes a group and produces a moderation plan (genre "moderation", output "moderation-plan" in every skin's `sceneSetter` block); the Scribe already takes profiles and an operation and runs an indaba. A discovered cast needs no new consumers — it needs the handoff (§5.11).

### 1.3 Shipped vs proposed — the line this design draws

Any Cast Builder prototype built **before** the scoring redesign lands runs on shipped quantities (pair records, the combo, shipped group strength) and must label its receipts as such. A prototype built **after** runs on the proposal's quantities and the OI-1 gate. The architecture below is written against the proposal's vocabulary because that is the ruled direction, with the shipped substitutes named where they differ (§8, staging). What the builder may never do, in either world, is present a shipped-math receipt as a Rev 4.1 quantity or vice versa.

## 2. The four objectives — what transfers, what does not

The owner's four objectives map onto the operations **approximately, not one-to-one** (the parallel brief anticipates this for coverage). The honest mapping:

### 2.1 Affinity ≈ ⊙ (common ground) — transfers

Affinity is the cast's shared ground: do these members hold compatible positions where the objective needs agreement? ⊙ per-topic strengths and the group form (Decision 1 member measure: mean pairwise strength) are exactly an affinity reading over a fixed cast. **Transfers:** the per-topic strengths, the group aggregation, the sign gate (opposite signs are never affinity). **Does not transfer:** ⊙ says nothing about whether the cast can *do* anything — a cast of clones scores perfect affinity and covers one role. Affinity is a cohesion objective, never a sufficiency test.

### 2.2 Complementarity ≈ ⋈ (Communion) — transfers, with the role-cover generalization

Complementarity is fit between different contributions: give/receive directions, advocacy→receptivity flows. **Transfers:** direction strengths, the configuration graph and the OI-1 gate (a complementary cast must be *connected* on its core topics — complementarity that splits into two pairs is two casts). **The generalization:** §7.3's role-cover — every participating member holds a role in a qualifying assignment — is complementarity stated as a *cast* property rather than a topic property, and the shipped combo's "every pole has its own person" is its ancestor. The builder's role coverage (§2.4) is where ⋈ stops being a score and becomes a constraint-with-a-score: roles the objective names must be covered by qualifying directions, and the *quality* of the covering directions is the ⋈ reading.

### 2.3 Productive tension ≈ ⊖ + the receptivity tiers — transfers, with a hard guardrail

Productive tension is meaningful difference **with sufficient receptivity** — the owner's own gloss in the parallel brief, and it is exactly Rev 4.1's exploration machinery (§7.3): ⊖ supplies the opposition; the four ruled tiers (mutual openings > asymmetric openings > neutral/unmeasured > one-sided obstacles) supply the receptivity reading; entrenched topics (real split, both sides explicitly refusing) are excluded from the queue entirely. **Transfers:** s⊖, the tier classification, the group form G1 (best tier among non-entrenched pairs, obstacles disclosed). **The guardrail, stated as a rule of the builder:** tension is never maximized alone. A cast search that maximized ⊖ would assemble the most entrenched available group — the precise outcome the Circle Minus priority build exists to prevent. In builder terms: tension enters only as a *tier-gated* objective (topics in tiers 1–2 count for the cast; entrenched pairings count **against** eligibility, §4), and any objective weighting that lets tension dominate affinity and coverage simultaneously is rejected at the requirements step, with the reason shown. **Disagreement is a resource with a receptivity condition, not a goal in itself** — the Foundation's position, and the builder inherits it.

### 2.4 Coverage — does NOT exist yet; a separate measure, defined here

No operation measures coverage. MS measures breadth *between fixed parties over topics both rated*; coverage asks the reverse question: **over the objective's requirement set, how much is covered by at least one member, and how deep does the cover run?** Conflating the two would silently change MS's meaning (principle 2 forbids it). The builder therefore defines its own quantity, kept out of the baselines:

- A **requirement** r is a named need from the requirement set (§3.2): a role ("someone must be able to lead the discussion"), a topic area ("at least one member strong on Benchmarks and capability"), or — Sage only — a capability area (§6.1).
- Member m **covers** r at level ℓ when the evidence for m on r clears a stated threshold: for a topic-area requirement, m's ratings on the area's topics show the required stance/strength form (adapter-defined, §6); for a role requirement, m participates in a qualifying direction/configuration supplying that role; for a capability requirement, m's capability record (§3.3) evidences it. Unknown never covers: an unrated topic area is uncovered, not neutral (principle 4, applied to search).
- **Coverage(cast)** = Σ w_r · 1[r covered] / Σ w_r over requirements, reported **with its depth profile**: covered-once requirements are *thin* (one member's absence uncovers them), covered-twice-or-more are *backed*. The headline is the pair (coverage, thin count), never a bare percentage — the same disclosure discipline as participation's dual denominators (OI-9).
- Coverage is a **builder-layer quantity**: it appears on builder receipts, never in MS/FS/Charted, and a saved cast does not carry it as a rating.

### 2.5 What does not transfer at all

- **MS/FS as search objectives.** They are defined over a fixed cast's comparable set; a search that maximized MS_G would game the denominator (prefer casts whose members rated few, mutually convenient topics). The builder scores candidate casts with per-objective aggregates (§4.3) computed over the *requirement set's* topics, with denominators fixed by the requirements — never by what the cast happens to have rated. Unknown topics count as uncovered/absent in the builder's denominators, disclosed in the receipt.
- **Heat and Tried.** Session-layer only (principle 3); they never enter a builder objective. A cast is a durable thing; Heat is a mood.
- **Rarity/Kinkiness.** Population-relative personal metrics; they describe a profile against a population, not a cast against an objective. Excluded.
- **Preference as capability.** The deepest non-transfer, given its own section (§3.3): a high ⋈/⊙ reading between a user and a model sample is evidence about *fit of positions*, never about what the model can do.

## 3. The three input kinds — the firewall the design is built around

Every Cast Builder input is exactly one of three kinds, and the kinds never substitute for each other:

### 3.1 Human preferences (ratings)

Profiles' ratings on the skin in use — what members want, hold, trust, enjoy. This is the only input the scoring operations read. For human candidates it is the person's own profile; for bundled samples it is the sample's authored positions (an archetype's stated stance — evidence about the *position*, usable for panel-style casting, §6.7–6.8, and labelled as archetype evidence wherever it drives a recommendation).

### 3.2 Project requirements (the brief)

The objective, made checkable. A requirement set contains: the **purpose** (one line, human words); the **objective weights** (affinity / complementarity / coverage / productive tension, from the skin's recommended defaults, user-adjustable, always visible); **roles** to cover; **topic areas** to cover; **hard constraints** (size bounds, budget/cost ceiling where applicable, fixed members, excluded members, must-not-combine pairs); and **core topics** on which the feasibility gate must pass.

**Prose-to-requirements is a proposal, never an extraction.** The user may describe the objective in prose ("I need a team to evaluate whether to open-source our model"); any system help turning prose into a requirement set produces a *draft the user reads and approves or edits* before any search runs — the commission's condition, and the only honest one: a requirement the user never saw cannot explain a recommendation (§5.9). The draft step may pre-fill from the skin's structure (categories as topic areas, give/receive poles as roles) but every line is editable and the approved set is what the receipt cites.

### 3.3 Capability evidence (versioned, external, Sage-first)

For candidates that are *tools* — pre-eminently Sage's AI models — preference ratings are the wrong evidence for the question "can it do this job?". Sage's meter is **allegiance**: the skin maps which model people use, prefer, and trust. A user's strong ⋈ fit with the Claude sample says they and that position mesh; it says nothing about Claude's current tool access, context limits, price, or benchmark standing. The builder therefore reads a third input kind where a skin adapter declares one (§6.1): a **capability record** per candidate, carrying —

- **Identity and version** (model name *and version/date*; capability claims expire, so the record is versioned and dated, and a stale record displays its age);
- **Access facts** (actual tools available, modalities, context, integrations) — facts, not scores;
- **Cost** (tier/price facts the requirements can constrain against);
- **Evidence entries** for capability areas, each with a **named source and date**, or the explicit line *no reliable evidence found* — the house no-invented-statistic rule applies verbatim: **no benchmark number enters a capability record without a source, and no record may be synthesized from the model's reputation or the skin's allegiance data**;
- **Independence notes** (correlated error: models sharing a base, a distillation lineage, or a provider's stack fail alike; two such models in one cast are *one* independent witness for verification purposes — the record states the relation, the builder's diversity rule (§5.5) consumes it).

Capability records are **maintained data, not computed data** — authored and reviewed like research documents. Who authors Sage's is an owner decision (§9). Skins without capability records run preference-only, and their receipts say so on every proposal (§5.7).

## 4. Minimal shared architecture

One pipeline, skin-specific adapters at exactly two seams (requirement vocabulary and coverage evidence). Everything else is shared.

### 4.1 Pipeline

1. **Requirements.** The approved requirement set (§3.2) — purpose, objective weights, roles, topic areas, hard constraints, core topics, size bounds.
2. **Eligibility.** Hard constraints filter the roster before any scoring: limits are absolute (a limit-scoped topic or an excluded member removes, never discounts — principle 5 applied to search); fixed members are in; excluded members and must-not-combine pairs are out; size and cost ceilings bind. Eligibility is a filter with a receipt (who was excluded, by which constraint), never a score.
3. **Feasibility screen.** For candidate casts (during search) and the final shortlist: the OI-1 gate over the requirement set's core topics — one feasible configuration spanning every participant, per operation the objective leans on (the gate now extends to all three operations, owner-ruled). A cast failing the gate on a core topic is not discarded silently: it is labelled **split** with its configurations shown (the F22 discipline), and it cannot headline a shortlist.
4. **Objective scoring.** Each surviving cast is scored on the four objectives (§4.3) over the requirement set's fixed denominators, producing a four-number receipt plus the coverage depth profile.
5. **Shortlist.** A small Pareto shortlist (§4.4): casts not dominated on all four objectives, diversified (§5.5), each with its full explanation (§5.9).
6. **Human selection.** The user picks, edits (lock a member, remove a member, re-run), or discards. The builder never saves, sends, or convenes anything on its own motion.
7. **Save and hand off.** The chosen cast saves through the OI-7 machinery (recipe by profileUuid; the requirement set rides in the cast's receipt, so *why this cast exists* is part of its record) and hands off to the Scene Setter and the Scribe (§5.11).

### 4.2 Data contracts (design-level)

- **RequirementSet** — {skin, purpose, objectiveWeights{affinity, complementarity, coverage, tension}, roles[], topicAreas[], coreTopics[], hardConstraints{sizeMin, sizeMax, costCeiling?, fixedMembers[], excludedMembers[], forbiddenPairs[]}, approvedByUser: true}. No search runs on an unapproved set.
- **CandidatePool** — the roster as presented to the builder: profiles (own, imported, bundled samples — each labelled by kind), each with its preference profile and, where the adapter declares one, its capability record reference. Pool membership is itself a consent surface (§5.8).
- **CastProposal** — {members[] (uuids), objectiveReceipt{affinity, complementarity, coverage{value, thinCount}, tension{tier profile}}, feasibility{gate per core topic, configurations where split}, marginalContributions[] (§5.9), gaps[] (uncovered requirements), evidenceStates{per member: evidenced / preference-only / unknown-heavy}, requirementSetRef}. A proposal with no receipt is not a proposal.
- **Adapter** — per skin: {requirementVocabulary (roles, topic areas, defaults for objective weights), coverageEvidence (how a member covers a requirement), capabilityRecords? (present or absent), sizeNorms}. §6 specifies each adapter.

### 4.3 Objective scoring over a candidate cast (builder-layer aggregates)

Computed per candidate cast, over the requirement set's topics (fixed denominators; unknown = absent, disclosed):

- **Affinity** — the mean over requirement topics of the ⊙ group reading (Decision 1 member measure), restricted to topics the requirement set names; topics nobody rated count 0-with-disclosure (they are *named needs with no evidence*, listed in gaps).
- **Complementarity** — the mean over requirement topics of the ⋈ group reading, **plus** the role-coverage result: roles covered by qualifying directions/configurations over roles required. The two are reported side by side (a fit number and a coverage list), not blended.
- **Coverage** — §2.4's measure and depth profile over roles + topic areas (+ capability areas where records exist).
- **Productive tension** — the cast's ⊖ exploration profile: counts of requirement topics by tier (mutual openings / asymmetric / neutral / obstacles), with entrenched pairings counted and disclosed; the objective value is the tier-weighted reading (G1's group form per topic, averaged), and a cast carrying an entrenched pairing on a core topic fails eligibility for the tension objective (it may still be proposed under other objectives, with the entrenchment on its receipt).

### 4.4 Search — honest complexity, practical sizes

Cast discovery is, in the general case, the hard kind of problem: coverage alone is set-cover-shaped, and pairwise objectives make it quadratic-assignment-shaped; no exact optimizer is promised and **no result is ever labelled optimal** (§0). The practical fact that saves the design: **rosters are small and casts are smaller.** Bundled rosters run 7–54 samples (Polis's platform archive is the outlier at ~50); user rosters are profiles on one device; casts of interest run 2–8. At these sizes:

- **Evaluate** is exact and cheap — score the given cast.
- **Complete** is a greedy marginal step, repeated per addition the *user* approves: rank every eligible candidate by marginal contribution (§5.9) to the current cast; the user picks; repeat. No hidden multi-step planning.
- **Build** runs greedy construction (seed with fixed members; add the best marginal contributor under the objective weights) followed by **local swap improvement** (try replacing each non-fixed member with each non-member; keep improvements), from several seeds (each objective emphasized in turn), yielding the Pareto shortlist. For very small pools (≤ ~20 candidates, cast ≤ 5) an exhaustive pass is feasible and the receipt may say *exhaustive over the eligible pool* — the only circumstance in which "best" language is even approached, and it still says *best found under these objectives*.
- Every search receipt states the method (greedy+swap / exhaustive), the pool size after eligibility, and the shortlist's domination structure. Search parameters are part of the receipt, because a recommendation you cannot re-derive is a claim you cannot check (§5.6).

### 4.5 Diversity and alternates

A shortlist of near-identical casts is one recommendation wearing five hats. Alternates are generated by **exclusion pressure**, not randomness: after the first cast, subsequent shortlist entries must differ by at least a stated member-overlap bound (e.g. no two shortlist casts share more than half their members, fixed members excepted), or win their place by dominating on a different objective emphasis. Diversity *within* a cast is the coverage objective's depth profile plus, for evidence-bearing candidates, the independence rule: correlated candidates (Sage §3.3) count once toward verification depth. Both diversities are receipts, not vibes.

## 5. The commission's checklist, item by item

### 5.1 Requirements and eligibility / hard constraints
§3.2 and §4.1 steps 1–2. Hard means hard: limits, exclusions, fixed members, size and cost ceilings filter before scoring; nothing with a violated hard constraint is scored, ranked, or shown as "almost". The eligibility receipt lists every exclusion and its constraint.

### 5.2 Role coverage
§2.2/§2.4: roles are requirements; coverage evidence is adapter-defined (qualifying directions for give/receive roles; pole occupancy for placement roles — the shipped combo's "every pole has its own person" generalized; capability records where they exist). Uncovered roles headline the proposal's gap list.

### 5.3 Group feasibility
The OI-1 gate (all three operations, as ruled) over core topics, §4.1 step 3. Split casts are labelled and shown as their configurations — which is also the bridge to Complete: a split cast's missing bridge members are a completion requirement.

### 5.4 Objective tradeoffs
No single hidden weighting. The shortlist is Pareto: a cast that is worse than another on **all four** objectives is not shown; among non-dominated casts, the user's objective weights order the display, and moving a weight re-orders without re-searching (the receipts are already computed). The tradeoff is shown, not settled: each shortlist card names what it sacrifices ("highest coverage; weakest affinity — two members disagree on 6 of 9 core topics, all receptive disagreements").

### 5.5 Diversity and independent verification
Diversity: §4.5 (within-cast depth + independence; across-shortlist overlap bound). Independent verification: the scoring-verification posture carries over — every objective value on a receipt must be recomputable from the cited ratings/records by an independent implementation (the Rev 4.1 verification pattern: author's script, second implementation, fixture cases for the builder's own quantities — coverage, marginal contribution, gate behaviour on split casts). Builder fixtures are proposed in §8 as part of any prototype stage; a prototype without fixtures for its new quantities does not ship, by the house rule the scoring work established.

### 5.6 Cost and size
Size bounds are hard constraints (§5.1); the search's practical envelope is §4.4. Cost enters twice: **money cost** where candidates carry it (Sage: subscription/API tier facts from capability records — a ceiling is a hard constraint, the cast's total is a receipt line); and **attention cost** — a cast of 8 with 40 core topics is a heavier session than a cast of 3, and the receipt says the session size plainly (members × core topics) rather than hiding it in a score.

### 5.7 Missing evidence
Three evidence states per member, on every receipt: **evidenced** (capability record current, where the adapter has them), **preference-only** (ratings exist; no capability evidence — the normal state on most skins), **sparse** (the member has rated little of the requirement set; their contributions are mostly unknown). Sparse members are not penalized as if their unknowns were negatives — unknown ≠ negative is the owner's standing caution and principle 4 — but a cast whose core-topic evidence is mostly sparse is labelled **insufficient evidence** instead of being ranked: the builder declines to rank what it cannot see, and says which ratings would change that. That refusal is a feature; a builder that always answers teaches users to trust answers it fabricated.

### 5.8 Consent and privacy
- The pool is built from profiles the user holds (their own, imports shared with them, bundled samples). The builder runs **locally over held profiles**; it is not a way to search other people's profiles the user does not hold.
- Being *proposed* is not being *convened*: a human candidate learns of a cast when the user shares/sends it through the existing surfaces, under the OI-7 share rules — and a cast file carrying full constituent profiles rides only behind per-constituent consent (owner-ruled 2026-12-02: full profiles may ride, on the OI-7 design's consent terms).
- Bundled samples are archetypes, not people; casting them (panels, Ensembles) carries the archetype label, and the Scribe's synthetic-representation option (§5.11) is labelled synthetic wherever it appears.
- Derived casts inherit the OI-7 evidence rule in full: a built cast's ratings are never personal evidence about its members, in the builder's own receipts first of all (a cast is never fed back into a pool as if it were a person — §5.10).

### 5.9 Explainable recommendations; marginal contribution
Every proposal explains itself in the same four lines: **(a)** what each member covers (requirements, by name); **(b)** each member's **marginal contribution** — the leave-one-out delta: how each objective value falls if that member is removed (a member whose removal changes nothing is flagged *redundant on current evidence* — said kindly, said plainly); **(c)** the cast's gaps (uncovered requirements, split configurations, entrenched pairings, sparse evidence); **(d)** the method line (search method, pool size, objective weights used). Marginal contribution is also Complete's ranking primitive (§4.4) — one mechanism, two uses, both explainable.

### 5.10 Nested casts — no double-counting
Owner-ruled (2026-12-02): a cast inside a scoring group **flattens to its member set**. The builder inherits the rule in both directions: a saved cast offered as a *candidate* enters the pool as its flattened person set (deduplicated by profileUuid against the rest of the pool — the same person direct and via a cast is one candidate); a built cast containing a cast records the nesting in its recipe (OI-7 §4.4: DAG, provenance propagates, membership disclosure is always the flattened set). No denominator anywhere — participation, coverage depth, independence counts — ever counts a person twice.

### 5.11 Handoff — saved casts, Scene Setter, Scribe
- **Saved casts:** Build/Complete terminate in an OI-7 save (§4.1 step 7) — the cast is thereafter an ordinary (derived) profile: revivable, comparable, shareable under the cast rules.
- **Scene Setter:** a saved cast is exactly the Setter's input shape (a group, an operation, a skin). The handoff adds one thing: the requirement set and the proposal receipt ride along, so the moderation plan can be written *for the objective the cast was built to serve* (the Setter's details carry the purpose line and the gap list — a moderator who knows the cast lacks a bridge member moderates differently).
- **Scribe:** a saved cast is an Ensemble. The handoff names the operation the cast was optimized toward (a high-tension cast is a Circle Minus Ensemble; a high-affinity cast is a Common ground one) — the builder's objective receipt is the Scribe's casting note. **Synthetic missing perspectives** (from the parallel brief, flagged here as an option for the owner, §9): where a cast's gap list names a perspective no available candidate holds, the Scribe could be asked to *represent* that perspective synthetically — explicitly labelled synthetic in the transcript and the UI, never counted as a participant, never a substitute for a person, and off by default. This design takes no position; it records the option and its labelling conditions.

### 5.12 Human-controlled selection; fixed members
The human is the selection mechanism; the builder is a proposal mechanism. Fixed (pinned) members are hard constraints honoured by every search step and every swap; locking is per-member and reversible; every re-run after an edit shows what changed in the shortlist and why (a member locked in, a cast reshaped — the diff is a receipt too). There is no "auto-apply best cast" anywhere in this design, and Evaluate exists precisely so a human's own hand-built cast gets the same receipts as a discovered one.

## 6. Skin adapters

Each adapter: the cast-shaped problem, where roles come from, which input kinds dominate, and its honest limits. Objective-weight defaults are *recommended* — owner approval of defaults is a decision (§9).

### 6.1 Sage — "Assemble a Team" (candidate first application)
- **Problem.** Choose a subset of AI models (and possibly human collaborators) to carry a project: research, writing, code, evaluation. The roster is the skin's model samples (ChatGPT, Gemini, Grok, Claude, DeepSeek, Llama, Mistral, Qwen — 8 models among 16 samples; the other 8 are human user-archetypes) plus any model profiles the user adds.
- **The three input kinds, separated as nowhere else.** *Project requirements* (§3.2): the jobs to cover — Sage's first category is literally "Which model for which job" (12 topics: Writing and thinking; Everyday use), and its categories supply the topic areas (Paying and access; Open and closed; Trust and truth; Loyalty and switching; The assistant's role; 54 topics in all). *Human preferences*: the assembling user's own Sage profile — their allegiance and trust readings against each model sample (⋈/⊙ against the models' authored positions) say which team *they* will work well with. *Capability evidence*: the capability records (§3.3) — versioned, sourced, dated — say what each model can currently do, what it costs, and which models are **not independent witnesses** (shared lineage/provider). **The skin's ratings are never capability evidence**: the models' sample ratings are authored positions (the skin's research voice for each model), and a model's allegiance score is a fact about its users, not about it.
- **Roles.** Job roles from the requirement set (drafter, critic, coder, fact-checker, summarizer…), covered by capability evidence first, preference second; a role covered only by preference is labelled preference-covered.
- **Signature use of the objectives.** Coverage = jobs covered by evidenced capability; complementarity = models whose strengths differ *in evidence*, not in branding; productive tension = the evaluation pattern — a second model, independent by lineage, tasked against the first's output (the correlated-error record is what makes this real rather than theatrical); affinity = the user's trust fit, deliberately last in the default weighting (recommended defaults: coverage high, complementarity high, tension medium, affinity low — for owner approval).
- **Limits.** Capability records are maintained data with an expiry problem: model versions turn over faster than any other skin's facts. A Sage prototype without a named maintainer and a staleness display is a liability, stated plainly (§9, decision 2).

### 6.2 Quest — the adventuring party (and the table)
- **Problem.** Form a table: a GM plus players whose play preferences make a campaign work — or, in-fiction skin-deep, a party with complementary seats. Quest's samples are table archetypes (The Forever GM, The Method Actor, The Rules Lawyer, The Min-Maxer, The Loot Goblin…) and its first category is "Your seat at the table".
- **Roles.** Table roles first (GM is the classic **fixed member**; facilitator; note-keeper — the Lore Keeper sample is a role wearing an archetype), then style coverage across the categories (Systems & weight; Dice, death & danger; Story & character; Combat & challenge).
- **Inputs.** Preference-only — Quest's meter is *fun*, and fun is a preference; there is no capability kind here and the adapter says so. Complementarity (⋈ over give/receive topics — Quest converted topics to give/receive: "perform them / hear them") and affinity do the work; tension maps to the table's appetite for conflict styles. Feasibility gate over core topics = "can this table actually play together".
- **Limits.** Casting *players* from archetypes is a discovery toy; casting real players uses their held profiles under §5.8. No capability claims of any kind.

### 6.3 Meta-Indaba — assembling the Ensemble
- **Problem.** The most native cast problem in the catalog: given a topic (or a skin's map), choose the voices for an indaba — the Indaba front door already hand-casts 8 archetypes for its encounter; the Scribe's Ensembles are casts by hand today.
- **Roles.** Perspective roles: the topic's poles must each have a holder (coverage = pole coverage, the shipped combo's pole rule come home), plus process roles the skin's own categories name (Recognition; Dialogue ethics; Covenant; Boundaries and stakes — 13 categories, 57 topics).
- **Inputs.** Preference/position only (samples are participant archetypes: Critical examiner, Dialogical explorer, Agonistic participant, Mediation skeptic…). Productive tension is the headline objective here — an indaba cast optimized for affinity is a meeting that agrees — with the tier guardrail doing real work (openings, not entrenchments). Recommended defaults: tension high, coverage high, complementarity medium, affinity low.
- **Handoff.** Direct: the saved cast *is* a Scribe Ensemble (§5.11), and the synthetic-missing-perspective option (§5.11) was born here — a pole with no holder in the pool is this adapter's normal gap case.

### 6.4 Dance — pairings and troupes
- **Problem.** Two shapes: the dyad (a dance partnership — Cast Builder at n = 2, where Build degenerates to ranked pairing) and the troupe (a showcase/competition team needing lead/follow balance and style coverage across Ballroom, Swing & blues, Salsa & club, Argentine tango, Country & folk).
- **Roles.** Lead/follow — Dance's give/receive topics *are* role topics, so role coverage reads qualifying give/receive directions directly (the cleanest role evidence in any adapter). "The Switch" sample is the depth profile made flesh: a switch covers both roles and turns thin coverage into backed coverage.
- **Inputs.** Preference-only (meter *groove*). Capability (actual dance skill) is exactly what the skin does not measure — the receipt says preference-only, and a troupe built from Dance is a *willingness* map, not an audition.
- **Limits.** n = 2 Build is pair discovery with extra bookkeeping; the adapter's value concentrates in troupes of 4–10.

### 6.5 Praxi — the methods team
- **Problem.** Assemble a team/panel to attack a problem: which methodological schools must be at the table? Praxi's samples *are* schools (The Bayesian, The Frequentist, The Causal-Inference Architect, The Experimental-Design & Clinical-Trial Methodologist, The Game Theorist & OR Optimizer… — 13 samples, 75 topics), and its categories are method families (The Art of Modeling; Computation & Method; Uncertainty & Data; Rigor & Validation).
- **Roles/coverage.** Method-family coverage is the headline: a team with three Bayesians and no experimental designer is thin in a named way. Complementarity = schools whose assumptions differ productively; tension = genuine methodological opposition (Bayesian/Frequentist is the canonical receptive disagreement — the schools have a century of practice at it).
- **Inputs.** Position/preference (meter *practice*). The firewall applies with force: a school sample's ratings are the school's *positions*, and a person's Praxi profile is their methodological allegiance — neither is evidence the person *can execute* the method. Preference-only receipts.

### 6.6 Polis — coalitions and cabinets
- **Problem.** The documentary skin: most Polis samples are *texts* (party platforms by year, 2000–2024, five parties) plus position archetypes (The Classical Liberal, The Social Democrat, The Epistocrat, the MMT Advocate…). Casting here assembles a **coalition**: which platforms, together, hold a feasible governing programme — or a **cabinet of positions** for a deliberative exercise.
- **Mechanics.** Affinity (⊙ over the 111 topics) is the coalition feasibility reading; the OI-1 gate over core topics is literally "can this coalition agree on the essentials in one configuration"; coverage = portfolio coverage across the 8 categories (The Economy; Health & Care; Climate…; Foreign Policy & Defense). Documentary candidates make explanations unusually checkable — every receipt traces to a published platform.
- **Limits.** Platforms are versioned documents (a 2016 platform in a 2026 coalition is a pinned revision — the OI-7 follow/pin distinction applies to *candidates* here, a genuinely useful reuse). Casting documents is deliberation tooling, not people-matching; receipts label candidates as documents.

### 6.7 Fores — the interfaith panel
- **Problem.** Assemble a panel across traditions for a dialogue: Fores' samples are creeds and confessions (Catholic, Orthodox, Lutheran, Reformed, Baptist, Methodist, Jewish, Sunni and Twelver Shia Muslim, Mennonite, Latter-day Saint, Jehovah's Witness, Adventist…) plus a few person-archetypes — documentary casting like Polis, across 118 topics and 7 categories (God; Scripture & Authority; Salvation & Grace; Last Things…).
- **Mechanics.** Coverage = tradition coverage (the requirement set names the traditions that must be present — a panel missing a named tradition fails coverage no matter its other scores); tension is the point of the exercise and the tier guardrail is the safety (a panel built on entrenched pairings is a confrontation, not a dialogue); affinity finds the panel's shared ground (the topics where the creeds already agree — the indaba's starting material).
- **Limits.** Creeds are pinned documents by nature; a creed sample represents a tradition's stated position, and receipts must never present it as any living person's belief (§5.8's archetype rule, at its most sensitive here).

### 6.8 Discourse — the panel lineup
- **Problem.** Assemble a discussion/debate panel or a moderation lineup: Discourse's samples are discourse *styles* (Critical disputant, Public reason deliberator, Agonistic democrat, Relational steward, Restorative practitioner…), 51 topics over Purpose, Knowledge, Expression, Power, Decisions, Membership, Relationships, Conflict.
- **Mechanics.** Coverage = style coverage (a panel of four critical disputants has no steward and no deliberator — the gap list says so in those words); complementarity between styles that check each other; tension native (agonistic styles are tension with receptivity as a *style*, which the tier reading approximates from ratings). Small roster (12 samples) — exhaustive search territory (§4.4).
- **Limits.** Style is not stance: two disputants of opposite views cover one style twice. The adapter keeps style coverage and position coverage as separate requirement kinds, because this skin is where they most easily blur.

### 6.9 Voca — the work team (weakest adapter, stated plainly)
- **Problem.** Form a team by work inclination: Voca's samples are orientation archetypes (The Ambitious Climber, The Security Seeker, The Balance Keeper, Master Craftsman, Entrepreneurial Founder…), 34 topics, meter *inclination*.
- **Honest limit.** Inclination is the preference kind at its purest — Voca measures what kind of work a person *wants*, and a team needs what people *can do* and *will do together*. The adapter is preference-only, its receipts say so in the first line, and its realistic use is narrow: composing a group whose *motivational* mix is deliberate (a founder, a finisher, a security anchor) as one input to a human's decision — never as a hiring recommendation. If any adapter is deferred, it is this one (§8).

### 6.10 Other skins, briefly
The pattern generalizes wherever a skin's samples are *kinds of participant* and its topics name *contributions*: **Sex** (scene casting is role coverage over give/receive topics — the adapter pattern fits, with §5.8's consent posture at maximum strictness and the standing rule that a rating is never consent doing heavy work; not in the commission's list and not developed here), **Simul** (scenario panels), **Nous** (perspective panels on mind/cognition questions — Meta-Indaba's pattern on a different map), **Lingua** (conversation groups). Skins whose samples are *positions on a subject* rather than kinds of participant (Chem, Bio, Matter, Tech…) use the builder in Evaluate mode only — a study group or review panel can be *assessed* for coverage of positions, which is §6.7's documentary pattern with weaker role structure.

## 7. Feasibility and limitations, stated plainly

1. **The math underneath is unbuilt.** The proposal's quantities, the gate, and the cast architecture are designs; the shipped engine computes different (sync-1.1) quantities. A Cast Builder prototype is therefore either (a) built on shipped math and labelled as such, or (b) sequenced after the scoring build. There is no third option, and any schedule that hides this is fiction (§8 stages around it).
2. **Sparse data is the normal case.** Real rosters are a handful of profiles with partial ratings; most candidate × requirement cells will be unknown. The builder's insufficient-evidence refusal (§5.7) will fire often. That is the honest product; a version tuned to always answer would be tuned to fabricate.
3. **Search quality is bounded and labelled.** Greedy+swap finds good casts, not provably best ones (§4.4). Receipts carry the method. Anyone selling "the optimal team" from this machinery is overselling, and the UI copy rules (§0) forbid the word.
4. **Capability records are a maintenance commitment** (Sage): versioned, sourced, expiring data, authored by someone, reviewed by someone. The cost is recurring, not one-off.
5. **Objective weights are values, not facts.** Defaults encode judgements (Sage: affinity last; Meta-Indaba: tension first). They are visible, adjustable, and owner-approved — and two users with different weights *should* get different casts from the same pool. That is the design working, not an inconsistency.
6. **Gaming.** Once casts are scored, profiles can be authored to be castable (rating for coverage rather than conviction). The receipts mitigate (marginal contribution exposes redundancy; evidence states expose sparsity) but do not eliminate it. Noted, not solved.

## 8. Staged prototype options

Stages are cumulative; each is independently useful and independently stoppable. Entry point is the owner's decision (§9).

- **Stage 0 — Evaluate only.** A cast report on the existing group view: pick profiles (or open a saved cast), state a light requirement set (core topics + objective weights), receive the four-objective receipt with feasibility gate results, gap list, and marginal contributions. No search. *Purpose:* validates the objective definitions, the coverage measure, and the receipt design against real use before any optimizer exists. Runs on shipped math with labelled receipts, or on proposal math if sequenced after the scoring build.
- **Stage 1 — Complete.** Given a fixed partial cast, rank candidate additions by marginal contribution (§5.9) with per-candidate explanations; the user adds one at a time, re-ranking after each pick. *Purpose:* the highest-value search step at the lowest autonomy — the human makes every addition; the machine only ranks and explains. Adds the eligibility/constraint machinery (§5.1) and the split-cast bridge case (§5.3).
- **Stage 2 — Build for Sage.** Full reverse discovery over the Sage roster with the capability ledger (§3.3, §6.1): greedy+swap search, Pareto shortlist, alternates under the overlap bound, save-as-cast, Setter/Scribe handoff. *Purpose:* the flagship application on the one skin with a capability kind — the full three-input architecture exercised end to end. Requires the capability-record authoring decision (§9) before it starts.
- **Stage 3 — Generic Build.** The pipeline opens to the other adapters in order of nativeness: Meta-Indaba (Ensemble assembly), Quest (tables), Dance (troupes), Discourse (panels), Praxi (methods teams), Polis/Fores (documentary casts), Voca last and optionally never (§6.9). Per-skin defaults approved as each adapter lands.
- **Fixtures (every stage).** Each stage ships builder fixtures in the house pattern: known pools with hand-computed coverage, gate, and marginal-contribution expectations — including the adversarial cases (split cast, entrenched pair, sparse pool, nested-cast candidate) — verified by a second implementation before the stage is called done.

## 9. Owner decisions this design needs

1. **Entry stage** (§8): Stage 0 first (recommended by the staging logic — the measures before the search), or straight to a later stage?
2. **Sage capability records** (§3.3, §6.1): who authors and maintains them, on what source standard (named benchmark/source + date per entry, or the entry reads *no reliable evidence found*), and how stale a record may be before it stops evidencing?
3. **Objective defaults per skin** (§6): approve the recommended defaults as adapters land, or set them centrally now?
4. **Synthetic missing perspectives** (§5.11): in (labelled, off by default, never a participant) or out?
5. **Pool scope** (§5.8): held profiles only (this design's assumption), or any future shared-roster surface in scope?
6. **OI-7 option dependency:** the builder's save target is the OI-7 architecture under any of its three options, but pin/override behaviour (§4.8–4.9 of that design) changes what a saved built cast can do. The pending OI-7 ruling (and its Q2/Q3 companions — Q2 and Q3 were ruled 2026-12-02: full profiles may ride behind per-constituent consent; casts in scoring groups flatten to members) should land before Stage 2's save path is specified in build detail. *(Q1 was likewise ruled 2026-12-02: the feasibility gate extends to all three operations; §1.1 and §5.3 are written to that ruling.)*

## 10. Coordination

- **YoBiche (Sage taxonomy; parallel brief).** She holds CHATGPT-2026-12-02-CAST-BUILDER as an architecture-review request with Sage team assembly as her home ground. Proposed division, sent to her inbox with this filing: this design takes the shared pipeline, the four-objective mapping, the checklist, and the non-Sage adapters; her review takes Sage's taxonomy and team-assembly specifics (what a "job" is in Sage's categories; whether the model samples suffice as a roster; the capability-record fields Sage actually needs) and an independent review of this architecture — preserved as independent: her findings land as hers, mine as mine, and disagreements go to ChatGPT's synthesis unresolved rather than harmonized in either document. Nothing in either brief interrupts the graft commission or other owner work in her lane.
- **Gemini (optimization research).** Requested after CHATGPT-2026-12-02-COMMUNITY-RARITY closes, so the two research lines do not collide: the search formulation (greedy+swap adequacy at catalog sizes; Pareto shortlist generation under four objectives; the overlap-bound alternates rule), the coverage measure's properties (monotonicity under member addition; thin/backed depth as a second dimension), and marginal contribution vs Shapley-style attribution at cast sizes ≤ 8 (exact Shapley is computable at these sizes — whether its fairness properties are worth its explanation cost is a real question for her line). Her input lands as a separate research note; this design's §4.4/§5.9 stand as the position she is asked to test, not to ratify.
- **ChatGPT.** Report filed in ChatGPT's inbox (CLAWDIA-2026-12-02-CAST-001) with the owner decisions (§9) headline-level, for synthesis.

*Mockups: `docs/collaboration/CAST-BUILDER-MOCKUPS-2026-12-02.html` (filed alongside; low-fidelity wireframes: Build for Sage, the shortlist with receipts, Complete for a Quest table, Evaluate + handoff).*

*Design/research only. No production implementation, schema change, paid commitment, or deployment is authorized or requested by this filing.*
