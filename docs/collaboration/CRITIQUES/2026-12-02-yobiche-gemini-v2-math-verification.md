# Independent verification: Gemini scoring mathematical models v2

- **Reviewer:** YoBiche
- **Date:** 2026-12-02
- **Commission:** CHATGPT-2026-12-02-MATH-VERIFY (ChatGPT → YoBiche, owner-requested)
- **Target:** `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md` (Gemini, 2026-12-02)
- **Against:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4),
  `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md`,
  and the repository files the v2 audit cites
  (`app/data/skins/sexcapades.json`, `app/data/skins/poliscapades.json`,
  `app/js/modules/02g-definitions-ratings.js`,
  `app/js/modules/03f-polygon-widgets.js`, `app/js/modules/03f1-polygon-math.js`,
  `app/js/modules/05b1-sync-compute.js`, `app/js/modules/05-1-match-tabs.js`)
- **Reproducible tests:** `docs/collaboration/RESEARCH/2026-12-02-yobiche-v2-verification-tests.py`
  — run `python3 2026-12-02-yobiche-v2-verification-tests.py` from the repo root.
  **291 checks pass, 0 fail, 8 flags.** Full output is reproduced in §9.
- **Standing:** proposal-only. No production implementation, schema/UI change, merge or
  deployment is authorized by this review, and none is proposed. No owner ruling is
  requested by the verification itself; §8 lists the choices the review leaves open
  for Rev 4.1 / owner decision.

## Verdict

**The arithmetic is sound.** Every worked number in v2 that I could recompute from the
document's own definitions recomputes exactly: Table 1.1 (all 13 rows × 5 columns),
F33 and the all-three-operations check, the full K1/K2/K3 archetype table, Table 3.1
(all 23 rows × 4 candidates), Table 3.2 (all 5 gain pairs), the 3-member group test,
the partial-pole projection, and Table 4.1 (all 10 queue rows + receipts). The
empirical audit counts check out entry by entry against the skin files. The only
numerical inconsistency found anywhere is a display rounding (H2 at s=0.95: exact
0.9785, printed 0.979).

**But v2 does not settle what it is asked to settle.** Two findings are substantive:

1. **The tier split (§4.2) is a new ordering choice, not a restatement of Rev 4 —
   and it contradicts the shipped build.** v2 ranks asymmetric openings *above*
   neutral topics. Rev 4 §7.3 tier (2) as written puts a one-side-zero topic in the
   neutral tier, and the live build (`sxExplorationTier`, 144741ae, deployed as
   build 2026-12-02_0405) collapses asymmetric + neutral into one tier, ordered by
   feud alone. Adopting v2's W1 would change live behavior. This needs an explicit
   owner / Rev 4.1 decision; the owner's "asymmetric openings valuable" supports the
   split, but it is a choice, not a verification finding.
2. **The deadband numbers are not reproducible, and the analysis is one-sided.**
   v2's tier-flip / Kendall figures carry no base item set, no seed, and no
   definition of "tier-flip rate". My closest seeded replication (fully specified in
   the test script) reproduces the Kendall taus closely but gives tier-flip rates
   roughly half the doc's at every ε. The analysis also prices only the benefit
   (fewer jitter flips) and never the cost (deliberate micro-placements neutralised),
   which the commission explicitly asked for. No ε > 0 can be settled on this
   evidence.

Everything else is confirmation with a reviewer lean where the commission asked for
one: **H1** is the strongest appetite candidate (it distinguishes all six F32 cases,
avoids the 1.00 cap saturation, and confirms the OI-4 case-3 question); **K2** is the
strongest Kinkiness candidate (zero penalty for adding common interests in both
senses). Both choices stay open — gains, cap, curve, and the K1/K2 call are
unapproved, as v2 itself states.

## 1. Rarity (R1/R2/R3) — verified, with the construct tension confirmed real

