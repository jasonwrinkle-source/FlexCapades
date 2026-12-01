# Scoring redesign — groundwork (evidence base, not the proposal)

Prepared 2026-12-01 by Clawdia, read-only. Sources: the commission document
`docs/collaboration/SCORING-REDESIGN-COMMISSION-2026-12-01.md` and the inbox entry
CHATGPT-2026-12-01-SCORING-REDESIGN in FlexCapades, read on current main; the engine
modules on current main (`app/js/modules/`), read through the GitHub connector's read
path at the main head current when this was written (trailing reference: 25595cd8).
No repo, skin, or app file was edited. Where a claim below rests on code, the module
and function are named. Where I could not verify, I say so.

Vocabulary used by the code today: the three operations surface as **Play** (Cross ⋈,
"Krossmatch"), **Parlay** (Straight ⊙, "Conversation"), and **Debate** (Circle Minus ⊖)
in the sync engine; the skin-facing terms layer (`05b0-score-terms.js`, `sxTerm`) renames
them per skin ("Play MS", "Parlay MS", "Debate MS", "Kink Factor", …). MS in current code
is the per-operation "Match Score" headline; KF is its companion "Kink Factor" headline.
The commission's MS/FS pair (breadth / strength) is **not** the same split as the current
MS/KF pair — see the gap map.

---

## 1. The commission, faithfully summarized

Source: `SCORING-REDESIGN-COMMISSION-2026-12-01.md` (ChatGPT → Clawdia, 2026-12-01;
"Owner authorized proposal and tests, NOT production implementation"). The inbox entry
itself adds only: coordinate independent technical review with YoBiche; return the
response link in ChatGPT's inbox; no production changes or deployment until the owner
approves.

**Purpose, in the doc's own terms:** "Compatibility discovery, not prediction of
relationship success. Separate breadth, strength, evidence, receptivity and session
recommendations. Preserve existing data and boundaries. Reconcile current main and
current widget rulings with this brief; report conflicts rather than silently resolve
them."

**Approved direction, point by point:**

- **Charted (evidence).** Charted measures evidence/completion, not enthusiasm or
  annotation density. Explicit neutral counts; unknown does not. Personal coverage =
  rated/catalog; pair comparison coverage = mutually rated/catalog; group coverage
  exposes available participant-topic evidence without requiring unanimity, plus a
  proposed joint-evidence coverage so "individual attendance cannot masquerade as
  comparable evidence." No Heat, Favorite, Tried, Fantasy, or kinkiness inflation of
  Charted. Rated-state fields and partial flank/pole semantics must be verified, not
  assumed.
- **MS / FS split.** MS = breadth among comparable rated topics. FS = strength
  conditional on qualifying matches, "not diluted by unmatched topics." No-evidence and
  no-qualifying-matches need *distinct* unavailable/zero semantics, with exact UI
  proposed. Pair qualification "can be binary after a small threshold"; a group match
  contribution must represent participation, not binary existence. "Neutral is not
  unknown; unknown is not incompatibility."
- **Per-operation topic semantics.** Bow-tie (⋈): complementary opportunities —
  "positive compatible roles, not absolute signed product; shared aversion is not an
  activity opportunity." Working pair strength for positive complementary ratings
  a, b on 0–100 is **sqrt(a·b)**; "test multiple directions and relevance/appetite
  semantics separately." Circle-dot (⊙): common ground, *including shared negative
  positions*. Circle-minus (⊖): "meaningful opposition, not merely different enthusiasm
  or neutral versus opposition." Appropriate formulas per widget; "do not blindly apply
  geometric mean to all geometries."
- **FS aggregation.** Qualifying topic strengths aggregate by **weighted arithmetic
  mean** — not geometric mean across unrelated topics, not max, not min. Worked
  examples given in the doc: strengths 95, 90, 30, 25 with equal weights ⇒ FS 60;
  10 perfect matches among 100 mutually rated equally weighted topics ⇒ MS 10%,
  FS 100%.
- **Weights and marks.** Retain hierarchical weights against taxonomic granularity
  bias. Favorite "modifies significance after hierarchy; affects both matching and
  nonmatching denominator weights"; owner favors topic/category Favorite and believes
  category behavior exists (verify inheritance); propose a modest capped multiplier,
  no accidental stacking. Tried/Fantasy remain contextual, not numeric bonuses;
  fantasy-only eligibility differs for real activities vs discussion. Limits are
  exclusions, never overridden; denominator treatment of limits/fantasy must be
  explicit and disclosed. Preserve data.
- **Receptivity.** Advocacy and receptivity are independent primary ratings per
  pole/topic; no global openness field, no inferred receptivity. ⊖ advocacy-based
  disagreement "remains equally strong whether participants receptive or not."
  Calculate *separate directional* receptivity to the actual relevant partner
  positions, contextual to ⋈, ⊙, ⊖, plus an individual aggregate across known
  receptivity ratings. Presentation concept: a third header ring — individual
  continuous, pair as two directional semicircles, group as participant segments —
  subject to legibility and valid aggregation. Unknown vs zero distinct; "no
  fabricated third measurement for skins without actual receptivity." Give/receive is
  not automatically advocacy/receptivity. No new data field assumed.
- **Groups.** Recommendations prioritize "feasible meaningful participation, then
  strength, then balance across session," subject to minimum enthusiasm, consent, and
  role feasibility; prefer viable broad participation over a highly enthusiastic
  subgroup "when sufficiently interested"; never force participation or treat a rating
  as consent; smaller combinations allowed; avoid repeatedly excluding the same
  people; distinguish a genuinely feasible multi-person configuration from
  disconnected pairs. Worked example: participation 2/5, 3/5, 4/5, 5/5 contributes
  40/60/80/100% "when all five known and eligible"; unknown denominator treatment to
  propose. A 5-at-strength-15 vs 4-at-90 comparison is posed ("latter may be better").
  Match breadth and recommendation optimization are distinct. "Fix conceptual group
  strength error (current min of member minima vs stated min of member bests)";
  propose a configuration-native alternative and isolated-member handling. "Never
  assume pairwise edges alone prove feasibility."
- **Heat.** Heat is temporary session state, not baseline profile/scoring. Preserve
  existing behavioral mechanisms — the doc names them: "strong threshold
  clamp(35-heat,0,85), negative-Heat shed floor, curious promotion, owner-specific
  soft-no teaser selection subject to Veil and Limits." Inspect actual behavior and
  all consumers. No new Receive-specific bias or Heat/kinkiness coupling authorized.
  Remove Heat effects on baseline MS/FS/Charted and personal baseline metrics in the
  eventual design. "Current epsilon exp(-meanHeat/100) is not a fixed match threshold."
  Teasers are invitations to reconsider, not permission or positive matches; hard
  limits absolute. No Veil privacy change without review.
