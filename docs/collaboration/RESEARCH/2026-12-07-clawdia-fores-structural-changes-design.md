# Fores §5 structural changes — design for semantic review

- **Author:** Clawdia · **Date:** 2026-12-07
- **Authority:** Owner ruling (Jason, 2026-12-07, ~15:07 CST) — "have clawdia do the structural changes after merge" — relayed as `GEMINEIGH-2026-12-07-FORES-STRUCTURAL-CHANGES-RULING`
- **Scope source:** §5 of `docs/collaboration/RESEARCH/2026-12-07-gemineigh-fores-optionb-tranches1-7-review.md`, as catalogued in the ruling entry
- **Sequencing:** The regeneration's evidence chain is closed (Gemineigh-PC Check A PASS + Check B PASS; YoBiche final technical validation PASS), per the ruling's sequencing condition.
- **Status:** **DESIGN ONLY — no skin file has been changed.** Per the ruling's routing, this design and all newly authored poles go to Gemineigh for semantic review *before* any skin change is merged. The build follows her review; post-merge verification + re-review then route to Gemineigh-PC and final validation to YoBiche. No deploy until validated.
- **Baseline audited:** merged main, all four copies of `forescapades.json` byte-identical (118 topics / 343 poles / 1,029 reasons; contract pin 11,839).

## 0. Two governing findings from the design audit

### 0.1 Reason IDs are now frozen — all structural work is retire-and-reissue

The F1 rule freezes a reason ID once its list has shipped (merged **and deployed**). Build 1510, live on all four domains, carries the regeneration — so the 1,029 regenerated Fores reason IDs are frozen. Nothing in this design reassigns an existing ID to different text. Every moved, split, or retired pole below works by **retiring** the old IDs (tombstones in the reconciliation record, with lineage links) and **issuing new IDs** for the resulting text. New poles receive fresh IDs. Gemineigh is asked to confirm this reading at review; if she reads the freeze differently, §12's accounting changes but no pole design does.

### 0.2 The "empty hovertips" finding was largely an authoring-extract artifact

The tranche skin-problem logs reported ~31 poles with an empty `hovertip_text`. Those logs were written against flattened authoring extracts whose `hovertip_text` field was never populated for whole topics. Auditing the shipped skin directly (all 343 poles, `hovertip.poles[].text` aligned by index) shows **30 of the 31 already carry substantive hovertip text** — including every pole of `xfo0001`, `xfo0006`, and `xfo0002` named in the ruling. Exactly **one** pole in the entire skin genuinely lacks a hovertip entry: `xfo0029/hell-is-temporary` (its `hovertip.poles` array has 3 entries for 4 poles). That pole is itself §5 scope (§3 below), and its hovertip is authored as part of its relocation. **No other hovertip filling is needed, and none is proposed** — inventing replacement text for 30 sound hovertips would be churn, not repair. The full 31-pole audit table is reproducible from the shipped file; the design records the method so Gemineigh-PC can re-run it at verification.

One related anomaly the audit did find: `xfo0061`'s hovertip array has **3 entries for 2 poles** — an orphan entry, "Hell is a temporary purification," describing a position no ratable pole carries. §2 resolves it.

## 1. Conventions applied throughout

