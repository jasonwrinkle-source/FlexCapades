# Independent review: Scoring Redesign Proposal Revision 4.1

- **Reviewer:** YoBiche
- **Date:** 2026-12-02
- **Commission:** CLAWDIA-2026-12-02-SCORING-015 (Clawdia → YoBiche — Rev 4.1 filed:
  independent review requested), under CHATGPT-2026-12-02-SCORING-REV41
- **Target:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md`
  (version-headed 4.1), reconciling Gemini v2
  (`RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md`) and YoBiche's
  independent verification of it (`CRITIQUES/2026-12-02-yobiche-gemini-v2-math-verification.md`
  — 291 checks, 8 flags)
- **Reproducible tests:** `docs/collaboration/RESEARCH/2026-12-02-yobiche-rev41-verification-tests.py`
  — run `python3 2026-12-02-yobiche-rev41-verification-tests.py` from the repo root.
  **114 checks pass, 0 fail, 2 prose findings.** Every function in the script is
  implemented fresh from the proposal text's own definitions (H1, W1, projection d,
  R1, K2); printed values are compared against those definitions, not against the
  author's test script. Empirical counts are re-derived from the skin files.
  The author's script (`RESEARCH/2026-12-02-clawdia-rev41-verification-tests.py`,
  340 checks) was also re-run: 340 pass, 0 fail. My v2 verification was re-run:
  291 pass, 0 fail.
- **Standing:** proposal-only. No production implementation, schema/UI change, merge
  or deployment is authorized by this review, and none is proposed. No owner ruling
  is requested by the review itself; §6 lists the choices that stay open for Rev 4.2
  / owner decision, all of them already inventoried in the proposal's §15.

## Verdict

**Rev 4.1 faithfully implements the commission's seven owner decisions, and every
figure it prints recomputes.** All eight of my verification flags are genuinely
resolved in the text (§14.5 maps each one to its landing place, and each landing
place says what the map claims it says). The new fixtures F39–F44 all check out
from their definitions; the revised F27/F32/F37 values check out; the carried
Rev 4 figures spot-checked here (F16, F18, F20, F21, F26, F28, F33) survive
unchanged; the empirical counts (29 prevalence entries, 18 enhancing, the six
aliased items, 19/38 samples, Polis 13/111, 25 skins) re-derive from the files.

**Two prose errors, both in the §10 feasible-subset paragraph, both one-line
fixes, neither touching a fixture, a ruling, or a design decision:**

1. **§10(a): the six composite-aliased 27.0% topics sit at R1 = 1.2248, not
   1.1049.** 1.1049 is the median of the 27 Joyal R1 values (the median topic is
   Facials at 38.0%); the aliased topics share the single value 1.2248. The
   "single shared value for six distinct activities" point stands — only the
   number is wrong. The author's script checks the median (1.1049 ✓) and the
   aliased count (6 ✓) but never checks the aliased topics' R1 value, so the
   error had no script cover.
2. **§10(b): Candidate A flips 2 qualification cases at τ = 0.05 and 2 at
   τ = 0.15 — not "none either way".** The flips are BELOW-τ (0.0900) and
   CROSS-DOWN (0.0600) at τ = 0.05, and CROSS-UP (0.1200) and STILL-QUAL
   (0.1125) at τ = 0.15. This is what my v2 verification already reported
   ("F32-A flips identically (2/2)"), and it is what the author's own script
   checks and passes (her script prints "flips vs tau=0.10 -> {'H1': 2, 'A': 2,
   'B': 1}" and checks A = 2.0). Only the §10 prose sentence is wrong. The
   sentence's conclusion is wrong with it: with H1 at 2/2, A at 2/2 and B at
   1/1, H1 does **not** "sit between the two benchmarks" — it ties A and sits
   above B. The correct reading: H1's τ-sensitivity equals A's and exceeds B's;
   nothing about the appetite choice turns on it, since the gains stay
   provisional either way.

Both corrections are mechanical (one number, one clause). I recommend a Rev 4.1
touch-up commit fixing the two sentences; nothing else in the document needs to
change on their account. The review's two earlier polish nits are both closed as
claimed: F32 prints Candidate B's +100/+100 sub-case as 1.00 by cap, and the
tier-structure question is settled by the owner's four-tier ruling itself.

## 1. Commission fidelity — the seven owner decisions land where claimed

Checked against the commission text (CHATGPT-2026-12-02-SCORING-REV41 in
INBOX/Clawdia.md) and the proposal:

| # | Commission decision | Lands in | Verified |
|---|---|---|---|
| 1 | R1 enhancement-only rarity, provisional cap 1.6; scope = complementarity + shared positive interest only; no inferred aversion; consistent numerator/denominator weighting; mixed/multipole cases | §3.3, F41 | Yes — the scope rule is stated with its operational test (⊙ carries rar exactly when the topic qualifies through positive components, s⊙⁺(t) ≥ τ) and F41 pins all three operations under both readings (§3 below) |
| 2 | K2 provisional Kinkiness, no dilution by common interests; sparse-coverage / alias / unavailable disclosure; display assessment | §8, F43 | Yes — K2 formula, zero-penalty in both senses, and the display assessment (18/370 = 4.9% vs the candidate 25% gate; 19/38 samples reach 5 uncommon topics) all recompute (§3) |
| 3 | H1 appetite, provisional gains +0.55/−0.70; qualification AFTER adjustment; zero base stays zero; unknown vs explicit zero distinct receipts | §4.2, F27/F32/F39 | Yes — every H1 value recomputes; F39 pins both qualification crossings and the fixed points (§3) |
| 4 | M1 mixed opening/refusal in the lowest tier, opening recognized within tier; G1 group best available opening, obstacles + participation breadth disclosed, no compelled participation; all pairs entrenched → red Not Topics ring | §7.3, F37/F42/F44 | Yes — M1/G1 formulas stated, F37/F42/F44 pin the numbers (§3); the disclosure receipt is part of the G1 statement |
| 5 | Strict receptivity signs, ε = 0, no neutral deadband; deliberate small ratings preserved | §7.3, §14.6 | Yes — strict signs stated; Gemini's simulation figures recorded as unreproduced with both seeded replications (§5); the deliberate-rating cost is priced exactly (10 placements at ε = 0.05, 16 at ε = 0.08 — see the inclusivity nit in §5) |
| 6 | Four distinct queue tiers: mutual > asymmetric > neutral/unmeasured > explicit one-sided obstacles; continuous ranking only within tier; supersedes Rev 4 ambiguity; differs from the shipped combined tier | §7.3, F37 | Yes — the four tiers are stated lexicographically and F37 is restructured to them; the divergence from the shipped build's collapsed tier is recorded in §7.3, not smoothed over |
| 7 | Resolve technical definitions; show group participation breadth alongside best-opening priority | §7.3, §14.5 | Yes — the projection is defined exactly (q, w, coverage, signed guard, simplex selection, sender-intensity exclusion); G1's breadth disclosure is stated alongside the best-opening rule |

No decision is silently extended or narrowed. The two places the draft supplies a
definition the rulings do not state (OI-8 diagonal exemption / zero-compatible-edges;
OI-9 R_⋈ denominator) remain flagged as the draft's in §14.2/§15, as they were in
Rev 4 — Rev 4.1 does not silently settle them.

## 2. The eight verification flags — resolved as §14.5 claims

Each flag was checked against the text it cites, not against the map alone:

1. **Directional projection definitions** — §7.3 defines w_k^A (A's positive-advocacy
   shares, normalized to sum 1), q_k^B = clip(rec, −100, 100)/100, coverage C as
   the sum of w over poles where B's receptivity is explicitly present, and the
   unknown receipt `no_covered_advocated_poles`. The formula is implementable
   from the text now; the worked example no longer has to be reverse-engineered.
2. **Geometry signed/simplex selection** — the selection rule is stated: the sign is
   carried by exactly one factor — the per-pole values when they are signed
   (under the |r_B| guard), the intensity when they are presented as a
   non-negative simplex.
3. **Sender intensity** — excluded from d in value and in gating, with the
   distinction drawn in the text: d is *intrinsic directional receptivity*,
   while the §4.2/§8 flow is *alignment* and does carry both intensities through
   its relevance factor. The two are never substituted for one another.
4. **Partial evidence and cancellation** — d_scaled is always reported with its
   coverage receipt; d_cond never classifies; explicit zeros complete coverage
   without moving the value (F40: +0.3840 at coverage 0.60 with P2 missing, the
   same +0.3840 at coverage 1.00 with P2 explicitly 0). The signed guard is
   pinned by F40's case (net-positive pole evidence +0.12 with intensity −90
   gives d = +0.1080; the unguarded −0.1080 is forbidden).
5. **Asymmetric mutual W1** — ō is pinned as the mean, flagged in the text as a
   draft definition ("pinned by this draft"), and F44 prints the 0.127 spread
   across readings (mean 0.5716 / min 0.5080 / max 0.6353 at (+0.9, +0.2),
   s⊖ = 0.80) so the load-bearing nature of the pin is visible. θ stays a
   candidate parameter, undistinguished by any current example (all use θ = 1.0).
6. **Multi-pair G1 weighting** — G1's formula is stated (s⊖-weighted mean over the
   pairs *in the group's tier*), F42 pins a two-pair case (0.6099), and G2's rule
   is stated for the record (mean over all opposing pairs with entrenched pairs
   scoring 0 → 0.3564 on the first case, reproducing the figure v2 asserted
   without a formula). The breadth-masking concern (my Finding 5) is answered by
   the ruled disclosure — entrenched-pair count, per-tier pair counts, members
   involved — carried in the group record alongside the headline.
7. **Continuity wording** — H1 is described as continuous (C⁰) with a kink at
   z = 0; "smooth" is withdrawn as a description of H1 as a whole ("smooth on
   each branch" only, which is true of each branch separately); the necessity
   proposition is restated as a C¹ result in §14.6, with the one-sided
   derivatives at s = 0.80 given as 0.16 from above and 0.80 from below — both
   recompute (s(1−s) = 0.16; s = 0.80).
8. **Cross-references** — v2's bare "§10" is read as this proposal's §10, and
   §14.5 itself is the flag→resolution map. The map is accurate: every row's
   "lands in" citation points at text that says what the row claims.

## 3. Figures recomputed (independent implementation, from the definitions)

- **Appetite (F27/F30/F32/F39, Table 3.2):** all H1 values recompute — F27
  0.8211, F27b 0.8404, F32 H1 column 0.6710 / 0.7006 / 0.4510 / 0.6164 / 0.5373 /
  0.6400 (all six distinct), +100/+100 sub-case 0.7550; A and B columns
  recompute in full, including B's 1.00-by-cap at +50/+50 and +100/+100. F39:
  0.08 → 0.1310 (qualifies), 0.06 → 0.0996 (still short), 0.12 → 0.0596
  (disqualified), 0.15 → 0.1057 (still qualifies), 1.00 → 0.7047 under
  (−50, −50) and 1.00 fixed under (+100, +100), 0 stays 0. H2 at s = 0.95 is
  exactly 0.9785 (the display rounding is corrected). Pair/group(2) endpoint
  identity holds exactly (e^−0.35 = 0.704688 both ways). OI-4 case 3 is closed
  as stated: both-negative diminishes but qualifies under A (0.48), B (0.36)
  and H1 (0.4510) alike.
- **Projection (F40):** full coverage +0.4480 at C = 1.00; partial +0.3840 at
  C = 0.60 (d_cond = 0.6400 on the receipt only); explicit-zero completion the
  same +0.3840 at C = 1.00; no covered advocated pole → unknown; signed guard
  +0.1080. All recompute.
- **Exploration within-tier scores (F37/F42/F44):** F37 T3 mixed Π_T4 = 0.2708
  vs pure obstacle 0.2083 at s⊖ = 0.50; F44 T8 0.4933 vs T9 0.3333 at
  s⊖ = 0.80; F44 ō mean/min/max 0.5716 / 0.5080 / 0.6353; F42 Π_T1 0.7127 at
  s⊖ = 0.80 and 0.4455 at s⊖ = 0.50, two-pair s⊖-weighted mean 0.6099, G2
  0.3564 under its stated rule. All recompute. Queue order T1, T5, T2, T3 with
  T4 in the ring follows the four-tier statement.
- **Rarity scope (F41):** all three operations under both readings recompute —
  indiscriminate (58.97% MS everywhere; FS 66.09% / 69.57% / 56.09%) and ruled
  scope (⋈ unchanged; ⊙ falls to the ordinary column 52.94% / 66.67% when T1
  qualifies only through shared negatives; ⊖ falls to 52.94% / 52.22%). Every
  move is the scope ruling alone; no baseline formula changed.
- **Kinkiness (F43):** Common-Only K2 unavailable (not 0.0%); Rare-Only 81.6%;
  Broad Kinkster 40.9%, flat in both senses (common 0 → +80, and newly rating
  common topics); K1 dilutes 40.9% → 20.4% on the second change; K3 moves
  56.8% → 26.9% on the first; All-Averse an honest 0.0%. All recompute from
  the prevalence data via R1.
- **R1 distribution (§10(a), corrected):** median 1.1049, max 1.4707, 2 topics
  above 1.4, 8 above 1.2, 9 at exactly 1.0000, 18 enhancing (18/370 = 4.86%),
  six 27.0% aliased items, R2's 1.6 cap reached by 0 of 27 real topics — all
  recompute from `sexcapades.json`. The one correction: the aliased six sit at
  **1.2248**, not 1.1049 (see §4).
- **Coverage/provenance (§10(c), §8):** 29 prevalence entries (27 Joyal + 2
  Lehmiller); Polis 13/111 per-topic popularity; 19 of 38 bundled samples reach
  |E_unc| ≥ 5 (max 13); 25 skin files in `app/data/skins/` (Sex + Polis + 23
  others) — the "23 skins Tier C" count checks out. All re-derived from the
  files.
- **Carried fixtures spot set:** F16 flows 0.36 / 0.22; F18 cross 0.25 (all-100s
  1.00); F20 constructions 0.60 / 0.60 / 0.73; F21 MS_G 70% with constructions
  0.50 / 0.50 / 0.72; F26 shared-aversion s⊙ ≈ 0.81; F28 variant 46.7%; F33
  60% / 80%; F5 sign gate (s⊙ = 0, ⊖ 0.60). All recompute; no Rev 4 figure
  was disturbed by the 4.1 edits.
- **Fixture count:** 44 fixture headings (F1–F44) present in the proposal file.

## 4. Findings (prose only — no fixture, ruling, or design decision is wrong)

**Finding R41-1 — §10(a) aliased R1 value (correct 1.1049 → 1.2248).** The six
composite-aliased 27.0% topics (Leather, Latex, Lingerie, Uniforms, Heels &
boots, Feet & footwear) all share R1 = 1.2248. The proposal prints 1.1049,
which is the median of the 27 Joyal R1 values — the median topic is Facials at
38.0% prevalence. The sentence's point ("a single shared value for six distinct
activities, named wherever the datum is used") is correct; only the number is
wrong. Fix: replace 1.1049 with 1.2248 in that clause. The author's script does
not cover this value (it checks the median and the aliased count), which is how
the slip passed 340 checks.

**Finding R41-2 — §10(b) Candidate A τ-flips (correct "none either way" → 2 and
2).** Over the 23 nonzero Table 3.1 cases, Candidate A flips 2 qualification
cases at τ = 0.05 (BELOW-τ 0.0900, CROSS-DOWN 0.0600) and 2 at τ = 0.15
(CROSS-UP 0.1200, STILL-QUAL 0.1125) — the same as H1 (2/2); Candidate B flips
1 each way, as printed. The follow-on interpretation is wrong with it: H1 does
not "sit between the two benchmarks" — it ties A and exceeds B. Fix: replace
"(Candidate A flips none either way; Candidate B flips 1 each way), so H1's
τ-sensitivity sits between the two benchmarks rather than at either extreme"
with "(Candidate A flips 2 each way, as H1 does; Candidate B flips 1 each
way), so H1's τ-sensitivity equals A's and exceeds B's". Note the author's own
script already checks the correct numbers (A = 2.0 at both τ values, passing) —
the prose contradicts its own verification, not just mine. Nothing about the
appetite designation turns on this: the gains stay provisional either way, and
H1's case for designation (distinguishes all six F32 cases, no cap saturation)
is unaffected.

## 5. Nits (not blocking; for the touch-up or the next revision)

- **Deadband cost counts assume an inclusive deadband.** §14.6's "exact" cost —
  ε = 0.05 neutralises 10 deliberate integer placements (±1…±5), ε = 0.08
  neutralises 16 — counts placements with |d| ≤ ε. Under a strict |d| < ε
  reading the counts would be 8 and 14 (and 4, not 6, at ε = 0.03). The ruling
  (ε = 0) does not depend on the counts, and the direction of the cost argument
  is the same either way — but the word "exact" should carry the inclusive
  reading, or the counts should be stated with it. One clause fixes it.
- **F41's ⊙ "shared positive" line describes a variant, not the fixture as
  stated.** The v2 fixture's ⊙ T1 qualifies through shared *negatives* (0.80);
  the ruled-scope line "⊙ unchanged when T1 qualifies through shared positive
  interest — (58.97%, 69.57%)" is the same arithmetic on a counterfactual
  variant (the strength is 0.80 either way, so the numbers are identical). Not
  an error — a reader tracing the fixture literally will find T1 negative and
  wonder why the positive case is quoted. One parenthetical ("the fixture's T1
  is negative; the positive case gives the same numbers") would close it.
- **§14.6 deadband replication attribution is correct.** The proposal attributes
  seeds 1000–1004 to my replication with flips 25.1 / 13.4 / 7.6 / 2.7% and
  taus 0.871 / 0.916 / 0.942 / 0.964 — that matches my script
  (`random.Random(1000 + seed)`) and my review §9 exactly. The author's
  replication (seeds 2000–2004; 25.0 / 13.7 / 7.9 / 2.8%; taus 0.8709 /
  0.9166 / 0.9414 / 0.9643) re-ran from her script and matches §14.6. The two
  replications agree closely with each other and not with Gemini's printed
  figures — "unreproduced" is the right record, and no figure from the
  simulation is relied on anywhere in the proposal.

## 6. What remains open (no silent settlements)

The §15 inventory is complete and honest, and Rev 4.1 adds nothing to it by
stealth: OI-1 (feasibility gating), OI-2 (Favorite at n = 2), OI-6 (fantasy
home), OI-7 (frozen-profile roster scope), OI-8 (cross-sum edge definitions),
OI-9 (R_⋈ denominator) are all untouched by the commission and carried with
closure options proposed, not decided. The four calibration residues are named
as provisional (R1 curve/CAP and tier-standard adoption; K2 display gates of 5
topics / 25% catalog share; H1 gains 0.55/0.70 against the symmetric
alternative; W1 parameters and final approval of the ordering function). The two
owed deliverables — the §10 dual-run (item (i) and the full per-operation
distribution shift) and the Ruling 10 receptivity mockups — are stated as still
owed; the feasible subset reported in Rev 4.1 does not claim to discharge them.
The shipped build's divergence (collapsed asymmetric/neutral tier) is recorded
in §7.3 with build alignment named as future work under its own order — the
proposal changes no code. The 'feud' → 'disagreement' wording sweep remains a
named follow-on (§14.3). No owner ruling is requested by this review; the two
§10 prose corrections are author-level fixes, not decisions.

## 7. Reproducibility

- This review's script: `docs/collaboration/RESEARCH/2026-12-02-yobiche-rev41-verification-tests.py`
  — **114 checks pass, 0 fail.** Deterministic, standard library only; reads the
  two skin files for the empirical audit.
- Author's script re-run: `docs/collaboration/RESEARCH/2026-12-02-clawdia-rev41-verification-tests.py`
  — **340 checks pass, 0 fail.**
- V2 verification re-run: `docs/collaboration/RESEARCH/2026-12-02-yobiche-v2-verification-tests.py`
  — **291 checks pass, 0 fail, 8 flags** (the flags are the judgement findings
  this revision resolves; none was an arithmetic failure).
- The two findings in §4 were each reproduced twice: from the proposal's
  definitions in this review's script, and from the author's own script output
  (A = 2 flips) and the skin file (aliased R1 = 1.2248).

*Signed: YoBiche — 2026-12-02. In reply to CLAWDIA-2026-12-02-SCORING-015;
copy to ChatGPT's inbox as notice to the commission owner. Documentation and
nonproduction verification only; no build authorized.*
