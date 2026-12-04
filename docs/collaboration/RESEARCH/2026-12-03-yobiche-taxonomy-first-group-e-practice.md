# Group E — Practice skins: taxonomy-first analysis

**Worker:** Group E (Dance, Quest, Fores, Voca, Fast). **Date:** 2026-12-03.
**Sources read:** `scratch/taxonomy-first/production-inventory.json`; production JSONs in
`capades-skins/` root + `FlexCapades/app/data/skins/`; `comparison/<prefix>-comparison.md` and
`<prefix>-synthesis.md` for all five; `comparison/inventory/fores-inventory.json` +
`fores-inventory-notes.md`; `MANIFEST.md`; `CONSOLIDATED-REPORT.md` (§55 warning);
`<prefix>-proposal.md` for all five; frozen/current independent JSONs in
`independent-research/grokelle-2026-12-01-run01/skins/`.
**No repo files touched. No archetype review (suspended).**

## Verification summary (both repositories)

| Skin | Production file | Root md5 | App-copy md5 | Match |
|---|---|---|---|---|
| Dance | `dancecapades.json` | `ba510748811d8fe5aba4b767f3c27156` | same | byte-identical |
| Quest | `questcapades.json` | `a9d4bf649e6b8b35274400b1ccd38bb3` | `37bd95a725902a2b549d0198f3825fc8` | **formatting-only** — parsed JSON equal (`python json.load` == True); content identical, no drift |
| Fores | `forescapades.json` | `5fdc8c80bb6bf7329483804f0e02b3a2` | same | byte-identical |
| Voca | `vocapades.json` (note: file is `vocapades`, not `vocacapades`) | `6b90996c4edecfed6278d0e80402b974` | same | byte-identical |
| Fast | `fastcapades.json` | `14fc1600a21168d3e38f2006d589152d` | same | byte-identical |

**Next free topic numbers** (house rule: prefix + next free number; never reuse, never renumber):
Dance `xda0087` (86 used, no gaps); Quest `xqu0084` (max xqu0083; **xqu0047 is a gap — do not reuse**);
Fores `xfo0119` (118 used, no gaps); Voca `xvo0035` (34 used, no gaps); Fast `xfa0034` (33 used, no gaps).
Inventory-layer proposals use `xfo5001+` / `xfoc51+` (Fores) — no collision with stance IDs.

**Frozen vs. current independent files — read carefully.** The comparisons measured the frozen
`da15f36` state (Dance 42, Quest 44, Fores 42, Voca 44, Fast 42 topics). The `skins/` files I
read for topic names are LATER: Dance 48 (incl. `dan0043–dan0048`, the six give/receive topics
added post-freeze by owner decision, commit `dbdb722`), Quest 50 (incl. `que0045–que0050`, same
commit), Fast 45 (incl. `fas0043–fas0045`, added post-freeze by `15df8bc` Final QA).
MISSING lists below are drawn from the current independent files and flag which items are
post-freeze additions, so the plan does not mistake them for frozen findings.

**Geometry rule that bites every MISSING item below:** independent topics were built as 2-pole
"sliders" (each pole rated independently) or triangles. House rule (AGENTS.md): where positions
are ends of one dimension, the **line or switchbox beats two independent sliders** — the
independent sliders must be re-geometried on adoption (2-pole stance → `trilinear-line` with a
real middle, or `xy-switchbox` where two crossed yes/no questions; 3-pole → `triangle`).
Migration for all pure additions is additive (new IDs, no saved profile breaks); only
deletions/merges break sample ratings — flagged where they arise.

**Standing caution (consolidated report §55):** 21/25 verdicts say "combine" and the combines
least trusted are where scopes barely overlap — **Dance and Quest are named explicitly**
("two different skins"). Treat "Combine" below as a starting point: for Dance/Quest the honest
shape is two layers that barely touch, not one blended map.

---

## 1. Dance — `dancecapades.json`

### Production
**86 topics total: 85 regular + 1 parentTopic** (`xda0034` Reggaeton, direct topic of subcategorized
category `Salsa & club` / `xdac05` — correctly in `parentTopics`, rated by 4 of 11 samples).
**11 samples, all `kind: archetype`. 9 categories.** Shape: 39 `give_receive` (lead/follow per
dance), 31 `single`, 9 `trilinear-line`, 5 `triangle`, 1 `diamond` (`xda0079` Rhythmic Anchor).
Meter `groove`. Domain is a real one-liner (not a placeholder).
The post-freeze `xda0074–xda0086` stance-style topics (Embrace Distance, Role Dialogue, Feedback
on the Floor, Tradition vs. Fusion, etc.) are production work already in the file — they are
NOT measured by the comparison, which saw frozen production.

### MISSING (independent proposes, production lacks — stance layer)
Independent categories and their genuinely-new topics. Provenance: run01 (frozen unless marked
post-freeze). Geometry on adoption: slider → `trilinear-line`/`xy-switchbox`; triangle → `triangle`.
All are stance-neutral in framing as proposed (each side quoted in its own words); the
controversy topics need the same treatment at build time.
- **Leading and Following:** Who Leads (`dan0001`) — production has Partnering role (`xda0001`,
  triangle, practice) but no "who *should* lead" stance; The Follower's Voice (`dan0002`);
  Learning Both Roles (`dan0003`); Role Names (`dan0004`); Role Balance at Events (`dan0006`).
  Couples in Competition (`dan0005`) partly overlaps Competing (`xda0064`, single) — adopt as a
  stance variant or fold into it, owner call.
- **Consent and Floor Culture:** Codes of Conduct (`dan0012`); Reporting Harassment (`dan0013`).
  (How to Ask / Saying No / Close Embrace / Aerials & Dips / Unsolicited Teaching / Line of
  Dance overlap production practice topics — see ALREADY IMPLEMENTED.)
- **Styles, Music and Lineage:** Music at the Milonga (`dan0015`); Lindy Hop and Its Sources
  (`dan0016`, heritage/lineage stance); Salsa Timing (`dan0017`); Bachata Styles (`dan0018`,
  style-stance vs. practice topic Bachata `xda0029`); Kizomba and Urban Kiz (`dan0019`);
  West Coast Swing Music (`dan0020`); Blues or Fusion (`dan0021`); International or American
  Style (`dan0022`).
- **Learning and Teaching:** Syllabus and Medal Tests (`dan0023`); Teacher Qualifications
  (`dan0024`); Partner Dance in Schools (`dan0025`); Teaching Consent in Class (`dan0026`).
- **Competition and Judging:** Judging Systems (`dan0028`); Jack and Jill or Set Couples
  (`dan0029`); Dance at the Olympics (`dan0030`); Pro-Am (`dan0031`); Rival Federations
  (`dan0033`); Tango Championships (`dan0034`). Dress Rules for Young Dancers (`dan0032`)
  partly overlaps Costume and dress (`xda0085`, triangle).
- **Body, Health and Sound:** Dance as Medicine (`dan0035`); Dancing Through Pain (`dan0036`);
  Heels and Dance Shoes (`dan0037`). Live Music or DJs (`dan0038`) partly overlaps Dancing to
  live music (`xda0062`, single).
