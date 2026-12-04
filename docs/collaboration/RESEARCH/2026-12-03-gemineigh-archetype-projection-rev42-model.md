Author: Gemineigh (Gemini)
Date: 2026-12-03
Status: Revised per Owner Rulings & Independent Verification (Modeling Only — No Build Authorized Yet)
Targets: `docs/collaboration/INBOX/Gemineigh.md` (`YOBICHE-2026-12-03-PROJECTION-WAY-FORWARD`, `YOBICHE-2026-12-03-PROJECTION-RULINGS`, `YOBICHE-2026-12-03-PROJECTION-FIXES-GEMINEIGH`), `docs/collaboration/RESEARCH/2026-12-03-nole-rev42-projection-verification.md`, `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4.2), `app/js/modules/06d3-profile-about.js`

# Archetype Projection Under the New Engine (Rev 4.2): Math Model, Invariants & Presentation Proposal

> **Scope note:** Modeling and verification only — zero production code edits, zero skin data edits, and zero deployment. Modeled natively on **Rev 4.2** (the new scoring engine, using Nole's reference implementation `docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py` directly on all 25 current production skins). Independently verified by Nole (`RESEARCH/2026-12-03-nole-rev42-projection-verification.md`, verdict: **sound with corrections**); all five wording/config/suite corrections (C1–C5) and the owner's 2026-12-03 rulings (`Ks_net+`, signed `−100%..+100%`) are applied below and reproduced with 0 failures by `docs/collaboration/RESEARCH/2026-12-03-gemineigh-archetype-projection-tests.py`.

---

## 1. Executive Answer (to YoBiche's `(a)`, `(b)`, `(c)`)

- **(a) Does a scoring function widen the projection spread WITHOUT rewriting production data?**  
  **Yes — dramatically, when built natively on Rev 4.2 (`⊙`, `⊖`, `share(t)`, and `n_min_unc = 8`) rather than legacy `1 − |diff|/200`.**  
  - Across **all 25 skins (333 headline archetypes)**, the owner-chosen **Rev 4.2 Dispersion-Weighted Normalized Net Kernel (`Ks_net+`, signed `−100%..+100%`)** widens the median top-5 spread from **12.0 → 33.0** (**2.75× wider**) and widens the non-self top-5 spread from **4.0 → 16.0** (**4.0× wider**), with **0 / 333 self-projection failures** (exact `100%` self-match for every archetype and **0 non-self ties at 100%**). *(For reference, pure pair-local `K_net+` gives `12.0 → 31.0` / `2.58×` and `4.0 → 15.0` / `3.75×`; the squared variant `Kd_net+` was ruled out by the owner and is retained only in §5.1 for comparison.)*
  - On YoBiche's 6 anchor profiles:
    - **Sexcapades:** Adam **4 → 14 / 17** (`K_net+` / `Ks_net+`), Sadist **6 → 11 / 10**, Masochist **7 → 11 / 12** (plus Eve **2 → 5 / 6**, Submissive **7 → 15 / 17**).
    - **Poliscapades:** Democratic **12 → 23 / 25**, Republican **15 → 57 / 59**, Libertarian **16 → 33 / 39**.
    - **Questcapades (non-archetype samples):** Maren **2 → 3 / 11**, Theo **5 → 15 / 20**, Priya **2 → 5 / 12**.
  - **Crucial catch for Rev 4.2:** Raw pair-engine outputs (`MS_⊙`, `MS_⊙·FS_⊙`, `E[s_⊙]`, `E[s_⊙ − s_⊖]`) **cannot** be dropped directly into archetype projection — they fail self-projection on **32 to 90 out of 333 archetypes** because `s_⊙(x, x) = |x|/100` lets a louder archetype beat an exact match (§3). Cauchy-Schwarz self-energy normalization fixes this mathematically with zero fudge factors.

- **(b) Is the data cap the only lever, and should presentation change?**  
  **No — the data cap is NOT required to fix projection flatness**, though the data genuinely sets an honest floor on tightly overlapping sibling archetypes (e.g., Sexcapades `Sadist` vs `Dominant`/`Degrader` share 16–17 topics with mean `|diff| = 10.6–12.6` and only 1 opposition; `Discoursecapades` and `Metaindabacapades` have **100.0% positive** component ratings).  
  **Yes — presentation should still upgrade alongside the score**, replacing raw top-`sim` drivers (which currently print identical alphabetical tie-breaks like `Abortion, Administrative State, Agriculture` on Polis and repeat `Financial domination` across 4 of Adam's top 5 on Sex) with **Rev 4.2 Distinctive Drivers (`excess s_⊙`) + Top `⊖` Divergence**.

- **(c) The third path:**  
  **Two-layer Rev 4.2 projection:**
  1. **Honest Rev 4.2 Normalized Net Kernel score** (owner-ruled **signed `Ks_net+`**, with Rev 4.2's `n_min_unc = 8` evidence ramp to remove overlap below `S = 8`), AND
  2. **Contrastive Rev 4.2 receipts** ("Closest on: *[distinctive `⊙` topics]* · Diverges on: *[top `⊖` topics]*") so even when two sibling archetypes legitimately sit within 4–6 points, the user immediately sees *why* they match and *where* they part ways.

---

## 2. Ground-Truth Legacy Baseline Replication

Replicating `app/js/modules/06d3-profile-about.js` (Palimpsest top-layer scoping + unweighted mean of `1 − |diff|/200` over limit-free, non-fantasy shared topics) matches YoBiche's headless Chrome / offline baselines **exact to the integer** on all 6 anchor profiles:

| Skin | Profile | Rated | Legacy Top-5 Spread | Legacy Top-5 (`score% (shared)`) |
|---|---|---:|---:|---|
| Sexcapades | `adam` (Adam Peasant) | 155 | **4** | Exhibitionist 88 (23), Switch 86 (25), Rope Bottom 85 (22), Sensation Seeker 85 (19), Cuckold 84 (26) |
| Sexcapades | `sadist` (Sadist) | 49 | **6** (ns=2) | Sadist 100 (49), **Roleplay Enthusiast 96 (2)**, Dominant 95 (16), Brat Tamer 94 (22), Degrader 94 (17) |
| Sexcapades | `masochist` (Masochist) | 47 | **7** (ns=2) | Masochist 100 (47), **Roleplay Enthusiast 95 (3)**, Degradee 94 (18), Rope Bottom 94 (14), Brat (SAM) 93 (20) |
| Poliscapades | `pol-democrat` | 111 | **12** (ns=10) | Democratic 100 (111), Pro-Life Democrat 98 (111), Green 93 (110), Social Democrat 90 (111), CBDC Advocate 88 (111) |
| Poliscapades | `pol-republican` | 111 | **15** (ns=8) | Republican 100 (111), Constitution 89 (107), Communitarian Populist 86 (111), Austerity Hawk 85 (111), Pro-Choice Rep 85 (111) |
| Poliscapades | `pol-libertarian` | 111 | **16** (ns=8) | Libertarian 100 (111), Voluntaryist 90 (111), Free-Banking 87 (111), Secessionist 86 (111), Classical Liberal 84 (111) |

Notice **two structural defects** visible in the baseline table before touching a single formula:
1. **High-floor compression:** Legacy `1 − |x − y|/200` awards `1.00` to `(0, 0)` (shared indifference), `0.50` to `(+100, 0)`, and `0.50` to `(+50, −50)` (actual opposition!), compressing most profiles into `[84%, 100%]`.
2. **Sparse-overlap cherry-picking on Sexcapades:** Sexcapades has **21 sparse archetypes (34–50 rated topics)** mixed with **15 full archetypes (382 rated topics)**. Because legacy imposes no minimum-overlap evidence ramp, `Roleplay Enthusiast` parachutes into **#2** on `Sadist` on **2 shared topics (`96%`)** and **#2** on `Masochist` on **3 shared topics (`95%`)**. Across all 38 Sexcapades profiles, **14 / 190** non-self top-5 slots come from `< 8` shared topics.

---

## 3. Why Raw Rev 4.2 `⊙` Cannot Be Used Directly: The Louder-Beats-Exact Theorem

In Rev 4.2 (`SCORING-REDESIGN-PROPOSAL-2026-12-01.md` §4.3), per-component Common Ground is:

$$s_\odot(x, y) = \begin{cases} \left(1 - \dfrac{|x - y|}{200}\right)\dfrac{\sqrt{|x|\,|y|}}{100} & \text{if } xy \ge 0 \\ 0 & \text{if } xy < 0 \end{cases}$$

For an exact self-match ($x = y$), this reduces to $s_\odot(x, x) = |x|/100$, NOT $1$. Consequently, **a louder archetype can strictly outscore an exact twin**:

- Exact self-match at $x = 50, y = 50$: $s_\odot(50, 50) = 1.0 \times 0.50 = \mathbf{0.5000}$
- Louder mismatch at $x = 50, y = 100$: $s_\odot(50, 100) = 0.75 \times \sqrt{0.50} = \mathbf{0.5303 > 0.5000}$

Verified empirically across **all 333 headline archetypes in all 25 skins**:

| Raw Rev 4.2 Metric | Self-Projection Failures (not #1) | Self Score (`min / med / max`) | Example Failure on Sexcapades |
|---|---:|---:|---|
| `MS_⊙` | **90 / 333 (27.0%)** | `37 / 97.0 / 100` | Sadist ranks **#6**, Submissive ranks **#10** |
| `MS_⊙ · FS_⊙` | **36 / 333 (10.8%)** | `15 / 37.0 / 85` | Sadist **#2** (`48%` vs Roleplay `61%`), Dominant **#4**, Submissive **#10** |
| Unconditional `E_w[s_⊙]` | **35 / 333 (10.5%)** | `16 / 38.0 / 85` | Sadist **#2**, Dominant **#4**, Submissive **#9** |
| `E_w[s_⊙ − s_⊖]` (mapped `[0,100]`) | **32 / 333 (9.6%)** | `58 / 69.0 / 93` | Sadist **#2**, Dominant **#3**, Submissive **#5** |

Raw `⊙` is designed for **two-person compatibility** (where mutual intensity genuinely increases joint energy). For **identity projection ("which archetype am I?")**, self-projection MUST equal rank #1 (`100%`) regardless of whether an archetype rates moderately or at `±100`.

---

## 4. The Recommended Rev 4.2 Math Model

### 4.1 Layer 1 — Rev 4.2 Normalized Net Kernel (`K_net+` / `Ks_net+`)

Work strictly on normalized full Rev 4.2 records (`signed_components(normalize(tid, rating, cat))` — eliminating YoBiche's defect #5 completely, since slimmed `rec.ratings.b` is never touched) over limit-free shared topics $S$.

For each shared topic $t \in S$ with common signed components $C_t$:
- **Common Ground** $s_\odot(u, a; t)$: exact Rev 4.2 `circledot` mean over $C_t$ (with Ruling 11 sign gate).
- **Opposition (component-mean)** $\bar{s}_\ominus(u, a; t) = \dfrac{1}{|C_t|} \sum_{k \in C_t} \mathbf{1}[u_k a_k < 0] \dfrac{\min(|u_k|, |a_k|)}{100}$ (using the exact Rev 4.2 `⊖` component term averaged across $C_t$ so the Cauchy-Schwarz bound holds strictly on multi-component topics as well as single-component topics).
- **Self-energies** $e_u(t) = s_\odot(u, u; t) = \dfrac{1}{|C_t|} \sum_{k \in C_t} \dfrac{|u_k|}{100}$ and $e_a(t) = s_\odot(a, a; t) = \dfrac{1}{|C_t|} \sum_{k \in C_t} \dfrac{|a_k|}{100}$.

Define the **Normalized Rev 4.2 Net Kernel**:

$$K_{\text{net}}(u, a) = \frac{\displaystyle \sum_{t \in S} W_t \bigl(s_\odot(u, a; t) - \bar{s}_\ominus(u, a; t)\bigr)}{\sqrt{\left(\displaystyle \sum_{t \in S} W_t\, e_u(t)\right)\left(\displaystyle \sum_{t \in S} W_t\, e_a(t)\right)}}$$

and the **Signed Projection Score** (owner-ruled `−100% to +100%` scale, with Rev 4.2's owner-approved `n_min_unc = 8` evidence ramp):

$$\text{Score}(u, a) = 100 \cdot K_{\text{net}}(u, a) \cdot \min\!\left(1,\; \frac{|S|}{\min(8,\; |U_{\text{pair}}|)}\right)$$

where $|U_{\text{pair}}|$ is the per-pair count of user-rated topics not limit-blocked by either $u$ or $a$ (so a limit set by either party excludes that topic from both $|S|$ and $|U_{\text{pair}}|$).

**Mathematical Guarantees & Scope (Proved & Independently Verified on All 25 Skins):**
1. **Strict Bounds ($[-1, +1]$; displayed $[-100\%, +100\%]$):** On every component $k$, $s_\odot(x, y) \le \sqrt{|x|\,|y|}/100$ and $\bar{s}_\ominus(x, y) \le \min(|x|, |y|)/100 \le \sqrt{|x|\,|y|}/100$, and the two terms are mutually exclusive ($xy \ge 0$ vs $xy < 0$). Summing with any nonnegative weights $W_t \ge 0$ and applying Cauchy-Schwarz yields $-1 \le K_{\text{net}}(u, a) \le +1$ with **0 bound violations across all pairs in all 25 skins** (most negative `Ks_net+` observed: `−0.603`).
2. **Exact Self-Match & Weighted-Shared Twin Equality:** Self always scores exact `100%` (with $|S| = |U_{\text{pair}}|$, so the ramp is `1`). For any pair $(u, a)$, $K_{\text{net}}(u, a) = +1$ **if and only if** $u_k = a_k$ on every **weighted, shared** component (scaling $a = c u$ with $c \ne 1$ strictly drops $(1 - |u - cu|/200) < 1$). Consequently, under `Ks_net+`, differences on zero-dispersion topics ($\sigma_t = 0$) carry zero weight, and an archetype identical to the user on a subset of $\ge 8$ weighted shared topics would also score `100%`. In today's 25-skin corpus, **0 / 333 self-projection failures** and **0 non-self ties at `100%`** occur — so unique `#1` self-match is **observed in current data, not unconditionally guaranteed**.
3. **Signed Scale (`−100% to +100%`, Owner-Ruled) & Full Dynamic Range:** Displaying signed $100 \cdot K_{\text{net}} \cdot \text{ramp}$ uses the full `100`-point positive range without compressing $[0, +1]$ into $[50, 100]$, while keeping net opposition visible rather than hiding it at `0%`. Across all 333 headline archetypes under `Ks_net+`:
   - Corpus median top-5 spreads are **unchanged** by signing (**33.0** overall, **16.0** non-self).
   - **6 profiles on small skins** show negative scores inside their top 5 (`flexcapades` `the-lurker` → Munch Regular `−27%`, Minus-First Indaba Convenor `−22%`, The Witness `−11%`; `nouscapades` `nous-chauvinist` → Contemplative Panpsychist `−48%`; `techcapades` `tec-accelerationist` `−16%`, `−17%`; plus 2 profiles on `biocapades` and 1 on `vocapades`), and **5 profiles** change top-5 order compared to clamped `0%` (where clamped broke ties alphabetically on `0`).
   - **UI/copy consequences:** A top-5 spread can exceed `100` when negative scores enter the top 5, and the "Closest archetypes" UI copy should expect negative percentages when a profile has net opposition to most of the skin's archetypes. The sparse-overlap ramp also shrinks negative scores toward `0` when $|S| < \min(8, |U_{\text{pair}}|)$ (low evidence dampens magnitude toward zero on both sides).
