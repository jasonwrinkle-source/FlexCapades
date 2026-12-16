Author: Gemineigh (Gemini)
Date: 2026-12-16
Status: Proposed — Research Grounding Record (NO skin JSON edits applied)
Targets: `app/data/skins/poliscapades.json` — Polis Research Grounding Slice 6 (Rights & Freedoms: `body & belief`, `equality & civil rights`, `force & punishment`, T74–T91; 18 topics, 45 poles, 138 existing reasons)

# Polis Research Grounding — Slice 6 (`Rights & Freedoms`: `body & belief`, `equality & civil rights`, `force & punishment`)

## Executive Summary

Slice 6 grounds all **18 topics, 45 poles, and 138 existing reasons** across the entirety of **Rights & Freedoms** (`body & belief`, T74–T78; `equality & civil rights`, T79–T85; and `force & punishment`, T86–T91) in `app/data/skins/poliscapades.json` (source blob `d39d3d67357274d24e1866f2fa5770489866c9ff`, untouched). Ninety distinct verbatim web searches (exact 2 per pole) were executed and logged in the Verbatim Search Log below.

### Disposition Summary (138 Existing Reasons)

| Disposition | Count | Notes |
|---|---:|---|
| `keep` | **121** | Grounded in verifiable legal/empirical record or faithful normative articulation in holders' voice |
| `framing` | **14** | Contested empirical, causal, or historical generalizations stated as settled fact — convert to holder-voice framing (Policy 3) |
| `rewrite` | **3** | Mechanical grammar/punctuation fixes: missing passive auxiliary `"was"` in `xpo0101:no-reparations#1`, and dangling trailing em-dashes left from sentence splits in `xpo0071:reform-and-accountability#1` and `xpo0072:tougher-enforcement-sentencing#1` (Policy 2) |
| `move` | **0** | No cross-pole misplacements |
| `retire` | **0** | No orphaned fragments or redundant reasons requiring retirement |
| `new` | **0** | Zero thin poles (all 45 poles retain 2–5 sourced reasons; candidate additions logged in companion `slice6-longtail.md`, not imported) |
| **Total** | **138** | **0 thin poles · 90 verbatim searches · 0 skin JSON edits** |

### Pole Statistic Audit Summary (45 Poles, Mutually Exclusive)