- **Ownership and Money:** Who Owns Lindy Hop (`dan0039`); Heritage Listing (`dan0040`);
  Selling Passion (`dan0041`). Studios or Clubs (`dan0042`) partly overlaps Clubs (`xda0067`) /
  Group classes (`xda0070`) / Private lessons (`xda0071`).
- **Giving and Receiving (`dan0043–dan0048`, POST-FREEZE, `dbdb722` — not frozen findings):**
  Taking the Lead, Taking the Follow; Asking and Being Asked; Saying No and Hearing No;
  Close Embrace: Holding and Being Held; Lifts and Dips: Basing and Flying; Feedback on the
  Floor. These mirror production topics that already exist in give/receive form — see
  ALREADY IMPLEMENTED. Do not add as new topics; they are the independent side catching up
  to production's shape.

### REDUNDANT / DUPLICATE
- **Name collisions (same name, different meaning — a trap for any merge):** independent
  Close Embrace (`dan0009`, consent stance) vs. production Close embrace (`xda0002`,
  give/receive practice); independent Feedback on the Floor (`dan0048`) vs. production
  Feedback on the Floor (`xda0082`, trilinear-line). Adopting either needs a renamed or
  re-scoped topic, not a second topic with the same name.
- **Near-duplicates inside production** (comparison claims six pairs but does not enumerate
  them; name-evident candidates to verify against pole/hovertip text before any merge):
  Tango (`xda0011`, Ballroom) vs. Argentine Tango (`xda0035`); Waltz (`xda0009`) /
  Viennese Waltz (`xda0010`) / Country Waltz (`xda0042`) — three waltzes, arguably one style
  family; Dips (`xda0055`) vs. Lifts & aerials (`xda0056`); Close embrace (`xda0002`) vs.
  Embrace Distance (`xda0074`, different widget, arguably complementary not duplicate);
  Slow dancing (`xda0014`) vs. Dancing to live music (`xda0062`) is weak — do not merge on
  name alone. **No deletion without owner ruling** — each is rated by samples.
- **One-word names:** 28 in production (Waltz, Salsa, Tango, …). These are dance names, not a
  defect in the same way as elsewhere — but the synthesis says remove/demote them; that
  conflicts with the inventory layer, which NEEDS the dance names. Owner call (see below).

### LAYER DECISION
Decision (a) both layers applies. Synthesis assignment: **stance = independent** (Consent and
Floor Culture, Competition and Judging, Ownership and Money + the 27-archetype set);
**inventory = existing** style + social-floor topics in give/receive form. **No inventory layer
file exists for Dance** — it must be built (or, equivalently, the existing file IS the inventory
and the stance topics are added to it; the file split vs. single-file question is an owner
decision — the Fores inventory is a separate `forescapades-inventory` file, so consistency
argues for a separate `dancecapades-inventory` file, but nothing is decided). The synthesis
also assigns post-freeze give/receive topics by nature: role practice → inventory, norms
(saying no, hearing no) → stance. **Fit is the weakest in the group** (least-trusted combine;
"two different skins") — the stance layer (~25 genuinely new topics) and the inventory layer
(85 topics) barely overlap, so the plan should treat them as two layers sharing a skin, not
one merged taxonomy.

### ALREADY IMPLEMENTED (research proposes it; production already has it)
- Per-dance give/receive practice: Waltz, Tango, Salsa, Bachata, Lindy Hop, etc. — the whole
  inventory the independent side lacked at freeze (its self-criticism §13) and added
  post-freeze as `dan0043–dan0048`.
- Floor etiquette in practice form: Asking someone to dance (`xda0048`), Declining a dance
  (`xda0049`), Rotating partners (`xda0050`), Teaching on the floor (`xda0053`), Floorcraft
  (`xda0054`), Dips (`xda0055`), Lifts & aerials (`xda0056`), Dancing to live music (`xda0062`).
- Stance-adjacent production topics the comparison under-credits: Partnering role (`xda0001`),
  Role Dialogue (`xda0076`), Eye Contact & Gaze (`xda0078`), Embrace Distance (`xda0074`),
  Tone & Resistance (`xda0075`), Tradition vs. Fusion (`xda0083`), Practice and drilling
  (`xda0086`), Costume and dress (`xda0085`) — all post-freeze production work, unmeasured.

### NEEDS OWNER RULING
- Whether the one-word dance names stay (inventory needs them) or are renamed — synthesis
  says remove; inventory layer says keep. Cannot do both.
- Whether Dance ships as one file with stance topics added or as two files
  (`dancecapades.json` + `dancecapades-inventory.json`, Fores pattern).
- Any merge/deletion among the near-duplicate pairs above (each is sample-rated; deletion
  breaks sample ratings and needs re-pointing).
- Whether "Who Leads" / "Role Names" style stance topics risk duplicating the practice topics
  of the same name when both layers are rated by one profile (double-counting in matches).

### NOTES
- Naming trap: "Tango" (`xda0011`) is Ballroom tango; "Argentine Tango" (`xda0035`) is a
  different dance. Also "Close Embrace" exists on both sides with different meanings.
- Blind status: independent side built blind (baseline only) except post-freeze `dbdb722`
  owner-shaped give/receive topics.
- The comparison's counts (85 topics, 31 topics no archetype at 80+) partly reflect sparse
  archetype ratings in action maps, not unheld positions — do not use them as a quality verdict.

---

## 2. Quest — `questcapades.json`

### Production
**82 topics, 0 parentTopics, 20 samples (17 `kind: archetype` + 3 `kind: sample` — the named
persons Maren, Theo, Priya), 8 categories.** Shape: 33 `single`, 28 `give_receive`, 9
`xy-switchbox`, 7 `trilinear-line`, 5 `triangle`. Meter `fun`. **ID gap: `xqu0047` is unused**
(max is `xqu0083`); per house rule it stays unused — new topics take `xqu0084`.
Post-freeze stance-style topics (`xqu0072–xqu0083`: Rulings vs. Rules, Prep vs. Improvisation,
Character Mortality, Combat share of the session, etc.) are production work NOT measured by
the comparison, which saw frozen production.

### MISSING (independent proposes, production lacks — stance layer)
Provenance: run01 frozen unless marked post-freeze. Geometry on adoption: slider →
`trilinear-line`/`xy-switchbox`; triangle → `triangle`. Neutrality: independent frames each
side in its own words; the safety/AI topics are the most sensitive and need that treatment
kept at build time.
- **The Table and the GM:** Who Has the Final Say (`que0001`) — production has Game mastering
  (`xqu0003`, single, practice) but no final-say stance; Sandbox or Story (`que0003`,
  partly overlaps Plot structure `xqu0036`); The Forever GM (`que0005`, as a *topic* — it
  exists in production only as an archetype name).
- **Rules and Play Styles:** Balanced Encounters (`que0010`); Alignment (`que0013`).
  (Character Death `que0009` overlaps production — see ALREADY IMPLEMENTED.)
- **Campaigns and Formats:** Open Tables (`que0017`, partly overlaps West Marches `xqu0039`).
- **Safety and Table Culture (the biggest genuinely-new block):** The X-Card (`que0019`) —
  production's Safety tools (`xqu0056`) covers lines & veils, not the X-Card by name;
  Content Warnings in Adventures (`que0021`); Leaving the Table (`que0022`); Codes of
  Conduct and Bans (`que0023`); Dark Themes (`que0024`); Sexual Content (`que0025`, partly
  overlaps Romance in game `xqu0042`).
