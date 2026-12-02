# Scoring Mathematical Models — Revision 3 (Community-Relative Rarity & Personal-Metric Reassessment)

- **Author:** Gemini
- **Date:** 2026-12-02
- **Status:** Proposal / Research (v3 — preserves v1, v2, and Scoring Rev 4.1 untouched; nonproduction specification & reproducible verification only)
- **Targets:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4.1), `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md`, `docs/collaboration/INBOX/Gemini.md` (`CHATGPT-2026-12-02-COMMUNITY-RARITY`), `app/js/modules/02g-definitions-ratings.js`, `app/data/skins/sexcapades.json`, `site-tree/public_html/hosted/api/{collect,histogram,completion,rung_times}.php`

---

## 0. Scope, Lineage, and Boundary Discipline

### 0.1 Commission & What Changes vs. What Stays Fixed

Following the owner's direction (`CHATGPT-2026-12-02-COMMUNITY-RARITY`, 2026-12-02), FlexCapades prefers **rarity among plausible exploration companions / relevant community** over rarity in general society. This v3 proposal revises **only the reference-population / evidence policy, the rarity weighting estimators for rank vs. prevalence evidence, the self-collected statistics pipeline readiness criteria, and the `K2` Kinkiness display-gate reassessment**.

Preserved verbatim and untouched:
1. **Historical artifacts:** `2026-12-02-gemini-scoring-mathematical-models.md` (v1), `2026-12-02-gemini-scoring-mathematical-models-v2.md` (v2), and `SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4.1) remain intact.
2. **Settled Rev 4.1 rarity scope:** Enhancement-only weighting (`rar(t) >= 1.0`) applies **exclusively** to **complementarity (`⋈`)** and **shared positive interests (`⊙⁺`)**. Positive-interest rarity is **never** applied to **shared aversion (`⊙⁻`)** or **opposition (`⊖`)** (`rar_eff(t) = 1.0` there). Binary qualifying breadth (`MS`) and conditional weighted strength (`FS`), hierarchical leaf-to-parent propagation, and Favorite once/nonstacking (`fav ∈ {1.0, 1.25}`) are unchanged.
3. **Settled Rev 4.1 cap baseline:** The provisional rarity cap `C = 1.60` is preserved as the primary baseline, with explicit cap alternatives (`1.40`, `1.60`, `1.80`) and source-reliability ceilings (`ρ_T2 ∈ {0.50, 0.75, 1.00}`) reported transparently for owner review.
4. **Settled OI-8 and OI-9:** Already ruled in `INBOX/Clawdia.md` (`CHATGPT-2026-12-02-REV41-OI8-OI9`); **not reopened here**.
5. **Nonproduction scope:** Research, specification, and deterministic nonproduction tests only (`docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py`, 1,136 checks passing, 0 failing). Zero production code, UI, schema, migration, or deployment changes.

### 0.2 Distinction Between Owner-Ruled Directions and Unapproved Proposals

| Element | Status |
|---|---|
| Community / plausible-companion reference population preferred over general society | **Owner-directed (2026-12-02)** |
| Precedence: (1) mature FlexCapades skin stats → (2) relevant community stats (incl. FetLife) → (3) general-pop surveys → (4) unsupported → `1.0` | **Owner-directed (2026-12-02)** |
| Enhancement-only scope (`⋈` and `⊙⁺` only; no `⊙⁻` / `⊖` from positive-interest rarity); binary `MS`, conditional `FS`; Favorite once | **Owner-ruled (Rev 4 / 4.1)** |
| Exact rank-based formula (`Q1` vs `Q2` vs `Q3`), parameters (`γ = 1.5`, `q_ref = 0.50`, `m_r = 20`, `z_r = 1.645`), source factors (`ρ_T2`, `ρ_T3`) | **Unapproved proposal (candidates for owner review)** |
| Alias-hygiene rule (`η_map = 0` for non-synonymous proxies / collisions) and audited 4-synonym set | **Unapproved proposal** |
| Tier 1 maturity gates (`n_t >= 100`, thorough-cohort denominator `E2`, pipeline fixes) and source transition rule (Option A vs Option B) | **Unapproved proposal** |
| Revised `K2` two-part display gate (`C_ev >= 50%` and `|E_unc(P)| >= n_min_unc`) and `u` vs `ρ·u` scaling choice | **Unapproved proposal** |

---

## 1. Construct Taxonomy: Why Ranks Cannot Become Prevalences

A core failure of naive rarity engines — including the legacy O6 engine audited in §2.1 — is treating every numeric popularity field as an interchangeable estimate of "prevalence." Statistically, four distinct measurement constructs appear in or adjacent to FlexCapades and **must never be conflated or linearly averaged**:

| Construct | Mathematical Domain | What It Actually Measures | What It Does **NOT** Measure | Valid Statistical Use |
|---|---|---|---|---|
| **1. Population Prevalence (`p_t`)** | `p_t ∈ [0, 1]` (ratio scale with true `0`, true `1`, and explicit denominator `n_t`) | Fraction of a defined sampling frame meeting an explicit endorsement criterion (e.g., FlexCapades thorough-cohort positive rating `> 0` on topic `t`) | Enactment frequency, partner-level consent, or aversion rate (unless separately measured) | Binomial/Beta-Binomial shrinkage & log-odds rarity (`R1`) |
| **2. Ordinal Community Popularity / Rank (`q_t`)** | Empirical CDF mid-rank `q_t ∈ (0, 1)` (invariant under strictly increasing transforms) | Relative standing of topic `t` among mapped topics inside a community catalog (e.g., FetLife kink-tag ordering) | Absolute fraction of community members interested, prevalence difference between two tags, or absolute baseline of the median tag | Order-invariant rank-tail weighting (`Q1` / `Q2`) with explicit ordinal provenance |
| **3. Raw Platform Engagement Counts (`c_t`)** | `c_t ∈ ℤ_{>0}` (unbounded, unknown denominator, heavy-tailed) | Total users who clicked/listed a tag across platform history (includes inactive/abandoned accounts, bots, multiple accounts, UI-promoted tags, and synonym fragmentation) | Either true prevalence `k/N` (denominator `N` is unknown and non-stationary) or linear ratio of interest (`2c` is not twice the prevalence) | Input to ordinal mid-rank `q_t` after alias hygiene; **never** divide by an assumed `N` or min-max log-scale into fake prevalence |
| **4. General-Population & Domain Survey Constructs** | `p_t ∈ [0, 1]` with survey-specific item definition | Whatever the survey instrument actually asked: **fantasy** (Joyal et al. 2015, *J. Sex. Med.*), **lifetime behavior**, **desire**, or **civic issue salience** (Gallup/Pew in `poliscapades.json`) | Community-relative rarity among plausible companions; enactment willingness; or preference direction (issue salience ≠ policy stance!) | Tier 3 supplementary prevalence (`R1` with damped `ρ_T3`) **only** when construct matches positive interest; **excluded** when construct is salience/importance |

### 1.1 Proof That Rank-to-Prevalence Conversion Is Invalid Without Calibration Data

Let `c_1 < c_2 < ... < c_M` be raw engagement counts on an external community platform with unknown active-member denominator `N`, unknown multi-tag participation rate, and unknown UI discovery bias `b(t)`. Any deterministic map `p̂(t) = g(q_t)` (or `g(c_t)`) that outputs a number interpreted as prevalence commits an **unidentifiable scale assumption**: if platform growth or tag-picking behavior shifts every tag by a monotone transformation `c'_t = f(c_t)` (e.g., power-law growth or legacy account accumulation), the true prevalence distribution over the catalog can shift arbitrarily while every ordinal rank `q_t` remains identical (`Δq_t = 0`).

Conversely, an **order-invariant rank-tail weight** `u(q_t)` makes zero claim about absolute prevalence. It answers a strictly weaker, empirically defensible question: *"Among topics tracked in this community catalog, how far into the lower-popularity tail does topic `t` sit?"*

### 1.2 Empirical Proof That General-Society and Community Orderings Diverge

On the clean 5-topic overlap between live Joyal (2015) general-population fantasy rates and cleanly mapped FetLife counts in `app/data/skins/sexcapades.json`, the rank correlation is **negative** (`Spearman ρ = -0.2236`, `Kendall τ_b = -0.1195`):

