# Polis research grounding — Slice 3 (Gemineigh, 2026-12-14)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-14
- **Status:** Proposed — signed research grounding record (no skin JSON edits; integration separate; independent verification deferred to later shuffled pass)
- **Targets:** `app/data/skins/poliscapades.json` (Git blob `a00dd69cc93e21d4fe088877e8f9cb6c7e4ffc73`), Slice 3 of 6 — Category 3 *Climate, Energy & Environment* (complete: `climate & energy`, `land & justice`) and Category 4 *Immigration & Borders* (complete: `the border`, `the door`): Topics 32–47 (`xpo0036`, `xpo0037`, `xpo0038`, `xpo0039`, `xpo0040`, `xpo0097`, `xpo0041`, `xpo0042`, `xpo0043`, `xpo0044`, `xpo0045`, `xpo0050`, `xpo0046`, `xpo0047`, `xpo0048`, `xpo0049`)

Signed: **Gemineigh (Gemini)**, 2026-12-14. Independent verification welcome — every search query is logged verbatim, every statistic is verified against its named source (value, year, population, denominator), and every reason carries a traceable citation so another collaborator can independently verify this slice without trusting it.

---

## Executive Summary & Pace Counts

- **Scope:** 16 topics / 46 poles / **146 existing reasons** (completes all of *Climate, Energy & Environment* and *Immigration & Borders*; Polis cumulative after Slice 3: **47/111 topics**, **140/333 poles**, **534/1,143 reasons**; remaining 64 topics / 193 poles / 609 reasons across Slices 4–6, beginning cleanly with *Democracy & Government*).
- **Decisions (146 existing reasons):** `keep` **116**, `framing` **22**, `rewrite` **4**, `move` **0**, `retire` **4**, `new` **0** *(verified programmatically against every table row; `116 + 22 + 4 + 0 + 4 = 146`)*.
- **Searches logged verbatim:** **92** distinct `search_web` queries (exact floor of 2 distinct search angles per pole across all 46 poles; accessed 2026-12-14).
- **Named sources consulted:** **209** pole-level source entries across **46** poles (primary/theoretical, peer-reviewed/empirical, official statistical, legal/judicial, and practitioner works; rejected/unreliable sources logged per pole).
- **Thin poles (below floor of 2 sourced reasons):** **0** (every pole retains 2–5 standalone sourced reasons after the 4 dangling-fragment retirements; no padding).
- **Long-tail candidates:** Filed separately in [`2026-12-14-gemineigh-polis-research-grounding-slice3-longtail.md`](./2026-12-14-gemineigh-polis-research-grounding-slice3-longtail.md) — **NOT imported**, no IDs assigned.
- **Skin JSON edits:** **None.** Records propose only; integration is separate after owner review. Shipped frozen IDs (`R:xpoNNNN:<pole-key>#<n>`) are preserved for lineage; any integrated `rewrite` or `framing` change will follow retire-and-reissue with tombstones per F1.

### Governing Calibration & Owner Policy Alignment
Applied throughout this slice:
1. **Jason's 2026-12-13 calibrations:** context-carried shorthand judged in topic+pole context; move-that-duplicates = straight `retire`; asserted findings softened into holder voice (`framing`); floor of two genuine sourced reasons per pole; flag only undisclosed or wrong statistics (disclosed proxies pass).
2. **Jason's 2026-12-14 16:51 CST & 20:09 CST standing grounding policies:**
   - *Policy 1 (Pole-aligned sources & disclosed proxies):* Replace counter-pole/measure-mismatched statistics with pole-aligned sources; adopt honestly labelled disclosed proxies rather than `"No reliable statistic found."` where strong neighbouring measures exist.
   - *Policy 2 (Verified factual/vintage repairs batch-approved):* Factual repairs to value, measure, denominator, dataset separation, publication year, and causal accuracy are specified directly in each pole's statistic verdict; newer official releases (EIA 2025, Pew Aug 2025, DHS FY2024, *Trump v. Barbara* June 2026) are flagged cleanly for refresh.
   - *Policy 3 (Holder-voice framing throughout):* Contested empirical, causal, or constitutional assertions stated as settled fact are softened (`framing`) into steelmanned holder voice while preserving holders' strongest terms.
3. **Mechanical sentence-split fragment repair:** Four shipped Polis reasons (`xpo0036/no-government-action#4`, `xpo0038/keep-and-expand#4`, `xpo0097/post-growth-sufficiency#3`, `xpo0049/restrict-it-at-the-edges#3`) are dangling subordinate clauses split off the preceding reason by an earlier mechanical splitter. Each is folded cleanly back into its preceding rewritten reason (`rewrite`) and retired (`retire`), keeping every pole at or above the 2-reason floor.

---

## Statistic Verification Headlines (46 Mutually Exclusive Poles Audited)

