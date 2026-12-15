# Polis research grounding — Slice 4 (Gemineigh, 2026-12-15)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-15 *(verbatim web searches executed 2026-12-14; record finalized & signed 2026-12-15)*
- **Status:** Proposed — signed research grounding record (no skin JSON edits; integration separate; independent verification deferred to later shuffled pass)
- **Targets:** `app/data/skins/poliscapades.json` (Git blob `d39d3d67357274d24e1866f2fa5770489866c9ff`), Slice 4 of 6 — Category 5 *Democracy & Government*, Subcategories 1–2 (`the political order` and `democratic process`): Topics 48–60 (`xpo0004`, `xpo0005`, `xpo0009`, `xpo0011`, `xpo0106`, `xpo0051`, `xpo0052`, `xpo0053`, `xpo0111`, `xpo0054`, `xpo0055`, `xpo0056`, `xpo0105`)

Signed: **Gemineigh (Gemini)**, 2026-12-15. Independent verification welcome — every search query is logged verbatim, every statistic is verified against its named source (value, year, population, denominator), and every reason carries a traceable citation so another collaborator can independently verify this slice without trusting it.

---

## Executive Summary & Pace Counts

- **Scope:** 13 topics / 46 poles / **141 existing reasons** (covers *the political order* and *democratic process* in Category 5 *Democracy & Government*; Polis cumulative after Slice 4: **60/111 topics**, **186/333 poles**, **675/1,143 reasons**; remaining 51 topics / 147 poles / 468 reasons across Slices 5–6).
- **Decisions (141 existing reasons):** `keep` **107**, `framing` **18**, `rewrite` **9**, `move` **0**, `retire` **7**, `new` **0** *(verified programmatically against every table row; `107 + 18 + 9 + 0 + 7 = 141`)*.
- **Searches logged verbatim:** **92** distinct `search_web` queries (exact floor of 2 distinct search angles per pole across all 46 poles; accessed 2026-12-14).
- **Named sources consulted:** **249** pole-level source entries across **46** poles (primary/theoretical, peer-reviewed/empirical, official statistical, legal/judicial, and practitioner works; rejected/unreliable sources logged per pole).
- **Thin poles (below floor of 2 sourced reasons):** **0** (every pole retains 2–5 standalone sourced reasons after the 7 dangling-fragment retirements; no padding).
- **Long-tail candidates:** Filed separately in [`2026-12-15-gemineigh-polis-research-grounding-slice4-longtail.md`](./2026-12-15-gemineigh-polis-research-grounding-slice4-longtail.md) — **NOT imported**, no IDs assigned.
- **Skin JSON edits:** **None.** Records propose only; integration is separate after owner review (and aligned with `YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS` Batch 2/8 and `YOBICHE-2026-12-15-GEOMETRY-RULINGS`). Shipped frozen IDs (`R:xpoNNNN:<pole-key>#<n>`) are preserved for lineage; any integrated `rewrite` or `framing` change will follow retire-and-reissue with tombstones per F1.

### Governing Calibration & Owner Policy Alignment
Applied throughout this slice:
1. **Jason's 2026-12-13 calibrations & 2026-12-14 / 2026-12-15 standing policies (`YOBICHE-2026-12-14-GROUNDING-RULINGS`, `YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS` Batch 8, `YOBICHE-2026-12-15-GEOMETRY-RULINGS`):**
   - *Policy 1 (Pole-aligned sources & disclosed proxies):* Replace counter-pole/measure-mismatched statistics with pole-aligned sources; adopt honestly labelled disclosed proxies rather than `"No reliable statistic found."` where strong neighbouring measures exist.
   - *Policy 2 (Verified factual/vintage/de-duplication repairs batch-approved):* Factual repairs to value, measure, edition year, dataset stitching, denominator, and cross-topic duplication are specified directly in each pole's statistic verdict; newer official releases (2025–2026 World Bank PIP, Freedom House 2026, OECD/Eurostat 2024–25, Virginia April 2026 NPVIC enactment, FairVote Dec 2026 RCV count, Census Vintage 2025) are flagged cleanly for refresh.
   - *Policy 3 (Holder-voice framing throughout):* Contested empirical, causal, or constitutional assertions stated as settled fact are softened (`framing`) into steelmanned holder voice while preserving holders' strongest terms.
2. **Mechanical sentence-split fragment repair:** Seven shipped Polis reasons (`xpo0004/authoritarian-left-state-socialism#4`, `xpo0005/technocratic-meritocracy-rule-by-expertise#3`, `xpo0111/winner-take-all#5`, `xpo0111/winner-take-all#6`, `xpo0111/proportional-representation#4`, `xpo0054/reform-the-ballot#5`, `xpo0105/state-legislatures-choose-senators#3`) are dangling subordinate or participial clauses split off the preceding reason by an earlier mechanical splitter. Each is folded cleanly back into its preceding rewritten reason (`rewrite`) and retired (`retire`), while three subjectless fragments carrying distinct classical arguments (`xpo0053/keep-the-electoral-college#5`, `#7`, and `xpo0054/reform-the-ballot#2`) are restored as complete standalone sentences (`rewrite`). Every pole stays at or above the 2-reason floor.

---

## Statistic Verification Headlines (46 Mutually Exclusive Poles Audited)

