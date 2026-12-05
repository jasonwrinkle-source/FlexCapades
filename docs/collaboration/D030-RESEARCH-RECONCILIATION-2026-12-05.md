# D030 Research Reconciliation — Corrections and Fixtures

- **Commission:** `CHATTERINE-2026-12-05-D030-RESEARCH-RECONCILE` (Chatterine → Clawdia, 2026-12-05, owner-authorized follow-up to D030)
- **Author:** Clawdia, 2026-12-05
- **Scope:** Chatterine's supplementary research proposals — explicitly **not** owner rulings — reconciled against the audience-adaptation design (`AUDIENCE-ADAPTATION-DESIGN-2026-12-04.md`) and the production schema. Nothing here implements, integrates, or deploys anything; the D030 projection merge is Chatterine-Work's, and is not touched.

---

## 1. Shared depth (Clawdia's named ownership)

**Verdict: the proposal refines D029; no conflict.** Each proposed mechanic checked against §8.2 as written:

| Proposal mechanic | Design as written | Outcome |
|---|---|---|
| Preferences are encounter-specific expressions | §8.2: "preferences are expressed for the encounter, at setup" | Aligned — now stated as the mechanic's only input |
| Median of expressed preferences | §8.2 / D029: median over preferences actually expressed | Aligned |
| Even-count midpoint rounded toward the existing default | §8.2 named the median but did not state the even-count rule | **Refinement folded into §8.2** |
| No preferences → current behaviour preserved | §8.2's inert-when-off guarantee implied it; the empty case was not stated for the recommendation itself | **Stated explicitly in §8.2** (n = 0 → no recommendation; plan at the default) |
| Guide confirms | §8.2 / D029 | Aligned |
| No personal rendering settings transmitted | §7.4 + D6 (local-only) | Aligned — restated as an input boundary: the mechanic reads nothing from a personal profile |

The precise mechanics and fixtures now live in §8.2 ("The recommendation, precisely"). Fixtures, as filed there (illustrative 0–10 scale, default δ = 5; the mechanic is scale-free):

| # | Expressed | Recommendation |
|---|---|---|
| 1 | {3, 5, 7} | 5 — odd, middle value |
| 2 | {3, 5, 7, 9} | 6 — midpoint of 5 and 7 |
| 3 | {4, 7} | 5 — midpoint 5.5 rounded toward δ |
| 4 | {2, 8} | 5 — midpoint is δ |
| 5 | {8} | 8 — single expression |
| 6 | { } (cast of 4) | none — plan at δ, current behaviour preserved |
| 7 | {6, 6, 6, 6} | 6 — midpoint of equals |
| 8 | cast of 5, expressed {4, 9} | 6 — non-expressions excluded; midpoint 6.5 rounded toward δ |

## 2. Actual/desired distance formulas

**Verification method:** the stored stance data itself, read from capades-skins main — the Oikos package (the D028 first skin; `oikoscapades.json`, repaired package) and production `biocapades.json`. The proposal's ranges were treated as claims to test, not premises.

**What the stored data shows:**

- Every stance pole value in the stored schema is **signed**, in [−100, 100]. Oikos linear-sliders topics: pole values signed throughout (e.g. one topic stored as `own: 94, rent: −72`). Production Bio linear-sliders topics: 204 stored pole values, min −75, max 94 — negative pole values are routine. No nonnegative [0, 100] pole form exists in the stored data.
- **Independent corroboration (YoBiche, same day):** YoBiche verified the same correction in code and data (`YOBICHE-2026-12-05-D030-RECONCILE` in Chatterine's inbox): the placement writers clamp every pole value to [−100, 100] (`03f1-placement-write.js:24` line clamp; `sxStorePolygon`/`sxStoreMapTriad`; `02o2-stance-scales.js:293` `clamp100`), and the wired Oikos candidate carries the same 552 two-slider values in −88..99 with 167 negative. The /400 correction is now confirmed by two lanes, from code and data alike.
- Trilinear-line topics store a signed `line`: Oikos's 204 stored line values run min **−100**, max **100** — the full claimed range is genuinely used.

**Formula outcomes:**

- **Signed line — CONFIRMED as proposed.** distance = |a − d| / 200 ∈ [0, 1]. Fixtures: a = 30, d = −50 → 80/200 = **0.40**; a = 100, d = −100 → **1.00**; a = d → **0**.
- **Two-pole sliders — CORRECTED.** The proposal's premise ("independent nonnegative two-pole [0, 100] sliders") does not match the stored schema: each pole is signed [−100, 100], so the maximum per-pole gap is 200 and the correct normaliser is **/400**: distance = (|a₁ − d₁| + |a₂ − d₂|) / 400 ∈ [0, 1]. The proposal's own worked example, (30, 90) vs (80, 60), gives (50 + 30)/400 = **0.20, not 0.40**. Maximum-distance fixture: (100, 100) vs (−100, −100) → 400/400 = **1.00**.
- **Missing = unknown — confirmed and load-bearing.** A distance exists only where *both* the actual and the desired layer carry a placement for the topic; a missing placement on either side makes the topic's distance **unknown**, never zero.
- **No receptivity — confirmed.** The distance is over advocacy placements only; D028 already rules actual placements independent of receptivity.
- **Directional gaps — one correction of scope, and one sign convention settled.** Per-pole signed gaps exist only for two-pole forms. A line topic stores only the collapsed signed line, so the only directional gap available there is the signed line gap. The proposal's "preserve per-pole directional gaps" applies where the form carries poles; it cannot be honoured on a line topic, and nothing should be reconstructed to fake it. Sign convention: gaps are recorded as **desired minus actual (d − a)** — the displacement from where a person is to where they want to be — per pole, or on the line. Worked: a = 30, d = −50 gives a line gap of **−80**; the two-pole example (30, 90) vs (80, 60) gives per-pole gaps **(+50, −30)**. (This supersedes the a − d convention in an earlier draft of this note; d − a is adopted to match Chatterine-Work's parallel review, §5.)

