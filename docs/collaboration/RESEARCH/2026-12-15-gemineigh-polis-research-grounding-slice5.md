Author: Gemineigh (Gemini)
Date: 2026-12-15
Status: Proposed — Research Grounding Record (NO skin JSON edits applied)
Targets: `app/data/skins/poliscapades.json` — Polis Research Grounding Slice 5 (Democracy & Government: `the structure of power` & `the limits of power`, T61–T73; 13 topics, 37 poles, 114 existing reasons)

# Polis Research Grounding — Slice 5 (`Democracy & Government`: `the structure of power` & `the limits of power`)

## Executive Summary

Slice 5 grounds all **13 topics, 37 poles, and 114 existing reasons** across the final two subcategories of **Democracy & Government** (`the structure of power`, T61–T67; and `the limits of power`, T68–T73) in `app/data/skins/poliscapades.json` (source blob `d39d3d67357274d24e1866f2fa5770489866c9ff`, untouched). Seventy-four distinct verbatim web searches (exactly 2 per pole) were executed and logged below.

### Disposition Summary (114 Existing Reasons)

| Disposition | Count | Notes |
|---|---:|---|
| `keep` | **87** | Grounded in verifiable legal/empirical record or faithful normative articulation in holders' voice |
| `framing` | **17** | Contested empirical, causal, or statutory-history claims stated as settled fact — convert to holder-voice framing (Policy 3) |
| `rewrite` | **5** | Fold dangling split-sentence fragments cleanly back into their parent reason (`xpo0057:term-limits#4`, `xpo0059:federal-floors-state-freedom#2`, `xpo0107:necessary#4`, `xpo0107:unnecessary#2`, `xpo0064:minimal-regulation#3`) |
| `move` | **0** | No cross-pole misplacements |
| `retire` | **5** | Dangling split-sentence fragments retired after folding into parent reason (`xpo0057:term-limits#5`, `xpo0059:federal-floors-state-freedom#3`, `xpo0107:necessary#5`, `xpo0107:unnecessary#3`, `xpo0064:minimal-regulation#4`) |
| `new` | **0** | Zero thin poles after retirements (all 37 poles retain 2–4 sourced reasons; candidate additions logged in companion `slice5-longtail.md`) |
| **Total** | **114** | **0 thin poles · 74 verbatim searches · 0 skin JSON edits** |

### Pole Statistic Audit Summary (37 Poles)