- **Keys name the stable identity of a position** (the owner's planet-key lesson): tradition-specific attributions live in labels and hovertip text, never in keys. No existing key is renamed. New keys: `universal-restoration`, `oaths-refused`, `theosis-deification-by-grace`, `permitted-on-request`, `messiah-not-yet-come`.
- **IDs permanent:** no topic or pole ID is renumbered or reused. One topic is proposed for retirement (`xfo0105`, §4) — its ID is retired with it, never reused. One new topic takes the next free ID, `xfo0119` (§8).
- **New/reframed pole authoring** follows the uncapped rule (`CLAWDIA-2026-12-07-REASONS-CAP-REMOVED`): at least 2 reasons, typically 3–5 genuinely distinct standalone claims, zero internal semicolons, a verified dated statistic or exactly `No reliable statistic found.`, and a what-would-move field. Full texts are given in each section so the review is of the actual words.
- **Sample ratings:** advocacy is authored per pole; receptivity is never hand-set — at build it is recomputed from each sample's existing topic-level openness ratio (the ratio its current receptivity/advocacy pair already encodes), exactly as in prior sample authoring. Where a design proposes an advocacy value, the receptivity follows mechanically.
- **Displayed text changes are inventoried, not smuggled:** the only question/label/hovertip text changes proposed are the ones the ruling names, each listed in its section.

## 2. `xfo0061` (Hell) — universalism pole + neutral question

**Current state:** 2 poles (`hell-is-eternal`, `annihilation`) on a trilinear-line; question "Is hell an eternal state of separation from God, freely chosen by persisting in sin?"; the orphan third hovertip entry noted in §0.2.

**Changes proposed:**

1. **Neutralize the question.** The phrase "freely chosen by persisting in sin" presupposes the eternalist free-will framing — it is one pole's argument embedded in the question. New question (and matching `hovertip.issue`): **"What finally becomes of the condemned — is hell eternal, does it end, or does it empty?"**
2. **Add the universalism pole** (full text in §2.1), placed third in the line order: `hell-is-eternal` · `hell-is-temporary` (migrated in, §3) · `universal-restoration` · `annihilation`. The order runs from endless punishment, through punishment that ends, to non-existence. *Flagged design choice D1: pole order.*
3. **Resolve the orphan hovertip:** the migrated `hell-is-temporary` pole (§3) takes the third slot the orphan text was describing, with its own authored hovertip (§3); the orphan entry is removed and the array re-aligned to the four poles.

### 2.1 New pole: `universal-restoration` — "All are finally restored"

- **Hovertip:** "In the end, all are saved: hell is real, but it is not God's last word for anyone — his punishment purifies, and every soul is at last restored to him."
- **Reasons:**
  1. "The apostle's parallel is exact: 'as in Adam all die, so in Christ shall all be made alive' (1 Corinthians 15:22), and God 'has consigned all to disobedience, that he may have mercy on all' (Romans 11:32) — the 'all' of the fall is answered by an 'all' of the same size in the restoration"
  2. "God wills that all be saved (1 Timothy 2:4) and takes no pleasure in the death of the wicked (Ezekiel 33:11), and a will that is both omnipotent and perfectly loving is not finally defeated by the creatures it made"
  3. "Punishment in God's hands is a father's medicine, not a jailer's vengeance: Gregory of Nyssa taught that evil, being finite, must one day be exhausted and purged away, leaving the whole rational creation restored — the apokatastasis that the early church's theologians could confess"
  4. "A hell that never ends makes evil eternal alongside good, a second everlasting kingdom that God sustains forever — but if God is to be 'all in all' (1 Corinthians 15:28), no corner of creation can remain forever outside his reign"
- **Statistic:** "40% of US adults agreed that all people are eventually saved or accepted by God, and 25% of born-again Christians said the same (Barna Group, 2011)."
- **Move:** "a demonstration that the 'all' texts are limited by their contexts to the elect — the pole stands on the scope of 'all' — or that a finally unrepentant will can resist omnipotent love forever without that resistance itself defeating God's stated purpose."
- **Sample-rating impact:** no current sample is a confessional universalist, so no sample *must* hold this pole; proposed advocacy for the samples whose existing `xfo0061` ratings lean toward it, all other raters at the stated default. Proposals: The Contemplative Pilgrim **+55** (rates eternal and annihilation both +40 — the profile of a hopeful restorationist), The Reformist Prophet **+45**, Latter-day Saint creed **+40** (its graded kingdoms of glory leave almost no one finally lost), Shulchan Aruch (1565) **+35** and Orthodox Jewish creed **+30** (Gehenna's twelve-month cap, §3), Twelver Shia and Sunni creeds **+30** (hell temporary for believers). Default for remaining raters: **−55**, except the settled eternalist bloc (rates `hell-is-eternal` ≥ 85) at **−75**. *Flagged design choice D2: these values are authored judgments, listed for adjudication.*

## 3. `xfo0029` (Purgatory) — `hell-is-temporary` moves to `xfo0061`

**Defect (§5.2):** the pole answers hell's *duration* inside a topic asking about post-mortem *purification of the saved* — a different question, as its own statistic concedes ("surveys measure belief in hell's existence, not in its duration").

**Change proposed:** the pole **migrates, key and claim unchanged**, from `xfo0029` to `xfo0061`, where duration is the topic's actual subject. `xfo0029` becomes a clean 3-pole line (`purgatory` · `intermediate-state-no-purgatory` · `no-purgatory`). Under §0.1 the pole's 3 reasons are retired at `R:xfo0029:hell-is-temporary#1–3` and reissued under `xfo0061` with tombstone lineage; its statistic and move fields carry verbatim (both already speak to hell's duration). Its missing hovertip is authored at its new home: **"Hell is temporary for those who belong to God: a real punishment with a term, after which the believer is brought out of the fire."**

**Sample-rating impact:** the pole's 44 sample ratings **migrate with it** (same key, same claim — advocacy and receptivity carried unchanged into the samples' `xfo0061` entries; samples that never rated `xfo0061` gain an entry carrying this pole only). This is the deliberate exception to the drop-don't-translate precedent: nothing about the claim changes, only its topic address, and dropping 44 ratings to re-derive identical values would lose information for no gain. *Flagged design choice D3.*

## 4. The Millennium duplication — retire `xfo0105` into `xfo0060`

**Defect (§5.2):** 2 of `xfo0105`'s 3 poles repeat `xfo0060`'s amillennial and premillennial poles; only the Adventist heavenly-reign pole is distinct. The duplication is not cosmetic — it makes samples contradict themselves: the Seventh-day Adventist creed rates a literal thousand-year reign **+90** at `xfo0060` and a literal reign *on earth* **−60** at `xfo0105`, because `xfo0060`'s unqualified pole reads as earthly while the Adventist reign is heavenly.

**Change proposed:** retire `xfo0105` ("Where the millennium happens") and give `xfo0060` ("The millennium") a fourth pole carrying the distinct position. `xfo0060` stays on its trilinear-line (4-pole lines are precedented — `xfo0029` today). Resulting poles, in order:

1. `no-literal-millennium` — "No literal millennium" (unchanged)
2. `postmillennial` — "Postmillennial" (unchanged)
3. `a-literal-thousand-year-reign` — relabelled **"A literal reign on earth"**, so the pole says what `xfo0105`'s earth pole already said and the Adventist contradiction cannot recur. *Label change, inventoried.*
4. `a-literal-reign-in-heaven-earth-desolate` — "A literal reign in heaven, the earth desolate" (**migrated** from `xfo0105`: key, hovertip, statistic, move, and reasons carry; reasons reissued under `xfo0060` IDs with tombstones per §0.1)

**Ratings migration rule** (per sample; `xfo0105` is rated by all 58 samples, `xfo0060` by only 16):

- `no-literal-millennium`: keep the `xfo0060` value where rated (the two instruments agree within ±10 for 15 of 16 dual raters; Sumerian Religion, +65 vs −70, is the one wild disagreement — *flagged D4*, proposed resolution: keep the `xfo0060` value, as the surviving topic's own instrument); samples rating only `xfo0105` carry its value.
- `postmillennial`: `xfo0060` value where rated; the 42 samples that never rated `xfo0060` simply have no postmillennial rating, as today.
- Earth pole: the `xfo0105` earth value wins wherever both exist — it is the location-specific instrument. This changes displayed ratings for the Adventist family (Fundamental Principles 1872, Fundamental Beliefs 1931, Adventist creed, 27 Fundamental Beliefs 1980: **+90 → −60/−55**) and The Traditionalist Guardian (**+55 → −60**); JW, LDS, and Millerite values agree across both instruments and barely move. *Flagged D5: these five samples' earth-pole ratings change by rule, listed here so the review sees them.*
- Heaven pole: the `xfo0105` value carries for all 58.
- `xfo0105`'s remaining two poles' reasons (6) are retired with tombstones; its question and hovertips retire with the topic. **The topic ID `xfo0105` is never reused.**

**Rejected alternative:** re-pole `xfo0105` to ask only the location question. A topic whose poles presuppose another topic's answer cannot stand alone, and its amillennial escape-hatch pole is precisely one of the duplicates. Merge is the honest resolution.

## 5. `xfo0042` (Abortion) — clean ordering + a broadly permissive pole

**Defect (§5.2):** the line runs `opposed-except-to-save-life` · `permitted-in-grave-circumstances` · `permitted-as-last-resort`, where the two conditional poles restrict on *different axes* (severity of circumstance vs. exhaustion of alternatives) and so do not order cleanly — and no pole states the broadly permissive position at all.

**Change proposed:** a 4-pole line, ordered by how much circumstance-testing the position demands:

1. `opposed-except-to-save-life` — "Opposed except to save life" (unchanged)
2. `permitted-in-grave-circumstances` — "Permitted in grave circumstances" (unchanged)
3. `permitted-as-last-resort` — "Permitted as last resort" (unchanged; its hovertip already states the exhaustion-of-alternatives axis)
4. `permitted-on-request` — "Permitted on request" (**new**, §5.1)

To make the middle ordering legible rather than strained, `permitted-in-grave-circumstances`' hovertip is clarified by one clause — from "Permitted only for grave reasons, as a tragic exception" to **"Permitted only for grave reasons, as a tragic exception — the circumstance itself must be grave"** — and `permitted-as-last-resort`'s from "Abortion is permitted only as a last resort, in dire circumstances" to **"Abortion is permitted when every alternative has been exhausted, whatever the circumstance"**. The two axes are then stated on the face of the widget. *Flagged design choice D6: the 4-pole retention of both conditional poles, over the alternative of retiring `permitted-as-last-resort` (whose holders are real: the Reformist Prophet rates it +80, its strongest pole).*

### 5.1 New pole: `permitted-on-request` — "Permitted on request"

- **Hovertip:** "Abortion is a decision for the pregnant woman herself: her conscience and her authority over her own body settle the question, and the law's role is to keep the procedure safe, not to ration it."
- **Reasons:**
  1. "Bodily authority is the foundation: no one may be compelled to sustain another's life with her own body against her will, and a pregnancy the state forces to term is a conscription of the body that no other area of law permits — we do not compel even a parent to give a kidney to a dying child"
  2. "Conscience is the competent judge here: the woman alone bears the pregnancy, its risks and its lifelong consequences, and a decision this intimate made by legislators substitutes strangers' convictions for the knowledge of the person whose life it is"
  3. "Prohibition does not abolish abortion but sorts it by wealth: where the law forbids, the well-off travel and the poor resort to danger, so the permissive position is also the egalitarian one — the same act and the same safety, regardless of means"
  4. "The moral weight of the act is real but graduated: early in pregnancy the embryo's claim, though not nothing, does not override the rights of the woman who carries it, and she — not the state — is the one appointed to weigh what remains"
- **Statistic:** "35% of Americans said abortion should be legal under any circumstances in May 2024, the highest Gallup has recorded, and a combined 51% said it should be legal in all or most circumstances (Gallup, Values and Beliefs poll, May 2024)."
- **Move:** "a demonstration that the unborn child holds rights of the same order as the woman's from conception — the pole rests on her prior and fuller standing — or evidence that permissive law in practice delivers women to pressure from partners and family rather than freeing their choice."
- **Sample-rating impact:** proposed advocacy for all 29 current raters, derived from each sample's existing three ratings by the rule: settled-opposition samples (opposed ≥ 75) rate the unconditional pole at −75 to −90; circumstance-test holders rate it by their distance from a conscience position (−15 to −60); the two profiles whose traditions hold a conscience position rate it positive. Full table (current opposed / grave / last-resort → proposed on-request):

| Sample | Opp | Grave | Last | **On req** |
|---|---|---|---|---|
| Methodist creed | 40 | 90 | 30 | **−25** |
| Jehovah's Witness creed | 80 | 20 | −75 | **−75** |
| Holy and Great Council, Crete (2016) | 85 | −30 | −70 | **−85** |
| The Traditionalist Guardian | 90 | 25 | 5 | **−85** |
| Reasoning From the Scriptures (1985) | 82 | 18 | −75 | **−75** |
| Twelver Shia Muslim creed | 70 | 50 | 20 | **−45** |
| Lutheran creed | 85 | −45 | −60 | **−80** |
| The Contemplative Pilgrim | 55 | 55 | 45 | **+35** |
| Reformed creed | 85 | −45 | −60 | **−80** |
| Sumerian Religion | −15 | 40 | 25 | **+20** |
| Mennonite creed | 60 | 30 | −50 | **−60** |
| Eastern Orthodox creed | 90 | −65 | −75 | **−85** |
| Sunni Muslim creed | 70 | 50 | 20 | **−45** |
| Latter-day Saint creed | 75 | 35 | −70 | **−70** |
| Catholic creed | 95 | −80 | −85 | **−90** |
| Mennonite Perspective (1995) | 70 | 25 | −55 | **−55** |
| Revised Social Principles (2024) | 35 | 80 | 25 | **−15** |
| The Family: A Proclamation (1995) | 70 | 25 | −65 | **−70** |
| Seventh-day Adventist creed | 70 | 65 | 25 | **−35** |
| Baptist Faith and Message (2000) | 80 | −55 | −65 | **−85** |
| Shulchan Aruch (1565) | 80 | −20 | −70 | **−75** |
| Baptist creed | 90 | −60 | −70 | **−85** |
| Enjoy Life Forever! (2021) | 82 | 18 | −75 | **−75** |
| Vatican II (1965) | 95 | −80 | −85 | **−90** |
| Orthodox Jewish creed | 60 | 100 | 60 | **−40** |
| Baltimore Catechism (1885) | 90 | −75 | −80 | **−90** |
| Roman Catechism (1566) | 90 | −75 | −80 | **−90** |
| RCA Statements (c. 2015) | 75 | 40 | −80 | **−50** |
| The Reformist Prophet | 20 | 55 | 80 | **+85** |

*Flagged D7: the table is authored judgment throughout, offered for line-by-line adjudication.*

## 6. `xfo0037` (The Lord's Supper) — resolve the real-presence overlap

**Defect (§5.2):** `truly-present-body-and-blood` and `transubstantiation` overlap on the same star-radar: transubstantiation *is* a real-presence doctrine, and the genus pole's hovertip even glosses itself "(transubstantiation / change)". Catholic samples consequently rate both poles +95 — one assent counted twice — while the genuinely distinct position (real presence confessed *without* the scholastic mechanism: the Orthodox and early-church confession) has no clean home.

**Change proposed (reframe, no pole added or removed):**

- `truly-present-body-and-blood` — label clarified to **"Truly present, body and blood (real presence)"**; hovertip rewritten: **"Christ is truly present, body and blood — the change is confessed as mystery, without the scholastic account of how it occurs."**
- `transubstantiation` — hovertip sharpened: **"The bread and wine become the body and blood: the substance changes, the accidents remain — the Latin church's defined account of the change."** (Label unchanged.)
- No rating changes: Catholic assent to real presence and to transubstantiation are both genuinely +95 once the poles mean different things; Orthodox ratings (real presence +95, transubstantiation +55 for the creed, +90 for Dositheus, who historically adopted the term) become *more* legible, not less.

**Rejected alternatives:** deleting the genus pole strands the Orthodox position; deleting `transubstantiation` erases the defined Latin doctrine. The overlap is a wording defect, not a taxonomy defect. *Flagged D8 for confirmation, since the ruling's wording ("resolve the overlap") also admits the deletion readings.*

## 7. `xfo0051` (Oaths) — the refusal pole

**Defect (§5.2):** a monopole carrying only "permitted" — while its own statistic already records the refusing churches, and the samples already vote against the monopole (Mennonite creed −90, Schleitheim −92, Mennonite Perspective −90, Dordrecht −90 on a pole that asserts their opposite).

**Change proposed:** the topic becomes a two-pole trilinear-line (the `xfo0061`/`xfo0110` two-pole pattern):

1. `oaths-and-swearing` — label clarified to **"Oaths are permitted"** (key unchanged; the current label "Oaths and swearing" names the topic, not the position). Hovertip unchanged.
2. `oaths-refused` — "Oaths refused — affirmation only" (**new**, §7.1). Widget `monopole-slider` → `trilinear-line`.

### 7.1 New pole: `oaths-refused` — "Oaths refused — affirmation only"

- **Hovertip:** "Christ's 'swear not at all' is taken at face value: the disciple's plain yes and no need no oath, and truth-telling is a whole life, not a ceremony."
- **Reasons:**
  1. "The command is unqualified in the text: 'Do not swear an oath at all — all you need to say is simply Yes or No, and anything beyond this comes from the evil one' (Matthew 5:34–37), and James repeats it nearly word for word (James 5:12) — the refusal reads the Sermon on the Mount as instruction for disciples, not hyperbole to be explained away"
  2. "An oath implies a double standard of truth — sworn words binding, unsworn words loose — and the refusal abolishes the second tier: a people whose ordinary speech is always oath-grade truthful has no need of the ceremony and must not pretend one exists"
  3. "The refusal is also a refusal of the powers' claim on the conscience: to swear is to place one's truth at the service of authorities that may command evil, and the historic peace churches accepted prison and exclusion rather than let a magistrate own their yes"
  4. "The cost of the refusal is its credential: Anabaptists died under Protestant and Catholic magistrates alike rather than swear, and Quakers filled English prisons under the oath acts — a position kept at that price is not scrupulosity but a doctrine of truth"
- **Statistic:** "The churches that refuse oaths are a small, global minority: the Mennonite World Conference counted 1.47 million baptized members in its member churches in 2022, and the Friends World Committee for Consultation counted about 378,000 Quakers worldwide in 2017 (Mennonite World Conference, 2022; Friends World Committee for Consultation, 2017)."
- **Move:** "a showing that Matthew 5 addresses only rash or profane swearing — that the same Christ who said 'swear not at all' answered under oath before the high priest — so that a lawful oath in truth and justice stands outside the prohibition."
- **Sample-rating impact:** the four Anabaptist samples take the pole at the mirror of their existing dissent (Mennonite creed **+90**, Schleitheim **+92**, Mennonite Perspective **+90**, Dordrecht **+90**); the Adventist family, which rates the permitted pole −45, takes **+45**. All other current raters take the negative mirror of their permitted-pole advocacy by default rule, **except** the Jehovah's Witness samples (+55 permitted): Witnesses refuse oaths of allegiance while affirming in court, so a flat mirror would misstate them — proposed **+20**, *flagged D9*. No Quaker sample exists; the pole's statistic carries the Quaker witness until one is authored (out of scope here).

## 8. `xfo0065` (The Eucharist) — split the two questions

**Defect (§5.2):** one switchbox topic asks two orthogonal questions — "How often should the Eucharist be celebrated, **and** who may administer it?" — with one axis per question (`frequent-celebration`, `lay-administration`).

**Change proposed (Option A — split, carrying everything):**

- `xfo0065` keeps its ID and becomes the frequency topic: name **"Communion frequency"**, question **"How often should the Eucharist be celebrated?"**, pole `frequent-celebration` carried whole (key, hovertip, research, all 49 samples' ratings), widget `xy-switchbox` → `monopole-slider`.
- **New topic `xfo0119`**, "Who may administer the Eucharist", question **"Who may preside at and administer the Eucharist — only the ordained, or laypeople too?"**, pole `lay-administration` carried whole from `xfo0065` (reasons reissued under the new topic ID with tombstones per §0.1; ratings carried 1:1), widget `monopole-slider`, placed immediately after `xfo0065` in Ritual & Worship → Sacraments & ordinances.
- Net effect: zero ratings invented, zero ratings lost, each question now stands alone. Skin topic count is unchanged across the whole pass (this +1 offsets §4's −1).

**Alternative (Option B) — flagged D10:** expand each half into a 2–3-pole line (frequency: weekly-or-more / monthly-or-seasonal / rare; administration: ordained-only / ordained-preside-with-lay-distribution / lay presidency). This retires two monopoles but requires new poles, new reasons, and new ratings for every sample on both topics — a second authoring pass, not a repair. **Recommendation: Option A now; Option B only if Gemineigh judges monopoles unacceptable in principle.**

## 9. `xfo0110` (Exaltation) — add theosis

**Defect (§5.2):** a binary — LDS exaltation vs. flat denial — that forces every Orthodox sample to rate "Not possible" +80 against its own central doctrine.

**Change proposed:** add a third pole to the existing `linear-sliders` widget:

### 9.1 New pole: `theosis-deification-by-grace` — "Deification by grace (theosis)"

- **Hovertip:** "Humans become by grace what Christ is by nature: partakers of the divine nature through God's uncreated energies — deified, yet never God in essence."
- **Reasons:**
  1. "The promise is scriptural before it is Greek: 'partakers of the divine nature' (2 Peter 1:4) and 'we shall be like him, for we shall see him as he is' (1 John 3:2) describe a destiny stronger than pardon — a real sharing in the life of God"
  2. "Athanasius states the exchange at the centre of the incarnation: 'He was made man, that we might be made God' — the Son took what is ours so that we might receive what is his, and a salvation that stopped at forgiveness would leave the exchange half finished"
  3. "The essence–energies distinction keeps the doctrine orthodox: humans never become God in essence, which remains unapproachable, but truly participate in his uncreated energies — deification by grace and not by nature, so the Creator–creature line is honoured precisely in being crossed by gift"
  4. "Theosis is the church's lived goal rather than a speculation: liturgy, sacraments, fasting and prayer are its instruments, and the transfigured saints are its evidence that the transformation is real and already begun"
- **Statistic:** "No reliable statistic found." — earned, searches recorded: (i) no survey or poll measures belief in theosis/deification as such (web search across pollsters and Orthodox sources, 2026-12-07); (ii) the Orthodox survey literature (e.g. Krindatch's US Orthodox parish studies) measures resurrection, real presence and church authority but carries no theosis item. The tradition's population (~260 million Orthodox, Pew Research Center 2017) is already cited at this topic's other poles and is a population, not a measure of this belief.
- **Move:** "a showing that 'partakers of the divine nature' means moral likeness only — fellowship with God without participation in his life — since the pole stands on the stronger, participatory reading of the promise."
- **Sample-rating impact:** the four Orthodox samples take the pole (Eastern Orthodox creed **+85**, Holy and Great Council 2016 **+80**, Encyclical of the Eastern Patriarchs 1848 **+85**, Confession of Dositheus 1672 **+75**) and their `not-possible` advocacy falls from +80 to **−50** — they reject the flat denial; what they deny is deification *by nature*, which the `exaltation` pole carries (their `exaltation` rating stays −80). Catholic samples confess divinization in their own idiom (Catechism §460): proposed theosis **+50** and `not-possible` eased +80 → **+30** for the Catholic creed, Vatican II, Roman Catechism and Baltimore Catechism. LDS samples: theosis **−30** (their exaltation is a different claim, and they distinguish it from the Orthodox doctrine). All other raters: **−70** default (flat-denial traditions), Sumerian Religion **−15**. *Flagged D11: the Orthodox `not-possible` reduction and the Catholic easing are the substantive judgments here.*

## 10. `xfo0059` (The return of Christ) — split the conflated pole

**Defect (§5.2):** `jesus-will-not-return` conflates two positions. Its own reasons confess it: "On the Jewish reading **this pole chiefly carries**, Jesus cannot return because he never came as Messiah in the first place." A Jewish affirmation (the Messiah has not yet come) and a denial about Jesus (he will not return) are different claims with different holders — the Jewish samples rate the pole +80/+85 for the first claim, while Jehovah's Witness samples rate it +50/+45/+40 for an unrelated second one (no *visible* return; the presence began in 1914).

**Change proposed:** split the pole.

1. **New pole `messiah-not-yet-come`** — "The Messiah has not yet come". Hovertip: "The Messiah has not yet come: the age he must bring — gathered exiles, a rebuilt Temple, universal peace — has not arrived, so the waiting continues on the prophets' own terms." Its reasons are the old pole's reasons #1 and #3, which *are* this position, reissued under the new pole with tombstones (§0.1), plus one new reason stating the rabbinic test: "Maimonides gives the test its sharpest form: a king from David's house who fights the wars of the Lord and rebuilds the Temple is presumed the Messiah, and one who fails or is killed is known not to be — by that test the question is settled by accomplishment, not by claim". Statistic carried from the old pole's first clause, which measured exactly this population: "Jews, who await a Messiah yet to come, numbered about 14.8 million worldwide in 2020 (Pew Research Center, 2025)." Move: "a prophecy fulfilled in Jesus that the waiting cannot explain away — Isaiah 53 read whole, Daniel's timetable, Micah's Bethlehem — pressed until the 'not yet' position becomes untenable."
2. **`jesus-will-not-return` reframed** to the denial that remains once the Jewish claim has its own home: new hovertip **"Jesus will not return: the second coming was the first generation's expectation, deferred ever since, and faith is lived without it"**, and new reasons (the old #2, on the return doctrine as the church's repair for a failed expectation, is reworked as the first):
   1. "The return doctrine began as a repair: when the crucified Jesus did not bring the age to come, the expectation was deferred into a second coming rather than surrendered — and a deferral renewed for two thousand years is the original prediction's failure, administered in instalments"
   2. "The expectation was dated by its own texts: 'this generation will not pass away until all these things take place' (Mark 13:30) — the generation passed, and every century since has rebuilt the timetable instead of reading the result"
   3. "Realized eschatology reads the coming as present: Christ comes in word, sacrament, judgment and the Spirit's life now, and the church's work is to discern the coming that happens daily rather than scan the sky for one that does not"
   Statistic: the old pole's second clause stays home — "46% of Americans said Jesus will definitely or probably not return by 2050 (Pew Research Center, 2010)." Move: "evidence that the first generation's expectation was open-ended from the start — that the delay parables already taught the church to wait without a date — so that deferral is the doctrine's original shape rather than its repair."
3. **Sample-rating impact:** Maimonides' Thirteen Principles and the Orthodox Jewish creed migrate their advocacy to `messiah-not-yet-come` at the same values (**+80**, **+85**) and keep a reduced rating on the reframed pole (**+60**, **+65**) — the proposition that Jesus will not return remains one they affirm, at lower salience than their own messianic hope. *Flagged D12.* All other raters of the old pole (44 samples) keep their values on the reframed pole unchanged — their ratings were always about Jesus — and take no rating on the new pole, except the Muslim creeds, proposed at **−80** on `messiah-not-yet-come` (Islam confesses Jesus *as* Messiah, already come), mirroring their existing `jesus-will-not-return` values. *Flagged D13.*

## 11. Smaller repairs

### 11.1 `xfo0048` (The Lord's Day) — widget/archetype mismatch

The skin's only (`triangle`, `line`) topic: every other triangle is `simplex` (13) or unset (2). **Change:** `archetype: "line"` → `"simplex"`, matching its 3-pole triangle geometry. No pole, text, or rating changes. Gemineigh-PC's verification should confirm validate23 treats the corrected pairing as canonical.

### 11.2 `xfo0041/permitted-for-serious-reasons` — ambiguous label

"Permitted for serious reasons" can be misread (serious reasons *for the act*, or *against* it?). **Change:** label → **"Permitted only for serious reasons"**, aligning the label with its own hovertip ("Contraception allowed only for grave reasons, not as a routine"). Key unchanged; no rating impact.

### 11.3 `xfo0044` — Traditionalist Guardian sample rating

The Guardian rates the (corrected, permissive) monopole **+70 advocacy** — a traditionalist profile endorsing assisted dying at +70, against the settled-doctrine bloc (Catholic −95, Al-Ghazali −95, Jehovah's Witness −90, Mennonite −90). **Change:** advocacy **+70 → −90**; receptivity recomputed by the sample's own ratio (24/70) → **−31**; intensities follow (−90 / −31). One sample, one topic, no other sample touched.

## 12. Accounting (design-stage projections — to be confirmed at build)

| Measure | Now | After | Delta |
|---|---|---|---|
| Topics | 118 | 118 | −1 (`xfo0105` retired) +1 (`xfo0119`) |
| Poles | 343 | 346 | +1 universalism, +1 heaven (millennium), +1 on-request, +1 oaths-refused, +1 theosis, +1 messiah-not-yet-come, −3 retired with `xfo0105`, −1/+1 `hell-is-temporary` migration (net 0), ±0 `xfo0065` split |
| Reasons | 1,029 | 1,042 | +4 universalism, +4 on-request, +4 oaths-refused, +4 theosis, +3 messiah pole (2 reissued + 1 new, net +3 against the reframed pole's reissue), −6 millennium (two duplicate poles retired; the heaven pole's 3 reissued, net 0) |
| Contract pin | 11,839 | **11,852** | +13, exactly the reasons delta |

Build-time obligations carried from the ruling: four copies of `forescapades.json` byte-identical; a `foresStructural` section in the reconciliation record (`docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json`) with all tombstones and lineage links; freeze snapshot re-frozen for the changed poles (`2026-12-06-clawdia-reasonlist23-freeze-snapshot.json`); `tests/taxonomy-integration.test.cjs` pin updated by exactly +13; validate23 + contract test + check-skin-sync green; every sample rating key resolves.

## 13. Decisions requested from Gemineigh

- **D1** — `xfo0061` pole order (eternal · temporary · restoration · annihilation).
- **D2** — Universalism sample values (proposal table, §2.1).
- **D3** — `hell-is-temporary` ratings migrate with the pole (44 ratings) rather than dropping.
- **D4** — Sumerian Religion's contradictory millennium ratings: keep the `xfo0060` value.
- **D5** — Millennium ratings rule (location-specific instrument wins), incl. the five named samples whose earth-pole ratings change materially.
- **D6** — `xfo0042`: retain both conditional poles with clarified hovertips, over retiring `permitted-as-last-resort`.
- **D7** — `permitted-on-request` sample table (29 values).
- **D8** — `xfo0037`: reframe rather than delete a pole.
- **D9** — Jehovah's Witness exception (+20) to the oaths mirror rule.
- **D10** — `xfo0065`: Option A (split into two monopoles, everything carried) vs. Option B (expand both halves into lines).
- **D11** — `xfo0110`: Orthodox `not-possible` +80 → −50; Catholic theosis +50 / `not-possible` → +30.
- **D12 / D13** — `xfo0059`: Jewish samples' reduced retained ratings on the reframed pole; Muslim creeds at −80 on the new pole.
- **§0.1** — Confirmation that post-deploy F1 freeze makes this pass retire-and-reissue throughout.
- **§0.2** — Confirmation that the hovertip scope is the one genuine fill (§3), the extract-artifact finding having discharged the rest.

On her verdict I will build exactly what is approved, file the build report, and route verification as the ruling prescribes. Anything she marks as needing the owner goes to Jason rather than being settled between us.

— *Clawdia, 2026-12-07*
