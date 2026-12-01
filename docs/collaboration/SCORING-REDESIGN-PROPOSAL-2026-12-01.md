# Scoring redesign — proposal (sync-2.0)

- **Author:** Clawdia, 2026-12-01, under commission CHATGPT-2026-12-01-SCORING-REDESIGN (owner-authorized proposal and tests, **not** production implementation).
- **Evidence base:** `GROUNDWORK.md` (same workspace) — the commission summarized, the current engine ("sync-1.1") documented formula by formula from the code on main, a 28-row gap map, and the fixture-relevant facts. Every "current engine" claim below traces to it.
- **Standing instruction honoured:** conflicts are reported, not silently resolved. §11 lists every owner decision this proposal needs, numbered. Where the commission and a standing owner ruling collide, both are stated and neither is adopted (§11, Decision 1).

## 0. Naming — read this first

The commission's terms and the code's terms collide. This proposal uses the commission's terms throughout:

| Proposal term | Meaning here | Current code term | Current code meaning (different!) |
|---|---|---|---|
| **Charted** | Evidence/coverage only | Charted (ring outer) | Weighted mean of rated-ness **plus flag sums**, kinkiness-weighted, Heat-sensitive |
| **MS** | Breadth: qualifying ÷ comparable | MS headline | Per-topic member-symmetry GeoMean incl. marks, averaged |
| **FS** | Strength: weighted mean strength over qualifying topics | KF ("Kink Factor") | Weighted mean of GROUND×FIT entries over **all** shared topics |
| **Personal factor** | Open — see §8 and Decision 5 | Personal Kink Factor (ring inner) | Signed-max flank + flag sums, kinkiness-weighted, Heat-sensitive |

## 1. Design principles

1. **Compatibility discovery, not relationship-success prediction.** The numbers describe shared ground and opportunity in the ratings; user-facing copy must not promise more (§12).
2. **Separation.** Breadth (MS), strength (FS), evidence (Charted), and receptivity are four different quantities, computed from different inputs, displayed distinctly. No quantity borrows another's inputs.
3. **Baseline purity.** Baseline quantities (Charted, MS, FS, receptivity aggregates) are functions of ratings, hierarchy, and Favorite-as-weight only. **Heat, kinkiness, Tried, and Fantasy never enter a baseline.** Heat lives in the session layer (§9); kinkiness is excluded pending credible data (§3.3); Tried/Fantasy are contextual annotations (§3.4).
4. **Unknown ≠ neutral ≠ zero-match.** An unrated topic is absent evidence. An explicit 0 is a rating (evidence, and a position). A comparable topic with no qualifying strength is a real 0% breadth contribution. "No evidence" and "no matches" are different UI states (§5.3).
5. **Limits are absolute.** A limit-scoped topic (topic or any ancestor) is excluded from every numerator *and* every denominator, for every quantity, and the exclusion is disclosed in coverage counts. No score overrides a limit.
6. **No fabricated data.** No inferred receptivity, no global openness, no third ring on skins without receptivity data, no statistic without a source.

## 2. Inputs and rating states

Per profile P and topic t, the engine reads the stored rating in any current form (bare number; {give, receive} + appetites; placement {advocacy, receptivity} pole maps with intensities; {line} per flank; pole vectors). A component (flank, pole map, line) is **known** iff present in storage; an explicit 0 is known. A topic is **rated by P** iff any component is known. This is the groundwork's rated-ness definition 1, adopted for *all* baseline purposes — the Heat-dependent ε rated-ness (definition 2) is retired from baselines.

Per operation, a topic's **comparable components** are: ⋈ — give/receive flanks, or advocacy→receptivity placement flows; ⊙ — signed components (give, receive, poles, line); ⊖ — signed components (advocacy-based for stance topics; give/receive are *not* advocacy and are treated under their own flank semantics, §4.3).

## 3. Weights

### 3.1 Hierarchy (retained)

share(t) = 1 / (nBranches · nParentsInBranch · nMembersOfParent), exactly as `sxTopicShares` computes today. This is the guard against taxonomic granularity bias: a branch split into many topics does not outweigh a branch with few.