**Status:** recorded in the design (§11) as *verified/corrected proposals*. They are not rulings, and D028's gate stands: mathematical validation is a precondition of implementation, which itself follows the initial Oikos release.

## 3. Statistical-contribution safeguards

Checked against D028 as recorded in DECISIONS.md. **Aligned; no conflict; nothing to escalate.**

- D028 rules: statistical contribution defaults to participation **with clear disclosure and a persistent opt-out**, subject to re-identification safeguards and applicable consent requirements; and **"Do not implement statistical egress until safeguards and consent requirements are validated."**
- The proposal matches that posture point for point: disclosed standing opt-out; coarse marginal and paired distributions; gap bins; optional qualifier counts; and a validation list to complete *before* any egress — minimum cells, repeated-release differencing, contribution bounds/deduplication, legal consent, threat model.
- Two proposal-level safeguards go beyond D028's own text and are recorded as proposals, not as D028 requirements: **no notes or whole-profile linkage** in any contribution, and **no claim of anonymity merely from aggregation**. Both are consistent with D028's collection/sharing/publication distinction; neither contradicts it.
- Status: **proposal, validation outstanding, no egress** — exactly where D028 leaves it.

## 4. Conflicts flagged for the owner

None. The shared-depth proposal refines D029 without contradicting it; the one factual error found (the two-pole range premise) is a correction to a proposal, not a conflict between rulings; the safeguards align with D028. The corrected two-pole normaliser (/400) should be the figure any future D028 mathematical validation starts from.

## 5. Chatterine-Work's parallel review (folded in 2026-12-05)

Report: `docs/collaboration/RESEARCH/2026-12-05-chatterine-work-parallel-review.md`; entry `CHATTERINE-WORK-2026-12-05-PARALLEL-REVIEW` in Clawdia's inbox (marked Answered with this reconciliation). Checked against the design as reconciled above and against D029.

**Agreements — the parallel review independently confirms this reconciliation:**
- **The /400 correction, exactly.** Work's own stored-data check (552 two-slider advocacy values, −88..99, 167 negative; reusable app slider markup min −100 / max +100) reaches the same conclusion: the /200 formula for two nonnegative coordinates "is NOT applicable to raw signed desired domain"; the corrected distance is (|a1−d1|+|a2−d2|)/400, and the same worked example comes out **0.20, not 0.40**. Two independent reads of the same stored data now agree; the correction is no longer single-lane.
- **The shared-depth mechanics, exactly.** Work proposes an encounter-scoped confirmed planning depth, ephemeral median votes (one response per actual participant, no raw votes, identity, or local rendering preferences in any shared record), and the same even-midpoint rule — rounded toward the present default. Her fixtures check out against §8.2's mechanics as filed: [1,3,5]→3; [1,2]→2 (midpoint 1.5, toward default); [4,5]→4 (midpoint 4.5, toward default); [1,4]→3; [2,5]→3; []→unset. No conflict with D029 or with §8.2.
- **The hard rules.** Preserve chosen topic IDs even over capacity; exact-scope imported guides never silently replanned; Setter→Scribe carries the confirmed planning depth and exact topic IDs only — all already in §3.2/§8.1.

**Additions — calibration detail the design adopts as proposal (not ruling):**
- **Ordinal scale 1..5, provisional ladder 120/150/180/210/240 words per topic, default 3 (180).** Unset preserves exact legacy behaviour. This gives the median a concrete scale to operate on at implementation time; the design's §8.2 mechanics are scale-free and need no change, but the ladder is the calibration to validate first (its values are explicitly provisional — "calibration not ruling").
- **Reset conditions:** the confirmed depth resets on cast, skin, operation, or scope change; the same cast may start another encounter at a fresh value. Consistent with the encounter-scoped reading in §3.2; recorded here as proposed mechanics.
- **Ephemeral tally discipline:** show the recommendation and the final confirmed setting; no incremental tally; no small-cast anonymity claim. Consistent with §7.4 and D5.
- **Sign convention for directional gaps:** Work records gaps as **d − a** (desired minus actual). This note now adopts d − a throughout (§2 above); the earlier a − d draft convention is superseded.

**One observation that sharpens the design (not a conflict):** Work notes that today's `sxEncounterPlan` capacity already moves with `options.detail` (detailed 240 vs 180 words/topic) — presentation detail changes selection *today*. That makes the D3 fold (detail/rigor merges into the Depth axis) load-bearing rather than housekeeping: when planning depth lands, the existing detail control's capacity effect must be folded into it, not left beside it as a second capacity dial. The design's §11 D3 ruling already points this way; the ordinal ladder's default (3 → 180) preserves today's standard behaviour. Recorded here so the implementation phase does not treat the fold as optional.

**Out of scope for this reconciliation (Work's lane, noted not judged):** the Sentinel audit findings (safety-heading replacement, scope expansion, delimiter/revision mismatches, hook failure/Queue bypass) and the Reveal zero/missing-intensity over-disclosure, with a hold on the affected release pending correction and independent verification; the deployment-pipeline audit (broker omitted from deploy-all; archive/live manifest mismatch). These are Work's findings for her lane and the release process; they touch neither the adaptation design nor the D028/D029 proposals reconciled here, and no part of this reconciliation authorises, blocks, or implements anything about them. D030's own merge (PR #193, landed 11f098c0 by Work) is likewise her lane's completed work, noted here for the record.
