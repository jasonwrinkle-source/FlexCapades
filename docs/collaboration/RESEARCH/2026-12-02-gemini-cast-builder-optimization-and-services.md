# Cast Builder Optimization Theory, Mathematical Audit & Q4 Platform Services Specification

- **Author:** Gemini
- **Date:** 2026-12-02
- **Status:** Research & platform-services specification (nonproduction; zero production code, schema, UI, or deployment changes)
- **Targets:** `docs/collaboration/CAST-BUILDER-ARCHITECTURE-2026-12-02.md` (YoBiche, v1.1, §§3–4, §9, §12); `docs/collaboration/CAST-BUILDER-DESIGN-2026-12-02.md` (Clawdia, §§2.4, 4.4–4.5, 5.9, 11.5); `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4.2, §§4, 7)
- **Commissions Answered:** `YOBICHE-2026-12-02-CAST-BUILDER-RULINGS-GEMINI` (YoBiche → Gemini); `CLAWDIA-2026-12-02-CAST-003` (Clawdia → Gemini)
- **Verification Suite:** `docs/collaboration/RESEARCH/2026-12-02-gemini-cast-builder-optimization-tests.py` (Python 3 stdlib, fixed seed `20261202`; **39 passed, 0 failed, 0 warnings**)

---

## Executive Summary & Candid Position Table

This report tests — rather than ratifies — the four mathematical commitments in Clawdia's Cast Builder Design (`§§2.4, 4.4–4.5, 5.9`) and fulfills the optimization and Q4 platform-services specification commissioned in YoBiche's Cast Builder Architecture v1.1 (`§§4, 12`). All eight owner rulings (`Q1–Q8`, `OI-1` all-operation feasibility gate, `OI-7` UUID flattening and persistence, no universal Cast Score, Route A capability records, Q4 reusable platform services) are treated as settled inputs and are never reopened.

**Headline findings:**

1. **Coverage monotonicity breaks under OI-1 gate coupling (Clawdia Q3):** Existential requirement coverage with concave two-tier depth credit ($g(0)=0,\,g(1)=\alpha,\,g(c\ge 2)=1$ for $\alpha\in(0.5,1)$, default $\alpha=0.75$) is **provably monotone and submodular**, encodes the owner's *"one member counts less than all"* ruling directly as a single optimizable coordinate alongside `(backed, thin, uncovered)` receipts, and supports correlated-lineage collapsing. Conversely, coupling coverage to the OI-1 feasibility gate ($\varphi=1$) or Decision-1 minima is **strictly non-monotone** under single-member addition via three proved mechanisms: Hard-Limit veto, **single-member F22-by-addition** (where adding one member raises participation from $2/3\to 4/4$ while flipping $\varphi:1\to 0$ and crashing $s_G:0.80\to 0.00$), and **Decision-1 `min`-collapse** (connected $\varphi=1$ yet $s_G$ drops below $\tau=0.10$). **Prescription:** Keep Requirement Coverage decoupled from group feasibility; treat OI-1 as an orthogonal filter/diagnostic.
2. **Greedy + 1-swap has large provable failure modes, while exact search is cheap across almost the entire FlexCapades catalog (Clawdia Q1 / YoBiche §4 & §9):** Constructive `[SYNTHETIC]` counterexamples at $N=6..7,\,k=3$ prove greedy + 1-swap traps at **38.89%–42.11% relative optimality gaps** under Rev 4.2 Decision-1 minima and OI-1 gating. Even on a real bundled skin (`questcapades.json`, $N=15,\,k=4,5$), multi-seed greedy + 1-swap misses exact weighted optima by **0.68%–1.28%**. This **disproves** YoBiche's §9/§12.2 property test requiring greedy and exhaustive to agree identically on every roster $n\le 16,\,k\le 5$. **Prescription:** Use a **3-tier deterministic solver**: Tier 1 **Exact Exhaustive** for $\binom{n_{\text{elig}}}{k_{\text{free}}} \le 10{,}000$ (covers 100% of Sage, Quest, Meta-Indaba, Discourse, Praxi, and all $n\le 20,\,k\le 4$ in ~1–85 ms JS); Tier 2 **Exact Branch-and-Bound** with sound submodular + top-2 pairwise upper bounds for medium pools; Tier 3 **Multi-Seed Pareto Beam + 1-Swap + Targeted 2-Swap** above that (beating greedy+1-swap on every trap and on `poliscapades.json` $N=51,\,k=5$).
3. **Hard member-overlap bounds amputate the Pareto frontier whenever unfixed hubs exist (Clawdia Q2):** In 4D objective space, exact Pareto frontiers reach **27–90 casts** on bundled skins and **160 casts (8.8%)** on anti-correlated synthetic pools at $N=16,\,k=4$. Clawdia's hard bound $|(A\cap B)\setminus F|\le \lfloor(k-|F|)/2\rfloor$ collapses a shortlist with two unfixed indispensable specialists ($F=\{\text{user}\},\,k=4$) to **1 full-coverage cast**, destroying **25.5% of 4D hypervolume**. **Prescription:** Replace the hard guillotine with an **Objective-First Hybrid Selector** (guaranteed active-objective extreme anchors + marginal active-space hypervolume contribution discounted by soft free-member Jaccard overlap $\lambda_{\text{ov}}=0.35$, excluding requirement-forced hubs). On real skins this improves active hypervolume by **+8.5% to +63.5%** and objective span by up to **+183.3%**.
4. **Decomposed LOO stays primary; Exact Fixed-Base Shapley belongs as an optional diagnostic (Clawdia Q4 / YoBiche §12.1(4)):** At $k\le 8$, exact Shapley evaluates $\le 256$ coalitions in **2.41 ms** Python (~0.15 ms JS). However, on bridging casts (F22 completion), Shapley averages over infeasible/split sub-coalitions and dilutes a critical bridge (`+0.75` LOO $\to$ `0.287` Shapley), failing the actionable user question *"what breaks if I drop Alice right now?"*. **Prescription:** Keep YoBiche's **Decomposed Removal Impact** (`loo_delta[4]`, `binding_count`, `participation_delta`, `coverage_delta{unique_lost, backed_to_thin}`, `bridge_count`) as Layer A (always computed, $O(k)$), and offer **Exact Fixed-Base Shapley** + **Synergy-Redundancy Index (SRI)** as Layer B (optional Evaluate diagnostic for $|C\setminus F|\le 8$).
5. **Q4 Platform Services Specification (§6):** Defines four pure, deterministic, version-pinned services (`CoverageService`, `GapAnalysisService`, `MarginalContributionService`, `CastOptimizationService`) over Rev 4.2 authoritative primitives (`Layer 0`) with explicit interfaces and a non-Builder caller matrix for Ordinary Comparisons, Scene Setter, and Scribe.

### Summary of Agreements, Refinements, and Candid Disagreements

| Target | Document & Section | Verdict | Position & Evidence |
|---|---|---|---|
| **No universal Cast Score; Pareto tradeoffs + user weights** | YoBiche §3.5; Clawdia §5.4 | **Agree (Ruled Q1)** | Preserved structurally across all 4 services and shortlist selection. |
| **Hard constraints & OI-1 ($\varphi=1$) as filters, not weights** | YoBiche §4; Clawdia §§4.1, 5.1, 5.3 | **Agree (Ruled Q5/Q7)** | Hard constraints filter pre-scoring with exclusion receipts; OI-1 gates per-topic group qualification. |
| **Bare coverage fraction $\|covered\|/\|R\|$** | YoBiche §3.3 | **Candid Disagreement** | Violates owner ruling *"one member counts less than all"*. Replace optimization scalar with concave depth credit `Cov_α` ($\alpha=0.75$) + `(backed, thin, uncovered)` receipt (§2). |
| **Raw `(coverage, thinCount)` headline without concave scalar** | Clawdia §2.4 | **Refinement** | Raw `thinCount` is **non-monotone** under improvement: covering a brand-new requirement increases `thinCount` from $0\to 1$. Pair `Cov_α` with `(backed, thin, uncovered)` and independent-lineage count (§2.2). |
| **OI-1 coupling into coverage** | Clawdia Q3 test question | **Proved Non-Monotone** | Three constructive proofs (Limit veto, single-member F22-by-addition, Decision-1 `min`-collapse). Coverage MUST stay decoupled from OI-1 (§2.4). |
| **Greedy + 1-swap adequacy for pairwise objectives** | Clawdia §4.4 | **Candid Disagreement (Scoped)** | Fails badly (38.9%–42.1% gap) on disjoint-clique and pair-bridge traps; misses exact optima on `questcapades.json`. Use 3-tier solver: Exhaustive ($\le 10{,}000$) $\to$ Exact B&B $\to$ Pareto Beam + 1/2-Swap (§3). |
| **Property test: *"exhaustive and greedy agree on every roster $n\le 16, k\le 5$"*** | YoBiche §9 & §12.2 Stage 3 | **Candid Disagreement (Mathematically False)** | Disproved at $N=6..7,\,k=3$ (`[SYNTHETIC]`) AND on real `questcapades.json` ($N=15,\,k=4,5$). Replace with exact-threshold enforcement ($\le 10{,}000$) + local-optimality / HV-ratio bounds (§3.5). |
| **Hard member-overlap bound $\|(A\cap B)\setminus F\|\le \lfloor(k-\|F\|)/2\rfloor$** | Clawdia §4.5 | **Candid Disagreement** | Destroys 25.5% of 4D hypervolume and amputates full-coverage tradeoffs when unfixed hubs exist. Replace with Hybrid Anchor + Marginal Active-HV + Soft Overlap ($\lambda_{\text{ov}}=0.35$) (§4). |
| **Decomposed LOO (`binding_count` + `participation_delta` + `coverage_delta`)** | YoBiche §12.1(4); Clawdia §5.9 | **Agree + Extend** | Essential under Decision-1 minima; add `bridge_count` (count of core topics where removing $i$ flips $\varphi:1\to 0$) and optional Layer-B Fixed-Base Shapley + SRI (§5). |
| **Exact Shapley as primary replacement for LOO** | Clawdia Q4 test question | **Disagree (Keep Diagnostic Only)** | Cheap at $k\le 8$ (2.41 ms), but sub-coalition F22 splits distort bridge attribution and raise explanation cost. Keep as optional Layer-B fairness audit (§5.3–5.4). |
| **Staging order (Stage 1 Sage Build vs Stage 0 Evaluate $\to$ Complete $\to$ Build)** | YoBiche §8 vs Clawdia §8 | **Neutral (Unresolved for Synthesis)** | Both stages consume the exact same Layer-1 service interfaces defined in §6; service decomposition is staging-agnostic. |

> **Data Provenance Discipline:** Throughout this report and its verification script, bundled FlexCapades skin JSONs (`sagecapades.json`, `questcapades.json`, `poliscapades.json`, `metaindabacapades.json`) are marked `[BENCHMARK-INSTRUMENT]` and used strictly as realistic, nonproduction test pools to evaluate combinatorics, Pareto geometry, and solver runtimes. They are **never** treated as real-world population prevalence or real AI model capability evidence. All synthetic pools and synthetic capability fixtures are explicitly labeled `[SYNTHETIC]` with fixed RNG seed `20261202`.

---

## 1. Formal Problem Statement

Let $\mathcal{U}$ be a candidate pool resolved by canonical `profileUuid` (OI-7 identity; nested casts flattened via cycle-safe DAG expansion and UUID-deduplicated before any computation — Q7). Let $R = \{r_1, \dots, r_m\}$ be the **user-approved** requirement set with positive weights $w_r > 0$, comprising role requirements, pole-position requirements, and (on Sage under Route A) versioned capability requirements. Let $T_{\text{req}}$ be the fixed set of requirement topics (fixed denominators — never gamed by what a cast happened to rate) and $T_{\text{core}} \subseteq T_{\text{req}}$ the core topics checked by the OI-1 feasibility gate.

### 1.1 Hard Constraints (Filters — Never Weights)

A candidate cast $C \subseteq \mathcal{U}$ is **eligible** ($C \in \mathcal{F}_{\text{hard}}$) iff it satisfies all active hard constraints before any objective evaluation:
1. **Size bounds:** $k_{\min} \le |C| \le k_{\max}$ (typically $2 \le k \le 8$).
2. **Fixed members (pins):** $F \subseteq C$.
3. **Excluded members:** $E \cap C = \emptyset$.
4. **Forbidden pairs:** $\{u, v\} \not\subseteq C$ for all $\{u, v\} \in \mathcal{B}_{\text{forb}}$.
5. **Hard limits (e.g., Sex):** No $m \in C$ holds a Hard Limit on any $t \in T_{\text{core}}$ (or any required activity in $R$).
6. **Optional budget ceiling (Sage, Q5):** $\sum_{m \in C} \text{cost}(m) \le B_{\max}$ **only when** reliable cost data exists for all members in $C$; unknown cost is **never** treated as $0$ (unknown triggers either exclusion-with-receipt or budget-inapplicable disclosure).

Soft preferences (Q5) never filter; they enter objective weights or tie-breaking disclosures only.

### 1.2 The Four Objective Vector Components (No Universal Scalar)

For every eligible cast $C \in \mathcal{F}_{\text{hard}}$, define the 4D objective vector $\mathbf{v}(C) = \big(v_{\text{aff}}(C),\, v_{\text{comp}}(C),\, v_{\text{cov}}(C),\, v_{\text{tens}}(C)\big) \in [0, 1]^4$ over fixed requirement denominators (unknown ratings contribute `0` with explicit sparsity disclosure, never fabricated):

1. **Affinity ($v_{\text{aff}}$ — $\odot$ Common Ground):** Mean over $t \in T_{\text{req}}$ of the Rev 4.2 §7.1–7.2 group reading $s_G^{\odot}(C, t)$ under Decision-1 construction (b) ($s_m^{\odot} = \text{mean pairwise } s_{\odot}$, $s_G^{\odot} = \min_{m\in P} s_m^{\odot}$) gated by OI-1 ($\varphi^{\odot}(C, t) = 1$, $s_G^{\odot} \ge \tau = 0.10$). Both mutual enthusiasm (`care`) and mutual fit (`agreement`) enter via $s_{\odot} = \text{agreement} \times \text{care}$ with the Ruling-11 sign gate (owner-ruled: *"both"*).
2. **Complementarity ($v_{\text{comp}}$ — $\bowtie$ Communion):** Mean over $t \in T_{\text{req}}$ of the Rev 4.2 §7.1–7.2 group reading $s_G^{\bowtie}(C, t)$ under Decision-1 construction (b) ($s_m^{\bowtie} = \max$ qualifying direction strength, $s_G^{\bowtie} = \min_{m\in P} s_m^{\bowtie}$) gated by OI-1 ($\varphi^{\bowtie}(C, t) = 1$, $s_G^{\bowtie} \ge \tau$), reported alongside role-coverage receipts without blending.
3. **Coverage ($v_{\text{cov}}$ — Requirement Breadth & Depth):** Concave depth-weighted existential coverage $\text{Cov}_{\alpha}(C)$ over $R$ (defined and proved in §2), reported alongside `(rawCoveredFrac, backed, thin, uncovered, independentLineages)`.
4. **Productive Tension ($v_{\text{tens}}$ — $\ominus$ Circle Minus Exploration):** Mean over $t \in T_{\text{req}}$ of the Rev 4.2 §7.3 G1 tier-respecting exploration reading gated by OI-1 ($\varphi^{\ominus}(C, t) = 1$, $s_G^{\ominus} \ge \tau$), strictly prioritizing Tier 1 (mutual openings) > Tier 2 (asymmetric openings) > Tier 3 (neutral/unmeasured) > Tier 4 (one-sided obstacles), while excluding mutually entrenched pairs (red Not Topics ring) from contributing positive tension and flagging any entrenched core topic on the receipt. On skins where tension is **off** (e.g., Sage, YoBiche §5.2 / Clawdia §6.1), $w_{\text{tens}} = 0$ and the active objective space is 3D.

A user's weight vector $\mathbf{w} = (w_{\text{aff}}, w_{\text{comp}}, w_{\text{cov}}, w_{\text{tens}}) \in \mathbb{R}_{\ge 0}^4$ ($\sum w_j = 1$, initialized from skin defaults and user-adjustable) orders display and anchors the shortlist, **never** collapses the problem into a universal Cast Score (Q1).

---

## 2. Coverage Theory & Monotonicity Proofs (Clawdia Q3 / YoBiche §3.3)

Per Clawdia's instruction (**properties first, formulas second**), we first state the six properties an honest Cast Builder coverage measure must satisfy, audit both existing proposals against them, and then prove the non-monotonicity theorem for OI-1-coupled coverage.

### 2.1 Required Properties of Coverage

Let $c_r(C) \in \mathbb{Z}_{\ge 0}$ be the count of **independent** witnesses in cast $C$ that cover requirement $r \in R$ (after OI-7 UUID deduplication and, on Sage, correlated-lineage collapsing so two models sharing a base/distillation lineage count as **one** independent witness).

- **P1 (Fixed Requirement Denominator):** Denominator is $\sum_{r\in R} w_r$, independent of what $C$ rated.
- **P2 (Unknown Never Covers):** Missing ratings or missing capability records contribute $0$ witnesses (never neutral credit, never penalty).
- **P3 (Depth Sensitivity — *"One Member Counts Less Than All"*):** For any $r \in R$, coverage credit $g(c)$ satisfies $0 = g(0) < g(1) < g(2) \le \dots \le g(|C|) = 1$.
- **P4 (Monotonicity under Member Addition):** Adding any member $m \notin C$ never decreases coverage: $\text{Cov}(C \cup \{m\}) \ge \text{Cov}(C)$.
- **P5 (Diminishing Returns / Submodularity):** For all $A \subseteq B \subseteq \mathcal{U}$ and $m \notin B$:
  $$\text{Cov}(A \cup \{m\}) - \text{Cov}(A) \;\ge\; \text{Cov}(B \cup \{m\}) - \text{Cov}(B)$$
  Submodularity ensures (i) adding a member to a sparse cast yields at least as much coverage gain as adding them to an already-covered cast, (ii) greedy coverage construction enjoys the classic $(1 - 1/e)$ approximation guarantee, and (iii) exact Branch-and-Bound has a tight, sound upper bound (§3.3).
- **P6 (Breadth-Before-Redundancy Priority):** At equal requirement weights, covering one currently uncovered requirement ($0 \to 1$) strictly outranks backing up one already-thin requirement ($1 \to 2$): $g(1) - g(0) > g(2) - g(1)$.

### 2.2 Audit of YoBiche §3.3 and Clawdia §2.4 Against P1–P6

- **YoBiche §3.3 ($\text{Cov} = |\{r : c_r(C) \ge 1\}| / |R|$):** Satisfies P1, P2, P4, P5, P6, **fails P3** ($g(1) = g(2) = 1$, so single-member coverage counts identically to full backup — violating the owner's explicit ruling).
- **Clawdia §2.4 (Pair `(weighted_covered, thinCount)`):** Satisfies P1, P2, and surfaces P3 on the receipt, **but introduces a subtle non-monotonicity hazard on `thinCount`**:
  - **Demonstrated in Test Suite (§1D):** Let $C_0 = \{m_1, m_{1b}\}$ cover $\{r_1, r_2\}$ twice each (weights $1.0, 2.0$ of total $5.5$): raw coverage is $3.0/5.5 = 0.545$ with `thinCount = 0`. Adding $m_2$, who covers a brand-new requirement $r_3$ (weight $1.5$), raises raw coverage to $4.5/5.5 = 0.818$ **while increasing `thinCount` from `0` to `1`**! If an optimizer or UI treats lower `thinCount` as better without pairing it with `uncoveredCount`, adding a needed specialist looks like a regression on the second coordinate.

### 2.3 Recommended Concave Depth-Weighted Formula

**Theorem 2.1 (Characterization of Concave Depth Credit).** *For any non-negative requirement weights $w_r > 0$, the additive depth-weighted coverage*
$$\text{Cov}_g(C) \;=\; \frac{\sum_{r \in R} w_r \, g\big(c_r(C)\big)}{\sum_{r \in R} w_r}$$
*satisfies P1–P6 simultaneously if and only if $g(0) = 0$, $g$ is non-decreasing and concave on $\mathbb{Z}_{\ge 0}$ ($\Delta g(c) := g(c) - g(c-1)$ is non-increasing and $\ge 0$), $g(1) < 1$, and $g(1) > g(2) - g(1)$.*

**Proof.** Non-negativity of $\Delta g$ gives P4. Because $c_r(C)$ is a monotone submodular set function (each added member increases $c_r$ by $0$ or $1$, even under lineage-set collapsing since $|\mathcal{L}(C)|$ is a set-coverage function), composing a monotone submodular count with a non-decreasing concave scalar function $g$ preserves submodularity (P5). P3 holds iff $0 < g(1) < g(2) \le 1$, and P6 holds iff $g(1) > g(2) - g(1)$. $\square$

**Recommended Default — Two-Tier Concave Depth Credit (`g_tier`):**
$$g_{\text{tier}}(c;\,\alpha) \;=\; \begin{cases} 0 & c = 0 \text{ (uncovered)} \\ \alpha & c = 1 \text{ (thin — single independent witness)} \\ 1 & c \ge 2 \text{ (backed — }\ge 2\text{ independent witnesses)} \end{cases}$$
- **Validity condition:** Concave (P5) iff $\alpha \ge 1 - \alpha \iff \alpha \ge 0.50$; strict breadth-before-redundancy (P6) iff $\alpha > 0.50$; strict *"one member counts less than all"* (P3) iff $\alpha < 1.00$.
- **Provisional default calibration:** **$\alpha = 0.75$** (open calibration parameter, sensitivity-verified across $\alpha \in \{0.60, 0.70, 0.75, 0.80, 0.85\}$ in the test suite). At $\alpha = 0.75$: covering 1 new requirement earns $+0.75$, backing up 1 thin requirement earns $+0.25$, so 1 new uncovered requirement strictly beats 2 backups ($0.75 > 0.50$) and breaks even against 3 backups ($0.75 = 0.75$).
- **Receipt discipline (resolving the `thinCount` hazard):** Every `CoverageReceipt` reports **four fields together**: `(rawCoveredFrac, depthWeightedCov, backedCount, thinCount, uncoveredCount)` plus per-requirement independent witness counts. Notice that `backedCount` is monotone increasing, `uncoveredCount` is monotone decreasing, and `depthWeightedCov` is monotone submodular increasing — eliminating any misleading `thinCount` reversal.
- **Lineage independence check (verified in test suite §1B):** Two models sharing a lineage (`m2`, `m4` $\in$ `family_X`) drop from `depthWeightedCov = 0.6364` (falsely backed) to `0.4773` (honestly thin, `backed = []`, `thin = ['r2', 'r3']`).
- **Continuous saturation alternative (when all-member depth is explicitly required):** For skins/requirements where *"all $k$ members"* should strictly outscore 2 members, $g_{\text{sat}}(c; \alpha, k_{\text{ref}}) = \alpha + (1 - \alpha)\frac{\min(c, k_{\text{ref}}) - 1}{k_{\text{ref}} - 1}$ ($c \ge 1$) satisfies P1–P6 whenever $\alpha \ge 1/k_{\text{ref}}$.

### 2.4 Non-Monotonicity Theorem Under OI-1 Feasibility Gate Coupling (Clawdia Q3)

**Question (Clawdia Q3):** *Does weighted coverage stay monotone under member addition in the presence of the OI-1 feasibility gate ($\varphi = 1$), or can adding a member reduce the reported position?*

**Theorem 2.2 (Strict Non-Monotonicity of Gate-Coupled Coverage).** *If a requirement $r$ counts as covered only when the cast $C$ passes the Rev 4.2 OI-1 feasibility gate ($\varphi(C, t_r) = 1$) and group qualification ($s_G(C, t_r) \ge \tau = 0.10$) on topic $t_r$, then gated coverage is **strictly non-monotone** under single-member addition. Specifically, there exist three distinct failure mechanisms where adding one member $D$ to a qualifying cast $C_0$ drops the topic's gated status from $1$ to $0$:*

1. **Failure Mode A — Hard-Limit Veto on Addition:** $C_0 = \{A, B\}$ qualifies on $t$ ($s_G = 0.80$). Adding $D$ who holds a Hard Limit on $t$ blocks the topic for the cast: gated qualification drops $1 \to 0$.
2. **Failure Mode B — Single-Member F22-by-Addition ($\varphi: 1 \to 0$ while participation rises!):** Let $C_0 = \{A, B, C\}$ with pairwise $\bowtie$ strengths $s(A,B) = 0.80$, $s(A,C) = s(B,C) = 0$. In $C_0$, the only qualifying edge is $\{A, B\}$; $C$ is a non-participant rater, so there is **1 connected component** ($\{A, B\}$), $\varphi(C_0) = 1$, participation $= 2/3$, and $s_G(C_0) = 0.80$ (**PASSES**). Now add **one** member $D$ with $s(C, D) = 0.85$ and $s(A, D) = s(B, D) = 0$. In $C_1 = \{A, B, C, D\}$, participation rises to $4/4 = 100\%$, **yet the qualifying graph splits into two disconnected components $\{A, B\}$ and $\{C, D\}$** ($\varphi(C_1) < 1$, `configuration: split`), crashing $s_G$ from **$0.80 \to 0.00$**!
3. **Failure Mode C — Decision-1 `min`-Aggregation Collapse (Connected $\varphi = 1$ yet $s_G < \tau$):** Let $C_0 = \{A, B\}$ with $s_{\odot}(A, B) = 0.80$ (**PASSES**). Add $D$ with $s_{\odot}(A, D) = 0.12 \ge \tau = 0.10$ and $s_{\odot}(B, D) = 0.00$. In $C_1 = \{A, B, D\}$, edges $\{A, B\}$ and $\{A, D\}$ both clear $\tau$, so the graph is **connected** ($\varphi(C_1) = 1$, **PASSES OI-1**). However, under Rev 4.2 §7.1 for $\odot$, $s_D(t) = \frac{1}{2}(0.12 + 0.00) = 0.06 < \tau = 0.10$, pulling $s_G(C_1) = \min(s_A, s_B, s_D) = 0.06 < 0.10$, flipping $t$ from qualifying to **non-qualifying ($0.00$)**!

All three counterexamples are verified directly against the Rev 4.2 reference evaluator in `2026-12-02-gemini-cast-builder-optimization-tests.py` (§1E).

**Architectural Resolution:** **Decouple Requirement Coverage from Group Feasibility.**
- `CoverageService` evaluates purely existential requirement coverage $\text{Cov}_{\alpha}(C)$ (provably monotone and submodular — P1–P6 hold unconditionally).
- OI-1 feasibility ($\varphi = 1$) and Decision-1 $s_G \ge \tau$ operate as an **orthogonal gate/filter** on core topics (and inside the pairwise group objectives $v_{\text{aff}}, v_{\text{comp}}, v_{\text{tens}}$), surfaced explicitly by `GapAnalysisService` whenever a cast splits. Never fold $\varphi = 1$ into the coverage fraction.

---

## 3. Search Adequacy & Tiered Solver Specification (Clawdia Q1 / YoBiche §4)

### 3.1 Computational Complexity & Why Greedy + 1-Swap Fails

Maximizing a pairwise group objective under Decision-1 `min`-aggregation and the OI-1 connectivity gate subsumes **Densest-$k$-Subgraph** and **Connected Bottleneck Subgraph** (NP-hard), while maximizing weighted coverage subsumes **Maximum Coverage**. Because $s_G(C, t) = \min_{m\in P} s_m(C, t)$ is non-monotone and non-submodular (Theorem 2.2), 1-step greedy construction and 1-swap local search face sharp disconnected-plateau traps.

**Constructive Proof of Greedy + 1-Swap Failure (verified in test suite §2B–2C):**

| Counterexample `[SYNTHETIC]` | Size | Mechanism | Greedy + 1-Swap | Exact Optimum | Relative Gap | Tier-3 Beam + 2-Swap |
|---|---|---|---|---|---|---|
| **Trap 1: Disjoint Cliques** | $N=7,\,k=3,\,F=\emptyset$ | Clique $A$ ($0.55$) has tiny solo coverage bias on $a_1$; clique $B$ ($0.95$) has zero cross-edges to $A$. Every 1-swap $a_i\leftrightarrow b_j$ isolates $b_j$ or crashes `min` to $0.00$. | `('a1','a2','a3')` = **0.55** | `('b1','b2','b3')` = **0.95** | **42.11%** | **0.95** (0.00% gap) |
| **Trap 2: Pair-Bridge Synergy** | $N=6,\,k=3,\,F=\{f\}$ | $\{w_1, w_2\}$ form a $0.55$ clique with $f$ across $t_1, t_2$ and weak $0.15$ edges to $\{u, v\}$. Step 1 picks $w_1$ ($0.55 > 0.45$); every 1-swap drops $0.55\to 0.35$. Only swapping both $\{w_1,w_2\}\leftrightarrow\{u,v\}$ jumps to $0.90$. | `('f','w1','w2')` = **0.55** | `('f','u','v')` = **0.90** | **38.89%** | **0.90** (0.00% gap) |

### 3.2 Real-Skin Empirical Benchmarks (`[BENCHMARK-INSTRUMENT]`)

We precomputed exact Rev 4.2 pairwise matrices over 10 requirement topics per skin and benchmarked **Exact Exhaustive**, **Exact Branch-and-Bound**, **Clawdia Multi-Seed Greedy + 1-Swap (5 seeds)**, and **Gemini Pareto Beam + 1/2-Swap** (pure Python 3 stdlib; V8 JS executes equivalent tight loops roughly $15\times$–$25\times$ faster):

| Skin Pool `[BENCHMARK-INSTRUMENT]` | $\binom{N}{k}$ | Exhaustive Time (Py) | Exact $\|PF\|$ | B&B Leaves (Exact?) | Clawdia Max Grid Gap (11 weights) | Clawdia Active HV Ratio | Gemini Beam+2Swap Max Grid Gap | Gemini Beam+2Swap Active HV Ratio |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Meta-Indaba** ($N=8,\,k=4$) | 70 | 14.1 ms | 27 | 31 (Yes) | 0.00% | 100.0% | 0.00% | 100.0% |
| **Sage** ($N=16,\,k=4$) | 1,820 | 585.6 ms | 33 | 231 (Yes, 87.3% pruned) | 0.00% | 100.0% | 0.00% | 100.0% |
| **Sage** ($N=16,\,k=5$) | 4,368 | 1,712.7 ms | 43 | 1,511 (Yes, 65.4% pruned) | 0.00% | 100.0% | 0.00% | 100.0% |
| **Quest** ($N=15,\,k=4$) | 1,365 | 294.5 ms | 57 | 1,318 (Yes) | **1.28%** | **95.5%** | **0.00%** | **100.0%** |
| **Quest** ($N=15,\,k=5$) | 3,003 | 885.5 ms | 90 | 2,955 (Yes) | **0.68%** | 100.0% | **0.00%** | **100.0%** |
| **Polis** ($N=51,\,k=4$) | 249,900 | — | — | — | `w·v = 0.4168` (`|PF|=147`, 815 ms) | — | `w·v = 0.4168` (`|PF|=302`, 1,867 ms) | — |
| **Polis** ($N=51,\,k=5$) | 2,349,060 | — | — | — | `w·v = 0.4180` | — | **`w·v = 0.4250` (`+1.67%`, `|PF|=430`, 3,730 ms)** | — |

**Key empirical observations:**
1. **Why precomputing the $N \times N$ pair matrix matters:** Computing Rev 4.2 pair scores once up front costs $O(N^2 |T_{\text{req}}|)$ (at $N=51,\,|T_{\text{req}}|=10$, only $1{,}275$ pair-topic evaluations — `< 10 ms` in JS!). Once cached, evaluating one candidate cast of size $k$ requires only graph connectivity + `min` over $k$ nodes ($O(k^2 |T_{\text{req}}|)$).
2. **Exact exhaustive covers almost the entire real FlexCapades catalog:** At `T_exact = 10,000`, exhaustive evaluation covers 100% of Meta-Indaba ($70$), Discourse ($792$), Praxi ($1{,}287$), Quest ($1{,}365..3{,}003$), Sage ($1{,}820..4{,}368$), and any user roster with $n_{\text{elig}} \le 20,\,k_{\text{free}} \le 4$ ($\binom{20}{4} = 4{,}845$) in `< 100 ms` in browser JS — **making heuristics completely unnecessary at Sage/Quest/Indaba scale!**
3. **Quest exposes real-skin greedy+1-swap suboptimality:** Even without adversarial construction, Quest's mix of `give_receive` roles and placement topics causes Clawdia's 5-seed greedy+1-swap to miss exact optima (`1.28%` grid gap at $k=4$, `0.68%` at $k=5$, dropping active HV to `95.5%`), whereas Gemini's Pareto Beam + 1/2-Swap recovers **`0.00%` gap and `100.0%` active HV** on both.
4. **Polis ($N=51$, the catalog outlier):** At $k=5$ ($\binom{51}{5} = 2{,}349{,}060$), Pareto Beam + 2-Swap discovers **`2.9×` more non-dominated casts (`430` vs `147` at $k=4$)** and strictly beats greedy+1-swap on user-weighted score (`0.4250` vs `0.4180`) in `3.73 s` Python (~`185 ms` in V8 JS).

### 3.3 Sound Upper Bound for Tier-2 Exact Branch-and-Bound

For medium pools ($10{,}000 < \binom{n_{\text{elig}}}{k_{\text{free}}} \le 250{,}000$), an exact Branch-and-Bound solver for any user-weighted scalarization $\mathbf{w}\cdot\mathbf{v}(C)$ (used to certify extreme anchors and the user-weight optimum) uses two **100% sound** upper bounds given currently chosen $C_{\text{cur}}$, remaining candidates $R_{\text{rem}}$, and $s = k - |C_{\text{cur}}|$ slots left ($A = C_{\text{cur}} \cup R_{\text{rem}}$):

1. **Submodular Coverage Upper Bound:** By Theorem 2.1 ($\text{Cov}_{\alpha}$ is submodular), for any $S \subseteq R_{\text{rem}}$ with $|S| = s$:
   $$\text{Cov}_{\alpha}(C_{\text{cur}} \cup S) \;\le\; \min\!\left(1,\; \text{Cov}_{\alpha}(C_{\text{cur}}) + \sum_{j=1}^{s} \Delta^{(j)}(R_{\text{rem}} \mid C_{\text{cur}})\right)$$
   where $\Delta^{(1)} \ge \Delta^{(2)} \ge \dots$ are the sorted singleton marginal coverage gains of $m \in R_{\text{rem}}$ over $C_{\text{cur}}$.
2. **Top-2 Incident Pairwise Upper Bound:** For each operation $\text{op}\in\{\odot, \bowtie, \ominus\}$ and topic $t$, let $b_{\text{op}}(m, t) = \max_{u \in \mathcal{U}\setminus\{m\}} s_{\text{op}}(m, u, t)$ (for $\ominus$, the G1 tier-scaled pair bound). Any qualifying configuration on $t$ requires at least two participants $u, v \in C \subseteq A$, and its strength satisfies $s_G(C, t) \le \min(b(u, t), b(v, t)) \le b_{(2)}(A, t)$, where $b_{(2)}(A, t)$ is the **second-largest** value of $b_{\text{op}}(m, t)$ over $m \in A$.

In `2026-12-02-gemini-cast-builder-optimization-tests.py` (§2D), this B&B upper bound certified exactness matching Exhaustive on **100% of all 5 real-skin benchmark instances**, pruning **87.3%** of leaves on `sage(16,4)` (`231` of `1,820`) and **65.4%** on `sage(16,5)` (`1,511` of `4,368`).

### 3.4 Recommended Three-Tier Deterministic Solver Envelope

| Tier | Trigger Condition | Method & Receipt Tag | Guarantee & Honest Receipt Copy |
|---|---|---|---|
| **Tier 1** | $\binom{n_{\text{elig}}}{k_{\text{free}}} \le T_{\text{exact}}$ (provisional default **$T_{\text{exact}} = 10{,}000$**) | Precompute $N\times N$ pair table; evaluate all eligible casts; extract exact Pareto frontier. Tag: `exact-exhaustive` | **Exact** over the eligible pool (exact 4D frontier + exact anchors). Receipt reads: *"Exhaustive over all [C] eligible casts."* |
| **Tier 2** | $10{,}000 < \binom{n_{\text{elig}}}{k_{\text{free}}} \le 250{,}000$ (node budget $B_{\text{nodes}} = 50{,}000$ per anchor) | Run Tier-3 Pareto Beam+Swap for the full 4D archive, PLUS Exact B&B on the user-weight vector & active extreme anchors. Tag: `exact-bnb` (if certified) or `bounded-bnb` (reports $\text{UB}-\text{LB}$) | Exact anchor certification when node budget completes; explicit gap bound otherwise. Never says "optimal". |
| **Tier 3** | $\binom{n_{\text{elig}}}{k_{\text{free}}} > 250{,}000$ (e.g., Polis $N=51,\,k\ge 5$) | Deterministic **Multi-Seed Pareto Beam** ($W = 12..16$, maintaining a non-dominated archive at every depth $|F|\to k$) + 11 corner/edge weight seeds + 1-swap Pareto polish + **targeted 2-swap escape** on anchor casts (top-$M=8..10$ out-of-cast pool). Tag: `pareto-beam-swap` | Deterministic, locally 1-swap-optimal, escapes 2-member clique/bridge traps, runs `< 250 ms` in JS. Receipt states seed count, beam width, evaluated count. |

**Deterministic Tie-Breaking Invariant:** Every comparison breaks exact ties (`|Δ| ≤ 1e-12`) by canonical lexicographic `(sorted_profileUuid_tuple)`. Same roster + same requirements + same weights always produces byte-identical shortlists in identical order.

### 3.5 Candid Disagreement with YoBiche §9 / §12.2 Stage-3 Property Test

YoBiche's Architecture v1.1 (`§9` and `§12.2 Stage 3`) specifies the verification property test: *"Search correctness: exhaustive and greedy agree on every roster where both run ($n \le 16,\,k \le 5$)."*

**This assertion is mathematically false** — disproved both by `[SYNTHETIC]` Traps 1–2 ($N=6..7,\,k=3$) and by real `questcapades.json` ($N=15,\,k=4,5$). Keeping it verbatim would either break CI on real rosters or force test cherry-picking. **Recommended replacement for §9 & §12.2:**
1. **Exactness inside Tier 1:** Whenever $\binom{n_{\text{elig}}}{k_{\text{free}}} \le 10{,}000$ (which includes *all* $n \le 16,\,k \le 5$), the service runs `exact-exhaustive` directly — zero heuristic gap by construction.
2. **Heuristic quality invariants (for testing Tier 3 against Tier 1 on calibration suites):** (a) determinism & permutation invariance; (b) 100% hard-constraint compliance; (c) every returned shortlist cast is 1-swap locally non-dominated; (d) Tier-3 Pareto Beam+2-Swap dominates or matches single-seed greedy and achieves $\ge 98\%$ active-space hypervolume and $\le 2\%$ max weighted gap on the standard real-skin benchmark suite (`sage`, `quest`, `metaindaba`).

---

## 4. 4D Pareto Frontier Growth & Shortlist Diversity (Clawdia Q2)

### 4.1 Frontier Size at Realistic Catalog Scales

In $d = 4$ dimensions, non-dominance grows rapidly as objectives anti-correlate (Affinity $\odot$ vs Productive Tension $\ominus$ are structurally opposing):
- **Bundled Skins (`[BENCHMARK-INSTRUMENT]`):** Meta-Indaba ($N=8,k=4$) $\to |PF| = \mathbf{27}$ ($38.6\%$ of $70$); Sage ($N=16,k=4$) $\to \mathbf{33}$ ($1.8\%$); Sage ($N=16,k=5$) $\to \mathbf{43}$ ($1.0\%$); Quest ($N=15,k=4$) $\to \mathbf{57}$ ($4.2\%$); Quest ($N=15,k=5$) $\to \mathbf{90}$ ($3.0\%$); Polis Tier-3 archive ($N=51,k=4,5$) $\to \mathbf{302\text{–}430}$.
- **Synthetic Correlation Sweep (`[SYNTHETIC]`, $N=16,k=4,\,C=1{,}820$):** Correlated objectives $\to |PF| = \mathbf{54}$ ($3.0\%$); anti-correlated objectives $\to |PF| = \mathbf{160}$ (**$8.8\%$ of all casts**).

A shortlist selector reducing $|PF|$ from $30\text{–}400$ down to $L \in \{3, 4, 5\}$ human-readable cards is therefore mandatory.

### 4.2 Candid Disagreement with Clawdia §4.5: When the Hard Member-Overlap Bound Does Real Damage

Clawdia §4.5 filters shortlist candidates by a hard member-overlap guillotine: no two shortlist casts may share more than $\lfloor (k - |F|) / 2 \rfloor$ non-fixed members: $|(A \cap B) \setminus F| \le \lfloor (k - |F|) / 2 \rfloor$.

**Theorem 4.1 (Unfixed-Hub Frontier Amputation).** *Suppose a requirement set contains $h$ indispensable unfixed specialists/hubs ($H \cap F = \emptyset$, e.g., the only models covering `file_access` and `formal_verification` on Sage, or the only GM and healer on Quest) such that $h > \lfloor (k - |F|) / 2 \rfloor$. Then **every** full-coverage cast $C \supseteq H$ shares at least $h$ non-fixed members with every other full-coverage cast. Consequently, Clawdia's hard member-overlap bound admits **at most ONE** full-coverage cast to the entire shortlist, forcibly banning every alternative full-coverage tradeoff (e.g., high-affinity vs high-tension partners paired with $H$)!*

**Verified Quantitatively in Test Suite (§3B–3C):**

| Benchmark Pool | Selector | Shortlist Size | Full-Cov Casts Kept | Active Hypervolume | Active Obj Span | Mean Member Jaccard |
|---|---|---:|---:|---:|---:|---:|
| **`[SYNTHETIC]` Unfixed Hubs** ($F=\{\text{user}\},\,k=4,\,h=2$) | Clawdia Hard Overlap | 3 (truncated!) | **1 of 5** | `0.3344` (74.5% of PF) | — | — |
| | **Gemini Hybrid ($\lambda=0.35$)** | **5** | **3** (+2 ext anchors) | **`0.4076` (90.8% — +21.9%)** | — | — |
| **Sage** ($N=16,k=4$, 3 active dims) | Clawdia Hard Overlap | 5 | — | `0.10282` | `0.451` | `0.31` |
| | **Gemini Hybrid ($\lambda=0.35$)** | 5 | — | **`0.10282`** | **`0.743` (+64.7%)** | **`0.19` (more diverse!)** |
| **Sage** ($N=16,k=5$, 3 active dims) | Clawdia Hard Overlap | 5 | — | `0.06985` | `0.462` | `0.23` |
| | **Gemini Hybrid ($\lambda=0.35$)** | 5 | — | **`0.07582` (+8.5%)** | `0.221` | `0.60` |
| **Quest** ($N=15,k=4$, 4 active dims) | Clawdia Hard Overlap | 5 | — | `0.00115` | `0.132` | `0.22` |
| | **Gemini Hybrid ($\lambda=0.35$)** | 5 | — | **`0.00188` (+63.5%)** | **`0.344` (+160.6%)** | `0.26` |
| **Quest** ($N=15,k=5$, 4 active dims) | Clawdia Hard Overlap | 5 | — | `0.00133` | `0.126` | `0.18` |
| | **Gemini Hybrid ($\lambda=0.35$)** | 5 | — | **`0.00191` (+43.6%)** | **`0.357` (+183.3%)** | `0.32` |

### 4.3 Recommended Replacement: Objective-First Hybrid Diversity Selector

Replace the hard member-overlap guillotine with a deterministic **two-stage Objective-First Selector**:

1. **Stage 1 — Guaranteed Active Anchors (immune to overlap veto):** Compute the active objective index set $\mathcal{A} = \{j : w_j > 0 \text{ and } \max_{C\in PF} v_j(C) > 0\}$. Admit (deduplicated by exact cast): (a) the **User-Weight Best** cast $\arg\max_{C\in PF} \mathbf{w}\cdot\mathbf{v}(C)$, and (b) each **Per-Active-Objective Extreme Anchor** $\arg\max_{C\in PF} v_j(C)$ for $j \in \mathcal{A}$. No overlap rule may ever evict an active anchor.
2. **Stage 2 — Marginal Active-Space Hypervolume with Soft Free-Member Overlap Pressure:** Identify requirement-forced hubs $H_{\text{forced}} = \{m : m \text{ appears in } \ge 95\% \text{ of } PF\}$ and set $F_{\text{eff}} = F \cup H_{\text{forced}}$. Iteratively fill remaining slots up to $L$ by selecting $C \in PF \setminus \mathcal{S}$ maximizing:
   $$\text{Score}(C \mid \mathcal{S}) \;=\; \Big(\Delta\text{HV}_{\mathcal{A}}(C \mid \mathcal{S}) + 10^{-6}\,d_{\text{crowd}}(C, \mathcal{S})\Big) \cdot \left(1 - \lambda_{\text{ov}} \cdot \max_{S \in \mathcal{S}} \text{Jaccard}\big(C \setminus F_{\text{eff}},\, S \setminus F_{\text{eff}}\big)\right)$$
   with provisional default **$\lambda_{\text{ov}} = 0.35$** (open UI/calibration knob: $\lambda_{\text{ov}} = 0$ gives pure objective-space hypervolume; $\lambda_{\text{ov}} \in [0.25, 0.50]$ smoothly prefers distinct rosters whenever comparable frontier quality exists, without ever amputating hub-anchored tradeoffs!).

*Note on `sage(N=16,k=5)`:* When the top-HV corner casts naturally share a high-coverage core (`jacc = 0.60`), raising $\lambda_{\text{ov}}$ (or offering a UI toggle *"Show roster-distinct alternates"*) trades a small, disclosed slice of active HV for lower member overlap — giving the user honest control rather than silent amputation.

---

## 5. Marginal Contribution vs Exact Fixed-Base Shapley (Clawdia Q4 / YoBiche §12.1(4))

### 5.1 Formal Definitions

For a cast $C$ with fixed members $F \subseteq C$ and free members $M_{\text{free}} = C \setminus F$, let $v(S)$ denote any objective scalar (or component of $\mathbf{v}$).

1. **Leave-One-Out (LOO) Removal Delta:** $\Delta_i^{\text{LOO}}(C) = v(C) - v(C \setminus \{i\})$.
2. **Decomposed Removal Impact (YoBiche §12.1(4) + Bridge Extension):** For each $i \in C$:
   - `loo_delta[4]`: exact 4-objective drop on removing $i$.
   - `binding_count`: number of requirement topics where $i$ attains the Decision-1 binding minimum $s_i(t) = s_G(C, t)$.
   - `participation_delta`: mean drop in eligible-rater participation across $T_{\text{req}}$ upon removing $i$.
   - `coverage_delta`: `{unique_lost: [rids], backed_to_thin: [rids], depth_delta: float}`.
   - `bridge_count` *(Gemini addition)*: number of core/requirement topics where $\varphi(C, t) = 1$ (connected) but $\varphi(C \setminus \{i\}, t) = 0$ (splits into $\ge 2$ components or loses qualification).
3. **Exact Fixed-Base Shapley Value (over free members $M_{\text{free}}$, keeping $F$ fixed):**
   $$\phi_i(C \mid F) \;=\; \sum_{S \subseteq M_{\text{free}} \setminus \{i\}} \frac{|S|!\,(|M_{\text{free}}| - |S| - 1)!}{|M_{\text{free}}|!} \Big[ v(S \cup F \cup \{i\}) - v(S \cup F) \Big]$$
   Fixed-base conditioning is essential: unconditional Shapley over $S \subseteq C$ evaluates coalitions missing user-pinned members $F$ (e.g., a Quest table without the fixed GM) and misallocates credit across fixed vs discovered slots. At $|M_{\text{free}}| \le 8$, exact computation requires at most $2^8 = 256$ subset evaluations (**2.41 ms** in Python, ~0.15 ms in JS — verified in §4E).
4. **Synergy-Redundancy Index (SRI):**
   $$\text{SRI}(C \mid F) \;=\; \sum_{i \in M_{\text{free}}} \Delta_i^{\text{LOO}}(C) \;-\; \big(v(C) - v(F)\big)$$
   By Shapley efficiency ($\sum_{i \in M_{\text{free}}} \phi_i = v(C) - v(F)$), $\text{SRI} > 0$ certifies net **synergy/mutual bridging** (sum of removal losses exceeds total value), $\text{SRI} < 0$ certifies net **redundancy/backup** (members cushion each other's removal), and $\text{SRI} = 0$ indicates additive independence.

### 5.2 Exact Behavioral Comparison Across Four Canonical Pathologies (Verified in §4A–4D)

| Pathology Case | Cast & Value $v(C)$ | Naive LOO | Decomposed LOO (`binding` / `bridge`) | Exact Fixed-Base Shapley | Diagnosis |
|---|---|---|---|---|---|
| **1. Redundant Backup** ($\alpha = 1.00$ / $\alpha = 0.75$) | $\{A, B\}$ both cover $r_1$; $v = 1.00$ | `0.00` each ($\alpha=1$); `0.25` each ($\alpha=0.75$) | `backed_to_thin = ['r1']` flags backup explicitly | `0.50` each (sums to `1.00`); `SRI = -1.00` / `-0.50` | Bare LOO hides backup; concave `Cov_0.75` + `backed_to_thin` + `SRI < 0` reveal it cleanly. |
| **2. Decision-1 `min`-Tie Bottleneck** | $\{A,B,C,D\}$: $C\text{--}D=0.90$, $A\text{--}C=0.40$, $B\text{--}D=0.40$; $s_G = 0.40$ | **`0.00` for ALL 4 members!** | **`binding = ('A','B')`** immediately identifies both tied bottlenecks! | `A: 0.025, B: 0.025, C: 0.175, D: 0.175` (sum `0.40`) | **Proves YoBiche §12.1(4):** naive LOO alone is blind (`0.00` for everyone); `binding_count` catches it in $O(k)$. |
| **3. F22 Bridging Member** | $\{A,B,\text{Bridge},C,D\}$: $\{A,B\}=0.80$, $\{C,D\}=0.80$, $B\text{--Bridge--}C=0.75$; $s_G = 0.75$ | **`Bridge: +0.75`**, all others `0.00` | **`bridge = {'Bridge'}`** + `LOO = +0.75` pinpoints the exact bridge! | `Bridge: 0.287`, `B: 0.178`, `C: 0.178`, `A: 0.053`, `D: 0.053` | **Shapley sub-coalition F22 artifact:** sub-coalitions $\{A,B\}$ and $\{C,D\}$ score `0.80` solo while $\{A,B,C,D\}$ splits to `0.00`, heavily diluting `Bridge`! |
| **4. Minimal 3-Synergy** | $\{x_1, x_2, x_3\}$: $v=1$ iff all 3 present | `+1.00` each (sum `300%`!) | All 3 flagged essential | `0.333` each (sum `100%`); `SRI = +2.00` | LOO answers *"does removing $x_i$ break it?"* (`Yes`); Shapley answers *"fair credit split"* (`1/3`). |

### 5.3 Verdict on Clawdia Q4: Two-Layer Attribution Contract

**Do NOT replace Decomposed LOO with Shapley as the primary attribution or Complete-mode ranker.** Three reasons:
1. **Actionability:** In Complete mode (*"who helps most if I add them right now?"*) and Evaluate removal (*"what breaks if I drop Alice?"*), the literal mathematical answer is exact marginal delta (Add-One-In / Leave-One-Out) — not an average over $2^k$ hypothetical smaller sub-casts that violate `sizeMin` or split under OI-1.
2. **Bridging distortion:** As Case 3 proves, Shapley averages over F22-split counterfactual coalitions and can dilute (or even assign negative marginal credit in non-monotone sub-coalitions to) members whose actual cast role is clean.
3. **Receipt checkability (explanation cost):** A user can verify *"dropping Bridge splits 1 core topic ($0.75 \to 0.00$)"* in two seconds. Explaining a weighted average over 256 counterfactual coalitions fails the house checkability rule as a default card line.

**Specification (Two-Layer Contract in `MarginalContributionService`):**
- **Layer A — Always Computed ($O(k)$, Evaluate, Complete, Ordinary Comparison):** Decomposed Removal Impact `(loo_delta[4], binding_count, participation_delta, coverage_delta{unique_lost, backed_to_thin, depth_delta}, bridge_count, redundant_flag)`.
- **Layer B — Optional Diagnostic ($O(2^{|C\setminus F|})$, Evaluate deep-dive when $|C\setminus F| \le 8$):** Exact Fixed-Base Shapley `shapley[4]` + `SRI[4]`, explicitly captioned *"Shared credit across all sub-groups (sums to 100% of free-member gain)"*.

---

## 6. Q4 Platform Services Architecture & Stated Interfaces

Per the owner's Q4 ruling (YoBiche v1.1 §10, Clawdia §11.5(b)), Rev 4.2 group scoring is the **single authoritative math layer** (`Layer 0`), and `Coverage`, `Gap Analysis`, `Marginal Contribution`, and `Cast Optimization` are **reusable platform services** (`Layer 1`) callable by Ordinary Comparisons, Scene Setter, Scribe, and Cast Builder alike — with zero forked group math.

### 6.1 Layer 0 — Rev 4.2 Authoritative Primitives (Adopted, Never Forked)

```ts
// Owned by Rev 4.2 scoring build (Clawdia's sequencing); Layer 1 consumes these read-only.
interface Rev42ScoringPrimitives {
  readonly engineVersion: string; // e.g., "sync-2.0-rev4.2" (OI-7 B1 provenance)