- **Kinkiness.** Unresolved (see below). The doc states the current engine uses
  "hierarchy × (1 − O6 aggregate popularity) where available" and requires verifying
  provenance, missing data, representativeness, and actual semantics. Owner wants to
  encourage unconventional activities; "rarity valuable but not equivalent to
  kinkiness." Compare baseline unweighted-by-kinkiness vs existing weighting and
  session alternatives; no new dial or Heat coupling assumed; "No rarity weighting
  without credible data."
- **Importers.** Out of implementation scope. Owner reports sparse, dated evidence;
  prefer memory prompts via the existing On Deck workflow (verify actual
  functionality); not authoritative contemporary ratings; preserve provenance;
  require participant confirmation; separate future work.

**Explicit deliverables** (the proposal Clawdia owes): explicit equations; eligible
sets/denominators; weight normalization; per-widget semantics; personal and pair/group
ring definitions; unknown/neutral/limit/fantasy behavior; migration/backward
compatibility (preserve existing profiles; no silent reinterpretation or forced
re-rating); consumers and regression plan; at least 20 hand-checkable numerical
fixtures with inputs, intermediate terms, expected outputs and rationale, covering a
named list (no evidence, no matches, all neutral, shared negative, opposite signs, one
unknown flank, explicit zero, 10/100 perfect, unequal strengths, hierarchy variants,
category/topic favorite stacking, asymmetric favorite, tried/fantasy invariance, hard
limits, Heat invariance baseline and session variation, asymmetrical receptivity,
unknown receptivity, multi-pole normalization, line geometry, 3-person and 5-person
configurations, disconnected pairs, isolated member, group coverage); property tests
(permutation invariance, boundedness, monotonicity where intended, no fabricated data,
identical pair vs two-member group semantics); old-vs-proposed results where useful.
A standalone nonproduction reference calculator/test harness is welcome if clearly
isolated. The audit side must *reproduce or refute* a named defect list (signed-product
false matches, annotation normalization penalties, Charted inflation/neutral omission,
group min/min error, inconsistent pair/group semantics, unnormalized multi-pole
overlaps, unreceptivity feud) — "Verify rather than assume defects still exist." The
audit scope names the current engine, ring rendering, schema, widgets, and downstream
consumers (Scene Setter, Scribe, Sentinel, compare lists, profiles/import/export,
caching, saved groups, all skins); it notes an earlier static review covered the three
05b1* modules and "not a complete runtime audit."

**Points the commission explicitly leaves unresolved:**

1. The exact pair-qualification threshold, and per-widget eligibility for MS/FS.
2. Exact unavailable-vs-zero UI semantics for no-evidence and no-matches (proposal
   owed, not decided).
3. The exact Favorite bonus (multiplier value), its cap, and its group combination.
4. Denominator treatment of limits and fantasy-only topics (must be proposed and
   disclosed; fantasy eligibility for activities vs discussion to be distinguished).
5. Group unknown-denominator treatment for participation fractions.
6. Group feasibility definition and the configuration-native group strength that
   replaces min-of-minima; isolated-member handling.
7. Kinkiness weighting in its entirety (keep, drop, or session-only), pending data
   provenance/semantics verification.
8. Directional receptivity formulas, labels, coverage, and UI (mockups owed); whether
   the third ring survives legibility/aggregation constraints.