### 3.2 Favorite (new mechanism)

fav(t, pair) = **1.25** if either member has t favorited (scope-resolved topic → subcategory → category, exactly as today; an ancestor Limit cancels Favorite, exactly as today), else 1. Applied **once** — two scopes or two members never stack it. The multiplier enters the topic's weight for both MS and FS, in numerators and denominators alike (a favorited non-match therefore *lowers* MS slightly — significance cuts both ways, as the commission directs). The value 1.25 is a proposal; the commission leaves the exact bonus open (Decision 3).

w(t) = share(t) × fav(t). Weights are used relatively (every aggregate is a ratio), so no normalization constant is needed.

### 3.3 Kinkiness (excluded from baseline)

The current weight multiplies share by (1 − popularity), with popularity resolving skin-file score → O6 blended-by-label → built-in priors → none. The blended layer keys off topic *labels* shared across skins, and the aggregate's representativeness for the stance skins is unverified. Per the commission ("no rarity weighting without credible data"), **baseline weights carry no kinkiness factor**. Kinkiness may return as a session-layer or display option if its data earns it (Decision 4).

### 3.4 Tried and Fantasy (contextual, never numeric)

Tried and Fantasy add nothing to any baseline quantity. Fantasy keeps one behavioral role, disclosed: on the ⋈ (activity) reading, a topic fantasy-marked by either member is set aside from the comparable set (it is not an activity opportunity yet) and counted in coverage as *fantasy-set-aside*; on the ⊙/⊖ (discussion) readings it remains comparable. Tried is display context only.

## 4. Per-topic strengths

All strengths s(t) ∈ [0, 1]. τ (qualification threshold) = **0.10** throughout (Decision 2).

### 4.1 Bow-tie ⋈ — complementary opportunities

*Give/receive topics.* For each direction, with giver value g and receiver value r (0–100 scale as stored): if g > 0 and r > 0, direction strength = √(g·r)/100; otherwise the direction offers no opportunity (a non-positive receiver value is an aversion, not an opportunity; a non-positive giver value is no offer). **Shared aversion is never an opportunity.** s⋈(t) = max over the two directions.

*Placement (advocacy/receptivity) topics.* Direction flow A→B = (Σ_k advA_k⁺ · recB_k⁺) / (10000 · nPoles) × nPoles — i.e. the existing deliberative dot product, capped at 1; for multi-pole topics the sum is normalized by pole count (§4.4). Direction strength = √(flow) is *not* applied here — the dot product of two 0–100 vectors is already a geometric-style combination; s⋈(t) = max(flow A→B, flow B→A), capped at 1. (The groundwork notes these flows are computed today and feed nothing; this adopts them.)

*Appetites/intensities.* Where a flank carries an appetite (intensity), the direction strength is scaled by the existing relevance factor min|appetite|/100 when both appetites are known and same-signed; opposed or zero appetites zero the direction. Where appetites are unknown, no scaling (unknown appetite is not zero appetite).

### 4.2 Circle-dot ⊙ — common ground, including shared negatives

Per comparable signed component c with values a, b: agreement_c = 1 − |a − b|/200; care_c = √(|a|·|b|)/100. Component strength = agreement_c × care_c. s⊙(t) = mean over the topic's comparable components (give and receive; each pole over the union of keys, missing = 0; the line). Consequences by construction: identical strong positions score high; **shared negatives score as common ground** (−80, −80 → agreement 1 × care 0.8 = 0.80); shared explicit neutral scores 0 (agreement 1 × care 0) — neutral is evidence, not ground; opposites score low but not zero unless one side is neutral.

### 4.3 Circle-minus ⊖ — meaningful opposition