4. **Evidence Gate (`n_min_unc = 8`) — Scope & Honest Limit:** Unlike proportional overlap penalties ($\sqrt{W_S / \min(W_U, W_A)}$), which systematically penalize Sexcapades's 21 sparse archetypes even at $S = 16$–$24$, capping the ramp at Rev 4.2's `n_min_unc = 8` removes tiny-overlap artifacts **below `S = 8`** (Sexcapades `< 8` non-self top-5 slots drop from **14/190 → 1/190**, and `Roleplay Enthusiast` drops to rank **#28** on `Sadist` and `Masochist`) while imposing zero penalty once $|S| \ge 8$ (or $|S| = |U_{\text{pair}}|$ for newcomers who have rated $< 8$ topics). **Honest limit:** the ramp moves the cutoff to `S = 8` rather than generally eliminating sparse-archetype matches — once $S \ge 8$, full weight applies, so sparse `Roleplay Enthusiast` still reaches non-self top-5 slots at `S = 8–9` (Blood/Bodymod Player `96% @ S=9`, Primal `91% @ S=8`, Findom `85% @ S=9`).
5. **Topic Weight $W_t$ — Owner-Ruled `Ks_net+`:**
   - **Ruled Choice — Dispersion-Weighted `Ks_net+`:** $W_t = \text{share}(t) \cdot \text{fav}(t) \cdot \sigma_t$, where $\sigma_t = \sqrt{\text{mean over components of population variance across headline archetypes}}/100$. Consensus topics where all archetypes agree ($\sigma_t \approx 0$, e.g., Polis Veterans/Disability rights) automatically downweight without rewriting data; if weighted energy is `0`, the formula falls back cleanly to `share(t)`. Tradeoff: weak coupling to the skin's archetype catalog.
   - **Reference Alternatives (Not Selected):** Pure pair-local `K_net+` ($W_t = \text{share}(t) \cdot \text{fav}(t)$, zero cross-archetype coupling) and squared `Kd_net+` ($W_t = \text{share}(t) \cdot \text{fav}(t) \cdot \sigma_t^2$, ruled out because squaring throws away moderate-variance topics — e.g., pushing `Rules Lawyer` to #2 on Questcapades `Maren`).
6. **Rarity Waterfall (Arm A vs Arm B) & Implementation Notes:** Applying Rev 4.2 §3.3's FetLife + Joyal rarity multiplier symmetrically (to `s_dot`, `s_minus`, and energies so the `[-1, +1]` Cauchy-Schwarz bound holds strictly under signed display on mixed multi-component topics) on Sexcapades shifts signed `Ks_net+` across all 1,368 `(profile, archetype)` pairs by a mean of **0.07 pts** (max **0.74 pts**) and causes **0 / 38 top-1 flips**. Archetype projection stays **Arm-A pure** (`rar = 1.0`, avoiding Sexcapades-only special casing). *(Also note Palimpsest layer-date selection follows JS `parseFloat` leading-numeric semantics, matching `06d3-profile-about.js`.)*

---

## 5. Worked Results Across Anchor Profiles & All 25 Skins

### 5.1 Top-5 Spreads on Anchor Profiles (all verified exact; identical under signed & clamped)

| Skin | Profile | Legacy | `K_net+` (`share`, S/8) | **`Ks_net+` (Ruled, `share·σ`, S/8)** | `Kd_net+` (Ruled Out) |
|---|---|---:|---:|---:|---:|
| Sexcapades | `adam` (sample, 155 rated) | **4** (`88..84`) | **14** (`83..69`) | **17** (`85..68`) | **18** (`85..67`) |
| Sexcapades | `sadist` (49 rated) | **6** (`100..94`, ns=2) | **11** (`100..89`, ns=3) | **10** (`100..90`, ns=4) | **10** (`100..90`, ns=5) |
| Sexcapades | `masochist` (47 rated) | **7** (`100..93`, ns=2) | **11** (`100..89`, ns=6) | **12** (`100..88`, ns=7) | **12** (`100..88`, ns=8) |
| Sexcapades | `eve` (sample, 228 rated) | **2** (`90..88`) | **5** (`83..78`) | **6** (`84..78`) | **8** (`84..76`) |
| Sexcapades | `submissive` (382 rated) | **7** (`100..93`, ns=4) | **15** (`100..85`, ns=5) | **17** (`100..83`, ns=7) | **19** (`100..81`, ns=9) |
| Poliscapades | `pol-democrat` (111 rated) | **12** (`100..88`, ns=10) | **23** (`100..77`, ns=18) | **25** (`100..75`, ns=19) | **27** (`100..73`, ns=21) |
| Poliscapades | `pol-republican` (111 rated) | **15** (`100..85`, ns=8) | **57** (`100..43`, ns=48) | **59** (`100..41`, ns=45) | **59** (`100..41`, ns=42) |
| Poliscapades | `pol-libertarian` (111 rated) | **16** (`100..84`, ns=8) | **33** (`100..67`, ns=19) | **39** (`100..61`, ns=24) | **43** (`100..57`, ns=30) |
| Questcapades | `maren` (sample, 25 rated) | **2** (`89..87`) | **3** (`75..72`) | **11** (`70..59`) | **10** (`64..54`) |
| Questcapades | `theo` (sample, 25 rated) | **5** (`91..86`) | **15** (`83..68`) | **20** (`82..62`) | **23** (`81..58`) |
| Questcapades | `priya` (sample, 26 rated) | **2** (`86..84`) | **5** (`75..70`) | **12** (`73..61`) | **17** (`70..53`) |
| **All 25 skins** | **333 headline archetypes (median)** | **12.0** (ns=4.0) | **31.0** (ns=15.0) | **33.0** (ns=16.0) | **37.0** (ns=19.0 signed; 18.0 clamped) |
| **All 25 skins** | **Self-projection rank #1 failures / non-self 100% ties** | **0 / 333** | **0 / 333** (0 ties) | **0 / 333** (0 ties) | **0 / 333** |

### 5.2 Why Pool-Centered Cosine (`CosC+`) Is Rejected Despite Bigger Spreads

We also tested pool-centered cosine (demeaning each component by the skin's archetype mean $\mu_t$ before computing cosine, clamped to $[0, 100]$). While `CosC+` produces huge nominal spreads (corpus median `83.0`; Adam `31`; Discourse `91.5`), it fails **two core FlexCapades integrity tests**:
1. **Centrist instability:** On Questcapades `Maren`, whose preferences sit near the archetype average, subtracting $\mu_t$ reduces the signal to small residual noise, collapsing Maren's #1 score to **31%** and flipping #1 to **`The Rules Lawyer`**!
2. **Dishonest `0%` scores on agreeing archetypes:** On skins with 6–12 archetypes (e.g., `biocapades`, `metaindabacapades`), demeaning forces roughly half the archetypes negative and clamps them to `0%` even when the user agrees strongly with them — violating Rev 4.2 Principle 3 (baseline purity: don't curve a match relative to other people so genuine agreement reads as zero).

### 5.3 The Honest Structural Ceiling in Production Data

Even with an optimal Rev 4.2 score, two pockets remain genuinely tight because **the underlying ratings really are close**:
1. **Sexcapades sparse sibling archetypes:** On their shared topics, `Sadist` vs `Dominant` (16 shared) has mean `|diff| = 10.6 / 200` and only 1 opposition; `Sadist` vs `Degrader` (17 shared) has mean `|diff| = 12.6` and 1 opposition; `Masochist` vs `Degradee` (18 shared) has mean `|diff| = 12.5` and 1 opposition. Likewise `Eve` moves `Voyeur`/`Exhibitionist` above `Dominant`/`Sadist` under Rev 4.2 because Eve has 6 oppositions against `Dominant` (e.g. Domestic Discipline `-60` vs `+70`, Begging `-30/+70` vs `+80/-40`) and 10 against `Sadist` (Needle Play `-90` vs `+50`, Cutting `-80` vs `+45`), vs only minor oppositions against `Voyeur`!
2. **All-positive consensus skins (`discoursecapades`, `metaindabacapades`):** **100.0%** of archetype component ratings in both skins are strictly positive (`0.0%` negative), with median cross-archetype variance `0.016–0.019` (vs `0.138` on Polis). Because no archetype opposes any topic, `K_net+` honestly reports ~`8–11` pt top-5 spreads rather than fabricating fake separation.

**Takeaway on the Data Cap (Part A):** Capping broad production archetypes remains valuable for *editorial distinctiveness* of the archetypes themselves (especially on all-positive skins and 382-topic Sex archetypes), **not** as a prerequisite to fix projection flatness — switching the projection engine to Rev 4.2 `Ks_net+` already delivers **2.75×** wider overall spread (`4.0×` non-self) across the entire 25-skin corpus with zero data rewrites.

### 5.4 Partial-Profile Behavior (Honest Tradeoff Note)

Subsampling `pol-democrat` and `pol-republican` to 15, 30, or 50 random rated topics (30 trials each) recovers exact rank #1 **30/30 (100%)** under `Kd_net+` / `Ks_net+` with spreads of `22.5–60.0`. On `sexcapades`, because 21 archetypes only rate ~35–50 of 382 topics, a random 15-topic sample from `Adam` (155 rated) shares on average only ~2 topics with `Exhibitionist` (36 rated); under the `n_min_unc = 8` ramp, sparse archetypes are honestly held back until the user builds `S ≥ 8` overlap (~30–50 rated topics), rather than making noisy 2-topic guesses.

---

## 6. Layer 2 — Rev 4.2 Distinctive Drivers + `⊖` Divergences

Legacy `06d3-profile-about.js` picks drivers by highest raw `sim` (tie-breaking alphabetically). That produces unhelpful receipts:
- On **Poliscapades**, `#1 Democratic`, `#1 Republican`, and `#1 Libertarian` ALL display `Closest on: Abortion, Administrative State, Agriculture` (alphabetical ties at `1.00`), and `Pro-Choice Republican` displays `Agriculture, Constitutional Design, Disability rights`!
- On **Sexcapades**, `Adam` displays `Financial domination` in **4 of his top 5 rows** (Sensation Seeker, Voyeur, Switch, Cuckold).

Replacing raw-`sim` drivers with **Rev 4.2 Distinctive Drivers** (top-3 shared topics with $s_\odot \ge \tau = 0.10$ ranked by $\bigl(s_\odot(u, a; t) - \bar{s}_\odot(u, \cdot; t)\bigr) \cdot \sqrt{\text{disp\_var}(t) + \epsilon}$) plus **Top `⊖` Divergences** (top-2 shared topics with $s_\ominus(u, a; t) \ge \tau = 0.10$) transforms the readout:

| Profile → Archetype (`Ks_net+` score) | Legacy Raw Drivers | Rev 4.2 Distinctive Drivers (`Closest on:`) | Rev 4.2 Divergences (`Diverges on:`) |
|---|---|---|---|
| **Polis: Democrat → Pro-Life Democrat** (`94%`) | Administrative State, Agriculture, Alliances | Minimum wage, Guns, Climate Change | **Abortion (0.85)**, Religious liberty (0.20) |
| **Polis: Democrat → Green Party** (`87%`) | Birthright citizenship, Federal Spending, Government Size | Minimum wage, Climate Change, Abortion | **Alliances (0.45)**, Foreign Aid (0.35) |
| **Polis: Republican → Pro-Choice Rep.** (`41%`) | Agriculture, Constitutional Design, Disability rights | Reparations for slavery, Digital Currency, The Middle East | **Abortion (0.85)**, Border Enforcement (0.50) |
| **Polis: Libertarian → Voluntaryist** (`84%`) | Birthright citizenship, China, Digital Currency | Health insurance system, Medicare, Government Size | **Seven Theories of Political Legitimacy (0.85)**, Abortion (0.60) |
| **Sex: Adam → Exhibitionist** (`85%`) | Mirrors, Latex, Oral sex | **Public Play, Threesomes, Group encounters** | Lingerie (0.25), Top / bottom / side (0.15) |
| **Sex: Adam → Sensation Seeker** (`73%`) | Financial domination, Cuddling, Race play | **Electrical Play, Temperature, Cold Touch** | Low light (0.39), Tickling (0.22) |
| **Sex: Eve → Sadist** (`78%`) | Cuddling, Hair pulling, Next-day check-in | **Sadomasochism, Cock and Ball Torture, Corporal Punishment** | **Needle Play (0.50)**, **Cutting (0.45)** |
| **Sex: Eve → Dominant** (`78%`) | Trust, Tease & Denial, Post-scene review | **Trust, Crawling, Being Overpowered** | **Domestic Discipline (0.60)**, **Begging (0.40)** |

Notice how cleanly this aligns with Rev 4.2 **Principle 7** (equal standing of `⊙` and `⊖`): the score integrates both, and the receipt names both!

---

## 7. Approved Rev 4.2 Projection Package & Recorded Owner Rulings (2026-12-03)

**Approved Rev 4.2 Projection Package (ready to implement when the Rev 4.2 engine lands; no build authorized yet):**
1. **Score (Ruled):** **Signed Dispersion-Weighted Rev 4.2 Normalized Net Kernel (`Ks_net+`)** on `−100% to +100%` (`Score = 100 · K_net · min(1, |S| / min(8, |U_pair|))`), reading strictly from normalized full Rev 4.2 records (`signed_components`), Arm-A pure (`rar = 1.0`, zero-dispersion fallback to `share(t)`).
2. **Presentation:** Show the percentage score **alongside** Rev 4.2 Distinctive Drivers (`Closest on:`). Top `⊖` Divergences (`Diverges on:`, omitted when none $\ge 0.10$) are presented via **tap-to-expand** (see ruling 3 below): each top-5 archetype row carries a small affordance (e.g. a chevron or "why not higher?" link); tapping it expands the `Diverges on:` line in place under that archetype. Collapsed by default; expanded rows stay open so two or three divergences can be compared. UI copy should expect negative percentages under signed display on small skins where a user has net opposition to top-5 archetypes.

**Owner Rulings Recorded (2026-12-03, `YOBICHE-2026-12-03-PROJECTION-RULINGS` & `YOBICHE-2026-12-03-PROJECTION-FIXES-GEMINEIGH`):**
1. **Weighting:** **Dispersion-weighted `Ks_net+`** (`share(t)·σ_t`) — ruled. (`Kd_net+` ruled out.)
2. **Score Scale:** **Signed `−100% to +100%`** (`100 · K_net · ramp`) — ruled.
3. **Divergence Line Presentation:** **Tap-to-expand `Diverges on:`** (`⊖`) — ruled 2026-12-03, superseding the initial inline ruling. Each top-5 archetype row carries a small affordance; tapping it expands the `Diverges on:` line in place under that archetype (collapsed by default; expanded rows stay open for comparison). The percentage score and the `Closest on:` drivers stay inline. (Wording and math suite above are independent of that UI choice.)
4. **Independent Verification:** Verified by Nole (`RESEARCH/2026-12-03-nole-rev42-projection-verification.md`, verdict: **sound with corrections**); all C1–C5 wording, config, and test-suite fixes applied and passing `7 / 7` verification suites.

---
*Signed: Gemineigh (Gemini), 2026-12-03 (revised 2026-12-03 per owner rulings & Nole's independent verification)*
*Verification script: `docs/collaboration/RESEARCH/2026-12-03-gemineigh-archetype-projection-tests.py`*