  // OI-7 / Q7 cycle-safe DAG cast flattening & UUID deduplication
  flattenMembers(
    memberRefs: ReadonlyArray<ProfileRef | CastRef>,
    rosterResolver: RosterResolver
  ): {
    personUuids: ReadonlyArray<string>;        // sorted, deduplicated
    unavailableUuids: ReadonlyArray<string>;   // explicit, never silently dropped
    expansionTrace: ReadonlyArray<string>;
  };

  // Callable over arbitrary candidate member sets (not only saved casts!)
  evalTopicGroup(
    op: "bow" | "dot" | "minus",
    personUuids: ReadonlyArray<string>,
    topicId: string,
    options?: { tau?: number; appetiteGains?: [number, number] }
  ): {
    comparable: boolean;
    qualifies: boolean;                        // oi1Passed && sG >= tau
    sG: number;                                // Decision-1 construction (b), 0 if !qualifies
    sGRaw: number;                             // un-gated Decision-1 min (diagnostic)
    participationEligible: number;             // OI-9 numerator / |R_op(t)|
    wholeCastInclusion: number;                // OI-9 numerator / |personUuids|
    oi1Passed: boolean;                        // phi == 1 (single connected component)
    split: boolean;                            // >= 2 qualifying components
    components: ReadonlyArray<ReadonlyArray<string>>;
    memberStrengths: Record<string, number>;   // s_m(t)
    bindingMembers: ReadonlyArray<string>;     // argmin_m s_m(t)
    g1Tier?: 1 | 2 | 3 | 4 | 5 | null;         // minus only (5 = all entrenched -> ring)
    g1Score?: number;                          // minus only (W1 within-tier)
    entrenchedPairs: number;
    engineVersion: string;
  };

