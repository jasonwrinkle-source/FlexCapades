# Polis research grounding — Slice 2 (Gemineigh, 2026-12-14)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-14
- **Status:** Proposed — signed research grounding record (no skin JSON edits; integration separate; independent verification deferred to later shuffled pass)
- **Targets:** `app/data/skins/poliscapades.json` (Git blob `a00dd69cc93e21d4fe088877e8f9cb6c7e4ffc73`), Slice 2 of 6 — Category 1 *The Economy* Subcategories 4–5 (`the value of money`, `livelihood`) and Category 2 *Health & Care* Subcategories 1–2 (`the system`, `care & family`): Topics 15–31 (`xpo0023`, `xpo0024`, `xpo0025`, `xpo0102`, `xpo0013`, `xpo0014`, `xpo0026`, `xpo0027`, `xpo0028`, `xpo0100`, `xpo0029`, `xpo0030`, `xpo0031`, `xpo0035`, `xpo0032`, `xpo0033`, `xpo0034`)

Signed: **Gemineigh (Gemini)**, 2026-12-14. Independent verification welcome — every search query is logged verbatim, every statistic is verified against its named source (value, year, population, denominator), and every reason carries a traceable citation so another collaborator can independently verify this slice without trusting it.

---

## Executive Summary & Pace Counts

- **Scope:** 17 topics / 48 poles / **192 existing reasons** (Polis cumulative after Slice 2: **31/111 topics**, **94/333 poles**, **388/1,143 reasons**; remaining 80 topics / 239 poles / 755 reasons across Slices 3–6).
- **Decisions (192 existing reasons):** `keep` **147**, `framing` **22**, `rewrite` **13**, `move` **0**, `retire` **10**, `new` **0** *(verified programmatically against every table row; `147 + 22 + 13 + 0 + 10 = 192`)*.
- **Searches logged verbatim:** **96** distinct `search_web` queries (exact floor of 2 distinct search angles per pole across all 48 poles; accessed 2026-12-14).
- **Named sources consulted:** **270** pole-level source entries across **48** poles (primary/theoretical, peer-reviewed/empirical, official statistical, and practitioner works; rejected/unreliable sources logged per pole).
- **Thin poles (below floor of 2 sourced reasons):** **0** (every pole retains 2–5 standalone sourced reasons after the 10 broken-fragment retirements; no padding).
- **Long-tail candidates:** Filed separately in [`2026-12-14-gemineigh-polis-research-grounding-slice2-longtail.md`](./2026-12-14-gemineigh-polis-research-grounding-slice2-longtail.md) — **NOT imported**, no IDs assigned.
- **Skin JSON edits:** **None.** Records propose only; integration is separate after owner review. Shipped frozen IDs (`R:xpoNNNN:<pole-key>#<n>`) are preserved for lineage; any integrated `rewrite` or `framing` change will follow retire-and-reissue with tombstones per F1.

### Governing Calibration & Owner Policy Alignment
Applied throughout this slice:
1. **Jason's 2026-12-13 calibrations:** context-carried shorthand judged in topic+pole context; move-that-duplicates = straight `retire`; asserted findings softened into holder voice (`framing`); floor of two genuine sourced reasons per pole; flag only undisclosed or wrong statistics (disclosed proxies pass).
2. **Jason's 2026-12-14 16:51 CST grounding policies (`YOBICHE-2026-12-14-GROUNDING-RULINGS`):**
   - *Policy 1 (Disclosed proxies; no opposite-pole stats):* Honestly labelled neighbouring proxies allowed; `"No reliable statistic found."` only when no honest neighbouring measure exists; never undisclosed proxies, wrong denominators, or figures measuring the opposite pole.
   - *Policy 2 (Verified statistic corrections batch-approved):* Factual repairs to value, measure, denominator, publication year, and attribution are specified directly in each pole's statistic verdict.
   - *Policy 3 (Holder-voice framing throughout):* Contested empirical or normative assertions presented as objective fact are softened (`framing`) into strong, steelmanned holder voice while preserving the holders' own terms and strongest case.
3. **Mechanical sentence-split fragment repair:** Ten shipped Polis reasons (`xpo0023/constrain-the-fed#3`, `xpo0025/act-to-bring-prices-down#3`, `xpo0025/leave-prices-to-the-market#3`, `xpo0102/gold-or-commodity-standard#4`, `xpo0026/protect-and-expand#4`, `xpo0026/protect-and-expand#5`, `xpo0026/preserve-with-reforms#4`, `xpo0027/no-federal-welfare#3`, `xpo0100/universal-payment-every-adult#4`, `xpo0100/no-guaranteed-income#3`) are dangling clause fragments broken off the preceding reason by an earlier mechanical splitter. Each is cleanly folded into its preceding rewritten reason (`rewrite`) and retired (`retire`). Three additional syntax/conjunction fragments (`xpo0102/gold-or-commodity-standard#2`, `xpo0033/guaranteed-affordable-care#1`, `xpo0033/subsidize-don-t-guarantee#3`) represent distinct substantive points and are repaired in place (`rewrite`) as standalone sentences.

---

## Statistic Verification Headlines (48 Mutually Exclusive Poles Audited)