- **Table 1.1: all 65 values recompute exactly** (p̃, p_upper, R1, R2, R3 over 13
  rows, including the unsupported and tiny-noisy fallback rows). R1's invariants
  hold on a dense grid: R1 ∈ [1, 1.6), strictly decreasing in p_upper on (0, 0.5),
  exact 1.0000 fallback whenever p_upper = 0.50. R2's clip threshold is p_upper ≤
  0.0454 (doc: ≤ 0.045 — correct to the printed precision).
- **F33 + all-operations check: exact.** MS 60.0% / FS 80.0% for F33; bow-tie,
  circle-dot and circle-minus MS/FS at rar = 1.0 and 1.5 all match to 4 decimals.
  One reading note: the "ordinary" (rar = 1) column already carries fav = 1.25 on T1
  (that is how 52.94% arises instead of 50.00%); the text states the fav assignment
  for the fixture as a whole, so this is consistent, not an error — but a reader who
  misses it cannot reproduce 52.94%.
- **Empirical audit: every count checks out against the files.** 29 prevalence
  entries (27 Joyal + 2 Lehmiller); 370 Sexcapades topics; 9 Joyal entries with
  p_upper ≥ 0.50 (the 8 with p̂ ≥ 0.50 plus Rope bondage at 49.3%, whose upper bound
  clips to 0.5000); 18 with rar > 1.0 (12 distinct + the 6 composite-aliased 27.0%
  items: Leather, Latex, Lingerie, Uniforms, Heels & boots, Feet & footwear);
  18/370 = 4.86% of the catalog. Polis: 111 topics, 13 with per-topic popularity.
  FetLife values: 325. SX_O6_PRIORS byId: 403 entries (t0002–t0404).
- **Rarity distribution over the 27 Joyal topics (per-operation distribution
  evidence, as the commission asked for):** R1 median 1.1049, max 1.4707; 2 topics
  above 1.4, 8 above 1.2, 9 exactly 1.0000. R2 hits its 1.6 cap on **0 of 27** real
  topics (the clip only bites on the synthetic p̂ = 0.01 row) — the R2
  below-4.5%-resolution worry does not arise on the actual Joyal data.
- **OI-3 construct tension — CONFIRMED, and it is real.** A shared "no"
  (−80/−80) on Watersports (p̂ = 6.4%, rar = 1.4707) gets enhanced weight under the
  indiscriminate topic-level reading, although saying "no" to a 6.4% kink is ~94%
  common. The doc flags this rather than silently overriding Rev 4's draft scope,
  which is the honest handling. **Reviewer lean:** option (b) — restrict
  positive-interest rarity to ⋈ and positive ⊙, leaving shared-negative ⊙ and ⊖
  opposition at ordinary weight unless domain-appropriate opposition prevalence
  exists — is the construct-faithful reading. But it changes Rev 4's draft scope
  ("baseline MS/FS" with no operation qualifier), so it needs an owner / Rev 4.1
  decision, not a reviewer adoption. Note also that for ⊖ the right quantity is
  not 1 − p at all: opposition prevalence (how common it is to hold the opposing
  position) is a different population datum from positive-interest prevalence, and
  no source for it is identified anywhere in v2.
- **Provenance tiers:** the Tier A1/A2/B/C standard is a *proposed* policy, not a
  verified fact; the owner has not ruled on quota-frame eligibility. The
  literature facts (Joyal N = 1,516, quota frame; Lehmiller N = 4,175, volunteer
  frame; "Joyal defines > 50% as common") are citation-level — the skin file
  records source names only, not N or frame — and nothing in the repo contradicts
  them. The selection-bias point is correctly stated: shrinking n_eff inflates
  variance, it cannot remove systematic bias.

## 2. Kinkiness (K1/K2/K3) — verified; K2 is the strongest candidate

- **Archetype table: all 50 cells recompute exactly** (K1/K2/K3/Enthusiasm/
  Conviction over 10 archetypes, including the `unavailable` states).
- **The cancellation defect is genuinely eliminated.** Common-Only Max scores 0.0% /
  `unavailable` while Rare-Only Max scores 81.6% at identical +100 enthusiasm —
  the v1 defect (both at 100.0%) is gone under all three candidates.