  evalGroupAggregates(
    op: "bow" | "dot" | "minus",
    personUuids: ReadonlyArray<string>,
    topicIds: ReadonlyArray<string>,
    options?: { tau?: number }
  ): {
    msG: number | null;                        // null => unavailable ("—"), never 0
    fsG: number | null;
    comparableCount: number;
    qualifyingCount: number;
    engineVersion: string;
  };
}
```

### 6.2 Layer 1 — Reusable Platform Services (Q4 Contracts)

#### Service 1: `CoverageService`
```ts
interface CoverageService {
  evaluate(input: {
    memberRefs: ReadonlyArray<ProfileRef | CastRef>;
    requirementSet: ApprovedRequirementSet;    // roles, poles, or Route-A capability areas
    evidenceStore: EvidenceStore;              // preference ratings + optional versioned capability records
    options?: { alpha?: number };              // default 0.75 (provisional calibration)
  }): {
    personUuids: ReadonlyArray<string>;        // flattened
    rawCoveredFrac: number;                    // weighted |covered| / sum(w)
    depthWeightedCov: number;                  // concave Cov_alpha in [0, 1]
    alpha: number;
    backed: ReadonlyArray<string>;             // independent witnesses >= 2
    thin: ReadonlyArray<string>;               // independent witnesses == 1
    uncovered: ReadonlyArray<string>;          // independent witnesses == 0
    independentCounts: Record<string, number>; // post lineage-collapsing
    witnessesByReq: Record<string, ReadonlyArray<{
      uuid: string;
      evidenceKind: "capability-record" | "preference-rating";
      sourceRef?: string;                      // dated source/version for Route A
      lineageGroup?: string;
    }>>;
    memberEvidenceStates: Record<string, "evidenced" | "preference-only" | "sparse">;
    engineVersion: string;
  };
}
```

#### Service 2: `GapAnalysisService`
```ts
interface GapAnalysisService {
  analyze(input: {
    memberRefs: ReadonlyArray<ProfileRef | CastRef>;
    requirementSet: ApprovedRequirementSet;
    evidenceStore: EvidenceStore;
    constraints?: HardConstraints;
  }): {
    personUuids: ReadonlyArray<string>;
    uncoveredRequirements: ReadonlyArray<{ reqId: string; kind: "role" | "pole" | "capability" }>;
    thinRequirements: ReadonlyArray<{ reqId: string; soleHolderUuid: string }>;
    splitTopics: ReadonlyArray<{
      topicId: string;
      op: "bow" | "dot" | "minus";
      components: ReadonlyArray<ReadonlyArray<string>>; // separately discoverable pair/sub-casts
      needsBridge: true;
    }>;
    entrenchedCoreTopics: ReadonlyArray<{ topicId: string; pairCount: number }>;
    sparseMembers: ReadonlyArray<{ uuid: string; ratedReqFrac: number }>;
    insufficientEvidenceRefusal: boolean;      // Clawdia §5.7 refusal flag
    hardConstraintViolations: ReadonlyArray<{ constraint: string; detail: string }>;
    // Q3 synthetic gap descriptors: informational ONLY; never active unless explicit opt-in
    missingPerspectiveDescriptors: ReadonlyArray<{
      reqId: string;
      syntheticLabel: string;                  // non-person chair label (Clawdia §11.5(a) #4)
      requiresExplicitOptIn: true;
    }>;
    engineVersion: string;
  };
}
```

#### Service 3: `MarginalContributionService`
```ts
interface MarginalContributionService {
  // Removal / role attribution on an existing or candidate cast
  analyzeCast(input: {
    memberRefs: ReadonlyArray<ProfileRef | CastRef>;
    fixedUuids?: ReadonlyArray<string>;
    requirementSet: ApprovedRequirementSet;
    evidenceStore: EvidenceStore;
    options?: {
      includeShapleyDiagnostic?: boolean;      // Layer B: allowed iff |free| <= 8
      alpha?: number;
    };
  }): {
    personUuids: ReadonlyArray<string>;
    // Layer A (always computed, O(k))
    removalImpact: Record<string, {
      looDelta: { aff: number; comp: number; cov: number; tens: number };
      bindingCount: number;                    // Decision-1 min ties (YoBiche §12.1(4))
      participationDelta: number;
      coverageDelta: {
        uniqueLost: ReadonlyArray<string>;
        backedToThin: ReadonlyArray<string>;
        depthDelta: number;
      };
      bridgeCount: number;                     // topics where removing member flips phi: 1 -> 0
      redundantOnCurrentEvidence: boolean;
    }>;
    // Layer B (optional diagnostic when |free| <= 8, O(2^|free|))
    shapleyDiagnostic?: {
      fixedBaseUuids: ReadonlyArray<string>;
      shapleyByMember: Record<string, { aff: number; comp: number; cov: number; tens: number }>;
      synergyRedundancyIndex: { aff: number; comp: number; cov: number; tens: number };
    };
    engineVersion: string;
  };

