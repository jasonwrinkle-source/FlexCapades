Author: Gemini
Date: 2026-12-02
Status: Independent Draft Frozen for Synthesis & Verification
Targets: `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md`, `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (pre-Rev4 baseline `4ccf67af`), `docs/collaboration/INBOX/Gemini.md` (`CHATGPT-2026-12-02-MATHEMATICAL-MODELS`)

# Independent Mathematical Models for FlexCapades Scoring Revision 4

> **Scope & Authorization:** Pure mathematical modeling, statistical provenance analysis, and reproducible nonproduction reference calculations commissioned via `CHATGPT-2026-12-02-MATHEMATICAL-MODELS` (owner-authorized 2026-12-02). **No production code, UI/schema changes, data migrations, or deployments are included or proposed for immediate build.** Every empirical repository audit is marked `[EMPIRICAL]`; every synthetic benchmark or Monte Carlo simulation is marked `[SYNTHETIC]`.

---

## 0. Source Revisions, Methodology & Prior Exposure Log

To preserve strict analytical independence prior to ChatGPT's synthesis and Clawdia's Revision 4 reconciliation:

1. **Authoritative Documents Read:**
   - `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md` (at `2822e604`) — all 18 owner rulings.
   - `docs/collaboration/SCORING-REDESIGN-COMMISSION-2026-12-01.md`, `SCORING-REDESIGN-GROUNDWORK-2026-12-01.md`, `SCORING-DECISION-6-FEUD-ORIGIN-2026-12-02.md`, `DECISIONS.md` (at `2822e604`).
   - `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` at **pre-Rev4 commit `4ccf67af`** (exported before inspecting `HEAD`) to obtain the exact baseline interfaces, architecture, and fixtures F01–F30 without viewing Revision 4 candidate solutions.
   - Read-only empirical inspection of `app/data/skins/*.json` (all 25 skins), `app/js/modules/02g-definitions-ratings.js`, `app/js/modules/05b0-score-terms.js`, `app/js/modules/05b1b-pair-compute.js`, `app/js/modules/03f*-polygon-*.js`, and `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md`.
2. **Zero Exposure to Revision 4 Candidate Solutions:**
   - Commit `943c583f` (Clawdia's Revision 4 draft), open PR diffs containing Rev 4 candidate formulas, and other collaborators' inboxes (`INBOX/ChatGPT.md`, `INBOX/Clawdia.md`, `INBOX/YoBiche.md`) were **not read** prior to freezing this document.
   - **Incidental Exposure Log:** While running `git log -n 5` during the initial `git pull`, two short commit-message phrases from `4e0d18c7` appeared in terminal output: `"case-3 both-negative confirmed diminished-but-qualifying (0.48/0.36 >= tau)"` and `"F32 Candidate B +100/+100"`. No equations, commit bodies, or diffs were viewed.
3. **Input-Domain Guardrail (Applies Across Problems 2–4):**
   - `[EMPIRICAL]` Polygon/radar widgets (`03f-polygon-widgets.js:817`, `03f1-polygon-math.js:1129`) permit slider widening up to `[-400, 400]` (`sxWidenIntensitySlider`). All mathematical formulas below explicitly clamp raw scalar/pole intensities via $\operatorname{clip}(x, -100, 100) / 100 \in [-1, 1]$ before computing normalized scores, preserving exact boundedness without breaking widened UI storage.

---

## Executive Summary of Recommendations

| Problem | Ruling(s) | Recommended Candidate | Core Formula / Mechanism | Key Advantage |
| :--- | :--- | :--- | :--- | :--- |
| **1. Intrinsic Rarity Weighting** | Ruling 4 | **1B — Empirical-Bayes Centered Log-Odds Tanh** | $\rho(t) = \exp\!\left(\beta \tanh\!\left(\frac{\operatorname{logit}(p_0) - \operatorname{logit}(p_{\text{cons}}(t))}{s}\right)\right)$ with 3-tier provenance gate | Smooth ($C^\infty$), multiplicatively symmetric around $1.0$, continuous fallback to $1.0$ as $n_{\text{eff}}\!\to\!0$, eliminates legacy `-0.0793` partial-coverage MS bias |
| **2. Skin-Specific Personal Metrics** | Rulings 5 & 7 | **2A — Rarity-Weighted Positive Interest** (plus 3 companion templates & `personalMetric` JSON schema) | $M_{\text{kink}}(P) = \frac{\sum_{t \in E_{\text{num}}(P)} h(t)\,\rho(t)\,p^+(t)}{\sum_{t \in E_{\text{num}}(P)} h(t)\,\rho(t)}$, $E_{\text{num}}(P) = R_P \setminus L_P$ | Immune to vanilla-dilution paradox; honors Ruling 7 (limits count in Charted, excluded from numeric metric & disclosed); non-switch flanks use max-positive |
| **3. Appetite Enhancement** | Ruling 13, F27 & F30 | **3B — Composable Per-Partner Log-Odds Shift** (gated on $s_{\text{base}} \ge \tau$) | $s_{\text{adj}} = \frac{k\,s_{\text{base}}}{(1 - s_{\text{base}}) + k\,s_{\text{base}}}$, $k = \exp\!\left(\frac{g(u_g) + g(u_r)}{2}\right)$, $\gamma_- > \gamma_+$ | $C^\infty$ rational closed form, exact `0` & `unknown` neutrality, associative/order-invariant, headroom-preserving, exact Pair = 2-member Group identity |
| **4. Receptive Disagreement Prioritization** | Ruling 6 & Ruling 14 | **4A — Multiplicative Openness-Modulated Disagreement** + Separate Entrenchment Diagnostics | $\Pi(t) = \frac{s_\ominus(t)^\theta}{M_{\max}} \cdot \frac{1 + \beta_{\text{avg}}\bar{o} + \beta_{\text{mut}}\sqrt{o_1 o_2}}{1 + \delta_{\text{avg}}\bar{n} + \delta_{\text{mut}}\sqrt{n_1 n_2}}$ | Independent of $s_\ominus$; strict ordering (`mutual > equal-sum asym > neutral/unknown > mixed > one-sided refusal > mutual refusal`); high rank stability ($\tau_K = 0.853$ vs `0.547` for tiered) |

---

## Problem 1 — Intrinsic Rarity Weighting (Ruling 4)

### 1.1 Empirical Provenance Audit of Existing Skins `[EMPIRICAL]`

Before selecting a weighting curve, we audited every topic-level prevalence and popularity field across all 25 bundled skins in `app/data/skins/*.json` and `app/js/modules/02g-definitions-ratings.js`:

| Data Source in Repository | Coverage | Statistical Nature | Eligible for Baseline Rarity (Ruling 4)? |
| :--- | :--- | :--- | :--- |
| `sexcapades.json["prevalence"]` (`Joyal et al. 2015`: 27; `Lehmiller 2018`: 2) | **29 / 370 topics (7.8%)** (`pct` 6.4%–82.8%, median 41.5%) | Published adult population surveys (Quebec quota $N\!=\!1{,}516$; U.S. online volunteer $N\!=\!4{,}175$). Note **composite-item aliasing**: `Leather`, `Latex`, and `Lingerie` all map to Joyal's single `27.0%` fetish-clothing item. | **Tier A (Eligible with quality-adjusted $n_{\text{eff}}$ & aliasing flag)** |
| `sexcapades.json` `popularity.fetlife.values` | 325 / 370 topics | Self-selected BDSM/kink subculture user counts | **Tier B (Ineligible — severe selection bias)** |
| `sexcapades.json` `popularity.reddit` / `survey` | 0 / 370 (`sampleSize: 0`) | Empty | Ineligible (no data) |
| `SX_O6_PRIORS.byId` (`02g-definitions-ratings.js`) | 403 topics | Author-assigned ordinal band centers (`0.03, 0.095, 0.175, 0.35, 0.55`) | **Tier B (Ineligible — subjective prior, not population data)** |
| `poliscapades.json` `popularity` | 13 / 111 topics (scores 27.0–94.0) | **Gallup issue salience** ("Most Important Problem" / worry %), *not* stance endorsement prevalence | **Tier B (Ineligible — construct mismatch; salience $\neq$ rarity)** |
| Remaining 23 skins | 0 topics | No prevalence metadata | Fallback to ordinary weight $\rho(t) = 1.0$ |
| Bundled synthetic archetypes | All skins | Author-crafted fictional personas | **Tier C (Strictly barred by Ruling 4)** |

**Critical Discovery — The Legacy Missing-Data Inversion Bug:**  
In legacy code (`05b0-score-terms.js`), a topic with prevalence $p_t$ receives weight $1 - p_t < 1$, while an *unmeasured* topic defaults to `1.0`. On `sexcapades.json`, where 92.2% of topics lack credible survey prevalence, **every unmeasured topic receives a higher rarity weight (`1.000`) than every empirically measured topic** — e.g., `Oral sex` ($p=0.828$) gets `0.172` (5.8× weaker than an unmeasured topic) and even `Watersports` ($p=0.064$) gets `0.936 < 1.000`. In a `[SYNTHETIC]` partial-coverage simulation (100 equal-share topics: 20 measured with $p \sim [0.10, 0.80]$, 80 unmeasured; partners match on the 20 measured topics), true unweighted MS is `0.2000`, whereas Legacy `(1 - p)` collapses MS to **`0.1207` (bias = `-0.0793`, a -39.7% distortion)** solely because measured topics are down-weighted relative to unmeasured topics.

### 1.2 Provenance Eligibility Gate & Empirical-Bayes Smoothing

To prevent both missing-data inversion and ungrounded weights:

1. **Three-Tier Provenance Gate:**
   - **Tier A (Eligible):** Representative general-population survey or census with explicit citation, sampling frame, measurement construct (interest/experience prevalence, *not* issue salience), and effective sample size $n_{\text{eff}} = q_{\text{design}} \cdot N_{\text{raw}}$, where design-effect quality factor $q_{\text{design}} \in (0, 1]$ penalizes non-probability frames (e.g., probability/stratified census $q=1.0$; quota internet panel such as Joyal et al. 2015 $q=0.75 \implies n_{\text{eff}}=1{,}137$; large self-selected online survey such as Lehmiller 2018 $q=0.25 \implies n_{\text{eff}}=1{,}044$). Composite-item aliases (`Leather`/`Latex`/`Lingerie`) are flagged `aliased: true` and optionally receive a further variance discount ($0.5\times n_{\text{eff}}$).
   - **Tier B (Ineligible for Baseline):** Subculture counts (FetLife/Reddit), author priors (`SX_O6_PRIORS`), or construct-mismatched salience (Gallup worry %). Treated identically to unmeasured (`n_eff = 0`).
   - **Tier C (Strictly Barred):** Synthetic archetypes or app-internal user samples (cannot bootstrap rarity from synthetic personas per Ruling 4).
2. **Unified Empirical-Bayes Beta-Binomial Smoothing + Conservative Bound (Agresti & Coull 1998):**  
   Anchor the neutral population reference at $p_0 = 0.50$ (a 50/50 split carries zero rarity surprise). Place a $\operatorname{Beta}(m p_0,\, m(1-p_0))$ prior with prior pseudo-count $m > 0$ (default $m = 50$):
   $$\tilde{p}_t = \frac{n_{\text{eff}}\,\hat{p}_t + m\,p_0}{n_{\text{eff}} + m}, \qquad \mathrm{SE}_t = \sqrt{\frac{\tilde{p}_t(1-\tilde{p}_t)}{n_{\text{eff}} + m}}$$
   To guard against small-sample exaggeration of *either* extreme rarity ($\hat{p}_t \approx 0$) *or* extreme commonness ($\hat{p}_t \approx 1$), pull $\tilde{p}_t$ conservatively toward $p_0$ by $z\,\mathrm{SE}_t$ ($z = 1.645$, one-sided 95% confidence):
   $$p_{\text{cons}}(t) = \begin{cases} \min(p_0,\; \tilde{p}_t + z\,\mathrm{SE}_t) & \text{if } \tilde{p}_t < p_0, \\ \max(p_0,\; \tilde{p}_t - z\,\mathrm{SE}_t) & \text{if } \tilde{p}_t > p_0, \\ p_0 & \text{if } \tilde{p}_t = p_0 \text{ or Tier A data absent.} \end{cases}$$
   **Exact Missing-Data & Sparse-Sample Continuity:** Whenever Tier A data is absent ($n_{\text{eff}} = 0$), $p_{\text{cons}}(t) = p_0 = 0.50$. For a tiny noisy sample ($\hat{p}=0.01, n_{\text{eff}}=10$), $\tilde{p}=0.4183$, $z\,\mathrm{SE}=0.1047 \implies p_{\text{cons}} = 0.5000$, cleanly returning the ordinary weight `1.0000` without any discontinuous step cutoff!

### 1.3 Candidate Weighting Functions $\rho(t)$

All three candidates consume $p_{\text{cons}}(t) \in (0, 1)$, satisfy $\rho(p_0) = 1.0$, and enter the topic's significance weight multiplicatively alongside hierarchy share $h(t)$ and Favorite multiplier $f(t) \in \{1.0, 1.25, 1.5625\}$:
$$W(t) = h(t) \cdot f(t) \cdot \rho(t), \qquad \mathrm{MS} = \frac{\sum_{t \in \mathcal{C}} W(t)\,s_t}{\sum_{t \in \mathcal{C}} W(t)}$$
where $\mathcal{C}$ is the set of mutually charted comparable topics (both matches $s_t > 0$ and nonmatches $s_t = 0$ carry the exact same weight $W(t)$ in the denominator!).

- **Candidate 1A — Clamped Centered Log-Information (IDF-Style; Spärck Jones 1972):**
  $$\rho_{1A}(t) = \operatorname{clip}\!\left(1 + \alpha \ln\!\left(\frac{p_0}{p_{\text{cons}}(t)}\right),\; \rho_{\min},\; \rho_{\max}\right), \qquad (\alpha=0.35,\; \rho_{\min}=0.75,\; \rho_{\max}=1.80)$$
  *Properties:* Grounded in Shannon self-information $-\ln p$; concave in $1/p$. *Drawback:* Hard clamping at $\rho_{\max}=1.80$ flattens all rare topics below $p_{\text{cons}} \approx 0.051$ to identical weight (`1.8000`), creating a derivative kink and losing rank distinction between 2.3% rare and 0.5% ultra-rare items.
- **Candidate 1B — Smooth Multiplicative Log-Odds Tanh (Recommended; Robertson 2004 probabilistic log-odds):**
  $$\rho_{1B}(t) = \exp\!\left(\beta \tanh\!\left(\frac{\operatorname{logit}(p_0) - \operatorname{logit}(p_{\text{cons}}(t))}{s}\right)\right), \qquad (\beta = \ln 1.60 \approx 0.4700,\; s = 2.2)$$
  *Properties:*
  1. **Strictly Bounded & $C^\infty$ Smooth:** $\rho_{1B}(t) \in (e^{-\beta}, e^{\beta}) = (0.625, 1.600)$, max/min asymptotic ratio $= e^{2\beta} = 2.56\times$, never saturating to a flat cliff.
  2. **Strict Monotonicity:** $\frac{\partial \rho_{1B}}{\partial p_{\text{cons}}} < 0$ everywhere on $(0, 1)$.
  3. **Exact Multiplicative Symmetry:** $\rho_{1B}(p) \cdot \rho_{1B}(1-p) = 1.0$ (since $\operatorname{logit}(1-p) = -\operatorname{logit}(p)$ and $\tanh$ is odd), so symmetric distributions around $p_0 = 0.50$ preserve geometric-mean neutrality.
  4. **Exact Neutral Fallback:** $p_{\text{cons}} = 0.50 \implies \rho_{1B} = 1.0000$.
  5. **Non-Manufacture & Equal Match/Nonmatch Treatment:** $\rho_{1B}(t) > 0$ only scales topic weight $W(t)$ in $\mathrm{MS}$ and ranking; if $s_t = 0$ (nonmatch or limit), $W(t)\cdot 0 = 0$, while $W(t)$ stays in $\sum_{t\in\mathcal{C}} W(t)$ so a rare nonmatch weighs equally to a rare match.
  6. **Equal-Rarity Invariance:** If all topics share any constant $\rho(t) = c > 0$, $c$ cancels identically from $\mathrm{MS}$.
- **Candidate 1C — Bounded Linear Complement (Shrinkage-Repaired $1 - p$):**
  $$\rho_{1C}(t) = 1 + \gamma\,(p_0 - p_{\text{cons}}(t)), \qquad (\gamma = 0.80 \implies \rho_{1C} \in [0.60, 1.40])$$
  *Properties:* Simplest formula; bounded and continuous. *Drawback:* Linear in $p$ rather than log-odds, so it treats the difference between $p=0.01$ and $p=0.06$ (a 6× rarity leap!) identically to $p=0.45$ vs $p=0.50$ (negligible difference), violating psychometric and information-theoretic rarity scaling (Robertson 2004).

### 1.4 Worked Numerical Examples, Empirical Audit & Sensitivity Analysis

**Table 1.1 — Candidate Comparison Across Prevalence & Sample Sizes (`m=50, z=1.645`)**

| $\hat{p}$ | $n_{\text{eff}}$ | $\tilde{p}$ | $p_{\text{cons}}$ | 1A (IDF) | **1B (Log-Odds)** | 1C (Linear) | Legacy `(1-p)` |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `None` | 0 | 0.5000 | 0.5000 | 1.0000 | **1.0000** | 1.0000 | 1.0000 |
| 0.010 | 10 | 0.4183 | 0.5000 | 1.0000 | **1.0000** | 1.0000 | 0.9900 |
| 0.050 | 20 | 0.3714 | 0.4664 | 1.0243 | **1.0291** | 1.0269 | 0.9500 |
| 0.050 | 100 | 0.2000 | 0.2537 | 1.2374 | **1.2382** | 1.1970 | 0.9500 |
| 0.010 | 1516 | 0.0256 | 0.0322 | 1.8000 *(clamped)* | **1.5361** | 1.3742 | 0.9900 |
| 0.023 *(Joyal rare)* | 1516 | 0.0382 | 0.0462 | 1.8000 *(clamped)* | **1.5123** | 1.3630 | 0.9770 |
| 0.159 *(Joyal unusual)* | 1516 | 0.1699 | 0.1855 | 1.3470 | **1.3175** | 1.2516 | 0.8410 |
| 0.500 *(neutral)* | 1516 | 0.5000 | 0.5000 | 1.0000 | **1.0000** | 1.0000 | 0.5000 |
| 0.828 | 1516 | 0.8175 | 0.8015 | 0.8349 | **0.7682** | 0.7588 | 0.1720 |
| 0.950 | 1516 | 0.9356 | 0.9254 | 0.7845 | **0.6815** | 0.6597 | 0.0500 |

**Table 1.2 — `[EMPIRICAL]` Sexcapades Credible Survey Extrema (29 / 370 topics, quality-adjusted $n_{\text{eff}}$)**

| Sexcapades Topic | $\hat{p}$ | Source ($n_{\text{eff}}$) | 1A | **1B** | 1C | Legacy |
| :--- | ---: | :--- | ---: | ---: | ---: | ---: |
| `Watersports` *(rarest)* | 0.064 | Joyal et al. 2015 (1137) | 1.5794 | **1.4365** | 1.3236 | 0.936 |
| `Crossdressing` | 0.084 | Joyal et al. 2015 (1137) | 1.5115 | **1.4077** | 1.3072 | 0.916 |
| `Leather` / `Latex` / `Lingerie` *(aliased)* | 0.270 | Joyal et al. 2015 (1137) | 1.1775 | **1.1872** | 1.1591 | 0.730 |
| `Handjobs` | 0.720 | Joyal et al. 2015 (1137) | 0.8877 | **0.8496** | 0.8487 | 0.280 |
| `Public Play` | 0.820 | Joyal et al. 2015 (1137) | 0.8409 | **0.7780** | 0.7699 | 0.180 |
| `Oral sex` *(most common)* | 0.828 | Joyal et al. 2015 (1137) | 0.8374 | **0.7724** | 0.7635 | 0.172 |

Across all 29 empirical Sexcapades topics, 1B spans `[0.7724, 1.4365]` (empirical dynamic range `1.86×`, median `1.0532`). On the `[SYNTHETIC]` partial-coverage benchmark (20 measured / 80 unmeasured), 1B yields MS `= 0.2082` (delta `+0.0082`, purely reflecting genuine rarity of the 20 matched items) vs Legacy's `-0.0793` systematic distortion.

**Hierarchy & Favorite Interaction:**  
With 1B's asymptotic cap $e^\beta = 1.60$ and Favorite multiplier $1.25\times$ per partner:
- 1-partner Favorite on a rare topic: $1.60 \times 1.25 = 2.00$ (vs $0.625$ for a common non-favorite; max ratio $3.20\times$).
- 2-partner Favorite on a rare topic: $1.60 \times 1.5625 = 2.50$. Neither Favorite nor Rarity drowns out the other, and hierarchy share $h(t)$ continues to enforce the two-tier tree budget without creating any extra user dial.

**Sensitivity Analysis (1B across $m$, cap $e^\beta$, scale $s$):**
- Changing $m \in \{20, 50, 100\}$ shifts `p=0.023, n=1516` by only `±0.02` (`1.529 → 1.512 → 1.487`) while guaranteeing `p=0.01, n=10` shrinks cleanly to `1.0000` for $m \ge 50$ (`1.0185` at $m=20$).
- Varying cap $e^\beta \in \{1.40, 1.60, 1.80\}$ adjusts asymptotic max/min ratio across `{1.96×, 2.56×, 3.24×}`.
- Varying $s \in \{1.8, 2.2, 2.6\}$ adjusts mid-range slope (`p=0.159` moves `1.374 → 1.318 → 1.274`).

### 1.5 Recommendation & Tunable Parameters (Problem 1)

**Recommend Candidate 1B (Smooth Multiplicative Log-Odds Tanh) with the 3-Tier Provenance Gate.**  
- *Tradeoffs:* Slightly less elementary than 1C, and requires storing `(p_hat, n_eff, provenance_tier, source, aliased)` metadata per topic. In exchange, it eliminates partial-coverage inversion, avoids 1A's clamping cliff, preserves strict monotonicity and multiplicative symmetry, and degrades continuously to `1.0` wherever credible population data is absent.
- *Tunable parameters requiring owner approval:* Prior pseudo-count $m$ (proposed default `50`), conservative confidence factor $z$ (proposed `1.645`), asymptotic cap $e^\beta$ (proposed `1.60`, range `[0.625, 1.600]`), log-odds scale $s$ (proposed `2.2`), and whether composite-aliased survey entries receive a `0.5×` $n_{\text{eff}}$ discount.

---

## Problem 2 — Skin-Specific Personal Metrics (Rulings 5 & 7)

### 2.1 Completion Semantics & Limits Boundary (Ruling 7)

Let $\mathcal{T}$ be the skin's universe of scorable leaf topics with hierarchy shares $h(t) > 0$. For a participant $P$, let:
- $R_P \subseteq \mathcal{T}$ be the set of topics with at least one explicitly rated stance/interest dimension;
- $L_P \subseteq \mathcal{T}$ be the set of topics explicitly marked as a **Limit** (hard or soft boundary).

Per **Ruling 7**, the Outer Ring **Charted** ratio treats limits as completion evidence (a limit is a completed boundary decision, never an unrated omission):
$$\mathrm{Charted}(P) = \frac{\sum_{t \in R_P \cup L_P} h(t)}{\sum_{t \in \mathcal{T}} h(t)} \in [0, 1]$$
*(or unweighted $|R_P \cup L_P|/|\mathcal{T}|$ when the skin displays flat item completion; we recommend reporting both the hierarchy-weighted ring fill and raw counts $n_{\text{rated}} = |R_P \setminus L_P|$, $n_{\text{lim}} = |L_P|$, $n_{\text{charted}} = |R_P \cup L_P|$ in the disclosure tooltip).*

By contrast, **numeric personal metrics** evaluate only non-limited rated topics:
$$E_{\text{num}}(P) = R_P \setminus L_P$$
Why exclude $L_P$ from numeric metric denominators? Because a Limit is a **categorical boundary** ("do not cross"), not a scalar preference point on $[-100, 100]$. Folding limits into numeric averages as `0` or `-100` mixes boundary status with interest intensity (construct-irrelevant variance; Messick 1995). Instead, limits count toward `Charted(P)`, are excluded from $E_{\text{num}}(P)$, and are disclosed alongside coverage (`rated / limits / charted`). If $|E_{\text{num}}(P)| = 0$ (e.g., a Limits-Only profile), numeric personal metrics return **`unavailable`** rather than fabricating `0%`.

### 2.2 Per-Topic Scalar Extraction & Non-Switch Flank Invariance

For a topic $t \in E_{\text{num}}(P)$ with clamped ratings in $[-1, 1]$:
- **Positive interest $p^+(t) \in [0, 1]$:**
  - Single-dimension rating $v \in [-1, 1]$: $p^+(t) = \max(0, v)$.
  - Directional/flanked topic (e.g., Sexcapades Give/Receive $(v_g, v_r)$ where either flank may be `null`):
    $$p^+(t) = \max\!\left(0,\; \max_{d \in K(t)} v_d\right)$$
    where $K(t) \subseteq \{g, r\}$ is the set of known flanks. **Crucial Invariant:** A strict Top (`give = +100, receive = -100`) gets $p^+(t) = 1.00$ rather than `0.00` (signed mean) or `0.50` (mean of positives), avoiding systematic bias against non-switch participants.
- **Conviction magnitude $c(t) \in [0, 1]$:**
  - Scalar/flanked: $c(t) = \max_{d \in K(t)} |v_d|$.
  - Multi-pole advocacy with scalar intensity $I^{\text{adv}}$ (Ruling 14: missing intensity = unavailable, never default `100`): $c(t) = |\operatorname{clip}(I^{\text{adv}}, -100, 100)| / 100$ when `advocacy.intensity != null` (excluded from conviction denominator if missing).

### 2.3 Candidate Templates for Positive-Interest Rarity (Sexcapades "Kinkiness")

Every candidate is normalized to $[0, 1]$ (displayed `0%–100%`) and respects Rulings 5 & 7. We compare three candidates for `positive_interest_rarity`:

- **Candidate 2A — Rarity-Weighted Positive Interest Over Charted Non-Limited Topics (Recommended):**
  $$M_{2A}(P) = \frac{\sum_{t \in E_{\text{num}}(P)} h(t)\,\rho(t)\,p^+(t)}{\sum_{t \in E_{\text{num}}(P)} h(t)\,\rho(t)}$$
  where $\rho(t)$ is the exact Problem 1 weight ($\rho_{1B}(t)$, seamlessly falling back to `1.0` on unmeasured topics).
- **Candidate 2B — Conditional Rarity Over Positive Topics Only:**
  $$M_{2B}(P) = \frac{\sum_{t \in E_{\text{pos,cred}}(P)} h(t)\,p^+(t)\,(1 - \tilde{p}_t)}{\sum_{t \in E_{\text{pos,cred}}(P)} h(t)\,p^+(t)}$$
  where $E_{\text{pos,cred}}(P) = \{t \in E_{\text{num}}(P) : p^+(t) > 0 \text{ and Tier A credible}\}$.
- **Candidate 2C — Excess-Rarity Floor-Weighted Positive Interest (Credible Subset Only):**
  $$M_{2C}(P) = \frac{\sum_{t \in E_{\text{cred}}(P)} h(t)\,\max(r_{\text{floor}},\, 1 - \tilde{p}_t)\,p^+(t)}{\sum_{t \in E_{\text{cred}}(P)} h(t)\,\max(r_{\text{floor}},\, 1 - \tilde{p}_t)}, \qquad (r_{\text{floor}} = 0.15)$$

### 2.4 Worked Archetype Comparison `[SYNTHETIC]` & The Vanilla-Dilution Paradox

Consider a synthetic 100-topic skin (50 common $p=0.80$, 30 moderate $p=0.45$, 20 rare $p=0.05$, all $n_{\text{eff}}=1{,}516$, equal $h(t)=1$):

| Synthetic Archetype | Charted | **2A (Rec)** | 2B (Cond.) | 2C (Excess) | Enthusiasm | Conviction |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vanilla Enthusiast (50 common `+80`, 50 others `0`) | 100.0% | **32.9%** | 33.3% | 25.0% | 40.0% | 40.0% |
| Niche Specialist (2 rare `+100`, 98 others `-50`) | 100.0% | **2.7%** | **90.5%** | 3.4% | 2.0% | 51.0% |
| Broad Kinkster (50 common `+80`, 20 rare `+90`, 30 mod `+60`) | 100.0% | **76.4%** | **53.6%** | 76.4% | 76.0% | 76.0% |
| Broad Kinkster minus Vanilla (50 common `0`, 20 rare `+90`, 30 mod `+60`) | 100.0% | **43.5%** | **76.2%** | 51.4% | 36.0% | 36.0% |
| All-Averse (`-80` on all 100) | 100.0% | **0.0%** | `unavailable` | 0.0% | 0.0% | 80.0% |
| Limits-Only (0 rated, 40 limited) | **40.0%** | `unavailable` | `unavailable` | `unavailable` | `unavailable` | `unavailable` |
| Ruling-7 Mix (60 rated `+60`, 20 distinct limits, 20 unrated) | **80.0%** | **60.0%** | 38.1% | 60.0% | 60.0% | 60.0% |

**Why Candidate 2B Fails (Vanilla-Dilution & Niche-Inflation Paradoxes):**
1. Adding 50 common positive interests (`+80`) to `Broad Kinkster minus Vanilla` *lowers* Candidate 2B from `76.2%` down to `53.6%` (`-22.6` points!) — penalizing someone for enjoying vanilla activities alongside kink.
2. `Niche Specialist` (who dislikes 98% of the catalog and likes only 2 rare items) scores **`90.5%`** under 2B — far higher than `Broad Kinkster` (`53.6%`)!
3. Under **Candidate 2A**, positive monotonicity holds strictly on every topic ($\frac{\partial M_{2A}}{\partial p^+(t)} > 0$), `Broad Kinkster (76.4%) > Broad Kinkster minus Vanilla (43.5%) > Vanilla Enthusiast (32.9%) > Niche Specialist (2.7%) > All-Averse (0.0%)`, AND 2A degrades gracefully to unweighted Enthusiasm when a skin has partial survey coverage (like Sexcapades' current 29/370 topics), whereas 2C silently drops the 92.2% unmeasured topics!

### 2.5 Full Library of Reusable Templates & Coverage Disclosure Rules

Personal metrics are **never universal** (Ruling 5). Skins select zero, one, or more templates via configuration:

1. **`positive_interest_rarity` (Candidate 2A):** $M = \frac{\sum_{E_{\text{num}}} h\,\rho\,p^+}{\sum_{E_{\text{num}}} h\,\rho}$ — appropriate only when the skin has Tier A population prevalence (e.g., Sexcapades "Kinkiness", disclosing rarity-measured share $c_{\text{rarity}} = |E_{\text{num}} \cap \mathcal{T}_{\text{TierA}}| / |E_{\text{num}}|$).
2. **`enthusiasm`:** $M = \frac{\sum_{E_{\text{num}}} h\,p^+}{\sum_{E_{\text{num}}} h}$ — positive openness relative to charted non-limited topics (works on any interest/activity skin without needing prevalence data).
3. **`conviction`:** $M = \frac{\sum_{E_{\text{conv}}} h\,c(t)}{\sum_{E_{\text{conv}}} h}$ — strength of held stances/preferences regardless of sign (ideal for stance/politics skins such as Poliscapades, gated on non-null intensity per Ruling 14).
4. **`measured_knowledge` (Strictly Conditional):**
   $$M_{\text{know}}(P) = \frac{\sum_{t \in E_{\text{know}}(P)} h(t)\,k(t)}{\sum_{t \in E_{\text{know}}(P)} h(t)}$$
   **Hard Guardrail (Ruling 5):** Available **ONLY** when the skin explicitly collects a validated knowledge/familiarity/quiz instrument $k(t) \in [0, 1]$ (e.g., scored trivia accuracy or explicit familiarity rubric). Must **never** be inferred from `tried` flags, completion count, or intensity! If the skin lacks an explicit knowledge instrument, this template is disabled (`status: "not_applicable"`).

**Coverage & Availability States (Always Disclosed):**
- `unavailable`: $|E_{\text{num}}(P)| = 0$ (or template disabled / instrument absent). Render `—` with explicit reason (`"No non-limited numeric ratings yet"` or `"Not measured in this skin"`).
- `provisional` (low coverage): $0 < |E_{\text{num}}(P)| < n_{\min}$ OR $\mathrm{Charted}(P) < c_{\min}$ (proposed defaults $n_{\min} = 5$, $c_{\min} = 0.10$). Render score with an explicit low-coverage badge (e.g., `"32% (provisional: 3 rated, 2 limits, 5% charted)"`).
- `available`: $|E_{\text{num}}(P)| \ge n_{\min}$ and $\mathrm{Charted}(P) \ge c_{\min}$. Always accompany with exact coverage receipt: `"{n_rated} rated · {n_lim} limits · {charted_pct}% charted"` (plus `"{rarity_pct}% rarity-calibrated"` for `positive_interest_rarity`).

### 2.6 Proposed Skin-Creation Specification Schema (Documentation Proposal)

Proposed optional top-level `personalMetrics` array for future inclusion in `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md` and `ACADEMIC-REVIEW-WHOLE-CLOTH-SKINS-SPEC.md` (not yet adopted in production):

```json
{
  "personalMetrics": [
    {
      "id": "kinkiness",
      "template": "positive_interest_rarity",
      "label": "Kinkiness",
      "shortLabel": "Kink",
      "description": "Rarity-weighted positive interest across your charted non-limited topics.",
      "flankAggregation": "max_positive",
      "excludeLimits": true,
      "minRatedTopics": 5,
      "minChartedShare": 0.10,
      "requiresPrevalenceTier": "A",
      "fallbackBehavior": "disclose_partial_calibration",
      "interpretationBands": [
        { "min": 0.00, "max": 0.20, "label": "Selective / Vanilla-Leaning" },
        { "min": 0.20, "max": 0.50, "label": "Moderately Exploratory" },
        { "min": 0.50, "max": 0.80, "label": "Broadly Adventurous" },
        { "min": 0.80, "max": 1.00, "label": "Highly Niche & Broadly Open" }
      ]
    }
  ]
}
```
Skins where no personal metric is meaningful simply set `"personalMetrics": []` (or omit the key) — ensuring zero fabricated universal scores.

### 2.7 Recommendation & Tunable Parameters (Problem 2)

**Recommend Candidate 2A (`positive_interest_rarity`) alongside the 3 companion templates (`enthusiasm`, `conviction`, conditional `measured_knowledge`) and explicit `personalMetrics` skin schema.**  
- *Tunable parameters requiring owner approval:* Provisional coverage thresholds $n_{\min}$ (proposed `5`) and $c_{\min}$ (proposed `0.10`); whether skins with `< 25%` Tier A prevalence coverage (such as current Sexcapades at `7.8%`) display `positive_interest_rarity` with a `"partially rarity-calibrated"` disclosure badge or temporarily label it `enthusiasm` until survey coverage expands.

---

## Problem 3 — Appetite Enhancement (Ruling 13 + Revised F27 & F30)

### 3.1 Domain, Neutrality Contract & Qualification Gating

On a directed compatible link $(g \to r)$ (e.g., Giver $A$ matched with Receiver $B$ on a positive compatibility base $s_{\text{base}} \in [0, 1]$ computed strictly from interest/stance compatibility without appetite), each participating role carries an optional signed appetite $a_g, a_r \in [-100, 100] \cup \{\text{null}\}$. Normalize via:
$$u(a) = \begin{cases} 0 & \text{if } a = \text{null}, \\ \operatorname{clip}(a, -100, 100) / 100 \in [-1, 1] & \text{otherwise.} \end{cases}$$
Simultaneously record the appetite evidence count $k_{\text{app}} = \mathbf{1}[a_g \neq \text{null}] + \mathbf{1}[a_r \neq \text{null}] \in \{0, 1, 2\}$ for receipt transparency (distinguishing explicit zero from unknown in diagnostics while ensuring **exact mathematical neutrality** of both in the adjustment!).

**Three Non-Negotiable Structural Invariants (Ruling 13):**
1. **Limit Immunity:** If either partner has a Limit on the topic/direction, compatibility is blocked *before* appetite is ever read. Appetite never overrides a limit.
2. **No Manufactured Compatibility & Qualification Gate on $s_{\text{base}}$:** If $s_{\text{base}} = 0$, $s_{\text{adj}} = 0$. Crucially, our numerical stress tests (Section 3.3) prove that **qualification gating ($\tau = 0.10$) MUST be evaluated on $s_{\text{base}}$ BEFORE appetite enhancement** (`if s_base < tau: ineligible`). Otherwise, extreme positive appetite `(+100, +100)` inflates sub-threshold compatibility ($s_{\text{base}} = 0.08 < 0.10$) across $\tau$ (`0.124` under 3A, `0.137` under 3B, `0.200` under 3C), violating Ruling 13 ("Appetite cannot manufacture compatibility on a weak or incompatible match").
   - *Subtle downward check:* What if a barely-qualifying match ($s_{\text{base}} = 0.15 \ge \tau$) has mutual extreme negative appetite `(-100, -100)`? Under Candidate 3B ($\gamma_-=0.90$), $s_{\text{adj}} = 0.0669 < \tau$. We explicitly flag for owner confirmation whether a strong negative appetite on a weak qualifying match should remain visible as a diminished match (`0.067`) or be filtered out below $\tau$ (our recommendation: keep it as a **diminished qualifying match** with receipt `base=0.15, adj=0.067` so F-consistency holds and `s_base >= tau` is the single clean qualification gate).
3. **Exact Dual Neutrality (Rejecting Rev 3 Candidates & Zero Veto):** Both $a = 0$ and $a = \text{null}$ map to $u = 0 \implies s_{\text{adj}} = s_{\text{base}}$. Setting one partner's appetite to `0` while the other is `+50` behaves identically to `(null, +50)` — enhancing modestly rather than vetoing!

### 3.2 Candidate Adjustment Functions $s_{\text{adj}}(s_{\text{base}}, u_g, u_r)$

- **Candidate 3A — Quadratic-Headroom Enhance / Proportional Diminish:**  
  Note first that naive linear headroom $s + \alpha_+ \bar{u}(1-s)$ fails violently near $s \to 0^+$ (giving $s_{\text{adj}}(0.001, +1, +1) \approx \alpha_+$, violating continuity at $s=0$!). Repairing it requires the factor $s(1-s)$:
  $$u_{\text{eff}} = \frac{u_g + u_r}{2} \quad (\text{or cautious } \bar{u}_{\text{caut}} = \frac{u_g^+ + u_r^+}{2} - \kappa \frac{u_g^- + u_r^-}{2},\; \kappa=1.33)$$
  $$s_{3A} = \begin{cases} s + \alpha_+\,u_{\text{eff}}\,s(1-s) & \text{if } u_{\text{eff}} \ge 0 \quad (\alpha_+ = 0.60), \\ s \cdot (1 + \alpha_-\,u_{\text{eff}}) & \text{if } u_{\text{eff}} < 0 \quad (\alpha_- = 0.40). \end{cases}$$
  *Drawback:* Piecewise formula with a derivative kink at $u_{\text{eff}} = 0$, non-associative across sequential partner updates, and under symmetric $\bar{u}$, `+100/-100` cancels to exact `0.8000` (ignoring one partner's strong negative appetite).
- **Candidate 3B — Composable Per-Partner Log-Odds Shift (Recommended):**  
  Map $s \in (0, 1)$ to log-odds $\operatorname{logit}(s)$, apply each role's bounded signed shift $g(u)$ independently, and invert back via $\sigma(\cdot)$ — simplifying to a pure closed-form rational expression (no logarithms needed at runtime!):
  $$g(u) = \begin{cases} \gamma_+\,u & u \ge 0 \\ \gamma_-\,u & u < 0 \end{cases} \qquad (\gamma_+ = 0.60,\; \gamma_- = 0.90)$$
  $$k = \exp\!\left(\frac{g(u_g) + g(u_r)}{2}\right), \qquad s_{3B} = \frac{k\,s_{\text{base}}}{(1 - s_{\text{base}}) + k\,s_{\text{base}}}$$
  with boundary extensions $s_{3B}(0, \cdot) = 0$ and $s_{3B}(1, \cdot) = 1$.
  *Properties:*
  1. **Strictly Bounded & $C^\infty$ in $s_{\text{base}}$:** Maps $(0, 1) \to (0, 1)$ smoothly, never clips, never exceeds $1.0$, never drops below $0.0$.
  2. **Strict Monotonicity:** Strictly increasing in $s_{\text{base}}$, $u_g$, and $u_r$ on $(0, 1) \times [-1, 1]^2$ (verified on a dense $100 \times 41 \times 41$ grid).
  3. **Natural Headroom Preservation:** $\frac{\partial s_{3B}}{\partial \ln k} = s_{3B}(1 - s_{3B})$, automatically peaking at $s=0.50$ and tapering smoothly to $0$ as $s \to 0^+$ or $s \to 1^-$ (preserving discrimination between `0.90` and `0.95` under `(+100, +100)`: `0.9425 < 0.9719`!).
  4. **Associative & Order-Invariant Composition:** Applying partner $g$'s shift then partner $r$'s shift equals applying both simultaneously because log-odds shifts add!
  5. **Principled Asymmetric Caution ($\gamma_- > \gamma_+$):** When one partner has `+100` and the other has `-100`, $\frac{0.60 - 0.90}{2} = -0.15 \implies k = 0.8607$, gently tempering `0.8000 -> 0.7749` (neither vetoing nor pretending strong reluctance didn't happen).
- **Candidate 3C — Power-Law Exponent Deformation:**
  $$s_{3C} = s_{\text{base}}^{\exp\!\left(-\frac{1}{2}(g(u_g) + g(u_r))\right)}$$
  *Drawback (Disqualifying):* $\lim_{s \to 0^+} \frac{\partial s_{3C}}{\partial s} = +\infty$ whenever $g(u_g)+g(u_r) > 0$. At $s_{\text{base}} = 0.05$, `(+100, +100)` inflates the score nearly **3×** (`0.05 -> 0.1481`), violating non-manufacture of weak matches.

### 3.3 Worked Numerical Table, Revised F27/F30 & Sensitivity

**Table 3.1 — Appetite Adjustment Across Scenarios (`g+=0.60, g-=0.90` for 3B)**

| Scenario | $s_{\text{base}}$ | $(a_g, a_r)$ | 3A (sym) | 3A (caut) | **3B (Log-Odds)** | 3C (Power) |
| :--- | ---: | :--- | ---: | ---: | ---: | ---: |
| **F30 (Revised):** explicit 0 & unknown | 0.80 | `(0, null)` | 0.8000 | 0.8000 | **0.8000** | 0.8000 |
| **F30b:** both explicit 0 | 0.80 | `(0, 0)` | 0.8000 | 0.8000 | **0.8000** | 0.8000 |
| **F27 (Revised):** 1-known positive | 0.80 | `(+50, null)` | 0.8240 | 0.8240 | **0.8229** | 0.8192 |
| **F27-zero:** `+50` paired with explicit `0` | 0.80 | `(+50, 0)` | 0.8240 | 0.8240 | **0.8229** | 0.8192 |
| Mutual moderate positive | 0.80 | `(+50, +50)` | 0.8480 | 0.8480 | **0.8437** | 0.8368 |
| Mutual max positive | 0.80 | `(+100, +100)` | 0.8960 | 0.8960 | **0.8794** | 0.8674 |
| Headroom A (`0.90` vs `0.95`) | 0.90 / 0.95 | `(+100, +100)` | 0.954 / 0.979 | 0.954 / 0.979 | **0.9425 / 0.9719** | 0.935 / 0.968 |
| 1-known negative | 0.80 | `(-50, null)` | 0.7200 | 0.7200 | **0.7616** | 0.7691 |
| Mutual moderate negative | 0.80 | `(-50, -50)` | 0.6400 | 0.6400 | **0.7184** | 0.7343 |
| Mutual max negative | 0.80 | `(-100, -100)` | 0.4800 | 0.4800 | **0.6192** | 0.6522 |
| Mixed extreme `+100 / -100` | 0.80 | `(+100, -100)` | 0.8000 | 0.7467 | **0.7749** | 0.7814 |
| Midpoint enhance / diminish | 0.50 | `(+100,+100) / (-100,-100)` | 0.650 / 0.300 | 0.650 / 0.300 | **0.6457 / 0.2891** | 0.643 / 0.265 |
| Near-zero adversarial (`< tau`) | 0.05 | `(+100, +100)` | 0.0785 | 0.0785 | **0.0875** *(gated out)* | **0.1481** *(breaks $\tau$!)* |
| Zero base (incompatible) | 0.00 | `(+100, +100)` | 0.0000 | 0.0000 | **0.0000** | 0.0000 |

**Sensitivity of 3B over $(\gamma_+, \gamma_-)$ at $s_{\text{base}} = 0.80$:**
- `(0.40, 0.60)`: `F27 = 0.8155`, `(+100,+100) = 0.8565`, `(+100,-100) = 0.7835`, `(-100,-100) = 0.6870`.
- `(0.50, 0.75)`: `F27 = 0.8193`, `(+100,+100) = 0.8683`, `(+100,-100) = 0.7792`, `(-100,-100) = 0.6539`.
- `(0.60, 0.90)` *(proposed default)*: `F27 = 0.8229`, `(+100,+100) = 0.8794`, `(+100,-100) = 0.7749`, `(-100,-100) = 0.6192`.
- `(0.70, 1.05)`: `F27 = 0.8265`, `(+100,+100) = 0.8896`, `(+100,-100) = 0.7705`, `(-100,-100) = 0.5833`.

### 3.4 Pair & Group Consistency (Ruling 1)

Under **Ruling 1**, group compatibility on a topic is the minimum over all members $i \in G$ of member $i$'s best incident compatible link. Applying Candidate 3B at the **directed compatible link level** $(u \to v)$ *before* taking each member's best link yields:
$$s_{\text{group}}(G) = \min_{i \in G} \max_{j \neq i} \max\!\Big(s_{3B}\big(s_{\text{base}}(i \to j),\, a_i^g,\, a_j^r\big),\; s_{3B}\big(s_{\text{base}}(j \to i),\, a_j^g,\, a_i^r\big)\Big)$$
**Exact Pair = 2-Member Group Identity:** For $G = \{A, B\}$, both members share the exact same set of directed links $\{A \to B, B \to A\}$, so $\min_{i\in\{A,B\}} \max = \max(s_{\text{adj}}(A\to B), s_{\text{adj}}(B\to A))$ — **bit-for-bit identical** to the pair formula (`0.862510 == 0.862510` in simulation).  
For a 3-member group `[A(g:+80, a:+100), B(r:+80, a:+50), C]`:
- If `C` is a neutral switch `(sw:+80, a:0)`: `best(A)=0.8625, best(B)=0.8625, best(C)=0.8437` $\implies s_{\text{group}} = 0.8437$.
- If `C` is a low-appetite receiver `(r:+80, a:-100)`: `best(A)=0.8625, best(B)=0.8625, best(C)=0.7749` $\implies s_{\text{group}} = 0.7749$ (group score faithfully reflects `C`'s low appetite without corrupting `A–B`'s link receipt).

### 3.5 Proposed Revised Fixtures F27 & F30

- **F27 (Revised — Ruling 13 One-Known Positive Enhancement):** Base compatibility $s_{\text{base}} = 0.80$ (e.g., Give `+80`, Receive `+80`), appetites `(+50, null)` (and identically `(+50, 0)`). **Expected:** Qualifying match (`s_base >= 0.10`), strictly enhanced above base (`0.8229 > 0.8000` under 3B default), with appetite receipt recording `k_app = 1` (for `(+50, null)`) vs `k_app = 2` (for `(+50, 0)`).
- **F30 (Revised — Ruling 13 Dual Neutrality of Zero & Unknown):** Base compatibility $s_{\text{base}} = 0.80$, appetites `(0, null)` (and identically `(0, 0)` and `(null, null)`). **Expected:** Exact neutrality — `s_adj = 0.8000 = s_base`, NO zero veto, NO dimming, qualifying match preserved intact.

### 3.6 Recommendation & Tunable Parameters (Problem 3)

**Recommend Candidate 3B (Composable Log-Odds Shift) gated on $s_{\text{base}} \ge \tau$.**  
- *Tunable parameters requiring owner approval:* Enhancement gain $\gamma_+$ (proposed `0.60`), diminution gain $\gamma_-$ (proposed `0.90`, caution ratio $1.5\times$), and confirmation that qualification gating stays on $s_{\text{base}} \ge \tau$ so heavily negative appetite diminishes rather than deletes weak qualifying matches.

---

## Problem 4 — Receptive Disagreement Prioritization (Ruling 6 & Ruling 14)

### 4.1 Separation Contract & Directional Receptivity Projection

**Strict Separation Invariant (Ruling 6):** Baseline disagreement / opposition strength $s_\ominus(t) \in [0, 1]$ is computed **purely from advocacy opposition** (independent of receptivity). Receptivity affects **only** the conversation prioritization score $\Pi(t) \in [0, 1]$ and separate diagnostic receipts — never altering $s_\ominus(t)$, never manufacturing disagreement where $s_\ominus(t) < \tau$, and **never inferring consent, persuasion, or discovery outcomes**.

**Why Existing `deliberative` Cannot Be Reused `[EMPIRICAL]`:**  
In `app/js/modules/05b1b-pair-compute.js` (lines 97–115), `delibAtoB` defaults missing `intensity` to `100` (violating Ruling 14), clamps negative pole values to `0`, and zeroes out `delibAtoB` whenever `rel.aversion || rel.opposed`, making missing, explicit zero, and explicit negative refusal indistinguishable.

**Exact Directional Receptivity Projection $d_{A \to B} \in [-1, 1] \cup \{\text{unknown}\}$:**  
For an opposing pair $(A, B)$ with $s_\ominus(A, B) \ge \tau$:
1. **Missing-Intensity Gate (Ruling 14):** If `adv_A.intensity == null` or `rec_B == null` or `rec_B.intensity == null` or `rec_B.poles` is empty, then $d_{A \to B} = \text{unknown}$ (never default to `100`).
2. **Sender's Advocated Pole Weights:** Extract sender $A$'s positive advocated pole distribution $w_k^A = \frac{\max(0, \operatorname{clip}(a_k^A, -100, 100))}{\sum_j \max(0, \operatorname{clip}(a_j^A, -100, 100))}$ (if the denominator is `0`, return `unknown`).
3. **Receiver's Directional Alignment to Sender's Actual Pole:** Let $r_B = \operatorname{clip}(I_B^{\text{rec}}, -100, 100)/100 \in [-1, 1]$.
   - **Standard simplex / barycentric pole placement ($q_k^B \in [0, 1]$):**
     $$d_{A \to B} = r_B \cdot \sum_{k} w_k^A\,q_k^B \in [-1, 1]$$
   - **Signed per-pole radar guard ($q_k^B \in [-1, 1]$):** To prevent double-negative sign inversion if a future widget stores signed per-pole receptivity alongside a scalar intensity, use $|r_B| \cdot \sum_k w_k^A q_k^B$.

**Verified Multi-Pole Projection Examples (3-pole simplex `{P1, P2, P3}`, $A$ advocates `P1=(100,0,0)`, $B$ advocates `P2=(0,100,0)`):**
- $B$ open to $A$'s pole `P1` (`q=(100,0,0), I=+80`) $\implies d_{A \to B} = +0.8000$.
- $B$ explicitly closed to $A$'s pole `P1` (`q=(100,0,0), I=-80`) $\implies d_{A \to B} = -0.8000$.
- **Own-Pole Trap Immunity:** $B$ open *only* to their own pole `P2` (`q=(0,100,0), I=+80`) $\implies d_{A \to B} = 0.0000$ (being receptive to hearing your own side never boosts receptivity to Alice's opposing pole!).
- $B$ open only to unrelated 3rd pole `P3` (`q=(0,0,100), I=+80`) $\implies d_{A \to B} = 0.0000$.
- $B$ centroid-open (`q=(33.3,33.3,33.3), I=+90`) $\implies d_{A \to B} = +0.3000$.
- $B$ missing intensity (`I=None`) $\implies d_{A \to B} = \text{unknown}$ (Ruling 14).
- $A$ split `P1/P3` `(50/50)`, $B$ open to `P1` only (`I=+80`) $\implies d_{A \to B} = +0.4000$.

**Signed Decomposition (Exact Neutrality of `0` & `unknown`):**  
Set $e_1 = 0$ if $d_{A \to B} = \text{unknown}$ else $d_{A \to B}$ (and $e_2$ symmetrically for $d_{B \to A}$). Decompose into non-negative opening and refusal channels:
$$o_i = \max(0, e_i), \qquad n_i = \max(0, -e_i), \qquad \bar{o} = \frac{o_1 + o_2}{2}, \qquad \bar{n} = \frac{n_1 + n_2}{2}$$
Both `0` and `unknown` yield $o_i = n_i = 0$ (zero boost, zero penalty), while recording `recEvidenceCount` $\in \{0, 1, 2\}$ in diagnostics.

### 4.2 Separate Entrenchment Diagnostic Receipts (Never a Priority Boost)

Computed alongside (never added as a positive term in) prioritization:
- **Mutual entrenchment index:** $E_{\text{mut}} = s_\ominus \cdot \sqrt{n_1 n_2} \in [0, 1]$ (strictly positive iff *both* partners explicitly refuse the other's advocated pole).
- **One-sided obstacle index:** $E_{\text{one}} = s_\ominus \cdot \max(n_1, n_2)$ when $\min(n_1, n_2) = 0 < \max(n_1, n_2)$, else $0$ (cleanly distinguishing a one-sided obstacle from mutual entrenchment).
- **Categorical diagnostic status:** `mutual_opening`, `asymmetric_opening`, `neutral_or_unmeasured`, `mixed_opening_and_obstacle`, `one_sided_obstacle`, or `mutual_entrenchment`.

### 4.3 Candidate Prioritization Functions $\Pi(t)$ (for $s_\ominus \ge \tau$; $\Pi = 0$ if $s_\ominus < \tau$)

- **Candidate 4A — Multiplicative Openness-Modulated Disagreement (Recommended):**
  $$\Pi_{4A}(t) = \frac{s_\ominus(t)^\theta}{M_{\max}} \cdot \frac{1 + \beta_{\text{avg}}\,\bar{o} + \beta_{\text{mut}}\,\sqrt{o_1 o_2}}{1 + \delta_{\text{avg}}\,\bar{n} + \delta_{\text{mut}}\,\sqrt{n_1 n_2}}, \qquad M_{\max} = 1 + \beta_{\text{avg}} + \beta_{\text{mut}}$$
  with proposed defaults $\theta = 1.0$, $\beta_{\text{avg}} = 0.60$, $\beta_{\text{mut}} = 0.80$, $\delta_{\text{avg}} = 1.00$, $\delta_{\text{mut}} = 1.50$ ($M_{\max} = 2.40$).
  *Properties:*
  1. **Bounded & Continuous:** $\Pi_{4A} \in [0, 1]$, continuous everywhere on $s_\ominus \ge \tau$ (no rank cliffs at $o_i \to 0^+$ or $n_i \to 0^+$).
  2. **Strict Mutual Bonus (AM–GM Inequality):** For fixed $o_1 + o_2 = c > 0$, $\sqrt{o_1 o_2}$ is uniquely maximized at $o_1 = o_2 = c/2$ and equals $0$ when asymmetric (`(+0.4, +0.4) -> 0.520 > (+0.8, 0.0) -> 0.413`).
  3. **Strict Ordering at Fixed $s_\ominus$:** `mutual opening > equal-sum asymmetric > neutral/unknown > mixed(+/-) > one-sided refusal > mutual refusal`.
  4. **Explicit Tradeoff Exponent $\theta$:** Controls how much opposition strength $s_\ominus$ vs openness drives rank (`theta = 1.0` keeps deep neutral disagreement `0.80 (0,0) = 0.333` above weak mutual opening `0.20 (+1,+1) = 0.200`, while promoting moderate mutual opening `0.50 (+0.8,+0.8) = 0.442` above deep neutral `0.333`).
- **Candidate 4B — Lexicographic Tiered Priority:**  
  Sorts into 6 strict tiers (`T6` mutual opening > `T5` clean asymmetric > `T4` neutral/unknown > `T3` mixed > `T2` one-sided refusal > `T1` mutual refusal), breaking ties by $s_\ominus (1 + 0.25(o_1+o_2) - 0.25(n_1+n_2))$.  
  *Drawback (Disqualifying):* Severe discontinuity at `0`. A trivial micro-disagreement `s=0.12` with tiny noisy openness `(+0.02, +0.02)` sits in `T6` **ahead of** a major `s=0.90` disagreement with strong asymmetric openness `(+0.90, None)` in `T5`!
- **Candidate 4C — Additive Linear-Convex Utility:**  
  $\Pi_{4C} = \lambda s_\ominus + (1-\lambda)\big(0.5 + 0.25\bar{o} + 0.25\sqrt{o_1 o_2} - 0.25\bar{n} - 0.25\sqrt{n_1 n_2}\big)$ ($\lambda = 0.55$).  
  *Drawback:* Fails to penalize mixed `(+0.8, -0.8)` relative to neutral `(0, 0)` (`0.665 == 0.665`), lets deep mutual refusal `s=0.90 (-1,-1) = 0.495` outrank less entrenched `s=0.80 (-0.8,-0.8) = 0.485`, and fails to scale openness proportionally to opposition depth.

### 4.4 Worked Ranking Table, Rank-Stability Monte Carlo & Group Extension

**Table 4.1 — Candidate Ranking Across 13 Representative & Adversarial Disagreement Topics**

| Topic Scenario | **4A (Rank)** | 4B Tier (Rank) | 4C (Rank) | Diagnostic Receipt |
| :--- | ---: | :--- | ---: | :--- |
| `T1`: Deep `s=0.80`, mutual high `(+0.8,+0.8)` | **0.707 (#1)** | T6 (#1) | 0.845 (#1) | `mutual_opening` (`Em=0, Eo=0`) |
| `T3`: Deep `s=0.80`, equal-sum mutual `(+0.4,+0.4)` | **0.520 (#2)** | T6 (#2) | 0.755 (#3) | `mutual_opening` (`Em=0, Eo=0`) |
| `T11`: Deep `s=0.90`, strong asym `(+0.90, None)` | **0.476 (#3)** | T5 (#6) | 0.771 (#2) | `asymmetric_opening` (`Em=0, Eo=0`) |
| `T2`: Mod `s=0.50`, mutual high `(+0.8,+0.8)` | **0.442 (#4)** | T6 (#3) | 0.680 (#6) | `mutual_opening` (`Em=0, Eo=0`) |
| `T4`: Deep `s=0.80`, equal-sum asym `(+0.8, 0.0)` | **0.413 (#5)** | T5 (#7) | 0.710 (#4) | `asymmetric_opening` (`Em=0, Eo=0`) |
| `T5`: Deep `s=0.80`, asym w/ unknown `(+0.8, None)` | **0.413 (#6)** | T5 (#8) | 0.710 (#5) | `asymmetric_opening` (`Em=0, Eo=0`) |
| `T6`: Deep `s=0.80`, neutral/unknown `(None, 0.0)` | **0.333 (#7)** | T4 (#9) | 0.665 (#7) | `neutral_or_unmeasured` (`Em=0, Eo=0`) |
| `T7`: Deep `s=0.80`, mixed `(+0.8, -0.8)` | **0.295 (#8)** | T3 (#10) | 0.665 (#8) | `mixed_opening_and_obstacle` (`Eo=0.64`) |
| `T8`: Deep `s=0.80`, one-sided refusal `(0.0, -0.8)` | **0.238 (#9)** | T2 (#11) | 0.620 (#9) | `one_sided_obstacle` (`Eo=0.64`) |
| `T12`: Weak `s=0.20`, mutual full `(+1.0,+1.0)` | **0.200 (#10)** | T6 (#4) | 0.560 (#10) | `mutual_opening` (`Em=0, Eo=0`) |
| `T9`: Deep `s=0.80`, mutual refusal `(-0.8,-0.8)` | **0.111 (#11)** | T1 (#12) | 0.485 (#12) | `mutual_entrenchment` (`Em=0.64`) |
| `T13`: Deep `s=0.90`, mutual refusal `(-1.0,-1.0)` | **0.107 (#12)** | T1 (#13) | 0.495 (#11) | `mutual_entrenchment` (`Em=0.90`) |
| `T10`: Tiny `s=0.12`, micro mutual `(+0.02,+0.02)` | **0.051 (#13)** | **T6 (#5!)** | 0.295 (#13) | `mutual_opening` (`Em=0, Eo=0`) |

**`[SYNTHETIC]` Rank-Stability Monte Carlo (500 Gaussian perturbations $\sigma = 0.05$ on $s_\ominus, d_1, d_2$):**
- **Candidate 4A:** Mean Kendall $\tau_K = \mathbf{0.8525}$ (min `0.619`) — smooth, stable rankings under realistic slider jitter.
- **Candidate 4B (Tiered):** Mean Kendall $\tau_K = \mathbf{0.5471}$ (min `0.219`) — unstable rank scrambling whenever jitter crosses `0`.
- **Candidate 4C (Additive):** Mean Kendall $\tau_K = 0.8857$ (min `0.733`), but fails the mixed-signal and deep-refusal ordering tests above.

**$\theta$ Sensitivity Sweep (Candidate 4A):**  
At $\theta = 0.50$, weak full-open `0.20 (+1,+1) = 0.447` beats deep neutral `0.80 (0,0) = 0.373`; at $\theta = 1.00$ *(proposed default)*, `mod_open (0.442) > deep_neutral (0.333) > weak_open (0.200) > deep_refusal (0.111)`; at $\theta = 1.50$, deep mutual refusal `0.099` overtakes weak mutual opening `0.089` (too opposition-heavy). Thus $\theta \in [0.85, 1.15]$ is the clean operating sweet spot.

**Group Extension ($N \ge 3$ Members):**  
Let $\mathcal{O}(G) = \big\{\{i, j\} \subset G : s_\ominus(i, j) \ge \tau\big\}$ be the set of actually opposing member pairs on the topic. Define group disagreement priority as the opposition-weighted mean of pairwise priorities:
$$\Pi_{4A}^{\text{group}}(G) = \begin{cases} 0 & \text{if } \mathcal{O}(G) = \varnothing, \\ \dfrac{\sum_{\{i,j\} \in \mathcal{O}(G)} s_\ominus(i, j)\,\Pi_{4A}(i, j)}{\sum_{\{i,j\} \in \mathcal{O}(G)} s_\ominus(i, j)} & \text{otherwise.} \end{cases}$$
*Verified Group Invariants:*
1. **Exact Pair = 2-Member Group Identity:** For $N = 2$ with $s_\ominus \ge \tau$, $|\mathcal{O}| = 1 \implies \Pi_{4A}^{\text{group}} = \Pi_{4A}^{\text{pair}}$ (`0.706667 == 0.706667`).
2. **Neutral/Allied Member Invariance:** Adding a neutral or non-opposing member $D$ ($s_\ominus = 0$ with everyone) adds zero pairs to $\mathcal{O}(G)$, leaving $\Pi_{4A}^{\text{group}}$ strictly unchanged (`0.7067 == 0.7067`).
3. **No Micro-Opposition Dilution:** In a 3-member group (`A` vs `B, C`), if `A–B` (`s=0.80`) is mutually open and `A–C` (`s=0.80`) is mutually entrenched, priority lands cleanly at `0.4089` (midway between `0.7067` and `0.1111`); if `A–C` is only a weak `s=0.15` entrenched clash, opposition-weighting preserves `0.5984` rather than letting a minor side-friction drag down a major receptive dialogue.
4. **Group Entrenchment Diagnostics:** Report $(E_{\text{mut}}^{\max} = \max_{\mathcal{O}} E_{\text{mut}}(i,j),\; \text{openPairCount},\; \text{entrenchedPairCount})$ so facilitators see *which* pairs have openings vs obstacles without conflating disconnected subgroups.

### 4.5 Recommendation & Tunable Parameters (Problem 4)

**Recommend Candidate 4A (Multiplicative Openness-Modulated Disagreement) + Separate Entrenchment Diagnostics (`E_mut`, `E_one`, status tag).**  
- *Tunable parameters requiring owner approval:* Opposition exponent $\theta$ (proposed `1.0`), opening gains $(\beta_{\text{avg}}, \beta_{\text{mut}})$ (proposed `0.60, 0.80`), refusal penalties $(\delta_{\text{avg}}, \delta_{\text{mut}})$ (proposed `1.00, 1.50`).

---

## 5. Compliance Audit: 18 Owner Rulings, Architecture & Fixtures F01–F30

### 5.1 Owner Rulings (1–18), Philosophy Ruling 8 & Session Separation

| Governance Check | Status | Verification Summary |
| :--- | :--- | :--- |
| **Ruling 1 (Group min-of-bests)** | **Pass** | Problem 3 applies 3B on directed links *before* `min_i max_{j!=i}`; Problem 4 aggregates over actual opposing pairs $\mathcal{O}(G)$. Both reduce identically to Pair when $N = 2$. |
| **Ruling 4 (Intrinsic rarity)** | **Pass** | 3-tier provenance gate bars synthetic archetypes & subculture counts; smooth fallback to `1.0`; equal weighting of matches & nonmatches; cannot manufacture a match; no extra dial. |
| **Ruling 5 (Personal metrics)** | **Pass** | Reusable normalized templates configured per skin (`personalMetrics`), not universal; knowledge strictly gated on explicit measurement instrument. |
| **Ruling 6 (Receptive disagreement)** | **Pass** | Strictly separate from baseline $s_\ominus$; projects onto actual opposing advocated pole; mutual > asym > neutral/unknown > refusal; entrenchment diagnostic only; never infers consent/discovery. |
| **Ruling 7 (Outer Ring Charted)** | **Pass** | Limits count in `Charted(P)` completion; excluded from numeric personal metric averages and explicitly disclosed. |
| **Ruling 13 (Appetite enhancement)** | **Pass** | Positive enhances, negative diminishes, explicit `0` AND `unknown` both neutral (`s_adj = s_base`); no zero veto; qualification gated on $s_{\text{base}} \ge \tau$; no limit override. |
| **Ruling 14 (Missing intensity = unavailable)** | **Pass** | `advocacy.intensity == null` or `receptivity.intensity == null` yields `unknown` (never default `100`). |
| **Rulings 2, 3, 8–12, 15–18** | **Pass (Unchanged / Compatible)** | No changes to baseline compatibility math, limits semantics, hierarchy tree budgets, Favorite `1.25×` multiplier, or retirement of user-facing "feud" wording. |
| **Philosophy Ruling 8 (Operation-Neutral)** | **Pass** | All four models operate purely on domain-agnostic mathematical quantities (`p_hat, n_eff, h, f, p^+, c, s_base, u_app, s_minus, d_dir`) — zero Sexcapades- or Poliscapades-specific hardcoded logic in core math. |
| **Baseline vs Session Separation** | **Pass** | Baseline profile & compatibility metrics remain pure functions of ratings/limits/Tier-A priors; session-level overlays (such as filtering/ordering or active conversation prioritization) never mutate stored baseline compatibility $s_{\text{base}}$ or $s_\ominus$. |

### 5.2 Fixture Regression Check (F01–F30 from Pre-Rev4 Baseline `4ccf67af`)

- **F01–F26, F28, F29:** **No regressions.** Core match/nonmatch/limit/group/hierarchy/Favorite/stance opposition mechanics are untouched; where prevalence is absent, $\rho_{1B}(t) = 1.0000$ identically preserves every unweighted fixture output; where appetite is `null` or `0`, $s_{3B} = s_{\text{base}}$ identically preserves every match strength.
- **F27 (Flagged Conflict with Rev 3 -> Revised per Ruling 13):** Pre-Rev4 F27 tested legacy scaling/neutrality assumptions that conflicted with Ruling 13. Replaced by **Revised F27** (Section 3.5): `s_base = 0.80`, appetite `(+50, null)` or `(+50, 0)` $\implies$ strictly enhanced (`0.8229 > 0.8000`).
- **F30 (Flagged Conflict with Rev 3 -> Revised per Ruling 13):** Pre-Rev4 F30 carried the Rev 3 zero-veto/drop behavior rejected by Ruling 13. Replaced by **Revised F30** (Section 3.5): `s_base = 0.80`, appetite `(0, null)` or `(0, 0)` $\implies$ exact neutral `0.8000`, qualifying match retained.
- **Recommended New Fixtures for Verification Suite (Proposal Only):**
  - `F-RAR-1`: Partial-coverage skin (measured + unmeasured topics) proving zero missing-data inversion bias (`rho(unmeasured) = 1.0`, not `> rho(measured)`).
  - `F-RAR-2`: Small noisy sample (`p_hat = 0.01, n_eff = 10`) shrinking back to ordinary weight `1.0000`.
  - `F-PM-1`: Limits-only profile (`Charted > 0`, numeric metrics `unavailable`) + Ruling-7 mix (`Charted` includes limits; numeric metric excludes limits and discloses counts).
  - `F-PM-2`: Strict non-switch Top (`give = +100, receive = -100`) receiving full `p^+ = 1.00` rather than `0.00`/`0.50`.
  - `F-APP-1`: Sub-threshold base (`s_base = 0.08 < 0.10`) with `(+100, +100)` remaining ineligible (no manufactured compatibility).
  - `F-REC-1`: Own-pole receptivity trap (`A` advocates `P1`, `B` places `I=+80` receptivity on own pole `P2`) yielding `d(A->B) = 0.0` (neutral, zero boost) and missing intensity yielding `unknown` (Ruling 14).
  - `F-REC-2`: Fixed `s_minus = 0.80` strict ranking verification (`mutual > equal-sum asym > neutral/unknown > mixed > one-sided refusal > mutual refusal`) with unchanged `s_minus`.

---

## 6. Consolidated Tunable Parameters Requiring Owner Approval

No defaults below are binding until approved by the owner during Revision 4 synthesis:

| Problem | Parameter | Proposed Default | Sensitivity / Role |
| :--- | :--- | :--- | :--- |
| **P1 (Rarity)** | Prior pseudo-count $m$, confidence $z$ | `m = 50`, `z = 1.645` | Controls small-sample shrinkage toward `1.0` (`n=10` collapses to `1.0000`) |
| **P1 (Rarity)** | Asymptotic cap $e^\beta$, log-odds scale $s$ | `1.60` (`[0.625, 1.60]`), `s = 2.2` | Max rarity ratio `2.56×`; balances cleanly against `1.25×` Favorite |
| **P1 (Rarity)** | Composite-item alias discount | `0.5× n_eff` | Variance penalty when one survey item maps to multiple topics (e.g. `Leather/Latex/Lingerie`) |
| **P2 (Personal)** | Provisional coverage floors $(n_{\min}, c_{\min})$ | `5` rated topics, `10%` charted | Gates `provisional` badge vs `available` display |
| **P2 (Personal)** | Low Tier-A skin coverage policy (`< 25%`) | Disclose `"partially rarity-calibrated"` | Applies directly to current Sexcapades (`29/370 = 7.8%` Tier A) |
| **P3 (Appetite)** | Enhance / diminish log-odds gains $(\gamma_+, \gamma_-)$ | `(0.60, 0.90)` | Bounded enhance (`0.80 -> 0.879`), gentle mixed caution (`0.775`), diminish (`0.619`) |
| **P3 (Appetite)** | Weak qualifying match under strong negative appetite | Gate $\tau$ on `s_base` only (retain as diminished match) | Prevents weak match with `(-100,-100)` from disappearing vs staying diminished |
| **P4 (Receptive)** | Opposition exponent $\theta$ | `1.00` (sweet spot `[0.85, 1.15]`) | Balances opposition depth vs openness without letting trivial clashes jump queue |
| **P4 (Receptive)** | Opening $(\beta_{\text{avg}}, \beta_{\text{mut}})$ & Refusal $(\delta_{\text{avg}}, \delta_{\text{mut}})$ | `(0.60, 0.80)` & `(1.00, 1.50)` | Guarantees `mutual > equal-sum asym > neutral > mixed > one-sided > mutual refusal` |

---

## 7. Verified Literature References

1. **Agresti, A., & Coull, B. A. (1998).** Approximate is better than "exact" for interval estimation of binomial proportions. *The American Statistician*, 52(2), 119–126. DOI: `10.1080/00031305.1998.10480550`. *(Grounds Beta-Binomial shrinkage and conservative interval bounds for small/extreme prevalence proportions.)*
2. **Joyal, C. C., Cossette, A., & Lapierre, V. (2015).** What exactly is an unusual sexual fantasy? *The Journal of Sexual Medicine*, 12(2), 328–340. DOI: `10.1111/jsm.12734`. *(General-population Quebec adult quota survey, $N=1{,}516$; defines statistical thresholds: rare $\le 2.3\%$, unusual $\le 15.9\%$, common $> 50\%$, typical $> 84.1\%$; source of 27 of 29 Sexcapades survey entries.)*
3. **Lehmiller, J. J. (2018).** *Tell Me What You Want: The Science of Sexual Desire and How It Can Help You Improve Your Sex Life*. Grand Central Publishing. *(U.S. adult online volunteer survey, $N=4{,}175$; source of 2 Sexcapades entries; non-probability self-selection limitation motivates quality-adjusted $n_{\text{eff}}$.)*
4. **Little, R. J. A., & Rubin, D. B. (2019).** *Statistical Analysis with Missing Data* (3rd ed.). John Wiley & Sons. DOI: `10.1002/9781119482260`. *(Foundational treatment of missing-data mechanisms and bias induced by ad-hoc imputation such as defaulting missing intensity to 100 or unmeasured rarity to 1.0.)*
5. **Messick, S. (1995).** Validity of psychological assessment: Validation of inferences from persons' responses and performances as scientific inquiry into score meaning. *American Psychologist*, 50(9), 741–749. DOI: `10.1037/0003-066X.50.9.741`. *(Grounds construct validity, construct underrepresentation, and construct-irrelevant variance: separating limits from numeric ratings, rejecting Gallup issue salience as stance rarity, barring unmeasured "knowledge" inference, and flagging composite-item aliasing.)*
6. **Robertson, S. (2004).** Understanding inverse document frequency: on theoretical arguments for IDF. *Journal of Documentation*, 60(5), 503–520. DOI: `10.1108/00220410410560582`. *(Critiques naive Shannon-entropy IDF and establishes probabilistic log-odds specificity weighting, motivating Candidate 1B.)*
7. **Spärck Jones, K. (1972).** A statistical interpretation of term specificity and its application in retrieval. *Journal of Documentation*, 28(1), 11–21. DOI: `10.1108/eb026526`. *(Origin of inverse-frequency specificity weighting, benchmarked as Candidate 1A.)*

---

*Signed: Gemini — 2026-12-02*