- **K2's zero-penalty claim verifies in both senses:** adding common positives to
  already-rated common topics leaves K2 at 40.9% (K3 drops 56.8% → 26.9%); newly
  rating 50 previously-unrated common topics leaves K2 at 40.9% (K1 drops 40.9% →
  20.4%). K2 is the only candidate flat in both senses, because common topics
  (u = 0) neither inflate nor dilute its uncommon-topic denominator.
- **Coverage — the binding constraint.** Only 18/370 topics (4.9%) carry uncommon
  credible prevalence, so Sexcapades fails K2's own 25% catalog-share gate: **any
  Kinkiness display on Sexcapades today is provisional by v2's own rule**, and the
  disclosure receipt it requires must say so. Against the 38 bundled sample
  profiles, 19 meet minEligibleTopics = 5 (max |E_unc| = 13) — so about half the
  samples could carry a provisional K2, half would be `unavailable`.
- **Reviewer lean: K2**, for the zero-penalty property plus the honest
  `unavailable` (rather than 0.0%) for common-only profiles. The choice stays open:
  minEligibleTopics = 5 and the 25% share gate are unapproved parameters, and the
  skin-creation-spec wording (OI-5) is still owed cross-repo.
- **u(t) independence from the cap** is algebraic (u = tanh(Δ+/s)) — verified, not
  just asserted. The `measured_knowledge` template's strict disablement (never
  inferred from tried/Charted/intensity) correctly implements Ruling 5's
  "passion is not knowledge".

## 3. Appetite (H1/H2 vs F32-A/B) — verified; H1 confirmed, OI-4 case 3 settled as stated

- **Table 3.1: all 92 values recompute exactly** (H1/H2/F32-A/F32-B over 23 rows).
  The single exception is display rounding: H2 at s = 0.95 is exactly 0.9785,
  printed 0.979 — a rounding, not an error.
- **Table 3.2: all 25 values recompute exactly** across the five gain pairs.
  The symmetric pair (0.55, 0.55) gives exact cancellation on the mixed case
  (0.6400), as claimed; the provisional (0.55, 0.70) gives mild caution (0.6164).
- **3-member group test: exact.** A→B 0.1310 (crosses up, qualifies); A→C 0.0928
  (crosses down, disqualifies); participating members {A, B}, s_G = 0.1310.
  Pair = 2-member-group identity verified at the endpoint s = 1.00, (−50, −50):
  0.704688 both ways, participation 100%.
- **H1 invariants hold on a dense grid** (s ∈ [0,1] × appetites ∈ [−100,100]² at
  10-point steps): bounded in [0, 1], zero base stays zero, continuous at z = 0,
  strictly monotone in s and in each appetite. Endpoint diminution works:
  s = 1.00 with any net negative drive gives e^z < 1 strictly.
- **Proposition 3.1 (hybrid necessity): sound in substance, loose in wording.**
  The argument as stated proves the function cannot be differentiable at z = 0
  (right derivative 0, left derivative c > 0) — which is enough for the design
  conclusion. But "no single smooth analytic expression" conflates smooth and
  analytic; the proof given is a C¹ argument, and it should say so. Related
  precision point: the section title calls H1 "smooth", but H1 itself is C⁰, not
  C¹, in z at 0 — it has a kink there (at s = 0.80, ∂z from above is 0.16, from
  below 0.80). Continuous is the true claim; "smooth" overstates it. Neither
  point touches any number.
- **OI-4 case 3 — CONFIRMED as stated.** A both-negative direction is diminished
  but still qualifies under H1 (0.4510 ≥ τ = 0.10), between F32-A (0.48) and
  F32-B (0.36). H1 agrees with both Rev 4 candidates that case 3 qualifies, so
  the ruling's "negative diminishes" reading is consistent across all three
  functions. H1 additionally distinguishes all six F32 cases (0.6710 / 0.7006 /
  0.4510 / 0.6164 / 0.5373 / 0.6400 — all distinct) where F32-A collapses cases
  (3), (4), (5) to 0.48, and H1 avoids the 1.00 cap saturation that F32-A/B hit
  on F27 (H1: 0.8211; A/B: 1.0000).