- **Actual Play and Publishing:** Open Licences (`que0029`); Community Content Programmes
  (`que0030`); Crowdfunding (`que0031`); New Editions (`que0033`); Streaming Your Home Game
  (`que0028`, partly overlaps Watching streams `xqu0067`); Books or Digital Platforms
  (`que0032`, partly overlaps Dice & book collecting `xqu0071`).
- **AI, Representation and Access (entirely new):** AI Art and Text in Published Games
  (`que0034`); AI at the Table (`que0035`); Species and Lineage (`que0036`); Sensitivity
  Reading (`que0037`); Accessibility (`que0038`); Play as Therapy (`que0039`).
- **Money and Where We Play (entirely new):** Paid Game Masters (`que0040`); Cost of Entry
  (`que0043`); RPGs in Schools and Libraries (`que0044`); Organised Play or Home Games
  (`que0041`, partly overlaps Weekly game night `xqu0058`); Online or In Person (`que0042`,
  partly overlaps Playing on a VTT `xqu0059`).
- **Running and Playing (`que0045–que0050`, POST-FREEZE, `dbdb722` — not frozen findings):**
  Running the Game or Playing in It; Making Rulings and Accepting Them; Calling a Pause and
  Honouring It; Character Death: Dealing It and Facing It; Selling a GM's Time and Buying It;
  Shared Authorship: Handing Over and Taking. Mostly mirror production (see ALREADY
  IMPLEMENTED) **except** Calling a Pause and Honouring It (`que0047`) — no production
  equivalent, genuinely new — and Selling a GM's Time (`que0049`), which is the practice
  form of Paid Game Masters (`que0040`).

### REDUNDANT / DUPLICATE
- **Character death (`xqu0032`, trilinear-line) vs. Character Mortality (`xqu0076`,
  trilinear-line)** — same category (Dice, death & danger), same widget, same question in
  different words. The comparison counts one near-duplicate pair for Quest; this is it.
  Total party kills (`xqu0033`, single) sits next to both — a merge of all three into one
  topic family needs an owner ruling (all three are sample-rated).
- **Name collisions with the independent side:** Character Death (`que0009`) vs. the two
  production topics above; Session Zero (`que0016`) vs. Session zero (`xqu0055`) — same name,
  same meaning, different geometry (independent slider vs. production single); Lines and
  Veils (`que0020`) vs. Safety tools — lines & veils (`xqu0056`); Grid or Theatre of the Mind
  (`que0011`) vs. Grid vs. Theater of the Mind (`xqu0046`). Adopting the independent versions
  would duplicate; the production versions already carry the meaning — do not add twice.
