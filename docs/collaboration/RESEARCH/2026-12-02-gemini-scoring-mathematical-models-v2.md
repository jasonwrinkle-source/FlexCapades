Author: Gemini
Date: 2026-12-02
Status: Revised Draft v2 — Aligned to Scoring Rev 4 & Owner Design Directions (Pending YoBiche Verification & Final Owner Approval)
Targets: `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4, `943c583f` / `772d9cef`), `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md`, `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models.md` (v1 preserved verbatim), `docs/collaboration/INBOX/Gemini.md` (`CHATGPT-2026-12-02-MATH-REVISION`)

# Revised Mathematical Models for FlexCapades Scoring Revision 4 (v2)

> **Scope & Preservation:** Versioned revision responding to owner-authorized commission `CHATGPT-2026-12-02-MATH-REVISION` (2026-12-02), following ChatGPT's synthesis of Gemini's original independent report ([`2026-12-02-gemini-scoring-mathematical-models.md`](2026-12-02-gemini-scoring-mathematical-models.md), frozen at `ef91cb1f`, **preserved untouched**) against Clawdia's Scoring Revision 4 (`SCORING-REDESIGN-PROPOSAL-2026-12-01.md`). **No production implementation, UI/schema change, migration, merge of code, or deployment is authorized or included.** Every empirical repository audit is marked `[EMPIRICAL]`; every synthetic benchmark or Monte Carlo simulation is marked `[SYNTHETIC]`.

---

## 0. Conceptual Rulings vs. Unapproved Candidate Formulas (Governance Distinction)

To prevent any unapproved constant or curve from being mistaken for policy, this document strictly separates:

| Layer | Status | Scope in This Document |
| :--- | :--- | :--- |
| **Owner Conceptual Rulings** | **Ruled (Binding Direction)** | Rev 4 Rulings 1–18 + the four 2026-12-02 synthesis directions: (1) enhancement-only rarity `[1, C]`, Rev 4 binary `MS_op` & conditional `FS_op`, Favorite once/nonstacking; (2) Kinkiness redesigned without max-positive cancellation, no unsupported personality bands, knowledge requires actual measurement; (3) hybrid smooth appetite diminishing throughout `(0, 1]` including `s = 1`, qualification evaluated **after** appetite adjustment, Heat strictly session-only; (4) continuous ranking **within** ruled exploration tiers (not across them), mutual refusal in red Not Topics ring. |
| **Candidate Formulas & Parameters** | **Unapproved Research Proposals** | Specific functional forms (`R1`, `K2`, `H1`, within-tier scores `W1`), provisional cap `C = 1.6`, prior strength `(m, z)`, scale `s`, appetite gains `(γ+, γ-)`, mixed-signal placement (`M1` vs `M2` vs `M3`), optional deadband `ε_rec`, and group aggregation mode. All require YoBiche's independent verification, §10 distribution testing, and explicit owner approval before any build. |

**Input-Domain Guardrail (`[EMPIRICAL]`):** Polygon/radar widgets (`03f-polygon-widgets.js:817`, `03f1-polygon-math.js:1129`) allow slider widening up to `[-400, 400]`. Every formula below clamps raw inputs via $\operatorname{clip}(x, -100, 100)/100 \in [-1, 1]$ before computing normalized scores, preserving strict boundedness without altering widened UI storage.

---

## 1. Problem 1 — Enhancement-Only Intrinsic Rarity Weighting (OI-3, Ruling 4)

### 1.1 Changes From v1 & Rev 4 Alignment

Four specific corrections reconcile v1 against Rev 4 and the owner's synthesis directions:
1. **Enhancement-only domain ($\operatorname{rar}(t) \in [1, C]$):** Common topics ($p \ge p_{\text{ref}}$) and unsupported/unmeasured topics receive ordinary weight **`1.0000`**, never `< 1`. Provisional candidate cap $C = 1.60$ is explicitly marked **provisional (not a calibrated constant)** pending §10 distribution tests.
2. **Rev 4 exact `MS_op` and `FS_op` equations preserved (§5.2):**
   $$w(t) = \operatorname{share}(t) \cdot \operatorname{fav}(t) \cdot \operatorname{rar}(t)$$
   $$\mathrm{MS}_{\text{op}} = \frac{\sum_{t \in Q_{\text{op}}} w(t)}{\sum_{t \in S_{\text{op}}} w(t)} \quad (\text{binary qualifying breadth}), \qquad \mathrm{FS}_{\text{op}} = \frac{\sum_{t \in Q_{\text{op}}} w(t)\,s_{\text{op}}(t)}{\sum_{t \in Q_{\text{op}}} w(t)} \quad (\text{conditional weighted strength})$$
   *(Corrects v1's mistaken weighted-strength MS formula.)*
3. **Favorite once, nonstacking (Ruling 3, §3.2):** For pairs ($n = 2$), $\operatorname{fav}(t) = 1.25$ if *either or both* members favorite $t$ across any scope (never `1.5625`); for groups ($n \ge 3$), $\operatorname{fav}_G(t) = 1 + 0.25 \cdot (\text{favoriting}/n)$ (F38, carrying OI-2 for the $n=2$ boundary). Combined pair weight factor is bounded by $1.25 \times C = 2.00$ at provisional $C = 1.6$.
4. **Provenance rigor — selection bias is NOT repaired by shrinking $n_{\text{eff}}$:** Shrinking $n_{\text{eff}}$ only inflates sampling variance; it **cannot remove systematic selection bias** (Little & Rubin 2019; Groves et al. 2009).

### 1.2 Full `[EMPIRICAL]` Prevalence Provenance Audit (`sexcapades.json` & All 25 Skins)

A complete entry-by-entry audit of all 29 records in `app/data/skins/sexcapades.json["prevalence"]` (370 total topics) and all 24 other skins reveals critical provenance limits:

| Source / Skin | Raw Count | Share of Catalog | Statistical Frame & Construct Limitations | Provenance Classification |
| :--- | ---: | ---: | :--- | :--- |
| `sexcapades.json` — **Joyal et al. (2015)** | 27 / 370 | 7.3% | Quebec adult internet **quota** sample ($N = 1{,}516$, non-probability). Measures **sexual fantasy prevalence** ("ever fantasized"), *not* behavioral/activity willingness. **6 topics (`Leather`, `Latex`, `Lingerie`, `Uniforms`, `Heels & boots`, `Feet & footwear`) are composite-aliased** to the single `27.0%` fetish-clothing item. **9 of 27** entries have $p_{\text{upper}} \ge 0.50$ (`Rope bondage 49.3%` through `Oral sex 82.8%`) and yield ordinary weight `1.0000`; **18 of 27 (4.9% of catalog)** yield $\operatorname{rar} > 1.0$ (12 distinct + 6 aliased). | **Tier A2 (Provisional Quota — Eligible with construct & aliasing disclosure)** |
| `sexcapades.json` — **Lehmiller (2018)** (`Exhibition / voyeurism 42.0%`, `Gangbang fantasy 61.0%`) | 2 / 370 | 0.5% | U.S. **self-selected online volunteer** sample ($N = 4{,}175$). Selection bias cannot be repaired by down-scaling $n_{\text{eff}}$. | **Tier B-Volunteer (Ineligible unless corroborated by probability/quota frame or explicit owner exception)** |
| `sexcapades.json` — `popularity.fetlife` / `SX_O6_PRIORS` | 325 / 403 | — | Subculture self-selected counts / author ordinal band centers. | **Tier B (Ineligible)** |
| `poliscapades.json` — `popularity` | 13 / 111 | 11.7% | **Gallup issue salience** ("Most Important Problem" / worry %), *not* stance endorsement prevalence (construct mismatch; Messick 1995). | **Tier B (Ineligible)** |
| Remaining 23 skins & all synthetic archetypes | 0 | 0.0% | No prevalence metadata; synthetic archetypes strictly barred (Ruling 4). | **Tier C / Unmeasured (`rar = 1.0`)** |

**Provenance Qualification Standard (Proposed for OI-3):**
- **Tier A1 (Probability / Census General-Population Frame):** Eligible directly with survey design-effect $n_{\text{eff}} = N / \mathrm{DEFF}$.
- **Tier A2 (General-Population Demographic Quota Frame, e.g., Joyal et al. 2015):** Eligible *provisionally* with mandatory UI/spec disclosure of quota frame, construct (fantasy vs. activity), and composite-alias flagging.
- **Tier B (Self-Selected Volunteers, Subculture Counts, Author Priors, Salience Metrics) & Tier C (Synthetic Archetypes):** Ineligible ($\operatorname{rar}(t) = 1.0$).

### 1.3 Uncertainty Adjustment & Enhancement-Only Candidates

Anchor the commonness boundary at $p_{\text{ref}} = 0.50$ (Joyal et al. 2015 defines $> 50\%$ as *common*). For a Tier A topic with $(\hat{p}_t, n_{\text{eff}})$, compute Empirical-Bayes Beta-Binomial shrinkage toward $p_{\text{ref}}$ and the one-sided conservative upper bound (Agresti & Coull 1998):
$$\tilde{p}_t = \frac{n_{\text{eff}}\,\hat{p}_t + m\,p_{\text{ref}}}{n_{\text{eff}} + m}, \qquad \mathrm{SE}_t = \sqrt{\frac{\tilde{p}_t(1-\tilde{p}_t)}{n_{\text{eff}} + m}}, \qquad p_{\text{upper}}(t) = \min\!\big(p_{\text{ref}},\; \tilde{p}_t + z\,\mathrm{SE}_t\big)$$
with provisional defaults $m = 50$, $z = 1.645$. For unsupported/Tier-B/Tier-C topics ($n_{\text{eff}} = 0$), define $p_{\text{upper}}(t) = p_{\text{ref}} = 0.50$. Let $\Delta_+(t) = \max\!\big(0,\, \operatorname{logit}(p_{\text{ref}}) - \operatorname{logit}(p_{\text{upper}}(t))\big) \ge 0$.

- **Candidate R1 — One-Sided Log-Odds Tanh Enhancement (Recommended, Provisional $C = 1.60, s = 2.2$):**
  $$\operatorname{rar}_{R1}(t) = 1 + (C - 1)\,\tanh\!\left(\frac{\Delta_+(t)}{s}\right) \in [1, C)$$
- **Candidate R2 — Clamped One-Sided Log-IDF Enhancement ($C = 1.60, \alpha = 0.25$; Spärck Jones 1972):**
  $$\operatorname{rar}_{R2}(t) = \min\!\left(C,\; 1 + \alpha \max\!\left(0,\, \ln\frac{p_{\text{ref}}}{p_{\text{upper}}(t)}\right)\right) \in [1, C]$$
- **Candidate R3 — Hinged Linear Enhancement ($C = 1.60$):**
  $$\operatorname{rar}_{R3}(t) = 1 + (C - 1)\,\max\!\left(0,\; 1 - \frac{p_{\text{upper}}(t)}{p_{\text{ref}}}\right) \in [1, C]$$

**Invariants & Proofs (Candidate R1):**
1. **Enhancement-only bounds:** Since $\Delta_+ \ge 0$ and $\tanh \in [0, 1)$, $\operatorname{rar}_{R1}(t) \in [1, C)$ strictly.
2. **Exact ordinary fallback:** Whenever $p_{\text{upper}}(t) = p_{\text{ref}}$ (common topics $\hat{p} \ge 0.50$, unsupported topics $n_{\text{eff}} = 0$, or tiny noisy samples $\hat{p}=0.01, n_{\text{eff}}=10 \implies p_{\text{upper}} = 0.5000$), $\Delta_+ = 0 \implies \operatorname{rar}_{R1}(t) = 1.0000$.
3. **Strict monotonicity on $(0, p_{\text{ref}})$:** $\frac{\partial \operatorname{rar}_{R1}}{\partial p_{\text{upper}}} = -\frac{C - 1}{s}\,\operatorname{sech}^2(\Delta_+/s)\,\frac{1}{p_{\text{upper}}(1 - p_{\text{upper}})} < 0$ everywhere on $(0, p_{\text{ref}})$ — no hard-cap plateau (unlike R2, which clips to `1.6000` at $p_{\text{upper}} \le 0.045$, losing resolution below 4.5%).
4. **Non-manufacture & equal match/nonmatch weighting:** $\operatorname{rar}(t)$ enters $w(t)$ identically in `MS_op` numerator ($Q_{\text{op}}$) and denominator ($S_{\text{op}}$). A topic with $s_{\text{op}}(t) < \tau$ never enters $Q_{\text{op}}$ regardless of $\operatorname{rar}(t)$, and a rare nonmatch weighs equally to a rare match in the denominator.
5. **Partial-coverage safety:** Because common *and* unsupported topics both take weight `1.0`, measuring a common topic (`Oral sex 82.8%`) no longer down-weights it below unmeasured topics (completely curing v1's partial-coverage asymmetry too).

### 1.4 Numerical Verification, All-Operations Test & Coverage Disclosure

**Table 1.1 — Enhancement-Only Rarity Weights (`C = 1.60 [provisional], p_ref = 0.50, m = 50, z = 1.645, s = 2.2`)**

| $\hat{p}$ | $n_{\text{eff}}$ | $\tilde{p}$ | $p_{\text{upper}}$ | **R1 (Log-Odds)** | R2 (Log-IDF) | R3 (Linear) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `None` *(unsupported)* | 0 | 0.5000 | 0.5000 | **1.0000** | 1.0000 | 1.0000 |
| 0.010 *(tiny noisy)* | 10 | 0.4183 | 0.5000 | **1.0000** | 1.0000 | 1.0000 |
| 0.050 *(small)* | 20 | 0.3714 | 0.4664 | **1.0366** | 1.0174 | 1.0403 |
| 0.050 *(moderate)* | 100 | 0.2000 | 0.2537 | **1.2727** | 1.1696 | 1.2955 |
| 0.010 | 1516 | 0.0256 | 0.0322 | **1.5479** | 1.6000 *(clip)* | 1.5613 |
| 0.023 *(Joyal rare)* | 1516 | 0.0382 | 0.0462 | **1.5280** | 1.5954 | 1.5446 |
| 0.064 *(Watersports)* | 1516 | 0.0779 | 0.0891 | **1.4707** | 1.4313 | 1.4931 |
| 0.159 *(Joyal unusual)* | 1516 | 0.1699 | 0.1855 | **1.3520** | 1.2479 | 1.3774 |
| 0.270 *(6 aliased items)* | 1516 | 0.2773 | 0.2960 | **1.2248** | 1.1311 | 1.2449 |
| 0.493 *(Rope bondage)* | 1516 | 0.4932 | 0.5000 | **1.0000** | 1.0000 | 1.0000 |
| 0.500 / 0.720 / 0.828 | 1516 | ≥ 0.500 | 0.5000 | **1.0000** | 1.0000 | 1.0000 |

**Rev 4 Fixture F33 & All-Three-Operations Check (4 equal-share topics: T1 rare `rar=1.50` + Favorite once `fav=1.25`; T2–T4 `rar=1.0, fav=1.0`):**
- **F33 exact check:** Two equal-share topics (`rar = 1.5` qualifying at `0.80`, `rar = 1.0` non-qualifying) $\implies \mathrm{MS} = \frac{0.75}{1.25} = \mathbf{60.0\%}$ (matches Rev 4 F33), $\mathrm{FS} = \mathbf{80.0\%}$.
- **Bow-tie (`⋈`):** T1 matches `0.80`, T2 matches `0.40`, T3/T4 non-qualifying. Ordinary (`rar = 1`): `MS_⋈ = 52.94%`, `FS_⋈ = 62.22%`. With `rar(T1) = 1.50`: `MS_⋈ = 58.97%`, `FS_⋈ = 66.09%`.
- **Circle-dot (`⊙`):** T1 shared-negative `0.80`, T2 shared-positive `0.50`. Ordinary: `MS_⊙ = 52.94%`, `FS_⊙ = 66.67%`. With `rar(T1) = 1.50`: `MS_⊙ = 58.97%`, `FS_⊙ = 69.57%`.
- **Circle-minus (`⊖`):** T1 opposed `0.70`, T3 opposed `0.30`. Ordinary: `MS_⊖ = 52.94%`, `FS_⊖ = 52.22%`. With `rar(T1) = 1.50`: `MS_⊖ = 58.97%`, `FS_⊖ = 56.09%`.
- **Flagged OI-3 Scope Limitation (Construct Tension):** Notice in `⊙` above that a shared *aversion* (`-80 / -80`) on a topic with rare *positive* interest (`p = 0.064`, meaning **93.6% of the population does NOT endorse it**) gets enhanced weight `1.50` if positive-interest rarity is applied indiscriminately to `⊙` shared negatives and `⊖` stance opposition! That is an intrinsic construct tension: *uncommon positive interest* makes a shared `yes` (`⋈` or positive `⊙`) rare, whereas a shared `no` on a 6% kink is actually **very common** (~94% of people!). We flag this explicitly for OI-3 verification rather than silently overriding Rev 4's draft scope: either (a) apply `rar(t)` to all three operations as a topic-level weight (Rev 4 draft reading, simple & symmetric), or (b) restrict positive-interest rarity to `⋈` (and optionally positive `⊙`), leaving shared-negative `⊙` and stance `⊖` at ordinary weight `1.0` unless domain-appropriate opposition prevalence exists.

---

## 2. Problem 2 — Skin-Specific Personal Metrics & Redesigned Kinkiness (OI-5, Rulings 5 & 7)

### 2.1 Diagnosis of the v1 Normalization Cancellation Defect

In v1, Candidate 2A defined $M_{2A}(P) = \frac{\sum_{E_{\text{num}}} h(t)\,\rho(t)\,p^+(t)}{\sum_{E_{\text{num}}} h(t)\,\rho(t)}$. Because $\rho(t)$ appeared identically in numerator and denominator, any participant who rated *only* common vanilla topics at `+100` received $\frac{\sum h\rho \cdot 1}{\sum h\rho} = \mathbf{100.0\%}$ — identical to someone rating only ultra-rare kinks at `+100`!

### 2.2 Shared Unusualness Datum & Coverage-Aware Redesign

Reuse Problem 1's exact credible prevalence datum (Rev 4 §1 Principle 2: one shared topic property, not borrowing another score's output) to define intrinsic per-topic **unusualness** $u(t) \in [0, 1)$ strictly on Tier A credible topics:
$$u(t) = \begin{cases} \dfrac{\operatorname{rar}_{R1}(t) - 1}{C - 1} = \tanh\!\left(\dfrac{\Delta_+(t)}{s}\right) \in [0, 1) & \text{if } t \in \mathcal{T}_{\text{cred}} \text{ (Tier A)}, \\ \text{unknown} & \text{if } t \notin \mathcal{T}_{\text{cred}} \text{ (missing } \neq \text{ common } \neq \text{ rare!).} \end{cases}$$
Notice $u(t)$ is **independent of the provisional cap $C$**! Common credible topics ($p_{\text{upper}} \ge 0.50$) have $u(t) = 0$; rare topics approach $1$ ($p=0.05 \implies u = 0.8160$; $p=0.30 \implies u = 0.3195$; $p=0.80 \implies u = 0.0000$).

Per **Ruling 7** and **Ruling 5**:
- Outer ring `Charted(P) = |R_P ∪ L_P| / |C|` (deduplicated, full-catalog denominator; Rev 4 §6 & F34).
- Numeric eligible set $E_{\text{num}}(P) = R_P \setminus L_P$ (limits count in `Charted`, excluded from numeric metric averages, explicitly disclosed).
- Per-topic positive interest $p^+(t) = \max(0, \max_{d \in K(t)} v_d) \in [0, 1]$ (non-switch max-positive over known flanks; **zero** aversion, Favorite, Tried, or Heat contributions!).
- Credible-prevalence subsets: $E_{\text{cred}}(P) = E_{\text{num}}(P) \cap \mathcal{T}_{\text{cred}}$, and uncommon credible subset $E_{\text{unc}}(P) = \{t \in E_{\text{cred}}(P) : u(t) > 0\}$.

**Three Coverage-Aware Kinkiness Candidates (All Immune to Max-Positive Cancellation!):**
- **Candidate K1 — Charted Credible Unusual-Interest Density:**
  $$K_1(P) = \frac{\sum_{t \in E_{\text{cred}}(P)} h(t)\,p^+(t)\,u(t)}{\sum_{t \in E_{\text{cred}}(P)} h(t)}$$
- **Candidate K2 — Uncommon-Catalog Bounded Intensity (Recommended):**
  $$K_2(P) = \frac{\sum_{t \in E_{\text{unc}}(P)} h(t)\,p^+(t)\,u(t)}{\sum_{t \in E_{\text{unc}}(P)} h(t)}$$
- **Candidate K3 — Conditional Unusualness Among Positive Credible Interests:**
  $$K_3(P) = \frac{\sum_{t \in E_{\text{pos,cred}}(P)} h(t)\,p^+(t)\,u(t)}{\sum_{t \in E_{\text{pos,cred}}(P)} h(t)\,p^+(t)}$$

### 2.3 Archetype Verification `[SYNTHETIC]` & Explicit Common-Interest Tradeoff Analysis

Using a 100-topic synthetic catalog (50 common $p=0.80 \implies u=0$; 30 moderate $p=0.30 \implies u=0.3195$; 20 rare $p=0.05 \implies u=0.8160$; equal $h(t)=1$):

| Archetype | K1 (Cred.) | **K2 (Uncommon, Rec.)** | K3 (Cond.) | Enthusiasm | Conviction |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **CRITICAL:** Common-Only Max (`+100` on 10 common `p=0.80`) | 0.0% | `unavailable` *(no uncommon rated)* | 0.0% | **100.0%** | 100.0% |
| **CRITICAL:** Rare-Only Max (`+100` on 10 rare `p=0.05`) | **81.6%** | **81.6%** | **81.6%** | 100.0% | 100.0% |
| **CRITICAL:** Mod-Only Max (`+100` on 10 mod `p=0.30`) | **31.9%** | **31.9%** | **31.9%** | 100.0% | 100.0% |
| Unmeasured-Only Max (`+100` on 10 unmeasured topics) | `unavailable` | `unavailable` | `unavailable` | 100.0% | 100.0% |
| Broad Kinkster (50 comm `+80`, 20 rare `+90`, 30 mod `+60`) | 20.4% | **40.9%** | 26.9% | 76.0% | 76.0% |
| Broad Kinkster, common=`0` (50 comm `0`, 20 rare `+90`, 30 mod `+60`) | 20.4% | **40.9%** | 56.8% | 36.0% | 36.0% |
| Broad Kinkster, common *unrated* (20 rare `+90`, 30 mod `+60`) | 40.9% | **40.9%** | 56.8% | 72.0% | 72.0% |
| Vanilla Enthusiast (50 comm `+80`, 50 uncommon `0`) | 0.0% | **0.0%** | 0.0% | 40.0% | 40.0% |
| Niche Specialist (2 rare `+100`, 48 uncommon `-50`, 50 comm `-50`) | 1.6% | **3.3%** | **81.6%** | 2.0% | 51.0% |
| All-Averse (`-80` on all 100) | 0.0% | **0.0%** | `unavailable` | 0.0% | 80.0% |
| Limits-Only (0 rated, 40 limited; `Charted = 40%`) | `unavailable` | `unavailable` | `unavailable` | `unavailable` | `unavailable` |

**Explicit Analysis of the "Adding Common Positive Interests" Tradeoff:**
1. **Why Cancellation Is Eliminated Across K1, K2, K3:** When a profile rates only `+100`, `Common-Only` scores `0.0%` / `unavailable` (while Enthusiasm is `100.0%`), `Mod-Only` scores `31.9%`, and `Rare-Only` scores `81.6%` — strictly separating **unusual positive interest** from **ordinary enthusiasm**!
2. **Comparison of Adding Common Positive Interests (Both Cases):**
   - *Case A (changing already-rated common topics from `0` to `+80`):* **K1** stays `20.4% → 20.4%` (no penalty); **K2** stays `40.9% → 40.9%` (no penalty); **K3** drops `56.8% → 26.9%` (**penalizes!**).
   - *Case B (newly rating 50 previously unrated common topics at `+80`):* **K1** drops `40.9% → 20.4%` (denominator expands with common topics, penalizing someone for charting vanilla topics!); **K2** stays **`40.9% → 40.9%` (ZERO penalty in BOTH senses!)** because common topics ($u = 0$) neither inflate nor dilute the uncommon-topic denominator!
3. **Why K2 Handles Common-Only Profiles Honestly:** If Alice has ONLY rated 10 common topics and 0 uncommon topics, `K2` reports **`unavailable`** (`"No uncommon prevalence-backed topics rated yet"`) rather than asserting `0.0%` (absence of uncommon ratings is not evidence against uncommon interest — whereas `Vanilla Enthusiast`, who rated the 50 uncommon topics at `0`, honestly scores `0.0%`!).
4. **Why K3 Remains Disfavored:** K3 penalizes common positive interests (`56.8% → 26.9%`) and inflates a narrow 2-topic specialist (`81.6%`) far above Broad Kinkster (`26.9%`).
5. **Coverage & Unavailable Disclosure (Critical for Current Sexcapades):** Because `sexcapades.json` currently has only `18 / 370 (4.9%)` Joyal topics with $u(t) > 0$ (12 distinct + 6 aliased), any Kinkiness display MUST disclose exact coverage (`"{n_unc} of {n_rated} rated topics carry uncommon prevalence data; {n_lim} limits excluded; {charted_pct}% charted"`) and mark `unavailable` if $|E_{\text{unc}}| = 0$ and `provisional` if $|E_{\text{unc}}| < n_{\min}$ (proposed `5`) or credible catalog share $< 25\%$ (which flags current Sexcapades as provisional until survey coverage expands!).

### 2.4 Reusable Template Library & Construct-Faithful Schema (No Personality Bands)

Skins configure zero, one, or more templates via optional `personalMetrics`:
- `positive_interest_rarity` (**K2**): unusual positive interest across charted uncommon prevalence-backed topics (Sexcapades "Kinkiness", strictly gated on Tier A prevalence).
- `enthusiasm`: $\frac{\sum_{E_{\text{num}}} h\,p^+}{\sum_{E_{\text{num}}} h}$ — ordinary positive interest relative to charted non-limited topics.
- `conviction`: $\frac{\sum_{E_{\text{conv}}} h\,c(t)}{\sum_{E_{\text{conv}}} h}$ — strength of held positions regardless of sign (missing intensity excluded per Ruling 14).
- `measured_knowledge`: $\frac{\sum_{E_{\text{know}}} h\,k(t)}{\sum_{E_{\text{know}}} h}$ — **strictly disabled (`not_applicable`) unless the skin implements an explicit knowledge/comprehension/quiz instrument $k(t) \in [0, 1]$** (never inferred from `tried`, `Charted`, or intensity).

**Revised `personalMetrics` Schema Proposal (Removes v1's Unsupported Personality Bands):**
```json
{
  "personalMetrics": [
    {
      "id": "kinkiness",
      "template": "positive_interest_rarity",
      "label": "Kinkiness",
      "description": "Intensity of positive interest across charted non-limited topics with uncommon population prevalence.",
      "flankAggregation": "max_positive",
      "excludeLimits": true,
      "minEligibleTopics": 5,
      "minCatalogPrevalenceShare": 0.25,
      "requiresPrevalenceTier": "A",
      "scaleAnchors": {
        "zero": "No positive interest reported on charted uncommon topics",
        "high": "Strong positive interest across rare charted topics",
        "unavailable": "Rate prevalence-backed uncommon topics to compute this metric"
      }
    }
  ]
}
```
*(No personality typology labels — purely descriptive measurement anchors + coverage receipt. Proposed for cross-repo documentation in `capades-skins` skin-creation guides under OI-5; no spec files edited in this commission.)*

---

## 3. Problem 3 — Hybrid Smooth Bounded Appetite Modulation (OI-4, Ruling 13)

### 3.1 Owner-Approved Direction & Endpoint Theorem

Per `CHATGPT-2026-12-02-MATH-REVISION`:
1. **Appetite is NOT Heat** (Heat remains strictly session-only per Rev 4 §9).
2. **Negative appetite must diminish EVERY positive base $s \in (0, 1]$, INCLUDING $s = 1.00$** (correcting v1 Candidate 3B's fixed endpoint bug at `s = 1`).
3. **Positive appetite enhances where headroom exists** ($s \in (0, 1)$), staying strictly $\le 1$.
4. **Explicit `0` and `unknown` produce identical neutral numerical effects** (`s_adj = s_base`) while carrying **distinct evidence receipts** (`appEvidence: {giverKnown, receiverKnown, count}`).
5. **Zero base stays strictly `0`; Limits remain absolute.**
6. **Qualification evaluated AFTER appetite adjustment (`s_adj >= τ`, provisional `τ = 0.10`):** Genuine positive base `0.08` may rise to `~0.13` and qualify; negative appetite may take a qualifying base (e.g., `0.12`) below `0.10` and disqualify it. Do **not** gate on `s_base >= τ` before appetite!

**Proposition 3.1 (Why a Hybrid Split at $z = 0$ Is Mathematically Necessary):**  
Let $F(s, z) : [0, 1] \times [-\gamma_-, \gamma_+] \to [0, 1]$ satisfy $F(1, z) = 1$ for all $z \ge 0$ (boundedness at ceiling) and $F(1, z) < 1$ with linear sensitivity $\lim_{z \to 0^-} \frac{1 - F(1, z)}{|z|} = c > 0$ for $z < 0$ (diminution at endpoint `1`). Then $\partial_z^+ F(1, 0) = 0 \neq c = \partial_z^- F(1, 0)$: **no single smooth analytic expression can simultaneously respect ceiling headroom at $s = 1$ for $z > 0$ and linearly diminish $s = 1$ for $z < 0$ without a sign-dependent branch at $z = 0$.** A hybrid continuous function with distinct positive-drive and negative-drive branches is therefore the mathematically exact form.

### 3.2 Candidate Hybrid Modulation Functions

Normalize appetites $u_i = 0$ if `null` else $\operatorname{clip}(a_i, -100, 100)/100 \in [-1, 1]$. Define combined signed drive:
$$g(u) = \begin{cases} \gamma_+\,u & u \ge 0 \\ \gamma_-\,u & u < 0 \end{cases}, \qquad z(u_g, u_r) = \frac{g(u_g) + g(u_r)}{2}$$
*(Provisional candidate gains: $\gamma_+ = 0.55$, $\gamma_- = 0.70$ — unapproved candidates, sensitivity swept below.)*

- **Candidate H1 — Hybrid Log-Odds Enhance / Exponential-Decay Diminish (Recommended):**
  $$s_{H1}(s, z) = \begin{cases} 0 & \text{if } s = 0, \\ \dfrac{e^z\,s}{(1 - s) + e^z\,s} & \text{if } z > 0 \text{ and } s \in (0, 1), \\ 1 & \text{if } z \ge 0 \text{ and } s = 1, \\ s \cdot e^z & \text{if } z < 0 \text{ and } s \in (0, 1], \\ s & \text{if } z = 0. \end{cases}$$
- **Candidate H2 — Quadratic-Headroom Enhance / Linear-Proportional Diminish:**  
  $s_{H2} = s + z\,s(1-s)$ if $z > 0$; $s \cdot \max(0, 1 + z)$ if $z < 0$ (with candidate gains $\alpha_+ = 0.60, \alpha_- = 0.50$).
- **Rev 4 F32 Candidates A & B (Benchmarked Directly for Comparison):**  
  - **F32-A (weakest-known governs):** $\min(1, s \cdot (1 + a^*/200))$ where $a^* = \min$ of known appetites.
  - **F32-B (per-appetite product):** $\min(1, s \cdot \prod_{\text{known}}(1 + a_i/200))$.

**Invariants & Proofs (Candidate H1):**
1. **Exact bounds & continuity:** Continuous on $[0, 1] \times [-1, 1]^2$, mapping $0 \mapsto 0$ and $(0, 1] \mapsto (0, 1]$ (verified on a dense $100 \times 11 \times 11$ grid).
2. **Endpoint diminution:** At $s = 1.00$, any net negative drive $z < 0$ yields $s_{H1}(1, z) = e^z < 1$ strictly (never stuck at `1.00`!).
3. **Strict monotonicity:** Strictly increasing in $s$ everywhere, and strictly increasing in $(u_g, u_r)$ on $(0, 1)$ (and on $z \le 0$ at $s = 1$).
4. **Headroom preservation:** Never slams into a hard `1.00` cap at `s = 0.80` or `0.90` (unlike F32-A and F32-B, which saturate `F27 (0.80, +50/null)`, `(+50/+50)`, `(+100/+100)`, and `s=0.95` identically to `1.0000`!).
5. **Dual neutrality & receipt separation:** `(0, null)`, `(0, 0)`, and `(null, null)` all give $z = 0 \implies s_{H1} = s$, while recording `appEvidence.count` $\in \{1, 2, 0\}$.
6. **Exact Pair = 2-Member Group Identity (Ruling 1, qualification AFTER appetite):** Applying `s_H1` on each directed compatible link `(i -> j)` *before* taking each member's best incident link and testing `>= τ` yields bit-for-bit identity at $n = 2$ (verified at endpoint `s=1.00, (-50, -50)`: Pair `0.704688 ==` Group(2) `0.704688`, participation `100%`).

### 3.3 Full Numerical Comparison (F27, F30, F32, Endpoint `s=1`, Threshold Crossings & Groups)

**Table 3.1 — Appetite Modulation Candidates (`τ = 0.10` evaluated AFTER adjustment; `Q` = qualifies under H1)**

| Test Case | $s_{\text{base}}$ | $(a_g, a_r)$ | **H1 (Rec.)** | H2 (Quad/Lin) | Rev4 F32-A | Rev4 F32-B |
| :--- | ---: | :--- | ---: | ---: | ---: | ---: |
| **F30 (Revised):** explicit 0 & unknown | 0.80 | `(0, null)` | **0.8000 Q** | 0.8000 | 0.8000 | 0.8000 |
| **F30b:** both explicit 0 | 0.80 | `(0, 0)` | **0.8000 Q** | 0.8000 | 0.8000 | 0.8000 |
| **F27 (Revised):** 1-known positive | 0.80 | `(+50, null)` | **0.8211 Q** | 0.8240 | 1.0000 *(cap)* | 1.0000 *(cap)* |
| **F27b:** both `+50` | 0.80 | `(+50, +50)` | **0.8404 Q** | 0.8480 | 1.0000 *(cap)* | 1.0000 *(cap)* |
| High mutual positive | 0.80 | `(+100, +100)` | **0.8739 Q** | 0.8960 | 1.0000 *(cap)* | 1.0000 *(cap)* |
| Headroom `0.90` / `0.95` | 0.90 / 0.95 | `(+100, +100)` | **0.9398 / 0.9705 Q** | 0.954 / 0.979 | 1.000 / 1.000 | 1.000 / 1.000 |
| **ENDPOINT `s=1.00`** mutual positive | 1.00 | `(+100, +100)` | **1.0000 Q** | 1.0000 | 1.0000 | 1.0000 |
| **ENDPOINT `s=1.00`** 1-neg | 1.00 | `(-50, null)` | **0.8395 Q** | 0.8750 | 0.7500 | 0.7500 |
| **ENDPOINT `s=1.00`** both `-50` | 1.00 | `(-50, -50)` | **0.7047 Q** | 0.7500 | 0.7500 | 0.5625 |
| **ENDPOINT `s=1.00`** both `-100` | 1.00 | `(-100, -100)` | **0.4966 Q** | 0.5000 | 0.5000 | 0.2500 |
| **ENDPOINT `s=1.00`** mixed `(+50,-50)` | 1.00 | `(+50, -50)` | **0.9632 Q** | 1.0000 *(no caution)* | 0.7500 | 0.9375 |
| **F32(1):** `+50 / unknown` | 0.64 | `(+50, null)` | **0.6710 Q** | 0.6746 | 0.8000 | 0.8000 |
| **F32(2a):** `+50 / +50` | 0.64 | `(+50, +50)` | **0.7006 Q** | 0.7091 | 0.8000 | 1.0000 *(cap)* |
| **F32(2b):** `+100 / +100` | 0.64 | `(+100, +100)` | **0.7550 Q** | 0.7782 | 0.9600 | 1.0000 *(cap)* |
| **F32(3):** `-50 / -50` *(diminished, qualifies)* | 0.64 | `(-50, -50)` | **0.4510 Q** | 0.4800 | 0.4800 | 0.3600 |
| **F32(4):** `+50 / -50` *(mixed)* | 0.64 | `(+50, -50)` | **0.6164 Q** | 0.6458 | 0.4800 | 0.6000 |
| **F32(5):** `-50 / unknown` | 0.64 | `(-50, null)` | **0.5373 Q** | 0.5600 | 0.4800 | 0.4800 |
| **F32(6):** `0 / unknown` *(neutral)* | 0.64 | `(0, null)` | **0.6400 Q** | 0.6400 | 0.6400 | 0.6400 |
| **CROSS UP (Owner Ex.):** `0.08 -> ~0.13` | 0.08 | `(+100, +100)` | **0.1310 Q** | 0.1242 | 0.1200 | 0.1800 |
| **BELOW $\tau$:** `0.06` stays `< 0.10` | 0.06 | `(+100, +100)` | **0.0996 (no)** | 0.0938 | 0.0900 | 0.1350 *(qualifies!)* |
| **CROSS DOWN:** `0.12 -> < 0.10` | 0.12 | `(-100, -100)` | **0.0596 (no)** | 0.0600 | 0.0600 | 0.0300 |
| **STILL QUALIFIES:** `0.15 -> >= 0.10` | 0.15 | `(-50, -50)` | **0.1057 Q** | 0.1125 | 0.1125 | 0.0844 *(drops)* |
| **ZERO BASE:** incompatible stays `0` | 0.00 | `(+100, +100)` | **0.0000 (no)** | 0.0000 | 0.0000 | 0.0000 |

**Table 3.2 — H1 Sensitivity Across Candidate Gains $(\gamma_+, \gamma_-)$ (Unapproved Candidates)**

| $(\gamma_+, \gamma_-)$ | F27 `(.80,+50,N)` | Endpoint `s=1 (-50,-50)` | Mixed `(.64,+50,-50)` | Cross-Up `(.08,+100,+100)` | Cross-Down `(.12,-100,-100)` |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `(0.45, 0.55)` | 0.8174 | 0.7596 | 0.6242 | 0.1200 | 0.0692 |
| `(0.55, 0.55)` *(sym)* | 0.8211 | 0.7596 | **0.6400** *(exact cancel)* | 0.1310 | 0.0692 |
| **`(0.55, 0.70)` *(provisional rec.)*** | **0.8211** | **0.7047** | **0.6164** *(mild caution)* | **0.1310** | **0.0596** |
| `(0.60, 0.80)` | 0.8229 | 0.6703 | 0.6088 | 0.1368 | 0.0539 |
| `(0.65, 0.90)` | 0.8247 | 0.6376 | 0.6012 | 0.1428 | 0.0488 |

**3-Member Group Threshold-Crossing Test (Ruling 1 + Ruling 8):**  
Cast `{A(g:10, a:+100), B(r:6.4, a:+100), C(r:10, a:-100)}`:
- Link `A -> B`: $s_{\text{base}} = 0.08$, appetites `(+100, +100)` $\implies s_{H1} = \mathbf{0.1310 \ge 0.10}$ (**crosses up and qualifies!**).
- Link `A -> C`: $s_{\text{base}} = 0.10$, appetites `(+100, -100)` $\implies z = -0.075 \implies s_{H1} = \mathbf{0.0928 < 0.10}$ (**crosses down and disqualifies!**).
- Group result: participating members `{A, B}` (`participation = 2/3 = 66.7%`), $s_G = \min(0.1310, 0.1310) = \mathbf{0.1310}$.

**Why H1 Beats H2, F32-A, and F32-B:** F32-A collapses cases `(3), (4), (5)` to `0.48` and ignores mutual `+50` over single `+50`; F32-B slams into the `1.00` cap at `F27` and `F32(2a)` and allows extreme `-100/-100` to slash `1.00 -> 0.25`; H2 uses linear `1 + z` diminution (which hits `0` if `am >= 1`) and lacks multiplicative composition across sequential roles. **H1** distinguishes all 6 F32 cases, preserves headroom everywhere on `(0, 1)`, smoothly diminishes `s = 1.00`, hits the owner's `0.08 -> 0.13` cross-up cleanly, and keeps exact Pair = 2-member Group identity.

---

## 4. Problem 4 — Tiered Exploration Ranking & Within-Tier Continuous Scoring (OI-10, Rulings 6 & 14)

### 4.1 Directional Projection, Geometry, Signed Data & Partial Pole Evidence

Baseline disagreement strength $s_\ominus(t) \in [0, 1]$ remains **strictly independent of receptivity** (computed purely from advocacy opposition). For an opposing pair $(A, B)$ with $s_\ominus(A, B) \ge \tau$:
1. **Geometry & Missing-Intensity Gate (Ruling 14):**
   - On trilinear-line or give/receive topics without directional receptivity maps, $d_{A \to B} = \text{unknown}$ (places topic in Neutral Tier 3, ordered by $s_\ominus$).
   - On placement topics, if `adv_A.intensity == null` or `rec_B == null` or `rec_B.intensity == null`, return `unknown` (`status: "missing_intensity"` — never default `100`).
2. **Sender Advocated Pole Weights:** $w_k^A = \frac{\max(0, \operatorname{clip}(a_k^A, -100, 100))}{\sum_j \max(0, \operatorname{clip}(a_j^A, -100, 100))}$ over positive advocated poles.
3. **Partial Pole Coverage Check (Avoids Treating Missing Poles as Explicit `0`):**  
   Let $K_B^{\text{rec}}$ be the set of poles where receiver $B$'s receptivity value is explicitly present, and define covered advocated mass $C_{A \to B} = \sum_{k \in K_B^{\text{rec}}} w_k^A \in [0, 1]$:
   - If $C_{A \to B} = 0$ (receiver has NO receptivity data on any pole sender advocates): $d_{A \to B} = \text{unknown}$ (`status: "no_covered_advocated_poles"`).
   - If $C_{A \to B} > 0$: compute with $r_B = \operatorname{clip}(I_B^{\text{rec}}, -100, 100)/100$:
     $$d^{\text{scaled}}_{A \to B} = \begin{cases} r_B \sum_{k \in K_B^{\text{rec}}} w_k^A q_k^B & \text{standard simplex } q_k^B \in [0, 1], \\ |r_B| \sum_{k \in K_B^{\text{rec}}} w_k^A q_k^B & \text{signed per-pole guard } q_k^B \in [-1, 1] \text{ (prevents double-negation)}, \end{cases}$$
     and conditional projection $d^{\text{cond}}_{A \to B} = d^{\text{scaled}}_{A \to B} / C_{A \to B}$.
   - **Worked Partial-Pole Check** (`A` advocates `{P1: 60, P2: 40, P3: 0}, I=80`):
     - `B` rates `{P1: 80, P2: 20, P3: 0}, I=+80` (`cov=1.00`): `d_scaled = d_cond = +0.4480` (`full`).
     - `B` rates `{P1: 80}` only, `P2` missing (`cov=0.60`): `d_scaled = +0.3840`, `d_cond = +0.6400` (`partial_poles` — we recommend **`d_scaled` accompanied by `coverage: 0.60` receipt**, because unscaled `d_cond` would extrapolate missing `P2` from `P1`, violating no-fabrication!).
     - `B` rates `{P3: 100}` only (`cov=0.00`): `unknown` (`no_covered_advocated_poles`).
     - `B` missing intensity (`I=None`): `unknown` (`missing_intensity`, Ruling 14).

### 4.2 Ruled Exploration Tiers + Continuous Within-Tier Ranking (NOT Across Tiers)

Per Rev 4 §7.3, F37, and the owner's synthesis direction, **tier ordering is lexicographic (never crossed)**, and **continuous ranking operates strictly within each tier**. Let optional deadband $\epsilon_{\text{rec}} \ge 0$ (provisional candidate `0.00` vs `0.05` analyzed below) define effective signed value $e_i = 0$ if $d_i = \text{unknown}$ or $|d_i| \le \epsilon_{\text{rec}}$, else $d_i$, with $o_i = \max(0, e_i)$ and $n_i = \max(0, -e_i)$, preserving exact evidence receipts (`both_unknown`, `one_zero_one_unknown`, `both_explicit_zero`, `partial_poles`, `missing_intensity`).

| Surface / Tier | Exact Classification Condition | Within-Tier Continuous Score (Candidate `W1`) | Diagnostic Receipt |
| :--- | :--- | :--- | :--- |
| **Queue Tier 1: Mutual Openings** | $o_1 > 0 \text{ and } o_2 > 0$ | $\Pi_{T1} = s_\ominus^\theta \cdot \dfrac{1 + \beta_{\text{avg}}\bar{o} + \beta_{\text{mut}}\sqrt{o_1 o_2}}{1 + \beta_{\text{avg}} + \beta_{\text{mut}}}$ | `mutual_opening` |
| **Queue Tier 2: Asymmetric Openings** | $(o_1 > 0 \oplus o_2 > 0) \text{ and } n_1 = n_2 = 0$ | $\Pi_{T2} = s_\ominus^\theta \cdot \dfrac{1 + \beta_{\text{asym}}\,o_{\max}}{1 + \beta_{\text{asym}}}$ | `asymmetric_opening` (names open side + other's `0`/`unknown`) |
| **Queue Tier 3: Neutral / Unmeasured** | $o_1 = o_2 = n_1 = n_2 = 0$ | $\Pi_{T3} = s_\ominus$ *(pure opposition; `0` and `unknown` identical!)* | `neutral_or_unmeasured` (preserves `0` vs `unknown` receipt) |
| **Queue Tier 4: Explicit Obstacles** | One side $n > 0$, other not refusing *(+ mixed if Option M1)* | $\Pi_{T4} = \dfrac{s_\ominus^\theta \cdot (1 + \beta_{\text{asym}}\,o_{\max})}{(1 + \beta_{\text{asym}})(1 + \delta_{\text{obs}}\,n_{\max})}$ | `one_sided_obstacle` (`E_one = s_⊖ · n_max`) |
| **Out of Queue: Red Not Topics Ring** | $n_1 > 0 \text{ and } n_2 > 0$ *(both explicitly negative on $s_\ominus \ge \tau$)* | *Excluded from exploration queue* | `mutual_entrenchment` (`E_mut = s_⊖ · sqrt(n_1 n_2)`) |

*(Provisional within-tier candidate parameters: $\theta = 1.0, \beta_{\text{avg}} = 0.50, \beta_{\text{mut}} = 0.70, \beta_{\text{asym}} = 0.60, \delta_{\text{obs}} = 1.00$.)*

### 4.3 Open Research Question: Mixed Opening / Refusal Classification (`d_1 > 0, d_2 < 0`)

Per the commission, we **do not silently decide** mixed `(+, -)` classification; we present three explicit alternatives and their distinguishing case:

- **Option M1 — Place inside Tier 4 (Explicit Obstacles), ranked above pure `(0/-)` via `o_max`:** Matches Rev 4 **F37 `T3`** verbatim (*"A explicitly negative, B positive (one-sided obstacle) → last in the queue"*). Upholds the rule that any explicit refusal demotes to the obstacle tier, while rewarding the willing side *inside* Tier 4 (`mixed (+0.8, -0.5) = 0.4933 > pure (0, -0.5) = 0.3333` at equal `s = 0.80`).
- **Option M2 — Dedicated Tier 3.5 (between Tier 3 Neutral and Tier 4 Pure One-Sided Obstacle):** Guarantees every mixed topic outranks every pure `(0/-)` obstacle regardless of opposition strength, without letting an explicit refusal outrank a clean unmeasured disagreement.
- **Option M3 — Net-Sign Split (Tier 3.5 if `o_max > n_max`, else Tier 4):** Introduces an extra discontinuity boundary at `o_max = n_max` where jitter flips tiers; strictly worse rank stability than M1 or M2.

**Distinguishing Test Case (`weak_mixed: s=0.30, +0.20, -0.80` vs. `deep_pure_obstacle: s=0.90, 0.00, -0.20`):**
- Under **M1**: both sit in Tier 4; `deep_pure_obstacle (0.4688)` ranks above `weak_mixed (0.1167)` (strong split + mild refusal beats tiny split + strong refusal).
- Under **M2**: `weak_mixed (T3.5, 0.1167)` ranks strictly above `deep_pure_obstacle (T4, 0.4688)`.
- *Research lean (for owner decision):* **M1** is cleaner, avoids creating a fifth tier, avoids letting a weak `-0.80` refusal jump ahead of a deep `-0.20` one, and matches Rev 4 F37 directly.

### 4.4 Worked Ranking Table, Tier-Boundary Stability & Group Extension

**Table 4.1 — Verified Pair Exploration Ordering (Under M1; Ring Holds Entrenched)**

| Rank / Surface | Topic Scenario | Tier | Within-Tier Score | Diagnostic |
| :--- | :--- | :--- | ---: | :--- |
| **#1 (Queue)** | `T1`: `s=0.80`, mutual `(+0.8, +0.8)` | `T1_mutual_opening` | **0.7127** | `mutual_opening` |
| **#2 (Queue)** | `T2`: `s=0.80`, mutual `(+0.4, +0.4)` | `T1_mutual_opening` | **0.5382** | `mutual_opening` |
| **#3 (Queue)** | `T3`: `s=0.50`, mutual `(+0.8, +0.8)` | `T1_mutual_opening` | **0.4455** | `mutual_opening` |
| **#4 (Queue)** | `T4`: `s=0.80`, asym `(+0.8, 0.0)` | `T2_asym_opening` | **0.7400** | `asymmetric_opening` (`explicit_0`) |
| **#5 (Queue)** | `T5`: `s=0.80`, asym `(+0.8, None)` | `T2_asym_opening` | **0.7400** | `asymmetric_opening` (`unknown`) |
| **#6 (Queue)** | `T6`: `s=0.90`, neutral `(None, None)` | `T3_neutral_unmeasured` | **0.9000** | `neutral` (`both_unknown`) |
| **#7 (Queue)** | `T7`: `s=0.80`, neutral `(0.0, None)` | `T3_neutral_unmeasured` | **0.8000** | `neutral` (`one_zero_one_unknown`) |
| **#8 (Queue)** | `T8`: `s=0.80`, mixed `(+0.8, -0.5)` | `T4_obstacle(mixed)` *(M1)* | **0.4933** | `E_one = 0.4000` |
| **#9 (Queue)** | `T9`: `s=0.80`, one-sided `(0.0, -0.5)` | `T4_obstacle(one_sided)` | **0.3333** | `E_one = 0.4000` |
| **#10 (Queue)** | `T10`: `s=0.80`, one-sided `(None, -0.9)` | `T4_obstacle(one_sided)` | **0.2632** | `E_one = 0.7200` |
| **RED RING** | `T11`: `s=0.80`, entrenched `(-0.8, -0.8)` | `entrenched_ring` | *out of queue* | `E_mut = 0.6400` |

**`[SYNTHETIC]` Tier-Boundary Sensitivity & Optional Deadband $\epsilon_{\text{rec}}$ (500 Gaussian perturbations $\sigma = 0.05$):**
- $\epsilon_{\text{rec}} = 0.00$ (strict sign): Mean Kendall $\tau_K = 0.8645$ (min `0.644`), **tier-flip rate = `40.4%`** (neutral items at `0.00` frequently jitter to `±0.02` and jump tiers!).
- $\epsilon_{\text{rec}} = 0.03$ (±3 pts): Mean $\tau_K = 0.9050$, tier-flip rate = `27.3%`.
- $\epsilon_{\text{rec}} = 0.05$ (±5 pts): Mean $\tau_K = 0.9382$, **tier-flip rate = `17.2%`** (cuts spurious tier jumps by >57%).
- $\epsilon_{\text{rec}} = 0.08$ (±8 pts): Mean $\tau_K = 0.9718$, tier-flip rate = `6.8%`.  
*(Note: $\epsilon_{\text{rec}}$ is offered purely as an unapproved sensitivity parameter — setting $\epsilon_{\text{rec}} = 0.00$ preserves strict mathematical sign, while `0.05` suppresses noisy micro-placements near `0`.)*

**Group Extension ($N \ge 3$ Members) over Active Opposing Pairs $\mathcal{O}(G) = \{\{i, j\} : s_\ominus(i, j) \ge \tau\}$:**
1. **Red Not Topics Ring Rule:** A group topic enters the red Not Topics ring **iff** $\mathcal{O}(G) \neq \varnothing$ AND **every** opposing pair in $\mathcal{O}(G)$ is mutually entrenched. If at least one opposing pair is open or neutral while another is entrenched, the topic stays in the queue with an explicit per-pair entrenchment diagnostic (`entrenchedPairs: 1 of 2`) so facilitators see *both* the live opening and the friction pair.
2. **Two Group Tier Aggregation Candidates (Both Exact Pair = Group(2) Identity & Neutral-Member Invariant):**
   - **G1 — Best-Available-Opening Tier (Recommended for Facilitation):** Group tier = highest tier among non-entrenched opposing pairs in $\mathcal{O}(G)$; within-tier score = $s_\ominus$-weighted mean of pairs in that tier; entrenched pairs reported alongside as diagnostic warnings.
     - Verified on `N=3 (A vs B, C)` where `A–B` is mutually open `(+0.8,+0.8)` and `A–C` is entrenched `(-0.8,-0.8)`: stays `Queue Tier 1 (within = 0.7127)` with `entrenched_pairs = 1`; adding neutral `D` (`s_⊖ = 0`) leaves it bit-for-bit unchanged.
   - **G2 — Conservative-Worst-Pair Tier:** Any single entrenched or refusing opposing pair pulls the group topic to `Queue Tier 4 (within = 0.3564)`, though never into the ring unless *all* opposing pairs are entrenched.
   - *Both G1 and G2 reduce identically to the pair rule at $N = 2$ (`T1, 0.7127`), send all-entrenched groups to the red Not Topics ring (`E_mut = 0.64`), and ignore non-opposing members.*

---

## 5. Traceability Table: Rev 4, Owner Directions & Open Contradictions

| Rev 4 Item / Owner Direction | Where Addressed in v2 | Conceptual Status | Unapproved Formula / Parameter Residue |
| :--- | :--- | :--- | :--- |
| **OI-3 / Ruling 4 / Dir. 1** (Enhancement-only rarity, `[1, C]`, provenance, Rev 4 MS/FS, Favorite once, all ops) | §§1.1–1.4, Table 1.1 | Conceptual ruling honored | `R1` curve, provisional cap `C = 1.6`, `(m=50, z=1.645, s=2.2)`, Tier A2 quota policy, composite-alias discount, and **flagged OI-3 construct tension** on `⊙` shared negatives / `⊖` opposition. |
| **OI-5 / Rulings 5 & 7 / Dir. 2** (Redesigned Kinkiness, no max-positive cancellation, coverage-aware, no personality bands, measured knowledge) | §§2.1–2.4, Archetype Table | Conceptual ruling honored | `K2` vs `K1` choice, `minEligibleTopics = 5`, `minCatalogPrevalenceShare = 0.25`, cross-repo skin-guide schema wording, future knowledge instrument. |
| **OI-4 / Ruling 13 / Dir. 3** (Hybrid smooth appetite, diminish at `s=1`, qualify AFTER appetite, Heat session-only, F27/F30/F32) | §§3.1–3.3, Tables 3.1–3.2 | Conceptual ruling honored | `H1` vs `H2` choice, candidate gains `(γ+=0.55, γ-=0.70)` (symmetric vs cautious on mixed signs), §10 dual-run threshold flip rate check. |
| **OI-10 / Rulings 6 & 14 / Dir. 4** (Directional projection, partial poles, tiered queue + continuous within-tier, red Not Topics ring, mixed open) | §§4.1–4.4, Table 4.1 | Conceptual ruling honored | Within-tier `W1` parameters `(θ, β, δ)`, **mixed `(+, -)` policy (`M1` vs `M2` vs `M3`)**, optional deadband `ε_rec` (`0.00` vs `0.05`), group mode (`G1` vs `G2`). |
| **Rev 4 Fixtures F27, F30, F32, F33, F34, F37, F38** | §§1.4, 2.3, 3.3, 4.4 | All aligned & checked | F27/F32 values depend on final appetite candidate (`H1` avoids F32-A/B's `1.00` saturation cap on F27); F37 `T3` aligns with Option `M1`. |

### Explicit Contradictions & Limitations Reported
1. **Sexcapades Prevalence Construct & Coverage Limitation:** Only `27/370 (7.3%)` topics have Joyal et al. (2015) quota fantasy prevalence (`18/370 = 4.9%` enhanced above `1.0`, of which `6` are composite-aliased to one `27.0%` item), and fantasy prevalence $\neq$ activity willingness. Lehmiller (2018)'s 2 entries are self-selected volunteer data whose bias cannot be repaired by shrinking $n_{\text{eff}}$. Until survey coverage grows, both rarity weighting and Kinkiness on Sexcapades are heavily coverage-limited and must disclose this plainly.
2. **Rarity Scope Tension Across Operations (OI-3):** Applying positive-interest rarity to `⊙` shared negatives enhances a shared "no" on a rare kink (where saying "no" is actually ~94% common). Flagged for owner/reviewer confirmation during OI-3 closure.
3. **Mixed `(+, -)` vs. Rev 4 F37:** Rev 4 F37 already places `T3 (A negative, B positive)` in the last queue tier (matching `M1`), whereas `CHATGPT-2026-12-02-MATH-REVISION` explicitly keeps mixed classification open as a research question (`M1` vs `M2` vs `M3`). Highlighted here so Rev 4.1 / synthesis settles it explicitly.
4. **Tier Boundary Discontinuity:** Strict lexicographic tiering at `0` causes a `40.4%` tier-flip rate under `σ = 0.05` slider jitter; an optional small deadband (`ε_rec = 0.05`) cuts flips to `17.2%` at the cost of treating tiny `±5` placements as neutral.

---

## 6. Verified Literature References

1. **Agresti, A., & Coull, B. A. (1998).** Approximate is better than "exact" for interval estimation of binomial proportions. *The American Statistician*, 52(2), 119–126. DOI: `10.1080/00031305.1998.10480550`.
2. **Groves, R. M., Fowler, F. J., Couper, M. P., Lepkowski, J. M., Singer, E., & Tourangeau, R. (2009).** *Survey Methodology* (2nd ed.). John Wiley & Sons. *(Establishes why non-probability self-selection bias is systematic and cannot be corrected by effective sample size adjustments alone.)*
3. **Joyal, C. C., Cossette, A., & Lapierre, V. (2015).** What exactly is an unusual sexual fantasy? *The Journal of Sexual Medicine*, 12(2), 328–340. DOI: `10.1111/jsm.12734`.
4. **Lehmiller, J. J. (2018).** *Tell Me What You Want*. Grand Central Publishing.
5. **Little, R. J. A., & Rubin, D. B. (2019).** *Statistical Analysis with Missing Data* (3rd ed.). John Wiley & Sons. DOI: `10.1002/9781119482260`.
6. **Messick, S. (1995).** Validity of psychological assessment. *American Psychologist*, 50(9), 741–749. DOI: `10.1037/0003-066X.50.9.741`.
7. **Robertson, S. (2004).** Understanding inverse document frequency: on theoretical arguments for IDF. *Journal of Documentation*, 60(5), 503–520. DOI: `10.1108/00220410410560582`.
8. **Spärck Jones, K. (1972).** A statistical interpretation of term specificity and its application in retrieval. *Journal of Documentation*, 28(1), 11–21. DOI: `10.1108/eb026526`.

---

*Signed: Gemini — 2026-12-02*
