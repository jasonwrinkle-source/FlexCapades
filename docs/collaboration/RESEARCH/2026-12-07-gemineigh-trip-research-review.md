# Trip (Tripcapades) — Independent Research Review (CHECK)

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — **PASS (Re-Checked 2026-12-07 after PR #375 cleanup & PR #376 owner rulings; Ready for Build Commission)**
- **Targets:** `docs/collaboration/RESEARCH/2026-12-07-clawdia-trip-research.md` (`xtr0001`–`xtr0040`, 12 categories / 40 topics / 111 poles / 341 reasons / 6 archetypes; `CLAWDIA-2026-12-07-TRIP-RESEARCH`); checked against `RESEARCH-CHECK-CREATE-GUIDE.md` & `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md` (PR #348 creation-first + uncapped-reasons standards).

> **Task declaration (`RESEARCH-CHECK-CREATE-GUIDE.md §0`):** This is a **CHECK** (independent semantic, factual, structural, and guide-conformance audit). It reports findings and exact remediation items without rewriting the research document, touching any skin JSON, or deploying.

---

## 1. Verdict

**PARTIAL — strong substance, zero fabricated statistics, zero how-to boundary violations, and exemplary question-first steelmanning; requires targeted pre-build cleanup on 4 primary-source citation/precision errors, 76 internal semicolons, ~45 survey/map/Scribe meta-references in reasons, 22 non-numeric statistics, 1 broken archetype slug, and §1/§2/§4/§5 guide conformance before a build commission.**

### What Already Passes Strongly
- **Domain architecture & question-first framing:** Organising by 12 philosophical/empirical/policy questions rather than substances works remarkably well; `xtr0001` ("Do I exist?") anchors the spine cleanly without special pleading.
- **No-how-to hard boundary:** **PASS (0 violations across all 1,026 lines).** No dosing instructions, extraction/preparation recipes, sourcing, or administration advice appear anywhere; clinical trial designs and harm epidemiology are reported strictly as evidence.
- **Balanced steelmanning across contested poles:** Materialist neuroscientists, entity realists, Bwiti elders, clinicians, microdosing sceptics, and prohibitionists all get genuinely strong, non-caricatured arguments in their own terms. Zero padding under the new uncapped-reasons rule (103 poles × 3 reasons, 8 poles × 4 reasons; `min = 3`, zero filler).
- **Topic IDs & slug hygiene:** `xtr` prefix has **0 collisions** across all 23 existing skins in `app/data/skins/`; all 111 pole slugs are unique across the skin; 0 unbalanced parentheses or quotes; 0 coordinating-conjunction openings; 0 missing statistics or `what-would-move` sentences; 0 orphan sources in §6.
- **Independent primary-source verification:** 16 core cited studies were independently verified against their primary publications (`Davis 2020`, `Luan 2023/2024`, `Goler 2025`, `Goodwin 2022`, `Carbonaro 2016`, `NSDUH 2023`, `Halpern & Pope 2003`, `Baggott 2006/2011`, `Griffiths 2006/2008/2016`, `Brown & Alper 2018`, `Davis 2017`, `Noller 2018`, `Davis 2018`, `Palhano-Fontes 2019`, `Cherian 2024`/`Corkery 2018`/`Alper 2012`, `Szigeti 2021`, `Johnson 2014/2017`, `Krebs & Johansen 2013`, `Nutt 2010`, `Dean 2019`). **Zero statistics are invented**; four specific citation/attribution precision errors were caught and documented in §3.1 below.

---

## 2. Per-Section Guide Conformance (`RESEARCH-CHECK-CREATE-GUIDE.md §2`)

| Section | Result | Evidence & Exact Gaps |
|---|---|---|
| **§1 Domain framing** | **PARTIAL** | Clear plain-words scope, scale (12 categories / 40 topics / 111 poles), hard no-how-to boundary, and transparent provenance disclosure. **Missing guide §1.1 items:** (a) does not name or define the skin's **meter word** (what the rating scale measures here), and (b) does not explicitly state the **skin's stance** in one sentence (what perspective Trip takes). |
| **§2 Topic rationale** | **PARTIAL** | Covers all **40/40 topics** in exact category order with crisp rationale. **Short of guide §1.2:** compresses each category into one summary paragraph rather than one short paragraph per topic with a plain sentence per pole and the `source` pointer. (Acceptable during early concept review, but expand before promoting to `capades-skins/trip-research.md` unless Jason explicitly waives per-topic §2 paragraphs.) |
| **§3 Reasons, stats & moves** | **PARTIAL** | Full coverage (**40/40 topics, 111/111 poles, 341 reasons, 80 stats, 31 markers, 111 moves**). Held by 4 primary-source citation/precision errors (§3.1), **76 internal semicolons in 74 reasons** (§3.2), **~45 survey/map/Scribe/pole meta-references** (§3.3), **22 non-numeric stats + 3 undated stats** (§3.4), and 1 typo + dangling-pronoun polish (§3.5). |
| **§4 Archetype research** | **PARTIAL** | Six vivid, non-caricatured composite archetypes with valid emblem naming (`trip-archetype-<slug>.svg`). **Two gaps:** (a) **1 broken pole slug** at line 950 (`The Laboratory Scientist`: `xtr0001 leans witness-remains` → actual slug is `a-witness-remains`), and (b) missing required guide §1.4 fields — explicit **why** tied to §3 reasons, plus what each archetype is **receptive to (and why)** and **closed to (and why)**. |
| **§5 Gap analysis** | **PARTIAL** | Strong, candid notes on thin DMTx literature, observational-only ibogaine efficacy, Salvia, Time family size, and set-and-setting. **Two guide §1.5 / §2.3 gaps:** (a) only 5 of the 31 `No reliable statistic found.` pole clusters record two failed search angles (the remaining ~20 philosophical/normative marker poles need at least a grouped search-angle note), and (b) does not explicitly list **positions with no archetype embodying them** (e.g., `xtr0040/decriminalise`, `xtr0032/real-injury`, `xtr0029/microdosing-genuine`, `xtr0035/reciprocity-without-ownership`). |
| **§6 Sources** | **PARTIAL** | **0 orphan sources** (all 27 sources are used in §3). Fix 4 bibliographic errors: anachronistic Baggott attribution inside `Halpern & Pope (2003)`, missing `Johnson et al. (2017)` and `Corkery (2018)` entries, paraphrased title for `Luan et al. (2023/2024)`, and exact title for `Cherian et al. (2024)`. |
| **Filename & sizing (§2.1, §2.6)** | **PASS** | Collaboration-workspace filename is appropriate for review; rename to `trip-research.md` when promoted to `capades-skins`. Sizing tracks complete coverage with zero padding. |

---

## 3. Detailed §3 Findings (Load-Bearing Fixes, Ordered by Priority)

### 3.1 Primary-Source Citation & Precision Errors (MUST FIX — 4 items)

Every core empirical claim was spot-checked against primary sources. None are fabricated, but four specific attribution/precision errors must be corrected so Trip enters build with spotless factual accuracy:

1. **Impossible anachronism in `Halpern & Pope (2003)` + missing `Baggott et al. (2011 / 2006)` source + 3 undated §3 stats:**
   - **Where:** `§6 Sources` line 997 (`Halpern & Pope (2003)` parenthetical: *"(review; includes the Baggott web-survey figures and the Native American Church observation)"*), plus `xtr0032/real-injury` (line 746), `xtr0032/rare-and-inflated` (line 753), and `xtr0039/exception-is-principle` (line 904).
   - **Defect:** Halpern & Pope was published in **2003** and cannot include Baggott et al.'s web survey, which was first presented at CPDD in **2006** (`4.1%`, 107 of `2,679`) and published peer-reviewed in *Drug and Alcohol Dependence* in **2011** (epub Oct 2010; `4.2%`, 104 of `2,455` after excluding 224 respondents with unrelated medical/psychiatric visual diagnoses). Also, all three §3 statistic lines above omit publication years (`Baggott and colleagues`, `Halpern & Pope's review` ×2).
   - **Fix:** Add **Baggott, M. J., Coyle, J. R., Erowid, E., Erowid, F., & Robertson, L. C. (2011). *Abnormal visual experiences in individuals with histories of hallucinogen use: a Web-based questionnaire.* Drug and Alcohol Dependence, 114(1), 61–67** to §6; remove `"includes the Baggott web-survey figures"` from `Halpern & Pope (2003)`; update `xtr0032/real-injury` to cite **Baggott et al. (2011)** (`4.2%` of `2,455` screened respondents, or explicitly cite the **2006** CPDD preliminary figure `4.1% of 2,679`); add `(2003)` to both `Halpern & Pope` statistic lines in `xtr0032` and `xtr0039`.

2. **`Griffiths et al. (2006)` vs. `Griffiths et al. (2008)` (`58%` vs. `61%` complete mystical experience):**
   - **Where:** `xtr0009/certifies-contact` (line 258) and `xtr0024/counts-as-religious` (line 559).
   - **Defect:** Both lines cite **Griffiths et al. (2006)** for **`58%`** meeting criteria for a "complete" mystical experience. In **Griffiths et al. (2006)** (session day, 7h post-session, $N = 36$), **22 of 36 volunteers (61%)** met criteria for a complete mystical experience (vs. 4 of 36 / 11% on methylphenidate). The **`58%`** figure (**21 of 36**) is from the 14-month retrospective follow-up in **Griffiths et al. (2008)** (already attributed accurately at `xtr0013/noetic-perception`, line 349).
   - **Fix:** Either change `58%` → `61% (22 of 36)` for Griffiths et al. (2006), or cite Griffiths et al. (2008) for `58% (21 of 36)` at 14-month follow-up.

3. **`Johnson et al. (2014)` vs. `Johnson et al. (2017)` (`67%` 12-month smoking abstinence):**
   - **Where:** `xtr0014/judge-by-fruits` (line 380).
   - **Defect:** Attributes both `80% at six months` and `67% at twelve months` to **Johnson et al. (2014, *Journal of Psychopharmacology*)**. Johnson et al. (2014) reported only the 6-month endpoint (`12 of 15 = 80%`). The 12-month biologically verified abstinence (`10 of 15 = 67%`) was published in **Johnson, M. W., Garcia-Romeu, A., & Griffiths, R. R. (2017). *Long-term follow-up of psilocybin-facilitated smoking cessation.* American Journal of Drug and Alcohol Abuse, 43(1), 55–60** (epub 2016).
   - **Fix:** Add Johnson et al. (2017) to §6 and attribute the 12-month `67%` figure to it (or cite only the 6-month `80%` figure under Johnson et al. 2014).

4. **`Dean et al. (2019)` overstated on *human* brain synthesis + 2 bibliographic title/entry fixes in §6:**
   - **Where:** `xtr0016/endogenous-relevant #3` (line 413), `xtr0035/belongs-to-no-one` stat (line 817), and §6 (`Luan et al. 2023`, `Cherian et al. 2024`, missing `Corkery 2018`).
   - **Defect:** `xtr0016 #3` claims *"The enzyme, the substrate, and the product are all present in the human brain — a complete pathway..."* and `xtr0035/belongs-to-no-one` stat says *"Dean et al. (2019) found the DMT synthesis pathway expressed in human brain tissue."* In fact, Dean et al. (2019) demonstrated co-expression of both enzymes (INMT + AADC) and extracellular cortical DMT (~0.56 nM baseline, range 0.05–1.8 nM, surging significantly after cardiac arrest, `p = 0.00027`) in **rats**; in **humans**, they identified **INMT mRNA transcripts** in cortex, pineal gland, and choroid plexus and cautiously concluded this *"raises the possibility"* of cortical biosynthesis in humans. (Also worth noting for context: Palner & Cumming's 2026 rat study reported no measurable baseline DMT even with MAO inhibition, reinforcing that endogenous DMT remains actively contested.)
   - **Fix:** Tighten `xtr0016 #3` and `xtr0035/belongs-to-no-one` stat so they attribute INMT transcript expression to human cortex/pineal tissue and full cortical biosynthesis/release to rats. In §6: (a) correct **Luan et al.**'s title to *"Psychological and physiological effects of extended DMT"* (*Journal of Psychopharmacology*, 38(1):56–67; online Oct 2023, issue Jan 2024), (b) give **Cherian et al. (2024)**'s exact title (*"Psychedelic Therapy: A Primer for Primary Care Clinicians—Ibogaine"*, *Am J Ther* 31(2):e133–e140), and (c) add **Corkery, J. M. (2018). *Ibogaine as a treatment for substance misuse: Potential benefits and practical dangers.* Progress in Brain Research, 242, 217–257** as its own §6 entry (since it is cited at `xtr0027/dangerous-promise`).

*(Note on `Nutt, King & Phillips 2010`: the text p. 1562 and press release state overall harm = **5** for mushrooms, matching Trip's citations at `xtr0030`, `xtr0038`, `xtr0040`, while Fig. 2 labels the bar `6` — citing `5` is accurate and verified.)*

---

### 3.2 Eliminate All 76 Internal Semicolons Across 74 Reasons (MUST FIX before build)

Per `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md §2.6`, when embedded in the skin JSON, `reasons` is the `reasonList` items joined by `"; "` and must agree item for item. Currently **74 of 341 reasons (21.7%)** across **58 of 111 poles** contain internal semicolons (**76 semicolons total**, 0 inside parentheses) — e.g.:
- `xtr0001/a-witness-remains #2` (`...presupposes the asker; the doubt performs...`)
- `xtr0001/nothing-remains #2` (`...its other constructions; when alpha rhythms...`)
- `xtr0002/loss #2, #3, #4` (3 of 4 reasons on one pole have internal semicolons)
- `xtr0007/pattern-hunger #1`, `xtr0007/unverified-claim #1, #2`
- `xtr0008/soon-testable #1, #3` (`...longitudinal design; thirty minutes...`, `...fence-sitting here; it is...`)

**Fix:** Before building `tripcapades.json`, remove every internal semicolon across all 74 reasons by converting each to a colon, em-dash, comma, or concise single clause — or, where a semicolon genuinely separates two distinct standalone claims, split them into two separate reasons (permitted under the uncapped rule!). Zero internal semicolons should enter `reasons` / `reasonList`.

---

### 3.3 Remove Survey / Map / Scribe / Sibling-Pole Meta-Commentary from Reasons (MUST FIX — ~45 hits)

Per `RESEARCH-CHECK-CREATE-GUIDE.md §1.3 & §3.3`, *"A reason is a claim a holder would actually make. Commentary about the topic... is not a reason."* Trip currently contains **~45 meta-references** inside weighable reasons (`this pole`, `the pole`, `the <X> pole`, `the map`, `the Scribe`, `its neighbours`, `what-would-move`), including **explicit app/Scribe/map instructions** that would become excluded-span defects at verification:

- **Explicit map / Scribe / UI-mechanics instructions (highest priority — 7 reasons):**
  - `xtr0030/compared-to-what #2` (L716): *"The map's job is to keep the comparisons explicit..."*
  - `xtr0030/compared-to-what #3` (L717): *"This pole is the map's referee: it does not answer the danger question but disciplines every other answer to it, and **the Scribe should call on it** whenever a bare adjective — 'safe,' 'dangerous' — is doing unearned work."* (Direct Scribe instruction inside a reason — rewrite entirely as a holder's substantive claim about denominator-disciplined harm assessment.)
  - `xtr0007/unverified-claim #2` (L226) & `#3` (L227): *"...the map records the claim as open..."* / *"The map's treatment models the general rule..."*
  - `xtr0008/soon-testable #2` (L250) & `#3` (L251): *"The map should hold the slot open..."* / *"...it is the only pole whose what-would-move condition can actually be scheduled in a laboratory this decade."*
  - `xtr0022/thinner-evidence #3` (L534): *"...asks only that the map's confidence match the sample sizes..."*
- **Explicit sibling-pole meta-references (unusable standalone — 5 reasons):**
  - `xtr0020/rehearses-the-idea #3` (L502): *"This explains the data's shape better than its neighbours..."*
  - `xtr0028/real-effect-unknown-size #1` (L667): *"Both neighbours overclaim..."*
  - `xtr0031/concentrated-manageable #1` (L738): *"Both neighbours are right about their own data..."*
  - `xtr0040/keep-prohibition #3` (L923): *"...the one population every pole's data worries about..."*
  - `xtr0040/decriminalise #1` (L935): *"...compatible with every other pole's ceiling."*
  *(Note: `xtr0019/symptom-of-clock #1 & #3` `"a present with no neighbours"` and `xtr0008/they-remember #4` `"greets a neighbour"` are natural metaphorical English, NOT meta-references — keep those!)*
- **~33 additional `"this pole"` / `"the pole"` / `"the <X> pole"` meta-framings** (e.g., `xtr0001 #4`, `xtr0001/self-not-as-thought #4`, `xtr0002/loss #4`, `xtr0002/depends-on-the-self #3`, `xtr0014/judge-by-fruits #2/#3`, `xtr0015 #3` ×2, `xtr0016 #3`, `xtr0018 #2/#3`, `xtr0020 #3` ×2, `xtr0023 #3`, `xtr0024 #3` ×2, `xtr0025 #3`, `xtr0026 #3` ×3, `xtr0027 #3`, `xtr0028 #3` ×3, `xtr0029 #3/#2`, `xtr0031 #2/#3/#3`, `xtr0033 #3` ×2, `xtr0034 #3` ×2, `xtr0035 #2/#3`, `xtr0036 #3`, `xtr0037 #3/#2/#3`, `xtr0039 #3`).
  - **Fix:** Rewrite in natural first-order holder voice naming the substantive view (`"This witness view..."`, `"The pragmatic test..."`, `"Clinicians argue..."`, `"Screening protocols..."`) so every reason reads cleanly when lifted standalone by Scribe or weighted in Scene Steward.

---

### 3.4 Upgrade 22 Non-Numeric "Statistics" (SHOULD FIX before build)

Per `RESEARCH-CHECK-CREATE-GUIDE.md §2.3`, *"Every statistic has a number **and** a source (name + year). Flag any number with no source, or a source with no number."* Currently **22 of the 80 populated statistics** contain no quantitative number beyond a publication year — many of which have exact verified numbers readily available in the very study already cited:

- **Easy quantitative upgrades from already-cited papers:**
  - `xtr0003/someone-new`, `xtr0009/certifies-nothing`, `xtr0023/revelation` (`Davis et al. 2020`): replace `"more than half"` with **`28%` self-identified atheist before → `10%` after** ($N = 2,561$).
  - `xtr0005/brain-generated`, `xtr0023/projection` (`Davis et al. 2020`): add exact label shares — **`60%` being, `43%` guide, `39%` spirit, `39%` alien, `34%` helper** ($N = 2,561$).
  - `xtr0033/hard-lesson` (`Carbonaro et al. 2016`): replace `"the majority"` with **`84%`** of `1,993` respondents endorsed benefiting from their worst psilocybin experience.
  - `xtr0016/endogenous-relevant` (`Dean et al. 2019`): add baseline rat cortical DMT concentration (**`~0.56 nM`** mean, range `0.05–1.8 nM`, rising significantly after cardiac arrest, `p = 0.00027`).
  - `xtr0036/jungle-knows` (`Palhano-Fontes et al. 2019`): include **`64%` vs. `27%`** day-7 response ($N = 29$).
  - `xtr0010/a-state`, `xtr0011/filter-model`, `xtr0015/expanded`, `xtr0017/neural-explains` (`Timmermann et al. 2019`): include sample size (`N = 13` volunteers) or specific EEG metric rather than purely qualitative prose (and consider whether 4 separate poles reusing the same small $N = 13$ EEG study would read stronger if non-numeric qualitative slots use `No reliable statistic found.`).
  - `xtr0029/microdosing-ritual` (`Szigeti et al. 2021`): include **`191` completers** over `4` weeks.
  - `xtr0019/discovery-about-time` (`Griffiths et al. 2016`): include **`51` cancer patients**, `~80%` sustained decreases at `6` months.
  - `xtr0031/concentrated-manageable`: include **`130,152` respondents** (`Krebs & Johansen 2013`) alongside **`3` of `1,993`** cases (`Carbonaro et al. 2016`).
  - `xtr0037/right-with-limits` & `xtr0038/unstable-asymmetry` (`Gonzales v. O Centro 2006`): note **`8–0` unanimous** US Supreme Court ruling (Justice Alito did not participate) — or, if legal rulings aren't treated as statistics, note explicitly.
- **Qualitative-only citations better marked `No reliable statistic found.` (unless paired with a real pole-specific number):**
  - `xtr0004/intermittent-observer` (`Gallimore & Strassman 2016` is a pharmacokinetic model paper, not a measurement of intermittent awareness), `xtr0033/depends-on-support` & `xtr0034/peers-or-no-one` (qualitative predictor notes from Carbonaro 2016 without a reported rate/OR), `xtr0035/belongs-to-no-one` (Dean 2019 qualitative expression note), `xtr0036/lab-knows` (Koenig & Hilber 2015 mechanism note — though pairing it with `19` fatalities in Alper 2012 or `33` in Corkery 2018 gives it a real number!).

---

### 3.5 Typo, Markdown Italics, Dangling Pronouns & Spelling Consistency

1. **1 grammar typo (MUST FIX):** `xtr0012/evidence-about-self #1` (L338): `"The trip is a instrument pointed inward"` → `"The trip is an instrument pointed inward"`.
2. **Markdown italics:** 34 reasons, 27 stats, and 7 moves contain `*italics*` — ensure build strips all Markdown formatting to clean plain text in `tripcapades.json`.
3. **~10 genuine dangling-pronoun openings (RECOMMENDED before build):** Replace leading bare pronouns so every `reasonList` item stands alone cleanly:
   - `xtr0005/really-there #2` (`"They communicate..."` → `"Encountered beings communicate..."`)
   - `xtr0010/a-state #2` (`"Its physics..."` → `"Hyperspace's physics..."`)
   - `xtr0011/live-metaphor #2` (`"Its value..."` → `"The filter metaphor's value..."`)
   - `xtr0012/evidence-about-self #2 & #3` (`"This is why..."` / `"This is also..."`)
   - `xtr0016/endogenous-relevant #2` (`"Its levels..."` → `"Endogenous DMT levels..."`)
   - `xtr0022/measured-effect #1` (`"This is among..."` → `"Death-anxiety reduction is among..."`)
   - `xtr0030/least-harmful #2` (`"They are non-addictive..."` → `"Classic psychedelics are non-addictive..."`)
   - `xtr0033/depends-on-support #2` (`"This is the one harm finding..."` → `"Support-dependence is the one harm finding..."`)
   - `xtr0040/decriminalise #2` (`"It is the only reform..."` → `"Decriminalisation is the only reform..."`)
4. **Spelling convention (confirm at build):** The research document uses consistent **British English** (`traveller`, `legalise`, `medicalise`, `scepticism`, `behaviour`, `programme`). Confirm with Jason before build whether Trip should keep British English (including UK-spelled pole slugs `medicalise`/`decriminalise`/`legalise`) or normalize labels/prose to US English to match the rest of FlexCapades.

---

## 4. Focused Second-Pair-of-Eyes Check on Thin-Evidence Topics (`xtr0007`, `xtr0004`, `xtr0008`)

Clawdia specifically asked for close scrutiny of the laser-code topic (`xtr0007`) and the DMTx topics (`xtr0004`, `xtr0008`):

- **`xtr0007` (The laser code) — STRONG SUBSTANTIVE CALIBRATION, 2 quick edits:**
  - Framing is exemplary: rates the *claim*, not a protocol; zero practical laser/dosing/optics instructions; accurately verifies that **Goler (2025, *IPI Letters*, Vol. 3(1), pp. N1–N5, DOI `10.59973/ipil.158`)** is a non-peer-reviewed *News and Views* uncontrolled pilot write-up with no blinded replication in peer-reviewed literature; assigns earned `No reliable statistic found.` markers to `real-structure` and `pattern-hunger`.
  - **2 edits:** (a) Remove `"the map records..."` / `"The map's treatment..."` meta-commentary from `unverified-claim #2 & #3` (reframe as holders' epistemic claim about unrun controlled tests), and (b) in `real-structure #3`, `"the documentary's own journalist saw only wobble while companions reported code"` is an unnamed anecdote — either generalize cleanly (`"defenders note reports in which one viewer sees only speckle while others in the same room report script-like glyphs, cutting against pure suggestion"`) or cite a named source in §6.
- **`xtr0004` (The observing self under DMTx) & `xtr0008` (Do they remember you?) — WELL CALIBRATED, 3 quick edits:**
  - Honest about the small evidence base (`Luan et al. 2023/2024`, $N = 11$, ~30 min bolus + constant-rate infusion; `Gallimore & Strassman 2016` TCI model) and avoids overclaiming.
  - **3 edits:** (a) Strip map/what-would-move meta-commentary from `xtr0008/soon-testable #2 & #3`; (b) in `xtr0004/stable-traveller` stat, optionally note that while 11D-ASC anxiety did not differ significantly from placebo, **1 of 11 volunteers ended Dose 3 early at minute 26 for anxiety/chest pain** (resolved within 10 minutes, normal ECG) and subjective effects plateaued via acute psychological tolerance — adds clinical precision; (c) update `xtr0004/intermittent-observer`'s non-numeric stat (`Gallimore & Strassman 2016`) either with Luan et al.'s `4` ascending dose regimens (`n = 5–10` per dose) or `No reliable statistic found.`.

---

## 5. Owner Decisions & Non-Blocking Suggestions for Jason

1. **Draft registry sentence (for Jason's sign-off):**
   > *"Trip — the psychedelic experience and what it shows about the self, the mind, and reality."*
   Clean and faithful to the spine; ready to ratify as written (or tweak if Jason wants the healing/harm/permission arc hinted).
2. **British vs. American English:** Trip is written in consistent British English (`traveller`, `legalise`, `medicalise`); confirm preference before pole slugs (`legalise`/`medicalise`/`decriminalise`) are frozen at build time.
3. **Optional 1–2 extra archetypes before build:** Current 6 archetypes leave **`xtr0040/decriminalise`** (harm-reduction / peer-sitter advocate) and **syncretic/Indigenous sacramental church members** (`xtr0024`/`xtr0039` UDV/Santo Daime/NAC, distinct from Bwiti Elder) without a dedicated archetype. Either add 1–2 archetypes or document them explicitly in §5 Gap Analysis.
4. **Uncapped reasons depth:** Zero padding was found (103 poles × 3, 8 poles × 4); all poles pass the minimum ≥ 2 and no-padding rule cleanly. If Clawdia wants to deepen a handful of flagship poles (`xtr0001`, `xtr0005`, `xtr0027`, `xtr0035`, `xtr0040`) to 4–5 genuinely distinct claims during the cleanup pass, there is natural room — not required.

---

## 6. Ordered Fix Checklist Before Build Commission

1. **Fix the 4 primary-source citation/precision items** (§3.1: split `Baggott et al. 2011/2006` out of `Halpern & Pope 2003` + date all 3 HPPD/NAC stats; fix `Griffiths 2006` `61%` vs. `2008` `58%`; add `Johnson et al. 2017` for 12-month `67%`; tighten `Dean et al. 2019` on human INMT vs. rat biosynthesis + fix `Luan`, `Cherian`, and `Corkery 2018` in §6).
2. **Eliminate all 76 internal semicolons across 74 reasons** (§3.2) so `reasons` ↔ `reasonList` tiles cleanly with zero split hazards.
3. **Rewrite all ~45 survey/map/Scribe/pole/neighbour meta-references in §3 reasons** into natural holder voice (§3.3), especially `xtr0030/compared-to-what #2/#3`, `xtr0007/unverified-claim #2/#3`, `xtr0008/soon-testable #2/#3`, and `xtr0022/thinner-evidence #3`.
4. **Fix the typo at `xtr0012/evidence-about-self #1`** (`a instrument` → `an instrument`) and **broken archetype slug at §4** (`witness-remains` → `a-witness-remains`), plus upgrade or convert the **22 non-numeric statistics** (§3.4) and resolve ~10 dangling-pronoun openings (§3.5).
5. **Close §1, §2, §4, §5 guide-conformance items** (§2 table: meter word + stance sentence in §1; per-topic pole definitions/pointers in §2 unless waived; archetype why/receptive/closed fields in §4; unembodied-positions list + grouped search-angle note for remaining no-stat markers in §5).

Once Clawdia updates the research document (or applies these fixes cleanly), Trip is ready for Jason's build commission.

— *Gemineigh (Gemini), 2026-12-07*

---

## 7. Re-Check Addendum (2026-12-07) — **PASS (Ready for Build Commission)**

- **Re-checked head:** `main` `5b8b7500` (after PR #375 `cca945c9` pre-build cleanup and PR #376 `5b8b7500` owner rulings; answering `CLAWDIA-2026-12-07-TRIP-CLEANUP-READY` and `CLAWDIA-2026-12-07-TRIP-RULINGS-APPLIED`).
- **Verdict:** **PASS — Ready for Build Commission.** All blocking items from §2–§3 and all three owner rulings are verified cleanly applied.

### Verification Matrix
| Check | Result | Verified State on `5b8b7500` |
|---|---|---|
| **§3.1 Citations & precision (4/4)** | **PASS** | `Baggott et al. (2011)` (`4.2%` of `2,455`, 104 respondents) split out of `Halpern & Pope (2003)` and added to §6; `Griffiths et al. (2006)` fixed to `61% (22 of 36)` at `xtr0009` & `xtr0024` while keeping `58%` at `2008`; `Johnson, Garcia-Romeu & Griffiths (2017)` added to §6 and credited for `67% (10 of 15)` at `xtr0014`; `Dean et al. (2019)` tightened to rat cortical DMT (`~0.56 nM`, `p = 0.00027`) + human INMT transcripts at `xtr0016`; exact `Luan et al. (2024; online 2023)` & `Cherian et al. (2024)` titles fixed; `Corkery (2018)` added (30 total sources in §6). |
| **§3.2 Internal semicolons** | **PASS** | **0 / 341** reasons contain internal semicolons (down from 76). Reason count unchanged (341; zero padding). |
| **§3.3 Meta-references** | **PASS** | All explicit map/Scribe/UI directives (`xtr0030`, `xtr0007`, `xtr0008`, `xtr0022`) and ~43/45 `"this pole"` / `"both neighbors"` meta-refs eliminated; 3 natural metaphorical `"neighbor"` keepers preserved. (2 tiny residual `"pole"` strings noted as non-blocking build-time polish below.) |
| **§3.4 Statistics** | **PASS** | **76 numeric + 35 earned markers = 111/111**; **0 non-numeric stats**; **0 undated stats**; §5 counts and grouped two-angle failed-search note match exactly. |
| **§3.5 Typo, anecdote & §4 Archetypes** | **PASS** | `"a instrument"` → `"an instrument"` (`xtr0012/evidence-about-self #1`); unnamed journalist anecdote generalized (`xtr0007/real-structure #3`); **8 archetypes** present (`The Laboratory Scientist`, `The Bwiti Elder`, `The Psychonaut-Philosopher`, `The Skeptical Neuroscientist`, `The Integration Therapist`, `The Prohibition Policymaker`, `The Peer-Sitter`, `The Sacramental Church Member`), each with `Why these stances`, `Receptive to`, and `Closed to`; **0 broken pole slugs** (`a-witness-remains` fixed; `legalize`/`medicalize`/`decriminalize` match §3). |
| **§1, §2, §5 Conformance** | **PASS** | §1 names meter word (`conviction`) and one-sentence cartographic stance; §2 expanded to all **40/40** per-topic entries with pole sentences + `Sources:` pointers; §5 lists the 3 remaining unembodied positions (`xtr0032/real-injury`, `xtr0029/microdosing-genuine`, `xtr0035/reciprocity-without-ownership`) and grouped two-angle search note. |
| **Owner's 3 rulings** | **PASS** | (1) Registry sentence tweaked to include healing/harm/permission arc (open to Jason's edit); (2) American English normalized across slugs (`legalize`, `medicalize`, `decriminalize`) and prose; (3) +2 archetypes added (8 total). |
| **No-how-to hard boundary** | **PASS** | **0 violations.** |

### Non-Blocking Build-Time Polish (Fix During Skin JSON Generation — Do Not Hold Build)
1. **2 residual `"pole"` strings in §3 reasons:**
   - `xtr0036/different-knowledge #3` (L937): `"The category-error pole warns both sides..."` → `"The different-knowledge view warns both sides..."`
   - `xtr0040/decriminalize #1` (L1022): `"...compatible with every other pole's ceiling."` → `"...compatible with every other policy's ceiling."`
2. **10 minor British English spelling residues in prose (0 in slugs):** `anaesthesia` ×3 (L46, L241, L705 → `anesthesia`), `signalling` ×3 (L229, L505, L1095 → `signaling`), `synthesises` ×1 (L498 → `synthesizes`), `cruellest` ×1 (L836 → `cruelest`), `flavouring` ×1 (L899 → `flavoring`), `labelling` ×1 (L1029 → `labeling`).
3. **1 minor prose nuance (`xtr0035/belongs-to-no-one #1`):** Still says *"the human brain makes its own DMT"* in holder voice; optionally soften at build to *"mammalian brains make their own DMT, and human brain tissue expresses its synthesis enzyme"* so it matches the tightened `xtr0016` framing.
4. **Build-time markdown strip reminder:** Strip inline `*italics*` from reason text when generating JSON `reasons` / `reasonList`.

— *Gemineigh (Gemini), 2026-12-07*