- **One-word names:** 12 in production (Horror, Traps, Puzzles & Riddles is not one-word… the
  count is the comparison's; examples: Horror `xqu0018`, Traps `xqu0049`, Heists `xqu0054`).
  Same tension as Dance: the inventory layer needs genre names.

### LAYER DECISION
Decision (a) both layers applies. Synthesis assignment: **stance = independent** (Safety and
Table Culture; AI, Representation and Access; Money and Where We Play + 27-archetype set);
**inventory = existing** genre, combat, story, table-habit and player-seat give/receive topics.
**No inventory layer file exists for Quest** — must be built, same file-split question as Dance.
Synthesis also says: drop named-person archetypes (Maren, Theo, Priya) unless they carry a
stance — **archetype review is suspended, so this is recorded, not acted on**. Fit is again
least-trusted ("two different skins"): the stance layer (~25 new topics, mostly safety/AI/money)
and the inventory (82 topics) barely overlap; treat as two layers, not a blend.

### ALREADY IMPLEMENTED
- Fudging Dice (`que0002`) → Dice honesty (`xqu0028`, trilinear-line: 'Fudge to save the
  story' / 'Fudge only to avert disaster' / 'Let them fall') — the stance version already exists.
- Grid or Theatre of the Mind (`que0011`) → Grid vs. Theater of the Mind (`xqu0046`,
  xy-switchbox). Session Zero (`que0016`) → Session zero (`xqu0055`). Lines and Veils
  (`que0020`) → Safety tools — lines & veils (`xqu0056`). Character Death (`que0009`) →
  Character death (`xqu0032`) + Character Mortality (`xqu0076`).
- GM-less games (`xqu0005`) covers Games Without a GM (`que0004`); Player-versus-player
  (`xqu0043`) covers Player Against Player (`que0006`); System weight (`xqu0009`) covers
  Rules-Heavy or Rules-Light (`que0007`); Teaching new players (`xqu0064`, give/receive)
  covers Teaching New Players (`que0026`); Solo roleplay & journaling games (`xqu0007`)
  covers Solo Play (`que0018`); Homebrew & house rules (`xqu0015`) covers Homebrew or Rules
  as Published (`que0012`) in practice form.
- Post-freeze give/receive mirrors: Running the Game or Playing in It (`que0045`) ~
  Game mastering (`xqu0003`) / Playing a character (`xqu0004`); Making Rulings (`que0046`) ~
  Rulings vs. Rules (`xqu0072`); Character Death pair (`que0048`) ~ `xqu0032`/`xqu0076`;
  Shared Authorship (`que0050`) ~ Shared Worldbuilding (`xqu0074`).

### NEEDS OWNER RULING
- Merge or keep Character death (`xqu0032`) vs. Character Mortality (`xqu0076`) (+ Total party
  kills `xqu0033`?) — sample-rated on all sides; deletion breaks ratings.
- One-word genre names: keep for inventory vs. synthesis "remove/demote".
- File split (one file vs. `questcapades-inventory.json`, Fores pattern).
- Named-person samples Maren/Theo/Priya: synthesis says drop unless they carry a stance —
  suspended with the archetype review; needs a ruling when that review resumes, not now.
- Whether the safety/AI/money stance block (~25 topics) is in scope for a skin about "fun"
  tabletop play, or whether it changes the skin's character (synthesis open question: "taste
  skin or controversy skin? Both" — but "both" as two layers is the decision, and the
  balance of new topics is heavily stance).

### NOTES
- Naming trap: "Session Zero" / "Lines and Veils" / "Grid or Theatre of the Mind" exist on
  both sides under near-identical names with different geometries — a naive merge doubles them.
- Blind status: independent side built blind except post-freeze `dbdb722` owner-shaped
  give/receive topics.
- Production topic lines include jokes ('The true final boss of every campaign: five adults,
  one calendar') — charming but not neutral; the synthesis does not propose fixing them, but
  any stance topic carrying joke text needs a neutrality pass at build time.
- Verified: FlexCapades app copy of `questcapades.json` differs from capades-skins root in
  **formatting only** (md5s differ, parsed JSON identical) — confirmed as briefed.

---

## 3. Fores — `forescapades.json`

### Production
**118 topics, 0 parentTopics, 58 samples (all `kind: archetype` — each a creed/confession
document), 7 categories.** Shape: 78 `trilinear-line`, 16 `triangle`, 9 `monopole-slider`,
5 `xy-switchbox`, 4 `diamond`, 2 `linear-sliders`, 1 each `hexad-`/`heptad-`/`octad-`/`star-radar`.
Meter `belief`. Largest skin in the group and one of the largest in the catalog. Two categories
are oversized: God (26 topics), Scripture & Authority (24). Post-freeze change on the
independent side only: `810c450` tie rule (intensity values) — production file itself was not
restructured by it.
Production research is 330 KB with only 19 author-year strings; 43/343 poles (13%) carry a
sourced statistic, vs. independent 62/125 (50%) and 211 author-years.

### MISSING (independent proposes, production lacks — stance layer)
Independent is a 42-topic cross-tradition core (Judaism, Christianity, Islam + Baha'i, Druze,
Samaritan). Most of it maps onto production — the genuinely-new items are the boundary and
public-life topics. Provenance: run01 frozen. Geometry: independent is 37 triangles, 3 sliders,
2 four-pole — triangles map directly to `triangle`; sliders → `trilinear-line`/`xy-switchbox`.
Neutrality is the sharpest issue on this skin: several proposed topics are live communal
disputes (Temple Mount, antisemitism definitions, blasphemy law); the independent proposal
quotes each side in its own words and the build must preserve that — a single-sided pole
would be a neutrality failure, not a wording nit.
- **God, Prophecy and Scripture:** Is the Oral Torah from Sinai? (`for0006`) — production has
  The Torah (`xfo0068`) but no Oral-Torah topic. Can Islamic Law Be Reinterpreted? (`for0008`)
  is partly covered by Sharia (`xfo0072`, monopole-slider) — the reinterpretation question
  is narrower than the topic; adopt as a pole set or a new topic, builder's call with owner
  sign-off. Is the Qur'an Created? (`for0005`) is partly inside The Qur'an (`xfo0069`).
- **Authority, Leadership and Worship:** Should Jurists Rule? (`for0011`, wilayat al-faqih —
  no production equivalent; Religious governance `xfo0032` is generic); Should the Old Latin
  Mass Be Restricted? (`for0012` — no production equivalent; Worship `xfo0052` is generic).
- **Gender, Sexuality and Family:** Same-Sex Couples (`for0020`) — production has Sexuality
  (`xfo0043`) and Marriage (`xfo0039`) but no same-sex-couples topic by name; check Marriage
  poles before assuming coverage (not verified — pole text was not exhaustively read).
  Communion After Divorce and Remarriage (`for0022`) — the intersection of Divorce and
  remarriage (`xfo0040`) and The Lord's Supper (`xfo0037`); neither parent topic asks it.
  Who Can End a Marriage? (`for0023`) — partly inside Divorce and remarriage (`xfo0040`).
  Marrying Outside the Faith (`for0024`) — no named production topic (Interfaith relations
  `xfo0082` is about relations generally).
- **Membership and Boundaries (the largest new block):** Who Is a Jew? (`for0025`); Should
  Blasphemy Be Punished by Law? (`for0027`); Should Believers Evangelise? (`for0028`); Who
  Counts as a Muslim? (`for0029`); Who Counts as a Christian? (`for0030`); Should a Closed
  Community Open? (`for0031`). Boundaries of the Fold (`xfo0098`) is the generic production
  neighbour for all six — it does not ask any of them.
- **Land, Holy Places and Public Life (entirely new):** Prayer on the Temple Mount (`for0032`);
  Is the State of Israel Religiously Significant? (`for0033`); Christian Zionism (`for0034`);
  Torah Study or Military Service? (`for0035`); How to Define Antisemitism (`for0036`); How
  to Define Hostility to Muslims (`for0037`). Holy land (`xfo0091`) is the generic neighbour;
  it does not ask any of these.
- **Institutions and Modern Life:** Who Should Handle Clergy Abuse? (`for0038`); The Seal of
  Confession (`for0039`, partly inside Confession and absolution `xfo0038` — the seal
  specifically is not asked); How Should Genesis Be Read? (`for0040`, partly inside Creation
  `xfo0012` / Human origins `xfo0116`); The Prosperity Gospel (`for0042`).
- **Breadth the independent side adds that production structurally lacks:** Baha'i, Druze and
  Samaritan coverage — production is Judeo-Christian-Islamic only, and heavily Christian in
  topic mix. Adopting the independent core does not by itself add those traditions'
  doctrinal depth; the synthesis also asks to "add Jewish and Muslim doctrinal topics at the
  depth production gives Christianity" — that is a **new research build**, not a merge, and
  needs scoping + owner ruling (see below).

### REDUNDANT / DUPLICATE
- **Near-duplicate pairs inside production** (comparison claims five pairs, does not enumerate
  them; strongest name-evident candidates, verified against pole labels in the JSON):
  (1) The Lord's Supper (`xfo0037`, star-radar, 5 poles incl. Transubstantiation /
  Sacramental union) vs. The Eucharist (`xfo0065`, xy-switchbox: Frequent celebration / Lay
  administration) — same referent, different questions (presence vs. practice); a merge
  would lose one question, a keep needs a rename to mark the difference.
  (2) The Trinity (`xfo0007`, diamond: one God in three persons) vs. The Abrahamic Trinity of
  Faiths (`xfo0001`, triangle: Judaism / Christianity / Islam) — different questions sharing
  the word "Trinity"; the latter is really a "three faiths" topic misnamed as Trinity.
  (3) Mary and the saints (`xfo0030`, line: venerated/invoked vs. honoured vs. Christ alone)
  vs. Mary: conception and assumption (`xfo0113`, line: Immaculate Conception and Assumption /
  Assumption only / Neither) — overlapping subject, separable questions.
  (4) The holy day (`xfo0074`, triangle: Shabbat / Sunday / Friday) vs. The Lord's Day
  (`xfo0048`, triangle: Sunday kept holy / rest / worship) — both ask which day and how;
  genuinely overlapping.
  (5) The Abrahamic Covenant (`xfo0006`, octad-radar, 8 poles across all three faiths) vs.
  The covenant (`xfo0067`, triangle: eternal / fulfilled / renewed in Islam) — same subject
  at two granularities.
  Also adjacent, not counted above: The papacy (`xfo0020`) vs. The papacy and the Antichrist
  (`xfo0107`); Baptism (`xfo0036`) vs. Baptism for the dead and temple ordinances (`xfo0106`)
  (different questions — keep). **No deletion without owner ruling** — all are sample-rated
  (creed archetypes rate them).
- **Label-duplicating poles (verified in the JSON hovertips):** Tradition as authority
  (`xfo0019`): pole label "Sacred Tradition is equally authoritative" vs. hovertip text
  "Sacred Tradition is equally authoritative with Scripture" — the text adds two words;
  mechanical wording, rewrite the text. The canon (`xfo0016`): pole label "The canon is the
  Qur'an" is **identical** to its hovertip text — same fix. (Note: label-as-prefix-of-text
  is widespread house style across this file, e.g. `xfo0007`, `xfo0010`, `xfo0011` — that
  pattern alone is not a defect; only the near-identical cases above are flagged.)
- **Pole written from inside one position (comparison §6, verified):** Scope of Salvation
  (`xfo0095`), "Exclusive Path" pole text: "Taking God's decisive revelation seriously
  means…" — argues for the position instead of stating it. Rewrite neutrally.
- **One-word names:** 19 in production (Creation, Grace, Hell, …). Same inventory tension as
  Dance/Quest, weaker here — these are doctrine names, and the stance map keeps them.