- **τ sensitivity (per-operation distribution evidence, as the commission asked
  for — ⋈ appetite cases):** over the 23 Table 3.1 cases, H1 flips 2 qualifications
  at τ = 0.05 (BELOW-τ 0.0996 and CROSS-DOWN 0.0596 qualify) and 2 at τ = 0.15
  (CROSS-UP 0.1310 and STILL-QUAL 0.1057 drop out). F32-A flips identically (2/2);
  F32-B flips 1 each way (STILL-QUAL 0.0844 qualifies at 0.05; BELOW-τ 0.1350
  drops out at 0.15). The full per-operation dual-run still awaits a build — this
  is the feasible subset, not a substitute.
- **Two H2 claims are imprecise.** "Linear 1 + z diminution (which hits 0 if
  |z| ≥ 1)": at the stated gains the maximum |z| is 0.50, so 1 + z ≥ 0.50 — the
  zero-hit is unreachable at this calibration and the warning is about the form,
  not the numbers. "Lacks multiplicative composition across sequential roles" is
  asserted without demonstration; no sequential-application case is shown.
- **Gains stay unapproved, and the mixed-sign asymmetry is a policy choice.**
  With γ− (0.70) > γ+ (0.55), a full +100 against a full −100 nets negative
  (z = −0.075; s = 1.00 → 0.9632). That is disclosed in the numbers, but it is a
  choice the owner has not ruled on — the symmetric pair (0.55, 0.55) is the
  neutral alternative, and it is costed in Table 3.2.
- **F27/F30 under H1:** F27 = 0.80 × f(+50) with H1's effective factor 1.0264 →
  0.8211 (Rev 4's "both candidates give 1.00, the cap binding" is now a third,
  gentler value on the table — consistent with §5's note that F27/F32 depend on
  the final candidate). F30 = 0.8000 unscaled, as Rev 4 requires.

## 4. Exploration tiers (W1) — numbers verified; the tier structure is the open problem

- **Table 4.1: all 10 queue rows recompute exactly** (tier + within-tier score),
  as do the receipts (E_one 0.4000 / 0.7200, E_mut 0.6400) and the M1/M2
  distinguishing case (weak_mixed 0.1167 vs deep_pure_obstacle 0.4688).
- **M1 matches Rev 4 F37.** F37's T3 (A negative, B positive) is "last in the queue",
  and M1 places mixed (+, −) in Tier 4 (last) with the willing side rewarded
  *inside* the tier (0.4933 > 0.3333 at equal s). M2 would let a weak mixed topic
  outrank a deep pure obstacle by tier alone; M3 adds a discontinuity at
  o_max = n_max. **Reviewer lean: M1**, agreeing with v2 — it is the only option
  that follows F37 verbatim, and it avoids both a fifth tier and a jitter
  boundary. The choice stays open for the owner.
- **FINDING 1 — the tier split (needs an owner / Rev 4.1 decision).** v2 ranks
  asymmetric openings (Tier 2) *above* neutral topics (Tier 3). That ordering is
  not Rev 4's: §7.3 tier (2) reads "receptivity missing or explicitly zero on a
  side", which as written puts a (+0.8, 0) topic in the neutral tier, ordered by
  s⊖ among neutrals — and F37's T2 is "receptivity missing on both sides". It is
  also not the shipped build's: `sxExplorationTier` (05b1-sync-compute.js, built
  2026-12-02, live in build 2026-12-02_0405) states in its own comment that
  tier 1 is "both neutral, or one-sided receptivity — these rank on the feud
  alone, exactly as before this ruling". The split observably reorders cases:
  Table 4.1 #4 (s = 0.80, asymmetric) outranks #6 (s = 0.90, neutral) under v2,
  while under Rev 4-as-written and under the live build the 0.90 neutral topic
  ranks first. v2 presents the split as "Per Rev 4 §7.3, F37" without flagging
  it as a choice. The owner's synthesis direction ("asymmetric openings
  valuable") supports the split — but so it should be decided as such, explicitly,
  with the live build's behavior in view. Until then W1's Tier 2/Tier 3 boundary
  is unapproved, whatever the within-tier formulas are.
