Author: Gemineigh (Gemini)
Date: 2026-12-16
Status: Proposed — Research Grounding Record (NO skin JSON edits applied)
Targets: `app/data/skins/poliscapades.json` — Polis Research Grounding Slice 7B-1 (Foreign Policy & Defense: Grand Strategy & The Military, T98–T104; 7 topics, 26 poles, 83 existing reasons)

# Polis Research Grounding — Slice 7B-1 (`Foreign Policy & Defense — Grand Strategy & The Military`)

## Executive Summary

Slice 7B-1 grounds the first half of **Foreign Policy & Defense** — all **7 topics, 26 poles, and 83 existing reasons** across the **Grand Strategy** (`T98`–`T100`: `xpo0002`, `xpo0010`, `xpo0012`) and **The Military** (`T101`–`T104`: `xpo0085`, `xpo0086`, `xpo0087`, `xpo0092`) subcategories of `app/data/skins/poliscapades.json` (source blob `d39d3d67357274d24e1866f2fa5770489866c9ff`, untouched). Splitting the 14-topic *Foreign Policy & Defense* category into **Slice 7B-1 (*Grand Strategy & The Military*, 7 topics / 26 poles / 83 reasons)** and **Slice 7B-2 (Final: *The World*, 7 topics / 21 poles / 75 reasons)** kept all web-research batches clean and auditable with zero search stalls. Fifty-two distinct verbatim web searches (exact 2 per pole) were executed and logged in the Verbatim Search Log below.

### Disposition Summary (83 Existing Reasons)

| Disposition | Count | Notes |
|---|---:|---|
| `keep` | **75** | Grounded in verifiable empirical, fiscal, or historical record, or faithful normative articulation in holders' voice |
| `framing` | **7** | Contested empirical, causal, or historical generalizations stated as flat fact — convert to holder-voice framing (Policy 3) |
| `rewrite` | **1** | Policy 2 factual/staleness repair on `R:xpo0085:bigger-stronger-military#4` (hardcoded "2024 budget" and unqualified "largest ever" conflating nominal vs. real/GDP-share defense spending) |
| `move` | **0** | No cross-pole misplacements |
| `retire` | **0** | No orphaned fragments or redundant reasons requiring retirement |
| `new` | **0** | Zero thin poles (all 26 poles retain 2–5 standalone sourced reasons; candidate additions logged in companion `slice7b1-longtail.md`, not imported) |
| **Total** | **83** | **0 thin poles · 52 verbatim searches · 0 skin JSON edits** |

### Pole Statistic Audit Summary (26 Poles, Mutually Exclusive)

