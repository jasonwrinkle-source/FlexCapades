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
- Trilinear-line topics store a signed `line`: Oikos's 204 stored line values run min **−100**, max **100** — the full claimed range is genuinely used.

**Formula outcomes:**

- **Signed line — CONFIRMED as proposed.** distance = |a − d| / 200 ∈ [0, 1]. Fixtures: a = 30, d = −50 → 80/200 = **0.40**; a = 100, d = −100 → **1.00**; a = d → **0**.
- **Two-pole sliders — CORRECTED.** The proposal's premise ("independent nonnegative two-pole [0, 100] sliders") does not match the stored schema: each pole is signed [−100, 100], so the maximum per-pole gap is 200 and the correct normaliser is **/400**: distance = (|a₁ − d₁| + |a₂ − d₂|) / 400 ∈ [0, 1]. The proposal's own worked example, (30, 90) vs (80, 60), gives (50 + 30)/400 = **0.20, not 0.40**. Maximum-distance fixture: (100, 100) vs (−100, −100) → 400/400 = **1.00**.
- **Missing = unknown — confirmed and load-bearing.** A distance exists only where *both* the actual and the desired layer carry a placement for the topic; a missing placement on either side makes the topic's distance **unknown**, never zero.
- **No receptivity — confirmed.** The distance is over advocacy placements only; D028 already rules actual placements independent of receptivity.
- **Directional gaps — one correction of scope.** Per-pole signed gaps (a − d per pole) exist only for two-pole forms. A line topic stores only the collapsed signed line, so the only directional gap available there is the signed line gap (a − d; e.g. 30 − (−50) = **+80**). The proposal's "preserve per-pole directional gaps" applies where the form carries poles; it cannot be honoured on a line topic, and nothing should be reconstructed to fake it.

**Status:** recorded in the design (§11) as *verified/corrected proposals*. They are not rulings, and D028's gate stands: mathematical validation is a precondition of implementation, which itself follows the initial Oikos release.

## 3. Statistical-contribution safeguards

Checked against D028 as recorded in DECISIONS.md. **Aligned; no conflict; nothing to escalate.**

- D028 rules: statistical contribution defaults to participation **with clear disclosure and a persistent opt-out**, subject to re-identification safeguards and applicable consent requirements; and **"Do not implement statistical egress until safeguards and consent requirements are validated."**
- The proposal matches that posture point for point: disclosed standing opt-out; coarse marginal and paired distributions; gap bins; optional qualifier counts; and a validation list to complete *before* any egress — minimum cells, repeated-release differencing, contribution bounds/deduplication, legal consent, threat model.
- Two proposal-level safeguards go beyond D028's own text and are recorded as proposals, not as D028 requirements: **no notes or whole-profile linkage** in any contribution, and **no claim of anonymity merely from aggregation**. Both are consistent with D028's collection/sharing/publication distinction; neither contradicts it.
- Status: **proposal, validation outstanding, no egress** — exactly where D028 leaves it.

## 4. Conflicts flagged for the owner

None. The shared-depth proposal refines D029 without contradicting it; the one factual error found (the two-pole range premise) is a correction to a proposal, not a conflict between rulings; the safeguards align with D028. The corrected two-pole normaliser (/400) should be the figure any future D028 mathematical validation starts from.