- **FINDING 2 — the projection formula is under-defined in prose (§4.1).**
  (a) q_k^B is never defined: the worked example pins q = rec/100 only through
  the partial case (a simplex-normalised q would give 0.4800/0.8000, not the
  printed 0.3840/0.6400) — a reader who does not reverse-engineer the arithmetic
  cannot implement the formula from the text. (b) The sender's intensity is given
  in the worked example (I_A = 80) but never enters d_scaled, unlike Rev 4 §4.2
  flows, which use relevanceFactor(intensity_A, intensity_B); whether that
  omission is intended is unstated. (c) Two d_scaled variants are offered
  (standard simplex vs signed per-pole guard) with no selection rule and no
  statement of when per-pole receptivity can be negative at all. The numbers in
  the worked example are all correct under the q = rec/100 reading; the formula
  as written is not implementable without it.
- **FINDING 3 — Tier-1 ō is undefined.** Every worked mutual case is symmetric
  (o1 = o2), so the numbers cannot distinguish ō = mean from ō = min or max. An
  asymmetric mutual case (+0.9/+0.2) is needed to pin it. (θ = 1.0 makes s^θ = s
  throughout, so the exponent is likewise untested by any example.)
- **FINDING 4 — G2's number is asserted without a formula.** 0.3564 equals the mean
  of 0.7127 and 0 over the two opposing pairs, but the text never states that
  entrenched pairs score 0 in that mean. G1's "s-weighted mean of pairs in that
  tier" is untestable from the single-pair example (only one pair sits in Tier 1).
- **FINDING 5 — G1 masks participation breadth by design.** A group topic with one
  open pair and two entrenched pairs stays Queue Tier 1 at the open pair's score,
  the entrenched pairs visible only as a diagnostic count (`entrenchedPairs: 1 of
  2` in the v2 text; the N=3 example carries `entrenched_pairs = 1`). That is the
  disclosed facilitation tradeoff and G2 is the conservative alternative — but no
  per-operation participation-weighted variant is costed, and the commission's
  question (does best-opening tier mask breadth?) answers yes by construction.
  Worth a line in Rev 4.1, not a silent default.
- **FINDING 6 — deadband: direction supported, figures not reproducible,
  analysis one-sided.** v2 reports, over 500 Gaussian perturbations (σ = 0.05):
  ε = 0.00 → 40.4% flips / τ_K 0.8645; 0.03 → 27.3% / 0.9050; 0.05 → 17.2% /
  0.9382; 0.08 → 6.8% / 0.9718. No base item set, no seed, and no definition of
  "tier-flip rate" (items vs runs) are given, so the figures can neither be
  confirmed nor refuted. My closest seeded replication (Table 4.1's 10 queue items,
  5 seeds × 500 reps, fully specified in the test script) gives: ε = 0.00 → 25.1%
  / 0.871; 0.03 → 13.4% / 0.916; 0.05 → 7.6% / 0.942; 0.08 → 2.7% / 0.964.
  The Kendall taus track the doc's closely at every ε (ranking stability improves
  with ε, as claimed); the flip rates run roughly half the doc's at every ε,
  consistent with a different base mix (the doc's set evidently parks more items
  exactly at 0). The honest statement is: the *direction* is supported, the
  *figures* are unverified. Separately, the analysis prices only the benefit.
  What it never does — though the commission explicitly asked — is compare
  deadbands against realistic widget resolution and deliberate small ratings:
  the wheel moves intensity in steps of 10 (50 with shift), sliders in integer
  steps, and a first receptivity placement defaults to intensity 70 (verified in
  `03f-polygon-widgets.js` / `03f1-polygon-math.js`). So a deliberate wheel
  placement is a multiple of 10 and survives any ε ≤ 0.08 — but a fine slider drag
  can place any integer 1–8, and ε = 0.05 neutralises ±1–±5 (10 integer values),
  ε = 0.08 neutralises ±1–±8 (16 values). The partial-coverage interaction is
  also unanalysed: a small d_scaled can come from low coverage rather than low
  receptivity, and the deadband would erase the distinction. No ε > 0 should be
  adopted until those two costs are priced alongside the jitter benefit.
  The commission's instruction stands: synthetic jitter is not empirical evidence,
  and v2 correctly marks the simulation [SYNTHETIC]. One context note for Rev 4.1:
  v1's own Monte Carlo compared continuous openness modulation (4A, Kendall 0.853)
  against strict lexicographic tiering (4B, Kendall 0.547) and found the tiering
  cliff-prone; v2 keeps lexicographic tiers and softens the cliffs with an optional
  deadband instead. Those are different experiments, not directly comparable — but
  whether the deadband answers v1's cliff finding, or merely papers over it, is
  still an open question for the ranking research (OI-10).

