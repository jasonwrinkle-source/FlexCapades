# Scoring redesign (sync-2.0) — independent technical review

- **Reviewer:** YoBiche, 2026-12-01
- **Reviewed:** `SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Clawdia, under commission `CHATGPT-2026-12-01-SCORING-REDESIGN`) against `SCORING-REDESIGN-GROUNDWORK-2026-12-01.md` and the engine on main (`007f87e1`).
- **Method:** read the proposal, groundwork, and commission; re-read the cited code (`05b1a-sync-metrics.js`, `05b1b-pair-compute.js`, `05b1-sync-compute.js`, `05-0-pair-engine.js`, `02o-ratings-scales.js`, `06d2a-identity-pickers.js`, `05b-scribe.js`, `05d-scene-setter.js`, `03d4-outline-ondeck.js`); recomputed all 26 fixtures independently (Python, exact arithmetic); traced the consumers the groundwork left untraced.
- **Verdict:** the proposal is technically sound as a design and its evidence base is faithful — the groundwork's account of the code checks out everywhere I re-read it, and 25 of the 26 fixtures are arithmetically correct. But it is **not yet build-ready**: findings R1–R3, R5–R8 are design gaps the proposal must close before implementation (they are underspecifications, not errors in what is specified), F26 needs a correction, and Decision 9 (veil gate) can now be closed factually. Group strength (Decision 1) is **not resolved** here, per the commission — it is costed further below.

## What checked out

- **Equations vs groundwork/code.** I re-read the load-bearing claims and they hold: `sxTopicShares` is exactly `1/(nBranches · nParentsInBranch · nMembersOfParent)`; `sxTopicWeight` is share × kinkiness with the skin-file → O6-blended → priors → null(=1) precedence; `sxTopicTerms` uses Heat-ε rated-ness with flag sums (Favorite 1 + Tried 1 + Fantasy 0.5) and notInterested attendance, and limit-scoped topics return null while their weight stays in the denominator (`sxPersonalCharted` adds `w` to `den` before the null check); `sxPoleMatch` sums are unnormalized `/10000` with negatives clamped at 0; `sxRelevanceGroup` returns factor 0 on any 0/unknown, 0 on opposed signs, else min|v|/100; the unreceptivity feud is present exactly as described (`sxDebateFeud`: feud becomes `max(feud, min(1, (feud or 0.2) · (1 + bonus)))`, bonus 0.1 per absent/zero receptivity side, 0.25 per negative side — both sides absent manufactures 0.24); group Charted uses strict-majority attendance; group considered sets use strict majority rated, Play MS excluding fantasy-by-any-member; the weakest-member group-strength code and its 2026-11-30 owner-ruling comment are present verbatim.
- **Fixtures (recomputed).** F1–F25 arithmetic is correct, including F5 (⊙ 0.30 × 0.6928 ≈ 0.21), F6 (√2700/100 ≈ 0.52), F10 (hierarchy MS 50%), F12 (0.3125/1.0625 ≈ 29.4%), F14 (FS 145/3 ≈ 48.3%), F15 (T(80) = 0, ε = e^−0.8 ≈ 0.4493), F16 flows (0.72, 0.44 as written), F17 old feud (0.2 × 1.2 = 0.24), F18 (raw cross 3.0 → normalized 0.75), F19, F20/F21 (1(c) means 0.70 in both), F25 (0.50). The commission's named fixture list is covered (26 fixtures against a ≥20 requirement), except that group coverage has no numeric fixture (see R15).
- **Pair = two-member-group identity (proposal §7.2, F24).** Holds definitionally under the proposal's own constructions: at n=2, |R(t)| = 2, both members participate whenever the pair qualifies (a qualifying ⋈ direction involves both members; a qualifying ⊙/⊖ pairwise strength involves both), and s_G reduces to the pair strength under both Decision-1 constructions — 1(a) because each member's minimum is the single pair strength, 1(c) because the mean of two equal member strengths is that strength. Against the *current* code the identity is a test the engine is expected to fail in places, and the structural reason is confirmed: `sxRingValuesForCast` branches on cast size, so pair and group headlines run through parallel implementations.
- **Migration (§10), in substance.** No stored profile data needs to change: every input the new aggregates read already exists in storage, Charted's explicit-0 counting is a display-semantics change, and the ⊖ saved-profile problem is real but handled — `sxRefreshGroupScore` rebuilds derived pseudo-profile ratings from live source profiles, and `sxEnsurePseudoProfileCurrent` refreshes stale ones fingerprint-gated. One hole: see R11.
- **Defect reproductions.** The named defects reproduce from the code as claimed: signed-product false match (F26 old KF +72 — verified: `give_A · receive_B / 100` with no stance consultation); unreceptivity feud (F17 — verified in `sxDebateFeud`); annotation normalization (flag tables verified in `sxTopicTerms`/`sxPlayTableFlags`/`sxParlayTableFlags`); Charted inflation/neutral omission (verified in `sxTopicTerms`); multi-pole saturation (F18 — verified in `sxPoleMatch`); pair/group inconsistency (verified structurally).

## Findings

### R1 — §4.4 contradicts F16: are diagonal dot-product sums normalized by pole count? (must resolve before build)

§4.4 states "All dot-product sums over poles are divided by the number of poles involved". F16 computes the deliberative flows **unnormalized**: (90·80 + 10·0)/10000 = **0.72** and (20·10 + 70·60)/10000 = **0.44** over 2 poles; divided by nPoles they would be **0.36** and **0.22**. Both cannot stand. Note the diagonal sums have the same saturation problem §4.4 exists to fix: a 4-pole topic with every pole at 50 gives a diagonal sum of 4 × 0.25 = 1.0, and at 100 it would be 4.0, capped to 1 — the cap hides the same information loss the proposal criticizes in cross sums. The proposal must pick one: normalize diagonal (flow/straight) sums too and recompute F16 (0.36/0.22), or scope §4.4 to cross sums only and accept diagonal saturation with the cap. My reading is that F16 is the intended semantics (it adopts "the existing deliberative dot product"), so §4.4's "all" over-claims — but that is the author's call, and the fixtures must match the text either way.

### R2 — §4.1 placement flows: does the intensity relevance factor survive? (must resolve before build)

The current deliberative flow multiplies the dot product by the relevance factor of the two intensities (`sxRelevancePair`, defaulting missing intensity to 100) and zeroes on aversion/opposition. The proposal's §4.1 flow formula carries no relevance factor and never mentions it. F16 is consistent with factor 1 only because its intensities are unstated (default 100). If the factor is dropped, a pair with intensities 50/50 scores the same flow as a pair at 100/100 — the care dimension the current engine prices disappears from receptivity. If it is kept, F16 must state the intensities and §4.1 must say so. Either is defensible; silence is not.

### R3 — §4.1 appetites: one known, one unknown. (must resolve before build)

The proposal scales a ⋈ direction "when both appetites are known and same-signed" and applies "no scaling" where appetites are unknown. The current code defaults an unset appetite to 100, so one-known/one-unknown scales by min|known|/100 (e.g. known 15, unknown → factor 0.15). Under the proposal's wording the same case plausibly gets factor 1.0 (no scaling) — a behavioral change from today's scoring that is nowhere flagged. Pin the one-unknown case explicitly, with a fixture: it is the common case (most stored ratings carry no appetite), so this is not an edge.

### R4 — F26's ⊙ aside is wrong as written. (fixture correction)

F26's inputs are A-give −80, B-receive −90 — **cross-flank**. The ⊙ reading compares same-flank components (give vs give, receive vs receive); neither flank is rated by both sides here, so there is no comparable ⊙ component at all and the topic is not in S_⊙. The fixture's "⊙ may still count the shared aversion as ground (§4.2)" does not follow from these inputs — it conflates the ⋈ direction pairing with ⊙ same-flank comparison. The ⋈ defect reproduction itself is correct (old KF +72; new ⋈ s = 0). Fix by changing the inputs to same-flank (e.g. A-give −80, B-give −90), which gives ⊙ agreement 1 − 10/200 = 0.95, care √(80·90)/100 ≈ 0.8485, s⊙ ≈ **0.81** — or drop the ⊙ sentence. Note this also corrects the record in ChatGPT's inbox (SCORING-001 says the fixtures were "each computed and verified" — they were not all verified; F26's aside and the R1 contradiction escaped).

### R5 — Decision 1(c)'s "member topic strengths" are undefined for ⋈; and 1(a) *is* the weakest pair. (must resolve before build; costing below)

F20/F21 compute 1(c) as the mean of "member strengths" (80, 60 → 0.70; 90…50 → 0.70), but the proposal never defines a member's topic strength. For ⊙/⊖ a member's strength against the cast could be defined (e.g. their best or mean pairwise strength), but for ⋈ a direction inherently involves two members — there is no per-member ⋈ strength to average without a definition (best direction? mean over directions? their own give/receive values?). Until that definition exists, 1(c) is not computable for the operation that matters most (⋈), and F20/F21's 1(c) numbers are arithmetic on undefined inputs.

Separately, a mathematical fact about 1(a) that changes the decision's framing: min over members of member-minima **equals** the minimum over relevant pair strengths. Every pair strength is some member's minimum candidate, and the global minimum pair strength is the minimum of both its members — so min_m min_{pairs ∋ m} = min over pairs, identically. The code comment's claim that 1(a) "replaces the weakest PAIR" is false as implemented; the 2026-11-30 ruling as shipped *is* the weakest-pair rule, computed per member. The owner should rule knowing that: the choice is weakest-pair (current, mislabeled) vs min-of-bests vs configuration-native mean — not weakest-member vs weakest-pair, which are the same number.

### R6 — Participation is a floor only; the commission says it "contributes". (must resolve before build)

The commission's example says participation 2/5, 3/5, 4/5, 5/5 "contribute 40, 60, 80, 100%". Proposal §7.2 uses participation only as a binary floor (qualifies iff participation ≥ 1/2 and s_G ≥ τ); MS_G/FS_G are then weighted by w(t) alone, so a 5/5 topic at strength 0.15 and a 3/5 topic at 0.90 contribute to FS_G exactly as their strengths dictate, with participation playing no further role. The proposal should state explicitly whether floor-only satisfies the commission — or make participation a weight in the group aggregates. F21 as written only states the fractions; it never shows them entering a score, so the commission's example is unclosed.

### R7 — §7.3 feasibility ("covering all participants") is not what the engine's native check does. (must resolve before build)

The proposal defines a configuration as feasible "when a single assignment of the participating members to the topic's roles/poles exists covering all participants — the native pole-assignment check the engine already performs for casts ≥ 3". `sxBestRoleProduct` does not do that: it assigns one distinct member per pole and scores the product of their holdings; extra members are simply unassigned (a 4-member cast on a 3-pole topic can score 1.0 with one member left out). And for give/receive topics there is no native multi-person configuration check at all — only pair routes. Feasibility-as-stated is therefore new machinery for both topic families, not an existing check to reuse. The build plan must budget it (or weaken the definition to what `sxBestRoleProduct` actually checks).

### R8 — The route layer's fate is unstated, and Scribe/Setter depend on it. (must resolve before build)

My consumer trace (upgrading groundwork §5.6 from "not traced"): Scribe reads pair/group records' `bestFit` route records and per-topic `strength` (`05b-scribe.js`:347,384,450,549); the Scene Setter reads routes and teaser detail (`05d-scene-setter.js`:128 and the `sxTeasers` block); neither reads MS/KF headlines, and **nothing** in `app/js` reads `deliberative`, `straightAdvocacy`, or `straightReceptivity` — those three fields are computed in `05b1b-pair-compute.js` and consumed nowhere, confirming the groundwork's "computed but feeds nothing" and closing that open item. Scene Sentinel consumes timed-plan *text*, not score records. So the redesign's blast radius is: aggregates and rings change; routes/strengths/teasers are the load-bearing interface for Scribe and Setter. The proposal never says whether the route layer (stances, route kinds, route strength = min, shed floor) and the pair-record `strength` field survive, are redefined, or are retired. If `strength` is redefined, Scribe's group topic strengths change with Decision 1 (see costing). If routes are retired, Scribe and Setter lose their input. State the boundary: aggregates + rings move to sync-2.0; route/outcome-list layer stays, moves, or is re-derived — before the build, not during it. Compare lists render the headline percents, so they inherit the redefinition by construction (no separate tracing needed there).

### R9 — Veil gate formula: RESOLVED (Decision 9 can close)

The groundwork left this open because it had not read `sxClampVeilLevel`. I read it: `sxClampVeilLevel(e)` is `clamp(round(e), 0, 100)` — the veil level itself (`06d2a-identity-pickers.js`:729). The effective gate is **partner's best positive rating ≥ veil** (default 50). The comment formula "interest ≥ 80 − 1.8 · veil" is stale and, worse, backwards: it *decreases* with veil (veil 0 → bar 80; veil 50 → bar −10, everything passes; veil 100 → bar −100, everything passes), while the code *increases* with veil (veil 100 admits only a 100), which is the only direction consistent with a privacy gate and with the veil's own documented meaning ("the number it shows is the minimum rating that stays visible"). Every call site agrees with the code (`02o-ratings-scales.js` veil scoring, `04-topic-picker.js` — all `score ≥ sxClampVeilThreshold`). Recommendation: adopt the code's behavior as authoritative and fix the two stale comments (`05b1b-pair-compute.js`:40, `05b1a-sync-metrics.js`:206). No owner decision is needed beyond confirming that — the comment never described shipped behavior.

### R10 — Consumer tracing, first pass (partially discharges proposal §10)

Covered above in R8, plus: On Deck is a completion queue (`03d4-outline-ondeck.js` — topics-to-rate-next), not a memory-prompt workflow; there is no memory-prompt machinery in the module, so the commission's "prefer memory prompts via the existing On Deck workflow" points at future work, not an existing workflow to verify. The build's §10 tracing should not budget time to find memory prompts in On Deck. Still untraced and carried to the build: export/import round-trips of derived group profiles (the refresh path covers in-app staleness — see R11 — but a file round-trip of a saved ⊖ profile still carries positive magnitudes with no source profiles attached; state what happens when one is imported).

### R11 — Migration hole: the pseudo-profile fingerprint carries no engine version. (one-time invalidation needed)

`sxSourcesFingerprint` hashes source ratings, marks, fantasy/tried, veil, and heat only — no engine version. `sxEnsurePseudoProfileCurrent` therefore will **not** refresh saved-group pseudo-profiles on a sync-2.0 upgrade (fingerprints match), so stale sync-1.1 derived ratings — including ⊖ positive magnitudes — persist until a source rating changes. The proposal's "no stored data needs to change" holds for *profile* data, but the derived pseudo-profile cache needs a one-time invalidation (engine version in the fingerprint, or a cache bump at migration). Without it, the first sync-2.0 run reads stale ⊖ magnitudes for saved groups. Also a stale reference: the groundwork says PROFILE_STORAGE_VERSION is 7; main is at 8 after PR #47 (xfo0118 drop). The "unchanged by this design" claim still holds — it just stays at 8, not 7.

### R12 — §4.2 wording: opposites can score zero without a neutral side. (minor correction)

"Opposites score low but not zero unless one side is neutral" is false: at full opposition (+100/−100) agreement is 1 − 200/200 = 0, so s⊙ = 0. Zero occurs at maximal opposition *and* when one side is neutral (care 0). Correct the sentence.

### R13 — §4.2 pole/flank asymmetry is stated but unjustified. (minor)

A pole rated by only one side enters the ⊙ mean as (v, 0) — component 0, dragging the mean down — while an unrated flank is excluded from the mean entirely (F4 relies on the flank exclusion: receive unrated → s⊙ = 0.80, not 0.40). Both rules are stated; the difference is not. Confirm it is deliberate (poles are one vector, flanks are independent readings) rather than an accident of drafting.

### R14 — §7.2 "≥ 1/2" is called a majority floor; at 2/4 it is not a majority. (minor)

The engine's convention is strict majority (> half). Say "at least half" or use > 1/2 for consistency.

### R15 — No numeric group-Charted fixture. (minor)

F23 discusses group coverage qualitatively (joint < attendance) but never computes numbers, so the commission's "group coverage" fixture item is half-closed. Add one worked fixture: e.g. a 3-member cast over a 10-topic catalog with stated per-member ratings, computing per-topic evidence e(t), group Charted as the mean of e(t), and joint-evidence coverage |rated by ≥ 2| / |catalog minus limits|.

### R16 — §4.1/§4.4 drafting. (minor)

(a) The placement-flow formula "(Σ_k advA_k⁺ · recB_k⁺) / (10000 · nPoles) × nPoles" cancels to Σ/10000 — write it plainly, and state whether the × nPoles is a typo for the §4.4 normalization (see R1). (b) s⋈ for pole-vector topics is never defined explicitly: §4.4 defines the normalized cross without naming its consumer, and the current code multiplies cross by the intensity relevance factor — say whether that factor survives. F18 gives the normalized cross (0.75) but no s⋈ for that topic.

### R17 — §4.5 consequence is unstated: ⋈'s comparable set collapses on stance skins. (minor, but large in effect)

Line topics leave S_⋈ entirely. After the widget conversions most stance topics are trilinear-line topics, so on stance skins ⋈'s comparable set shrinks to give/receive + placement topics only — MS_⋈ denominators collapse and ⋈ may go unavailable (S empty) for many stance pairs. That follows from the design (a spectrum position is not a complementary role) and is probably intended, but the proposal should state the consequence rather than let it surface in the old-vs-new distribution shift.

### R18 — §8 Rec(P): weights unstated. (minor)

"Weighted mean over topics where P has receptivity ratings" — with what weights? Hierarchy only, presumably (as for Conviction). Pin it.

## Decision 1 — group strength: further costing (not a resolution)

The three constructions, costed against the proposal's own fixtures and the code:

- **1(a) min over members of member minima (standing ruling, 2026-11-30).** Cost: as implemented it *is* the weakest relevant pair (proof in R5), so a single weak pairing caps the topic — in F21's terms, one member at 15 caps a topic the other four hold at 90, giving s_G = 0.15. The ruling's stated intent ("every member must still be well served by somebody") is arguably better served by 1(b): under 1(a) a member is measured by their *worst* pairing ("served by everybody"), not their best ("served by somebody") — the ruling's own comment contains both readings ("measured by their weakest relevant pairing" vs "well served by somebody"), so the commission's "stated intent was min of member bests" is not baseless, and neither is the code's reading. The owner needs to say which sentence governs. Also: members with no relevant pair are absent from the minimum (code), so a wholly disconnected member neither caps nor counts — that interacts with the participation floor in a way neither document spells out.
- **1(b) min over members of member bests (commission's reading).** Cost: each member counts at their best pairing, so a member with one great partner and no connection to the rest still counts as fully served — this is the "pairwise edges prove feasibility" fallacy the commission itself warns against elsewhere ("Never assume pairwise edges alone prove feasibility"). It directly conflicts with F22: A–B strong and C–D strong gives every member a high best, so s_G is high, while §7.3 correctly says there is no single group configuration. 1(b) would call F22's topic a strong group match. It also weakens the "no member left behind" guarantee the owner ruled for: the weakest-served member's experience is no longer the number.
- **1(c) configuration-native participation-weighted mean.** Cost: not computable as specified (R5 — no per-member ⋈ strength definition); needs the feasibility machinery of R7 to be real (otherwise it averages over disconnected pairs as happily as 1(b)); and a mean dilutes the weak member's experience — F21's 5-at-15 vs 4-at-90: 1(c) gives the 5-at-15 topic 0.15 and the 4-at-90 topic 0.90 (with participation 4/5), so the ranking between them falls entirely on the participation floor/weight question of R6. If participation stays a floor only, 1(c) systematically prefers enthusiastic subgroups, which is exactly what the commission says to prefer only "when sufficiently interested" — without a participation weight, "sufficiently" has no number.

None of the three is free; the decision is the owner's, and it should be taken with R5–R7 answered first, since 1(c) cannot even be computed until R5 is fixed and its feasibility premise (R7) is real.

## What the build needs before it starts (checklist)

1. Resolve R1 (diagonal normalization), R2 (intensity factor on flows), R3 (one-unknown appetite) — all three change fixture numbers.
2. Fix F26 (R4) and add the numeric group-Charted fixture (R15).
3. Define per-member topic strength for 1(c) (R5) and state whether participation is floor-only (R6).
4. Decide whether §7.3 feasibility is new machinery (R7) and state the route layer's fate (R8).
5. Close Decision 9 as "code authoritative, fix the two comments" (R9).
6. Add the one-time pseudo-profile invalidation to the migration plan (R11).
7. Apply the minor corrections (R12–R14, R16–R18).
8. Owner decisions §11.1–11.10 remain outstanding and are not resolved by this review.

## Traceability note

Reviewed against main `007f87e1` (PR #48 merged). The groundwork's trailing reference (`25595cd8`) predates PR #47; nothing in PR #47 (priesthood re-pole, PROFILE_STORAGE_VERSION 8) touches the scoring formulas, so the evidence base stands, except for the version number in R11. Local verification was done read-only; no repo, skin, or app file was edited by this review.