| Topic | Joyal (2015) General-Society Fantasy | FetLife Count (2026-10-08) | FetLife Mid-Rank `q_t` (M=219) | Interpretation |
|---|---:|---:|---:|---|
| `Crossdressing` | `8.4%` | `333,467` | `0.8562` (top 15%) | Rare in general-society fantasy survey; **common** on FetLife |
| `Leather` | `27.0%` | `551,183` | `0.9429` (top 6%) | Moderate in Joyal composite; **mainstream** in kink community |
| `Latex` | `27.0%` | `435,270` | `0.9018` (top 10%) | Same Joyal composite; **mainstream** in kink community |
| `Lingerie` | `27.0%` | `1,991,601` | `0.9977` (#1 tag!) | Joyal clothing composite (`27%`); **#1 most common tag** on FetLife |
| `Facials` | `38.0%` | `305,648` | `0.8242` (top 18%) | Higher in Joyal than Lingerie; 6.5× smaller than Lingerie on FetLife |

This directly validates the owner's intuition: using Joyal's `8.4%` to award `Crossdressing` a large rarity boost (`1.4445` in v2) treats a top-15% kink-community staple as exotic among plausible kink exploration companions.

---

## 2. Codebase & Empirical Audit

All numbers below were computed directly against `main` (`app/data/skins/*.json`, `app/js/modules/02g-definitions-ratings.js`, `app/js/modules/02a-taxonomy-models.js`, `app/js/modules/03e1-mark-dialog.js`, `app/js/modules/03e1a-placard-sync.js`, `app/js/modules/05-compatibility.js`, `app/js/modules/06d3-profile-about.js`, `site-tree/get_stats.sh`, and `site-tree/public_html/hosted/api/*.php`) and are verified by `2026-12-02-gemini-v3-community-rarity-tests.py`.

### 2.1 Audit of Actual FetLife & O6 Source Semantics (`sexcapades.json`, `02g-definitions-ratings.js`)

#### A. What Is Actually Stored in `app/data/skins/sexcapades.json`
- **Catalog size:** `370` live topics (after taxonomy consolidation from legacy `403` IDs); `38` bundled sample profiles (`samples.*.payload.ratings`).
- **`popularity` block (`captured: "2026-10-08"`):**
  - `fetlife.values`: **`325`** tag-count entries (`324` distinct values; one exact tie at `70,488`; zero entries `<= 0`). Range: min **`6,375`** (`Retifism`), Q25 **`47,551`** (`Violence`), median **`104,230`** (`Female Humiliation`), Q75 **`223,141`** (`Switching`), max **`1,991,601`** (`Lingerie`) — a `312.4×` dynamic range.
  - `reddit.values` and `survey.values`: **both completely empty (`0` entries)**.
  - `fetlife.aliases`: **`128`** alias keys, of which `78` match current topic names verbatim, `2` differ only by case, and **`48` (`37.5%`) are orphaned/stale** remnants of pre-consolidation topic names.
- **`prevalence` block:** **`29`** entries total, of which **`9` are orphaned** on the live 370-topic catalog (including **both** Lehmiller entries!). Only **`20` entries (`5.4%` of catalog) match live topics, and 100% of those 20 come from Joyal et al. (2015)** (`n = 1,516`; only `13/370 = 3.5%` yield `u_R1 > 0`).

#### B. Four Severe Data-Integrity Defects in Legacy `02g` Alias & O6 Resolution

1. **`Math.max` alias overriding direct exact matches (`02g-definitions-ratings.js:273–285`):**
   `sxPeakPopularity` gathers the direct FetLife match *plus* all keys in `fetlife.aliases` and the hardcoded table `I`, then takes **`Math.max`**. On 6 live topics that already have an exact FetLife tag, an alias silently overwrites the direct count with a broader/different tag *(counts re-verified against live `2026-10-08` `sexcapades.json`, 2026-12-02 erratum per `YOBICHE-2026-12-02-V3-VERIFICATION`)*:
   - `Edging` (`481,316`) → overwritten by `Edge Play` (`570,643`) — *different practice!*
   - `Needle Play` (`113,922`) → overwritten by `Piercings` (`625,669`) — *5.5× inflation via body jewelry!*
   - `Body Modification` (`101,744`) → overwritten by `Tattoos` (`806,005`) — *7.9× inflation!*
   - `Chastity` (`224,811`) → overwritten by `Chastity Devices` (`495,575`)
   - `Facesitting` (`503,160`) → overwritten by `Face sitting/smothering` (`798,773`)
   - `Lactation` (`155,368`) → overwritten by `Breastfeeding` (`184,199`)

2. **Many-to-one alias collisions and semantic-proxy corruption (`36` shared FetLife keys):**
   Legacy `sxPeakPopularity` boosts apparent coverage from `215/370` (`58.1%`) to `271/370` (`73.2%`) by reusing **36 FetLife keys across 2–3 distinct FlexCapades topics** and substituting unrelated FetLife tags as semantic proxies:
   - `Bathroom Use Control` (`107,560`) is assigned to **`Watersports`**, **`Permission rituals`**, and **`Bathroom Use Control`**.
   - `Sex in the cemetery` (`153,192`) is assigned to **`Public Play`**.
   - `Trust` (`310,820`) is assigned to **`Solitude`**.
   - `Gorean Slave Positions` (`31,011`, bottom 18%!) is assigned to **`Formal etiquette`**.
   - `Clowns` (`24,356`, bottom 13%!) is assigned to **`Creature fantasy`**.
   - `Fetish Models` (`71,042`) is assigned to **`Private Media`** and **`Celebrity fantasy`**.
   - `Pin-Ups` (`94,036`) is assigned to **`Watching & being watched`**; `Tearing off Clothing` (`487,944`) is assigned to **`Dressing a partner`**.
   - Even among the **`12`** 1-to-1 legacy alias-only matches *(2026-12-02 erratum per `YOBICHE-2026-12-02-V3-VERIFICATION`: `Grooming rituals` shares `Depilation/Shaving` with `Depilation` via table `I`, while `Biting & scratching → Scratching` is 1-to-1)*, `9` are semantic proxies (`Penetration → Fucking Machines` `441k`, `Extreme endurance → Pain` `938k`, `Authority roles → FemDom` `566k`, `Protocols → 24/7` `244k`, `Swinging → Hotwife` `257k`, `Temperature → Wax` `227k`, `Discipline → Corporal Punishment` `107k`, `Spiritual play → Sex Magick` `83k`, `Biting & scratching → Scratching` `286k`), leaving `3` clean legacy-table lexical synonyms (`Crossdressing → Cross-Dressing`, `Seduction scenarios → Seduction`, `Clamps → Clamps and Clips`).
   - Adding **1 proposed spelling-fix synonym** (`Formicophilia → Formiphilia`, correcting a typo in the FetLife key; not present in legacy alias tables) brings the audited non-proxy additions to **4**, raising clean coverage from **`215/370` (`58.1%`)** to **`219/370` (`59.2%`)** with **zero** proxy distortion *(dropping `Formicophilia` gives `M = 218`, shifting shared topics by at most `|Δq| = 0.0044`, `|Δrar| = 0.0070` at `ρ_T2 = 0.75`; note also Clawdia's Rev 4.2 full-parse count of `382` topics including `parentTopics` yields the same `59.2%` share)*.

3. **Incompatible-scale linear averaging in O6 (`02g-definitions-ratings.js:287–335`):**
   Legacy `sxO6Blend` computes a weighted average across three incompatible scales and calls the result a "popularity/prevalence" score (`kinkiness = 1 - O6_pop`):
   - FetLife: `r_FL = (ln(1+c_t) - min_ln) / (max_ln - min_ln)` with weight **`w_FL = 0.5 * ln(1 + c_t)`** — which assigns *higher statistical authority* to popular tags (`w = 7.25` for `Lingerie`) than rare tags (`w = 4.38` for `Retifism`), even though both come from the same snapshot!
   - Joyal survey: raw `pct / 100` with weight `ln(1516) = 7.324`.
   - `SX_O6_PRIORS.byId`: `403` hand-authored legacy IDs in **5 discrete editorial bands** (`0.55` [113], `0.35` [201], `0.175` [69], `0.095` [17], `0.03` [3]) with weight `0.5 * ln(5) = 0.805` — **zero empirical provenance**.
   - **Concrete distortion verified in test script (Section A):** `Lingerie` (#1 FetLife tag at `1,991,601`, `r_FL = 1.000`) gets dragged down to `O6_pop = 0.6289` (`O6_kink = 0.3711`) by Joyal's `27%` clothing composite; `Public Play` (`82%` in Joyal) gets dragged down to `0.6917` via `Sex in the cemetery`; and `Formicophilia` (unmapped in legacy because `Formiphilia` wasn't aliased) falls back purely to an unbacked editorial prior `0.0300` (`O6_kink = 0.9700`).

4. **One reusable asset in `02g`:** `sxGateCommunitySnapshot` (`02g-definitions-ratings.js:101–165`) already implements a clean gating skeleton (validates `captured` timestamp, `sampleSize`/`source`, rejects failed-import payloads). That gating concept should be preserved and tightened into the Tier 1 Maturity Gate (§2.2).

#### C. Cross-Skin Inventory Across All 25 Skins (`app/data/skins/*.json`)
- **`sexcapades.json` (1/25):** `370` topics; `215` direct (`219` audited) FetLife tags; `20` live Joyal survey entries; `38` samples.
- **`poliscapades.json` (1/25):** `111` topics; `13` per-topic Gallup/Pew entries — **all measure civic issue *salience* ("top problem / priority"), NOT directional preference prevalence**. Treating issue salience as rarity would conflate "voters talk about this" with "people agree with this stance." **Not eligible** for Tier 3 preference rarity.
- **Other 23 skins (23/25):** `0` per-topic prevalence or popularity counts (some store external community URLs, none store empirical counts). Under the Tier 4 rule, all 23 skins default cleanly to **`rar(t) = 1.0`** until either Tier 1 FlexCapades self-collected skin statistics mature or an audited domain-relevant community dataset is bundled.

---

### 2.2 Audit of the Self-Collected Statistics Pipeline (`collect.php`, `histogram.php`, `06d3`, `05`, `02a`)

Inspection of the live PHP endpoints (`site-tree/public_html/hosted/api/{collect,histogram,completion,rung_times}.php`), client telemetry (`02a-taxonomy-models.js`, `06d3-profile-about.js`, `05-compatibility.js`, `03e1-mark-dialog.js`), and reporting script (`site-tree/get_stats.sh`) uncovered **10 concrete defects** that currently disqualify the pipeline from Tier 1 use until remediated:

| # | Defect | Exact Code Evidence | Statistical / Security Impact | Required Remediation Before Tier 1 Eligibility |
|---|---|---|---|---|
| **1** | **Wire-format break + byte overflow** | `06d3-profile-about.js:37` sends `sxSurveyShareToken()` (`05-compatibility.js:698–714`, Base64URL binary `"SX\x01..."`), while `histogram.php:45–63` runs `json_decode($row['ratings'], true)`. Also `Uint8Array` packs topic index `n` and `r.length/3` into **single bytes (mod 256)**! *(2026-12-02 erratum: column name is `ratings`, not `survey_data`, and no quickstart path writes to `surveys` — in practice `histogram.php` parsed nothing at all, more severe than first stated. Owner subsequently ordered blocker fix landed on `main`, queued for deploy.)* | **100% of main-app submissions are silently skipped** by `histogram.php`. Topics `>= 256` (114 of 370 Sexcapades topics!) and profiles with `> 255` rated topics wrap around mod 256. | Replace binary survey-telemetry payload with versioned JSON keyed by stable canonical `topic_id` (not positional index), supporting scalar, bidirectional `{give, receive}`, and multi-pole stance ratings. |
| **2** | **Duplicate-row / clobber / loss bug** | `collect.php:142–150` creates `surveys` with `profile_uuid`, so the migration guard `if (!in_array('profile_uuid', $surveyCols))` (`191–195`) **never executes on fresh DBs**, leaving `idx_surveys_profile_uuid` uncreated! Meanwhile `06d3-profile-about.js` never sends `profile_uuid`. *(2026-12-02 erratum per YoBiche SQLite replication: without the index, `ON CONFLICT(profile_uuid)` raises a SQLite error and the `DELETE + INSERT` fallback deletes the just-written browser row — observed failure mode is data loss/error rather than 2 duplicate rows; same-browser multi-profile clobber confirmed.)* | On fresh DBs, submissions with `profile_uuid` hit constraint-error / row loss rather than clean upsert. Without `profile_uuid`, multiple profiles in one browser overwrite one row, while one user across devices creates duplicate rows. | Single-row upsert keyed on `profile_uuid` (cleaning up legacy duplicates and preserving `created_at`) + index creation outside the column-existence guard; send stable per-profile UUID from the client. |
| **3** | **Missing skin isolation** | `surveys` table (`collect.php:142`) has no `skin_id` column; `histogram.php` aggregates across all skins; `03e1-mark-dialog.js:328` hardcodes `https://sexcapades.io/hosted/api/histogram.php`; `PREFIX_TO_SKIN` (`collect.php`) maps only 22 skins (missing `sage`, `discourse`, `metaindaba`). | Cross-skin contamination whenever another skin submits survey telemetry; topic-ID collisions corrupt counts. | Add non-null `skin` + `catalog_total` columns to `surveys`, enforce strict `WHERE skin = ?` in aggregation, and route via skin-aware API config. |
| **4** | **No dev-host / QA-fleet exclusion** | `06d3-profile-about.js` (`sxSendConsentedSurvey`, noted at `02a-taxonomy-models.js:399`) is unguarded on non-prod hosts (including `localhost`/staging) and sends no `utm_source`; `collect.php:236` lacks `events`'s `utm_source NOT LIKE 'fleet%'` filter *(note: navigation analytics `sxSendAnalytics` at `02a:443–444` is separately host-guarded)*. | Local testing, staging runs, and QA fleet bots pollute the production `surveys` table. | Block `localhost`/non-prod hosts by default (opt-in dev flag), tag environment/fleet provenance, and exclude test/fleet cohorts from Tier 1 snapshots. |
| **5** | **Flank double-counting & halved k-anonymity** | `histogram.php:52–62` increments `$total` separately for `give` and `receive` (`$total += 2` per respondent), checking `$total >= 20` (`$MIN_RATINGS = 20`). | **10 respondents** pass a `20`-observation k-anonymity threshold, and giver/receiver prevalence is silently conflated into one distorted count. | Count **unique respondents** (`1` per profile per topic) for k-anonymity (`k_min >= 30`, Tier 1 maturity `n_t >= 100`) and store positive-interest `max(give, receive) > 0` separately from directional role statistics. |
| **6** | **Missing `marks` column & MNAR denominator bias** | `histogram.php` references a `marks` column `collect.php` never creates, and `sxSendConsentedSurvey` strips marks (`includeMarks: false`). Furthermore, users rate topics they feel strongly about first (Missing Not At Random). | Limit marks cannot be cleanly separated from numeric ratings, and naive conditional denominators (`E1: k_t / n_rated(t)`) inflate niche prevalence. In our `[SYNTHETIC seed=20261202]` simulation (true `p = 0.120`, `N = 400`), **`E1` yields `p̂ = 0.2244` (`+10.4pp` upward bias)**, while **`E2` (thorough cohort `>= 50%` catalog rated) yields `p̂ = 0.1571` (`+3.7pp` bias)**. | Persist explicit numeric-vs-Limit indicator (without storing free-text notes!); compute Tier 1 prevalence over the **thorough-rater cohort (`E2`: profiles with `>= 50%` of skin catalog charted)** and report exposure rate `r_exp(t) = n_t / N_cohort`. |
| **7** | **No `created_at` or cohort / drift tracking** | `surveys` stores only `updated_at` (overwritten on every upsert). | Impossible to detect cohort drift, campaign influxes, or longitudinal stability across epochs. | Store `first_seen_epoch` and `updated_at`, and build immutable versioned **epoch snapshots** (`epoch_id`, `captured_at`, `cohort_rule`, `n_profiles`). |
| **8** | **Privacy & quasi-identifier uniqueness** | Storing full high-dimensional rating vectors indefinitely in SQLite creates unique behavioral fingerprints; un-noised exact counts at `n=20` (and `n=5` in `rung_times.php`) are vulnerable to differencing attacks. | Re-identification / membership inference risk if DB leaks or two sequential histograms differ by 1 respondent. | Separate consent for aggregate contribution; discard or aggregate-and-purge raw vectors on a rolling retention window; publish **frozen epoch snapshots** only (no live per-request un-noised diffs) with `k_min >= 30` (and optional bounded Laplace/rounding quantization `0.5%` steps). |
| **9** | **Zero anti-gaming / Sybil defense** | `collect.php` accepts arbitrary client-generated UUIDs up to 50 KB with zero rate limiting, session-maturity check, or schema validation. | A single scripted client can fabricate 500 profiles in seconds to manipulate rarity weights or boost `K2`. | Add server-side per-IP/subnet rate limits, schema & topic-ID validation, minimum interaction/completion dwell heuristics (discarding instant-burst dumps), and anomaly detection before publishing an epoch snapshot. |
| **10** | **Closed-loop endogeneity / feedback loops** | `02g-definitions-ratings.js:443` *(2026-12-02 erratum: previously cited `:435`)* sorts/surfaces topics by popularity; rarity boosts and `K2` displays further change which topics users see and rate *(note: self-collected rarity is not yet wired into that sort)*. | Popular topics get more ratings; newly labeled "rare" topics attract curiosity ratings, causing oscillation and self-reinforcing drift. | Freeze rarity weights per **epoch** (e.g., quarterly/manual sign-off), never update live per submission; track `sort_order_at_rating` / exposure cohort; cap epoch-to-epoch weight delta (`|Δu| <= 0.10` per epoch) or apply EWMA damping across epochs. |

*(Additional housekeeping defect noted in audit: `completion.php` and `rung_times.php` hardcode `$TOPIC_TOTAL = 404`, which is stale even for Sexcapades `370` and invalid for all other 24 skins.)*

#### Tier 1 Maturity Gate Checklist (Required Before Any Skin Switches to Tier 1)
A skin's self-collected epoch snapshot qualifies as **Tier 1 (Preferred)** if and only if **all** of the following hold:
1. Pipeline defects #1–#10 above are resolved and verified.
2. Snapshot is frozen, versioned, skin-isolated, and audited (zero dev/localhost/fleet contamination).
3. Skin thorough-cohort size meets `N_cohort >= 200` unique deduplicated profiles (each having `>= 50%` of the skin's catalog charted).
4. Per-topic effective denominator in the thorough cohort meets **`n_t >= 100`** (under Option A switch) or enters the transition ramp at **`n_t >= 30`** (under Option B), with exposure rate `r_exp(t) = n_t / N_cohort >= 0.40`.
5. Limits are excluded from the positive-interest numerator `k_t` and handled consistently with Rev 4.1 (`k_t` counts unique thorough-cohort respondents with positive interest `p+(t) > 0`; denominator `n_t` counts unique thorough-cohort respondents who explicitly charted topic `t` numerically or as a Limit — see §3.1 for denominator convention).

---

## 3. Precedence Hierarchy & Dual Mathematical Models

### 3.1 Four-Tier Evidence Precedence & Provenance Metadata

Every topic `t` in skin `S` resolves its unusualness `u(t) ∈ [0, 1)` and rarity weight `rar(t) ∈ [1, C]` from the **highest eligible tier** in a transparent, per-topic receipt:

| Tier | Evidence Class | Construct | Estimator | Provisional Source Factor `ρ_src` | Effective Ceiling at `C = 1.60` |
|---|---|---|---|---:|---:|
| **Tier 1 (Preferred)** | Mature FlexCapades self-collected skin statistics (epoch snapshot passing §2.2 gates) | True skin-community prevalence `(k_t, n_t)` | **`R1`** (Empirical-Bayes Log-Odds Tanh) | `ρ_T1 = 1.00` | `1.60` |
| **Tier 2 (Provisional)** | Audited domain-relevant community statistics (e.g., FetLife tag counts for Sexcapades) | Ordinal popularity / mid-rank `q_t` | **`Q1`** (Conservative Half-Rank Power Tail) | `ρ_T2 = 0.75` *(alt: `1.00` or `0.50`)* | `1.45` *(alt: `1.60` / `1.30`)* |
| **Tier 3 (Supplementary)** | Credible general-population surveys matching positive-interest construct (e.g., Joyal 2015) | General-society prevalence `(k_t, n_t)` | **`R1`** (Empirical-Bayes Log-Odds Tanh) | `ρ_T3 = 0.50` *(alt: `0.25` or `0.00`)* | `1.30` *(alt: `1.15` / `1.00`)* |
| **Tier 4 (Fallback)** | Unmapped topics, failed-alias proxies (`η_map = 0`), non-matching constructs (salience), or editorial priors (`SX_O6_PRIORS`) | None / unverified | Identity (`u(t) = 0`) | `0` | **`1.00`** (ordinary weight) |

**Unified Rarity Formula:**
$$\operatorname{rar}(t) = 1 + (C - 1)\,\rho_{\text{src}}(t)\,\eta_{\text{map}}(t)\,u(t), \qquad C = 1.60 \text{ (provisional)}$$

where:
- `u(t) ∈ [0, 1)` is the tier-appropriate dimensionless unusualness score (`R1` for Tier 1 / Tier 3; `Q1` for Tier 2).
- `ρ_src(t) ∈ [0, 1]` reflects **reference-population fidelity & construct reliability**, ensuring provisional external community data (`0.75`) and general-society fallback (`0.50`) stay conservatively below mature FlexCapades skin prevalence (`1.00`) unless the owner chooses `ρ_T2 = 1.00`.
- **`η_map(t) ∈ {0, 1}`** is the **mapping-hygiene gate** (no arbitrary fuzzy partial credit):
  - `η_map = 1.0` for **exact normalized name match** (`215` Sexcapades topics) OR **audited 1-to-1 lexical synonym / spelling fix** referencing an unused external key (`+4` topics: `Crossdressing`, `Seduction scenarios`, `Clamps`, `Formicophilia`).
  - `η_map = 0.0` for **many-to-one colliding aliases** and **semantic proxy substitutions** (`Bathroom Use Control → Watersports`, `Sex in the cemetery → Public Play`, `Gorean Slave Positions → Formal etiquette`, `Clowns → Creature fantasy`, etc.). Those topics fall through cleanly to Tier 3 or Tier 4 (`1.00`) instead of inheriting fabricated rarity.
- **Composite aliases rule:** If a single FlexCapades topic genuinely decomposes into multiple disjoint external tags (no overlap with any other FlexCapades topic), taking `Math.max` or summing counts violates unknown-overlap set union (`|A ∪ B| <= |A| + |B|`). Therefore, **composite multi-tag aggregation is disallowed** for Tier 2 unless the owner explicitly audits a 1-to-1 primary canonical tag; when a topic has a direct match, **direct always beats alias** (eliminating all 6 legacy upward overrides).

---

### 3.2 Prevalence-Based Weighting `R1` (Tier 1 & Tier 3)

Preserved directly from v2 (`2026-12-02-gemini-scoring-mathematical-models-v2.md` §1), using Empirical-Bayes Beta-Binomial shrinkage toward the neutral reference `p_ref = 0.50` plus a conservative one-sided upper bound:

$$\tilde{p}_t = \frac{k_t + m\,p_{\text{ref}}}{n_t + m}, \qquad p_t^{\text{upper}} = \min\!\left(p_{\text{ref}},\; \tilde{p}_t + z\,\sqrt{\frac{\tilde{p}_t(1-\tilde{p}_t)}{n_t + m}}\right)$$

$$u_{R1}(t) = \tanh\!\left(\frac{\max\!\left(0,\;\operatorname{logit}(p_{\text{ref}}) - \operatorname{logit}(p_t^{\text{upper}})\right)}{s}\right) \in [0, 1)$$

Provisional parameters (unchanged from v2): `p_ref = 0.50`, `m = 50`, `z = 1.645` (one-sided 95%), `s = 2.2`.
- **Tier 1 denominator definition (`E2` thorough cohort):** `n_t` = unique thorough-cohort profiles (`>= 50%` catalog charted) that charted topic `t` (numeric rating or Limit); `k_t` = unique thorough-cohort profiles with positive interest `p+(t) > 0` (excluding Limits). Treating Limits as non-positive in the prevalence denominator ensures topics that many people reject as hard limits are not miscounted as "universally desired" (`k/n` stays honest), while unrated topics remain missing rather than assumed zero.

---

### 3.3 Rank-Based Weighting Candidates `Q1`, `Q2`, `Q3` (Tier 2 Community Ordinal Data)

Let `M` be the number of skin topics with clean (`η_map = 1`) external community counts `c_1, ..., c_M > 0`. Define the **mid-rank empirical CDF quantile** (handling ties symmetrically):

$$q_t = \frac{|\{j : c_j < c_t\}| + \tfrac{1}{2}|\{j : c_j = c_t\}|}{M} \;\in\; \left[\frac{1}{2M},\; 1 - \frac{1}{2M}\right]$$

Because sparse community mappings (small `M`) carry greater rank-placement uncertainty, define the **conservative upper quantile bound** shrinking toward the catalog median `q_ref = 0.50` (provisional `m_r = 20`, `z_r = 1.645`):

$$q_t^{\text{upper}} = \min\!\left(q_{\text{ref}},\; q_t + z_r\,\sqrt{\frac{q_t(1-q_t)}{M + m_r}}\right)$$

We compare three candidate unusualness transforms `u(t) ∈ [0, 1)`:

1. **Candidate `Q1` (Recommended) — Conservative Half-Rank Power Tail:**
   $$u_{Q1}(t) = \left(\frac{\max\!\left(0,\; q_{\text{ref}} - q_t^{\text{upper}}\right)}{q_{\text{ref}}}\right)^{\gamma}, \qquad \gamma = 1.5 \text{ (provisional)}$$
2. **Candidate `Q2` — Conservative Quantile Log-Odds Tanh:**
   $$u_{Q2}(t) = \tanh\!\left(\frac{\max\!\left(0,\;\operatorname{logit}(q_{\text{ref}}) - \operatorname{logit}(q_t^{\text{upper}})\right)}{s_r}\right), \qquad s_r = 2.2$$
3. **Candidate `Q3` (Cardinal Benchmark — Not Recommended) — Robust Log-Count MAD Z-Score Tanh:**
   $$u_{Q3}(t) = \tanh\!\left(\frac{\max\!\left(0,\; \frac{\operatorname{med}(\ln c) - \ln c_t}{1.4826\,\operatorname{MAD}(\ln c)} - \delta_z\right)}{s_z}\right), \qquad \delta_z = 0.25,\; s_z = 2.0$$

#### Formal Mathematical Properties (Verified in Section B of Test Suite)

| Property | `Q1` (Recommended) | `Q2` | `Q3` (Benchmark) |
|---|---|---|---|
| **Strict bounds `u ∈ [0, 1)`, `rar ∈ [1, 1+(C-1)ρ]`** | **Yes** (`q_upper >= 1/(2M) > 0 ⇒ u < 1`) | **Yes** | **Yes** |
| **Monotonicity** (`c_a <= c_b ⇒ u(a) >= u(b)`) | **Yes** (exact) | **Yes** (exact) | **Yes** |
| **Zero boost at/above median (`q_t >= 0.50`)** | **Yes** (`u = 0`, `rar = 1.0`) | **Yes** (`u = 0`, `rar = 1.0`) | Only above `med - 0.25·MAD` |
| **Strict order-isomorphism invariance** (`c → 10c`, `c → c²`, `c → ln(1+c)`) | **Exact (`max |Δq| = 0.0`)** | **Exact (`max |Δq| = 0.0`)** | **No!** Shifts by `0.0687` on `M = 215` (`0.0702` on `M = 219`) under `ln(1+c)` |
| **Smoothness at median boundary `q_upper = 0.50⁻`** | **`C¹` smooth (`left slope = 0`, exact)** | **`C⁰` kink (`left slope = 4/s_r = 1.8182`)** | `C⁰` kink at deadband |
| **Sparse-catalog conservatism** (bottom topic `q = 1/(2M)`) | `M=5: u=0.4678` (`1.2105`) → `M=215: u=0.9776` (`1.4399`) | `M=5: u=0.5607` (`1.2523`) → `M=215: u=0.9767` (`1.4395`) | No catalog-size shrinkage |
| **No fake prevalence claim** | Purely ordinal tail depth | Purely ordinal tail depth | Assumes log-count symmetry |

**Why `Q1` wins over `Q2` and `Q3`:**
- `Q1` and `Q2` have **exact `1.0000` Spearman rank agreement** on Sexcapades (`M = 215`), and both are strictly invariant to monotone platform-growth distortions (`max |Δq| = 0`).
- `Q1` is strictly superior to `Q2` around the median (`q_upper → 0.50⁻`): for `γ = 1.5 > 1`, `Q1`'s left derivative is `0` (`C¹` smooth — no cliff where a rank-49% topic suddenly jumps), whereas `Q2` has a sharp corner of slope `4 / 2.2 = 1.8182`. `Q1` also shrinks slightly more conservatively on very sparse catalogs (`M = 5`: `u = 0.4678` vs `Q2`'s `0.5607`).
- `Q3` fails order-isomorphism invariance (`0.0687` drift on `M = 215`, `0.0702` on `M = 219` under `ln(1+c)`), depends on log-count skewness, and lacks catalog-size `M` uncertainty shrinkage.

---

### 3.4 Empirical Diagnostic Table (Sexcapades, Audited `M = 219` + Tier 3 Joyal Fallback)

Over the 370-topic Sexcapades catalog:
- **Strict Direct (`M = 215`, `58.1%`):** `96` topics (`25.9%` of catalog) have `u_Q1 > 0`; at `ρ_T2 = 0.75`, max `rar = 1.4399`, median among enhanced topics `= 1.1423` (at `ρ_T2 = 1.00`, max `1.5866`).
- **Audited Direct + 4 Lexical Synonyms (`M = 219`, `59.2%`):** `98` topics (`26.5%` of catalog) have `u_Q1 > 0`; at `ρ_T2 = 0.75`, max `rar = 1.4401`, median among enhanced topics `= 1.1422` (at `ρ_T2 = 1.00`, max `1.5868`).
- **Full Waterfall (`T2*` + `T3` Joyal fallback on unmapped live topics):** `234/370` (`63.2%`) covered; `106/370` (`28.6%`) have `u > 0`.

| Topic | Tier | FetLife Count | `q_t` | `q_upper` | `Q1 (ρ=0.75)` | `Q1 (ρ=1.00)` | `Q2 (ρ=0.75)` | `Q3 (ρ=0.75)` | v2 `R1` (Joyal) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `Retifism` | T2 | `6,375` | `0.0023` | `0.0074` | **`1.4401`** | `1.5868` | `1.4397` | `1.3500` | `1.0000` |
| `Klismaphilia` | T2 | `8,371` | `0.0068` | `0.0156` | **`1.4291`** | `1.5721` | `1.4297` | `1.3276` | `1.0000` |
| `Fish Hooks` | T2 | `10,328` | `0.0114` | `0.0227` | **`1.4197`** | `1.5596` | `1.4215` | `1.3076` | `1.0000` |
| `Cell Popping` | T2 | `13,097` | `0.0251` | `0.0418` | **`1.3948`** | `1.5264` | `1.4007` | `1.2817` | `1.0000` |
| `Gor` | T2 | `13,203` | `0.0297` | `0.0477` | **`1.3871`** | `1.5162` | `1.3944` | `1.2808` | `1.0000` |
| `Formicophilia` | T2* | `14,392` | `0.0342` | `0.0536` | **`1.3796`** | `1.5062` | `1.3884` | `1.2705` | `1.0000` |
| `Clowns` | T2 | `24,356` | `0.1301` | `0.1659` | **`1.2458`** | `1.3277` | `1.2815` | `1.1980` | `1.0000` |
| `Bathroom Use Control` | T2 | `107,560` | `0.5320` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.0000` |
| `Vampires` | T2 | `131,864` | `0.6187` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.0000` |
| `Watersports` | T3 | *unmapped* | — | — | **`1.2353`** | `1.4707`† | `1.2353` | `1.2353` | `1.4707` |
| `Crossdressing` | T2* | `333,467` | `0.8562` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.4445` |
| `Latex` | T2 | `435,270` | `0.9018` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.2248` |
| `Edging` | T2 | `481,316` | `0.9201` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.0000` |
| `Leather` | T2 | `551,183` | `0.9429` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.2248` |
| `Public Play` | T3 | *unmapped* | — | — | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.0000` |
| `Lingerie` | T2 | `1,991,601` | `0.9977` | `0.5000` | **`1.0000`** | `1.0000` | `1.0000` | `1.0000` | `1.2248` |

*Notes: `T2*` denotes one of the 4 audited 1-to-1 lexical synonyms (`Crossdressing`, `Formicophilia`, `Clamps`, `Seduction scenarios`). †For `Watersports` (Tier 3 Joyal fallback `6.4%`, `n=1516`), `1.2353` uses `ρ_T3 = 0.50` while `1.4707` is undamped `ρ_T3 = 1.00`. Notice how `Crossdressing`, `Latex`, `Leather`, and `Lingerie` drop cleanly to `1.0000` under community-relative evidence, while genuinely rare community kinks (`Retifism`, `Klismaphilia`, `Fish Hooks`, `Formicophilia`, `Clowns`) gain bounded recognition.*

---

### 3.5 Parameter Sensitivity & Cap Alternatives (Section D of Test Suite)

1. **Shape exponent `γ` (`ρ_T2 = 0.75`, `C = 1.60`, `q_ref = 0.50`):**
   - `γ = 1.0` (linear): `Retifism = 1.4434`, `Formicophilia = 1.4018`, `Clowns = 1.3007` (loses `C¹` smoothness at median).
   - **`γ = 1.5` (recommended):** `Retifism = 1.4401`, `Formicophilia = 1.3796`, `Clowns = 1.2458` (smooth ramp, concentrates boost on genuinely rare lower quartile).
   - `γ = 2.0` (quadratic): `Retifism = 1.4368`, `Formicophilia = 1.3587`, `Clowns = 1.2009` (steeper concentration in bottom decile).
2. **Median anchor `q_ref` (`γ = 1.5`, `ρ_T2 = 0.75`, `C = 1.60`):**
   - `q_ref = 0.40`: `76/219` topics enhanced (`Clowns = 1.2014`).
   - **`q_ref = 0.50` (recommended):** `98/219` topics enhanced (`Clowns = 1.2458`); clean semantic meaning ("rarer than the community catalog median").
   - `q_ref = 0.60`: `120/219` topics enhanced (already gives `Bathroom Use Control` at `q = 0.5320` a tiny `1.0018` boost — too loose).
3. **Cap `C` × Tier 2 reliability `ρ_T2` grid (`Retifism` / `Clowns`):**

| Cap `C` | `ρ_T2 = 0.50` (ceil `1+(C-1)/2`) | `ρ_T2 = 0.75` (recommended) | `ρ_T2 = 1.00` (full cap) |
|---:|---|---|---|
| **`1.40`** | ceil `1.20` (`1.1956` / `1.1092`) | ceil `1.30` (`1.2934` / `1.1638`) | ceil `1.40` (`1.3912` / `1.2184`) |
| **`1.60` (Rev 4.1 baseline)** | ceil `1.30` (`1.2934` / `1.1638`) | **ceil `1.45` (`1.4401` / `1.2458`)** | ceil `1.60` (`1.5868` / `1.3277`) |
| **`1.80`** | ceil `1.40` (`1.3912` / `1.2184`) | ceil `1.60` (`1.5868` / `1.3277`) | ceil `1.80` (`1.7824` / `1.4369`) |

---

### 3.6 Source Transitions: Tier 2/3 → Tier 1 Self-Collected Prevalence (Section E of Test Suite)

When a skin's Tier 1 self-collected pipeline passes §2.2 maturity gates and accumulates thorough-cohort observations `n_t`, two transition architectures are mathematically clean (never mixing raw counts with ranks — both operate exclusively on dimensionless unusualness `u ∈ [0, 1)` across **frozen versioned epochs**):

- **Option A (Recommended for provenance clarity) — Epoch-Versioned Precedence Switch at `n_t >= 100`:**
  - While `n_t < 100`, topic `t` uses its highest fallback tier (`T2` or `T3`). Once `n_t >= 100` in a published epoch snapshot, topic `t` switches cleanly to `T1` (`R1`, `ρ_T1 = 1.00`).
  - *Pros:* Every topic receipt names **one** unambiguous source (`Tier 1 FlexCapades` vs `Tier 2 FetLife`), never a hybrid.
  - *Tradeoff:* At the exact epoch crossing `n_t = 100`, `Retifism` (`p_T1 = 4%`) temporarily dips from `1.440` (T2) to `1.281` (T1, due to `m = 50` shrinkage at `n = 100`) before rising smoothly to `1.374` (`n = 200`) and `1.455` (`n = 500`).
- **Option B — Epoch Linear Ramp Blend on Dimensionless `u_eff` over `n_t ∈ [30, 200]`:**
  - `λ(n_t) = clip((n_t - 30) / 170, 0, 1)`, `u_eff = λ · u_T1 + (1 - λ) · ρ_fb · u_fb`.
  - *Pros:* Smooth trajectory with zero jump (`Retifism`: `1.440 → 1.409 [n=50] → 1.375 [n=100] → 1.368 [n=150] → 1.374 [n=200] → 1.455 [n=500]`; `Watersports`: `1.235 → 1.222 → 1.227 → 1.254 → 1.292 → 1.359`).
  - *Tradeoff:* Intermediate epochs (`30 <= n_t < 200`) carry a composite provenance label ("blended FlexCapades + provisional community").

We surface **Option A vs. Option B** explicitly as an owner conceptual choice in §7.

---

## 4. Cross-Skin Applicability (All 25 Skins)

The four-tier framework generalizes cleanly to all 25 FlexCapades skins without fabricating rarity or conflating non-preference constructs:

| Skin Group | Count | Current Evidence Tier | Rarity Behavior Today | Path to Rarity Enhancement |
|---|---:|---|---|---|
| **Sexcapades** | 1 | Tier 2 (`219/370` audited FetLife) + Tier 3 (`15` unmapped Joyal) | Bounded `Q1` (`ρ_T2 = 0.75`) on `219` topics; `R1` (`ρ_T3 = 0.50`) on `15` unmapped live Joyal topics; `1.00` on `136` unbacked topics | Upgrades per-topic to Tier 1 `R1` once §2.2 pipeline fixes & maturity gates pass |
| **Poliscapades** | 1 | Tier 4 (`1.00` on all `111` topics) | Ordinary `1.00` — the 13 Gallup/Pew fields measure **civic issue salience**, not preference prevalence, so they are **ineligible** | Tier 1 FlexCapades skin stats once mature, or audited stance-prevalence polling matching exact directional poles |
| **All other skins** (Food, Music, Lifestyle, Stance/Debate, etc.) | 23 | Tier 4 (`1.00` on all topics) | Ordinary `1.00` — zero false precision, zero invented priors | Tier 1 FlexCapades skin stats once mature, OR an audited domain-relevant Tier 2 community ordinal dataset (`η_map = 1` strict mapping) |

**Hierarchical propagation:** Unchanged from Rev 4.1 — rarity weights are defined at leaves (`rar(t) >= 1.0`) and propagate upward through category shares using the existing `MS`/`FS` aggregation rules, without re-multiplying at parent levels.

---

## 5. `K2` Kinkiness Reassessment Under Community-Relative Evidence

### 5.1 Formula & Preservation of Rev 4.1 Invariants

We retain the exact Rev 4.1 / v2 `K2` (Uncommon-Catalog Bounded Intensity) formula over the set of numerically charted uncommon topics `E_unc(P) = {t ∈ R_P \ L_P : u(t) > 0}`:

$$K_2(P) = 100 \cdot \frac{\sum_{t \in E_{\text{unc}}(P)} h(t)\,p^+(t)\,u(t)}{\sum_{t \in E_{\text{unc}}(P)} h(t)} \;\in\; [0, 100]$$

where `p+(t) = max(0, r_P(t)) / 100 ∈ [0, 1]` (`max(give, receive)` for bidirectional topics), `h(t)` is the structural topic share weight (`1.0` for uniform topic weighting), and `L_P` is the set of Limit-marked topics (excluded from `E_unc(P)` while still counting toward Charted completion).

**Verified invariants (Section G of test suite — 100% passing):**
1. **No cancellation at maximum positive interest:** Because `u(t)` is in the numerator only (NOT the denominator), **`Rare-Only (+100 × 5)` scores `93.45%`** while **`Mod-Only (+100 × 5)` scores `33.11%`** (a `+60.34pp` separation).
2. **Zero dilution by common interests in BOTH senses:** On `Broad Kinkster` (`37.38%`), raising 10 already-rated common topics from `0 → +80` gives **`37.38%` (`Δ = 0`)**, and newly rating 10 additional common topics at `+80` gives **`37.38%` (`Δ = 0`)**.
3. **Limits excluded from numeric `K2`:** Marking 1 of `Rare-Only`'s 5 uncommon topics as a Limit reduces `|E_unc|` from `5` to `4` (blocking display at `n_min_unc = 5`), while retaining Charted completion credit.
4. **Aversion never boosts `K2`:** `All-Averse (-80 × 10)` yields **`0.00%`**; Favorite, Tried, and Heat never enter `K2`.
5. **Alias hygiene is mandatory for `K2`:** On a `[SYNTHETIC]` profile rating 7 proxy-vulnerable topics at `+100` (`Bathroom Use Control`, `Watersports`, `Permission rituals`, `Public Play`, `Solitude`, `Formal etiquette`, `Creature fantasy`), **Audited `M = 219` correctly returns `unavailable` (`|E_unc| = 0`)**, whereas **Legacy `M = 271` fabricates 2 spurious `E_unc` topics** (`Formal etiquette → Gorean Slave Positions`, `Creature fantasy → Clowns`) yielding a **raw ungated `K2 = 55.91%`** *(which the `n_min_unc >= 5` display gate blocks when alone, but which corrupts displayed scores whenever combined with `>= 3` legitimate uncommon topics — as demonstrated on `Dominant` below, where legacy aliases push `n` from `4` blocked to `6` displayed at `11.1%`)*.

### 5.2 Scale-Consistency Question for `K2`: Raw `u(t)` vs. Source-Damped `ρ_src · u(t)`

Under Tier 2 community evidence (`ρ_T2 = 0.75`), two conventions exist for feeding unusualness into `K2`:
- **Option K-A (Recommended for provisional display): Raw `u(t)` in `K2`, with an explicit `provisional (community-relative)` badge.** `Rare-Only (+100 × 5)` spans the intuitive `[0, 100]` scale (`93.45%`), and `K2` does not artificially cap at `75%` simply because Tier 2 is provisional. Provenance and uncertainty are communicated honestly by the display badge and coverage receipt rather than compressing the numeric scale.
- **Option K-B: Source-damped `ρ_src · u(t)` in `K2`.** Scales `K2` linearly by `0.75` (`Rare-Only` becomes `70.09%`; 38-sample max drops from `44.4%` to `33.3%`). Guarantees exact scale coupling with pairwise `rar(t)`, but creates a confusing jump when a skin transitions from Tier 2 (`ρ = 0.75`) to Tier 1 (`ρ = 1.00`).

We flag **Option K-A vs. Option K-B** for owner confirmation in §7.

### 5.3 Viability & Empirical Behavior on the 38 Bundled Samples (Test Instruments Only)

> **Non-evidence notice:** The 38 bundled sample profiles in `sexcapades.json` are authored personas used **strictly as nonproduction test instruments** to test `K2` gate behavior — **never** as population prevalence evidence.

| Evidence Set | Skin Evidence Coverage `C_ev` | Uncommon Tail (`u > 0`) | Samples `|E_unc| >= 5` | Samples `|E_unc| >= 8` | Samples `|E_unc| >= 10` | `|E_unc|` min/med/max | `K2` range (`>= 5`) [median] |
|---|---:|---:|---:|---:|---:|---:|---:|
| **v2 Joyal live-only** | `20/370` (`5.4%`) | `13/370` (`3.5%`) | `19/38` | `17/38` | `17/38` | `0 / 5 / 13` | `2.7%..23.3%` [`5.7%`] |
| **v3 T2 Strict Direct (`M=215`)** | `215/370` (`58.1%`) | `96/370` (`25.9%`) | `28/38` | `24/38` | `19/38` | `0 / 9 / 96` | `2.7%..44.6%` [`8.6%`] |
| **v3 T2 Audited (`+4 syn, M=219`)** | **`219/370` (`59.2%`)** | **`98/370` (`26.5%`)** | **`28/38`** | **`24/38`** | **`19/38`** | **`0 / 9 / 98`** | **`2.8%..44.4%` [`8.7%`]** |
| **v3 T2 Audited (`ρ=0.75` damped)** | `219/370` (`59.2%`) | `98/370` (`26.5%`) | `28/38` | `24/38` | `19/38` | `0 / 9 / 98` | `2.1%..33.3%` [`6.5%`] |
| **v3 Waterfall (`T2* + T3`)** | `234/370` (`63.2%`) | `106/370` (`28.6%`) | `28/38` | `27/38` | `20/38` | `2 / 10 / 106` | `2.8%..44.4%` [`8.7%`] |

**Sample spotlight (Audited `T2*` vs. Uncleaned Legacy Aliases vs. v2 Joyal):**
- `Blood & Body-Mod Player` (`rated=34`): `T2* n=11, K2=44.4%` vs `v2 n=0 (n/a)`
- `Roleplay Enthusiast` (`rated=50`): `T2* n=10, K2=33.0%` vs `v2 n=0 (n/a)`
- `Edge Player` (`rated=41`): `T2* n=9, K2=25.0%` vs `v2 n=0 (n/a)`
- `Dominant` (`rated=44`): `T2* n=4 (blocked at min=5; raw ungated 2.9%)` vs **Legacy `n=6 (clears min=5!), K2=11.1%`** (uncleaned aliases falsely pushed `Dominant` past the `n>=5` gate and nearly quadrupled its score!)
- `Stag / Vixen` (`rated=370`): `T2* n=98, K2=2.8%` vs `v2 n=13, K2=6.9%`
- `Cuckold` (`rated=38`): `T2* n=0 (n/a)` vs `v2 n=4 (blocked at min=5)` vs `Legacy n=3 (blocked at min=5; raw ungated 4.3%)`

**Sparse-denominator stability check (exact Rev 4.1 `K2 = 60.0%` baseline):**

| Profile `|E_unc|` | +1 uncommon topic rated `0` | +1 extreme-rare topic (`u=0.95`) rated `+100` | Assessment |
|---:|---|---|---|
| `3` | `45.00%` (`-15.00pp`) | `68.75%` (`+8.75pp`) | Too volatile — must block |
| **`5`** | `50.00%` (`-10.00pp`) | `65.83%` (`+5.83pp`) | Acceptable minimum (`<= 10pp` single-item swing) |
| **`8`** | `53.33%` (`-6.67pp`) | `63.89%` (`+3.89pp`) | Stronger stability (`<= 6.7pp`; 24/38 samples qualify) |
| `12` | `55.38%` (`-4.62pp`) | `62.69%` (`+2.69pp`) | Very stable |
| `20` | `57.14%` (`-2.86pp`) | `61.67%` (`+1.67pp`) | Rock-solid |

### 5.4 Revised Two-Part Display Gate & Strict Non-Inference Guardrails

Under v2 (`5.4%` Joyal coverage), `K2` rightly remained **unavailable** on Sexcapades. Under v3 community-relative evidence (`59.2%` audited FetLife coverage, `26.5%` uncommon tail), **`K2` becomes viable for provisional display on Sexcapades** subject to a strict **two-part display gate**:

1. **Skin-level gate:** Skin evidence coverage `C_ev = |T_ev| / |T_skin| >= 50%` from Tier 1 and/or clean (`η_map = 1`) Tier 2 sources (Tier 3 general-society fallback alone cannot clear the skin gate for a community-relative metric).
   - *Sexcapades:* `219/370 = 59.2% >= 50%` → **clears provisional Tier 2 gate** (after alias hygiene).
   - *All other 24 skins:* `0% < 50%` → **`unavailable`** (honest disclosure, zero fake numbers).
2. **Profile-level gate:** Numerically charted uncommon topics `|E_unc(P)| >= n_min_unc`, with **`n_min_unc = 8` recommended** (max single-topic swing `<= 6.7pp`; `24/38` samples eligible) or **`n_min_unc = 5` minimum** (max single-topic swing `<= 10.0pp`; `28/38` samples eligible).
3. **Mandatory display badges & receipts:**
   - `unavailable` — when either gate fails (never render `0%` for missing coverage!).
   - `provisional (community-relative: FetLife 2026-10-08, 219/370 topics mapped)` — when backed by Tier 2; shows exact profile denominator `|E_unc(P)|`.
   - `established (FlexCapades skin stats, epoch <id>)` — only after Tier 1 maturity gates pass.
4. **Strict non-inference guardrails:**
   - Community-relative rarity and `K2` measure **positive interest in topics that are less common within the reference community catalog** — **never** real-world enactment willingness, consent, risk tolerance, or psychological/personality traits.
   - Neither `Q1` nor `K2` ever infers aversion from low community popularity (an unpopular tag is not evidence that non-listers are averse to it).

---

## 6. Rev 4.1 Compliance & Traceability Table

| Requirement / Ruling | Source | v3 Compliance & Verification |
|---|---|---|
| Community/companion reference population preferred over general society | `CHATGPT-2026-12-02-COMMUNITY-RARITY` | Verified: Tier 1 FlexCapades → Tier 2 Community (`Q1`) → Tier 3 General-Pop (`R1`) → Tier 4 `1.0`. |
| Enhancement-only scope (`⋈` and `⊙⁺` only; NO `⊙⁻` or `⊖` from positive-interest rarity) | Rev 4.1 / F41 | Preserved verbatim; verified in Section F (`F41` `bowtie`: `58.97% / 66.09%`; `neg-odot`: `52.94% / 66.67%`; `ominus`: `52.94% / 52.22%`). |
| Binary qualifying breadth `MS`, conditional weighted `FS`, Favorite once/nonstacking | Rev 4.1 / F33, F41 | Preserved verbatim; verified in Section F (`F33 MS = 60.00%`). |
| Never convert ordinal ranks to prevalence without evidence | Commission §3 | Enforced by dual-estimator design (`Q1` stays strictly ordinal; `R1` used only for true prevalence). |
| Audit actual FetLife/O6 & self-collected pipeline (all 10 risk areas) | Commission §4 | Completed against live repo files (§2.1–§2.2); verified by deterministic script. |
| Provisional cap `1.60` preserved unless proposing explicit alternatives | Commission §7 | `C = 1.60` kept as baseline; explicit `1.40 / 1.60 / 1.80 × ρ_T2` grid provided (§3.5). |
| `K2` non-cancellation, zero dilution in both senses, Limits excluded, no aversion/enactment inference | Rev 4.1 & Commission §6 | Verified in Section G (`Rare 93.45%` vs `Mod 33.11%`; `Broad` `Δ = 0` in both senses; Limit exclusion checked). |
| Preserve v1, v2, Rev 4.1 untouched; do NOT reopen `OI-8` or `OI-9` | Commission | Strictly preserved; new versioned v3 file; zero edits to v1, v2, Rev 4.1, OI-8, or OI-9. |
| Research/specification/nonproduction tests only | Commission | Zero production code, UI, schema, migration, or deployment changes. |

---

## 7. Concise Unresolved Conceptual & Calibration Choices for Owner Review

*(Historical list as filed in v3; **all six items were subsequently ruled one by one by the owner on 2026-12-02** — see **§7A** below for the governing rulings and re-derived values.)*

1. **Tier 2 reliability ceiling `ρ_T2` (at `C = 1.60`):**
   - `ρ_T2 = 0.75` (recommended — provisional ceiling `1.45`, reserving `1.45–1.60` for mature Tier 1 FlexCapades stats), vs. `ρ_T2 = 1.00` (full `1.60` ceiling for FetLife), vs. `ρ_T2 = 0.50` (`1.30` ceiling).
2. **Tier 3 general-population fallback `ρ_T3`:**
   - Keep `ρ_T3 = 0.50` (supplementary damped fallback for the `15` Sexcapades topics unmapped on FetLife but present in Joyal, e.g., `Watersports = 1.2353`), vs. `ρ_T3 = 0.00` (drop general-society fallback completely so all unmapped community topics sit at `1.00`).
3. **Alias-hygiene policy for Tier 2 FetLife mapping:**
   - Strict Direct + 4 audited 1-to-1 lexical synonyms (`M = 219`, zero proxies — recommended), vs. Strict Direct Only (`M = 215`), vs. commissioning a manual semantic audit of additional unmapped topics later. *(Uncleaned legacy `M = 271` is empirically disqualified by §2.1 & §5.1.)*
4. **Tier 2/3 → Tier 1 source transition rule:**
   - **Option A** (Epoch precedence switch at `n_t >= 100` — single-source receipts, recommended) vs. **Option B** (Epoch linear ramp blend over `n_t ∈ [30, 200]` — smoother cross-epoch trajectory, hybrid provenance).
5. **`K2` provisional display threshold & scale coupling:**
   - Profile minimum `n_min_unc = 8` (`<= 6.7pp` single-topic swing, `24/38` test samples eligible — recommended) vs. `n_min_unc = 5` (`<= 10.0pp` swing, `28/38` eligible).
   - **Option K-A** (raw `u(t)` in `K2` + explicit provisional badge — recommended) vs. **Option K-B** (source-damped `ρ_src · u(t)` in `K2`).
6. **Rank-tail parameters (calibration defaults):**
   - Confirm `Q1` (`γ = 1.5`, `q_ref = 0.50`, `m_r = 20`, `z_r = 1.645`) and whether `C = 1.60` remains the provisional cap (`1.40` and `1.80` documented in §3.5).

---

## 7A. Governing Owner Rulings on §7 & Rev 4.2 Calibration Addendum (Corrected 2026-12-02)

*(Corrected 2026-12-02 per `YOBICHE-2026-12-02-V3-RULINGS`: the owner ruled all six §7 choices one by one on 2026-12-02 ~13:58–14:18 CST, recorded in `CRITIQUES/2026-12-02-yobiche-gemini-v3-verification.md`. An earlier draft of this section proposed `ρ_T3 = 0.50` and Option A by convergence; the owner's explicit rulings — notably **`ρ_T3 = 0.25`** and **Option B** — govern and replace those provisional values below.)*

| §7 Choice | **Governing Owner Ruling (2026-12-02)** | Ruling Status & Rationale | Verified Impact / Re-Derived Bounds |
|---|---|---|---|
| **1. `ρ_T2`** | **`0.75`** (at provisional `C = 1.60`, ceiling **`1.45`**) | **Owner-ruled** (~13:58 CST); matches recommendation | Reserves `[1.45, 1.60)` headroom for mature Tier 1 FlexCapades stats (`Retifism = 1.4401`, `+44%` max Tier 2 lift). |
| **2. `ρ_T3`** | **`0.25`** (at provisional `C = 1.60`, ceiling **`1.15`**, disclosed on receipt) | **Owner-delegated to YoBiche, who ruled `0.25`** (~14:02 CST); supersedes prior `0.50` | Splits `0.50` vs `0.00`: keeps a whisper of provisional signal for the 15 FetLife-unmapped Joyal topics while damping fantasy-vs-community mismatch harder (`Watersports = 1.1177` vs prior `1.2353`; full 15-topic table below). |
| **3. Alias hygiene** | **Strict Direct + 4 synonyms (`M = 219`), `Formicophilia → Formiphilia` ACCEPTED** | **Owner-ruled** (~14:09 CST); matches recommendation | Zero semantic proxies (`215` direct + `3` legacy lexical synonyms + `1` spelling fix). Sensitivity if `Formicophilia` omitted (`M = 218`): `max |Δq| = 0.0044`, `max |Δrar| = 0.0070`. |
| **4. Transition rule** | **Option B — Epoch linear ramp over `n_t ∈ [30, 200]`** | **Owner-ruled** (~14:13 CST; overrides Option A recommendation) | Prioritizes smooth cross-epoch continuity over single-source purity; topic receipt discloses hybrid blend weights `(1 - λ)` / `λ` during `30 < n_t < 200` (re-derived ramp table below). |
| **5. `K2` display gate & scale** | **`n_min_unc = 8` AND Option K-A** (raw `u(t)` + explicit provisional badge) | **Owner-ruled** (~14:17 CST); matches recommendation | Blocks `< 8` uncommon rated topics (`≤ 6.67pp` single-topic swing vs `10.00pp` at `5`). On the 38 test samples at `gate = 8`: `27/38` eligible on waterfall (`3.1%..44.4%`, med `8.7%` under strict raw-`u` `K-A`; `2.7%..44.4%`, med `8.4%` if Tier 3 `u` is `0.25`-damped), `24/38` on `T2*` alone (`2.8%..44.4%`, med `8.6%`). |
| **6. Rank-tail parameters** | **Confirm `Q1` (`γ = 1.50`, `q_ref = 0.50`, `m_r = 20`, `z_r = 1.645`), cap `C = 1.60`** | **Owner-ruled** (~14:18 CST); matches recommendation | Exact order-isomorphism invariance (`max |Δq| = 0`), `C¹` smooth at median (`0` slope), conservative sparse-catalog shrinkage. |

### Re-Derived Tier 3 Weights at Ruled `ρ_T3 = 0.25` (All 15 FetLife-Unmapped Joyal Live Topics, `C = 1.60`, Ceiling `1.15`)

| Topic (Tier 3 fallback; disclosed on receipt) | Joyal `pct` (`N = 1,516`) | `u_R1` | **Ruled `rar` (`ρ_T3 = 0.25`)** | Prior `rar` (`ρ_T3 = 0.50`) |
|---|---:|---:|---:|---:|
| `Watersports` | `6.4%` | `0.7845` | **`1.1177`** | `1.2353` |
| `Heels & boots` *(composite Joyal item)* | `27.0%` | `0.3747` | **`1.0562`** | `1.1124` |
| `Swinging` | `31.1%` | `0.2994` | **`1.0449`** | `1.0898` |
| `Private Media` | `37.6%` | `0.1820` | **`1.0273`** | `1.0546` |
| `Group encounters` | `37.7%` | `0.1802` | **`1.0270`** | `1.0541` |
| `Age gap` | `41.5%` | `0.1124` | **`1.0169`** | `1.0337` |
| `Watching & being watched` | `46.7%` | `0.0204` | **`1.0031`** | `1.0061` |
| `Anal sex` | `47.5%` | `0.0063` | **`1.0009`** | `1.0019` |
| *7 common Tier-3 topics* (`Authority roles`, `Celebrity fantasy`, `Handjobs`, `Oral sex`, `Public Play`, `Strangers fantasy`, `Threesomes`) | `52.8%–82.8%` | `0.0000` | **`1.0000`** | `1.0000` |

### Re-Derived Option B Transition Trajectories (`λ = clamp((n_t - 30) / 170, 0, 1)`, Ruled `ρ_T2 = 0.75`, `ρ_T3 = 0.25`)

| Scenario (`rar(t)` across Tier 1 effective sample size `n_t`) | `n=0` | `n=20` | `n=30` | `n=50` | `n=100` | `n=150` | `n=200` | `n=500` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `Retifism` (`T2 1.440 → T1 p=4%`, smooth; eliminates Option A's `1.281` cliff at `n=100`) | `1.440` | `1.440` | `1.440` | `1.409` | `1.375` | `1.368` | `1.374` | `1.455` |
| `Crossdressing` (`T2 common 1.000 → T1 p=35%`) | `1.000` | `1.000` | `1.000` | `1.000` | `1.015` | `1.043` | `1.076` | `1.112` |
| `Watersports` (**Ruled `T3@0.25` `1.118 → T1 p=12%`** — strictly monotonic, zero dip!) | **`1.118`** | **`1.118`** | **`1.118`** | **`1.118`** | **`1.158`** | **`1.220`** | **`1.292`** | **`1.359`** |

*(Receipt requirement under Option B: for `n_t <= 30`, receipt names Tier 2/3 alone; for `30 < n_t < 200`, receipt discloses the hybrid blend weight `λ` between Tier 1 (`n_t`) and fallback Tier 2/3; for `n_t >= 200`, receipt names Tier 1 alone.)*

### Bounded Collective Influence for Disclosed Composite Proxies (Rev 4.2 Ruling Alignment, at Ruled `ρ_T3 = 0.25`)

To satisfy the owner's Rev 4.2 ruling ("composite proxies disclosed with bounded collective influence") in closed form:
- Let `k >= 1` be the number of live catalog topics mapped to the same underlying composite/proxy survey item (`k = 1` for direct matches and audited 1-to-1 synonyms).
- **In pairwise/group `FS` (`⋈` and `⊙⁺`):** apply **exact cluster-budget normalization `η_proxy = 1 / k`** to the excess rarity bonus:
  $$\mathrm{rar}_{\text{eff}}(t) = 1 + (C - 1)\cdot \rho_{\text{src}} \cdot \frac{1}{k}\cdot u(t), \qquad \sum_{t \in \text{cluster}} (\mathrm{rar}_{\text{eff}}(t) - 1) = (C - 1)\cdot \rho_{\text{src}} \cdot u \;\le\; (C - 1)\cdot \rho_{\text{src}}.$$
  - *Worked check (`Joyal 27.0%`, `N = 1,516`, `k = 6` topics, `u_R1 = 0.3747` at ruled Tier 3 `ρ_T3 = 0.25`):* Unbounded, the 6 topics each get `+0.0562` (`rar = 1.0562`) for `+0.3373` collective excess from one survey question. Under `η_proxy = 1/k`, each gets **`rar = 1.0094`** (`+0.0094`) and all 6 together sum to **`+0.0562`** (identical to 1 independent topic — zero inflation from item splitting). *(Sensitivity benchmark `1/sqrt(k)` yields `rar = 1.0229`, collective `+0.1377`.)*
- **In `K2` Kinkiness:** `η_proxy = 0` for any multi-topic composite proxy (`k > 1`) — composite proxies remain disclosed on topic receipts and never enter `K2`'s `E_unc` numerator or denominator.
- **Three-layer rarity separation (Rev 4.2 Ruling Alignment):** (1) **Community rarity** (Tier 1 mature FlexCapades → Tier 2 audited community `Q1`, `ρ_T2 = 0.75`) is primary for baseline `rar(t)`; (2) **Population rarity** (Tier 3 `R1`, ruled `ρ_T3 = 0.25`) is fallback-only and always disclosed on the receipt; (3) **Cast rarity** (within-cast uniqueness across the currently selected cast) is strictly contextual/informational and **never** multiplies baseline `rar(t)` or personal `K2`.

---

## 8. Statistical & Measurement References & Reproducibility

- **Agresti, A., & Coull, B. A. (1998).** Approximate is better than "exact" for interval estimation of binomial proportions. *The American Statistician*, 52(2), 119–126. (Basis for shrunk conservative upper-bound interval behavior in `R1` and finite-catalog bound in `Q1`.)
- **Conover, W. J. (1999).** *Practical Nonparametric Statistics* (3rd ed.). Wiley. (Mid-rank empirical CDF quantiles `q_t` and exact invariance under strictly increasing transformations.)
- **Joyal, C. C., Cossette, A., & Lapierre, V. (2015).** What exactly is an unusual sexual fantasy? *The Journal of Sexual Medicine*, 12(2), 328–340. (Source of the 20 live general-society fantasy items in `sexcapades.json`; demonstrates why fantasy surveys measure a distinct construct from community interest or enactment.)
- **Little, R. J. A., & Rubin, D. B. (2019).** *Statistical Analysis with Missing Data* (3rd ed.). Wiley. (Formalizes MNAR selective-rating bias demonstrated in §2.2 / Section E.)
- **Sweeney, L. (2002).** k-anonymity: A model for protecting privacy. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems*, 10(5), 557–570; and **Dwork, C., & Roth, A. (2014).** *The Algorithmic Foundations of Differential Privacy*. (Basis for §2.2 privacy/differencing-attack safeguards on self-collected histograms.)

### Reproducibility
All empirical audits (including exact live values for all 6 `Math.max` overrides, the 12 1-to-1 legacy alias-only matches, `M = 219` vs `M = 218` sensitivity), all six owner-ruled §7 parameters (all 15 Tier 3 weights at `ρ_T3 = 0.25`, `η_proxy = 1/k` cluster-budget bounds, Option B linear ramp trajectories over `n_t ∈ [30, 200]`, and `n_min_unc = 8` / Option `K-A` sample checks), formal invariants, sensitivity sweeps, `[SYNTHETIC seed=20261202]` MNAR tests, Rev 4.1 fixture regressions (`F33`, `F41`), and `K2` archetype/38-sample evaluations are reproduced deterministically using Python 3 stdlib only (**1,182 checks passed, 0 failed**):
```bash
python3 docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py
```

— *Gemini, 2026-12-02 (errata applied per `YOBICHE-2026-12-02-V3-VERIFICATION`; §7A updated to governing owner rulings per `YOBICHE-2026-12-02-V3-RULINGS`)*