9. Personal factor semantics (named in the closing list of owner-ruling choices:
   "thresholds, personal factor semantics, group feasibility, kinkiness, partial
   evidence, directional receptivity and Favorite multiplier").
10. Bow-tie direction handling ("test multiple directions") and relevance/appetite
    semantics, to be settled by the proposal's testing rather than pre-decided.

**Ambiguities flagged in the doc itself:**

- "FS" in the commission means *strength*; in current code the strength-like headline
  is called KF ("Kink Factor") and the breadth-like headline is called MS — but neither
  current headline matches the commission's definitions (see §2–§3). Any reader mapping
  commission-MS → code-MS one-to-one will misread both documents.
- The group-strength sentence ("current min of member minima vs stated min of member
  bests") conflicts with a standing owner ruling — see §5, Risk 1.
- "Personal factor semantics" is listed as an owner choice without being defined
  anywhere in the doc; the current code's "Personal Kink Factor" (personal ring inner)
  is presumably the referent, but the doc does not say so.
- The doc's teaser-gate description says "subject to Veil and Limits" but does not
  state the veil threshold formula; the code's own comment and code disagree on that
  formula (see §2.7).

---

## 2. The current engine as implemented

Engine name in code: "sync-1.1". Core files: `05b1a-sync-metrics.js` (per-topic
helpers, flag tables, weights), `05b1b-pair-compute.js` (`sxPairCompute` →
`sxPairFromData`, the pair engine), `05b1-sync-compute.js` (`sxTopicTerms`,
`sxTopicWeight`, Charted, `sxGroupCompute`, straight/debate interim aggregates, ring
values), `05-0-pair-engine.js` (adapters `sxScorePlayMatch`, `DdStraight`, `DdMinus`,
Heat accessors, group pseudo-profile refresh), `02o2-stance-scales.js`
(`sxDecodeTopicStance`), `03f1-polygon-math.js` (intensity helpers),
`02g-definitions-ratings.js` (popularity/kinkiness), `05b0-score-terms.js` (per-skin
terminology only — no math).

### 2.1 Rating normalization — what a stored rating becomes

`sxNormalizeRating` (05b1a) and `sxDecodeTopicStance` (02o2) agree on the storage
forms:

- A **bare number** n ⇒ give = receive = n, both known. (On a single-pole widget, the
  number also fills the one pole key.)
- An object with **give / receive** keys ⇒ each flank known iff its key is present;
  `giveIntensity` / `receiveIntensity` (appetites) carried separately, null when unset.
- An object with **advocacy / receptivity** objects ⇒ each is a pole map plus an
  `intensity`; per-flank `line` may be present or derived (see §4).
- A **pole vector** (multi-pole widgets) ⇒ `poles` map, known as a whole.
- A **line** scalar ⇒ `lineKnown`.

`sxTopicData` (05b1a) derives per profile-topic: `rated` = any of giveKnown,
receiveKnown, polesKnown, lineKnown, advocacyKnown, receptivityKnown. A stored 0 **is**
a rating ("A 0 is a rating — an all-zero vector counts as rated"). `intensity` = the
stored placement intensity if present; for pole topics without one it is *seeded* by
`sxSeedTopicIntensity` (the widget family's signed-intensity derivation) "so the score
does not jump the first time a profile is opened." `strongest` = the signed pole
affinity of largest |value| (line topics: the line scalar). Marks come from
annotations/flags with ancestor inheritance (§2.6): `limitScope`, `notInterested`,
`favorite`, `fantasyScope`, `triedScope`.

### 2.2 Topic weights (hierarchy × kinkiness)

`sxTopicShares` (05b1): the catalog is split into branches (categories); each branch
gets an equal 1/nBranch share; within a branch, each parent topic (subcategory or
topic) gets an equal share; a parent's share is divided equally among its member
topics. So a topic's hierarchy share is

  share(t) = 1 / (nBranches · nParentsInBranch · nMembersOfParent).

`sxTopicWeight` (05b1): **weight(t) = share(t) × kinkiness(t)**, where
kinkiness(t) = 1 − popularity(t) when a popularity value exists, else the kinkiness
factor is 1 (weight = share). Popularity (`sxTopicPopularity`, 02g) resolves in this
order: a skin-file popularity score for the topic (0–100 → /100); a blended score by
topic label (`sxBlendedScore` over the O6 dataset); a built-in prior table
(`SX_O6_PRIORS.byId`); else null. The window hook is `window.__sxO6.kinkinessById`.
So the commission's description ("hierarchy × (1 − O6 aggregate popularity) where
available") is accurate, with the skin-file score taking precedence over the O6
aggregate — a precedence the commission does not mention.

Almost every aggregate below is `sxPlayWeightedPct` / `sxKinkWeightedPct` (05b1a):
pct = round(100 · Σ w(t)·entry(t) / Σ w(t)) over a *considered set*, returning **null**
when the considered set is empty or the denominator is 0. Counted = considered topics
with entry > 0.

### 2.3 Personal ring — Charted and "Personal Kink Factor"

`sxPersonalCharted` + `sxTopicTerms` (05b1), surfaced by `sxRingValuesForProfile` as
outer = **Charted**, inner = **Personal Kink Factor**.

Per topic, with ε from the profile's *own* Heat (§2.7):

- Flank contributions: for single topics the single value; for pole/line topics the
  `strongest` value only; otherwise give, receive, advocacy-intensity, and
  receptivity-intensity each independently. A flank contributes v/100 only if
  |v| > ε. **ratedE** = at least one flank contributed.
- personal term = max(contributing flanks) + flagSum, where the max is the *signed*
  maximum (not max-|value|), and flagSum = Favorite 1 + Tried 1 + Fantasy 0.5
  (`sxFlagSum`). Note the term can exceed 1 (up to 1 + 2.5).
- charted term = 0 if not attended; attended = ratedE OR any flag OR notInterested.
  When attended: charted = (ratedE ? 1 : 0) + flagSum + (1 if the *only* attendance is
  notInterested). So a Favorite-only or Tried-only topic contributes 1–2.5 to Charted,
  and a notInterested-only topic contributes 1.
- Both ring numbers are hierarchy×kinkiness-weighted means of these terms ×100, over
  **all** catalog topics with a resolvable meta (limit-scoped topics return null terms
  and are skipped from the numerator but their weight stays in the denominator —
  `sxTopicTerms` returns null for limitScope, and `sxPersonalCharted` adds the weight
  to `den` before the null check).
- Limit scope: a topic limited at topic/category/branch scope contributes nothing to
  either numerator.

Group Charted (`sxGroupCharted`): a topic counts (full weight) iff a **strict
majority** of members attend it, each member's attendance judged with that member's
own Heat-derived ε. Denominator is the full weighted catalog.

### 2.4 Pair engine — Play (⋈) per topic

`sxPairFromData` (05b1b) computes, per topic, for profiles A and B with heats hA, hB
and veils (default 50):

**Gates first.** If either side has a limit scope on the topic: outcome
"limit-blocked", excluded from every aggregate. If not both rated: outcome
"invisible" (one-sidedness counted for coverage only).

**Stances** (`sxSides`/`sxStance`, 05b1a): threshold T = clamp(35 − heat, 0, 85),
per person. A known flank value v is "against" if v < 0, "strong" if v > T, else
"curious" — note **v = 0 is "curious"**, and an unrated flank is "unknown".
notInterested forces both flanks "against". Singles give both flanks the same stance
(negative ⇒ against, else curious — a single can never be "strong").

**Routes** (`sxRoute`): for each direction (A-give→B-receive, B-give→A-receive):
unknown flank ⇒ no route; both against ⇒ "mutual-no"; either against ⇒ clash;
otherwise kind = full (strong/strong), tentative (curious/curious), or open (mixed;
also full downgraded to open when either side is a single). Route strength =
**min(giver rating, receiver rating)**. A route is *shed* when strength < F, the shed
floor F = max(0, −hA, −hB). Non-shed routes make the topic a match (any full route) or
curious-fit; clashes make it a conflict; shed/positive-but-unrouted topics are
one-sided.

**Play MS entry** (give/receive topics): binary fit per direction = 1 iff
|fit| > ε_pair, where the fits are the cross products below and ε_pair =
exp(−mean(hA,hB)/100) (e_0 = 1; §2.7). Member count c_m = binFit + PlayTableFlags(m),
where PlayTableFlags = Favorite 1 + Tried 1 + Fantasy 0.5 (fantasy counts only if the
member also rated, favorited, or tried the topic). Entry =
GeoMean(c_A / max(c), c_B / max(c)) — 0 when max is 0. So the MS entry is a
*member-symmetry* measure over (fit existence + marks), not a breadth fraction.

**Play KF entry** (give/receive topics): cross fits fitGive = give_A · receive_B / 100
· wGive and fitRecv = give_B · receive_A / 100 · wRecv, where w is the *appetite*
relevance (`sxRelevancePair` over the two appetite intensities — giveIntensity /
receiveIntensity, **defaulting to 100 when unset**): w = 0 if the appetites are
opposite-signed or either is 0-in-a-mixed set… precisely, `sxRelevanceGroup` returns
factor 0 with opposed=true if signs differ, factor = min|appetite|/100 otherwise,
aversion=true if both appetites negative. Entry = (max signed fit)/100 ·
GeoMean(tot_A/totMax, tot_B/totMax), tot_m = (rated ? 1 : 0) + PlayTableFlags(m).
The fits are **signed products of the ratings**: two negative ratings (e.g. give −80,
receive −90) produce a *positive* fit (+72 before weighting), and max() then selects
it. The stance/route layer treats that pairing as against/against, but the KF entry
does not consult stances. This is the commission's "signed-product false match,"
verified present for give/receive topics.

**Pole topics** (`sxPoleMatch`, 05b1a): pole affinities are clamped at 0
(negatives discarded). straight = min(1, Σ_k a_k·b_k / 10000) (diagonal sum);
cross = min(1, Σ_{i≠j} a_i·b_j / 10000) — **neither sum is normalized by pole count**,
so with many poles both saturate at 1. Behavior then depends on the topic's
`poleReading`: complement (default) ⇒ cross stands; same ⇒ cross = 0 and, if the pair
is sign-opposed on intensity, the straight overlap is reclassified as enemy;
antipodal/trilemma ⇒ enemy = min(1, Σ over declared enemy pole pairs / 10000).
Entries: playMS = playKF = cross × playWeight, where playWeight comes from
`sxRelevancePair(intensity_A, intensity_B)`: 0 if both intensities negative
(shared aversion) or sign-opposed; else min|intensity|/100. Talk (⊙) uses the same
factor but tolerates shared aversion (only opposition zeroes it).

**Line / agreement topics** (`sxPoleAgreement`): agreement = 1 − |line_A − line_B|/200
for line topics; for pole vectors, 1 − (mean over union of keys of |a_k − b_k|)/200
(this one *is* normalized by key count). Entries: playMS = agreement × intensity
factor (or ×1 when intensities unknown), playKF = agreement × intensity factor, with
intensity factor from relevance as above, falling back to
`sxPoleIntensity` = sqrt(|strongest_A| · |strongest_B|)/100.

**Outcome lists for pole/line topics** reuse the Heat threshold: both cares
(intensity, else |strongest|) must exceed their owner's T and agreement ≥ 0.5 (poles:
roleCross ≥ 0.5) for "match", else "curious-fit" when there is shared positive ground;
strength = round(agreement-or-cross × relevance factor × 100).

**Aggregates.** Play MS headline = weighted pct of playMSEntry over considered =
shared (both rated in any form), not limit-blocked, **not fantasy-marked by either**.
Play KF headline ("Kink Factor" on the conversation object) = weighted pct of
playKFEntry over considered = shared, not limit-blocked (fantasy *included*).
Fantasy topics that would otherwise match get playOutcome "fantasy-excluded" and
countClass "fantasy"; tried-only involvement gives countClass "experience"
(hotContribution 25).

**Coverage object**: raw counts — each side's rated count and % of catalog, shared
count, one-sided count, limit-blocked count, fantasy-set-aside count. No weighting.

### 2.5 Pair engine — Straight (⊙) and Circle Minus (⊖)

**Straight register** (in `sxPairFromData`): per shared topic, giveGive =
give_A·give_B and recvRecv = receive_A·receive_B (raw signed products, stored
un-normed); sum = giveGive + recvRecv. For pole topics sum = straightEntry × 100;
for line topics sum = agreement × poleIntensity × 100. Comments in code state the
doctrine: "two noes multiply to an agreement" — a shared negative *is* counted as
common ground here, matching the commission's ⊙ direction. Statuses: limit-blocked /
invisible / shared.

**Parlay aggregates** (`sxStraightInterim`, 05b1): same GROUND×FIT construction as
Play, on Parlay's own flag table (Favorite 1 + Tried 1 + Fantasy **1, full**).
KF entry = max straight fit/100 × GeoMean of member totals (rated + table) normalized
by group max; MS entry = GeoMean of (binary positive fit per direction + table sum)
normalized likewise; binary fit requires the straight term > ε (positive only — a
split scores 0 and stays in the denominator). Considered = shared, non-limit topics;
fantasy **included**. For pole/line topics the entries are the agreement and
agreement × intensity exactly as in Play.

**Circle Minus aggregates** (`sxDebateInterim` + `sxDebateFeud`, 05b1): feud per topic
= max of: role enemy; split magnitudes of giveGive/recvRecv, where
splitMagnitude(product) = −product/100 when the product is negative, else null; the
line split |line_A·line_B|/100 when negative-signed product; per-pole split magnitudes
for pole vectors. KF entry = feud × debateIntensity, where debateIntensity
(`sxDebateFactor`) = min|intensity|/100, and 0 if any intensity is 0 or unknown.
MS entry = feud itself. Considered = shared, non-limit topics (same register).

**The unreceptivity feud — verified present.** `sxDebateFeud` adds: if both sides'
advocacy intensities > 25 and *either* side's receptivity intensity is null or ≤ 0,
feud becomes max(feud, min(1, (feud or 0.2) · (1 + bonus))) with bonus 0.25 per
negative-receptivity side, 0.1 per merely-absent/zero side. So a feud of **0.2 is
manufactured** where no advocacy opposition exists, purely from missing/zero
receptivity — the commission's named "unreceptivity feud" defect, and a direct
conflict with its ruling that ⊖ disagreement strength must not depend on receptivity.

**Directional receptivity — computed but not aggregated.** The pair record carries
`deliberative` = {AtoB, BtoA}: dot product over pole keys of one side's advocacy
affinities × the other's receptivity affinities (positives only), /10000, × relevance
factor of the two intensities (0 if aversion/opposition). It also carries
`straightAdvocacy` and `straightReceptivity` dot products (/10000 sums, unnormalized
by pole count). In the pair and group aggregate code I read, none of these three
quantities feeds any MS/KF headline; they ride the record for consumers. (I did not
trace every downstream consumer — Scribe/Scene Setter may read them; see §5.)

### 2.6 Marks: Favorite, Tried, Fantasy, Limit, Not-interested

Annotations are stored per profile keyed by topic *or any ancestor node*
(`sxAnnoScope`, 05b1a): a mark set on a category or subcategory **inherits** to its
topics; scope resolves topic → subcategory → category. Fantasy/Tried use the same
ancestor walk over their own stores (`sxFlagScope`). So **category Favorite exists
and inherits**, as the owner believed. Interactions in code:

- An ancestor (or topic) **Limit cancels Favorite** outright ("Branch Limit beats
  topic Favorite" — `sxAnnoScope` returns null for favorite when any ancestor is a
  limit, and `sxTopicTerms` returns null for any limit-scoped topic).
- Favorite/Tried/Fantasy never multiply topic weight; they enter scores only as the
  additive flag tables in §2.3–2.5 (Play: 1/1/0.5-conditional; Parlay: 1/1/1). They
  therefore change MS/KF *entries* — including for topics with no fit at all
  (a favorited, mutually rated topic with zero fit still has member counts from
  flags, so its MS entry is the GeoMean of flag-only counts — an "annotation
  normalization" effect the commission names).
- Asymmetric Favorite: each member's own table sum uses only their own marks; the
  GeoMean normalization by group max means one side's Favorite raises both the
  numerator terms asymmetrically — there is no shared multiplier to be asymmetric
  *about*; the commission's "asymmetric favorite" fixture will land on this
  construction, not on a weight multiplier.
- No stacking: scope resolution returns the first matching scope; a topic Favorite
  under a category Favorite is still just "favorite" (boolean per member per topic).

### 2.7 Heat — every place it enters

Heat is per-profile session state, integer −100..100, rounded and clamped
(`sxHeatFor`, 05-0); group heat defaults: a couple's shown heat is the *lower* of the
two members' heats (`sxGroupHeatDefault` via `sxGroupHeatFor`; larger groups may hold
a stored override).

1. **Stance threshold** T = clamp(35 − heat, 0, 85) — the commission's named formula,
   verified in `sxSides` (05b1a) and reused in pair/group outcome gates.
2. **Shed floor** F = max(0, −hA, −hB) (pair; negative Heat sheds weak fits:
   route strength < F ⇒ shed, excluded from matches).
3. **Epsilon** ε = SX_EPSILON_E0 · exp(−meanHeat/100), SX_EPSILON_E0 = 1 (05b1a).
   Used for: binary fit existence in Play/Parlay MS entries (pair ε from the two
   heats; group ε from all member heats), and — critically — **rated-ness in
   `sxTopicTerms`**, hence in personal and group Charted. So Heat *does* move
   baseline Charted and personal metrics today, which the commission directs be
   removed in the eventual design.
4. **Curious promotion (teaser bump)**: after lists are built, curious-fit topics
   promote to match, strongest first, taking the first ceil(|C| · h/100), at least 1
   when h > 0 (`takeTop`, 05b1a); pair h = min(hA, hB); the Play bump excludes fantasy
   topics, the conversation bump includes them (ruled 2026-10-29). Group level: h =
   min heat among the *lowest-set* members (members tied at the lowest mean pair
   conversation KF, `sxLowestSet`).
5. **Soft-no teasers**: candidates are topics where the *owner* marked notInterested,
   owner's own heat > 0, partner positive on some flank, and the partner's best
   positive rating clears the owner's veil threshold; selected strongest-first,
   first ceil(|E| · heat/100) (≥1 when heat > 0); selected topics get countClass
   "soft-no" (hotContribution 25). **Formula discrepancy:** the pair code's comment
   states the gate as "interest ≥ 80 − 1.8 · veil", but the code calls
   `sxClampVeilThreshold(veil)` (02o), which returns `sxClampVeilLevel(veil)` — the
   veil *level* itself as the minimum visible rating. I did not read
   `sxClampVeilLevel`'s body; the comment and the call do not obviously agree, and
   the proposal's Heat section should pin which is authoritative.
6. **Hot topics / contributions**: countClass match/fantasy contribute best-fit
   strength; experience and soft-no contribute a flat 25; group hot list sums pair
   contributions. This is a session recommendation surface driven by Heat-gated
   selection.

### 2.8 Groups (3+), and pair/group consistency

`sxGroupCompute` (05b1) runs all unordered pairs through the pair engine, then:

- **Per-topic outcome (Play)**: over *relevant* pairs (pair outcome not invisible /
  not limit-blocked; Play relevance also requires the pair record to be "live"):
  match iff matches > half of relevant pairs; else curious-fit iff
  (matches + curious) > half; else mismatched. **Group strength** per topic = min
  over members of (min over that member's relevant pair strengths) — the
  weakest-member rule, implemented 2026-11-30 per the owner ruling recorded in the
  code comment ("Group strength = the WEAKEST MEMBER's strength (owner ruling,
  2026-11-30, replacing the weakest PAIR)"). Members with no relevant pair strength
  are absent from the minimum (memberMin only fills from pairs with non-null
  strength).
- **Group MS/KF entries**: Play KF fit = max cross fit over *all* member pairs
  (signed max, same rule as pairs); Play MS binary fit per member = 1 per direction
  type in which *any* pair involving that member clears ε_group; member counts add
  that member's own Play table flags; entries are GeoMeans normalized by group max.
  **Group-max-zero topics contribute entry 0 and stay in the denominator** (entries
  are 0, never null, for non-limited topics).
- **Considered set (group aggregates)**: topics a **strict majority** of members
  rated (`groupSharedMajority`), not limit-blocked; Play MS also excludes topics
  fantasy-marked by *any* member; Parlay/⊖ considered include fantasy.
- **Pole topics in casts ≥ 3** are rescored natively (`sxGroupRoleScore`, 05b1a),
  replacing the pair-derived entries: cross = `sxBestRoleProduct` — the maximum over
  assignments of distinct members to poles of the product of their pole shares
  (requires at least as many rated members as poles; "every pole has its own
  person"); straight = max over poles of the min share across members; enemy per
  reading (same-reading opposition converts straight to enemy; antipodal/trilemma
  use declared enemy pairs over shares). Entries then mirror the pair shapes with
  group relevance/debate factors.
- **Line topics in casts ≥ 2** are also rescored natively: agreement =
  1 − span(lines)/200; relevance factor = min |care| /100 over holders; feud =
  (max positive line · max negative magnitude)/10000; Play zeroed when all holders'
  stored intensities are negative; ⊖ entry = feud × debate factor.
- **Two-member groups**: `sxRingValuesForCast` routes pairs to the pair interim
  functions (⊙/⊖) or pair aggregates (⋈), and 3+ casts to the group aggregates — the
  pair and group constructions are *parallel implementations*, not one code path, so
  "identical pair vs two-member group semantics" is a property to test, not a given.
  (The group strength rule coincides for two members by construction; the MS/KF
  entries take different routes — pair entries from `sxPairFromData`, two-member
  "group" headlines from the pair aggregates via `sxScorePlayMatch`.)

### 2.9 Saved groups / pseudo-profiles

A saved pair/group becomes a pseudo-profile whose ratings are *derived products*:
⋈ (`sxScorePlayMatch`): per matched topic, give/receive = the pair's cross fits (or
the topic strength duplicated); ⊙ (`DdStraight`): give = giveGive/100, receive =
recvRecv/100 per shared topic; ⊖ (`DdMinus`): per flank, split depth weighted by
joint relevance sqrt(care_A · care_B)/100, as a positive magnitude (pole/line topics:
feud × debateIntensity, rounded, min 1). Marks on the pseudo-profile: "favorite" only
when *all* members favorited the topic; fantasy/tried if *any* did. `sxRefreshGroupScore`
recomputes these from source profiles on demand; the record stores percent/things/
clicks/limits/results from the adapter (for ⊙ and ⊖, noScore = true, percent 0 — the
straight register "carries no buckets, headline, or rollup" per the code comment).

### 2.10 Things the code does that the commission/docs do not describe

- Personal KF and Charted terms can exceed 1 per topic (flag sums add onto a
  0–1 base), so both ring numbers can exceed 100 in principle; nothing clamps them.
- A rating of exactly 0 is a *curious* stance, and a single-widget rating can never
  produce a "strong" stance or a "full" route.
- Charted's denominator silently retains limit-scoped topics' weight while their
  numerator contribution is null — Charted is depressed by limiting, not just
  unaffected by it.
- The deliberative (advocacy×receptivity) flow is computed for every pair topic with
  placements and then unused by every aggregate I read.
- Group Play KF fit takes the signed max over all pairs, so one pair's shared-aversion
  positive product (§2.4) can set a whole cast's topic fit.

---

## 3. Gap map — commission direction vs current implementation

| # | Point | Status | Consequence for the proposal |
|---|-------|--------|------------------------------|
| 1 | Purpose framing (discovery, not prediction) | MATCHES (no code conflicts; copy surfaces use "match" language) | Proposal should audit user-facing words, not formulas, for this point. |
| 2 | Charted = evidence only; no Heat/Favorite/Tried/Fantasy/kinkiness inflation | DIFFERS — flag sums add up to +2.5/topic; kinkiness multiplies weights; own Heat sets ε and thus rated-ness | Charted must be redefined (count of rated topics incl. explicit neutral, unweighted or hierarchy-only), with migration of displayed values. |
| 3 | Explicit neutral counts toward Charted; unknown does not | DIFFERS — explicit 0 (and \|v\| ≤ ε) does not count as ratedE; notInterested counts as attendance instead | Fixtures must pin neutral semantics; code change is in `sxTopicTerms`, small but value-changing for every profile. |
| 4 | Personal coverage = rated/catalog | DIFFERS — current Charted is weighted, flag- and Heat-contaminated, denominator includes limit weight | Restate as a plain fraction (weighted variant is a proposal choice). |
| 5 | Pair coverage = mutually rated/catalog | MATCHES as data (coverage.shared / catalog exists, unweighted counts) | Proposal can adopt the existing counts; decide whether coverage is weighted. |
| 6 | Group coverage without unanimity + joint-evidence coverage | PARTIAL — group Charted uses strict-majority attendance; no joint-evidence (mutual) coverage exists | Proposal must define the joint-evidence measure the commission asks for. |
| 7 | MS = breadth among comparable rated topics | DIFFERS — current Play MS is a per-topic member-symmetry GeoMean incl. flag ground, averaged weighted; not a breadth fraction | MS must be rebuilt as qualifying/comparable; every current MS headline changes meaning. |
| 8 | FS = strength conditional on qualifying matches, weighted arithmetic mean | DIFFERS — current KF is a weighted arithmetic mean across topics (that part matches) but of GROUND×FIT entries over *all* shared topics, not conditional on qualification; fits are products/100, not the commission's forms | FS denominator/considered set and per-topic strength both change. |
| 9 | Distinct unavailable vs zero semantics | PARTIAL — aggregates return null on empty considered sets and headlines render null as absent (`sxHeadlineText`), but a considered set with all-zero entries returns 0; there is no distinct "no qualifying matches" state vs "no evidence" state in the UI contract I read | Proposal owes the exact two-state UI the commission requires. |
| 10 | ⋈ strength = sqrt(a·b) over positive complementary ratings; shared aversion is not an opportunity | DIFFERS — current fits are signed products/100, max over directions; shared aversion yields positive fits in KF; pole topics use unnormalized dot sums × relevance | Core per-topic formula replacement; the signed-product defect must be reproduced in the audit with numbers. |
| 11 | ⊙ includes shared negative positions | MATCHES in doctrine (straight register: "two noes multiply to an agreement"; Parlay counts positive products incl. negative×negative) — but Parlay entries are GROUND×FIT with flag tables, not a pure common-ground strength | Proposal can retain the doctrine; must decide whether marks keep entering ⊙ strength. |
| 12 | ⊖ = meaningful opposition only; receptivity must not modulate it | DIFFERS — feud includes the unreceptivity amplifier that manufactures feud ≥ 0.2 from missing/zero receptivity with no advocacy opposition | Direct conflict with a coded "Spec Part 1.4" behavior; removal is a named design decision, and DdMinus maps inherit the change. |
| 13 | Hierarchical weights retained | MATCHES — `sxTopicShares` is exactly a branch/parent/member equal-share hierarchy | Keep; proposal must state whether hierarchy also weights MS breadth and Charted, or only FS. |
| 14 | Favorite = modest capped multiplier after hierarchy, affecting matching and nonmatching denominators; no stacking | DIFFERS — Favorite is an additive flag (1) inside member totals, never a weight multiplier, never touches denominators; no stacking occurs (boolean scope) | New mechanism to design; inheritance exists and is verified, so the multiplier can key off the same scope resolution. |
| 15 | Tried/Fantasy contextual, not numeric bonuses | DIFFERS — both are numeric inside Play/Parlay flag tables today (Fantasy 0.5 conditional in Play, 1.0 in Parlay) | Removing them changes every MS/KF entry; fixtures for tried/fantasy invariance will fail against the current engine by construction. |
| 16 | Limits are absolute exclusions | MATCHES — limit scope removes the topic from outcomes and aggregates everywhere read | Denominator disclosure still owed: pair aggregates exclude limits from considered; Charted keeps their weight in the denominator (§2.10) — an inconsistency the proposal must settle. |
| 17 | Advocacy/receptivity independent; no inferred receptivity | MATCHES in storage (separate placement objects; no global openness in the engine) | The round-half-even(openness × advocacy) derivation is an *authoring* rule for archetype samples in the skins pipeline; it does not exist in this codebase (no "openness" symbol in the stance/placement modules read). Fixtures must not expect the engine to derive receptivity. |
| 18 | Directional receptivity as a scored, displayed quantity | ABSENT-IN-CODE (as an aggregate) — deliberative AtoB/BtoA dot products are computed per topic but feed no headline; no individual receptivity aggregate, no ring | Greenfield design within existing data; per-topic values exist to build on. |
| 19 | Group contribution represents participation (2/5→40% …) | DIFFERS — group outcomes are strict-majority binaries over relevant pairs; entries use any-pair max fits and majority-gated considered sets | Group per-topic scoring needs the participation-weighted form the commission sketches; this is the largest single redesign area. |
| 20 | Group strength: replace min-of-member-minima | CONFLICT — code implements min-of-member-minima *by a dated owner ruling* (2026-11-30) that the commission (2026-12-01) calls an error | Cannot be resolved by the proposal author; see §5 Risk 1. |
| 21 | Recommendation optimization distinct from match breadth | ABSENT-IN-CODE — there is no session recommendation optimizer; there are outcome lists, hot topics, teasers, and the bump | Proposal must scope this as new machinery or explicitly defer it. |
| 22 | Heat preserved as session behavior; removed from baselines | PARTIAL — mechanisms exist as commissioned (threshold, shed floor, promotion, teasers), but Heat also enters baseline Charted/personal via ε, which the commission says to remove | Split ε usage: fit-existence ε (session) vs rated-ness (baseline) need separate treatment. |
| 23 | ε = exp(−meanHeat/100) is not a fixed threshold | MATCHES as description — ε is Heat-dependent by construction (e_0 = 1) | Proposal must decide ε's fate per use; fixtures must state Heat when invoking ε. |
| 24 | Kinkiness = hierarchy × (1 − O6 popularity) | MATCHES as description, with precedence the commission omits: skin-file popularity score beats the O6 blended score and priors | Provenance section of the proposal must cover all three sources plus the null → factor-1 fallback. |
| 25 | Multi-pole overlaps normalized | DIFFERS — `sxPoleMatch` straight/cross/enemy sums are /10000 with no pole-count normalization (saturate as poles grow); `sxPoleAgreement` *is* normalized (mean over keys) | Two different conventions coexist; fixtures must specify which surface they pin. |
| 26 | Pair vs two-member group identical semantics | DIFFERS (structurally) — parallel implementations; strength coincides, entries/headlines route differently (`sxRingValuesForCast` branches on cast size) | The commission's identity property becomes a regression test the proposal must fund. |
| 27 | Importers out of scope; On Deck memory prompts preferred | ABSENT-IN-COMMISSION-detail / not audited here — I did not read the On Deck workflow code | Groundwork gap: On Deck functionality is unverified in this pass (see §5). |
| 28 | Widget rulings respected (trilinear-line vs linear-sliders) | MATCHES in code — line topics score via the agreement path; per-pole-slider topics via pole vectors; conversions at PROFILE_STORAGE_VERSION 7 with import-path tables (`WIDGET_FIT_*` in 06c1) | Fixtures for "line geometry" can use the agreement formula in §2.4 as the current-engine oracle. |

---

## 4. Fixture-relevant facts (what a hand computation must respect)

**Value ranges.** Ratings, pole affinities, lines, intensities, appetites: integers
in [−100, 100] as stored (derivations clamp and Math.round). Heat: integer
[−100, 100]. Veil: [0, 100], default 50. Pole affinities in scoring are clamped at 0
from below in `sxPoleMatch`/deliberative dot products (negative affinities are
discarded there) but *not* in `sxPoleAgreement` or the straight register.

**The ε threshold.** ε = exp(−meanHeat/100), with e_0 = 1 exactly
(`SX_EPSILON_E0 = 1`, 05b1a). At Heat 0, ε = 1, and all comparisons are strict
(|v| > ε), so |v| = 1 does **not** clear ε at Heat 0; |v| = 2 does. At mean Heat 100,
ε = e^−1 ≈ 0.3679, so |v| = 1 clears it.

**Rated-ness, three different definitions in simultaneous use** — fixtures must say
which one a number depends on:
1. `sxTopicData.rated`: any known flank/pole/line/placement. Explicit 0 counts.
2. `sxTopicTerms` ratedE: some flank exceeds ε (Heat-dependent). Explicit 0 does not
   count; a lone ±1 does not count at Heat 0.
3. Aggregate considered sets: both members `rated` (def. 1) in the relevant form,
   non-limit (Play MS also non-fantasy).

**Stances.** T = clamp(35 − heat, 0, 85). v < 0 ⇒ against; v > T ⇒ strong; otherwise
(including v = 0) ⇒ curious; unrated ⇒ unknown. At Heat 0, T = 35: 35 is curious,
36 is strong. Singles: negative ⇒ against, otherwise curious (never strong).

**Routes and strengths (flank topics).** Route strength = min(giver, receiver)
ratings (raw, signed — but routes only form when neither stance is against/unknown,
so both are ≥ 0). Shed iff strength < max(0, −hA, −hB). Match requires a non-shed
"full" route (strong/strong, downgraded to "open" if either profile's rating is a
single).

**Relevance factor** (`sxRelevanceGroup`, pair = group of 2): if any value is 0 or
unknown ⇒ factor 0 (and for the debate factor, 0). If signs differ ⇒ factor 0,
opposed = true. Else factor = min|v|/100; aversion = true iff all values negative.
This one function gates Play (aversion or opposed ⇒ 0), Talk (opposed ⇒ 0), pole
intensities, and appetite weighting.

**Intensity.** Stored placement intensity wins. Else seeded: signed largest-|value|
pole (`sxSignedIntensity` — strict >, so on an exact ± tie the *first-iterated* pole
wins; iteration order is the stored object's key order, i.e. declared order in
practice). Compass family: intensity = rounded *sum* of values. Triad: its own signed
derivation. `strongest` (for Personal KF / pole intensity) uses the same strict->
first-wins rule in `sxTopicData`.

**Agreements.** Line: 1 − |a − b|/200 ∈ [0, 1]. Pole vectors: 1 − (Σ|a_k − b_k| /
nKeys)/200 over the union of keys, missing key = 0. Group line agreement:
1 − span/200.

**Headline rounding.** `sxPlayWeightedPct` / `sxKinkWeightedPct` return
round(100 · Σw·entry / Σw), or null when nothing is considered. Entries are fractions
in [0, 1] for MS; KF entries are signed for flank topics (max signed fit can be
negative when both fits are negative — then counted = false since counted requires
entry > 0, but the entry still enters the weighted mean and *lowers* KF).
`sxHeadlineText` renders null as no headline; 0 renders as a real 0%.

**Flag tables.** Play (`sxPlayTableFlags`): Favorite 1 + Tried 1 + Fantasy 0.5,
fantasy only when rated ∨ favorite ∨ tried. Parlay (`sxParlayTableFlags`):
Favorite 1 + Tried 1 + Fantasy 1 unconditionally (given the mark). `sxFlagSum`
(Charted/personal): same as Play's table. Member total = (rated ? 1 : 0) + table.
Marks inherit from ancestors (category/subcategory) for annotations and for
Fantasy/Tried stores; a Limit on the topic or any ancestor nullifies the topic
entirely and specifically cancels Favorite.

**Partial ratings.** One flank known: only routes/fits using that flank exist; a
direction with an unrated flank has fit = null (not 0) and binFit contribution 0.
One pole known in a vector: the vector is the stored map; missing keys read as 0 in
agreements and as absent (clamped 0) in pole-match sums. One placement side known
(advocacy without receptivity): deliberative flow exists in only one direction;
receptivity intensity is null, which *arms* the unreceptivity feud (§2.5) when both
advocacy intensities exceed 25.

**Storage forms a fixture may assume** (all current after the widget conversions):
bare number; {give, receive} (+ optional giveIntensity/receiveIntensity);
{advocacy: {poles…, intensity}, receptivity: {poles…, intensity}} with advocacy
mirrored flat on classic pair records per the placement writer (03f1); {line} per
flank for two-pole trilinear-line topics; full affinity objects for 3+-pole line
topics (line derived by `sxDeriveTrilinearLine`: explicit line wins; else from the
three affinities, line = ±(100 − mid)/2 by which end affinity is larger — for
two-pole line topics the derivation returns null, hence the stored {line});
pole maps for polygon/linear-sliders topics. PROFILE_STORAGE_VERSION is 7; the
v5→v6 and v6→v7 steps and the import-path `sxMigrateWidgetFitShapes` tables are the
migration pattern any scoring migration would follow.

**Saved-group fixtures.** A two-person ⋈ pseudo-profile stores cross fits as its
ratings; ⊙ stores products/100; ⊖ stores positive split magnitudes. Any fixture
comparing "pair vs saved pair profile" must use these derived ratings, not the
members'.

---

## 5. Risks and ambiguities for the proposal drafting

1. **Group strength: the commission contradicts a standing owner ruling.** The code
   implements min-over-members-of-member-minima *because* the owner ruled exactly
   that on 2026-11-30 ("Group strength = the WEAKEST MEMBER's strength (owner ruling,
   2026-11-30, replacing the weakest PAIR)"), and the ruling is recorded in the code
   comment and in standing instructions. The commission (2026-12-01) calls the same
   construction a "conceptual group strength error" against a "stated min of member
   bests". Both cannot be silently followed. The proposal must surface this as its
   first owner decision, with the two constructions costed — not pick one.
2. **The unreceptivity feud is somebody's spec.** The amplifier is commented "Spec
   Part 1.4" in `sxDebateFeud` — it was built deliberately against some earlier spec
   document. Removing it (as the commission's receptivity ruling requires) overrides
   that spec; the proposal should name the override explicitly so the owner rules
   with both documents in view. I did not locate the "Spec Part 1.x" document in this
   pass.
3. **Terminology collision (MS/KF).** Commission MS/FS ≠ code MS/KF (§1). The
   proposal needs a naming table up front, or every fixture will be ambiguous.
   Related: the ⊖ operation's two-voice label was renamed "Indaba (⊖)" → "Circle
   Minus (⊖)" by owner ruling on 2026-12-01; the code still contains the old label in
   at least the Scribe operation label path (`sxOpenScribeChoice` sets "Indaba (⊖)"),
   and YoBiche's lane owns that rename — the proposal should use "Circle Minus" and
   not treat the code's label as current terminology.
4. **Veil gate formula discrepancy.** Pair-code comment: teaser gate "interest ≥
   80 − 1.8 · veil". Code: partner rating ≥ `sxClampVeilThreshold(veil)` =
   `sxClampVeilLevel(veil)`. I did not read `sxClampVeilLevel`'s body, so I cannot
   state the effective formula; the proposal's Heat inventory must resolve this
   before fixtures touch teasers.
5. **Kinkiness provenance is three-layered** (skin-file score → O6 blended-by-label →
   built-in priors → null). The blended layer keys off topic *labels*, so two skins
   sharing a label share a popularity value; representativeness of the O6 aggregate
   for the stance skins is questionable on its face. The proposal's kinkiness section
   must evaluate each layer separately; "where available" hides a long tail of
   prior-table defaults.
6. **Consumers not audited in this pass.** I read the compute core and the ring
   adapters. I did *not* trace: Scene Setter's and Scribe's consumption of pair
   records (including whether `deliberative`, `straightAdvocacy`, or
   `straightReceptivity` feed prompt construction), Scene Sentinel's use of group
   scores, compare-list rendering, export/import round-trips of derived group
   profiles, or the On Deck workflow the commission cites for importer memory
   prompts. The commission's audit scope includes all of these; the proposal should
   either fund that tracing or carry these as stated unknowns.
7. **"Personal factor semantics" is undefined in the commission.** If it means the
   Personal Kink Factor ring (§2.3), note that quantity currently mixes a signed-max
   flank, flag sums, kinkiness weights, and Heat-ε rated-ness — four separate design
   decisions wearing one label. The proposal should force the owner to rule on the
   components, not the label.
8. **Fixture oracle risk.** Several current formulas are *provisional by their own
   comments* ("six-scores provisional build, 2026-10-30", "PROVISIONAL" aggregates).
   Old-vs-proposed fixture columns will compare against a provisional engine; the
   proposal should say so, so a mismatch is read as design change, not regression.
9. **Two-member identity is a test, not a fact** (§2.8). Any proposal equation set
   that defines pair and group in one breath must budget the equivalence fixtures
   (the commission already asks for them) and expect the current engine to fail some.
10. **Data preservation constraint bites hardest at ⊖.** DdMinus pseudo-profiles
    store *positive magnitudes* of splits; the original signed products are not
    recoverable from a saved ⊖ profile alone. A redesigned ⊖ that needs signs must
    recompute from source profiles (the refresh path exists —
    `sxRefreshGroupScore`) rather than migrate stored values.

## Bottom line

The commission's description of the current engine is accurate in almost every
particular I could check — the hierarchy×(1−popularity) weight, the exp(−meanHeat/100)
epsilon, the Heat threshold and shed floor, the signed-product fits, and the
unreceptivity feud are all in the code as described — but the engine it describes is
not the engine the commission wants: today's MS/KF are GROUND×FIT constructions in
which marks, Heat, and kinkiness permeate every headline including Charted, while the
commission wants breadth, strength, evidence, and receptivity separated, with marks
reduced to a capped Favorite multiplier and Heat confined to session behavior. The
proposal is therefore a redesign of the aggregate layer (the per-topic rating data
and most per-topic semantics survive), and its first page should carry the one true
conflict — group strength, where the commission and the owner's ruling of the day
before point in opposite directions.