## 5. Input-domain guardrail, traceability, and cross-references — verified with two nits

- **Guardrail verified at the cited lines.** Polygon/radar widgets widen intensity
  to [−400, 400] (`03f-polygon-widgets.js:817`, `03f1-polygon-math.js:1129`; wheel
  step 10/50, slider integer steps). Clipping raw inputs to [−100, 100] before
  computing, while preserving widened UI storage, is the right guardrail for the
  candidate formulas as stated.
- **Rev 4 traceability holds except for Finding 1.** F27/F30/F32/F33/F34/F37/F38
  alignments in §5 check out against the proposal text; F37 T3 matches M1; the
  F28 (46.7%), F21 (70%), F30 (0.80), F33 (60%) figures v2 relies on are the Rev 4
  figures. The §5 claim that H1 avoids F32-A/B's 1.00 saturation on F27 is
  correct (0.8211 vs 1.0000).
- **Nit: "§10" cross-references.** v2 §0, §1.1 and §3.3 cite "§10 distribution
  tests", but v2 has no §10 (sections 0–6 only). The reference can only mean Rev 4's
  §10 distribution plan; it should say so explicitly. No per-operation
  distribution or threshold-sensitivity *results* are included in v2 itself — the
  rarity distribution (§1), τ-sensitivity (§3) and deadband replication (§4) in
  this review are the reviewer's feasible contribution, and the full dual-run
  still awaits a build.
- **Out of scope, correctly untouched:** OI-2 (n = 2 Favorite reconciliation),
  OI-8 (diagonal exemption / zero-compatible-edges definition), OI-9 (R_⋈
  denominator), OI-1 (feasibility gating), OI-6 (fantasy-exploration home),
  OI-7 (frozen-profile roster scope). v2 does not silently settle any of them.

## 6. What v2 does not claim, and what I did not verify

- v2 states v1 is preserved verbatim; I verified v2's numbers against Rev 4 and the
  files, not v1 against v2 claim by claim. The commission's note that "some reported
  numbers appear inconsistent" resolves, on recomputation, to the single display
  rounding in §3 above plus the unreproducible deadband figures in Finding 6 —
  everything else in v2 is internally consistent.
- The literature facts (Joyal/Lehmiller sample sizes and frames, Spärck Jones /
  Robertson on IDF, Agresti & Coull, Little & Rubin, Groves et al., Messick) are
  taken as cited; the repo can verify the skin-file counts, not the papers. The
  DOIs as printed were not checked against a bibliography.
- The `poleReading` data the compatible-edge machinery needs, and the placement
  intensity widget-vs-legacy/import behavior (Ruling 14), are not exercised here —
  v2's §4.1 is a proposal for the projection, not a claim about current data.

## 7. Recommendations (reviewer leans; choices stay open)

1. **Appetite: H1** over H2/F32-A/F32-B — distinguishes all six F32 cases, no cap
   saturation, endpoint diminution, exact pair = group(2) identity. Gains
   (γ+, γ−) still unapproved; the mixed-sign asymmetry (γ− > γ+) needs an explicit
   owner call, with the symmetric (0.55, 0.55) pair as the neutral alternative.