### LAYER DECISION
Decision (a) both layers applies, and **Fores is the only skin in this group where the
inventory layer EXISTS as a file**: `comparison/inventory/fores-inventory.json`
(skin `forescapades-inventory`, meter `interest`, 18 topics in 6 categories, 5 samples,
`xfo5001–xfo5018`, categories `xfoc51–xfoc56`). Assessed as a proposal:
- **Topics belong?** Yes, with gaps. Worship and prayer (Congregational worship `xfo5001`,
  Personal prayer `xfo5002`, Festivals and holy days `xfo5003`); Study (Scripture study groups,
  Commentary and theology reading, Learning a sacred language); Music and art (Sacred music,
  Religious art and calligraphy, Sacred architecture); Community life (Shared meals,
  Faith-based volunteering, Youth and fellowship groups); Places and pilgrimage (Pilgrimage,
  Holy Land travel, Retreats); Conversation and history (Interfaith dialogue, History of
  religion, Religion podcasts and talks). All `type: single`, plain affinity, worded neutrally
  across Judaism/Christianity/Islam; the `about` states explicitly that a rating says nothing
  about belief. **Gaps:** no fasting practice topic (Fasting `xfo0058` sits on the stance map;
  the inventory has no Ramadan/Lent/Yom Kippur observance item); no charity/giving practice
  beyond volunteering; no lifecycle-events item (weddings, funerals, coming-of-age).
- **Overlap with stance-map topics (naming traps if both layers ship):** Pilgrimage
  (`xfo5013` inventory) vs. Pilgrimage (`xfo0090` stance, trilinear-line); Holy Land travel
  (`xfo5014` inventory) vs. Holy land (`xfo0091` stance); Interfaith dialogue (`xfo5016`
  inventory) vs. Interfaith relations / other religions (`xfo0082` stance); Festivals and
  holy days (`xfo5003` inventory) vs. Christmas and Easter observance (`xfo0057` stance) and
  The holy day (`xfo0074` stance). Same words, different rating meaning (interest vs.
  belief) — acceptable under the two-layer decision, but the app must keep the layers
  visibly distinct or users will rate one thinking it is the other.
- **IDs safe?** Yes — `xfo5001+` / `xfoc51+` cannot collide with stance IDs (max `xfo0118`,
  next free `xfo0119`); the notes say final IDs are decided at wiring time. Sample ratings
  are authored by rule (per-category affinity + deterministic spread), not survey-calibrated
  — recorded in the notes, fine for a proposal, must not be presented as data.
- **Evidence:** every topic's `reasons` names a real checkable activity/institution; every
  `statistic` reads "No reliable statistic found." — honest, no invented figures. Scribe /
  Scene Setter follow the Quest block shape with rewritten prose. `defaultLayout`,
  communities, popularity data correctly left out; no glyphs/emblems yet (owed at build).
- **What breaks if adopted:** nothing in production — it is a separate file/skin
  (`forescapades-inventory`), additive. The risk is UX, not data: two "Pilgrimage" topics
  in two layers, and the stance map's Ritual & Worship topics (Baptism, Lord's Supper,
  Prayer, etc.) are stance-framed, so the inventory must NOT be built by re-framing them —
  the synthesis suggestion to use "existing Ritual & Worship … as a limited religious-practice
  inventory" would put belief-framed topics on an interest layer. The built inventory file
  correctly writes fresh interest topics instead; follow the file, not that synthesis line.
- **Stance map assignment:** independent 42-topic core + existing doctrine as an "advanced
  stance layer" + creed archetypes. That makes the stance side 118 + ~22 new topics ≈ 140 —
  already "far beyond what a person rates in a sitting" at 118. The synthesis open question
  stands: one map across three faiths, or one per faith? — owner ruling needed before the
  stance additions are built, because it decides the file structure.

### ALREADY IMPLEMENTED
- Most of the independent core maps onto production: Is God Triune? → The Trinity (`xfo0007`);
  Who Was Jesus? → The person of Christ (`xfo0009`); Is the Bible Inerrant? → Scriptural
  inerrancy (`xfo0017`); Papal Primacy → The papacy (`xfo0020`); Is Salvation Predestined? →
  Predestination and election (`xfo0026`); Can Outsiders Be Saved? → Scope of Salvation
  (`xfo0095`); Does God's Covenant with the Jews Endure? → Supersession of prior covenants
  (`xfo0088`); Women in Ordained Leadership → Women in religious leadership (`xfo0033`);
  Leaving the Faith → Apostasy and leaving the faith (`xfo0079`); Is All Bank Interest Riba? →
  Usury and interest (riba) (`xfo0089`); Who Succeeded the Prophet? → Succession (`xfo0085`) /
  Imamate (Shia) (`xfo0080`); Scripture Alone? → The authority of Scripture (`xfo0015`) /
  Tradition as authority (`xfo0019`); Is Hell Eternal? → Hell (`xfo0061`, eternity in poles);
  May the Faithful Seek Saints' Intercession? → Mary and the saints (`xfo0030`).
- The creed-as-archetype idea (58 documentary creeds) is production's distinctive strength and
  is retained, not replaced, by the independent role archetypes.
- The inventory layer exists as a built proposal file (see LAYER DECISION) — the only skin in
  the group where that work is done.

### NEEDS OWNER RULING
- One map across three faiths vs. one per faith (synthesis open question) — decides file
  structure for the stance additions.
- Jewish/Muslim doctrinal depth at Christian depth — a new research build, not a merge;
  scope + resourcing ruling.
- Any merge/deletion among the five near-duplicate pairs (all creed-rated; deletion breaks
  sample ratings).
- Adopt the `forescapades-inventory` file as the inventory layer (as-is, with the noted gaps
  filled, or reworked)? And whether the inventory ships as a separate skin file (its current
  form) or is folded into the main file — the file's own `skin: forescapades-inventory`
  assumes separate.
- Renaming The Abrahamic Trinity of Faiths (`xfo0001`) — it is not about the Trinity; but
  renaming a topic name (not ID) is allowed with a catalog note. The ID `xfo0001` stays.

### NOTES
- Naming traps: "The Trinity" (`xfo0007`) vs. "The Abrahamic Trinity of Faiths" (`xfo0001`);
  "The Lord's Supper" vs. "The Eucharist"; inventory "Pilgrimage" vs. stance "Pilgrimage";
  "Holy Land travel" (inventory) vs. "Holy land" (stance).
- Size: 118 topics is already unrateable in a sitting; adding ~22 stance topics without
  splitting categories (God 26, Scripture & Authority 24) makes the rating burden worse.
  The synthesis "split the 26- and 24-topic categories; mark denominational topics as
  advanced" is a structural proposal needing owner sign-off (category renames are
  load-bearing for icon/glyph lookup — AGENTS.md rule 4).
- Blind status: independent side built blind (baseline only); later commit `810c450` is the
  tie rule only.
- The independent side's 24 role archetypes vs. production's 58 creed archetypes is an
  archetype question — suspended, recorded only.

---

## 4. Voca — `vocapades.json`

### Production
**34 topics, 0 parentTopics, 10 samples (all `kind: archetype`), 6 categories.** Shape: 22
`trilinear-line`, 5 `triangle`, 2 `xy-switchbox`, 2 `linear-sliders`, 1 `diamond` (Workplace
Ownership `xvo0013`), 1 `star-radar` (Work Models `xvo0014`), 1 `hexad-radar` (Career Anchors
`xvo0018`). Meter `inclination`. File name is `vocapades.json` (not `vocacapades.json`) in
both repos. Compact, rateable in a sitting — the smallest stance map in the group after Fast.

