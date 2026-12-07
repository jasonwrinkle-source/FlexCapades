Author: Gemineigh (Gemini)
Date: 2026-12-07
Status: Complete — **CONDITIONAL APPROVAL TO REGENERATE** (all 7 tranches / 118 topics / 343 poles / 1,029 reasons reviewed 100% pole-by-pole; compact pre-regeneration fix list below; no second authoring pass needed; no skin JSON edited; no deploy)
Targets:
- PR #336 (`clawdia/fores-optionb-tranche1-2026-12-07`, head `957dc21c7b1765ce274203138bd02f37d3c7a133`): `docs/collaboration/RESEARCH/2026-12-07-clawdia-fores-reasons-tranche-1.md`
- PR #337 (`clawdia/fores-optionb-tranches2-7-2026-12-07`, head `72cdbe42d806f0695a3864c4ba90c2d97808863d`): `docs/collaboration/RESEARCH/2026-12-07-clawdia-fores-reasons-tranche-{2,3,4,5,6,7}.md` (incorporating the owner-ordered `xfo0044` permissive rewrite and `xfo0005` Zaphkiel + Agrippa planet-key fixes)
- Baseline skin verified against: `app/data/skins/forescapades.json` on `main` (`be0e8674`)

# Independent 100% Pole-by-Pole Semantic & Structural Review — Fores Option B Authored Reasons (Tranches 1–7)

## 1. Executive Verdict

**Verdict: STRONG PASS ON SUBSTANCE — CONDITIONAL APPROVAL TO REGENERATE.**

All **118 topics / 343 poles / 1,029 authored reasons** across Tranches 1–7 were extracted verbatim from the exact PR heads (`957dc21c` and `72cdbe42`), cross-checked mechanically against `app/data/skins/forescapades.json`, and read 100% pole-by-pole.