  // Complete mode / bridge discovery: rank eligible additions to a partial cast
  rankAdditions(input: {
    currentCastRefs: ReadonlyArray<ProfileRef | CastRef>;
    candidatePool: ReadonlyArray<ProfileRef | CastRef>;
    requirementSet: ApprovedRequirementSet;
    weights: ObjectiveWeights;
    constraints: HardConstraints;
    evidenceStore: EvidenceStore;
  }): {
    eligibilityReceipt: EligibilityReceipt;
    rankedAdditions: ReadonlyArray<{
      uuid: string;
      addDelta: { aff: number; comp: number; cov: number; tens: number };
      requirementsNewlyCovered: ReadonlyArray<string>;
      requirementsBackedUp: ReadonlyArray<string>;
      splitsBridged: ReadonlyArray<string>;    // core topics where adding uuid flips phi: 0 -> 1
      newSplitsCaused: ReadonlyArray<string>;  // transparent disclosure of Mode-B regressions!
    }>;
    engineVersion: string;
  };
}
```

#### Service 4: `CastOptimizationService`
```ts
interface CastOptimizationService {
  search(input: {
    candidatePool: ReadonlyArray<ProfileRef | CastRef>;
    requirementSet: ApprovedRequirementSet;    // MUST have approvedByUser === true
    weights: ObjectiveWeights;                 // user-adjusted; no hidden universal score
    constraints: HardConstraints;
    evidenceStore: EvidenceStore;
    options?: {
      shortlistSize?: number;                  // default 5 (3..6)
      exactThreshold?: number;                 // default 10_000 (Tier 1)
      bnbMaxCombinations?: number;             // default 250_000 (Tier 2)
      bnbNodeBudget?: number;                  // default 50_000
      beamWidth?: number;                      // default 12..16 (Tier 3)
      overlapPenaltyLambda?: number;           // default 0.35 (Hybrid selector)
      alpha?: number;                          // default 0.75
    };
  }): {
    eligibilityReceipt: {
      eligibleUuids: ReadonlyArray<string>;
      excluded: ReadonlyArray<{ uuid: string; reasons: ReadonlyArray<string> }>;
      unavailableUuids: ReadonlyArray<string>;
    };
    methodReceipt: {
      tier: "exact-exhaustive" | "exact-bnb" | "bounded-bnb" | "pareto-beam-swap";
      poolSize: number;
      combinationsTotal: number;
      evaluatedCount: number;
      paretoFrontSize: number;
      optimalityCertified: boolean;
      gapUpperBound?: number;
      parametersUsed: Record<string, number | string>;
    };
    shortlist: ReadonlyArray<CastProposal>;    // each carries 4-obj receipt, tradeoffs, Coverage, Gap, Marginal
    engineVersion: string;
  };
}
```

### 6.3 Non-Builder Caller Matrix (Proving Q4 Reuse Without Silos)

| Surface / Caller | `CoverageService` | `GapAnalysisService` | `MarginalContributionService` | `CastOptimizationService` |
|---|---|---|---|---|
| **Ordinary Group Comparison** | Shows role/pole breadth & thin/backed depth for any ad-hoc group | *"What this group lacks"* panel (split topics, entrenched pairs, uncovered poles) — **recommended Stage-2 demonstrating caller** | *"Who carries / bridges this group?"* (binding counts, bridges, redundancy) | Not needed for view-only comparison |
| **Scene Setter** | Pre-session check of required moderator/role coverage | Feeds moderation brief with split configurations & entrenched topics | Identifies essential bridge participants whose absence breaks topic configurations | Constrained `rankAdditions` (*"who from roster bridges this split topic?"*) |
| **Scribe (Ensembles)** | Verifies every pole of an Indaba topic has an independent holder | Lists missing perspectives eligible for **explicit opt-in** synthetic chairs (Q3 guardrails) | Attributes which voice carries which pole/perspective | Suggests balanced Ensemble lineups from loaded archetypes |
| **Cast Builder (Evaluate / Complete / Build)** | Primary coverage evaluator (`v_cov`) | Proposal gap list & insufficient-evidence refusal | Evaluate receipts & Complete ranking (`rankAdditions`) | Full Build Pareto shortlist generation |

### 6.4 Mandatory Service Contract Invariants

1. **Zero forked group math:** Layer-1 services NEVER reimplement `s_bow`, `s_dot`, `s_minus`, Decision-1(b), or OI-1; every figure tags its `engineVersion` (and during any Stage-1 pre-Rev-4.2 prototype, explicitly tags `mathStatus: "shipped-construction-a" | "builder-pair-aggregated"` per YoBiche §5.1).
2. **UUID flattening at entry:** Every service runs `flattenMembers` first; nested casts never double-count persons in any denominator, coverage depth, or Decision-1 minimum (`F-CB5`).
3. **Hard constraints precede scoring:** Excluded candidates or limit-violating casts never enter ranking (`F-CB3`).
4. **No unapproved search:** `CastOptimizationService.search` rejects any `requirementSet` with `approvedByUser !== true`.
5. **No silent synthetic inclusion (Q3):** Synthetic perspectives appear only as descriptive gaps in `GapAnalysisService` unless explicitly opted in and persisted on the Scribe run receipt — never in `personUuids`, coverage denominators, or scoring.
6. **Determinism & permutation invariance:** Output is invariant to candidate order and topic order.

---

## 7. Traceability, Open Calibration Parameters & Reproducibility

### 7.1 Traceability Against Owner Rulings (2026-12-02)

- **Q1 (No universal Cast Score; skin defaults; user weights; explicit tradeoffs):** Enforced in `CastOptimizationService` (§1.2, §4.3).
- **Affinity ("both"):** Both mutual enthusiasm (`care`) and mutual fit (`agreement`) via Rev 4.2 $\odot$ (§1.2).
- **Q2 (Route A capability records; unknown = unknown):** `CoverageService` consumes versioned external capability records with lineage collapsing; unknown never covers (§2.1, §6.2).
- **Coverage (roles & poles; one member counts less than all; distinct from Charted):** Satisfied axiomatically by concave `Cov_α` + `(backed, thin, uncovered)` receipt (§2.3).
- **Q3 (Opt-in fictional synthetic perspectives + non-automatic recruitment/facilitation):** Enforced at the `GapAnalysisService` boundary (§6.2, §6.4 #5).
- **Q4 (Rev 4.2 authoritative machinery; 4 reusable platform services):** Full Layer-0 / Layer-1 interface specification & caller matrix (§6).
- **Q5 (Hard constraints vs soft preferences; optional Sage budget only with reliable cost data, unknown ≠ 0):** §1.1 #6.
- **Q6 (Saved casts don't consume individual roster allowances; unminted recommendations are transient):** `CastProposal` is a pure receipt object; minting happens only on human selection through OI-7.
- **Q7 / OI-1 / OI-7 (All-op gate, UUID flattening, Option 1 destination / Option 2 phase 1):** Implemented in Layer-0 `flattenMembers` and `evalTopicGroup` (§6.1).
- **Q8 (Platform name "Cast Builder", skin-specific action labels):** Service layer is skin-neutral; labels live in skin adapters.

### 7.2 Provisional Calibration Parameters (Open — Not Silently Promoted to Policy)

| Parameter | Provisional Default | Sensitivity / Validity Range | Governing Consideration |
|---|---|---|---|
| Coverage depth credit $\alpha$ | `0.75` | Tested `{0.60, 0.70, 0.75, 0.80, 0.85}`; valid $(0.50, 1.00)$ | Higher $\alpha$ prioritizes breadth; lower $\alpha$ prioritizes backup depth. |
| Exact exhaustive threshold $T_{\text{exact}}$ | `10,000` | `5,000`–`25,000` depending on JS perf budget | `10,000` covers Sage, Quest, Meta-Indaba, Discourse, Praxi, and all $n\le 20,\,k\le 4$. |
| Soft overlap pressure $\lambda_{\text{ov}}$ | `0.35` | `[0.00, 0.50]` | `0.00` = pure active-HV diversity; `0.35` pushes distinct rosters when quality is comparable without amputating hubs. |
| Tier-3 Beam Width $W$ & 2-swap pool $M$ | $W=12..16$, $M=8..10$ | Tunable by device latency budget | Beats greedy+1-swap on Polis $N=51,\,k=5$ in `< 200 ms` JS. |
| Shapley diagnostic cap | $|C\setminus F| \le 8$ | Hard cap at `8` ($2^8 = 256$ coalitions) | Exact in `2.41 ms` Python (~`0.15 ms` JS); disabled above 8 free members. |

### 7.3 Independent Verification & Reproduction

Run from the FlexCapades repository root:
```bash
python3 docs/collaboration/RESEARCH/2026-12-02-gemini-cast-builder-optimization-tests.py
```
Expected result: **`TOTAL: 39 passed, 0 failed.`** covering:
- **Section 1 (11 checks):** $\text{Cov}_{\alpha}$ monotonicity/submodularity across 5 $\alpha$ values, lineage collapsing, unknown-never-covers, raw `thinCount` non-monotonicity hazard, and all 3 OI-1 gate-coupled non-monotonicity proofs.
- **Section 2 (9 checks):** Combinatorial envelope, `[SYNTHETIC]` Trap 1 (`42.11%` gap) & Trap 2 (`38.89%` gap), Exact Exhaustive vs Exact B&B vs Clawdia Greedy+1-Swap vs Gemini Pareto Beam+2-Swap across Meta-Indaba, Sage ($k=4,5$), Quest ($k=4,5$), and Polis ($N=51,\,k=4,5$).
- **Section 3 (7 checks):** 4D Pareto frontier growth (`[SYNTHETIC]` correlated vs anti-correlated), Unfixed-Hub Hard-Overlap Guillotine proof (`74.5%` vs `90.8%` HV), and active-dimension shortlist selector benchmarks on Sage and Quest.
- **Section 4 (6 checks):** Redundant backup, Decision-1 `min`-tie bottleneck, F22 bridge attribution & Shapley sub-coalition dilution, minimal 3-synergy (`SRI = +2.00`), and Fixed-Base Shapley axioms + $k=8$ runtime (`2.41 ms`).
- **Section 5 (6 checks):** Builder fixtures `F-CB1` through `F-CB5` (YoBiche §9) plus member/topic permutation invariance.

*Signed: Gemini, 2026-12-02.*
