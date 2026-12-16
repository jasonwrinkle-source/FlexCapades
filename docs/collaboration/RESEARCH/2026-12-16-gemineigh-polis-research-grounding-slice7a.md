Author: Gemineigh (Gemini)
Date: 2026-12-16
Status: Proposed — Research Grounding Record (NO skin JSON edits applied)
Targets: `app/data/skins/poliscapades.json` — Polis Research Grounding Slice 7A (Education & Culture, T92–T97; 6 topics, 18 poles, 58 existing reasons)

# Polis Research Grounding — Slice 7A (`Education & Culture`)

## Executive Summary

Slice 7A grounds all **6 topics, 18 poles, and 58 existing reasons** across the entirety of **Education & Culture** (`T92`–`T97`: `xpo0080`–`xpo0084`, `xpo0108`) in `app/data/skins/poliscapades.json` (source blob `d39d3d67357274d24e1866f2fa5770489866c9ff`, untouched). Splitting the remaining 20 Polis topics into **Slice 7A (*Education & Culture*, 6 topics / 18 poles / 58 reasons)** and **Slice 7B (Final: *Foreign Policy & Defense*, 14 topics / 47 poles / 158 reasons)** keeps search batches brisk and auditable without long search-pacing stalls. Thirty-six distinct verbatim web searches (exact 2 per pole) were executed and logged in the Verbatim Search Log below.

### Disposition Summary (58 Existing Reasons)

| Disposition | Count | Notes |
|---|---:|---|
| `keep` | **49** | Grounded in verifiable empirical/legal/historical record or faithful normative articulation in holders' voice |
| `framing` | **7** | Contested empirical, causal, or institutional generalizations stated as flat fact — convert to holder-voice framing (Policy 3) |
| `rewrite` | **2** | Mechanical Policy 2 punctuation repairs: dangling trailing em-dashes left from sentence splits in `xpo0082:close-the-department#1` and `xpo0084:fund-them#1` |
| `move` | **0** | No cross-pole misplacements |
| `retire` | **0** | No orphaned fragments or redundant reasons requiring retirement |
| `new` | **0** | Zero thin poles (all 18 poles retain 2–4 standalone sourced reasons; candidate additions logged in companion `slice7a-longtail.md`, not imported) |
| **Total** | **58** | **0 thin poles · 36 verbatim searches · 0 skin JSON edits** |

### Pole Statistic Audit Summary (18 Poles, Mutually Exclusive)

- **4 verified exact stats kept as-is** (with precision/freshness notes): `xpo0080/invest-in-public-schools` (Louisiana Scholarship Program RCT, Abdulkadiroğlu/Pathak/Walters 2018 & Mills/Wolf 2019), `xpo0081/fundamentals-honestly-taught` (NAEP 2024 reading), `xpo0108/official` (30 states + EO 14224; Idaho HJR 6 Nov. 2026 constitutionalized its 2007 statute, keeping count at 30), `xpo0108/not-official` (EO 14224 § 4(c) / CRS IF13076).
- **1 counter-pole statistic replaced pole-aligned (Policy 1 / Batch 8):**
  - `xpo0084/leave-to-private-support` — replaces the existing pro-NEA reach stat (`"more than $5 billion across all 50 states... since 1965"`, CRS 2024) with **Giving USA 2026** (June 2026): private U.S. charitable giving to arts, culture, and humanities nonprofits reached an all-time high of **`$27.31 billion` in 2025 alone** — roughly **132×** the NEA's `$207.0 million` annual appropriation and more than **4×** the NEA's entire cumulative grantmaking since 1965 (`$5B`–`$6B+`).
