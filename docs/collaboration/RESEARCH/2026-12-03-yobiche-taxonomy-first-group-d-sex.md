# Group D — Sex (sexcapades.json)

**Worker:** taxonomy-first analysis, Group D (Sex alone).
**Sources read:** `scratch/taxonomy-first/production-inventory.json` (Sex section);
`capades-skins/sexcapades.json` (production, read 2026-12-03);
`FlexCapades/app/data/skins/sexcapades.json` (app copy);
`independent-research/grokelle-2026-12-01-run01/comparison/sex-comparison.md`,
`sex-synthesis.md`, `CONSOLIDATED-REPORT.md`, `MANIFEST.md` (run01 root);
`independent-research/grokelle-2026-12-01-run01/skins/sexcapades.json` (independent Sex, current disk state);
`independent-research/grokelle-2026-12-01-run01/research/sex-research.md` (independent research);
`capades-skins/sex-research.md` (production research doc, 669,793 bytes).
No repo files written; no pushes or commits.

**Verification summary (all checked this session, not assumed):**
- Production totals reconcile: inventory 370 regular + 12 parentTopics = 382; raw JSON walk gives 382 topics, 382 unique IDs (t0002–t0438).
- App copy identical: `md5sum` of `capades-skins/sexcapades.json` and
  `FlexCapades/app/data/skins/sexcapades.json` both `bef856e8ef0d185d73defbf1ba6beef3` — **no drift**.