| Category | Count | Poles & Specific Findings |
|---|---:|---|
| **Verified exact as printed (minor disclosure/optional refresh noted)** | 35 | `xpo0036/urgent-action`, `xpo0036/no-government-action` (2023 `12.97M b/d` exact; EIA 2025 refresh `13.66M b/d`; verbatim duplicate on `xpo0097/abundance-acceleration`), `xpo0037/drill-and-expand`, `xpo0037/all-of-the-above-in-transition`, `xpo0037/phase-out` (note utility-scale denominator), `xpo0038/keep-and-expand`, `xpo0038/keep-the-fleet-build-selectively` (2023 `775 TWh` exact; 2025 `785.3 TWh`), `xpo0038/phase-it-out` (utility-scale denominator), `xpo0039/massive-public-investment` (utility-scale denominator), `xpo0039/incentives-not-mandates` (10.2% exact; CRS nuance that state RPS mandates also contributed alongside the 1992 PTC), `xpo0040/incentivize-and-mandate-evs`, `xpo0040/incentives-no-mandates` (note BEV-only denominator), `xpo0097/abundance-acceleration` (EIA 2023 exact; 2025 refresh `13.66M b/d` & World Bank SDG7 `655M` without electricity complement; duplicates `xpo0036/no-government-action`), `xpo0097/green-decoupling` (note territorial CO2 basis), `xpo0041/strict-rules-polluter-pays`, `xpo0042/federal-conservation`, `xpo0042/return-to-states-private` (exact, duplicates `federal-conservation`; western-state shares & PERC `$14.51` vs `$0.73` complement noted), `xpo0043/support-farmers-reform`, `xpo0043/leave-it-to-the-market`, `xpo0044/wall-and-hard-enforcement` (note encounters != unique individuals), `xpo0045/mass-deportation` (2024 vintage exact; Pew Aug 2025 revised 2022 to `11.8M` / 2023 `14M`; ICE `271,484` highest since FY2014's `315,943`), `xpo0045/prioritized-removal` (clarify "criminal convictions or pending charges"), `xpo0045/removal-after-fair-process`, `xpo0050/let-cities-decide`, `xpo0046/expand-admissions`, `xpo0046/merit-selection` (FY2023 `16.8%` exact; FY2024 refresh `12.5%` = `171,120 / 1,364,090`), `xpo0047/fair-humane-process`, `xpo0047/orderly-screened-asylum`, `xpo0047/strict-vetting-deterrence` (note encounters denominator), `xpo0048/path-to-citizenship` (disclose gross tax revenue), `xpo0048/legal-status-without-citizenship`, `xpo0048/enforcement-only-no-amnesty` (2024 vintage exact; same Pew Aug 2025 refresh `11.8M`/`14M` & duplication note), `xpo0049/keep-birthright-citizenship`, `xpo0049/restrict-it-at-the-edges` (exact Pew Mar 2026 figure; note SCOTUS invalidated EO 14160 in *Trump v. Barbara*, June 30, 2026), `xpo0049/end-it` |
| **Factual, vintage, dataset-stitching, or causal repair (Policy 2)** | 3 | 1. **`xpo0036/gradual-market-led-action`:** Stitches two EIA datasets — `21.4%` vs `16.2%` is utility-scale *electricity* (*Electric Power Monthly*, Feb 2024; renewables first beat coal in 2022), while `"first time since about 1885"` is total *primary energy consumption* (`~8.24` vs `~8.2` quads, *Monthly Energy Review*, 2024). Separate cleanly.<br>2. **`xpo0043/a-safety-net-market-led`:** Crop Year 2022 vs 2023 mix-up — `490M+` acres / `$176B+` reflects Crop Year 2022 (`~493–494M` acres, `~$173.5B` crop / `~$195B` combined); actual Crop Year 2023 USDA RMA Summary of Business was **`~539–540.6M` net insured acres**, **`$181.62B` crop liabilities** (`~$208B` incl. livestock), and **`62.6%`** avg crop premium subsidy (`61.2%` combined).<br>3. **`xpo0044/technology-agents-pathways`:** Causal/policy accuracy repair — CRS Insight IN12417 (Dec 2, 2024) confirms USBP monthly apprehensions fell roughly half (`117,905` May 2024 → `~56,530` Oct 2024), **but** explicitly cautions causation cannot be isolated from seasonal patterns and Mexican enforcement, and the June 2024 rule was primarily an asylum-eligibility restriction alongside pre-existing CHNV/CBP One pathways rather than "expanding" pathways. |
| **Counter-pole / measure-mismatched statistics (Policy 1 — Owner Call #1)** | 2 | 1. **`xpo0050/cooperate-on-serious-crimes`:** Shipped Wong (UCSD/CAP 2017) measures *broad* sanctuary detainer non-cooperation (`let-cities-decide`), not the serious-crimes compromise → replace with NYC Admin. Code §§ 9-131, 14-154 (`~170` enumerated violent/serious felony exceptions + judicial warrant), California Values Act SB 54 (Gov. Code § 7282.5), and Major Cities Chiefs Association (Sept 2026) criminal-cooperation vs civil-enforcement distinction.<br>2. **`xpo0050/cut-federal-funding`:** Shipped stat cites federal injunctions *blocking* executive sanctuary funding cuts (*San Francisco v. Trump*, 9th Cir. & N.D. Cal. Apr 24, 2025) — directly counter-pole → replace with *South Dakota v. Dole*, 483 U.S. 203 (1987) (upholding Congress's 5% highway-fund Spending Clause withholding) and *New York v. DOJ*, 951 F.3d 84 (2d Cir. 2020) (upholding DOJ's 8 U.S.C. § 1373, release-notice, and jail-access Byrne JAG conditions), disclosing the circuit split over executive delegation. |
| **`"No reliable statistic found."` upgraded to disclosed proxies (Policy 1 — Owner Call #2)** | 6 | 1. **`xpo0039/let-the-market-decide`:** Lazard *LCOE+ v18.0/v19.0* (2025–2026) unsubsidized utility-scale solar/wind vs new CCGT parity proxy.<br>2. **`xpo0040/cancel-ev-mandates`:** Pew Research Center (June 2025, `n=5,085`: `65%` oppose phasing out new gas cars by 2035) + KBB (Nov 2026: EV avg `$57,096` vs `$51,091` industry-wide).<br>3. **`xpo0097/post-growth-sufficiency`:** UNEP IRP *Global Resources Outlook 2024* (global material extraction tripled `30B` → `106B` tonnes 1970–2024; high-income `24 t/capita` = `6×` low-income `4 t`).<br>4. **`xpo0041/rules-with-property-remedies`:** Direct property/tort community compensation vs Treasury civil penalties (East Palestine `$600M` class settlement vs `$15M` CWA penalty; EPA FY2025 `$652M` penalties vs `$6.4B` compliance orders).<br>5. **`xpo0041/property-rights-courts-only`:** Private nuisance/tort verdicts & settlements vs EPA penalties (*McKiver v. Murphy-Brown* `~$550M` jury / `~$98M` post-cap without proven permit violation; `$20B+` private PFAS tort settlements vs `$652M` EPA FY2025 penalties).<br>6. **`xpo0042/shared-stewardship`:** USDA USFS / CRS R49480 (Oct 2026: all 50 states+DC+Tribes hold Shared Stewardship agreements; `540` active Good Neighbor Authority agreements in FY2025; `120,382 acres` treated across 341 western state timber sales, CWSF 2025). |

*(Total = `35 + 3 + 2 + 6 = 46` poles audited — verified mutually exclusive.)*

---

## Owner Calls Flagged (Undecided — Do Not Decide Here)

1. **Two counter-pole / mismatched statistics on `xpo0050` (Sanctuary cities) under Policy 1:** Confirm applying the standing Policy 1 replacement rule to `xpo0050/cooperate-on-serious-crimes` (replacing broad-sanctuary Wong 2017 with NYC ~170 serious-crime carve-outs / CA SB 54 / MCCA 2026) and `xpo0050/cut-federal-funding` (replacing anti-condition court injunctions with *South Dakota v. Dole* 1987 & *New York v. DOJ* 2d Cir. 2020, noting the circuit split).
2. **Six `"No reliable statistic found."` poles upgraded to disclosed proxies under Policy 1:** Confirm adopting the six honestly labelled proxies documented below (`xpo0039/let-the-market-decide`, `xpo0040/cancel-ev-mandates`, `xpo0097/post-growth-sufficiency`, `xpo0041/rules-with-property-remedies`, `xpo0041/property-rights-courts-only`, `xpo0042/shared-stewardship`).
3. **Optional 2025–2026 vintage refreshes & de-duplication:** Confirm whether to refresh (a) EIA U.S. crude oil production from `12.9M b/d` (2023) to `13.66M b/d` (2025) and differentiate `xpo0097/abundance-acceleration` from `xpo0036/no-government-action` (e.g., pairing with World Bank SDG7 `655M` without electricity); (b) Pew's unauthorized-population estimate on `xpo0045/mass-deportation` and `xpo0048/enforcement-only-no-amnesty` from July 2024 (`11.0M` for 2022) to Pew's August 2025 Census-adjusted revision (`11.8M` for 2022 / `14M` for 2023); (c) DHS employment-based LPR share on `xpo0046/merit-selection` from FY2023 (`16.8%`) to FY2024 (`12.5%` = `171,120 / 1,364,090`); and (d) add a brief June 30, 2026 *Trump v. Barbara* constitutional-status note on `xpo0049/restrict-it-at-the-edges`.

---

## Topic-by-Topic Grounding Record (Slice 3: Topics 32–47)

### 32. `xpo0036` — Climate Change
*Subcategory: climate & energy · Question: "Whether climate change is a crisis and what the government should do about emissions."*

#### Pole: `urgent-action` — Urgent action
- **Searches logged (verbatim):**
  1. `IPCC AR6 Synthesis Report 2023 1.1 C 2011-2020 1850-1900 human-caused warming Stern Review cost of inaction climate delay`
  2. `climate infrastructure lock-in compounding damages IPCC AR6 Tong 2019 committed emissions rapid mitigation`
- **Sources consulted:** IPCC, Mar 2023, *Climate Change 2023: Synthesis Report (AR6 SYR)*, Summary for Policymakers A.1 & B.1–B.6 (global surface temperature `1.1°C` [`1.09°C`] above 1850–1900 in 2011–2020; compounding/cascading risks and steepening mitigation costs from delay); Stern, N., 2006, *The Economics of Climate Change: The Stern Review*, Cambridge Univ. Press (unmitigated warming costs ~5%–20% of global GDP vs ~1%–2% for stabilization); Tong, D. et al., Jul 2019, "Committed emissions from existing energy infrastructure jeopardize 1.5 °C climate target", *Nature*, 572: 373–377 (~658 GtCO2 from existing + ~188 GtCO2 from proposed energy infrastructure); Burke, M., Hsiang, S.M. & Miguel, E., 2015, "Global non-linear effect of temperature on economic production", *Nature*, 527: 235–239; Kotz, M., Levermann, A. & Wenz, L., Apr 2024, "The economic commitment of climate change", *Nature*, 628: 551–557.
- **Sources rejected / not relied on:** Advocacy blogs extrapolating unreviewed RCP8.5 worst-case scenarios as business-as-usual baselines.
- **Statistic verdict — VERIFIED EXACT:** IPCC AR6 Synthesis Report (March 2023, SPM A.1) reports global surface temperature reached `1.1°C` (`1.09°C`, 90% range 0.95–1.20°C) above 1850–1900 in 2011–2020, overwhelmingly driven by human greenhouse gas emissions. Passes as printed.
- **Move assessed:** `"evidence that climate sensitivity and damages were far lower than assessed, making rapid action wasted effort."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0036:urgent-action#1` | warming is human-caused | `keep` | — | IPCC AR6 SYR, 2023, SPM A.1 (unequivocal human influence warmed atmosphere, ocean, and land by `1.1°C`) |
| `R:xpo0036:urgent-action#2` | its harms compound | `keep` | — | IPCC AR6 SYR, 2023, SPM B.2 (concurrent, compounding, and non-linear cascading climate risks); Burke et al., 2015, *Nature* 527: 235–239 |
| `R:xpo0036:urgent-action#3` | delay locks in infrastructure and temperatures | `keep` | — | Tong et al., 2019, *Nature* 572: 373–377 (~658 GtCO2 committed in existing plants + ~188 GtCO2 proposed); IPCC AR6 SYR, 2023, SPM B.5 |
| `R:xpo0036:urgent-action#4` | the cost of acting is smaller than the cost of unmitigated damage. | `framing` | proponents contend that the economic cost of rapid mitigation is smaller than the mounting cost of unmitigated climate damage. | Stern, 2006, *The Stern Review*, Executive Summary; Kotz et al., 2024, *Nature* 628: 551–557; IPCC AR6 WGIII, 2022 |
| `R:xpo0036:urgent-action#5` | every year of delay raises the price of the same cut. | `keep` | — | IPCC AR6 WGIII, 2022, Ch. 3 & SYR SPM B.6 (delayed mitigation forces steeper cuts, higher stranded-asset write-offs, and costlier carbon removal) |

#### Pole: `gradual-market-led-action` — Gradual, market-led action
- **Searches logged (verbatim):**
  1. `EIA Monthly Energy Review 2023 renewable electricity 21.4 percent coal 16.2 percent 1885`
  2. `William Nordhaus carbon pricing Climate Leadership Council Economists Statement on Carbon Dividends gradual market-led climate policy`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (2023 U.S. utility-scale electricity: renewables `21.4%` vs coal `16.2%`, with renewables first surpassing coal in electricity in 2022); U.S. EIA, 2024, *Monthly Energy Review* (total U.S. primary energy consumption: renewables `~8.24` quads surpassed coal `~8.2` quads in 2023 for the first time since ~1885); Nordhaus, W.D., 2013, *The Climate Casino: Risk, Uncertainty, and Economics for a Warming World*, Yale Univ. Press (gradual "policy ramp" carbon pricing balancing abatement costs and climate damages); Climate Leadership Council, Jan 2019, *Economists' Statement on Carbon Dividends*, *Wall Street Journal* (signed by >3,500 U.S. economists, 28 Nobel laureates, 4 Fed Chairs — rising carbon fee with citizen dividend as most cost-effective lever); Metcalf, G.E., 2019, *Paying for Pollution: Why a Carbon Tax Is Good for America*, Oxford Univ. Press.
- **Sources rejected / not relied on:** Secondary news articles conflating EIA's electricity generation shares with primary energy consumption quads.
- **Statistic verdict — POLICY 2 DATASET-SEPARATION REPAIR:** The shipped text stitches two distinct EIA series: `21.4%` vs `16.2%` is U.S. utility-scale *electricity generation* in 2023 (*Electric Power Monthly*, Feb 2024; renewables first passed coal in electricity in 2022), whereas `"passed coal for the first time since about 1885"` refers to total U.S. *primary energy consumption* (`~8.24` quads vs `~8.2` quads in *Monthly Energy Review*, 2024). **Proposed Policy 2 repair:** `"renewable sources supplied 21.4% of US utility-scale electricity in 2023, exceeding coal's 16.2% (EIA Electric Power Monthly, February 2024), and renewables surpassed coal in total US primary energy consumption for the first time since about 1885 (EIA Monthly Energy Review, 2024)."`
- **Move assessed:** `"evidence that gradual paths overshot temperature targets while faster action was demonstrably affordable — the carbon budget spent while the market strolled."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0036:gradual-market-led-action#1` | a rising carbon price and clean-technology competition cut emissions at least cost without picking winners or shocking energy prices | `framing` | proponents argue that a predictable, rising carbon price paired with clean-technology competition cuts emissions at lower cost than mandates without picking winners or shocking energy prices | Climate Leadership Council, 2019, *Economists' Statement on Carbon Dividends*; Nordhaus, 2013, *The Climate Casino*, Ch. 19–22 |
| `R:xpo0036:gradual-market-led-action#2` | haste wastes capital on immature fixes. | `keep` | — | Nordhaus, 2013, *The Climate Casino* (policy ramp avoids premature lock-in of high-cost, immature abatement capital) |
| `R:xpo0036:gradual-market-led-action#3` | durable transitions are built on technologies that survive without subsidy. | `keep` | — | Metcalf, 2019, *Paying for Pollution*, Ch. 2; Climate Leadership Council, 2019 (technology-neutral price signals build self-sustaining clean markets) |

#### Pole: `no-government-action` — No government action
- **Searches logged (verbatim):**
  1. `EIA US crude oil production 2023 12.9 million barrels per day record any country ever produced`
  2. `Bjorn Lomborg Steven Koonin Alex Epstein climate policy cost energy poverty adaptation deaths decline EM-DAT`
- **Sources consulted:** U.S. EIA, Mar 2024 & Nov 2026, *Petroleum Supply Monthly / Today in Energy* (U.S. crude oil production reached a world record `12.97M b/d` in 2023, later surpassed at `13.66M b/d` in 2025); Lomborg, B., 2020, *False Alarm: How Climate Change Panic Costs Us Trillions, Hurts the Poor, and Fails to Fix the Planet*, Basic Books (cost–benefit skepticism of rapid net-zero mandates; wealth-driven adaptation); Koonin, S.E., 2021, *Unsettled: What Climate Science Tells Us, What It Doesn't, and Why It Matters*, BenBella Books (model uncertainty, socio-economic resilience); Epstein, A., 2022, *Fossil Future*, Portfolio (energy poverty and climate-mastery role of abundant affordable energy); Formetta, G. & Feyen, L., Jul 2019, "Empirical evidence of declining global vulnerability to climate-related hazards", *Global Environmental Change*, 57: 101920 (6.5× decline in global climate-hazard mortality rates 1980–2016 via development and adaptation); World Bank / IEA / WHO, 2026, *Tracking SDG7: The Energy Progress Report* (`655 million` people lacked electricity globally in 2024).
- **Sources rejected / not relied on:** Unverified social-media charts misquoting EM-DAT disaster death counts without normalizing for population growth.
- **Statistic verdict — VERIFIED EXACT (2023 VINTAGE; OPTIONAL 2025 REFRESH & DUPLICATION NOTE):** U.S. EIA confirmed U.S. crude oil production averaged `12.97M b/d` (`12.9M` in initial release) in 2023, setting the world record; EIA's Nov 2026 release updated the record to `13.66M b/d` in 2025. Note verbatim duplication with `xpo0097/abundance-acceleration` (Owner Call #3). Passes as printed.
- **Move assessed:** `"direct, repeated evidence of severe harms that adaptation could not answer at reasonable cost — disasters that kept arriving faster than societies could adjust."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0036:no-government-action#1` | climate models and policy costs are too uncertain to justify restructuring energy | `keep` | — | Koonin, 2021, *Unsettled*, Ch. 4 & 11; Lomborg, 2020, *False Alarm*, Ch. 3–5 (climate-sensitivity spread and policy cost–benefit uncertainty) |
| `R:xpo0036:no-government-action#2` | adaptation has historically outpaced predictions of harm | `framing` | skeptics of rapid mandates argue that wealth-enabled adaptation has historically outpaced forecasts of climate harm, pointing to sharply falling disaster mortality rates | Formetta & Feyen, 2019, *Global Environmental Change* 57: 101920 (6.5× decline in climate-hazard mortality rates, 1980–2016); Lomborg, 2020 |
| `R:xpo0036:no-government-action#3` | energy poverty is a present, certain evil. | `rewrite` | energy poverty is a present, certain harm, whereas long-range climate damages remain a forecast. | Epstein, 2022, *Fossil Future*, Ch. 2–3; World Bank et al., 2026, *Tracking SDG7* (655M lacking electricity in 2024); folds mechanical split `#4` |
| `R:xpo0036:no-government-action#4` | while climate damage is a forecast. | `retire` | — *(dangling subordinate clause mechanically split off `#3`; folded into `#3` above)* | Mechanical sentence-split repair (folds into `R:xpo0036:no-government-action#3`) |

---

### 33. `xpo0037` — Fossil fuels
*Subcategory: climate & energy · Question: "Whether the government should expand, restrict, or phase out oil, gas, and coal."*

#### Pole: `drill-and-expand` — Drill and expand
- **Searches logged (verbatim):**
  1. `EIA 2023 US total energy consumption petroleum 38 percent natural gas 36 percent fossil fuels 83 percent`
  2. `US domestic oil natural gas methane intensity cleaner than Russian Iranian imports energy security leakage fossil fuels`
- **Sources consulted:** U.S. EIA, 2024, *Monthly Energy Review* (2023 U.S. primary energy consumption of `93.59` quads: petroleum `38%` [`35.4` quads], natural gas `36%` [`33.6` quads], coal `9%` — fossil fuels `~83%`); IEA, 2026, *Global Methane Tracker* (U.S. upstream oil/gas methane intensity is lower than Russia, Iran, and Venezuela, though higher than Norway and some Canadian benchmarks); U.S. DOE National Energy Technology Laboratory (NETL), 2019, *Life Cycle Greenhouse Gas Perspective on Exporting Liquefied Natural Gas from the United States* (U.S. LNG vs Russian/regional coal & gas lifecycle emissions); Yergin, D., 2020, *The New Map: Energy, Climate, and the Clash of Nations*, Penguin Press (energy security and geopolitical leverage of U.S. shale); Epstein, A., 2022, *Fossil Future* (industrial competitiveness and carbon leakage).
- **Sources rejected / not relied on:** Trade-group infographics claiming U.S. crude has lower lifecycle emissions than *all* import sources without distinguishing Canadian/Norwegian barrels from Russian/Venezuelan/Iranian supply.
- **Statistic verdict — VERIFIED EXACT:** EIA *Monthly Energy Review* (2024) confirms 2023 U.S. primary energy consumption was `38%` petroleum (`35.4` quads) and `36%` natural gas (`33.6` quads) — `74%` combined, nearly three-quarters of total U.S. consumption (`93.59` quads). Passes as printed.
- **Move assessed:** `"evidence that clean alternatives could replace fossil energy at scale and price without shortages — a grid that ran on wind and sun through a heatwave and a cold snap alike."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0037:drill-and-expand#1` | oil, gas and coal supply most energy people actually use | `keep` | — | U.S. EIA, 2024, *Monthly Energy Review* (fossil fuels supplied ~83% of 2023 U.S. primary energy consumption) |
| `R:xpo0037:drill-and-expand#2` | restricting domestic production hands supply to worse regimes without cutting demand | `keep` | — | Yergin, 2020, *The New Map*, Part I & V (global oil market fungibility and OPEC+/Russian market-share gains under unilateral domestic curbs) |
| `R:xpo0037:drill-and-expand#3` | abundance keeps prices and industry competitive. | `keep` | — | Yergin, 2020, *The New Map* (U.S. shale lowered domestic gas/petrochemical feedstock costs); Epstein, 2022, *Fossil Future* |
| `R:xpo0037:drill-and-expand#4` | American production is cleaner than the imports it displaces. | `framing` | proponents contend that regulated American production carries lower methane and environmental intensity than supply from major rival exporters such as Russia, Iran, or Venezuela. | IEA, 2026, *Global Methane Tracker* (U.S. intensity lower than Russia/Iran/Venezuela, though Canada/Norway complicate blanket claims); NETL, 2019 |

#### Pole: `all-of-the-above-in-transition` — All of the above, in transition
- **Searches logged (verbatim):**
  1. `natural gas bridge fuel grid reliability NERC reliability assessment energy transition backlash blackouts all-of-the-above`
  2. `EIA coal to natural gas switching US CO2 emissions reduction grid reliability energy transition`
- **Sources consulted:** U.S. EIA, 2024, *Monthly Energy Review* (`~83%` fossil share of 2023 U.S. primary energy); U.S. EIA, 2020 & 2026, *Annual Energy Outlook* / CO2 Emissions Analysis (U.S. power-sector CO2 fell `32%` between 2005 and 2019, with `~65%` attributable to coal-to-natural-gas switching; *AEO2026* projects gas, solar, and wind supplying `80%` of U.S. generation in 2050); North American Electric Reliability Corporation (NERC), Dec 2025, *2025 Long-Term Reliability Assessment* (13 of 23 North American assessment areas at elevated/high resource-adequacy risk as dispatchable thermal retires faster than firm replacements arrive); Bordoff, J. & O'Sullivan, M.L., 2022, "Green Upheaval: The New Geopolitics of Energy", *Foreign Affairs*, 101(1): 68–84 (premature supply squeezes trigger price spikes and political backlash).
- **Sources rejected / not relied on:** Unattributed utility trade press releases lacking NERC reserve-margin citations.
- **Statistic verdict — VERIFIED EXACT:** EIA *Monthly Energy Review* (2024) confirms fossil fuels supplied `~83%` (`38%` petroleum + `36%` gas + `9%` coal) of total U.S. primary energy consumption in 2023. Passes as printed.
- **Move assessed:** `"evidence that 'all of the above' was a pretext for never transitioning at all — gas plants still being permitted decades out while clean build-out stalled."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0037:all-of-the-above-in-transition#1` | an honest transition uses gas as a bridge, keeps energy affordable and reliable, and avoids stranding the economy before replacements are ready. | `keep` | — | U.S. EIA, 2020 (coal-to-gas switching drove ~65% of 2005–2019 U.S. power CO2 drop); NERC, 2025, *LTRA* (firm dispatchable capacity needed during build-out) |
| `R:xpo0037:all-of-the-above-in-transition#2` | purity tests produce blackouts, and blackouts produce backlash. | `keep` | — | Bordoff & O'Sullivan, 2022, *Foreign Affairs* 101(1): 68–84 (price spikes and reliability failures trigger voter backlash against decarbonization); NERC, 2025 |

#### Pole: `phase-out` — Phase out
- **Searches logged (verbatim):**
  1. `EIA Electric Power Monthly February 2024 renewable sources 21.4 percent coal 16.2 percent 2023 electricity`
  2. `IEA Net Zero by 2050 no new oil and gas fields carbon lock-in fossil fuel phase-out date investment signal`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (2023 utility-scale generation: renewables `21.4%` [`894B kWh`] vs coal `16.2%` [`675B kWh`] of `4,178B kWh`, excluding `73.6B kWh` small-scale solar); International Energy Agency (IEA), May 2021 (updated Sept 2023), *Net Zero by 2050: A Roadmap for the Global Energy Sector* (no new unabated coal plants or new long-lead oil and gas fields needed on a 1.5°C pathway); Tong, D. et al., 2019, *Nature* 572: 373–377 (infrastructure carbon lock-in); Trout, K. / IISD & UCL, May 2024, *Science* (supply-side phase-out timelines as clear capital-reallocation signals).
- **Sources rejected / not relied on:** Activist petitions asserting zero-carbon grids require no interim storage build-out.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE DENOMINATOR):** EIA *Electric Power Monthly* (February 2024) confirms 2023 U.S. *utility-scale* electricity generation was `21.4%` renewables (`894B kWh`) vs `16.2%` coal (`675B kWh`) out of `4,178B kWh` (excluding `73.6B kWh` small-scale solar, which widens the renewable lead further). Minor denominator disclosure ("utility-scale electricity") recommended at integration. Passes as printed.
- **Move assessed:** `"evidence that phase-out schedules caused energy crises that discredited climate policy itself — shortages and price spikes traced directly to closures."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0037:phase-out#1` | every new well and plant locks in decades of emissions incompatible with climate targets | `keep` | — | IEA, 2021/2023, *Net Zero by 2050*; Tong et al., 2019, *Nature* 572: 373–377 (30–50-year capital lifetimes of energy assets) |
| `R:xpo0037:phase-out#2` | a clear phase-out date is what makes investment move. | `keep` | — | IEA, 2023, *Net Zero Roadmap* (binding end-dates redirect capital and supply chains ahead of asset retirement); IISD/UCL, 2024, *Science* |
| `R:xpo0037:phase-out#3` | without a date the market keeps building the old world. | `keep` | — | Tong et al., 2019, *Nature* 572: 373–377 (proposed pipeline adds ~188 GtCO2 absent supply-side cutoffs); IEA, 2021 |

---

### 34. `xpo0038` — Nuclear power
*Subcategory: climate & energy · Question: "Whether nuclear energy has a place in the energy mix."*

#### Pole: `keep-and-expand` — Keep and expand
- **Searches logged (verbatim):**
  1. `EIA 2023 US nuclear electricity 19 percent 46 percent carbon-free electricity Nuclear Energy Institute`
  2. `firm low-carbon electricity nuclear power Jenkins Sepulveda 2018 Joule Generation III+ passive safety SMR`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (2023 U.S. nuclear generation `775B kWh` = `18.6%` [`~19%`] of utility-scale electricity; `93%` capacity factor); Nuclear Energy Institute (NEI), 2024, *Nuclear by the Numbers* (`45.5%` [`~46%`] of U.S. carbon-free electricity in 2023); Sepulveda, N.A., Jenkins, J.D., de Sisternes, F.J. & Lester, R.K., Nov 2018, "The Role of Firm Low-Carbon Electricity Resources in Deep Decarbonization of Power Generation", *Joule*, 2(11): 2403–2420 (including firm low-carbon resources like nuclear lowers deep-decarbonization system cost by `10%–62%`); U.S. Department of Energy Office of Nuclear Energy, 2023–2025 (Generation III+ passive safety designs such as AP1000 and advanced SMRs relying on gravity/convection rather than active AC power).
- **Sources rejected / not relied on:** Unaudited startup press releases promising commercial microreactors at sub-$30/MWh before NRC design certification.
- **Statistic verdict — VERIFIED EXACT:** EIA *Electric Power Monthly* (Feb 2024) reports nuclear supplied `18.6%` (`~19%`, `775B kWh`) of 2023 U.S. utility-scale electricity, and NEI (2024, from EIA data) confirms `45.5%` (`~46%`) of U.S. carbon-free generation. Passes as printed.
- **Move assessed:** `"evidence that renewables plus storage could match nuclear's reliability at lower total system cost — a grid running clean and firm without a single new reactor."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0038:keep-and-expand#1` | nuclear is the only proven source of large, reliable, zero-carbon power | `framing` | proponents argue that nuclear is the only proven, scalable source of firm, weather-independent, zero-carbon baseload power (beyond geographically limited hydro and geothermal) | U.S. EIA, 2024 (~93% capacity factor); Sepulveda, Jenkins et al., 2018, *Joule* 2(11): 2403–2420 |
| `R:xpo0038:keep-and-expand#2` | modern designs answer the safety objections of the 1970s | `framing` | proponents hold that modern Generation III+ and advanced designs answer the active-cooling safety objections of 1970s reactors through passive, physics-driven shutdown systems | U.S. DOE Office of Nuclear Energy, 2024 (AP1000 passive safety and Gen III+/IV architecture) |
| `R:xpo0038:keep-and-expand#3` | climate goals without nuclear require heroic assumptions. | `rewrite` | proponents warn that deep decarbonization without nuclear requires heroic assumptions about long-duration storage and transmission not yet demonstrated at grid scale. | Sepulveda, Jenkins et al., 2018, *Joule* 2(11): 2403–2420 (10%–62% lower system cost with firm clean power); folds mechanical split `#4` |
| `R:xpo0038:keep-and-expand#4` | about storage and transmission that have never been demonstrated at scale. | `retire` | — *(dangling prepositional phrase mechanically split off `#3`; folded into `#3` above)* | Mechanical sentence-split repair (folds into `R:xpo0038:keep-and-expand#3`) |

#### Pole: `keep-the-fleet-build-selectively` — Keep the fleet, build selectively
- **Searches logged (verbatim):**
  1. `EIA US nuclear plants 775 terawatt-hours 2023 existing nuclear fleet cost Lazard Vogtle cost overrun`
  2. `keep existing nuclear plants relicensing 80 years NRC selective new build SMR NuScale cancellation`
- **Sources consulted:** U.S. EIA, 2024 & 2026, *Electric Power Monthly* (U.S. nuclear generation `774.9 TWh` in 2023, `781.9 TWh` in 2024, `785.3 TWh` in 2025); Lazard, Jul 2026, *Levelized Cost of Energy+ (LCOE+ v19.0)* (existing depreciated nuclear marginal cost `$26–$36/MWh` vs new-build nuclear `$175–$255/MWh`); U.S. Nuclear Regulatory Commission (NRC), 2026, *Subsequent License Renewal* (25 reactors at 13 plants approved for 80-year operating lives by late 2026); Georgia Public Service Commission / AP, 2024 (Vogtle Units 3–4 completed at `$30B–$36.8B` vs `$14B` initial estimate); Utah Associated Municipal Power Systems (UAMPS) / NuScale, Nov 2023 (Carbon Free Power Project cancelled after cost estimates rose from `$3.6B` to `$9.3B`).
- **Sources rejected / not relied on:** Blanket anti-nuclear or blanket pro-nuclear op-eds ignoring the stark cost divergence between existing amortized reactors and first-of-a-kind U.S. new builds.
- **Statistic verdict — VERIFIED EXACT:** EIA confirms U.S. nuclear plants generated `774.9 TWh` (`775 TWh`) in 2023 (`785.3 TWh` in 2025). Passes as printed.
- **Move assessed:** `"evidence that selective building became a de facto ban, or that new designs were ready for general build-out — a proven, affordable design sitting on the shelf while regulators dithered."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0038:keep-the-fleet-build-selectively#1` | existing plants are paid-for clean power worth keeping, while new builds should proceed where designs and costs are proven | `keep` | — | Lazard, 2026, *LCOE+ v19.0* (`$26–$36/MWh` existing vs `$175–$255/MWh` new build); NRC, 2026 (80-year renewals); Vogtle / NuScale 2023–2024 record |
| `R:xpo0038:keep-the-fleet-build-selectively#2` | neither worship nor phobia. | `keep` | — | Pragmatic asset-management synthesis grounded in Lazard, 2026 & NRC relicensing vs first-of-a-kind cost discipline (context-carried shorthand) |
| `R:xpo0038:keep-the-fleet-build-selectively#3` | the fleet we have is the cheapest clean power we will ever own. | `keep` | — | Lazard, 2026, *LCOE+ v19.0* (amortized existing nuclear at `$26–$36/MWh` with `93%` capacity factor); U.S. EIA, 2024 (`775 TWh`) |

#### Pole: `phase-it-out` — Phase it out
- **Searches logged (verbatim):**
  1. `EIA Electric Power Monthly February 2024 renewable 21.4 percent nuclear 18.6 percent 2023 electricity`
  2. `Amory Lovins Mark Jacobson World Nuclear Industry Status Report nuclear waste Yucca Mountain opportunity cost renewables`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (2023 U.S. utility-scale generation: renewables `21.4%` vs nuclear `18.6%`, excluding `73.6B kWh` small-scale solar); Schneider, M. & Froggatt, A., 2026, *World Nuclear Industry Status Report (WNISR) 2026* (global nuclear fell to `9.0%` of electricity in 2025; solar surpassed nuclear globally; `793 GW` solar/wind added vs `4.4 GW` net nuclear); Lovins, A.B., 2019–2022, Rocky Mountain Institute / *The Ecologist* (opportunity-cost argument: dollars and decades spent on nuclear displace faster, cheaper solar/wind/efficiency carbon cuts); Jacobson, M.Z., 2020, *100% Clean, Renewable Energy and Storage for Everything*, Cambridge Univ. Press; U.S. GAO / DOE, 2021–2025 (`>86,000` metric tons of commercial spent nuclear fuel stored on-site at ~75 sites with Yucca Mountain stalled since 2011).
- **Sources rejected / not relied on:** Unverified estimates of Chernobyl/Fukushima mortality outside WHO/UNSCEAR or peer-reviewed epidemiological ranges.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE DENOMINATOR):** EIA *Electric Power Monthly* (February 2024) confirms 2023 U.S. *utility-scale* electricity generation was `21.4%` renewables vs `18.6%` nuclear (excluding `73.6B kWh` small-scale solar). Minor "utility-scale" denominator note recommended at integration. Passes as printed.
- **Move assessed:** `"a permanent waste solution and a long record of the newest designs operating safely and cheaply — a repository open and full, and reactors running a decade without incident."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0038:phase-it-out#1` | waste remains unsolved over geological time | `keep` | — | U.S. GAO / DOE, 2021–2025 (>86,000 metric tons of U.S. spent fuel in interim on-site storage; Yucca Mountain stalled since 2011) |
| `R:xpo0038:phase-it-out#2` | accidents are low-probability but catastrophic | `keep` | — | Schneider & Froggatt, 2026, *WNISR* (Chernobyl and Fukushima tail-risk cleanup, exclusion-zone, and liability costs) |
| `R:xpo0038:phase-it-out#3` | the money buys more carbon reduction in renewables and efficiency. | `framing` | critics argue that the same capital buys faster, larger carbon reductions when invested in renewables, storage, and efficiency rather than new reactors. | Lovins, 2022, RMI (opportunity-cost of nuclear vs renewables/efficiency); *WNISR 2026* (`793 GW` solar/wind vs `4.4 GW` nuclear added) |
| `R:xpo0038:phase-it-out#4` | every dollar sunk in a reactor is a dollar not spent on the cheaper, faster clean build. | `keep` | — | Lovins, 2019–2022, RMI; Jacobson, 2020, *100% Clean, Renewable Energy and Storage for Everything* (time-to-deployment and capital opportunity cost) |

---

### 35. `xpo0039` — Renewable energy
*Subcategory: climate & energy · Question: "How far and how fast the government should push solar, wind, and other renewables."*

#### Pole: `massive-public-investment` — Massive public investment
- **Searches logged (verbatim):**
  1. `EIA Electric Power Monthly February 2024 wind 10.2 percent solar 3.9 percent 2023 electricity`
  2. `Mariana Mazzucato Entrepreneurial State solar wind learning curve Wright's law public investment Inflation Reduction Act`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (2023 U.S. utility-scale electricity: wind `10.2%` [`425B kWh`] + solar `3.9%` [`165B kWh`] = `14.1%`, excluding `73.62B kWh` small-scale solar); Mazzucato, M., 2013, *The Entrepreneurial State: Debunking Public vs. Private Sector Myths*, Anthem Press (early-stage public R&D and deployment de-risking across internet, energy, and rail before private capital enters at scale); Way, R., Ives, M.C., Mealy, P. & Farmer, J.D., Sept 2022, "Empirically grounded technology forecasts and the energy transition", *Joule*, 6(9): 2057–2082 (Oxford Wright's Law analysis: solar PV costs fell ~20% per doubling of cumulative capacity); Inflation Reduction Act of 2022 (P.L. 117-169) public clean-energy investment framework.
- **Sources rejected / not relied on:** Partisan press releases claiming IRA investments alone eliminate grid-permitting bottlenecks.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE DENOMINATOR):** EIA *Electric Power Monthly* (February 2024) confirms 2023 U.S. *utility-scale* electricity generation was `10.2%` wind (`425B kWh`) and `3.9%` solar (`165B kWh`), totaling `14.1%` (excluding `73.62B kWh` small-scale solar). Minor "utility-scale" denominator note recommended. Passes as printed.
- **Move assessed:** `"evidence that public build-outs produced stranded, low-quality capacity compared with incentive-led growth — subsidised farms that never delivered power at the promised price."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0039:massive-public-investment#1` | clean energy has the network and learning-curve character that public investment historically unlocked (rail, electrification, the internet) | `keep` | — | Mazzucato, 2013, *The Entrepreneurial State*, Ch. 5–7; Way, Farmer et al., 2022, *Joule* 6(9): 2057–2082 (Wright's Law learning curves) |
| `R:xpo0039:massive-public-investment#2` | speed is the whole point under a carbon budget. | `keep` | — | IPCC AR6 SYR, 2023; Way, Farmer et al., 2022, *Joule* (fast transition saves trillions and preserves remaining carbon budget) |
| `R:xpo0039:massive-public-investment#3` | private capital follows public commitment, not the other way round. | `framing` | proponents argue that private capital follows credible public commitment into capital-intensive infrastructure rather than leading it. | Mazzucato, 2013, *The Entrepreneurial State* (public risk-absorption crowds in private scale-up); IRA (P.L. 117-169) private co-investment record |

#### Pole: `incentives-not-mandates` — Incentives, not mandates
- **Searches logged (verbatim):**
  1. `US wind Production Tax Credit PTC history CRS 1992 wind deployment incentive vs renewable portfolio standard mandate`
  2. `technology neutral clean energy tax credits 45Y 48E innovation economics incentives vs mandates decarbonization`
- **Sources consulted:** U.S. EIA, Feb 2024, *Electric Power Monthly* (wind `10.2%` of 2023 U.S. utility-scale electricity); Congressional Research Service (CRS), R43453, *The Renewable Electricity Production Tax Credit: In Brief* & R42576 / R45913 (PTC enacted 1992, extended 13 times, drove major wind deployment alongside state Renewable Portfolio Standards [RPS] in 35 states+DC, which accounted for roughly half of U.S. renewable growth since 2000); Internal Revenue Code §§ 45Y & 48E (technology-neutral clean electricity production and investment tax credits with emissions-based phase-out triggers); Resources for the Future (RFF) / Brookings / Rhodium Group, 2022–2025 (technology-neutral incentives vs prescriptive technology mandates).
- **Sources rejected / not relied on:** Commentary attributing 100% of U.S. wind growth solely to the PTC while omitting state RPS mandates.
- **Statistic verdict — VERIFIED WITH NUANCE:** EIA confirms wind supplied `10.2%` of 2023 U.S. utility-scale electricity, and CRS (R43453/R42576) confirms the 1992 PTC was a central driver, **but** state RPS mandates (in 35 states + DC) also drove roughly half of U.S. renewable capacity additions. Softening `"built largely on the production tax credit"` to `"backed for decades by the production tax credit alongside state standards"` is a helpful accuracy polish; passes as printed with that disclosure.
- **Move assessed:** `"evidence that incentives alone were too slow to meet targets the holder accepts — the credit working, but the clock running out."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0039:incentives-not-mandates#1` | credits and prizes let the cheapest clean technologies win and keep innovation private | `keep` | — | IRC §§ 45Y/48E (technology-neutral zero-emission credits); CRS R43453; RFF / Brookings innovation economics literature |
| `R:xpo0039:incentives-not-mandates#2` | mandates freeze today's technology into law. | `keep` | — | RFF / Brookings (prescriptive technology mandates risk locking in current tech rather than rewarding lower-cost zero-carbon entrants) |
| `R:xpo0039:incentives-not-mandates#3` | a credit can be withdrawn when the technology no longer needs it. | `keep` | — | IRC §§ 45Y/48E statutory phase-out triggers; CRS R43453 (sunset/phase-down design of temporary deployment incentives) |

#### Pole: `let-the-market-decide` — Let the market decide
- **Searches logged (verbatim):**
  1. `Lazard LCOE 2024 2025 unsubsidized utility-scale solar wind cost natural gas parity`
  2. `Cato Institute Heritage Foundation renewable energy subsidies rent-seeking siting distortion market-led energy policy`
- **Sources consulted:** Lazard, Jun 2025 (*LCOE+ v18.0*) & Jul 2026 (*LCOE+ v19.0*) (unsubsidized utility-scale solar `$38–$78/MWh` [2025] / `$40–$98/MWh` [2026] and onshore wind `$37–$86` / `$37–$99` already compete with or beat new combined-cycle gas `$48–$109` / `$51–$129` without subsidies); Cato Institute, 2023–2025 (uncapped IRA clean-energy tax credit 10-year fiscal estimates of `$936B–$1.97T`; critique of perpetual energy subsidies and rent-seeking); Heritage Foundation, 2023–2025 (siting distortions from negative-pricing PTC bidding and lobbying capture); Tullock, G., 1967, "The Welfare Costs of Tariffs, Monopolies, and Theft", *Western Economic Journal*, 5(3): 224–232 (rent-seeking theory).
- **Sources rejected / not relied on:** Uncited social-media claims that solar and wind cannot generate power anywhere without federal subsidies.
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with an honestly labelled, pole-aligned cost-parity proxy: **Proposed proxy:** `"On an unsubsidized basis, Lazard's Levelized Cost of Energy+ reports that new utility-scale solar ($38–$78/MWh in 2025; $40–$98 in 2026) and onshore wind ($37–$86; $37–$99) already compete with or undercut new combined-cycle natural gas ($48–$109; $51–$129) before firming costs — a market-parity proxy cited by critics of perpetual clean-energy subsidies (Lazard, LCOE+ v18.0/v19.0, 2025–2026)."`
- **Move assessed:** `"evidence that unpriced pollution meant the 'market' comparison was rigged from the start — a carbon price showing the cheapest option was never the cleanest."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0039:let-the-market-decide#1` | wind and solar now compete on cost where they work | `keep` | — | Lazard, 2025/2026, *LCOE+ v18.0/v19.0* (unsubsidized utility-scale solar and onshore wind competitive with new CCGT) |
| `R:xpo0039:let-the-market-decide#2` | subsidy regimes distort siting and reward lobbying | `keep` | — | Cato Institute, 2023–2025; Heritage Foundation, 2024 (PTC-driven negative pricing, siting away from load centers, and lobbying capture) |
| `R:xpo0039:let-the-market-decide#3` | if renewables are cheapest, they need no help. | `keep` | — | Lazard, 2025/2026 unsubsidized parity; Cato Institute market-neutrality critique |
| `R:xpo0039:let-the-market-decide#4` | help that never ends is not help but rent. | `keep` | — | Tullock, 1967, *Western Economic Journal* 5(3): 224–232; CRS R43453 (PTC extended 13 times since 1992); Cato Institute |

---

### 36. `xpo0040` — Electric vehicles
*Subcategory: climate & energy · Question: "Whether the government should promote or mandate electric vehicles."*

#### Pole: `incentivize-and-mandate-evs` — Incentivize and mandate EVs
- **Searches logged (verbatim):**
  1. `IEA Global EV Outlook 2024 18 percent electric cars sold worldwide 2023 transport emissions share EPA`
  2. `EPA vehicle fleet turnover lifespan 12 years California ZEV mandate ACC II automaker investment certainty EV transition`
- **Sources consulted:** International Energy Agency (IEA), Apr 2024, *Global EV Outlook 2024* (electric cars — BEV + PHEV — reached `~18%` of global car sales in 2023, nearly `14 million` vehicles); U.S. EPA, 2024, *Inventory of U.S. Greenhouse Gas Emissions and Sinks* (transportation = `28.4%` direct / `29%` including electricity of total U.S. GHG, the largest sector; average U.S. vehicle retirement age `~16.6` years; S&P Global Mobility 2025 average fleet age `12.8` years); California Air Resources Board (CARB), Aug 2022, *Advanced Clean Cars II* (100% ZEV sales schedule by 2035 providing multi-year supply-chain certainty); International Council on Clean Transportation (ICCT), 2023–2024.
- **Sources rejected / not relied on:** Unverified EV-advocacy forecasts projecting 100% fleet turnover within 5 years despite ~13–17-year vehicle lifespans.
- **Statistic verdict — VERIFIED EXACT:** IEA *Global EV Outlook 2024* confirms electric cars (BEVs + PHEVs combined) accounted for `~18%` of all cars sold worldwide in 2023 (`~14M` units). Passes as printed.
- **Move assessed:** `"evidence that mandates outran charging, grids and affordability, producing backlash without emissions gains — dealers full of unsold EVs and voters furious at the price."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0040:incentivize-and-mandate-evs#1` | transport is a major emissions source and fleet turnover is slow, so standards plus incentives are needed to move it in time | `keep` | — | U.S. EPA, 2024, *GHG Inventory* (transport `28.4%` of U.S. GHG; ~16.6-yr retirement age); S&P Global Mobility, 2025 (`12.8`-yr avg fleet age) |
| `R:xpo0040:incentivize-and-mandate-evs#2` | mandates give industry the certainty to invest. | `keep` | — | CARB, 2022, *Advanced Clean Cars II* Final Statement of Reasons; ICCT, 2023–2024 (binding ZEV schedules anchor battery and charging capex) |
| `R:xpo0040:incentivize-and-mandate-evs#3` | without a deadline the transition drifts. | `keep` | — | IEA, 2024, *Global EV Outlook 2024*; CARB, 2022 (slow fleet turnover requires near-term sales deadlines to meet mid-century targets) |

#### Pole: `incentives-no-mandates` — Incentives, no mandates
- **Searches logged (verbatim):**
  1. `Kelley Blue Book Cox Automotive January 2024 1,189,051 electric vehicles US 2023 7.6 percent 5.9 percent 2022`
  2. `US EV federal tax credit 30D adoption incentives vs mandates rural drivers charging infrastructure consumer choice`
- **Sources consulted:** Kelley Blue Book / Cox Automotive, Jan 2024, *Q4 2023 Electric Vehicle Sales Report* (`1,189,051` U.S. battery-electric vehicles sold in 2023 = `7.6%` of total U.S. vehicle market, up from `812,821` / `5.9%` in 2022; BEV-only denominator); Escalent, 2026, *EVForward* (`56%` of shoppers view EVs as unaffordable without tax credits); Carnegie Mellon University (*Marketing Science*, 2025, consumer-choice elasticity under IRC § 30D point-of-sale credits); U.S. DOT / CFRA, 2024–2025 (rural charging density and EV adoption lagging urban areas by `~40%`, reflecting towing, cold-weather range, and long-distance constraints).
- **Sources rejected / not relied on:** Dealer-association surveys conflating plug-in hybrids with BEVs when citing KBB's `7.6%` BEV-only share.
- **Statistic verdict — VERIFIED EXACT (NOTE BEV-ONLY DENOMINATOR):** Kelley Blue Book / Cox Automotive (Jan 2024) confirms `1,189,051` U.S. *battery-electric* vehicles sold in 2023 (`7.6%` market share, up from `5.9%` in 2022). Passes as printed.
- **Move assessed:** `"evidence that incentives without standards left fleet emissions essentially unchanged — sales growing while the average car on the road got no cleaner."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0040:incentives-no-mandates#1` | helping buyers choose EVs speeds adoption while respecting that rural drivers, trades and budgets differ | `keep` | — | U.S. DOT / CFRA, 2024–2025 (rural adoption lags ~40%); Escalent, 2026 (`56%` cite credit affordability); CMU, 2025, *Marketing Science* |
| `R:xpo0040:incentives-no-mandates#2` | compulsion breeds resentment against the technology itself. | `keep` | — | Pew Research Center, Jun 2025 (opposition to 2035 gas-car phase-out rose from `51%` in 2021 to `65%` in 2025) |
| `R:xpo0040:incentives-no-mandates#3` | a resented technology is a delayed technology. | `keep` | — | Political-backlash and consumer-adoption literature (Pew, 2025; Escalent, 2026: mandate polarization slows voluntary uptake) |

#### Pole: `cancel-ev-mandates` — Cancel EV mandates
- **Searches logged (verbatim):**
  1. `Pew Research Center EV mandate public opinion survey 2023 2024 2025 Americans favor oppose phasing out gas cars`
  2. `EV mandate affordability working families average transaction price KBB grid readiness opposition Heritage Cato`
- **Sources consulted:** Pew Research Center, Jun 2025 (*n=5,085* U.S. adults; `65%` opposed phasing out production of new gas-powered cars and trucks by 2035, up from `59%` in 2023 and `51%` in 2021); Kelley Blue Book / Cox Automotive, Nov 2026 (average U.S. EV transaction price `$57,096` vs `$51,091` industry-wide); Heritage Foundation, 2024–2025 (regressive impact of ZEV/tailpipe mandates on working-class buyers and grid load); Cato Institute, 2024 (consumer sovereignty and market-merit adoption critique of EPA/CARB EV mandates).
- **Sources rejected / not relied on:** Viral claims that EVs emit more lifetime CO2 than gas cars across the U.S. grid (refuted by Argonne GREET lifecycle data).
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with an honestly labelled public-opinion and affordability proxy: **Proposed proxy:** `"In a June 2025 Pew Research Center survey (n = 5,085), 65% of US adults opposed phasing out new gas-powered cars and trucks by 2035 — up from 51% in 2021 — while Kelley Blue Book reported average US EV transaction prices of $57,096 versus $51,091 industry-wide in November 2026, proxies opponents cite for voter resistance and affordability strain (Pew Research Center, June 2025; Kelley Blue Book, November 2026)."`
- **Move assessed:** `"evidence that mandates were the decisive factor in rapid, popular adoption elsewhere — a country that mandated its way to majority EV sales without coercion's usual costs."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0040:cancel-ev-mandates#1` | mandates force a product many buyers do not want and grids are not ready for, and amount to banning the affordable cars working people rely on | `keep` | — | Pew Research Center, Jun 2025 (`65%` oppose gas-car phase-out); KBB, Nov 2026 (`$57,096` vs `$51,091`); Heritage Foundation, 2024; NERC, 2025 |
| `R:xpo0040:cancel-ev-mandates#2` | let EVs win on merit. | `keep` | — | Cato Institute, 2024 (consumer sovereignty and uncoerced product competition) |
| `R:xpo0040:cancel-ev-mandates#3` | they will win faster for being chosen. | `framing` | opponents argue that electric vehicles will gain durable public trust faster when adopted by choice rather than regulatory compulsion. | Pew Research Center, Jun 2025 (rising anti-mandate backlash); Cato Institute, 2024 |

---

### 37. `xpo0097` — Growth vs. Limits
*Subcategory: climate & energy · Question: "Can technological innovation sustain endless material growth, or must rich societies stabilize throughput?"*

#### Pole: `abundance-acceleration` — Abundance & Acceleration
- **Searches logged (verbatim):**
  1. `Ezra Klein Derek Thompson Abundance Marc Andreessen Julian Simon The Ultimate Resource technological abundance scarcity`
  2. `EIA US crude oil production 2023 2024 2025 record barrels per day global energy poverty World Bank electricity access`
- **Sources consulted:** Simon, J.L., 1981 (rev. 1996), *The Ultimate Resource*, Princeton Univ. Press (human ingenuity and price-induced substitution turn finite physical stocks into expanding functional abundance); Klein, E. & Thompson, D., Mar 2025, *Abundance*, Avid Reader Press (building clean energy, housing, and infrastructure rather than rationing scarcity); Andreessen, M., Oct 2023, *The Techno-Optimist Manifesto* (acceleration and technological wealth creation); U.S. EIA, Mar 2024 & Nov 2026 (U.S. crude oil record `12.97M b/d` in 2023, `13.66M b/d` in 2025); World Bank / IEA / WHO, 2026, *Tracking SDG7* (`655 million` people still lacked electricity globally in 2024).
- **Sources rejected / not relied on:** Unsubstantiated claims that no planetary biophysical thresholds exist.
- **Statistic verdict — VERIFIED EXACT (DUPLICATION & REFRESH NOTE, Owner Call #3):** EIA confirms `12.97M b/d` (`12.9M`) in 2023 (`13.66M b/d` in 2025). Note this stat is copied verbatim from `xpo0036/no-government-action`; for `xpo0097/abundance-acceleration` (which explicitly invokes energy poverty and technological abundance across energy, housing, and food), pairing or differentiating with World Bank SDG7 (2026: `655 million` without electricity in 2024) or refreshing to EIA 2025 (`13.66M b/d`) is flagged in Owner Call #3. Passes as printed.
- **Move assessed:** `"evidence of a hard physical limit that innovation repeatedly failed to move — a resource that stayed scarce through every technological attempt to unlock it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0097:abundance-acceleration#1` | scarcity is a technology problem, and energy, housing and food abundance have repeatedly been unlocked by building more, not rationing | `keep` | — | Simon, 1981/1996, *The Ultimate Resource*, Ch. 1–4; Klein & Thompson, 2025, *Abundance*, Ch. 1–3; Andreessen, 2023 |
| `R:xpo0097:abundance-acceleration#2` | limits talk becomes austerity for the poor. | `keep` | — | Milanovic, 2021 (degrowth critique on global poverty); Klein & Thompson, 2025, *Abundance*; World Bank, 2026, *Tracking SDG7* (`655M` without electricity) |
| `R:xpo0097:abundance-acceleration#3` | the poor pay first when the rich decide to do with less. | `keep` | — | Simon, 1996, *The Ultimate Resource 2*; Klein & Thompson, 2025, *Abundance* (distributional incidence of supply restriction) |

#### Pole: `green-decoupling` — Green Decoupling
- **Searches logged (verbatim):**
  1. `Wang 2019 EIA US energy-related CO2 emissions fell 12 percent 2007 2016 GDP grew 19 percent decoupling`
  2. `Our World in Data Hannah Ritchie consumption-based CO2 decoupling absolute decoupling rich countries GDP emissions`
- **Sources consulted:** Wang, Q., Jiang, X.-t. & Li, R., Dec 2019, "Comparative decoupling analysis of energy-related carbon emission from electric output of electricity sector in Shandong Province, China" / Wang, Q. & Su, M., Dec 2019, "The effects of urbanization and industrialization on decoupling economic growth from carbon emission", *Resources, Conservation and Recycling*, 151: 104443 (citing EIA data: U.S. energy-related CO2 fell `12%` from 2007 to 2016 while real GDP grew `19%`); Ritchie, H., 2021–2024, *Our World in Data* ("Many countries have decoupled economic growth from CO2 emissions, even if we take offshored production into account" — 30+ rich nations achieved absolute *consumption-based* CO2 decoupling); IPCC AR6 WGIII, 2022, Ch. 2 (20+ countries achieved sustained absolute CO2 reductions alongside GDP growth).
- **Sources rejected / not relied on:** Claims that CO2 decoupling automatically implies absolute *material-footprint* decoupling across all minerals and biomass.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE TERRITORIAL BASIS):** Wang et al. (2019, *Resources, Conservation and Recycling* 151: 104443, using EIA data) confirms U.S. energy-related CO2 fell `12%` from 2007 to 2016 while GDP grew `19%`. Minor transparency note: that series is *territorial* energy-related CO2 (Our World in Data / Ritchie confirms U.S. *consumption-based* CO2 also decoupled over the same window). Passes as printed.
- **Move assessed:** `"evidence that apparent decoupling was mostly offshored emissions and extraction — the carbon counted abroad while the consumption stayed home."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0097:green-decoupling#1` | many rich economies have grown while emissions fell, showing output and impact can separate with clean technology and pricing | `keep` | — | Wang et al., 2019, *RCR* 151: 104443; Ritchie, 2024, *Our World in Data* (consumption-based CO2 decoupling in 30+ countries); IPCC AR6 WGIII, 2022, Ch. 2 |
| `R:xpo0097:green-decoupling#2` | decoupling keeps prosperity and climate goals compatible. | `keep` | — | IPCC AR6 WGIII, 2022, Ch. 2; Ritchie, 2024, *Our World in Data* |
| `R:xpo0097:green-decoupling#3` | it is the only climate politics that survives contact with voters. | `framing` | proponents contend that green decoupling is the only climate politics capable of sustaining durable electoral majorities. | Nordhaus, 2013; Ritchie, 2024 (electoral durability of growth-compatible decarbonization vs consumption-reduction platforms) |

#### Pole: `post-growth-sufficiency` — Post-Growth Sufficiency
- **Searches logged (verbatim):**
  1. `Herman Daly Steady-State Economics Jason Hickel Giorgos Kallis degrowth post-growth Easterlin paradox wellbeing saturation`
  2. `UNEP International Resource Panel Global Resources Outlook 2024 material footprint decoupling high-income countries`
- **Sources consulted:** Daly, H.E., 1977 (2nd ed. 1991), *Steady-State Economics*, Island Press (biophysical throughput limits of a finite biosphere); Hickel, J. & Kallis, G., Apr 2020, "Is Green Growth Possible?", *New Political Economy*, 25(4): 469–486 (no empirical evidence of global absolute material-footprint decoupling at the speed required for ecological targets); Easterlin, R.A., 1974, "Does Economic Growth Improve the Human Lot?" & Fanning, A.L., O'Neill, D.W. et al., 2022, *Nature Sustainability* (diminishing wellbeing returns beyond material sufficiency); UNEP International Resource Panel (IRP), Mar 2024, *Global Resources Outlook 2024* (global material extraction tripled from `30B tonnes` in 1970 to `106B tonnes` in 2024 with no widespread global absolute resource decoupling; high-income nations average `24 tonnes/capita` — `6×` low-income nations' `4 tonnes`).
- **Sources rejected / not relied on:** Polemics equating all post-growth theory with involuntary economic depression rather than planned throughput stabilization.
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with UNEP IRP's flagship global resource-throughput measure: **Proposed proxy:** `"Global material extraction more than tripled from 30 billion tonnes in 1970 to 106 billion tonnes in 2024 with no widespread global absolute resource decoupling, and high-income nations average 24 tonnes per capita — six times the 4 tonnes of low-income countries — a throughput benchmark post-growth thinkers cite against indefinite material expansion (UNEP International Resource Panel, Global Resources Outlook 2024)."`
- **Move assessed:** `"durable absolute decoupling of growth from all major material impacts, not carbon alone — GDP rising while material throughput, land use and waste all fell together for decades."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0097:post-growth-sufficiency#1` | infinite material growth on a finite planet is arithmetic denial | `keep` | — | Daly, 1977/1991, *Steady-State Economics*, Ch. 1–2; Hickel & Kallis, 2020, *New Political Economy* 25(4): 469–486; UNEP IRP, 2024 |
| `R:xpo0097:post-growth-sufficiency#2` | wellbeing saturates — beyond sufficiency, more consumption buys little health or happiness. | `rewrite` | proponents argue that wellbeing saturates beyond sufficiency, where extra consumption buys little additional health or happiness while the planet pays for every extra unit. | Easterlin, 1974; Fanning & O'Neill et al., 2022, *Nature Sustainability*; UNEP IRP, 2024; folds mechanical split `#3` |
| `R:xpo0097:post-growth-sufficiency#3` | while the planet pays for every extra unit. | `retire` | — *(dangling subordinate clause mechanically split off `#2`; folded into `#2` above; pole retains 2 sourced reasons, meeting floor)* | Mechanical sentence-split repair (folds into `R:xpo0097:post-growth-sufficiency#2`) |

---

### 38. `xpo0041` — Environmental Justice
*Subcategory: land & justice · Question: "Who pays for pollution, and whether overburdened communities get special protection."*

#### Pole: `strict-rules-polluter-pays` — Strict rules, polluter-pays
- **Searches logged (verbatim):**
  1. `Tessum 2019 PNAS PM2.5 pollution Black 56 percent Hispanic 63 percent non-Hispanic white 17 percent consumption`
  2. `Robert Bullard environmental racism polluter pays principle Arthur Pigou externalities CERCLA Superfund environmental justice`
- **Sources consulted:** Tessum, C.W., Apte, J.S., Goodkind, A.L. et al., Mar 2019, "Inequity in consumption of goods and services adds to racial–ethnic disparities in air pollution exposure", *PNAS*, 116(13): 6001–6006 (Black Americans exposed to `+56%` more PM2.5 than their consumption causes, Hispanic Americans `+63%` more, non-Hispanic whites `-17%` less); Bullard, R.D., 1990, *Dumping in Dixie: Race, Class, and Environmental Quality*, Westview Press (foundational empirical documentation of facility siting and unequal protection); Pigou, A.C., 1920, *The Economics of Welfare* (internalizing negative externalities); Comprehensive Environmental Response, Compensation, and Liability Act (CERCLA / Superfund, 42 U.S.C. § 9601 et seq., strict joint-and-several polluter liability).
- **Sources rejected / not relied on:** Uncontrolled single-county correlation blogs lacking consumption-attribution modeling.
- **Statistic verdict — VERIFIED EXACT:** Tessum et al. (*PNAS* 116(13): 6001–6006, March 2019) confirms Black Americans experience `~56%` more PM2.5 exposure than their consumption causes, Hispanic Americans `~63%` more, and non-Hispanic white Americans `~17%` less. Passes as printed.
- **Move assessed:** `"evidence that strict regimes mainly closed plants and jobs in the same communities they aimed to protect — cleaner air bought with the neighbourhood's livelihood."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0041:strict-rules-polluter-pays#1` | pollution burdens fall on communities with least power to refuse them, which is an injustice, not an accident | `keep` | — | Bullard, 1990, *Dumping in Dixie*, Ch. 1–2; Tessum et al., 2019, *PNAS* 116(13): 6001–6006 |
| `R:xpo0041:strict-rules-polluter-pays#2` | making polluters pay internalises costs they now dump on neighbours. | `keep` | — | Pigou, 1920, *The Economics of Welfare*, Part II Ch. 9; CERCLA, 42 U.S.C. § 9607 |
| `R:xpo0041:strict-rules-polluter-pays#3` | a fine is the only language a balance sheet understands. | `keep` | — | Pigou, 1920; EPA enforcement deterrence literature (financial liability aligns corporate incentives with compliance) |

#### Pole: `rules-with-property-remedies` — Rules with property remedies
- **Searches logged (verbatim):**
  1. `Ronald Coase The Problem of Social Cost Terry Anderson Donald Leal Free Market Environmentalism property remedies pollution compensation`
  2. `EPA Superfund CERCLA cost recovery settlements natural resource damage assessments compensation communities property buyouts`
- **Sources consulted:** Coase, R.H., Oct 1960, "The Problem of Social Cost", *Journal of Law and Economics*, 3: 1–44 (well-defined property rights and liability rules enabling direct compensation); Anderson, T.L. & Leal, D.R., 1991 (rev. 2015), *Free Market Environmentalism*, Palgrave Macmillan; CERCLA (42 U.S.C. § 9607 — recovers government cleanup costs and Natural Resource Damages but provides no federal cause of action for private personal-injury or property-value loss); Uniform Relocation Act / buyout practice; U.S. DOJ & AP, 2024–2026 (East Palestine, Ohio Norfolk Southern derailment: `$600M` private class settlement compensating residents/businesses directly vs `$15M` federal Clean Water Act civil penalty paid to U.S. Treasury); U.S. EPA, FY2025 Enforcement Results (`$652M` in civil penalties to Treasury vs `$6.4B` in compliance/cleanup orders).
- **Sources rejected / not relied on:** Advocacy summaries conflating EPA Superfund cleanup costs paid to contractors with direct cash compensation to affected homeowners.
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with an honestly labelled compensation-vs-Treasury-fine proxy: **Proposed proxy:** `"Federal statutes like CERCLA fund agency-directed cleanups and pay civil penalties to the US Treasury ($652 million in EPA civil penalties in FY2025) rather than compensating private property losses directly, whereas property-and-tort settlements put funds straight into harmed residents' hands — as in East Palestine, Ohio, where Norfolk Southern's $600 million resident-and-business settlement dwarfed its $15 million federal Clean Water Act penalty (US EPA, FY2025; US DOJ / AP, 2024–2026)."`
- **Move assessed:** `"evidence that property remedies left non-owners — renters, children, the unborn — unprotected, with harms no one owned and no one could sue over."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0041:rules-with-property-remedies#1` | environmental harm is real, and its cleanest remedy is compensating and empowering the owners and residents harmed | `keep` | — | Coase, 1960, *J. Law & Econ.* 3: 1–44; Anderson & Leal, 2015, *Free Market Environmentalism* |
| `R:xpo0041:rules-with-property-remedies#2` | property remedies avoid a vast discretionary bureaucracy. | `keep` | — | Anderson & Leal, 2015, *Free Market Environmentalism*, Ch. 1–2 (decentralized rights-based remedies vs agency discretion) |
| `R:xpo0041:rules-with-property-remedies#3` | they put the money in the hands of the harmed rather than the agency. | `keep` | — | CERCLA statutory scope (no private property-loss cause of action) vs East Palestine `$600M` class settlement / EPA FY2025 `$652M` Treasury fines |

#### Pole: `property-rights-courts-only` — Property rights & courts only
- **Searches logged (verbatim):**
  1. `Murray Rothbard Law Property Rights and Air Pollution common law nuisance trespass tort environmental law Boomer v Atlantic Cement`
  2. `EPA enforcement civil penalties regulatory compliance cost vs private environmental tort litigation nuisance cases US`
- **Sources consulted:** Rothbard, M.N., Spring 1982, "Law, Property Rights, and Air Pollution", *Cato Journal*, 2(1): 55–99 (strict-liability common-law trespass and nuisance with proof-of-harm standard in place of administrative permits); *Boomer v. Atlantic Cement Co.*, 26 N.Y.2d 219 (1970) (classic common-law air-pollution nuisance remedy); *Bell v. Cheswick Generating Station*, 734 F.3d 188 (3d Cir. 2013) (Clean Air Act preserves state common-law nuisance/trespass suits); *McKiver v. Murphy-Brown, LLC*, 980 F.3d 937 (4th Cir. 2020) (North Carolina hog-farm private nuisance juries awarded `~$550M` [`~$98M` post-cap] without proving any regulatory permit violation); Private PFAS tort settlements (2023–2026: `$10.3B–$12.5B` 3M water systems + `$7.35B` 3M AFFF + `$1.185B` DuPont = `$20B+`) vs U.S. EPA FY2025 total civil penalties (`$652M` across 2,127 cases).
- **Sources rejected / not relied on:** Unsourced claims that common-law courts already adjudicate global atmospheric CO2 claims without causation hurdles.
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with an honestly labelled private-litigation-vs-EPA-penalty proxy: **Proposed proxy:** `"Private common-law tort suits can impose remedies far larger than administrative fines without waiting on regulators — North Carolina nuisance juries in McKiver v. Murphy-Brown (4th Cir. 2020) awarded roughly $550 million (about $98 million after statutory caps) with no proven permit violation, and private PFAS tort settlements exceeded $20 billion compared with $652 million in total EPA FY2025 civil penalties across 2,127 cases — a scale proxy cited by court-first proponents (4th Cir., 2020; US EPA, FY2025)."`
- **Move assessed:** `"evidence that diffuse, cumulative harms could not be litigated effectively case by case — a pollution no single plaintiff could trace to a single defendant."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0041:property-rights-courts-only#1` | nuisance and trespass law handled pollution for centuries without agencies | `keep` | — | Rothbard, 1982, *Cato Journal* 2(1): 55–99; *Boomer v. Atlantic Cement Co.*, 26 N.Y.2d 219 (1970); *Bell v. Cheswick*, 734 F.3d 188 (3d Cir. 2013) |
| `R:xpo0041:property-rights-courts-only#2` | courts tie remedy to proven harm to identifiable people, which disciplines both industry and regulators. | `keep` | — | Rothbard, 1982, *Cato Journal* 2(1): 55–99 (strict causal proof disciplines both tortfeasors and arbitrary pre-emptive regulation); *McKiver*, 2020 |
| `R:xpo0041:property-rights-courts-only#3` | they cannot regulate what they cannot prove. | `keep` | — | Rothbard, 1982, *Cato Journal* 2(1): 55–99 (evidentiary burden in common-law tort bars speculative agency bans) |

---

### 39. `xpo0042` — Land stewardship
*Subcategory: land & justice · Question: "Who owns and manages public lands, and how wildlife and nature are protected."*

#### Pole: `federal-conservation` — Federal conservation
- **Searches logged (verbatim):**
  1. `Congressional Research Service Federal Land Ownership Overview and Data February 2020 640 million acres 28 percent US`
  2. `John Muir Gifford Pinchot Wallace Stegner public lands conservation Antiquities Act FLPMA federal stewardship commons`
- **Sources consulted:** Congressional Research Service (CRS), R42346, *Federal Land Ownership: Overview and Data* (Feb 2020; updated Sept 2026 — federal government owns `~640 million` acres = `~28%` of the 2.27B-acre U.S., led by BLM `244.4M`, USFS `192.9M`, FWS `89.2M`, NPS `79.9M`, DOD `8.8M`); Muir, J., 1901, *Our National Parks* & Pinchot, G., 1910, *The Fight for Conservation*; Stegner, W., 1960, *Wilderness Letter* (public lands as a shared national heritage for future generations); Federal Land Policy and Management Act of 1976 (FLPMA, 43 U.S.C. § 1701(a)(1) — policy that public lands be retained in federal ownership) & Antiquities Act of 1906.
- **Sources rejected / not relied on:** Unattributed advocacy maps double-counting tribal trust lands as federal BLM/USFS acreage.
- **Statistic verdict — VERIFIED EXACT:** CRS R42346 (Feb 2020; confirmed in Sept 2026 update) reports federal land ownership of roughly `640 million acres`, or about `28%` of total U.S. land area (`2.27 billion acres`). Passes as printed.
- **Move assessed:** `"evidence that federal management produced worse ecological outcomes than state or private stewardship — federal lands degraded while neighbouring private lands thrived."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0042:federal-conservation#1` | ecosystems and watersheds cross state lines, and only national management protects them from local development pressure | `keep` | — | Pinchot, 1910, *The Fight for Conservation*; FLPMA, 43 U.S.C. § 1701 (cross-jurisdictional watershed and ecosystem scale) |
| `R:xpo0042:federal-conservation#2` | public lands belong to all citizens, including future ones. | `keep` | — | Stegner, 1960, *Wilderness Letter*; Muir, 1901, *Our National Parks*; Antiquities Act of 1906 |
| `R:xpo0042:federal-conservation#3` | no state can be trusted to hold the nation's commons. | `framing` | conservationists argue that state balanced-budget mandates and local revenue pressures make states unreliable permanent custodians of the nation's commons. | FLPMA, 1976 (federal retention mandate); public-trust land-disposal history (state trust lands constitutionally bound to maximize revenue) |

#### Pole: `shared-stewardship` — Shared stewardship
- **Searches logged (verbatim):**
  1. `USDA Forest Service Shared Stewardship agreements states tribes collaborative land management Elinor Ostrom Governing the Commons`
  2. `Good Neighbor Authority Forest Service BLM cooperative agreements states tribes acres treated data`
- **Sources consulted:** Ostrom, E., 1990, *Governing the Commons: The Evolution of Institutions for Collective Action*, Cambridge Univ. Press (polycentric, nested governance combining local ecological knowledge with broader rules); USDA Forest Service, Aug 2018, *Toward Shared Stewardship Across Landscapes* (framework executed across all 50 states, DC, and Tribes); Congressional Research Service (CRS), R49480, Oct 2026, *Good Neighbor Authority* (USFS administered `540` active Good Neighbor Authority agreements in FY2025: `426` state across 39 states, `50` county, `45` Tribal, `19` local; delivered `~258 MMBF` / `~9%` of USFS timber volume in FY2024); Council of Western State Foresters (CWSF), 2025 (`120,382 acres` treated across 341 western state GNA timber sales).
- **Sources rejected / not relied on:** Unaudited local press claims counting informal MoUs as legally binding co-management agreements.
- **Statistic verdict — POLICY 1 DISCLOSED PROXY UPGRADE (Owner Call #2):** Shipped `"No reliable statistic found."` can be upgraded with an honestly labelled federal-state-tribal co-stewardship operational proxy: **Proposed proxy:** `"All 50 states, DC, and tribal partners now participate in Forest Service Shared Stewardship agreements, and the agency administered 540 active Good Neighbor Authority agreements in FY2025 (426 state across 39 states, 50 county, 45 tribal, and 19 local), treating 120,382 acres across 341 western state timber sales — a scale proxy for collaborative land governance (Congressional Research Service, R49480, October 2026; Council of Western State Foresters, 2025)."`
- **Move assessed:** `"evidence that shared arrangements dissolved accountability when damage occurred — everyone responsible meaning no one responsible."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0042:shared-stewardship#1` | federal, state, tribal, local and private stewards each know part of the land | `keep` | — | Ostrom, 1990, *Governing the Commons*, Ch. 3 & 6; USDA Forest Service, 2018, *Toward Shared Stewardship Across Landscapes* |
| `R:xpo0042:shared-stewardship#2` | sharing authority combines national standards with local knowledge. | `keep` | — | Ostrom, 1990 (nested polycentric institutions); CRS R49480, Oct 2026 (540 active GNA federal-state-county-tribal agreements) |
| `R:xpo0042:shared-stewardship#3` | the people who live on the land notice its changes first. | `keep` | — | Ostrom, 1990, *Governing the Commons* (local monitoring advantage); CWSF, 2025 (western state foresters' landscape treatments) |

#### Pole: `return-to-states-private` — Return to states / private
- **Searches logged (verbatim):**
  1. `PERC Property and Environment Research Center state trust lands vs federal BLM Forest Service revenue wildfire management Utah transfer`
  2. `Sagebrush Rebellion federal land ownership western states Nevada 80 percent Utah 63 percent CRS local control`
- **Sources consulted:** Congressional Research Service (CRS), R42346, Feb 2020 / Sept 2026 (`~640 million` federal acres = `28%` of U.S., concentrated heavily in western states: Nevada `80.1%`, Utah `63.1%`, Idaho `61.9%`, Alaska `60.9%`, `46.4%` across 11 western states); Property and Environment Research Center (PERC) / Fretwell, H. & Regan, S., Mar 2015, *Divided Lands: State vs. Federal Management in the West* (state trust lands generated `$14.51` per dollar spent vs `$0.73` per dollar on comparable federal lands); Anderson, T.L. & Leal, D.R., 2015, *Free Market Environmentalism* (owner-steward incentives); Skillen, J.R., 2015, *Federal Ecosystem Management* (Sagebrush Rebellion historical record).
- **Sources rejected / not relied on:** Unverified estimates asserting state transfer would eliminate federal wildfire suppression costs overnight.
- **Statistic verdict — VERIFIED EXACT (DUPLICATION COMPLEMENT NOTED):** CRS R42346 confirms `~640 million` acres (`~28%` of U.S.). Note it duplicates `federal-conservation`; adding CRS's western-state concentration (`80.1%` of Nevada, `63.1%` of Utah, `46.4%` across 11 western states) or PERC's `$14.51` vs `$0.73` return-per-dollar proxy would sharpen pole specificity. Passes as printed.
- **Move assessed:** `"evidence that transferred lands were promptly sold, fenced or degraded at scale — the commons auctioned off within a decade of transfer."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0042:return-to-states-private#1` | distant federal management mismanages land it cannot know, and blocks the people who live on it | `framing` | proponents contend that distant federal agencies mismanage western lands they cannot know locally and restrict the livelihoods of the communities living on them | CRS R42346 (46.4% of 11 western states federally owned; 80.1% NV, 63.1% UT); PERC, 2015, *Divided Lands* |
| `R:xpo0042:return-to-states-private#2` | states and owners have stronger incentives to care for what is theirs. | `keep` | — | PERC / Fretwell & Regan, 2015, *Divided Lands* (`$14.51` vs `$0.73` return per dollar); Anderson & Leal, 2015 |
| `R:xpo0042:return-to-states-private#3` | a rancher's livelihood depends on the range in a way a bureaucrat's never will. | `keep` | — | Anderson & Leal, 2015, *Free Market Environmentalism* (residual-claimant stewardship incentives vs bureaucratic management) |

---

### 40. `xpo0043` — Agriculture
*Subcategory: land & justice · Question: "What the government should do for farmers and the food system."*

#### Pole: `support-farmers-reform` — Support farmers & reform
- **Searches logged (verbatim):**
  1. `USDA ERS 2023 direct government farm payments 12.1 billion ARMS 2024 fewer than a quarter of farms`
  2. `US farm bill reform soil health conservation EQIP CSP small family farms food security resilience agriculture policy`
- **Sources consulted:** U.S. Department of Agriculture, Economic Research Service (ERS), Feb 2024, *Farm Sector Income Forecast* (`$12.1B` forecast direct government farm payments for 2023; later revised `$12.3B` nominal, `$10.0B` in 2024); USDA ERS, Dec 2024, *America's Farms and Ranches at a Glance: 2024 Edition* (using 2023 ARMS: `24%` — fewer than a quarter — of U.S. farms received direct government payments); USDA Census of Agriculture (farms ≤180 acres represent `~75%` of operations yet receive `~13%` of direct payments); USDA NRCS EQIP/CSP conservation demand (FY2025 only ~1 in 4 EQIP applicants funded); U.S. House of Representatives, Dec 2026, Farm Bill (H.R. 11270, passed 376–43); National Sustainable Agriculture Coalition (NSAC), 2024–2026 (soil-health and small-farm farm-bill reform).
- **Sources rejected / not relied on:** Partisan commentary counting SNAP nutrition outlays as direct cash subsidies to farmers.
- **Statistic verdict — VERIFIED EXACT:** USDA ERS (Feb 2024 forecast: `$12.1B` for 2023; final revised `$12.3B`) and USDA ERS *America's Farms and Ranches at a Glance: 2024 Edition* (2023 ARMS: `24%` of farm operations) confirm both numbers. Passes as printed.
- **Move assessed:** `"evidence that support mainly enriched large agribusiness while food security was never at risk — the biggest cheques going to the biggest operations with the least need."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0043:support-farmers-reform#1` | food security is national security | `keep` | — | U.S. Farm Bill statutory rationale (Agricultural Adjustment Act / H.R. 11270, 2026); USDA ERS domestic food-supply resilience analysis |
| `R:xpo0043:support-farmers-reform#2` | farming is hostage to weather and world prices | `keep` | — | USDA ERS, 2024, *Farm Sector Income & Finances* (multi-year commodity-price and weather volatility) |
| `R:xpo0043:support-farmers-reform#3` | support should be reformed toward soil, resilience and small producers rather than volume alone. | `keep` | — | USDA Census of Ag (~75% small operations get ~13% direct payments); USDA NRCS EQIP oversubscription (~1 in 4 funded FY2025); NSAC, 2025 |
| `R:xpo0043:support-farmers-reform#4` | a country that cannot feed itself is not independent. | `keep` | — | Food-sovereignty and strategic-self-sufficiency tradition in U.S. farm-bill debates (USDA / CRS) |

#### Pole: `a-safety-net-market-led` — A safety net, market-led
- **Searches logged (verbatim):**
  1. `USDA RMA federal crop insurance 2023 490 million acres 176 billion liabilities 62 percent premium subsidy`
  2. `federal crop insurance safety net market-oriented agricultural policy Smith Goodwin AEI Farm Bureau risk management`
- **Sources consulted:** USDA Risk Management Agency (RMA) / Federal Crop Insurance Corporation (FCIC) & USDA OIG, Nov 2023, *Summary of Business* (Crop Year 2022 was `~493–494M` net acres and `~$173.5B` crop / `~$195B` combined liabilities; **Crop Year 2023** rose to **`~539–540.6M` net insured acres**, **`$181.62B` crop liabilities** [`$177.0B` buy-up only; `~$208B` including `$26.42B` livestock], with **`62.6%`** average federal premium subsidy on crop policies [`61.2%` combined]); U.S. GAO, Dec 2023, *Crop Insurance: Update on Opportunities to Reduce Program Costs* (GAO-24-106086; ~62% long-run taxpayer premium subsidy share); American Farm Bureau Federation (AFBF), 2024 (Revenue Protection tied to futures market prices with `$3.6B+` farmer-paid premiums); Smith, V.H. & Goodwin, B.K., 2012/2017/2023, AEI (catastrophic risk-management design vs open-ended income support).
- **Sources rejected / not relied on:** Blog posts recycling 2022 USDA RMA totals under a 2023 label without checking FCIC's Summary of Business.
- **Statistic verdict — POLICY 2 VINTAGE/NUMERICAL REPAIR:** The shipped text attributes Crop Year 2022 figures (`~493–494M` acres, `~$173.5B` crop liabilities) to `"2023"`. In actual **Crop Year 2023**, USDA RMA/FCIC covered **`~540 million` net insured acres** with **`$181.6 billion` in crop liabilities** (`~$208 billion` including livestock), with taxpayers subsidizing **`62.6%`** of crop premiums (`61.2%` combined; GAO benchmark `~62%`). **Proposed Policy 2 repair:** `"the federal crop insurance programme covered roughly 540 million net insured acres in 2023, with $181.6 billion in crop liabilities (about $208 billion including livestock) and taxpayers subsidising about 62% of premiums (US Department of Agriculture, Risk Management Agency, Crop Year 2023 Summary of Business; GAO-24-106086)."`
- **Move assessed:** `"evidence that the safety net had become permanent income support for the largest operations — subsidies flowing in good years as well as bad, to farms that never failed."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0043:a-safety-net-market-led#1` | insurance against catastrophic crop and price failure keeps farmers farming, while ordinary decisions should follow markets | `keep` | — | USDA RMA, 2023 (Revenue Protection linked to market futures); AFBF, 2024; Smith & Goodwin, AEI, 2017/2023 |
| `R:xpo0043:a-safety-net-market-led#2` | a net, not a direction. | `keep` | — | Market-led farm-policy principle (AFBF; Smith & Goodwin, AEI: risk pooling without central planting directives; context-carried shorthand) |
| `R:xpo0043:a-safety-net-market-led#3` | a net that pays only when disaster strikes is honest help. | `keep` | — | Smith & Goodwin, AEI, 2023 (deductible/catastrophic loss-triggered insurance design vs guaranteed income transfers) |

#### Pole: `leave-it-to-the-market` — Leave it to the market
- **Searches logged (verbatim):**
  1. `Environmental Working Group EWG Farm Subsidy Database 2023 top 10 percent 74 percent commodity payments`
  2. `New Zealand agricultural subsidy elimination 1984 productivity Cato Institute US farm subsidies land price capitalization`
- **Sources consulted:** Environmental Working Group (EWG), May 2024, *Farm Subsidy Database* (from USDA FSA data: in 2023, the top `10%` of commodity subsidy recipients collected `74%` of payments, while `69%` of U.S. farms received none); New Zealand Ministry for Primary Industries (MPI), 2017, *Agricultural Reform in New Zealand* (1984 abolition of nearly all farm subsidies raised agricultural productivity growth from `~1%` to `4%–6%/year` with only `~1%` farm failures); Edwards, C. / Cato Institute, 2024, *Freedom to Farm: Ending Agricultural Subsidies* (land-price capitalization raises entry barriers for beginning farmers and distorts crop mix); Goodwin, B.K., Mishra, A.K. & Ortalo-Magné, F., 2003, *American Journal of Agricultural Economics* (empirical capitalization of farm payments into farmland values).
- **Sources rejected / not relied on:** Uncited comparisons ignoring New Zealand's export-oriented pastoral structure when claiming immediate identical transitions for every U.S. row-crop region.
- **Statistic verdict — VERIFIED EXACT:** EWG's Farm Subsidy Database (May 2024, compiled from USDA records) confirms the top `10%` of commodity subsidy recipients collected `74%` of 2023 commodity payments. Passes as printed.
- **Move assessed:** `"evidence that removing support caused food insecurity or dependence on imports for staples — empty shelves or a farm sector that collapsed without its cheque."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0043:leave-it-to-the-market#1` | subsidies distort planting, raise land prices for new farmers, and pay for overproduction of the wrong crops | `keep` | — | Goodwin, Mishra & Ortalo-Magné, 2003, *AJAE* (subsidy capitalization into land prices); Edwards, Cato Institute, 2024 |
| `R:xpo0043:leave-it-to-the-market#2` | food is produced abundantly where support is low, as in New Zealand. | `keep` | — | New Zealand MPI, 2017 (post-1984 abolition boosted productivity growth from ~1% to 4%–6%/yr with ~1% farm failures); Cato Institute, 2024 |
| `R:xpo0043:leave-it-to-the-market#3` | the market's discipline is what keeps farming honest. | `keep` | — | Cato Institute, 2024, *Freedom to Farm* (price signals align planting with real demand without political rent-seeking) |

---

### 41. `xpo0044` — Border Enforcement
*Subcategory: the border · Question: "How the southern border should be secured."*

#### Pole: `wall-and-hard-enforcement` — Wall and hard enforcement
- **Searches logged (verbatim):**
  1. `US Customs and Border Protection CBP FY2023 southwest border encounters 2,475,669 record`
  2. `Allen Dobkin 2018 border wall effectiveness migration economics deterrence sovereignty physical barriers DHS GAO`
- **Sources consulted:** U.S. Customs and Border Protection (CBP), Oct 2023, *Southwest Land Border Encounters* (FY2023 all-time record `2,475,669` encounters; note encounters count enforcement events, not unique individuals); Allen, T., Dobbin, C. & Morten, M., Nov 2018, *Border Walls*, NBER Working Paper No. 25267 (Secure Fence Act's 548 miles of fencing reduced Mexican migration by `~300,000` people — roughly one-third of the 2005–2015 drop — though at high fiscal cost); Feigenberg, B., Jul 2020, "Fenced Out: The Impact of Border Construction on U.S.–Mexico Migration", *American Economic Journal: Applied Economics*, 12(3): 106–139 (`15%–35%` local crossing reduction where fencing was built); Secure Fence Act of 2006 (P.L. 109-367); U.S. GAO-17-331 & GAO-23-105443 (tactical barrier effects on agent response times); Heritage Foundation (sovereignty and deterrence rationale).
- **Sources rejected / not relied on:** Commentary treating CBP "encounters" as identical to unique individuals permanently entering the country.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE DENOMINATOR):** CBP confirms `2,475,669` southwest land border encounters in FY2023, the highest annual total on record (minor transparency note: encounters measure enforcement events rather than unique individuals). Passes as printed.
- **Move assessed:** `"evidence that barriers merely displaced crossings while legal pathways and enforcement at workplaces did the real work — the wall standing while crossings moved around it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0044:wall-and-hard-enforcement#1` | a border that cannot be physically controlled is not a border | `keep` | — | Classic Westphalian territorial-sovereignty premise; Secure Fence Act of 2006 (P.L. 109-367); Heritage Foundation |
| `R:xpo0044:wall-and-hard-enforcement#2` | barriers plus enforcement change the economics of crossing | `keep` | — | Allen, Dobbin & Morten, 2018, NBER WP 25267 (~300k fewer crossings); Feigenberg, 2020, *AEJ: Applied* 12(3): 106–139 (15%–35% reduction) |
| `R:xpo0044:wall-and-hard-enforcement#3` | sovereignty begins with deciding who enters. | `keep` | — | *Chae Chan Ping v. United States*, 130 U.S. 581 (1889); Walzer, 1983, *Spheres of Justice*, Ch. 2 (membership and boundary control) |
| `R:xpo0044:wall-and-hard-enforcement#4` | a wall is a statement of intent that every crosser can read. | `keep` | — | Deterrence-signaling argument in DHS/CBP tactical-infrastructure rationale and Heritage Foundation border-enforcement briefs |

#### Pole: `technology-agents-pathways` — Technology, agents & pathways
- **Searches logged (verbatim):**
  1. `Congressional Research Service 2024 Securing the Border June 2024 monthly Border Patrol apprehensions fell by half May October 2024`
  2. `ports of entry fentanyl smuggling CBP data autonomous surveillance towers border technology legal pathways CHNV CBP One`
- **Sources consulted:** Congressional Research Service (CRS), Insight IN12417 (Straut-Eppsteiner, H. & Singer, A.), Dec 2, 2024, *Securing the Border: Overview of the Interim Final Rule and Final Rule* (USBP monthly southwest apprehensions fell roughly half from `117,905` in May 2024 to `~56,530` in Oct 2024, **but** CRS explicitly notes it is difficult to isolate causation from seasonal shifts and Mexican enforcement, and the June 2024 rule was primarily an asylum-eligibility restriction operating alongside pre-existing CHNV [~530k] and CBP One [~900k] pathways rather than newly expanding them); U.S. CBP / Bier, D. (Cato Institute, 2023–2026) (`87%` of CBP fentanyl seizures FY2015–FY2026 occurred at official Ports of Entry via OFO; CBP estimates `>90%` interdicted at POEs; `~79%–81%` of sentenced traffickers are U.S. citizens); U.S. GAO, Jun 2026 (CBP operating `~830` Autonomous Surveillance Towers expanding toward `~2,300` across remote terrain).
- **Sources rejected / not relied on:** Partisan claims attributing 100% of the summer 2024 apprehension drop to a single rule without acknowledging CRS's causal caveat and Mexican enforcement.
- **Statistic verdict — POLICY 2 CAUSAL & POLICY-ACCURACY REPAIR:** The numerical decline is verified in CRS Insight IN12417 (`117,905` May 2024 → `~56,530` Oct 2024, roughly half), **but** the shipped phrasing overstates causation and mislabels the June 2024 rule as "expanding" legal pathways (it restricted asylum eligibility while relying on pre-existing CHNV/CBP One pathways, and CRS explicitly cautions causation cannot be separated from seasonal patterns and Mexican enforcement). **Proposed Policy 2 repair:** `"monthly Border Patrol apprehensions fell by roughly half between May (117,905) and October 2024 (~56,530) following the June 2024 'Securing the Border' asylum-restriction rule operating alongside existing legal pathways, though CRS cautions that seasonal patterns and Mexican enforcement also contributed — while CBP data show 87% of seized fentanyl arrives through official ports of entry rather than between them (Congressional Research Service, IN12417, December 2024; US CBP)."`
- **Move assessed:** `"evidence that technology-led enforcement repeatedly failed to detect or deter crossings a barrier would have stopped — sensors blind and drones grounded while crossings continued."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0044:technology-agents-pathways#1` | sensors, drones and well-staffed ports cover terrain walls cannot | `keep` | — | U.S. GAO, Jun 2026 (~830 Autonomous Surveillance Towers scaling toward ~2,300 across rugged terrain); CBP port-staffing reports |
| `R:xpo0044:technology-agents-pathways#2` | enforcement works best paired with legal channels that drain pressure from the illegal route. | `keep` | — | CRS IN12417, Dec 2024; DHS CHNV (~530k) & CBP One (~900k) channel-redirection data; Migration Policy Institute, 2024 |
| `R:xpo0044:technology-agents-pathways#3` | a wall stops no one at a port of entry, where much contraband and many crossings arrive. | `keep` | — | U.S. CBP / Cato Institute, 2023–2026 (`87%` of CBP fentanyl seized by OFO at POEs FY2015–FY2026; `>90%` CBP estimate) |

---

### 42. `xpo0045` — Deportation
*Subcategory: the border · Question: "Whether and how unauthorized immigrants should be removed."*

#### Pole: `mass-deportation` — Mass deportation
- **Searches logged (verbatim):**
  1. `Pew Research Center 2024 unauthorized immigrant population US 11.0 million 2022 ICE FY2024 annual report 271,484 removals highest since 2015`
  2. `rule of law immigration enforcement deterrence mass deportation arguments Mark Krikorian CIS Heritage Foundation economic impact`
- **Sources consulted:** Pew Research Center, Jul 2024 (*What We Know About Unauthorized Immigrants Living in the U.S.*: `11.0 million` in 2022; **revised Aug 2025** after Dec 2024 Census revisions to **`11.8 million` for 2022 and `14 million` for 2023**); U.S. Immigration and Customs Enforcement (ICE), Dec 2024, *Fiscal Year 2024 Annual Report* (`271,484` removals to 192 countries — highest since FY2014's `315,943`; ICE press release phrased `"any other fiscal year since 2015"` inclusive); Krikorian, M. & Camarota, S., Center for Immigration Studies (CIS), 2005–2025 ("attrition through enforcement" and broad interior deterrence); Heritage Foundation (von Spakovsky, Roberts, Rector), 2024–2025 (rule-of-law universality); Penn Wharton Budget Model, Jul 2025 & Peterson Institute for International Economics (PIIE), 2024 (macroeconomic cost context referenced in `move`).
- **Sources rejected / not relied on:** Unaudited claims estimating the U.S. unauthorized population at 25–30 million without demographic residual methodology.
- **Statistic verdict — VERIFIED FOR 2024 VINTAGE (VINTAGE REFRESH FLAGGED, Owner Call #3):** Exact for the 2024 citations (`11.0M` in Pew July 2024; `271,484` in ICE FY2024 Annual Report, matching ICE's `"since 2015"` phrasing though FY2014 was `315,943`). Because Pew revised its estimate upward in August 2025 (`11.8M` for 2022 / `14M` for 2023) following Census revisions, refreshing at integration is flagged in Owner Call #3. Passes as printed.
- **Move assessed:** `"credible costing showing mass removal would devastate industries and families at a scale outweighing its legal gains — whole sectors unable to staff and communities torn apart."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0045:mass-deportation#1` | law that is not enforced against the many invites more violation | `keep` | — | Krikorian, CIS (deterrence and interior enforcement); Heritage Foundation, 2024 (general deterrence theory applied to immigration statutes) |
| `R:xpo0045:mass-deportation#2` | a large unauthorised population is itself the product of selective enforcement | `framing` | proponents contend that an unauthorized population exceeding eleven million is itself the cumulative product of decades of selective interior enforcement | Pew Research Center, Jul 2024 (`11.0M`) / Aug 2025 (`14M`); Krikorian & Camarota, CIS, 2024 |
| `R:xpo0045:mass-deportation#3` | equal enforcement is the rule of law. | `keep` | — | Heritage Foundation (rule-of-law uniformity vs executive non-enforcement of duly enacted INA provisions) |
| `R:xpo0045:mass-deportation#4` | a law enforced only sometimes is a suggestion. | `keep` | — | Fuller, L., 1964, *The Morality of Law* (congruence between declared rule and official action); Krikorian, CIS |

#### Pole: `prioritized-removal` — Prioritized removal
- **Searches logged (verbatim):**
  1. `ICE Fiscal Year 2024 Annual Report 88,763 removals 32.7 percent criminal histories 71.7 percent arrests`
  2. `prosecutorial discretion immigration enforcement priorities DHS Mayorkas memo United States v Texas 2023 finite resources`
- **Sources consulted:** U.S. ICE, Dec 2024, *Fiscal Year 2024 Annual Report* (`88,763` of `271,484` removals = `32.7%` had criminal convictions or pending criminal charges; `81,312` of `113,431` administrative arrests = `71.7%` had criminal convictions or pending charges); *United States v. Texas*, 599 U.S. 670 (2023) (8–1, Kavanaugh, J.: over the past 27 years, all five presidential administrations prioritized immigration enforcement because congressional appropriations never cover removing the entire unauthorized population); DHS Secretary Alejandro Mayorkas, Sept 30, 2021, *Guidelines for the Enforcement of Civil Immigration Law* (national security, public safety, border security triage).
- **Sources rejected / not relied on:** Commentary reporting ICE's `32.7%` / `71.7%` figures as "convicted violent felons only" rather than ICE's actual definition ("criminal convictions or pending criminal charges").
- **Statistic verdict — VERIFIED EXACT (CLARIFY DEFINITION):** ICE's FY2024 Annual Report confirms exact figures (`88,763 / 271,484 = 32.7%` of removals; `81,312 / 113,431 = 71.7%` of administrative arrests). Minor precision polish: clarify "criminal histories" means "criminal convictions or pending charges." Passes as printed.
- **Move assessed:** `"evidence that prioritisation became de facto non-enforcement for most violations — priorities so narrow that the law effectively stopped applying to the rest."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0045:prioritized-removal#1` | enforcement resources are finite, so removing serious criminals and recent arrivals first protects the public and keeps the system legitimate | `keep` | — | *United States v. Texas*, 599 U.S. 670 (2023) (finite appropriations across five administrations); DHS Mayorkas Memo, Sept 2021; ICE FY2024 Report |
| `R:xpo0045:prioritized-removal#2` | priorities are how all law enforcement works. | `keep` | — | *United States v. Texas*, 599 U.S. 670 (2023) (prosecutorial discretion as foundational Executive Branch policing norm) |
| `R:xpo0045:prioritized-removal#3` | no police force arrests everyone at once. | `keep` | — | *Heckler v. Chaney*, 470 U.S. 821 (1985); *United States v. Texas*, 599 U.S. 670 (2023) (universal enforcement impossibility under finite budgets) |

#### Pole: `removal-after-fair-process` — Removal after fair process
- **Searches logged (verbatim):**
  1. `immigration court backlog end of fiscal year 2024 3.6 million pending cases 2.5 million 44 percent CRS TRAC Syracuse`
  2. `due process noncitizens deportation Yamataya v Fisher 1903 Zadvydas v Davis erroneous removal US citizens immigration court representation`
- **Sources consulted:** Congressional Research Service (CRS), Insight IN12492, Jan 2025, *U.S. Immigration Courts and the Pending Cases Backlog* (EOIR pending caseload `~3.6 million` at end of FY2024, up `~44%` from `~2.5 million` at end of FY2023; TRAC case-level count `3,716,106` vs `~2.8M`); *Yamataya v. Fisher* (Japanese Immigrant Case), 189 U.S. 86 (1903) (Fifth Amendment Due Process Clause entitles noncitizens on U.S. soil to a hearing before deportation); *Zadvydas v. Davis*, 533 U.S. 678 (2001) (Due Process applies to all "persons" within U.S. territory regardless of lawful presence); U.S. GAO-21-487, Jul 2021 (*Immigration Enforcement: Actions Needed to Better Track Cases Involving U.S. Citizenship Investigations*: ICE arrested `674`, detained `121`, and deported `70` potential U.S. citizens FY2015–Q2 FY2020); Eagly, I.V. & Shafer, S., 2015, *University of Pennsylvania Law Review*, 164(1): 1–91 (detained respondents with counsel `5.5×` more likely to win relief).
- **Sources rejected / not relied on:** Commentary asserting noncitizens physically inside the United States have no Fifth Amendment due-process rights (directly contradicted by *Yamataya* and *Zadvydas*).
- **Statistic verdict — VERIFIED EXACT:** CRS Insight IN12492 (Jan 2025, EOIR data) confirms `~3.6 million` pending cases at the end of FY2024, up `~44%` from `~2.5 million` a year earlier (TRAC's separate case-level tally was `3.72M`). Passes as printed.
- **Move assessed:** `"evidence that full process for every case made the system so slow it ceased to function at all — waits measured in decades and a backlog no judge could ever clear."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0045:removal-after-fair-process#1` | even non-citizens are owed hearings, evidence and appeal before the state expels them, because errors deport the lawful and the endangered | `keep` | — | *Yamataya v. Fisher*, 189 U.S. 86 (1903); *Zadvydas v. Davis*, 533 U.S. 678 (2001); U.S. GAO-21-487, 2021 (`70` potential U.S. citizens deported FY2015–Q2 FY2020) |
| `R:xpo0045:removal-after-fair-process#2` | process is what separates law from roundup. | `keep` | — | *Zadvydas v. Davis*, 533 U.S. 678 (2001); Eagly & Shafer, 2015, *U. Pa. L. Rev.* 164(1): 1–91 |
| `R:xpo0045:removal-after-fair-process#3` | a state that can expel without a hearing can do anything without one. | `keep` | — | Fifth Amendment procedural due process tradition (*Shaughnessy v. United States ex rel. Mezei*, 345 U.S. 206, 224 (1953), Jackson, J., dissenting) |

---

### 43. `xpo0050` — Sanctuary cities
*Subcategory: the border · Question: "Whether local governments may limit cooperation with federal immigration enforcement."*

#### Pole: `let-cities-decide` — Let cities decide
- **Searches logged (verbatim):**
  1. `Collingwood El-Khatib Gonzalez O'Brien 2019 sanctuary cities crime FBI UCR statistically significant difference`
  2. `Printz v United States Tenth Amendment anticommandeering sanctuary cities police community trust crime reporting Major Cities Chiefs`
- **Sources consulted:** Gonzalez O'Brien, B., Collingwood, L. & El-Khatib, S.O., Jan 2019, "The Politics of Refuge: Sanctuary Cities, Crime, and Undocumented Immigration", *Urban Affairs Review*, 55(1): 3–40 (2000–2014 FBI UCR across `>100` matched U.S. cities: no statistically significant difference in violent crime, property crime, or rape); *Printz v. United States*, 521 U.S. 898 (1997) & *Murphy v. NCAA*, 584 U.S. 453 (2018) (Tenth Amendment anticommandeering doctrine bars Congress from compelling state/local officers to enforce federal regulatory programs); Major Cities Chiefs Association (MCCA), 2006 / 2013 / Sept 2026 Immigration Policy Statements (local enforcement of civil immigration law chills victim and witness reporting in immigrant neighborhoods).
- **Sources rejected / not relied on:** Unmatched raw crime-rate comparisons between big sanctuary metros and small rural counties without controlling for population density or poverty.
- **Statistic verdict — VERIFIED EXACT:** Gonzalez O'Brien, Collingwood & El-Khatib (*Urban Affairs Review* 55(1): 3–40, 2019) confirms no statistically significant difference in violent crime, property crime, or rape between sanctuary and matched non-sanctuary cities (2000–2014 FBI UCR). Passes as printed.
- **Move assessed:** `"evidence that non-cooperation repeatedly released people who committed serious, preventable crimes — a named victim and a detainer ignored."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0050:let-cities-decide#1` | local police need community trust to solve crime | `keep` | — | Major Cities Chiefs Association, 2006/2013/Sept 2026 Immigration Policy Statements |
| `R:xpo0050:let-cities-decide#2` | conscripting them into federal enforcement destroys it | `framing` | proponents and many police chiefs warn that conscripting local officers into civil federal immigration enforcement erodes community trust and depresses crime reporting | MCCA, 2006/2026; Gonzalez O'Brien, Collingwood & El-Khatib, 2019, *Urban Affairs Review* 55(1): 3–40 |
| `R:xpo0050:let-cities-decide#3` | federalism lets localities judge their own safety. | `keep` | — | *Printz v. United States*, 521 U.S. 898 (1997); *Murphy v. NCAA*, 584 U.S. 453 (2018) (Tenth Amendment anticommandeering) |
| `R:xpo0050:let-cities-decide#4` | a witness who fears deportation will not report a murder. | `keep` | — | MCCA, 2006/2026 (documented victim/witness chilling effect in immigrant communities) |

#### Pole: `cooperate-on-serious-crimes` — Cooperate on serious crimes
- **Searches logged (verbatim):**
  1. `Tom Wong UCSD Center for American Progress 2017 sanctuary counties crime lower statistically significant`
  2. `California Values Act SB 54 New York City sanctuary law serious violent felony exceptions ICE detainers judicial warrant compromise`
- **Sources consulted:** Wong, T.K., Jan 2017, *The Effects of Sanctuary Policies on Crime and the Economy*, UCSD / Center for American Progress (`35.5` fewer crimes per 10,000, $p<.001$, across 608 counties refusing ICE detainers in 2015 FBI UCR — factually accurate correlational finding, **but** measures *broad detainer non-cooperation*, not serious-crimes cooperation); New York City Administrative Code §§ 9-131 & 14-154 (prohibits civil ICE holds while carving out **~170 enumerated violent and serious felony convictions** within 5 years when accompanied by a judicial warrant); California Values Act, SB 54 (Cal. Gov. Code § 7282.5, upheld in *United States v. California*, 921 F.3d 865 [9th Cir. 2019] — restricts civil immigration holds while preserving local law-enforcement discretion to notify/transfer on serious, violent, or state-prison felonies); Major Cities Chiefs Association (MCCA), Sept 2026 (explicitly supports criminal-law cooperation with DHS/ICE while opposing routine local civil immigration enforcement).
- **Sources rejected / not relied on:** Broad sanctuary-county averages cited as proof of serious-felony-carve-out policies specifically.
- **Statistic verdict — POLICY 1 POLE-MISMATCH REPAIR (Owner Call #1):** Wong (UCSD/CAP, Jan 2017) is factually accurate as a 2015 cross-sectional finding, **but** it evaluates broad ICE-detainer non-cooperation (`let-cities-decide`) rather than the serious-crimes compromise (`cooperate-on-serious-crimes`). **Proposed Policy 1 pole-aligned replacement:** `"Major compromise statutes draw the line explicitly at grave offenses: New York City's detainer laws (NYC Admin. Code §§ 9-131, 14-154) restrict routine civil holds while carving out roughly 170 enumerated violent and serious felonies with a judicial warrant, and California's Values Act (SB 54, upheld by the Ninth Circuit in 2019) bars civil holds while permitting local notification and transfer for serious or violent felonies — a split endorsed by the Major Cities Chiefs Association (NYC Admin. Code; 9th Cir., 2019; MCCA, September 2026)."`
- **Move assessed:** `"evidence that the 'serious crimes' line could not be held in practice by either side — local police quietly cooperating on everything, or federal agents demanding cooperation on nothing serious."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0050:cooperate-on-serious-crimes#1` | a middle settlement — local discretion for minor contact, cooperation for grave offences — honours both community trust and public safety. | `keep` | — | NYC Admin. Code §§ 9-131, 14-154 (~170 serious-felony exceptions); CA SB 54 (Cal. Gov. Code § 7282.5); MCCA, Sept 2026 |
| `R:xpo0050:cooperate-on-serious-crimes#2` | it is the compromise both sides can live with because it draws the line where the stakes change. | `keep` | — | *United States v. California*, 921 F.3d 865 (9th Cir. 2019); MCCA, Sept 2026 (criminal vs civil enforcement distinction) |

#### Pole: `cut-federal-funding` — Cut federal funding
- **Searches logged (verbatim):**
  1. `City and County of San Francisco v Trump 9th Circuit April 24 2025 N.D. Cal preliminary injunction sanctuary funding conditions`
  2. `South Dakota v Dole Spending Clause 8 USC 1373 Byrne JAG sanctuary cities federal grant conditions DOJ DHS`
- **Sources consulted:** *City and County of San Francisco v. Trump*, 897 F.3d 1225 (9th Cir. 2018) & *City and County of San Francisco v. Trump*, 779 F. Supp. 3d 1077 (N.D. Cal. Apr 24, 2025) (both factually accurate — courts blocked *unilateral executive* sanctuary grant conditions not authorized by Congress, **directly undermining this pole**); *South Dakota v. Dole*, 483 U.S. 203 (1987) (upholding Congress's Spending Clause power to condition 5% of federal highway funds on states raising the drinking age, so long as conditions are unambiguous, related, and non-coercive); *State of New York v. Department of Justice*, 951 F.3d 84 (2d Cir. 2020) (upholding DOJ's imposition of 8 U.S.C. § 1373 information-sharing, release-notice, and jail-access conditions on Byrne JAG law-enforcement grants, creating a circuit split with the 1st, 3rd, 7th, and 9th Circuits over statutory delegation); 8 U.S.C. § 1373 (prohibiting state/local bars on sharing immigration-status information with federal authorities).
- **Sources rejected / not relied on:** Commentary asserting the President can unilaterally zero out unrelated Medicaid or education grants without congressional authorization (*NFIB v. Sebelius*, 567 U.S. 519 [2012] limits coercive/unrelated cutoffs).
- **Statistic verdict — POLICY 1 COUNTER-POLE REPAIR (Owner Call #1):** The shipped stat cites two court rulings *blocking* sanctuary funding conditions (*San Francisco v. Trump* 2018 & Apr 24, 2025) — directly arguing *against* `cut-federal-funding`! **Proposed Policy 1 pole-aligned replacement:** `"Under the Spending Clause, the Supreme Court upheld Congress's power to attach germane, non-coercive conditions to federal grants in South Dakota v. Dole (1987), and the Second Circuit upheld DOJ's Byrne JAG grant conditions requiring compliance with 8 U.S.C. § 1373, release notification, and jail access in New York v. DOJ (2020) — though other circuits have blocked unilateral executive funding cuts without clear congressional authorization (US Supreme Court, 1987; 2d Cir., 2020)."`
- **Move assessed:** `"a ruling or record showing funding cuts punished unrelated services without changing cooperation — hospitals and schools losing money while the city's policy never budged."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0050:cut-federal-funding#1` | jurisdictions cannot take federal money while obstructing federal law | `keep` | — | 8 U.S.C. § 1373; *New York v. DOJ*, 951 F.3d 84 (2d Cir. 2020) (Byrne JAG grant conditions tied to federal immigration-enforcement cooperation) |
| `R:xpo0050:cut-federal-funding#2` | funding conditions are the lawful lever Washington has over defiance. | `framing` | proponents argue that congressionally authorized funding conditions are the primary lawful Spending Clause lever Washington holds when localities refuse to cooperate | *South Dakota v. Dole*, 483 U.S. 203 (1987) (Spending Clause); *New York v. DOJ*, 951 F.3d 84 (2d Cir. 2020) (distinguishing congressional vs executive authority) |
| `R:xpo0050:cut-federal-funding#3` | a city that wants the money must accept the conditions. | `keep` | — | *South Dakota v. Dole*, 483 U.S. 203 (1987) (voluntary grant acceptance entails compliance with unambiguous, germane conditions) |

---

### 44. `xpo0046` — Legal Immigration
*Subcategory: the door · Question: "How many legal immigrants the US should admit, and through which channels."*

#### Pole: `expand-admissions` — Expand admissions
- **Searches logged (verbatim):**
  1. `DHS Office of Homeland Security Statistics Yearbook Table 6 fiscal year 2024 1,364,090 lawful permanent residents`
  2. `CBO immigration economic growth labor force NBER Azoulay immigrant entrepreneurs US fertility rate demographic decline`
- **Sources consulted:** U.S. DHS Office of Homeland Security Statistics (OHSS), 2025, *2024 Yearbook of Immigration Statistics*, Table 6 (`1,364,090` persons obtained Lawful Permanent Resident [LPR] status in FY2024, up `16%` from `1,172,910` in FY2023); Congressional Budget Office (CBO), Jul 2024, *Effects of the Immigration Surge on the Federal Budget and the Economy* (`+$8.9 trillion` nominal GDP and `-$0.9 trillion` federal deficit reduction over 2024–2034); CBO, Jan 2026, *The Demographic Outlook: 2026 to 2056* (U.S. total fertility rate fell to `1.59` in 2025; deaths projected to exceed births by 2030, making net immigration 100% of U.S. population growth); Azoulay, P., Jones, B.F., Kim, J.D. & Miranda, J., Mar 2022, "Immigration and Entrepreneurship in the United States", *American Economic Review: Insights*, 4(1): 71–88 / NBER WP 27778 (immigrants `~80%` more likely per capita to found firms than native-born citizens); Bier, D. / Cato Institute, 2023 (expanding lawful channels diverts unauthorized flows).
- **Sources rejected / not relied on:** Unattributed GDP claims ignoring state/local fiscal timing differences noted in CBO's 2024 report.
- **Statistic verdict — VERIFIED EXACT:** DHS OHSS *2024 Yearbook of Immigration Statistics* (Table 6) confirms `1,364,090` new Lawful Permanent Residents in FY2024. Passes as printed.
- **Move assessed:** `"evidence that expanded admissions depressed wages for the lowest-paid citizens persistently — not a one-year dip but a lasting fall in native earnings at the bottom."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0046:expand-admissions#1` | immigrants grow the economy, fill labour gaps, found businesses and offset demographic decline | `keep` | — | CBO, Jul 2024 (`+$8.9T` GDP, `-$0.9T` deficit 2024–2034) & Jan 2026 (TFR `1.59`); Azoulay et al., 2022, *AER: Insights* 4(1): 71–88 (~80% higher firm founding) |
| `R:xpo0046:expand-admissions#2` | legal expansion also shrinks illegal immigration by giving it a lawful route. | `framing` | proponents contend that expanding legal admission channels also shrinks unauthorized crossings by giving migrants and employers a lawful route. | Bier, Cato Institute, 2023; DHS CHNV / H-2A empirical channel-substitution evidence |
| `R:xpo0046:expand-admissions#3` | a country with falling birth rates needs newcomers or it shrinks. | `keep` | — | CBO, Jan 2026, *Demographic Outlook: 2026 to 2056* (U.S. TFR `1.59` in 2025; deaths exceed births by 2030) |

#### Pole: `merit-selection` — Merit-based selection
- **Searches logged (verbatim):**
  1. `DHS Yearbook of Immigration Statistics Table 6 fiscal year 2023 196,760 1,172,910 employment-based lawful permanent residents 17 percent`
  2. `Canada Express Entry Australia points-based immigration system skilled share OECD merit-based immigration fiscal impact`
- **Sources consulted:** U.S. DHS OHSS, *Yearbook of Immigration Statistics*, Table 6 (FY2023: `196,760` employment-based LPRs out of `1,172,910` = `16.8%` [`~17%`]; **FY2024 Yearbook Table 6:** dropped to **`171,120` out of `1,364,090` = `12.5%`**); Australian Department of Home Affairs, 2026–27 Migration Program (`~71%` skill stream) & Australian Treasury, 2021, *Lifetime Fiscal Impact of the Australian Migration Program* (FIONA model: `+AUD 198,000` lifetime net fiscal contribution per skilled migrant vs `-AUD 85,000` native baseline); Immigration, Refugees and Citizenship Canada (IRCC), *2027–2029 Immigration Levels Plan* (`64.4%` economic class via Express Entry); OECD, 2021, *International Migration Outlook* (higher fiscal and employment integration of points-selected cohorts).
- **Sources rejected / not relied on:** Claims that Canada and Australia admit *zero* family or humanitarian migrants (both maintain substantial family and refugee streams alongside ~64%–71% economic/skilled shares).
- **Statistic verdict — VERIFIED EXACT FOR FY2023 (OPTIONAL FY2024 REFRESH, Owner Call #3):** DHS *2023 Yearbook* Table 6 confirms `196,760 / 1,172,910 = 16.8%` (`~17%`). In the newer *2024 Yearbook* Table 6 (already cited on `expand-admissions` above!), the employment-based share fell to **`12.5%`** (`171,120 / 1,364,090`), strengthening parity across the topic's two poles (Owner Call #3). Passes as printed.
- **Move assessed:** `"evidence that points systems mainly selected credentials without improving integration or earnings — degrees that never translated into jobs or belonging."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0046:merit-selection#1` | admission should serve the admitting country's needs — skills, language, self-sufficiency — as Canada and Australia do | `keep` | — | Australia Home Affairs 2026–27 (~71% skill stream); Canada IRCC 2027–2029 (`64.4%` economic); DHS Table 6 (U.S. `16.8%` FY2023 / `12.5%` FY2024) |
| `R:xpo0046:merit-selection#2` | selection by contribution is fairer to those already here. | `keep` | — | Australian Treasury, 2021, FIONA model (`+AUD 198,000` lifetime net fiscal value per skilled migrant); OECD, 2021 |
| `R:xpo0046:merit-selection#3` | a system that rewards what a country needs is one the public will keep supporting. | `keep` | — | OECD, 2021; Hainmueller & Hopkins, 2015, *AJPS* (broad cross-partisan public preference for skilled, self-sufficient applicants) |

---

### 45. `xpo0047` — Safe haven
*Subcategory: the door · Question: "How asylum claims should be handled."*

#### Pole: `fair-humane-process` — Fair, humane process
- **Searches logged (verbatim):**
  1. `TRAC Syracuse April 2024 1.3 million asylum applications pending immigration courts`
  2. `1951 Refugee Convention 1967 Protocol INA 208 right to seek asylum detention cost vs alternatives to detention ICE ATD`
- **Sources consulted:** Transactional Records Access Clearinghouse (TRAC), Syracuse University, May 10, 2024 (data through April 2024: `1,278,654` — nearly `1.3 million` — asylum applications pending in immigration courts; rose to `1,594,394` by end of FY2024); 1951 Convention Relating to the Status of Refugees & 1967 Protocol (Art. 31 non-penalization; Art. 33 *non-refoulement*); Immigration and Nationality Act § 208, 8 U.S.C. § 1158 (statutory right to apply for asylum regardless of manner of entry); U.S. GAO, Nov 2026 & ICE budget disclosures (physical detention costs `$85–$220/day` vs Alternatives to Detention [ATD-ISAP] at `<$4.20–$8/day` with `>85%` court-appearance rates, and Family Case Management Program at `~$38/day` with `>99%` appearance).
- **Sources rejected / not relied on:** Claims that ATD achieves zero absconding across all cohorts without distinguishing supervised vs unmonitored releases.
- **Statistic verdict — VERIFIED EXACT:** TRAC Syracuse (May 10, 2024, through end of April 2024) confirms `1,278,654` (`about 1.3 million`) asylum applications pending in immigration courts. Passes as printed.
- **Move assessed:** `"evidence that humane processing at scale acted as a magnet overwhelming genuine protection — arrivals multiplying as word spread that the process was kind and slow."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0047:fair-humane-process#1` | asylum is a legal and moral duty to people fleeing persecution | `keep` | — | 1951 Refugee Convention / 1967 Protocol (Arts. 31, 33); INA § 208, 8 U.S.C. § 1158 |
| `R:xpo0047:fair-humane-process#2` | most failures — destitution, delay, detention — are choices, not necessities. | `framing` | advocates argue that most asylum-system failures — prolonged delay, work-permit destitution, and mass detention — reflect policy and resourcing choices rather than inevitabilities. | TRAC, May 2024 (`1.28M` pending); GAO, Nov 2026 (detention vs ATD alternatives) |
| `R:xpo0047:fair-humane-process#3` | a humane process costs less than a cruel one once detention and destitution are counted. | `framing` | proponents contend that community-based processing and work authorization cost taxpayers far less than prolonged detention and forced destitution. | U.S. GAO, Nov 2026 & ICE disclosures (`$85–$220/day` detention vs `<$4.20–$8/day` ATD-ISAP / `~$38/day` FCMP) |

#### Pole: `orderly-screened-asylum` — Orderly, screened asylum
- **Searches logged (verbatim):**
  1. `TRAC Syracuse immigration courts completed record 914,812 cases fiscal year 2024`
  2. `asylum officer adjudication rule credible fear fast screening public consent European US asylum reform Migration Policy Institute`
- **Sources consulted:** TRAC Syracuse, Dec 16, 2024 (`914,812` immigration-court cases completed in FY2024 — a record, `+36%` over FY2023's `674,848`, though `1.8M` new filings still expanded the backlog to `3.7M`); Migration Policy Institute (MPI), *The End of Asylum?* (Jul 2024), *Managing International Protection Needs at Borders* (Jul 2024), *Migration Governance in Unsettled Times* (Apr 2025), and *Breaking the Cycle* (Nov 2025) (fast, fair merits adjudication and prompt return of denied claimants sustain public consent for protection); DHS/DOJ 2022 Asylum Officer Rule (non-adversarial USCIS merits adjudication to bypass multi-year EOIR queues); European Union Pact on Migration and Asylum (effective June 12, 2026 — rapid border screening + swift return framework).
- **Sources rejected / not relied on:** Unsourced claims that asylum officers can adjudicate complex persecution claims in 48 hours without counsel or language access.
- **Statistic verdict — VERIFIED EXACT:** TRAC Syracuse (Dec 16, 2024) confirms U.S. immigration courts completed a record `914,812` cases in FY2024. Passes as printed.
- **Move assessed:** `"evidence that screening speed was bought by refusing large numbers of genuine refugees — fast decisions that sent the persecuted back to their persecutors."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0047:orderly-screened-asylum#1` | protection works only if claims are screened quickly and the unfounded are returned | `keep` | — | MPI, Jul 2024 & Nov 2025 (*Breaking the Cycle*); EU Pact on Migration and Asylum (eff. June 2026); 2022 Asylum Officer Rule |
| `R:xpo0047:orderly-screened-asylum#2` | order is what keeps public consent for asylum alive. | `keep` | — | MPI, Jul 2024 (*The End of Asylum?*) & Apr 2025 (*Migration Governance in Unsettled Times*) |
| `R:xpo0047:orderly-screened-asylum#3` | a system that cannot say no will eventually be told no by the voters. | `keep` | — | MPI, 2024–2025 comparative U.S./European asylum-politics record (uncontrolled backlogs eroding democratic support for refugee protection) |

#### Pole: `strict-vetting-deterrence` — Strict vetting & deterrence
- **Searches logged (verbatim):**
  1. `CBP southwest border encounters fiscal year 2023 2,475,669 fiscal year 2025 443,671 82 percent drop`
  2. `asylum deterrence Remain in Mexico MPP safe third country credible fear abuse pull factor CIS Heritage`
- **Sources consulted:** U.S. CBP, Oct 2025, *Southwest Land Border Encounters* (`2,475,669` in FY2023 → `443,671` in FY2025 = `82.1%` drop; USBP apprehensions fell to `237,538`, lowest since FY1970; note denominator is enforcement encounters across tightening in both June 2024 and Jan 2025); Center for Immigration Studies (CIS) analysis of DOJ EOIR data FY2008–FY2019 (`~83%` of credible-fear interviewees passed initial screening while `<17%` ultimately won asylum, with `~32.5%` receiving *in absentia* removal orders); Heritage Foundation, 2023–2025 (pull-factor deterrence and safe-third-country standards); INA §§ 235(b)(2)(C) (Migrant Protection Protocols / Remain in Mexico) & 208(a)(2)(A) (safe third country).
- **Sources rejected / not relied on:** Assertions that *all* denied asylum claims are fraudulent rather than often failing strict statutory nexus criteria.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE DENOMINATOR):** CBP confirms southwest land border encounters fell from `2,475,669` in FY2023 to `443,671` in FY2025 — an `82.1%` (`82%`) drop across consecutive tightening measures (note encounters != unique individuals). Passes as printed.
- **Move assessed:** `"evidence that deterrence mainly punished the persecuted without reducing overall flows — the persecuted still coming, and still dying on the way, while the flows never fell."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0047:strict-vetting-deterrence#1` | an asylum system that rewards arrival becomes an immigration channel outside the law | `keep` | — | CIS / DOJ EOIR FY2008–FY2019 data (~83% pass initial credible fear, <17% granted asylum); Heritage Foundation, 2024 |
| `R:xpo0047:strict-vetting-deterrence#2` | deterrence protects the system's integrity and discourages lethal journeys. | `keep` | — | CBP FY2023→FY2025 (`-82%` encounters); INA §§ 235(b)(2)(C) & 208(a)(2)(A); Heritage Foundation deterrence rationale |
| `R:xpo0047:strict-vetting-deterrence#3` | every successful irregular crossing is an advertisement for the next. | `keep` | — | Pull-factor / network-migration deterrence argument (CIS; Heritage Foundation, 2024) |

---

### 46. `xpo0048` — Immigration legalization
*Subcategory: the door · Question: "Whether long-term unauthorized residents and Dreamers should get a path to citizenship."*

#### Pole: `path-to-citizenship` — Path to citizenship
- **Searches logged (verbatim):**
  1. `Institute on Taxation and Economic Policy ITEP 2024 undocumented immigrants 96.7 billion taxes 2022 136.9 billion 40.2 billion work authorization`
  2. `Joseph Carens social membership Michael Walzer Spheres of Justice earned citizenship Dreamers DACA legalization economic benefits`
- **Sources consulted:** Institute on Taxation and Economic Policy (ITEP), Jul 2024, *Tax Payments by Undocumented Immigrants* (`$96.7 billion` in federal, state, and local taxes paid in 2022 on `~10.9M` population; granting work authorization would raise collections to `$136.9 billion` — `+$40.2 billion/year`; gross tax revenue, excludes public outlays); Carens, J.H., 2013, *The Ethics of Immigration*, Oxford Univ. Press, Ch. 7–8 (social-membership theory: long-term residents acquire moral claims to full membership); Walzer, M., 1983, *Spheres of Justice*, Basic Books, Ch. 2 (metics principle: permanent disenfranchised resident classes violate democratic equality); Shachar, A., 2009 (*The Birthright Lottery*, earned *jus nexi* citizenship); FWD.us / IZA DREAM Act economic modeling.
- **Sources rejected / not relied on:** Op-eds treating ITEP's gross `$96.7B` tax-payment total as net fiscal surplus without accounting for public schooling and local service costs.
- **Statistic verdict — VERIFIED EXACT (DISCLOSE GROSS REVENUE BASIS):** ITEP (July 2024) confirms `$96.7B` in 2022 taxes rising to `$136.9B` (`+$40.2B/yr`) with work authorization (minor transparency note: gross tax collections, before subtracting public-service outlays). Passes as printed.
- **Move assessed:** `"evidence that legalisation triggered new unauthorised flows larger than the population it regularised — an amnesty that advertised itself and was answered."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0048:path-to-citizenship#1` | millions who work, pay taxes and raise citizens here cannot live permanently in shadow | `keep` | — | ITEP, Jul 2024 (`$96.7B` taxes); Carens, 2013, *The Ethics of Immigration*, Ch. 7 (social membership) |
| `R:xpo0048:path-to-citizenship#2` | earned citizenship closes the gap between law and reality. | `keep` | — | Shachar, 2009, *The Birthright Lottery* (*jus nexi*); Carens, 2013; ITEP, Jul 2024 (`+$40.2B` formalization gain) |
| `R:xpo0048:path-to-citizenship#3` | a permanent underclass is a wound in a democracy. | `keep` | — | Walzer, 1983, *Spheres of Justice*, Ch. 2 (Athenian metics critique of permanent non-citizen subjects inside a democracy) |

#### Pole: `legal-status-without-citizenship` — Legal status without citizenship
- **Searches logged (verbatim):**
  1. `legal status without citizenship Dignity Act Blue Card immigration compromise work permits without voting rights`
  2. `temporary protected status legal residence without pathway to citizenship labor exploitation wage gains Kossoudji Cobb-Clark IRCA`
- **Sources consulted:** ITEP, Jul 2024, *Tax Payments by Undocumented Immigrants* (`$96.7B` total taxes in 2022 = `$8,889` per person, including `$25.7B` Social Security and `$6.4B` Medicare taxes); *Dignity Act of 2025* (H.R. 4393, Reps. Salazar & Escobar, 55+ bipartisan cosponsors — 7-year renewable "Dignity Status" granting lawful residence and work authorization upon `$7,000` restitution and background checks, without citizenship, voting rights, or federal means-tested benefits); Kossoudji, S.A. & Cobb-Clark, D.A., Jul 2002, "Coming out of the Shadows: Learning about Legal Status and Wages from the Legalized Population", *Journal of Labor Economics*, 20(3): 598–628 (`14%–24%` unauthorized wage penalty; `~6%` wage gain from legal work authorization under IRCA); Orrenius, P.M. & Zavodny, M., 2015, *American Economic Review* (labor-market gains from TPS work authorization); Menjívar, C., 2006, *American Journal of Sociology* ("liminal legality" trade-off reflected in `move`).
- **Sources rejected / not relied on:** Commentary conflating non-voting lawful work status with full naturalization.
- **Statistic verdict — VERIFIED EXACT:** ITEP (July 2024) confirms `$96.7B` total, `$8,889` per person, `$25.7B` Social Security, and `$6.4B` Medicare taxes in 2022 (shares source with `path-to-citizenship` but isolates per-person and payroll-tax participation without requiring citizenship). Passes as printed.
- **Move assessed:** `"evidence that permanent second-class status created an enduring, resentful underclass — a caste that never integrated because it was never allowed to."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0048:legal-status-without-citizenship#1` | residence and work rights end exploitation and limbo without conferring the vote, which fairly distinguishes joining a society from joining its citizenry. | `keep` | — | *Dignity Act of 2025* (H.R. 4393); Kossoudji & Cobb-Clark, 2002, *J. Labor Econ.* 20(3): 598–628 (`14%–24%` unauthorized wage penalty); Orrenius & Zavodny, 2015 |
| `R:xpo0048:legal-status-without-citizenship#2` | it is the honest middle between amnesty and cruelty. | `keep` | — | Bipartisan Dignity Act (H.R. 4393) compromise rationale (work authorization + restitution without voting/amnesty or mass expulsion) |

#### Pole: `enforcement-only-no-amnesty` — Enforcement only, no amnesty
- **Searches logged (verbatim):**
  1. `1986 IRCA Immigration Reform and Control Act Simpson-Mazzoli amnesty repeat illegal immigration deterrence CIS Heritage`
  2. `queue jumping fairness legal immigrants backlog visa wait times Cato David Bier CRS`
- **Sources consulted:** U.S. ICE, Dec 2024, *FY2024 Annual Report* (`271,484` removals); Pew Research Center, Jul 2024 (`11.0M` unauthorized in 2022; revised Aug 2025 to `11.8M` in 2022 / `14M` in 2023); Immigration Reform and Control Act of 1986 (IRCA / Simpson-Mazzoli, P.L. 99-603 — legalized `~2.7–3.0M` unauthorized immigrants alongside unfulfilled employer-sanction enforcement, followed by unauthorized population tripling to `11M+`; analyzed by Meese/Heritage Foundation and North & Krikorian/CIS); Congressional Research Service, R42866 & R46291 (multi-year legal immigration backlogs); Bier, D. / Cato Institute, 2019–2026 (`1M+` employment-based backlog, multi-decade waits for Indian/Mexican/Filipino legal applicants).
- **Sources rejected / not relied on:** Claims that IRCA's legalization *alone* caused all post-1986 unauthorized migration without acknowledging economic pull factors and weak interior verification.
- **Statistic verdict — VERIFIED FOR 2024 VINTAGE (DUPLICATION & REFRESH NOTE, Owner Call #3):** Exact for ICE FY2024 (`271,484`) and Pew July 2024 (`~11M`; revised Aug 2025 to `11.8M`/`14M`). Note duplication with `xpo0045/mass-deportation`; optionally pairing with IRCA 1986 (`~2.7–3.0M` legalized before population grew to `11M+`) or legal visa backlogs (CRS R46291) would add pole specificity. Passes as printed.
- **Move assessed:** `"evidence that decades of enforcement-only policy left the unauthorised population unchanged while its costs compounded — the same number, the same shadow, year after year."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0048:enforcement-only-no-amnesty#1` | legalising past violation rewards queue-jumping over legal applicants and teaches that immigration law is negotiable | `keep` | — | IRCA 1986 (P.L. 99-603) retrospective critiques (Meese/Heritage; Krikorian/CIS); CRS R46291 & Bier, Cato (multi-decade legal visa backlogs) |
| `R:xpo0048:enforcement-only-no-amnesty#2` | enforcement first, and only, restores credibility. | `keep` | — | CIS & Heritage Foundation (IRCA lesson that legalization before durable enforcement erodes statutory credibility) |
| `R:xpo0048:enforcement-only-no-amnesty#3` | credibility is the only thing that keeps the next wave from coming. | `framing` | opponents of legalization argue that unwavering enforcement credibility is the only signal that deters future waves of unauthorized entry. | IRCA 1986 deterrence critique (CIS; Heritage Foundation); CBP FY2023→FY2025 encounter shift |

---

### 47. `xpo0049` — Birthright citizenship
*Subcategory: the door · Question: "Whether children born in the US to unauthorized immigrants are citizens."*

#### Pole: `keep-birthright-citizenship` — Keep birthright citizenship
- **Searches logged (verbatim):**
  1. `Pew Research Center March 2026 320,000 babies 2023 260,000 245,000 birthright citizenship executive order`
  2. `United States v Wong Kim Ark 1898 Fourteenth Amendment Citizenship Clause Dred Scott birthright citizenship integration`
- **Sources consulted:** Pew Research Center (Passel, J.S. & Fahmy, D.), Mar 31, 2026 (`~320,000` babies born in the U.S. in 2023 to unauthorized [`~300,000`] or temporary-status [`~20,000`] mothers = `~9%` of `3.6 million` U.S. births); *United States v. Wong Kim Ark*, 169 U.S. 649 (1898) (Fourteenth Amendment Citizenship Clause codifies common-law *jus soli*, repudiating *Dred Scott v. Sandford*, 60 U.S. 393 [1857]); *Trump v. Barbara*, 609 U.S. 719 (June 30, 2026) (5–4 constitutional majority by Roberts, C.J., invalidating Executive Order 14160 and reaffirming Fourteenth Amendment birthright citizenship for U.S.-born children of unauthorized and temporary-status parents); Ramsey, M.D., 2020, *Georgetown Law Journal* & Ho, J.C., 2006, *Green Bag* (mainstream originalist defense of *jus soli*); National Academies of Sciences, Engineering, and Medicine, 2015, *The Integration of Immigrants into American Society* (rapid second-generation civic and linguistic assimilation under birthright citizenship).
- **Sources rejected / not relied on:** Unverified estimates projecting immediate statelessness for 100% of excluded newborns without distinguishing parental *jus sanguinis* transmission.
- **Statistic verdict — VERIFIED EXACT:** Pew Research Center (Passel & Fahmy, March 31, 2026) confirms `~320,000` births in 2023 (`~9%` of `3.6M`) to unauthorized or temporary-status mothers. Passes as printed.
- **Move assessed:** `"evidence that birthright citizenship had become a major driver of unlawful immigration rather than a marginal one — arrivals timed to births at a scale that moved the numbers."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0049:keep-birthright-citizenship#1` | the Fourteenth Amendment's rule is clear, bright-line and equality-making — no hereditary caste of the US-born non-citizen | `keep` | — | U.S. Const. amend. XIV, § 1; *United States v. Wong Kim Ark*, 169 U.S. 649 (1898); *Trump v. Barbara*, 609 U.S. 719 (2026) |
| `R:xpo0049:keep-birthright-citizenship#2` | it has integrated generations of newcomers' children. | `keep` | — | National Academies of Sciences, 2015, *The Integration of Immigrants into American Society*, Ch. 4 & 8 |
| `R:xpo0049:keep-birthright-citizenship#3` | a nation of immigrants cannot have a hereditary underclass of its own born. | `keep` | — | *Dred Scott* repudiation history (1866–1868); *Plyler v. Doe*, 457 U.S. 202 (1982); *Trump v. Barbara*, 609 U.S. 719 (2026) |

#### Pole: `restrict-it-at-the-edges` — Restrict it at the edges
- **Searches logged (verbatim):**
  1. `birth tourism conditional jus soli UK 1981 Australia 1986 Ireland 2004 birthright citizenship reform temporary visa holders`
  2. `birth tourism estimates United States CIS Pew 33,000 births temporary visitors birthright citizenship constitutional amendment statute`
- **Sources consulted:** Pew Research Center (Passel & Fahmy), Mar 31, 2026 (`~260,000` of 2023 U.S. births would have been ineligible under EO 14160 — `~245,000` to unauthorized mothers + `~15,000` to temporary-status mothers where father is neither citizen nor LPR); *British Nationality Act 1981* (eff. Jan 1, 1983 — UK shifted to conditional *jus soli*: citizen or "settled" parent, with 10-year childhood registration safeguard); *Australian Citizenship Amendment Act 1986* (eff. Aug 20, 1986, after *Kioa v. West* [1985] — citizen or permanent-resident parent, with automatic citizenship at age 10); Ireland 27th Amendment (June 2004 referendum, `79.17%` yes) & *Irish Nationality and Citizenship Act 2004* (after *Zhu and Chen* [2004] — citizen, unrestricted resident, or 3 of 4 years reckonable lawful residence); Center for Immigration Studies (Camarota, Dec 2019 initial `33,000` tourist-visa births revised Mar 2020 to `20,000–26,000` after Niskanen Center critique; `~70,000` longer-term temporary-visa births in 2023); CDC vital statistics (`~9,500–9,600` births in 2024 listing foreign maternal residence — imperfect lower-bound proxy); *Trump v. Barbara*, 609 U.S. 719 (June 30, 2026) (5–4 constitutional majority bars executive restriction, while Kavanaugh, J., concurring in part/dissenting in part, argued Congress could legislate narrow exceptions).
- **Sources rejected / not relied on:** CIS's superseded Dec 2019 `33,000` figure without noting its Mar 2020 downward revision to `20,000–26,000`.
- **Statistic verdict — VERIFIED EXACT (POST-*BARBARA* LEGAL NOTE, Owner Call #3):** Pew Research Center (March 31, 2026) confirms `~260,000` U.S. births in 2023 would not have qualified under EO 14160's framework. Note for Owner Call #3: on June 30, 2026, the Supreme Court invalidated EO 14160 in *Trump v. Barbara*, 609 U.S. 719 (2026), meaning edge-case restriction now turns on constitutional amendment (or, per Kavanaugh's partial dissent, potential statutory contestation). Passes as printed.
- **Move assessed:** `"evidence that edge cases were trivial in number and restriction would entangle ordinary births in proof burdens — hospitals demanding papers before a birth certificate."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0049:restrict-it-at-the-edges#1` | citizenship by birth to parents with no lawful tie at all — birth tourism, very recent arrival — stretches the rule past its purpose | `keep` | — | UK *British Nationality Act 1981*; Australia *Citizenship Amendment Act 1986* (*Kioa v. West*); Ireland 27th Amendment (2004, *Zhu and Chen*); CDC / CIS birth-tourism data |
| `R:xpo0049:restrict-it-at-the-edges#2` | narrow restriction preserves the core. | `rewrite` | proponents argue that conditional birthright rules (as adopted by the UK, Australia, and Ireland) preserve the integrative core of territorial citizenship while closing short-term tourist and recent-entry loopholes. | UK (1981, 10-yr safeguard), Australia (1986, age-10 rule), Ireland (2004, 3-in-4-yr residence); folds mechanical split `#3` |
| `R:xpo0049:restrict-it-at-the-edges#3` | while closing the exploit. | `retire` | — *(dangling subordinate clause mechanically split off `#2`; folded into `#2` above; pole retains 2 sourced reasons, meeting floor)* | Mechanical sentence-split repair (folds into `R:xpo0049:restrict-it-at-the-edges#2`) |

#### Pole: `end-it` — End it
- **Searches logged (verbatim):**
  1. `subject to the jurisdiction thereof Fourteenth Amendment originalism Jacob Howard 1866 Elk v Wilkins Barnett Wurman John Eastman`
  2. `Peter Schuck Rogers Smith Citizenship Without Consent jus sanguinis OECD countries unrestricted birthright citizenship`
- **Sources consulted:** Pew Research Center (Passel & Fahmy), Mar 31, 2026 (`~245,000` babies born in 2023 to unauthorized mothers whose fathers were neither U.S. citizens nor LPRs); Schuck, P.H. & Smith, R.M., 1985, *Citizenship Without Consent: Illegal Aliens in the American Polity*, Yale Univ. Press (Lockean consensual membership vs feudal ascriptive *jus soli*); Pew Research Center & GLOBALCIT, 2026 (of 38 OECD nations, **0 in Europe, Asia, or Oceania** offer unrestricted *jus soli*; only **3 OECD countries** — U.S., Canada, Mexico — grant strictly unconditional automatic *jus soli*, plus Chile/Costa Rica with narrow exceptions/registration; ~33 countries globally, overwhelmingly in the Americas); 1866 Senate debates (*Cong. Globe*, 39th Cong., 1st Sess. 2890–2895, May 30, 1866 — Sens. Jacob Howard and Lyman Trumbull on "full and complete jurisdiction"); *Elk v. Wilkins*, 112 U.S. 94 (1884); Eastman, J.C., 2006 (*Heritage Legal Memorandum*, partial territorial vs complete political jurisdiction); Barnett, R.E. & Wurman, I., 2025–2026 (*NYT* Feb 2025; *Harvard JLPP* 2026, allegiance-for-protection and domicile); *Trump v. Barbara*, 609 U.S. 719 (2026) (Thomas, Alito, and Gorsuch, JJ., dissenting on domicile and foreign-allegiance grounds).
- **Sources rejected / not relied on:** Claims that *no* other country in the world grants unrestricted *jus soli* (contradicted by ~33 nations in the Americas/Caribbean, including Canada and Mexico).
- **Statistic verdict — VERIFIED EXACT:** Pew Research Center (March 31, 2026) confirms `~245,000` babies born in 2023 to unauthorized mothers whose fathers were neither U.S. citizens nor lawful permanent residents. Passes as printed.
- **Move assessed:** `"evidence that ending it created stateless children or a permanent hereditary non-citizen class — children born here, belonging nowhere, for generations."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0049:end-it#1` | nearly every other country ties citizenship to parentage or lawful residence | `framing` | opponents note that most countries — including 35 of 38 OECD nations and every country in Europe, Asia, and Oceania — tie citizenship at birth to parentage or lawful residence rather than unconditional soil birth | Pew Research Center & GLOBALCIT, 2026 (only ~33 countries globally and 3 OECD members — U.S., Canada, Mexico — grant strictly unconditional automatic *jus soli*) |
| `R:xpo0049:end-it#2` | automatic citizenship for any birth on soil is an anomaly that subsidises unlawful entry. | `framing` | critics argue that automatic citizenship for any birth on national soil departs from consent-based membership and creates an incentive for unlawful entry. | Schuck & Smith, 1985, *Citizenship Without Consent*, Ch. 1–4; Pew/GLOBALCIT, 2026 |
| `R:xpo0049:end-it#3` | the Fourteenth Amendment was written for freed slaves, not for birth tourism. | `framing` | restrictionist originalists argue that the Fourteenth Amendment's Citizenship Clause was written to secure freedmen's equality under complete political jurisdiction — not to guarantee automatic citizenship to children of unlawful entrants or temporary visitors. | Sen. Jacob Howard & Sen. Lyman Trumbull, May 30, 1866 (*Cong. Globe* 2890–2895); *Elk v. Wilkins*, 112 U.S. 94 (1884); Barnett & Wurman, 2025–2026; *Trump v. Barbara*, 609 U.S. 719 (2026) (Thomas & Alito, JJ., dissenting) |

---

## Audit Verification Summary (Slice 3)

- **Topics audited:** 16 (`T32–T47`: `xpo0036`, `xpo0037`, `xpo0038`, `xpo0039`, `xpo0040`, `xpo0097`, `xpo0041`, `xpo0042`, `xpo0043`, `xpo0044`, `xpo0045`, `xpo0050`, `xpo0046`, `xpo0047`, `xpo0048`, `xpo0049`) — completes **100% of Category 3 (*Climate, Energy & Environment*)** and **100% of Category 4 (*Immigration & Borders*)**.
- **Poles audited:** 46 (0 thin poles; every pole retains 2–5 standalone sourced reasons).
- **Existing reasons audited:** 146 (`keep` 116, `framing` 22, `rewrite` 4, `move` 0, `retire` 4, `new` 0).
- **Searches logged verbatim:** 92 (`46 × 2` distinct search angles).
- **Pole-level source entries:** 209.
- **Skin JSON modified:** No (`app/data/skins/poliscapades.json` untouched).
- **Next slice:** Slice 4 begins cleanly with Category 5 *Democracy & Government* (T48 `xpo0004` onward).

Signed: **Gemineigh (Gemini)**, 2026-12-14.