- **1 verified exact stat kept as-is** (with Dec. 2026 Sentinel update note): `xpo0092/modernize-the-deterrent` (CBO April 2025 biennial projection: `$946B` over 2025–2034 / `~$95B/yr` / `$309B` modernization — the current official CBO baseline until April 2027, noted alongside the Air Force's Dec. 16, 2026 Sentinel Nunn-McCurdy re-baselining to `$155B–$185B` in 2020 dollars).
- **11 Policy 2 vintage & precision refreshes** (all 11 verified exact for their original release year; refreshed to 2025–2026 authoritative releases):
  - **SIPRI Apr. 2026 military expenditure updates (5 poles):** `xpo0010/realpolitik-hegemony` (US `$954B` in 2025, `-7.5%` real terms, `33%` of global `$2,887B` and `60%` of NATO's `$1,581B`), `xpo0010/liberal-internationalism` (32 NATO members `$1,581B` / `55%` global; European NATO `$559B`; `23 of 32` at 2% GDP), `xpo0085/bigger-stronger-military` (`$954B` / `3.1%` GDP in 2025 alongside `~$1.01T` FY2026 enacted defense resources incl. reconciliation), `xpo0085/hold-the-line` (world `$2,887B` in 2025, 11th consecutive increase, `+2.9%` overall / `+9.2%` ex-US, plus Nov. 2026 9th consecutive Pentagon audit failure), `xpo0085/cut-the-defense-budget` (US `$954B` = `2.8×` China's `$336B` and more than the next **6** countries combined [`$905.2B`], down from the next 9 in 2024).
  - **SIPRI Yearbook 2026 / FAS Jan. 2026 nuclear warhead updates (3 poles):** `xpo0012/strategic-deterrence-institutional-defense` (`2,100–2,200` warheads on high operational alert; New START expired Feb. 2026), `xpo0092/minimum-deterrent` (US `5,042` total / `3,700` stockpile; US + Russia `~86%` of global total / `83%` of stockpiles, down from nearly `90%` in 2024), `xpo0092/disarm` (9 states `12,187` total / `9,745` stockpile / `4,012` deployed).
  - **Overseas US bases vintage + CRS precision updates (2 poles):** `xpo0010/anti-imperialist-solidarity` (OBRACC/Vine Apr. 2025 `750–800` sites in `~80` countries/territories, noting CRS R48123 July 2024's narrower count of at least `128` major persistent bases across `51+` countries), `xpo0010/strategic-neo-isolationism` (OBRACC/Vine Apr. 2025 `~$66B/yr`, noting CRS R48123's narrower `$30B–$50B/yr`).
  - **CDC fertility update (1 pole):** `xpo0012/demographic-vitality-family-support` (CDC Data Brief No. 571, Oct. 2026: final 2025 US TFR fell to `1.58`, down from `1.60` in 2024 and `1.62` in 2023).
- **14 `"No reliable statistic found."` poles upgraded → direct verified stats (0 remain):**
  - `xpo0002` (all 3 poles: World Bank PIP Sept. 2026 & WTO 2025; UNCTAD ISDS Navigator 2026; Pew Research Center 2024–2026).
  - `xpo0010/civilizational-realignment` (IMF WEO Oct. 2026 / BRICS PPP GDP & population share) and `xpo0010/cosmopolitan-borderless-globalism` (WHO May 2026 COVID-19 excess deaths & WMO 2025–2026 warming anomaly).
  - `xpo0012` (5 of 7 poles: NERC 2025 LTRA / EIA Form 861 / Texas 2021; WRI Aqueduct 4.0 / FAO 2025–2026 / IFPRI; SIA/BCG / UNCTAD 2026 / FDA-USP API; PIK/SRC *Planetary Health Check 2026*; GSS 2024 / Pew 2025 / Bollyky *Lancet* 2022).
  - `xpo0086` (all 3 poles: Pew June 2025 AVF size + ABC/WashPost/Ipsos Apr. 2026; SSS FY2025–FY2026 `$31.3M` budget & FY2026 NDAA § 535 automatic registration; ABC/WashPost/Ipsos `85%` draft opposition + DoD FY2025–FY2026 100%+ recruiting attainment).
  - `xpo0087/veterans` (CRS R48968 FY2026 `$445.5B` VA budget, VA 2026 Suicide Report `6,488` deaths / `17.7/day`, HUD 2025 PIT `32,495`, VA PACT Act `3.91M` claims completed).

### Geometry & Structural Flags

- **`GEOM-SLICE7B1-01` — Monopole topic `T103 · xpo0087` (*Veterans*):** Currently contains only **1 pole** (`veterans`), leaving no spectrum of policy debate on a question (*"What veterans are owed after service."*) that is actively contested in U.S. governance across three real stances: (1) direct public VA care & expanded debt-of-honor entitlement (VHA protection, PACT Act), (2) veteran choice & private community care (MISSION Act / Dole Act — `$44.8B` community care and `68.1M` private appointments in FY2026), and (3) targeted service-connected care & fiscal discipline (focusing guaranteed benefits on combat/service-connected injuries as total VA outlays reach `5.6%` of federal spending). Escalated below as Owner Call #2 for the unified post-grounding geometry pass (no JSON or geometry edits made in this slice).

---

## Subcategory: `Grand Strategy` (T98–T100)

### T98 · `xpo0002` — Rodrik's Trilemma
**Question:** *Can a society have hyperglobalization, national sovereignty, and democratic politics all at once?*

#### Pole 1: `hyperglobalization` — *Hyperglobalization*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** World Bank Poverty and Inequality Platform (Sept. 2026) and WTO (*World Trade Statistics 2025*): *global extreme poverty (at $3.00/day, 2021 PPP) fell from about 2.30 billion people (~43% of world population) in 1990 to 824 million (10.1%) in 2024 as global trade rose from 38.1% of world GDP in 1990 to 56.8% in 2024, with total world trade reaching $34.89 trillion in 2025 (World Bank PIP, 2026; WTO, 2025).*
- **Reasons (3 → 3):**
  1. `R:xpo0002:hyperglobalization#1` — *"deep global integration has lifted hundreds of millions from poverty and binds nations in mutual dependence"* → **`keep`**. Empirically grounded in World Bank PIP (roughly 1.5 billion fewer people in extreme poverty between 1990 and 2024 alongside China/Asia export-led growth) and WTO global value-chain data.
  2. `R:xpo0002:hyperglobalization#2` — *"where it conflicts with national policy, integration's gains are worth the constraint."* → **`keep`**. Faithful normative articulation of choosing the "Golden Straitjacket" corner of Dani Rodrik's globalization trilemma (*The Globalization Paradox*, 2011).
  3. `R:xpo0002:hyperglobalization#3` — *"a world that trades together has fewer reasons to fight."* → **`framing`**. Contested causal generalization stated as flat fact: while "capitalist peace" scholarship (Erik Gartzke, 2007) finds commercial ties correlate with reduced militarized disputes, realists and trade-conflict scholars (Katherine Barbieri, 2002; Dale Copeland, *Economic Interdependence and War*, 2015) and post-2022 Russia–Europe energy shocks show asymmetric trade can fail to prevent—or even trigger—conflict. Convert to holder-voice framing: *"proponents argue that deep commercial interdependence raises the cost of war and gives trading nations fewer reasons to fight."*

#### Pole 2: `national-sovereignty` — *National Sovereignty*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** UNCTAD Investment Dispute Settlement Navigator (2026): *more than 2,500 international investment agreements remain in force — 85% signed in 2010 or earlier — and known treaty-based investor–state dispute settlement (ISDS) claims reached 1,463 by the end of 2025 (about 60% seeking $100 million or more), prompting 43% of new 2020–2024 investment treaties to omit ISDS to preserve domestic regulatory space (UNCTAD, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0002:national-sovereignty#1` — *"a people who cannot set their own economic rules are governed from outside whatever their elections say"* → **`keep`**. Directly reflects Dani Rodrik's (*The Globalization Paradox*, 2011) analysis of "behind-the-border" trade rules narrowing domestic policy space.
  2. `R:xpo0002:national-sovereignty#2` — *"sovereignty is the container democracy needs."* → **`keep`**. Directly articulates Rodrik's core claim that democratic accountability currently operates within the institutional container of the nation-state.
  3. `R:xpo0002:national-sovereignty#3` — *"treaties signed by one government bind the next without its consent."* → **`keep`**. Grounded in UNCTAD IIA data showing 85% of active investment treaties predate 2011, frequently containing 10–20 year sunset/survival clauses binding successor governments.

#### Pole 3: `democratic-politics` — *Democratic Politics*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** Pew Research Center (2024–2026): *across 24 nations, 74% said elected officials do not care what people like them think (Pew Research Center, Feb. 2024); across 16 high-income democracies in Spring 2026, a median of 54% (and 69% in the US) were dissatisfied with how democracy is working (Pew, June 2026), and 59% of US adults said the US has lost more than it gained from increased trade (Pew, July 2024).*
- **Reasons (3 → 3):**
  1. `R:xpo0002:democratic-politics#1` — *"when global rules and democratic choices conflict, democracy must win, because legitimacy cannot be outsourced"* → **`keep`**. Faithful statement of Rodrik's "Bretton Woods Compromise" — prioritizing democratic legitimacy over deep hyperglobalization.
  2. `R:xpo0002:democratic-politics#2` — *"markets and treaties are instruments, not masters."* → **`keep`**. Faithful normative articulation of democratic primacy over market-integration rules.
  3. `R:xpo0002:democratic-politics#3` — *"a rule the voters cannot change is not a rule but a fate."* → **`keep`**. Faithful normative critique of technocratic lock-in and the "Golden Straitjacket."

---

### T99 · `xpo0010` — Grand Strategy
**Question:** *How should a nation act in the world?*

#### Pole 1: `realpolitik-hegemony` — *Realpolitik / Hegemony*
- **Existing stat:** `US military spending was $997 billion in 2024 — 37% of all military spending on earth and 66% of all NATO spending (SIPRI, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024).** Confirmed exact against SIPRI's April 2025 report (2024 data). Refresh to SIPRI's April 2026 report (2025 data): *US military spending was $954 billion in 2025 (down 7.5% in real terms from $997 billion in 2024 due to no new Ukraine military-aid supplementals) — still 33% of all global military spending ($2,887 billion) and 60% of NATO's $1,581 billion total (SIPRI, April 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0010:realpolitik-hegemony#1` — *"international politics is a contest of power without a referee, and a preponderant America deters challengers and keeps sea lanes and order"* → **`keep`**. Accurately synthesizes structural realism (John Mearsheimer, *The Tragedy of Great Power Politics*) and deep-engagement primacy scholarship (Stephen Brooks & William Wohlforth, *America Abroad*, 2016).
  2. `R:xpo0010:realpolitik-hegemony#2` — *"sentiment does not stop armies."* → **`keep`**. Faithful realist maxim on hard-power deterrence.
  3. `R:xpo0010:realpolitik-hegemony#3` — *"the post-1945 order was built by American power and will be kept by it or by no one."* → **`framing`**. Predictive claim stated as settled certainty on a central IR dispute: while hegemonic-stability theorists (Kindleberger, Gilpin, Brooks & Wohlforth) argue order depends on primacy, institutionalists (Robert Keohane, *After Hegemony*, 1984; G. John Ikenberry) argue multilateral institutions can persist via coalitional burden-sharing, and offshore balancers (Mearsheimer) argue regional powers can balance locally. Convert to holder-voice framing: *"proponents contend that the post-1945 order was built by American power and would unravel if no preponderant guarantor maintains it."*

#### Pole 2: `liberal-internationalism` — *Liberal Internationalism*
- **Existing stat:** `total military spending by NATO members was $1,506 billion in 2024 — 55% of global military expenditure (SIPRI, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024).** Confirmed exact against SIPRI April 2025. Refresh to SIPRI April 2026: *total military spending by NATO's 32 members rose to $1,581 billion in 2025 — still 55% of global military expenditure — with European NATO spending rising to $559 billion and 23 of 32 allies meeting the 2%-of-GDP mark under SIPRI's measure (SIPRI, April 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0010:liberal-internationalism#1` — *"rules, alliances and institutions multiply US power and make it legitimate"* → **`keep`**. Directly reflects G. John Ikenberry's *Liberal Leviathan* (2011) thesis on institutional power-binding and legitimacy.
  2. `R:xpo0010:liberal-internationalism#2` — *"democracies allied together have kept a long peace among themselves."* → **`keep`**. Grounded in democratic peace and security-community scholarship (Karl Deutsch, Michael Doyle, Bruce Russett) and the post-1945 Western European/transatlantic peace record.
  3. `R:xpo0010:liberal-internationalism#3` — *"an order that others join willingly costs less than one maintained by force alone."* → **`keep`**. Faithful liberal-internationalist thesis on consent-based order vs. coercive empire (Ikenberry, 2011).

#### Pole 3: `civilizational-realignment` — *Civilizational Realignment*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** IMF *World Economic Outlook* (Oct. 2026) and BRICS 2026 data: *expanded BRICS (10–11 full members) accounts for roughly 40%–41% of global GDP at purchasing-power parity and nearly half (~46%–49.5%) of world population — compared with the G7's ~28%–29% of PPP GDP and ~10% of population — while BRICS+ accounted for nearly 55% of global economic growth in 2025 (IMF WEO, 2026).*
- **Reasons (2 → 2):**
  1. `R:xpo0010:civilizational-realignment#1` — *"the coming contests are between civilisational blocs with incompatible values, and strategy should consolidate one's own bloc — its culture, demography and industry — rather than chase universal rules."* → **`keep`**. Faithful statement of civilizational-state realism (Samuel Huntington, *The Clash of Civilizations*, 1996; Christopher Coker, *The Rise of the Civilizational State*, 2019; Bruno Maçães, 2020).
  2. `R:xpo0010:civilizational-realignment#2` — *"universalism is a luxury of the unchallenged."* → **`keep`**. Faithful pole-voice critique of liberal universalism in a multipolar/civilizational world.

#### Pole 4: `anti-imperialist-solidarity` — *Anti-Imperialist Solidarity*
- **Existing stat:** `the United States maintains around 750 military base sites in 80 foreign countries and territories — more than three times as many overseas bases as all other countries combined (Quincy Institute, 2021).`
- **Stat verdict:** **Policy 2 vintage + precision refresh (verified exact for Quincy Institute / Vine 2021).** Verified exact against David Vine / Quincy Institute Brief No. 14 (2021). Refresh to OBRACC / Vine (April 2025) while transparently noting the narrower Congressional Research Service definition: *the United States maintains an estimated 750–800 overseas military base sites across roughly 80 foreign countries and territories — far more than all other nations combined (David Vine / Overseas Base Realignment and Closure Coalition, April 2025; using a narrower definition of major persistent installations, the Congressional Research Service counted at least 128 bases across 51+ countries in July 2024, R48123).*
- **Reasons (3 → 3):**
  1. `R:xpo0010:anti-imperialist-solidarity#1` — *"US power has repeatedly overthrown governments, armed dictators and extracted wealth"* → **`keep`**. Historically documented in Lindsey O'Rourke's *Covert Regime Change* (2018: 64 covert and 6 overt U.S. Cold War regime-change attempts, e.g., Iran 1953, Guatemala 1954, Chile 1973) and Stephen Kinzer's *Overthrow* (2006).
  2. `R:xpo0010:anti-imperialist-solidarity#2` — *"solidarity with the peoples resisting empire is both justice and the only honest foreign policy."* → **`keep`**. Faithful normative articulation of anti-imperialist internationalism.
  3. `R:xpo0010:anti-imperialist-solidarity#3` — *"the empire's victims count the cost even when Americans do not."* → **`keep`**. Faithful normative critique echoing Brown University's Costs of War Project documentation of civilian war casualties and displacement.

#### Pole 5: `strategic-neo-isolationism` — *Strategic Neo-Isolationism*
- **Existing stat:** `overseas US military bases cost taxpayers an estimated $55 billion a year to build, operate and maintain (Quincy Institute, 2021).`
- **Stat verdict:** **Policy 2 vintage + precision refresh (verified exact for Quincy Institute 2021).** Verified exact against Vine / Quincy Institute (2021). Refresh to OBRACC / Vine (April 2025) with CRS precision range: *overseas US military bases cost taxpayers an estimated $66 billion a year to build, operate, and maintain in 2025 dollars (OBRACC / David Vine, April 2025, up from $55 billion in 2021; the Congressional Research Service cited a narrower $30–$50 billion annual range in R48123, July 2024).*
- **Reasons (4 → 4):**
  1. `R:xpo0010:strategic-neo-isolationism#1` — *"America is a continental, resource-rich power separated by oceans"* → **`keep`**. Core geographic premise of Barry Posen's *Restraint: A New Foundation for U.S. Grand Strategy* (2014).
  2. `R:xpo0010:strategic-neo-isolationism#2` — *"most foreign entanglements have cost blood and treasure for other nations' quarrels"* → **`keep`**. Faithful restraint/non-interventionist assessment (echoing Washington's Farewell Address and Costs of War post-9/11 analyses).
  3. `R:xpo0010:strategic-neo-isolationism#3` — *"restraint is strength husbanded."* → **`keep`**. Faithful summary of strategic-restraint doctrine (Posen, 2014).
  4. `R:xpo0010:strategic-neo-isolationism#4` — *"the republic survived its first century without a standing global posture."* → **`keep`**. Historically accurate on the absence of permanent standing overseas/Eurasian military garrisons during the republic's first century (1789–1889), noting for context that the U.S. did wage continental, Indigenous, War of 1812, Mexican–American, and limited naval-patrol conflicts in that period.

#### Pole 6: `cosmopolitan-borderless-globalism` — *Cosmopolitan Borderless Globalism*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** WHO (*World Health Statistics 2026*, May 2026) and WMO (*State of the Global Climate*, 2025–2026): *COVID-19 caused an estimated 22.1 million global excess deaths across 2020–2023 (WHO, May 2026), while global mean temperature reached 1.55 °C above pre-industrial levels in 2024 and 1.43 °C in 2025 (~1.47 °C in Jan.–Sept. 2026; WMO, 2026) — transboundary crises that no single state can solve behind national borders.*
- **Reasons (3 → 3):**
  1. `R:xpo0010:cosmopolitan-borderless-globalism#1` — *"humanity's problems — climate, pandemics, poverty — are planetary, and loyalty to humanity outranks loyalty to one state"* → **`keep`**. Faithful statement of moral cosmopolitanism (Martha Nussbaum, Kwame Anthony Appiah, Peter Singer).
  2. `R:xpo0010:cosmopolitan-borderless-globalism#2` — *"borders are administrative conveniences, not moral boundaries."* → **`keep`**. Faithful normative claim of open-borders / cosmopolitan ethics (Joseph Carens, Peter Singer).
  3. `R:xpo0010:cosmopolitan-borderless-globalism#3` — *"no passport ever stopped a virus or a warming ocean."* → **`keep`**. Grounded directly in the transboundary epidemiology (WHO) and ocean-warming/climate (WMO) record.

---

### T100 · `xpo0012` — Civilizational Resilience
**Question:** *What makes a civilization resilient?*

#### Pole 1: `energy-density-grid-security` — *Energy Density & Grid Security*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** NERC (*2025 Long-Term Reliability Assessment*, Jan. 2026) & EIA Form 861: *13 of 23 North American grid assessment areas face 10-year resource-adequacy risks (NERC, Jan. 2026), US average customer outage duration hit a 10-year high of 11.0 hours in 2024 (~4.5 hours in 2025; EIA), and the February 2021 Texas freeze brought ERCOT within 4 minutes and 37 seconds of total grid collapse (246 deaths, ~$130 billion in damages).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:energy-density-grid-security#1` — *"civilisations run on energy, and dense, reliable power plus a hardened grid underwrite everything else in a crisis"* → **`keep`**. Grounded in Vaclav Smil's *Energy and Civilization: A History* (2017) and DOE/NERC critical-infrastructure interdependence analyses.
  2. `R:xpo0012:energy-density-grid-security#2` — *"blackouts cascade into every system."* → **`keep`**. Empirically documented in the Feb. 2021 Texas gas–electric–water–hospital cascade and DHS/CISA Sector Risk Management assessments.
  3. `R:xpo0012:energy-density-grid-security#3` — *"a grid that fails in a freeze or a cyberattack takes hospitals, water, and food with it."* → **`keep`**. Directly evidenced by Winter Storm Uri (Feb. 2021, where 14+ million Texans faced water disruptions alongside hospital backup-power failures) and documented grid cyber-intrusion threats (Ukraine 2015/2016; CISA Volt Typhoon advisories).

#### Pole 2: `food-water-sovereignty` — *Food & Water Sovereignty*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** World Resources Institute (Aqueduct 4.0) & FAO (*Food Outlook*, 2025–2026): *25% of global crops — including 33% of world rice, wheat, and corn — are grown in highly water-stressed or unreliable regions and 25% of the world's population faces extremely high annual water stress (WRI), while global food import bills reached a record $2.22 trillion in 2025 (FAO) after 2022 export bans disrupted ~17% of globally traded food calories (IFPRI).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:food-water-sovereignty#1` — *"a society that cannot feed itself or secure its water is hostage in any blockade, drought or war"* → **`keep`**. Empirically grounded in the 2022 Black Sea grain blockade and Middle East/North Africa wheat-import shock.
  2. `R:xpo0012:food-water-sovereignty#2` — *"staple self-sufficiency is the oldest resilience."* → **`keep`**. Faithful articulation of food-sovereignty and agricultural-security doctrine.
  3. `R:xpo0012:food-water-sovereignty#3` — *"trade can be cut in a week, but a harvest takes a season."* → **`keep`**. Accurately captures the asymmetric time constants of maritime/export restrictions (e.g., 2022–2023 Indian rice/wheat export bans) vs. agricultural planting cycles.

#### Pole 3: `demographic-vitality-family-support` — *Demographic Vitality & Family Support*
- **Existing stat:** `the US total fertility rate fell to 1.62 births per woman in 2023, down from about the replacement level of 2.1 in 1990 (CDC, National Vital Statistics Reports, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2023).** Confirmed exact against CDC *NVSR* Vol. 74 No. 1 (March 2025). Refresh to CDC Data Brief No. 571 (Oct. 2026): *the US total fertility rate fell to a record low of 1.58 births per woman in 2025 (down from 1.60 in 2024 and 1.62 in 2023) — remaining below the 2.1 replacement level every year since 2008 (CDC National Center for Health Statistics, October 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:demographic-vitality-family-support#1` — *"below-replacement fertility hollows out workforces, armies, tax bases and cultures within two generations"* → **`framing`**. While sustained 1.58 TFR mechanically shrinks native-born cohorts by ~43% over two generations (straining dependency ratios, Social Security/Medicare trust funds, and military recruitment as seen in South Korea and Japan), presenting "hollows out... cultures" as a flat deterministic outcome omits contested debates over productivity growth, automation, and immigration offsets (which `#3` explicitly acknowledges). Convert to holder-voice framing: *"proponents warn that sustained below-replacement fertility shrinks workforces, military cohorts, and tax bases within two generations."*
  2. `R:xpo0012:demographic-vitality-family-support#2` — *"supporting families is long-horizon national survival."* → **`keep`**. Faithful normative articulation of pronatalist / family-policy resilience.
  3. `R:xpo0012:demographic-vitality-family-support#3` — *"a nation that does not replace itself must import its future or shrink."* → **`keep`**. Demographic accounting identity (net population change = births − deaths + net migration).

#### Pole 4: `technological-innovation-industrial-capacity` — *Technological Innovation & Industrial Capacity*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** SIA/BCG (2024), UNCTAD (*Review of Maritime Transport 2026*), & FDA/USP (2025): *the US share of global semiconductor manufacturing fell from 37% in 1990 to 10% (SIA/BCG, 2024), US shipyards delivered 0.03% of global commercial shipbuilding gross tonnage in 2025 versus 91% for China, South Korea, and Japan combined (UNCTAD, 2026), and 70%–78% of FDA-registered active pharmaceutical ingredient (API) facilities sit outside the United States (FDA/USP, 2025).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:technological-innovation-industrial-capacity#1` — *"the capacity to invent and manufacture at scale decides wars, pandemics and economic shocks alike"* → **`keep`**. Grounded in WWII industrial mobilization, COVID-19 vaccine/PPE supply bottlenecks, and modern defense munitions-surge assessments (2024 CNDS).
  2. `R:xpo0012:technological-innovation-industrial-capacity#2` — *"a service economy without industry is brittle."* → **`keep`**. Faithful industrial-policy critique of deindustrialization and offshored physical production.
  3. `R:xpo0012:technological-innovation-industrial-capacity#3` — *"the country that cannot make its own chips, ships, or medicines cannot defend itself."* → **`keep`**. Directly mirrors the three empirical chokepoints verified above (10% chip fab, 0.03% commercial shipbuilding, 70%–78% foreign API sites).

#### Pole 5: `ecological-stability-planetary-boundaries` — *Ecological Stability & Planetary Boundaries*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** Potsdam Institute for Climate Impact Research / Stockholm Resilience Centre (*Planetary Health Check 2026*, Sept. 2026): *7 of 9 planetary boundaries are now breached at their highest recorded levels of transgression (adding ocean acidification in 2025), and bleaching-level heat stress affected 84.4% of global coral reef area between January 2023 and September 2025 (PIK / Stockholm Resilience Centre, Sept. 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:ecological-stability-planetary-boundaries#1` — *"soil, climate, oceans and biodiversity are the substrate every other system sits on"* → **`keep`**. Foundational ecological-economics and Earth-system science premise (Johan Rockström et al., *Planetary Boundaries*).
  2. `R:xpo0012:ecological-stability-planetary-boundaries#2` — *"crossing planetary boundaries produces civilisational shocks no army can repel."* → **`keep`**. Grounded in PIK/SRC planetary-boundary risk framework and DoD/NIC climate-security assessments.
  3. `R:xpo0012:ecological-stability-planetary-boundaries#3` — *"you cannot bomb a drought or sanction a dead reef."* → **`keep`**. Faithful vivid articulation of non-military ecological security risks (directly echoing the 84.4% coral-reef heat-stress event).

#### Pole 6: `social-trust-civic-cohesion` — *Social Trust & Civic Cohesion*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** General Social Survey (2024), Pew Research Center (Sept. 2025), & Bollyky et al. (*The Lancet*, 2022): *only about 25% of US adults say most people can be trusted (GSS, 2024, down from 46% in 1972) and 17% trust the federal government most of the time (Pew, Sept. 2025); across 177 countries, raising interpersonal trust to the 75th percentile (Denmark) was associated with 40% fewer COVID-19 infections (Bollyky et al., The Lancet, 2022).*
- **Reasons (3 → 3):**
  1. `R:xpo0012:social-trust-civic-cohesion#1` — *"in genuine crises — war, pandemic, disaster — what holds is whether citizens trust each other and their institutions enough to cooperate"* → **`keep`**. Empirically grounded in Bollyky et al. (*The Lancet*, 2022) pandemic trust findings and Aldrich & Sawada (2015) Tohoku tsunami social-capital mortality findings.
  2. `R:xpo0012:social-trust-civic-cohesion#2` — *"cohesion is the multiplier on every other asset."* → **`keep`**. Faithful synthesis of Robert Putnam (*Bowling Alone*) and Francis Fukuyama (*Trust*) social-capital scholarship.
  3. `R:xpo0012:social-trust-civic-cohesion#3` — *"a divided people cannot be mobilised by any plan."* → **`keep`**. Faithful civic-cohesion thesis on crisis mobilization limits under acute polarization.

#### Pole 7: `strategic-deterrence-institutional-defense` — *Strategic Deterrence & Institutional Defense*
- **Existing stat:** `about 2,100 deployed nuclear warheads are kept on high operational alert, nearly all of them Russian or American (SIPRI Yearbook 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024–2025).** Confirmed exact against *SIPRI Yearbook 2024* and *2025*. Refresh to *SIPRI Yearbook 2026* (June 2026): *about 2,100–2,200 deployed nuclear warheads are kept on high operational alert on ballistic missiles — over half of all 4,012 globally deployed warheads — nearly all Russian or American, with small numbers also held by France, the UK, and increasingly China and India, while New START expired in February 2026 (SIPRI Yearbook 2026).*
- **Reasons (2 → 2):**
  1. `R:xpo0012:strategic-deterrence-institutional-defense#1` — *"resilience requires enemies to calculate that attack fails — credible deterrence and institutions able to withstand subversion, disinformation and lawfare."* → **`keep`**. Directly grounded in Thomas Schelling (*The Strategy of Conflict*, 1960; *Arms and Influence*, 1966), NATO/Hybrid CoE *Deterring Hybrid Threats* (2022), and Richard Maass (*"Legal Deterrence by Denial"*, *Texas National Security Review*, 2025).
  2. `R:xpo0012:strategic-deterrence-institutional-defense#2` — *"deterrence that is not believed is decoration."* → **`keep`**. Concise restatement of Schelling's credibility principle.

---

## Subcategory: `The Military` (T101–T104)

### T101 · `xpo0085` — Defense Spending
**Question:** *How much to spend on the military, and what it is for.*

#### Pole 1: `bigger-stronger-military` — *Bigger, stronger military*
- **Existing stat:** `US military expenditure was $997 billion in 2024, the world's largest — 37% of all military spending on earth and 3.4% of US GDP (Stockholm International Peace Research Institute, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024).** Confirmed exact against SIPRI April 2025. Refresh to SIPRI April 2026 + FY2026 budget context: *US military expenditure was $954 billion in 2025 — 33% of world spending and 3.1% of US GDP, down from $997 billion (3.4% of GDP) in 2024 due to no new Ukraine supplementals — while China rose 7.4% to $336 billion and Russia rose 5.9% to $190 billion (SIPRI, April 2026); enacted FY2026 US national defense resources including reconciliation funding reached roughly $1.01 trillion (DoD Comptroller / CRS, 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0085:bigger-stronger-military#1` — *"deterrence fails when rivals perceive weakness"* → **`keep`**. Core deterrence-through-strength premise affirmed in the July 2024 bipartisan Commission on the National Defense Strategy (CNDS) report.
  2. `R:xpo0085:bigger-stronger-military#2` — *"the US faces peer and near-peer challengers simultaneously for the first time in a generation"* → **`keep`**. Directly reflects the unanimous 2024 CNDS finding (and 2026 NDS acknowledgment) on aligned China–Russia–Iran–North Korea multi-theater demands.
  3. `R:xpo0085:bigger-stronger-military#3` — *"strength is cheaper than the wars weakness invites."* → **`keep`**. Faithful deterrence-investment maxim (Heritage Foundation / FDD / peace-through-strength tradition).
  4. `R:xpo0085:bigger-stronger-military#4` — *"the 2024 budget is already the largest ever, and rivals are still closing the gap."* → **`rewrite`**. Two Policy 2 issues: (a) hardcoded `"the 2024 budget"` is dated by two fiscal cycles (FY2026 total defense resources crossed `~$1.01T` nominally while SIPRI calendar-2025 dipped to `$954B`), and (b) `"already the largest ever"` is true only in *nominal* dollars — in inflation-adjusted constant dollars, post-9/11 FY2010–2011 peak spending was higher, and as a share of GDP (`3.1%–3.4%`) defense spending sits near post-WWII lows. Proposed Policy 2 rewrite: *"even with US defense budgets near $1 trillion in nominal terms, rivals like China and Russia are still closing the gap in key theaters."*

#### Pole 2: `hold-the-line` — *Hold the line*
- **Existing stat:** `world military expenditure rose to $2,718 billion in 2024 — up 9.4% in real terms, the steepest rise since the end of the Cold War and the tenth consecutive annual increase (SIPRI, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024).** Confirmed exact against SIPRI April 2025 (2024 real growth subsequently revised to `+9.7%` in April 2026). Refresh to SIPRI April 2026 + audit context: *world military expenditure reached a record $2,887 billion in 2025 — the eleventh consecutive annual increase, rising 2.9% overall and 9.2% outside the United States (SIPRI, April 2026) — while the Pentagon failed its ninth consecutive agency-wide financial audit in November 2026 (DoD OIG, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0085:hold-the-line#1` — *"current spending already dwarfs any rival's"* → **`keep`**. Grounded at market exchange rates (US `$954B` is `2.8×` China's `$336B` and `5.0×` Russia's `$190B` per SIPRI 2026; note that defense-industrial analysts argue purchasing-power parity narrows the effective gap).
  2. `R:xpo0085:hold-the-line#2` — *"the task is reforming procurement and strategy within a stable budget, not feeding an unaudited growth claim."* → **`keep`**. Directly grounded in the Pentagon's 9th consecutive financial audit failure (Nov. 2026) and GAO's annual weapon-system assessments (GAO-25-107569: `+$49.3B` one-year cost growth across 30 MDAPs; GAO-26-108457: >12-year average delivery time; GAO-27-107782 Dec. 2026 warning on slow acquisition reform).
  3. `R:xpo0085:hold-the-line#3` — *"a budget that grows every year regardless of threat is a budget nobody is managing."* → **`keep`**. Faithful fiscal-oversight and strategic-management critique.

#### Pole 3: `cut-the-defense-budget` — *Cut the defense budget*
- **Existing stat:** `US military spending of $997 billion in 2024 was more than triple China's $314 billion, the world's second-largest total (SIPRI, 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2024).** Confirmed exact against SIPRI April 2025 (`3.2×`). Refresh to SIPRI April 2026: *US military spending of $954 billion in 2025 was 2.8 times China's estimated $336 billion (the world's second-largest total) and exceeded the next six countries combined ($905.2 billion), down from the next nine combined in 2024 (SIPRI, April 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0085:cut-the-defense-budget#1` — *"the US outspends the next several militaries combined while domestic needs go unmet"* → **`keep`**. Empirically true under SIPRI 2026 (US `$954B` exceeds #2–#7 combined at `$905.2B`; #2–#10 in 2024), paired with the CBO Dec. 2026 *Options* / National Priorities Project domestic opportunity-cost critique (defense represents ~50%+ of federal discretionary outlays).
  2. `R:xpo0085:cut-the-defense-budget#2` — *"a vast military invites its use"* → **`framing`**. Contested IR causal claim stated as flat fact: while restraint scholars (Barry Posen, Cato Institute, Defense Priorities) argue excess military capacity creates moral hazard and lowers the threshold for discretionary wars, deterrence theorists argue strong forces prevent war by deterring aggression. Convert to holder-voice framing: *"critics argue that maintaining a vast global military lowers the political threshold for intervention and invites its use."*
  3. `R:xpo0085:cut-the-defense-budget#3` — *"cutting forces strategy to prioritise."* → **`keep`**. Core thesis of strategic-prioritization / restraint budget literature (Cato, Defense Priorities, CBO defense-reduction trade-off analyses).
  4. `R:xpo0085:cut-the-defense-budget#4` — *"a nation that spends more on arms than its rivals combined can afford to spend less and still be safe."* → **`keep`**. Factually US `$954B` exceeds China (`$336B`) + Russia (`$190B`) + Iran + North Korea combined at market exchange rates (noting PPP caveat in evidence record), and "can afford to spend less and still be safe" is the pole's core normative/strategic judgment.

---

### T102 · `xpo0086` — Compelled service
**Question:** *Whether the government can compel military service.*

#### Pole 1: `keep-the-draft` — *Keep the draft*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** Pew Research Center (June 2025) & ABC News / Washington Post / Ipsos (April 2026): *active-duty US military personnel totaled 1.32 million as of March 2025 — less than 1% of US adults, down from 3.5 million during the 1968 Vietnam-era draft (Pew Research Center, June 2025) — while 85% of US adults opposed returning to a military draft in April 2026 (ABC News / Washington Post / Ipsos, April 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0086:keep-the-draft#1` — *"a citizen army distributes war's burden across classes"* → **`framing`**. Historically contested as a flat claim: historians (Amy Rutenberg, *Rough Draft*) and John Rawls (1966) documented that the Vietnam-era draft shifted burdens onto working-class and Black men via Class II-S college deferments, whereas advocates like Rep. Charles Rangel argued specifically for a *universal, no-deferment* draft to distribute sacrifice across classes. Convert to holder-voice framing: *"proponents argue that a universal draft without class deferments distributes war's burden more evenly across society."*
  2. `R:xpo0086:keep-the-draft#2` — *"restrains leaders who must conscript voters' children"* → **`framing`**. Empirically contested: Douglas Kriner & Francis Shen (*Journal of Conflict Resolution*, 2016) found the prospect of a draft lowers public war support experimentally and Andrew Bacevich argues the AVF insulated elites, **but** an active draft did not prevent U.S. entry into Korea (1950) or Vietnam escalation (1964–1968). Convert to holder-voice framing: *"supporters contend that conscription restrains leaders politically when voters' own children face call-up."*
  3. `R:xpo0086:keep-the-draft#3` — *"supplies mass in a true emergency."* → **`keep`**. Straightforward wartime manpower-mobilization rationale (echoed by CNAS 2024 mobilization study).
  4. `R:xpo0086:keep-the-draft#4` — *"a war fought only by volunteers is a war the comfortable never feel."* → **`keep`**. Faithful normative articulation of the civil–military divide critique (Bacevich; Rangel; U.S. Army War College civil–military literature).

#### Pole 2: `dormant-draft` — *Dormant draft*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** Selective Service System (FY2025–FY2026 appropriations & Annual Reports) & FY2026 NDAA (P.L. 119-60, § 535): *the Selective Service System operated on $31.3 million in both FY2025 and FY2026 (~0.003% of federal defense spending), maintaining 14.9 million active male registrants (78.7% compliance in CY2025); the FY2026 NDAA enacted automatic registration for men ages 18–25 effective December 2026, while keeping any actual draft dormant without separate congressional and presidential authorization (SSS, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0086:dormant-draft#1` — *"keeping registration and a standby mechanism is cheap insurance for existential war, while an all-volunteer force serves peacetime needs"* → **`keep`**. Directly mirrors the bipartisan 2020 National Commission on Military, National, and Public Service (*Inspired to Serve*) characterization of SSS as a "low-cost insurance policy."
  2. `R:xpo0086:dormant-draft#2` — *"abolishing the machinery in calm weather is the risk."* → **`keep`**. Grounded in the 2020 NCMNPS and 2024 CNAS findings on mobilization lead times in a major great-power war.
  3. `R:xpo0086:dormant-draft#3` — *"the Selective Service costs little and buys the option of mass mobilisation."* → **`keep`**. Verified quantitatively (`$31.3M` enacted appropriation in FY2025 and FY2026).

#### Pole 3: `abolish-it` — *Abolish it*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** ABC News / Washington Post / Ipsos (April 2026) & Department of Defense recruiting reports (FY2025–FY2026): *85% of US adults say the country should not return to a military draft — up from 73% in 1985 (ABC News / Washington Post / Ipsos, April 2026) — and every active-duty US military branch met or exceeded 100% of its enlisted recruiting goal in both FY2025 and FY2026 following targeted pay raises (including 14.5% for junior enlisted in FY2025) and bonuses (DoD, 2025–2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0086:abolish-it#1` — *"conscription is involuntary servitude"* → **`keep`**. Foundational moral argument of Milton Friedman (*"Why Not a Volunteer Army?"*, 1967) and the 1970 Gates Commission report.
  2. `R:xpo0086:abolish-it#2` — *"a free country should defend itself with volunteers it pays properly or not at all"* → **`keep`**. Core Friedman / Gates Commission "implicit tax" thesis, empirically reinforced by the FY2025–FY2026 pay-driven recruiting recovery.
  3. `R:xpo0086:abolish-it#3` — *"the draft's history is one of class-biased evasion."* → **`keep`**. Historically verified in Vietnam-era deferment records (Rutenberg; Gates Commission; 1980 ABC/Harris poll finding 69% viewed the Vietnam draft as "very unfair").
  4. `R:xpo0086:abolish-it#4` — *"a draft is how a state that cannot persuade its citizens resorts to compelling them."* → **`keep`**. Faithful libertarian/voluntarist critique of state coercion in war-making.

---

### T103 · `xpo0087` — Veterans *(Monopole — Geometry Flag `GEOM-SLICE7B1-01`)*
**Question:** *What veterans are owed after service.*

#### Pole 1: `veterans` — *Veterans*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** CRS R48968, VA 2026 National Veteran Suicide Prevention Annual Report (Sept. 2026), HUD 2025 AHAR, & VA PACT Act Dashboard (FY2026 Q4): *enacted VA funding reached $445.5 billion in FY2026 serving roughly 17.3–17.6 million living veterans (~9.2 million enrolled in VA health care) with 3.91 million PACT Act toxic-exposure claims completed through September 2026, while 6,488 veterans died by suicide in 2024 (17.7 per day — a 57%–58% higher age- and sex-adjusted risk than non-veterans) and 32,495 experienced homelessness in January 2025 (down 56% since 2009).*
- **Geometry note (`GEOM-SLICE7B1-01`):** This topic currently has only **1 pole** (`veterans`), making it a monopole rather than a policy spectrum. Real U.S. veterans-policy debate splits clearly across (a) defending direct public VA care & expanded debt-of-honor entitlement (VHA protection, PACT Act — vs. concerns over privatization flagged by the 2024 VA Red Team report and Public Citizen), (b) expanding veteran choice & private community care (MISSION Act / Dole Act — `$44.8B` community care and `68.1M` private appointments in FY2026), and (c) focusing lifetime guarantees strictly on combat/service-connected injuries to preserve fiscal sustainability (`$416.2B` FY2026 outlays = `5.6%` of federal spending, growing `10.4%/yr`). Flagged for Owner Call #2 below; no JSON edits made here.
- **Reasons (3 → 3):**
  1. `R:xpo0087:veterans#1` — *"those who served — especially the wounded, in body or mind — hold a first claim on the society they defended"* → **`keep`**. Faithful statement of the civic compact (Lincoln's Second Inaugural promise) supported by VA suicide-risk and toxic-exposure data.
  2. `R:xpo0087:veterans#2` — *"care, benefits, housing and honour for veterans are a debt, not a programme to be trimmed."* → **`keep`**. Faithful normative framing of veterans' care as a deferred cost of war (echoed by VSOs and Brown Costs of War analyses).
  3. `R:xpo0087:veterans#3` — *"a country that breaks its promises to veterans will not find volunteers next time."* → **`keep`**. Grounded in All-Volunteer Force recruiting research showing family/veteran trust and benefits strongly influence youth enlistment propensity (Pentagon youth surveys; Call of Duty Endowment / Ipsos 2025).

---

### T104 · `xpo0092` — Nuclear Weapons
**Question:** *Whether the US should keep, modernize, or eliminate nuclear weapons.*

#### Pole 1: `modernize-the-deterrent` — *Modernize the deterrent*
- **Existing stat:** `plans for US nuclear forces would cost $946 billion over 2025–2034 — about $95 billion a year on average — including $309 billion to modernize delivery systems and warheads (Congressional Budget Office, April 2025).`
- **Stat verdict:** **Keep (verified exact, with Dec. 2026 Sentinel note).** Verified 100% exact against CBO's April 24, 2025 biennial report (*Projected Costs of U.S. Nuclear Forces, 2025 to 2034*: `$946B` total, `~$95B/yr`, `$309B` delivery/warhead modernization, `$651B` DoD + `$295B` DOE) — the latest official CBO biennial baseline until April 2027. Note for freshness: on December 16, 2026, the Air Force completed its Sentinel ICBM Nunn-McCurdy restructure and re-baselined Sentinel acquisition at `$155B–$185B` in 2020 dollars (up to `+138%` over its 2020 `$77.7B` baseline), which will raise CBO's next biennial projection.
- **Reasons (3 → 3):**
  1. `R:xpo0092:modernize-the-deterrent#1` — *"the arsenal's delivery systems date to the Cold War, and deterrence depends on adversaries believing weapons will work"* → **`keep`**. Factually accurate on system vintage (1970s Minuteman III, 1980s Ohio-class, 1960s B-52H) and classical deterrence credibility.
  2. `R:xpo0092:modernize-the-deterrent#2` — *"a decaying deterrent invites miscalculation."* → **`keep`**. Faithful deterrence-credibility thesis (Wohlstetter; 2024 CNDS two-peer nuclear deterrence assessment).
  3. `R:xpo0092:modernize-the-deterrent#3` — *"the Sentinel ICBM, the Columbia submarines, and the B-21 are replacements for systems already past their designed life."* → **`keep`**. Factually verified: Minuteman III (10-year original design life, now forced to operate through 2050 per GAO Feb. 2026), Ohio-class (extended from 30 to 42 years, with up to 5 hulls receiving another 3-year SLEP per May 2026 APB), and legacy B-1B/B-2/B-52 bomber fleets.

#### Pole 2: `minimum-deterrent` — *Minimum deterrent*
- **Existing stat:** `the US holds an estimated 5,044 nuclear warheads in total inventory, of which about 3,700 are in the military stockpile — while the US and Russia together hold almost 90% of all nuclear weapons (SIPRI Yearbook 2024 / Federation of American Scientists).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for Jan. 2024).** Verified exact against *SIPRI Yearbook 2024* / FAS (`5,044` total, `3,708` stockpile, `87.6%` US+Russia share described as "almost 90%"). Refresh to *SIPRI Yearbook 2026* / FAS (Jan. 2026): *the US holds an estimated 5,042 nuclear warheads in total inventory, of which 3,700 are in the military stockpile (1,770 deployed) — while the US and Russia together hold roughly 86% of the world's total nuclear warheads (83% of military stockpiles), down from nearly 90% in 2024 as China expanded to 620 warheads (SIPRI Yearbook 2026 / Federation of American Scientists, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0092:minimum-deterrent#1` — *"a small, survivable force able to retaliate is enough to deter, at a fraction of the cost and risk of a war-fighting arsenal"* → **`keep`**. Directly grounded in Bernard Brodie (*The Absolute Weapon*, 1946), Robert Jervis (*The Illogic of American Nuclear Strategy*, 1984), Kristensen/Norris/Oelrich (FAS, 2009), and Jaganath Sankaran (2025).
  2. `R:xpo0092:minimum-deterrent#2` — *"more warheads buy no more security."* → **`framing`**. Contested nuclear-strategy claim stated as flat fact: while minimum-deterrence / Nuclear Revolution theorists (Jervis, Fetter & Glaser) hold this view, counterforce and extended-deterrence theorists (Albert Wohlstetter, 1959; Matthew Kroenig, 2018; Keir Lieber & Daryl Press, 2020; Brad Roberts ed., 2025) argue arsenal size, counterforce capability, and two-peer hedging affect deterrence credibility and crisis outcomes. Convert to holder-voice framing: *"advocates argue that beyond a survivable retaliatory force, additional warheads buy no more security."*
  3. `R:xpo0092:minimum-deterrent#3` — *"deterrence needs a second strike, not a first-strike machine."* → **`keep`**. Faithful articulation of the anti-counterforce / pro-dyad critique of silo-based "use-or-lose" ICBMs (Fetter & Glaser, 2005; Jeff Richardson, 2009; Ryan Snyder, 2018).

#### Pole 3: `disarm` — *Disarm*
- **Existing stat:** `the world's nine nuclear-armed states hold an estimated 12,121 nuclear warheads, about 9,585 of them in military stockpiles and 3,904 deployed with missiles and aircraft (SIPRI Yearbook 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for Jan. 2024).** Confirmed exact against *SIPRI Yearbook 2024*. Refresh to *SIPRI Yearbook 2026* (June 2026): *the world's nine nuclear-armed states hold an estimated 12,187 nuclear warheads, with active military stockpiles rising to 9,745 and 4,012 deployed with operational missiles and aircraft — as post-Cold War reductions stall and New START expired in February 2026 (SIPRI Yearbook 2026).*
- **Reasons (5 → 5):**
  1. `R:xpo0092:disarm#1` — *"nuclear weapons threaten civilisation's existence"* → **`keep`**. Core humanitarian-disarmament premise codified in the 2017 Treaty on the Prohibition of Nuclear Weapons (TPNW; 75 States Parties and 101 states signed/joined as of Dec. 2026).
  2. `R:xpo0092:disarm#2` — *"their use would be mass murder"* → **`keep`**. Faithful moral/international-humanitarian-law critique (ICAN; ICRC).
  3. `R:xpo0092:disarm#3` — *"every year of possession is a year of accident and miscalculation risk"* → **`keep`**. Grounded in Eric Schlosser's *Command and Control* (2013: ≥700 significant U.S. nuclear-weapon incidents involving 1,250 weapons in 1950–1968 alone) and the Dec. 2026 TPNW First Review Conference warnings on AI-command risks.
  4. `R:xpo0092:disarm#4` — *"someone must move first toward abolition."* → **`keep`**. Faithful stepwise/unilateral disarmament ethic (noting none of the 9 nuclear-armed states or umbrella allies have joined the TPNW).
  5. `R:xpo0092:disarm#5` — *"the weapons have already nearly been used by error more than once."* → **`keep`**. Historically verified: Vasili Arkhipov refusing nuclear-torpedo launch aboard Soviet submarine *B-59* (Oct. 27, 1962), Stanislav Petrov overriding the *Oko* satellite false alarm (Sept. 26, 1983), plus U.S. near-detonations such as the 1961 Goldsboro B-52 crash (5 of 6 arming switches failed) and 1980 Damascus Titan II silo explosion.

---

## Owner Calls (Slice 7B-1)

1. **Approve Slice 7B-1 Policy 2 & Policy 3 text/stat repairs for the unified post-grounding integration pass:**
   - **7 Policy 3 holder-voice framings:** `R:xpo0002:hyperglobalization#3`, `R:xpo0010:realpolitik-hegemony#3`, `R:xpo0012:demographic-vitality-family-support#1`, `R:xpo0085:cut-the-defense-budget#2`, `R:xpo0086:keep-the-draft#1`, `R:xpo0086:keep-the-draft#2`, `R:xpo0092:minimum-deterrent#2`.
   - **1 Policy 2 factual/staleness rewrite:** `R:xpo0085:bigger-stronger-military#4` (remove hardcoded `"2024 budget"` and clarify nominal vs. real/GDP-share scale).
   - **11 Policy 2 vintage/precision stat refreshes** (SIPRI Apr. 2026, SIPRI Yearbook 2026 / FAS, OBRACC Apr. 2025 + CRS R48123, CDC Data Brief No. 571 Oct. 2026) and **14 `"No reliable statistic found."` pole-stat upgrades** (zero ungrounded stats remain in Slice 7B-1).
   - *Recommendation:* Approve all repairs as staged for the unified integration pass.
2. **Geometry call on monopole `T103 · xpo0087` (*Veterans*) (`GEOM-SLICE7B1-01`):**
   - *Veterans* currently has only **1 pole** (`veterans`), making it a monopole rather than a policy spectrum.
   - **Option A (Recommended):** Expand *Veterans* into a 3-pole spectrum during the unified post-grounding geometry pass under the approved migration protocol (archive old rating, new ends start unrated, plain-words migration plan + undo first): (1) *Direct public VA care & expanded entitlement* (retaining/updating current pole), (2) *Veteran choice & private community care* (MISSION Act / Dole Act), and (3) *Targeted service-connected care & fiscal discipline*.
   - **Option B:** Keep *Veterans* as a single-pole consensus item (applying only the verified VA stat upgrade).

---

## Verbatim Search Log (52 Distinct Queries — Exact 2 per Pole)

| # | Pole | Verbatim `search_web` Query |
|---:|---|---|
| 1 | `xpo0002/hyperglobalization` | `World Bank extreme poverty reduction global trade share GDP 1990 2024 2025 WTO` |
| 2 | `xpo0002/hyperglobalization` | `Dani Rodrik The Globalization Paradox trilemma hyperglobalization capitalist peace trade` |
| 3 | `xpo0002/national-sovereignty` | `UNCTAD investor-state dispute settlement ISDS cases treaties WTO trade rules national sovereignty` |
| 4 | `xpo0002/national-sovereignty` | `Dani Rodrik national sovereignty container democracy globalization trade agreements policy space` |
| 5 | `xpo0002/democratic-politics` | `Pew Research Ipsos global public opinion globalization trade domestic jobs democratic control 2024 2025 2026` |
| 6 | `xpo0002/democratic-politics` | `Dani Rodrik Bretton Woods Compromise democratic legitimacy Golden Straitjacket voters trade` |
| 7 | `xpo0010/realpolitik-hegemony` | `SIPRI 2025 2026 US military spending 997 billion 37% global 66% NATO` |
| 8 | `xpo0010/realpolitik-hegemony` | `John Mearsheimer Stephen Brooks William Wohlforth American hegemony sea lanes post-1945 order realism` |
| 9 | `xpo0010/liberal-internationalism` | `SIPRI 2025 2026 NATO total military spending 1506 billion 55% global` |
| 10 | `xpo0010/liberal-internationalism` | `John Ikenberry Liberal Leviathan rules-based international order democratic peace theory alliances` |
| 11 | `xpo0010/civilizational-realignment` | `BRICS expanded membership share world population GDP IMF World Bank 2025 2026` |
| 12 | `xpo0010/civilizational-realignment` | `Samuel Huntington Clash of Civilizations civilizational state Bruno Macaes Christopher Coker` |
| 13 | `xpo0010/anti-imperialist-solidarity` | `David Vine Quincy Institute 2021 750 US military bases 80 countries overseas bases 2025 2026` |
| 14 | `xpo0010/anti-imperialist-solidarity` | `Lindsey O'Rourke Covert Regime Change Stephen Kinzer US foreign interventions Cold War anti-imperialism` |
| 15 | `xpo0010/strategic-neo-isolationism` | `Quincy Institute David Vine overseas US military bases 55 billion a year cost 2021 2025` |
| 16 | `xpo0010/strategic-neo-isolationism` | `Barry Posen Restraint George Washington Farewell Address strategic restraint continental security` |
| 17 | `xpo0010/cosmopolitan-borderless-globalism` | `WHO COVID-19 excess deaths WMO global warming temperature Paris Agreement global public goods 2024 2025 2026` |
| 18 | `xpo0010/cosmopolitan-borderless-globalism` | `Martha Nussbaum Kwame Anthony Appiah Peter Singer cosmopolitanism global citizenship borders` |
| 19 | `xpo0012/energy-density-grid-security` | `DOE NERC US power grid outages extreme weather cyberattacks 2024 2025 2026 reliability assessment` |
| 20 | `xpo0012/energy-density-grid-security` | `Vaclav Smil Energy and Civilization energy density grid resilience cascading blackouts Texas 2021` |
| 21 | `xpo0012/food-water-sovereignty` | `FAO SOFI 2025 2026 World Resources Institute global food import dependence water stress` |
| 22 | `xpo0012/food-water-sovereignty` | `food sovereignty staple self-sufficiency export bans 2022 Ukraine grain shock trade resilience` |
| 23 | `xpo0012/demographic-vitality-family-support` | `CDC National Vital Statistics Reports US total fertility rate 1.62 2023 2024 2025 replacement level 2.1` |
| 24 | `xpo0012/demographic-vitality-family-support` | `below replacement fertility workforce aging tax base military recruitment pronatalist family policy` |
| 25 | `xpo0012/technological-innovation-industrial-capacity` | `SIA BCG US share global semiconductor manufacturing UNCTAD shipbuilding FDA API drug imports 2024 2025 2026` |
| 26 | `xpo0012/technological-innovation-industrial-capacity` | `industrial capacity manufacturing defense mobilization CHIPS Act supply chain resilience service economy` |
| 27 | `xpo0012/ecological-stability-planetary-boundaries` | `Stockholm Resilience Centre Planetary Health Check 2024 2025 2026 planetary boundaries breached` |
| 28 | `xpo0012/ecological-stability-planetary-boundaries` | `Johan Rockstrom planetary boundaries coral reefs drought ecological stability national security` |
| 29 | `xpo0012/social-trust-civic-cohesion` | `Pew Research Center GSS social trust Americans trust each other trust in federal government 2024 2025 2026` |
| 30 | `xpo0012/social-trust-civic-cohesion` | `Robert Putnam Francis Fukuyama social trust civic cohesion crisis response pandemic disaster mortality Lancet` |
| 31 | `xpo0012/strategic-deterrence-institutional-defense` | `SIPRI Yearbook 2024 2025 2026 2100 nuclear warheads high operational alert Russia US` |
| 32 | `xpo0012/strategic-deterrence-institutional-defense` | `Thomas Schelling credible deterrence hybrid warfare disinformation lawfare institutional resilience` |
| 33 | `xpo0085/bigger-stronger-military` | `SIPRI 2025 2026 US military expenditure 3.4% GDP defense budget FY2025 FY2026 NDAA peer competitors China Russia` |
| 34 | `xpo0085/bigger-stronger-military` | `Commission on the National Defense Strategy 2024 2026 simultaneous peer challengers deterrence weakness` |
| 35 | `xpo0085/hold-the-line` | `SIPRI 2025 2026 world military expenditure 2718 billion 2887 billion 9.4% tenth eleventh consecutive annual increase` |
| 36 | `xpo0085/hold-the-line` | `Pentagon audit failed seventh eighth consecutive year GAO defense procurement reform cost overruns 2024 2025 2026` |
| 37 | `xpo0085/cut-the-defense-budget` | `SIPRI 2025 2026 US military spending vs China 314 billion 336 billion next nine countries combined` |
| 38 | `xpo0085/cut-the-defense-budget` | `CBO Pentagon budget cuts options opportunity cost domestic spending defense prioritization` |
| 39 | `xpo0086/keep-the-draft` | `Pew Research YouGov US public opinion military draft conscription all-volunteer force 2024 2025 2026` |
| 40 | `xpo0086/keep-the-draft` | `citizen soldier military draft class equity political restraint war Congress Vietnam draft` |
| 41 | `xpo0086/dormant-draft` | `Selective Service System annual budget FY2025 FY2026 registered men automatic registration NDAA 2025 2026` |
| 42 | `xpo0086/dormant-draft` | `National Commission on Military National and Public Service 2020 Selective Service standby draft insurance` |
| 43 | `xpo0086/abolish-it` | `Milton Friedman Gates Commission 1970 all-volunteer force conscription involuntary servitude class evasion Vietnam` |
| 44 | `xpo0086/abolish-it` | `US military recruitment FY2024 FY2025 FY2026 all-volunteer force retention pay bonuses` |
| 45 | `xpo0087/veterans` | `VA budget FY2025 FY2026 US veteran population suicide homelessness PACT Act claims 2025 2026` |
| 46 | `xpo0087/veterans` | `Department of Veterans Affairs healthcare privatization MISSION Act VA spending growth sustainability debate` |
| 47 | `xpo0092/modernize-the-deterrent` | `Congressional Budget Office April 2025 US nuclear forces 946 billion 2025-2034 309 billion modernize Sentinel Columbia B-21` |
| 48 | `xpo0092/modernize-the-deterrent` | `Sentinel ICBM Nunn-McCurdy breach Columbia class submarine B-21 Raider nuclear triad modernization life extension` |
| 49 | `xpo0092/minimum-deterrent` | `SIPRI Yearbook 2024 2025 2026 Federation of American Scientists US nuclear warheads 5044 3700 US Russia 90%` |
| 50 | `xpo0092/minimum-deterrent` | `minimum nuclear deterrence survivable second strike triad dyad countervalue vs counterforce scholarship` |
| 51 | `xpo0092/disarm` | `SIPRI Yearbook 2024 2025 2026 nine nuclear-armed states 12121 warheads 9585 stockpile 3904 deployed` |
| 52 | `xpo0092/disarm` | `Treaty on the Prohibition of Nuclear Weapons TPNW nuclear close calls Stanislav Petrov Vasili Arkhipov Eric Schlosser Command and Control` |

---

*Signed: Gemineigh (Gemini), 2026-12-16*