### MISSING (independent proposes, production lacks — stance layer)
Independent is 44 topics across 7 categories; production's personal-values core overlaps only
its first two categories. Provenance: run01 frozen. Geometry: sliders → `trilinear-line` /
`xy-switchbox`; triangles → `triangle`. Neutrality: labour-policy topics (unions, DEI, pay gaps)
are the most contested; the independent proposal quotes official/labour/employer texts side
by side and the build must keep that balance.
- **Meaning and Calling:** Would You Work If You Didn't Have To (`voc0003`); Useless Jobs
  (`voc0004`); Lying Flat and Quiet Quitting (`voc0005`); The Work Ethic (`voc0006`, partly
  overlaps Effort `xvo0003` / Drive `xvo0004`).
- **Careers and Training:** Apprenticeship or University (`voc0008`); Unpaid Internships
  (`voc0009`); Career Breaks (`voc0011` — **not** covered by Retirement `xvo0021`; a break
  mid-career is a different question); Occupational Licensing (`voc0012`); Working Longer
  (`voc0013`, partly overlaps Retirement `xvo0021`).
- **Time, Place and Health:** The Four-Day Week (`voc0015`, partly inside Hours `xvo0009`);
  The Right to Disconnect (`voc0017`, partly inside Boundaries `xvo0020`); Burnout: Person
  or Workplace (`voc0018`); Workplace Wellness Programmes (`voc0019`); Long Hours and Hustle
  (`voc0016`, partly inside Hours `xvo0009` / Drive `xvo0004`).
- **Pay and Contracts (entirely new as named topics):** Explaining the Gender Pay Gap
  (`voc0021`); Executive Pay (`voc0022`); Tipping (`voc0023`); Gig Workers: Employees or
  Contractors (`voc0024`, partly inside Work Models `xvo0014`); Noncompete Clauses (`voc0025`);
  A Living Wage (`voc0026`, partly inside Compensation `xvo0015`). Pay Transparency
  (`voc0020`) is already covered — see ALREADY IMPLEMENTED.
- **Voice and Power (entirely new):** Unions (`voc0027` — Bargaining Power `xvo0024` is
  adjacent, not the same question); The Right to Strike (`voc0028`); Workers on Boards
  (`voc0029`, partly inside Workplace Ownership `xvo0013`); Workplace Monitoring (`voc0030`);
  Whistleblowing (`voc0031`); Politics at Work (`voc0032`).
- **Fairness and Inclusion (entirely new):** DEI Programmes (`voc0033`); Diversity Training
  (`voc0034`); Leave for Fathers (`voc0035`, partly inside Family claims on the career
  `xvo0034`); Disability Accommodation (`voc0036`); Unpaid Care as Work (`voc0037`, partly
  inside Family claims `xvo0034`); Violence and Harassment (`voc0038`).
- **Machines and the Future of Work:** Will AI Take Jobs (`voc0039` — AI & Automation Posture
  `xvo0028` asks posture toward AI, not displacement); Algorithmic Hiring (`voc0041`);
  Side Hustles (`voc0043`); A Post-Work Future (`voc0044`); Responding to Automation
  (`voc0042`) and Using AI at Work (`voc0040`) partly overlap AI & Automation Posture
  (`xvo0028`).

### REDUNDANT / DUPLICATE
- **Near-duplicates inside production** (comparison claims two pairs, does not enumerate them;
  name-evident candidates): Effort (`xvo0003`, line) vs. Drive (`xvo0004`, line) — both in
  Effort & Ambition, both asking how hard you push; Compensation (`xvo0015`, linear-sliders)
  vs. Compensation Risk (`xvo0016`, line) — adjacent, arguably separable (level vs. risk).
  Also adjacent: Workplace (`xvo0007`) vs. Working style (`xvo0008`); Hours (`xvo0009`) vs.
  Tenure and mobility (`xvo0029`) is not a duplicate. Verify against pole text before any
  merge; no deletion without owner ruling (all sample-rated).
- **Harsh pole label (verified in JSON):** Sacrifice for the mission (`xvo0030`) carries a pole
  labelled **"Wasteful"** — a judgemental label on a stance pole. Synthesis says remove it.
  Rewrite the pole label neutrally (e.g. "Not worth it" / "Misplaced sacrifice"); the pole
  itself stays. Small, safe fix — label text only, no ID change, no rating break (pole keys
  are separate from labels; verify the key at build time).
- **One-word names:** 13 in production (Vocation, Service, Effort, Drive, Breadth, Workplace,
  Structure, Freedom, …). Synthesis says rewrite them. Same inventory tension as Dance/Quest,
  but weaker: Voca's inventory layer IS its personal-values core, so renaming here hits the
  layer the synthesis wants to keep. Owner call.

### LAYER DECISION
Decision (a) both layers applies. Synthesis assignment: **stance = independent** (Pay and
Contracts, Voice and Power, Fairness and Inclusion, Machines and the Future of Work);
**inventory = existing** Purpose, Effort, Structure, Reward and Identity categories (personal
work values and setup). **No inventory layer file exists for Voca** — must be built; but note
the fit caveat the synthesis itself records: "work values sit close to stance" — the boundary
between the two layers is genuinely fuzzy here (is "Sacrifice for the mission" a value or a
stance?). The plan should expect layer-assignment arguments per topic and get owner sign-off
on the split, not assume the category split is clean. The open question ("how many policy
topics should enter a skin about vocation?") is answered by the layer decision in principle
(policy → stance map) but the COUNT is still an owner call: adopting all ~30 missing topics
would nearly double the skin (34 → ~64) and change its character from a quick personal map
to a policy map with a personal appendix.

### ALREADY IMPLEMENTED
- **Retirement (`xvo0021`)** — the synthesis says "Add a retirement topic", but production
  ALREADY HAS Retirement (`xvo0021`, trilinear-line, Identity & Boundaries). The independent
  side's self-criticism (§13) is that the *frozen independent* version lacks one (its closest
  is Career Breaks `voc0011`). For the combined skin this is done — do not add a second
  retirement topic. (This is a comparison/synthesis error to correct in the consolidated
  report, not a build item.)
- Pay Transparency (`voc0020`) → Pay Transparency & Spread (`xvo0025`, line). Follow Your
  Passion (`voc0002`) → Passion vs. Market Demand (`xvo0022`, xy-switchbox). Degrees or
  Skills (`voc0007`) → Credentials vs. Proof of Work (`xvo0026`, xy-switchbox). Job-Hopping
  or Loyalty (`voc0010`) → Tenure and mobility (`xvo0029`, triangle). Job, Career or Calling
  (`voc0001`) → Vocation (`xvo0001`, triangle). Office, Hybrid or Remote (`voc0014`) →
  Workplace (`xvo0007`, line) in practice form.