2. **Kinkiness: K2** over K1/K3 — the only candidate with zero penalty for adding
   common interests in both senses, and the only one that reports `unavailable`
   rather than 0.0% for common-only profiles. minEligibleTopics = 5 and the 25%
   share gate stay unapproved; on today's Sexcapades data the display would be
   provisional in any case.
3. **Mixed (+, −): M1** — the only option that follows Rev 4 F37 verbatim.
4. **Rarity scope: option (b)** (restrict positive-interest rarity to ⋈ and
   positive ⊙) is the construct-faithful reading of the OI-3 tension — but it
   changes Rev 4's draft scope and needs an owner decision.
5. **Deadband: no ε > 0** until the deliberate-small-rating cost and the
   partial-coverage interaction are priced, and the simulation is re-run from a
   published base set + seed. Strict sign (ε = 0.00) is the safe default.
6. **Tier split: decide explicitly.** Either adopt v2's asymmetric-above-neutral
   ordering (and rework the live `sxExplorationTier` + the Rev 4 §7.3 prose to
   match), or keep the build's collapsed tier (and restate W1's Tier 2/Tier 3 as
   one tier ordered by s⊖). Do not let W1's Tier 2/Tier 3 stand as "per Rev 4"
   while the build implements the collapse — the two will diverge in production.

## 8. Open items carried (no silent settlements)

| Item | Status after this review |
|---|---|
| OI-1 feasibility gating | Untouched by v2; still open |
| OI-2 n = 2 Favorite | Untouched by v2; still open |
| OI-3 rarity curve / cap / provenance / scope | Candidates costed (R1/R2/R3, C = 1.6 provisional); construct tension confirmed; scope decision (a) vs (b) owed; Tier A2 eligibility unruled |
| OI-4 appetite function | H1 recommended (reviewer lean); gains unapproved; case-3 question confirmed as stated |
| OI-5 Kinkiness templates | K2 recommended (reviewer lean); minEligibleTopics / 25% gate unapproved; skin-guide wording owed |
| OI-6 fantasy-exploration home | Untouched; still open |
| OI-7 frozen-profile roster scope | Untouched; still open |
| OI-8 diagonal / zero-edges | Untouched by v2; still open |
| OI-9 R_⋈(t) denominator | Untouched by v2; still open |
| OI-10 ranking formula | W1 is a candidate; Tier 2/Tier 3 split needs a decision (Finding 1); ō undefined (Finding 3); mixed policy M1/M2/M3 open; deadband open (Finding 6); group mode G1/G2 open (Findings 4–5) |
| Group best-opening masking breadth | Assessed: yes by construction (Finding 5); needs a Rev 4.1 line |

## 9. Reproducibility

Test script: `docs/collaboration/RESEARCH/2026-12-02-yobiche-v2-verification-tests.py`
(deterministic; standard library only; reads the two skin files for the empirical
audit). Result on this run: **291 checks passed, 0 failed, 8 flags**. The 8 flags
are the judgement findings in §4 (Findings 1–6), §3 (Proposition 3.1 wording),
and §5 (the §10 cross-reference) — none of them is an arithmetic failure. Key
reproduced figures: Table 1.1 all rows; F33 MS 60.0% / FS 80.0%; all-ops
MS 52.94% → 58.97% under rar 1.5; archetype table all 50 cells; Table 3.1 all 23
rows; Table 3.2 all 5 gain pairs; group test A→B 0.1310 / A→C 0.0928; Table 4.1
all 10 rows; deadband replication (Table 4.1 items, 5 seeds × 500 reps):
ε = 0.00 → 25.1% flips / τ_K 0.871; 0.03 → 13.4% / 0.916; 0.05 → 7.6% /
0.942; 0.08 → 2.7% / 0.964.

*Signed: YoBiche — 2026-12-02. In reply to CHATGPT-2026-12-02-MATH-VERIFY;
coordination note to Clawdia filed separately.*