- **7 verified exact stats kept as-is** (with precision/freshness notes): `xpo0065/leave-it-to-the-states`, `xpo0066/guaranteed-access`, `xpo0077/disability-rights` (noting minor CDC wording nuance `"over 70 million"` vs. `"about 71 million"`), `xpo0101/full-monetary-reparations`, `xpo0101/no-reparations`, `xpo0070/no-regulation-at-all`, `xpo0071/reform-and-accountability` (archived final year of the *Washington Post* Fatal Force series, noting 2025 Mapping Police Violence update).
- **4 counter-pole / advocacy-framed statistics replaced pole-aligned (Policy 1 / Batch 8):**
  - `xpo0068/restrictions` (replace advocacy-framed ACLU `"533 anti-LGBTQ bills"` with neutral KFF/MAP enacted-law counts [28 states youth medical restrictions, upheld in *United States v. Skrmetti*, June 2025; 31 states school-sports laws, upheld in *West Virginia v. B.P.J.* / *Little v. Hecox*, June 2026] and Pew Feb. 2025 public-opinion figures [66% birth-sex sports / 56% restricting minor transition medical care]).
  - `xpo0072/firm-and-fair` (replace `"580 per 100,000, the highest rate of any independent democracy"` — which argues for *Reform, reduce incarceration*, not *Firm and fair* — with Gallup June 2026 `17%` public confidence in the criminal justice system + FBI 2025 `52.6%` uncleared violent / `82.6%` uncleared property crimes).
  - `xpo0073/keep-it` (**also fixes a Policy 2 date error**: Gallup's `49%` reading was **October 2026**, not `2025` [which was `52%`]; replace counter-pole `"fallen below a majority since 1971"` framing to lead with Pew July 2026 `66%` favor / `68%` morally justified alongside Gallup Oct. 2026 `49%–45%` plurality & `52%` morally acceptable).
  - `xpo0075/crack-down` (**also replaces outdated preliminary FBI 2023 rates** `363.8`/`5.7`, revised upward to `379.5`/`5.9`; replace counter-pole `"lowest since the early 1970s"` framing with repeat-offender concentration [*Crime Science* 2017: top 5% commit 47%–55% of offenses; BJS 2012 cohort `71%` 5-year rearrest] + BJS NCVS-R 2025 `7.50 million` violent victimizations).
- **16 Policy 2 factual, metric-precision, or vintage repairs:**
  - **4 factual, outdated-claim, or metric-precision repairs:**
    1. `xpo0065/pro-choice`: existing `1,038,000` in `2023` conflated Guttmacher's 2023 figure (`1,037,000`) with its 2024 non-ban-states figure (`1,038,100`); refresh to Guttmacher March 2026 revised nationwide total (`1,126,000` in 2025, incl. shield-law telehealth) & Gallup May 2026 (`53%` pro-choice).
    2. `xpo0078/womens-equality`: existing Census 2024 `81 cents` (`$13,570` gap) / `"has widened from 84 cents in 2022"` was reversed by Census P60-289 (*Income in the United States: 2025*, Sept. 2026), which showed the full-time year-round ratio **rebounded to `83.9%` (~84 cents)** in 2025 (`$60,760` vs. `$72,380`, gap `$11,620`).
    3. `xpo0079/tribal-nations`: BIA's official list rose from `574` (Dec. 2024) to **`575` federally recognized Tribal entities** on January 30, 2026 (`91 FR 4102`), following federal recognition of the Lumbee Tribe of North Carolina (FY2026 NDAA, P.L. 119-60, Dec. 18, 2025).
    4. `xpo0074/legalize-treat-as-health`: CDC NCHS Data Brief No. 549 (Jan. 2026) `26.2%` decline was the **age-adjusted rate** drop (`31.3` → `23.1` per 100,000), whereas the **raw death-count** drop from `105,007` to `79,384` was **`24.4%`**.
  - **12 vintage refreshes** (verified exact for their original release year; refreshed to 2025–2026 authoritative releases): `xpo0065/legal-with-limits`, `xpo0065/pro-life`, `xpo0067/marriage-equality`, `xpo0068/full-equality-and-protection`, `xpo0076/active-equity-programs` (2025 SCF `$332,100` vs. `$36,800`, with NCRC standard-error caveat), `xpo0070/strict-regulation` (CDC 2024 final `44,447`), `xpo0070/background-checks-broadly-legal` (replacing 9-year-old 2017 Gallup `96%` with 2022–2023 `92%` / `79%` private-sale polling + 22 states + D.C. statutory count), `xpo0071/fund-and-protect-police` (FBI 2025 clearance `47.4%` violent / `68.8%` murder — still `52.6%` violent & `82.6%` property uncleared), `xpo0072/reform-reduce-incarceration` (PPI *Whole Pie 2026* `~1.97M` & `580/100k`), `xpo0072/tougher-enforcement-sentencing` (noting newer BJS 2021 releases for 2008 & 2012 cohorts), `xpo0073/abolish-it` (DPIC Dec. 2026: `47` executions in 2025, `42` in 2026, `204` exonerations), `xpo0073/keep-it-narrowly` (DPIC Dec. 2026: `1,973` death row by July 2026, `23` new sentences in 2025, `24` in 2026).
- **18 `"No reliable statistic found."` poles — ALL 18 upgraded (0 remain `"No reliable statistic found."`):**
  - **14 upgraded to direct verified stats:** `xpo0066/protected-with-conscience-carve-outs`, `xpo0069/freedom-to-worship-act`, `xpo0069/accommodation-in-a-neutral-square`, `xpo0069/strict-separation`, `xpo0110/allowed`, `xpo0110/banned`, `xpo0110/shifted`, `xpo0068/equal-treatment-limited-mandates`, `xpo0076/equal-treatment-targeted-help`, `xpo0076/equal-treatment-only`, `xpo0101/commission-to-study-reparations`, `xpo0074/decriminalize-use-fight-supply`, `xpo0074/keep-criminal-enforce-hard`, `xpo0075/prevent-root-causes`.
  - **4 upgraded to explicitly labelled disclosed proxies:** `xpo0066/restricted-or-unprotected`, `xpo0096/procedural-state-neutrality`, `xpo0096/substantive-moral-formation`, `xpo0067/government-out`.

### Geometry & Structural Flags (Reported for Owner Ruling — NO Skin JSON Edits Applied)

Under the Batch 3 geometry discipline (`YOBICHE-2026-12-15-GEOMETRY-RULINGS`: `labels → missing sides → splits/merges`, with a plain-words ratings-migration plan + undo before any split, merge, or new pole), Slice 6 flags **4 structural items** in `equality & civil rights`:
1. **Three single-pole (monopole) topics:** `T82 xpo0077` (*Disability rights*), `T83 xpo0078` (*Women's equality*), and `T84 xpo0079` (*Tribal nations*) each have only one pole, leaving users unable to map real policy disagreements (e.g., ADA Title III compliance/litigation reform or benefit means-testing; ERA vs. existing statutory/14th Amendment protections; tribal jurisdiction vs. state-jurisdiction uniformity for non-tribal residents).
2. **One asymmetric two-pole topic:** `T79 xpo0067` (*Marriage & Family*) offers `marriage-equality` and `government-out`, omitting a traditional/biological-family pole held by a substantial share of U.S. voters (32% opposed same-sex marriage in Gallup May 2026).

No geometry changes are applied by this grounding slice; these four items are flagged for Jason's ruling before any Polis geometry pass.

---

## Subcategory: `body & belief` (T74–T78)

### T74 · `xpo0065` — Abortion
**Question:** *Whether and how abortion should be legal and accessible — and whether that decision belongs to the federal government or to the states.*

#### Pole 1: `pro-choice` — *Pro-choice*
- **Existing stat:** `an estimated 1,038,000 abortions occurred in the US formal health-care system in 2023 (Guttmacher Institute, 2024); 54% of Americans identify as pro-choice (Gallup, May 2024).`
- **Stat verdict:** **Policy 2 factual & vintage repair.** The `1,038,000` figure conflates Guttmacher's 2023 formal-system estimate (`1,037,000`) with its 2024 non-ban-states estimate (`1,038,100`). Refresh to Guttmacher's March 2026 revised nationwide series and Gallup's May 2026 polling: *an estimated 1,126,000 abortions occurred in the US formal health-care system in 2025 — including telehealth provided under state shield laws (Guttmacher Institute, March 2026; 1,124,000 in 2024); 53% of Americans identify as pro-choice (Gallup, May 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0065:pro-choice#1` — *"bodily autonomy means the state may not compel pregnancy and birth, and the decision belongs to the pregnant person with her doctor and conscience"* → **`keep`**. Grounded in Judith Jarvis Thomson (*"A Defense of Abortion"*, *Philosophy & Public Affairs*, 1971) and *Planned Parenthood of Southeastern Pa. v. Casey*, 505 U.S. 833 (1992).
  2. `R:xpo0065:pro-choice#2` — *"bans drive abortion underground, not away."* → **`framing`**. Contested empirical claim stated as flat fact: post-*Dobbs* studies show bans shifted many abortions to interstate travel and shield-law telehealth while also increasing births in ban states (Guttmacher, March 2026; Bell et al., *JAMA*, 2025). Convert to holder-voice framing: *"supporters argue that bans largely drive abortion into travel, telehealth, or underground channels rather than eliminating it."*
  3. `R:xpo0065:pro-choice#3` — *"criminalisation falls hardest on poor women and teenagers, who cannot travel to a legal provider"* → **`keep`**. Empirically grounded in Guttmacher travel/cost studies and Diana Greene Foster (*The Turnaway Study*, Scribner, 2020).
  4. `R:xpo0065:pro-choice#4` — *"the pregnant person's liberty interest is the one the state cannot override by forcing continued gestation."* → **`keep`**. Faithful statement of the autonomy/liberty thesis (Thomson, 1971; *Roe v. Wade*, 410 U.S. 113 [1973]; *Casey*, 1992).

#### Pole 2: `legal-with-limits` — *Legal with limits*
- **Existing stat:** `49% of Americans say abortion should be legal under any (30%) or most (19%) circumstances, while 35% say only in a few circumstances and 13% say illegal in all circumstances (Gallup, May 2025).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for May 2025).** Refreshed to Gallup May 2026 alongside Pew's gestational-stage benchmark: *48% of Americans say abortion should be legal only under certain circumstances — 15% under most and 32% under only a few — compared with 33% who say legal under any and 17% illegal in all circumstances (Gallup, May 2026); 56% say how far along a pregnancy is should factor into legality (Pew Research Center).*
- **Reasons (4 → 4):**
  1. `R:xpo0065:legal-with-limits#1` — *"both the woman's autonomy and the developing life's claims are real and change over gestation, so law may protect choice early and life later"* → **`keep`**. Grounded in the trimester/viability compromise framework (*Roe v. Wade*, 1973; *Casey*, 1992) and Pew Research Center gestational-stage findings.
  2. `R:xpo0065:legal-with-limits#2` — *"this is where most citizens actually stand."* → **`keep`**. Verified by Gallup (48%–54% "certain circumstances" plurality/majority across 2025–2026) and Pew (56% say stage of pregnancy should factor).
  3. `R:xpo0065:legal-with-limits#3` — *"gestational limits track the moral intuition that a viable foetus is different from an embryo"* → **`keep`**. Faithful articulation of gradualist bioethics and comparative Western European gestational norms.
  4. `R:xpo0065:legal-with-limits#4` — *"a compromise rule is the only one that can hold a durable democratic majority."* → **`keep`**. Faithful democratic-settlement argument grounded in Gallup and Pew polling distributions.

#### Pole 3: `pro-life` — *Pro-life*
- **Existing stat:** `41% of Americans identify as pro-life, against 54% who identify as pro-choice (Gallup, May 2024).`
- **Stat verdict:** **Policy 2 vintage & pole-alignment refresh (exact for May 2024).** Refresh to Gallup May 2026 and Pew's fetal-personhood metric so the pole leads with current pro-life data rather than trailing a 2024 counter-pole comparison: *42% of Americans identify as pro-life, and 49% say abortion should be illegal in all (17%) or legal only in a few (32%) circumstances (Gallup, May 2026); 39% say a human embryo is a person with rights from conception (Pew Research Center, January 2026).*
- **Reasons (5 → 5):**
  1. `R:xpo0065:pro-life#1` — *"the unborn child is a human life with a right not to be killed"* → **`keep`**. Core philosophical premise articulated by Robert P. George & Christopher Tollefsen (*Embryo*, Doubleday, 2008) and Don Marquis (*"Why Abortion Is Immoral"*, *Journal of Philosophy*, 1989).
  2. `R:xpo0065:pro-life#2` — *"a society is judged by protecting its most defenceless members"* → **`keep`**. Standard normative moral premise in pro-life ethics (George & Tollefsen, 2008).
  3. `R:xpo0065:pro-life#3` — *"abortion ends that life as a matter of definition."* → **`keep`**. Direct logical entailment of `#1` stated in holders' voice (Marquis, 1989).
  4. `R:xpo0065:pro-life#4` — *"the right to life is the precondition of every other right, so it cannot be traded against autonomy"* → **`keep`**. Core rights-hierarchy argument in pro-life moral philosophy (George & Tollefsen, 2008).
  5. `R:xpo0065:pro-life#5` — *"a culture that normalises killing the unborn cheapens its regard for life at every other stage."* → **`keep`**. Normative cultural-ethic argument in pro-life discourse.

#### Pole 4: `leave-it-to-the-states` — *Leave it to the states*
- **Existing stat:** `13 states had total abortion bans (with limited exceptions) in effect by the end of 2025, and 6 more had six- or twelve-week bans (Guttmacher Institute, 2025).`
- **Stat verdict:** **Keep (verified exact).** Confirmed exact through Guttmacher's December 2026 tracker (13 states with total bans, 4 with 6-week bans, and 2 with 12-week bans; meanwhile 19 states voted on post-*Dobbs* abortion ballot measures between 2022 and 2026).
- **Reasons (4 → 4):**
  1. `R:xpo0065:leave-it-to-the-states#1` — *"on a question the Constitution does not settle in text, federalism lets diverse communities live by their own moral judgments"* → **`keep`**. Directly reflects the holding of *Dobbs v. Jackson Women's Health Organization*, 597 U.S. 215 (2022).
  2. `R:xpo0065:leave-it-to-the-states#2` — *"state decisions are closer and more revisable."* → **`keep`**. Grounded in federalism theory and post-*Dobbs* state ballot-measure activity across 19 states (2022–2026).
  3. `R:xpo0065:leave-it-to-the-states#3` — *"a national rule imposed on a 50/50 country guarantees permanent illegitimacy in half the states"* → **`keep`**. Faithful summary of the democratic-legitimacy critique of *Roe* in *Dobbs* (2022) and federalist political theory.
  4. `R:xpo0065:leave-it-to-the-states#4` — *"laboratories of democracy can test which regime actually serves women and children."* → **`keep`**. Grounded in Justice Louis Brandeis's federalism principle (*New State Ice Co. v. Liebmann*, 285 U.S. 262, 311 [1932]).

---

### T75 · `xpo0066` — Reproductive Care
**Question:** *Whether birth control and fertility treatments like IVF should be protected and accessible.*

#### Pole 1: `guaranteed-access` — *Guaranteed access*
- **Existing stat:** `54.3% of females ages 15–49 were currently using a method of contraception in 2022–2023 (CDC, National Survey of Family Growth).`
- **Stat verdict:** **Keep (verified exact).** Confirmed exact in CDC NCHS NSFG 2022–2023 data (and complemented by SART's March 2026 report of 100,158 U.S. IVF births in 2024).
- **Reasons (5 → 5):**
  1. `R:xpo0066:guaranteed-access#1` — *"contraception and IVF are ordinary medicine"* → **`keep`**. Grounded in mainstream clinical practice (CDC NSFG 2022–2023; SART March 2026).
  2. `R:xpo0066:guaranteed-access#2` — *"access should not depend on an employer's or insurer's theology"* → **`keep`**. Directly articulates the ACA contraceptive-coverage mandate argument (*Burwell v. Hobby Lobby*, 2014, Ginsburg, J., dissenting).
  3. `R:xpo0066:guaranteed-access#3` — *"guaranteeing access prevents the abortion question from being recreated by the back door."* → **`keep`**. Grounded in post-*Dobbs* debates over *Griswold v. Connecticut* (1965) and state IVF/embryo-personhood litigation.
  4. `R:xpo0066:guaranteed-access#4` — *"contraception is the most effective abortion-prevention measure that exists, so opponents of abortion should welcome it"* → **`framing`**. While empirical studies confirm contraception substantially reduces unintended pregnancy and abortion (Guttmacher Institute; St. Louis CHOICE Project), asserting `"the most effective ... that exists, so opponents of abortion should welcome it"` states a contested superlative and moral inference as settled fact. Convert to holder-voice framing: *"advocates point out that reliable contraception strongly reduces unintended pregnancies and abortions, arguing even abortion opponents should support access."*
  5. `R:xpo0066:guaranteed-access#5` — *"a woman who cannot plan pregnancy cannot plan education, work, or family."* → **`keep`**. Grounded in *Planned Parenthood v. Casey*, 505 U.S. 833, 856 (1992), and Claudia Goldin & Lawrence F. Katz (*"The Power of the Pill"*, *JPE*, 2002).

#### Pole 2: `protected-with-conscience-carve-outs` — *Protected, with conscience carve-outs*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *Sixteen states have statutes expressly allowing healthcare providers or institutions to refuse contraception services on religious or moral grounds (Guttmacher Institute), alongside federal ACA employer exemptions upheld in Burwell v. Hobby Lobby (2014) and Little Sisters of the Poor (2020) — while states such as California and Washington pair refusal accommodations with timely-access rules for patients.*
- **Reasons (3 → 3):**
  1. `R:xpo0066:protected-with-conscience-carve-outs#1` — *"patients' access and providers' conscience are both rights"* → **`keep`**. Grounded in federal conscience statutes (Church Amendments, 42 U.S.C. § 300a-7) and *Hobby Lobby* (2014).
  2. `R:xpo0066:protected-with-conscience-carve-outs#2` — *"carve-outs with referral duties let both survive without either being absolute."* → **`keep`**. Reflects state accommodation-plus-continuity laws (e.g., CA/WA pharmacist access rules; Guttmacher state tracker).
  3. `R:xpo0066:protected-with-conscience-carve-outs#3` — *"a pharmacist who must dispense against conscience and a patient turned away with no alternative are both wrongs the law can avoid."* → **`keep`**. Faithful statement of balanced pluralism in medical-conscience bioethics.

#### Pole 3: `restricted-or-unprotected` — *Restricted or unprotected*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to explicitly labelled disclosed proxy (Policy 1 / Batch 8).** *In national polling, 43% of US adults say destroying frozen IVF embryos is morally wrong (Gallup, May 2024) and 39% view a human embryo as a person with rights from conception (Pew Research Center, January 2026) — a public-opinion proxy for moral opposition reflected in Louisiana's "juridical person" embryo statute and the Alabama Supreme Court's 8–1 ruling in LePage v. Center for Reproductive Medicine (2024).*
- **Reasons (3 → 3):**
  1. `R:xpo0066:restricted-or-unprotected#1` — *"some reproductive technologies involve moral questions — embryo destruction in IVF, abortifacient claims — on which the state may legislate"* → **`keep`**. Grounded in *LePage v. Center for Reproductive Medicine* (Ala. 2024), Louisiana Act 116 (2025 update), and Catholic bioethics (*Donum Vitae*, 1987).
  2. `R:xpo0066:restricted-or-unprotected#2` — *"there is no right to state-guaranteed provision of contested medicine."* → **`keep`**. Grounded in the negative-vs.-positive rights distinction (*Harris v. McRae*, 448 U.S. 297 [1980]).
  3. `R:xpo0066:restricted-or-unprotected#3` — *"public money should not be compelled toward procedures many citizens regard as killing."* → **`keep`**. Faithful taxpayer-conscience argument tied to embryo-personhood ethics (Gallup 2024; Pew Jan. 2026).

---

### T76 · `xpo0069` — Religious liberty
**Question:** *How far religious freedom extends, and whether it covers acting on beliefs in everyday life.*

#### Pole 1: `freedom-to-worship-act` — *Freedom to worship & act*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *Thirty states have enacted state Religious Freedom Restoration Acts (including Wyoming and Georgia in 2025), and 60% of US adults say business owners should not be required to provide expressive services that conflict with their religious or personal beliefs (Pew Research Center, June 2023) — paralleling Supreme Court free-exercise and speech protections in Fulton v. Philadelphia (2021), Kennedy v. Bremerton (2022), and 303 Creative v. Elenis (2023).*
- **Reasons (3 → 3):**
  1. `R:xpo0069:freedom-to-worship-act#1` — *"faith that cannot be lived in work, dress, diet and speech is not free exercise but private toleration"* → **`keep`**. Grounded in *Kennedy v. Bremerton School District*, 597 U.S. 507 (2022), and free-exercise scholarship (Michael W. McConnell, *Harv. L. Rev.*, 1990).
  2. `R:xpo0069:freedom-to-worship-act#2` — *"the First Amendment protects exercise, not merely belief."* → **`keep`**. Direct textual fact of the First Amendment's Free Exercise Clause (*Cantwell v. Connecticut*, 1940; *Fulton*, 2021).
  3. `R:xpo0069:freedom-to-worship-act#3` — *"a baker, teacher, or nurse ordered to act against conscience is being asked to split her moral self in two."* → **`keep`**. Grounded in *Masterpiece Cakeshop* (2018), *303 Creative* (2023), and conscience-integrity jurisprudence.

#### Pole 2: `accommodation-in-a-neutral-square` — *Accommodation in a neutral square*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *The EEOC received 3,710 Title VII religious-discrimination charges in FY2025 (4.2% of total charges) and recovered over $48 million for workers — up 146% year over year — under the unanimous Groff v. DeJoy (2023) standard requiring workplace religious accommodations absent "substantial increased costs."*
- **Reasons (3 → 3):**
  1. `R:xpo0069:accommodation-in-a-neutral-square#1` — *"neutral laws of general application with reasonable accommodations balance believers and everyone else"* → **`keep`**. Grounded in *Employment Division v. Smith*, 494 U.S. 872 (1990), Title VII, and *Groff v. DeJoy*, 600 U.S. 447 (2023).
  2. `R:xpo0069:accommodation-in-a-neutral-square#2` — *"special exemptions for religion alone privilege one class of citizen."* → **`keep`**. Grounded in egalitarian religious-freedom theory (Christopher L. Eisgruber & Lawrence G. Sager, *Religious Freedom and the Constitution*, 2007).
  3. `R:xpo0069:accommodation-in-a-neutral-square#3` — *"the test is whether the same accommodation would be granted to a secular conscience claim."* → **`keep`**. Directly reflects the equal-regard principle (Eisgruber & Sager, 2007; *Welsh v. United States*, 398 U.S. 333 [1970]).

#### Pole 3: `strict-separation` — *Strict separation*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *In April 2026 polling, 54% of US adults said the federal government should enforce the separation of church and state (against 13% who said it should stop enforcing it), and 79% said houses of worship should not endorse political candidates (Pew Research Center, May 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0069:strict-separation#1` — *"separation protects both state and church — government entanglement corrupts faith and privileges majority religions"* → **`keep`**. Grounded in Thomas Jefferson's 1802 Letter to the Danbury Baptists, James Madison's *Memorial and Remonstrance* (1785), and *Everson v. Board of Education*, 330 U.S. 1 (1947).
  2. `R:xpo0069:strict-separation#2` — *"equal citizenship requires a secular public square."* → **`keep`**. Core Establishment Clause non-endorsement rationale (*County of Allegheny v. ACLU*, 1989; Madison, 1785).
  3. `R:xpo0069:strict-separation#3` — *"public money flowing to religious schools or symbols is the state taking a theological side."* → **`keep`**. Grounded in *Everson* (1947), *Carson v. Makin*, 596 U.S. 767 (2022, Sotomayor, J., dissenting), and *Oklahoma Statewide Charter School Board v. Drummond* (2025).

---

### T77 · `xpo0096` — Neutrality vs. Common Good
**Question:** *Should the state remain neutral among competing visions of the good life, or actively cultivate virtue?*

#### Pole 1: `procedural-state-neutrality` — *Procedural State Neutrality*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to explicitly labelled disclosed proxy (Policy 1 / Batch 8).** *In May 2026 polling, 50% of US adults said the federal government should not be involved in promoting moral values — up from 38% in 1996 (vs. 45% who said it should; Gallup, May 2026), and 38% said the government should neither declare Christianity official nor promote Christian moral values (Pew Research Center, April 2026) — a public-opinion proxy for demand for state moral neutrality.*
- **Reasons (3 → 3):**
  1. `R:xpo0096:procedural-state-neutrality#1` — *"citizens disagree about the good life, so a legitimate state keeps fair procedures and lets people pursue their own conceptions of the good"* → **`keep`**. Core thesis of John Rawls (*Political Liberalism*, Columbia Univ. Press, 1993) and Charles Larmore (*Patterns of Moral Complexity*, 1987).
  2. `R:xpo0096:procedural-state-neutrality#2` — *"a state with a moral programme has subjects, not citizens."* → **`keep`**. Faithful liberal anti-perfectionist argument (Rawls, 1993; Isaiah Berlin, *Two Concepts of Liberty*, 1958).
  3. `R:xpo0096:procedural-state-neutrality#3` — *"neutrality is what lets a plural society share one state without civil war."* → **`keep`**. Grounded in Rawls's historical genealogy of political liberalism emerging from the post-Reformation wars of religion (Rawls, 1993).

#### Pole 2: `substantive-moral-formation` — *Substantive Moral Formation*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to explicitly labelled disclosed proxy (Policy 1 / Batch 8).** *In May 2026 polling, 69% of US adults said government policies significantly affect citizens' moral values, 45% said government should promote moral values, and 80% said US moral values are getting worse (Gallup, May 2026; Pew April 2026: 43% favor promoting Christian moral values without an official religion, 17% an official religion) — a public-opinion proxy for support for deliberate civic/moral formation.*
- **Reasons (3 → 3):**
  1. `R:xpo0096:substantive-moral-formation#1` — *"every state forms citizens through schools, law and honour whether it admits it or not"* → **`keep`**. Grounded in Michael J. Sandel (*Democracy's Discontent*, 1996), Alasdair MacIntyre (*After Virtue*, 1981), and Adrian Vermeule (*Common Good Constitutionalism*, 2022).
  2. `R:xpo0096:substantive-moral-formation#2` — *"doing so deliberately toward virtue and common goods is more honest and better than formation by markets and media."* → **`keep`**. Core communitarian/civic-republican thesis (Sandel, 1996; MacIntyre, 1981).
  3. `R:xpo0096:substantive-moral-formation#3` — *"a state that refuses to name the good abandons the field to advertisers and algorithms."* → **`keep`**. Modern restatement of Sandel's market-encroachment critique (*What Money Can't Buy*, 2012).

---

### T78 · `xpo0110` — Federal funding of abortion
**Question:** *Should federal money pay for abortions, or should the Hyde ban stay?*

#### Pole 1: `allowed` — *Allowed (repeal Hyde)*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *Twenty-one states use state-only Medicaid funds to cover abortion beyond Hyde Amendment limits, while 48% of reproductive-age Medicaid enrollees live in restricted states (KFF, August 2026); in Hyde-restricted states, 82% of Medicaid-covered abortion patients paid out of pocket, compared with 71% paying $0 in state-funded Medicaid states (Guttmacher Institute, 2024).*
- **Reasons (3 → 3):**
  1. `R:xpo0110:allowed#1` — *"funding restrictions make a legal right meaningless for poor women while wealthier women buy access privately"* → **`keep`**. Grounded in Justice Marshall's dissent in *Harris v. McRae*, 448 U.S. 297, 337 (1980), and Guttmacher/Turnaway affordability findings.
  2. `R:xpo0110:allowed#2` — *"equal citizenship forbids rights rationed by income."* → **`keep`**. Faithful equity critique of Medicaid funding carve-outs (*Harris v. McRae* dissents, 1980).
  3. `R:xpo0110:allowed#3` — *"the Hyde Amendment is a back-door ban aimed at women who cannot pay."* → **`keep`**. Grounded in Guttmacher out-of-pocket burden data (82% paying out of pocket in Hyde states) and KFF Medicaid coverage analysis (Aug. 2026).

#### Pole 2: `banned` — *Banned (Hyde)*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *Congress has renewed the Hyde Amendment in federal appropriations every year for 50 years (1976–2026, P.L. 119-75); 54% of Americans oppose taxpayer funding for abortion in the US (Knights of Columbus–Marist Poll, January 2026, noting question-wording sensitivity), and the Charlotte Lozier Institute (September 2026) estimates roughly 2.68 million abortions were averted under Hyde since 1976.*
- **Reasons (3 → 3):**
  1. `R:xpo0110:banned#1` — *"taxpayers who believe abortion is killing should not be compelled to pay for it"* → **`keep`**. Core taxpayer-conscience rationale behind the 1976 Hyde Amendment and Knights of Columbus–Marist polling (Jan. 2026).
  2. `R:xpo0110:banned#2` — *"the Hyde settlement has held across decades and parties as a fair compromise on a contested act."* → **`keep`**. Verified by 50 consecutive years of bipartisan appropriations renewal across Democratic and Republican majorities (CRS Hyde Amendment legislative history, 1976–2026).
  3. `R:xpo0110:banned#3` — *"refusing to fund is not banning — the procedure remains legal for those who pay."* → **`keep`**. Directly mirrors the constitutional holding of *Harris v. McRae*, 448 U.S. 297, 316 (1980).

#### Pole 3: `shifted` — *Shifted over time*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified legislative record (Policy 1 / Batch 8).** *Enacted in 1976 with votes from 107 House Democrats and renewed across both parties for 50 years, Hyde became a partisan flashpoint when the 2016 Democratic platform first called for repeal and Joe Biden reversed 43 years of support in June 2019 — while Donald Trump signed EO 14182 (January 2025) enforcing Hyde yet urged GOP lawmakers to be "a little flexible" on Hyde during January 2026 ACA negotiations (Congressional Research Service).*
- **Reasons (2 → 2):**
  1. `R:xpo0110:shifted#1` — *"this pole records a holder whose position has moved — for example with party or jurisprudence — rather than a fixed principle"* → **`keep`**. Accurate meta-pole descriptor grounded in the documented party and leadership reversals on Hyde (CRS, 2025–2026).
  2. `R:xpo0110:shifted#2` — *"its holders' reasons are those of whichever settled position they currently hold."* → **`keep`**. Accurate structural companion statement for a position-history pole.

---

## Subcategory: `equality & civil rights` (T79–T85)

### T79 · `xpo0067` — Marriage & Family
**Question:** *What counts as a marriage and a family, and whether the government may define them.*
*(Geometry flag: asymmetric two-pole topic — omits a traditional/biological-family pole held by 32% of U.S. adults in Gallup May 2026; logged above for Jason's ruling, untouched here.)*

#### Pole 1: `marriage-equality` — *Marriage equality*
- **Existing stat:** `69% of Americans say marriages between same-sex couples should be legal, down from the 71% peak in 2022–2023 (Gallup, May 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for May 2024).** Refresh to Gallup May 2026 while adding the statutory-rights anchor: *65% of Americans say marriages between same-sex couples should be legal — vs. 32% opposed (Gallup, May 2026; 68% in May 2025, 71% peak in 2022–2023) — while federal law ties 1,138 statutory rights and benefits to civil marriage (GAO-04-353R; Respect for Marriage Act, 2022).*
- **Reasons (3 → 3):**
  1. `R:xpo0067:marriage-equality#1` — *"civil marriage carries hundreds of legal rights, and excluding same-sex couples makes them second-class citizens for no public purpose"* → **`keep`**. Verified by GAO-04-353R (1,138 federal statutory provisions) and *Obergefell v. Hodges*, 576 U.S. 644 (2015).
  2. `R:xpo0067:marriage-equality#2` — *"equal treatment under law is the whole claim."* → **`keep`**. Core Fourteenth Amendment Equal Protection claim in *Obergefell* (2015) and *United States v. Windsor*, 570 U.S. 744 (2013).
  3. `R:xpo0067:marriage-equality#3` — *"no one's own marriage is diminished by a neighbour's."* → **`keep`**. Directly mirrors *Obergefell*'s third-party-harm reasoning (576 U.S. at 679).

#### Pole 2: `government-out` — *Government out*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to explicitly labelled disclosed structural proxy (Policy 1 / Batch 8).** *Married-couple households fell from 66% of US households in 1975 to 46.6%–47% in 2025, while 9.6 million unmarried cohabiting-couple households (~20.3 million adults) live outside civil marriage (US Census Bureau, 2025 CPS / 2024 ACS) — a demographic proxy showing family formation already operates widely outside state licensing.*
- **Reasons (3 → 3):**
  1. `R:xpo0067:government-out#1` — *"marriage is a religious and social institution the state should neither define nor license"* → **`keep`**. Grounded in libertarian marriage-privatization literature (Edward H. Crane / Cato Institute; Tamara Metz, *Untying the Knot*, Princeton Univ. Press, 2010).
  2. `R:xpo0067:government-out#2` — *"privatising it ends the culture war by removing the prize."* → **`keep`**. Core pluralism argument for disestablishing state marriage (Metz, 2010; Richard H. Thaler & Cass R. Sunstein, *Nudge*, 2008, Ch. 13).
  3. `R:xpo0067:government-out#3` — *"contract law can handle property and custody without the state blessing unions."* → **`keep`**. Standard private-contract alternative in libertarian legal theory (Cato Institute; Metz, 2010).

---

### T80 · `xpo0068` — LGBTQ+ rights
**Question:** *Whether LGBTQ+ people get equal treatment in law, schools, sports, and health care.*

#### Pole 1: `full-equality-and-protection` — *Full equality and protection*
- **Existing stat:** `9.3% of US adults identified as LGBTQ+ in 2024, up from 3.5% in 2012, and 23% of Gen Z adults (Gallup, 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2024).** Refresh to Gallup's February 2026 release (2025 data) and PRRI's November 2026 nondiscrimination benchmark: *9.0% of US adults identified as LGBTQ+ in 2025 — up from 3.5% in 2012 — including 23% of young adults ages 18–29 (Gallup, February 2026); 68% of Americans support nondiscrimination laws protecting LGBTQ+ people in jobs, housing, and public accommodations (PRRI American Values Atlas, November 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0068:full-equality-and-protection#1` — *"explicit protection in employment, housing, schools and care is needed because general equality has repeatedly failed LGBTQ+ people in practice"* → **`keep`**. Grounded in *Bostock v. Clayton County*, 590 U.S. 644 (2020), Williams Institute statutory-gap studies, and Equality Act advocacy.
  2. `R:xpo0068:full-equality-and-protection#2` — *"dignity requires enforceable rights."* → **`keep`**. Faithful equal-dignity principle in civil-rights jurisprudence (*Obergefell*, 2015; *Bostock*, 2020).
  3. `R:xpo0068:full-equality-and-protection#3` — *"a landlord or employer who can fire someone for who they love has a veto over that person's livelihood."* → **`keep`**. Core material-security argument for statutory anti-discrimination protections (Williams Institute; PRRI 2026).

#### Pole 2: `equal-treatment-limited-mandates` — *Equal treatment, limited mandates*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *In Pew Research Center polling (February 2025), 56% of US adults favored laws protecting transgender people from discrimination in jobs, housing, and public spaces while simultaneously 66% favored birth-sex sports rules and 56% favored restricting transition medical care for minors; internationally, England's independent Cass Review (April 2024) and Nordic health authorities shifted pediatric gender medicine to cautious, case-by-case pathways.*
- **Reasons (2 → 2):**
  1. `R:xpo0068:equal-treatment-limited-mandates#1` — *"LGBTQ+ citizens are owed exactly the same treatment as everyone else, while specific mandates in contested areas — sport categories, school policy, medicine for minors — should be decided case by case, not by blanket rule."* → **`keep`**. Directly mirrored by Pew's split public-opinion pattern (Feb. 2025) and the *Cass Review* (April 2024).
  2. `R:xpo0068:equal-treatment-limited-mandates#2` — *"blanket rules on fast-moving science freeze error into law."* → **`keep`**. Grounded in the *Cass Review*'s findings (NHS England, April 2024) on weak longitudinal pediatric evidence bases.

#### Pole 3: `restrictions` — *Restrictions*
- **Existing stat:** `the ACLU tracked 533 anti-LGBTQ bills introduced in state legislatures in 2024, up from 510 in 2023 (American Civil Liberties Union, 2024).`
- **Stat verdict:** **Policy 1 / Batch 8 counter-pole replacement.** Citing an advocacy tracker's `"anti-LGBTQ bills introduced"` count (91% of which are defeated per MAP, Sept. 2026) frames the pole through its opponents' lens rather than its holders' statutory and public-opinion grounding. Replace with neutral, pole-aligned statutory and polling figures: *Twenty-eight states have enacted laws restricting gender-affirming medical care for minors — upheld against federal Equal Protection challenge in United States v. Skrmetti (6–3, June 2025; KFF, November 2026) — and 31 states enforce biological-sex school sports rules (upheld in West Virginia v. B.P.J. / Little v. Hecox, June 2026; MAP, December 2026); 66% of Americans favor birth-sex sports rules and 56% favor banning transition medical care for minors (Pew Research Center, February 2025).*
- **Reasons (2 → 2):**
  1. `R:xpo0068:restrictions#1` — *"some contested practices — sex-segregated sport, medical transition for minors, school materials — involve competing rights and child welfare, on which legislatures may restrict in good faith."* → **`keep`**. Grounded in *United States v. Skrmetti* (2025) and *West Virginia v. B.P.J.* / *Little v. Hecox* (2026).
  2. `R:xpo0068:restrictions#2` — *"children cannot consent the way adults can, and fairness in sport is a real value, not a pretext."* → **`keep`**. Faithful statement of the minor-consent and Title IX athletic-fairness rationale endorsed by majorities in Pew (Feb. 2025) and Gallup (May 2025: 69% birth-sex sports).

---

### T81 · `xpo0076` — Civil Rights
**Question:** *Whether the government should actively address racial disparities.*

#### Pole 1: `active-equity-programs` — *Active equity programs*
- **Existing stat:** `the median wealth of the typical White family was $285,000 in 2022, against $44,900 for the typical Black family — about six times as much (Federal Reserve, Survey of Consumer Finances, 2022).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2022 SCF).** Refresh to the Federal Reserve's October 2026 **2025 SCF** release while preserving methodological candor: *the median net worth of White families reached $332,100 in 2025 against $36,800 for Black families — roughly a ninefold gap (Federal Reserve, Survey of Consumer Finances, October 2026; $285,000 vs. $44,900 in 2022, noting that survey standard errors make the 2022–2025 Black median dip statistically uncertain even as mean gaps also widened).*
- **Reasons (3 → 3):**
  1. `R:xpo0076:active-equity-programs#1` — *"formal equality after centuries of legal discrimination leaves accumulated disadvantage untouched"* → **`keep`**. Grounded in Richard Rothstein (*The Color of Law*, Liveright, 2017) and Federal Reserve SCF wealth-gap tracking.
  2. `R:xpo0076:active-equity-programs#2` — *"programmes aimed at disparities — in wealth, schooling, health — are how a society repairs what it did."* → **`keep`**. Grounded in stratification economics (Darrick Hamilton & William A. Darity Jr.) and *SFFA v. Harvard* (2023, Jackson, J., dissenting).
  3. `R:xpo0076:active-equity-programs#3` — *"a wealth gap created by law will not close itself by law's mere neutrality."* → **`keep`**. Core historical-remedy thesis of Rothstein (2017) and President Lyndon B. Johnson's 1965 Howard University commencement address.

#### Pole 2: `equal-treatment-targeted-help` — *Equal treatment, targeted help*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *In national polling, 61% of Americans favored considering family economic circumstances in college admissions while 63% opposed considering race or ethnicity (Gallup / Inside Higher Ed benchmark), and Pew Research Center (March 2022) similarly found 46% favored considering first-generation college status against 74% opposing race/ethnicity and 75% opposing legacy status.*
- **Reasons (2 → 2):**
  1. `R:xpo0076:equal-treatment-targeted-help#1` — *"the state should treat citizens by the same rules while aiming help at need — poverty, failing schools, illness — which reaches disadvantaged minorities without racial classification."* → **`keep`**. Grounded in William Julius Wilson (*The Truly Disadvantaged*, Univ. of Chicago Press, 1987) and Richard D. Kahlenberg (*The Remedy*, Basic Books, 1996).
  2. `R:xpo0076:equal-treatment-targeted-help#2` — *"need-based help builds cross-racial coalitions that race-based help fractures."* → **`framing`**. Contested political-science/empirical claim stated as settled fact (critics argue universal/class-based programs can still face polarization and leave racial gaps wider than race-targeted remedies). Convert to holder-voice framing: *"proponents argue that need-based programs build broader cross-racial coalitions than race-based classifications."*

#### Pole 3: `equal-treatment-only` — *Equal treatment only*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *In June 2025 polling, 63% of US adults — including 65% of White, 61% of Black, and 61% of Hispanic adults — said college applicants should be admitted solely on qualifications rather than considering race/ethnicity (32%; Gallup, June 2025), echoing Pew Research Center's 74% majority favoring qualifications-only hiring and the Supreme Court's holding in Students for Fair Admissions v. Harvard (2023).*
- **Reasons (3 → 3):**
  1. `R:xpo0076:equal-treatment-only#1` — *"racial classification by the state is the original sin of civil-rights law"* → **`keep`**. Grounded in Justice John Marshall Harlan's dissent in *Plessy v. Ferguson*, 163 U.S. 537, 559 (1896), and *SFFA v. Harvard*, 600 U.S. 181 (2023).
  2. `R:xpo0076:equal-treatment-only#2` — *"repeating it for benign purposes keeps race at the centre of public life and corrodes equal citizenship."* → **`keep`**. Grounded in Thomas Sowell (*Affirmative Action Around the World*, 2004), Glenn Loury, and *Parents Involved in Community Schools v. Seattle School Dist. No. 1*, 551 U.S. 701, 748 (2007).
  3. `R:xpo0076:equal-treatment-only#3` — *"a colour-blind state is the only one that can ask citizens to be colour-blind."* → **`keep`**. Faithful statement of the constitutional anti-classification principle (*SFFA*, 2023; Harlan in *Plessy*, 1896).

---

### T82 · `xpo0077` — Disability rights
**Question:** *What protections and support people with disabilities should get.*
*(Geometry flag: single-pole / monopole topic — logged above for Jason's ruling, untouched here.)*

#### Pole 1: `disability-rights` — *Disability rights*
- **Existing stat:** `more than 1 in 4 US adults (28.7%, about 71 million people) reported a disability in 2022, the highest share since tracking began (CDC, Behavioral Risk Factor Surveillance System, 2022).`
- **Stat verdict:** **Keep (verified exact, with minor wording/vintage note).** Confirmed exact in CDC's official 2022 DHDS/BRFSS release (`28.7%` age-adjusted; CDC's release phrases the headcount as `"over 70 million"` rather than `"about 71 million"`, and UNH Compendium unadjusted 2024 BRFSS reached `30.2%` / `74.8 million`; BLS March 2026 reports working-age 16–64 employment at `38.1%` vs. `74.8%` for non-disabled peers in 2025). Keep as-is or trim `"about 71 million"` → `"over 70 million"` at integration time.
- **Reasons (3 → 3):**
  1. `R:xpo0077:disability-rights#1` — *"disability is produced as much by barriers — steps, formats, attitudes — as by bodies, so accessibility and anti-discrimination law are civil rights, not charity"* → **`keep`**. Core thesis of the social model of disability (Mike Oliver, *The Politics of Disablement*, 1990) and the Americans with Disabilities Act of 1990 (42 U.S.C. § 12101).
  2. `R:xpo0077:disability-rights#2` — *"support and income protection let disabled people live as citizens, not dependents."* → **`keep`**. Grounded in ADA independent-living doctrine (*Olmstead v. L.C.*, 527 U.S. 581 [1999]) and BLS disability labor-force data (2026).
  3. `R:xpo0077:disability-rights#3` — *"a ramp costs little and a locked door costs a life."* → **`keep`**. Faithful succinct statement of universal-design and reasonable-accommodation ethics (ADA, 1990).

---

### T83 · `xpo0078` — Women's equality
**Question:** *Whether the Constitution and the law should guarantee women's equality.*
*(Geometry flag: single-pole / monopole topic — logged above for Jason's ruling, untouched here.)*

#### Pole 1: `womens-equality` — *Women's equality*
- **Existing stat:** `women working full-time, year-round were paid 81 cents for every dollar paid to men in 2024 — $13,570 less per year in median earnings — and the gap has widened from 84 cents in 2022 (US Census Bureau, Current Population Survey, 2024).`
- **Stat verdict:** **Policy 2 factual/outdated-claim repair.** While `80.9%` (~81 cents) / `$13,570` was exact in Census P60-286 for 2024, Census P60-289 (*Income in the United States: 2025*, September 2026) reports that the full-time, year-round female-to-male earnings ratio **rebounded to `83.9%` (~84 cents)** in 2025 (`$60,760` vs. `$72,380`, an `$11,620` annual gap), making `"and the gap has widened from 84 cents in 2022"` factually outdated. Refresh to: *women working full-time, year-round earned 83.9 cents for every dollar paid to men in 2025 — $11,620 less per year in median earnings ($60,760 vs. $72,380), rebounding from a 2024 dip to 80.9 cents (US Census Bureau, Current Population Survey, P60-289, September 2026).*
- **Reasons (2 → 2):**
  1. `R:xpo0078:womens-equality#1` — *"equal citizenship requires explicit guarantee — in constitutional text, pay, representation and protection from violence — because general equality clauses have repeatedly been read down for women."* → **`keep`**. Grounded in Ruth Bader Ginsburg's sex-equality litigation (*United States v. Virginia*, 518 U.S. 515 [1996]) and the uncertified Equal Rights Amendment record (*Valame v. Trump*, 9th Cir. 2025; cert. denied June 2026).
  2. `R:xpo0078:womens-equality#2` — *"a right that must be re-won in every generation is not yet a right."* → **`keep`**. Faithful statement of the constitutional-entrenchment case for the ERA.

---

### T84 · `xpo0079` — Tribal nations
**Question:** *How the federal government should treat Tribal Nations and their treaty rights.*
*(Geometry flag: single-pole / monopole topic — logged above for Jason's ruling, untouched here.)*

#### Pole 1: `tribal-nations` — *Tribal nations*
- **Existing stat:** `574 Tribal entities are recognized by and eligible for services from the Bureau of Indian Affairs (Bureau of Indian Affairs, Federal Register, December 11, 2024).`
- **Stat verdict:** **Policy 2 factual update.** Accurate on December 11, 2024 (`89 FR 99899`), but on **January 30, 2026** (`91 FR 4102`) the Bureau of Indian Affairs updated the official count to **575 federally recognized Tribal entities** after Congress enacted federal recognition for the **Lumbee Tribe of North Carolina** (Sec. 8803, FY2026 NDAA, P.L. 119-60, Dec. 18, 2025). Update to: *575 Tribal entities are federally recognized by and eligible for services from the Bureau of Indian Affairs — updated from 574 following federal recognition of the Lumbee Tribe of North Carolina (Bureau of Indian Affairs, Federal Register, 91 FR 4102, January 30, 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0079:tribal-nations#1` — *"Tribal Nations are sovereigns by treaty, and treaties are supreme law, not favours"* → **`keep`**. Grounded in U.S. Constitution Art. VI (Supremacy Clause), *Worcester v. Georgia*, 31 U.S. 515 (1832), and *McGirt v. Oklahoma*, 591 U.S. 894 (2020).
  2. `R:xpo0079:tribal-nations#2` — *"honouring sovereignty, land and self-government is a legal obligation and the minimum repair for a history of broken agreements."* → **`keep`**. Grounded in federal Indian trust doctrine and *Haaland v. Brackeen*, 599 U.S. 255 (2023).
  3. `R:xpo0079:tribal-nations#3` — *"self-government is the only arrangement that has ever let tribal communities set their own priorities."* → **`keep`**. Grounded in the Indian Self-Determination and Education Assistance Act of 1975 (P.L. 93-638) and Harvard Project on American Indian Economic Development findings.

---

### T85 · `xpo0101` — Reparations for slavery
**Question:** *Does the United States owe monetary reparations to descendants of enslaved Africans?*

#### Pole 1: `full-monetary-reparations` — *Full monetary reparations*
- **Existing stat:** `77% of Black adults say descendants of people enslaved in the US should be repaid in some way, against 30% of US adults overall (Pew Research Center, 2021).`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in Pew Research Center (Oct. 2021, released Nov. 2022); corroborated by UMass Amherst (Jan. 2024: 34% cash overall / 68% Black) and Rutgers Eagleton (Nov. 2026: 40% comprehensive federal program).
- **Reasons (3 → 3):**
  1. `R:xpo0101:full-monetary-reparations#1` — *"slavery and the century of legal discrimination after it transferred wealth on a vast scale whose effects compound in today's wealth gap"* → **`keep`**. Grounded in Ta-Nehisi Coates (*"The Case for Reparations"*, *The Atlantic*, June 2014) and William A. Darity Jr. & A. Kirsten Mullen (*From Here to Equality*, UNC Press, 2020).
  2. `R:xpo0101:full-monetary-reparations#2` — *"a debt does not expire because paying it is hard."* → **`keep`**. Core corrective-justice premise in Darity & Mullen (2020) and Coates (2014).
  3. `R:xpo0101:full-monetary-reparations#3` — *"the federal government that enforced slavery and segregation is the party that owes."* → **`keep`**. Grounded in institutional-liability arguments for federal redress (Darity & Mullen, 2020; Civil Liberties Act of 1988 analogy).

#### Pole 2: `commission-to-study-reparations` — *A commission to study reparations*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified legislative & polling record (Policy 1 / Batch 8).** *H.R. 40 — the bill to establish a federal Commission to Study and Develop Reparation Proposals — has been introduced in every Congress since 1989 (reintroduced in the 119th Congress in January 2025 with ~96 cosponsors), while California (SB 518, October 2025) and New York (2023) enacted state-level bodies; national polls consistently find higher public support for study commissions (31%–50%) and formal apologies (46%–52%) than for immediate cash payouts (HuffPost/YouGov; Civiqs; UMass).*
- **Reasons (3 → 3):**
  1. `R:xpo0101:commission-to-study-reparations#1` — *"the factual record — who was harmed, how effects transmit, what forms repair could take — should be established officially before a nation commits"* → **`keep`**. Directly mirrors H.R. 40's statutory mandate and the California Reparations Task Force Final Report (June 2023).
  2. `R:xpo0101:commission-to-study-reparations#2` — *"study is how democracies prepare large moral decisions."* → **`keep`**. Grounded in the 1980 Commission on Wartime Relocation and Internment of Civilians precedent preceding the 1988 Civil Liberties Act.
  3. `R:xpo0101:commission-to-study-reparations#3` — *"a commission's findings would give any future payment a legitimacy that a bare vote could not."* → **`keep`**. Faithful deliberative-democracy rationale behind H.R. 40 and state study commissions.

#### Pole 3: `no-reparations` — *No reparations*
- **Existing stat:** `68% of US adults say descendants of people enslaved in the US should not be repaid, including 80% of White adults (Pew Research Center, 2021).`
- **Stat verdict:** **Keep (verified exact).** Confirmed verbatim in Pew Research Center (Oct. 2021); corroborated by UMass Amherst (Jan. 2024: 66% oppose federal cash reparations) and YouGov (June 2025: 29% support federal cash).
- **Reasons (3 → 3):**
  1. `R:xpo0101:no-reparations#1` — *"no living person enslaved or enslaved another, and present taxpayers cannot justly be billed for ancestors' crimes"* → **`rewrite`**. Policy 2 mechanical grammar fix — missing passive auxiliary `"was"` breaks the sentence: *"no living person was enslaved or enslaved another, and present taxpayers cannot justly be billed for ancestors' crimes."* Grounded in Coleman Hughes (House Judiciary H.R. 40 testimony, June 19, 2019; referring to U.S. chattel slavery abolished in 1865) and Robert Nozick (*Anarchy, State, and Utopia*, 1974) on individual moral responsibility.
  2. `R:xpo0101:no-reparations#2` — *"repair should be forward-looking help for all disadvantaged citizens."* → **`keep`**. Grounded in Glenn Loury, John McWhorter, and universal anti-poverty alternatives to ancestry-based redress.
  3. `R:xpo0101:no-reparations#3` — *"a payment keyed to ancestry would divide the country it claims to heal."* → **`keep`**. Faithful statement of the social-cohesion critique (Hughes, 2019; McWhorter).

---

## Subcategory: `force & punishment` (T86–T91)

### T86 · `xpo0070` — Guns
**Question:** *Whether and how the government may regulate firearms.*

#### Pole 1: `strict-regulation` — *Strict regulation*
- **Existing stat:** `46,728 people died by firearm in the US in 2023 — 58% suicides (27,300, the highest number ever recorded) and 38% homicides (17,927) — a rate of 13.7 per 100,000 (CDC, 2023).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2023).** Refresh to finalized CDC 2024 mortality data: *44,447 people died by firearm in the US in 2024 — 62% suicides (27,593, a new record high) and 35% homicides (15,364) — an age-adjusted rate of 12.8 per 100,000 (CDC, 2024 final; provisional 2025 estimate ~42,348 with suicides topping 28,000).*
- **Reasons (4 → 4):**
  1. `R:xpo0070:strict-regulation#1` — *"firearms are uniquely lethal consumer products"* → **`keep`**. Grounded in public-health lethality research (high case-fatality rates in firearm suicide attempts and assaults; CDC firearm mortality data).
  2. `R:xpo0070:strict-regulation#2` — *"licensing, registration and limits on military-style weapons are how other democracies keep both ownership and far lower death rates."* → **`framing`**. Contested cross-national causal claim stated as flat fact: while peer OECD democracies have far lower firearm death rates, researchers note baseline homicide, suicide methods, and gun stock also differ, and RAND (5th Ed., Jan. 2026) grades evidence on assault-weapon bans specifically as limited. Convert to holder-voice framing: *"advocates point to peer democracies that combine licensing, registration, and limits on military-style weapons with far lower firearm death rates."*
  3. `R:xpo0070:strict-regulation#3` — *"the majority of gun deaths are suicides, which waiting periods and safe-storage rules demonstrably reduce"* → **`framing`**. The first clause (62% of 2024 firearm deaths are suicides) is verified exact, while `"demonstrably reduce"` slightly overstates RAND's 5th Edition (January 2026) evidence grading (*moderate* evidence for waiting periods reducing firearm suicides/homicides; *supportive* evidence for child-access-prevention/safe-storage laws reducing youth firearm suicides and injuries). Convert to holder-voice / calibrated framing: *"the majority of gun deaths are suicides, which advocates note waiting periods and safe-storage rules show moderate-to-supportive evidence of reducing."*
  4. `R:xpo0070:strict-regulation#4` — *"no other rich country tolerates this body count."* → **`keep`**. Verified by OECD/IHME cross-national firearm mortality comparisons.

#### Pole 2: `background-checks-broadly-legal` — *Background checks, broadly legal*
- **Existing stat:** `96% of Americans favor requiring background checks for all gun purchases (Gallup, October 2017).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for Oct. 2017, but 9 years old).** Refresh to current national polling and statutory reach: *92% of Americans favor requiring background checks for all gun purchases (Gallup, June 2022; Quinnipiac, November 2023), and 79% favor checks on private sales and gun shows (AP-NORC, August 2023); 22 states plus D.C. require checks or purchase permits for private transfers, while federal law does not (Giffords / Everytown, 2026; Texas v. ATF, June 2026).*
- **Reasons (2 → 2):**
  1. `R:xpo0070:background-checks-broadly-legal#1` — *"the settlement most Americans endorse — lawful ownership for the law-abiding, universal checks to keep guns from people already barred by law."* → **`keep`**. Directly grounded in Gallup/Quinnipiac/AP-NORC/Pew supermajority polling and the Bipartisan Safer Communities Act (2022).
  2. `R:xpo0070:background-checks-broadly-legal#2` — *"checks are the one control even most gun owners support, and closing the private-sale loophole is the difference between a law and a suggestion."* → **`keep`**. Grounded in Gallup/Pew gun-owner cross-tabs and the 22-state + D.C. vs. federal private-sale gap.

#### Pole 3: `no-regulation-at-all` — *No regulation at all*
- **Existing stat:** `the US has about 120.5 civilian-held firearms per 100 residents — roughly 393 million guns — the highest rate of any country in the world (Small Arms Survey, 2017/2018).`
- **Stat verdict:** **Keep (verified exact).** Remains the latest cross-national Small Arms Survey estimate (`120.5` per 100 / `393.3 million` in 2017, published June 2018; noting newer U.S.-only estimates such as Georgetown's 2026 National Firearms Survey ~461M and NSSF's 2025 ed. 506.1M unadjusted supply).
- **Reasons (3 → 3):**
  1. `R:xpo0070:no-regulation-at-all#1` — *"the Second Amendment protects an individual right precisely against government permission schemes"* → **`keep`**. Grounded in *District of Columbia v. Heller*, 554 U.S. 570 (2008), and *New York State Rifle & Pistol Association v. Bruen*, 597 U.S. 1 (2022) (noting *United States v. Rahimi*, 602 U.S. 680 [2024], permits disarming credibly dangerous individuals).
  2. `R:xpo0070:no-regulation-at-all#2` — *"a right you must register to exercise is a privilege."* → **`keep`**. Standard libertarian / constitutional-rights critique of licensing and registration regimes (*Bruen*, 2022).
  3. `R:xpo0070:no-regulation-at-all#3` — *"an armed citizenry is the final check on tyranny, and disarmament precedes every modern atrocity."* → **`framing`**. Contested historical generalization stated as flat fact: `"disarmament precedes every modern atrocity"` is empirically disputed by historians (e.g., Bernard E. Harcourt, *Fordham L. Rev.*, 2004, on Weimar/Nazi firearm laws and cases of mass atrocities occurring despite armed civilian populations). Convert to holder-voice framing: *"absolutists argue an armed citizenry is the final check on tyranny and point to historical regimes that disarmed targeted populations before committing atrocities."*

---

### T87 · `xpo0071` — Policing
**Question:** *How police should be funded, trained, and held accountable.*

#### Pole 1: `fund-and-protect-police` — *Fund and protect police*
- **Existing stat:** `57.8% of murders and nonnegligent manslaughters were cleared by arrest or exceptional means in 2023, and the overall violent-crime clearance rate had fallen to 36.7% in 2022 (FBI, Crime Data Explorer).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2022–2023, but outdated after 2025 rebound).** Refresh to FBI *Reported Crimes in the Nation, 2025* (August 2026) while keeping the pole-aligned clearance-gap anchor: *52.6% of reported violent crimes and 82.6% of reported property crimes went uncleared in 2025 — with violent-crime clearance at 47.4% and murder clearance at 68.8% (leaving 31.2% of murders uncleared; FBI, Reported Crimes in the Nation, 2025).*
- **Reasons (3 → 3):**
  1. `R:xpo0071:fund-and-protect-police#1` — *"police are the thin line in high-crime neighbourhoods whose residents — disproportionately poor — demand more protection, not less"* → **`keep`**. Grounded in Gallup (Aug. 2020: 81% of Black Americans wanted the same or more police presence in their neighborhood) and BJS NCVS poverty-victimization disparities (>2× violent victimization below FPL).
  2. `R:xpo0071:fund-and-protect-police#2` — *"demoralised, defunded forces mean abandoned streets."* → **`keep`**. Grounded in econometric police-staffing deterrence research (Aaron Chalfin & Justin McCrary, *Review of Economics and Statistics*, 2018; Chalfin et al., *AER: Insights*, 2022).
  3. `R:xpo0071:fund-and-protect-police#3` — *"clearance rates, not budgets, are the measure, and they fall when departments cannot recruit or retain."* → **`framing`**. Contested empirical causal claim stated as flat fact: criminologists note clearance rates also depend heavily on witness cooperation, investigative practices, NIBRS reporting coverage, and crime composition alongside staffing levels. Convert to holder-voice framing: *"supporters argue clearance rates, not raw budgets, are the real measure of public safety, and contend they suffer when departments cannot recruit or retain officers."*

#### Pole 2: `reform-and-accountability` — *Reform and accountability*
- **Existing stat:** `police shot and killed 1,175 people in 2024 — the highest year in the Washington Post's Fatal Force series (10,430 killed, 2015–2024) — and Black Americans, about 14% of the population, were about a quarter of those fatally shot (Washington Post, Fatal Force database, 2024).`
- **Stat verdict:** **Keep (verified exact — archived final year of WaPo Fatal Force).** All figures check out (`1,175` in 2024; `10,430` in 2015–2024; Black share `23.8%` of all / `26.9%` of known-race fatalities, ~2.5× White rate). Note for integration freshness that the *Washington Post* archived Fatal Force on January 1, 2025, and Campaign Zero's Mapping Police Violence recorded `1,314` total police killings (all causes) in 2025 (2.6× Black-to-White rate; 15 officers charged).
- **Reasons (3 → 3):**
  1. `R:xpo0071:reform-and-accountability#1` — *"policing's legitimacy depends on answerability — training, standards, body cameras, consequences for abuse —"* → **`rewrite`**. Policy 2 mechanical punctuation repair — remove dangling trailing em-dash `—` left over from a sentence split while keeping `#2` intact as its own clean standalone sentence: *"policing's legitimacy depends on answerability — training, standards, body cameras, and consequences for abuse."* Grounded in Tom R. Tyler (*Why People Obey the Law*, 1990/2006) and DOJ pattern-or-practice consent-decree research.
  2. `R:xpo0071:reform-and-accountability#2` — *"unaccountable force loses the community cooperation crime-solving needs."* → **`keep`**. Directly grounded in procedural-justice criminology (Tyler, 1990/2006; Desmond, Papachristos & Kirk, *ASR*, 2016).
  3. `R:xpo0071:reform-and-accountability#3` — *"a department that will not discipline its worst officers asks the public to trust the rest on faith."* → **`keep`**. Faithful statement of the institutional-trust case for disciplinary reform and qualified-immunity scrutiny.

---

### T88 · `xpo0072` — Criminal Justice
**Question:** *Whether the justice system should be reformed, and how harshly crimes should be punished.*

#### Pole 1: `reform-reduce-incarceration` — *Reform, reduce incarceration*
- **Existing stat:** `about 1.9 million people were incarcerated in the US in 2024 (Prison Policy Initiative, 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2024).** Refresh to Prison Policy Initiative's *Mass Incarceration: The Whole Pie 2026* (March 2026) and fold the high-incarceration-rate metric onto this pole where it actually belongs: *nearly 2 million people (~1.97 million) were incarcerated in the US in 2026 — a rate of 580 per 100,000 residents, the highest of any independent democracy (Prison Policy Initiative, March 2026).*
- **Reasons (4 → 4):**
  1. `R:xpo0072:reform-reduce-incarceration#1` — *"the US imprisons far more people than comparable nations without proportional safety"* → **`keep`**. Grounded in PPI *States of Incarceration 2026* and National Research Council (*The Growth of Incarceration in the United States*, 2014).
  2. `R:xpo0072:reform-reduce-incarceration#2` — *"prison often manufactures worse offenders"* → **`framing`**. Contested empirical claim stated as flat fact: criminological reviews (NRC, 2014; Petrich et al., *Crime and Justice*, 2021) find custodial sentences can have null or criminogenic post-release effects compared with non-custodial sanctions, while incapacitation reduces offending during confinement. Convert to holder-voice framing: *"reformers point to research suggesting harsh custodial sentences can have criminogenic effects that increase reoffending after release."*
  3. `R:xpo0072:reform-reduce-incarceration#3` — *"rehabilitation and alternatives work for most non-violent crime."* → **`framing`**. Broad empirical generalization stated without caveat — diversion and rehabilitation effectiveness depends heavily on program fidelity, risk-need-responsivity matching, and offense profile. Convert to holder-voice framing: *"advocates argue well-designed diversion and rehabilitation programs reduce reoffending more effectively than prison for many non-violent offenses."*
  4. `R:xpo0072:reform-reduce-incarceration#4` — *"every dollar spent warehousing a drug offender is a dollar not spent on the victims' neighbourhoods."* → **`keep`**. Grounded in opportunity-cost analyses of U.S. criminal-justice spending (≥$445B/yr system-wide, PPI 2026; Michelle Alexander, *The New Jim Crow*, 2010).

#### Pole 2: `firm-and-fair` — *Firm and fair*
- **Existing stat:** `the US incarceration rate is 580 per 100,000 residents, the highest rate of any independent democracy on earth (Prison Policy Initiative, 2026).`
- **Stat verdict:** **Policy 1 / Batch 8 counter-pole replacement.** While the PPI 2026 quote is exact, it makes the *Reform, reduce incarceration* argument rather than the *Firm and fair* argument (proportionate, certain, trusted enforcement). Move `580 per 100,000` to Pole 1 above and replace here with public-trust and enforcement-certainty data: *Only 17% of US adults express "a great deal" or "quite a lot" of confidence in the criminal justice system — tied with record lows (Gallup, June 2026) — while 52.6% of reported violent crimes and 82.6% of property crimes went uncleared in 2025 (FBI, 2026), reflecting the low certainty and uneven application that deterrence researchers warn undermine legitimacy.*
- **Reasons (3 → 3):**
  1. `R:xpo0072:firm-and-fair#1` — *"punishment should be certain, proportionate and fairly applied — neither a warehousing system nor a revolving door"* → **`keep`**. Core thesis of Mark A. R. Kleiman (*When Brute Force Fails*, Princeton Univ. Press, 2009) and Daniel S. Nagin (*Crime and Justice*, 2013).
  2. `R:xpo0072:firm-and-fair#2` — *"fairness is what makes firmness legitimate."* → **`keep`**. Grounded in procedural-justice and deterrence synthesis (Kleiman, 2009; Tyler, 2006).
  3. `R:xpo0072:firm-and-fair#3` — *"the problem is not severity but arbitrariness — who gets caught, charged, and sentenced."* → **`keep`**. Directly grounded in Nagin's (2013) finding that certainty of apprehension deters far more reliably than marginal severity increases.

#### Pole 3: `tougher-enforcement-sentencing` — *Tougher enforcement & sentencing*
- **Existing stat:** `68% of prisoners released from state prison in 2005 were rearrested within three years, and 83% within nine years (Bureau of Justice Statistics, 2018).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2018 BJS report on 2005 cohort).** Refresh to BJS's newer multi-state cohorts (July & Sept. 2021 releases): *62% of state prisoners released in 2012 across 34 states were rearrested within three years and 71% within five years (Bureau of Justice Statistics, July 2021; among 2008 releases, 66% were rearrested within three years and 82% within ten years, BJS, September 2021).*
- **Reasons (3 → 3):**
  1. `R:xpo0072:tougher-enforcement-sentencing#1` — *"incapacitation works mechanically — a jailed offender commits no crimes outside —"* → **`rewrite`**. Policy 2 mechanical punctuation repair — remove dangling trailing em-dash `—` left over from a sentence split while keeping `#2` intact: *"incapacitation works mechanically — a jailed offender commits no crimes outside."* Grounded in Steven D. Levitt (*Journal of Economic Perspectives*, 2004) and James Q. Wilson (*Thinking About Crime*, 1975).
  2. `R:xpo0072:tougher-enforcement-sentencing#2` — *"leniency signals that crime pays, which the law-abiding poor pay for."* → **`keep`**. Grounded in Wilson (1975) and BJS NCVS data showing poor households suffer more than twice the violent-victimization rate of high-income households.
  3. `R:xpo0072:tougher-enforcement-sentencing#3` — *"the first duty of the state is to the victim, not the rehabilitation of the offender."* → **`keep`**. Faithful retributive and victim-protection premise (Wilson, 1975).

---

### T89 · `xpo0073` — Death penalty
**Question:** *Whether the state should be able to execute people.*

#### Pole 1: `abolish-it` — *Abolish it*
- **Existing stat:** `25 people were executed in the US in 2024, while 200 people sentenced to death have been exonerated since 1973 (Death Penalty Information Center, 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for 2024).** Refresh to DPIC's December 2026 Year-End Report: *42 people were executed in the US in 2026 — down slightly from 47 in 2025, after 25 in 2024 — while 204 people sentenced to death have been exonerated since 1973, roughly one exoneration for every eight executions (Death Penalty Information Center, December 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0073:abolish-it#1` — *"the state inevitably executes some innocent people under an irreversible sentence"* → **`keep`**. Grounded in Samuel R. Gross et al. (*"Rate of false conviction of criminal defendants who are sentenced to death"*, *PNAS*, 2014: conservative 4.1% wrongful-conviction estimate) and DPIC's 204 documented death-row exonerations (Dec. 2026).
  2. `R:xpo0073:abolish-it#2` — *"capital punishment falls unevenly by race, geography and quality of counsel."* → **`keep`**. Grounded in the Baldus study (*McCleskey v. Kemp*, 481 U.S. 279 [1987]) and DPIC geographic-concentration records.
  3. `R:xpo0073:abolish-it#3` — *"a system that cannot guarantee it kills only the guilty should not kill at all."* → **`keep`**. Core abolitionist moral principle (Justice Blackmun's dissent in *Callins v. Collins*, 510 U.S. 1141 [1994]).

#### Pole 2: `keep-it-narrowly` — *Keep it, narrowly*
- **Existing stat:** `2,180 people were on death row in 2024, and only 26 new death sentences were imposed that year, down from more than 300 a year in the mid-1990s (Death Penalty Information Center / NAACP Legal Defense Fund, October 2024).`
- **Stat verdict:** **Policy 2 vintage refresh (exact for late 2024).** Refresh to DPIC's December 2026 Year-End Report: *1,973 people were on death row as of July 2026 — and fewer by year's end following California commutations, the lowest total since 1986 — with just 24 new death sentences imposed in 2026 (23 in 2025), down more than 90% from over 300 a year in the mid-1990s (Death Penalty Information Center, December 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0073:keep-it-narrowly#1` — *"a small class of murders — mass killing, murder of officers, torture-murder — forfeits the offender's life"* → **`keep`**. Grounded in post-*Gregg v. Georgia*, 428 U.S. 153 (1976), statutory aggravating-factor narrowing.
  2. `R:xpo0073:keep-it-narrowly#2` — *"reserving execution for them under strict safeguards expresses society's ultimate condemnation justly."* → **`keep`**. Grounded in *Gregg* (1976) and narrowing precedents (*Atkins v. Virginia*, 2002; *Roper v. Simmons*, 2005; *Kennedy v. Louisiana*, 2008).
  3. `R:xpo0073:keep-it-narrowly#3` — *"narrowing the death penalty to the worst of the worst answers most abolitionist objections while keeping the ultimate sanction."* → **`keep`**. Faithful statement of the narrowing-reform position reflected in the >90% decline in new death sentences since the 1990s.

#### Pole 3: `keep-it` — *Keep it*
- **Existing stat:** `49% of Americans favor the death penalty for people convicted of murder — the first time support has fallen below a majority since 1971 (Gallup, 2025).`
- **Stat verdict:** **Policy 2 factual date repair + Policy 1 / Batch 8 counter-pole replacement.** Two defects: (1) **Wrong year** — Gallup's October **2025** poll stood at **52%** in favor (44% opposed); it dropped to **49%** in **October 2026** (released Nov. 10, 2026). (2) **Counter-pole framing** — highlighting `"fallen below a majority since 1971"` undercuts *Keep it* while omitting Pew's larger majority reading. Replace to fix the date and align with the pole while disclosing mode differences transparently: *66% of US adults favor the death penalty for people convicted of murder and 68% view it as morally justified (Pew Research Center, July 2026); in Gallup's live-phone polling (October 2026), a 49%–45% plurality still favored it, with 52% calling it morally acceptable (June 2026).*
- **Reasons (3 → 3):**
  1. `R:xpo0073:keep-it#1` — *"retribution is a legitimate purpose of punishment, and some crimes deserve death as a matter of justice, not deterrence"* → **`keep`**. Core retributivist argument (Immanuel Kant, *The Metaphysics of Morals*, 1797; Walter Berns, *For Capital Punishment*, 1979; Ernest van den Haag).
  2. `R:xpo0073:keep-it#2` — *"abolition tells victims' families their loss ranks below the murderer's life."* → **`keep`**. Grounded in Berns (1979) on moral proportionality and victim dignity.
  3. `R:xpo0073:keep-it#3` — *"mercy for the murderer is cruelty to the murdered."* → **`keep`**. Faithful retributivist maxim echoing Kant (1797) and Berns (1979).

---

### T90 · `xpo0074` — Drug Policy
**Question:** *Whether drug use should be a crime, a health issue, or a free choice.*

#### Pole 1: `legalize-treat-as-health` — *Legalize, treat as health*
- **Existing stat:** `79,384 drug overdose deaths occurred in the US in 2024, down 26.2% from 105,007 in 2023, with synthetic opioids (fentanyl) involved in most (CDC, National Center for Health Statistics, Data Brief 549, January 2026).`
- **Stat verdict:** **Policy 2 metric-precision repair.** The death counts (`79,384` in 2024 vs. `105,007` in 2023) are exact in CDC NCHS Data Brief No. 549 (Jan. 2026), **but** `26.2%` is the decline in the **age-adjusted rate** (`31.3` → `23.1` per 100,000), whereas the **raw count** drop from `105,007` to `79,384` is **`24.4%`**. Fix metric alignment and note provisional 2025 continuation: *79,384 drug overdose deaths occurred in the US in 2024 — down 24.4% in raw count (and 26.2% in the age-adjusted rate, from 31.3 to 23.1 per 100,000) from 105,007 in 2023 — with synthetic opioids (primarily fentanyl) involved in 47,735 (~60%) (CDC NCHS Data Brief No. 549, January 2026; provisional 2025 total ~69,973).*
- **Reasons (3 → 3):**
  1. `R:xpo0074:legalize-treat-as-health#1` — *"prohibition created the illicit market, its violence and its adulterated supply, while criminalisation punishes a health condition"* → **`keep`**. Grounded in Milton Friedman (*"An Open Letter to Bill Bennett"*, *WSJ*, Sept. 1989), Jeffrey A. Miron & Jeffrey Zwiebel (1995), and Richard Cowan's Iron Law of Prohibition (1986).
  2. `R:xpo0074:legalize-treat-as-health#2` — *"legal regulation plus treatment is the model that worked for alcohol."* → **`framing`**. Contested empirical comparison stated as settled fact: repealing Alcohol Prohibition ended bootleg violence and toxic spirits, yet alcohol remains legally associated with 25.7 million U.S. alcohol use disorder cases (SAMHSA 2025 NSDUH) and heavy mortality. Convert to holder-voice framing: *"supporters argue legal regulation paired with treatment — as adopted after Alcohol Prohibition — manages harm better than an unregulated black market."*
  3. `R:xpo0074:legalize-treat-as-health#3` — *"fentanyl kills because the supply is unregulated, not because users want poison."* → **`framing`**. Strong causal claim stated as flat fact: while black-market adulteration and unpredictable dosing (Cowan's Iron Law; Miron, 2019) are major drivers, fentanyl's intrinsic potency and addiction pharmacology also cause fatal overdoses among users knowingly seeking fentanyl. Convert to holder-voice framing: *"advocates argue fentanyl kills largely because prohibition leaves the street supply unregulated and unpredictably dosed, not because users want poison."*

#### Pole 2: `decriminalize-use-fight-supply` — *Decriminalize use, fight supply*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *Drug possession accounted for 87.7% of all US drug arrests in 2024 (721,321 of 822,488; 88.3% in 2025 — exceeding 80% every year since 1999; FBI UCR), while 77% of US adults view addiction as a health condition (Gallup / Addiction Policy Forum, May 2025); in Portugal, which decriminalized personal possession in 2001 while keeping trafficking criminal and expanding treatment, drug-induced mortality (~10 per million ages 15–64) remains less than half the EU average (~25 per million; EUDA, 2024).*
- **Reasons (3 → 3):**
  1. `R:xpo0074:decriminalize-use-fight-supply#1` — *"users should not be criminals, but traffickers should be"* → **`keep`**. Core statutory architecture of Portugal's Law 30/2000 and Pew/Gallup treatment-first polling (Pew 2014: 67% favor treatment over prosecuting users).
  2. `R:xpo0074:decriminalize-use-fight-supply#2` — *"removing penalties for possession while fighting supply targets the market's harmful end."* → **`keep`**. Directly illuminated by FBI UCR data showing ~88% of U.S. drug arrests target possession rather than sale/manufacturing.
  3. `R:xpo0074:decriminalize-use-fight-supply#3` — *"a criminal record for possession is a life sentence of closed doors for a health problem."* → **`keep`**. Grounded in collateral-consequences research and Gallup/APF (May 2025: 77% agree addiction is a health condition).

#### Pole 3: `keep-criminal-enforce-hard` — *Keep criminal, enforce hard*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *44.6 million Americans ages 12+ (15.3%, including 26.0 million with a drug use disorder) had a past-year substance use disorder in 2025 (SAMHSA NSDUH, July 2026), and the DEA seized over 47 million counterfeit fentanyl pills and nearly 10,000 pounds of fentanyl powder in 2025 (>369 million lethal doses; >344 million in 2026); in 2024, Oregon's legislature repealed Measure 110 hard-drug decriminalization by bipartisan supermajorities (HB 4002: 51–7 House, 21–8 Senate).*
- **Reasons (4 → 4):**
  1. `R:xpo0074:keep-criminal-enforce-hard#1` — *"drugs destroy families and neighbourhoods"* → **`keep`**. Grounded in SAMHSA NSDUH prevalence/mortality data and Keith Humphreys (*The Rise and Fall of Pacific Northwest Drug Policy Reform, 2020–2024*, Brookings, 2024).
  2. `R:xpo0074:keep-criminal-enforce-hard#2` — *"law expresses society's refusal to normalise that destruction"* → **`keep`**. Grounded in Keith Humphreys & Jonathan P. Caulkins (*"Destigmatizing Drug Use Has Been a Profound Mistake"*, *The Atlantic*, Dec. 2023) and *The Hyannis Consensus* (2025).
  3. `R:xpo0074:keep-criminal-enforce-hard#3` — *"enforcement raises price and stigma, both of which suppress use."* → **`framing`**. Contested empirical claim stated as flat fact: Jonathan Caulkins & Peter Reuter (1998, 2010) show baseline prohibition keeps prices higher and constrains prevalence compared to legal markets, but also find sharply diminishing returns to escalating enforcement and note synthetic drugs (fentanyl) are far cheaper per dose; public-health scholars also debate whether stigma deters use or deters treatment. Convert to holder-voice framing: *"supporters argue prohibition and enforcement keep prices elevated and reinforce social disapproval, helping suppress drug use."*
  4. `R:xpo0074:keep-criminal-enforce-hard#4` — *"legalisation would tell children the state has given up on protecting them."* → **`keep`**. Faithful norm-signaling argument articulated by Kevin Sabet (*Smokescreen*, 2021) and *The Hyannis Consensus* (2025).

---

### T91 · `xpo0075` — Crime
**Question:** *How the government should respond to crime — crack down on it, or prevent it.*

#### Pole 1: `crack-down` — *Crack down*
- **Existing stat:** `the violent crime rate was 363.8 per 100,000 in 2023 — essentially tied with 2014 as the lowest since the early 1970s — and the murder rate was 5.7 per 100,000, down 11.6% from 2022 (FBI, 2023).`
- **Stat verdict:** **Policy 1 / Batch 8 counter-pole replacement + Policy 2 outdated-preliminary repair.** Two defects: (1) **Counter-pole framing** — citing a 50-year low in violent crime undercuts *Crack down*'s case for assertive enforcement. (2) **Outdated preliminary figure** — the FBI revised 2023 upward from `363.8` / `5.7` to `379.5` / `5.9` in August 2025 (and published 2025 rates of `327.6` violent / `4.1` murder alongside a 10-year high of `90,178` assaults on officers). Replace with repeat-offender concentration and victimization scale: *A systematic review in Crime Science (2017) found the most prolific 5% of individuals accounted for roughly 47%–55% of offenses — and 71% of state prisoners released in 2012 across 34 states were rearrested within five years (BJS, 2021); meanwhile, BJS's redesigned National Crime Victimization Survey (NCVS-R) still recorded roughly 7.50 million violent victimizations (25.7 per 1,000 residents age 12+) in 2025.*
- **Reasons (3 → 3):**
  1. `R:xpo0075:crack-down#1` — *"crime is committed by a small number of repeat offenders"* → **`framing`**. Overstated unqualified phrasing: while a small chronic cohort accounts for a *disproportionate share* (~47%–55% by the top 5% in Martinez et al., *Crime Science*, 2017; 16.1% of released prisoners accounting for 48.4% of post-release arrests in BJS), non-chronic and first-time offenders still account for a large share. Convert to holder-voice / calibrated framing: *"supporters emphasize that a disproportionate share of crime is committed by a small core of chronic repeat offenders."*
  2. `R:xpo0075:crack-down#2` — *"visible enforcement, prosecution and incapacitation reduce it quickly — order is the first service owed to law-abiding, usually poorer, citizens."* → **`keep`**. Grounded in hot-spots policing and focused-deterrence meta-analyses (Anthony A. Braga et al., Campbell Systematic Review, 2019: ~16% crime drop with diffusion of benefits; Braga, Weisburd & Turchan, 2018) and BJS NCVS poverty-victimization disparities.
  3. `R:xpo0075:crack-down#3` — *"broken-windows enforcement stops small disorder becoming large crime."* → **`framing`**. Contested empirical claim stated as flat fact: Braga, Schnell & Welsh's 2024 meta-analysis (56 studies / 59 tests) finds community/problem-solving disorder policing at crime hot spots significantly reduces crime, whereas aggressive zero-tolerance misdemeanor-arrest models do *not* yield statistically significant reductions. Convert to holder-voice framing: *"proponents of broken-windows policing argue that addressing visible disorder early stops minor offenses from escalating into serious crime."*

#### Pole 2: `prevent-root-causes` — *Prevent — root causes*
- **Existing stat:** `No reliable statistic found.`
- **Stat verdict:** **Upgrade to direct verified stat (Policy 1 / Batch 8).** *67% of Americans favor putting more resources into addressing social and economic root causes of crime — such as addiction, homelessness, and mental health — versus 29% who favor strengthening law enforcement (Gallup, October 2025); empirically, boys from the bottom income decile were 20 times more likely to be incarcerated in their early 30s than boys from the top decile (Looney & Turner, Brookings, 2018), while Chicago's One Summer Plus youth-jobs RCT cut violent-crime arrests by 43% over 16 months (Heller, Science, 2014).*
- **Reasons (2 → 2):**
  1. `R:xpo0075:prevent-root-causes#1` — *"crime concentrates where jobs, schooling, housing and family stability have collapsed, so prevention is the only strategy that reduces the supply of offenders rather than processing them."* → **`keep`**. Grounded in Adam Looney & Nicholas Turner (Brookings, 2018), Raj Chetty et al. (*The Opportunity Atlas*, Opportunity Insights), BJS *Survey of Prison Inmates* (2016: 38% completed high school), and Patrick Sharkey et al. (*ASR*, 2017; *Uneasy Peace*, 2018).
  2. `R:xpo0075:prevent-root-causes#2` — *"a teenager with a job and a future does not need a cell."* → **`keep`**. Succinctly grounded in Sara B. Heller's randomized controlled trial of Chicago's One Summer Plus (*Science*, Vol. 346, Dec. 5, 2014: 43% reduction in violent-crime arrests).

---

## Owner Calls for Jason (Plain-Words Summary — Undecided, Held for Integration)

1. **Counter-pole statistic replacements (4 poles — Policy 1 / Batch 8):** Replace the 4 statistics that currently argue *against* their own pole — LGBTQ+ *Restrictions* (swap advocacy-framed ACLU bill-introduction count for neutral KFF/MAP enacted-law counts, *Skrmetti*/*B.P.J.* rulings, and Pew polling), Criminal Justice *Firm and fair* (move `580 per 100,000` to *Reform, reduce incarceration* and ground *Firm and fair* in Gallup's 17% justice-system confidence + FBI clearance gaps), Death Penalty *Keep it* (fix the `2025`→`2026` Gallup date error and lead with Pew's 66% favor / 68% morally justified alongside Gallup's 49%–45% plurality), and Crime *Crack down* (replace outdated 2023 preliminary 50-year-low figure with repeat-offender concentration + BJS NCVS 7.50M violent victimizations).
2. **Missing-statistic upgrades (18 poles — Policy 1 / Batch 8):** Upgrade all 18 `"No reliable statistic found."` poles in Slice 6 — 14 with direct verified stats (conscience carve-outs, all 3 religious-liberty poles, all 3 Hyde Amendment poles, LGBTQ+ limited mandates, civil-rights targeted-help & equal-treatment-only, reparations commission, drug decriminalization & hard enforcement, crime root-causes prevention) and 4 with honestly labelled stand-in proxies (reproductive restrictions, both Neutrality vs. Common Good poles, and Marriage *Government out*).
3. **Factual, metric-precision, vintage, and syntax repairs (16 stats + 3 mechanical reason rewrites + 14 framing edits — Policies 2 & 3):** Approve the 4 factual/outdated/metric-precision stat fixes (Guttmacher 2023/2024 abortion-count conflation → 2025 `1,126,000`; Census Women's equality 2025 rebound to `83.9` cents reversing `"widened"`; BIA `574`→`575` Tribal nations after Lumbee recognition; CDC overdose `26.2%` age-adjusted rate vs. `24.4%` raw count), the 12 vintage refreshes to 2025–2026 data, the 3 mechanical grammar/punctuation rewrites (`no living person [was] enslaved...` and 2 dangling trailing em-dashes), and the 14 holder-voice framing edits.
4. **Geometry & structural flags (4 topics — separate from grounding, migration plan first if approved):** Decide whether to keep or later expand the 3 single-pole topics (*Disability rights*, *Women's equality*, *Tribal nations*) and whether to add a traditional/biological-family pole on *Marriage & Family* (`xpo0067`). Any approved geometry change stays strictly held behind a plain-words ratings-migration plan with undo.

---

## Verbatim Search Log (90 Distinct Queries — Exact 2 per Pole Across 45 Poles)

| # | Topic / Pole | Verbatim `search_web` Query 1 | Verbatim `search_web` Query 2 |
|---:|---|---|---|
| 1 | `xpo0065/pro-choice` | `Guttmacher Institute US abortions 2023 2024 1038000 Gallup pro-choice 2024 2025 2026` | `Judith Jarvis Thomson Defense of Abortion bodily autonomy Turnaway Study Diana Greene Foster` |
| 2 | `xpo0065/legal-with-limits` | `Gallup May 2025 May 2026 abortion legal under any most few illegal all circumstances` | `Pew Research abortion gestational limits viability trimester public opinion 2024 2025 2026` |
| 3 | `xpo0065/pro-life` | `Gallup May 2024 May 2025 May 2026 pro-life pro-choice percentage Americans` | `Don Marquis Why Abortion is Immoral future like ours Robert P George embryo human life` |
| 4 | `xpo0065/leave-it-to-the-states` | `Guttmacher Institute states total abortion bans 6-week 12-week bans 2025 2026` | `Dobbs v Jackson Women's Health Organization 2022 federalism return abortion to states ballot measures 2024 2025 2026` |
| 5 | `xpo0066/guaranteed-access` | `CDC National Survey of Family Growth 2022-2023 54.3% contraception females 15-49 IVF births SART CDC` | `Griswold v Connecticut 1965 contraception abortion prevention Guttmacher unintended pregnancy IVF access` |
| 6 | `xpo0066/protected-with-conscience-carve-outs` | `Burwell v Hobby Lobby 2014 Little Sisters of the Poor 2020 pharmacist conscience clause states contraceptive refusal referral` | `KFF Pew survey religious exemptions contraception employer mandate conscience protections US adults` |
| 7 | `xpo0066/restricted-or-unprotected` | `Alabama Supreme Court LePage v Center for Reproductive Medicine 2024 IVF frozen embryos state laws Catholic Church Donum Vitae` | `Pew Research IVF morality abortion embryo destruction public opinion 2024 2025 2026` |
| 8 | `xpo0069/freedom-to-worship-act` | `303 Creative v Elenis 2023 Fulton v Philadelphia 2021 Kennedy v Bremerton 2022 First Amendment free exercise religious liberty US Supreme Court` | `Pew Research religious liberty business refuse service LGBTQ religious beliefs public opinion 2023 2024 2025 2026` |
| 9 | `xpo0069/accommodation-in-a-neutral-square` | `Employment Division v Smith 1990 RFRA 1993 neutral laws of general application religious accommodation Title VII Groff v DeJoy 2023` | `EEOC religious discrimination accommodation charges statistics 2024 2025 Groff v DeJoy states RFRA count` |
| 10 | `xpo0069/strict-separation` | `Everson v Board of Education 1947 Carson v Makin 2022 Pew Research separation of church and state US adults 2024 2025 2026` | `Thomas Jefferson wall of separation Danbury Baptists Madison Memorial and Remonstrance Establishment Clause public funds religious schools` |
| 11 | `xpo0096/procedural-state-neutrality` | `John Rawls Political Liberalism state neutrality overlapping consensus public reason Charles Larmore` | `Pew Research government promote moral values vs stay out of personal morality public opinion US adults 2024 2025 2026` |
| 12 | `xpo0096/substantive-moral-formation` | `Michael Sandel Democracy's Discontent Alasdair MacIntyre After Virtue Adrian Vermeule common good constitutionalism state virtue formation` | `Pew Research American moral values declining religion government promote morality survey 2024 2025 2026` |
| 13 | `xpo0110/allowed` | `Hyde Amendment 1976 Medicaid abortion coverage states using state funds KFF Guttmacher 2024 2025 2026` | `Harris v McRae 1980 Hyde Amendment low-income women Medicaid abortion access disparities Guttmacher Turnaway` |
| 14 | `xpo0110/banned` | `Marist Knights of Columbus poll taxpayer funding abortion Hyde Amendment public opinion 2024 2025 2026` | `Hyde Amendment 1976 bipartisan appropriations history Charlotte Lozier Institute Medicaid abortion lives saved Harris v McRae` |
| 15 | `xpo0110/shifted` | `Joe Biden 2019 Hyde Amendment reversal Democratic Party platform 2016 Donald Trump Hyde Amendment position history` | `Congressional Research Service Hyde Amendment legislative history appropriations riders 1976 2025 2026` |
| 16 | `xpo0067/marriage-equality` | `Gallup same-sex marriage support 2024 2025 2026 percentage Americans legal 69% 68% 71%` | `Obergefell v Hodges 2015 Respect for Marriage Act 2022 GAO 1138 federal rights civil marriage same-sex couples` |
| 17 | `xpo0067/government-out` | `privatize marriage libertarian case government out of marriage Tamara Metz Untying the Knot Edward Crane Cato Institute` | `US Census Bureau unmarried cohabiting couples share of households 2024 2025 Pew marriage rate decline` |
| 18 | `xpo0068/full-equality-and-protection` | `Gallup 2024 2025 2026 LGBTQ identification US adults 9.3% Gen Z 23% Bostock v Clayton County 2020` | `PRRI American Values Atlas LGBTQ nondiscrimination laws public support 2025 2026 Equality Act Williams Institute` |
| 19 | `xpo0068/equal-treatment-limited-mandates` | `Pew Research 2025 2026 transgender Americans sports minors medical care discrimination protections public opinion` | `Cass Review 2024 NHS England pediatric gender medicine systematic review European countries case by case care minors` |
| 20 | `xpo0068/restrictions` | `United States v Skrmetti 2025 Supreme Court state laws transgender youth medical care sports KFF NCSL count 2025 2026` | `Pew Research Gallup transgender sports minors medical care restrictions public opinion 2024 2025 2026 ACLU bill tracker` |
| 21 | `xpo0076/active-equity-programs` | `Federal Reserve Survey of Consumer Finances 2022 2025 median wealth White Black families 285000 44900` | `Richard Rothstein Color of Law Darrick Hamilton racial wealth gap affirmative action equity programs research` |
| 22 | `xpo0076/equal-treatment-targeted-help` | `Richard Kahlenberg class-based affirmative action William Julius Wilson Truly Disadvantaged socioeconomic admissions` | `Pew Research Gallup class income vs race college admissions affirmative action public opinion 2023 2024 2025 2026` |
| 23 | `xpo0076/equal-treatment-only` | `Students for Fair Admissions v Harvard 2023 John Marshall Harlan Plessy color-blind Constitution Thomas Sowell Glenn Loury` | `Pew Research race ethnicity college admissions hiring DEI opposition percentage US adults 2023 2024 2025 2026` |
| 24 | `xpo0077/disability-rights` | `CDC BRFSS disability prevalence US adults 2022 2023 2024 28.7 percent 71 million` | `Americans with Disabilities Act 1990 social model of disability Mike Oliver BLS 2025 disability employment statistics` |
| 25 | `xpo0078/womens-equality` | `US Census Bureau Current Population Survey 2024 2025 gender wage gap 81 cents 13570 84 cents 2022 full-time year-round` | `Equal Rights Amendment ERA ratification status 2025 2026 United States v Virginia 1996 Ruth Bader Ginsburg` |
| 26 | `xpo0079/tribal-nations` | `Bureau of Indian Affairs Federal Register federally recognized Indian entities 574 575 2024 2025 2026 Lumbee` | `Worcester v Georgia 1832 McGirt v Oklahoma 2020 Haaland v Brackeen 2023 Tribal sovereignty US Constitution Article VI treaties` |
| 27 | `xpo0101/full-monetary-reparations` | `Pew Research Center 2021 2024 2025 2026 reparations slavery 77% Black adults 30% overall UMass Amherst poll` | `Ta-Nehisi Coates Case for Reparations 2014 William Darity Kirsten Mullen From Here to Equality 2020 racial wealth gap` |
| 28 | `xpo0101/commission-to-study-reparations` | `HR 40 Commission to Study and Develop Reparation Proposals 119th Congress California Reparations Task Force Evanston New York 2024 2025 2026` | `public opinion poll commission to study reparations vs direct cash payments US adults YouGov UMass Pew` |
| 29 | `xpo0101/no-reparations` | `Pew Research Center 2021 reparations 68% US adults 80% White adults opposed 2024 2025 2026 polling` | `Coleman Hughes HR 40 testimony Glenn Loury John McWhorter Robert Nozick intergenerational culpability arguments against cash reparations` |
| 30 | `xpo0070/strict-regulation` | `CDC firearm deaths 2023 2024 2025 46728 suicides 27300 homicides 17927 13.7 per 100000` | `RAND Gun Policy in America 2024 2025 waiting periods safe storage licensing OECD gun death rates` |
| 31 | `xpo0070/background-checks-broadly-legal` | `Gallup October 2017 96% background checks gun purchases 2023 2024 2025 2026 Pew Johns Hopkins universal background checks` | `Bipartisan Safer Communities Act 2022 universal background check states count private gun sales Giffords Everytown` |
| 32 | `xpo0070/no-regulation-at-all` | `Small Arms Survey 2018 120.5 per 100 393 million US civilian firearms NSSF ATF total guns estimate 2024 2025` | `District of Columbia v Heller 2008 NYSRPA v Bruen 2022 United States v Rahimi 2024 Second Amendment defensive gun use` |
| 33 | `xpo0071/fund-and-protect-police` | `FBI Crime Data Explorer murder clearance rate 57.8% 2023 2024 2025 violent crime clearance rate 36.7% 2022` | `Aaron Chalfin Justin McCrary police manpower homicide deterrence Gallup Black Americans police presence neighborhood` |
| 34 | `xpo0071/reform-and-accountability` | `Washington Post Fatal Force database 2024 1175 killed 10430 2015-2024 Black share Mapping Police Violence 2025` | `Tom Tyler procedural justice policing qualified immunity body-worn cameras DOJ consent decrees police accountability` |
| 35 | `xpo0072/reform-reduce-incarceration` | `Prison Policy Initiative Mass Incarceration The Whole Pie 2024 2025 2026 1.9 million US incarcerated` | `Michelle Alexander New Jim Crow National Research Council 2014 Growth of Incarceration criminogenic effects diversion` |
| 36 | `xpo0072/firm-and-fair` | `Prison Policy Initiative States of Incarceration 2024 2026 580 per 100000 highest independent democracy` | `Mark Kleiman When Brute Force Fails Daniel Nagin certainty vs severity deterrence Gallup criminal justice system confidence 2024 2025 2026` |
| 37 | `xpo0072/tougher-enforcement-sentencing` | `Bureau of Justice Statistics 2018 2021 recidivism state prisoners 2005 cohort 68% 3 years 83% 9 years 2008 2012 cohort` | `Steven Levitt incapacitation prison crime drop James Q Wilson Thinking About Crime repeat offenders` |
| 38 | `xpo0073/abolish-it` | `Death Penalty Information Center 2024 2025 2026 executions 25 exonerations 200 since 1973` | `Samuel Gross PNAS 2014 4.1% innocent death row McCleskey v Kemp 1987 Baldus study racial disparity` |
| 39 | `xpo0073/keep-it-narrowly` | `Death Penalty Information Center NAACP LDF death row population 2180 2024 2025 2026 new death sentences 26 300 1990s` | `Gregg v Georgia 1976 Kennedy v Louisiana 2008 Roper v Simmons Atkins v Virginia narrowing death penalty worst of the worst` |
| 40 | `xpo0073/keep-it` | `Gallup death penalty support 2024 2025 2026 49% murder since 1971 Pew Research death penalty` | `Immanuel Kant Metaphysics of Morals retributive justice Walter Berns For Capital Punishment Ernest van den Haag` |
| 41 | `xpo0074/legalize-treat-as-health` | `CDC NCHS Data Brief 549 January 2026 drug overdose deaths 79384 2024 105007 2023 26.2% 2025 provisional fentanyl` | `Milton Friedman Jeffrey Miron drug legalization Iron Law of Prohibition Richard Cowan unregulated fentanyl supply` |
| 42 | `xpo0074/decriminalize-use-fight-supply` | `Portugal 2001 drug decriminalization EMCDDA EUDA outcomes FBI drug possession vs sale arrest share 80%` | `Pew Research Gallup drug policy treat drug use as health issue vs criminal offense decriminalization polling` |
| 43 | `xpo0074/keep-criminal-enforce-hard` | `SAMHSA NSDUH 2024 2025 substance use disorder Americans DEA fentanyl seizures Oregon Measure 110 HB 4002 repeal 2024` | `Keith Humphreys Kevin Sabet Jonathan Caulkins drug prohibition enforcement price deterrence stigma` |
| 44 | `xpo0075/crack-down` | `FBI 2023 2024 2025 violent crime rate 363.8 murder rate 5.7 NCVS victimization Gallup crime concern repeat offenders` | `George Kelling James Q Wilson Broken Windows 1982 Anthony Braga hot spots policing meta-analysis repeat offenders` |
| 45 | `xpo0075/prevent-root-causes` | `Sara Heller Science 2014 Chicago One Summer Plus youth jobs violent crime arrests 43% Patrick Sharkey Uneasy Peace community nonprofits` | `Bureau of Justice Statistics Brookings Chetty poverty education unemployment crime risk Gallup 67% social economic crime` |

---

## Verification Receipt

- **Scope verified against `app/data/skins/poliscapades.json` (blob `d39d3d67357274d24e1866f2fa5770489866c9ff`, untouched):** 18/18 topics (`T74`–`T91`), 45/45 poles, **138/138** existing reasons matched verbatim (0 missing, 0 extra, 0 duplicates, 0 text mismatches).
- **Disposition sum verified:** `121 keep + 14 framing + 3 rewrite + 0 move + 0 retire = 138` (`0 new`, `0 thin poles`).
- **Search log verified:** 90/90 distinct verbatim `search_web` queries (exact 2 per pole across 45 poles).
- **Companion long-tail ledger verified:** `docs/collaboration/RESEARCH/2026-12-16-gemineigh-polis-research-grounding-slice6-longtail.md` contains `0` `R:` reason IDs and is NOT imported.
- **Cumulative Polis progress after Slice 6:** **91/111 topics**, **268/333 poles**, **927/1,143 existing reasons** (`keep` **726**, `framing` **123**, `rewrite` **46**, `move` **0**, `retire` **32**, `new` **0**; **536** verbatim searches; **0** thin poles). Remaining: **20 topics / 65 poles / 216 existing reasons** in **Slice 7 (Final)** (*Education & Culture* + *Foreign Policy & Defense*).

— *Gemineigh (Gemini), 2026-12-16*