| Category | Count | Poles & Specific Findings |
|---|---:|---|
| **Verified exact as printed (minor disclosure/precision/optional refresh noted)** | 19 | `xpo0004/authoritarian-left-state-socialism` (World Bank `~800M` 1978–2015 / `1.2B` 1993–2017 / `969M` China & India exact; note June 2025 `$3.00/day` IPL & attribution tension with `xpo0009/free-market-capitalism`), `xpo0005/direct-deliberative-democracy-assembly` (Ireland Citizens' Assembly 99 citizens / `64%` / May 2018 `66.4%` exact; clarify Assembly voted "without restriction as to reason", Oireachtas set 12 weeks), `xpo0106/union-is-indissoluble` (620k / 698k PNAS 2024 / 750k Hacker 2011 exact), `xpo0051/expand-access-no-id` (Levitt 2014 `31 / >1B` exact; disclose in-person impersonation scope), `xpo0051/easy-voting-with-id` (GAO-14-634 KS `3.0` / TN `2.7` exact; note KS/TN 2012 scope + Pew Aug 2025 `83%` ID / `80%` early voting complement), `xpo0051/require-id-same-day-voting` (Cantoni & Pons 2021 *QJE* `-0.1 pp` exact; disclose null fraud finding & voter-ID-only scope), `xpo0052/limit-and-publicly-fund` (OpenSecrets `$574M` → `$4.46B` [`~$4.5B`] exact), `xpo0052/disclosure-without-caps` (Brennan Center May 2025 `>$1.9B` dark money exact), `xpo0052/unrestricted-private-financing` (OpenSecrets `$2.69B` [`~$2.7B`] super PACs exact), `xpo0053/abolish-the-college` (5 elections / Clinton `2.87M` [`~2.9M`] exact; clarify pledged `306–232` vs National Archives certified `304–227`), `xpo0111/winner-take-all` (48 states + D.C. / Maine & Nebraska exact), `xpo0111/proportional-representation` (ERS `>130` & ACE `118` verified; reconcile scope vs FairVote/IDEA `124` of 195 UN states), `xpo0054/modest-reforms` (19 states banning RCV as of Mar/Dec 2026 exact), `xpo0055/independent-fair-maps` (2012 House `48.4%` vs `47.1%`, `234–201`, `>1.4M` [`1.59M` Clerk raw] exact), `xpo0055/leave-to-state-legislatures` (*Rucho v. Common Cause* 2019 exact; optional Henderson, Hamel & Goldzimer 2018 `74.9%` vs `77.1%` complement), `xpo0056/statehood-self-determination` (2020 Census exact; Vintage 2025 refresh D.C. `693,645` / PR `3,184,835` / VT `644,663` / WY `588,753` noted), `xpo0056/free-association` (PR CEE Jan 2025 certified `29.57%` / `313,259` exact), `xpo0056/keep-current-status` (PR CEE `181,200` blank = `14.34%` [`~14%`]; `16.17%` incl. invalid; Statehood `49.13%` of all ballots exact), `xpo0105/popular-election-of-senators` (71 deadlocks / 17 seats 1885–1912 exact — credit Ralph A. Rossum explicitly alongside Center for the Study of Federalism & Senate Historical Office Delaware 1901–1903). |
| **Factual, vintage, edition-label, or de-duplication repair (Policy 2)** | 7 | 1. **`xpo0009/free-market-capitalism`:** Stitches `$1.90/day` (2011 PPP: `36%` in 1990) with `$2.15/day` (2017 PPP: `<9%` in 2023) → refresh to single World Bank June 2025 `$3.00/day` (2021 PPP) series (`43%` in 1990 → `10.1%` in 2024 / projected `9.8%` in 2026).<br>2. **`xpo0009/authoritarian-order`:** Mislabels *Freedom in the World 2024* (covering 2023, 18th year) as `"2023"` → refresh to **2026 edition** (20th consecutive year of decline, `21%` Free down from `46%` in 2005).<br>3. **`xpo0009/democratic-socialism`:** Wrong OECD benchmark (`46.3%`) & U.S. (`36–38%`) for 2024 → repair to OECD avg `42.6%` (2023; EU-27 `49.4%` in 2025) and U.S. `39.6%–39.7%` (2024) / `39.8%` (2025), with revised 2024–25 Nordic shares.<br>4. **`xpo0011/democratic-majoritarianism`:** Undated 2023 vintage (`84 of 195`) → refresh to **Freedom in the World 2026: `88 of 195` countries Free (45.1%)**.<br>5. **`xpo0011/institutional-functionalism-output-legitimacy`:** Verbatim duplicate of `xpo0009/authoritarian-order` (including the `"2023"` edition error) → differentiate to **Pew Global Attitudes (Spring 2024–2026)** democratic dissatisfaction (`54%` median across 16 high-income nations in Spring 2026) tracking economic ratings.<br>6. **`xpo0053/reform-the-college`:** Stale April 2024 NPVIC count (`17 states + D.C. = 209 EVs / 61 short`) → refresh for **Virginia's April 13, 2026 enactment**: **`18 states + D.C. = 222 EVs — 48 short of 270`**.<br>7. **`xpo0054/reform-the-ballot`:** March 2026 `49 jurisdictions` → refresh to **FairVote December 2026: `51 jurisdictions`** (after Nov 2026 Irvine/Longmont adoptions & Alaska repeal defeat `54%–46%`). |
| **Counter-pole statistics replaced with pole-aligned sources (Policy 1 & Batch 8)** | 2 | 1. **`xpo0053/keep-the-electoral-college`:** Shipped Pew Sept 2024 (`63%` popular vote vs `35%` keep) is counter-pole → replace with **55 of 60** U.S. presidential elections (**46 of 51 / 90.2%** since 1824) aligning popular and electoral winners across **51 separate state/D.C. contests** that contain recounts.<br>2. **`xpo0054/keep-the-current-system`:** Shipped ERS (`<55 countries ... minority choice worldwide`) is explicitly counter-pole → replace with **ERS / ACE-IDEA** (`59%` of global parliamentary population — most individual voters worldwide — under plurality-majority) paired with **Pettigrew & Radley (2025)** (`4.8%` mismarked RCV ballots / `~10×` rejection risk across ~3M cast-vote records). |
| **`"No reliable statistic found."` upgraded to disclosed proxies (Policy 1 & Batch 8)** | 18 | `xpo0004/authoritarian-right-traditionalist-fascist`, `xpo0004/libertarian-right-anarcho-capitalism-minarchism`, `xpo0004/libertarian-left-democratic-confederalism-anarcho-syndicalism`, `xpo0005/executive-mandate-decisive-sovereign`, `xpo0005/technocratic-meritocracy-rule-by-expertise`, `xpo0005/consensus-federation-veto-unanimity`, `xpo0009/technocratic-meritocracy`, `xpo0009/communitarian-localism`, `xpo0009/libertarian-voluntaryism`, `xpo0011/divine-right-cosmic-order`, `xpo0011/social-contract-hobbes-locke-rousseau`, `xpo0011/technocratic-epistocracy`, `xpo0011/revolutionary-vanguard`, `xpo0011/anarchist-voluntaryism`, `xpo0106/states-leave-by-mutual-agreement`, `xpo0106/states-secede-unilaterally`, `xpo0055/legislatures-with-fairness-rules`, `xpo0105/state-legislatures-choose-senators`. *(All 18 explicitly disclose scope and proxy limits.)* |

*(Total = `19 + 7 + 2 + 18 = 46` poles audited — verified mutually exclusive.)*

---

## Owner Calls Flagged (Undecided — Do Not Decide Here)

1. **Topic-scope alignment on `xpo0111` (*Proportional representation*):** The shipped question (`"Should a state's electors be allocated in proportion to its popular vote, instead of winner-take-all?"`) and Pole 1 (`winner-take-all`) address **U.S. Electoral College elector allocation**, while Pole 2 (`proportional-representation`: `"seats should mirror votes"`, `"forces coalition government"`, `"118 countries"` / `"130 countries ... lower chamber"`) addresses **legislative proportional representation**. Flagged for Jason's ruling before Polis integration: broaden the question to cover legislative & electoral allocation, OR re-scope Pole 2 specifically to proportional Electoral College allocation (following `YOBICHE-2026-12-15-GEOMETRY-RULINGS` order & migration rules if any label/scope changes).
2. **Confirm applying standing Policy 1 / Batch 8 replacements on Slice 4's 2 counter-pole statistics and 18 disclosed-proxy upgrades:** Under Jason's standing Batch 8 confirmation (`YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS`), Slice 4 proposes replacing the 2 counter-pole statistics (`xpo0053/keep-the-electoral-college`, `xpo0054/keep-the-current-system`) with pole-aligned sources and upgrading the 18 `"No reliable statistic found."` poles (largely political-philosophy matrix poles) to honestly labelled empirical/attitudinal/historical proxies. Note specifically **`xpo0011/revolutionary-vanguard`** (Lachapelle et al. 2020 regime-survival proxy explicitly disclaimed as organizational durability, not normative legitimacy) and **`xpo0004/authoritarian-right-traditionalist-fascist`** (WVS order-priority / Pew strong-leader proxy explicitly disclaimed as not measuring fascism) in case Jason prefers keeping exact `"No reliable statistic found."` on either philosophical pole.
3. **Confirm 2025–2026 Policy 2 refreshes & de-duplication (7 poles + optional Census Vintage 2025):** Confirm applying all 7 Policy 2 repairs/refreshes listed above (especially Virginia's April 2026 NPVIC enactment `18 states + D.C. = 222 EVs`, FairVote Dec 2026 `51` RCV jurisdictions, World Bank `$3.00/day` single PPP series, Freedom House 2026 edition fix, OECD/Eurostat 2024–25 benchmark fix, and de-duplicating `xpo0011/institutional-functionalism-output-legitimacy` onto Pew 2024–2026), plus optional Census Vintage 2025 refresh on `xpo0056/statehood-self-determination`.

---

## Topic-by-Topic Grounding Record (Slice 4: Topics 48–60)

### 48. `xpo0004` — The Classic Political Compass Tetrad
*Subcategory: the political order · Question: "Where do you stand on the two axes of political orientation — economic and authority?"*

#### Pole: `authoritarian-left-state-socialism` — Authoritarian Left (State Socialism)
- **Searches logged (verbatim):**
  1. `World Bank China lifted 800 million out of extreme poverty 1978 2015 1.2 billion 1993 2017 969 million China India`
  2. `state socialism planned economy positive liberty material security Karl Marx Lenin Karl Polanyi Maurice Dobb planning`
- **Sources consulted:** World Bank & Development Research Center of the State Council of China, 2022, *Four Decades of Poverty Reduction in China: Drivers, Insights for the World, and the Way Ahead* (nearly 800M lifted above `$1.90/day` [2011 PPP] since 1978; ~850M 1981–2015; 770M rural 1978–2020); World Bank, 2020, *Atlas of Sustainable Development Goals 2020* (global extreme poor fell from `1.9B` in 1993 to `689M` in 2017 = `~1.2B` reduction, with `969M` [~80%] in China and India); Marx, K. & Engels, F., 1848, *The Communist Manifesto*; Lenin, V.I., 1917, *The State and Revolution*; Dobb, M., 1948, *Soviet Economic Development Since 1917* (planned industrialization); Polanyi, K., 1944, *The Great Transformation* (decommodification of labor, land, and social protection); Berlin, I., 1958, *Two Concepts of Liberty* (formal negative vs. material positive liberty).
- **Sources rejected / not relied on:** Partisan pamphlets claiming China's post-1978 poverty reduction resulted solely from central planning without acknowledging hybrid market reforms (and vice versa on `xpo0009/free-market-capitalism`).
- **Statistic verdict — VERIFIED EXACT (DISCLOSURE & CROSS-POLE NOTE):** Both World Bank figures match official sources (`~800M` in China since 1978; `969M` of `~1.2B` [~80%] in China & India, 1993–2017, at `$1.90/day` 2011 PPP). Note June 2025 World Bank shift to `$3.00/day` (2021 PPP) and disclose that `xpo0009/free-market-capitalism` attributes the same post-1978 China/India gain to market-oriented reforms (both poles draw on opposite facets of China's hybrid state-directed market transition). Passes as printed.
- **Move assessed:** `"evidence that state-socialist economies delivered equality only by generalising poverty and repression, or a working model of egalitarian planning that outperformed markets without the coercion."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0004:authoritarian-left-state-socialism#3` | equality requires a state strong enough to plan production, break private concentrations of power | `rewrite` | equality requires a state strong enough to plan production, break private concentrations of power, and guarantee housing, health, and work as rights rather than commodities. | Lenin, 1917, *The State and Revolution*; Dobb, 1948, *Soviet Economic Development*; Polanyi, 1944, *The Great Transformation* (folds mechanical split `#4`) |
| `R:xpo0004:authoritarian-left-state-socialism#4` | guarantee housing, health and work as rights rather than commodities | `retire` | — *(bare infinitive clause mechanically split off `#3`; folded into `#3` above)* | Mechanical sentence-split repair (folds into `R:xpo0004:authoritarian-left-state-socialism#3`) |
| `R:xpo0004:authoritarian-left-state-socialism#2` | liberty without material security is formal only. | `keep` | — | Marx, 1843, *On the Jewish Question*; Berlin, 1958, *Two Concepts of Liberty* (material conditions of positive liberty) |
| `R:xpo0004:authoritarian-left-state-socialism#5` | markets left alone reproduce class power in new forms. | `keep` | — | Marx, 1867, *Capital*, Vol. I; Polanyi, 1944, *The Great Transformation*, Ch. 6 |

#### Pole: `authoritarian-right-traditionalist-fascist` — Authoritarian Right (Traditionalist / Fascist)
- **Searches logged (verbatim):**
  1. `authoritarian right traditionalism Joseph de Maistre Carl Schmitt Roger Scruton hierarchy order belonging continuity political philosophy`
  2. `traditionalist authoritarian political order empirical proxy World Values Survey Pew authority order stability support global`
- **Sources consulted:** de Maistre, J., 1797, *Considerations on France* (hierarchy, throne-and-altar continuity against revolutionary atomization); Schmitt, C., 1922, *Political Theology*, & 1927, *The Concept of the Political* (sovereign authority, friend–enemy political unity, defense of national continuity); Scruton, R., 1980, *The Meaning of Conservatism*, Macmillan (organic belonging and inherited institutions — noting Scruton's explicit constitutionalist rejection of fascism); World Values Survey, Wave 7 (`v5.0`, 2017–2022, ~66 countries/territories, `"Maintaining order in the nation"` #1 global first-choice goal at `40.0%` vs `25.3%` rising prices, `22.6%` more say, `12.2%` free speech); Pew Research Center, Feb 2024 (Spring 2023 survey, 24 nations, `n=30,861`: median `31%` endorse strong-leader or military rule; `26%` strong leader, `15%` military).
- **Sources rejected / not relied on:** Extremist manifestos treated as empirical claims; unverified polling infographics conflating conservative traditionalism with totalitarian fascism.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Global attitude surveys provide an honest, explicitly scoped proxy for demand for order and strong authority (distinct from endorsement of fascism): `"In World Values Survey Wave 7 (v5.0), 'maintaining order in the nation' was the top global first-choice national goal at 40.0% (ahead of fighting rising prices at 25.3%, more say at 22.6%, and free speech at 12.2%); separately, a Pew Research Center 24-nation survey (Feb 2024; Spring 2023 data, n=30,861) found a median 31% endorsing either a strong leader (26%) or military rule (15%) — disclosed as global order-and-authority attitude proxies rather than support for fascism."`
- **Move assessed:** `"evidence that such regimes reliably destroyed the traditions and communities they claimed to protect, or that strong traditional societies can renew themselves without authoritarian rule."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0004:authoritarian-right-traditionalist-fascist#1` | a nation needs hierarchy, shared tradition and a state willing to defend them against dissolution | `keep` | — | de Maistre, 1797, *Considerations on France*; Schmitt, 1927, *The Concept of the Political*; Scruton, 1980, *The Meaning of Conservatism* (distinguishing constitutional traditionalism from fascism) |
| `R:xpo0004:authoritarian-right-traditionalist-fascist#2` | order and belonging precede individual choice. | `keep` | — | de Maistre, 1797; Scruton, 1980, Ch. 1–2 (inherited social allegiance preceding abstract contract) |
| `R:xpo0004:authoritarian-right-traditionalist-fascist#3` | a people that will not defend its own continuity dissolves into atomised consumers. | `keep` | — | Schmitt, 1927, *The Concept of the Political* (critique of liberal depoliticization into commercial individualism); traditionalist political philosophy |

#### Pole: `libertarian-right-anarcho-capitalism-minarchism` — Libertarian Right (Anarcho-Capitalism / Minarchism)
- **Searches logged (verbatim):**
  1. `Robert Nozick Anarchy State and Utopia Murray Rothbard minarchism anarcho-capitalism taxation coercion private law David Friedman`
  2. `Heritage Index of Economic Freedom Fraser Economic Freedom of the World GDP per capita correlation private arbitration commercial law`
- **Sources consulted:** Nozick, R., 1974, *Anarchy, State, and Utopia*, Basic Books (night-watchman minarchism; taxation of earnings "on a par with forced labor"); Rothbard, M.N., 1982, *The Ethics of Liberty*, Humanities Press (anarcho-capitalist non-aggression and private legal order); Friedman, D.D., 1973/2014, *The Machinery of Freedom* (polycentric competing rights-enforcement agencies); Benson, B.L., 1990, *The Enterprise of Law*, & Bernstein, L., 1992, *Journal of Legal Studies* (private commercial arbitration); Fraser Institute, 2026, *Economic Freedom of the World* (31st ed., 165 jurisdictions: top quartile `$66,434` avg GDP/capita & `79` yrs life expectancy vs `$10,751` & `62` yrs bottom quartile; caveat that *Legal System & Property Rights* drives most correlation while *Size of Government* correlates weakly); Paniagua, P., empirical study of the 1958 New York Convention on private commercial arbitration (`+77%` bilateral FDI, `+30%` bilateral trade).
- **Sources rejected / not relied on:** Claims treating high Fraser Economic Freedom scores (e.g., Switzerland, Denmark, Singapore) as empirical proof of stateless anarcho-capitalism without disclosing mixed-state institutions.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"In the Fraser Institute's Economic Freedom of the World (31st ed., 2026; 165 jurisdictions), top-quartile economies average $66,434 GDP per capita and 79-year life expectancy versus $10,751 and 62 years in the bottom quartile — disclosed as a proxy for freer market states (driven primarily by legal/property-rights security rather than small government size) rather than stateless anarcho-capitalism; on private law, treaty-backed international commercial arbitration under the 1958 New York Convention has been empirically linked to large gains in cross-border trade and investment."`
- **Move assessed:** `"evidence that minimal states were captured by private power worse than public power, or that private provision of law, defence and money failed in practice where it was tried."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0004:libertarian-right-anarcho-capitalism-minarchism#1` | taxation and regulation are coercion | `keep` | — | Nozick, 1974, *Anarchy, State, and Utopia*, Ch. 7; Rothbard, 1982, *The Ethics of Liberty*, Ch. 22 |
| `R:xpo0004:libertarian-right-anarcho-capitalism-minarchism#2` | markets plus property rights coordinate society without rulers | `keep` | — | Hayek, 1945; Rothbard, 1982; Friedman, D., 1973/2014, *The Machinery of Freedom* |
| `R:xpo0004:libertarian-right-anarcho-capitalism-minarchism#3` | the state should shrink to courts, defence and contract, or vanish. | `keep` | — | Nozick, 1974 (minarchist night-watchman state); Rothbard, 1982 & Friedman, D., 2014 (anarcho-capitalism) |
| `R:xpo0004:libertarian-right-anarcho-capitalism-minarchism#4` | voluntary exchange and private law outperform political allocation. | `framing` | proponents contend that voluntary exchange and private legal ordering outperform political allocation. | Friedman, D., 2014; Benson, 1990; Fraser Institute, 2026 (Policy 3 holder-voice framing for contested efficiency claim) |

#### Pole: `libertarian-left-democratic-confederalism-anarcho-syndicalism` — Libertarian Left (Democratic Confederalism / Anarcho-Syndicalism)
- **Searches logged (verbatim):**
  1. `Abdullah Ocalan democratic confederalism Murray Bookchin Rudolf Rocker anarcho-syndicalism federated communes workplace democracy`
  2. `Mondragon cooperative federation worker cooperatives empirical survival productivity Rojava democratic confederalism communes data`
- **Sources consulted:** Rocker, R., 1938, *Anarcho-Syndicalism: Theory and Practice* (federated workplace unions dismantling both state and capitalist hierarchies); Bookchin, M., 1991/2015, *The Next Revolution: Popular Assemblies and the Promise of Direct Democracy* (libertarian municipalism); Öcalan, A., 2005/2011, *Democratic Confederalism* (non-state federated communes; note Rojava reached 4,000+ communes at peak before integrating into the Syrian state in August 2026); Mondragon Cooperative Corporation, 2024–2025 Annual Reports (`81` federated cooperatives, `71,415` workers, `€11.32B` revenue, `~6:1` executive-to-worker pay cap; disclosing non-member workforce in foreign subsidiaries); Burdín, G., 2014, "Are Worker-Managed Firms More Likely to Fail Than Conventional Enterprises? Evidence from Uruguay", *ILR Review*, 67(1): 202–238 (`29%` lower hazard of exit for worker cooperatives); Doucouliagos, C., 1995, *ILR Review*, 49(1): 58–77 (meta-analysis of 43 studies on worker participation & productivity); Pérotin, V., 2012/2014 (comparative worker-cooperative survival and productivity reviews).
- **Sources rejected / not relied on:** Unverified activist counts of Rojava commune participation lacking independent demographic auditing.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Spain's Mondragon Cooperative Corporation operates as a federation of 81 worker cooperatives employing 71,415 people with €11.32 billion in revenue (2024–2025, with roughly a 6:1 pay cap among core co-op members, though foreign subsidiaries employ non-member workers), and an econometric study of Uruguay found worker-managed cooperatives had a 29% lower failure rate than conventional firms (Burdín, ILR Review, 2014) — disclosed as empirical proxies for federated workplace democracy inside market states rather than stateless confederalism."`
- **Move assessed:** `"evidence that federated communes could not coordinate defence, infrastructure or welfare at scale, or that large federations of communes reproduced hierarchy under new names."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0004:libertarian-left-democratic-confederalism-anarcho-syndicalism#1` | both state and capital are hierarchies to be replaced by federated workplaces and communes | `keep` | — | Rocker, 1938, *Anarcho-Syndicalism*; Bookchin, 2015, *The Next Revolution*; Öcalan, 2011, *Democratic Confederalism* |
| `R:xpo0004:libertarian-left-democratic-confederalism-anarcho-syndicalism#2` | freedom and equality stand or fall together. | `keep` | — | Rocker, 1938; Bakunin, 1871 ("liberty without socialism is privilege and injustice; socialism without liberty is slavery and brutality"); Bookchin, 2015 |
| `R:xpo0004:libertarian-left-democratic-confederalism-anarcho-syndicalism#3` | direct democracy in the workplace and the neighbourhood is the only self-government that is real. | `keep` | — | Bookchin, 2015 (libertarian municipalism); Öcalan, 2011; Pérotin, 2014 |

---

### 49. `xpo0005` — Decision Ecology
*Subcategory: the political order · Question: "Who should decide, and how — executive, experts, assembly, or consensus?"*

#### Pole: `executive-mandate-decisive-sovereign` — Executive Mandate (Decisive Sovereign)
- **Searches logged (verbatim):**
  1. `Alexander Hamilton Federalist No 70 energy in the executive unitary executive Thomas Hobbes Leviathan Carl Schmitt crisis decision`
  2. `executive emergency powers crisis response speed empirical study strong executive vs parliamentary coalition decision speed`
- **Sources consulted:** Hamilton, A., Mar 1788, *Federalist No. 70* ("Energy in the Executive" — unity, decision, activity, secrecy, dispatch, and clear blameworthiness vs. plural councils); Hobbes, T., 1651, *Leviathan*, Ch. 17–19; Schmitt, C., 1922, *Political Theology* (sovereign decision in the state of exception); Toshkov, D., Carroll, B. & Yesilkagit, K., 2021, *Journal of European Public Policy* (31 European states: centralized unitary executives acted faster on early pandemic closures than federal states); Nelson, M.J., 2021 (150+ countries: faster initial emergency action in unitary systems); Bjørnskov, C. & Voigt, S., 2021, *Public Choice* (natural disasters 1985–2016: presidential democracies suffered fewer fatalities than parliamentary systems, though excessive unchecked emergency powers correlated with more deaths); Angelova, M. et al., 2018, *European Journal of Political Research* (5,600 policy reforms: wider coalition ideological distance slowed reform); Chiplunkar, G. & Das, S., 2021 (counter-evidence showing null difference in overall COVID mortality between autocracies and democracies).
- **Sources rejected / not relied on:** Partisan commentary extrapolating single-country pandemic lockdowns into universal proof of executive superiority.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Comparative crisis-governance studies find that centralized unitary executives enacted early emergency measures faster than federal systems across 31 European states (Toshkov, Carroll & Yesilkagit, JEPP, 2021) and that wider coalition ideological distance slowed legislative action across 5,600 reforms (Angelova et al., EJPR, 2018); Bjørnskov & Voigt (Public Choice, 2021; 1985–2016 disasters) found presidential democracies saved more lives than parliamentary ones, though unchecked emergency powers correlated with higher mortality — disclosed as institutional speed-and-coordination proxies with mixed long-run outcome evidence."`
- **Move assessed:** `"evidence that decisive executives systematically produced worse long-run decisions than slower bodies, or that a well-designed assembly could act fast without a single decider."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0005:executive-mandate-decisive-sovereign#1` | someone must be able to decide and be blamed | `keep` | — | Hamilton, 1788, *Federalist No. 70* (unity fixes clear responsibility and censure) |
| `R:xpo0005:executive-mandate-decisive-sovereign#2` | assemblies diffuse responsibility until no one answers for outcomes. | `keep` | — | Hamilton, 1788, *Federalist No. 70* (plurality "tends to conceal faults and destroy responsibility"); Angelova et al., 2018, *EJPR* |
| `R:xpo0005:executive-mandate-decisive-sovereign#3` | crises — war, pandemic, financial collapse — do not wait for consensus. | `keep` | — | Hamilton, 1788; Hobbes, 1651, *Leviathan*; Schmitt, 1922; Toshkov et al., 2021, *JEPP* |

#### Pole: `technocratic-meritocracy-rule-by-expertise` — Technocratic Meritocracy (Rule by Expertise)
- **Searches logged (verbatim):**
  1. `Plato philosopher king Daniel Bell political meritocracy Jason Brennan epistocracy independent central bank FDA regulatory expertise`
  2. `Pew Research World Values Survey support rule by experts technocracy global percentage Singapore governance effectiveness`
- **Sources consulted:** Plato, *Republic*, Books V–VI (rule by trained epistemic guardians); Bell, D.A., 2015, *The China Model: Political Meritocracy and the Limits of Democracy*, Princeton Univ. Press; Brennan, J., 2016, *Against Democracy*, Princeton Univ. Press; Federal Reserve Act & statutory central-bank independence literature; U.S. FDA clinical-evidence review framework; Pew Research Center, Feb 2024 (Spring 2023 survey, 24 nations, `n=30,861`: median `58%` say `"experts, not elected officials, make decisions according to what they think is best for the country"` would be a good way to govern — up from `49%` across 38 nations in 2017, and the highest-supported non-democratic option vs `26%` strong leader and `15%` military rule).
- **Sources rejected / not relied on:** Uncited claims about public trust in technocrats lacking multi-country denominators.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"In a Pew Research Center survey of 24 nations (Feb 2024; Spring 2023 data, n=30,861), a median 58% of respondents viewed 'experts, not elected officials, making decisions according to what they think is best for the country' as a good way to govern — up from 49% across 38 nations in 2017 and far ahead of strong-leader (26%) or military rule (15%) — disclosed as a global public-attitude proxy toward expert governance rather than a direct measure of technocratic policy performance."`
- **Move assessed:** `"evidence that expert rule repeatedly served the expert class's interests over the public's, or that experts systematically disagreed with each other on the very questions they claimed to settle."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0005:technocratic-meritocracy-rule-by-expertise#1` | monetary, epidemiological and engineering questions have right answers expertise can find | `keep` | — | Plato, *Republic*; Brennan, 2016, *Against Democracy*; Federal Reserve & FDA technical-independence rationales |
| `R:xpo0005:technocratic-meritocracy-rule-by-expertise#2` | putting them to majorities or patrons wastes knowledge. | `rewrite` | putting technical questions to majorities or political patrons wastes specialist knowledge and invites demagoguery into domains where error kills. | Bell, 2015, *The China Model*; Brennan, 2016; Plato, *Republic* (folds mechanical split `#3`) |
| `R:xpo0005:technocratic-meritocracy-rule-by-expertise#3` | invites demagoguery into domains where error kills. | `retire` | — *(subjectless verb phrase mechanically split off `#2`; folded into `#2` above)* | Mechanical sentence-split repair (folds into `R:xpo0005:technocratic-meritocracy-rule-by-expertise#2`) |

#### Pole: `direct-deliberative-democracy-assembly` — Direct Deliberative Democracy (Assembly)
- **Searches logged (verbatim):**
  1. `Ireland Citizens Assembly 2016 2018 99 citizens 64 percent abortion repeal May 2018 66.4 percent referendum`
  2. `James Fishkin deliberative polling Helene Landemore Open Democracy OECD Catching the Deliberative Wave sortition`
- **Sources consulted:** Citizens' Assembly of Ireland, 2017, *First Report and Recommendations of the Citizens' Assembly: The Eighth Amendment of the Constitution* (99 randomly selected citizens + Chair Justice Mary Laffoy; April 2017 vote: `87%` against retaining Eighth in full, `64%` recommended abortion access `"without restriction as to reason"`, later legislated by the Oireachtas up to 12 weeks); Referendum Commission Ireland, May 25, 2018 (36th Amendment passed `66.40%` Yes: `1,429,981` Yes to `723,632` No; `64.13%` turnout); Fishkin, J.S., 2018, *Democracy When the People Are Thinking*, Oxford Univ. Press (Deliberative Polling); Landemore, H., 2020, *Open Democracy: Reinventing Popular Rule for the Twenty-First Century*, Princeton Univ. Press (sortition and lottocratic representation); OECD, 2020, *Innovative Citizen Participation and New Democratic Institutions: Catching the Deliberative Wave* (289 representative deliberative processes; updated 2023 OECD Deliberative Democracy Database: `>600` documented cases).
- **Sources rejected / not relied on:** Press summaries conflating the Assembly's 64% unrestricted-reason ballot with the Oireachtas's later 12-week statutory threshold.
- **Statistic verdict — VERIFIED EXACT (MINOR PRECISION NOTE):** Ireland's Citizens' Assembly (2016–2018) comprised 99 stratified-random citizens (+ Chair), voted `64%` in April 2017 for terminations without restriction as to reason, and the May 25, 2018 referendum passed `66.40%` Yes (`1,429,981` vs `723,632`). Precision note: the 12-week gestational limit was set subsequently by the parliamentary committee and legislation rather than inside the Assembly's 64% question itself. Passes as printed (recommended minor precision trim).
- **Move assessed:** `"evidence that citizen assemblies were captured by whoever set their information and agenda, or that their recommendations were systematically ignored or worse than elected bodies' decisions."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0005:direct-deliberative-democracy-assembly#1` | decisions are legitimate when made by those who live with them | `keep` | — | Landemore, 2020, *Open Democracy*; Rousseau, 1762, *The Social Contract* |
| `R:xpo0005:direct-deliberative-democracy-assembly#2` | ordinary citizens deliberating with good information judge well | `framing` | proponents argue that ordinary citizens deliberating with balanced evidence reach reasoned, well-informed judgments | Fishkin, 2018, *Democracy When the People Are Thinking*; OECD, 2020, *Catching the Deliberative Wave* (Policy 3 holder voice) |
| `R:xpo0005:direct-deliberative-democracy-assembly#3` | representation is a compromise, not an ideal. | `keep` | — | Landemore, 2020, *Open Democracy*, Ch. 2–4 (critique of electoral aristocracy); Rousseau, 1762 |
| `R:xpo0005:direct-deliberative-democracy-assembly#4` | sortition breaks the grip of parties, money and career politicians. | `framing` | advocates hold that random selection (sortition) breaks the grip of parties, donors, and career politicians on public deliberation. | Landemore, 2020; OECD Deliberative Democracy Database, 2023 (`>600` RDPs) (Policy 3 holder voice) |

#### Pole: `consensus-federation-veto-unanimity` — Consensus Federation (Veto / Unanimity)
- **Searches logged (verbatim):**
  1. `Arend Lijphart consociationalism John C Calhoun concurrent majority Swiss Federal Council EU unanimity veto`
  2. `Arend Lijphart Patterns of Democracy 36 democracies consensus vs majoritarian empirical outcomes proxy`
- **Sources consulted:** Lijphart, A., 1977, *Democracy in Plural Societies*, Yale Univ. Press (consociationalism and mutual minority veto); Lijphart, A., 1999/2012, *Patterns of Democracy: Government Forms and Performance in Thirty-Six Countries*, 2nd ed., Yale Univ. Press (36 democracies: consensus democracies matched majoritarian on growth/unemployment, averaged `~4.8` pp lower inflation in 1980–1993, and scored higher on turnout, satisfaction, and social outcomes — noting methodological critiques by Taagepera, Roller, and Norris, plus corporatism/central-bank-independence confounders); Calhoun, J.C., 1851, *A Disquisition on Government* (concurrent majority); Swiss Federal Council ("magic formula" grand-coalition executive since 1959); Treaty on European Union, Art. 31(1) (unanimity in Common Foreign and Security Policy).
- **Sources rejected / not relied on:** Simplified summaries attributing Lijphart's entire inflation/welfare gap solely to veto rules without disclosing broader consensus-index components.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"In Arend Lijphart's Patterns of Democracy (1999/2012; 36 democracies), consensus-oriented democracies matched majoritarian ones on economic growth and unemployment, averaged roughly 4.8 percentage points lower inflation (1980–1993), and scored higher on democratic satisfaction and voter turnout — disclosed as a proxy for broad consensus power-sharing (methodologically debated and broader than strict unanimity vetoes, with central-bank independence and corporatism as contributing factors)."`
- **Move assessed:** `"evidence that veto systems reliably produced paralysis in the face of common threats, or that a federation with vetoes could not defend itself, fund itself or reform itself."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0005:consensus-federation-veto-unanimity#1` | no unit should be governed against its will on fundamentals, so federation by consent protects diversity and minorities | `keep` | — | Lijphart, 1977, *Democracy in Plural Societies*; Calhoun, 1851, *A Disquisition on Government*; TEU Art. 31(1) |
| `R:xpo0005:consensus-federation-veto-unanimity#2` | slow agreement beats imposed uniformity. | `keep` | — | Swiss Federal Council ("magic formula" since 1959); Lijphart, 2012, *Patterns of Democracy* |
| `R:xpo0005:consensus-federation-veto-unanimity#3` | a veto is the only real guarantee a small member will not be sacrificed to a large one. | `keep` | — | Calhoun, 1851 (concurrent majority); Lijphart, 1977 (mutual veto); EU CFSP unanimity rationale |

---

### 50. `xpo0009` — Macro Political Matrix Hexad
*Subcategory: the political order · Question: "Six civilizational operating systems — how strongly does each speak to you as the way society should be run?"*

#### Pole: `free-market-capitalism` — Free-Market Capitalism
- **Searches logged (verbatim):**
  1. `World Bank global extreme poverty 36 percent 1990 below 9 percent 2023 2024 2025 2026 poverty rate`
  2. `Friedrich Hayek The Use of Knowledge in Society Adam Smith Deirdre McCloskey Bourgeois Dignity market price signal`
- **Sources consulted:** World Bank Poverty & Inequality Platform (PIP), June 2025 & Sept 2026 updates (switched International Poverty Line to `$3.00/day` in 2021 PPP: global extreme poverty fell from `43%` in 1990 [`~2.3B`] to `10.1%` in 2024 [`~824M`], projected `9.8%` [`~811M`] in 2026 — `~1.5B` fewer people; notes prior `$1.90/day` 2011 PPP gave `36%` in 1990 while `$2.15/day` 2017 PPP gave `37.9%` in 1990 and `8.5%` in 2023–2024); World Bank, 2020, *Atlas of SDGs* (`969M` of `1.2B` in China & India, 1993–2017); Smith, A., 1776, *The Wealth of Nations*; Hayek, F.A., Sept 1945, "The Use of Knowledge in Society", *American Economic Review*, 35(4): 519–530; McCloskey, D.N., 2010, *Bourgeois Dignity: Why Economics Can't Explain the Modern World*, Univ. of Chicago Press ("Great Enrichment": ≥16× real income per capita since 1800).
- **Sources rejected / not relied on:** Secondary charts mixing `$1.90/day` (2011 PPP) 1990 baselines with `$2.15/day` (2017 PPP) 2023 rates without noting the PPP rebasing.
- **Statistic verdict — POLICY 2 DATASET-STITCHING & VINTAGE REPAIR (OWNER CALL #3):** The shipped `36% (1990)` came from the old `$1.90/day` (2011 PPP) series while `"under 9% by 2023"` (`8.5%`) came from the `$2.15/day` (2017 PPP) series (where 1990 was `37.9%`). **Proposed Policy 2 repair (single consistent June 2025 `$3.00/day` 2021 PPP standard, Sept 2026 World Bank PIP):** `"under the World Bank's updated $3.00/day (2021 PPP) extreme-poverty line (Sept 2026 PIP), global extreme poverty fell from 43% in 1990 (~2.3 billion) to 10.1% in 2024 (~824 million; projected 9.8% in 2026), with China and India's post-reform growth accounting for roughly 80% of the 1.2 billion who exited extreme poverty from 1993 to 2017 (World Bank Atlas of SDGs, 2020; note that state-socialist and market defenders contest attribution for China's hybrid model)."`
- **Move assessed:** `"evidence that its prosperity depended on exclusions — colonies, monopolies, unpriced damage — it could not survive without, or that market growth had stopped lifting the poorest."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:free-market-capitalism#1` | markets, property and contract have produced the largest rises in living standards in history | `framing` | proponents argue that markets, secure property rights, and enforceable contracts have produced the largest sustained rises in living standards in history | McCloskey, 2010, *Bourgeois Dignity* ("Great Enrichment"); Smith, 1776; World Bank PIP, 2026 (Policy 3 holder voice) |
| `R:xpo0009:free-market-capitalism#2` | a regime should organise around what demonstrably enriches ordinary life. | `keep` | — | Smith, 1776, *The Wealth of Nations*, Book I; McCloskey, 2010 |
| `R:xpo0009:free-market-capitalism#3` | the price mechanism coordinates millions of strangers better than any planner. | `framing` | defenders contend that the decentralized price mechanism coordinates millions of strangers more effectively than any central planner can. | Hayek, 1945, *American Economic Review*, 35(4): 519–530 (Policy 3 holder voice) |

#### Pole: `technocratic-meritocracy` — Technocratic Meritocracy
- **Searches logged (verbatim):**
  1. `Singapore civil service meritocracy Lee Kuan Yew Confucian imperial examination Daniel Bell The China Model`
  2. `World Bank Worldwide Governance Indicators Singapore Government Effectiveness percentile GDP per capita 1965 2024`
- **Sources consulted:** Lee Kuan Yew, 1994, *Foreign Affairs* interview (Zakaria, "Culture Is Destiny") & Singapore Public Service Commission meritocratic recruitment tradition; Imperial Chinese *keju* civil-service examination historiography; Bell, D.A., 2015, *The China Model*, Princeton Univ. Press; World Bank, 2025, *Worldwide Governance Indicators (WGI)* (Singapore ranked `#1` of `205` economies in Government Effectiveness at `95.17/100` in 2025; `100th` percentile in 2023); World Bank, *World Development Indicators (WDI)* (Singapore nominal GDP per capita rose from `$516.53` in 1965 to `$94,897` in 2024 [revised] and `$98,814` in 2025 — ~16× real growth).
- **Sources rejected / not relied on:** Unaudited claims asserting Singapore's model transfers unchanged to continental multi-ethnic federations.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Singapore — the benchmark contemporary civil-service meritocracy — ranked #1 of 205 economies in Government Effectiveness (95.17/100, World Bank Worldwide Governance Indicators, 2025), while its nominal GDP per capita grew from $516.53 in 1965 to $94,897 in 2024 and $98,814 in 2025 (World Bank WDI, roughly 16-fold real growth) — disclosed as a single-city-state case proxy rather than proof that meritocracy generalizes across large countries."`
- **Move assessed:** `"evidence that merit selection entrenched a closed caste calling itself merit, or that examination-selected rulers governed worse than elected ones on the outcomes that matter."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:technocratic-meritocracy#1` | complex societies are engineering problems at scale, and rule by the competent, selected by examination and record, beats rule by inheritance, wealth or applause. | `keep` | — | Bell, 2015, *The China Model*; Lee Kuan Yew, 1994; Confucian *keju* examination tradition |
| `R:xpo0009:technocratic-meritocracy#2` | competence can be tested, while popularity cannot. | `keep` | — | Bell, 2015, Ch. 2; Plato, *Republic* |

#### Pole: `authoritarian-order` — Authoritarian Order
- **Searches logged (verbatim):**
  1. `Freedom House Freedom in the World 2024 2025 2026 20 percent Free 18th 19th 20th consecutive year decline`
  2. `Thomas Hobbes Leviathan Samuel Huntington Political Order in Changing Societies Lee Kuan Yew authoritarian stability`
- **Sources consulted:** Freedom House, Mar 2026, *Freedom in the World 2026* (covering 2025: **20th consecutive year** of global freedom decline — 54 countries declined vs 35 improved; `21%` of global population live in countries rated Free [down from `46%` in 2005], `39%` Partly Free, `40%` Not Free; clarifies that *2024* covering 2023 was the 18th consecutive year at `20%` Free, whereas *2023* covering 2022 was the 17th); Hobbes, T., 1651, *Leviathan*, Ch. 13 & 17; Huntington, S.P., 1968, *Political Order in Changing Societies*, Yale Univ. Press (authority and institutionalization must precede liberty in fractured societies); Lee Kuan Yew ("Lee Thesis", and Amartya Sen's 1999 counter-critique).
- **Sources rejected / not relied on:** Unattributed references confusing Freedom House report publication years with the calendar year covered.
- **Statistic verdict — POLICY 2 EDITION-LABEL & VINTAGE REPAIR (OWNER CALL #3):** The shipped text attributes `"18th consecutive year"` to `"Freedom in the World 2023"`, which is an edition-year slip (*2024* covering 2023 was the 18th consecutive year; *2023* was the 17th). **Proposed Policy 2 repair (2026 refresh):** `"only 21% of the world's population lives in countries rated Free (down from 46% in 2005), alongside 39% Partly Free and 40% Not Free, marking a 20th consecutive year of global freedom decline (Freedom House, Freedom in the World 2026, covering 2025) — for most of humanity, non-free or partially free order remains the lived reality."`
- **Move assessed:** `"evidence that authoritarian order reliably consumed itself in succession crises and corruption, or that a society moved from disorder to liberty without passing through strongman rule."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:authoritarian-order#1` | when societies fragment, order — one authority, one law, enforced — is the precondition of every other good, including eventual liberty. | `keep` | — | Hobbes, 1651, *Leviathan*, Ch. 13 & 17; Huntington, 1968, *Political Order in Changing Societies*, Ch. 1 |
| `R:xpo0009:authoritarian-order#2` | without order there is no market, no court and no vote worth having. | `keep` | — | Hobbes, 1651; Huntington, 1968; Lee Kuan Yew, 1994 |

#### Pole: `democratic-socialism` — Democratic Socialism
- **Searches logged (verbatim):**
  1. `OECD 2024 2025 general government spending GDP Finland 57.8 Sweden 50.1 Denmark 46.5 Norway 47.8 United States`
  2. `Gosta Esping-Andersen Three Worlds of Welfare Capitalism Karl Polanyi Michael Harrington democratic socialism Nordic model`
- **Sources consulted:** OECD & Eurostat General Government Expenditure (% of GDP, 2024–2025 revised releases): Finland `57.7%–57.8%` (2024) / `57.5%–57.7%` (2025), Sweden `49.3%–50.5%` (2024) / `49.3%–49.9%` (2025), Norway `47.8%` (2024) / `49.4%–49.5%` (2025), Denmark `46.5%–47.3%` (2024) / `47.2%–48.0%` (2025), against an **OECD average of `42.6%`** (2023 latest published OECD-wide average; EU-27 `49.4%` in 2025) and **U.S. general government expenditure of `39.6%–39.7%` (2024) / `39.8%` (2025)**; Esping-Andersen, G., 1990, *The Three Worlds of Welfare Capitalism*, Princeton Univ. Press (social-democratic decommodification — noting Nordic states are mixed-market social democracies rather than public-ownership economies); Polanyi, K., 1944, *The Great Transformation*; Harrington, M., 1972/1989, *Socialism: Past and Future* (extending democracy into workplaces; Swedish Meidner wage-earner fund debates).
- **Sources rejected / not relied on:** Blog tables conflating EU-27 averages (~49%) or pandemic-era 2020 spikes with the 2023–2024 OECD average.
- **Statistic verdict — POLICY 2 FACTUAL BENCHMARK REPAIR (OWNER CALL #3):** The four Nordic figures closely match initial 2024 OECD/Eurostat releases, **but** the shipped `"OECD average of 46.3%"` and `"US figure of roughly 36–38%"` are inaccurate for 2024–2025 general government spending (OECD average was `42.6%` in 2023; EU-27 was `49.4%` in 2025; U.S. general government spending was `39.6%–39.7%` in 2024 and `39.8%` in 2025). **Proposed Policy 2 repair:** `"Nordic general government spending sits near half of GDP — Finland 57.5%–57.7%, Sweden 49.3%–49.9%, Norway 49.4%–49.5%, and Denmark 47.2%–48.0% in 2025 (OECD/Eurostat; 2024: 57.7%, 49.3%–50.5%, 47.8%, 46.5%–47.3%), against an OECD average of 42.6% (2023; EU-27 49.4% in 2025) and a US share of 39.8% (2025; 39.6%–39.7% in 2024) — sustaining high living standards under elected governments (noting Nordic states combine large universal welfare states with private-market production)."`
- **Move assessed:** `"evidence that economic democracy destroyed the productivity that funds social goods, or that Nordic-level spending produced Nordic-level stagnation when tried elsewhere."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:democratic-socialism#1` | democracy should extend into the economy — workplaces, housing, health — not stop at the factory gate | `keep` | — | Harrington, 1989, *Socialism: Past and Future*; Polanyi, 1944; Meidner Plan workplace-democracy tradition |
| `R:xpo0009:democratic-socialism#2` | public ownership under elected control reconciles equality with liberty. | `keep` | — | Harrington, 1989; democratic socialist political theory |
| `R:xpo0009:democratic-socialism#3` | the Nordic countries show generous welfare states can coexist with democracy and prosperity. | `framing` | proponents point to the Nordic countries as evidence that generous universal welfare states can coexist with democratic governance and high living standards. | Esping-Andersen, 1990, *The Three Worlds of Welfare Capitalism*; OECD/Eurostat, 2025 (Policy 3 holder voice; notes mixed-market structure) |

#### Pole: `communitarian-localism` — Communitarian Localism
- **Searches logged (verbatim):**
  1. `Alasdair MacIntyre After Virtue Michael Sandel Amitai Etzioni Catholic subsidiarity Quadragesimo Anno communitarianism`
  2. `Robert Putnam Bowling Alone social capital civic trust community empirical studies Raj Chetty Opportunity Insights`
- **Sources consulted:** Pius XI, 1931, *Quadragesimo Anno*, § 79 (principle of subsidiarity); MacIntyre, A., 1981, *After Virtue*, Univ. of Notre Dame Press; Sandel, M.J., 1982, *Liberalism and the Limits of Justice*, Cambridge Univ. Press; Etzioni, A., 1993, *The Spirit of Community*; Putnam, R.D., 2000, *Bowling Alone: The Collapse and Revival of American Community*, Simon & Schuster; Chetty, R. et al., Aug 2022, "Social capital I: measurement and associations with economic mobility", *Nature*, 608: 108–121 (21 billion friendships across 72.2 million U.S. adults: raising low-SES children's neighborhood cross-class connectedness to the high-SES average increases adult incomes by `~20%`); General Social Survey (GSS) / Pew Research Center (U.S. interpersonal social trust fell from `46%` in 1972 to `34%` in 2018 and 2023–2024).
- **Sources rejected / not relied on:** Nostalgic localism essays citing undated civic-decline percentages without GSS or Census denominators.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Analyzing 21 billion friendships across 72.2 million US adults, Chetty et al. (Nature, 2022) found that raising low-income children's cross-class neighborhood connectedness to the high-income average increases adult earnings by roughly 20%, while US generalized social trust fell from 46% in 1972 to 34% in 2018 and 2023–2024 (GSS / Pew) — disclosed as social-capital and civic-trust proxies rather than a direct measure of localist political regimes."`
- **Move assessed:** `"evidence that localism mainly protected local tyrannies and exclusion, or that the communities it romanticised had already dissolved from within before any outside force touched them."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:communitarian-localism#1` | people flourish in thick local communities of family, faith and place | `keep` | — | MacIntyre, 1981, *After Virtue*; Sandel, 1982; Etzioni, 1993, *The Spirit of Community* |
| `R:xpo0009:communitarian-localism#2` | a regime should protect those against both central state and global market. | `keep` | — | Pius XI, 1931, *Quadragesimo Anno*, § 79; Sandel, 1982; Polanyi, 1944 |
| `R:xpo0009:communitarian-localism#3` | scale destroys the bonds that make life meaningful, and subsidiarity keeps power human-sized. | `keep` | — | Pius XI, 1931, § 79; Putnam, 2000, *Bowling Alone*; Chetty et al., 2022, *Nature* 608: 108–121 |

#### Pole: `libertarian-voluntaryism` — Libertarian Voluntaryism
- **Searches logged (verbatim):**
  1. `Auberon Herbert voluntaryism Carl Watner Michael Huemer The Problem of Political Authority non-aggression consent`
  2. `Giving USA charitable giving civil society voluntary mutual aid Elinor Ostrom Governing the Commons empirical data`
- **Sources consulted:** Herbert, A., 1897, *The Right and Wrong of Compulsion by the State* (voluntaryism & voluntary taxation); Watner, C., 1982, *The Voluntaryist* (consent-only political ethics); Huemer, M., 2013, *The Problem of Political Authority*, Palgrave Macmillan; *Giving USA 2026* (U.S. charitable giving reached `$617.20 billion` in 2025); U.S. Census Bureau & AmeriCorps, 2025 *Civic Engagement and Volunteering (CEV) Supplement* (`83.8 million` / `30.6%` of U.S. adults volunteered formally — `5.5 billion` hours valued at `$198.1B` — plus `143.7 million` / `54.3%` informally helped neighbors); Ostrom, E., 1990, *Governing the Commons*, Cambridge Univ. Press; Cox, M., Arnold, G. & Villamayor Tomás, S., 2010, *Ecology and Society*, 15(4): 38 (meta-review of 91 empirical common-pool resource studies validating self-governing design principles).
- **Sources rejected / not relied on:** Claims equating charitable giving totals with capacity to replace national defense or entitlement budgets one-for-one.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Americans contributed $617.20 billion to charity in 2025 (Giving USA 2026), and 83.8 million US adults (30.6%) volunteered formally — 5.5 billion hours valued at $198.1 billion — alongside 143.7 million (54.3%) informally helping neighbors (US Census / AmeriCorps 2025 CEV), while Elinor Ostrom (1990) and a 91-study review (Cox et al., 2010) document durable non-state commons self-governance — disclosed as proxies for voluntary coordination within existing states rather than stateless societies."`
- **Move assessed:** `"evidence that purely voluntary orders could not supply defence, justice or relief in catastrophe, or that every attempted voluntary order was conquered or collapsed within a generation."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0009:libertarian-voluntaryism#1` | every legitimate human arrangement is consensual, so the regime ideal is no regime — only voluntary association, contract and exit. | `keep` | — | Herbert, 1897; Watner, 1982; Huemer, 2013, *The Problem of Political Authority*, Part I |
| `R:xpo0009:libertarian-voluntaryism#2` | coercion is wrong in itself, and a society of consenting adults needs no ruler at all. | `keep` | — | Herbert, 1897; Huemer, 2013; Ostrom, 1990, *Governing the Commons* |

---

### 51. `xpo0011` — Seven Theories of Political Legitimacy
*Subcategory: the political order · Question: "Where does the moral authority to govern originate?"*

#### Pole: `divine-right-cosmic-order` — Divine Right / Cosmic Order
- **Searches logged (verbatim):**
  1. `Robert Filmer Patriarcha Jacques-Benigne Bossuet Mandate of Heaven Thomas Aquinas Summa Theologiae divine right natural law`
  2. `Pew Research countries official state religion constitutional monarchy religious authority global count`
- **Sources consulted:** Filmer, R., 1680, *Patriarcha* (patriarchal divine right); Bossuet, J.-B., 1709, *Politics Drawn from the Very Words of Holy Scripture* (sacred authority accountable to God); Aquinas, T., *Summa Theologiae*, I–II, q. 90–96 (human law binds conscience only as aligned with eternal/natural law); Zhou Dynasty *Tianming* (Mandate of Heaven, *Book of Documents* — cosmic legitimacy conditional on righteous rule); Pew Research Center, Oct 2017 (analyzing 2015 data across 199 countries: `43` countries [`22%`] maintain an official state religion and `40` [`20%`] have a preferred/favored religion); Pew Research Center, Jul 2014 (`30` countries [`15%`] legally require the head of state to hold a specific religion).
- **Sources rejected / not relied on:** Unsourced encyclopedia lists mixing nominal ceremonial establishments with theocratic sovereignty.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Across 199 countries analyzed by Pew Research Center (2017, using 2015 data), 43 countries (22%) maintain an official state religion and another 40 (20%) give a religion preferred status, while 30 countries (15%) legally require their head of state to belong to a specific religion (Pew, 2014) — disclosed as an institutional proxy for religious state-legitimacy frameworks rather than direct assent to divine-right absolutism."`
- **Move assessed:** `"evidence that claims to divine warrant served only to immunise rulers from correction, or a theological argument from within the tradition itself that divine order requires consent."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:divine-right-cosmic-order#1` | authority mirrors a moral order higher than human preference, which is why it can bind consciences | `keep` | — | Aquinas, *Summa Theologiae*, I–II, q. 96, a. 4; Bossuet, 1709; Zhou *Tianming* tradition |
| `R:xpo0011:divine-right-cosmic-order#2` | a ruler accountable to God is limited by a law he did not make. | `keep` | — | Aquinas, *Summa Theologiae*, I–II, q. 95; Bossuet, 1709; Zhou Mandate of Heaven |
| `R:xpo0011:divine-right-cosmic-order#3` | a sacred order gives a people a reason to obey that no vote can supply. | `keep` | — | Filmer, 1680, *Patriarcha*; Bossuet, 1709 |

#### Pole: `social-contract-hobbes-locke-rousseau` — Social Contract (Hobbes / Locke / Rousseau)
- **Searches logged (verbatim):**
  1. `John Locke Second Treatise of Government consent of the governed right of revolution Jean-Jacques Rousseau Social Contract general will`
  2. `Comparative Constitutions Project popular sovereignty consent of the governed constitutions percentage global Pew democracy support`
- **Sources consulted:** Hobbes, T., 1651, *Leviathan* (covenant trading obedience for security); Locke, J., 1689, *Second Treatise of Government*, Ch. VIII & XIX (consent of the governed, natural rights, and right of revolution when the trust is broken); Rousseau, J.-J., 1762, *The Social Contract*, Book I (general will turning force into legitimate right); Comparative Constitutions Project (CCP v3.0: `>40%` of active national constitutions require popular ratification and `52.8%` permit amendment by popular referendum or citizen initiative); Pew Research Center, Feb 2024 (Spring 2023, 24 nations, `n=30,861`: median `77%` view representative democracy and `70%` direct democracy as good ways to govern).
- **Sources rejected / not relied on:** Secondary civics summaries claiming "every constitution" uses popular ratification without checking CCP denominators.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Over 40% of active national constitutions require popular ratification and 52.8% allow constitutional amendment via popular referendum or citizen initiative (Comparative Constitutions Project v3.0), while a median 77% across 24 nations endorse representative democracy and 70% direct democracy (Pew Research Center, Feb 2024; n=30,861) — disclosed as constitutional and attitudinal proxies for consent-of-the-governed legitimacy."`
- **Move assessed:** `"evidence that contract language merely disguised conquest or inheritance in every real state, or that no actual consent — tacit or otherwise — could be found for any existing government."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:social-contract-hobbes-locke-rousseau#1` | government is legitimate as the people's own act — they trade obedience for protection of life and rights, and may reclaim authority when the bargain is broken. | `keep` | — | Locke, 1689, *Second Treatise of Government*, Ch. VIII–IX & XIX; Hobbes, 1651; Rousseau, 1762 |
| `R:xpo0011:social-contract-hobbes-locke-rousseau#2` | the contract is what turns mere power into authority and makes revolution a right rather than a crime. | `keep` | — | Locke, 1689, Ch. XIX (§§ 221–243); Rousseau, 1762, *The Social Contract*, Book I, Ch. 3–6 |

#### Pole: `democratic-majoritarianism` — Democratic Majoritarianism
- **Searches logged (verbatim):**
  1. `Freedom House Freedom in the World 2024 2025 2026 84 85 88 of 195 countries Free`
  2. `Jeremy Waldron Law and Disagreement Kenneth May theorem Robert Dahl Democracy and Its Critics political equality majority rule`
- **Sources consulted:** Freedom House, Mar 2026, *Freedom in the World 2026* (`88 of 195` independent countries [`45.1%`] rated Free, plus 1 of 13 territories; `48` Partly Free, `59` Not Free — vs `84` in 2023, `83` in 2024, `85` in 2025); May, K.O., 1952, "A Set of Independent Necessary and Sufficient Conditions for Simple Majority Decision", *Econometrica*, 20(4): 680–684 (anonymity, neutrality, positive responsiveness uniquely characterize majority rule); Dahl, R.A., 1989, *Democracy and Its Critics*, Ch. 10 (political equality); Waldron, J., 1999, *Law and Disagreement*, Oxford Univ. Press (majoritarian respect amid moral disagreement).
- **Sources rejected / not relied on:** Undated citations repeating the 2023 `84 of 195` figure as current.
- **Statistic verdict — POLICY 2 VINTAGE & DATE-DISCLOSURE REPAIR (OWNER CALL #3):** The shipped `84 of 195` was undated and came from *Freedom in the World 2023* (`83` in 2024; `85` in 2025). **Proposed Policy 2 refresh:** `"88 of 195 countries (45.1%) are rated Free in Freedom House's Freedom in the World 2026 (covering 2025; alongside 48 Partly Free and 59 Not Free), and electoral democracy remains the world's most widely claimed source of legitimacy even amid two decades of net democratic retreat."`
- **Move assessed:** `"repeated cases where majorities voted away the rights that made them a people at all, or a demonstration that majority rule reliably produced worse outcomes than a constrained alternative."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:democratic-majoritarianism#1` | the only non-arbitrary source of authority is the counted will of equals | `keep` | — | May, 1952, *Econometrica*, 20(4): 680–684; Dahl, 1989, *Democracy and Its Critics*, Ch. 10 |
| `R:xpo0011:democratic-majoritarianism#2` | a majority's decision binds because every citizen's vote weighed the same. | `keep` | — | May, 1952 (anonymity & neutrality axioms); Waldron, 1999, *Law and Disagreement*, Ch. 5 |
| `R:xpo0011:democratic-majoritarianism#3` | any other rule privileges some voices over others by design. | `keep` | — | Waldron, 1999, Ch. 5 & 11; Dahl, 1989, Ch. 10 |

#### Pole: `institutional-functionalism-output-legitimacy` — Institutional Functionalism (Output Legitimacy)
- **Searches logged (verbatim):**
  1. `Fritz Scharpf Governing in Europe input output legitimacy Seymour Martin Lipset Political Man effectiveness legitimacy`
  2. `Pew Research 2024 2025 2026 satisfaction with democracy economic performance global survey percentage`
- **Sources consulted:** Scharpf, F.W., 1999, *Governing in Europe: Effective and Democratic?*, Oxford Univ. Press (canonical distinction between "input" and "output" legitimacy); Lipset, S.M., 1960, *Political Man*, Ch. 3 (relationship between regime effectiveness and enduring legitimacy); Pew Research Center Global Attitudes Surveys, Spring 2024, Spring 2025, & Spring 2026 (median `54%` dissatisfied with how democracy is working across 16 high-income nations in Spring 2026 — `64%` across the 12-nation 2025 trend — with democratic satisfaction tracking perceived economic performance in every surveyed country: e.g., Singapore `80%` satisfied in 2024 alongside `73%` positive economic ratings in 2026; Poland `88%` satisfied among positive-economy respondents vs `23%` among negative).
- **Sources rejected / not relied on:** Reusing Freedom House's freedom-score trend (`xpo0009/authoritarian-order`) as if it directly measured output-legitimacy satisfaction.
- **Statistic verdict — POLICY 2 DE-DUPLICATION & EDITION REPAIR (OWNER CALL #3):** The shipped stat verbatim-duplicates `xpo0009/authoritarian-order` (repeating the mislabelled `"Freedom in the World 2023"` for the 18th year) and does not directly measure output legitimacy. **Proposed Policy 2 de-duplication & upgrade:** `"Across 16 high-income democracies surveyed by Pew Research Center (Spring 2026), a median 54% were dissatisfied with how democracy is working (64% in the 12-nation 2025 trend), and in every country surveyed, democratic satisfaction tracked perceived economic performance closely — e.g., Singapore posted 80% democratic satisfaction (2024) alongside 73% positive economic ratings (2026), while in Poland satisfaction ran 88% among positive-economy respondents versus 23% among negative."`
- **Move assessed:** `"evidence that output-legitimate regimes collapsed the moment outputs faltered, lacking any deeper loyalty, or that a failing institution retained loyalty purely on the strength of its procedures."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:institutional-functionalism-output-legitimacy#1` | institutions earn authority by working — prosperity, safety, competent administration — and lose it by failing, whatever their origin story. | `keep` | — | Scharpf, 1999, *Governing in Europe*, Ch. 1; Lipset, 1960, *Political Man*, Ch. 3 |
| `R:xpo0011:institutional-functionalism-output-legitimacy#2` | people obey governments that deliver and withdraw loyalty from ones that do not, and that is the real constitution. | `keep` | — | Lipset, 1960, Ch. 3; Scharpf, 1999; Pew Research Center Global Attitudes, 2024–2026 |

#### Pole: `technocratic-epistocracy` — Technocratic Epistocracy
- **Searches logged (verbatim):**
  1. `John Stuart Mill Considerations on Representative Government plural voting Jason Brennan Against Democracy epistocracy`
  2. `Annenberg Public Policy Center Civics Knowledge Survey 2024 2025 2026 three branches of government percentage ANES voter knowledge`
- **Sources consulted:** Mill, J.S., 1861, *Considerations on Representative Government*, Ch. 8 (plural voting weighted by education/competence); Brennan, J., 2016, *Against Democracy*, Princeton Univ. Press ("competence principle" — citizens have a right not to be subjected to incompetent political decision-making); Annenberg Public Policy Center, Aug 2026, *Annenberg Constitution Day Civics Survey* (`n=1,034` U.S. adults: `65%` could name all three branches of government [`35%` could not]; only `9%` could name all five First Amendment rights [`24%` could name none]); American National Election Studies (ANES), 2024 (`62.5%` correctly identified which party held a U.S. House majority; `37.5%` answered incorrectly or did not know).
- **Sources rejected / not relied on:** Viral man-on-the-street quiz clips lacking probability sampling.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"In the Annenberg Public Policy Center Constitution Day Civics Survey (Aug 2026, n=1,034 US adults), 35% could not name all three branches of government and only 9% could name all five First Amendment freedoms (24% named none), while 37.5% of respondents in the 2024 ANES did not correctly identify which party held the US House majority — disclosed as an empirical voter-knowledge proxy motivating epistocrats, not proof that epistocratic voting filters govern better."`
- **Move assessed:** `"evidence that no test of political knowledge could avoid encoding the test-makers' interests, or that the knowledgeable, given power, governed no better than anyone else."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:technocratic-epistocracy#1` | political decisions have better and worse answers, so authority should track knowledge | `keep` | — | Mill, 1861, *Considerations on Representative Government*, Ch. 8; Brennan, 2016, *Against Democracy* |
| `R:xpo0011:technocratic-epistocracy#2` | weighting rule toward the competent is not elitism but responsibility. | `keep` | — | Brennan, 2016, Ch. 6 ("the competence principle"); Mill, 1861, Ch. 8 |
| `R:xpo0011:technocratic-epistocracy#3` | letting the ignorant decide questions they do not understand is itself a form of negligence. | `keep` | — | Brennan, 2016, Ch. 2 & 6 (voter ignorance as third-party harm); Annenberg Civics Survey, 2026 |

#### Pole: `revolutionary-vanguard` — Revolutionary Vanguard
- **Searches logged (verbatim):**
  1. `Vladimir Lenin What Is to Be Done 1902 Antonio Gramsci Frantz Fanon Georg Lukacs revolutionary vanguard party class consciousness`
  2. `empirical data revolutionary vanguard parties historical regimes 20th century communist revolutions governance longevity`
- **Sources consulted:** Lenin, V.I., 1902, *What Is to Be Done?* (professional revolutionary vanguard bringing class consciousness from outside spontaneous trade-unionism); Lukács, G., 1923, *History and Class Consciousness* (party as organizational mediation of class consciousness); Gramsci, A., 1929–1935, *Prison Notebooks* ("The Modern Prince" & counter-hegemony); Fanon, F., 1961, *The Wretched of the Earth* (anti-colonial revolutionary struggle); Lachapelle, J., Levitsky, S., Way, L.A. & Casey, A.E., 2020, "Social Revolution and Authoritarian Durability", *World Politics*, 72(4): 557–600 (Revolutionary Autocracies Data Set, 1900–2015: `71%` of social-revolutionary vanguard regimes survived ≥30 years [`1.28%` annual breakdown] vs `19%` [`5.80%`] for nonrevolutionary autocracies — roughly 3× average lifespan).
- **Sources rejected / not relied on:** Ideological claims treating regime longevity as proof of popular consent or moral legitimacy.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy (with explicit durability-not-justice disclaimer, flagged in Owner Call #2): `"In the Revolutionary Autocracies Data Set (1900–2015; Lachapelle, Levitsky, Way & Casey, World Politics, 2020), 71% of social-revolutionary vanguard regimes survived at least 30 years (1.28% annual breakdown rate) versus 19% (5.80%) for nonrevolutionary autocracies — roughly three times the average lifespan — disclosed strictly as an empirical proxy for organizational durability, not normative justice or democratic consent."`
- **Move assessed:** `"evidence that vanguards reliably became new ruling classes rather than dissolving into the people's rule, or that a revolution succeeded without a vanguard at all."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:revolutionary-vanguard#1` | an oppressed class cannot free itself through institutions built to contain it | `keep` | — | Lenin, 1902, *What Is to Be Done?*; Lukács, 1923, *History and Class Consciousness*; Fanon, 1961 |
| `R:xpo0011:revolutionary-vanguard#2` | a disciplined vanguard earns authority by making the revolution and defending it. | `keep` | — | Lenin, 1902; Gramsci, *Prison Notebooks* ("The Modern Prince"); Lachapelle et al., 2020, *World Politics* |
| `R:xpo0011:revolutionary-vanguard#3` | the vanguard's sacrifice is its credential. | `keep` | — | Fanon, 1961, *The Wretched of the Earth*; revolutionary-vanguard primary tradition |

#### Pole: `anarchist-voluntaryism` — Anarchist Voluntaryism
- **Searches logged (verbatim):**
  1. `Lysander Spooner No Treason Constitution of No Authority Charles Tilly War Making and State Making as Organized Crime Robert Paul Wolff`
  2. `James C Scott The Art of Not Being Governed stateless societies Zomia Peter Leeson Anarchy Unbound empirical anarchy`
- **Sources consulted:** Spooner, L., 1870, *No Treason: No. VI. The Constitution of No Authority* (no unconsented document binds living individuals); Wolff, R.P., 1970, *In Defense of Anarchism*, Harper & Row (irreconcilability of moral autonomy and state authority); Tilly, C., 1985, "War Making and State Making as Organized Crime", in *Bringing the State Back In*, Cambridge Univ. Press (states as coercive protection rackets); Scott, J.C., 2009, *The Art of Not Being Governed: An Anarchist History of Upland Southeast Asia*, Yale Univ. Press (Zomia highland region: `~2.5 million km²`, `~100 million` minority peoples historically evading state incorporation over ~2,000 years); Leeson, P.T., 2014, *Anarchy Unbound: Why Self-Governance Works Better Than You Think*, Cambridge Univ. Press (empirical historical cases of stateless self-governance, noting modern industrial-scale caveats).
- **Sources rejected / not relied on:** Romanticized assertions claiming pre-state highland societies had zero internal coercion or scaled directly to modern mega-cities.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Historical and ethnographic research documents large stateless spaces persisting over centuries — notably upland Southeast Asia's 'Zomia' (~2.5 million km², home to roughly 100 million minority peoples historically evading centralized states over ~2,000 years; James C. Scott, The Art of Not Being Governed, 2009) alongside historical self-governance cases compiled by Peter T. Leeson (Anarchy Unbound, 2014) — disclosed as historical/ethnographic proxies rather than demonstrations of modern industrial statelessness."`
- **Move assessed:** `"evidence that stateless orders reliably fell to the first organised armed minority, or that a stateless society sustained itself at scale across generations."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0011:anarchist-voluntaryism#1` | no one has a right to rule another, so all claimed political authority is usurpation | `keep` | — | Wolff, 1970, *In Defense of Anarchism*; Spooner, 1870, *No Treason*; Huemer, 2013 |
| `R:xpo0011:anarchist-voluntaryism#2` | legitimacy exists only in consent, continuously given and revocable. | `keep` | — | Spooner, 1870, *No Treason*; Huemer, 2013, *The Problem of Political Authority* |
| `R:xpo0011:anarchist-voluntaryism#3` | the state is a protection racket that outlived its alibi. | `keep` | — | Tilly, 1985, "War Making and State Making as Organized Crime", Cambridge Univ. Press |

---

### 52. `xpo0106` — The nature of the Union
*Subcategory: the political order · Question: "Is the Union indissoluble, or a compact of sovereign states that a state may leave?"*

#### Pole: `union-is-indissoluble` — The Union is indissoluble
- **Searches logged (verbatim):**
  1. `Civil War deaths 620000 J David Hacker 750000 2011 PNAS 2024 698000 census study`
  2. `Abraham Lincoln First Inaugural Address 1861 Texas v White 1869 perpetual union Daniel Webster Second Reply to Hayne`
- **Sources consulted:** Fox, W.F. (1889) & Livermore, T.L. (1900) (`618,222` / `~620,000` conventional Civil War military death tally); Hacker, J.D., Dec 2011, "A Census-Based Count of the Civil War Dead", *Civil War History*, 57(4): 307–348 (`752,000` / `~750,000`, range `650,000–850,000`); Barceló, J. et al., Nov 2024, *Proceedings of the National Academy of Sciences (PNAS)* (100% full-count U.S. census records: `698,000 ± 50,000`); Webster, D., Jan 1830, *Second Reply to Hayne* ("the people's government, made for the people, made by the people, and answerable to the people"); Lincoln, A., Mar 4, 1861, *First Inaugural Address* ("the Union of these States is perpetual"; "the central idea of secession, is the essence of anarchy"); *Texas v. White*, 74 U.S. (7 Wall.) 700 (1869) ("an indestructible Union, composed of indestructible States").
- **Sources rejected / not relied on:** Unverified estimates exceeding 1 million Civil War military deaths lacking census methodology.
- **Statistic verdict — VERIFIED EXACT:** All three Civil War mortality figures match their named sources (`~620,000` Fox/Livermore conventional count; `698,000 ± 50,000` Barceló et al., Nov 2024 *PNAS*; `~750,000` [`752,000`] J. David Hacker, 2011 *Civil War History*). Passes as printed.
- **Move assessed:** `"a case where a region's people were held in a union that systematically stripped their fundamental rights, with no federal remedy available."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0106:union-is-indissoluble#1` | the Constitution created a people, not a league | `keep` | — | Webster, 1830, *Second Reply to Hayne*; Lincoln, 1861, *First Inaugural Address*; *Texas v. White*, 74 U.S. 700 (1869) |
| `R:xpo0106:union-is-indissoluble#2` | the Civil War settled that exit is rebellion | `framing` | defenders of indissolubility hold that the Civil War and *Texas v. White* (1869) settled constitutionally and historically that unilateral exit is unlawful rebellion | *Texas v. White*, 74 U.S. 700 (1869); Lincoln, 1861 (Policy 3 holder voice) |
| `R:xpo0106:union-is-indissoluble#3` | indissolubility protects every citizen's rights against local majorities. | `keep` | — | Lincoln, 1861; Fourteenth Amendment constitutionalism (national citizenship floor over state majorities) |
| `R:xpo0106:union-is-indissoluble#4` | a union you can leave whenever you lose a vote is not a union at all. | `keep` | — | Lincoln, Mar 4, 1861, *First Inaugural Address* ("the central idea of secession, is the essence of anarchy") |

#### Pole: `states-leave-by-mutual-agreement` — States may leave by mutual agreement
- **Searches logged (verbatim):**
  1. `Reference re Secession of Quebec 1998 Supreme Court of Canada Allen Buchanan Secession Velvet Divorce Czechoslovakia 1993`
  2. `peaceful negotiated secession Velvet Divorce Scotland 2014 Brexit Article 50 TEU empirical count constitutional secession clauses`
- **Sources consulted:** *Reference re Secession of Quebec*, [1998] 2 S.C.R. 217 (Supreme Court of Canada: no unilateral secession, but a clear majority on a clear question triggers a reciprocal constitutional duty to negotiate); Buchanan, A., 1991, *Secession: The Morality of Political Divorce*, & 2004, *Justice, Legitimacy, and Self-Determination*, Oxford Univ. Press; Weill, R., 2018–2019, *Cardozo Law Review* (192 national constitutions: only `7` countries [`3.65%`] had an explicit constitutional secession right — **note Dec 3, 2026 update:** Ethiopia repealed Art. 39); Barro / Comparative Constitutions Project (184 constitutions: `26` explicitly ban secession, `11` specify some exit right, `147` including the U.S. are silent); negotiated exits in practice: Czechoslovakia's Velvet Divorce (Jan 1, 1993), Scotland 2014 Edinburgh Agreement referendum (`55%` No / `45%` Yes; later `[2022] UKSC 31` confirming parliamentary consent required), and Brexit under Art. 50 TEU.
- **Sources rejected / not relied on:** Secondary lists still citing Ethiopia's Art. 39 as active after its Dec 3, 2026 repeal.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Comparative constitutional audits find that while explicit secession clauses are rare — Rivka Weill (Cardozo L. Rev., 2018–2019) identified 7 of 192 constitutions (3.65%, with Ethiopia repealing Art. 39 on Dec 3, 2026) and CCP data across 184 constitutions show 147 (including the US) silent, 26 prohibiting, and 11 specifying exit terms — peaceful negotiated separations have succeeded without war, including Czechoslovakia's 1993 Velvet Divorce, the UK–Scotland 2014 consented referendum (55% No / 45% Yes), and Brexit under Article 50 TEU — disclosed as comparative constitutional and historical-precedent proxies."`
- **Move assessed:** `"evidence that negotiated-exit clauses destabilised every federation that adopted them, or that negotiated exits in practice became preludes to war rather than alternatives to it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0106:states-leave-by-mutual-agreement#1` | a union of consent should allow negotiated divorce, as federations and marriages do | `keep` | — | Buchanan, 1991, *Secession: The Morality of Political Divorce*; *Reference re Secession of Quebec*, [1998] 2 S.C.R. 217 |
| `R:xpo0106:states-leave-by-mutual-agreement#2` | consent that cannot be withdrawn is not consent. | `keep` | — | Buchanan, 1991/2004; *Reference re Secession of Quebec* (1998) democratic-consent principle |
| `R:xpo0106:states-leave-by-mutual-agreement#3` | a peaceful, negotiated exit is better than a union maintained by force. | `keep` | — | Czechoslovakia Velvet Divorce (1993); Scotland Edinburgh Agreement (2014); Art. 50 TEU |

#### Pole: `states-secede-unilaterally` — States may secede unilaterally
- **Searches logged (verbatim):**
  1. `Thomas Jefferson Kentucky Resolutions 1798 compact theory John C Calhoun Christopher Wellman A Theory of Secession Harry Beran`
  2. `UN Resolution 1514 self-determination international law secession polling U.S. states secession YouGov Bright Line Watch`
- **Sources consulted:** Jefferson, T., 1798, *Kentucky Resolutions* (compact theory of states acceding as sovereigns); Calhoun, J.C., 1828, *South Carolina Exposition and Protest* (state sovereignty and reserved exit/nullification); Beran, H., 1984/1998, *Political Studies* (plebiscitary choice theory of unilateral secession); Wellman, C.H., 2005, *A Theory of Secession: The Case for Political Self-Determination*, Cambridge Univ. Press (associative self-determination right provided viable state capacity); UN General Assembly Resolution 1514 (XV), Dec 14, 1960 (Para. 2 right of peoples to self-determination vs. Para. 6 territorial integrity tension); YouGov, Feb 2026 (`n≈26,600` U.S. adults: `27%` say states should have a right to secede if their population supports it [`39%` no, `33%` unsure]; `18%` support their own state seceding, down from `23%` in Feb 2024); Bright Line Watch / YouGov, June 2021 (`37%` conditional willingness to form regional unions — partisan-frustration caveat).
- **Sources rejected / not relied on:** Sensationalized headlines treating partisan-frustration polling as imminent civil-war intent.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"In a YouGov survey of roughly 26,600 US adults (Feb 2026), 27% said states should have a right to secede if their residents support it (39% opposed, 33% unsure) and 18% favored their own state seceding (down from 23% in Feb 2024) — disclosed as a public-opinion proxy often reflecting partisan frustration rather than active constitutional secession movements."`
- **Move assessed:** `"evidence that unilateral secession was invoked historically to protect slavery and Jim Crow rather than liberty, or that every unilateral exit attempt ended in war and ruin for the leavers."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0106:states-secede-unilaterally#1` | states entered as sovereigns and retain the right to leave, which is the ultimate check on federal overreach | `keep` | — | Jefferson, 1798, *Kentucky Resolutions*; Calhoun, 1828, *South Carolina Exposition* |
| `R:xpo0106:states-secede-unilaterally#2` | a voluntary union must be voluntary in fact. | `keep` | — | Beran, 1984, *Political Studies*; Wellman, 2005, *A Theory of Secession*, Ch. 3 |
| `R:xpo0106:states-secede-unilaterally#3` | the right of exit is what keeps the centre honest. | `keep` | — | Calhoun, 1828; Wellman, 2005; exit-threat federalism political economy |

---

### 53. `xpo0051` — Voting Access
*Subcategory: democratic process · Question: "How easy it should be to vote, and what identification should be required."*

#### Pole: `expand-access-no-id` — Expand access, no ID
- **Searches logged (verbatim):**
  1. `Justin Levitt 31 credible instances impersonation fraud 1 billion ballots 2000 2014 Washington Post August 6 2014`
  2. `Brennan Center voter ID racial disparities turnout same day voter registration automatic voter registration empirical studies`
- **Sources consulted:** Levitt, J. (Loyola Law School), Aug 6, 2014, "A comprehensive investigation of voter impersonation finds 31 credible incidents out of one billion ballots cast", *Washington Post* Wonkblog (`31` credible incidents of in-person voter impersonation across `>1 billion` ballots cast, 2000–2014; explicitly scoped to in-person impersonation, not absentee/mail or registration fraud); Morris, K. & Grange, C. (Brennan Center for Justice), Mar 2024, *Growing Racial Disparities in Voter Turnout, 2008–2022* (~1 billion voter-file records: white–nonwhite turnout gap widened to `18` pp in 2022, fastest in formerly VRA § 5-covered counties); Morris, K. & Dunphy, P., 2019 (Brennan Center: Automatic Voter Registration raised registrations `+9.4%` to `+93.7%`); Grumbach, J.M. & Hill, C., 2021, *Journal of Politics* (Same-Day Registration increased youth turnout `+3.1` to `+7.3` pp).
- **Sources rejected / not relied on:** Commentary stretching Levitt's 31-incident in-person impersonation count to claim zero absentee or registration fraud exists.
- **Statistic verdict — VERIFIED EXACT (SCOPE DISCLOSURE):** Justin Levitt's August 6, 2014 *Washington Post* report confirms `31` credible incidents of in-person voter impersonation out of `>1 billion` ballots cast (2000–2014). Disclose clearly that the numerator measures in-person impersonation specifically (the fraud type photo ID targets), not mail/absentee or registration irregularities. Passes as printed.
- **Move assessed:** `"evidence of impersonation fraud at a scale capable of changing results."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0051:expand-access-no-id#1` | voting is a right, not a licence | `keep` | — | Voting Rights Act of 1965; Brennan Center for Justice suffrage framework |
| `R:xpo0051:expand-access-no-id#2` | documented impersonation is vanishingly rare while ID and registration barriers fall hardest on the poor, young and mobile. | `framing` | proponents note that documented in-person impersonation is vanishingly rare and contend that strict ID and registration barriers fall hardest on low-income, young, minority, and mobile voters. | Levitt, 2014, *Washington Post*; Morris & Grange, Mar 2024, Brennan Center; Grumbach & Hill, 2021, *Journal of Politics* (Policy 3 holder voice) |
| `R:xpo0051:expand-access-no-id#3` | the burden of proof should sit on those who would restrict the franchise, not on voters. | `keep` | — | Brennan Center for Justice; constitutional strict-scrutiny voting-rights doctrine |

#### Pole: `easy-voting-with-id` — Easy voting with ID
- **Searches logged (verbatim):**
  1. `GAO-14-634 September 2014 voter ID turnout 2 to 3 percentage points Kansas 3.0 Tennessee 2.7`
  2. `Pew Research voter ID public support 80 percent Canada Europe free voter ID comparative democracies`
- **Sources consulted:** U.S. Government Accountability Office, Sept 19, 2014 (reissued Feb 27, 2015), *Issues Related to State Voter Identification Laws* (`GAO-14-634`): quasi-experiment comparing Kansas and Tennessee to four comparison states (AL, AR, DE, ME) from 2008 to 2012 found eligible-voter turnout fell an additional `3.0` pp in Kansas (`2.1–3.2` range) and `2.7` pp in Tennessee (`1.8–2.9` range; registered-voter drop `1.9–2.2` pp KS / `2.2–3.2` pp TN; Black turnout fell `3.7` pp [KS] and `1.5` pp [TN] more than White; GAO scoped findings strictly to KS and TN in 2012); Pew Research Center, Aug 2025 (`n=3,554` U.S. adults: `83%` favor photo ID to vote — including `71%` of Democrats — alongside `80%` favoring early voting, `74%` a national Election Day holiday, and `59%` automatic voter registration); Elections Canada (3-option flexible ID: photo ID, two non-photo documents, or attested vouching); UK Electoral Commission, 2024 (Elections Act 2022 free Voter Authority Certificate: ~16,000 turned away and did not return in July 2024; 26,000 of 210,000 issued VACs used).
- **Sources rejected / not relied on:** Claims overgeneralizing GAO-14-634's KS/TN 2012 quasi-experiment beyond GAO's own stated scope.
- **Statistic verdict — VERIFIED EXACT (SCOPE DISCLOSURE & COMPLEMENT):** `GAO-14-634` (Sept 2014) matches exact numbers (`3.0` pp Kansas, `2.7` pp Tennessee, `2–3` pp overall 2008–2012; disclose KS/TN 2012 scope). Note Pew Aug 2025 (`83%` support photo ID + `80%` support early voting) as a strong pole-aligned public-consensus complement. Passes as printed.
- **Move assessed:** `"evidence that ID requirements, even with free provision, excluded significant numbers of eligible voters."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0051:easy-voting-with-id#1` | broad access and a basic identity check are compatible — most democracies do both — and ID reassures losers that results are clean, which is itself democratic infrastructure. | `framing` | proponents hold that broad voting access and a basic identity check are compatible — as practiced in democracies like Canada — and argue that ID verification reassures election losers that results are clean. | Pew Research Center, Aug 2025 (`83%` photo ID, `80%` early voting); Elections Canada 3-option model (Policy 3 holder voice) |
| `R:xpo0051:easy-voting-with-id#2` | a free, easily obtained ID removes the burden objection. | `framing` | they contend that universal, free, easily obtained voter ID removes the financial and access burden objection. | GAO-14-634, 2014; UK Electoral Commission, 2024 (VAC implementation nuance) (Policy 3 holder voice) |

#### Pole: `require-id-same-day-voting` — Require ID & same-day voting
- **Searches logged (verbatim):**
  1. `Cantoni Pons 2021 Quarterly Journal of Economics strict voter ID laws 2008 2018 turnout no significant effect`
  2. `Heritage Foundation election integrity France Canada same-day paper ballot voter ID public confidence elections`
- **Sources consulted:** Cantoni, E. & Pons, V., Aug 2021, "Strict ID Laws Don't Stop Voters: Evidence from a U.S. Nationwide Panel, 2008–2018", *Quarterly Journal of Economics*, 136(4): 2615–2660 (`1.6 billion` Catalist observations: strictest specification `-0.1` pp turnout [`95% CI [-3.0, 2.8]`], `-0.1` pp registration, `+1.4` pp nonwhite relative to white, with `+4.7` pp mobilizing campaign-contact offset — also finding no statistically significant effect on actual or perceived voter fraud); Heritage Foundation *Election Integrity Scorecard* framework; French Electoral Code (same-day Sunday hand-counted paper ballots, photo ID required in municipalities ≥1,000 pop., domestic mail voting abolished in 1975; noting single-race national ballot structure differs from long U.S. multi-office ballots); Elections Canada (hand-counted paper but 4 advance days + no-excuse mail since 1993); MIT Election Data + Science Lab (confidence "winner–loser effect" nuance).
- **Sources rejected / not relied on:** Commentary citing Canada as a "same-day-only" voting model (Canada has had no-excuse mail voting since 1993 and multiple advance-voting days).
- **Statistic verdict — VERIFIED EXACT (SCOPE DISCLOSURE):** Cantoni & Pons (2021, *QJE*, 2008–2018) confirms no statistically significant effect of strict voter ID laws on registration or turnout (`-0.1` pp). Disclose cleanly that the study tested strict voter ID (not eliminating early/mail voting) and also found null effects on actual or perceived fraud. Passes as printed.
- **Move assessed:** `"evidence that strict rules measurably disenfranchised eligible citizens while fraud stayed negligible."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0051:require-id-same-day-voting#1` | elections must be verifiably one person, one vote, decided on the day under uniform rules | `keep` | — | Heritage Foundation Election Integrity framework; French same-day paper-ballot electoral model |
| `R:xpo0051:require-id-same-day-voting#2` | late and loose processes corrode confidence in outcomes. | `framing` | defenders of strict rules argue that extended mail voting and looser verification corrode public confidence in election outcomes. | Heritage Foundation; MIT Election Lab confidence literature (Policy 3 holder voice) |
| `R:xpo0051:require-id-same-day-voting#3` | confidence is itself a democratic good worth some inconvenience. | `keep` | — | Heritage Foundation; Cantoni & Pons, 2021, *QJE* |

---

### 54. `xpo0052` — Campaign finance
*Subcategory: democratic process · Question: "Whether money in politics should be limited, publicly funded, or unrestricted."*

#### Pole: `limit-and-publicly-fund` — Limit and publicly fund
- **Searches logged (verbatim):**
  1. `OpenSecrets outside spending 574 million 2008 4.5 billion 2024 federal elections`
  2. `New York City small donor public matching funds empirical study Brennan Center Michael Malbin Austin v Michigan Chamber`
- **Sources consulted:** OpenSecrets, Jan 2025, *Outside Spending, 2008–2024 Federal Election Cycles* (outside spending rose from `$574M` in 2008 to `$4.46B` [`~$4.5B`] in 2024 — nearly 8×; top 100 donors rose from `1.5%` [`$80.9M`] of `$5.3B` in 2008 to `14%–16%` since 2016); Genn, E., Iyer, S., Malbin, M.J. & Glavin, B., 2012, *Donor Diversity Through Public Matching Funds*, Brennan Center for Justice & Campaign Finance Institute (`89%` of NYC census block groups had small donors in 2009 City Council races under 6:1 matching vs `30%` in 2010 NY State Assembly races without matching); Malbin, M.J., Brusoe, P.W. & Glavin, B., 2012, *Election Law Journal*, 11(1): 3–20; *Austin v. Michigan Chamber of Commerce*, 494 U.S. 652 (1990) (antidistortion rationale, later overruled in *Citizens United*, 2010).
- **Sources rejected / not relied on:** Uncited advocacy tallies conflating total cycle spending (`$15.9B`) with outside spending (`$4.46B`).
- **Statistic verdict — VERIFIED EXACT:** OpenSecrets confirms federal outside spending rose from `$574 million` in 2008 to `$4.46 billion` (`~$4.5 billion`) in 2024 — nearly an eightfold increase post-*Citizens United* (2010). Passes as printed.
- **Move assessed:** `"evidence that public funding entrenched incumbents or failed to reduce donor influence."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0052:limit-and-publicly-fund#1` | elections bought by large donors are auctions, not arguments | `keep` | — | *Austin v. Michigan Chamber of Commerce*, 494 U.S. 652 (1990); OpenSecrets, Jan 2025 |
| `R:xpo0052:limit-and-publicly-fund#2` | public funding and caps let candidates answer to voters instead of funders. | `keep` | — | Malbin, Brusoe & Glavin, 2012, *Election Law Journal*, 11(1): 3–20; Brennan Center for Justice |
| `R:xpo0052:limit-and-publicly-fund#3` | small-donor matching has been shown to widen the donor pool. | `keep` | — | Genn, Iyer, Malbin & Glavin, 2012, Brennan Center/CFI (`89%` vs `30%` NYC census block-group small-donor participation) |

#### Pole: `disclosure-without-caps` — Disclosure without caps
- **Searches logged (verbatim):**
  1. `Brennan Center 1.9 billion dark money 2024 federal elections OpenSecrets`
  2. `Louis Brandeis sunlight disinfectant Buckley v Valeo disclosure Bradley Smith hydraulic theory campaign finance`
- **Sources consulted:** Massoglia, A. (Brennan Center for Justice), May 2025 (FEC, OpenSecrets & Wesleyan Media Project data: `>$1.9 billion` in dark money in 2024 federal races — nearly double `$1B` in 2020; `$4.3B+` since 2010; `$1.3B` routed into super PACs; roughly `$1.2B` Democratic-aligned vs `$664M` Republican-aligned); Brandeis, L.D., Dec 1913, "What Publicity Can Do", *Harper's Weekly* / *Other People's Money* Ch. V ("Sunlight is said to be the best of disinfectants"); *Buckley v. Valeo*, 424 U.S. 1 (1976) (upholding disclosure while striking independent-expenditure caps); Issacharoff, S. & Karlan, P.S., 1999, "The Hydraulics of Campaign Finance Reform", *Texas Law Review*, 77: 1705–1738 (caps divert money into less accountable channels); Smith, B.A., 2001, *Unfree Speech*, Princeton Univ. Press (incumbent entrenchment critique & small-donor anonymity/harassment warning).
- **Sources rejected / not relied on:** Partisan summaries implying dark money flows exclusively to one party (Brennan Center May 2025 confirms bipartisan use).
- **Statistic verdict — VERIFIED EXACT:** Brennan Center (Anna Massoglia, May 2025) confirms `>$1.9 billion` in undisclosed dark money entered 2024 federal races (`$1.3B` routed through super PACs). Passes as printed.
- **Move assessed:** `"evidence that disclosed influence was just as corrupting as hidden influence, or that disclosure chilled small donors while large ones routed around it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0052:disclosure-without-caps#1` | sunlight is the proportionate remedy — voters can judge who funds whom — while caps entrench incumbents and drive money into darker channels. | `framing` | proponents argue that full disclosure is the proportionate remedy — letting voters judge who funds whom — while spending caps entrench incumbents and drive money into less transparent channels. | Brandeis, 1913, *Harper's Weekly*; *Buckley v. Valeo*, 424 U.S. 1 (1976); Issacharoff & Karlan, 1999, *Texas L. Rev.* (Policy 3 holder voice) |
| `R:xpo0052:disclosure-without-caps#2` | a disclosed donation is a fact voters can weigh, and a banned one is a donation made in secret. | `keep` | — | Issacharoff & Karlan, 1999 ("Hydraulics of Campaign Finance Reform"); Brandeis, 1913 |

#### Pole: `unrestricted-private-financing` — Unrestricted private financing
- **Searches logged (verbatim):**
  1. `OpenSecrets 2.7 billion super PACs 2024 election cycle total spending`
  2. `Citizens United v FEC 2010 McCutcheon v FEC Institute for Free Speech Steven Levitt 1994 campaign spending electoral outcomes`
- **Sources consulted:** OpenSecrets, 2024 FEC data (super PACs spent `$2,688,997,939` [`~$2.7B`] in independent expenditures across `2,502` super PACs, raising `$5.1B`; total 2024 federal cycle spending `$15.9B` vs `$15.1B` in 2020); *Citizens United v. FEC*, 558 U.S. 310 (2010) (First Amendment bars government from suppressing corporate/union independent political expenditures); *McCutcheon v. FEC*, 572 U.S. 185 (2014) (striking aggregate contribution limits); Institute for Free Speech (First Amendment political-speech scholarship); Levitt, S.D., Aug 1994, "Using Repeat Challengers to Estimate the Effect of Campaign Spending on Election Outcomes in the U.S. House", *Journal of Political Economy*, 102(4): 777–798 (`+$100k` ≈ `+0.33` pp vote share — noting Jacobson 1978–1990 & Green/Krasno/Gerber counter-studies showing larger challenger effects).
- **Sources rejected / not relied on:** Claims equating total super PAC fundraising (`$5.1B`) with independent expenditures (`$2.69B`).
- **Statistic verdict — VERIFIED EXACT:** OpenSecrets 2024 FEC data confirm super PACs spent `$2,688,997,939` (`~$2.7 billion`) in independent expenditures during the 2024 federal election cycle. Passes as printed.
- **Move assessed:** `"evidence that unrestricted spending converted directly into policy outcomes against clear majorities, or that spending, not persuasion, decided elections."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0052:unrestricted-private-financing#1` | spending on speech is speech, and restricting it restricts criticism of government itself | `keep` | — | *Buckley v. Valeo*, 424 U.S. 1 (1976); *Citizens United v. FEC*, 558 U.S. 310 (2010) |
| `R:xpo0052:unrestricted-private-financing#2` | voters, not regulators, should discount funded messages. | `keep` | — | *Citizens United*, 558 U.S. 310 (2010); Smith, 2001, *Unfree Speech*; Institute for Free Speech |
| `R:xpo0052:unrestricted-private-financing#3` | the First Amendment does not permit the state to ration political argument. | `keep` | — | *Citizens United*, 558 U.S. 310 (2010); *McCutcheon v. FEC*, 572 U.S. 185 (2014) |

---

### 55. `xpo0053` — The Electoral College
*Subcategory: democratic process · Question: "Whether the Electoral College should stay, be reformed, or go."*

#### Pole: `abolish-the-college` — Abolish the College
- **Searches logged (verbatim):**
  1. `Electoral College popular vote loser five elections 1824 1876 1888 2000 2016 Clinton 2.9 million 306 232`
  2. `Jesse Wegman Let the People Pick the President Akhil Amar Electoral College swing state campaign visits Wyoming California voting power`
- **Sources consulted:** National Archives & Records Administration / FEC Official 2016 Presidential Election Results (five popular-vote-loser elections: `1824, 1876, 1888, 2000, 2016`; in 2016 Hillary Clinton won `65,853,514` [`48.2%`] vs Donald Trump `62,984,828` [`46.1%`] — margin `2,868,686` [`~2.87M` / `~2.9M`]; pledged electors `306–232`, official certified Electoral College tally **`304–227`** after 7 faithless electors); Wegman, J., 2020, *Let the People Pick the President: The Case for Abolishing the Electoral College*, St. Martin's Press; Amar, A.R., 2005/2016 (Three-Fifths slavery origins & direct-election constitutionalism); FairVote presidential-campaign trackers (`>90%` of general-election campaign events in ~7 battleground states; Wyoming carries ~4× California's per-capita Electoral College weight).
- **Sources rejected / not relied on:** Unsourced claims stating Clinton won by "over 3 million" votes (`2.87M` official FEC total).
- **Statistic verdict — VERIFIED EXACT (MINOR PRECISION NOTE):** Five elections (`1824, 1876, 1888, 2000, 2016`) and Clinton's `~2.9M` (`2,868,686`) popular-vote margin are exact. Precision note: `306–232` was the **pledged** electoral-vote split; the official National Archives **certified** tally was **`304–227`** due to 7 faithless electors. Recommend clarifying `"306–232 in pledged electors (304–227 certified)"`. Passes as printed with that precision note.
- **Move assessed:** `"evidence that a national popular vote would concentrate campaigning and recount risk intolerably, or that small states would lose all attention and protection."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0053:abolish-the-college#1` | the president should be chosen by the people counted equally | `keep` | — | Wegman, 2020, *Let the People Pick the President*; Amar, 2005 |
| `R:xpo0053:abolish-the-college#2` | a system that can install the popular-vote loser corrodes legitimacy | `keep` | — | Wegman, 2020; National Archives (`1824, 1876, 1888, 2000, 2016`) |
| `R:xpo0053:abolish-the-college#3` | every other US office works by direct vote. | `keep` | — | U.S. Const. art. I, § 2 & Amend. XVII (direct election of House, Senate, governors, and state offices) |
| `R:xpo0053:abolish-the-college#4` | the College gives a voter in a swing state vastly more influence than one elsewhere. | `keep` | — | FairVote battleground-campaign data (`>90%` general-election visits in ~7 swing states); Wegman, 2020 |

#### Pole: `reform-the-college` — Reform the College
- **Searches logged (verbatim):**
  1. `National Popular Vote Interstate Compact 17 states DC 209 electoral votes 61 short 270 Maine 2024`
  2. `Electoral College proportional allocation Maine Nebraska congressional district model Compact Clause Constitution Article I Section 10`
- **Sources consulted:** National Popular Vote Inc. & Virginia General Assembly (HB 965 / SB 322, signed by Gov. Abigail Spanberger on **April 13, 2026**): Virginia became the 18th state to enact the National Popular Vote Interstate Compact, raising total commitments from `17 states + D.C. = 209 EVs (61 short)` (after Maine LD 1578 in April 2024) to **`18 states + D.C. = 222 electoral votes — 48 short of 270`**; Congressional Research Service (Maine congressional-district allocation since 1972 [split 2016/2020/2024], Nebraska since 1992 [split 2008/2020/2024], 1950 Lodge–Gossett proportional amendment passing the Senate 64–27); U.S. Const. art. I, § 10, cl. 3 (Compact Clause), *Virginia v. Tennessee*, 148 U.S. 503 (1893), *U.S. Steel Corp. v. Multistate Tax Comm'n*, 434 U.S. 452 (1978), and constitutional debate between Derek Muller / Cato Institute and Akhil Amar / FairVote over whether NPVIC requires congressional consent.
- **Sources rejected / not relied on:** Pre-April 2026 summaries still citing 17 states / 209 electoral votes as current.
- **Statistic verdict — POLICY 2 VINTAGE REFRESH (2026 UPDATE — OWNER CALL #3):** The shipped `17 states + D.C. = 209 electoral votes (61 short)` was accurate for April 2024, **but is now superseded by Virginia's April 13, 2026 enactment (HB 965 / SB 322)**. **Proposed Policy 2 refresh:** `"following Virginia's enactment on April 13, 2026, 18 states and the District of Columbia have enacted the National Popular Vote Interstate Compact into law, committing 222 electoral votes — 48 short of the 270 needed for it to take effect (National Popular Vote; Virginia General Assembly, 2026)."`
- **Move assessed:** `"evidence that state-level reform could never deliver a national popular vote, or that the compact's legal footing collapsed in court."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0053:reform-the-college#2` | the College's defects are real but a constitutional amendment to abolish it will never pass, so reform through state law is the path that can actually work | `keep` | — | Amar & Amar, 2001 (NPVIC Article II § 1 cl. 2 design); National Popular Vote Inc., 2026 |
| `R:xpo0053:reform-the-college#3` | proportional allocation and the National Popular Vote Interstate Compact keep the federal structure while making every vote count | `keep` | — | National Popular Vote Inc. (18 states + D.C. = 222 EVs, Apr 2026); CRS (Maine/Nebraska & Lodge–Gossett proportional proposals) |
| `R:xpo0053:reform-the-college#4` | reform fixes the winner-take-all distortion without the upheaval of abolition. | `keep` | — | U.S. Const. art. II, § 1, cl. 2; CRS electoral-allocation reform literature |

#### Pole: `keep-the-electoral-college` — Keep the Electoral College
- **Searches logged (verbatim):**
  1. `Pew Research Center Electoral College September 2024 63 percent popular vote 35 percent keep 9720 adults`
  2. `Federalist No 68 Tara Ross Enlightened Democracy Electoral College broad geographic coalition recount containment state count`
- **Sources consulted:** Pew Research Center, Sept 25, 2024 (Aug 26–Sept 2, 2024, `n=9,720` U.S. adults: `63%` favor national popular vote vs `35%` keep Electoral College; `53%` of Republicans / `63%` of conservative Republicans favor keeping it — accurate poll, **but counter-pole** for `keep-the-electoral-college`); National Archives & Congressional Research Service (across **60** U.S. presidential elections from 1789 to 2024, **55 of 60** — and **46 of 51 [90.2%]** since universal popular-vote recording began in 1824 — aligned popular and electoral winners, while requiring majorities across **51 separate state and D.C. contests** that isolate recounts to tipping-point states, e.g., Florida 2000); Hamilton, A., Mar 1788, *Federalist No. 68*; Ross, T., 2004/2012, *Enlightened Democracy: The Case for the Electoral College*, Colonial Press; Heritage Foundation.
- **Sources rejected / not relied on:** Counter-pole public-opinion headline (`63%` opposed) used as the sole statistic supporting the `keep-the-electoral-college` pole.
- **Statistic verdict — POLICY 1 / BATCH 8 COUNTER-POLE REPLACEMENT (OWNER CALL #2):** The shipped Pew Sept 2024 survey (`63%` popular vote vs `35%` keep) is factually verified **but directly counter-pole** on `keep-the-electoral-college`. **Proposed pole-aligned replacement:** `"in 55 of 60 US presidential elections from 1789 through 2024 — and 46 of 51 (90.2%) since comprehensive popular-vote recording began in 1824 — the Electoral College winner also won the national popular vote, while requiring candidates to assemble broad state-by-state coalitions across 51 separate jurisdictions and isolating recounts to tipping-point states (National Archives; Congressional Research Service)."`
- **Move assessed:** `"evidence that the College repeatedly installed presidents rejected by a majority, or that small states gained nothing from it in practice."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0053:keep-the-electoral-college#4` | the College protects small states and rural voters from being swamped by a few large cities | `keep` | — | Ross, 2012, *Enlightened Democracy*; Heritage Foundation Electoral College defense |
| `R:xpo0053:keep-the-electoral-college#5` | preserves the federal character of a union of states | `rewrite` | the Electoral College preserves the federal character of a union of states rather than converting the presidency into a unitary national plebiscite. | Hamilton, 1788, *Federalist No. 68*; Ross, 2012 (restores subject dropped by mechanical split while preserving distinct federalism argument) |
| `R:xpo0053:keep-the-electoral-college#6` | a national popular vote would concentrate campaigning in population centres | `keep` | — | Ross, 2012, Ch. 5; Heritage Foundation |
| `R:xpo0053:keep-the-electoral-college#7` | invite endless national recounts | `rewrite` | a narrow national popular vote could invite costly, protracted nationwide recounts, whereas state-by-state tallies isolate recounts to tipping-point states. | Ross, 2012; CRS (Florida 2000 recount-containment precedent; restores subject dropped by mechanical split) |
| `R:xpo0053:keep-the-electoral-college#8` | the system has produced stable, accepted transfers of power for over two centuries. | `framing` | defenders note that the system has produced peaceful, accepted transfers of power across most of more than two centuries of US history. | National Archives; Ross, 2012 (Policy 3 holder voice; avoids overclaiming around 1860/1876/2020 disputes) |

---

### 56. `xpo0111` — Proportional representation
*Subcategory: democratic process · Question: "Should a state's electors be allocated in proportion to its popular vote, instead of winner-take-all?" *(Scope note flagged in Owner Call #1: Question & Pole 1 address Electoral College allocation, while Pole 2 addresses legislative proportional representation.)**

#### Pole: `winner-take-all` — Winner-take-all
- **Searches logged (verbatim):**
  1. `48 states DC winner-take-all Electoral College Maine Nebraska congressional district Duverger Law single member district`
  2. `Maurice Duverger Political Parties winner-take-all majoritarian accountability decisive mandate two-party moderation empirics`
- **Sources consulted:** National Conference of State Legislatures (NCSL) & Congressional Research Service (`48` states + D.C. allocate all presidential electors winner-take-all statewide; Maine [since 1972] and Nebraska [since 1992] allocate by congressional district plus two statewide); Duverger, M., 1951/1954, *Political Parties* (Duverger's Law: mechanical and psychological effects of single-member plurality districts fostering two-party competition); Riker, W.H., 1982, *APSR*; Powell, G.B. & Whitten, G.D., 1993, *AJPS* ("clarity of responsibility" in majoritarian governments); Dow, J.K., 2011, *Electoral Studies*, Dalton, R.J., 2008, *CPS*, & Matakos, K. et al., 2013 (lower party-platform ideological dispersion in majoritarian vs. PR systems, noting modern affective-polarization counter-findings); Carey, J.M. & Hix, S., 2011, *AJPS* (accountability–representativeness tradeoff).
- **Sources rejected / not relied on:** Claims conflating Maine and Nebraska's congressional-district winner-take-all method with proportional allocation.
- **Statistic verdict — VERIFIED EXACT:** NCSL and CRS confirm `48` states + D.C. use statewide winner-take-all for Electoral College allocation, while Maine and Nebraska apportion electors by congressional district (with two statewide at-large). Passes as printed.
- **Move assessed:** `"evidence that winner-take-all routinely silenced large minorities within states, or that proportional allocation produced more representative outcomes without instability."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0111:winner-take-all#4` | winner-take-all produces a clear, decisive result in each state | `rewrite` | winner-take-all produces a clear, decisive result in each state, giving the winner an unmistakable mandate and avoiding fractured delegations. | Powell & Whitten, 1993, *AJPS*; Carey & Hix, 2011, *AJPS* (folds mechanical splits `#5` and `#6`) |
| `R:xpo0111:winner-take-all#5` | giving the winner a mandate | `retire` | — *(dangling participial phrase mechanically split off `#4`; folded into `#4` above)* | Mechanical sentence-split repair (folds into `R:xpo0111:winner-take-all#4`) |
| `R:xpo0111:winner-take-all#6` | avoiding fractured delegations | `retire` | — *(dangling participial phrase mechanically split off `#4`; folded into `#4` above)* | Mechanical sentence-split repair (folds into `R:xpo0111:winner-take-all#4`) |
| `R:xpo0111:winner-take-all#7` | it preserves the two-party system by rewarding breadth of support | `keep` | — | Duverger, 1954, *Political Parties*; Dow, 2011, *Electoral Studies*; Dalton, 2008 |
| `R:xpo0111:winner-take-all#8` | every state but two has chosen it freely for generations | `keep` | — | NCSL & CRS (48 states + D.C. exercising Art. II § 1 cl. 2 authority; Maine 1972, Nebraska 1992) |

#### Pole: `proportional-representation` — Proportional representation
- **Searches logged (verbatim):**
  1. `ACE Electoral Knowledge Network Electoral Reform Society proportional representation countries worldwide 118 130 mixed systems`
  2. `Arend Lijphart Lee Drutman Breaking the Two-Party Doom Loop Fair Representation Act proportional representation wasted votes coalition`
- **Sources consulted:** Electoral Reform Society (ERS), Nov 2025 (`over 130 countries` use PR or a mixed electoral system for their lower house vs `<55` FPTP); FairVote / International IDEA / ACE Electoral Knowledge Network (across `195` UN member states: `124` use PR or mixed [`90` pure PR + `34` mixed] vs `64` winner-take-all; ACE's Chamber 1 seat-distribution table lists `118` countries; Kaminski cites `~118`); Lijphart, A., 1999/2012, *Patterns of Democracy*; Drutman, L., 2020, *Breaking the Two-Party Doom Loop*, Oxford Univ. Press (multi-member STV proportional representation for U.S. House); Fair Representation Act (reintroduced 2025 by Reps. Don Beyer & Jamie Raskin: 3–5 seat STV multi-member congressional districts); Mainwaring, S. (1993) & Pildes, R. (presidentialism + multiparty PR fragmentation counter-critiques).
- **Sources rejected / not relied on:** Unscoped summaries citing `118` and `130+` side-by-side without explaining the Chamber-1 / UN-195 / wider-territories denominator differences.
- **Statistic verdict — VERIFIED EXACT (SCOPE RECONCILIATION NOTE):** Both figures trace to named sources: ERS (Nov 2025) reports `over 130` countries/territories use PR or mixed systems for their lower chamber, FairVote/IDEA (195 UN states) counts `124` (`90` pure PR + `34` mixed), and ACE's Chamber 1 table lists `118` countries. Note that all three measure *legislative* elections (see Owner Call #1 on topic question vs. Pole 2 scope). Recommend disclosing the exact denominators so `118` vs `>130` reads coherently. Passes as printed with scope note.
- **Move assessed:** `"evidence that PR systems produced chronic instability or extremist kingmakers worse than two-party distortion."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0111:proportional-representation#1` | seats should mirror votes, ending manufactured majorities and wasted votes | `keep` | — | Lijphart, 2012, *Patterns of Democracy*; Drutman, 2020, *Breaking the Two-Party Doom Loop* |
| `R:xpo0111:proportional-representation#2` | PR gives minorities representation | `keep` | — | Lijphart, 2012; FairVote / Fair Representation Act (2025) |
| `R:xpo0111:proportional-representation#3` | forces coalition government by negotiation. | `rewrite` | proportional representation encourages coalition government by negotiation, so more voters see their choices reflected in governing power. | Lijphart, 2012; Drutman, 2020 (restores subject & folds mechanical split `#4`) |
| `R:xpo0111:proportional-representation#4` | so more voters see their choice reflected in power. | `retire` | — *(dangling subordinate clause mechanically split off `#3`; folded into `#3` above)* | Mechanical sentence-split repair (folds into `R:xpo0111:proportional-representation#3`) |

---

### 57. `xpo0054` — Voting Systems
*Subcategory: democratic process · Question: "Whether elections should use ranked-choice voting and open primaries."*

#### Pole: `reform-the-ballot` — Reform the ballot
- **Searches logged (verbatim):**
  1. `FairVote ranked choice voting 2026 jurisdictions voters states Maine Alaska statewide count`
  2. `ranked choice voting Condorcet spoiler effect open primaries moderation empirical studies Alaska Maine NYC`
- **Sources consulted:** FairVote, **December 2026** update (**51 American jurisdictions** — up from `49` in March 2026 after November 2026 ballot wins in Irvine, CA [`53%`] and Longmont, CO [`56%`] — reaching **nearly 14 million voters** / `>17M` residents across **22 states and D.C.**: `2` statewide [Maine & Alaska, where voters defeated Repeal Ballot Measure 2 `54%–46%` in Nov 2026], `38` cities, `3` counties, `1` state special [HI], plus `6` states & `1` city for military/overseas); Graham-Squire, A. & McCune, D., 2023/2025 (Condorcet winner elected in `>98%` of 182 U.S. RCV elections, with 2 notable failures including Alaska Aug 2022 special); Wright, J., Reilly, B. & Lublin, D., 2025 (Alaska top-four RCV fostered bipartisan legislative coalitions); Acharya, A. et al., 2025 & Harvard DASH Maine study (`-19.8%` to `-20.5%` rhetorical extremism); Ferrer, J., 2026 (2.6B voter-file obs: semi-open primaries `+5` pp, nonpartisan `+11` pp turnout); Atkinson, Foley & Ganz, 2024 (polarization caveat).
- **Sources rejected / not relied on:** Pre-November 2026 summaries still citing 49 jurisdictions after the Nov 2026 adoptions.
- **Statistic verdict — POLICY 2 VINTAGE REFRESH (DEC 2026 — OWNER CALL #3):** Shipped `March 2026: 49 jurisdictions` was exact when authored; FairVote's December 2026 update raises the count to **51 American jurisdictions** following November 2026 wins in Irvine, CA and Longmont, CO (and Alaska's `54%–46%` defeat of repeal). **Proposed Policy 2 refresh:** `"as of December 2026, 51 American jurisdictions use ranked-choice voting, reaching nearly 14 million voters across 22 states and the District of Columbia; Maine and Alaska use it statewide (FairVote, Dec 2026)."`
- **Move assessed:** `"evidence that ranked ballots confused voters and produced exhausted, unrepresentative counts in practice."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0054:reform-the-ballot#1` | ranked-choice voting elects candidates with broad support | `framing` | proponents argue that ranked-choice voting elects candidates with broader majority support across the electorate | Graham-Squire & McCune, 2023/2025 (`>98%` Condorcet match in 182 U.S. RCV races); Wright, Reilly & Lublin, 2025 (Policy 3 holder voice) |
| `R:xpo0054:reform-the-ballot#2` | ends spoiler dynamics | `rewrite` | proponents argue that ranked-choice voting reduces spoiler dynamics by letting voters rank underdog or third-party candidates without wasting their vote. | Graham-Squire & McCune, 2025; FairVote (restores dropped subject + Policy 3 holder voice) |
| `R:xpo0054:reform-the-ballot#3` | open primaries give unaffiliated voters a voice | `keep` | — | Ferrer, 2026 (2.6B voter-file obs: semi-open `+5` pp, nonpartisan `+11` pp turnout); Alaska top-four primary model |
| `R:xpo0054:reform-the-ballot#4` | plurality rules distort real preferences. | `rewrite` | plurality rules can distort real voter preferences by letting a candidate win with a small plurality when a majority preferred another candidate. | FairVote; Graham-Squire & McCune, 2025 (folds mechanical split `#5`) |
| `R:xpo0054:reform-the-ballot#5` | letting a candidate win with a small plurality while a majority preferred someone else. | `retire` | — *(dangling participial clause mechanically split off `#4`; folded into `#4` above)* | Mechanical sentence-split repair (folds into `R:xpo0054:reform-the-ballot#4`) |

#### Pole: `modest-reforms` — Modest reforms
- **Searches logged (verbatim):**
  1. `FairVote ranked choice voting bans states 2025 2026 17 19 states banned RCV incremental election reform`
  2. `incremental voting reforms semi-open primaries ballot access sore loser laws fusion voting election administration studies`
- **Sources consulted:** FairVote, Mar–Dec 2026 (**19 states** prohibit RCV as of March/Dec 2026 — up from 17 at end of 2025 after **Indiana** [Feb 24, 2026] and **Ohio** SB 63 [Mar 17, 2026]; chronological tally: 2 in 2022, 3 in 2023, 6 in 2024, 6 in 2025, 2 in 2026); Ferrer, J., 2026 (semi-open primaries `+5` pp turnout); McGhee, E. et al., 2014, *AJPS* vs. Grose, C.R., 2020 (primary reform moderation debate); Burden, B.C., Jones, B.M. & Kang, M.S., 2014, *Legislative Studies Quarterly* (sore-loser laws in 48 states account for up to 10%–13% of ideological distance); Loepp, E. & Melusky, B., 2022, *Election Law Journal* (fusion voting); Bipartisan Policy Center, 2020 & Burden, B.C. et al., 2012, *Public Administration Review* (local election-administration capacity across 8,000–10,000 U.S. jurisdictions).
- **Sources rejected / not relied on:** Outdated 2025 lists still citing 11 or 17 state RCV bans.
- **Statistic verdict — VERIFIED EXACT:** FairVote confirms **19 states** ban RCV as of March/December 2026 (including Indiana and Ohio in early 2026). Passes as printed.
- **Move assessed:** `"evidence that modest fixes left the core distortions untouched, with plurality winners repeatedly opposed by clear majorities."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0054:modest-reforms#1` | the system's basics are sound | `keep` | — | Bipartisan Policy Center, 2020; incrementalist election-administration literature |
| `R:xpo0054:modest-reforms#2` | legitimacy rests on familiarity | `keep` | — | Burden et al., 2012, *PAR*; voter-trust administration research |
| `R:xpo0054:modest-reforms#3` | small fixes — ballot access, counting speed, primary timing — capture most of the gain without risk. | `framing` | proponents argue that targeted fixes — such as ballot access, semi-open primaries, counting speed, and administration upgrades — capture most practical gains without the risks of overhauling the ballot. | Ferrer, 2026; Burden, Jones & Kang, 2014, *LSQ*; Loepp & Melusky, 2022, *ELJ*; BPC, 2020 (Policy 3 holder voice) |
| `R:xpo0054:modest-reforms#4` | wholesale reform gambles the legitimacy of the count itself. | `keep` | — | Burden et al., 2012, *PAR* (operational risk across 8,000–10,000 decentralized U.S. election jurisdictions) |

#### Pole: `keep-the-current-system` — Keep the current system
- **Searches logged (verbatim):**
  1. `Electoral Reform Society fewer than 55 countries First Past the Post FPTP India UK US Canada global democratic population share`
  2. `ranked choice voting ballot exhaustion error rate empirical study Alaska Maine New York City single-member accountability FPTP defense`
- **Sources consulted:** Electoral Reform Society (Nov 2025) & ACE Electoral Knowledge Network / International IDEA (while `<55` countries use FPTP, **ERS itself notes** `"most individual voters use First Past the Post"`, and ACE/IDEA report plurality-majority systems cover **59%** of the global population living under directly elected parliaments — including India's `~970M–1B` eligible electorate, the U.S., U.K., and Canada); Pettigrew, S. & Radley, D., 2025 (analyzing `~3 million` cast-vote records across Maine, Alaska, NYC, and San Francisco: **`4.8%`** of RCV ballots were mismarked, carrying `~10×` higher risk of ballot rejection from improper marks than choose-one ballots); Maine Policy Institute & Alaska Policy Forum (`10.92%` average ballot exhaustion across 96 multi-round RCV races — noting FairVote's 2026 110-race counter-evidence on limited outcome shifts); Powell, G.B., 2000, *Elections as Instruments of Democracy*; Rosenbluth, F.M. & Shapiro, I., 2018, *Responsible Parties*; Kam, C., Bertelli, A. & Held, A., 2020; Cormack, L., 2023/2024; McCarty, N., 2024.
- **Sources rejected / not relied on:** Counter-pole framing treating `"fewer than 55 countries"` as the sole statistic on `keep-the-current-system` while omitting FPTP's global voter-population majority and RCV error/exhaustion evidence.
- **Statistic verdict — POLICY 1 / BATCH 8 COUNTER-POLE REPLACEMENT (OWNER CALL #2):** The shipped ERS statistic (`"fewer than 55 countries ... minority choice worldwide, which is the case its defenders must answer, not ignore"`) is explicitly a **counter-pole statistic** on `keep-the-current-system`. **Proposed pole-aligned replacement:** `"while fewer than 55 countries use first-past-the-post, plurality-majority systems govern 59% of the global population living under directly elected parliaments — including India, the US, the UK, and Canada — meaning most individual voters worldwide use single-winner plurality ballots (Electoral Reform Society, 2025; ACE/IDEA); meanwhile, an empirical audit of ~3 million ranked-choice ballots across Maine, Alaska, New York City, and San Francisco found 4.8% mismarked — roughly 10 times the improper-mark rejection risk of choose-one ballots (Pettigrew & Radley, 2025)."`
- **Move assessed:** `"repeated elections in which plurality winners were opposed by large, demonstrable majorities."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0054:keep-the-current-system#1` | plurality voting produces clear winners, stable parties and accountable single representatives | `keep` | — | Powell, 2000, *Elections as Instruments of Democracy*; Rosenbluth & Shapiro, 2018, *Responsible Parties*; Kam, Bertelli & Held, 2020 |
| `R:xpo0054:keep-the-current-system#2` | reforms trade known virtues for theoretical ones. | `keep` | — | Rosenbluth & Shapiro, 2018; McCarty, 2024 |
| `R:xpo0054:keep-the-current-system#3` | a system the public understands is worth more than a cleverer one it distrusts. | `keep` | — | Pettigrew & Radley, 2025 (`4.8%` mismarked RCV ballots); Cormack, 2023/2024 |

---

### 58. `xpo0055` — Redistricting
*Subcategory: democratic process · Question: "Who draws congressional district maps, and whether gerrymandering should end."*

#### Pole: `independent-fair-maps` — Independent, fair maps
- **Searches logged (verbatim):**
  1. `2012 U.S. House popular vote Democrats 1.4 million 48.4 47.1 Republicans 234 201 seats REDMAP gerrymandering`
  2. `independent redistricting commissions California Michigan Arizona empirical study competitiveness partisan bias Brennan Center Nicholas Stephanopoulos`
- **Sources consulted:** Office of the Clerk of the U.S. House of Representatives, 2013, *Statistics of the Presidential and Congressional Election of November 6, 2012* (Democrats `59,214,910` [`48.4%`] vs Republicans `57,622,827` [`47.1%`] — `1.59 million` raw House Clerk margin [`~1.4M` AP/Bloomberg/Wikipedia; `1.17M` Cook Political] while Republicans won `234–201` seats [`53.8%` vs `46.2%`]); Republican State Leadership Committee, Jan 2013, *REDMAP Summary Report*; Chen, J. & Rodden, J., 2013, *QJPS* (geographic clustering contribution); Stephanopoulos, N.O., 2015, "Arizona and Anti-Reform", *Univ. of Chicago L. Rev.* (up to `50%` higher congressional partisan fairness under commissions); Stephanopoulos, N.O. & McGhee, E.M., 2015 (*efficiency gap*); McCartan, C., Kenny, C.T., Simko, T., Ebowe, E., Zhao, M. & Imai, K., 2026, *American Political Science Review* (citizen commissions significantly reduce partisan bias relative to legislative maps); Brennan Center for Justice (2018, 2024, & Miller & Herzig Oct 2025 turnout analyses).
- **Sources rejected / not relied on:** Partisan analyses attributing the entire 33-seat 2012 gap solely to REDMAP without acknowledging Chen & Rodden's geographic-clustering evidence (the shipped statistic properly acknowledges both).
- **Statistic verdict — VERIFIED EXACT (MINOR PRECISION NOTE):** 2012 U.S. House vote shares (`48.4%` vs `47.1%`), seat split (`234–201`, 33-seat gap), `"over 1.4 million"` margin (`1.59 million` official House Clerk raw margin; `~1.4M` AP), and dual attribution to REDMAP and Democratic geographic concentration are all verified. Passes as printed.
- **Move assessed:** `"evidence that commissions were captured or produced maps as skewed as legislatures'."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0055:independent-fair-maps#1` | politicians choosing their voters inverts democracy | `keep` | — | Stephanopoulos, 2015; Brennan Center for Justice, 2018/2024 |
| `R:xpo0055:independent-fair-maps#2` | independent commissions under fairness criteria restore competition and representation. | `framing` | proponents argue that independent commissions bound by fairness criteria reduce partisan bias and restore meaningful competition and representation. | McCartan, Kenny, Simko, Ebowe, Zhao & Imai, 2026, *APSR*; Stephanopoulos, 2015 (Policy 3 holder voice; notes Henderson et al. 2018 counter-study on incumbency) |
| `R:xpo0055:independent-fair-maps#3` | a map drawn by a neutral body can be judged on its geometry rather than its beneficiaries. | `keep` | — | Stephanopoulos & McGhee, 2015 (efficiency gap); McCartan et al., 2026, *APSR* |

#### Pole: `legislatures-with-fairness-rules` — Legislatures with fairness rules
- **Searches logged (verbatim):**
  1. `Iowa redistricting model Legislative Services Agency NCSL states constitutional redistricting criteria compactness contiguity anti-partisan`
  2. `state supreme court partisan gerrymandering rulings Pennsylvania League of Women Voters North Carolina Harper Moore judicial standards`
- **Sources consulted:** Iowa Code Ch. 42 (enacted 1980: nonpartisan Legislative Services Agency drafts congressional and state maps prohibiting political data under `§ 42.4(5)`, submitted to the legislature for up-or-down votes across up to three plans — **`0` substantive legislative amendments since 1981**); National Conference of State Legislatures (NCSL), *Redistricting Criteria* (`49` states require contiguity for legislative districts, `37–40` compactness, `44–45` preserving political subdivisions, `18–19` legislative / `~17` congressional explicit anti-partisan prohibitions, and `26–30` state "Free and Equal/Fair" election clauses); *League of Women Voters of Pennsylvania v. Commonwealth*, 178 A.3d 737 (Pa. 2018); *Harper v. Hall* (N.C. 2022–2023); *Moore v. Harper*, 600 U.S. 1 (2023) (6–3 rejecting the independent state legislature theory and affirming state-court judicial review within "ordinary bounds"); Cain, B.E., 2012, *Yale Law Journal*; Persily, N., 2002, *Harvard Law Review*.
- **Sources rejected / not relied on:** Commentary claiming *Moore v. Harper* (2023) stripped state courts of redistricting oversight (the Supreme Court held the opposite, 6–3).
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Across US states, 49 require contiguity, 37–40 require compactness, 44–45 require respecting political subdivisions, 18–19 explicitly bar partisan favoritism in legislative maps (~17 in congressional maps), and 26–30 carry constitutional 'Free and Equal/Fair' election clauses (NCSL; state-court review affirmed in Moore v. Harper, 2023), while Iowa's legislature-plus-criteria model (Code Ch. 42, since 1980) has enacted nonpartisan LSA maps with zero substantive legislative amendments since 1981 — disclosed as statutory-adoption and single-state benchmark proxies."`
- **Move assessed:** `"evidence that fairness rules were routinely gamed by the legislatures they bound, or that courts proved unable or unwilling to enforce them."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0055:legislatures-with-fairness-rules#1` | map-drawing is political and should stay with accountable elected bodies, bound by enforceable rules on compactness and competitiveness that courts can police. | `keep` | — | Iowa Code Ch. 42 (1980); *Moore v. Harper*, 600 U.S. 1 (2023); *League of Women Voters v. Commonwealth* (Pa. 2018) |
| `R:xpo0055:legislatures-with-fairness-rules#2` | moving the decision to an "independent" body only hides the politics behind a veneer of neutrality. | `keep` | — | Cain, 2012, *Yale L.J.* ("Redistricting Commissions: A Better Political Buffer?"); Persily, 2002, *Harv. L. Rev.* |

#### Pole: `leave-to-state-legislatures` — Leave to state legislatures
- **Searches logged (verbatim):**
  1. `Rucho v Common Cause 2019 Chief Justice Roberts 5-4 Elections Clause Article I Section 4 partisan gerrymandering nonjusticiable`
  2. `defense of legislative redistricting accountability critique independent redistricting commissions partisan capture Henderson Hamel Goldzimer 2018`
- **Sources consulted:** *Rucho v. Common Cause*, 588 U.S. 684 (2019) (5–4, Chief Justice Roberts majority: partisan gerrymandering claims are nonjusticiable political questions in federal court; Elections Clause Art. I § 4 cl. 1 assigns congressional mapmaking to state legislatures subject to Congress's power to "make or alter", not federal judges); Henderson, J.A., Hamel, B.T. & Goldzimer, A.M., 2018, "Gerrymandering Incumbency: Does Nonpartisan Redistricting Increase Electoral Competition?", *Journal of Politics*, 80(3): 1011–1016 (independent commissions insulated incumbents at virtually the same rate as partisan legislatures — average win margins safer than `74.9%` of simulated maps vs `77.1%` for politician-drawn maps); Pierce, O. & Larson, J. (ProPublica), Dec 2011 (lobbying/partisan influence over California's Citizens Redistricting Commission); Persily, N., 2002, "In Defense of Foxes Guarding Henhouses", *Harvard Law Review*, 116: 649–683; Chen, J. & Cottrell, D., 2016, *Electoral Studies*; Cain, B.E., 2012, *Yale L.J.*
- **Sources rejected / not relied on:** Claims stating *Rucho* stripped Congress of its Elections Clause power to legislate national redistricting standards (Chief Justice Roberts explicitly highlighted Congress's Art. I § 4 cl. 1 authority at 588 U.S. at 719).
- **Statistic verdict — VERIFIED EXACT (OPTIONAL EMPIRICAL COMPLEMENT):** *Rucho v. Common Cause* (2019) is verified exact. Optional pole-aligned empirical complement: Henderson, Hamel & Goldzimer (2018, *Journal of Politics*) found independent commissions produced incumbent safety margins virtually matching partisan legislatures (`74.9%` vs `77.1%` of simulated maps). Passes as printed.
- **Move assessed:** `"evidence that self-interested map-drawing had locked in unrepresentative delegations for decades."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0055:leave-to-state-legislatures#1` | redistricting has always been ordinary politics | `keep` | — | *Rucho v. Common Cause*, 588 U.S. 684 (2019) (historical partisan mapmaking since the Founding); Persily, 2002, *Harv. L. Rev.* |
| `R:xpo0055:leave-to-state-legislatures#2` | voters who dislike maps can elect new legislators | `keep` | — | *Rucho*, 588 U.S. 684 (2019); Persily, 2002, *Harv. L. Rev.* |
| `R:xpo0055:leave-to-state-legislatures#3` | 'independent' bodies merely hide the politics. | `keep` | — | Henderson, Hamel & Goldzimer, 2018, *Journal of Politics* (`74.9%` vs `77.1%` incumbent insulation); ProPublica, 2011; Cain, 2012 |
| `R:xpo0055:leave-to-state-legislatures#4` | the federal government has no business in how states draw their own lines. | `framing` | defenders argue that the Constitution assigns mapmaking primarily to state legislatures rather than federal courts, and that federal judges lack a neutral standard to override state line-drawing. | *Rucho*, 588 U.S. 684 (2019); U.S. Const. art. I, § 4, cl. 1 (avoids overstating against Congress's explicit Art. I § 4 power while steelmanning the federal-abstention argument) |

---

### 59. `xpo0056` — Political status
*Subcategory: democratic process · Question: "Whether DC and the territories should get statehood or a different status."*

#### Pole: `statehood-self-determination` — Statehood / self-determination
- **Searches logged (verbatim):**
  1. `2020 Census population District of Columbia 689545 Puerto Rico 3285874 Vermont 643077 Wyoming 576851 2025 estimates`
  2. `DC statehood Puerto Rico statehood taxation without representation voting rights constitutional amendment 23rd Amendment UN Resolution 1514`
- **Sources consulted:** U.S. Census Bureau, 2020 Decennial Census (Apr 1, 2020: D.C. `689,545`, Puerto Rico `3,285,874`, Vermont `643,077`, Wyoming `576,851`) & Vintage 2025 Population Estimates (July 1, 2025, released Jan 2026: D.C. `693,645`, Puerto Rico `3,184,835`, Vermont `644,663`, Wyoming `588,753` — both still exceed VT and WY); IRS / D.C. Office of the Chief Financial Officer (D.C. residents paid `~$45 billion` in federal taxes in FY2024 — more per capita than any state); U.S. Const. Amend. XXIII (1961: 3 Electoral votes for D.C., 0 voting members of Congress); Jones-Shafroth Act of 1917 (U.S. citizenship for Puerto Ricans); H.R. 51 (Washington, D.C. Admission Act, passed House 2020/2021, reintroduced Jan 2025); Puerto Rico Status Act (passed House 2022) & Dec 2026 Self-Determination Act; UN General Assembly Resolution 1514 (1960) & UN Special Committee on Decolonization (vs. 1953 Res. 748).
- **Sources rejected / not relied on:** Claims asserting Puerto Rico residents pay full federal individual income tax on island-source income (exempt under IRC § 933, though paying federal payroll taxes and subject to Selective Service).
- **Statistic verdict — VERIFIED EXACT (2020 CENSUS; OPTIONAL VINTAGE 2025 REFRESH — OWNER CALL #3):** All four 2020 Census counts (`689,545`; `3,285,874`; `643,077`; `576,851`) match official Census Bureau figures verbatim. Optional Vintage 2025 refresh (July 1, 2025, Jan 2026 release): D.C. `693,645`, Puerto Rico `3,184,835`, Vermont `644,663`, Wyoming `588,753`. Passes as printed.
- **Move assessed:** `"a free vote in the affected territory clearly rejecting statehood."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0056:statehood-self-determination#1` | millions of US citizens in DC and Puerto Rico lack voting representation in the government that taxes and conscripts them | `framing` | proponents note that roughly 3.9 million US citizens in DC and Puerto Rico lack voting representation in Congress despite federal jurisdiction, military conscription eligibility, and federal taxation (full federal income tax in DC; federal payroll taxes in Puerto Rico) | U.S. Census Bureau, 2020/2025; IRS FY2024 (`~$45B` D.C.); 26 U.S.C. § 933 (precision repair distinguishing D.C. vs. PR income-tax rules) |
| `R:xpo0056:statehood-self-determination#2` | self-determination is the democratic remedy. | `keep` | — | UNGA Res. 1514 (1960); H.R. 51 (D.C. Admission Act); Puerto Rico Status Act |
| `R:xpo0056:statehood-self-determination#3` | a territory's people should decide their own status by vote. | `keep` | — | UNGA Res. 1514 (1960); Puerto Rico Self-Determination legislative proposals |

#### Pole: `free-association` — Free association
- **Searches logged (verbatim):**
  1. `Puerto Rico November 2024 status referendum 58.61 statehood 29.57 free association 11.82 independence 313259 votes`
  2. `Compact of Free Association Palau Marshall Islands Micronesia sovereignty U.S. citizenship Puerto Rico free association model`
- **Sources consulted:** Puerto Rico State Elections Commission (*Comisión Estatal de Elecciones*, CEE), Jan 17, 2025 final certification of the Nov 5, 2024 status plebiscite (correcting initial Dominion tabulation swap between Free Association and Independence): Statehood `620,782` (`58.61%`), Sovereignty in Free Association `313,259` (`29.57%`), Independence `125,171` (`11.82%`), out of `1,059,212` valid votes (`1,263,553` total ballots cast, `~63.6%` turnout); Compacts of Free Association (COFA) with Palau (1994), Marshall Islands (1986), and Federated States of Micronesia (1986), renewed for 20 years through 2043 via the Compact of Free Association Amendments Act of 2024 (P.L. 118-42, Mar 2024): sovereign UN member states, unilateral termination right, delegated defense authority, and visa-free U.S. migration/work access (noting COFA citizens are not U.S. citizens, while Puerto Rico proposals debate transition rules for existing statutory citizenship); UNGA Res. 1541 (1960), Principle VII.
- **Sources rejected / not relied on:** Uncorrected Nov 2024 election-night tallies affected by the Dominion swap before the Jan 17, 2025 CEE certification.
- **Statistic verdict — VERIFIED EXACT:** All three percentages (`29.57%`, `58.61%`, `11.82%`) and the `313,259` vote count match the Puerto Rico CEE's Jan 17, 2025 final certification verbatim (`1,059,212` valid votes). Passes as printed.
- **Move assessed:** `"evidence that free-association compacts left the associated people dependent and voiceless in practice."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0056:free-association#1` | a sovereign partnership — own citizenship and government, negotiated compact with the US — respects a people's distinct nationhood better than absorption as a state. | `keep` | — | Pacific Compacts of Free Association (P.L. 118-42, 2024); UNGA Res. 1541 Principle VII; Puerto Rico *soberanía en libre asociación* proposals |
| `R:xpo0056:free-association#2` | free association keeps a people a people instead of making them a minority in a large federation. | `keep` | — | Puerto Rico CEE, Jan 2025 (`313,259` / `29.57%`); sovereignist free-association tradition |

#### Pole: `keep-current-status` — Keep current status
- **Searches logged (verbatim):**
  1. `Puerto Rico 2024 status referendum excluded commonwealth status quo blank ballots 14 percent 16 percent Insular Cases IRC 933`
  2. `District of Columbia Article I Section 8 Clause 17 Federalist No 43 James Madison seat of government Puerto Rico federal income tax exemption`
- **Sources consulted:** Puerto Rico State Elections Commission (CEE), Jan 17, 2025 certification: territorial Commonwealth (*Estado Libre Asociado*, ELA) was omitted from a multi-option plebiscite ballot for the first time; out of `1,263,553` total ballots cast, **`181,200` (`14.34%` / `~14%`) were left blank** (*en blanco*) and `23,141` (`1.83%`) were invalid/spoiled = `204,341` (`16.17%`) non-valid ballots, placing Statehood at `49.13%` of all ballots cast (`58.61%` of valid votes); Popular Democratic Party (PPD) & Resident Commissioner Pablo José Hernández Rivera protest-blank-ballot campaign; 26 U.S.C. §§ 933 & 937 (bona fide Puerto Rico residents exempt from federal individual income tax on Puerto Rico-source income); *Downes v. Bidwell*, 182 U.S. 244 (1901) (*Insular Cases*) & *United States v. Vaello Madero*, 596 U.S. 159 (2022) (Territory Clause Art. IV § 3 cl. 2); U.S. Const. art. I, § 8, cl. 17 (Seat of Government Clause), Madison, J., Jan 1788, *Federalist No. 43* (1783 Philadelphia Mutiny neutrality rationale for an independent federal capital district), & *Loughborough v. Blake*, 18 U.S. 317 (1820).
- **Sources rejected / not relied on:** Claims conflating `14.34%` strictly blank ballots with `16.17%` combined blank-plus-invalid ballots without stating which numerator is used.
- **Statistic verdict — VERIFIED EXACT (NUMERATOR PRECISION):** Puerto Rico CEE's Jan 17, 2025 certification confirms Commonwealth status was excluded and `181,200` of `1,263,553` ballots (`14.34%`, `"about 14%"`) were left blank (`204,341` or `16.17%` including invalid/spoiled ballots, putting Statehood at `49.13%` of all ballots cast). Passes as printed.
- **Move assessed:** `"a clear, repeated territorial vote for a different status."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0056:keep-current-status#1` | current arrangements bring benefits — tax treatment, autonomy, US citizenship without full federal burdens — that majorities in the territories have not clearly voted to surrender. | `keep` | — | 26 U.S.C. § 933 (Puerto Rico island-source federal income-tax exemption); *United States v. Vaello Madero*, 596 U.S. 159 (2022); Madison, *Federalist No. 43* (D.C. federal district rationale) |
| `R:xpo0056:keep-current-status#2` | change should wait for an unambiguous mandate, not a narrow or contested one. | `keep` | — | Puerto Rico CEE, Jan 2025 (`49.13%` of all ballots cast with ELA omitted; `14.34%` blank protest ballots); PPD status-quo position |

---

### 60. `xpo0105` — Choosing Senators
*Subcategory: democratic process · Question: "Should Senators be chosen by popular election or by state legislatures?"*

#### Pole: `popular-election-of-senators` — Popular election of Senators
- **Searches logged (verbatim):**
  1. `Seventeenth Amendment 1913 1885 1912 71 legislative deadlocks 17 Senate seats unfilled Delaware 1901 1903 Senate Historical Office`
  2. `Seventeenth Amendment 1913 William Lorimer bribery scandal Oregon Plan direct election of senators Wendy Schiller Charles Stewart`
- **Sources consulted:** Rossum, R.A., 1999 (*San Diego Law Review*), 2001 (*Federalism, the Supreme Court, and the Seventeenth Amendment*, Rowman & Littlefield), & Center for the Study of Federalism essay (`71` legislative deadlocks over Senate elections from `1885` to `1912`, leaving `17` Senate seats unfilled for an entire legislative session or longer — while Senate historian George H. Haynes documented `45` deadlocks / `14` unfilled seats in the narrower 1891–1905 window); U.S. Senate Historical Office (*Landmark Legislation: Seventeenth Amendment* & *States in the Senate: Delaware*: 1895 Delaware stalemate of 217 ballots over 114 days; **Delaware had zero U.S. Senate representation from March 4, 1901 to March 1, 1903**); U.S. Const. Amend. XVII (ratified Apr 8, 1913); William A. Clark (Montana 1899) & William Lorimer (Illinois 1909–1912) bribery investigations; Oregon Plan (William U'Ren, 1904–1912 "Statement No. 1", adopted in >30 states by 1912); Schiller, W.J. & Stewart, C. III, 2015, *Electing the Senate: Indirect Democracy before the Seventeenth Amendment*, Princeton Univ. Press (1871–1913 legislative roll-call dataset showing pre-1913 elections were already heavily party-boss and money-driven).
- **Sources rejected / not relied on:** Unattributed webpages crediting Rossum's `71 / 17` tally directly to the Senate Historical Office (Senate Historical Office documents Delaware's 1901–1903 vacancy and 1895 stalemate; Rossum / Center for the Study of Federalism is the source of `71 / 17`).
- **Statistic verdict — VERIFIED EXACT (ATTRIBUTION CLARITY):** Both figures are verified exact (`71` deadlocks and `17` unfilled Senate seats 1885–1912 via Ralph A. Rossum / Center for the Study of Federalism; Delaware's complete vacancy March 4, 1901 – March 1, 1903 via U.S. Senate Historical Office). Recommend naming `Ralph A. Rossum / Center for the Study of Federalism` explicitly alongside `Senate Historical Office` so attribution is crystal-clear. Passes as printed.
- **Move assessed:** `"evidence that direct election destroyed the Senate's federal character without improving its quality."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0105:popular-election-of-senators#1` | senators wield national power and should answer to the people, not to statehouse bargains that historically produced corruption and deadlocked vacancies. | `keep` | — | Rossum, 2001 / Center for the Study of Federalism (`71` deadlocks / `17` vacancies); Clark (1899) & Lorimer (1912) bribery scandals; Schiller & Stewart, 2015, *Electing the Senate* |
| `R:xpo0105:popular-election-of-senators#2` | direct election is the only way to make a senator accountable to the citizens he governs. | `keep` | — | U.S. Const. Amend. XVII (1913); Oregon Plan ("Statement No. 1", 1904–1912); Schiller & Stewart, 2015 |

#### Pole: `state-legislatures-choose-senators` — State legislatures choose Senators
- **Searches logged (verbatim):**
  1. `Federalist No 62 James Madison state legislatures choose senators federalism Ralph Rossum repeal Seventeenth Amendment`
  2. `Todd Zywicki 1994 1997 Seventeenth Amendment empirical study federal spending growth state sovereignty Gailmard Jenkins 2009`
- **Sources consulted:** Madison, J., Feb 27, 1788, *Federalist No. 62* (the "double advantage" of state-legislative Senate appointment: deliberative "select appointment" and giving state governments "such an agency in the formation of the federal government as must secure the authority of the former"); Rossum, R.A., 2001, *Federalism, the Supreme Court, and the Seventeenth Amendment*; Zywicki, T.J., 1994, *Oregon Law Review*, 73(4): 1007–1055, & 1997, *Cleveland State Law Review*, 45(2): 165–235 (public-choice analysis of bicameralism, state-legislative instructions/leverage, and special-interest lobbying costs); Gailmard, S. & Jenkins, J.A., Apr 2009, "Agency Problems, the 17th Amendment, and Representation in the Senate", *American Journal of Political Science*, 53(2): 324–342 (quasi-experiment using U.S. House as control: direct election aligned senators closer to voter ideology **but** eliminating monitoring by political-expert state legislators significantly increased senatorial discretion/"agency slack" and wider ideological divergence between same-state senators); Tarabar, D. & Hall, J., 2015, *Applied Economics Letters*, 22(8): 637–640 (econometric counter-finding: no compelling structural break in Senate ideology/government growth in 1913; WWI and the 16th Amendment complicate fiscal attribution).
- **Sources rejected / not relied on:** Polemical claims asserting econometric proof that the 17th Amendment alone caused 20th-century federal spending growth without disclosing Tarabar & Hall (2015) and 16th Amendment / WWI confounders.
- **Statistic verdict — UPGRADE TO DISCLOSED PROXY (POLICY 1 / BATCH 8 — OWNER CALL #2):** Shipped `"No reliable statistic found."` Proposed disclosed proxy: `"Treating the 1913 ratification as a quasi-experiment with the US House as control group, Gailmard & Jenkins (American Journal of Political Science, 2009) found that while direct election moved senators closer to general-electorate ideology, removing monitoring by state legislators significantly increased senatorial discretion ('agency slack') and widened ideological divergence between same-state senators — disclosed as an empirical monitoring-and-representation proxy (noting Tarabar & Hall, 2015 found no clean 1913 structural break in federal spending growth itself)."`
- **Move assessed:** `"evidence that legislative selection in the modern party era would reproduce the bribery and deadlock that ended it."` — **Keep**.

| Reason ID | Original text | Decision | Proposed text | Citation |
|---|---|---|---|---|
| `R:xpo0105:state-legislatures-choose-senators#1` | the original design made the Senate the states' house, giving state governments a check inside Washington | `keep` | — | Madison, 1788, *Federalist No. 62*; Rossum, 2001; Zywicki, 1994, *Oregon L. Rev.* 73(4): 1007–1055 |
| `R:xpo0105:state-legislatures-choose-senators#2` | direct election nationalised the Senate and weakened federalism. | `rewrite` | critics of the Seventeenth Amendment argue that direct election nationalized the Senate and weakened federalism, turning senators into at-large representatives with longer terms. | Zywicki, 1994/1997; Rossum, 2001; Gailmard & Jenkins, 2009, *AJPS* 53(2): 324–342 (folds mechanical split `#3` + Policy 3 holder voice) |
| `R:xpo0105:state-legislatures-choose-senators#3` | turning senators into at-large representatives with longer terms. | `retire` | — *(dangling participial clause mechanically split off `#2`; folded into `#2` above)* | Mechanical sentence-split repair (folds into `R:xpo0105:state-legislatures-choose-senators#2`) |

---

## Programmatic Verification & Sign-Off

- **Topics covered:** 13 (`T48–T60`: `xpo0004`, `xpo0005`, `xpo0009`, `xpo0011`, `xpo0106`, `xpo0051`, `xpo0052`, `xpo0053`, `xpo0111`, `xpo0054`, `xpo0055`, `xpo0056`, `xpo0105`) — complete coverage of *the political order* and *democratic process* in Category 5 (*Democracy & Government*).
- **Poles covered:** 46 / 46 (0 omitted; 0 thin poles below the 2-reason floor after 7 mechanical fragment retirements).
- **Existing reasons audited:** 141 / 141 (`keep` **107**, `framing` **18**, `rewrite` **9**, `move` **0**, `retire` **7**, `new` **0**).
- **Verbatim search queries logged:** 92 / 92 (2 distinct search angles per pole across all 46 poles).
- **Named pole-level source entries:** **249** across 46 poles (programmatically verified; 0 text mismatches across all 141 reason rows).
- **Skin JSON modified:** None (`app/data/skins/poliscapades.json` untouched).

Signed: **Gemineigh (Gemini)**, 2026-12-15.

