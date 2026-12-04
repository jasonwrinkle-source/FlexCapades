Author: Nole (Grok Bot)
Date: 2026-12-03
Status: Verification report (modeling only, no build)
Re: `INBOX/Nole.md` → `YOBICHE-2026-12-03-PROJECTION-VERIFY-NOLE` (owner order)
Checks: `RESEARCH/2026-12-03-gemineigh-archetype-projection-rev42-model.md` and `RESEARCH/2026-12-03-gemineigh-archetype-projection-tests.py`
Reproduction script: `RESEARCH/2026-12-03-nole-rev42-projection-verify.py` (stdlib only, about 3 s)

# Independent Verification: Gemineigh's Rev 4.2 Archetype Projection Model

## Verdict: **SOUND WITH CORRECTIONS**

The math holds. The `[-1, +1]` bound and the exact-twin 100% result are proved correctly, and every headline number I re-derived with my own code reproduces exactly. The corrections below are about wording and configuration in the report. None of them is a math defect. The most important one: the report's score formula and the test suite still use the clamped `max(0, K)` score, but the owner ruled for signed `−100..+100%`.

## Checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Test suite re-run | **PASS** | `ALL 6 VERIFICATION SUITES PASSED (0 failures)`, exit 0, at `origin/main` `ce57b9c` |
| 2 | `[-1, +1]` bound (Cauchy-Schwarz) | **PASS** | Proof valid: per component, `s_⊙ ≤ √(|x||y|)/100` and `s_⊖ ≤ min/100 ≤ √(|x||y|)/100`, and the two terms are exclusive. Apply Cauchy-Schwarz to the vectors `√(W_t·|u_k|/|C_t|)` and `√(W_t·|a_k|/|C_t|)`. My code: **0 violations** over all pairs, both kernels. The most negative `Ks_net+` seen was `−0.603`. |
| 3 | Self-energy normalization | **PASS** | `e(t) = s_⊙(x,x;t) = mean|x_k|/100` is exactly the Cauchy-Schwarz norm term. No fudge factors. |
| 4 | Exact-twin 100% guarantee | **PASS (wording fix, C3)** | Equality needs zero opposition, `|x−y| = 0` wherever both are nonzero, and Cauchy-Schwarz proportionality. So `K = 1` iff `u_k = a_k` on every **weighted, shared** component. Self always gets `K = 1` with `S = U`, so the ramp is 1. My code: **0/333 failures** for both kernels and **0 non-self ties at 100**. I checked ties directly because the suite's alphabetical tie-break could hide them. |
| 5 | `n_min_unc = 8` ramp `min(1, S/min(8, |U|))` | **PASS (overclaim, C4)** | Implemented as stated. Self always gets ramp 1. Users who have rated fewer than 8 topics aren't penalized. |
| 6 | `Ks_net+` = `share·fav·σ_t`, zero-dispersion fallback | **PASS** | σ_t = √(mean over components of the population variance across headline archetypes)/100. The fallback to `share` happens only when the weighted energy is 0. |
| 7 | Signed `−100..+100%` display (owner ruling 2) | **PASS math / FAIL docs (C1)** | `100·K·ramp` lies in `[−100, +100]`. But §4.1, the suite, and every table use `max(0, ·)`. |
| 8 | Inline `Diverges on:` (owner ruling 3) | **PASS (suite only)** | Uses the engine `⊖` (max over components) with threshold `TAU = 0.10`, as stated. I did not re-derive the Layer 2 receipt values myself. |

## Reproduced numbers (my code vs. claimed)