- Research entries reconcile: 730 research positions in the production JSON (273 give/receive × 2 + 76 single + 21 multi-pole topics' poles); exactly **2 carry a real statistic**, both the same Richters et al. 2008 figure on t0423 BDSM archetypes (sadist / masochist flanks); the other 728 read "No reliable statistic found."
- "96 self-referential lines" confirmed: 96 occurrences of "skin's own" in `sex-research.md`.
- The comparison's "14 near-duplicate pairs" reproduces **exactly** with whitespace-stripped lowercase difflib ratio > 0.80 over the 370 regular topics (named in full below). At > 0.85 only 8 pairs survive.
- The comparison's coverage figures do **not** reproduce exactly on current production (see NOTES — post-comparison rating fixes moved them). My replications: 163 of the 370 regular topics (168 of 382) have no sample at 80+ (comparison: 186); 30 of 36 archetypes hold 80+ on > 3 topics (comparison: 29); max 46 topics at 80+ for one archetype (Master / Mistress — matches comparison). Unheld poles at 56+: 175–226 depending on counting method (comparison: 184; method undocumented).

## Production

- **382 topics = 370 regular + 12 parentTopics; 18 categories; 38 samples; meter `interest`; domain "Intimacy, Eroticism, BDSM, Power Exchange & Relational Geometries".**
- **Samples:** 36 kind `archetype` (Sadist, Masochist, Rope Bunny, Rigger, Brat, Brat-Tamer, Dominant, Service Submissive, Exhibitionist, Voyeur, Degradee, Degrader, Primal, Prey, Switch, Cuckold, Sensation-Seeker, Edge-Player, Submissive, Top, Bottom, Master / Mistress, Slave, Owner, Pet, Daddy/Mommy, Little, Experimentalist, Non-Monogamist, Hotwife, Cuckquean, Bull, Stag/Vixen, Roleplay Enthusiast, Findom, Blood/Bodymod Player) + 2 kind `sample` (Adam Peasant, 155 ratings; Eve Vale, 228 ratings). Only 15 of the 38 samples rate all 382 topics; archetypes rate 34–382 topics each. (Archetypes themselves are out of scope for this pass — suspended review.)
- **Shape mix (370 regular):** give_receive 273; single 76; multi-pole 21 — triangle 8, diamond 3, star-radar 2, hexad-radar 2, heptad-radar 2, decad-radar 1 (t0423 BDSM archetypes, 10 poles), linear-sliders 1. Two topics have **no declared shape**: t0003 Collars & symbols (no `type`, no `widget`, no poles — question-only) and t0430 Exclusivity & Openness (`archetype: multi-affinity`, 3 poles, `widget` null). Both carry a `question`; both are schema gaps, not taxonomy decisions (see NEEDS OWNER RULING).
- **Questions:** 382/382 topics now carry a `question`; 22 carry a `hovertip`; 203 carry a `kinksters` count (source/meaning unstated in JSON; production research does not use it as a statistic).
- **Categories (total = regular + parentTopics):** Power exchange 17; Bondage & restriction 20 (17+3); Impact, pain & body modification 45 (40+5); Sensation & atmosphere 18; Roleplay & identity 31 (30+1); Clothing, materials & objects 47; Body focus & appearance 26 (25+1); Psychological dynamics 27 (26+1); Watching, exposure & settings 11; Partner configurations 20; Sex acts 29 (28+1); Positions 9; Orgasm & reproductive play 14; Fluids & messy play 12; Primal & pursuit 8; Service & ritual 17; Fantasy & transformation 19; Connection & aftercare 12. Largest single category 47 topics (Clothing, materials & objects); largest subcategory 9 topics.
- **Full topic list:** Appendix A (generated from the inventory file; id + name + category/subcategory + type).

### parentTopics (12, listed separately — they live under `parentTopics` in subcategorised categories, indices in brackets are the category's position in the JSON array)

| ID | Name | Category [index] |
|---|---|---|
| t0426 | Restraint | Bondage & restriction [1] |
| t0115 | Smothering | Bondage & restriction [1] |
| t0428 | Erotic asphyxiation | Bondage & restriction [1] |
| t0051 | Sadomasochism | Impact, pain & body modification [2] |
| t0052 | Corporal Punishment | Impact, pain & body modification [2] |
| t0053 | Impact Play | Impact, pain & body modification [2] |
| t0054 | Percussion Play | Impact, pain & body modification [2] |
| t0055 | Pressure points | Impact, pain & body modification [2] |
| t0151 | Siblings | Roleplay & identity [4] |
| t0427 | Anatomical Focus | Body focus & appearance [6] |
| t0408 | Sensual / primal / humiliation | Psychological dynamics [7] |
| t0290 | Morning Sex | Sex acts [10] |

Note: t0426 Restraint and t0427 Anatomical Focus have no `type` (multi-pole shapes); t0428, t0115, t0051–t0055, t0151 are give_receive; t0290 is single. Any future edit to a subcategorised category must keep its direct topics under `parentTopics` — a `topics` array there is silently dropped by the app.

## MISSING

Provenance key: **production** = already in `sexcapades.json`; **run01-frozen** = frozen independent Sex at `ce2016c` (41 topics, 7 categories, 23 archetypes — the blind core the comparison used); **run01-directed** = added post-freeze by commit `810c450` (owner-directed, NOT blind). New production topics take IDs `t0439+` (Sex prefix `t` + next free number); the independent `sex####` IDs must never be imported as production IDs.

### M1. The 41 frozen stance topics — all MISSING from production as stance topics

Production has **zero** topics with "consent", "asexual", "sex education", "sex work", "desire", "PrEP", "HPV", "HIV", "condom", "stealth" or "negotiat" in the name (verified by name search over all 382). The 41 frozen topics are therefore new content for the stance map, not relabels. "Cousin" means production has a *practice* topic on adjacent subject matter — practice ≠ stance; a cousin does not satisfy the stance topic.

**Intimacy and Desire (6)** — sex0001 Spontaneous or Responsive Desire; sex0002 Mismatched Desire; sex0003 Does More Sex Make Couples Happier?; sex0004 Sexual Fantasies (cousin: fantasy practice topics, e.g. t0134 CNC fantasy, t0377 Strangers fantasy); sex0005 Is Pornography Harmful? (cousin: t0276 Vintage Porn — practice, not a harm judgement); sex0006 Compulsive Sexual Behaviour. No other cousins.

**Consent and Negotiation (6)** — sex0007 Consent-Based Rape Law; sex0008 Enthusiastic Consent as the Standard; sex0009 Advance Consent and Consensual Non-Consent (cousin: t0134 CNC fantasy — the *fantasy*, not the consent standard); sex0010 Consent as a Defence to Injury; sex0011 Removing a Condom Without Consent; sex0012 Intimacy Coordinators. No production cousin for five of the six; this is the largest wholly-absent block, and the most notable given the skin's Scene Setter is a negotiation tool.

**Kink and BDSM (6)** — sex0013 Is Kink a Disorder? (cousin: t0416 Kink motivations — practice); sex0014 Safety Frameworks: SSC or RACK; sex0015 Choking During Sex (cousin: t0428 Erotic asphyxiation, parentTopic — the *practice*, not a stance on safety); sex0016 Kink at Pride; sex0017 Where Kink Comes From; sex0018 Protecting Kink from Discrimination.

**Power Exchange (6)** — sex0019 Is Erotic Power Exchange Healthy?; sex0020 Full-Time Power Exchange and Coercive Control; sex0021 Can Feminists Submit?; sex0022 Gendered Dominance Scripts; sex0023 Is Professional Domination Sex Work? (cousin: t0435 Financial domination — practice); sex0024 Age Gaps Between Adult Partners.

**Relationship Structures (6)** — sex0025 Monogamy as the Norm; sex0026 Recognising Multi-Partner Relationships; sex0027 Relationship Hierarchy or Anarchy; sex0028 Opening a Relationship; sex0029 Asexuality; sex0030 Adultery as a Crime. Cousins: t0430 Exclusivity & Openness (triangle: Strict Monogamy / Monogamish Play / Polyamorous Autonomy — the closest genuine stance-shaped topic already in production) and t0282 Polyamory with kink (practice).

**Sexual Health as Practice (5)** — sex0031 HPV Vaccination; sex0032 Access to PrEP; sex0033 HIV and the Criminal Law; sex0034 Doxycycline After Sex; sex0035 STI Status Talk Before Sex. No cousins at all. These are the best sourcing candidates (see below).

**Sex in Culture (6)** — sex0036 Comprehensive Sex Education; sex0037 Sex Work Law; sex0038 Dating Apps; sex0039 The Sex Recession; sex0040 Is Anyone Owed Sex?; sex0041 Sex-Positive or Sex-Critical?

**Change register (M1, applies to all 41):** provenance run01-frozen; migration — new topics, new IDs t0439+, no existing ID touched, no saved profile broken (nothing rates them yet); geometry — **do not copy the independent widgets**: 39 of 41 are two-pole `slider`s (each pole rated independently) and 2 are triangles, which violates the house rule that a line or switchbox beats two independent sliders where the poles are ends of one dimension — each topic needs re-shaping to trilinear-line / triangle / xy-switchbox on its merits; neutrality — charged framings need a neutrality pass (e.g. sex0013 Is Kink a Disorder?, sex0037 Sex Work Law, sex0040 Is Anyone Owed Sex?); sourcing — 0 of 84 frozen poles carry a statistic (every Stat line reads "No reliable statistic found"); HPV / PrEP / Doxy-PEP are the plausible first sourced figures, none verified yet. Owner ruling needed: adopt the 41 as the stance map (decision (a) says both layers, but the "Combine" verdict is least-trusted for Sex — treat as starting point, not verdict).

### M2. The 6 directed positions-attitude topics — MISSING from production, and NOT positions-layer seeds

run01-directed (commit `810c450`, "Positions and Preferences" category): sex0042 Variety in Positions; sex0043 The Orgasm Gap: Technique or Priorities?; sex0044 Top, Bottom or Versatile; sex0045 Who Is on Top: Does It Mean Anything?; sex0046 Talking About Preferences; sex0047 Adapting for Pain, Pregnancy or Age. These map **attitudes and preferences about positions, roles, talk and adaptation**; no pole describes how to do any act, and the research doc states explicitly that rankings of specific positions were left out. They are not seeds for the positions layer (that layer is seeded from production t0317–t0323). Disposition needs an owner ruling: fold the six into the stance map, or drop them. They are better sourced than the frozen core (7 of 14 poles carry "No reliable statistic found", i.e. 7 carry a figure; 10 source articles verified on Crossref, figures checked against PubMed abstracts — Frederick et al. 2018, Moskowitz & Hart 2011, Lindau et al. 2007) — but the research doc flags the evidence as thin (Frederick is a large online convenience sample, correlational; Moskowitz & Hart n=429 men) and 4 of 14 poles have no published key text.

### M3. Positions-layer completeness — scope question, not a found gap

Name search over all 382 production topics for lotus / prone / scissors / seated / kneeling / chair / wheelbarrow / bridge / arch / squat / straddle / side-by-side and "position" finds **no physical-position topic outside the 9 in the Positions category**. So the layer cannot be completed from elsewhere in the skin; anything beyond the seven seeds is a new topic (t0439+). Candidates for the owner to rule on (scope checklist, NOT proposed additions): Lotus / Yab-yum, Prone bone, Scissors, Seated / lap-sitting, Kneeling, Chair-assisted, Wheelbarrow, Bridge, and any cowgirl/doggystyle variants the seven do not cover. The synthesis's open question stands: "How large should the physical-positions list be beyond the seven ordinary positions already in production?"

### M4. Inventory gap — no consent/negotiation practice topic

Production has no topic whose subject is consent or negotiation as a practice (see the zero-hit name search above), although consent negotiation is what the Scene Setter exists to plan. Flagged as a gap for the owner, not a proposed topic: whether the inventory needs one is a ruling, and it would be a new topic (t0439+) either way.

## REDUNDANT / DUPLICATE

The comparison's "14 near-duplicate pairs" reproduces exactly (whitespace-stripped lowercase difflib ratio > 0.80, 370 regular topics). Triage below — **only about half are real redundancy candidates; the rest are spelling lookalikes or parallel names that must NOT be merged**. No deletion or merge is proposed here: deletions need an owner ruling, IDs are permanent and never reused, and samples rate these topics (so a merge would orphan ratings).

| # | Pair | Ratio | Verdict |
|---|---|---|---|
| 1 | t0241 Female humiliation ↔ t0438 Male humiliation (both Psychological dynamics / Humiliation) | 0.938 | **Candidate** — gendered pair; legitimate split or one topic with a gender pole? Needs ruling. |
| 2 | t0286 FMF threesomes ↔ t0436 MMF threesomes (both Partner configurations / Group & swinging) | 0.923 | **Candidate** — see #6/#7 cluster below. |
| 3 | t0215 Foot Worship ↔ t0216 Boot Worship (both Body focus & appearance / Lower body) | 0.909 | **Candidate** — foot vs boot is a real distinction, but both sit beside t0237 Body worship (#13); worship cluster needs a look. |
| 4 | t0232 Older Men ↔ t0233 Older Women (both Body focus & appearance / Body type) | 0.889 | **Candidate** — gendered pair, same shape as #1. Needs ruling. |
| 5 | t0360 Domestic service ↔ t0369 Domestic Servitude (both Service & ritual / Domestic & maid service — **same subcategory**) | 0.875 | **Strongest merge candidate** — same subcategory, near-identical meaning. Still needs an owner ruling to delete/merge. |
| 6 | t0278 Threesomes ↔ t0436 MMF threesomes (Partner configurations / Group & swinging) | 0.870 | **Candidate (cluster)** — generic + two configurations. |
| 7 | t0278 Threesomes ↔ t0286 FMF threesomes | 0.870 | **Candidate (cluster)** — with #2 and #6 this is one 3-topic overlap: generic t0278 plus FMF/MMF specifics. Keep-as-hierarchy vs merge is a ruling. |
| 8 | t0091 Kicking ↔ t0429 Licking (Impact / Heavy impact & marking vs Sex acts / Oral) | 0.857 | **False positive** — spelling lookalike; different acts, different categories. Do not merge. |
| 9 | t0006 Begging ↔ t0301 Pegging (Power exchange / Control & hierarchy vs Sex acts / Anal) | 0.857 | **False positive** — spelling lookalike; different acts. Do not merge. |
| 10 | t0078 Fish Hooks ↔ t0079 Flesh Hooks (both Impact / Cutting & piercing) | 0.842 | **False positive on meaning** — distinct practices (fish hooks vs flesh hooks), similar names. Do not merge; possibly clarify names. |
| 11 | t0200 Zentai ↔ t0390 Hentai (Clothing / Objects-toys vs Fantasy / Supernatural & body shift) | 0.833 | **False positive** — unrelated (full-body suit vs anime genre). Do not merge. |
| 12 | t0120 Formicophilia ↔ t0405 Forniphilia (Sensation / Electrical & edge senses vs Service & ritual / Grooming & physical service) | 0.833 | **False positive** — genuinely distinct paraphilias (ants vs human furniture). Do not merge. |
| 13 | t0216 Boot Worship ↔ t0237 Body worship (Body focus / Lower body vs Worship) | 0.818 | **Candidate (cluster)** — with #3, a 3-topic worship cluster (Foot / Boot / Body). Needs a look, not necessarily a merge. |
| 14 | t0065 Belt Whippings ↔ t0066 Breast Whipping (both Impact / Flexible implements) | 0.815 | **False positive** — different targets, parallel naming. Do not merge. |

Also checked and **not** duplicates (token-subset neighbours below the threshold, listed so the plan does not re-litigate them): t0005 Discipline ↔ t0020 Domestic Discipline (generic vs specific, legitimate); t0062 Flogging ↔ t0063 Fire Flogging; t0081 Ball Kicking ↔ t0091 Kicking; t0244 Fear ↔ t0245 Fear Play; t0246 Interrogation ↔ t0247 Military Interrogation; t0295 Mouth fingering ↔ t0299 Fingering ↔ t0304 Vaginal fingering; t0300 Anal fisting ↔ t0310 Fisting; t0328 Chastity ↔ t0337 Anal Chastity; t0318 Cowgirl ↔ t0321 Reverse cowgirl (positions-layer seeds — distinct positions, not dupes).

## POSITIONS LAYER

**Status: NOT built.** No inventory-layer file and no positions-layer file exists for Sex (checked: no `*position*` file under `capades-skins/` or `FlexCapades/app/data/skins/` beyond `sexcapades.json`). Decision (d) is ordered but unimplemented in production. What exists is the production Positions category (c0012, flat, 9 topics t0317–t0325) — which predates the freeze (the comparison read it) and is what the independent directed correction reacted to.

### Seeds — all 7 present, all in Positions (c0012), all `type: single`

| ID | Name | Samples rating it | Max rating |
|---|---|---|---|
| t0317 | 69 | 17 / 38 | 30 |
| t0318 | Cowgirl | 16 / 38 | 56 |
| t0319 | Doggystyle | 16 / 38 | 90 |
| t0320 | Missionary | 16 / 38 | 67 |
| t0321 | Reverse cowgirl | 16 / 38 | 90 |
| t0322 | Spooning | 16 / 38 | 100 |
| t0323 | Standing Sex | 16 / 38 | 42 |

**Migration:** low-risk. IDs t0317–t0323 are permanent and keep their IDs; sample ratings on them are already plain single numbers, which is exactly the preference shape the layer needs — no rating-shape conversion. What changes is placement (out of the inventory's Positions category into the layer) plus question wording. **Open ruling:** move vs copy — decision (d) says "seed the positions layer from" the seven "alongside the existing interest inventory", which does not settle whether the seven leave the inventory or appear in both. One topic ID should have one home (recommendation: move, not mirror — but that is a proposal for the owner, not a decision).

**Geometry:** plain preference shape — a single rating per position, negative = aversion, 0 = neutral/no preference. That is the existing `single` shape; no new widget is needed unless the app wants a distinct layer marker. Note the current mismatch: 6 of the 7 seed questions are written as if the topic were give/receive ("ride on top, get ridden, or both", "take it from behind, give it from behind, or both", "both giving and receiving at once") while the type is `single`. The rewrite must drop the directional framing as well as the second clause.

**Neutrality — wording that must be rewritten (decision (d) requires neutral wording; synthesis: strip "do you do this" + "is it the X, Y or Z that does it for you" back to a plain preference):**
- t0317 69 — "Do you sixty-nine — both giving and receiving at once — and is it the simultaneity, the balance, or the distraction that does it for you?" (bundles do + why; directional framing.)
- t0318 Cowgirl — "Do you ride on top, get ridden, or both — and is it the control, the view, or the rhythm you set that does it for you?" (directional + why.)
- t0319 Doggystyle — "Do you take it from behind, give it from behind, or both — and is it the depth, the grip on the hips, or the not-seeing-each-other that does it for you?" (directional + why; "take it from behind" is loaded.)
- t0320 Missionary — "Do you lie face to face, chest to chest — and is it the closeness, the eye contact, or the slow grind that does it for you?" (closest to neutral already; still bundles do + why.)
- t0321 Reverse cowgirl — "Do you ride facing away, get ridden that way, or both — and is it the view, the angle, or the tease of not seeing their face that does it for you?" (directional + why.)
- t0322 Spooning — "Do you spoon from behind, get spooned, or both — and is it the warmth, the closeness, or the lazy slow pace that does it for you?" (directional + why.)
- t0323 Standing Sex — "Do you fuck standing up — against a wall, in the shower, lifted off the floor — and is it the urgency, the strength, or the anywhere-ness that does it for you?" (most loaded wording in the set: "fuck", "lifted off the floor"; needs the heaviest neutral rewrite.)
- Research text on all seven is templated/circular (same "holders say [topic] concentrates exactly what they seek — how bodies are arranged during sex — …" paragraph with the topic name swapped in; statistic "No reliable statistic found"). The layer's research lines need writing, not copying — and the research doc's own boundary applies: reasons, not how-to guidance.

### Moves — NOT done (both still in Positions, c0012)

| ID | Name | Type | Samples rating it | Max |
|---|---|---|---|---|
| t0324 | Queening | give_receive ("sit on" / "be sat on") | 16 / 38 | 65 |
| t0325 | Gorean Slave Positions | give_receive ("be the master" / "be the kajira") | 16 / 38 | 80 |

Both are role/kink practices, not ordinary physical positions — decision (d) moves them into the broader interest inventory. **Migration:** low-risk on IDs and rating shape (they stay give_receive; only their category changes). **Open ruling:** destination category. Candidates (not decisions): Queening → Sex acts / Oral (it is face-sitting); Gorean Slave Positions → Roleplay & identity or Power exchange (it is a role/ritual set, already tied to Gor). Moving a category also moves the topic on the map — `defaultLayout` is machine-generated and must be regenerated by the normal route, not hand-edited. Their questions are explicitly directional ("get sat on, or both", "take the master's place, kneel as the kajira, or both") — correct for give_receive inventory topics, no rewrite needed on the move.

### What a complete layer needs

1. Owner ruling on scope (M3 checklist) — how many positions beyond the seven, if any.
2. Owner ruling on move-vs-copy for the seven seeds.
3. Seven neutral single-preference rewrites (questions + research lines), no how-to content.
4. Any new positions as new topics t0439+, `single`, neutral questions, no how-to.
5. Sample ratings for new topics (they start unrated; only 15 of 38 samples rate all 382 topics today, so coverage will be thin at first — that is expected, not a defect).
6. A home for the layer in the app (file/routing) — implementation, not taxonomy; no file exists yet.

## STANCE / INVENTORY SPLIT

Three pieces, not two — the synthesis says so explicitly, and the split is the plan's central fact for Sex:

| Piece | Source | Size | State |
|---|---|---|---|
| (1) Interest inventory | Production `sexcapades.json` (370 + 12) | 382 topics, 18 categories | Live; the compatibility product. Needs: duplicate triage (5 candidates), the two Queening/Gorean moves in, the seven seeds out (if move, not copy), shape declarations for t0003/t0430. |
| (2) Physical-positions preference layer | Production Positions seeds t0317–t0323 (+ scope ruling) | 7 topics today | Ordered (decision d), **not built**. Needs: neutral rewrites, move-vs-copy ruling, scope ruling, app home. |
| (3) Policy stance map | Frozen independent Sex, sex0001–sex0041 | 41 topics, 7 categories | **Not built; unsourced at freeze (0/84 poles).** Needs: re-shaping off sliders, sourcing, neutrality pass, adopt-or-not ruling. Weakest of the three pieces. |

Plus a fourth, unassigned piece: the 6 directed positions-attitude topics sex0042–sex0047 (run01-directed, not blind) — attitudes *about* positions, not positions and not policy in the same sense; needs a disposition ruling (stance map or drop). Do not fold them into layer (2): they do not rate specific positions.

Boundary notes: the inventory measures **interest** (give/receive direction where it exists; aversion lives on the negative of a rating); the positions layer measures **preference** (single, neutral); the stance map measures **conviction** (independent meter word) — three different rating meanings, so the three must not share topics or be rated together. The inventory's 273 give/receive topics are well matched to sexual practice and stay in the inventory; the frozen independent skin had no give/receive topics at all. Rating burden: the inventory alone (370 topics) is not completable in a sitting — the consolidated report floats splitting very large skins by theme if the platform allows per-skin discovery; that is a platform question, not a taxonomy ruling, and is recorded here only as an open option.

## ALREADY IMPLEMENTED

Research proposes it (or the comparison assumes it missing) but production already has it — do not redo:

- **Positions category exists in production** (c0012, t0317–t0325) — the comparison's "existing Positions category" and the trigger for the independent directed correction. What is missing is the *layer split*, not the topics.
- **Questions on all topics: 382/382** carry a `question` in the current JSON. (The production research doc §5 still says 360 of 382 have none — stale; the questions were written 2026-11-28 and are in the file.)
- **`about` field filled** — "Sexcapades is an interactive hypermap for rating and visualizing what you want i…" (research doc §5 still says it is empty — stale).
- **Collars & symbols labels (t0003)** — give/receive labels "collars the partner" / "wears the collar" are in the JSON (verified in the topic's keys/fields). This is the label-fix for the collar direction, not a prompt rule.
- **Sex §3 research embedded** — 382 topics, 730 research entries in the production JSON (the consolidated report's §3 extraction). Quality caveat stands (2 real statistics; templated reasons), but the extraction itself is done.
- **The only sourced statistics in production Sex** — t0423 BDSM archetypes, Richters et al. 2008 (2.2% of men / 1.3% of women, Australian probability sample), on the sadist and masochist flanks. Already present; cite, don't re-find.
- **No copy drift** — capades-skins and FlexCapades app copies byte-identical (md5 `bef856e8…`); the bridge state is clean for this skin.
- **Independent side, directed:** the 6-topic Positions and Preferences category + 2 archetypes (Sex-Advice Columnist, Pelvic-Health Physiotherapist) already exist in the independent file (25 samples vs 23 frozen). Directed, not blind — do not count as frozen evidence.
- **Independent side, frozen:** the 41-topic stance set is complete as a *proposal* (39 sliders + 2 triangles, 84 poles, 23 archetypes, cap of 3 holds). What it lacks is sourcing and re-shaping, not topics.

## NEEDS OWNER RULING

Nothing in this section is decided; each item needs Jason's word before implementation.

1. **Adopt the 41 frozen stance topics as Sex's stance map?** Decision (a) (both layers) points yes, but the consolidated report names Sex's "Combine" among the least trusted (scopes barely overlap — "two different skins"). Treat adoption as the starting proposal, not a verdict. Includes: re-shaping 39 sliders to lines/triangles/switchboxes, and the sourcing programme (0/84).
2. **Positions-layer scope** — how many positions beyond the seven seeds (M3 checklist), if any.
3. **Seeds: move vs copy** — do t0317–t0323 leave the interest inventory or appear in both?
4. **Queening / Gorean destination category** in the inventory (candidates in POSITIONS LAYER above, not decisions).
5. **Disposition of sex0042–sex0047** (directed positions-attitude topics) — into the stance map or dropped.
6. **Any deletion or merge from the 14 near-duplicate pairs** — strongest candidate t0360 Domestic service ↔ t0369 Domestic Servitude (same subcategory); then the Threesomes cluster (t0278/t0286/t0436), the gendered pairs (t0241/t0438, t0232/t0233), and the worship cluster (t0215/t0216/t0237). Deletions need a ruling; IDs are permanent and never reused, and samples rate these topics, so a merge must re-point ratings in every sample.
7. **New inventory topic for consent/negotiation practice?** (M4) — yes/no; if yes, new ID t0439+.
8. **Schema declarations:** t0003 Collars & symbols (no type/widget/poles) and t0430 Exclusivity & Openness (`widget` null) — what shape the app should treat them as. (Taxonomy-neutral; do not rename or renumber either topic.)
9. **Splitting the 370-topic inventory by theme** (consolidated report's suggestion for very large skins) — platform question, needs a ruling before any taxonomy work.
10. **Archetype cap / coverage** (30 archetypes over the 3-topic 80+ cap on my count; ~163–168 topics no archetype holds at 80+) — archetype review is suspended; recorded, not proposed.

## NOTES

- **Naming traps.** (a) Spelling lookalikes that are NOT duplicates: Kicking/Licking, Begging/Pegging, Zentai/Hentai, Formicophilia/Forniphilia (ants vs human furniture — distinct paraphilias). (b) Substring false positives: searching "STI" matches Ballbusting, Bastinado, Lipstick, Fisting, Chastity, Domestic service — none is an STI topic. (c) "Positions" means three different things: production Positions category (physical acts, t0317–t0325); independent "Positions and Preferences" (attitudes about positions, sex0042–47); the positions *layer* (decision d, personal preference). Do not conflate them. (d) `sex####` IDs are independent-side only; production Sex uses `t####`. (e) "Threesomes" cluster: generic + FMF/MMF is a hierarchy question, not a typo. (f) t0324 Queening vs t0325 Gorean Slave Positions look like positions but are role practices — that is exactly why decision (d) moves them out.
- **Blind status.** Frozen independent Sex (`ce2016c`, 41 topics / 7 categories / 23 archetypes) is blind. Post-freeze commit `810c450` (2026-12-02 06:04 CST, "Nole run01 fixes … Sex positions category (directed correction)") added the Positions and Preferences category (sex0042–sex0047) + 2 archetypes — directed, NOT blind; the independent research doc §3.42–47 and its §5 summary say so in terms. Production's Positions category is NOT post-freeze: the comparison read it in production before freezing the independent side, and the reviewer's note ("production Sex has a positions category", read 05:37 CST 2026-12-02) is what triggered the directed correction. MANIFEST.md line 35 records the same.
- **Post-freeze gaps in the comparison's numbers.** The comparison was computed on pre-Nov-30 production; the rating-coherence passes (`caad99c`, `690d3bf`, 2026-11-30) and widget-fit fixes (`711a79f`) remapped Sex ratings and shapes afterwards. My replications on current production: no-archetype-at-80+ 163 (regular 370) / 168 (all 382) vs comparison 186; archetypes over cap 30 vs 29; max 46 matches; unheld poles 175–226 by method vs 184. Pole totals also differ by counting method (comparison table 633; research positions 730; my shape enumeration 746 — t0003 has no poles at all, t0426 Restraint's research flanks outnumber its shape poles). Treat the comparison's coverage figures as approximate; the findings (thin archetype coverage, many unheld positions, very large skin) are robust across methods.
- **Circular grounding (production research).** The production research reasons are templated per category — the same paragraph with the topic name and category phrase swapped in (e.g. §3 lines for Protocols, Collars & symbols, Scene-based roles are identical except for the topic name). 96 lines in `sex-research.md` contain "skin's own" (my block-level count: 95 reason/move blocks carry the circular wording). Only 2 of 730 positions carry a sourced statistic. The production research doc §5 is additionally stale on questions/about (both fixed in the JSON since) and on counts; do not quote its §5 numbers without re-checking the JSON.
- **Independent research quality.** Frozen core: 52 author-year strings in a 58 KB doc but 0/84 sourced statistics — citation-dense, figure-thin. The positions section is the exception (10 articles Crossref-verified, figures checked against PubMed abstracts) and is also the thinnest-evidenced part by the doc's own account (correlational convenience sample; n=429 men; 4 of 14 poles with no published key text).
- **ID hygiene.** Retired IDs are never reused. Gaps in t0002–t0438 include t0001, t0008–t0010, t0012–t0015, t0022, t0025, t0029, t0032–t0034, t0037–t0040, t0043, t0050, t0058, t0102–t0105, t0109–t0110, t0165, t0173, t0201–t0204, t0208–t0211, t0213, t0218, t0220, t0222, t0231, t0252, t0254, t0256, t0270, t0288, t0342, t0375, t0392, t0410–t0411, t0413, t0417, t0419, t0421. Next free production ID: **t0439**.
- **Geometry rule reminder.** Where a topic's positions are ends of one dimension, the line or switchbox form wins over two independent sliders (house rule, AGENTS.md). This bites hardest on the 39 frozen independent sliders if the stance map is adopted.
- **What this pass did not do:** no archetype review (suspended); no new skins proposed; no repo writes; no re-fetch of the repos (inputs were the fresh 2026-12-03 ~10:00 CST copies per the brief).

## Appendix A — Full production topic list (382)

Generated from `production-inventory.json` (Sex section); parentTopics first, then regular topics in inventory order. Type column: `give_receive` / `single` / widget name for multi-pole topics (`?` = no declared shape).

| ID | Name | Category / Subcategory | Type |
|---|---|---|---|
| t0426 | Restraint | Bondage & restriction (parentTopic) | — |
| t0115 | Smothering | Bondage & restriction (parentTopic) | — |
| t0428 | Erotic asphyxiation | Bondage & restriction (parentTopic) | — |
| t0051 | Sadomasochism | Impact, pain & body modification (parentTopic) | — |
| t0052 | Corporal Punishment | Impact, pain & body modification (parentTopic) | — |
| t0053 | Impact Play | Impact, pain & body modification (parentTopic) | — |
| t0054 | Percussion Play | Impact, pain & body modification (parentTopic) | — |
| t0055 | Pressure points | Impact, pain & body modification (parentTopic) | — |
| t0151 | Siblings | Roleplay & identity (parentTopic) | — |
| t0427 | Anatomical Focus | Body focus & appearance (parentTopic) | — |
| t0408 | Sensual / primal / humiliation | Psychological dynamics (parentTopic) | — |
| t0290 | Morning Sex | Sex acts (parentTopic) | — |
| t0002 | Protocols | Power exchange / Protocols & structure | single |
| t0003 | Collars & symbols | Power exchange / Protocols & structure | ? |
| t0007 | Scene-based roles | Power exchange / Protocols & structure | single |
| t0423 | BDSM archetypes | Power exchange / Protocols & structure | decad-radar |
| t0409 | Sensation / power / intimacy | Power exchange / Protocols & structure | triangle |
| t0434 | 24/7 or scene-only | Power exchange / Protocols & structure | triangle |
| t0004 | Reward & correction | Power exchange / Discipline & training | give_receive |
| t0005 | Discipline | Power exchange / Discipline & training | give_receive |
| t0018 | Play Punishment | Power exchange / Discipline & training | give_receive |
| t0016 | Behavior Modification | Power exchange / Discipline & training | give_receive |
| t0020 | Domestic Discipline | Power exchange / Discipline & training | give_receive |
| t0006 | Begging | Power exchange / Control & hierarchy | give_receive |
| t0011 | Ordered To Masturbate | Power exchange / Control & hierarchy | give_receive |
| t0019 | Bathroom Use Control | Power exchange / Control & hierarchy | give_receive |
| t0017 | Female Supremacy | Power exchange / Control & hierarchy | give_receive |
| t0021 | Pro Domme | Power exchange / Control & hierarchy | give_receive |
| t0435 | Financial domination | Power exchange / Control & hierarchy | triangle |
| t0023 | Scarf bondage | Bondage & restriction / Flexible ties | give_receive |
| t0024 | Hair Bondage | Bondage & restriction / Flexible ties | give_receive |
| t0026 | Spreaders | Bondage & restriction / Restraints | give_receive |
| t0027 | Medieval | Bondage & restriction / Restraints | give_receive |
| t0028 | Armbinders | Bondage & restriction / Restraints | give_receive |
| t0041 | Crucifixion Play | Bondage & restriction / Restraints | give_receive |
| t0030 | Duct tape | Bondage & restriction / Tape & wrapping | give_receive |
| t0031 | Cling film | Bondage & restriction / Tape & wrapping | give_receive |
| t0035 | Gags | Bondage & restriction / Sensory | give_receive |
| t0036 | Speech restriction | Bondage & restriction / Sensory | give_receive |
| t0042 | Furniture | Bondage & restriction / Confinement | give_receive |
| t0044 | Predicament Bondage | Bondage & restriction / Challenge bondage | give_receive |
| t0045 | Escape play | Bondage & restriction / Challenge bondage | give_receive |
| t0046 | Breast bondage | Bondage & restriction / Specialty | give_receive |
| t0047 | Anal hooks | Bondage & restriction / Specialty | give_receive |
| t0048 | Self-bondage | Bondage & restriction / Specialty | single |
| t0049 | Waterbondage | Bondage & restriction / Specialty | give_receive |
| t0056 | Hand spanking | Impact, pain & body modification / Hand spanking | give_receive |
| t0057 | OTK Spanking | Impact, pain & body modification / Hand spanking | give_receive |
| t0059 | Clit Spanking | Impact, pain & body modification / Hand spanking | give_receive |
| t0060 | Pussy Spanking | Impact, pain & body modification / Hand spanking | give_receive |
| t0061 | Tit Slapping | Impact, pain & body modification / Hand spanking | give_receive |
| t0062 | Flogging | Impact, pain & body modification / Flexible implements | give_receive |
| t0063 | Fire Flogging | Impact, pain & body modification / Flexible implements | give_receive |
| t0064 | Whips | Impact, pain & body modification / Flexible implements | give_receive |
| t0065 | Belt Whippings | Impact, pain & body modification / Flexible implements | give_receive |
| t0066 | Breast Whipping | Impact, pain & body modification / Flexible implements | give_receive |
| t0067 | Caning | Impact, pain & body modification / Rigid implements | give_receive |
| t0068 | Riding crops | Impact, pain & body modification / Rigid implements | give_receive |
| t0069 | Paddles & straps | Impact, pain & body modification / Rigid implements | give_receive |
| t0070 | Clamps | Impact, pain & body modification / Clamps & pinching | give_receive |
| t0071 | Clothespins | Impact, pain & body modification / Clamps & pinching | give_receive |
| t0072 | Pinching | Impact, pain & body modification / Clamps & pinching | give_receive |
| t0073 | Cutting | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0074 | Needle Play | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0075 | Corset Piercing | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0076 | Scarification | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0077 | Staples | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0078 | Fish Hooks | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0079 | Flesh Hooks | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0080 | Cell Popping | Impact, pain & body modification / Cutting & piercing | give_receive |
| t0081 | Ball Kicking | Impact, pain & body modification / Genital pain | give_receive |
| t0082 | Ballbusting | Impact, pain & body modification / Genital pain | give_receive |
| t0083 | Cock Slapping | Impact, pain & body modification / Genital pain | give_receive |
| t0084 | Cock and Ball Torture | Impact, pain & body modification / Genital pain | give_receive |
| t0085 | Fire Play | Impact, pain & body modification / Extreme | give_receive |
| t0086 | Knife Play | Impact, pain & body modification / Extreme | give_receive |
| t0087 | Waterboarding | Impact, pain & body modification / Extreme | give_receive |
| t0088 | Figging | Impact, pain & body modification / Extreme | give_receive |
| t0094 | Abrasion Play | Impact, pain & body modification / Extreme | give_receive |
| t0097 | Extreme endurance | Impact, pain & body modification / Extreme | give_receive |
| t0090 | Trampling | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0091 | Kicking | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0092 | Bastinado | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0093 | Hair pulling | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0095 | Bruises | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0096 | Heavy marking | Impact, pain & body modification / Heavy impact & marking | give_receive |
| t0098 | Temperature | Sensation & atmosphere / Touch & temperature | give_receive |
| t0099 | Cold Touch | Sensation & atmosphere / Touch & temperature | give_receive |
| t0100 | Tickling | Sensation & atmosphere / Touch & temperature | give_receive |
| t0112 | Wartenberg Pinwheels | Sensation & atmosphere / Touch & temperature | give_receive |
| t0116 | Cupping | Sensation & atmosphere / Touch & temperature | give_receive |
| t0118 | Vampire gloves | Sensation & atmosphere / Touch & temperature | give_receive |
| t0101 | Electrical Play | Sensation & atmosphere / Electrical & edge senses | give_receive |
| t0111 | Violet Wand | Sensation & atmosphere / Electrical & edge senses | give_receive |
| t0114 | Tens Unit | Sensation & atmosphere / Electrical & edge senses | give_receive |
| t0119 | Smoking | Sensation & atmosphere / Electrical & edge senses | give_receive |
| t0120 | Formicophilia | Sensation & atmosphere / Electrical & edge senses | give_receive |
| t0412 | Tantric / frantic / trance | Sensation & atmosphere / Atmosphere & cadence | triangle |
| t0424 | Sensory modalities | Sensation & atmosphere / Atmosphere & cadence | heptad-radar |
| t0106 | Music | Sensation & atmosphere / Atmosphere & cadence | single |
| t0107 | Mirrors | Sensation & atmosphere / Atmosphere & cadence | single |
| t0108 | Low light | Sensation & atmosphere / Atmosphere & cadence | single |
| t0113 | Panty-Sniffing | Sensation & atmosphere / Atmosphere & cadence | give_receive |
| t0117 | Auralism | Sensation & atmosphere / Atmosphere & cadence | single |
| t0121 | ABDL | Roleplay & identity / Caregiver & little roles | give_receive |
| t0122 | DDlg | Roleplay & identity / Caregiver & little roles | give_receive |
| t0123 | Age play | Roleplay & identity / Caregiver & little roles | give_receive |
| t0124 | Infantilism | Roleplay & identity / Caregiver & little roles | give_receive |
| t0125 | Caregiver | Roleplay & identity / Caregiver & little roles | give_receive |
| t0126 | Mommy/girl | Roleplay & identity / Caregiver & little roles | give_receive |
| t0127 | Authority roles | Roleplay & identity / Authority | give_receive |
| t0128 | Teacher/student | Roleplay & identity / Authority | give_receive |
| t0129 | Doctor/patient | Roleplay & identity / Authority | give_receive |
| t0130 | Medical | Roleplay & identity / Authority | give_receive |
| t0131 | Owner/property | Roleplay & identity / Authority | give_receive |
| t0132 | Gor | Roleplay & identity / Authority | single |
| t0133 | Kidnapping | Roleplay & identity / Captivity | give_receive |
| t0134 | CNC fantasy | Roleplay & identity / Captivity | give_receive |
| t0135 | Damsels | Roleplay & identity / Captivity | give_receive |
| t0136 | Pet | Roleplay & identity / Animal | give_receive |
| t0137 | Puppy | Roleplay & identity / Animal | give_receive |
| t0138 | Pony | Roleplay & identity / Animal | give_receive |
| t0139 | Piggy | Roleplay & identity / Animal | give_receive |
| t0140 | Creature fantasy | Roleplay & identity / Animal | single |
| t0141 | 1950s | Roleplay & identity / Historical & fantasy | give_receive |
| t0142 | Historical | Roleplay & identity / Historical & fantasy | give_receive |
| t0143 | Pirates | Roleplay & identity / Historical & fantasy | single |
| t0144 | Victorian | Roleplay & identity / Historical & fantasy | single |
| t0145 | Superheroes | Roleplay & identity / Historical & fantasy | give_receive |
| t0146 | Vampires | Roleplay & identity / Costumed & mythic | give_receive |
| t0147 | Clowns | Roleplay & identity / Costumed & mythic | single |
| t0148 | Robots | Roleplay & identity / Costumed & mythic | single |
| t0149 | Dollification | Roleplay & identity / Costumed & mythic | give_receive |
| t0150 | Librarians | Roleplay & identity / Costumed & mythic | give_receive |
| t0152 | Latex | Clothing, materials & objects / Materials | give_receive |
| t0153 | Leather | Clothing, materials & objects / Materials | give_receive |
| t0154 | PVC | Clothing, materials & objects / Materials | give_receive |
| t0155 | Vinyl | Clothing, materials & objects / Materials | give_receive |
| t0156 | Metal | Clothing, materials & objects / Materials | give_receive |
| t0163 | Lycra/Spandex | Clothing, materials & objects / Materials | give_receive |
| t0157 | Satin | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0158 | Silk | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0159 | Velvet | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0160 | Lace | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0161 | Denim | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0162 | Fur | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0164 | Nylon | Clothing, materials & objects / Fabrics & textures | give_receive |
| t0166 | Heels & boots | Clothing, materials & objects / Footwear | give_receive |
| t0167 | High Heels | Clothing, materials & objects / Footwear | give_receive |
| t0168 | Pumps | Clothing, materials & objects / Footwear | give_receive |
| t0169 | Retifism | Clothing, materials & objects / Footwear | give_receive |
| t0170 | Knee High Socks | Clothing, materials & objects / Footwear | give_receive |
| t0171 | Socks | Clothing, materials & objects / Footwear | give_receive |
| t0172 | Business Suits | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0174 | Military Uniforms | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0175 | Schoolgirl Uniform | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0176 | Uniforms (general) | Clothing, materials & objects / Uniforms & costumes | single |
| t0177 | Cosplay | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0178 | Costume transformation | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0179 | Geisha | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0180 | Steampunk | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0199 | Kilts | Clothing, materials & objects / Uniforms & costumes | give_receive |
| t0181 | Lingerie | Clothing, materials & objects / Lingerie & hosiery | give_receive |
| t0182 | Fishnets | Clothing, materials & objects / Lingerie & hosiery | give_receive |
| t0183 | Pantyhose/Stockings | Clothing, materials & objects / Lingerie & hosiery | give_receive |
| t0184 | Corsets | Clothing, materials & objects / Lingerie & hosiery | give_receive |
| t0185 | Diapers | Clothing, materials & objects / Undergarments | give_receive |
| t0186 | Sissy Panties | Clothing, materials & objects / Undergarments | give_receive |
| t0187 | Petticoats | Clothing, materials & objects / Undergarments | give_receive |
| t0188 | Skirts | Clothing, materials & objects / Undergarments | give_receive |
| t0189 | Gas Masks | Clothing, materials & objects / Masks & headwear | give_receive |
| t0190 | Hoods | Clothing, materials & objects / Masks & headwear | give_receive |
| t0191 | Costume masks | Clothing, materials & objects / Masks & headwear | give_receive |
| t0192 | Glasses | Clothing, materials & objects / Masks & headwear | give_receive |
| t0193 | Anal beads | Clothing, materials & objects / Objects/toys | give_receive |
| t0194 | Glass Dildos | Clothing, materials & objects / Objects/toys | give_receive |
| t0195 | Inflatables | Clothing, materials & objects / Objects/toys | single |
| t0196 | Harnesses | Clothing, materials & objects / Objects/toys | single |
| t0197 | Gloves | Clothing, materials & objects / Objects/toys | give_receive |
| t0198 | Chaps | Clothing, materials & objects / Objects/toys | give_receive |
| t0200 | Zentai | Clothing, materials & objects / Objects/toys | give_receive |
| t0205 | Pigtails | Body focus & appearance / Head hair | give_receive |
| t0206 | Bald Girls | Body focus & appearance / Head hair | give_receive |
| t0207 | Head Shaving | Body focus & appearance / Head hair | give_receive |
| t0212 | Depilation | Body focus & appearance / Facial & body hair | give_receive |
| t0214 | Toes | Body focus & appearance / Lower body | give_receive |
| t0215 | Foot Worship | Body focus & appearance / Lower body | give_receive |
| t0216 | Boot Worship | Body focus & appearance / Lower body | give_receive |
| t0217 | Legs | Body focus & appearance / Lower body | single |
| t0221 | Large Labia | Body focus & appearance / Lower body | give_receive |
| t0219 | Big Tits | Body focus & appearance / Torso | single |
| t0226 | Armpits | Body focus & appearance / Torso | give_receive |
| t0223 | Makeup | Body focus & appearance / Face | give_receive |
| t0224 | Lipstick | Body focus & appearance / Face | give_receive |
| t0225 | Freckles | Body focus & appearance / Face | give_receive |
| t0227 | Braces | Body focus & appearance / Face | give_receive |
| t0228 | Tongues | Body focus & appearance / Face | single |
| t0229 | BBW | Body focus & appearance / Body type | single |
| t0230 | BBC | Body focus & appearance / Body type | single |
| t0232 | Older Men | Body focus & appearance / Body type | single |
| t0233 | Older Women | Body focus & appearance / Body type | single |
| t0234 | Size contrast | Body focus & appearance / Body type | single |
| t0235 | Uncut Cock | Body focus & appearance / Body type | give_receive |
| t0236 | Body Modification | Body focus & appearance / Body type | give_receive |
| t0237 | Body worship | Body focus & appearance / Worship | single |
| t0238 | Muscle Worship | Body focus & appearance / Worship | give_receive |
| t0239 | Degradation | Psychological dynamics / Humiliation | give_receive |
| t0240 | Humiliation language | Psychological dynamics / Humiliation | give_receive |
| t0241 | Female humiliation | Psychological dynamics / Humiliation | give_receive |
| t0438 | Male humiliation | Psychological dynamics / Humiliation | give_receive |
| t0242 | SPH humiliation | Psychological dynamics / Humiliation | give_receive |
| t0243 | Objectification | Psychological dynamics / Humiliation | give_receive |
| t0437 | Race play | Psychological dynamics / Humiliation | give_receive |
| t0244 | Fear | Psychological dynamics / Intimidation | give_receive |
| t0245 | Fear Play | Psychological dynamics / Intimidation | give_receive |
| t0246 | Interrogation | Psychological dynamics / Intimidation | give_receive |
| t0247 | Military Interrogation | Psychological dynamics / Intimidation | give_receive |
| t0248 | Hypnosis | Psychological dynamics / Mind control | give_receive |
| t0249 | Mind fucks | Psychological dynamics / Mind control | give_receive |
| t0250 | Mental bondage | Psychological dynamics / Mind control | give_receive |
| t0251 | Emotional Sadism | Psychological dynamics / Emotional | give_receive |
| t0253 | Affectionate Cruelty | Psychological dynamics / Emotional | give_receive |
| t0255 | Dacryphilia | Psychological dynamics / Emotional | give_receive |
| t0257 | Tearing off Clothing | Psychological dynamics / Emotional | give_receive |
| t0258 | Anticipation | Psychological dynamics / Vulnerability | single |
| t0259 | Trust | Psychological dynamics / Vulnerability | single |
| t0260 | Attention | Psychological dynamics / Vulnerability | give_receive |
| t0261 | Blushing | Psychological dynamics / Vulnerability | give_receive |
| t0262 | Secrets | Psychological dynamics / Vulnerability | give_receive |
| t0263 | Dirty talk | Psychological dynamics / Verbal | give_receive |
| t0264 | Praise | Psychological dynamics / Verbal | give_receive |
| t0265 | Graphoerotica | Psychological dynamics / Verbal | give_receive |
| t0266 | Watching & being watched | Watching, exposure & settings / Voyeurism & exposure | give_receive |
| t0269 | Public Play | Watching, exposure & settings / Voyeurism & exposure | single |
| t0268 | Performance for a partner | Watching, exposure & settings / Voyeurism & exposure | give_receive |
| t0273 | Sex in the cemetery | Watching, exposure & settings / Voyeurism & exposure | single |
| t0271 | Sexting | Watching, exposure & settings / Voyeurism & exposure | single |
| t0267 | Private Media | Watching, exposure & settings / Media & performance | give_receive |
| t0272 | Burlesque | Watching, exposure & settings / Media & performance | give_receive |
| t0274 | Pin-Ups | Watching, exposure & settings / Media & performance | single |
| t0275 | Fetish Models | Watching, exposure & settings / Media & performance | single |
| t0276 | Vintage Porn | Watching, exposure & settings / Media & performance | single |
| t0277 | Bellydancing | Watching, exposure & settings / Media & performance | give_receive |
| t0278 | Threesomes | Partner configurations / Group & swinging | single |
| t0286 | FMF threesomes | Partner configurations / Group & swinging | single |
| t0279 | Group encounters | Partner configurations / Group & swinging | single |
| t0280 | Swinging | Partner configurations / Group & swinging | single |
| t0283 | Group service | Partner configurations / Group & swinging | give_receive |
| t0284 | Gangbang | Partner configurations / Group & swinging | give_receive |
| t0436 | MMF threesomes | Partner configurations / Group & swinging | triangle |
| t0281 | Bull / Hotwife / Cuckold | Partner configurations / Cuckold & open dynamics | triangle |
| t0406 | Cuckqueen / stag / vixen | Partner configurations / Cuckold & open dynamics | triangle |
| t0289 | Cuckold Humiliation | Partner configurations / Cuckold & open dynamics | give_receive |
| t0282 | Polyamory with kink | Partner configurations / Cuckold & open dynamics | single |
| t0430 | Exclusivity & Openness | Partner configurations / Cuckold & open dynamics | ? |
| t0285 | Age gap | Partner configurations / Cuckold & open dynamics | give_receive |
| t0433 | Compersion | Partner configurations / Cuckold & open dynamics | triangle |
| t0407 | Top / bottom / side | Partner configurations / Relational frames | diamond |
| t0415 | Intimacy geometry | Partner configurations / Relational frames | diamond |
| t0418 | Erotic intimacy languages | Partner configurations / Relational frames | star-radar |
| t0420 | Erotic love styles | Partner configurations / Relational frames | hexad-radar |
| t0425 | Relational dynamics | Partner configurations / Relational frames | heptad-radar |
| t0287 | Interracial Sex | Partner configurations / Relational frames | single |
| t0291 | Oral sex | Sex acts / Oral | give_receive |
| t0292 | Facefucking | Sex acts / Oral | give_receive |
| t0293 | Facesitting | Sex acts / Oral | give_receive |
| t0294 | Rimming | Sex acts / Oral | give_receive |
| t0295 | Mouth fingering | Sex acts / Oral | give_receive |
| t0296 | Road head | Sex acts / Oral | give_receive |
| t0429 | Licking | Sex acts / Oral | give_receive |
| t0297 | Anal sex | Sex acts / Anal | give_receive |
| t0298 | Training | Sex acts / Anal | give_receive |
| t0299 | Fingering | Sex acts / Anal | give_receive |
| t0300 | Anal fisting | Sex acts / Anal | give_receive |
| t0301 | Pegging | Sex acts / Anal | give_receive |
| t0302 | Handjobs | Sex acts / Manual | give_receive |
| t0303 | Mutual masturbation | Sex acts / Manual | single |
| t0304 | Vaginal fingering | Sex acts / Manual | give_receive |
| t0305 | Nipple play | Sex acts / Manual | give_receive |
| t0306 | Penetration | Sex acts / Insertion | give_receive |
| t0307 | Machines | Sex acts / Insertion | give_receive |
| t0308 | Large objects | Sex acts / Insertion | give_receive |
| t0309 | Stretching | Sex acts / Insertion | give_receive |
| t0310 | Fisting | Sex acts / Insertion | give_receive |
| t0311 | Pumping | Sex acts / Insertion | give_receive |
| t0312 | Urethral | Sex acts / Insertion | give_receive |
| t0313 | Catheters | Sex acts / Insertion | give_receive |
| t0089 | Sounding | Sex acts / Insertion | give_receive |
| t0314 | Facials | Sex acts / Fluids | give_receive |
| t0315 | Creampies | Sex acts / Fluids | give_receive |
| t0316 | Squirting | Sex acts / Fluids | single |
| t0317 | 69 | Positions | single |
| t0318 | Cowgirl | Positions | single |
| t0319 | Doggystyle | Positions | single |
| t0320 | Missionary | Positions | single |
| t0321 | Reverse cowgirl | Positions | single |
| t0322 | Spooning | Positions | single |
| t0323 | Standing Sex | Positions | single |
| t0324 | Queening | Positions | give_receive |
| t0325 | Gorean Slave Positions | Positions | give_receive |
| t0326 | Orgasm control | Orgasm & reproductive play / Control & chastity | give_receive |
| t0327 | Orgasm denial | Orgasm & reproductive play / Control & chastity | give_receive |
| t0328 | Chastity | Orgasm & reproductive play / Control & chastity | give_receive |
| t0337 | Anal Chastity | Orgasm & reproductive play / Control & chastity | give_receive |
| t0335 | Cock Milking | Orgasm & reproductive play / Control & chastity | give_receive |
| t0329 | Edging | Orgasm & reproductive play / Edging & teasing | give_receive |
| t0330 | Teasing | Orgasm & reproductive play / Edging & teasing | give_receive |
| t0336 | Tease & Denial | Orgasm & reproductive play / Edging & teasing | give_receive |
| t0414 | Orgasm dynamics | Orgasm & reproductive play / Edging & teasing | diamond |
| t0422 | Orgasm topography | Orgasm & reproductive play / Edging & teasing | hexad-radar |
| t0331 | Breeding / pregnancy fantasy | Orgasm & reproductive play / Breeding & edge play | give_receive |
| t0332 | Surrogacy fantasy | Orgasm & reproductive play / Breeding & edge play | give_receive |
| t0333 | Oviposition fantasy | Orgasm & reproductive play / Breeding & edge play | give_receive |
| t0334 | Edge Play | Orgasm & reproductive play / Breeding & edge play | give_receive |
| t0338 | Watersports | Fluids & messy play / Watersports & enema | give_receive |
| t0345 | Toilet slave | Fluids & messy play / Watersports & enema | give_receive |
| t0347 | Douching | Fluids & messy play / Watersports & enema | give_receive |
| t0350 | Klismaphilia | Fluids & messy play / Watersports & enema | give_receive |
| t0339 | Lactation | Fluids & messy play / Bodily fluids | single |
| t0343 | Breastfeeding | Fluids & messy play / Bodily fluids | give_receive |
| t0340 | Blood play | Fluids & messy play / Bodily fluids | give_receive |
| t0341 | Spit | Fluids & messy play / Bodily fluids | give_receive |
| t0344 | Creampie Cleanup | Fluids & messy play / Food & messy | give_receive |
| t0346 | Liquor | Fluids & messy play / Food & messy | single |
| t0348 | Nyotaimori | Fluids & messy play / Food & messy | give_receive |
| t0349 | Chocolate | Fluids & messy play / Food & messy | give_receive |
| t0351 | Hunter / prey | Primal & pursuit | give_receive |
| t0352 | Chase scenes | Primal & pursuit | give_receive |
| t0353 | Wrestling | Primal & pursuit | give_receive |
| t0354 | Biting & scratching | Primal & pursuit | give_receive |
| t0355 | Being Overpowered | Primal & pursuit | give_receive |
| t0356 | Manhandling | Primal & pursuit | give_receive |
| t0357 | Pursuit & Capture | Primal & pursuit | give_receive |
| t0358 | Primal | Primal & pursuit | single |
| t0359 | Acts of service | Service & ritual / Domestic & maid service | give_receive |
| t0360 | Domestic service | Service & ritual / Domestic & maid service | give_receive |
| t0369 | Domestic Servitude | Service & ritual / Domestic & maid service | give_receive |
| t0370 | French Maids | Service & ritual / Domestic & maid service | give_receive |
| t0371 | Maid | Service & ritual / Domestic & maid service | give_receive |
| t0365 | Daily tasks | Service & ritual / Domestic & maid service | give_receive |
| t0362 | Grooming rituals | Service & ritual / Grooming & physical service | give_receive |
| t0363 | Dressing a partner | Service & ritual / Grooming & physical service | give_receive |
| t0368 | Foot Massage | Service & ritual / Grooming & physical service | give_receive |
| t0373 | Boot Blacking | Service & ritual / Grooming & physical service | give_receive |
| t0372 | Crawling | Service & ritual / Grooming & physical service | give_receive |
| t0405 | Forniphilia | Service & ritual / Grooming & physical service | give_receive |
| t0361 | Formal etiquette | Service & ritual / Etiquette & ceremony | single |
| t0364 | Permission rituals | Service & ritual / Etiquette & ceremony | give_receive |
| t0366 | Ceremonial scenes | Service & ritual / Etiquette & ceremony | single |
| t0367 | Spiritual play | Service & ritual / Etiquette & ceremony | give_receive |
| t0374 | Religious Play | Service & ritual / Etiquette & ceremony | give_receive |
| t0376 | Seduction scenarios | Fantasy & transformation / Scenarios & fiction | give_receive |
| t0377 | Strangers fantasy | Fantasy & transformation / Scenarios & fiction | single |
| t0378 | Secret identity | Fantasy & transformation / Scenarios & fiction | single |
| t0387 | Celebrity fantasy | Fantasy & transformation / Scenarios & fiction | single |
| t0388 | Reading Erotica | Fantasy & transformation / Scenarios & fiction | single |
| t0391 | Writing Erotica | Fantasy & transformation / Scenarios & fiction | single |
| t0379 | Mythical creatures | Fantasy & transformation / Supernatural & body shift | single |
| t0380 | Aliens | Fantasy & transformation / Supernatural & body shift | single |
| t0381 | Growth / shrinking fantasy | Fantasy & transformation / Supernatural & body shift | linear-sliders |
| t0382 | Body-swapping fantasy | Fantasy & transformation / Supernatural & body shift | single |
| t0383 | Furry transformation fantasy | Fantasy & transformation / Supernatural & body shift | single |
| t0389 | Anime | Fantasy & transformation / Supernatural & body shift | single |
| t0390 | Hentai | Fantasy & transformation / Supernatural & body shift | single |
| t0384 | Gender Play | Fantasy & transformation / Gender & expression | single |
| t0385 | Crossdressing | Fantasy & transformation / Gender & expression | single |
| t0386 | Sissification | Fantasy & transformation / Gender & expression | give_receive |
| t0393 | Androgyny | Fantasy & transformation / Gender & expression | give_receive |
| t0394 | Butches | Fantasy & transformation / Gender & expression | give_receive |
| t0395 | Psycholagny | Fantasy & transformation / Gender & expression | single |
| t0396 | Verbal check-ins | Connection & aftercare / Aftercare & recovery | single |
| t0397 | Cuddling | Connection & aftercare / Aftercare & recovery | single |
| t0398 | Nourishment | Connection & aftercare / Aftercare & recovery | give_receive |
| t0399 | Quiet decompression | Connection & aftercare / Aftercare & recovery | single |
| t0400 | Praise (aftercare) | Connection & aftercare / Aftercare & recovery | give_receive |
| t0402 | Solitude | Connection & aftercare / Aftercare & recovery | single |
| t0401 | Post-scene review | Connection & aftercare / Reflection & rhythm | single |
| t0403 | Next-day check-in | Connection & aftercare / Reflection & rhythm | single |
| t0404 | Affection | Connection & aftercare / Reflection & rhythm | single |
| t0416 | Kink motivations | Connection & aftercare / Reflection & rhythm | star-radar |
| t0431 | Spontaneous sex | Connection & aftercare / Reflection & rhythm | single |
| t0432 | Planned & scheduled sex | Connection & aftercare / Reflection & rhythm | single |