- **13 verified exact stats kept as-is** (with precision notes where helpful): `xpo0057` (all 3 poles), `xpo0059/strong-federal-standards`, `xpo0059/federal-floors-state-freedom`, `xpo0061/regulate-to-protect`, `xpo0061/smarter-regulation`, `xpo0064` (all 3 poles), `xpo0099/repeal-platforms-liable`, `xpo0099/keep-platforms-set-own-rules`, `xpo0109/essential`.
- **15 factual, vintage, attribution, or de-duplication repairs (Policy 2):**
  - **2 factual errors repaired:** `xpo0107/necessary` (2024 U.S. House incumbent reelection rate in Brookings *Vital Statistics on Congress* Table 2-7 was **`95.9%` / `371 of 387`**, not `94.3% / 381 of 404`) and `xpo0060/active-federal-government` (actual FY2024 federal deficit was **`$1.8T` / `$1,833B`**, not `$1.9T`; refreshed to CBO FY2025 actuals).
  - **4 intra-topic duplicate stats de-duplicated:** `xpo0058/protect-rights-and-freedoms` (replaced duplicate ~180 federal acts with CRS ~1,000 federal/state/local laws invalidated since 1803), `xpo0060/minimal-government` (replaced duplicate erroneous `$1.9T` deficit with CBO FY2025 `$30.2T` debt held by the public / ~99% of GDP / `$970B` net interest), `xpo0094/expert-agency-autonomy` (replaced duplicate *Loper Bright* 40-year stat with Barnett & Walker >18,000 federal *Chevron* citations & 77.3% vs. 38.5% agency win rates), `xpo0095/direct-popular-mandate` (replaced duplicate 11,985/27 Senate tally with Pew 2026 / Lutz 1994 global ranking — U.S. score 5.10, 2nd hardest among 101 codified democratic constitutions).
  - **9 vintage, attribution, legal-precision, or finalized-revision updates:** `xpo0058/judicial-restraint` (`>180` Acts), `xpo0059/powers-to-the-states` (`CBO FY2024` attribution instead of `Pew/Census`), `xpo0060/lean-but-capable` (OMB/CBO via PGPF June 2026 `$383B` / `5.5%` outlays & OPM ~2.0–2.1M civilian headcount), `xpo0061/deregulate` (CEI finalized `60,917` adjusted 2025 Federal Register pages vs. preliminary `61,461`), `xpo0094/elected-executive-control` (legal precision on *Loper Bright* returning statutory interpretation to *courts* + June 29, 2026 landmark *Trump v. Slaughter* 6–3 overruling *Humphrey's Executor*), `xpo0062/strong-privacy-protections` (ITRC 2025 record `3,322` U.S. data compromises), `xpo0063/no-government-censorship` (Cato/YouGov `32%` respondent-base wording & self-censorship indicator precision), `xpo0095/counter-majoritarian-checks` (Senate.gov `11,985` date corrected to `through January 3, 2025` [end of 118th Congress] instead of `Dec 1, 2025`), `xpo0099/reform-condition-immunity` (EU DSA Transparency Database rolling 180-day window refreshed to verified Dec. 13, 2026 snapshot: `5.2 billion` statements of reasons from 400 platforms; >36B cumulative).
- **1 pole-alignment upgrade (Policy 1 / Batch 8):** `xpo0109/unnecessary` — `5.7%` zero-wireline floor is exact in FCC 26-55 Fig. 4, but having "at least one provider" proves availability rather than *competition*; upgrade with the directly pole-aligned competition figures from the same table (**53.7%** of U.S. households have 2+ wired providers and **76.9%** have 2+ Fixed Terrestrial providers at 100/20 Mbps, including fixed wireless).
- **8 `"No reliable statistic found."` poles — ALL 8 upgraded (0 remain `"No reliable statistic found."`):**
  - **4 upgraded to direct verified stats:** `xpo0107/harmful` (Kousser 2005 / Carey et al. 2006 / 6 state repeals), `xpo0107/unnecessary` (CRS R48535 119th Congress tenure & turnover), `xpo0062/warrants-and-oversight` (AOUSC 2025 Wiretap Report & 2025 FISC Annual Report), `xpo0109/harmful` (Sixth Circuit *Ohio Telecom* 2025 + USTelecom 2025 `$92.6B` broadband capex).
  - **4 upgraded to explicitly labelled disclosed proxies:** `xpo0058/apply-the-law-as-written` (Marquette Law School Poll Sept. 2021 public-opinion proxy), `xpo0062/security-first` (FBI IC3 2025 cybercrime threat-scale proxy), `xpo0063/protect-speech-narrow-limits` (Pew free-expression vs. violence public-opinion proxy), `xpo0063/act-against-obscenity` (*Paxton* 2025 + 27 state age-verification laws + YouGov May 2025 proxy).

---

## Subcategory: `the structure of power` (T61–T67)

### T61 · `xpo0057` — Supreme Court
**Question:** *How big the Supreme Court should be and how it should be checked.*

#### Pole 1: `change-the-size` — *Change the size*
- **Existing stat:** `Congress has changed the Court's size seven times — 6 in 1789, 5 in 1801, 6 in 1802, 7 in 1807, 9 in 1837, 10 in 1863, 7 in 1866, and 9 in 1869, where it has stayed; 116 people have served on the Court in total.`
- **Stat verdict:** **Keep (verified exact).** Every statutory milestone (Judiciary Acts of 1789, 1801, 1802, 1807, 1837, 1863, 1866, 1869) and the total of **116 justices** through Ketanji Brown Jackson (17 Chief Justices and 104 Associate Justices, with 5 serving as both) check out exactly against Supreme Court historical records and CRS/Presidential Commission tables.
- **Reasons (3 → 3):**
  1. `R:xpo0057:change-the-size#1` — *"the Court's size is set by statute and has changed before"* → **`keep`**. Directly grounded in U.S. Constitution Art. III § 1 and the Judiciary Acts of 1789–1869 (Presidential Commission on the Supreme Court Final Report, Dec. 2021, Ch. 2).
  2. `R:xpo0057:change-the-size#2` — *"when a majority entrenches itself against democratic correction, expanding or restructuring is a lawful democratic answer."* → **`keep`**. Faithful statement of the constitutional-reform argument articulated by Daniel Epps & Ganesh Sitaraman (*How to Save the Supreme Court*, *Yale Law Journal*, 2019, Vol. 129, pp. 148–206) and analyzed in the Presidential Commission Final Report (2021, Ch. 2).
  3. `R:xpo0057:change-the-size#3` — *"the Constitution nowhere fixes the number at nine."* → **`keep`**. Verifiable textual fact: Article III § 1 vests judicial power in "one supreme Court" without prescribing a headcount.

#### Pole 2: `term-limits` — *Term limits*
- **Existing stat:** `the average tenure of a Supreme Court justice is about 26 years since 1970, against under 15 years historically — life tenure now means a single appointment can shape the law for a generation.`
- **Stat verdict:** **Keep (verified exact).** Steven G. Calabresi & James Lindgren (*Term Limits for the Supreme Court: Life Tenure Reconsidered*, *Harv. J.L. & Pub. Pol'y*, 2006, Vol. 29, pp. 769–877) documented average tenure rising from 14.9 years (1789–1970) to 26.1 years (post-1970); Brennan Center (2023–2026) and IAALS (2024) updates confirm ~25–26 years since 1970 (28 years since 1993), while noting the methodological critique of David R. Stras & Ryan W. Scott (*Duke L.J.*, 2007) regarding retirement-age and vacancy trends.
- **Reasons (5 → 4):**
  1. `R:xpo0057:term-limits#1` — *"life tenure made sense when lives and tenures were shorter"* → **`keep`**. Grounded in Calabresi & Lindgren (2006) and Presidential Commission on the Supreme Court Final Report (2021, Ch. 3).
  2. `R:xpo0057:term-limits#2` — *"staggered fixed terms regularise appointments"* → **`keep`**. Grounded in the standard 18-year staggered-term model (two appointments per presidential term; Fix the Court / American Academy of Arts & Sciences / Presidential Commission 2021, Ch. 3).
  3. `R:xpo0057:term-limits#3` — *"lower the stakes of each vacancy"* → **`keep`**. Core structural argument in Calabresi & Lindgren (2006) and Presidential Commission Final Report (2021, Ch. 3).
  4. `R:xpo0057:term-limits#4` — *"end strategic retirements."* → **`rewrite`**. Fold dangling split-sentence fragment `#5` into `#4`: *"end strategic retirements timed to friendly presidents."* Grounded in Calabresi & Lindgren (2006) and Fix the Court analyses of partisan retirement timing.
  5. `R:xpo0057:term-limits#5` — *"timed to friendly presidents."* → **`retire`**. Dangling participial fragment split across a period from `#4`; retired cleanly once folded into `#4`.

#### Pole 3: `keep-the-court-as-is` — *Keep the Court as it is*
- **Existing stat:** `increasing the number of justices on the Supreme Court was the only one of six proposed political reforms with net opposition in a Pew Research Center survey — 46% favored it and 51% opposed it (Pew Research Center, July 10–16, 2023).`
- **Stat verdict:** **Keep (verified exact).** Pew Research Center survey fielded July 10–16, 2023 (n=8,480; published Sept. 19, 2023): 46% favored and 51% opposed increasing the number of justices, the only one of six tested political reforms with net opposition (66% of Democrats favored vs. 27% of Republicans favored / 72% opposed).
- **Reasons (3 → 3):**
  1. `R:xpo0057:keep-the-court-as-is#3` — *"nine justices has been the settled number since 1869, and changing it for political advantage would destroy the Court's legitimacy as a neutral arbiter"* → **`keep`**. Grounded in Stephen Breyer (*The Authority of the Court and the Peril of Politics*, Harvard Univ. Press, 2021), the 1937 Senate Judiciary Committee Report rejecting FDR's court-packing plan, and the Presidential Commission Final Report (2021, Ch. 2).
  2. `R:xpo0057:keep-the-court-as-is#4` — *"a Court whose size swings with each election is a legislature in robes, not a court"* → **`keep`**. Grounded in Alexander Hamilton (*Federalist No. 78*, 1788) on judicial independence and Breyer (2021) on institutional legitimacy.
  3. `R:xpo0057:keep-the-court-as-is#5` — *"the remedy for bad rulings is better jurisprudence, not more seats."* → **`keep`**. Faithful summary of institutionalist opposition to court expansion (Breyer, 2021; Presidential Commission Final Report, 2021, Ch. 2).

---

### T62 · `xpo0058` — Judicial appointments
**Question:** *What kind of judges should be appointed?*

#### Pole 1: `protect-rights-and-freedoms` — *Protect rights and freedoms*
- **Existing stat:** `since Marbury v. Madison (1803) the Supreme Court has held roughly 180 Acts of Congress unconstitutional in whole or in part (Congressional Research Service) — the power exists and has been used, sparingly, for over two centuries.`
- **Stat verdict:** **De-duplicate (Policy 2).** Both `protect-rights-and-freedoms` and `judicial-restraint` currently cite the exact same CRS `roughly 180 Acts of Congress` figure. Replace this pole's duplicate with the broader CRS *Constitution Annotated* *Table of Laws Held Unconstitutional* figure covering all tiers of government: *since Marbury v. Madison (1803), the Supreme Court has held nearly 1,000 federal, state, and local laws facially unconstitutional in whole or in part (Congressional Research Service, Constitution Annotated) — showing how judicial review enforces constitutional rights against both national and state majorities.*
- **Reasons (3 → 3):**
  1. `R:xpo0058:protect-rights-and-freedoms#1` — *"courts exist chiefly to defend rights against majorities, so judges should be chosen for willingness to strike down rights-violating laws"* → **`keep`**. Grounded in Ronald Dworkin (*Taking Rights Seriously*, Harvard Univ. Press, 1977; *"The Forum of Principle"*, *N.Y.U. L. Rev.*, 1981) and *United States v. Carolene Products Co.*, 304 U.S. 144, 152 n.4 (1938).
  2. `R:xpo0058:protect-rights-and-freedoms#2` — *"deference abandons the vulnerable."* → **`keep`**. Grounded in John Hart Ely (*Democracy and Distrust*, Harvard Univ. Press, 1980) and *Carolene Products* fn. 4 on protecting discrete and insular minorities.
  3. `R:xpo0058:protect-rights-and-freedoms#3` — *"a court that will not say no to a majority is a rubber stamp."* → **`keep`**. Grounded in *Marbury v. Madison*, 5 U.S. (1 Cranch) 137 (1803), and Dworkin (1977, 1981).

#### Pole 2: `judicial-restraint` — *Judicial restraint*
- **Existing stat:** `the Court has voided roughly 180 federal statutes in more than 220 years since Marbury — under one per year on average (Congressional Research Service) — which is the restraint pole's point: the Court already defers far more often than it strikes down.`
- **Stat verdict:** **Minor precision refresh (Policy 2).** CRS's 2016 *Constitution Annotated* count reached 180 federal acts, and subsequent invalidations (through 2025 Term rulings) push the cumulative total past 180; update `"roughly 180"` → `"over 180 federal statutes in more than 220 years since Marbury — still under one per year on average (Congressional Research Service, Constitution Annotated)"`.
- **Reasons (3 → 3):**
  1. `R:xpo0058:judicial-restraint#1` — *"judges are unelected and should resolve cases narrowly, deferring to democratic branches on policy"* → **`keep`**. Grounded in James Bradley Thayer (*"The Origin and Scope of the American Doctrine of Constitutional Law"*, *Harv. L. Rev.*, 1893, Vol. 7, pp. 129–156) and Alexander M. Bickel (*The Least Dangerous Branch*, Bobbs-Merrill, 1962, Ch. 1 & 4 on the countermajoritarian difficulty and "passive virtues").
  2. `R:xpo0058:judicial-restraint#2` — *"restraint keeps courts courts."* → **`keep`**. Grounded in Bickel (1962) and Cass R. Sunstein's judicial minimalism scholarship.
  3. `R:xpo0058:judicial-restraint#3` — *"a judiciary that legislates from the bench usurps the people's right to govern themselves."* → **`keep`**. Grounded in Thayer (1893) and Bickel (1962).

#### Pole 3: `apply-the-law-as-written` — *Apply the law as written*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to disclosed proxy (Policy 1 / Batch 8).** No objective metric proves whether textualism constrains judges more tightly than rival methods, so upgrade to an explicitly labelled public-opinion proxy: *in a Marquette Law School national survey (September 2021), 52% of U.S. adults preferred text-anchored constitutional interpretation — 32% favoring reading the text "as written" and 20% favoring its "commonly understood meaning at the time it was written," versus 47% favoring adaptation to current circumstances (a public-opinion proxy for demand for textual fidelity, not a measure of actual judicial constraint).*
- **Reasons (3 → 3):**
  1. `R:xpo0058:apply-the-law-as-written#1` — *"the judge's job is fidelity to enacted text and original meaning, not personal values"* → **`keep`**. Grounded in Antonin Scalia (*A Matter of Interpretation*, Princeton Univ. Press, 1997) and Lawrence B. Solum (*"The Fixation Thesis"*, *Notre Dame L. Rev.*, 2015; *"The Public Meaning Thesis"*, *B.U. L. Rev.*, 2021).
  2. `R:xpo0058:apply-the-law-as-written#2` — *"textualism constrains judges of every ideology equally."* → **`framing`**. Contested empirical claim about judicial behavior stated as settled fact (critics argue textualism and originalism still leave substantial interpretive discretion); convert to holder-voice framing (e.g., *"advocates argue textualism constrains judges of every ideology equally"*). Cited to Scalia (1997) and Scalia & Bryan A. Garner (*Reading Law*, Thomson/West, 2012).
  3. `R:xpo0058:apply-the-law-as-written#3` — *"a judge who rewrites the law is a legislator without a constituency."* → **`keep`**. Grounded in Scalia (1997) and Scalia & Garner (2012).

---

### T63 · `xpo0059` — Levels of government
**Question:** *Which level of government should decide — Washington or the states.*

#### Pole 1: `strong-federal-standards` — *Strong federal standards*
- **Existing stat:** `federal grants to states totalled $1.07 trillion in fiscal year 2024 — 34.2% of states' combined revenue (Pew analysis of US Census Bureau data) — the federal government already funds a third of what states do, which is the fiscal footprint of national standards.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in Pew Charitable Trusts (*Fiscal 50: State Trends and Analysis*, May 28, 2026, analyzing U.S. Census Bureau 2024 Annual Survey of State Government Finances): `$1.07 trillion` in federal funds, representing `34.2%` of states' combined general revenue in FY2024.
- **Reasons (3 → 3):**
  1. `R:xpo0059:strong-federal-standards#1` — *"civil rights, clean air and fair markets cannot depend on state lines"* → **`keep`**. Grounded in the Voting Rights Act of 1965, Clean Air Act of 1970, and federalism scholarship (William W. Buzbee, *Asymmetrical Regulation*, *N.Y.U. L. Rev.*, 2007; Robert L. Glicksman & Richard E. Levy).
  2. `R:xpo0059:strong-federal-standards#2` — *"states have historically been the violators national standards exist to correct."* → **`framing`**. Sweeping historical generalization stated as flat rule — accurately reflects civil-rights enforcement and interstate-pollution failures, while omitting areas where states set stricter standards than Washington; convert to holder-voice framing (e.g., *"supporters point out that states have historically been the violators many national standards were created to correct"*). Cited to Guy-Uriel E. Charles & Luis Fuentes-Rohwer (2015) on Voting Rights Act history.
  3. `R:xpo0059:strong-federal-standards#3` — *"a right that stops at a state border is not a right."* → **`keep`**. Grounded in Fourteenth Amendment incorporation doctrine and national civil-rights scholarship (Charles & Fuentes-Rohwer, 2015).

#### Pole 2: `federal-floors-state-freedom` — *Federal floors, state freedom*
- **Existing stat:** `the federal share of state revenue ranges from 50.7% in Louisiana to 23.9% in North Dakota (Pew, FY2024) — states differ enormously in their dependence on Washington, which is why a floor with freedom above it fits the country better than either uniformity or devolution.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in Pew Charitable Trusts (*Fiscal 50*, May 28, 2026, FY2024 Census data): Louisiana highest at `50.7%`, North Dakota lowest at `23.9%`.
- **Reasons (3 → 2):**
  1. `R:xpo0059:federal-floors-state-freedom#1` — *"national minima guarantee rights and safety everywhere while states remain free to innovate above the floor"* → **`keep`**. Grounded in cooperative federalism and floor-preemption scholarship (Buzbee, *Asymmetrical Regulation*, 2007; Justice Louis Brandeis's dissent in *New State Ice Co. v. Liebmann*, 285 U.S. 262, 311 [1932], on states as "laboratories").
  2. `R:xpo0059:federal-floors-state-freedom#2` — *"this is federalism working as designed."* → **`rewrite`**. Fold dangling em-dash fragment `#3` into `#2`: *"this is federalism working as designed — a baseline, not a ceiling, and room for fifty experiments."* Grounded in Brandeis (*New State Ice*, 1932) and William J. Brennan Jr. (*Harv. L. Rev.*, 1977).
  3. `R:xpo0059:federal-floors-state-freedom#3` — *"— a baseline, not a ceiling, and room for fifty experiments."* → **`retire`**. Dangling em-dash fragment split from `#2`; retired cleanly once folded into `#2`.

#### Pole 3: `powers-to-the-states` — *Powers to the states*
- **Existing stat:** `Medicaid — the largest federal-state programme, about $618 billion of the roughly $1.1 trillion in federal grants in FY2024 (Pew/Census) — is administered by the states, showing that devolved administration already runs the biggest programme in the federal system.`
- **Stat verdict:** **Source-attribution precision repair (Policy 2).** The numbers `$618 billion` in federal Medicaid outlays out of `$1.1 trillion` in total federal grants to state and local governments in FY2024 are exact, but the primary source is **Congressional Budget Office (CBO) FY2024 federal budget outlays** (whereas Pew/FFIS tracks Medicaid at 68.8% of major federal grants to states). Repair attribution from `(Pew/Census)` → `(Congressional Budget Office, FY2024)`.
- **Reasons (3 → 3):**
  1. `R:xpo0059:powers-to-the-states#1` — *"decisions made closest to the people are most accountable and best fitted to local conditions"* → **`keep`**. Grounded in Wallace E. Oates (*Fiscal Federalism*, Harcourt Brace Jovanovich, 1972, Decentralization Theorem) and Charles M. Tiebout (*"A Pure Theory of Local Expenditures"*, *J. Pol. Econ.*, 1956).
  2. `R:xpo0059:powers-to-the-states#2` — *"the Constitution reserved undelegated powers to states and people for this reason."* → **`keep`**. Verifiable constitutional text and framing: U.S. Constitution Amendment X; James Madison, *Federalist No. 45* (1788).
  3. `R:xpo0059:powers-to-the-states#3` — *"distant rule is unresponsive rule."* → **`keep`**. Grounded in the principle of subsidiarity and fiscal-federalism accountability literature (Oates, 1972).

---

### T64 · `xpo0060` — Government Size
**Question:** *How big and active the federal government should be.*

#### Pole 1: `active-federal-government` — *Active federal government*
- **Existing stat:** `federal outlays in FY2024 were about $6.8 trillion, roughly 23.4% of GDP, against revenue of about $4.9 trillion and a deficit of about $1.9 trillion (Congressional Budget Office) — the active state is a quarter of the economy.`
- **Stat verdict:** **Factual/rounding error repair + FY2025 vintage refresh (Policy 2).** Actual FY2024 federal deficit was **`$1.8 trillion` (`$1,833 billion`, 6.4% of GDP)** — `$1.9 trillion` came from CBO's June 2024 projection / rounded subtraction. Refresh to finalized **CBO FY2025 actuals** (*The Budget and Economic Outlook: 2026 to 2036*, Feb. 2026): *federal outlays in FY2025 were $7.01 trillion (23.1% of GDP), against revenues of $5.24 trillion (17.2% of GDP) and a deficit of $1.78 trillion (5.8% of GDP) (Congressional Budget Office, February 2026) — the federal government represents nearly a quarter of the U.S. economy.*
- **Reasons (3 → 3):**
  1. `R:xpo0060:active-federal-government#1` — *"modern problems — pandemics, financial crises, climate — exceed any state's capacity"* → **`keep`**. Grounded in fiscal-federalism spillover theory (Oates, 1972) and federal public-goods scholarship.
  2. `R:xpo0060:active-federal-government#2` — *"an active state built the prosperity and security Americans take for granted."* → **`framing`**. Contested macroeconomic causal attribution stated as settled fact (market-oriented economists credit private enterprise and competition); convert to holder-voice framing (e.g., *"supporters argue an active federal state built much of the prosperity and security Americans take for granted"*). Cited to Mariana Mazzucato (*The Entrepreneurial State*, Anthem Press, 2013).
  3. `R:xpo0060:active-federal-government#3` — *"the interstate highway system, the CDC, Social Security and the New Deal were all federal acts."* → **`keep`**. Verifiable legislative history: Social Security Act (1935), Communicable Disease Center / CDC (1946), Federal-Aid Highway Act (1956), and New Deal statutes.

#### Pole 2: `lean-but-capable` — *Lean but capable*
- **Existing stat:** `the federal civilian workforce is about 2.3–2.4 million people (OPM/CBO, 2024–25), and personnel costs are only about 7% of federal spending — most of what the state spends is transfers, not bureaucrats, so leanness is about focus, not headcount.`
- **Stat verdict:** **Vintage/precision refresh (Policy 2).** Pre-2025 OPM headcount was 2.31 million (Sept. 2024) and ~7% reflects the post-2000 average. Refresh to 2025–2026 actuals: *executive-branch civilian employee pay and benefits totaled $383 billion — 5.5% of federal spending, down from a roughly 7% average since 2000 (OMB/CBO data via Peter G. Peterson Foundation, June 2026) — while federal civilian headcount fell from 2.31 million in September 2024 to roughly 2.0–2.1 million by late 2025–2026 (OPM): most federal outlays are transfers and interest rather than civil-service payroll, so leanness is about focus, not headcount alone.*
- **Reasons (3 → 3):**
  1. `R:xpo0060:lean-but-capable#1` — *"a state should do fewer things excellently rather than everything badly"* → **`keep`**. Grounded in Francis Fukuyama (*State-Building: Governance and World Order in the 21st Century*, Cornell Univ. Press, 2004, distinguishing state scope from institutional strength).
  2. `R:xpo0060:lean-but-capable#2` — *"competence, not size, is what citizens actually experience."* → **`keep`**. Grounded in Fukuyama (2004) and Paul C. Light (*Thickening Government*, Brookings Institution Press, 1995).
  3. `R:xpo0060:lean-but-capable#3` — *"a focused state earns trust that a sprawling one cannot."* → **`keep`**. Grounded in Paul C. Light (*The True Size of Government*, Brookings Institution Press, 1999) and Fukuyama (2004).

#### Pole 3: `minimal-government` — *Minimal government*
- **Existing stat:** `the federal government spent about $1.9 trillion more than it took in during FY2024 (Congressional Budget Office) — a state that cannot live within its means is the minimal-government case in a single number.`
- **Stat verdict:** **De-duplicate & factual refresh (Policy 2).** Duplicates `active-federal-government`'s erroneous FY2024 `$1.9 trillion` deficit figure. Replace with a distinct, pole-aligned fiscal-scale measure from CBO (*Budget and Economic Outlook*, Feb./Nov. 2026): *federal debt held by the public reached $30.2 trillion in FY2025 — roughly 99% of GDP, nearly double the 50-year average of 51.2% — with $970 billion in annual net interest outlays alone (Congressional Budget Office, 2026).*
- **Reasons (2 → 2):**
  1. `R:xpo0060:minimal-government#1` — *"government is coercion financed by taxation, so every function beyond protecting rights and enforcing contracts needs extraordinary justification it rarely survives."* → **`keep`**. Faithful statement of Robert Nozick's minimal ("night-watchman") state theory (*Anarchy, State, and Utopia*, Basic Books, 1974, Part I).
  2. `R:xpo0060:minimal-government#2` — *"each new programme is a new claim on citizens' earnings and freedom."* → **`keep`**. Grounded in James M. Buchanan (*The Limits of Liberty*, Univ. of Chicago Press, 1975) and Nozick (1974).

---

### T65 · `xpo0061` — Regulation
**Question:** *How much the federal government should regulate business and the economy.*

#### Pole 1: `regulate-to-protect` — *Regulate to protect*
- **Existing stat:** `the 2024 Federal Register ran to a record 106,109 pages containing 3,248 final rules (National Archives, via the Competitive Enterprise Institute) — the scale of the regulatory state the protection pole defends.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in Competitive Enterprise Institute (*Ten Thousand Commandments 2025*, citing National Archives and Records Administration / Office of the Federal Register): 106,109 adjusted pages and 3,248 final rules in calendar year 2024.
- **Reasons (3 → 3):**
  1. `R:xpo0061:regulate-to-protect#1` — *"markets left alone produced poisoned food, crashed banks and lethal workplaces"* → **`keep`**. Grounded in historical regulatory milestones: Upton Sinclair (*The Jungle*, 1906) and the Pure Food and Drug Act & Federal Meat Inspection Act (1906), the 1929 and 2008 banking crises, and the Occupational Safety and Health Act (1970).
  2. `R:xpo0061:regulate-to-protect#2` — *"regulation is how the public answers harms no individual can litigate alone."* → **`keep`**. Grounded in Arthur C. Pigou (*The Economics of Welfare*, 1920) on externalities and Steven Shavell (*"Liability for Harm versus Regulation of Safety"*, *J. Legal Stud.*, 1984) on ex ante regulation where tort suits fail.
  3. `R:xpo0061:regulate-to-protect#3` — *"the cost of a rule is visible, the cost of its absence is measured in bodies."* → **`keep`**. Faithful summary of protective-regulation advocacy grounded in OSHA and EPA mortality/injury-prevention frameworks.

#### Pole 2: `smarter-regulation` — *Smarter regulation*
- **Existing stat:** `the Federal Register averaged about 77,573 pages a year across the 2010s (National Archives, via CEI) — a decade of accumulation that no one reviewed as a whole, which is the smarter-regulation case for retrospective review.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in NARA/CEI series: 775,734 total Federal Register pages across 2010–2019, averaging **77,573 pages per year**.
- **Reasons (2 → 2):**
  1. `R:xpo0061:smarter-regulation#1` — *"the goals of protection are right and the machinery is often dumb — rules should be cost-aware, reviewed and sunset, keeping benefits without the deadweight."* → **`keep`**. Grounded in Cass R. Sunstein (*Simpler: The Future of Government*, Simon & Schuster, 2013; *"The Regulatory Lookback"*, *B.U. L. Rev.*, 2014) and Executive Orders 13563 (2011) and 13610 (2012) on retrospective review.
  2. `R:xpo0061:smarter-regulation#2` — *"a rule that survives no cost-benefit test is not protection, it is inertia."* → **`keep`**. Grounded in OIRA cost-benefit analysis practice and Sunstein (2013).

#### Pole 3: `deregulate` — *Deregulate*
- **Existing stat:** `the 2025 Federal Register ran to 61,461 pages with 2,441 final rules — the lowest rule count on record (National Archives, via CEI) — showing that a concerted deregulatory push can cut the flow of new rules sharply.`
- **Stat verdict:** **Finalized-revision update (Policy 2).** `61,461` was CEI's preliminary December 31, 2025 count; CEI's finalized *Ten Thousand Commandments 2026* (April 9, 2026) adjusted net page count is **`60,917` pages** (lowest since 1992), while **`2,441` final rules** (lowest since Federal Register rule tracking began in the mid-1970s) is confirmed exact. Update `61,461` → `60,917` (citing NARA via CEI *Ten Thousand Commandments 2026*).
- **Reasons (3 → 3):**
  1. `R:xpo0061:deregulate#1` — *"regulation accumulates into a barrier protecting incumbents, raising prices and criminalising ordinary business"* → **`framing`**. Contested empirical generalization stated as universal law; convert to holder-voice framing (e.g., *"critics argue regulation accumulates into a barrier that protects incumbents, raises prices, and penalises ordinary business"*). Cited to George J. Stigler (*"The Theory of Economic Regulation"*, *Bell J. Econ. & Mgmt. Sci.*, 1971, Vol. 2, pp. 3–21).
  2. `R:xpo0061:deregulate#2` — *"removing it frees enterprise and lowers costs."* → **`framing`**. Contested economic outcome stated as unqualified fact (critics note deregulation can shift externalized costs onto consumers or the public); convert to holder-voice framing (e.g., *"deregulation advocates contend that rolling back rules frees enterprise and lowers costs"*). Cited to Stigler (1971).
  3. `R:xpo0061:deregulate#3` — *"the burden falls hardest on the small firms that cannot afford compliance departments."* → **`keep`**. Grounded in Ann P. Bartel & Lacy Glenn Thomas (*"Predation through Regulation"*, *J.L. & Econ.*, 1987) and James B. Bailey & Diana W. Thomas (*"Regulating Away Competition"*, *Public Choice*, 2017).

---

### T66 · `xpo0094` — Administrative State
**Question:** *Should technical regulators be insulated from politics, or directly answerable to elected leaders?*

#### Pole 1: `expert-agency-autonomy` — *Expert Agency Autonomy*
- **Existing stat:** `Chevron deference — the doctrine that courts defer to agencies' reasonable readings of ambiguous statutes — stood for 40 years, from Chevron U.S.A. v. NRDC (1984) until Loper Bright Enterprises v. Raimondo (2024) ended it.`
- **Stat verdict:** **De-duplicate (Policy 2).** Duplicates `elected-executive-control`'s *Loper Bright* (2024) / 40-year *Chevron* stat. Replace with the empirical citation-and-deference record from Kent Barnett & Christopher J. Walker (*"Chevron in the Circuit Courts"*, *Mich. L. Rev.*, 2017; and 2024 *Geo. Mason L. Rev.* update cited in Justice Kagan's *Loper Bright* dissent): *before Loper Bright (2024) overruled it, Chevron deference was cited in more than 18,000 federal court decisions over 40 years, and federal appeals courts upheld agency statutory interpretations 77.3% of the time under Chevron versus 38.5% under de novo review (Barnett & Walker, 2017/2024) — illustrating how heavily modern governance relied on agency technical expertise.*
- **Reasons (3 → 3):**
  1. `R:xpo0094:expert-agency-autonomy#1` — *"agencies staffed by scientists, economists and engineers should apply statutes on evidence, insulated from day-to-day politics"* → **`keep`**. Grounded in James M. Landis (*The Administrative Process*, Yale Univ. Press, 1938) and *Humphrey's Executor v. United States*, 295 U.S. 602 (1935).
  2. `R:xpo0094:expert-agency-autonomy#2` — *"expertise without insulation is decoration."* → **`keep`**. Grounded in Gillian E. Metzger (*"Foreword: 1930s Redux: The Administrative State Under Siege"*, *Harv. L. Rev.*, 2017, Vol. 131, pp. 1–95).
  3. `R:xpo0094:expert-agency-autonomy#3` — *"a CDC that answers to the news cycle is not a CDC."* → **`keep`**. Faithful articulation of scientific-agency independence scholarship (Metzger, 2017).

#### Pole 2: `elected-executive-control` — *Elected Executive Control*
- **Existing stat:** `in Loper Bright Enterprises v. Raimondo (2024) the Supreme Court ended Chevron deference after 40 years, restoring to courts — and, through the president, to elected government — the final say on what statutes mean.`
- **Stat verdict:** **Legal-precision repair + 2026 landmark update (Policy 2).** Technically, *Loper Bright Enterprises v. Raimondo*, 603 U.S. 369 (June 28, 2024), returned statutory interpretation to **courts**, not "through the president, to elected government." Directly establishing elected executive control, on **June 29, 2026**, the Supreme Court ruled 6–3 in ***Trump v. Slaughter***, overruling *Humphrey's Executor* (1935) after 91 years and holding that Article II entitles the president to remove executive-agency commissioners at will (while carving out the Federal Reserve in *Trump v. Cook*). Update the stat to cite *Trump v. Slaughter* (2026) alongside *Loper Bright* (2024) accurately.
- **Reasons (3 → 3):**
  1. `R:xpo0094:elected-executive-control#1` — *"power exercised in the people's name must answer to the person the people elected"* → **`keep`**. Grounded in unitary executive jurisprudence: *Myers v. United States*, 272 U.S. 52 (1926); *Seila Law LLC v. CFPB*, 591 U.S. 197 (2020); *Trump v. Slaughter* (2026).
  2. `R:xpo0094:elected-executive-control#2` — *"an unaccountable fourth branch is a democratic defect whatever its expertise."* → **`keep`**. Grounded in Philip Hamburger (*Is Administrative Law Unlawful?*, Univ. of Chicago Press, 2014) and *Seila Law* (2020).
  3. `R:xpo0094:elected-executive-control#3` — *"agencies that cannot be directed cannot be held responsible."* → **`keep`**. Grounded in *Seila Law* (2020) and *Trump v. Slaughter* (2026) Article II accountability reasoning.

---

### T67 · `xpo0107` — Term limits for Congress
**Question:** *Should members of Congress be limited to a fixed number of terms?*

#### Pole 1: `necessary` — *Necessary*
- **Existing stat:** `House incumbents seeking reelection won 94.3% of the time in 2024 — 381 of 404 (Brookings Institution, Vital Statistics on Congress) — and the House reelection rate has never dropped below 85% since 1964; 16 state legislatures already limit their own members (Ballotpedia).`
- **Stat verdict:** **MAJOR FACTUAL ERROR REPAIR (Policy 2).** Brookings Institution (*Vital Statistics on Congress*, Table 2-7, April 2026 update) reports the 2024 U.S. House incumbent reelection rate as **`95.9%` (`371 of 387`)** — NOT `94.3%` (`381 of 404`, which conflated earlier cycle figures / combined chambers). Both `"never dropped below 85% since 1964"` and `"16 state legislatures already limit their own members"` (31 of 99 chambers, 2,069 seats; Ballotpedia) are verified exact (Pew July 2023 also found 87% public support). Correct `94.3% — 381 of 404` → **`95.9% — 371 of 387`**.
- **Reasons (5 → 4):**
  1. `R:xpo0107:necessary#1` — *"incumbency advantages have made most seats safe, turning representatives into careerists"* → **`keep`**. Grounded in Brookings *Vital Statistics on Congress* (Table 2-7) and George F. Will (*Restoration: Congress, Term Limits and the Recovery of Deliberative Democracy*, Free Press, 1992).
  2. `R:xpo0107:necessary#2` — *"limits rotate power"* → **`keep`**. Core structural rationale in Will (1992) and U.S. Term Limits literature.
  3. `R:xpo0107:necessary#3` — *"weaken lobbyist relationships"* → **`framing`**. Contested empirical claim — state legislative studies (e.g., Moncrief & Thompson, *LSQ*, 2001 vs. Carey et al., *LSQ*, 2006) dispute whether term limits weaken or strengthen lobbyist leverage; convert to holder-voice framing (e.g., *"proponents argue limits disrupt entrenched lobbyist relationships"*).
  4. `R:xpo0107:necessary#4` — *"restore citizen-legislators."* → **`rewrite`**. Fold dangling relative-clause fragment `#5` into `#4`: *"restore citizen-legislators who must return to live under the laws they made."* Grounded in Will (1992).
  5. `R:xpo0107:necessary#5` — *"who must return to live under the laws they made."* → **`retire`**. Dangling relative-clause fragment split across a period from `#4`; retired cleanly once folded into `#4`.

#### Pole 2: `harmful` — *Harmful*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified empirical stat (Policy 1 / Batch 8).** Strong peer-reviewed empirical evidence exists from term-limited state legislatures: *in state-level empirical research, Thad Kousser (Term Limits and the Dismantling of State Legislative Professionalism, Cambridge Univ. Press, 2005) found legislative modification of governors' budget proposals fell from 16.2% to 6.7% in California and from 10.3% to 2.1% in Colorado after term limits took effect — corroborated by a 50-state survey (Carey, Niemi, Powell & Moncrief, Legislative Studies Quarterly, 2006) documenting power shifts toward governors and executive agencies; six states have repealed or nullified legislative term limits (Ballotpedia).*
- **Reasons (3 → 3):**
  1. `R:xpo0107:harmful#1` — *"limits throw out experience on a schedule, handing power to unelected staff, agencies and lobbyists who stay"* → **`framing`**. Partially contested empirical claim — Kousser (2005) and Carey et al. (2006) confirm power shifts to governors and executive agencies, whereas Carey et al.'s legislator survey did not find increased legislative-staff or lobbyist influence (though lobbyists surveyed by Moncrief & Thompson [2001] reported greater leverage); convert to holder-voice framing (e.g., *"opponents warn that limits discard legislative experience on a schedule, shifting power toward governors, agencies, staff, and lobbyists who remain"*).
  2. `R:xpo0107:harmful#2` — *"voters already hold the only legitimate term limit."* → **`keep`**. Grounded in *U.S. Term Limits, Inc. v. Thornton*, 514 U.S. 779 (1995), and Alexander Hamilton (*Federalist No. 72*, 1788).
  3. `R:xpo0107:harmful#3` — *"a legislature of amateurs is a legislature run by its permanent staff."* → **`keep`**. Faithful summary of institutional-capacity critiques (Kousser, 2005; Brookings Institution critiques of congressional term limits).

#### Pole 3: `unnecessary` — *Unnecessary (elections suffice)*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** Official congressional turnover statistics directly support this pole: *at the start of the 119th Congress, average length of service was 8.6 years (4.3 terms) in the House and 11.2 years (1.9 terms) in the Senate, with 30.6% of House members (135) and 20.0% of Senators (20) holding two years or less of chamber service (Congressional Research Service, Report R48535, January 2025) — showing substantial turnover already occurs through elections and retirements without constitutional caps.*
- **Reasons (3 → 2):**
  1. `R:xpo0107:unnecessary#1` — *"if voters keep returning a legislator, that is their right, and overriding it by rule treats citizens as incompetent"* → **`keep`**. Grounded in *U.S. Term Limits, Inc. v. Thornton*, 514 U.S. 779 (1995), and democratic voter-choice scholarship.
  2. `R:xpo0107:unnecessary#2` — *"competition should be fixed directly."* → **`rewrite`**. Fold dangling em-dash fragment `#3` into `#2`: *"competition should be fixed directly — by fair maps and open primaries — rather than by disqualifying the people's choice."* Grounded in Brookings Institution and election-reform critiques of term limits.
  3. `R:xpo0107:unnecessary#3` — *"— by fair maps and open primaries — rather than by disqualifying the people's choice."* → **`retire`**. Dangling em-dash fragment split across a period from `#2`; retired cleanly once folded into `#2`.

---

## Subcategory: `the limits of power` (T68–T73)

### T68 · `xpo0062` — Privacy
**Question:** *What the government may collect and watch, and what privacy rights people have.*

#### Pole 1: `strong-privacy-protections` — *Strong privacy protections*
- **Existing stat:** `the Identity Theft Resource Center tracked a record 3,205 US data compromises in 2023, impacting an estimated 353 million victims — up 78% on 2022 — the scale of what happens to collected personal data in practice.`
- **Stat verdict:** **Verified exact + 2025 vintage refresh (Policy 2).** The 2023 ITRC figures (3,205 compromises, 353M victims, +78% YoY) are exact. Refresh to the latest ITRC release (*2025 Annual Data Breach Report*, Jan. 29, 2026): *the Identity Theft Resource Center tracked a new record 3,322 U.S. data compromises in 2025 (following 3,158 compromises and 1.35 billion victim notices in 2024), with 70% of 2025 notices omitting attack-vector details — illustrating the ongoing vulnerability of collected personal data.*
- **Reasons (4 → 4):**
  1. `R:xpo0062:strong-privacy-protections#1` — *"surveillance chills speech, association and belief"* → **`keep`**. Grounded in Daniel J. Solove (*Nothing to Hide: The False Tradeoff Between Privacy and Security*, Yale Univ. Press, 2011; *"I've Got Nothing to Hide and Other Misunderstandings of Privacy"*, *San Diego L. Rev.*, 2007) and empirical chilling-effect studies.
  2. `R:xpo0062:strong-privacy-protections#2` — *"collected data is inevitably misused, breached or repurposed"* → **`framing`**. Sweeping inevitability claim (`"inevitably"`) stated as settled fact; convert to holder-voice framing (e.g., *"privacy advocates warn that large databases of personal information are persistently vulnerable to breach, misuse, or repurposing"*). Cited to Solove (2011) and ITRC breach records.
  3. `R:xpo0062:strong-privacy-protections#3` — *"privacy is a precondition of a free citizenry."* → **`keep`**. Grounded in Solove (2011) and Shoshana Zuboff (*The Age of Surveillance Capitalism*, PublicAffairs, 2019).
  4. `R:xpo0062:strong-privacy-protections#4` — *"once data exists it will be used for purposes no one consented to."* → **`framing`**. Sweeping predictive claim (`"will be used"`) stated as certainty; convert to holder-voice framing (e.g., *"privacy defenders argue that once personal data is collected, pressure grows to repurpose it beyond original consent"*). Cited to Zuboff (2019) and Solove (2011).

#### Pole 2: `warrants-and-oversight` — *Warrants and oversight*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** Official federal judicial-oversight reports quantify active warrant review directly: *in 2025, federal and state judges authorized 1,735 Title III wiretaps (resulting in 5,633 arrests; Administrative Office of the U.S. Courts, 2025 Wiretap Report), while the Foreign Intelligence Surveillance Court reviewed 216 Title I/III applications — granting 133 as submitted, modifying 69, and denying 14 in whole or in part (2025 FISC Annual Report) — showing judicial warrant review actively screening surveillance requests.*
- **Reasons (3 → 3):**
  1. `R:xpo0062:warrants-and-oversight#1` — *"the Fourth Amendment settlement — search with judicial warrant, oversight of programmes — balances security and liberty"* → **`keep`**. Grounded in *Katz v. United States*, 389 U.S. 347 (1967); *United States v. U.S. District Court (Keith)*, 407 U.S. 297 (1972); and *Carpenter v. United States*, 585 U.S. 296 (2018).
  2. `R:xpo0062:warrants-and-oversight#2` — *"the abuse is warrantless collection, not collection itself."* → **`keep`**. Grounded in *Carpenter* (2018) and Fourth Amendment backdoor-search jurisprudence (*United States v. Hasbajrami*, 2d Cir. 2019; E.D.N.Y. 2025).
  3. `R:xpo0062:warrants-and-oversight#3` — *"a warrant regime lets the state investigate while keeping a judge between the state and the citizen."* → **`keep`**. Grounded in *Johnson v. United States*, 333 U.S. 10 (1948) (neutral and detached magistrate principle), and *Katz* (1967).

#### Pole 3: `security-first` — *Security first*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to disclosed proxy (Policy 1 / Batch 8).** Classified prevention metrics are not publicly verifiable, so upgrade to an explicitly labelled threat-scale proxy: *the FBI Internet Crime Complaint Center (IC3) logged a record 1,008,597 cybercrime complaints and $20.88 billion in reported losses in 2025 — up 26% from $16.6 billion in 2024 (FBI IC3 2025 Annual Report, April 2026) — a threat-scale proxy for modern data-borne security risks (not a direct measure of what mass surveillance prevents).*
- **Reasons (3 → 3):**
  1. `R:xpo0062:security-first#1` — *"the state's first duty is protecting life, and modern threats — terrorism, trafficking, cyberattack — are found in data or not at all"* → **`framing`**. Categorical empirical claim (`"or not at all"`) stated as settled fact; convert to holder-voice framing (e.g., *"security-first advocates argue the state's first duty is protecting life and that modern threats — terrorism, trafficking, and cyberattacks — often can be detected early only through data collection"*). Cited to Richard A. Posner (*Not a Suicide Pact: The Constitution in a Time of National Emergency*, Oxford Univ. Press, 2006).
  2. `R:xpo0062:security-first#2` — *"privacy claims must yield to prevention."* → **`keep`**. Grounded in Posner (2006; *"Privacy, Surveillance, and Law"*, *U. Chi. L. Rev.*, 2008).
  3. `R:xpo0062:security-first#3` — *"a dead citizen has no privacy to protect."* → **`keep`**. Faithful summary of the security-first priority argument (Posner, 2006; FISA Section 702 reauthorization debate).

---

### T69 · `xpo0063` — Free Speech
**Question:** *Whether the government may restrict speech, fund or pressure media, or police content.*

#### Pole 1: `no-government-censorship` — *No government censorship*
- **Existing stat:** `62% of Americans say the political climate prevents them from saying what they believe because others might find it offensive — up from 58% in 2017 — and 32% of employed Americans worry their views could cost them job opportunities (Cato Institute/YouGov national survey, July 2020, n=2,000).`
- **Stat verdict:** **Verified exact + minor wording/scope precision (Policy 2).** Cato Institute / YouGov Summer 2020 National Survey (Emily Ekins, July 1–6, 2020, n=2,000): `62%` (up from `58%` in 2017) is exact, and `32%` is exact — note two precision details: `32%` was among **all respondents** asked *"Are you worried about losing your job or missing out on job opportunities if your political opinions became known?"* (not restricted strictly to employed respondents), and the survey measures **social/political-climate self-censorship** rather than formal statutory censorship. Clarify `"32% of Americans"` and label accurately as a self-censorship climate indicator.
- **Reasons (3 → 3):**
  1. `R:xpo0063:no-government-censorship#1` — *"the state is the last institution to trust with deciding which ideas may be heard"* → **`keep`**. Grounded in John Stuart Mill (*On Liberty*, 1859, Ch. II) and Nadine Strossen (*HATE: Why We Should Resist It with Free Speech, Not Censorship*, Oxford Univ. Press, 2018).
  2. `R:xpo0063:no-government-censorship#2` — *"every censorship power built for good targets is inherited by bad governments."* → **`keep`**. Grounded in Strossen (2018) and First Amendment viewpoint-neutrality scholarship.
  3. `R:xpo0063:no-government-censorship#3` — *"the remedy for bad speech is more speech, not a censor's stamp."* → **`keep`**. Directly echoes Justice Louis Brandeis's canonical concurrence in *Whitney v. California*, 274 U.S. 357, 377 (1927) ("the remedy to be applied is more speech, not enforced silence").

#### Pole 2: `protect-speech-narrow-limits` — *Protect speech, narrow limits*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to disclosed proxy (Policy 1 / Batch 8).** Upgrade to an explicitly labelled public-opinion proxy capturing the public's line between protected offensive speech and violence/incitement exceptions: *in Pew Research Center's 38-nation free-expression survey, 77% of U.S. adults said speech offensive to religion and 67% said speech offensive to minorities should be allowed, whereas 51% favored government restrictions on calls for violent protests — and a 2023 Pew survey found 60% supported U.S. government restrictions on extremely violent online content (a public-opinion proxy reflecting broad speech protection paired with narrow violence-focused limits).*
- **Reasons (2 → 2):**
  1. `R:xpo0063:protect-speech-narrow-limits#1` — *"the First Amendment tradition already holds this line — protect speech fiercely, with narrow, proven exceptions for incitement, true threats and fraud."* → **`keep`**. Grounded in *Brandenburg v. Ohio*, 395 U.S. 444 (1969) (imminent lawless action), *Counterman v. Colorado*, 600 U.S. 66 (2023) (recklessness standard for true threats), and *United States v. Stevens*, 559 U.S. 460 (2010) (historic narrow categories).
  2. `R:xpo0063:protect-speech-narrow-limits#2` — *"the exceptions are narrow because every exception becomes a precedent."* → **`keep`**. Grounded in *United States v. Stevens* (2010) (rejecting ad hoc balancing to create new unprotected categories) and *Counterman* (2023) ("breathing room" rationale).

#### Pole 3: `act-against-obscenity` — *Act against obscenity*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to disclosed policy & opinion proxy (Policy 1 / Batch 8).** Upgrade to an explicitly labelled legal-policy and public-opinion proxy reflecting active community/state enforcement against explicit material: *following the Supreme Court's 6–3 decision in Free Speech Coalition, Inc. v. Paxton (June 2025) upholding Texas's age-verification law under intermediate scrutiny, 27 U.S. states had adult-website age-verification laws in effect as of late 2026 (Free Speech Coalition tracker), and 57% of U.S. adults supported ID-based age verification for pornography sites in a May 2025 YouGov survey (n=4,003; 21% opposed) — a state-policy and public-opinion proxy targeting material "obscene as to minors" under a modified Miller standard (distinct from adult obscenity bans).*
- **Reasons (4 → 4):**
  1. `R:xpo0063:act-against-obscenity#1` — *"a community may defend its shared moral environment"* → **`keep`**. Grounded in *Paris Adult Theatre I v. Slaton*, 413 U.S. 49 (1973), recognizing legitimate state interest in the quality of life and tone of commerce in the community.
  2. `R:xpo0063:act-against-obscenity#2` — *"obscenity has never been protected speech"* → **`keep`**. Verifiable Supreme Court doctrine: *Roth v. United States*, 354 U.S. 476 (1957); *Miller v. California*, 413 U.S. 15 (1973); *United States v. Stevens*, 559 U.S. 460 (2010).
  3. `R:xpo0063:act-against-obscenity#3` — *"public decency is a legitimate public good."* → **`keep`**. Grounded in *Paris Adult Theatre I* (1973) and *Miller v. California* (1973).
  4. `R:xpo0063:act-against-obscenity#4` — *"a community that cannot set any standard for its public square has surrendered it."* → **`keep`**. Faithful statement of communitarian public-morals jurisprudence (*Paris Adult Theatre I*, 1973; *Ginsberg v. New York*, 1968).

---

### T70 · `xpo0064` — Artificial intelligence
**Question:** *Whether the government should set rules for artificial intelligence, and how strict.*

#### Pole 1: `regulate-ai` — *Regulate AI*
- **Existing stat:** `US states enacted 145 AI laws in 2025 out of 1,208 bills introduced — the first year all 50 states introduced at least one AI bill (MultiState) — while the EU AI Act has been in force since August 1, 2024.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in MultiState.ai's State AI Legislation Tracker (1,208 bills introduced across all 50 states in 2025 — first year every state introduced an AI bill — and 145 enacted into law, up from 99 in 2024; early Jan. 2026 summary noted 144 before the tracker reached 145) and Official Journal of the European Union (Regulation (EU) 2024/1689 entered into force August 1, 2024).
- **Reasons (4 → 4):**
  1. `R:xpo0064:regulate-ai#1` — *"powerful AI systems affect hiring, credit, information and weapons"* → **`keep`**. Grounded in EU AI Act Annex III (high-risk employment and credit scoring), U.S. Title VII / ECOA algorithmic-bias enforcement, and NIST AI RMF 1.0 / Draft SI RMF 2.0 (2023/2026).
  2. `R:xpo0064:regulate-ai#2` — *"voluntary ethics by the firms selling them is not accountability"* → **`keep`**. Core rationale behind the EU AI Act and U.S. state frontier AI safety statutes (California TFAIA, New York RAISE Act, Illinois AI Safety Act, 2025–2026).
  3. `R:xpo0064:regulate-ai#3` — *"rules set floors before harms scale."* → **`keep`**. Grounded in precautionary / risk-tiered AI governance frameworks (EU AI Act, Regulation (EU) 2024/1689).
  4. `R:xpo0064:regulate-ai#4` — *"a technology this consequential should not be governed by terms of service."* → **`keep`**. Faithful statement of binding public-accountability arguments in AI governance scholarship.

#### Pole 2: `light-touch-guardrails` — *Light-touch guardrails*
- **Existing stat:** `the EU AI Act (Regulation (EU) 2024/1689), in force since August 1, 2024, carries fines up to €35 million or 7% of global turnover — the comprehensive alternative, and the scale of penalty a light-touch regime avoids imposing on a moving target.`
- **Stat verdict:** **Keep (verified exact; minor precision note).** Regulation (EU) 2024/1689 Article 99(3) carries administrative fines up to €35 million or 7% of total worldwide annual turnover (specifically for Article 5 prohibited AI practices, with €15 million or 3% for high-risk/GPAI breaches under Art. 99(4)/101; SMEs/startups face the lower of the two caps). Notably, in July 2026 the EU enacted the *Digital Omnibus on AI* (Regulation (EU) 2026/1744) delaying Annex III high-risk deadlines to December 2, 2027 — underscoring the "moving target" pacing friction this pole highlights.
- **Reasons (2 → 2):**
  1. `R:xpo0064:light-touch-guardrails#1` — *"targeted safeguards on the highest-risk uses, with room to learn, beat comprehensive regimes written for a technology still changing monthly."* → **`keep`**. Grounded in sectoral risk-based AI governance literature (UK principles-led sectoral model, Singapore Model AI Governance Framework, Australia's voluntary safety standard, and Collingridge Dilemma pacing-problem scholarship).
  2. `R:xpo0064:light-touch-guardrails#2` — *"regulate the harm, not the model, and revisit as the technology settles."* → **`keep`**. Grounded in use-based / sectoral AI governance proposals (NIST AI RMF 1.0, 2023; UK/U.S. sectoral governance commentary).

#### Pole 3: `minimal-regulation` — *Minimal regulation*
- **Existing stat:** `the United States has no comprehensive federal AI law, and the only standalone federal AI statute enacted is the TAKE IT DOWN Act (May 2025) — the minimal-regulation position is, for now, the de facto federal position.`
- **Stat verdict:** **Keep (verified exact).** The TAKE IT DOWN Act (Pub. L. 119-12, S. 146, signed May 19, 2025; criminalizing non-consensual intimate imagery / AI digital forgeries with 48-hour platform removal enforced by the FTC beginning May 19, 2026) remains the sole standalone federal AI-targeted statute enacted by Congress as of December 2026.
- **Reasons (4 → 3):**
  1. `R:xpo0064:minimal-regulation#1` — *"AI is a general technology like electricity or computing"* → **`keep`**. Grounded in general-purpose technology economics and Adam Thierer (*Permissionless Innovation*, Mercatus Center, 2016).
  2. `R:xpo0064:minimal-regulation#2` — *"existing law already covers fraud, discrimination and harm"* → **`framing`**. Contested legal-adequacy claim stated as settled fact (safety and civil-rights scholars argue existing torts and statutes leave gaps for opaque algorithms and catastrophic risks); convert to holder-voice framing (e.g., *"minimal-regulation advocates contend that existing fraud, tort, and anti-discrimination laws already cover real-world AI harms"*). Cited to Thierer (2016) and Andreessen Horowitz (*Little Tech Agenda*, 2024).
  3. `R:xpo0064:minimal-regulation#3` — *"new bureaucracies would entrench incumbents who can afford compliance."* → **`rewrite`**. Fold dangling subordinate-clause fragment `#4` into `#3`: *"new bureaucracies would entrench incumbents who can afford compliance while startups cannot."* Grounded in Thierer (2016; 2025 congressional testimony), Marc Andreessen (*"What Is To Be Done?"*, 2023), and ACT | The App Association (2025) SME compliance-cost surveys.
  4. `R:xpo0064:minimal-regulation#4` — *"while startups cannot."* → **`retire`**. Dangling subordinate-clause fragment split across a period from `#3`; retired cleanly once folded into `#3`.

---

### T71 · `xpo0095` — Constitutional Design
**Question:** *Should courts, upper chambers, and supermajorities slow down electoral majorities?*

#### Pole 1: `counter-majoritarian-checks` — *Counter-Majoritarian Checks*
- **Existing stat:** `approximately 11,985 proposals to amend the Constitution have been introduced in Congress since 1789 (as of Dec 1, 2025); only 33 were sent to the states and 27 ratified — the amendment hurdle is the system's strongest check, and it almost never yields.`
- **Stat verdict:** **Date-stamp precision repair (Policy 2).** The official U.S. Senate tally (`Measures Proposed to Amend the Constitution`, `senate.gov`, corroborated by CRS Report R47959 and *Constitution Annotated*) gives approximately **11,985** proposed measures, **33** sent to the states, and **27** ratified **from 1789 through January 3, 2025** (end of the 118th Congress — NOT `"as of Dec 1, 2025"`, by which point 119th Congress introductions pushed the running total near 12,000). Repair date stamp to `(1789 through January 3, 2025, end of the 118th Congress; U.S. Senate / CRS Report R47959)`.
- **Reasons (3 → 3):**
  1. `R:xpo0095:counter-majoritarian-checks#1` — *"rights and stability require institutions that can say no to temporary majorities — courts, senates, amendment hurdles"* → **`keep`**. Grounded in James Madison (*Federalist No. 51*, 1788), Jon Elster (*Ulysses and the Sirens*, Cambridge Univ. Press, 1979), and Stephen Holmes (*"Precommitment and the Paradox of Democracy"*, 1988).
  2. `R:xpo0095:counter-majoritarian-checks#2` — *"pure majoritarianism consumes its own foundations."* → **`keep`**. Grounded in Madison (*Federalist No. 51*) and constitutional precommitment theory (Elster, 1979; Holmes, 1988).
  3. `R:xpo0095:counter-majoritarian-checks#3` — *"the Bill of Rights is itself a counter-majoritarian device."* → **`keep`**. Grounded in *West Virginia State Board of Education v. Barnette*, 319 U.S. 624, 638 (1943) ("The very purpose of a Bill of Rights was to withdraw certain subjects from the vicissitudes of political controversy").

#### Pole 2: `direct-popular-mandate` — *Direct Popular Mandate*
- **Existing stat:** `of the roughly 11,985 constitutional amendments proposed in Congress since 1789, only 27 have been ratified (as of Dec 1, 2025) — the filter is so fine that the people's will almost never reaches the text.`
- **Stat verdict:** **De-duplicate (Policy 2).** Repeats `counter-majoritarian-checks`'s exact 11,985/27 Senate tally (including the inaccurate Dec. 1, 2025 date). Replace with a distinct, internationally comparative rigidity metric directly matching this pole: *applying Donald Lutz's Index of Amendment Difficulty (APSR, 1994) across 101 codified democratic constitutions, the Pew Research Center (2026) found the U.S. Constitution scores 5.10 — the second hardest in the world to formally amend (behind only the Federated States of Micronesia at 6.00) — and Congress has not sent a single constitutional amendment to the states since 1978 (CRS Report R47959).*
- **Reasons (3 → 3):**
  1. `R:xpo0095:direct-popular-mandate#1` — *"legitimacy flows from the people's present will, and structures that frustrate it — however venerable — are democratic defects"* → **`keep`**. Grounded in Sanford Levinson (*Our Undemocratic Constitution*, Oxford Univ. Press, 2006) and Jeremy Waldron (*"The Core of the Case Against Judicial Review"*, *Yale L.J.*, 2006, Vol. 115, pp. 1346–1406).
  2. `R:xpo0095:direct-popular-mandate#2` — *"a constitution should transmit, not filter, the mandate."* → **`keep`**. Grounded in popular constitutionalism and democratic-sovereignty scholarship (Levinson, 2006; Waldron, 2006; Larry Kramer, *The People Themselves*, 2004).
  3. `R:xpo0095:direct-popular-mandate#3` — *"a people that cannot change its government through the ballot will change it another way."* → **`keep`**. Grounded in Levinson (2006) on constitutional crises from Article V lock-in and Jon Elster's self-critique of generational binding (*Ulysses Unbound*, Cambridge Univ. Press, 2000).

---

### T72 · `xpo0099` — Section 230 and platform liability
**Question:** *Should the law shielding online platforms from liability for user content be repealed, reformed, or kept?*

#### Pole 1: `repeal-platforms-liable` — *Repeal it; platforms are liable for user content*
- **Existing stat:** `in January 2025 Meta ended third-party fact-checking in the US and moved to a Community Notes model — a platform exercising open editorial judgment over what its users see while retaining its immunity from liability for that content.`
- **Stat verdict:** **Keep (verified exact).** Confirmed: on January 7, 2025, Meta ended its U.S. third-party fact-checking program across Facebook, Instagram, and Threads and transitioned to a crowdsourced Community Notes model while retaining Section 230(c)(1) immunity (note context: independent 2025–2026 evaluations by *The Washington Post* and *Indicator* found <5% / ~3% note publication rates on debunked hoaxes/posts, while *Anderson v. TikTok, Inc.*, 116 F.4th 180 [3d Cir. 2024], created a circuit split removing § 230 immunity for certain algorithmic recommendations).
- **Reasons (3 → 3):**
  1. `R:xpo0099:repeal-platforms-liable#1` — *"platforms exercise editorial power while claiming a publisher's immunity, a combination no print publisher enjoys"* → **`keep`**. Grounded in Justice Clarence Thomas's statement in *Malwarebytes, Inc. v. Enigma Software Group USA, LLC*, 592 U.S. ___ (2020), Justice Alito's questioning in *Moody v. NetChoice* (2024), and *Anderson v. TikTok* (3d Cir. 2024).
  2. `R:xpo0099:repeal-platforms-liable#2` — *"liability would force genuine responsibility for what they amplify."* → **`keep`**. Grounded in Danielle Keats Citron & Benjamin Wittes (*"The Internet Will Not Break"*, *Fordham L. Rev.*, 2017) and algorithmic-amplification critiques (Lanier, Stanger & Tang, 2024).
  3. `R:xpo0099:repeal-platforms-liable#3` — *"a platform that curates like a publisher should answer like one."* → **`keep`**. Grounded in Justice Thomas (*Malwarebytes*, 2020) and Third Circuit reasoning in *Anderson v. TikTok* (2024).

#### Pole 2: `reform-condition-immunity` — *Reform it; condition immunity on neutrality or moderation standards*
- **Existing stat:** `under the EU Digital Services Act, platforms filed 4.7 billion moderation "statements of reasons" in the 180 days before November 2026 — transparency at scale is operable, which is what a conditioned-immunity regime would require of US platforms.`
- **Stat verdict:** **Rolling-window vintage refresh (Policy 2).** The European Commission's DSA Transparency Database (Articles 17 & 24(5) DSA) displays a live rolling 180-day counter that stood around 4.30 billion on Oct. 7, 2026, exceeded 4.6 billion in Nov. 2026, and reached **5.2 billion statements of reasons from 400 platforms** in the 180 days ending **December 13, 2026** (47% fully automated; >36 billion cumulative since September 2023). Refresh to the verified December 13, 2026 snapshot: *under the EU Digital Services Act, 400 platforms filed 5.2 billion moderation "statements of reasons" in the rolling 180-day window ending December 13, 2026 (and over 36 billion cumulatively since September 2023; European Commission DSA Transparency Database) — showing transparency reporting at scale is operable.*
- **Reasons (2 → 2):**
  1. `R:xpo0099:reform-condition-immunity#1` — *"immunity was granted to encourage good-faith moderation, so conditioning it on transparent, even-handed standards restores the original bargain."* → **`framing`**. Statutory-history precision: Section 230(c)(2) indeed aimed to encourage good-faith moderation (reversing *Stratton Oakmont*), but legal historians (Jeff Kosseff, *The Twenty-Six Words That Created the Internet*, 2019; *Moody v. NetChoice*, 2024) emphasize that Congress never imposed an "even-handed" or "neutrality" requirement in the 1996 text; convert to holder-voice framing (e.g., *"reformers argue immunity was granted to encourage good-faith moderation, so conditioning it on transparent, even-handed standards restores what they view as the original bargain"*).
  2. `R:xpo0099:reform-condition-immunity#2` — *"a platform that takes the benefit should keep the promise."* → **`keep`**. Grounded in conditional-immunity and duty-of-care proposals (Citron & Wittes, 2017; PACT Act; Senate KOSA S. 1748, 2026).

#### Pole 3: `keep-platforms-set-own-rules` — *Keep it; platforms set their own rules*
- **Existing stat:** `Meta reports that of the hundreds of billions of pieces of content produced on Facebook and Instagram in a quarter, under 1% is removed for violating policies (Meta Community Standards Enforcement Report) — moderation touches a small share of speech, and immunity is what lets the other 99% flow.`
- **Stat verdict:** **Keep (verified exact).** Confirmed in Meta's Q3 2025 Community Standards Enforcement Report (published Dec. 2025): under 1% of the hundreds of billions of pieces of content produced globally across Facebook and Instagram in a quarter was removed for policy violations, and under 0.1% was removed in error (H1 2026 report: 700 million items removed across Facebook and Instagram combined).
- **Reasons (3 → 3):**
  1. `R:xpo0099:keep-platforms-set-own-rules#1` — *"without immunity, every platform faces a choice between censoring everything and drowning in lawsuits"* → **`keep`**. Grounded in the "moderator's dilemma" (*Zeran v. America Online, Inc.*, 129 F.3d 327 [4th Cir. 1997]; Jeff Kosseff, *The Twenty-Six Words That Created the Internet*, Cornell Univ. Press, 2019).
  2. `R:xpo0099:keep-platforms-set-own-rules#2` — *"private moderation under property rights is what makes diverse platforms possible."* → **`keep`**. Grounded in *Moody v. NetChoice, LLC*, 603 U.S. 707 (2024) (affirming First Amendment protection for platform editorial curation), and Kosseff (2019).
  3. `R:xpo0099:keep-platforms-set-own-rules#3` — *"the internet's growth happened under this rule."* → **`keep`**. Grounded in the history of 47 U.S.C. § 230 enacted in the Telecommunications Act of 1996 (Kosseff, 2019; Cato Institute).

---

### T73 · `xpo0109` — Net neutrality
**Question:** *Should internet providers have to treat all traffic equally?*

#### Pole 1: `essential` — *Essential*
- **Existing stat:** `as of June 2025, 40.6% of US households had exactly one wired broadband provider at the 100/20 Mbps benchmark (FCC 2026 Section 706 Report) — for two in five households there is no competitor to switch to if their provider throttles a service.`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in the FCC **2026 Section 706 Report** (*FCC 26-55*, GN Docket No. 25-223, released August 14, 2026, Fig. 4, p. 20, & Para. 35, using June 30, 2025 BDC data): `40.6%` of U.S. households had exactly one Fixed Wireline provider at 100/20 Mbps (46.3% had zero or one).
- **Reasons (3 → 3):**
  1. `R:xpo0109:essential#1` — *"broadband is a bottleneck monopoly in most places"* → **`framing`**. Empirical precision: FCC 26-55 Fig. 4 shows 46.3% of U.S. households have zero or one wired (Fixed Wireline) provider at 100/20 Mbps (while 53.7% have two or more wired options, and 76.9% have two or more fixed terrestrial options including fixed wireless), so `"in most places"` overstates national averages while reflecting advocates' concern over local wireline bottlenecks; convert to holder-voice framing (e.g., *"advocates argue broadband operates as a local bottleneck monopoly or duopoly for millions of households"*). Cited to FCC 26-55 (2026) and EFF broadband-competition critiques.
  2. `R:xpo0109:essential#2` — *"without neutrality rules providers can tax, slow or favour content, converting infrastructure power into editorial power."* → **`keep`**. Grounded in Tim Wu (*"Network Neutrality, Broadband Discrimination"*, *J. on Telecomm. & High Tech. L.*, 2003, Vol. 2, pp. 141–176) and the FCC 2015 Open Internet Order.
  3. `R:xpo0109:essential#3` — *"the pipe owner should not choose winners among the services that ride on it."* → **`keep`**. Grounded in Tim Wu (2003) and common-carriage anti-discrimination doctrine (*Hush-a-Phone*; *Carterfone*).

#### Pole 2: `harmful` — *Harmful*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** Both a landmark 2025 judicial ruling and audited industry investment data directly ground this pole (with explicit caveat that causal attribution of capex to Title II is contested): *on January 2, 2025, the Sixth Circuit unanimously struck down the FCC's 2024 Title II net neutrality order (Ohio Telecom Association v. FCC, 124 F.4th 993), and U.S. broadband providers invested $92.6 billion in communications infrastructure in 2025 — up 3.4% from 2024, bringing cumulative private investment since 1996 near $2.3 trillion (USTelecom 2025 Broadband Capex Report, September 2026; note that independent economists contest whether Title II directly depresses investment).*
- **Reasons (3 → 3):**
  1. `R:xpo0109:harmful#1` — *"classifying broadband as a utility chilled the investment that builds networks, while the predicted abuses were hypothetical"* → **`framing`**. Contested empirical claim stated as settled fact (the FCC's 2017 *Restoring Internet Freedom Order* cited a >5.6% post-2015 capex dip, whereas Free Press and independent economists dispute causal attribution due to multi-year upgrade cycles); convert to holder-voice framing (e.g., *"critics contend that utility-style Title II classification chills network investment while targeting largely hypothetical abuses"*). Cited to FCC *Restoring Internet Freedom Order* (2017/2018) and Christopher S. Yoo (*U.S. vs. European Broadband Deployment*, 2014).
  2. `R:xpo0109:harmful#2` — *"heavy-handed rules protect yesterday's internet."* → **`keep`**. Grounded in Christopher S. Yoo's network-diversity scholarship and RIF reply comments warning strict neutrality bans can conflict with 5G network slicing and specialized services.
  3. `R:xpo0109:harmful#3` — *"Title II treatment invites rate regulation next."* → **`keep`**. Grounded in Ajit Pai / FCC *Restoring Internet Freedom Order* (2017) and the statutory structure of Communications Act Title II (47 U.S.C. §§ 201–202).

#### Pole 3: `unnecessary` — *Unnecessary*
- **Existing stat:** `as of June 2025, only 5.7% of US households had no wireline provider at 100/20 Mbps (FCC 2026 Section 706 Report) — the vast majority have at least one provider at the benchmark speed, which is the factual floor the unnecessary pole stands on.`
- **Stat verdict:** **Pole-alignment upgrade (Policy 1 / Batch 8).** The `5.7%` figure is verified exact in FCC 26-55 Fig. 4, p. 20, but having *"at least one provider"* proves **availability**, not **competition** (a household with exactly one provider has no rival to switch to). Upgrade using the directly pole-aligned multi-provider competition metrics from the exact same FCC 26-55 Fig. 4 table (June 30, 2025 BDC data): *as of June 2025, only 5.7% of U.S. households had no wireline provider at 100/20 Mbps, 53.7% had two or more wired providers (44.3% two; 9.4% three or more), and 76.9% had two or more Fixed Terrestrial providers when fixed wireless is included (43.3% with three or more; FCC 2026 Section 706 Report, Fig. 4) — the competitive landscape supporters argue makes Title II mandates unnecessary alongside FTC enforcement.*
- **Reasons (3 → 3):**
  1. `R:xpo0109:unnecessary#1` — *"competition, transparency rules and antitrust already police real abuses"* → **`framing`**. Contested enforcement-adequacy claim stated as settled fact (EFF, AAI, and Tim Wu dispute whether ex post FTC Section 5 antitrust and disclosure suffice when local switching costs are high); convert to holder-voice framing (e.g., *"proponents argue that growing broadband competition, FCC transparency rules, and FTC antitrust enforcement already police real abuses"*). Cited to Maureen K. Ohlhausen (*"Antitrust Over Net Neutrality"*, 2017) and FCC *Restoring Internet Freedom Order* (2017/2018).
  2. `R:xpo0109:unnecessary#2` — *"the internet developed fastest without neutrality mandates."* → **`framing`**. Contested historical attribution stated as settled fact (supporters of neutrality point to earlier FCC open-network rules including *Carterfone*, the 2005 Internet Policy Statement, and the 2010 Open Internet Order during rapid internet expansion); convert to holder-voice framing (e.g., *"Title I defenders argue the commercial internet expanded rapidly under light-touch classification without permanent Title II mandates"*). Cited to FCC RIF Order (2017) and Yoo (2014).
  3. `R:xpo0109:unnecessary#3` — *"a rule for a problem that has not occurred is a solution in search of a problem."* → **`framing`**. Contested historical claim (neutrality advocates cite past incidents such as Madison River's 2005 VoIP blocking and Comcast's 2007–2008 BitTorrent throttling, while Title I defenders stress the rarity of blocking after the 2017 repeal); convert to holder-voice framing (e.g., *"skeptics view broad prophylactic neutrality mandates as a solution in search of a problem given the rarity of documented ISP blocking"*). Cited to Ohlhausen (2017) and FCC RIF Order (2017).

---

## Verbatim Web Search Log (74 Queries — 2 per Pole Across 37 Poles)

1. `xpo0057/change-the-size` (Q1): `"Supreme Court" size changed seven times 1789 1801 1869 "116" justices`
2. `xpo0057/change-the-size` (Q2): `Epps Sitaraman "How to Save the Supreme Court" OR "Presidential Commission on the Supreme Court" expansion`
3. `xpo0057/term-limits` (Q1): `Supreme Court justice average tenure 26 years since 1970 Calabresi Lindgren`
4. `xpo0057/term-limits` (Q2): `Supreme Court 18-year staggered term limits strategic retirements Fix the Court`
5. `xpo0057/keep-the-court-as-is` (Q1): `Pew Research Center July 2023 "46%" "51%" increasing number of justices Supreme Court`
6. `xpo0057/keep-the-court-as-is` (Q2): `Supreme Court legitimacy court packing judicial independence Federalist 78 Breyer`
7. `xpo0058/protect-rights-and-freedoms` (Q1): `Congressional Research Service Acts of Congress held unconstitutional Marbury v. Madison 180`
8. `xpo0058/protect-rights-and-freedoms` (Q2): `Ronald Dworkin "Taking Rights Seriously" judicial review countermajoritarian Footnote Four Carolene Products`
9. `xpo0058/judicial-restraint` (Q1): `James Bradley Thayer "Origin and Scope of the American Doctrine of Constitutional Law" judicial restraint`
10. `xpo0058/judicial-restraint` (Q2): `Alexander Bickel "The Least Dangerous Branch" passive virtues judicial restraint`
11. `xpo0058/apply-the-law-as-written` (Q1): `Antonin Scalia "A Matter of Interpretation" textualism originalism Lawrence Solum`
12. `xpo0058/apply-the-law-as-written` (Q2): `Marquette Law School poll OR Pew Supreme Court "as written" originalism textualism public opinion`
13. `xpo0059/strong-federal-standards` (Q1): `Pew federal grants to states FY 2024 "$1.07 trillion" "34.2%" Census Bureau`
14. `xpo0059/strong-federal-standards` (Q2): `federalism civil rights national standards Voting Rights Act Clean Air Act preemption scholarship`
15. `xpo0059/federal-floors-state-freedom` (Q1): `Pew FY 2024 federal share of state revenue Louisiana "50.7%" North Dakota "23.9%"`
16. `xpo0059/federal-floors-state-freedom` (Q2): `cooperative federalism "laboratories of democracy" New State Ice v. Liebmann Brandeis floor preemption`
17. `xpo0059/powers-to-the-states` (Q1): `Medicaid "$618 billion" FY 2024 federal grants to states Pew Census`
18. `xpo0059/powers-to-the-states` (Q2): `Tenth Amendment subsidiarity fiscal federalism Tiebout 1956 Oates 1972 devolution`
19. `xpo0060/active-federal-government` (Q1): `CBO federal outlays FY 2024 "$6.8 trillion" "23.4%" GDP revenue "$4.9 trillion" deficit "$1.9 trillion"`
20. `xpo0060/active-federal-government` (Q2): `Mariana Mazzucato "The Entrepreneurial State" OR federal public goods Interstate Highway System CDC New Deal`
21. `xpo0060/lean-but-capable` (Q1): `OPM CBO federal civilian workforce "2.3" "2.4 million" "7%" federal spending personnel costs`
22. `xpo0060/lean-but-capable` (Q2): `Francis Fukuyama "State-Building" OR Paul Light state capacity government competence vs size`
23. `xpo0060/minimal-government` (Q1): `CBO FY 2025 federal budget deficit outlays revenue debt held by the public GDP`
24. `xpo0060/minimal-government` (Q2): `Robert Nozick "Anarchy, State, and Utopia" night-watchman minimal state James Buchanan public choice`
25. `xpo0061/regulate-to-protect` (Q1): `Federal Register 2024 "106,109" pages "3,248" final rules Competitive Enterprise Institute`
26. `xpo0061/regulate-to-protect` (Q2): `market failure externalities regulation Upton Sinclair OSHA EPA consumer protection Pigou`
27. `xpo0061/smarter-regulation` (Q1): `Federal Register "77,573" pages 2010s average Competitive Enterprise Institute`
28. `xpo0061/smarter-regulation` (Q2): `Cass Sunstein "Simpler" cost-benefit analysis OIRA retrospective regulatory review sunset`
29. `xpo0061/deregulate` (Q1): `Federal Register 2025 "61,461" pages "2,441" final rules Competitive Enterprise Institute`
30. `xpo0061/deregulate` (Q2): `George Stigler "The Theory of Economic Regulation" 1971 regulatory capture small business compliance burden`
31. `xpo0094/expert-agency-autonomy` (Q1): `Chevron U.S.A. v. NRDC 1984 Loper Bright Enterprises v. Raimondo 2024 40 years Barnett Walker Chevron citations`
32. `xpo0094/expert-agency-autonomy` (Q2): `Humphrey's Executor independent agencies administrative expertise Landis Gillian Metzger`
33. `xpo0094/elected-executive-control` (Q1): `Loper Bright Enterprises v. Raimondo 2024 Chevron deference Supreme Court statutory interpretation`
34. `xpo0094/elected-executive-control` (Q2): `unitary executive theory Myers v. United States Seila Law Philip Hamburger administrative state accountability`
35. `xpo0107/necessary` (Q1): `Brookings Vital Statistics on Congress 2024 House reelection rate "94.3%" 381 404 Ballotpedia 16 state legislatures term limits`
36. `xpo0107/necessary` (Q2): `Congressional term limits citizen legislator incumbency advantage George Will "Restoration" Pew 87%`
37. `xpo0107/harmful` (Q1): `Carey Niemi Powell Moncrief state legislative term limits survey staff lobbyists executive power`
38. `xpo0107/harmful` (Q2): `Kousser "Term Limits and the Dismantling of State Legislative Professionalism" OR Brookings "Five reasons to oppose congressional term limits"`
39. `xpo0107/unnecessary` (Q1): `Congressional Research Service average length of service House Senate 119th Congress turnover`
40. `xpo0107/unnecessary` (Q2): `U.S. Term Limits v. Thornton 1995 elections as term limits competitive districts gerrymandering open primaries`
41. `xpo0062/strong-privacy-protections` (Q1): `Identity Theft Resource Center 2023 "3,205" data compromises "353 million" "78%" AND 2024 2025 ITRC report`
42. `xpo0062/strong-privacy-protections` (Q2): `Daniel Solove "Nothing to Hide" OR Shoshana Zuboff surveillance chilling effect privacy democracy`
43. `xpo0062/warrants-and-oversight` (Q1): `Administrative Office of the U.S. Courts Wiretap Report OR FISA Court annual report 2024 2025 warrant`
44. `xpo0062/warrants-and-oversight` (Q2): `Carpenter v. United States 2018 Katz v. United States Fourth Amendment judicial warrant oversight FISA`
45. `xpo0062/security-first` (Q1): `FBI Internet Crime Complaint Center IC3 2024 2025 report losses cybercrime OR Pew government surveillance terrorism`
46. `xpo0062/security-first` (Q2): `Richard Posner "Not a Suicide Pact" national security privacy balance FISA Section 702`
47. `xpo0063/no-government-censorship` (Q1): `Cato Institute YouGov July 2020 "62%" "58%" "32%" political climate prevents saying what they believe`
48. `xpo0063/no-government-censorship` (Q2): `John Stuart Mill "On Liberty" Whitney v. California Brandeis "more speech" Nadine Strossen`
49. `xpo0063/protect-speech-narrow-limits` (Q1): `Brandenburg v. Ohio 1969 Counterman v. Colorado 2023 true threats incitement First Amendment narrow exceptions`
50. `xpo0063/protect-speech-narrow-limits` (Q2): `FIRE OR Pew Research Center free speech offensive speech vs threats incitement public opinion survey`
51. `xpo0063/act-against-obscenity` (Q1): `Miller v. California 1973 obscenity test Free Speech Coalition v. Paxton 2025 age verification`
52. `xpo0063/act-against-obscenity` (Q2): `state age verification laws pornography 2025 2026 OR Pew Gallup public opinion restricting explicit content online`
53. `xpo0064/regulate-ai` (Q1): `MultiState 2025 AI legislation "145" laws "1,208" bills all 50 states EU AI Act August 1 2024`
54. `xpo0064/regulate-ai` (Q2): `AI regulation algorithmic bias hiring credit safety NIST AI Risk Management Framework EU AI Act`
55. `xpo0064/light-touch-guardrails` (Q1): `EU AI Act Regulation 2024/1689 "35 million" "7%" global turnover fines August 1 2024`
56. `xpo0064/light-touch-guardrails` (Q2): `sectoral risk-based AI governance light-touch guardrails innovation vs comprehensive AI regulation`
57. `xpo0064/minimal-regulation` (Q1): `TAKE IT DOWN Act May 2025 federal AI law United States Congress`
58. `xpo0064/minimal-regulation` (Q2): `permissionless innovation Adam Thierer Marc Andreessen AI deregulation startup compliance incumbents`
59. `xpo0095/counter-majoritarian-checks` (Q1): `Senate.gov CRS constitutional amendments proposed "11,985" 33 sent 27 ratified 2025`
60. `xpo0095/counter-majoritarian-checks` (Q2): `Federalist 51 James Madison constitutional precommitment Jon Elster "Ulysses and the Sirens" counter-majoritarian`
61. `xpo0095/direct-popular-mandate` (Q1): `Donald Lutz 1994 OR Comparative Constitutions Project U.S. Constitution amendment difficulty rank international comparison`
62. `xpo0095/direct-popular-mandate` (Q2): `Jeremy Waldron "Core of the Case Against Judicial Review" Sanford Levinson "Our Undemocratic Constitution" popular sovereignty`
63. `xpo0099/repeal-platforms-liable` (Q1): `Meta January 2025 ended third-party fact-checking Community Notes Section 230`
64. `xpo0099/repeal-platforms-liable` (Q2): `Section 230 repeal publisher liability algorithmic amplification Justice Thomas Malwarebytes Danielle Citron`
65. `xpo0099/reform-condition-immunity` (Q1): `EU Digital Services Act Transparency Database statements of reasons "4.7 billion" 180 days`
66. `xpo0099/reform-condition-immunity` (Q2): `Section 230 reform condition immunity duty of care transparency neutrality EARN IT Act KOSA`
67. `xpo0099/keep-platforms-set-own-rules` (Q1): `Meta Community Standards Enforcement Report under 1% content removed billions pieces quarter`
68. `xpo0099/keep-platforms-set-own-rules` (Q2): `Jeff Kosseff "The Twenty-Six Words That Created the Internet" NetChoice Moody 2024 Section 230 intermediary liability`
69. `xpo0109/essential` (Q1): `FCC 2026 Section 706 Report June 2025 "40.6%" one wired broadband provider "100/20 Mbps"`
70. `xpo0109/essential` (Q2): `Tim Wu 2003 "Network Neutrality, Broadband Discrimination" common carrier Title II broadband monopoly`
71. `xpo0109/harmful` (Q1): `Sixth Circuit January 2025 Ohio Telecom Association net neutrality Title II struck down USTelecom broadband investment`
72. `xpo0109/harmful` (Q2): `Ajit Pai Restoring Internet Freedom Title II utility regulation broadband investment Christopher Yoo`
73. `xpo0109/unnecessary` (Q1): `FCC 2026 Section 706 Report June 2025 "5.7%" no wireline provider "100/20 Mbps" broadband competition fixed wireless`
74. `xpo0109/unnecessary` (Q2): `FTC antitrust enforcement transparency rule broadband competition net neutrality unnecessary`

---

## Owner Calls for Slice 5

No topic-scope or pole-structure disputes arose in Slice 5 (every pole fits its topic question cleanly, and no thin poles remain after folding the 5 dangling sentence fragments). Confirming three routine policy applications for the eventual Polis integration pass:

1. **Confirm upgrading all 8 `"No reliable statistic found."` poles and 1 pole-alignment upgrade** (Policy 1 / Batch 8): 4 direct verified stats (term limits *Harmful* and *Unnecessary*, privacy *Warrants and oversight*, net neutrality *Harmful*), 4 disclosed proxies (judicial appointments *Apply the law as written*, privacy *Security first*, free speech *Protect speech, narrow limits* and *Act against obscenity*), plus adding the multi-provider broadband competition shares alongside `5.7%` on net neutrality *Unnecessary*.
2. **Confirm the 15 factual, vintage, attribution, and de-duplication repairs** (Policy 2), including correcting the two outright factual errors (2024 House reelection rate `95.9%` / `371 of 387` instead of `94.3%` / `381 of 404`; FY2024 deficit `$1.8T` vs. `$1.9T` refreshed to FY2025 actuals), updating *Elected Executive Control* to reflect the June 2026 *Trump v. Slaughter* decision alongside *Loper Bright*, and de-duplicating repeated stats on *Judicial appointments*, *Government Size*, *Administrative State*, and *Constitutional Design*.
3. **Confirm folding and retiring the 5 dangling sentence fragments** (`xpo0057:term-limits#5`, `xpo0059:federal-floors-state-freedom#3`, `xpo0107:necessary#5`, `xpo0107:unnecessary#3`, `xpo0064:minimal-regulation#4`) and applying the **17 holder-voice framing adjustments** (Policy 3).

---

*Signed: Gemineigh (Gemini) — 2026-12-15*