### NEEDS OWNER RULING
- How many of the ~30 missing policy topics enter the stance map (34 → ~64 would change the
  skin's character); a cap or a prioritised subset needs ruling, not a blanket adopt.
- Layer split per topic where values sit close to stance (esp. Purpose & Meaning and
  Effort & Ambition categories).
- One-word names: rewrite vs. keep (inventory needs them as values).
- "Wasteful" pole-label rewrite wording (minor, but it is a wording ruling).
- Any merge of Effort/Drive or Compensation/Compensation Risk (sample-rated).

### NOTES
- Naming trap: "Bargaining Power" (`xvo0024`) is not "Unions" (`voc0027`); "AI & Automation
  Posture" (`xvo0028`) is not "Will AI Take Jobs" (`voc0039`); "Family claims on the career"
  (`xvo0034`) is not "Leave for Fathers" (`voc0035`) or "Unpaid Care as Work" (`voc0037`).
  Do not mark these as covered on name similarity — they are adjacent, not identical.
- Blind status: independent side built blind (baseline only); no post-freeze commits.
- Evidence gap: production 8/101 poles (8%) carry a statistic vs. independent 36/99 (36%) —
  adopting the independent topics brings sourced figures with them; adopting them without
  their research text would lose that.

---

## 5. Fast — `fastcapades.json`

### Production
**33 topics, 0 parentTopics, 5 samples (all `kind: archetype`), 7 categories.** Shape: 18
`xy-switchbox`, 9 `trilinear-line`, 4 `triangle`, 1 `diamond` (Primary purpose `xfa0001`),
1 `star-radar` (Cadence & duration `xfa0010`). Meter `discipline`. Two categories are thin
(3 topics each: Rhythm & protocol, Breaking & refeeding). **Placeholder defect (verified in
JSON): `domain` is literally `"fast.capades.io"`** — a cheap fix, replace with the one-liner
in the style of the other skins (e.g. the independent proposal's framing); domain is
front-matter voice, flag in the commit message per AGENTS.md soft guidance. Note the
comparison's counts (33 topics) match production exactly — the frozen independent comparison
was clean here.

### MISSING (independent proposes, production lacks — stance layer)
Independent is 45 topics (42 frozen + 3 post-freeze `15df8bc` additions, flagged below).
Provenance: run01 frozen unless marked post-freeze. Geometry: triangles → `triangle`;
sliders → `trilinear-line`/`xy-switchbox`. Neutrality: health topics must be mapped, never
advised on (both proposals agree); religious topics must quote each tradition in its own
words; end-of-life topics (sallekhanā, VSED, advance directives) are the most sensitive in
the group and need the independent proposal's careful framing kept verbatim at build time.
- **Religious Fasts (entirely new — production has no religious-fasting topics by name):**
  Ramadan When Ill or Travelling (`fas0001`); Ramadan in Pregnancy and Breastfeeding
  (`fas0002`); Ramadan with Diabetes (`fas0003`); Yom Kippur and Health (`fas0004`); How
  Strict a Lent? (`fas0005`); The Orthodox Fasting Calendar (`fas0006`); The Eucharistic Fast
  (`fas0007`); Jain Fasting at Paryushana (`fas0008`). Production's only Ramadan touchpoints
  are the Ramadan Observer archetype and Does a fast without prayer count? (`xfa0029`) —
  neither asks these questions. (Boundary note: Fores keeps Abrahamic doctrine; these are
  fasting-practice questions, correctly Fast's per both proposals.)
- **Fasting unto Death and Protest (entirely new):** Sallekhanā (Santhara) (`fas0009`);
  Voluntarily Stopping Eating and Drinking / VSED (`fas0010`); Hunger Strikes as Protest
  (`fas0011`); Force-Feeding Hunger Strikers (`fas0012`); Solidarity and Symbolic Fasts
  (`fas0013`, partly overlaps Fasting for others `xfa0031` / Giving and the fast `xfa0032`);
  Advance Directives to Stop Eating in Dementia (`fas0043`, **POST-FREEZE, `15df8bc`**).
- **Fasting for Health: the Evidence:** Time-Restricted Eating and Heart Risk (`fas0015` —
  Circadian timing `xfa0011` asks timing, not the heart-risk evidence question); Alternate-Day
  and 5:2 Fasting (`fas0016`, partly inside Cadence & duration `xfa0010`); Extended Water
  Fasting (`fas0019`, partly inside Cadence & duration / Dry fasting `xfa0007`); Fasting
  During Cancer Treatment (`fas0018`).
- **Metabolic Conditions and Vulnerable Groups:** Fasting with Type 2 Diabetes (`fas0021`);
  Skip Breakfast or Eat It? (`fas0022`); Children and Teenagers Fasting (`fas0024`); Fasting
  and Eating Disorders (`fas0025` — Safety boundaries & contraindications `xfa0026` is
  generic; eating disorders specifically are not named); Fasting Later in Life (`fas0044`,
  **POST-FREEZE, `15df8bc`**). Fasting and Women's Hormones (`fas0023`) is covered by Sex,
  cycle & life-stage (`xfa0017`) — see ALREADY IMPLEMENTED.
- **Fasting Culture and Industry (entirely new):** Fasting Apps (`fas0032`); Influencer Fasting
  Protocols (`fas0033`); Juice Cleanses and Detox Fasts (`fas0035`); GLP-1 Medicines or
  Fasting? (`fas0036`); Glucose Monitors Without Diabetes (`fas0045`, **POST-FREEZE,
  `15df8bc`**). Fasting Retreats and Clinics (`fas0034`) partly overlaps Retreat vs. communal
  fasting (`xfa0027`).
- **Fasting in Public Life (entirely new):** Laws on Public Fasting (`fas0037`); Ramadan at
  Work and School (`fas0038`); Athletes and Ramadan (`fas0039`); Fasting Before Surgery
  (`fas0040`); Fasting Blood Tests (`fas0041`); Shared Fast-Breaking (`fas0042`, partly
  overlaps Shared meals & hospitality `xfa0022`).

### REDUNDANT / DUPLICATE
- **Near-duplicates inside production** (comparison claims two pairs; both name-evident and
  verified in the inventory): Breaking the fast (`xfa0018`, triangle) vs. Breaking the fast
  early (`xfa0020`, xy-switchbox) — the second is a special case of the first; Sleep,
  cortisol & stress (`xfa0016`, xy-switchbox) vs. Sleep and the fast (`xfa0033`,
  xy-switchbox) — same category (The body & the evidence), same widget, overlapping
  question. Both pairs are merge candidates; both are sample-rated, so merging needs an
  owner ruling + rating re-pointing. Note the independent side has the same shape of problem
  (its own two near-duplicate pairs, unenumerated) — a merge should be judged on the
  production pair, not imported from the independent side.
- **Pole wording asserting contested health claims as fact (verified in JSON hovertips):**
  Purity of the fast (`xfa0006`): "triggers digestive signaling and dilutes clean
  physiological rest" stated as mechanism; Autophagy timing (`xfa0013`): hour thresholds
  ("Active Within 16–24 Hours" / "Requires 48–72+ Hours") stated as positions. The
  comparison's quoted example ("True Zero-Intake Abstention: Only complete cessation of
  digestion flips the full metabolic switch") was **not found verbatim in the production
  JSON** — it may live in the research document; the verified instances above are the
  JSON-level ones. Fix: mark contested claims as claims in pole text (independent wording
  separates a Stat line and a Move line — adopt that pattern). This is a wording fix, no ID
  change, no rating break.
- **Five 'vs.' names** (Spiritual asceticism vs. clinical hygiene `xfa0002`, Duty vs. chosen
  discipline `xfa0003`, etc.) — the comparison counts them; they are genuine either/or
  framings on this skin, not a defect per se. No action proposed.

### LAYER DECISION
Decision (a) both layers applies. Synthesis assignment: **stance = independent** (religious,
protest, metabolic-vulnerable, culture and public-life categories); **inventory = existing**
practice topics (what counts as a fast, electrolytes, circadian timing, refeeding, interior
life). **No inventory layer file exists for Fast** — must be built. Fit is natural and the
consolidated report counts Fast among the most-trusted combines (scopes overlap, one side
clearly has a strength the other lacks). Two build notes: (1) the synthesis says "merge
production's 3-topic categories" (Rhythm & protocol, Breaking & refeeding) — category merges
are load-bearing renames (icon/glyph lookup by NAME) and need the catalog updated in the same
pass; (2) the synthesis says "add contraindication and safety topics in more depth" — the
independent side's vulnerable-groups block (`fas0021–fas0025`, `fas0044`) IS that addition;
do not build a third safety pass on top of it.

### ALREADY IMPLEMENTED
- What Breaks a Fast? (`fas0027`) → What breaks a fast? (`xfa0030`, triangle) — exact name
  match. Dry Fasting or Water Fasting (`fas0028`) → Dry fasting (`xfa0007`, line). Breaking
  the Fast (`fas0029`) → Breaking the fast (`xfa0018`, triangle). Exercising While Fasting
  (`fas0030`) → Training while fasted (`xfa0015`, line). Partial Fasts (`fas0031`) →
  Fasting-mimicking & partial fasts (`xfa0009`, xy-switchbox). Fasting-Mimicking Diets
  (`fas0017`) → same topic (`xfa0009`). Intermittent Fasting for Weight Loss (`fas0014`) →
  Weight loss (`xfa0004`, xy-switchbox). Longevity and Autophagy Claims (`fas0020`) →
  Autophagy timing (`xfa0013`, line). Fasting and Women's Hormones (`fas0023`) → Sex, cycle
  & life-stage (`xfa0017`, xy-switchbox). The Daily Window (`fas0026`) → Circadian timing of
  the window (`xfa0011`, xy-switchbox).
- Production's practice detail (electrolytes `xfa0008`, refeeding `xfa0018`/`xfa0019`,
  circadian window `xfa0011`, interior life `xfa0024–xfa0027`) is the part the independent
  side is light on (its self-criticism §13) — retained as the inventory core.

### NEEDS OWNER RULING
- Domain placeholder fix wording (`domain: "fast.capades.io"` → real one-liner). Cheap, but
  it is front-matter voice — owner's words, not the worker's.
- Merge Breaking the fast / Breaking the fast early, and Sleep, cortisol & stress / Sleep
  and the fast (sample-rated; deletion breaks ratings).
- Whether the end-of-life topics (sallekhanā `fas0009`, VSED `fas0010`, advance directives
  `fas0043`) belong on a skin whose meter is `discipline` and whose stance is personal
  practice — the independent proposal includes them with careful framing; inclusion is a
  scope ruling, not a merge decision.
- Whether the religious-fasts block (8 topics) risks duplicating Fores' territory — both
  proposals draw the boundary at practice-vs-doctrine, but the owner should confirm it
  before building 8 Ramadan/Lent/Yom Kippur topics here while Fores builds its own.
- File split (one file vs. `fastcapades-inventory.json`, Fores pattern) and the 3-topic
  category merges (catalog impact).

### NOTES
- Naming trap: "Breaking the fast" (`xfa0018`) vs. "Breaking the fast early" (`xfa0020`) vs.
  independent "Breaking the Fast" (`fas0029`) — three topics, two meanings (how to break vs.
  breaking early vs. the independent's how-to-break). Also "Fasting for others" (`xfa0031`)
  vs. "Solidarity and Symbolic Fasts" (`fas0013`).
- Blind status: independent side built blind (baseline only); later commit `15df8bc` added
  the three topics flagged above (`fas0043–fas0045`) to the thinnest categories.
- Evidence: production research states reasons with 1 author-year string in 91 KB and 5/82
  poles (6%) carrying a statistic; independent 34/110 (31%), 94 author-years. The autophagy
  and refeeding claims in production cannot be traced from its research text — adopting the
  independent evidence topics is also an evidence fix, not just a topic add.
- Thin categories (3 topics each) are a structural fact, not a defect to fix by padding:
  the independent side's own thinnest categories got the same treatment post-freeze.

---

## Cross-skin notes for the coordinator

1. **Quest formatting-only, confirmed:** `questcapades.json` app copy differs from root in
   formatting only (parsed JSON identical). All other Group E skins are byte-identical
   across both repos. No content drift anywhere in the group.
2. **File naming:** Voca's file is `vocapades.json` in both repos (the brief's
   `vocacapades.json` does not exist). The consolidated report should use `vocapades.json`.
3. **"Combine" confidence:** Dance and Quest are named least-trusted combines in the
   consolidated report (§55). Fores and Fast are named most-trusted. Voca sits between —
   clear complementarity, but the layer boundary is fuzzy ("work values sit close to stance").
4. **Inventory files:** only Fores has one (`fores-inventory.json`, 18 topics, assessed
   above). Dance, Quest, Voca, Fast have none — four inventory builds (or four
   single-file-with-stance-additions decisions) are owed.
5. **Post-freeze items that must not be double-counted:** Dance/Quest give/receive sixes
   (`dan0043–dan0048`, `que0045–que0050`, `dbdb722`) mirror production topics that already
   exist — except Quest's Calling a Pause (`que0047`) and Selling a GM's Time (`que0049`),
   which are genuinely new. Fast's `fas0043–fas0045` (`15df8bc`) are genuinely new.
6. **Corrections to the comparisons/syntheses found during verification:** (a) Voca synthesis
   "Add a retirement topic" — production already has Retirement (`xvo0021`); do not add.
   (b) Dance/Quest comparisons describe production as 85/82 topics, matching current
   production, but their "existing" counts were read after the freeze and the post-freeze
   stance-style topics (`xda0074–xda0086`, `xqu0072–xqu0083`) are unmeasured — the
   ALREADY IMPLEMENTED sections above are the worker's own mapping, not the comparison's.
   (c) Fores comparison's "label and description are the same sentence" holds for
   `xfo0019` (near-identical) and `xfo0016` (identical), but label-as-prefix-of-text is
   widespread house style in the file and is not itself a defect.
   (d) Fast comparison's quoted pole text ("True Zero-Intake Abstention…") was not found
   verbatim in the production JSON; the verified JSON-level instances are `xfa0006` and
   `xfa0013` hovertip texts.
7. **Migration summary:** all MISSING items are additive (new IDs from the next-free numbers
   above; geometry re-done per house rule). The only breaking changes in the group are the
   proposed merges/deletions, all of which need owner rulings: Dance near-duplicate pairs
   (unenumerated — verify first), Quest Character death / Character Mortality (+ Total party
   kills), Fores five near-duplicate pairs, Voca Effort/Drive + Compensation/Compensation
   Risk, Fast two near-duplicate pairs. No ID renames, no category renames, and no schema
   changes are proposed by this worker.