| Category | Count | Poles & Specific Findings |
|---|---:|---|
| **Verified exact as printed (minor disclosure/vintage polish only)** | 33 | `xpo0023/independent-central-bank`, `xpo0023/constrain-the-fed`, `xpo0024/private-crypto`, `xpo0025/act-to-bring-prices-down` (note Fed 2% target is PCE), `xpo0025/guard-the-currency-hands-off-prices`, `xpo0025/leave-prices-to-the-market` (reuses BLS 9.1%→3.0% around supply healing), `xpo0102/fiat-money-central-bank` (Apr 2022 exact; Apr 2025 BIS update 89.2% / $9.5T), `xpo0102/free-banking-competing-currencies`, `xpo0013/a-modest-federal-floor`, `xpo0013/no-federal-floor` (context baseline; Neumark & Shirley 2022 complement noted), `xpo0014/strong-labor-protections`, `xpo0014/basic-protections-voluntary-association`, `xpo0014/voluntary-association-only`, `xpo0026/protect-and-expand`, `xpo0026/preserve-with-reforms` (2024 Trustees exact; **2026 Trustees update**: OASI Q4 2032 / 78%, combined Q3 2034 / 83%), `xpo0027/strong-safety-net`, `xpo0027/no-federal-welfare`, `xpo0028/build-and-subsidize-more`, `xpo0100/universal-payment-every-adult` (add APFC attribution for $81.45B fund value), `xpo0100/no-guaranteed-income` (disclose gross cost before clawbacks), `xpo0029/guaranteed-coverage`, `xpo0030/negotiate-and-cap-prices` (disclose gross manufacturer prices; 173% net), `xpo0030/negotiate-the-worst-excesses` (disclose gross prices & 2022 pre-cap baseline), `xpo0030/leave-prices-to-the-market` (specify *unbranded* generics), `xpo0031/protect-and-expand` (note CBO 2006 vintage & denominator caveat), `xpo0031/replace-with-universal`, `xpo0031/leave-to-the-market` (add 2026 pub year), `xpo0035/mandates-legitimate`, `xpo0035/mandates-with-exemptions` (outbreak-risk baseline; KFF Jan 2025 83% support-with-exemptions complement noted), `xpo0032/enforcement-and-interdiction`, `xpo0033/guaranteed-affordable-care` (note May 2025 pub date), `xpo0033/subsidize-don-t-guarantee` (note May 2025 pub date), `xpo0034/national-paid-leave-program` |
| **Factual/numerical error or outdated assumption (Policy 2 repair)** | 4 | 1. **`xpo0024/government-coin`:** Atlantic Council CBDC Tracker **column swap** — at 134 countries there were **44 in pilot** (Jul 2025: 137 countries, 3 launched, **49 in pilot**, **36 in research** — `36` was *research*, not *pilot*; May 2026: 146 countries, 3 launched, 41 in pilot).<br>2. **`xpo0026/phase-it-out`:** SSA OCACT's `"7% real for stocks"` assumption is **25+ years outdated** (last used 1994–96; **2026 Trustees Report** assumes **5.8% real**, with risk-adjusted sensitivity at **2.3% real**).<br>3. **`xpo0100/targeted-guaranteed-income`:** Census P60-283 (Sept 2024, Table B-7) reports **SNAP alone lifted `3.4 million`** people above SPM in 2023 — **NOT `6.6 million`** (`6.6 million` was *all noncash benefits combined*, same error caught in Slice 1 `xpo0019/ease-margins`).<br>4. **`xpo0032/treatment-and-investment`:** SAMHSA 2023 NSDUH reports **`41.4 million`** untreated (`48.5M × 85.4% = 41.4M`; `48.5M - 7.1M = 41.4M`) — **NOT `41.1 million`**. |
| **Mixed-source stitching or attribution/year repair (Policy 2)** | 2 | 1. **`xpo0028/deregulate-build-yimby`:** Stitches Freddie Mac (Nov 2024: `3.7M` as of Q3 2024) with Realtor.com (**published March 2025**, not 2024: `3.8M` homes and `7.5 years` at 2024 building pace).<br>2. **`xpo0028/leave-it-to-the-market`:** `10–20%` and `-15%` supply are in Diamond, McQuade & Qian (2019 *AER*), whereas **`+5.1%` citywide rent increase** comes from their **2018 NBER Working Paper No. 24181** (omitted from the 2019 *AER* publication). |
| **Counter-pole / opposite-pole or mismatched statistics (Policy 1 — Owner Call #2)** | 7 | `xpo0023/abolish-the-fed` (1836–1913 panics & J.P. Morgan rescue argues *for* the Fed), `xpo0102/gold-or-commodity-standard` (trailing clause `"no major economy has returned..."` argues *against* gold), `xpo0013/higher-federal-floor` (`1.0%` at/below `$7.25` commonly cited against raising the floor), `xpo0027/a-limited-safety-net` (CBPP `21/100` TANF reach critiques TANF inadequacy), `xpo0029/private-financing` (CMS `$5.3T / 18.0% GDP` duplicates the pro-universal critique on `xpo0031`), `xpo0034/incentivize-employer-leave` (BPC `13 states + DC` counts *mandatory* state laws rather than *voluntary employer tax credits*), and `xpo0034/leave-it-to-employers` (BLS March 2023 `27%` private access critiques low voluntary coverage and uses legacy definition replaced by March 2026 `49%`). |
| **`"No reliable statistic found."` audit (Policy 1 — Owner Call #3)** | 2 | 1. **`xpo0035/mandates-violate-autonomy`:** Earned for pure normative autonomy claim, **but** strong polling/behavioral proxies exist (Pew Oct 2025: `30%` say parents should be able to decline MMR; KFF Jan 2025: `17%` oppose all school mandates; CDC 2023–24: `3.1%` non-medical exemptions).<br>2. **`xpo0033/families-pay-themselves`:** Earned for pure normative household-responsibility claim, **but** strong Census/NCES and Pew proxies exist (NCES 2023 ECPP: `45%` of children ≤5 have no regular weekly nonparental care; Pew Feb 2025: `55%` say children with two parents are better off with one stay-at-home parent). |

*(Total = `33 + 4 + 2 + 7 + 2 = 48` poles audited — verified mutually exclusive.)*

---

## Owner Calls Flagged (Undecided — Do Not Decide Here)

1. **Inverted `move` line on `xpo0023/abolish-the-fed`:** Shipped `move` currently reads `"evidence that pre-Fed or non-central-bank systems were more stable, not less — for example, a long free-banking era with fewer and milder panics than the Fed era."` That states evidence that would *confirm* `abolish-the-fed`, not move a holder *off* it. Recommend inverting to `"evidence that pre-Fed or non-central-bank systems were less stable, not more — for example, repeated systemic banking panics that only a central-bank lender of last resort could halt."` Awaiting owner sign-off.
2. **Seven counter-pole / mismatched statistics under Policy 1:** Confirm whether to replace the 7 counter-pole or measure-mismatched statistics (`xpo0023/abolish-the-fed`, `xpo0102/gold-or-commodity-standard`, `xpo0013/higher-federal-floor`, `xpo0027/a-limited-safety-net`, `xpo0029/private-financing`, `xpo0034/incentivize-employer-leave`, `xpo0034/leave-it-to-employers`) with the sourced, pole-aligned alternatives documented in each pole's section below.
3. **Two `"No reliable statistic found."` poles with honest disclosed proxies:** Confirm whether to keep `"No reliable statistic found."` on `xpo0035/mandates-violate-autonomy` and `xpo0033/families-pay-themselves`, or adopt the honestly labelled Pew/KFF/CDC and NCES/Pew proxies documented below.
4. **2026 vintage refresh on `xpo0026/preserve-with-reforms` (Social Security Trustees):** The shipped 2024 Trustees numbers (combined OASDI 2035 / 83%; OASI 2033 / 79%) are exact for their 2024 citation, but the June 2026 Trustees Report accelerated depletion to **Q4 2032 (78%)** for OASI and **Q3 2034 (83%)** for combined OASDI. Confirm whether to refresh to 2026 Trustees figures at integration time (same optional refresh available on `xpo0102/fiat-money-central-bank` BIS 2025 and `xpo0014/strong-labor-protections` BLS 2025).

---

## Topic-by-Topic Grounding Record (Slice 2: Topics 15–31)

### 15. `xpo0023` — Monetary Policy
*Subcategory: the value of money · Question: "Who controls the money supply, and how."*

#### Pole: `independent-central-bank` — Independent central bank
- **Searches logged (verbatim):**
  1. `"Alesina" "Summers" 1993 "Central Bank Independence and Macroeconomic Performance" 16 countries inflation`
  2. `Kydland Prescott 1977 Barro Gordon 1983 time inconsistency central bank independence political business cycle`
- **Sources consulted:** Alesina, A. & Summers, L.H., May 1993, "Central Bank Independence and Macroeconomic Performance: Some Comparative Evidence", *Journal of Money, Credit and Banking*, 25(2): 151–162 (16 OECD countries, 1955–1988; Switzerland/Germany ~3% vs Italy/Spain/NZ >7%, no cost in real GNP growth or unemployment); Kydland, F.E. & Prescott, E.C., Jun 1977, "Rules Rather than Discretion: The Inconsistency of Optimal Plans", *Journal of Political Economy*, 85(3): 473–491; Barro, R.J. & Gordon, D.B., Aug 1983, "A Positive Theory of Monetary Policy in a Natural Rate Model", *Journal of Political Economy*, 91(4): 589–610; Nordhaus, W.D., Apr 1975, "The Political Business Cycle", *Review of Economic Studies*, 42(2): 169–190; Rogoff, K., Nov 1985, "The Optimal Degree of Commitment to an Intermediate Monetary Target", *Quarterly Journal of Economics*, 100(4): 1169–1189; Debelle, G. & Fischer, S., 1994, "How Independent Should a Central Bank Be?", Federal Reserve Bank of Boston Conference Series 38.
- **Sources rejected / not relied on:** Partisan commentary asserting central bank independence causes stagnation without controlling for post-1990 inflation-targeting convergence.
- **Statistic verdict — VERIFIED EXACT:** Alesina & Summers (May 1993, *JMCB* 25(2): 151–162) examined 16 industrial OECD economies (1955–1988), finding the most independent central banks (Switzerland, Germany) averaged ~3% inflation while the least independent (Italy, Spain, New Zealand) averaged over 7%, with no measurable cost in real growth or unemployment. Passes as printed.
- **Move assessed:** `"evidence that independent banks performed no better on inflation and growth than politically directed ones — for example, a decade in which treasury-controlled banks held prices steadier."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0023:independent-central-bank#1` | politicians facing elections will always prefer cheap money now and inflation later | `framing` | proponents argue that politicians facing elections face a built-in incentive to favour cheap money now and leave inflation for after the vote | Nordhaus, 1975, "The Political Business Cycle", *RES* 42(2): 169–190; Barro & Gordon, 1983, *JPE* 91(4): 589–610 |
| `R:xpo0023:independent-central-bank#2` | insulation lets the bank take the long view voters actually want. | `keep` | — | Rogoff, 1985, *QJE* 100(4): 1169–1189 (delegating to an insulated conservative central banker resolves time-inconsistency bias) |
| `R:xpo0023:independent-central-bank#3` | the record shows independent banks deliver lower inflation without costing growth | `framing` | comparative evidence — most famously Alesina and Summers (1993) — indicates that more independent central banks delivered lower average inflation without sacrificing growth | Alesina & Summers, 1993, *JMCB* 25(2): 151–162 (16 OECD countries, 1955–1988) |
| `R:xpo0023:independent-central-bank#4` | a bank that answers to the treasury is a printing press with a flag on it. | `keep` | — | Debelle & Fischer, 1994, Boston Fed Conf. Series 38 (fiscal dominance when central banks are subordinated to treasury financing needs); Barro & Gordon, 1983 |

#### Pole: `constrain-the-fed` — Constrain the Fed
- **Searches logged (verbatim):**
  3. `Federal Reserve balance sheet total assets WALCL August 2007 2022 peak 2025 2026 trillion GDP`
  4. `John Taylor 1993 "Discretion versus policy rules" Milton Friedman k-percent rule constrain Federal Reserve audit`
- **Sources consulted:** Board of Governors of the Federal Reserve System, H.4.1 Statistical Release / FRED series `WALCL` (Aug 2007: `$870.3B–$872.9B`, ~6% of GDP; peak Apr 13, 2022: `$8.965T`, ~35–37% of GDP; QT ended Dec 1, 2025 at `~$6.54T`; Dec 9, 2026: `~$6.743T`, ~21% of GDP); Taylor, J.B., Dec 1993, "Discretion versus Policy Rules in Practice", *Carnegie-Rochester Conference Series on Public Policy*, 39: 195–214; Friedman, M., 1960, *A Program for Monetary Stability*, Fordham University Press (k-percent money-growth rule); U.S. House of Representatives, H.R. 3189 (114th Congress, 2015), *Fed Oversight Reform and Modernization (FORM) Act*; Meltzer, A.H., 2009, *A History of the Federal Reserve*, Vol. 2, University of Chicago Press.
- **Sources rejected / not relied on:** Social-media claims asserting the Fed has never been financially audited (distinguishing existing GAO/Deloitte financial audits from monetary-policy audits).
- **Statistic verdict — VERIFIED EXACT:** FRED `WALCL` confirms August 2007 assets of `~$870B` (`~6%` of GDP), an April 2022 peak of `$8.965T` (`~35%` of GDP), and a post-QT level around `$6.7T` (`$6.743T` as of Dec 9, 2026). Passes as printed.
- **Move assessed:** `"evidence that rules-based constraint would have forced catastrophic tightening in a genuine crisis — for example, a rule that would have barred the 2008 or 2020 liquidity rescues."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0023:constrain-the-fed#1` | an unelected institution with vast power needs rules, audits and a narrower mandate to stay legitimate | `keep` | — | FORM Act, H.R. 3189 (2015); Taylor, 1993, *Carnegie-Rochester* 39: 195–214 (democratic accountability through transparent rules and narrow mandate) |
| `R:xpo0023:constrain-the-fed#2` | discretion has produced bailouts and asset inflation. | `rewrite` | critics argue that unchecked discretion has produced bailouts and asset inflation that enriched asset holders while savers earned near-zero yields | Meltzer, 2009, *History of the Federal Reserve*, Vol. 2; Federal Reserve `WALCL` balance-sheet expansion (2008–2022; folds dangling fragment `#3`) |
| `R:xpo0023:constrain-the-fed#3` | that enriched holders while savers earned nothing | `retire` | — *(folded into `#2`; dangling relative-clause fragment split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0023:constrain-the-fed#2` |
| `R:xpo0023:constrain-the-fed#4` | a rule — a Taylor rule, a money-growth rule, a gold link — binds the bank to the public's interest, not its own models | `keep` | — | Taylor, 1993, *Carnegie-Rochester* 39: 195–214; Friedman, 1960, *A Program for Monetary Stability* |
| `R:xpo0023:constrain-the-fed#5` | power without accountability is power that will be abused. | `keep` | — | Meltzer, 2009; FORM Act H.R. 3189 (constitutional check against unbounded agency discretion) |

#### Pole: `abolish-the-fed` — Abolish the Fed
- **Searches logged (verbatim):**
  5. `Murray Rothbard "The Case Against the Fed" Mises Austrian business cycle theory central bank credit expansion`
  6. `Federal Reserve history Panic of 1907 J.P. Morgan 1836 1913 free banking Selgin White clearinghouse`
- **Sources consulted:** Rothbard, M.N., 1994, *The Case Against the Fed*, Ludwig von Mises Institute, Ch. 1–3; Mises, L. von, 1912/1953, *The Theory of Money and Credit*, Part III (Austrian business cycle theory — credit expansion distorting interest rates); Selgin, G. & White, L.H., Dec 1994, "How Would the Invisible Hand Handle Money?", *Journal of Economic Literature*, 32(4): 1718–1749 (U.S. 1836–1913 panics stemmed from National Banking Act bond-collateral and unit-banking restrictions, whereas free-banking Scotland and Canada avoided systemic panics); U.S. Bureau of Labor Statistics, CPI-U historical series (1913 annual avg `9.9` → Nov 2026 `336.040`, a **97.1%** purchasing-power decline); Federal Reserve History, "The Panic of 1907".
- **Sources rejected / not relied on:** Conspiratorial pamphlets on Jekyll Island lacking economic-history documentation.
- **Statistic verdict — COUNTER-POLE STATISTIC (Policy 1 — Owner Call #2):** The shipped facts about 1836–1913 panics (1873, 1893, 1907) and J.P. Morgan's rescue are historically accurate, **but** they make the *pro-Fed* case rather than the `abolish-the-fed` case! Under Policy 1 ("Never ... figures measuring the opposite pole"), flag for owner approval to replace with a pole-aligned statistic: `"Since the Federal Reserve's founding in 1913, the US dollar has lost 97.1% of its purchasing power as measured by the Consumer Price Index (CPI-U rising from 9.9 in 1913 to 336.0 in November 2026; US Bureau of Labor Statistics)."`
- **Move assessed — INVERTED POLARITY (Owner Call #1):** Shipped `move` reads `"evidence that pre-Fed or non-central-bank systems were more stable, not less — for example, a long free-banking era with fewer and milder panics than the Fed era."` That is **backwards** — it describes evidence that *confirms* `abolish-the-fed`, not evidence that would move a holder off it! Recommend inverting to `"evidence that pre-Fed or non-central-bank systems were less stable, not more — for example, repeated systemic banking panics that only a central-bank lender of last resort could halt."`

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0023:abolish-the-fed#1` | central banking socialises money, enables government debt and boom–bust cycles, and rescues the financial sector at public expense | `keep` | — | Rothbard, 1994, *The Case Against the Fed*, Ch. 1–2 (monopoly currency, debt monetization, moral-hazard bailouts) |
| `R:xpo0023:abolish-the-fed#2` | money should not be a state monopoly project. | `keep` | — | Selgin & White, 1994, *JEL* 32(4): 1718–1749; Rothbard, 1994, Ch. 1 |
| `R:xpo0023:abolish-the-fed#3` | the business cycle itself is largely a creature of central-bank credit expansion | `framing` | Austrian critics argue that the boom–bust business cycle is largely a creature of central-bank credit expansion distorting interest rates | Mises, 1912/1953, *The Theory of Money and Credit*, Part III; Rothbard, 1994, Ch. 3 |
| `R:xpo0023:abolish-the-fed#4` | a free market in money would discipline banks the way competition disciplines everything else. | `keep` | — | Selgin & White, 1994, *JEL* 32(4): 1720–1732 (adverse clearing and reputation disciplining private note issuers) |

---

### 16. `xpo0024` — Digital Currency
*Subcategory: the value of money · Question: "Whether crypto should be protected, regulated, or replaced by a government digital currency."*

#### Pole: `private-crypto` — Private crypto
- **Searches logged (verbatim):**
  7. `global crypto market cap 2025 4.3 trillion October Bitcoin market cap share CoinGecko Binance Research`
  8. `Satoshi Nakamoto 2008 Bitcoin whitepaper Hayek Denationalisation of Money censorship resistance unbanked financial freedom`
- **Sources consulted:** Nakamoto, S., Oct 31, 2008, *Bitcoin: A Peer-to-Peer Electronic Cash System*, §1 (trustless peer-to-peer payment without financial intermediaries); Hayek, F.A., 1976, *Denationalisation of Money*, Institute of Economic Affairs; Gladstein, A., Apr 2021, "Financial Freedom and Privacy in the Post-Cash World", *Journal of Democracy* / Human Rights Foundation (dissidents, inflation hedges, permissionless transfers); CoinGecko / Binance Research, *2025 Annual Crypto Industry Report* (global market cap crossed `$4T` in 2025, peaked `~$4.30T–$4.38T` Oct 5–7, 2025, BTC `~$2.4T` / `~58–60%` dominance; closed 2025 at `~$3.0T` after the Oct 10–11 drawdown); Bitcoin Policy Institute, 2024–2025 briefs on unbanked access.
- **Sources rejected / not relied on:** Promotional token marketing blogs and unverified exchange self-reported volume feeds.
- **Statistic verdict — VERIFIED EXACT (minor context note):** Global crypto market cap passed `$4 trillion` for the first time in 2025, peaking around `$4.30 trillion` on October 6, 2025, with Bitcoin near `$2.4 trillion` (~58%–60% dominance). Optional polish: note subsequent volatility (closing 2025 around `$3.0T`). Passes as printed.
- **Move assessed:** `"evidence that private crypto mainly served speculation and crime while failing as money — for example, a decade in which almost no one paid for ordinary goods in crypto and most volume traced to fraud or laundering."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0024:private-crypto#1` | money outside state control protects savers from inflation, surveillance and account freezes | `keep` | — | Gladstein, 2021, *Journal of Democracy* / HRF (censorship resistance under capital controls and high inflation); Hayek, 1976 |
| `R:xpo0024:private-crypto#2` | open networks innovate faster than official money. | `keep` | — | Nakamoto, 2008, *Bitcoin Whitepaper*; Binance Research, 2025 (permissionless programmable settlement protocols) |
| `R:xpo0024:private-crypto#3` | a bearer asset no government can seize or debase is the first real check on monetary power in a century | `framing` | advocates see a self-custodied bearer asset no government can seize or debase as the first real check on state monetary power in a century | Nakamoto, 2008 (fixed 21M supply schedule, cryptographic self-custody); Hayek, 1976 |
| `R:xpo0024:private-crypto#4` | the unbanked and the dissident both need money that asks no permission. | `keep` | — | Gladstein, 2021, HRF; Bitcoin Policy Institute, 2024–2025 (permissionless access where banks or states exclude users) |

#### Pole: `government-coin` — Government coin (CBDC)
- **Searches logged (verbatim):**
  9. `Atlantic Council CBDC Tracker 2025 134 countries 98% global GDP launched pilot central bank digital currency`
  10. `BIS Bank for International Settlements CBDC public money financial inclusion payment competition stablecoins`
- **Sources consulted:** Atlantic Council GeoEconomics Center, *Central Bank Digital Currency Tracker* (late 2024 / early 2025 snapshot: 134 countries representing 98% of global GDP, 3 launched, **44 in pilot**; Jul 2025 snapshot: **137 countries**, 3 launched, **49 in pilot**, **36 in research**; May 2026 snapshot: **146 countries**, >98% of global GDP, 3 launched, **41 in pilot**); Bank for International Settlements (BIS), Paper No. 159, Aug 2025, *2024 BIS Survey on Central Bank Digital Currencies and Crypto* (91% of 93 central banks exploring CBDC); BIS Financial Stability Institute, FSI Insights No. 41, Mar 2022 (financial inclusion & offline CBDC design); BIS Working Paper No. 1301, Nov 2025 & BIS *Annual Economic Report* 2025/2026 Ch. III (preserving public monetary anchor alongside private stablecoins and instant fiscal transfers).
- **Sources rejected / not relied on:** Secondary news articles that miscopied the Atlantic Council's `36 in research` column as `36 in pilot`.
- **Statistic verdict — FACTUAL ERROR: COLUMN SWAP (Policy 2 repair):** Shipped text prints `"134 countries representing 98% of global GDP were exploring central bank digital currencies in 2025, with 3 launched and 36 in pilot (Atlantic Council CBDC Tracker, 2025)."` In the Atlantic Council Tracker, **`36` was the `research` column, not `pilot`!** At the 134-country milestone (late 2024 / early 2025), **44** countries were in pilot; by July 2025, **137 countries** (98% of global GDP) were exploring CBDCs with **3 launched**, **49 in pilot**, and 36 in research (and by May 2026, **146 countries**, 3 launched, **41 in pilot**). **Proposed wording:** `"137 countries representing 98% of global GDP were exploring central bank digital currencies in July 2025, with 3 launched and 49 in pilot (Atlantic Council CBDC Tracker, July 2025; updated to 146 countries and 41 pilots by May 2026)."`
- **Move assessed:** `"evidence that a CBDC could not be built without transaction surveillance or disintermediation of banks — for example, a pilot in which the central bank could see every payment and commercial deposits fled."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0024:government-coin#1` | a public digital currency gives everyone direct access to central-bank money, faster payments and a public alternative to private payment monopolies. | `keep` | — | BIS *Annual Economic Report* 2025/2026, Ch. III (public digital settlement rail countering private payment rents) |
| `R:xpo0024:government-coin#2` | it extends financial inclusion to people banks ignore | `keep` | — | BIS FSI Insights No. 41, 2022 (zero-fee basic digital wallets and offline CBDC access for unbanked households) |
| `R:xpo0024:government-coin#3` | it preserves the public's claim on money as private stablecoins take over | `keep` | — | BIS Paper No. 159, Aug 2025; BIS WP No. 1301, Nov 2025 (singleness of money and sovereign monetary anchor against private stablecoins) |
| `R:xpo0024:government-coin#4` | it lets the state deliver benefits instantly and cheaply. | `keep` | — | BIS *Annual Economic Report* 2025, Ch. III (direct fiscal disbursement without commercial-bank or check-cashing leakage) |

---

### 17. `xpo0025` — Inflation
*Subcategory: the value of money · Question: "Whether the government should act to bring down the prices people pay, and how."*

#### Pole: `act-to-bring-prices-down` — Act to bring prices down
- **Searches logged (verbatim):**
  11. `BLS CPI inflation June 2022 9.1 percent 40-year high Federal Reserve 2 percent target`
  12. `Isabella Weber sellers inflation strategic price controls anti-price gouging distributional impact inflation poor cash rich assets`
- **Sources consulted:** U.S. Bureau of Labor Statistics (BLS), *Consumer Price Index Summary — June 2022* (12-month CPI-U peaked at `9.1%`, largest 12-month increase since Nov 1981); Board of Governors of the Federal Reserve System (longer-run `2%` inflation target formally specified in PCE price index); Weber, I.M. & Wasner, E., 2023, "Sellers' Inflation, Profits and Conflict: Why Can Large Firms Hike Prices in an Emergency?", *Review of Keynesian Economics*, 11(2): 183–213; Weber, I.M. & Semieniuk, G., 2024, PERI Working Paper (top 1% captured ~50% of 2022 U.S. fossil-fuel windfalls vs bottom 50% ~1%); Erosa, A. & Ventura, G., 2002, "On Inflation as a Regressive Consumption Tax", *Journal of Monetary Economics*, 49(4): 761–795 (cash-heavy lower-income households hit hardest by inflation).
- **Sources rejected / not relied on:** Editorial claims that "greedflation" explained 100% of 2021–2022 inflation without noting supply bottlenecks.
- **Statistic verdict — VERIFIED EXACT (minor technical precision note):** BLS CPI-U 12-month inflation peaked at `9.1%` in June 2022 (highest since November 1981 — 40-year high). Minor technical note: the Federal Reserve's formal `2%` target is measured in PCE inflation rather than CPI-U (though the benchmark comparison is standard in public discussion). Passes as printed.
- **Move assessed:** `"evidence that interventions produced shortages worse than the price rises they targeted — for example, price caps that emptied shelves or rationing that favoured the connected."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0025:act-to-bring-prices-down#1` | inflation is a tax falling hardest on those least able to hedge | `rewrite` | inflation acts as a regressive tax falling hardest on those least able to hedge — lower-income households hold cash and wages while the wealthy hold appreciating assets | Erosa & Ventura, 2002, *JME* 49(4): 761–795; Weber & Semieniuk, 2024 (folds dangling fragment `#3`) |
| `R:xpo0025:act-to-bring-prices-down#3` | — the poor hold cash, the rich hold assets | `retire` | — *(folded into `#1`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0025:act-to-bring-prices-down#1` |
| `R:xpo0025:act-to-bring-prices-down#2` | government has tools — supply, competition, targeted relief — and a duty to use them. | `keep` | — | Weber & Wasner, 2023, *Review of Keynesian Economics* 11(2): 183–213 (antitrust, strategic reserves, supply expansion, and targeted relief) |
| `R:xpo0025:act-to-bring-prices-down#4` | a price spike in food, rent and fuel is a pay cut the worker never voted for | `keep` | — | Erosa & Ventura, 2002, *JME* (essentials-weighted real wage erosion on working households) |
| `R:xpo0025:act-to-bring-prices-down#5` | letting prices run while telling people to wait for the market is abdication. | `keep` | — | Weber & Wasner, 2023, *ROKE* 11(2): 206–210 (case for active public stabilization during bottleneck price shocks) |

#### Pole: `guard-the-currency-hands-off-prices` — Guard the currency, hands off prices
- **Searches logged (verbatim):**
  13. `BLS CPI June 2023 3.0 percent disinflation from 9.1 percent June 2022 Federal Reserve rate hikes`
  14. `Milton Friedman "Inflation is always and everywhere a monetary phenomenon" Nixon price controls 1971 shortages black markets`
- **Sources consulted:** U.S. Bureau of Labor Statistics, *Consumer Price Index Summary — June 2023* (12-month CPI-U fell from `9.1%` in June 2022 to `3.0%` in June 2023); Federal Reserve FOMC statements (11 rate hikes totaling 525 bps from Mar 2022 to Jul 2023, with zero federal price controls); Friedman, M., 1970, *The Counter-Revolution in Monetary Theory*, IEA Occasional Paper 33 ("Inflation is always and everywhere a monetary phenomenon"); Friedman, M., Aug 30, 1971, "The Freeze", *Newsweek* (critiquing Nixon's Aug 15, 1971 wage-price freeze, followed by 1973 meat/fuel shortages and ~11% inflation in 1974).
- **Sources rejected / not relied on:** Unsourced claims attributing the entire 2022–2023 disinflation exclusively to monetary tightening without acknowledging supply normalization (addressed via holder-voice framing on `#3`).
- **Statistic verdict — VERIFIED EXACT:** BLS CPI-U fell from `9.1%` (June 2022) to `3.0%` (June 2023) following the fastest FOMC tightening cycle since the early 1980s, with no price controls imposed. Passes as printed.
- **Move assessed:** `"cases where price rises were driven by monopoly markups that sound money could not touch — for example, concentrated sectors raising margins while input costs fell."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0025:guard-the-currency-hands-off-prices#1` | inflation is a monetary phenomenon, and defending the currency's value is the state's whole job here | `keep` | — | Friedman, 1970, *The Counter-Revolution in Monetary Theory*, IEA Occasional Paper 33 |
| `R:xpo0025:guard-the-currency-hands-off-prices#2` | interfering with individual prices creates shortages and black markets. | `keep` | — | Friedman, Aug 30, 1971, *Newsweek* (Nixon 1971–1974 freeze distortions and shortages) |
| `R:xpo0025:guard-the-currency-hands-off-prices#3` | the 2022 disinflation proved the point — rates did the work, not controls | `framing` | monetarists point to the 2022–2023 disinflation — CPI falling from 9.1% to 3.0% under rate hikes without price controls — as vindication of monetary restraint | BLS CPI-U (Jun 2022–Jun 2023); FOMC tightening cycle (2022–2023) |
| `R:xpo0025:guard-the-currency-hands-off-prices#4` | a government that starts setting prices will not stop at the ones that are high. | `keep` | — | Friedman, 1971, *Newsweek* (regulatory ratchet of controls expanding from wages/essentials across supply chains) |

#### Pole: `leave-prices-to-the-market` — Leave prices to the market
- **Searches logged (verbatim):**
  15. `Friedrich Hayek 1945 "The Use of Knowledge in Society" prices as information signals supply response price controls queues`
  16. `Rockoff 1984 "Drastic Measures" price controls shortages queues black markets "cure for high prices is high prices" supply chain healing 2023`
- **Sources consulted:** Hayek, F.A., Sep 1945, "The Use of Knowledge in Society", *American Economic Review*, 35(4): 519–530 (prices as decentralized scarcity signals calling forth supply and conservation); Rockoff, H., 1984, *Drastic Measures: A History of Wage and Price Controls in the United States*, Cambridge University Press (historical record of queues, quality degradation, and black markets under WWII/Nixon controls); Shapiro, A.H., Jun 2023, Federal Reserve Bank of San Francisco *Economic Letter* (attributing roughly 60% of the 2021–2022 PCE inflation surge to supply-side disruptions whose healing drove disinflation); U.S. Bureau of Labor Statistics, CPI-U (Jun 2022 `9.1%` → Jun 2023 `3.0%`).
- **Sources rejected / not relied on:** Absolutist blog claims asserting zero exceptions to price-control failure in short-term wartime rationing (softened in `#4`).
- **Statistic verdict — VERIFIED EXACT (cross-pole reuse noted):** BLS CPI-U fell from `9.1%` (June 2022) to `3.0%` (June 2023) with no price controls imposed, and SF Fed research (Shapiro, 2023) supports the supply-chain healing interpretation. Note that this pole reuses the same BLS figures as `guard-the-currency-hands-off-prices` with a distinct supply-side causal emphasis. Passes as printed.
- **Move assessed:** `"evidence that essential-goods pricing in emergencies systematically produced exploitation markets could not correct — for example, disaster-zone gouging that left the poor without water or fuel while supplies sat in warehouses."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0025:leave-prices-to-the-market#1` | prices are information, and suppressing them hides scarcity rather than curing it | `keep` | — | Hayek, 1945, "The Use of Knowledge in Society", *AER* 35(4): 526–528 |
| `R:xpo0025:leave-prices-to-the-market#2` | high prices are themselves the signal that calls forth supply. | `rewrite` | high prices are themselves the signal that calls forth new production — as seen when the 2022 price spike drew in supply and shelves refilled without rationing | Hayek, 1945, *AER*; Shapiro, 2023, SF Fed *Economic Letter* (folds dangling fragment `#3`) |
| `R:xpo0025:leave-prices-to-the-market#3` | — the 2022 spike drew in production and the shelves refilled | `retire` | — *(folded into `#2`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0025:leave-prices-to-the-market#2` |
| `R:xpo0025:leave-prices-to-the-market#4` | every price control in history has produced a queue, a black market, or both | `framing` | market advocates point to the long history of price controls producing queues, black markets, or quality erosion whenever ceilings bind | Rockoff, 1984, *Drastic Measures*, CUP, Ch. 4–7 (softened from absolutist `"every ... in history"`) |
| `R:xpo0025:leave-prices-to-the-market#5` | the cure for high prices is high prices. | `keep` | — | Classic commodity-market maxim grounded in Hayek (1945) supply-elasticity mechanism |

---

### 18. `xpo0102` — The monetary standard
*Subcategory: the value of money · Question: "What should money be backed by — fiat under a central bank, a gold or commodity standard, or free banking with competing currencies?"*

#### Pole: `fiat-money-central-bank` — Fiat money under a central bank
- **Searches logged (verbatim):**
  17. `BIS Triennial Central Bank Survey 2022 2025 US dollar 88 percent foreign exchange turnover 7.5 trillion daily`
  18. `Barry Eichengreen "Golden Fetters" Bernanke gold standard Great Depression fiat money lender of last resort monetary flexibility`
- **Sources consulted:** Bank for International Settlements (BIS), *Triennial Central Bank Survey of Foreign Exchange and Over-the-counter (OTC) Derivatives Markets in 2022* (Apr 2022: USD on one side of `88.4%` [rounded to `88%`] of `$7.5 trillion` daily FX turnover; **Apr 2025 Triennial Survey**: `89.2%` of `$9.5 trillion` final / `$9.6 trillion` prelim daily turnover); Eichengreen, B., 1992, *Golden Fetters: The Gold Standard and the Great Depression, 1919–1939*, Oxford University Press (gold standard transmitted deflation and blocked recovery; countries leaving gold earlier recovered faster); Bernanke, B.S., Feb 1995, "The Macroeconomics of the Great Depression: A Comparative Approach", *Journal of Money, Credit and Banking*, 27(1): 1–28; Bernanke, B.S., 2013, *The Federal Reserve and the Financial Crisis*, Princeton University Press (fiat lender-of-last-resort flexibility).
- **Sources rejected / not relied on:** Unsourced claims that the U.S. dollar's global FX share has collapsed below 50%.
- **Statistic verdict — VERIFIED EXACT (optional 2025 refresh note):** BIS Triennial Survey 2022 exact (`88.4%` → `88%`, `$7.5 trillion` daily turnover in April 2022). Optional refresh: the April 2025 BIS Triennial Survey recorded USD at `89.2%` of `$9.5 trillion` daily turnover. Passes as printed.
- **Move assessed:** `"a long-run record showing fiat regimes systematically debased savings compared with anchored ones — for example, a century of data in which fiat savers lost real value while commodity-money savers did not."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0102:fiat-money-central-bank#1` | flexible money lets policy respond to crises and growth | `keep` | — | Eichengreen, 1992, *Golden Fetters*, OUP; Bernanke, 1995, *JMCB* 27(1): 1–28 (lender-of-last-resort and counter-cyclical monetary expansion) |
| `R:xpo0102:fiat-money-central-bank#2` | every modern economy runs on managed fiat without returning to commodity limits. | `keep` | — | Eichengreen, 1992; BIS Triennial Survey, 2022/2025 (universal adoption of managed fiat regimes post-1971) |
| `R:xpo0102:fiat-money-central-bank#3` | a gold standard would hand monetary policy to miners and hoarders | `keep` | — | Bernanke, 2013, *The Federal Reserve and the Financial Crisis*, Lecture 1 (money supply tied to geological discoveries and private hoarding) |
| `R:xpo0102:fiat-money-central-bank#4` | the dollar's dominance is itself the proof — the world chooses fiat dollars because they work. | `framing` | defenders of fiat point to the dollar's enduring 88%–89% share of global FX turnover as revealed preference: global markets keep choosing managed fiat dollars because they work | BIS Triennial Central Bank Survey, 2022 & 2025 |

#### Pole: `gold-or-commodity-standard` — A gold or commodity standard
- **Searches logged (verbatim):**
  19. `Bretton Woods $35 an ounce August 1971 Nixon shock Federal Reserve history US dollar purchasing power loss since 1913 CPI`
  20. `Lewis Lehrman Judy Shelton Ludwig von Mises gold standard sound money discipline government spending protect savers`
- **Sources consulted:** Federal Reserve History, "Nixon Ends Convertibility of U.S. Dollars to Gold and Announces Wage/Price Controls" (Bretton Woods `$35/oz`, 1944 to Aug 15, 1971); U.S. Bureau of Labor Statistics, CPI-U historical series (1913=`9.9`, 1971=`40.5`, Nov 2026=`336.040` → **97.1%** purchasing-power loss since 1913, **87.9%** since 1971); Mises, L. von, 1912/1953, *The Theory of Money and Credit*, Part IV (gold standard as institutional check on political money creation); Paul, R. & Lehrman, L., 1982, *The Case for Gold: A Minority Report of the U.S. Gold Commission*, Cato Institute; Shelton, J., 2024, *Good as Gold: How to Unleash the Power of Sound Money*, Encounter Books.
- **Sources rejected / not relied on:** Gold-dealer sales pitches promising risk-free investment returns.
- **Statistic verdict — COUNTER-POLE CLAUSE (Policy 1 — Owner Call #2):** Bretton Woods `$35/oz` (1944–Aug 1971) is exact, **but** the trailing clause `"— and no major economy has returned to a commodity standard since"` argues *against* the pole! Recommend replacing/pairing with BLS CPI-U purchasing-power loss: `"Under Bretton Woods the dollar was convertible into gold at $35 an ounce from 1944 until August 1971; since that link ended, the dollar has lost 87.9% of its purchasing power (and 97.1% since 1913; US Bureau of Labor Statistics CPI-U through November 2026)."`
- **Move assessed:** `"evidence that commodity standards transmitted shocks and deflations worse than fiat crises — for example, the gold standard's role in deepening the Great Depression."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0102:gold-or-commodity-standard#1` | anchoring money to something governments cannot print disciplines spending | `keep` | — | Mises, 1912/1953, *Theory of Money and Credit*, Part IV; Paul & Lehrman, 1982, *The Case for Gold* |
| `R:xpo0102:gold-or-commodity-standard#2` | protects savers | `rewrite` | a commodity anchor protects ordinary savers from steady erosion of their purchasing power | Shelton, 2024, *Good as Gold*; BLS CPI-U (standalone complete sentence replacing 2-word fragment) |
| `R:xpo0102:gold-or-commodity-standard#3` | fiat's short history is a history of debasement. | `rewrite` | hard-money advocates argue that fiat's history is a record of steady debasement — the US dollar has lost over 90% of its purchasing power since 1913 (97.1% through 2026) | BLS CPI-U (1913=9.9 → Nov 2026=336.040); Paul & Lehrman, 1982 (folds dangling fragment `#4`) |
| `R:xpo0102:gold-or-commodity-standard#4` | — the dollar has lost over 90% of its purchasing power since 1913 | `retire` | — *(folded into `#3`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0102:gold-or-commodity-standard#3` |
| `R:xpo0102:gold-or-commodity-standard#5` | a commodity standard takes the printing press out of politicians' hands | `keep` | — | Mises, 1912/1953, Part IV; Shelton, 2024, *Good as Gold* |
| `R:xpo0102:gold-or-commodity-standard#6` | sound money is the precondition of honest prices. | `keep` | — | Mises, 1912/1953 (stable unit of account required for long-term economic calculation and contracts) |

#### Pole: `free-banking-competing-currencies` — Free banking; competing currencies, no legal tender
- **Searches logged (verbatim):**
  21. `Lawrence White 1984 "Free Banking in Britain" Scotland 1716 1845 competing private note-issuing banks stability`
  22. `Kevin Dowd George Selgin Friedrich Hayek competing currencies no legal tender monopoly issuer reputation discipline`
- **Sources consulted:** White, L.H., 1984 (2nd ed. 1995), *Free Banking in Britain: Theory, Experience, and Debate, 1800–1845*, Cambridge University Press / IEA (Scottish free banking 1716–1845: competitive private note issuance, no central bank, no general systemic collapse); Hayek, F.A., 1976, *Denationalisation of Money*, IEA (repeal of legal-tender monopolies so issuers compete on purchasing-power stability); Selgin, G., 1988, *The Theory of Free Banking*, Rowman & Littlefield; Dowd, K., 1993, *Laissez-Faire Banking*, Routledge; Selgin, G. & White, L.H., Dec 1994, *Journal of Economic Literature*, 32(4): 1718–1749 (also noting scholarly counter-arguments from Rothbard/Sechrest on Scottish option clauses and Bank of England indirect backstop).
- **Sources rejected / not relied on:** Uncited summaries claiming Scottish free banking had zero individual bank failures (distinguishing individual failures like Ayr Bank 1772 from general systemic collapse).
- **Statistic verdict — VERIFIED EXACT:** White (1984, CUP) accurately documents Scotland's competitive note-issuing system (1716–1845) experiencing no general banking collapse and greater stability than restricted English banking. Passes as printed.
- **Move assessed:** `"evidence that competing-currency systems collapsed into confusion or monopoly in practice — for example, a free-banking era ending in wildcat fraud and a public demand for a single issuer."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0102:free-banking-competing-currencies#1` | competition disciplined private note issuers historically | `keep` | — | White, 1984, *Free Banking in Britain*, Ch. 2; Selgin & White, 1994, *JEL* 32(4): 1720–1726 |
| `R:xpo0102:free-banking-competing-currencies#2` | no single issuer should be trusted | `keep` | — | Hayek, 1976, *Denationalisation of Money*, IEA, §§I–III |
| `R:xpo0102:free-banking-competing-currencies#3` | people should choose the money that holds value. | `keep` | — | Hayek, 1976; Dowd, 1993, *Laissez-Faire Banking* (abolishing legal-tender compulsion) |
| `R:xpo0102:free-banking-competing-currencies#4` | a monopoly issuer has no incentive to be honest, while competing issuers live or die by their reputation | `keep` | — | Selgin, 1988, *The Theory of Free Banking*, Ch. 3; Hayek, 1976 (adverse clearing and brand capital) |
| `R:xpo0102:free-banking-competing-currencies#5` | Scotland ran free banking for over a century without a general collapse. | `keep` | — | White, 1984, *Free Banking in Britain*, Ch. 2 (1716–1845 Scottish free-banking record) |

---

### 19. `xpo0013` — Minimum wage
*Subcategory: livelihood · Question: "Whether the federal government should set a minimum wage, and at what level."*

#### Pole: `higher-federal-floor` — Higher federal floor
- **Searches logged (verbatim):**
  23. `BLS "Characteristics of Minimum Wage Workers" 2024 1.0 percent hourly workers at or below $7.25 federal minimum`
  24. `Card Krueger 1994 Dube 2019 monopsony minimum wage spillover effects productivity gap EPI food stamps subsidy low-wage employers`
- **Sources consulted:** U.S. Bureau of Labor Statistics (BLS), Report 1115, Jun 2025, *Characteristics of Minimum Wage Workers, 2024* (`1.0%` — 843,000 of 80.3M hourly-paid workers — earned at or below `$7.25`); U.S. Government Accountability Office (GAO), GAO-26-108703, Aug 2026 (13.8M working adults enrolled in Medicaid and 10.6M in SNAP); Economic Policy Institute (EPI), 2026 *Productivity–Pay Gap* update (1979–2025 net productivity `+90.2%` vs typical worker hourly pay `+33.0%`); Card, D. & Krueger, A.B., 1994/2000, *American Economic Review*; Cengiz, D., Dube, A., Lindner, A., & Zipperer, B., Aug 2019, "The Effect of Minimum Wages on Low-Wage Jobs", *Quarterly Journal of Economics*, 134(3): 1405–1454 (138 state increases, minimal disemployment); Dube, A., Manning, A., & Naidu, S., 2025, *AER* (monopsony); Autor, D., Manning, A., & Smith, C., 2016, *AEJ: Applied Economics* (spillover wage effects above the floor).
- **Sources rejected / not relied on:** Partisan advocacy estimates conflating all part-time workers on public benefits with full-time minimum-wage workers without controlling for household size.
- **Statistic verdict — COUNTER-POLE / AMBIGUOUS STATISTIC (Policy 1 — Owner Call #2):** BLS Report 1115 (`1.0%` of hourly workers at or below `$7.25` in 2024) is numerically exact, **but** opponents routinely cite `"only 1.0%"` to argue the federal floor is largely non-binding! Flag for owner call to replace with a directly pro-pole statistic: `"In 2024, 13.8 million working U.S. adults relied on Medicaid and 10.6 million on SNAP (US Government Accountability Office, GAO-26-108703, 2026), while net productivity rose 90.2% from 1979 to 2025 against 33.0% for typical hourly pay (Economic Policy Institute, 2026)."`
- **Move assessed:** `"credible evidence that a substantially higher floor caused large job losses among the low-paid it aimed to help."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0013:higher-federal-floor#1` | full-time work should not leave a family in poverty | `keep` | — | Normative living-wage commitment; FLSA 1938 legislative purpose ("minimum standard of living necessary for health, efficiency, and general well-being") |
| `R:xpo0013:higher-federal-floor#2` | employers should not be subsidised by food stamps for their own staff | `keep` | — | GAO-26-108703, Aug 2026 (10.6M working adults on SNAP, 13.8M on Medicaid); UC Berkeley Labor Center, 2015/2021 |
| `R:xpo0013:higher-federal-floor#3` | a floor restores bargaining power monopsonistic employers erode. | `keep` | — | Cengiz, Dube, Lindner, & Zipperer, 2019, *QJE* 134(3): 1405–1454; Dube, Manning, & Naidu, 2025, *AER* |
| `R:xpo0013:higher-federal-floor#4` | productivity has soared while the minimum wage has not — the gap is a transfer from workers to owners | `framing` | proponents point out that productivity has climbed far faster than the real minimum wage since 1979, arguing the widening gap transfers gains from workers to owners | EPI, 2026, *Productivity–Pay Gap* (net productivity +90.2% vs typical pay +33.0%, 1979–2025; federal `$7.25` eroded in real terms since 2009) |
| `R:xpo0013:higher-federal-floor#5` | a higher floor lifts pay up the ladder, not just at the bottom. | `keep` | — | Autor, Manning, & Smith, 2016, *AEJ: Applied Economics* 8(1): 58–99; Cengiz et al., 2019, *QJE* (documented wage spillovers into nearby wage tiers) |

#### Pole: `a-modest-federal-floor` — A modest federal floor
- **Searches logged (verbatim):**
  25. `US Department of Labor state minimum wages 30 states District of Columbia $18.40 2026 federal floor $7.25`
  26. `Arindrajit Dube regional minimum wage federal backstop median wage ratio CBO 2021 Raise the Wage Act employment cost of living`
- **Sources consulted:** U.S. Department of Labor (DOL), Wage and Hour Division, *Consolidated Minimum Wage Table* (effective Sep 30, 2026: `30 states + DC` above `$7.25`; DC highest at `$18.40` eff. Jul 1, 2026; WA highest state at `$17.13`); Dube, A., Jun 2014, *Designing Thoughtful Minimum Wage Policy at the State and Local Levels*, Hamilton Project / Brookings (federal backstop calibrated to regional median wages so high-cost metros can go higher); Dube, A. & Lindner, A., 2024, *Journal of Economic Perspectives* (local median-wage bite ratios); Congressional Budget Office (CBO), Feb 2021 & Dec 2023, *The Budgetary Effects of the Raise the Wage Act* (trade-offs between poverty reduction and employment effects across wage levels).
- **Sources rejected / not relied on:** Outdated 2021 state minimum-wage tables preceding 2024–2026 state ballot increases.
- **Statistic verdict — VERIFIED EXACT:** U.S. DOL Consolidated Table (effective September 30, 2026) confirms `30 states + DC` set minimum wages above `$7.25`, with DC highest at `$18.40`. Passes as printed.
- **Move assessed:** `"evidence that a modest floor was either useless against poverty or as harmful as a high one — for example, data showing it changed nobody's pay while still costing the most marginal jobs."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0013:a-modest-federal-floor#1` | a low national backstop prevents the worst exploitation without pricing marginal workers out of jobs in low-cost regions | `keep` | — | Dube, 2014, Hamilton Project / Brookings; CBO, 2021/2023 (smaller disemployment risk when floor stays modest relative to local median wages) |
| `R:xpo0013:a-modest-federal-floor#2` | states can go higher where costs justify it. | `keep` | — | U.S. DOL Consolidated Table (Sep 2026: 30 states + DC setting higher local floors up to `$18.40`) |
| `R:xpo0013:a-modest-federal-floor#3` | the federal floor is a floor, not a living wage — it stops the race to the bottom while leaving room for local judgement | `keep` | — | Dube, 2014, Hamilton Project; Dube & Lindner, 2024, *JEP* (federalism-compatible baseline) |
| `R:xpo0013:a-modest-federal-floor#4` | a modest floor that survives is worth more than a high one that gets repealed. | `keep` | — | Political-durability rationale in bipartisan policy design (CBO 2021/2023 moderate-tier proposals) |

#### Pole: `no-federal-floor` — No federal floor
- **Searches logged (verbatim):**
  27. `five states no state minimum wage Alabama Louisiana Mississippi South Carolina Tennessee July 24 2009 longest stretch since 1938`
  28. `Neumark Shirley 2022 minimum wage employment effects teenagers low-skilled workers Thomas Sowell Stigler 1946`
- **Sources consulted:** U.S. Department of Labor, Wage and Hour Division (five states without state minimum wage statutes: AL, LA, MS, SC, TN; federal `$7.25` unchanged since Jul 24, 2009 — longest nominal freeze since FLSA 1938); Neumark, D. & Shirley, P., Jul 2022, "Myth or Measurement: What Does the New Minimum Wage Research Say about Minimum Wages and Job Loss in the United States?", *Industrial Relations*, 61(4): 384–417 (`79.2%` of U.S. studies since 1992 report negative preferred employment elasticities, sharpest for teens and less-skilled workers); Stigler, G.J., Jun 1946, "The Economics of Minimum Wage Legislation", *American Economic Review*, 36(3): 358–365; Sowell, T., 2015, *Basic Economics*, 5th ed., Ch. 11 (first-rung ladder and regional cost disparities).
- **Sources rejected / not relied on:** Uncontrolled single-county restaurant anecdotes.
- **Statistic verdict — VERIFIED EXACT (context baseline; empirical complement noted):** U.S. DOL confirms AL, LA, MS, SC, and TN have no state minimum wage and `$7.25` has been unchanged since July 24, 2009 (longest stretch since 1938). Passes as printed; note Neumark & Shirley (2022, *Industrial Relations*: `79.2%` negative preferred employment elasticities across post-1992 U.S. studies) as a strong optional empirical complement.
- **Move assessed:** `"evidence that abolishing floors left low-wage workers no worse off was false — i.e. that floors raised pay without the predicted job losses at scale."` — **Keep** *(minor polish note: the opening double-negative `"evidence that ... was false"` is clunky and could be tightened to `"evidence that statutory floors raise low-wage pay at scale without the predicted job losses"`).*

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0013:no-federal-floor#1` | a single national wage cannot fit Mississippi and Manhattan | `keep` | — | Stigler, 1946, *AER* 36(3): 358–365 (regional productivity and cost-of-living heterogeneity) |
| `R:xpo0013:no-federal-floor#2` | floors price the least-skilled out of first jobs | `keep` | — | Neumark & Shirley, 2022, *Industrial Relations* 61(4): 384–417 (negative elasticities concentrated among teens and less-skilled entrants) |
| `R:xpo0013:no-federal-floor#3` | wages should be set by agreement and local law. | `keep` | — | Sowell, 2015, *Basic Economics*, Ch. 11 (freedom of contract and state/local subsidiarity) |
| `R:xpo0013:no-federal-floor#4` | the workers a floor is meant to help are the ones whose jobs it destroys — teenagers, the unskilled, the formerly incarcerated | `framing` | critics warn that mandatory floors fall hardest on the marginal workers they aim to help — teenagers, entry-level workers, and the formerly incarcerated — by pricing out first-rung jobs | Neumark & Shirley, 2022, *Industrial Relations*; Sowell, 2015, Ch. 11 |
| `R:xpo0013:no-federal-floor#5` | the best anti-poverty policy is a job, not a mandated wage for a job that no longer exists. | `keep` | — | Stigler, 1946, *AER*; Sowell, 2015, Ch. 11 (real minimum wage of an uncreated job is zero) |

---

### 20. `xpo0014` — Labor Rights
*Subcategory: livelihood · Question: "Workers' right to organize and bargain, and the rules around it."*

#### Pole: `strong-labor-protections` — Strong labor protections
- **Searches logged (verbatim):**
  29. `BLS Union Members 2024 9.9 percent 20.1 percent 1983 5.9 private 32.2 public $1,337 $1,138 median weekly earnings`
  30. `Farber Herbst Kuziemko Naidu 2021 QJE "Unions and Inequality" Freeman Medoff 1984 "What Do Unions Do" countervailing power wage share`
- **Sources consulted:** U.S. Bureau of Labor Statistics (BLS), USDL-25-0105, Jan 28, 2025, *Union Members — 2024* (`9.9%` overall vs `20.1%` in 1983; `5.9%` private vs `32.2%` public; full-time median weekly earnings `$1,337` union vs `$1,138` nonunion; 2025 update USDL-26-0229: `10.0%`, `5.9%` private, `32.9%` public, `$1,404` vs `$1,174`); Freeman, R.B. & Medoff, J.L., 1984, *What Do Unions Do?*, Basic Books (collective voice, workplace safety, middle-class wage compression); Farber, H.S., Herbst, D., Kuziemko, I., & Naidu, S., Aug 2021, "Unions and Inequality over the Twentieth Century: New Evidence from Survey Data", *Quarterly Journal of Economics*, 136(3): 1325–1385 (consistent 10–20 log-point union premium and inequality reduction); Stansbury, A. & Summers, L.H., 2020, *Brookings Papers on Economic Activity* (declining worker bargaining power explaining falling labor share).
- **Sources rejected / not relied on:** Uncontrolled comparisons treating raw union-vs-nonunion median earnings as pure causal union premium without noting occupation/industry composition (note: `#1–#5` rely on peer-reviewed causal work like Farber et al. 2021).
- **Statistic verdict — VERIFIED EXACT (optional 2025 refresh note):** Every single figure matches BLS USDL-25-0105 (Jan 2025, 2024 data) to the decimal (`9.9%`, `20.1%`, `5.9%`, `32.2%`, `$1,337`, `$1,138`). Passes as printed.
- **Move assessed:** `"evidence that strong protections mainly protected insiders while raising unemployment for outsiders."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0014:strong-labor-protections#1` | individual workers cannot bargain evenly with firms, so collective organisation is the counterweight that built middle-class wages and safety | `keep` | — | Freeman & Medoff, 1984, *What Do Unions Do?*, Ch. 1 & 6; Farber et al., 2021, *QJE* 136(3): 1325–1385 |
| `R:xpo0014:strong-labor-protections#3` | the decline of unions tracks the decline of the wage share almost exactly. | `framing` | labor economists and union advocates note that the decades-long decline in union density closely tracks the decline in labor's share of national income | Stansbury & Summers, 2020, *BPEA* (declining worker power hypothesis); Farber et al., 2021, *QJE* |
| `R:xpo0014:strong-labor-protections#4` | protections — the right to organise, to strike, to a safe workplace — are what turned industrial jobs into middle-class lives. | `keep` | — | Freeman & Medoff, 1984, *What Do Unions Do?*; Farber et al., 2021, *QJE* (mid-century "Great Compression") |
| `R:xpo0014:strong-labor-protections#5` | a labour market without countervailing power is a market where the employer sets the price of labour unilaterally. | `keep` | — | Stansbury & Summers, 2020, *BPEA*; NLRA 1935 §1 ("inequality of bargaining power") |

#### Pole: `basic-protections-voluntary-association` — Basic protections, voluntary association
- **Searches logged (verbatim):**
  31. `NCSL right-to-work states 26 Michigan repealed February 13 2024 Janus v AFSCME 2018 forced union dues`
  32. `National Right to Work Foundation Taft-Hartley Section 14b voluntary unionism compelled dues freedom of association`
- **Sources consulted:** National Conference of State Legislatures (NCSL), *Right-to-Work Resources* (`26` right-to-work states plus Guam; Michigan's 2023 repeal took effect **February 13, 2024**); Labor Management Relations Act of 1947 (Taft-Hartley Act), §14(b), 29 U.S.C. §164(b); *Communications Workers of America v. Beck*, 487 U.S. 735 (1988) (nonmember objection to political dues); *Janus v. AFSCME, Council 31*, 585 U.S. 878 (2018) (First Amendment bar on compelled public-sector agency fees); National Right to Work Legal Defense Foundation, *Employee Rights & Voluntary Unionism* briefs.
- **Sources rejected / not relied on:** Partisan state-growth charts attributing all Sunbelt migration solely to right-to-work statutes.
- **Statistic verdict — VERIFIED EXACT:** NCSL confirms `26` states have right-to-work laws and Michigan's repeal took effect February 13, 2024 (the first state repeal in nearly six decades since Indiana 1965). Passes as printed.
- **Move assessed:** `"evidence that voluntariness alone collapsed organising wherever employers resisted — for example, workplaces where free-riding hollowed out a union that most workers still wanted."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0014:basic-protections-voluntary-association#1` | workers must be free to organise, and equally free not to join or pay | `keep` | — | Taft-Hartley Act §14(b) (1947); *Janus v. AFSCME*, 585 U.S. 878 (2018) (symmetric freedom of association and non-association) |
| `R:xpo0014:basic-protections-voluntary-association#2` | protection of the right, without compulsion either way, is the liberal settlement. | `keep` | — | *Janus v. AFSCME*, 585 U.S. 878 (2018), Slip Op. at 8–11; NRTW Legal Defense Foundation |
| `R:xpo0014:basic-protections-voluntary-association#3` | forced dues are a tax on workers who never chose the union | `keep` | — | *CWA v. Beck*, 487 U.S. 735 (1988); *Janus v. AFSCME*, 585 U.S. 878 (2018) |
| `R:xpo0014:basic-protections-voluntary-association#4` | a union that cannot persuade its own members to stay has lost its mandate. | `keep` | — | NRTW Foundation voluntary-unionism principle (accountability through voluntary membership retention) |

#### Pole: `voluntary-association-only` — Voluntary association only
- **Searches logged (verbatim):**
  33. `BLS Union Members 2024 16.0 million represented 14.3 million members 1.8 million covered nonmembers`
  34. `Richard Epstein "A Common Law for Labor Relations" 1983 exclusive representation NLRA Wagner Act free contract voluntary association`
- **Sources consulted:** U.S. Bureau of Labor Statistics (BLS), USDL-25-0105, Jan 28, 2025, *Union Members — 2024* (`16.023M` represented, `14.255M` members, `1.768M` [`~1.8M`] covered nonmembers); Epstein, R.A., Jul 1983, "A Common Law for Labor Relations: A Critique of the New Deal Labor Legislation", *Yale Law Journal*, 92(8): 1357–1408 (critique of NLRA §9(a) exclusive representation and statutory monopoly bargaining in favor of common-law free contract); National Labor Relations Act, 29 U.S.C. §159(a) (exclusive bargaining agent rule); *Janus v. AFSCME*, 585 U.S. 878 (2018) (critique of compelled speech/subsidy for private organizations).
- **Sources rejected / not relied on:** Non-scholarly polemics misstating NLRA coverage rules.
- **Statistic verdict — VERIFIED EXACT:** BLS USDL-25-0105 (Jan 2025) reports `16.0M` (`16.023M`) represented, `14.3M` (`14.255M`) members, and `1.8M` (`1.768M`) represented nonmembers in 2024. Passes as printed.
- **Move assessed:** `"evidence that purely voluntary systems left systematic coercion by employers unanswered — for example, workplaces where firings for organising went unpunished and wages fell below subsistence."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0014:voluntary-association-only#1` | unions are private associations and should persuade, not be armed with state-enforced bargaining and dues | `keep` | — | Epstein, 1983, *Yale L.J.* 92(8): 1357–1408 (voluntary common-law association vs statutory bargaining monopoly) |
| `R:xpo0014:voluntary-association-only#2` | labour markets work when contracts are free. | `keep` | — | Epstein, 1983, *Yale L.J.* 92(8): 1364–1379 (bilateral freedom of contract and employment at will) |
| `R:xpo0014:voluntary-association-only#3` | exclusive representation forces workers to accept a bargaining agent they never chose | `keep` | — | NLRA §9(a), 29 U.S.C. §159(a); Epstein, 1983, *Yale L.J.* 92(8): 1386–1392 |
| `R:xpo0014:voluntary-association-only#4` | the state has no business compelling anyone to fund a private organisation. | `keep` | — | *Janus v. AFSCME*, 585 U.S. 878 (2018); Epstein, 1983 |

---

### 21. `xpo0026` — Social Security
*Subcategory: livelihood · Question: "Whether Social Security should be protected, reformed, or phased out."*

#### Pole: `protect-and-expand` — Protect and expand
- **Searches logged (verbatim):**
  35. `Social Security Administration 2024 68 million beneficiaries anti-poverty elderly CBPP lift the cap payroll tax`
  36. `Franklin Roosevelt Social Security earned right payroll contributions Altman Kingson expand Social Security lift taxable maximum`
- **Sources consulted:** Social Security Administration (SSA), *Monthly Statistical Snapshot, December 2024* (~`68 million` beneficiaries: ~54M retired workers/dependents, ~8M disabled, ~6M survivors); Center on Budget and Policy Priorities (CBPP), 2024–2025, *Social Security Lifts More People Above the Poverty Line Than Any Other Program* (lifts `23.5M` people including `~17M` seniors above official poverty, cutting 65+ poverty from `37.6%` to `10.3%`); Roosevelt, F.D., 1941 memo recorded by Luther Gulick (SSA History Archive: payroll taxes give contributors "a legal, moral, and political right" to benefits); Altman, N.J. & Kingson, E.R., 2015, *Social Security Works!* & 2021, *Social Security Works for Everyone!* (lifting the taxable-maximum payroll cap to close the long-term actuarial shortfall and expand benefits).
- **Sources rejected / not relied on:** Advocacy leaflets claiming lifting the taxable cap with no benefit cap automatically solves 100% of the shortfall forever without showing OCACT scoring assumptions.
- **Statistic verdict — VERIFIED EXACT:** SSA end-2024 data confirm roughly `68 million` Social Security beneficiaries. Passes as printed.
- **Move assessed:** `"evidence that expansion could not be financed without harming the workers who fund it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0026:protect-and-expand#1` | Social Security is the most effective anti-poverty programme in US history, especially for the elderly | `framing` | defenders point out that Social Security lifts more Americans — especially seniors — above the official poverty line than any other federal programme | CBPP, 2024–2025 (lifts ~23.5M people including ~17M seniors, reducing 65+ poverty from 37.6% to 10.3%) |
| `R:xpo0026:protect-and-expand#2` | its shortfall is fixable by revenue | `rewrite` | proponents argue that its projected shortfall is fixable on the revenue side — by lifting the payroll-tax cap and taxing higher earnings | Altman & Kingson, 2015/2021, *Social Security Works!*; SSA OCACT revenue-option estimates (folds dangling fragment `#4`) |
| `R:xpo0026:protect-and-expand#4` | — lift the cap, tax the wealthy | `retire` | — *(folded into `#2`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0026:protect-and-expand#2` |
| `R:xpo0026:protect-and-expand#3` | benefits are earned, not welfare. | `rewrite` | benefits are an earned insurance right, paid for by a lifetime of payroll contributions rather than means-tested welfare | Roosevelt, 1941 (Gulick memo, SSA History Archive); Altman & Kingson, 2015 (folds dangling fragment `#5`) |
| `R:xpo0026:protect-and-expand#5` | paid for by a lifetime of contributions | `retire` | — *(folded into `#3`; dangling participial fragment split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0026:protect-and-expand#3` |
| `R:xpo0026:protect-and-expand#6` | cutting it breaks the one promise every American worker has counted on | `keep` | — | Roosevelt, 1941; Altman & Kingson, 2015 (intergenerational compact and universal retirement floor) |
| `R:xpo0026:protect-and-expand#7` | a rich country that lets its old go poor has failed at the basics. | `keep` | — | CBPP, 2024–2025; moral-floor argument for universal old-age insurance |

#### Pole: `preserve-with-reforms` — Preserve with reforms
- **Searches logged (verbatim):**
  37. `Social Security Trustees Report 2024 2025 combined OASDI trust fund 2035 83 percent 2033 79 percent OASI`
  38. `Simpson-Bowles 2010 CRFB Peter Peterson Foundation Social Security reform gradually raise retirement age lift cap solvency`
- **Sources consulted:** Board of Trustees, OASDI Trust Funds, *2024 Annual Report* (May 2024: combined OASDI reserve depletion `2035` paying `83%`; OASI alone `2033` paying `79%`); Board of Trustees, *2026 Annual Report* (Jun 2026: OASI reserve depletion accelerated to **Q4 2032** paying **78%**; combined OASDI to **Q3 2034** paying **83%**); National Commission on Fiscal Responsibility and Reform (Simpson-Bowles), Dec 2010, *The Moment of Truth*, §V (balanced package: gradual retirement-age indexing, taxable-max increase, progressive benefit formula); Committee for a Responsible Federal Budget (CRFB), 2024–2026 Social Security solvency briefs; Peter G. Peterson Foundation, 2025–2026 Social Security reform analyses.
- **Sources rejected / not relied on:** Partisan summaries claiming trust-fund depletion means benefits fall to zero (ignoring continuing payroll-tax revenue).
- **Statistic verdict — VERIFIED EXACT FOR 2024 VINTAGE (2026 Trustees update flagged — Owner Call #4):** The shipped 2024 Trustees figures (combined 2035 / 83%, OASI 2033 / 79%) are exact for the cited 2024 report. Note for owner call: the **2026 Trustees Report** (June 2026) moved OASI depletion to **Q4 2032 (78%)** and combined OASDI to **Q3 2034 (83%)**.
- **Move assessed:** `"evidence that proposed 'reforms' were cuts in disguise that broke the programme's universality — for example, a reform package whose benefit cuts fell hardest on the poorest retirees."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0026:preserve-with-reforms#1` | the programme's promise must be kept | `keep` | — | Simpson-Bowles Commission, 2010, *The Moment of Truth*, §V; CRFB, 2025 |
| `R:xpo0026:preserve-with-reforms#2` | honest adjustments to taxes, ages or formulas now are kinder than abrupt cuts later | `keep` | — | CRFB, 2024–2026 (early phased-in changes avoid sudden ~21–22% across-the-board statutory cuts upon reserve depletion) |
| `R:xpo0026:preserve-with-reforms#3` | preservation requires arithmetic. | `rewrite` | preservation requires facing arithmetic early — the trust fund has a hard depletion date, and delaying action risks abrupt across-the-board cuts later | OASDI Trustees Reports, 2024 & 2026; CRFB, 2025 (folds dangling fragment `#4`) |
| `R:xpo0026:preserve-with-reforms#4` | — the trust fund has a date, and pretending otherwise is the cruelest cut of all | `retire` | — *(folded into `#3`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0026:preserve-with-reforms#3` |
| `R:xpo0026:preserve-with-reforms#5` | raising the cap and nudging the retirement age are small prices for a programme that must last | `keep` | — | Simpson-Bowles, 2010, §V; Peter G. Peterson Foundation, 2025 (balanced revenue + longevity-indexed retirement age) |
| `R:xpo0026:preserve-with-reforms#6` | reform is the alternative to collapse, not to expansion. | `keep` | — | CRFB, 2025–2026 (distinguishing solvency preservation from dismantling) |

#### Pole: `phase-it-out` — Phase it out
- **Searches logged (verbatim):**
  39. `S&P 500 average annual nominal real return since 1926 10 percent 7 percent Social Security Actuary equity return assumption`
  40. `Martin Feldstein Michael Tanner Cato Jose Pinera Chile Social Security privatization personal accounts pay-as-you-go demography`
- **Sources consulted:** S&P Dow Jones Indices / Ibbotson SBBI historical series (S&P 500 long-run total return since 1926 ~`10%` nominal / ~`7%` real); Social Security Administration Office of the Chief Actuary (OCACT) & OASDI Trustees Reports (OCACT last used `7.0%` real equity return in 1994–1996, lowered to `6.5%` [2001–05], `6.4%` [2008–14], `6.2%` [2018], and **`5.8%` real** in the **2026 Trustees Report**, with risk-adjusted sensitivity at **`2.3%` real**); Feldstein, M., 1974 (*JPE*) & 2002 (NBER / *A New Era of Social Security*, transition from pay-as-you-go to funded personal accounts); Ferrara, P. & Tanner, M., 1998, *A New Deal for Social Security*, Cato Institute (also citing *Flemming v. Nestor*, 363 U.S. 603 [1960] on lack of contractual property right, and bequeathability of private accounts); Piñera, J., 1995/2004 (Chile's 1981 AFP personal-account model; noting subsequent 2008 solidarity-pillar and 2025 pension reforms).
- **Sources rejected / not relied on:** Outdated 1990s privatization talking points still citing SSA OCACT's long-superseded `7%` real equity assumption without noting risk adjustment.
- **Statistic verdict — FACTUAL / VINTAGE ERROR (Policy 2 repair):** S&P 500 long-run returns since 1926 (`~10%` nominal / `~7%` real) are exact, **BUT** `"Social Security Administration's own actuary posits about 7% real for stocks"` is **25+ years outdated**! OCACT reduced its real equity assumption repeatedly and assumes **`5.8%` real** in the **2026 Trustees Report** (and `2.3%` real on a risk-adjusted basis). **Proposed wording:** `"The S&P 500 has averaged about 10% a year in nominal total return since 1926 — about 7% after inflation — against Social Security's implicit return near the economy's growth rate (S&P Dow Jones Indices; the Social Security Chief Actuary assumes a 5.8% real long-run return for equities in the 2026 Trustees Report, or 2.3% risk-adjusted)."`
- **Move assessed:** `"evidence that privatised systems left typical retirees poorer or exposed to market ruin in old age — Chile's 1981 privatisation is the exhibit, with men replacing about 38% of pre-retirement earnings and women about 33%, and nearly 80% of pensions below the minimum wage (The American Interest, 2016; Council on Foreign Relations, 2022)."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0026:phase-it-out#1` | a pay-as-you-go system is a chain letter demography has broken | `keep` | — | Ferrara & Tanner, 1998, *A New Deal for Social Security*, Cato Institute (falling worker-to-retiree ratio in unfunded PAYGO) |
| `R:xpo0026:phase-it-out#2` | workers would do better owning real assets | `keep` | — | Feldstein, 2002, NBER (funded capital accumulation vs PAYGO implicit growth-rate return) |
| `R:xpo0026:phase-it-out#3` | transition, though hard, ends an unsustainable promise. | `keep` | — | Feldstein, 2002; Piñera, 1995 (acknowledging transition financing costs while arguing long-run fiscal sustainability) |
| `R:xpo0026:phase-it-out#4` | the young pay in and will never collect what they were promised, which is a fraud, not a programme | `framing` | critics argue that younger cohorts face low or negative real returns with no enforceable property right to scheduled benefits — making an unfunded promise look to them like a raw deal | *Flemming v. Nestor*, 363 U.S. 603 (1960); Ferrara & Tanner, 1998, Cato Institute |
| `R:xpo0026:phase-it-out#5` | private accounts let workers keep what they earn and pass it to their children. | `keep` | — | Ferrara & Tanner, 1998, Cato Institute (bequeathable personal account balances vs forfeitable PAYGO contributions upon early death) |

---

### 22. `xpo0027` — Welfare
*Subcategory: livelihood · Question: "Whether the federal government should run anti-poverty programs."*

#### Pole: `strong-safety-net` — Strong safety net
- **Searches logged (verbatim):**
  41. `US Census Bureau 2021 Supplemental Poverty Measure Child Tax Credit 9.7 percent 5.2 percent 9.2 percent refundable tax credits 9.6 million`
  42. `John Rawls veil of ignorance bad luck social insurance welfare safety net entrepreneurship risk-taking Olds 2016 safety net`
- **Sources consulted:** U.S. Census Bureau, P60-277, Sep 2022, *Poverty in the United States: 2021* (SPM child poverty fell from `9.7%` in 2020 to `5.2%` in 2021 — vs `9.2%` without the expanded CTC; all refundable tax credits kept `9.6 million` people out of poverty in 2021); Rawls, J., 1971, *A Theory of Justice*, §24 (veil of ignorance and undeserved contingencies of birth and fortune); Sinn, H.-W., 1995, "A Theory of the Welfare State", *Scandinavian Journal of Economics*, 97(4): 495–526 (social insurance enabling productive risk-taking); Olds, G., 2016, Harvard Business School Working Papers 16-142, 16-143, 16-144 (public health/food safety-net eligibility increases entrepreneurship and self-employment); Hombert, J., Schoar, A., Sraer, D., & Thesmar, D., 2014/2020, *Journal of Finance* (unemployment downside protection spurs firm creation).
- **Sources rejected / not relied on:** Unsourced assertions claiming safety nets have zero labor-supply effects.
- **Statistic verdict — VERIFIED EXACT:** Every figure matches U.S. Census Bureau P60-277 (Sept 2022): `9.7%` → `5.2%` (`9.2%` counterfactual without CTC expansion) and `9.6 million` kept out of SPM poverty by refundable tax credits in 2021. Passes as printed.
- **Move assessed:** `"evidence that generous nets trapped recipients in dependency across generations at scale."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0027:strong-safety-net#1` | poverty is usually bad luck — illness, job loss, birth — not bad character | `keep` | — | Rawls, 1971, *A Theory of Justice*, §12 & §24 (arbitrary contingencies of birth, health, and economic shocks) |
| `R:xpo0027:strong-safety-net#2` | a rich society can insure its members against it | `keep` | — | Sinn, 1995, *Scand. J. Econ.* 97(4): 495–526 (social insurance pooling uninsurable life-cycle risks) |
| `R:xpo0027:strong-safety-net#3` | children should not pay for parents' fortunes. | `keep` | — | Census P60-277, 2022 (expanded CTC halving child poverty); Rawls, 1971 (fair equality of opportunity) |
| `R:xpo0027:strong-safety-net#4` | a floor under everyone is cheaper than the crime, illness and lost talent that destitution breeds | `keep` | — | Hendren & Sprung-Keyser, 2020, *QJE* (high fiscal/social returns to child-poverty alleviation); Sinn, 1995 |
| `R:xpo0027:strong-safety-net#5` | the net is what makes risk-taking possible — people start businesses when failure does not mean ruin. | `keep` | — | Olds, 2016, HBS WPs 16-142/143/144; Hombert et al., 2020, *Journal of Finance*; Sinn, 1995 |

#### Pole: `a-limited-safety-net` — A limited safety net
- **Searches logged (verbatim):**
  43. `CBPP TANF 2023 21 of every 100 families in poverty 68 in 1996 basic cash assistance less than a quarter`
  44. `1996 welfare reform PRWORA Lawrence Mead Ron Haskins work requirements time limits dependency trampoline not a hammock`
- **Sources consulted:** Center on Budget and Policy Priorities (CBPP), 2024, *TANF Cash Assistance Should Reach Millions More Families* (`21` of every `100` families with children in poverty received TANF cash assistance in 2023 vs `68` in 1996; states spent `<25%` of TANF funds on basic cash assistance in FY 2023); Personal Responsibility and Work Opportunity Reconciliation Act of 1996 (PRWORA, Pub. L. 104-193); Haskins, R., 2006, *Work Over Welfare: The Inside Story of the 1996 Welfare Reform Law*, Brookings Institution Press (welfare caseloads fell ~60% from `5.1M` families in 1994 to `<2M` by 2004 while low-income single-mother employment rose from `58%` in 1993 to `~75%` in 2000); Mead, L.M., 1992, *The New Politics of Poverty* & 1997, *The New Paternalism*, Brookings (work-conditioned reciprocity preserving public legitimacy).
- **Sources rejected / not relied on:** Caricatures of welfare recipients lacking empirical caseload or employment data.
- **Statistic verdict — COUNTER-POLE STATISTIC (Policy 1 — Owner Call #2):** CBPP's numbers (`21/100` in 2023 vs `68/100` in 1996; `<25%` basic cash assistance) are numerically exact, **but** CBPP publishes them as an indictment of TANF's shrunken reach — arguing *against* a limited safety net! Under Policy 1, flag for owner sign-off to replace with the pole's core empirical exhibit: `"Following the 1996 welfare reform law's work requirements and time limits, US welfare caseloads fell by roughly 60% — from 5.1 million families in 1994 to under 2 million by 2004 — while employment among low-income single mothers rose from 58% in 1993 to about 75% in 2000 (Haskins, Brookings Institution, 2006; US Census Bureau)."`
- **Move assessed:** `"evidence that conditions and limits mainly excluded the eligible through bureaucracy rather than encouraging work — for example, eligible families deterred by paperwork while fraud stayed rare."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0027:a-limited-safety-net#1` | help should be a trampoline, not a hammock — targeted, time-aware and tied to work or training where possible | `keep` | — | PRWORA (1996); Haskins, 2006, *Work Over Welfare*, Brookings (transitional work-linked assistance) |
| `R:xpo0027:a-limited-safety-net#2` | limits keep the net affordable and legitimate. | `keep` | — | Mead, 1997, *The New Paternalism*, Brookings (reciprocity sustaining broad public willingness to fund relief) |
| `R:xpo0027:a-limited-safety-net#3` | open-ended aid breeds the dependency it was meant to cure | `framing` | proponents of limited aid argue that open-ended, unconditional cash assistance risks trapping recipients in long-term dependency | Mead, 1992, *The New Politics of Poverty*; Haskins, 2006 |
| `R:xpo0027:a-limited-safety-net#4` | the taxpayer's willingness to fund the net depends on believing it is temporary help, not permanent support. | `keep` | — | Mead, 1992 & 1997 (conditional solidarity and taxpayer consent) |

#### Pole: `no-federal-welfare` — No federal welfare
- **Searches logged (verbatim):**
  45. `Giving USA 2024 $557.16 billion 2023 charitable giving individuals $374.40 billion 67 percent`
  46. `Marvin Olasky "The Tragedy of American Compassion" Charles Murray "Losing Ground" Robert Nozick charity crowding out federal welfare`
- **Sources consulted:** Giving USA Foundation / Indiana University Lilly Family School of Philanthropy, *Giving USA 2024* (2023 data: `$557.16 billion` total U.S. charitable giving; `$374.40 billion` from individuals = `67%`; note *Giving USA 2025* reported `$592.50B` total / `$392.45B` individuals = `66%` in 2024); Olasky, M., 1992, *The Tragedy of American Compassion*, Regnery (personal, relational local relief vs impersonal federal bureaucracy); Murray, C., 1984, *Losing Ground: American Social Policy, 1950–1980*, Basic Books; Nozick, R., 1974, *Anarchy, State, and Utopia*, Ch. 7–8 (coercive redistribution vs voluntary charity); Gruber, J. & Hungerman, D.M., Jun 2007, "Faith-Based Charity and Crowd-Out During the Great Depression", *Journal of Public Economics*, 91(5–6): 1043–1069 (New Deal relief crowded out ~`30%` of church charitable spending).
- **Sources rejected / not relied on:** Claims that private charity already exceeds total federal entitlement spending (ignoring that most philanthropic dollars go to religion, education, and health rather than direct cash poverty relief; the Giving USA figure is accurately stated as total charitable giving).
- **Statistic verdict — VERIFIED EXACT:** *Giving USA 2024* confirms `$557.16 billion` total giving in 2023, with individuals giving `$374.40 billion` (`67%`). Passes as printed.
- **Move assessed:** `"evidence that local and charitable relief demonstrably failed to reach whole classes of need — for example, regions or groups where charity covered only a fraction of destitution and federal aid was the only lifeline."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0027:no-federal-welfare#1` | relief belongs to families, churches, charities and local communities that know the person, not distant programmes | `keep` | — | Olasky, 1992, *The Tragedy of American Compassion*, Ch. 6–8 (relational local discernment vs distant administration) |
| `R:xpo0027:no-federal-welfare#2` | federal welfare crowds out exactly those bonds. | `rewrite` | critics argue that federal welfare crowds out local and charitable bonds, replacing neighbourly obligation with bureaucratic entitlement | Gruber & Hungerman, 2007, *JPubE* 91(5–6): 1043–1069 (~30% crowd-out of church charity); Olasky, 1992 (folds dangling fragment `#3`) |
| `R:xpo0027:no-federal-welfare#3` | replacing neighbourly obligation with bureaucratic entitlement | `retire` | — *(folded into `#2`; dangling participial fragment split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0027:no-federal-welfare#2` |
| `R:xpo0027:no-federal-welfare#4` | a programme that cannot tell the deserving from the gaming will be gamed | `keep` | — | Olasky, 1992; Murray, 1984, *Losing Ground* (informational distance of centralized eligibility rules) |
| `R:xpo0027:no-federal-welfare#5` | charity is a virtue, taxation for charity is coercion. | `keep` | — | Nozick, 1974, *Anarchy, State, and Utopia*, Ch. 7 (moral distinction between voluntary generosity and forced transfer) |

---

### 23. `xpo0028` — Housing affordability
*Subcategory: livelihood · Question: "What the government should do about the cost of housing."*

#### Pole: `build-and-subsidize-more` — Build and subsidize more
- **Searches logged (verbatim):**
  47. `Harvard Joint Center for Housing Studies 2024 22.4 million US renter households cost-burdened 2022 record high`
  48. `Matthew Desmond "Evicted" Vienna social housing Housing First cost savings shelter emergency room foster care eviction`
- **Sources consulted:** Harvard Joint Center for Housing Studies (JCHS), Jan 2024, *America's Rental Housing 2024* (based on 2022 ACS: `22.4 million` U.S. renter households — `50%` of all renters — were cost-burdened, a record high, including `12.1M` severely cost-burdened); Desmond, M., 2016, *Evicted: Poverty and Profit in the American City*, Crown (eviction cascading into job loss, shelter, and family instability); CDC Community Guide / *American Journal of Preventive Medicine* systematic review of Housing First (`$18,247` median annual benefit in avoided ER/shelter/justice costs vs `$16,479` program cost); University of Arizona Innovation for Justice (i4J) Eviction Cost Calculator; Vienna municipal/limited-profit social housing literature (~60% of residents in social housing).
- **Sources rejected / not relied on:** Advocacy blogs claiming Housing First eliminates 100% of municipal costs without netting ongoing housing-subsidy expenses.
- **Statistic verdict — VERIFIED EXACT:** Harvard JCHS (*America's Rental Housing 2024*, using 2022 ACS data) confirms `22.4 million` cost-burdened U.S. renter households, a record high. Passes as printed.
- **Move assessed:** `"evidence that subsidies mainly bid up prices where supply stayed fixed."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0028:build-and-subsidize-more#1` | housing is too scarce and too dear for wages, so public money must both build and help people pay | `keep` | — | Harvard JCHS, 2024, *America's Rental Housing 2024* (50% of renters cost-burdened; dual supply + voucher need) |
| `R:xpo0028:build-and-subsidize-more#2` | homelessness and rent burdens are policy outcomes, not fate. | `keep` | — | Desmond, 2016, *Evicted*, Epilogue; Vienna social-housing comparative model |
| `R:xpo0028:build-and-subsidize-more#3` | the market alone has never housed the poor at scale, and it will not start now | `framing` | proponents contend that private construction costs and low-end wages leave a permanent gap the unsubsidized market alone cannot bridge for the poorest households | Harvard JCHS, 2024 (new market-rate construction economics vs very-low-income renter budgets); Desmond, 2016 |
| `R:xpo0028:build-and-subsidize-more#4` | a subsidy that keeps a family housed is cheaper than the shelter, the emergency room and the foster care that follow eviction. | `keep` | — | CDC Community Guide / *AJPM* Housing First economic review; Univ. of Arizona i4J Eviction Cost Calculator; Desmond, 2016 |

#### Pole: `deregulate-build-yimby` — Deregulate & build (YIMBY)
- **Searches logged (verbatim):**
  49. `Freddie Mac Realtor.com Q3 2024 housing shortage 3.7 million homes 7.5 years construction rate`
  50. `Glaeser Gyourko 2018 zoning housing supply Evan Mast 2023 filtering Austin Minneapolis YIMBY rents`
- **Sources consulted:** Freddie Mac Economic & Housing Research, Nov 26, 2024, *Housing Supply: A Growing Deficit* (estimated U.S. housing shortage at **`3.7 million`** units as of Q3 2024); Realtor.com, **March 10, 2025** (covering full-year 2024), *U.S. Housing Supply Gap* (estimated **`3.8 million`** home shortage requiring **`7.5 years`** to close at the 2024 construction pace; widened to `4.03M` in March 2026); Glaeser, E. & Gyourko, J., Winter 2018, "The Economic Implications of Housing Supply", *Journal of Economic Perspectives*, 32(1): 3–30 (regulatory zoning tax binding supply in high-wage metros); Mast, E., Jan 2023, "JUE Insight: The Effect of New Market-Rate Housing Construction on the Low-Income Housing Market", *Journal of Urban Economics*, 133: 103383 (`100` new market-rate units trigger `45–70` moving-chain vacancies in below-median-income neighborhoods); Pew Charitable Trusts, Mar 2026 (Austin median rents fell `-16%` after `+30%` stock expansion, Class C `-11.4%`); Federal Reserve Bank of Minneapolis, Oct 2026.
- **Sources rejected / not relied on:** Unattributed headlines conflating Freddie Mac's `3.7M` estimate with Realtor.com's `3.8M / 7.5 years` estimate under a single `2024` date.
- **Statistic verdict — MIXED-SOURCE STITCHING & PUB-YEAR REPAIR (Policy 2):** Shipped text stitches Freddie Mac's `3.7 million` (Nov 2024, Q3 2024) with Realtor.com's `7.5 years` figure, which came from Realtor.com's **March 2025** report (whose own gap estimate was `3.8 million`). **Proposed wording:** `"Freddie Mac estimated the US housing shortage at 3.7 million units as of Q3 2024 (November 2024), while Realtor.com placed the 2024 gap at 3.8 million homes — taking 7.5 years to close at the 2024 pace of construction (Realtor.com, March 2025)."`
- **Move assessed:** `"evidence that deregulated cities still failed to build, or that new supply did not moderate prices."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0028:deregulate-build-yimby#1` | zoning, permitting and vetoes by incumbents are the binding constraint on supply | `keep` | — | Glaeser & Gyourko, 2018, *JEP* 32(1): 3–30 (regulatory constraints driving prices far above construction costs) |
| `R:xpo0028:deregulate-build-yimby#2` | freeing builders to build densely near jobs lowers prices without public money. | `keep` | — | Mast, 2023, *JUE* 133: 103383 (moving-chain filtering); Pew Charitable Trusts, Mar 2026 (Austin rent decline) |
| `R:xpo0028:deregulate-build-yimby#3` | every veto is a transfer from the young renter to the old homeowner | `keep` | — | Glaeser & Gyourko, 2018, *JEP* 32(1): 22–26 (insider-homeowner equity windfalls via exclusionary zoning) |
| `R:xpo0028:deregulate-build-yimby#4` | the cities that build the most are the cities whose rents rise the least. | `keep` | — | Pew Charitable Trusts, Mar 2026 (Austin `-16%` rent); Minneapolis Fed, Oct 2026 (post-zoning-reform rent moderation) |

#### Pole: `leave-it-to-the-market` — Leave it to the market
- **Searches logged (verbatim):**
  51. `Diamond McQuade Qian 2019 AER "The Effects of Rent Control Expansion" San Francisco 15 percent supply 5.1 percent rents`
  52. `Kholodilin 2024 rent control review Friedman Stigler Roofs or Ceilings public housing maintenance Pruitt-Igoe market housing`
- **Sources consulted:** Diamond, R., McQuade, T., & Qian, F., Sep 2019, "The Effects of Rent Control Expansion on Tenants, Landlords, and Inequality: Evidence from San Francisco", *American Economic Review*, 109(9): 3365–3394 (`10–20%` higher tenant retention; landlords cut rental supply by `15%` via condo conversions/redevelopment); Diamond, R., McQuade, T., & Qian, F., **Jan 2018**, *NBER Working Paper No. 24181* (contains the structural model estimate of a **`5.1%` citywide rent increase**, omitted from the published 2019 *AER* article); Kholodilin, K.A., Mar 2024, "Rent Control Effects through the Lens of Empirical Research: An Almost Complete Review of the Literature", *Journal of Housing Economics*, 63: 101983 (112 empirical studies: 15/20 find lower quality, 12/16 reduced rental supply, 11/16 lower new construction, 14/17 higher uncontrolled rents); Friedman, M. & Stigler, G., 1946, *Roofs or Ceilings?*, FEE; Bristol, K.G., 1991, "The Pruitt-Igoe Myth", *Journal of Architectural Education* (chronic maintenance-funding traps in U.S. public housing).
- **Sources rejected / not relied on:** Secondary articles attributing the `5.1%` citywide rent estimate directly to the 2019 *AER* text without citing the 2018 NBER working paper where it actually appears.
- **Statistic verdict — ATTRIBUTION PRECISION REPAIR (Policy 2):** `10–20%` tenant retention and `-15%` landlord rental supply are in **Diamond, McQuade & Qian (2019, *AER*)**, whereas **`+5.1%` citywide rents** comes from their **2018 NBER Working Paper No. 24181** (the published 2019 *AER* dropped the structural general-equilibrium quantification and pointed readers to the working paper). **Proposed wording:** `"San Francisco's 1994 rent-control expansion left covered tenants 10–20% more likely to stay, but landlords cut rental supply by 15% through condo conversions and redevelopment (Diamond, McQuade & Qian, American Economic Review, 2019), with citywide rents rising 5.1% in the authors' structural model (NBER Working Paper 24181, 2018)."`
- **Move assessed:** `"evidence that unaided markets systematically failed to house working people in productive cities."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0028:leave-it-to-the-market#1` | housing interventions — rent control, subsidies, public building — have long records of distortion and shortage | `keep` | — | Kholodilin, 2024, *Journal of Housing Economics* 63: 101983 (112-study synthesis); Friedman & Stigler, 1946 |
| `R:xpo0028:leave-it-to-the-market#2` | prices signal where building is wanted. | `keep` | — | Friedman & Stigler, 1946, *Roofs or Ceilings?*; Hayekian spatial price signals |
| `R:xpo0028:leave-it-to-the-market#3` | rent control protects the tenants who already have flats while locking out everyone else | `keep` | — | Diamond, McQuade & Qian, 2019, *AER* 109(9): 3365–3394 (insider lock-in vs `-15%` supply contraction for newcomers) |
| `R:xpo0028:leave-it-to-the-market#4` | the state that builds housing builds it badly, slowly and expensively. | `framing` | market critics argue that state-built public housing frequently runs over cost, lags private schedules, and suffers chronic maintenance underfunding | Bristol, 1991, *JAE* (U.S. public housing operating-budget trap); Kholodilin, 2024 |

---

### 24. `xpo0100` — Universal basic income
*Subcategory: livelihood · Question: "Should every adult receive an unconditional cash payment from the government?"*

#### Pole: `universal-payment-every-adult` — A universal payment to every adult
- **Searches logged (verbatim):**
  53. `Alaska Permanent Fund Dividend 2023 $1,312 2022 $3,284 average $1,229 April 2025 $81.45 billion`
  54. `Philippe Van Parijs "Real Freedom for All" Guy Standing UBI OpenResearch 2024 guaranteed income RCT automation`
- **Sources consulted:** Alaska Department of Revenue Permanent Fund Dividend Division (PFD payouts: 2023 `$1,312`, 2022 record nominal `$3,284` incl. `$662.19` energy relief, 1982–2023 nominal avg `~$1,229`; note 2024 `$1,702`, 2025 `$1,000`, 2026 `$1,200`); Alaska Permanent Fund Corporation (APFC), Monthly Financial Report (Apr 30, 2025 fund value `$81.45 billion`); Van Parijs, P., 1995, *Real Freedom for All: What (If Anything) Can Justify Capitalism?*, Oxford University Press (unconditional income as material foundation of real freedom and bargaining exit); Standing, G., 2011, *The Precariat* & 2017, *Basic Income*, Yale University Press (ending stigma, benefit cliffs, and capturing common/automation wealth); Vivalt, E., Rhodes, E., Bartik, A.W., Broockman, D.E., Krause, P., & Miller, S., 2024 / *QJE* 2026, OpenResearch Unconditional Income Study (ORUS: 3-year `$1,000/mo` RCT showing flexibility and agency gains alongside modest `-1.3 hr/wk` labor-supply change).
- **Sources rejected / not relied on:** Claims portraying Alaska's PFD (~`$1,000–$1,700/yr`) as a full subsistence UBI (it is a sovereign resource dividend — an accurate real-world partial-UBI precedent).
- **Statistic verdict — VERIFIED EXACT (minor attribution polish):** Every figure matches Alaska Dept. of Revenue PFD records and **Alaska Permanent Fund Corporation (APFC)** April 30, 2025 asset reporting (`$81.45B`). Minor polish: add `Alaska Permanent Fund Corporation` alongside `Alaska Department of Revenue` for the fund-asset figure. Passes as printed.
- **Move assessed:** `"a large, long trial in which a universal payment reduced work and wellbeing rather than raising them."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0100:universal-payment-every-adult#1` | universality ends stigma, bureaucracy and benefit traps | `keep` | — | Standing, 2017, *Basic Income*, Ch. 3 (eliminating means-test cliffs, surveillance, and non-take-up stigma) |
| `R:xpo0100:universal-payment-every-adult#2` | gives every citizen a share of common wealth and automation gains | `keep` | — | Van Parijs, 1995, *Real Freedom for All*, Ch. 4 (common-heritage dividend); Alaska PFD precedent |
| `R:xpo0100:universal-payment-every-adult#3` | freedom requires an unconditional floor. | `rewrite` | proponents argue that real freedom requires an unconditional income floor — no one is truly free who must accept any work on any terms just to eat | Van Parijs, 1995, *Real Freedom for All*, Ch. 1–2 (power to say no; folds dangling fragment `#4`) |
| `R:xpo0100:universal-payment-every-adult#4` | — no one is free who must beg for work to eat | `retire` | — *(folded into `#3`; dangling em-dash clause split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0100:universal-payment-every-adult#3` |
| `R:xpo0100:universal-payment-every-adult#5` | a payment everyone gets is a payment no politician can take from the unpopular | `keep` | — | Standing, 2017; political-economy resilience of universal programs (Korpi & Palme paradox of redistribution; Alaska PFD durability) |
| `R:xpo0100:universal-payment-every-adult#6` | the robots are coming for the jobs, and the dividend is how everyone shares the gain. | `framing` | advocates warn that automation could displace broad swaths of labor, and argue that a universal dividend is how every citizen shares in the resulting productivity gains | Standing, 2017, Ch. 5; Van Parijs & Vanderborght, 2017, *Basic Income*, Harvard UP |

#### Pole: `targeted-guaranteed-income` — A targeted guaranteed income for those in need
- **Searches logged (verbatim):**
  55. `US Census Bureau P60-283 Poverty in the United States 2023 SNAP lifted million people out of poverty 3.4 6.6`
  56. `Milton Friedman Negative Income Tax Robert Greenstein CBPP targeted income support vs universal basic income cost`
- **Sources consulted:** U.S. Census Bureau, P60-283, Sep 2024, *Poverty in the United States: 2023*, Fig. 10 & Table B-7 (**SNAP alone lifted `3.4 million`** people above the SPM threshold in 2023; **`6.6 million`** was **all noncash benefits combined** — SNAP, housing subsidies, school lunch, WIC, and energy assistance; refundable tax credits lifted `6.4 million` in 2023); U.S. Census Bureau, P60-277, Sep 2022 (refundable tax credits lifted `9.6 million` in 2021); Friedman, M., 1962, *Capitalism and Freedom*, Ch. 12 (Negative Income Tax targeting the bottom tail efficiently); Greenstein, R., 2017 (CBPP) & 2022 (Brookings), *Commentary: Universal Basic Income May Sound Attractive But, If It Occurred, Would Likelier Increase Poverty Than Reduce It* (fiscal opportunity cost of paying affluent households vs funding targeted anti-poverty services).
- **Sources rejected / not relied on:** Secondary summaries repeating the misread `6.6 million` figure as SNAP-only.
- **Statistic verdict — CRITICAL FACTUAL ERROR (Policy 2 repair — identical error to Slice 1 `xpo0019/ease-margins`):** Shipped text prints `"SNAP lifted 6.6 million people out of poverty in 2023"`. In Census P60-283 (Sept 2024, Table B-7), **SNAP alone lifted `3.4 million`** people out of SPM poverty in 2023, while **`6.6 million`** was **all noncash benefits combined** (SNAP + housing + school lunch + WIC + utility assistance). Refundable tax credits `9.6 million` in 2021 (P60-277) is exact. **Proposed wording:** `"SNAP alone lifted 3.4 million people out of poverty in 2023 (and all noncash benefits combined lifted 6.6 million; US Census Bureau, P60-283, 2024), while refundable tax credits kept 9.6 million people out of poverty in 2021 (P60-277, 2022)."`
- **Move assessed:** `"evidence that targeting recreated the traps and stigma that universality was designed to escape — for example, a targeted scheme whose phase-outs punished earning and whose applicants avoided it from shame."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0100:targeted-guaranteed-income#1` | guaranteeing income to those who lack it delivers UBI's security at a fraction of the cost | `keep` | — | Friedman, 1962, *Capitalism and Freedom*, Ch. 12 (Negative Income Tax); Greenstein, 2017/2022 |
| `R:xpo0100:targeted-guaranteed-income#2` | universality wastes payments on people who do not need them. | `keep` | — | Greenstein, 2017, CBPP (sending trillions in cash to middle- and high-income households) |
| `R:xpo0100:targeted-guaranteed-income#3` | a targeted guarantee is affordable, and affordability is what makes a guarantee real rather than a slogan | `keep` | — | Greenstein, 2022, Brookings (fiscal feasibility of targeted income floors vs multi-trillion universal payouts) |
| `R:xpo0100:targeted-guaranteed-income#4` | the money saved can go to the services the poor actually need. | `keep` | — | Greenstein, 2017, CBPP (preserving funding for healthcare, housing, childcare, and disability supports) |

#### Pole: `no-guaranteed-income` — No guaranteed income
- **Searches logged (verbatim):**
  57. `US Census adult population 2024 2025 269.8 million universal basic income $1,000 month $3.2 trillion federal revenue`
  58. `Charles Murray Cato AEI Robert Doar against universal basic income work dignity labor supply inflation crowd-out`
- **Sources consulted:** U.S. Census Bureau, Vintage 2025 Population Estimates (July 1, 2025 U.S. 18+ resident population: `269,763,509` ≈ `269.8M` × `$12,000` = `$3.237T` ≈ `$3.2T`, ~`60%` of FY 2026 federal revenue `~$5.4T` / `62%` of FY 2025 `$5.235T`); Doar, R., 2017–2019, American Enterprise Institute (AEI: dignity of work, community ties, and fiscal crowd-out); Tanner, M. & Bourne, R., Cato Institute (fiscal burden, tax-wedge distortion, and labor-supply disincentives); Murray, C., 2006/2016, *In Our Hands* (opposes additive UBI on top of the welfare state); Vivalt et al., 2024 / *QJE* 2026 (ORUS RCT: `-1.3 hr/wk` paid work reduction among recipients, `2` percentage-point lower employment).
- **Sources rejected / not relied on:** Claims presenting `$3.2 trillion` as net economic cost without disclosing that it is gross budgetary outlay before tax clawbacks or program offsets.
- **Statistic verdict — VERIFIED EXACT (minor disclosure polish):** Census Vintage 2025 adult population (`269.8M`) × `$12,000/yr` = `$3.24T` (`~$3.2T`, ~60% of federal revenue). Optional polish: specify `"in gross budgetary cost (before tax clawbacks or program offsets)"`. Passes as printed.
- **Move assessed:** `"evidence that unconditional payments raised work, enterprise and family stability rather than reducing them — for example, a long trial where recipients started more businesses and kept their families together at higher rates."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0100:no-guaranteed-income#1` | income should come from work, family and voluntary support | `keep` | — | Doar, AEI (normative ethic of self-support, work dignity, and reciprocal family/civic obligation) |
| `R:xpo0100:no-guaranteed-income#2` | a state guarantee severs income from contribution | `rewrite` | critics argue that a state income guarantee severs income from productive contribution and must be financed by taxing those who produce | Tanner & Bourne, Cato Institute; Doar, AEI (folds dangling fragment `#3`) |
| `R:xpo0100:no-guaranteed-income#3` | must be financed by taxing producers. | `retire` | — *(folded into `#2`; subjectless verb-phrase fragment split from preceding sentence)* | Mechanical-split repair; substantive claim retained in `R:xpo0100:no-guaranteed-income#2` |
| `R:xpo0100:no-guaranteed-income#4` | a payment for existing would draw people out of work and into dependence | `framing` | opponents warn that paying people unconditionally risks drawing workers out of the labor force and normalizing dependence | Vivalt et al., 2024 (ORUS labor-supply decline); Doar, AEI; SIME/DIME negative-income-tax trials |
| `R:xpo0100:no-guaranteed-income#5` | the cost is so large it would crowd out every other public purpose. | `keep` | — | U.S. Census Bureau / CBO federal-revenue benchmark (`~$3.2T` gross ≈ 60% of federal receipts); Tanner & Bourne, Cato |

---

### 25. `xpo0029` — Health insurance system
*Subcategory: the system · Question: "Whether health coverage should be public, private, or a mix — and whether it is a right."*

#### Pole: `private-financing` — Private financing
- **Searches logged (verbatim):**
  59. `CMS National Health Expenditure 2024 $5.3 trillion $15,474 per person 18.0 percent GDP Health Affairs 2026`
  60. `John Goodman Michael Cannon Cato private health care competition wait times US biomedical innovation pharmaceutical R&D share`
- **Sources consulted:** Hartman, M. et al. (CMS Office of the Actuary), Feb 2026 (online Jan 14, 2026), "National Health Care Spending In 2024", *Health Affairs*, 45(2) (2024 NHE `$5.3T` [`$5,278.6B`], `$15,474` per capita, `18.0%` of GDP); Goodman, J.C., 2004, *Lives at Risk* & 2024, *Priceless* (private market choice, shorter specialist waits, avoiding central rationing); Cannon, M.F., 2023, *Recovery: A Guide to Reforming Health Care*, Cato Institute; Harvard / J&J / Analysis Group (*Nature Reviews Drug Discovery*, U.S.-headquartered biopharma firms account for **`55%` of global private biopharmaceutical R&D** — `$276B` in 2021); OECD *Health at a Glance* (`27%` of U.S. patients waited ≥1 month for a specialist vs `61%` in Canada and Norway; Fraser Institute 2024 Canada median wait `30.0 weeks`).
- **Sources rejected / not relied on:** Unsourced claims that U.S. healthcare has zero waiting times or that private insurers never ration care.
- **Statistic verdict — COUNTER-POLE STATISTIC (Policy 1 — Owner Call #2):** CMS 2024 NHE (`$5.3T / $15,474 / 18.0% GDP`) is numerically exact, **but** it is the *exact same statistic* used on `xpo0031/replace-with-universal` to indict high U.S. spending — it undercuts rather than grounds `private-financing`! Under Policy 1, flag for owner sign-off to replace with a directly pole-aligned statistic: `"US-headquartered biopharmaceutical firms accounted for 55% of global private biopharma R&D spending (Nature Reviews Drug Discovery, 2024), and 27% of US patients waited a month or more for a specialist appointment compared with 61% in Canada and Norway (OECD Health Statistics)."`
- **Move assessed:** `"evidence that private financing left the US with worse coverage at higher cost than comparable public systems — higher uninsured rates and worse outcomes per dollar, not just higher prices."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0029:private-financing#3` | competing insurers discipline prices and plan design the way competition disciplines any market, and they keep medical decisions between patient, doctor and insurer rather than a state rationing board | `framing` | proponents argue that competing insurers discipline plan design and responsiveness, keeping care choices decentralized among patient, doctor, and insurer rather than inside a single state rationing board | Goodman, 2004, *Lives at Risk*; Cannon, 2023, *Recovery*, Cato Institute |
| `R:xpo0029:private-financing#4` | the US system also concentrates the world's drug and device innovation because it pays for it. | `keep` | — | *Nature Reviews Drug Discovery*, 2024 (55% global private biopharma R&D share); USC Schaeffer Center (64%–78% of global pharma profits) |

*(Floor check: 2 standalone sourced reasons — floor of 2 met, not thin.)*

#### Pole: `guaranteed-coverage` — Guaranteed coverage
- **Searches logged (verbatim):**
  61. `US Census Bureau health insurance coverage 2023 8.0 percent uninsured 2024 report 26 million`
  62. `Kenneth Arrow 1963 AER "Uncertainty and the Welfare Economics of Medical Care" job lock pre-existing conditions rescission ACA`
- **Sources consulted:** Keisler-Starkey, K. & Bunch, L.N., Sep 10, 2024, *Health Insurance Coverage in the United States: 2023*, U.S. Census Bureau P60-284 (`8.0%` — `26.4 million` people — uninsured full-year in 2023); Arrow, K.J., Dec 1963, "Uncertainty and the Welfare Economics of Medical Care", *American Economic Review*, 53(5): 941–973 (unpredictable illness, information asymmetry, and market failure in medical care); Madrian, B.C., Feb 1994, "Employment-Based Health Insurance and Job Mobility: Is There Evidence of Job-Lock?", *Quarterly Journal of Economics*, 109(1): 27–54; Gruber, J. & Madrian, B.C., 1994 (*JPubE*) & Bailey, J., Colman, G., & Dave, D., 2022 (job-lock reduction after coverage portability); Patient Protection and Affordable Care Act (2010), 42 U.S.C. §§300gg-3, 300gg-12 (prohibition of pre-existing condition exclusions and policy rescission).
- **Sources rejected / not relied on:** Unsourced claims that 45 million Americans remained uninsured in 2023 (pre-ACA vintage).
- **Statistic verdict — VERIFIED EXACT:** U.S. Census Bureau P60-284 (Sept 2024) confirms `8.0%` (`26.4M`) of the U.S. population had no health insurance for all of 2023. Passes as printed.
- **Move assessed:** `"evidence that a guarantee produced rationing so severe that effective access fell — waiting lists that turned treatable conditions into emergencies."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0029:guaranteed-coverage#3` | illness is not a consumer choice, and no one shops for a heart attack | `keep` | — | Arrow, 1963, *AER* 53(5): 941–973 (non-discretionary emergency demand and medical-market asymmetry) |
| `R:xpo0029:guaranteed-coverage#4` | coverage tied to a job means a layoff or a job change can strip a family of care exactly when it is most vulnerable. | `keep` | — | Madrian, 1994, *QJE* 109(1): 27–54 (job-lock and employer-coverage fragility during layoffs) |
| `R:xpo0029:guaranteed-coverage#5` | a guarantee ends the underwriting games — denials for pre-existing conditions and rescission — that left sick people uninsurable. | `keep` | — | ACA (2010), 42 U.S.C. §§300gg-3, 300gg-12; Arrow, 1963 (risk-selection breakdown in voluntary private insurance) |

---

### 26. `xpo0030` — Prescription drug prices
*Subcategory: the system · Question: "Whether the government should cap or negotiate drug prices."*

#### Pole: `negotiate-and-cap-prices` — Negotiate and cap prices
- **Searches logged (verbatim):**
  63. `RAND ASPE February 2024 US prescription drug prices 278 percent 33 OECD countries Gaffney 2022 insulin rationing 16.5 percent 1.3 million`
  64. `Cleary Beierlein NIH funding new drug approvals Medicare drug price negotiation Inflation Reduction Act monopsony patent monopoly`
- **Sources consulted:** Mulcahy, A.W. et al., Feb 1, 2024, *International Prescription Drug Price Comparisons: Estimates Using 2022 Data*, RAND Corporation / HHS ASPE (2022 IQVIA MIDAS: U.S. manufacturer gross prices `278%` of 33 OECD countries; `173%` after estimated U.S. net rebates); Gaffney, A., Himmelstein, D.U., & Woolhandler, S., Oct 18, 2022, "Prevalence and Correlates of Patient Rationing of Insulin in the United States: A National Survey", *Annals of Internal Medicine*, 175(11): 1623–1626 (2021 NHIS: `16.5%` — `~1.3 million` adults — rationed insulin); Cleary, E.G., Beierlein, J.M., Khanuja, N.S., McNamee, L.M., & Ledley, F.D., Mar 2018, "Contribution of NIH Funding to New Drug Approvals 2010–2016", *PNAS*, 115(10): 2329–2334 (NIH funded basic science behind all `210` FDA NMEs, `>$100B`; 2023 *JAMA Health Forum* update: `$187B` across 356 drugs); Inflation Reduction Act of 2022 (Medicare Drug Price Negotiation Program; first 10 negotiated prices took effect Jan 1, 2026).
- **Sources rejected / not relied on:** Unattributed pharmacy-benefit blogs mixing list prices and net prices without disclosure.
- **Statistic verdict — VERIFIED EXACT (minor disclosure polish):** Both figures match RAND/ASPE (Feb 2024: `278%` gross across 33 OECD countries in 2022) and Gaffney et al. (*Annals of Internal Medicine*, Oct 2022: `16.5%` / `1.3M` insulin users in 2021). Optional polish: disclose `"manufacturer gross prices (173% after estimated US rebates)"`. Passes as printed.
- **Move assessed:** `"evidence that negotiation materially reduced new-drug development for serious disease — fewer novel therapies reaching patients, not just lower profits."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0030:negotiate-and-cap-prices#1` | medicines are monopolies by patent, so the largest buyer should bargain like one | `keep` | — | Inflation Reduction Act (2022) Medicare negotiation rationale; countervailing public monopsony against statutory patent exclusivity |
| `R:xpo0030:negotiate-and-cap-prices#3` | Americans ration insulin and cancer drugs at prices other countries do not pay | `keep` | — | Gaffney et al., 2022, *Annals of Internal Medicine* 175(11): 1623–1626 (`16.5%` / 1.3M insulin rationing); RAND/ASPE, Feb 2024 |
| `R:xpo0030:negotiate-and-cap-prices#4` | the gap is a policy choice, not a law of nature | `keep` | — | RAND/ASPE, Feb 2024 (all 33 OECD peer systems negotiate or reference-price patented drugs) |
| `R:xpo0030:negotiate-and-cap-prices#5` | negotiation also gives the public a return on the basic research it funded. | `keep` | — | Cleary, Beierlein et al., 2018, *PNAS* 115(10): 2329–2334; Cleary et al., 2023, *JAMA Health Forum* (`$187B` NIH basic-research contribution) |

#### Pole: `negotiate-the-worst-excesses` — Negotiate the worst excesses
- **Searches logged (verbatim):**
  65. `RAND ASPE 2024 brand-name drug prices 422 percent insulin nearly 10 times 33 countries`
  66. `Peter Bach ICER Nicholas Bagley targeted drug price negotiation outlier drug prices preserve pharma innovation IRA`
- **Sources consulted:** Mulcahy, A.W. et al., Feb 1, 2024, RAND / HHS ASPE (2022 data: U.S. brand-name originator gross prices `422%` of 33 OECD countries, `≥322%` net; companion insulin brief: `971%` [`9.71×`] gross, `2.33×` net — predating 2023–2024 list-price cuts and the IRA `$35` Medicare insulin cap); Bach, P.B. & Pearson, S.D., 2015, *JAMA* (value-based pricing & DrugAbacus); Bach, P.B. & Trusheim, M., 2019, *Health Affairs*; Institute for Clinical and Economic Review (ICER), 2025–2026 *Unsupported Price Increase* & Launch Price Reports; Bagley, N., Chandra, A., & Frakt, A., Brookings / Hamilton Project (targeted intervention on post-exclusivity/outlier monopolies while preserving R&D incentives); Sachs, R., Adler, L., & Ginsburg, P., Brookings.
- **Sources rejected / not relied on:** Claims treating the 2022 `9.71×` gross insulin ratio as unchanged after 2023–2024 manufacturer cuts and the IRA `$35` cap (noted as disclosure polish).
- **Statistic verdict — VERIFIED EXACT (disclose gross vs net & 2022 pre-cap baseline):** RAND/ASPE (Feb 2024, 2022 data) confirms `422%` gross for brand-name drugs (`≥322%` net) and `971%` (`nearly 10×`) gross for insulin (`2.33×` net, prior to 2023–2024 insulin list-price cuts and IRA caps). Passes as printed with that disclosure noted.
- **Move assessed:** `"evidence that 'worst excesses' could not be defined without becoming general price control — that any line drawn kept sliding until it covered the whole market."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0030:negotiate-the-worst-excesses#1` | a few outlier prices are indefensible while most pricing funds research | `keep` | — | ICER *Unsupported Price Increase* Reports (2025–2026); Bach & Pearson, 2015, *JAMA* |
| `R:xpo0030:negotiate-the-worst-excesses#2` | targeted negotiation fixes abuse without a general price regime. | `keep` | — | Bagley, Chandra, & Frakt, Brookings / Hamilton Project; Sachs, Adler, & Ginsburg, Brookings (targeted IRA-style negotiation on mature blockbusters) |
| `R:xpo0030:negotiate-the-worst-excesses#3` | it is the abuse — the $2,000-a-month drug that costs little to make — that destroys public consent for the patent system. | `keep` | — | Bach & Trusheim, 2019, *Health Affairs* (outlier pricing eroding political legitimacy of pharmaceutical IP) |

#### Pole: `leave-prices-to-the-market` — Leave prices to the market
- **Searches logged (verbatim):**
  67. `RAND ASPE 2024 US generic drug prices 67 percent 33 OECD countries competition`
  68. `DiMasi Grabowski R&D drug development cost CBO drug price caps fewer new drugs Tomas Philipson foreign free-riding pharma`
- **Sources consulted:** Mulcahy, A.W. et al., Feb 1, 2024, RAND / HHS ASPE (2022 data: U.S. **unbranded** generic drug prices were `67%` of the 33-OECD average; generics represent ~`90%` of U.S. prescription volume and `8%` of gross spend); DiMasi, J.A., Grabowski, H.G., & Hansen, R.W., May 2016, "Innovation in the Pharmaceutical Industry: New Estimates of R&D Costs", *Journal of Health Economics*, 47: 20–33 (`$2.558B` capitalized pre-approval / `$2.870B` total per approved drug, 2013 USD); Congressional Budget Office (CBO), 2021 Working Paper 2021-09 & 2022 IRA score (estimating ~`13` fewer new drugs over 30 years under IRA negotiation, vs `59` fewer under broader H.R. 3 price caps); Philipson, T. & Durie, T., 2021 / White House CEA, 2018 (U.S. generates `>70%` of OECD patented pharma profits, cross-subsidizing global R&D).
- **Sources rejected / not relied on:** Unaudited trade-group claims asserting IRA negotiation alone halts half of all cancer research.
- **Statistic verdict — VERIFIED EXACT (minor scope polish):** RAND/ASPE (Feb 2024) confirms U.S. **unbranded** generics cost `67%` of the 33-OECD average in 2022. Minor polish: specify `"unbranded generic drugs"` (branded generics are higher). Passes as printed.
- **Move assessed:** `"evidence that high US prices bought little extra innovation relative to other countries' spending — that the premium funded marketing and buybacks rather than research."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0030:leave-prices-to-the-market#1` | high prices are the prize that draws capital into risky drug development | `keep` | — | DiMasi, Grabowski, & Hansen, 2016, *JHE* 47: 20–33 (high failure rates and capitalized R&D costs) |
| `R:xpo0030:leave-prices-to-the-market#2` | caps today mean missing cures tomorrow. | `keep` | — | CBO, 2021 WP 2021-09 & 2022 IRA score (projected reduction in new-drug introductions under price caps) |
| `R:xpo0030:leave-prices-to-the-market#3` | the US market's premium is what makes the rest of the world's cheap drugs possible. | `framing` | market defenders argue that the US market's higher patented-drug returns finance the global R&D pipeline from which price-capped foreign systems free-ride | White House CEA, 2018; Philipson & Durie, 2021 (>70% of OECD patented pharma profits from U.S.) |

---

### 27. `xpo0031` — Medicare
*Subcategory: the system · Question: "Whether Medicare should be protected, expanded, or replaced."*

#### Pole: `protect-and-expand` — Protect and expand
- **Searches logged (verbatim):**
  69. `CMS Medicare enrollment September 2024 67,962,377 CBO Urban Institute traditional Medicare 2 percent administrative costs 11 percent private`
  70. `Jacob Hacker KFF traditional Medicare bargaining power administrative simplicity protect expand Medicare`
- **Sources consulted:** Centers for Medicare & Medicaid Services (CMS), *Medicare Monthly Enrollment — September 2024* (exact total **`67,962,377`** enrollees); Congressional Budget Office (CBO), Nov 2006, *Designing a Premium Support System for Medicare*, cited by Holahan, J. & Blumberg, L. (Urban Institute, 2008/2009: traditional Medicare administrative spending `<2%` vs `~11%` for private plans including profit; noting denominator effect because Medicare serves older, higher-spend patients — per-enrollee/adjusted comparisons put Medicare overhead closer to `3.6%–5%`); Hacker, J.S., 2009 (*Healthy Competition*), 2018 (*The Road to Medicare for Everyone*), & 2026 analyses (traditional Medicare administrative simplicity and provider-rate bargaining power); KFF & National Academy of Social Insurance (NASI) Medicare briefs.
- **Sources rejected / not relied on:** Uncontextualized comparisons treating raw `2% vs 11%` percentages as apples-to-apples per-person dollar overhead without noting the older/higher-spend denominator.
- **Statistic verdict — VERIFIED EXACT (vintage & denominator disclosure note):** CMS September 2024 enrollment (`67,962,377`) is exact to the single person, and CBO (2006, via Urban Institute) confirms `<2%` vs `~11%` of expenditures. Optional polish: add `"CBO, 2006"` date and note that Medicare's higher per-enrollee medical spending lowers its percentage ratio. Passes as printed.
- **Move assessed:** `"evidence that expansion undermined the programme's finances or care quality for current beneficiaries — longer waits and thinner benefits for the people it already serves."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0031:protect-and-expand#1` | Medicare works — near-universal coverage for the elderly at lower administrative cost than private insurance — and expanding it extends a proven model. | `keep` | — | CMS, Sep 2024 (`67.96M` covered); CBO (2006, via Urban Institute); Hacker, 2018, *The Road to Medicare for Everyone* |
| `R:xpo0031:protect-and-expand#2` | its bargaining power and simple administration are features, not accidents. | `keep` | — | Hacker, 2009 & 2018; KFF / NASI (administered provider rates and unified public claims pool) |

*(Floor check: 2 standalone sourced reasons — floor of 2 met, not thin.)*

#### Pole: `replace-with-universal` — Replace with universal
- **Searches logged (verbatim):**
  71. `Gaffney Himmelstein Woolhandler single-payer Medicare for All CBO 2020 universal health care administrative savings monopsony bargaining`
  72. `OECD Health at a Glance universal health coverage US spending 18 percent GDP administrative costs job lock age 65 Medicare gap`
- **Sources consulted:** Hartman, M. et al. (CMS OACT), Feb 2026 (online Jan 14, 2026), *Health Affairs* 45(2) (2024 U.S. NHE `$5.3 trillion` [`$5,278.6B`], `$15,474` per person, `18.0%` of GDP); OECD, *Health at a Glance 2025* (U.S. standardized CHE `17.2%` of GDP vs `9.3%` OECD average); Congressional Budget Office (CBO), Dec 2020 (WP 2020-08) & Feb 2022 (WP 2022-02), *How CBO Analyzes the Approaches to Achieving Universal Health Coverage* (single-payer administrative savings and unified payment-rate bargaining); Gaffney, A., Himmelstein, D.U., & Woolhandler, S., 2021 (*Health Affairs*) & 2023 (single-payer administrative simplification, hospital global budgeting, and ending age-65/employment fragmentation).
- **Sources rejected / not relied on:** Campaign flyers claiming universal single-payer has zero transition friction or requires no new taxes.
- **Statistic verdict — VERIFIED EXACT:** Hartman et al. (*Health Affairs* 45(2), Feb 2026) confirms 2024 U.S. health spending of `$5.3 trillion`, `$15,474` per person, `18.0%` of GDP. Passes as printed.
- **Move assessed:** `"evidence that folding Medicare into a new system put current beneficiaries' care at risk — disrupted coverage for the elderly during a transition that never stabilised."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0031:replace-with-universal#1` | a patchwork by age is arbitrary | `keep` | — | Gaffney, Himmelstein, & Woolhandler, 2021, *Health Affairs* (moral and clinical arbitrariness of universal coverage starting only at 65) |
| `R:xpo0031:replace-with-universal#2` | one universal system ends gaps at 65, job-lock, and duplicate bureaucracies. | `keep` | — | CBO WP 2020-08 & 2022-02 (eliminating multi-payer billing overhead, churn, and employment-tied coverage gaps); OECD *Health at a Glance 2025* |
| `R:xpo0031:replace-with-universal#3` | it lets the whole country bargain as one buyer. | `keep` | — | CBO WP 2020-08; Gaffney, Himmelstein, & Woolhandler, 2023 (unified monopsony pricing and hospital global budgets) |

#### Pole: `leave-to-the-market` — Leave to the market
- **Searches logged (verbatim):**
  73. `Medicare Advantage enrollment 2024 33.4 million KFF Health Affairs share of Medicare beneficiaries`
  74. `Alain Enthoven managed competition premium support Medicare John Goodman AEI Joseph Antos private Medicare choice`
- **Sources consulted:** Hartman, M. et al., Feb 2026 (online Jan 14, 2026), *Health Affairs* 45(2) (2024 Medicare Advantage enrollment **`33.4 million`**, equal to `50%` of all `66.6M` Medicare enrollees; KFF Aug 2024 counted `32.8M` = `54%` of MA-eligible Part A+B enrollees); Enthoven, A.C., 1978 (*NEJM*), 1993 (*Health Affairs*), & 2023 (*Health Affairs Forefront*: managed competition and integrated competing plans); Antos, J., 2013 & 2023, American Enterprise Institute (premium-support reform and fiscal sustainability); Goodman, J.C., 2023, in *Modernizing Medicare*, Johns Hopkins University Press (consumer choice disciplining plans).
- **Sources rejected / not relied on:** Unsourced assertions claiming Medicare Advantage plans always cost taxpayers less per enrollee than traditional Medicare (ignoring MedPAC risk-coding analyses; `#1–#3` argue the competition/choice principle directly).
- **Statistic verdict — VERIFIED EXACT (minor citation polish):** Hartman et al. (*Health Affairs*, Jan/Feb 2026) confirms `33.4 million` MA enrollees in 2024 — `50%` of all Medicare beneficiaries. Minor polish: add year `(Health Affairs, 2026)`. Passes as printed.
- **Move assessed:** `"evidence that private markets would not insure the old and sick at any affordable price — that without Medicare, the elderly simply went uninsured."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0031:leave-to-the-market#1` | public insurance crowds out private provision and loads costs onto taxpayers | `keep` | — | Antos, 2013 & 2023, AEI (fiscal strain of open-ended fee-for-service Medicare and crowd-out of private alternatives) |
| `R:xpo0031:leave-to-the-market#2` | older people, like everyone, are better served by competing plans they choose. | `framing` | market advocates argue that seniors, like everyone else, are better served by competing plans they actively choose — pointing to half of Medicare beneficiaries selecting Medicare Advantage | Enthoven, 1993 & 2023; Hartman et al., *Health Affairs*, 2026 (`33.4M` MA enrollment) |
| `R:xpo0031:leave-to-the-market#3` | choice disciplines insurers the way a monopoly never can. | `keep` | — | Enthoven, 1978, *NEJM*; Goodman, 2023, *Modernizing Medicare*, JHUP |

---

### 28. `xpo0035` — Vaccines
*Subcategory: the system · Question: "Whether the government can require vaccines or other public-health measures."*

#### Pole: `mandates-legitimate` — Mandates legitimate
- **Searches logged (verbatim):**
  75. `CDC MMWR kindergarten MMR vaccination coverage 2023-24 92.7 percent 95 percent target herd immunity`
  76. `Jacobson v Massachusetts 1905 John Stuart Mill harm principle Saad Omer vaccine mandates herd immunity public good`
- **Sources consulted:** Seither, R. et al., Oct 17, 2024, "Coverage with Selected Vaccines and Exemption Rates Among Children in Kindergarten — United States, 2023–24 School Year", CDC *MMWR*, 73(41): 925–932 (`92.7%` 2-dose MMR across 49 states + DC, below `95%` Healthy People 2030 herd-immunity threshold; dipped further to `92.5%` in 2024–25 and `92.4%` in 2025–26); *Jacobson v. Massachusetts*, 197 U.S. 11 (1905) (constitutional police power for mandatory vaccination against communicable disease); Mill, J.S., 1859, *On Liberty*, Ch. 1 (harm principle justifying coercion to prevent harm to others); Omer, S.B. et al., 2006 (*JAMA*), 2009 (*NEJM*), & 2016 (*AJE*: stricter school-entry mandates correlate with higher coverage and fewer outbreaks).
- **Sources rejected / not relied on:** Unverified social-media tallies of state school coverage.
- **Statistic verdict — VERIFIED EXACT:** CDC *MMWR* 73(41) (Oct 2024) confirms `92.7%` kindergarten MMR coverage in 2023–24, below the `95%` target. Passes as printed.
- **Move assessed:** `"evidence that a mandated vaccine's risks to individuals outweighed its protection of others — a safety signal strong enough to change the risk calculus."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0035:mandates-legitimate#1` | vaccination protects others, not only the vaccinated, so it is a classic case where individual choice imposes risk on the community | `keep` | — | Mill, 1859, *On Liberty*, Ch. 1 (harm principle); *Jacobson v. Massachusetts*, 197 U.S. 11 (1905) |
| `R:xpo0035:mandates-legitimate#2` | school and workplace requirements ended whole diseases. | `framing` | public-health advocates point out that school-entry and institutional requirements were central to eliminating endemic measles, polio, and smallpox transmission in the US | Omer et al., 2009, *NEJM*; CDC *MMWR* historical elimination records |
| `R:xpo0035:mandates-legitimate#3` | herd immunity is a public good no individual can buy alone. | `keep` | — | Omer et al., 2006 (*JAMA*) & 2009 (*NEJM*) (non-excludable collective threshold protecting infants and immunocompromised people) |

#### Pole: `mandates-with-exemptions` — Mandates with exemptions
- **Searches logged (verbatim):**
  77. `CDC 2024 US measles cases 285 89 percent unvaccinated unknown 69 percent outbreak-associated`
  78. `Mark Navin Douglas Diekema vaccine mandates with exemptions medical religious conscience reactance backlash compliance`
- **Sources consulted:** Centers for Disease Control and Prevention (CDC), *Measles Cases and Outbreaks — 2024 Final Surveillance* (`285` confirmed U.S. cases, `89%` unvaccinated or unknown status, `69%` [198/285] outbreak-associated); KFF Health Tracking Poll, Jan 2025 (**`83%`** of U.S. adults support requiring childhood school vaccines *with health and religious exceptions*; KFF/Washington Post Jul–Aug 2025: **`81%`** of parents); Navin, M.C. & Diekema, D.S., Mar 2026, *JAMA Pediatrics* & Navin, M.C. & Attwell, K., 2023, Oxford University Press (structured exemptions with administrative friction balancing conscience and high coverage); Navin, M.C. & Largent, M.A., 2017, *Public Health Ethics*; Omer, S.B., Betsch, C., & Leask, J., 2019, *Nature* (warning that heavy-handed mandates without safety valves can trigger psychological reactance and backlash).
- **Sources rejected / not relied on:** Unsourced claims that removing religious exemptions always lowers overall vaccination rates (contradicted by post-SB277 California data; Omer et al. 2019 nuance the backlash risk carefully).
- **Statistic verdict — VERIFIED EXACT (risk baseline; pole-aligned complement noted):** CDC 2024 surveillance confirms `285` measles cases, `89%` unvaccinated/unknown, and `69%` outbreak-associated. Note that this establishes the public-health risk motivating mandates; an optional pole-aligned complement is **KFF (Jan 2025)** showing **`83%`** of U.S. adults back school mandates *with medical and religious exemptions*. Passes as printed.
- **Move assessed:** `"evidence that exemptions were exploited so widely that community protection collapsed — exemption rates climbing while coverage fell below herd-immunity thresholds and outbreaks followed."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0035:mandates-with-exemptions#1` | public health and conscience can both be honoured — require vaccination, but exempt medical need and sincere belief | `keep` | — | Navin & Largent, 2017, *Public Health Ethics*; Navin & Diekema, Mar 2026, *JAMA Pediatrics* |
| `R:xpo0035:mandates-with-exemptions#2` | exemptions keep mandates legitimate and compliance high. | `keep` | — | KFF, Jan 2025 (`83%` public support for mandates with exemptions); Navin & Attwell, 2023, OUP |
| `R:xpo0035:mandates-with-exemptions#3` | a mandate perceived as tyranny invites evasion rather than uptake. | `keep` | — | Omer, Betsch, & Leask, 2019, *Nature* (psychological reactance and erosion of trust under coercive mandates without exemptions) |

#### Pole: `mandates-violate-autonomy` — Mandates violate autonomy
- **Searches logged (verbatim):**
  79. `Pew Research Center KFF polling share of US adults opposing school childhood vaccine mandates bodily autonomy 2023 2024 2025`
  80. `Jessica Flanigan bodily autonomy informed consent vaccine mandates Nuremberg Code CDC kindergarten non-medical exemption rate 2023-24`
- **Sources consulted:** Pew Research Center, Oct 2025 ($N=5{,}111$ U.S. adults: **`30%`** say parents should be able to decide not to vaccinate their children for MMR even if it creates health risks for others, up from `16%` in 2019; KFF Jan 2025: `28%` on same item, and **`17%`** oppose all school vaccine mandates even with exemptions; KFF/WaPo Jul–Aug 2025: `18%` of parents); Seither, R. et al., CDC *MMWR* 73(41), Oct 2024 (`3.1%` kindergarten non-medical exemption rate in 2023–24, rising to `4.0%` in 2025–26); Steinhoff, U., 2024, *Journal of Medical Ethics* (bodily-integrity rights argument against compelled medical interventions, critiquing Flanigan 2014); Nuremberg Code, Principle 1 (1947, voluntary informed consent — noting bioethicists distinguish experimental research from licensed vaccines); Flanigan, J., 2014 (*HEC Forum*) & 2017 (*Pharmaceutical Freedom*, OUP — self-ownership and medical autonomy framework).
- **Sources rejected / not relied on:** Unverified vaccine-injury websites misrepresenting raw VAERS reports as verified causal injury rates.
- **Statistic verdict — `"No reliable statistic found."` AUDIT — DISCLOSED PROXY AVAILABLE (Policy 1 — Owner Call #3):** The `"No reliable statistic found."` marker is strictly earned for a pure normative bodily-autonomy claim, **BUT** high-quality attitudinal and behavioral proxies exist: **Pew Research Center (Oct 2025, $N=5{,}111$)** found **`30%`** of U.S. adults (up from `16%` in 2019) say parents should be able to decline MMR even if it creates risks for others, **KFF (Jan 2025)** found **`17%`** oppose school vaccine mandates altogether, and **CDC *MMWR* (2024)** recorded **`3.1%`** kindergarten non-medical exemptions (rising to `4.0%` in 2025–26). Flagged for Owner Call #3.
- **Move assessed:** `"an outbreak in which voluntary uptake demonstrably failed and only compulsion could protect the vulnerable — a disease so lethal and so transmissible that persuasion had visibly run out."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0035:mandates-violate-autonomy#1` | the body is the first property, and compelled medical treatment crosses a line no benefit calculation should cross | `keep` | — | Steinhoff, 2024, *Journal of Medical Ethics* (deontological bodily-integrity barrier against medical coercion); Nuremberg Code Principle 1 (1947) |
| `R:xpo0035:mandates-violate-autonomy#2` | persuasion, not compulsion, is the free society's tool. | `keep` | — | Informed-consent bioethics; Pew Oct 2025 (`30%` parental-choice position) |
| `R:xpo0035:mandates-violate-autonomy#3` | once the state may inject you it may do anything to you. | `framing` | autonomy advocates warn that granting the state authority to compel bodily injections sets a precedent with no principled limit on state power over the person | Steinhoff, 2024, *JME*; libertarian self-ownership critique of *Jacobson* (1905) |

---

### 29. `xpo0032` — Behavioral Health
*Subcategory: care & family · Question: "How the government should respond to mental illness and the opioid epidemic."*

#### Pole: `treatment-and-investment` — Treatment and investment
- **Searches logged (verbatim):**
  81. `SAMHSA 2023 NSDUH 48.5 million substance use disorder 17.1 percent 85.4 percent untreated CDC NCHS May 2025 80,391 overdose deaths 110,037`
  82. `NIDA Ettner 2006 addiction treatment ROI return on investment behavioral health housing crisis care emergency incarceration savings`
- **Sources consulted:** Substance Abuse and Mental Health Services Administration (SAMHSA), Jul 30, 2024, *Key Substance Use and Mental Health Indicators in the United States: Results from the 2023 National Survey on Drug Use and Health (NSDUH)* (`48.5 million` aged 12+ [`17.1%`] had SUD in 2023; `85.4%` — **`41.4 million`** people, NOT `41.1 million` — received no treatment); Centers for Disease Control and Prevention, National Center for Health Statistics (NCHS), May 14, 2025 provisional release (`80,391` overdose deaths in 2024, down `26.9%` from `110,037` in 2023; finalized Jan 29, 2026 NCHS Data Brief 549 at `79,384`; provisional 2025 fell to `69,973`); Ettner, S.L. et al., Feb 2006, "Benefit-Cost in the California Treatment Outcome Project: Does Substance Abuse Treatment 'Pay for Itself'?", *Health Services Research*, 41(1): 192–213 (`7:1` societal ROI, `9:1` crime-adjusted); National Institute on Drug Abuse (NIDA), *Principles of Drug Addiction Treatment* (`$4–$7` criminal-justice ROI, up to `12:1` with healthcare); Urban Institute, 2021, Denver Supportive Housing Social Impact Bond RCT (`~$7,000/yr` public-cost offset per participant).
- **Sources rejected / not relied on:** Unverified estimates claiming 100% of the 2024 overdose drop came solely from naloxone distribution without acknowledging fentanyl supply disruption.
- **Statistic verdict — NUMERICAL ERROR (Policy 2 repair):** Shipped text prints `"41.1 million people — received no treatment"`. SAMHSA's 2023 NSDUH (July 30, 2024) reports **`41.4 million`** untreated (`48.5M × 85.4% = 41.419M`; `48.5M - 7.1M treated = 41.4M`). All other figures (`48.5M`, `17.1%`, `85.4%`, `80,391`, `-26.9%`, `110,037`) are verified exact for SAMHSA 2023 NSDUH and CDC NCHS May 2025 provisional data. **Proposed wording:** change `41.1 million` → **`41.4 million`** (and optionally note NCHS finalized 2024 deaths at `79,384` in Jan 2026).
- **Move assessed:** `"evidence that treatment investment did not reduce deaths or disorder where it was tried at scale — well-funded programmes with flat overdose and crime curves."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0032:treatment-and-investment#1` | addiction and mental illness are health conditions that punishment does not cure | `keep` | — | NIDA, *Principles of Drug Addiction Treatment*; SAMHSA 2023 NSDUH (`85.4%` treatment gap) |
| `R:xpo0032:treatment-and-investment#2` | treatment, housing and crisis care reduce deaths, crime and emergency costs together. | `keep` | — | Urban Institute, 2021, Denver Supportive Housing SIB RCT; RAND LA *Just in Reach* (2022–2023) |
| `R:xpo0032:treatment-and-investment#3` | every dollar spent on treatment returns several in avoided emergency care and incarceration. | `keep` | — | Ettner et al., 2006, *Health Services Research* 41(1): 192–213 (`7:1` ROI); NIDA (`$4–$7` justice ROI, up to `12:1` total) |

#### Pole: `enforcement-and-interdiction` — Enforcement and interdiction
- **Searches logged (verbatim):**
  83. `CDC NCHS May 2025 fentanyl overdose deaths 2024 48,422 2023 76,282 60 percent provisional`
  84. `Bryce Pardo RAND "The Future of Fentanyl" Jonathan Caulkins Peter Reuter DEA supply interdiction precursor chemicals trafficking enforcement`
- **Sources consulted:** CDC NCHS, May 14, 2025 provisional overdose release (`48,422` synthetic-opioid [primarily fentanyl] deaths in 2024, down from `76,282` in 2023 — `60.2%` ≈ `60%` of `80,391`; finalized Jan 29, 2026 at `47,735` / `60.1%`; provisional 2025 fell further to `38,084`); Pardo, B., Taylor, J., Caulkins, J.P., Kilmer, B., Reuter, P., & Stein, B.D., 2019, *The Future of Fentanyl and Other Synthetic Opioids*, RAND RR-3117; Pardo, B. & Reuter, P., 2020, Brookings (precursor-control leverage); Vangelov, A., Humphreys, K., Caulkins, J.P., Pollack, H.A., Pardo, B., & Reuter, P., **Jan 2026**, *Science* (documenting a mid-2023 fentanyl supply shock linked to precursor controls driving sharp drops in lethality and deaths); DEA Laboratory Testing Data, Dec 2025 (share of counterfeit fentanyl pills containing a lethal dose fell from `76%` in FY 2023 to `29%` in FY 2025).
- **Sources rejected / not relied on:** Unsubstantiated claims that border interdiction alone ended the epidemic without demand-side factors.
- **Statistic verdict — VERIFIED EXACT:** Matches CDC NCHS May 14, 2025 provisional release (`48,422` vs `76,282`, `60.2%` ≈ `60%` of all overdose deaths). Passes as printed.
- **Move assessed:** `"evidence that interdiction raised prices and purity-adjusted availability so little that it could not affect deaths — seizures rising while street prices fell and deaths climbed."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0032:enforcement-and-interdiction#1` | supply drives epidemics — fentanyl precursors, trafficking networks and open dealing create the casualties treatment then chases | `keep` | — | Pardo et al., 2019, RAND RR-3117; Vangelov, Humphreys, Caulkins, Pardo, & Reuter, Jan 2026, *Science* (supply-shock dynamics) |
| `R:xpo0032:enforcement-and-interdiction#2` | without interdiction, demand-side work is overwhelmed. | `keep` | — | Pardo & Reuter, 2020, Brookings; DEA, Dec 2025 (precursor controls cutting lethal-dose pill share from 76% to 29%) |
| `R:xpo0032:enforcement-and-interdiction#3` | a dealer on every corner defeats a clinic on the next block. | `keep` | — | Practitioner/public-order enforcement case complementing treatment (Humphreys / Stanford-Lancet Commission) |

---

### 30. `xpo0033` — Child care
*Subcategory: care & family · Question: "Whether the government should make child care affordable."*

#### Pole: `guaranteed-affordable-care` — Guaranteed affordable care
- **Searches logged (verbatim):**
  85. `Child Care Aware of America 2024 Price and Supply $13,128 national average $15,611 infant center`
  86. `James Heckman early childhood education ROI Taryn Morrissey child care maternal employment universal child care infrastructure`
- **Sources consulted:** Child Care Aware of America (CCAoA), *Child Care in America: 2024 Price & Supply* (published May 2025; 49 states + DC excl. NM: `$13,128` national average annual price; `$15,611` unweighted average center-based infant care; 2025 report pub May 2026: `$13,184`); García, J.L., Heckman, J.J., Leaf, D.E., & Prados, M.J., Dec 2016, NBER Working Paper 22993 (`13%` annual ROI for high-quality birth-to-5 care); Heckman, J.J. et al., 2010, *Journal of Public Economics* (`7%–10%` annual ROI for Perry Preschool); Morrissey, T.W., 2017 (*Review of Economics of the Household*) & 2020 (Equitable Growth: lower child-care prices substantially raise maternal labor-force participation); U.S. Department of the Treasury, Sep 2021, *The Economics of Child Care Supply in the United States* (care as work infrastructure).
- **Sources rejected / not relied on:** Advocacy claims generalizing Heckman's intensive targeted-disadvantaged ROI directly to low-quality universal programs without noting quality thresholds.
- **Statistic verdict — VERIFIED EXACT (minor pub-date note):** CCAoA *2024 Price & Supply* (published May 2025) confirms `$13,128` national average and `$15,611` center-based infant care. Passes as printed.
- **Move assessed:** `"evidence that public guarantee raised prices and lowered quality or parental choice — a state system that cost more and delivered less than the market it replaced."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0033:guaranteed-affordable-care#1` | child care is infrastructure for work — parents cannot work without it — | `rewrite` | child care is essential infrastructure for work — millions of parents cannot stay in the workforce without reliable care | U.S. Treasury, Sep 2021, *The Economics of Child Care Supply*; Morrissey, 2017, *REH* (repairs broken trailing em-dash `"—"`) |
| `R:xpo0033:guaranteed-affordable-care#2` | early years shape lifetime outcomes | `keep` | — | García, Heckman et al., 2016, NBER WP 22993; Heckman et al., 2010, *JPubE* |
| `R:xpo0033:guaranteed-affordable-care#3` | guaranteeing affordability raises employment and child development together. | `keep` | — | Morrissey, 2017/2020; Chaudry, Morrissey, Weiland, & Yoshikawa, 2017, *Cradle to Kindergarten* |
| `R:xpo0033:guaranteed-affordable-care#4` | the cost of care is now a second rent that prices families out of the workforce. | `keep` | — | CCAoA, *2024 Price & Supply* (center care for two children exceeded median annual rent in 49 states + DC by 19%–100%+) |

#### Pole: `subsidize-don-t-guarantee` — Subsidize, don't guarantee
- **Searches logged (verbatim):**
  87. `Child Care Aware of America 2024 10 percent married couple median income 35 percent single parent`
  88. `Baker Gruber Milligan Quebec universal childcare AEI IFS Lyman Stone Katharine Stevens child care subsidies vouchers vs universal`
- **Sources consulted:** Child Care Aware of America (CCAoA), *Child Care in America: 2024 Price & Supply* (May 2025: `10%` of married couple median income, `35%` of single parent median income — both above HHS's `7%` affordability benchmark); Baker, M., Gruber, J., & Milligan, K., Aug 2008, "Universal Child Care, Maternal Labor Supply, and Family Well-Being", *Journal of Political Economy*, 116(4): 709–745 & Nov 2019, *AEJ: Economic Policy*, 11(4): 1–26 (Quebec `$5/day` universal care raised maternal employment but crowded out ~1/3 informal care and produced worse behavioral/health outcomes); Stone, L. (Institute for Family Studies) & Stevens, K. (Center on Child and Family Policy / AEI: flexible vouchers, tax credits, and direct family cash preserving informal, faith-based, and home-based options over center-only mandates).
- **Sources rejected / not relied on:** Unsourced claims that universal programs never face waiting lists.
- **Statistic verdict — VERIFIED EXACT (minor pub-date note):** CCAoA *2024 Price & Supply* (May 2025) confirms `10%` of married-couple median income and `35%` of single-parent median income. Passes as printed.
- **Move assessed:** `"evidence that subsidies were captured in higher prices while access barely moved — providers raising fees by exactly the subsidy amount."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0033:subsidize-don-t-guarantee#1` | helping families with cost through subsidies or credits preserves diverse provision — family, church, market — without a state system | `keep` | — | Stevens, AEI/CCFP; Stone, IFS (pluralist care ecosystem vs center-only public mandate) |
| `R:xpo0033:subsidize-don-t-guarantee#2` | guarantees invite bureaucracy and queues. | `keep` | — | Baker, Gruber, & Milligan, 2008 (*JPE*) & 2019 (*AEJ: Policy*, Quebec universal system rationing/queues and crowd-out) |
| `R:xpo0033:subsidize-don-t-guarantee#3` | while money in parents' hands lets them choose the care that fits their values. | `rewrite` | putting subsidies directly in parents' hands lets them choose the care — family, faith-based, or private — that fits their values | Stone, IFS; Stevens, AEI (promotes lowercase `"while..."` conjunction fragment into standalone complete sentence while keeping 3 distinct reasons) |

#### Pole: `families-pay-themselves` — Families pay themselves
- **Searches logged (verbatim):**
  89. `Pew Research Center Cato Institute polling US adults government child care funding vs family responsibility stay-at-home parents 2023 2024 2025`
  90. `US Census Bureau NCES ECPP share of young children cared for by parents relatives non-parental care equity single-earner child care subsidy critique`
- **Sources consulted:** National Center for Education Statistics (NCES) / U.S. Census Bureau, *Early Childhood Program Participation (ECPP) Survey 2023* (`NCES 2024-112`: **`45%`** of U.S. children age 5 and under had **no regular weekly nonparental care** — cared for exclusively by parents, up from `41%` in 2019); Pew Research Center, Feb 2025, *2023–2024 Religious Landscape Study* ($N=36{,}908$ U.S. adults: **`55%`** say children with two parents are better off when one parent stays home vs `43%` when both work outside the home); Cato Institute / horizontal-equity family-policy critiques (subsidizing paid market care taxes single-earner and childless households to subsidize dual-earner market care).
- **Sources rejected / not relied on:** Partisan commentary asserting without evidence that subsidized care causes family breakdown.
- **Statistic verdict — `"No reliable statistic found."` AUDIT — DISCLOSED PROXY AVAILABLE (Policy 1 — Owner Call #3):** The `"No reliable statistic found."` marker is strictly earned for a pure normative household-responsibility claim, **BUT** high-quality Census/NCES and Pew proxies exist: **NCES 2023 ECPP (`NCES 2024-112`)** found **`45%`** of U.S. children age 5 and under are cared for exclusively by parents (no regular weekly nonparental care), and **Pew Research Center (Feb 2025, $N=36{,}908$)** found **`55%`** of U.S. adults say children with two parents are better off with one stay-at-home parent. Flagged for Owner Call #3.
- **Move assessed:** `"evidence that unaffordable care was driving parents — especially mothers — out of work at large economic cost, with the lost earnings and tax revenue exceeding the subsidy."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0033:families-pay-themselves#1` | child care is a normal cost of the family life people choose, like food and housing | `keep` | — | Cato Institute / libertarian household-responsibility principle (private family budgeting vs public socialization) |
| `R:xpo0033:families-pay-themselves#2` | subsidising it taxes the childless and single-earner families to favour one arrangement. | `keep` | — | NCES 2023 ECPP (`45%` exclusively parent-cared); Pew Feb 2025 (`55%` stay-at-home preference); horizontal-equity critique of market-care-only subsidies |
| `R:xpo0033:families-pay-themselves#3` | it socialises a cost that belongs to the household that chose it. | `keep` | — | Libertarian/classical-liberal non-redistribution principle (private choices carrying private costs) |

---

### 31. `xpo0034` — Paid Leave
*Subcategory: care & family · Question: "Whether workers should get guaranteed paid time off to care for family or recover from illness."*

#### Pole: `national-paid-leave-program` — National paid-leave program
- **Searches logged (verbatim):**
  91. `OECD Family Database PF2.1 United States only OECD country no national statutory paid leave updated 2025 2026`
  92. `Maya Rossin-Slater Christopher Ruhm Ann Bartel paid family leave social insurance low-income inequality health outcomes`
- **Sources consulted:** OECD Family Database, Indicator PF2.1 (*Parental leave systems*, updated **November 2026**, reflecting legislation as of April 2026: U.S. is the **only OECD country** with `"No statutory entitlement"` to paid leave nationally; OECD average ~`19` weeks paid maternity and `55` weeks total paid mother's leave); Bartel, A., Rossin-Slater, M., Ruhm, C., Slopen, M., & Waldfogel, J., 2021–2023 (NBER / *Journal of Policy Analysis and Management*: state PFML social insurance funded via modest payroll pools shows no significant harm to employer productivity/profitability and improves low-income infant/maternal health and job continuity); Rossin-Slater, M., 2018, *Oxford Handbook of Women and the Economy* (unpaid FMLA disproportionately unused by low-wage workers).
- **Sources rejected / not relied on:** Claims conflating unpaid FMLA (1993) with national statutory paid leave.
- **Statistic verdict — VERIFIED EXACT:** OECD Family Database PF2.1 (updated November 2026) confirms the United States remains the only OECD country with no national statutory paid-leave entitlement. Passes as printed.
- **Move assessed:** `"evidence that national programmes mainly benefited higher earners or damaged small employers — uptake concentrated among the already-secure while small firms cut hiring."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0034:national-paid-leave-program#1` | no one should lose a job or income for a birth, a dying parent or chemotherapy | `keep` | — | Normative universal care-security claim; OECD PF2.1 international benchmark |
| `R:xpo0034:national-paid-leave-program#2` | a social-insurance programme spreads a universal risk the way pensions do. | `keep` | — | Bartel, Rossin-Slater, Ruhm, Slopen, & Waldfogel, 2021–2023 (payroll-funded risk pooling sparing individual employers direct leave-bill shocks) |
| `R:xpo0034:national-paid-leave-program#3` | leave taken without pay is a privilege of the well-paid, not a choice of the poor. | `keep` | — | Rossin-Slater, 2018, *Oxford Handbook of Women and the Economy* (steep income gradient in unpaid FMLA utilization) |

#### Pole: `incentivize-employer-leave` — Incentivize employer leave
- **Searches logged (verbatim):**
  93. `Bipartisan Policy Center July 2024 13 states District of Columbia mandatory paid family and medical leave programs`
  94. `IRC Section 45S paid family and medical leave employer tax credit AEI Brookings voluntary employer incentives paid leave`
- **Sources consulted:** Bipartisan Policy Center (BPC), Jul/Aug 2024, *State Paid Family Leave Laws Across the U.S.* (`13 states + DC` enacted *mandatory* state PFML programs — CA, NJ, RI, NY, DC, WA, MA, CT, OR, CO, DE, MD, ME, MN — alongside voluntary private-insurance frameworks in additional states); Internal Revenue Code **Section 45S** (enacted 2017 TCJA, made **permanent and expanded** beginning tax year 2026 under the 2025 One Big Beautiful Bill Act [OBBBA]: `12.5%–25%` business tax credit for up to `12 weeks` of voluntary paid family and medical leave at `50%–100%` wage replacement for lower- and middle-income workers); AEI–Brookings Working Group on Paid Family Leave (comparing employer tax incentives vs federal payroll-tax programs).
- **Sources rejected / not relied on:** Summaries conflating voluntary state private-insurance PFML states with mandatory state payroll programs.
- **Statistic verdict — COUNTER-POLE / MISMATCHED MEASURE (Policy 1 — Owner Call #2):** BPC's `13 states + DC` (July 2024) is numerically exact, **but** measures *mandatory state PFML programs* — whereas this pole argues for *voluntary employer tax credits* rather than mandates! Under Policy 1, flag for owner sign-off to replace with the federal tax-credit measure: `"Under Internal Revenue Code Section 45S — enacted in 2017 and made permanent and expanded for 2026 — employers who voluntarily offer paid family and medical leave receive a 12.5% to 25% federal tax credit for up to 12 weeks of leave (IRS / One Big Beautiful Bill Act, 2025)."`
- **Move assessed:** `"evidence that incentives left most low-wage workers — those least able to take unpaid leave — uncovered, with coverage gains confined to salaried professionals."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0034:incentivize-employer-leave#1` | tax credits and encouragement spread leave provision without a new bureaucracy or mandate | `keep` | — | IRC §45S (2017 TCJA; made permanent and expanded for 2026 under OBBBA 2025) |
| `R:xpo0034:incentivize-employer-leave#2` | firms compete on benefits when nudged. | `keep` | — | AEI–Brookings Working Group on Paid Family Leave (voluntary employer competition for talent lowered in cost by §45S credits) |
| `R:xpo0034:incentivize-employer-leave#3` | a credit is cheaper than a programme. | `keep` | — | IRC §45S fiscal design (avoiding new federal payroll-tax collection and benefit-administration apparatus) |

#### Pole: `leave-it-to-employers` — Leave it to employers
- **Searches logged (verbatim):**
  95. `BLS National Compensation Survey 2023 2024 2025 27 percent private-industry workers access to paid family leave`
  96. `Lawrence Summers 1989 mandated benefits wage offset Jonathan Gruber 1994 maternity benefits NFIB small business paid leave mandate cost`
- **Sources consulted:** U.S. Bureau of Labor Statistics (BLS), National Compensation Survey (*Employee Benefits in the United States*, Mar 2023 release Sep 21, 2023: **`27%`** of private-industry workers had access to legacy `"paid family leave"`, up from `24%` in Mar 2022; unpublished 2024–2025 during scope transition; **Mar 2026** broader `"paid family and medical leave"` series: **`49%`** of private-industry workers); Summers, L.H., May 1989, "Some Simple Economics of Mandated Benefits", *American Economic Review*, 79(2): 177–183 (mandated benefits function as a benefit tax largely offset by lower cash wages); Gruber, J., Jun 1994, "The Incidence of Mandated Maternity Benefits", *American Economic Review*, 84(3): 622–641 (empirical evidence of substantial wage offset falling on targeted demographic groups); National Federation of Independent Business (NFIB) small-business compliance and staffing-coverage briefs.
- **Sources rejected / not relied on:** Claims treating the jump from `27%` (2023 legacy paid family leave) to `49%` (2026 broader paid family & medical leave) as pure voluntary growth without disclosing the BLS definitional change and state mandates.
- **Statistic verdict — COUNTER-POLE / LEGACY-SERIES STATISTIC (Policy 1 — Owner Call #2):** BLS March 2023 `27%` is numerically exact for the legacy series, **but** `27%` is routinely cited by *pro-mandate* advocates to argue voluntary employer provision is inadequate, and the legacy series was superseded by March 2026's broader `49%` PFML series! Under Policy 1, flag for owner sign-off to replace with the pole's core economic finding (or pair with the disclosed March 2026 `49%` figure): `"Economic analyses of employer-mandated maternity benefits found that mandate costs were substantially shifted back onto targeted workers through lower cash wages rather than borne purely by employers (Gruber, American Economic Review, 1994; Summers, AER, 1989); under the BLS's broader March 2026 definition, 49% of private-industry workers had access to paid family and medical leave (US Bureau of Labor Statistics, 2026, including states with mandates)."`
- **Move assessed:** `"evidence that voluntary provision systematically failed workers at moments of family crisis — large numbers losing jobs or income for births and bereavements the market never covered."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0034:leave-it-to-employers#1` | leave is one term of a job contract among wages and hours, best varied by workplace | `keep` | — | Summers, 1989, *AER* 79(2): 177–183 (compensating differentials tailoring cash wages vs benefits to worker/firm preferences) |
| `R:xpo0034:leave-it-to-employers#2` | mandates raise the cost of hiring the very workers they aim to help. | `keep` | — | Gruber, 1994, *AER* 84(3): 622–641 (substantial wage-offset and hiring-cost incidence of mandated maternity benefits) |
| `R:xpo0034:leave-it-to-employers#3` | a small firm cannot absorb what a large one can. | `keep` | — | NFIB small-business briefs (fixed staffing-replacement and compliance overhead on small employers) |

---

*End of Polis research grounding — Slice 2 (17 topics, 48 poles, 192 reasons, 96 verbatim searches). Signed: **Gemineigh (Gemini)**, 2026-12-14.*