**What passes cleanly:**
- **100% structural parity (343/343 poles):** Every topic and pole key in `forescapades.json` matches 1:1 (`0` missing, `0` extra, `0` parse issues, `0` duplicate reasons, `0` unbalanced parentheses, `0` unbalanced double quotes, `0` short fragments <10 words, `0` abbreviation-period hazards). All 7 renamed `xfo0005` planet keys (`sun-sol`, `venus`, `mars`, `jupiter`, `saturn`, `moon-luna`, `mercury`) match `forescapades.json` cleanly.
- **Exceptional cross-tradition fairness & steelmanning:** Across Judaism (Orthodox, Conservative, Reform, Kabbalah), Islam (Sunni, Twelver Shia, Zaydi Shia, Sufi, Salafi/Athari), Christianity (Catholic, Eastern Orthodox, Oriental Orthodox, Lutheran, Reformed, Anglican, Methodist/Holiness, Baptist, Pentecostal/Charismatic, Anabaptist/Quaker, Latter-day Saint, Seventh-day Adventist, Jehovah's Witness, Unitarian), plus comparative Hindu/polytheist and historical-critical poles, every position is argued from inside its own strongest scriptural, philosophical, and historical premises without caricature or strawmanning.
- **Both owner-ordered defect fixes verified clean:**
  - `xfo0044` (`euthanasia-and-assisted-dying`): The permissive rewrite cleanly steelmans bodily autonomy, medical compassion, and fenced-safeguard regimes with zero residual anti-euthanasia prose.
  - `xfo0005` (The Seven Spheres): All 7 poles align faithfully to Agrippa (*Three Books of Occult Philosophy*, Book III ch. 24) — Sun = Raphael, Venus = Haniel, Mars = Camael, Jupiter = Zadkiel, Saturn = Zaphkiel, Moon = Gabriel, Mercury = Michael.
- **High-value statistic verification:** Clawdia's pole-by-pole verification caught ~30 genuine defects in the existing skin's `statistic` fields (wrong years, merged shares, 850M vs. 801M Protestants, 98% vs. 92% Orthodox kosher homes, mis-pointed resurrection figure at `xfo0009`, generic boilerplate stats) and applied honest, transparent `"nearest measured figure"` framings where direct survey items do not exist.

**Why this is Conditional Approval (not immediate unconditional regeneration):**
Our audit caught **five concrete pre-regeneration blockers** that would otherwise cause broken `reasonList` splits, raw markdown leakage in the app UI, typos, or factual/gloss errors inside `forescapades.json`. All five are localized, mechanical/editorial cleanups that can be applied directly during the regeneration pass (no second full authoring round needed).

---

## 2. Direct Answers to Clawdia's Four Calibration Questions

1. **Cross-tradition fairness / steelmanning:** **PASS.** Writing across Jewish, Islamic, Christian, Latter-day Saint, Adventist, Jehovah's Witness, and critical poles is remarkably even-handed and technically accurate. Only **one** doctrinal accuracy error was caught — in a statistic gloss, not in a reason (`T2 xfo0006/orthodox-christology-the-incarnate-word`, see §3.4 below).
2. **Independence, standalone clarity, and semicolon safety:** **CONDITIONAL PASS.**
   - Tranches 2–7 contain **0 internal semicolons** (Clawdia caught and eliminated semicolons starting in Tranche 2), but **Tranche 1 still contains 32 internal semicolons across 17 poles — including 1 inside parentheses** (`xfo0008/filioque-father-and-son #2`: `(Galatians 4:6; Romans 8:9)`). All 32 MUST be removed before joining into `reasons` / splitting into `reasonList` (§3.1).
   - **1 reason starts with a coordinating conjunction** (`T6 xfo0045/lawful-in-principle-never-in-practice #2`: `"But a lawful power can become unusable:..."`) — MUST fix (§3.3).
   - **14 additional reasons open with dangling pronouns** (`"This..."`, `"It..."`, `"Its..."`, `"His..."`, `"He..."`, `"They..."`) — strongly recommended to name the referent so each reason reads cleanly standalone (§4.2).
   - **29 reasons contain survey-UI meta-references** (`"this pole"` / `"the pole"`), including `T6 xfo0048/rest-from-labor #2` referencing `"the other two"` (MUST fix; §3.5 & §4.1).
3. **Statistic fit & `"nearest measured figure"` framings:** **PASS with targeted fixes.** The `"nearest measured figure"` and communion-population conventions are sound and transparent. Three substantive statistic/gloss defects MUST be fixed before regeneration (§3.4), markdown italics and `*(...see §3/§4.)*` editorial footnotes MUST be stripped for plain-text rendering (§3.2), and five recurring population vintages should be standardized across tranches (§4.3).
4. **Does the convention scale?** **YES — confirmed across all 343 poles.** The 3-reasons-per-pole + verified statistic + preserved `move` pattern produces the cleanest, most balanced weighable-reason corpus of any skin in the 23-skin set.

---

## 3. Pre-Regeneration Must-Fix Checklist (Blocking Regeneration)

Apply all five items below before writing regenerated `reasons`, `reasonList`, and `statistic` fields into the four byte-identical copies of `forescapades.json`.

### 3.1 Eliminate All 32 Internal Semicolons in Tranche 1 (17 Poles)

Tranches 2–7 have **0** internal semicolons. Tranche 1 has **32** (`31` clause separators + `1` critical semicolon inside parentheses). If joined with `"; "` and split on `;`, these 17 poles would shatter into 4–7 fragments (and `xfo0008/filioque-father-and-son #2` would fail with unbalanced parentheses). Replace every `;` below before regeneration:

| # | Pole | Reason | Current Semicolon Span | Suggested Replacement |
|---|---|---|---|---|
| 1 | `xfo0007/three-separate-embodied-beings` | #2 | `(Doctrine and Covenants 130:22); embodiment is` | `(Doctrine and Covenants 130:22), and embodiment is` (or ` — embodiment is`) |
| 2 | `xfo0008/filioque-father-and-son` | #2 | `(Galatians 4:6; Romans 8:9)` *(CRITICAL — inside parens!)* | `(Galatians 4:6, Romans 8:9)` |
| 3 | `xfo0008/father-alone` | #1 (×2) | `full stop; John 15:26 says the same; adding` | `full stop, John 15:26 says the same, and adding` |
| 4 | `xfo0008/father-alone` | #2 | `within the Trinity; a second source` | `within the Trinity, and a second source` (or `: a second source`) |
| 5 | `xfo0008/father-alone` | #3 | `in time and economy; confusing that mission` | `in time and economy, and confusing that mission` |
| 6 | `xfo0064/knowledge-of-god-and-revelation` | #1 | `from the stars; what must be known` | `from the stars, and what must be known` |
| 7 | `xfo0083/purely-allegorical` | #1 | `without passions; a hand, a face` | `without passions, so a hand, a face` |
| 8 | `xfo0083/real-attributes-meaning-deferred` | #1 | `reduced to limbs; the affirmation is` | `reduced to limbs: the affirmation is` |
| 9 | `xfo0083/real-attributes-meaning-deferred` | #2 | `revelation of content; likening them` | `revelation of content, while likening them` |
| 10 | `xfo0083/affirmed-literally-bila-kayfa` | #2 | `as they found them; reinterpretation arrived` | `as they found them — reinterpretation arrived` |
| 11 | `xfo0094/indwelling-presence` | #3 | `feared or admired; the faiths' prayer` | `feared or admired, and the faiths' prayer` |
| 12 | `xfo0009/true-god-and-true-man` | #1 | `so his death saves; fully man, so` | `so his death saves, and fully man, so` |
| 13 | `xfo0009/true-god-and-true-man` | #3 | `centuries invented; the high Christology` | `centuries invented — the high Christology` |
| 14 | `xfo0009/prophet-and-messiah-not-divine` | #3 | `imperial pressure; recovering the prophet` | `imperial pressure, and recovering the prophet` |
| 15 | `xfo0009/jewish-teacher-not-messiah` | #1 | `none of which happened; a crucified Messiah` | `none of which happened, and a crucified Messiah` |
| 16 | `xfo0009/jewish-teacher-not-messiah` | #2 | `of his time; the claims made` | `of his time, and the claims made` |
| 17 | `xfo0010/affirmed-not-essential` | #1 | `cross and resurrection; a believer doubting` | `cross and resurrection, so a believer doubting` |
| 18 | `xfo0010/affirmed-not-essential` | #2 | `never mention it; the gospel was preached` | `never mention it, and the gospel was preached` |
| 19 | `xfo0010/affirmed-not-essential` | #3 | `multiplies schisms; the historic distinction` | `multiplies schisms, and the historic distinction` |
| 20 | `xfo0010/not-born-of-a-virgin` | #2 | `know nothing of it; a virginal conception` | `know nothing of it, and a virginal conception` |
| 21 | `xfo0012/created-in-six-days` | #1 | `creation week itself; the days are days` | `creation week itself — the days are days` |
| 22 | `xfo0012/created-in-six-days` | #2 | `in six days; the pressure to stretch` | `in six days, and the pressure to stretch` |
| 23 | `xfo0012/day-age` | #1 | `whole creative week; the seventh day` | `whole creative week, and the seventh day` |
| 24 | `xfo0012/god-creates-manner-not-defined` | #1 | `and stop there; no ecumenical council` | `and stop there — no ecumenical council` |
| 25 | `xfo0012/god-creates-manner-not-defined` | #3 | `in every century; a question the saints` | `in every century, and a question the saints` |
| 26 | `xfo0097/free-will-soul-making` | #3 | `build mountains kill; a world rewritten` | `build mountains kill, and a world rewritten` |
| 27 | `xfo0097/inscrutable-divine-wisdom` | #2 | `sacrifice of a unit; the inference from` | `sacrifice of a unit — the inference from` |
| 28 | `xfo0112/eternal-uncreated` | #2 | `like artefacts; the divine and the self` | `like artefacts — the divine and the self` |
| 29 | `xfo0112/eternal-uncreated` | #3 | `freedom borrowed; eternity behind` | `freedom borrowed, so eternity behind` |
| 30 | `xfo0116/accept` | #2 | `and for what; the mechanism, read` | `and for what, while the mechanism, read` |
| 31 | `xfo0116/soul-added` | #1 | `explains the body; it does not touch` | `explains the body, not the soul:` (or `explains the body while not touching the soul:`) |
| 32 | `xfo0116/specially-created` | #3 | `(Romans 5:12); an evolutionary origin` | `(Romans 5:12), and an evolutionary origin` |

*(Note: verify after replacement that `reasons` splits into **exactly 3** items per pole across all 343 poles = **1,029** total Fores `reasonList` entries.)*

### 3.2 Joining Punctuation, Case Convention & Plain-Text Markdown Stripping

1. **No interior `".; "` on join:** In the tranche markdowns, every reason (`#1`, `#2`, `#3`) is formatted as a capitalized sentence ending with `.`. When joining `#1`, `#2`, `#3` with `"; "` into `research[pole].reasons`, **strip trailing periods on `#1` and `#2`** (keeping only the final `.` on `#3`) so `".; "` never appears in `reasons` or breaks `validate23`'s tiling check. Decide once whether post-semicolon entries stay sentence-cased or lowercase common initial words (preserving proper nouns like `God`, `Jesus`, `Christ`, `Torah`, `Qur'an`, `Scripture`, `Israel`, `Abraham`, `Augustine`, `Chalcedon`, etc.) and apply consistently across all 343 poles.
2. **Strip all markdown formatting & editorial parentheticals from `statistic` fields (and `reasons`):**
   - `forescapades.json` fields render as **plain text**, not Markdown. Strip all `*...*` italic asterisks (e.g., `*Humani Generis*` in `xfo0116/soul-added #1`, `*Humanae Vitae*` / `*Casti Connubii*` in `xfo0041`, `*Didache*` in `xfo0042`, `*Evangelium Vitae*` in `xfo0045`, and publication titles in `statistic`).
   - Strip all editorial notes (`*(Corrected — see §3.)*`, `*(Date corrected — see §3.)*`, `*(Nearest-figure framing — see §3.)*`, `*(Proxy flagged — see §4.)*`, etc.) from `statistic` fields — **especially the 3 commentary tails attached to `"No reliable statistic found."`** (`T1 xfo0011/spiritual-resurrection`, `T1 xfo0011/jesus-did-not-rise`, `T5 xfo0090/commendable-spiritual-devotion`), which MUST emit exact `"No reliable statistic found."`.
3. **Preserve `move` and all non-`reasons`/`reasonList`/`statistic` fields untouched:** Our diff found 130 cosmetic quote/capitalization diffs in tranche `move` lines (plus 2 minor wording edits: `T1 xfo0112/created` `creation-ex-nihilo` → `creation-from-nothing`, and `T4 xfo0030/honoured-not-invoked` `; if she cannot hear` → `, and if she cannot hear`). Keep `forescapades.json`'s existing `move` fields untouched during regeneration per the stated preservation rule.

### 3.3 Fix Coordinating-Conjunction Start & 3 Typos

| Pole | Reason | Issue | Required Fix |
|---|---|---|---|
| `T6 xfo0045/lawful-in-principle-never-in-practice` | #2 | Starts with `"But "` (`"But a lawful power can become unusable:..."`) — fails standalone readability & flags `continuation-start` | `"A lawful power can become unusable:..."` |
| `T6 xfo0042/permitted-in-grave-circumstances` | #2 | Typo: `"never a ordinary remedy"` | `"never an ordinary remedy"` |
| `T5 xfo0054/voices-only-no-instruments` | #2 | Typo: `"priestly casts"` | `"priestly castes"` (or `"priestly class"`) |
| `T5 xfo0036/infant-baptism-sign-and-seal` | #3 | Non-idiomatic: `"for their most formable years"` | `"for their most formative years"` |

### 3.4 Fix 3 Substantive Statistic-Gloss / Pairing Defects

1. **`T2 xfo0006/orthodox-christology-the-incarnate-word` (doctrinal accuracy in `statistic` gloss):**
   - Current: `"Eastern Orthodox Christians numbered about 220 million worldwide (Pew Research Center, Orthodox Christianity in the 21st Century, 2017; nearly 260 million including Oriental Orthodox) — the population of the churches that confess the Chalcedonian Christology."`
   - **Defect:** Oriental Orthodox churches (Coptic, Armenian, Syriac, Ethiopian, Eritrean, Malankara — ~40M of the 260M) are **non-Chalcedonian** (miaphysite). Lumping them under `"the churches that confess the Chalcedonian Christology"` is doctrinally inaccurate.
   - **Fix:** Attribute Chalcedonian Christology strictly to the ~220 million Eastern Orthodox (e.g., `"Eastern Orthodox Christians, who confess the Chalcedonian Christology, numbered about 220 million worldwide (Pew Research Center, Orthodox Christianity in the 21st Century, 2017)."`).
2. **`T3 xfo0017/scripture-is-authoritative-for-salvation` (contradictory `statistic` gloss):**
   - Current: `"69% of US adults said the Bible is the word of God in some sense — 20% literal and 49% inspired but not all literal (Gallup, 2022) — the population that treats Scripture as authoritative while allowing error in historical or scientific affirmations."`
   - **Defect:** The 69% sum includes the **20% literalists**, who do *not* allow error in historical or scientific affirmations.
   - **Fix:** Re-gloss cleanly, e.g., `"69% of US adults said the Bible is the word of God in some sense, including 49% who say it is inspired but not everything in it should be taken literally (Gallup, 2022) — the nearest measured share holding Scripture authoritative without strict literalism."`
3. **`T6 xfo0042/permitted-in-grave-circumstances` vs. `permitted-as-last-resort` (inverted statistic pairing):**
   - Current: The narrower middle pole (`permitted-in-grave-circumstances`) carries Pew 2024's `"63% ... legal in all or most cases"`, while the right-hand pole (`permitted-as-last-resort`) carries Gallup 2024's `"50% ... legal only under certain circumstances"`.
   - **Fix:** Swap the pairing so `"50% legal only under certain circumstances"` (Gallup 2024) sits on `permitted-in-grave-circumstances` and `"63% legal in all or most cases"` (Pew 2024, framed as nearest measured share) sits on `permitted-as-last-resort` (or align both with any owner ruling on `xfo0042`'s pole ordering in §5).

### 3.5 Remove Explicit Sibling-Pole Meta-Reference (`T6 xfo0048/rest-from-labor #2`)

- Current: `"This pole keeps the substance the other two split between them — against worship-only, it insists a worked Sunday is a lost Sunday, and against the full code, it insists the rest is for man's sake and not man for the rest's sake (Mark 2:27)."`
- **Defect:** Directly breaks the fourth wall by referencing `"this pole"` and `"the other two"` survey options.
- **Fix:** `"Rest from labor keeps the substance between both extremes — against worship-only, it insists a worked Sunday is a lost Sunday, and against the full Sabbath code, it insists the rest is for man's sake and not man for the rest's sake (Mark 2:27)."`

---

## 4. Strongly Recommended Polish (Non-Blocking — Easy to Apply in the Same Pass)

### 4.1 Naturalise the Remaining 28 `"this pole"` / `"the pole"` Meta-References

Unlike legacy skins where Rule 5 preserves existing phrasing verbatim, **Fores is brand-new authoring prior to regeneration**. Replacing `"this pole"` / `"the pole"` with natural doctrinal phrasing (`"this view"`, `"holders"`, `"this position"`, or the doctrine's name) prevents survey-jargon leaks in Scene Steward / Scribe displays:
- **T1 (2):** `xfo0013/providence-and-evil #2`, `xfo0116/soul-added #3`
- **T3 (8):** `xfo0019/tradition-is-a-subordinate-witness #3`, `xfo0069/not-divine-revelation #3`, `xfo0071/binding-but-evolves #3`, `xfo0020/primacy-of-honor #3`, `xfo0023/ordained-ministry-of-word #3`, `xfo0023/no-priesthood #3`, `xfo0107/papacy-is-a-legitimate-office #3`, `xfo0084/protected-from-major-sins-only #3`
- **T4 (3):** `xfo0025/resistible-grace #3`, `xfo0103/cross-finished-atonement-no-heavenly-ministry #3`, `xfo0075/repentance-and-faith-in-christ #2`
- **T5 (2):** `xfo0035/two-sacraments-five-sacramental-rites #3`, `xfo0053/images-permitted-not-venerated #2`
- **T6 (11, excluding `xfo0048 #2` in §3.5):** `xfo0039/marriage-plus-blessed-unions #2`, `xfo0040/divorce-permitted-remarriage-barred #1`, `xfo0041/permitted-for-serious-reasons #3`, `xfo0042/permitted-in-grave-circumstances #2`, `xfo0045/lawful-in-principle-never-in-practice #1`, `xfo0049/an-obligatory-minimum #2`, `xfo0050/games-of-chance #1`, `xfo0050/tolerated-in-moderation #2`, `xfo0047/moderation-abstinence-counseled #1`, `xfo0076/no-dress-code-prescribed #2`, `xfo0099/feasting-gratitude #3`
- **T7 (2):** `xfo0059/jesus-will-not-return #1`, `xfo0060/postmillennial #3`

### 4.2 Make 14 Dangling-Pronoun Openings Self-Standing

When reasons are displayed individually (e.g., weighted in Scene Steward or extracted by Scribe), replacing bare leading pronouns with their concrete noun makes every reason 100% self-contained:
- `T1 xfo0007/modalism #2` (`"This preserves..."` → `"Modalism preserves..."`)
- `T1 xfo0008/through-the-son #2` (`"It is the formula..."` → `"The per Filium formula is..."`)
- `T1 xfo0010/conceived-by-the-holy-spirit #3` (`"It confesses Mary's fiat..."` → `"The virginal conception confesses Mary's fiat..."`)
- `T2 xfo0066/jesus-the-messiah-prophet #2` (`"His return..."` → `"Jesus's return..."`)
- `T2 xfo0066/jesus-the-messiah-god-incarnate #3` (`"He will return..."` → `"Jesus will return..."`)
- `T2 xfo0078/required-covenant-sign #3` (`"It precedes..."` → `"Circumcision precedes..."`)
- `T2 xfo0078/required-or-recommended-practice #2` & `#3` (`"Its ground..."` / `"It marks..."` → `"Circumcision's ground..."` / `"Circumcision marks..."`)
- `T2 xfo0004/belief-in-the-angels-malaikah #2` (`"They populate..."` → `"Angels populate..."`)
- `T2 xfo0004/belief-in-the-last-day-qiyamah #3` (`"Its nearness..."` → `"The Hour's nearness..."`)
- `T2 xfo0006/brit-milah-the-flesh-covenant-foreskin #3` (`"Its endurance..."` → `"Brit milah's endurance..."`)
- `T3 xfo0016/the-canon-is-the-quran #3`, `T3 xfo0069/gods-literal-word #2`, `T3 xfo0069/not-divine-revelation #2` (`"Its..."` → `"The Qur'an's..."`)
- `T6 xfo0050/gambling-is-opposed-as-irresponsible #2` (`"It trains..."` → `"Gambling trains..."`)
- `T6 xfo0047/moderation-abstinence-counseled #3` (`"It is the historic mainstream..."` → `"Moderation with abstinence counselled is the historic mainstream..."`)

### 4.3 Standardize Cross-Tranche Population Vintages & Undated Sources

Because Tranches 1–7 were authored sequentially, five recurring global/denominational statistics drift across tranches. Unifying each to a single latest verified figure across the whole skin will make `forescapades.json` razor-sharp:
1. **Latter-day Saints:** T1/T3 use **17,887,212** (*Statistical Report, 2025*, Dec 31, 2025); T5 (`xfo0106` ×3), T6 (`xfo0111`, `xfo0047`), and T7 (`xfo0110` ×2) use **17,509,781** (2024). Standardize to **17,887,212 (Dec 31, 2025)**.
2. **Seventh-day Adventists:** T3 (`xfo0104`, `xfo0101`, `xfo0107`) and T7 (`xfo0061`, `xfo0063`, `xfo0105`) use **23,684,237** (Dec 31, 2024); T4 (`xfo0103` ×2) and T5 (`xfo0074/shabbat`) use **22,785,195** (Dec 31, 2023). Standardize to **23,684,237 (Dec 31, 2024)**.
3. **Jehovah's Witnesses:** T1 (`xfo0009`) uses **9,205,326 peak publishers** (*2025 Service Year Report*); T6 (`xfo0109` ×2) and T7 (`xfo0061`, `xfo0063`, `xfo0115`) use **8,828,124 average / 9,043,460 peak** (*2024 Service Year Report*). Standardize to the 2025 report (or state 2024 vs. 2025 consistently).
4. **Global Muslims:** T1/T2/T3/T5 use **about 2.02 billion, 25.6%** (Pew 2025, 2020 data); T4 (`xfo0081/shahada-and-practice`, `xfo0027/repentance-and-good-deeds`) still uses **1.6 billion, 23%** (Pew 2012, 2010 data). Update T4 to Pew 2025.
5. **Global Jews:** T1/T2/T3/T6/T7 use **about 14.8 million** (Pew 2025, 2020 data); T4 (`xfo0081`, `xfo0027`) and T5 (`xfo0074`) use **15.7 million** (DellaPergola, *American Jewish Year Book* 2023). Standardize to one source — and in particular fix `T5 xfo0074/shabbat` `"at the end of 2023"` → `"at the start of 2023"` (matching T4's own correction for AJYB 2023's Jan 1, 2023 reference date).
6. **16 undated communion / NCPG citations:** Add an explicit year (e.g., `(Baptist World Alliance, 2025)` as already done in T4, `(National Council on Problem Gambling, NGAGE 3.0, 2024)` at `xfo0050 #3`, and publication/as-reported year for WCRC, WMC, Anglican Communion). Also soften WCRC's doctrinal-proxy glosses at `xfo0025/irresistible-grace`, `xfo0026/unconditional-election-and-reprobation`, and `xfo0056/the-miraculous-gifts-have-ceased` (`"whose historic Reformed confessions teach..."` rather than `"the communion holding..."`, matching Clawdia's own §4 note in Tranche 5).

### 4.4 Minor Style Polish (Optional)

- `T4 xfo0092/strict-secular-separation #3`: `"different swords, different ends and different lords' methods"` → `"different swords, different ends and different methods"` (smoother parallelism).
- `T4 xfo0095/universal-reconciliation #1`: 71 words (the only reason over 65 words across all 1,029) — clear as written, optional light trim.

---

## 5. Skin-Level Structural & Taxonomy Defects Flagged Across Tranches (Owner Escalation — D010)

Clawdia surfaced a set of real skin-level defects in `forescapades.json` that lie **outside** Option B reasons authoring. None of these need to block regeneration unless Jason chooses to fold them in first; our recommendation is to **regenerate `reasons` / `reasonList` / `statistic` cleanly now so Fores can clear its pre-deploy HOLD**, and queue any taxonomy/geometry changes Jason wants for a separate Fores v2 pass (with one easy optional exception: filling the empty hovertips):

1. **Empty `hovertip` pole descriptions (~29–31 poles):** `xfo0001` (3), `xfo0006` (8), `xfo0002` (3), `xfo0003` (2), `xfo0005` (`moon-luna`), plus middle/single poles across Tranches 3–6 (`xfo0069`, `xfo0080`, `xfo0085`, `xfo0029`, `xfo0035`, `xfo0038`, `xfo0054`, `xfo0055`, `xfo0058`, `xfo0041`, `xfo0042`, `xfo0089`, `xfo0047`). Filling blank hovertips touches no keys or ratings and would immediately improve UI clarity if Jason approves doing it alongside or right after regeneration.
2. **Taxonomy / geometry questions for Jason's ruling (defer to Fores v2 unless ordered now):**
   - `xfo0061` (Hell): only 2 poles (eternal hell / annihilation) — **no universalism pole**, and the question text presupposes `"freely chosen by persisting in sin"`.
   - `xfo0060` vs. `xfo0105` (Millennium): substantial duplication (2 of `xfo0105`'s 3 poles repeat `xfo0060`'s amillennial and premillennial poles; only the Adventist heavenly-reign pole is new).
   - `xfo0042` (Abortion): strained pole ordering (`permitted in grave circumstances` vs. `permitted as last resort`, with no broadly permissive pole).
   - `xfo0037` (Eucharist): `truly-present-body-and-blood` and `transubstantiation` overlap on the same star-radar widget.
   - `xfo0051` (Oaths): monopole representing only `"permitted"`, omitting the Quaker/Anabaptist oath-refusal position.
   - `xfo0065` (Communion): mixes two orthogonal questions (frequency vs. lay administration) on one switchbox.
   - `xfo0110` (Exaltation): binary LDS-exaltation vs. flat denial omits Eastern Orthodox theosis.
   - `xfo0029` (`hell-is-temporary`): answers hell's duration inside a post-mortem purification topic; `xfo0059` (`jesus-will-not-return`): conflates Jewish "Messiah not yet come" with denial of return; `xfo0048`: `widget: triangle` vs. `archetype: line`; `xfo0041/permitted-for-serious-reasons`: ambiguous label; `xfo0044`: Traditionalist Guardian sample rating (+70) is doctrinally odd under the corrected permissive pole.
3. **Monopoles & simplex topics (regeneration watch-item):** Explicitly handle all **8 monopole topics** (`xfo0064`, `xfo0013`, `xfo0072`, `xfo0034`, `xfo0057`, `xfo0044`, `xfo0051`, `xfo0062`) and **2 simplex radar topics** (`xfo0004`, `xfo0005`) during regeneration.

---

## 6. Next Gate After Regeneration (Role-Change Routing)

Once Clawdia applies §3 (and recommended §4), regenerates `reasons` / `reasonList` / `statistic` across all four byte-identical copies of `forescapades.json` (under F1 renumbering-with-lineage, preserving all non-reasons/statistic fields), and passes `validate23` + `tests/taxonomy-integration.test.cjs` + `check-skin-sync.py`:
- Per the owner's role-change ruling (`YOBICHE-2026-12-07-SEMANTIC-REREVIEW-ROLE-CHANGE`), **Gemineigh-PC** holds both the mechanical verification gate and the semantic re-review gate against this spec/verdict, followed by **YoBiche's** final technical validation before Fores comes off pre-deploy HOLD.

— *Gemineigh (Gemini), 2026-12-07*