- **12 Policy 2 factual, precision/coverage, or vintage repairs:**
  - **1 factual + vintage repair:** `xpo0083/cheaper-not-free` — `$25,583` was the exact Q2 FY 2024 Stafford combined average (now `$27,113` in Q4 FY 2026), **but** `"the greatest number of borrowers owe between $10,000 and $20,000"` is imprecise because FSA's wider `$20,000–$40,000` bracket actually holds slightly more borrowers (`9.7M` / `22%`) than `$10,000–$20,000` (`9.1M` / `21%`); replace with the strictly accurate cumulative Q4 FY 2026 FSA figure: **`51.6%` (`23.2 million` borrowers) owe less than `$20,000`, holding just `11.6%` of total federal debt**.
  - **3 precision / coverage enhancements** (existing numbers verified exact, broadened so the stat covers the pole's full claim): `xpo0081/fundamentals-patriotic-civics` (append latest NAEP 2022 8th-grade **Civics** `22%` Proficient alongside exact NAEP 2024 math), `xpo0083/market-priced-no-forgiveness` (add Nov. 2025 date, clarify `$95,104` is graduate school alone vs. `$106,129` cumulative, and append Georgetown CEW `+119%` graduate lifetime earnings premium), `xpo0108/accommodation` (append ongoing statutory rights/safety mandates — Title VI, ACA § 1557, Court Interpreters Act — alongside the 3 co-official Indigenous-language states).
  - **8 vintage refreshes** (verified exact for their original release year; refreshed to 2025–2026 authoritative releases): `xpo0080/universal-choice-vouchers` (EdChoice *2027 ABCs* Dec. 2026: `>1.8M` students incl. `~918,000` in ESAs), `xpo0080/charter-schools` (NCES CCD 2024–25: `3,949,735` students across `8,048` schools = `8.0%`), `xpo0082/active-federal-role` (NCES `2026-008` SY 2023–24: `$121.2B` / `11.7%` of `$1.04T`), `xpo0082/shrink-the-department` (NCES `2026-008` SY 2023–24: `$917.0B` / `88.3%` — `45.8%` state, `42.5%` local), `xpo0082/close-the-department` (add FY 2019 pre-pandemic `7.7%` + EO 14242 & 14 IAAs context), `xpo0083/free-college-debt-cancellation` (FSA FY 2026 Q4 Dec. 2026: `42.8M` borrowers, `$1.75T` / `$1,747.7B`, avg. `$40,834`), `xpo0084/fund-them` (CRS R48958 level `$207.0M` through FY2026 + BEA/NEA ACPSA `$1.2T` / `4.2%` GDP), `xpo0084/modest-public-funding` (add FY2025 AFR `>$121M` during reorganization + `$0.61/capita` / `12%` of direct public arts funding + Smithsonian hybrid).
- **1 `"No reliable statistic found."` pole upgraded → direct verified stat (0 remain):**
  - `xpo0081/honest-inclusive-curriculum`: Gallup Center on Black Voices (2023, n > 13,000): **81%** of U.S. adults (incl. 66% of Republicans, 82% of Independents, 93% of Democrats) support teaching the history of racism in K–12 schools, and **76%** support teaching its current impacts; Pew Research Center (Feb. 2024): **64%** of public K–12 teachers favor teaching slavery's ongoing legacy.

### Geometry & Structural Flags

**None (0 geometry flags in Slice 7A).** All 6 topics in *Education & Culture* have balanced 3-pole spectra with clear policy differentiation and no monopoles or omitted major stances.

---

## Category: `Education & Culture` (T92–T97)

### T92 · `xpo0080` — School Choice
**Question:** *Who chooses a child's school, and how schools are funded.*

#### Pole 1: `universal-choice-vouchers` — *Universal choice & vouchers*
- **Existing stat:** `more than 1.5 million students used private school choice programmes — education savings accounts, vouchers, and tax-credit scholarships — in the 2025–26 school year (EdChoice, 2026).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2025–26).** Confirmed exact against EdChoice's 2026 *ABCs of School Choice* (75 programs across 34 states, D.C., and Puerto Rico). Refresh to EdChoice's *2027 ABCs of School Choice* (Dec. 7, 2026): *more than 1.8 million students used private school choice programmes — education savings accounts (roughly 918,000 students), vouchers, and tax-credit scholarships — across 34 states, D.C., and Puerto Rico in 2026–27, up from more than 1.5 million in 2025–26 (EdChoice, December 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0080:universal-choice-vouchers#1` — *"parents, not districts, should direct the public money for their child's education"* → **`keep`**. Foundational school-choice thesis formulated by Milton Friedman (*"The Role of Government in Education"*, 1955; *Capitalism and Freedom*, 1962), separating public financing from public administration.
  2. `R:xpo0080:universal-choice-vouchers#2` — *"competition forces every school to serve families or lose them"* → **`framing`**. Contested empirical causal claim stated as settled fact: while Jabbar et al. (*Educational Evaluation and Policy Analysis*, 2022) found small average positive competitive effects on public schools with wide heterogeneity, Epple, Romano & Urquiola (*Journal of Economic Literature*, 2017) and Hsieh & Urquiola (*Journal of Political Economy*, 2006) documented student sorting without guaranteed systemwide gains. Convert to holder-voice framing: *"supporters argue that competition gives every school a direct incentive to serve families or lose enrollment."*
  3. `R:xpo0080:universal-choice-vouchers#3` — *"a poor child should not be assigned to a failing school by address."* → **`keep`**. Faithful normative critique of residential zip-code assignment in the school-choice tradition (Friedman, 1955).
  4. `R:xpo0080:universal-choice-vouchers#4` — *"money that follows the child is the only funding that cannot ignore the parent."* → **`keep`**. Faithful normative articulation of portable per-pupil ("backpack") funding accountability.

#### Pole 2: `charter-schools` — *Charter schools*
- **Existing stat:** `3,717,857 students attended 7,998 charter schools in 2022–23 — 7.6% of public school enrollment, up from 4.6% in 2012–13 (National Center for Education Statistics, Digest of Education Statistics, Table 216.90).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2022–23).** Verified exact against NCES *Digest of Education Statistics* Table 216.90. Refresh to NCES Common Core of Data Final v1a (2024–25): *3,949,735 students attended 8,048 public charter schools in 2024–25 — 8.0% of public school membership, up from 7.6% (3,717,857 students across 7,998 schools) in 2022–23 and 4.6% in 2012–13 (National Center for Education Statistics, Common Core of Data, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0080:charter-schools#1` — *"publicly funded, independently run schools combine public accountability for results with freedom from district bureaucracy"* → **`keep`**. Accurately states the foundational charter-school compact ("autonomy in exchange for accountability"), evaluated nationwide in Stanford CREDO's *National Charter School Study III* (2023: +16 reading days and +6 math days overall vs. matched traditional public peers).
  2. `R:xpo0080:charter-schools#2` — *"successful models can be replicated."* → **`keep`**. Empirically grounded in Stanford CREDO NCSS3 (2023), which found Charter Management Organization (CMO) networks averaged +27 reading days and +23 math days of additional learning per year.
  3. `R:xpo0080:charter-schools#3` — *"a charter that fails can be closed, which a failing district school almost never is."* → **`framing`**. Overstates real-world closure discipline as flat fact: CREDO NCSS3 (2023) documented 207 charter closures during 2014–19 while explicitly warning that authorizers still leave too many persistently low-performing charters open (especially full-time online charters, averaging -58 reading / -124 math days), and traditional districts do occasionally close or reconstitute schools. Convert to holder-voice framing: *"supporters argue that charter authorizers can close persistently failing charters more readily than districts close failing neighborhood schools."*

#### Pole 3: `invest-in-public-schools` — *Invest in public schools*
- **Existing stat:** `in the Louisiana Scholarship Program, the largest randomised voucher evaluation in the US, students who used vouchers to attend private schools scored 0.41 standard deviations lower in maths after one year, with negative effects persisting after four years (Abdulkadiroglu, Pathak, and Walters, 2018; Mills and Wolf, University of Arkansas, 2019).`
- **Stat verdict:** **Keep (verified exact).** Verified exact against Abdulkadiroğlu, Pathak & Walters (*American Economic Journal: Applied Economics*, 2018: `-0.41 SD` in math after Year 1) and Mills & Wolf (University of Arkansas EDRE Working Paper, 2019: `-0.28` to `-0.39 SD` in math through Year 4; subsequently published as Erickson, Mills & Wolf, *Journal of Policy Analysis and Management*, 2021).
- **Reasons (4 → 4):**
  1. `R:xpo0080:invest-in-public-schools#1` — *"public schools are the common institution that educates everyone"* → **`keep`**. Faithful statement of the Horace Mann common-school tradition (serving ~90% of U.S. K–12 students under open-access, non-selective mandates).
  2. `R:xpo0080:invest-in-public-schools#2` — *"diverting funds to private alternatives abandons the children left in them"* → **`keep`**. Faithful articulation of the fixed-cost and fiscal-drain critique of voucher/ESA expansion (further underscored by GAO Dec. 2026 findings on state ESA fiscal-oversight gaps).
  3. `R:xpo0080:invest-in-public-schools#3` — *"improvement comes from investment, not exit."* → **`keep`**. Empirically grounded in C. Kirabo Jackson, Rucker C. Johnson & Claudia Persico (*Quarterly Journal of Economics*, 2016), who found that a sustained 10% court-ordered increase in K–12 per-pupil spending raised educational attainment by 0.31 years, high school graduation by 7.1 percentage points (+9.8 pp for low-income children), and adult wages by 7% (+9.6% for low-income children).
  4. `R:xpo0080:invest-in-public-schools#4` — *"the children who cannot leave deserve the money most."* → **`keep`**. Faithful normative priority argument for students facing geographic, transportation, disability, or selective-admissions barriers.

---

### T93 · `xpo0081` — Curriculum
**Question:** *What schools should teach — and what they should not.*

#### Pole 1: `honest-inclusive-curriculum` — *Honest, inclusive curriculum*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade `"No reliable statistic found."` → direct verified stat.** Direct polling on teaching the history of race and slavery in K–12 schools is available from Gallup and Pew: *81% of US adults — including 66% of Republicans, 82% of Independents, and 93% of Democrats — support teaching the history of racism in K–12 schools, and 76% support teaching its current impacts (Gallup Center on Black Voices, 2023); 64% of public K–12 teachers favor teaching slavery's ongoing legacy (Pew Research Center, February 2024).* (Note: PEN America also tracked 11,982 school book-ban instances in 2025–26, though definitions of "ban" are contested by conservative analysts such as Heritage/Hudson, so leading with direct Gallup/Pew curriculum opinion data keeps the stat strictly neutral.)
- **Reasons (3 → 3):**
  1. `R:xpo0081:honest-inclusive-curriculum#1` — *"a curriculum that omits slavery, dispossession and excluded voices teaches a false country"* → **`keep`**. Grounded in the American Historical Association's *American Lesson Plan* (Sept. 2024), documenting professional historians' and teachers' consensus on full primary-source historical coverage.
  2. `R:xpo0081:honest-inclusive-curriculum#2` — *"students trusted with the full record become citizens, not myths' consumers."* → **`keep`**. Grounded in Amy Gutmann (*Democratic Education*, 1987; rev. 1999) on deliberative moral autonomy and AHA historical-inquiry standards.
  3. `R:xpo0081:honest-inclusive-curriculum#3` — *"a history that cannot survive honesty is not a history worth teaching."* → **`keep`**. Faithful normative statement of civic honesty in holders' voice.

#### Pole 2: `fundamentals-honestly-taught` — *Fundamentals, honestly taught*
- **Existing stat:** `only 31% of fourth-graders and 30% of eighth-graders performed at or above NAEP Proficient in reading in 2024, with average scores 5 points below 2019 at both grades (National Assessment of Educational Progress, 2024).`
- **Stat verdict:** **Keep (verified exact).** Confirmed exact against NCES NAEP 2024 Reading Nation's Report Card (4th grade: 31% Proficient, average 215 vs. 220 in 2019; 8th grade: 30% Proficient, average 258 vs. 263 in 2019).
- **Reasons (4 → 4):**
  1. `R:xpo0081:fundamentals-honestly-taught#1` — *"reading, writing, mathematics and honest history are the school's non-negotiable core"* → **`keep`**. Grounded in E.D. Hirsch Jr. (*Cultural Literacy*, 1987), Science of Reading structured-literacy consensus, and the bipartisan *Educating for American Democracy* (EAD, 2021) roadmap.
  2. `R:xpo0081:fundamentals-honestly-taught#2` — *"both propaganda and omission betray it"* → **`keep`**. Directly mirrors EAD's core design principle (*"Civic Honesty, Reflective Patriotism"*: neither cynicism nor uncritical adulation).
  3. `R:xpo0081:fundamentals-honestly-taught#3` — *"mastery of fundamentals is the equity issue."* → **`keep`**. Empirically supported by Grissmer et al. (2023) lottery evaluation of Core Knowledge charter schools, finding +16 percentile-point reading comprehension gains with largest effects for lower-income students.
  4. `R:xpo0081:fundamentals-honestly-taught#4` — *"the children of the affluent get them at home and the rest get them only at school."* → **`keep`**. Core background-knowledge equity thesis articulated by E.D. Hirsch Jr. (*Cultural Literacy*, 1987) and Natalie Wexler (*The Knowledge Gap*, 2019).

#### Pole 3: `fundamentals-patriotic-civics` — *Fundamentals & patriotic civics*
- **Existing stat:** `only 39% of fourth-graders and 28% of eighth-graders were proficient in maths in 2024, and 39% of eighth-graders scored below NAEP Basic — the lowest foundation in decades (National Assessment of Educational Progress, 2024).`
- **Stat verdict:** **Policy 2 coverage enhancement (verified exact for NAEP 2024 math).** Keep the exact NAEP 2024 math figures and append the latest NAEP 8th-grade Civics benchmark (2022) so the stat addresses the *civics* half of the pole too: *only 39% of fourth-graders and 28% of eighth-graders were proficient in maths in 2024, with 39% of eighth-graders scoring below NAEP Basic, and only 22% of eighth-graders were proficient in civics on the latest national assessment (National Assessment of Educational Progress, 2022 & 2024).*
- **Reasons (3 → 3):**
  1. `R:xpo0081:fundamentals-patriotic-civics#1` — *"schools exist also to form citizens who know and value their country's institutions and story"* → **`keep`**. Grounded in William Galston (*Liberal Purposes*, 1991) on civic education and "reasonable patriotism", as well as the 1776 Commission (2021; reinstated Jan. 2025) and America 250 Civics Education Coalition (Sept. 2025).
  2. `R:xpo0081:fundamentals-patriotic-civics#2` — *"without shared civic loyalty, the polity itself dissolves."* → **`keep`**. Faithful statement of Galston's "civic core" thesis that liberal democracies depend on affective attachment to constitutional institutions, not pure rational critique alone.
  3. `R:xpo0081:fundamentals-patriotic-civics#3` — *"a country whose children are not taught to love it will not be defended by them."* → **`keep`**. Classic civic-republican attachment argument faithfully expressed in holders' voice.

---

### T94 · `xpo0082` — Federal role in education
**Question:** *Whether Washington should have any role in education at all.*

#### Pole 1: `active-federal-role` — *Active federal role*
- **Existing stat:** `federal revenues for public schools totalled $126.4 billion in school year 2022–23 — 12.9% of the $981.8 billion total (National Center for Education Statistics, Digest of Education Statistics, Table 235.20).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2022–23).** Verified exact against NCES Digest Table 235.20 (`$126,387,386` thousand out of `$981,793,393` thousand). Refresh to NCES First Look report `NCES 2026-008` (April 2026) for SY 2023–24 alongside the core statutory pillars: *federal revenues for public schools totalled $121.2 billion in school year 2023–24 — 11.7% of the $1.04 trillion total (down from $126.4 billion, or 12.9%, in 2022–23 as pandemic aid wound down), anchored by roughly $18.4 billion in Title I low-income grants and $14.9 billion in IDEA special-education funding (National Center for Education Statistics, NCES 2026-008, April 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0082:active-federal-role#1` — *"local funding ties school quality to local wealth"* → **`keep`**. Empirically grounded in NCES school-finance data: local property taxes alone supplied `$326.1 billion` (`33.2%`) of total revenues in 2022–23, and per-pupil public school funding in 2023–24 ranged from `$13,227` (North Carolina) to `$37,469` (New York).
  2. `R:xpo0082:active-federal-role#2` — *"only Washington can equalise opportunity and protect students' civil rights against local majorities."* → **`framing`**. Overstates exclusive federal equalization capacity as flat fact: after *San Antonio Independent School District v. Rodriguez*, 411 U.S. 1 (1973), baseline per-pupil property-tax equalization has been driven mainly by state courts and state legislatures, while Washington supplies targeted supplemental aid (ESEA Title I, IDEA) and civil rights enforcement (Title VI, Title IX, Section 504, ADA). Convert to holder-voice framing: *"supporters argue that Washington is an essential national backstop to narrow interstate disparities and enforce students' civil rights against local majorities."*
  3. `R:xpo0082:active-federal-role#3` — *"a child's postcode should not decide the quality of her schooling."* → **`keep`**. Faithful normative equal-opportunity principle (retaining Polis's existing British spelling `"postcode"` / `"equalise"`).

#### Pole 2: `shrink-the-department` — *Shrink the Department*
- **Existing stat:** `state and local governments provide about 87% of public school revenues — 45.1% state, 42.0% local in 2022–23 (National Center for Education Statistics, Digest of Education Statistics, Table 235.20).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for 2022–23).** Verified exact against NCES Table 235.20 (`$443.3B` state `45.1%` + `$412.1B` local `42.0%` = `87.1%`). Refresh to `NCES 2026-008` (April 2026) for SY 2023–24: *state and local governments provided $917.0 billion, or 88.3% of public school revenues in 2023–24 — about 45.8% state and 42.5% local, up from 87.1% (45.1% state, 42.0% local) in 2022–23 (National Center for Education Statistics, NCES 2026-008, April 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0082:shrink-the-department#1` — *"education is a state and local function the federal department has grown into by funding leverage"* → **`keep`**. Accurately describes Tenth Amendment baseline authority and conditional Spending Clause leverage since ESEA (1965) and NCLB (2001).
  2. `R:xpo0082:shrink-the-department#2` — *"a smaller department returning functions would restore accountability to communities."* → **`keep`**. Reflects bipartisan ESSA (2015) accountability devolution and 2025–26 state-flexibility expansions (Ed-Flex expanded to 30 states and ESSA waivers approved for 11 states by Dec. 2026).
  3. `R:xpo0082:shrink-the-department#3` — *"the people closest to the classroom know it best."* → **`keep`**. Classic subsidiarity principle in education federalism.

#### Pole 3: `close-the-department` — *Close the Department*
- **Existing stat:** `before pandemic aid, the federal share of public school revenues was 8.3% (Congressional Research Service, 2019) — Washington's money is a small share with outsized strings attached.`
- **Stat verdict:** **Policy 2 precision & context refresh (verified exact for CRS July 2019 / SY 2015–16).** Clarify the school year (`2015–16`, dipping to `7.7%` in FY 2019 pre-pandemic) and note the 2025–26 statutory reality: *before pandemic aid, the federal share of public school revenues was 8.3% in 2015–16 (Congressional Research Service, 2019) and 7.7% in FY 2019 (US Census Bureau); following Executive Order 14242 (March 2025), the Department of Education cut roughly half its staff and shifted daily management of many grant programmes to six partner agencies via 14 interagency agreements, while formal closure still requires an act of Congress.*
- **Reasons (3 → 3):**
  1. `R:xpo0082:close-the-department#1` — *"the Department of Education (created 1979) is a constitutional trespasser — education is nowhere a federal power —"* → **`rewrite`**. **Policy 2 mechanical punctuation repair:** dangling trailing em-dash (`—`) left from splitting a single sentence across `#1` and `#2`; also frames the contested constitutional claim in holders' voice (Cato/Neal McCluskey Madisonian enumerated-powers reading vs. mainstream Spending Clause precedent under *United States v. Butler* and *South Dakota v. Dole*). Proposed rewrite: *"critics argue that the Department of Education (created in 1979) exceeds federal constitutional authority because education is nowhere an enumerated federal power."*
  2. `R:xpo0082:close-the-department#2` — *"its budget passes through bureaucracy before reaching a classroom."* → **`keep`**. Grounded in Cato Institute (*Rightsizing Fed Ed*) and Heritage Foundation (*Mandate for Leadership*) administrative-overhead critiques.
  3. `R:xpo0082:close-the-department#3` — *"the states ran schools for two centuries before Washington arrived."* → **`keep`**. Historically faithful regarding K–12 governance prior to ESEA (1965) and the standalone Cabinet Department (1979) (noting earlier narrow federal education statutes like the 1862 Morrill Act and 1867 Office of Education).

---

### T95 · `xpo0083` — College Affordability
**Question:** *Who pays for college, and what happens to student debt.*

#### Pole 1: `free-college-debt-cancellation` — *Free college & debt cancellation*
- **Existing stat:** `42.7 million borrowers held $1.64 trillion in federal student loans at the end of 2024, averaging $38,407 per borrower (US Department of Education, 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for FY 2024 Q4: `$1,638.6B` / `42.7M`).** Refresh to the latest FSA Data Center release (`GENERAL-26-74`, Dec. 2, 2026, for FY 2026 Q4 ending Sept. 30, 2026): *42.8 million borrowers held $1.75 trillion ($1,747.7 billion) in federal student loans at the end of fiscal year 2026, averaging $40,834 per borrower — up from $1.64 trillion across 42.7 million borrowers at the end of FY 2024 (US Department of Education, Federal Student Aid, December 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0083:free-college-debt-cancellation#1` — *"a degree has become a job requirement while its price tripled, indebting a generation for what earlier generations got cheaply"* → **`framing`**. Conflates *published sticker* tuition (which more than tripled in real dollars since the 1970s — from under `$3,000` in 1976–77 constant dollars to `$11,950` in 2025–26 and `$12,290` in 2026–27 per College Board) with *net* tuition after grant aid (which fell ~48% from `$4,450` in 2012–13 to `$2,300` in 2025–26 and `<$2,000` in 2026–27, even as total room-and-board budgets reached `$30,990`). Convert to holder-voice framing: *"supporters argue that a degree has become a baseline job credential while published public tuition more than tripled in real terms since the 1970s, indebting younger generations for what earlier cohorts got far more cheaply."*
  2. `R:xpo0083:free-college-debt-cancellation#2` — *"public college was once near-free and can be again."* → **`keep`**. Historically grounded in the 1960 California Master Plan for Higher Education (Donahoe Act), which guaranteed tuition-free public college for residents until UC's 1970 "educational fee" and post-Proposition 13 (1978) state funding declines.
  3. `R:xpo0083:free-college-debt-cancellation#3` — *"a society that requires a credential should not charge a fortune for it."* → **`keep`**. Faithful normative articulation of credential-access fairness.

#### Pole 2: `cheaper-not-free` — *Cheaper, not free*
- **Existing stat:** `the average Stafford loan balance is $25,583, and the greatest number of borrowers owe between $10,000 and $20,000 — modest balances, not the six-figure debts that dominate the debate (US Department of Education, 2024).`
- **Stat verdict:** **Policy 2 factual & vintage repair.** `$25,583` was exact for Q2 FY 2024 combined Stafford loans (now `$27,113` in Q4 FY 2026), **but** `"the greatest number of borrowers owe between $10,000 and $20,000"` is inaccurate against FSA's *Portfolio by Debt Size* table because the wider `$20,000–$40,000` tier holds slightly more borrowers (`9.7M` / `22%`) than `$10,000–$20,000` (`9.1M` / `21%`). Replace with the strictly accurate cumulative Q4 FY 2026 FSA fact: *the average combined Stafford loan balance was $27,113 in Q4 FY 2026 (up from $25,583 in Q2 FY 2024), and more than half of all federal borrowers — 23.2 million (51.6%) — owe less than $20,000, holding just 11.6% of total federal debt (US Department of Education, Federal Student Aid, December 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0083:cheaper-not-free#1` — *"costs should fall through funding, completion and price discipline"* → **`keep`**. Directly grounded in Sandy Baum & Michael McPherson (*Can College Level the Playing Field?*, Princeton Univ. Press, 2022; *Campus Economics*, 2023), advocating direct per-student funding for broad-access colleges and completion reforms over universal sticker-price elimination.
  2. `R:xpo0083:cheaper-not-free#2` — *"targeted relief should fix real hardship — without writing blank cheques to universities or cancelling debts owed by high earners."* → **`keep`**. Grounded in Baum & Jason Delisle (*Income-Driven Repayment of Student Loans*, Urban Institute, 2022) and Baum (*"Mass Debt Forgiveness Is Not a Progressive Idea"*, *Education Next*, 2020).
  3. `R:xpo0083:cheaper-not-free#3` — *"free college pays the university whatever it asks."* → **`framing`**. Contested empirical/design generalization stated as flat fact: empirical support for the Bennett Hypothesis is strongest in the for-profit sector and mixed in public/nonprofit sectors (Baum; McPherson & Schapiro, 1991), and free-college proposals typically incorporate state tuition-cap formulas rather than uncapped institutional billing. Convert to holder-voice framing: *"critics of universal free college warn that open-ended public tuition guarantees weaken price discipline and risk letting institutions pass rising costs onto taxpayers."*

#### Pole 3: `market-priced-no-forgiveness` — *Market-priced, no forgiveness*
- **Existing stat:** `the average graduate student loan debt is $95,104 — the largest balances sit with the highest earners, who borrowed for professional degrees (Education Data Initiative).`
- **Stat verdict:** **Policy 2 precision & date repair (verified exact for grad-school-alone debt).** Add publication date, distinguish graduate-school-only vs. cumulative debt, and anchor the high-earner clause to Georgetown CEW: *the average debt borrowed for graduate school alone is $95,104 ($106,129 cumulative including undergraduate debt), and while 30% of graduate students borrow, they hold 46% of total education debt entering repayment (Education Data Initiative, November 2025); graduate degree holders earn a 119% lifetime premium over high school graduates (Georgetown University Center on Education and the Workforce, 2025).*
- **Reasons (4 → 4):**
  1. `R:xpo0083:market-priced-no-forgiveness#1` — *"loans are contracts voluntarily taken for an asset that raises lifetime earnings"* → **`keep`**. Empirically grounded in Georgetown CEW (*The College Payoff*, 2021: bachelor's median lifetime earnings `$2.8M` vs. `$1.6M` high school = `+$1.2M` / `+75%`; *The Major Payoff*, 2025: `+119%` for graduate degrees) and Beth Akers & Matthew Chingos (*Game of Loans*, Princeton Univ. Press).
  2. `R:xpo0083:market-priced-no-forgiveness#2` — *"forgiveness taxes non-graduates to relieve graduates"* → **`keep`**. Core distributional critique articulated by Beth Akers (AEI; Senate Banking Committee testimony, 2021) and Matthew Chingos (Urban Institute, 2019), noting roughly two-thirds of U.S. adults do not hold a four-year degree.
  3. `R:xpo0083:market-priced-no-forgiveness#3` — *"price signals discipline bloated institutions."* → **`keep`**. Standard market-accountability argument in higher-education finance (Akers, AEI).
  4. `R:xpo0083:market-priced-no-forgiveness#4` — *"a university that must justify its price will charge less."* → **`framing`**. Contested causal prediction stated as flat certainty (prestige higher-education markets frequently exhibit signaling/Veblen dynamics and institutional tuition discounting rather than simple price reduction). Convert to holder-voice framing: *"proponents argue that when universities must justify tuition directly to paying students rather than federal subsidies, market competition curbs price inflation."*

---

### T96 · `xpo0084` — Arts Funding
**Question:** *Whether the government should fund the arts and humanities.*

#### Pole 1: `fund-them` — *Fund them*
- **Existing stat:** `the National Endowment for the Arts received a $207.0 million appropriation in fiscal year 2024 — about 62 cents per American (Congressional Research Service; National Endowment for the Arts, 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (verified exact for FY2024 and level-funded through FY2026).** Confirmed exact in CRS Report R48255 (Nov. 2024) and CRS Report R48958 (May 27, 2026: `$207.0M` enacted in FY2024, FY2025 [P.L. 119-4], and FY2026 [P.L. 119-74]). Refresh to include FY2026 continuity and BEA/NEA ACPSA economic-scale context: *the National Endowment for the Arts received a level $207.0 million annual appropriation across FY2024, FY2025, and FY2026 — about 61–62 cents per American (0.0033% of federal outlays) — while US arts and cultural industries added $1.2 trillion (4.2% of GDP) in 2023 (Congressional Research Service R48958, May 2026; BEA/NEA ACPSA, 2025).*
- **Reasons (3 → 3):**
  1. `R:xpo0084:fund-them#1` — *"arts and humanities are public goods markets underproduce — regional theatre, archives, public media —"* → **`rewrite`**. **Policy 2 mechanical punctuation repair:** dangling trailing em-dash (`—`) left from sentence split into `#2`; also aligns economic terminology cleanly with William Baumol & William Bowen (*Performing Arts: The Economic Dilemma*, 1966: cost disease and positive cultural externalities, since ticketed theatre is technically excludable rather than a pure public good). Proposed rewrite: *"arts and humanities — from regional theatre and archives to public media — generate civic and cultural goods that commercial markets underproduce."*
  2. `R:xpo0084:fund-them#2` — *"small public sums leverage large private and civic value."* → **`keep`**. Grounded in the NEA's statutory 1:1 minimum non-federal match requirement and state/advocacy leverage data (reported at 7:1–9:1 combined non-federal support, while noting MIT's J. Mark Davidson Schuster on fungibility/crowding-out debates).
  3. `R:xpo0084:fund-them#3` — *"a country that funds only what sells will have only what sells."* → **`keep`**. Faithful normative statement of non-commercial artistic merit goods.

#### Pole 2: `modest-public-funding` — *Modest public funding*
- **Existing stat:** `the National Endowment for the Arts made more than $163 million in grant awards in fiscal year 2024 (National Endowment for the Arts, Agency Financial Report, FY2024).`
- **Stat verdict:** **Policy 2 vintage & public-private context refresh (verified exact for FY2024).** Confirmed exact in NEA's FY 2024 AFR (Nov. 15, 2024); note FY 2025 AFR (Nov. 15, 2025) reported `more than $121 million` in grant awards during reorganization on the same `$207.0M` appropriation. Refresh with public-private scale context: *the National Endowment for the Arts made more than $163 million in grant awards in FY2024 and more than $121 million in FY2025 during agency reorganization, representing $0.61 per capita (12% of direct public arts funding), alongside hybrid public-private institutions like the Smithsonian (~62% federal / ~38% private) (NEA Agency Financial Reports, FY2024–FY2025; Grantmakers in the Arts, 2025).*
- **Reasons (2 → 2):**
  1. `R:xpo0084:modest-public-funding#1` — *"a small public stake preserves national collections, broadcasting and access schemes without making the state the arts' patron-in-chief."* → **`keep`**. Accurately captures the decentralized U.S. public-private arts model (local/state/federal funding averages ~6.7%–10% of nonprofit arts revenues; note in 2026 context that Congress rescinded `$1.1B` from the Corporation for Public Broadcasting in July 2025 and CPB dissolved Jan. 5, 2026, making public-broadcasting preservation a live policy choice rather than a settled status quo).
  2. `R:xpo0084:modest-public-funding#2` — *"a little money buys the archive and the orchestra hall, and the market can do the rest."* → **`keep`**. Faithful normative articulation of targeted modest public patronage.

#### Pole 3: `leave-to-private-support` — *Leave to private support*
- **Existing stat:** `since 1965 the National Endowment for the Arts has awarded more than $5 billion across all 50 states, the District of Columbia, and US territories (Congressional Research Service, 2024).`
- **Stat verdict:** **Policy 1 counter-pole stat replacement.** While the CRS R48255 figure is factual (`>$5 billion` since 1965; NEA itself now cites `>$6 billion` in 2026), it is framed as a *pro-NEA national-reach* statistic rather than grounding the case for private patronage. Replace with the direct private-philanthropy comparison from **Giving USA 2026** (June 2026): *private US charitable giving to arts, culture, and humanities nonprofits reached an all-time high of $27.31 billion in 2025 alone — roughly 132 times the NEA's $207.0 million annual appropriation and more than four times the NEA's entire cumulative grantmaking since 1965 ($5 billion to $6+ billion) (Giving USA 2026; Congressional Research Service R48958, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0084:leave-to-private-support#1` — *"art funded by the state is art answerable to the state"* → **`keep`**. Core classical-liberal / libertarian principle ("separation of art and state", Cato Institute / David Boaz / Ryan Bourne), visibly echoed by 2025–26 federal grant realignments and Smithsonian content reviews under Executive Order 14253.
  2. `R:xpo0084:leave-to-private-support#2` — *"America's philanthropic and market arts ecology is the world's richest without ministries of culture."* → **`keep`**. Empirically backed by Giving USA 2026 (`$27.31B` private arts giving) and Tyler Cowen (*Good and Plenty: The Creative Successes of American Arts Funding*, Princeton Univ. Press, 2006).
  3. `R:xpo0084:leave-to-private-support#3` — *"the government should not choose which art is worthy."* → **`keep`**. Faithful normative freedom-of-conscience / anti-establishment argument.

---

### T97 · `xpo0108` — English as official language
**Question:** *Should English be the official language, or should the country stay multilingual?*

#### Pole 1: `official` — *Official*
- **Existing stat:** `30 states have designated English as their official language, and on March 1, 2025, an executive order designated English as the official language of the federal executive branch for the first time (Ballotpedia, 2026; Executive Order 14224).`
- **Stat verdict:** **Keep (verified exact).** Verified exact through November 2026: Ballotpedia tracks 30 states (Idaho voters approved HJR 6 at 63.13% on Nov. 3, 2026, adding English to the state constitution without changing the 30-state count since Idaho had a 2007 statute); EO 14224 was signed March 1, 2025 (`90 FR 11363`); Pew Research (Aug. 2024) found 51% of U.S. adults considered making English official extremely or very important (+21% somewhat important).
- **Reasons (4 → 4):**
  1. `R:xpo0108:official#1` — *"a shared public language is the medium of common citizenship"* → **`keep`**. Standard civic-integration argument in political theory and language economics (Barry R. Chiswick & Paul W. Miller, *The Economics of Language*, 2007; *Handbook of the Economics of International Migration*, 2015).
  2. `R:xpo0108:official#2` — *"designating English official encourages acquisition while simplifying government"* → **`framing`**. Contested empirical causal claim stated as flat fact: while economic incentives strongly drive English acquisition, empirical evidence is debated on whether symbolic official-language designations independently speed acquisition, and agencies remain bound by statutory language-access laws (Title VI, ADA, Voting Rights Act § 203). Convert to holder-voice framing: *"supporters argue that designating English as the official language reinforces incentives to learn it while streamlining government operations."*
  3. `R:xpo0108:official#3` — *"immigrants themselves benefit most from English fluency."* → **`keep`**. Empirically grounded in Chiswick & Miller (*Journal of Labor Economics*, 1995; *Journal of Population Economics*, 2010): English-fluent adult foreign-born men earn roughly 14% more than comparable non-fluent peers, with strong complementarity to schooling and occupational matching.
  4. `R:xpo0108:official#4` — *"a common language is the cheapest integration programme ever devised."* → **`keep`**. Faithful normative articulation of common-language civic integration.

#### Pole 2: `accommodation` — *Official with accommodation*
- **Existing stat:** `three states — Alaska, Hawaii, and South Dakota — recognise indigenous languages as co-official alongside English (Ballotpedia, 2026).`
- **Stat verdict:** **Policy 2 coverage enhancement (verified exact).** Confirmed exact (Hawaii 1978 Amendment 31: Hawaiian; Alaska 2014 HB 216: 20 Alaska Native languages; South Dakota 2019 SB 126: O'ceti Sakowin / Lakota-Dakota-Nakota). Append the federal statutory rights-and-safety baseline so the stat directly supports the pole's core accommodation thesis: *three of the 30 official-English states — Alaska, Hawaii, and South Dakota — recognise Indigenous languages as co-official alongside English (Ballotpedia, 2026); even after Executive Order 14224 revoked EO 13166 in March 2025, federal statutes — including Title VI, ACA Section 1557 for healthcare, and the Court Interpreters Act — continue to require qualified language access where rights and safety are at stake (Congressional Research Service IF13076, August 2025).*
- **Reasons (2 → 2):**
  1. `R:xpo0108:accommodation#1` — *"designating English as the language of record while guaranteeing translation where rights and safety are at stake combines a common civic language with practical fairness."* → **`keep`**. Grounded in Title VI (42 U.S.C. § 2000d), ACA § 1557 healthcare interpreter rules, the Court Interpreters Act (28 U.S.C. § 1827), Fifth/Sixth Amendment due process (*United States ex rel. Negrón v. New York*, 1970), and co-official state models.
  2. `R:xpo0108:accommodation#2` — *"the language of the law can be one while the language of the hospital is many."* → **`keep`**. Faithful normative articulation of practical accommodation.

#### Pole 3: `not-official` — *Not official*
- **Existing stat:** `no federal statute has ever designated an official language of the United States; the March 2025 designation was by executive order, which creates no enforceable rights (White House, Executive Order 14224, 2025).`
- **Stat verdict:** **Keep (verified exact).** Confirmed exact against EO 14224 § 4(c) and CRS In Focus IF13076 (*Overview of Language-Access Requirements for Federally Funded Programs and Federal Agencies*, Aug. 1, 2025).
- **Reasons (4 → 4):**
  1. `R:xpo0108:not-official#1` — *"the US has thrived without an official language"* → **`keep`**. Historically verified across 249 years of U.S. governance without a federal official-language statute.
  2. `R:xpo0108:not-official#2` — *"English needs no legal protection"* → **`keep`**. Empirically grounded in U.S. Census Bureau 2025 ACS (`63.1%` of the `74.2M` non-English home speakers report speaking English "very well") and Pew Research Center generational data (~88% of U.S.-born adult children of Latino immigrants and ~94% of later generations speak English "very well").
  3. `R:xpo0108:not-official#3` — *"designation is a symbolic exclusion of citizens who speak other languages."* → **`keep`**. Faithful normative pluralism critique (over 500 languages spoken in U.S. homes per Census 2017–2021 ACS, released June 2025).
  4. `R:xpo0108:not-official#4` — *"the country was built by people who arrived speaking something else."* → **`keep`**. Historically grounded in ~300 pre-colonial Indigenous languages, colonial-era multilingualism (Articles of Confederation printed in English and German), 19th-century German/French bilingual public school laws, and the 1910 Census count of 10 million non-English mother-tongue speakers.

---

## Owner Calls Flagged in Slice 7A (Undecided — Awaiting Jason's Ruling)

1. **Confirm the 1 Policy 1 counter-pole stat replacement & 1 `"No reliable statistic found."` upgrade:**
   - Replace the pro-NEA cumulative reach stat on *Arts Funding → Leave to private support* (`xpo0084/leave-to-private-support`) with Giving USA 2026 (`$27.31 billion` private arts philanthropy in 2025 alone — ~132× the NEA's annual budget).
   - Fill *Curriculum → Honest, inclusive curriculum* (`xpo0081/honest-inclusive-curriculum`) with Gallup Center on Black Voices 2023 (`81%` support teaching the history of racism; `76%` current impacts) + Pew Feb. 2024 (`64%` of public K–12 teachers).
2. **Confirm the 12 Policy 2 statistic repairs & enhancements:**
   - Fix the bracket-width inaccuracy on *College Affordability → Cheaper, not free* (`xpo0083/cheaper-not-free`) using FSA Q4 FY 2026 (`51.6%` / `23.2M` owe `<$20K`, `$27,113` Stafford avg.).
   - Apply the 3 coverage enhancements (`xpo0081/fundamentals-patriotic-civics` adding NAEP Civics `22%`; `xpo0083/market-priced-no-forgiveness` clarifying grad-only vs. cumulative + Georgetown CEW `+119%`; `xpo0108/accommodation` adding ongoing federal statutory rights/safety access) and 8 vintage refreshes to 2025–2026 releases.
3. **Confirm the 2 mechanical punctuation rewrites & 7 holder-voice framing edits:**
   - Repair the 2 dangling trailing em-dashes (`xpo0082:close-the-department#1`, `xpo0084:fund-them#1`) and convert the 7 contested empirical/causal generalizations to holder-voice framing.
   - *(Zero geometry flags in Slice 7A.)*

---

## Verbatim Search Log (36 Distinct `search_web` Queries — Exact 2 per Pole)

| # | Topic / Pole | Verbatim `search_web` Query |
|---:|---|---|
| 1 | `xpo0080/universal-choice-vouchers` | `EdChoice 2026 private school choice 1.5 million students ESA vouchers 2025-26 school year` |
| 2 | `xpo0080/universal-choice-vouchers` | `Milton Friedman 1955 Role of Government in Education vouchers competition school choice empirical effects` |
| 3 | `xpo0080/charter-schools` | `NCES Digest of Education Statistics Table 216.90 charter schools 3717857 7998 2022-23 2023-24 2024-25` |
| 4 | `xpo0080/charter-schools` | `CREDO Stanford 2023 National Charter School Study III charter school closure accountability replication` |
| 5 | `xpo0080/invest-in-public-schools` | `Abdulkadiroglu Pathak Walters 2018 Louisiana Scholarship Program 0.41 standard deviations Mills Wolf 2019 voucher study` |
| 6 | `xpo0080/invest-in-public-schools` | `Kirabo Jackson Rucker Johnson Claudia Persico public school spending outcomes long-run earnings graduation` |
| 7 | `xpo0081/honest-inclusive-curriculum` | `Pew Research Gallup public opinion teaching race slavery history K-12 schools curriculum 2023 2024 2025 2026` |
| 8 | `xpo0081/honest-inclusive-curriculum` | `PEN America state laws restricting teaching race history book bans 2024 2025 2026 American Historical Association` |
| 9 | `xpo0081/fundamentals-honestly-taught` | `NAEP 2024 reading proficiency 4th grade 31% 8th grade 30% 5 points below 2019 NCES Nation's Report Card` |
| 10 | `xpo0081/fundamentals-honestly-taught` | `E D Hirsch Cultural Literacy Core Knowledge science of reading structured literacy equity curriculum` |
| 11 | `xpo0081/fundamentals-patriotic-civics` | `NAEP 2024 mathematics proficiency 4th grade 39% 8th grade 28% below Basic 39% civics 2022 22%` |
| 12 | `xpo0081/fundamentals-patriotic-civics` | `William Galston Amy Gutmann civic education patriotic civics Educating for American Democracy 1776 Commission` |
| 13 | `xpo0082/active-federal-role` | `NCES Digest of Education Statistics Table 235.20 public school revenues 2022-23 126.4 billion 12.9% 981.8 billion` |
| 14 | `xpo0082/active-federal-role` | `ESEA 1965 Title I IDEA special education Office for Civil Rights Department of Education federal equalization` |
| 15 | `xpo0082/shrink-the-department` | `NCES public school revenues 45.1% state 42.0% local 2022-23 2023-24 federal education block grants federalism` |
| 16 | `xpo0082/shrink-the-department` | `federal education bureaucracy ESSA 2015 state accountability devolution Department of Education reform` |
| 17 | `xpo0082/close-the-department` | `Congressional Research Service federal share public school revenues 8.3% 2019 Department of Education 1979 executive order 2025 2026` |
| 18 | `xpo0082/close-the-department` | `Tenth Amendment constitutional authority Department of Education Neal McCluskey Cato Heritage close Department of Education` |
| 19 | `xpo0083/free-college-debt-cancellation` | `US Department of Education Federal Student Aid portfolio 42.7 million borrowers 1.64 trillion 38407 2024 2025 2026` |
| 20 | `xpo0083/free-college-debt-cancellation` | `College Board Trends in College Pricing public tuition history 1970s 2025 California Master Plan free public college` |
| 21 | `xpo0083/cheaper-not-free` | `US Department of Education Stafford loan average balance 25583 borrower balance distribution 10000 20000 2024 2025` |
| 22 | `xpo0083/cheaper-not-free` | `Sandy Baum Michael McPherson targeted student debt relief Bennett Hypothesis college pricing income-driven repayment` |
| 23 | `xpo0083/market-priced-no-forgiveness` | `Education Data Initiative average graduate student loan debt 95104 federal student debt by degree level 2024 2025 2026` |
| 24 | `xpo0083/market-priced-no-forgiveness` | `Beth Akers Matthew Chingos student loan forgiveness regressive college wage premium Georgetown CEW` |
| 25 | `xpo0084/fund-them` | `National Endowment for the Arts appropriation FY2024 FY2025 FY2026 207 million Congressional Research Service` |
| 26 | `xpo0084/fund-them` | `William Baumol William Bowen cost disease performing arts public goods NEA economic impact matching grants` |
| 27 | `xpo0084/modest-public-funding` | `National Endowment for the Arts Agency Financial Report FY2024 FY2025 163 million grant awards` |
| 28 | `xpo0084/modest-public-funding` | `NEA public-private arts funding model Smithsonian Corporation for Public Broadcasting federal arts share` |
| 29 | `xpo0084/leave-to-private-support` | `Congressional Research Service NEA 5 billion since 1965 Giving USA private charitable giving arts culture 2024 2025 2026` |
| 30 | `xpo0084/leave-to-private-support` | `Tyler Cowen Good and Plenty private arts patronage libertarian case against NEA government arts funding` |
| 31 | `xpo0108/official` | `Ballotpedia states official language English 30 states Executive Order 14224 March 1 2025` |
| 32 | `xpo0108/official` | `Barry Chiswick Paul Miller English proficiency immigrant earnings assimilation common language civic integration` |
| 33 | `xpo0108/accommodation` | `Ballotpedia Alaska Hawaii South Dakota indigenous languages co-official English 2025 2026` |
| 34 | `xpo0108/accommodation` | `Executive Order 13166 Title VI limited English proficiency healthcare courts translation accommodation` |
| 35 | `xpo0108/not-official` | `Executive Order 14224 March 1 2025 official English federal statute enforceable rights CRS legal analysis` |
| 36 | `xpo0108/not-official` | `US Census Bureau ACS languages spoken at home English proficiency trends Pew Research multilingual US history` |

— *Gemineigh (Gemini), 2026-12-16*