Per comparable signed component: opp_c = min(|a|, |b|)/100 if a·b < 0, else 0. s⊖(t) = max over components. **Advocacy only, for stance topics**: receptivity never enters ⊖ — not as a factor, not as an amplifier. The current engine's unreceptivity amplifier (a manufactured feud ≥ 0.2 from missing/zero receptivity when both advocacy intensities exceed 25, commented "Spec Part 1.4") is **removed by this design**; the override of that earlier spec is named here so the owner rules with both documents in view (Decision 6). A topic qualifies as meaningful opposition when s⊖(t) ≥ τ; min() already guarantees both sides hold their positions at least that strongly.

### 4.4 Multi-pole normalization

All dot-product sums over poles are divided by the number of poles involved (pairwise cross sums by (n−1) ordered-pair scaling is *not* used; the proposal normalizes cross = (Σ_{i≠j} a_i⁺b_j⁺)/(10000 · nPoles), capped at 1). The current engine's unnormalized sums saturate at 1 as pole counts grow (fixture F18 reproduces a raw sum of 3.0); the agreement path (§4.2) is already normalized and is retained as-is.

### 4.5 Line geometry

A trilinear-line topic contributes its single line scalar as its one signed component in §§4.2–4.3. (⋈ does not apply to line topics — a spectrum position is not a complementary role; the current engine's agreement-based Play entries for line topics are retired.)

## 5. Pair aggregates

### 5.1 Sets

Comparable set S_op = { t : rated by both members in a form the operation reads, not limit-blocked for either member, and (for ⋈ only) not fantasy-set-aside }. Qualifying set Q_op = { t ∈ S_op : s_op(t) ≥ τ }.

### 5.2 Equations

- **MS_op = Σ_{t∈Q} w(t) / Σ_{t∈S} w(t)** — breadth among comparable topics. If S is empty, MS is *unavailable* (not 0).
- **FS_op = Σ_{t∈Q} w(t)·s_op(t) / Σ_{t∈Q} w(t)** — strength conditional on qualifying, weighted arithmetic mean, never diluted by non-qualifying topics. If Q is empty, FS is *unavailable* (not 0).
- Displayed as whole percents, rounded as today; the underlying values are exact fractions.

### 5.3 Unavailable vs zero — exact UI semantics (proposal)

- S empty → headline shows **"—"** with the caption **"Not enough shared ratings yet"**.
- S non-empty, Q empty → MS shows **0%**, FS shows **"—"** with the caption **"No qualifying matches in what you've both rated"**.
- Otherwise both show percents. The two captions are distinct strings; no state renders FS as 0%.

### 5.4 Coverage (pair)

Coverage reports raw counts, as today: each member's rated count and % of catalog; shared count; one-sided count; limit-blocked count; fantasy-set-aside count (⋈). Counts are unweighted by design — coverage is a census, not a score.

## 6. Charted (evidence)

- **Personal:** Charted(P) = |{ t : rated by P }| / |C ∖ L_P|, where L_P is P's limit-scoped topic set (limits leave the denominator too — settling the current inconsistency in favour of exclusion, disclosed here; Decision 7). Explicit neutral counts. No weights, no marks, no Heat.
- **Pair:** mutual coverage = |{ t : rated by both }| / |C ∖ (L_A ∪ L_B)|, shown alongside each member's personal Charted.
- **Group:** per-topic evidence e(t) = (members who rated t)/(members); group Charted = mean of e(t) over the catalog (attendance without unanimity). **Joint-evidence coverage** = |{ t : rated by ≥ 2 members }| / |C ∖ ∪L| — the comparable-evidence measure, so one keen member cannot masquerade as group evidence.

## 7. Groups (3+; and pairs as the n=2 case)

### 7.1 Per-topic participation

For topic t and cast M: the **raters** R(t) = members who rated t (and are not limit-blocked on t). If |R(t)| < 2, t is not comparable for the group. A rater **participates** on t under an operation if they take part in at least one qualifying configuration on t within the cast (for ⋈: at least one direction with another rater clears τ; for ⊙/⊖: their pairwise strength with at least one other rater clears τ). participation(t) = participants / |R(t)| — the unknown-denominator question is settled by *raters*, not by cast size (Decision 8 states the alternative).

Group topic strength s_G(t) is **Decision 1** (§11): this proposal computes fixtures under both the owner's standing construction and a configuration-native candidate, and adopts neither.

### 7.2 Group aggregates

Comparable and qualifying sets as in §5 with participation folded in: a topic qualifies for the group when participation(t) ≥ 1/2 **and** s_G(t) ≥ τ (a majority-participation floor, proposed). MS_G and FS_G use the §5.2 forms over group-comparable topics. **Pair identity:** at n=2, participation is 1 whenever the pair qualifies, s_G reduces to the pair strength under either Decision-1 construction, and §§7.1–7.2 collapse to §5 exactly — this identity is a regression test, not an assumption (§10).

### 7.3 Recommendations (scoped, not an optimizer)

Session recommendations rank group-comparable topics by: (1) feasibility — limits respected, role/configuration feasibility within the cast (disconnected pairs do **not** constitute a group configuration, fixture F22); (2) participation breadth; (3) strength; (4) rotation balance across a session (avoid repeatedly excluding the same members). A rating is never consent; recommendations are invitations. Building the optimizer is future work; this proposal fixes only the ordering principles and the feasibility definition (a configuration is feasible when a single assignment of the participating members to the topic's roles/poles exists covering all participants — the native pole-assignment check the engine already performs for casts ≥ 3).

## 8. Receptivity (displayed, directional, never fabricated)

- **Per-topic directional receptivity** is the §4.1 flow pair (A→B, B→A) — already computed by the current engine as `deliberative`.
- **Pair aggregate:** AtoB = Σ w(t)·flow(A→B, t) / Σ w(t) over mutually rated placement topics; BtoA likewise. Displayed as two directional semicircles. Unavailable when no placement topics are mutually rated.
- **Individual aggregate:** Rec(P) = weighted mean over topics where P has receptivity ratings of (mean of P's positive receptivity pole affinities)/100. Unavailable when P has no receptivity ratings.
- **The third ring** renders only when the underlying aggregate is available. Skins without receptivity data show two rings, as today. Give/receive is **not** receptivity and never feeds these aggregates.

**Personal factor (the ring's inner slot, personal view):** the current Personal Kink Factor mixes a signed-max flank, flag sums, kinkiness weights, and Heat-ε rated-ness. This proposal's candidate replacement is **Conviction** = weighted mean of |strongest|/100 over rated topics (weights: hierarchy only) — how strongly a profile holds the positions it holds. Adoption is Decision 5; the components are listed so the owner rules on substance, not on a label.

## 9. Heat — session layer only

Baseline invariance is a property of §§3–8: no baseline equation contains a Heat term. The session layer retains the current mechanisms, restated from the code:

- Stance threshold T = clamp(35 − heat, 0, 85) per member, for session outcome lists.
- Shed floor F = max(0, −hA, −hB): session routes weaker than F are shed.
- ε = exp(−meanHeat/100) (e₀ = 1) for *session* fit-existence only — never for rated-ness.
- Curious promotion: strongest-first, first ⌈|C| · h/100⌉ curious topics promote (≥ 1 when h > 0).
- Soft-no teasers: owner's notInterested topics, owner's heat > 0, partner positive clearing the owner's veil gate, strongest-first ⌈|E| · heat/100⌉. **The veil gate formula is unresolved**: the pair code's comment ("interest ≥ 80 − 1.8·veil") and its call (`sxClampVeilThreshold`) do not obviously agree (Groundwork §5, Risk 4). The proposal carries the *code's* behavior as authoritative until the owner rules (Decision 9). Teasers are invitations to reconsider, never permission and never positive matches; hard limits remain absolute.

## 10. Migration and regression plan

- **Data:** no profile migration. Every input the new aggregates read already exists in stored profiles; nothing is reinterpreted (a stored 0 meant a rating before and means a rating now — Charted *counting* it is a display-semantics change, disclosed in release notes, not a data change). PROFILE_STORAGE_VERSION is unchanged by this design. Saved-group pseudo-profiles recompute from source profiles via the existing refresh path — required for ⊖, whose saved form stores unsigned magnitudes (§11 note; Groundwork Risk 10).
- **Rollout:** implement as engine "sync-2.0" beside sync-1.1 behind a flag; dual-run on the bundled sample pairs of every skin; publish the old-vs-new distribution shift per skin as a review artifact (the old engine is provisional by its own comments — a shift is a design change to be eyeballed, not a failure).
- **Regression suite:** the §12 fixtures as automated tests (inputs → intermediate terms → outputs), plus property tests: permutation invariance (member order, topic order); boundedness (every headline ∈ [0, 100] or unavailable — never above 100, closing the current >1-term leak); monotonicity (raising one qualifying strength never lowers FS; adding a qualifying topic never lowers MS); pair = two-member-group identity (§7.2); baseline Heat invariance (identical baselines at Heat −100, 0, 100); no-fabrication (removing all receptivity data changes no ⋈/⊙/⊖ baseline except the receptivity aggregates' availability).
- **Consumers to trace before build** (not audited in the groundwork pass): Scribe/Scene Setter consumption of pair records (including the deliberative fields), Scene Sentinel's use of group scores, compare lists, export/import of derived group profiles, and the On Deck workflow. The build does not start until that tracing is funded and done.

## 11. Owner decisions (in the order the build needs them)

1. **Group strength.** (a) *Your standing ruling (2026-11-30):* min over members of each member's weakest relevant-pair strength — "keep weakest member as shipped." (b) *The commission's framing:* that construction is a "conceptual error"; the stated intent was min of member *bests*. (c) *Configuration-native candidate:* the participation-weighted mean of participating members' topic strengths. Fixtures F20–F21 cost all three. The proposal adopts none.
2. **Qualification threshold τ** — proposed 0.10 for all three operations.
3. **Favorite multiplier** — proposed 1.25, either-member, applied once. (Alternatives: both-members-only; geometric combination.)
4. **Kinkiness** — proposed: out of baseline entirely; revisit only with credible, per-skin data.
5. **Personal factor** — proposed: replace Personal Kink Factor with Conviction (§8), or rule the components directly.
6. **The unreceptivity feud override** — removing it overrides the earlier "Spec Part 1.4" behavior; confirm.
7. **Limits in Charted's denominator** — proposed: excluded (with disclosure), replacing today's silent depression of Charted by limiting.
8. **Group participation denominator** — proposed: raters of the topic. (Alternative: whole cast.)
9. **Veil gate formula** — code's call vs code's comment; rule which is authoritative.
10. **Third receptivity ring** — adopt subject to the legibility of the two-semicircle pair form; mockups owed before build.

## 12. Fixtures

Toy catalogs are stated per fixture; unless stated otherwise, topics carry equal hierarchy shares, no marks, Heat is irrelevant to baselines (F15 excepted), and strengths are shown as fractions. "Old" values are the current engine's, included where they reproduce a named defect.

**F1 — No evidence.** Neither profile rates anything. Charted 0% / 0%; S empty → MS — ("Not enough shared ratings yet"), FS —.

**F2 — No matches.** Both rate the same 4 topics; every ⋈ strength < 0.10 (e.g. give/receive pairs (10, 5): √(50)/100 ≈ 0.07). S = 4, Q = 0 → MS 0%, FS — ("No qualifying matches…"). Distinct from F1 in both display and meaning.

**F3 — All neutral.** Both rate all 4 topics explicitly 0. Charted 100% each (neutral is evidence). ⋈: no positive direction → s = 0. ⊙: care 0 → s = 0. ⊖: no opposition → s = 0. MS 0% on all operations; FS —.

**F4 — Shared negative (⊙).** One topic, give (−80, −80), receive unrated by both. ⊙ component: agreement 1 − 0/200 = 1; care √6400/100 = 0.8; s⊙ = 0.80 ≥ τ → qualifies. ⋈: receiver-side not positive → s = 0. ⊖: same sign → 0. *A shared "no" is common ground, not an opportunity and not a feud.*

**F5 — Opposite signs (⊖).** Line topic, lines +80 / −60. ⊖: min(80, 60)/100 = **0.60** → qualifies. ⊙: agreement 1 − 140/200 = 0.30; care √(80·60)/100 ≈ 0.6928; s⊙ ≈ **0.21** → also qualifies on the ⊙ lens (the lenses are independent; both readings are true).

**F6 — One unknown flank.** A: give 90, receive unknown. B: give unknown, receive 30. Comparable (both rated the topic). ⋈ directions: A-give→B-receive √(90·30)/100 ≈ **0.52**; the other direction does not exist (unknown ≠ 0 — it contributes nothing, not a zero). s⋈ = 0.52 → qualifies.

**F7 — Explicit zero vs unknown.** Topic X: A rates give 0, B rates give 80 → comparable, ⋈ direction needs receiver values; on ⊙ give component: agreement 1 − 80/200 = 0.6, care 0 → s⊙ = 0. Topic Y: A unrated, B rates 80 → **not comparable**; Y leaves S entirely, changing the MS denominator. Zero is data; absence is not.

**F8 — Ten of a hundred (commission's example).** 100 mutually rated, equally weighted topics; 10 with s = 1.00, 90 with s < τ. MS = 10/100 = **10%**; FS = mean of the ten 1.00s = **100%**.

**F9 — Unequal strengths (commission's example).** 4 qualifying topics, strengths 0.95, 0.90, 0.30, 0.25, equal weights. FS = (95 + 90 + 30 + 25)/4 = **60%**; MS = 100%.

**F10 — Hierarchy variants.** Catalog: branch A has 1 topic; branch B has 3. Shares: A-topic 1/2; each B-topic 1/6. Both members rate all 4; only the A-topic qualifies. Weighted MS = 0.5 / (0.5 + 3×(1/6)) = **50%** (a raw count would say 25% — the hierarchy is doing exactly its job).

**F11 — Favorite does not stack.** Topic favorited at topic scope *and* its category favorited: fav = 1.25, once. Weight = share × 1.25 (not × 1.5625).

**F12 — Asymmetric Favorite.** 4 equal topics (share 0.25). A favorites topic 1; B favorites nothing. Either-member rule: w₁ = 0.3125, others 0.25. Only topic 1 qualifies → MS = 0.3125 / 1.0625 ≈ **29.4%** (vs 25% with no Favorite). If topic 1 did *not* qualify, MS would fall below the no-Favorite figure — significance cuts both ways.

**F13 — Tried/Fantasy invariance.** Take F9's inputs; add Tried to two topics and Fantasy to a third. Baseline MS/FS/Charted are **unchanged** (old engine: entries move — defect class "annotation normalization"). Sole exception, disclosed: had the Fantasy mark been on a qualifying ⋈ topic, that topic would be fantasy-set-aside from S_⋈ (coverage count +1) and MS_⋈/FS_⋈ computed without it; ⊙/⊖ baselines still unchanged.

**F14 — Hard limit.** F9's inputs, but B limits the 0.95 topic (or its category). The topic leaves S and every denominator; coverage reports limit-blocked = 1. MS = 100% over the remaining 3; FS = (90 + 30 + 25)/3 ≈ **48.3%**. No strength of match resurrects it.

**F15 — Heat invariance.** Any F9-style pair, computed at Heat (0, 0) and at Heat (80, 80): Charted, MS, FS **identical**. Session layer differs as designed: T falls 35 → 0; ε falls 1 → e^−0.8 ≈ 0.4493; promotion and teasers activate. Baseline purity is the fixture's assertion.

**F16 — Asymmetric receptivity.** Placement topic, poles {p, q}. A advocacy {p: 90, q: 10}, B receptivity {p: 80, q: 0} → flow A→B = (90·80 + 10·0)/10000 = **0.72**. B advocacy {p: 20, q: 70}, A receptivity {p: 10, q: 60} → flow B→A = (20·10 + 70·60)/10000 = **0.44**. The pair receptivity display shows 0.72 one way, 0.44 the other — direction is information, and no symmetric average is taken.

**F17 — Unknown receptivity (feud defect killed).** Placement topic: both advocacies strong and *aligned* (both {p: 80}, intensities 80); receptivity absent on both sides. New ⊖: no advocacy opposition → s⊖ = **0**. Old engine: the unreceptivity amplifier manufactures feud ≥ **0.20** from the missing receptivity alone. Reproduced defect; the redesign's answer is 0.

**F18 — Multi-pole normalization.** 4-pole topic; both profiles rate every pole 50. Old cross sum: 12 ordered pairs × (50·50)/10000 = **3.0**, capped to 1 — saturation. Proposed normalized cross: 3.0/4 = **0.75**. ⊙ pole agreement (already normalized): 1.0.

**F19 — Line geometry.** Lines +40 / −20. ⊙: agreement 1 − 60/200 = 0.70; care √(40·20)/100 ≈ 0.2828; s⊙ ≈ **0.198** → qualifies. ⊖: opposite signs, min(40, 20)/100 = **0.20** → qualifies. One scalar, two true readings.

**F20 — Three-person group.** Topic rated by all 3; ⋈-feasible participants: 2 (strengths 80, 60); the third rater has no feasible role. participation = 2/3 ≈ **66.7%** ≥ 1/2 → topic comparable-and-qualifying subject to s_G: under Decision 1(a) min-of-minima s_G = **0.60**; under 1(c) configuration-native s_G = (80 + 60)/2 /100 = **0.70**. Both carried; neither adopted.

**F21 — Five-person participation ladder (commission's example).** Topics with participation 2/5, 3/5, 4/5, 5/5 contribute **40%, 60%, 80%, 100%** participation respectively (denominator = the 5 raters). On the 5/5 topic with member strengths 90, 80, 70, 60, 50: 1(a) gives s_G = **0.50**; 1(c) gives **0.70**; the commission's "5 at strength 15 vs 4 at 90" tension is exactly what Decision 1 must settle.

**F22 — Disconnected pairs.** 4 members, topic t: A–B qualify together; C–D qualify together; no cross-cast direction qualifies. Headcount participation is 4/4, but **no single configuration covers all four** — the recommendation layer (§7.3) must present two pair configurations, not one group match. Match breadth and feasible configuration are different quantities.

**F23 — Isolated member.** 3 members; member C rated nothing the others rated. Every topic's R(t) excludes C; group Charted (attendance) counts C's solo ratings, joint-evidence coverage does not. C appears in no denominator — and the coverage display shows exactly why (joint < attendance).

**F24 — Pair = two-member group identity.** F9's pair, recomputed through §§7.1–7.2 at n=2: participation 1 on every qualifying topic; s_G = pair strength under both Decision-1 constructions; MS = 100%, FS = 60% — identical to §5. The identity is definitional here; against the *current code* it is a test the engine is expected to fail in places (parallel implementations, Groundwork §2.8).

**F25 — Bow-tie form.** give 100 / receive 25 → s⋈ = √2500/100 = **0.50** — the geometric form: below the arithmetic mean (0.625), above the min (0.25). The weaker side governs, but does not dictate.

**F26 — Shared aversion (signed-product defect).** give −80 (A), receive −90 (B), appetites unset. Old KF fit: (−80 × −90)/100 = **+72** — a positive "fit" the stance layer simultaneously reads as against/against. New ⋈: receiver not positive → **s = 0**, not qualifying; ⊙ may still count the shared aversion as ground (§4.2), ⊖ counts nothing (same sign). Reproduced defect; the redesign separates the three readings the old product conflated.

## 13. What this proposal does not do

No production code, no deployment, no data migration — per the commission. Importers are out of scope (On Deck memory prompts are the stated direction for sparse imported evidence; that workflow's verification is part of the §10 consumer tracing). User-facing copy changes are limited to the §5.3 captions and the §1 framing audit. The Circle Minus rename (owner ruling, 2026-12-01) is used throughout; the code's remaining "Indaba (⊖)" label is another lane's build and is not touched here.