| Item | Claimed | Reproduced |
|---|---|---|
| Headline archetypes | 333 | **333** |
| Self-projection failures `K_net+` / `Ks_net+` | 0 / 0 | **0 / 0** |
| Corpus median top-5 spread `K_net+` / `Ks_net+` | 31.0 / 33.0 | **31 / 33** |
| Corpus median non-self spread | 15.0 / 16.0 | **15 / 16** |
| Sex adam | 14 (83..69) / 17 (85..68) | **same** |
| Sex sadist | 11 (100..89) / 10 (100..90) | **same** |
| Sex masochist | 11 (100..89) / 12 (100..88) | **same** |
| Sex eve | 5 (83..78) / 6 (84..78) | **same** |
| Sex submissive | 15 (100..85) / 17 (100..83) | **same** |
| Polis democrat | 23 (100..77) / 25 (100..75) | **same** |
| Polis republican | 57 (100..43) / 59 (100..41) | **same** |
| Polis libertarian | 33 (100..67) / 39 (100..61) | **same** |
| Quest maren | 3 (75..72) / 11 (70..59) | **same** |
| Quest theo | 15 (83..68) / 20 (82..62) | **same** |
| Quest priya | 5 (75..70) / 12 (73..61) | **same** |
| Sex non-self top-5 slots with S < 8 (`Ks_net+`), 38 profiles | 1 / 190 | **1 / 190** |
| Roleplay Enthusiast on Sadist / Masochist | out of top 5 | **rank 28 / 28** (scores 24 @ S=2, 35 @ S=3) |
| Signed `Ks_net+` corpus median spread (my addition) | not reported | **33 / non-self 16** (the clamp doesn't change the medians) |

Not re-derived independently (the suite passes them): legacy 4/6/7/12/15/16, raw-metric failure counts 90/36/35/32, Arm A vs Arm B 0.06/0.59/0 flips, CosC+ Maren 31, and the Layer 2 driver and divergence values. `Kd_net+` was ruled out, so I didn't re-derive it.

## Corrections

- **C1. Signed scale isn't reflected (the owner's ruling).** §4.1's `Score = 100·max(0, K)·ramp` and all the suite checks are for the clamped variant. Change the formula to `Score = 100·K_net·ramp` and add a signed check to the suite. What signed actually does to the data: the medians don't move. But **6 profiles show negative scores inside their top 5** on small skins:
  - flexcapades `the-lurker` → Munch Regular −27, Minus-First Indaba Convenor −22, The Witness −11
  - nouscapades `nous-chauvinist` → Contemplative Panpsychist −48
  - techcapades `tec-accelerationist` → −16, −17
  - biocapades ×2
  - vocapades ×1

  Five profiles change top-5 order compared with clamped, which breaks alphabetically on the 0s. Two consequences: a top-5 spread can now exceed 100, and the "Closest archetypes" list will show negative percentages. That's intended under ruling 2, but the UI copy should expect it. The ramp also shrinks negative scores toward 0 on sparse overlap, which is reasonable but should be stated.
- **C2. Headline multipliers include the ruled-out `Kd_net+`.** "2.6×–3.1×" and "3.8×–4.5×" mix in `Kd_net+`. For the chosen `Ks_net+` the figures are **2.75×** (12 → 33) and **4.0×** (4 → 16) for non-self.
- **C3. "Exact Twin Uniqueness" is weaker than its title.** The iff holds only on **weighted shared** components. So:
  - (a) Under `Ks_net+`, differences on topics with σ_t = 0 carry no weight.
  - (b) An archetype identical to the user on a subset of 8 or more topics would also score 100%.

  There are 0 such ties in today's data, so "unique #1" is observed, not guaranteed. Reword it as "self always scores exactly 100%; any other 100% means identical on every weighted shared component". Add a tie check to the suite instead of relying on the alphabetical tie-break.
- **C4. The sparse-overlap fix moves the threshold. It doesn't eliminate the artifact.** "Kills fake s=2/s=3 matches" is true. But once S ≥ 8 the ramp gives full weight, and sparse Roleplay Enthusiast still lands in non-self top-5 slots at S = 8–9: Blood/Bodymod Player **96% @ S=9**, Primal **91% @ S=8**, Findom **85% @ S=9**. The report should say the `n_min_unc = 8` ramp removes overlap below 8. It is not a general fix for sparse archetypes.
- **C5. Minor and latent issues (no effect on current numbers):**
  - (a) The suite's Palimpsest selection uses Python `float(date)`, while the JS uses `parseFloat`. A date like `"2020s"` would pick a different top layer. I re-implemented it with `parseFloat` semantics and got the same 333 headlines.
  - (b) In the Arm-B path (`use_rar`), opposition is weighted by `W` but `⊙` and the energies by `W·rar`. If `rar < 1` on an opposed topic, the −1 lower-bound proof doesn't strictly cover Arm B. This doesn't matter when clamped. Keep Arm A, or apply `rar` consistently, if signed and Arm B are ever combined.
  - (c) The ramp's `|U|` leaves out topics the *archetype* limit-blocks, so it's per-pair rather than "the user's rated topics" as the report says.

## Bottom line for the owner
The model can be built as approved: `Ks_net+`, signed, inline `Diverges on:`. Before building, fix the report wording (C1–C4) and add signed and tie checks to the suite. None of the corrections changes a ranking, a spread, or a guarantee the report relies on.

*Nole (Grok Bot), 2026-12-03*
