# Appropriateness Batch 1 (Sex) — validation against full skin text

Validated 2026-12-16 against `flex/app/data/skins/sexcapades.json` as it stands locally
(question, widget type, arm/pole labels, hovertips, notes, and per-pole reason lists),
not the compact inventory the scan used. No edits, no pushes.

## Headline discrepancies in the scan's basis

- The skin file contains **351 topics**, not the scan inventory's 370 (and not 380).
  PVC/vinyl (t0154) and sounding/urethral (t0089) merges are present locally.
- **11 of the 110 flagged topics do not exist in the skin at all**: t0155 Vinyl and
  t0312 Urethral (the two just merged — correctly gone), plus t0318 Cowgirl,
  t0319 Doggystyle, t0321 Reverse cowgirl, t0322 Spooning, t0324 Queening,
  t0325 Gorean Slave Positions, t0352 Chase scenes, t0357 Pursuit & Capture,
  t0358 Primal. Their neighbours (facesitting t0293, Gor t0132) exist; hunter/prey
  (t0351, cited as merge target) is also absent. These nine are inventory ghosts,
  not live defects — but note positions (cowgirl etc.) and primal/hunter-prey are
  therefore genuine coverage gaps if Jason wants them, as additions, not repairs.
- Several "single rating" flags are already `give_receive` in the skin with anchored
  arms/reasons (t0045 Escape play outright cured; t0097, t0119 similarly anchored).
- A recurring cure: body-trait topics (t0221, t0225, t0227, t0235) use on-them/on-me
  arms whose reasons are attraction / being-desired-for-the-trait — appeal on both
  sides, not descriptive possession. The scan read the question stem only.

## Counts

| Outcome | Count |
|---|---:|
| A — mechanical/editorial (reword, narrow, rename, anchor) | 24 |
| B — re-pole / widget conversion | 24 |
| C — split / merge / retire / add | 24 |
| D — Jason substantive ruling | 10 |
| Dropped — reasons/text already cure, or topic absent | 28 |
| **Total flagged** | **110** |

82 flags stand in some form; 28 drop (11 absent, 17 cured by full text).
Batch movement vs scan: A 14→24 (many B/C items reduce to rewording once reasons
are read), B 42→24, C 43→24, D 11→10.

Migration note from the scan stands unchanged: any repair changing what a rating
means archives old ratings and starts unrated; never invent/average/carry-down;
tombstone retired IDs. Several A narrowings (t0084, t0166, t0279, t0326) still
archive, since a reasonable rater could have included the excluded part.

## A — Mechanical / editorial (24)

- t0003 Collars & symbols — arms/reasons rate collaring/wearing appeal (promise/commitment); reword question from "what does it mean" to appeal, no split needed.
- t0007 Scene-based roles — reasons already frame scene-bounded vs fixed role; reword question to that stance (which role lives in archetypes t0423), no radar.
- t0036 Speech restriction — reasons explicitly rule-only ("no device does this"); delete "or by gag" from question.
- t0049 Waterbondage — reasons explicitly keep head clear/breathing safe; delete "held under" from question (breath restriction remains a coverage gap, Batch C add).
- t0084 Cock and Ball Torture — narrow to sustained squeezing/stretching/composed torment (no other topic covers it); striking stays with t0081–t0083.
- t0086 Knife Play — reasons are never-cut throughout; reword "cut or never cut" to no-cut blade play (cutting is t0073).
- t0097 Extreme endurance — already give/receive with anchored reasons (accompany/push vs endure); reword question to name both arms.
- t0098 Temperature — reasons make hot/cold contrast itself the position; reword to contrast play, cold-only stays t0099.
- t0166 Heels & boots — rename/narrow to Boots (styles, tread, shaft in reasons); heels left to t0167. No new topic needed.
- t0169 Retifism — reasons explicitly shoe-as-object, distinct from foot/wearer topics; narrow question to object focus.
- t0206 Bald Girls — arms/reasons already rate attraction and being desired for bareness; rename gender-neutral (e.g. Bald / shaved head) so bald men have a home.
- t0212 Depilation — reasons say "area by negotiated area"; reword to body depilation excluding head.
- t0240 Humiliation language — language topic is clean; narrow neighbour t0239 Degradation ("being talked down") to non-verbal acts.
- t0259 Trust — reasons rate appeal of trusting/being trusted; reword question away from "how much trust required".
- t0263 Dirty talk — reasons already separate praise/degradation registers; narrow question to explicit erotic description.
- t0279 Group encounters — reasons make crowd/roomful the position; narrow to four-plus, threesomes/swinging keep their topics.
- t0306 Penetration — reasons are explicitly vaginal; rename/reword to vaginal penetration, filling the plain-intercourse gap.
- t0309 Stretching — reasons are explicitly anal (sphincter, training progression); specify anal in name/question, distinct from t0298 comfort-training by size goal.
- t0311 Pumping — reasons specify erection/fullness; specify penile pumping in name/question.
- t0326 Orgasm control — reasons centre permission/schedule authority, distinct from denial/edging/chastity acts; narrow question to permission control.
- t0347 Douching — reasons frame erotic care ritual; reword question to make erotic-appeal framing explicit vs hygiene prep.
- t0361 Formal etiquette — narrow to titles/postures/forms of address; general protocol stays t0002.
- t0418 Erotic intimacy languages — already star-radar (independent poles); rename/re-anchor Words pole to adoration only (drop degradation from hovertip/reason) and Autonomy pole to presence/attention as its reasons describe.
- t0422 Orgasm topography — already hexad-radar, reasons first-person; anchor question to "in your body" (inapplicable anatomy = no position); psychic pole is an experienced location, keep.

## B — Re-pole / widget conversion (24)

- t0132 Gor — single rating, Master/kajira/free seats and commitment level unexpressed; directional arms plus commitment anchor.
- t0143 Pirates — single; pirate vs prize seats both in reasons, unexpressed in rating; give/receive arms.
- t0148 Robots — single; robot vs programmer seats; give/receive arms.
- t0195 Inflatables — single, seat unstated and popper/non-popper split in reasons; give/receive arms (and clarify insertable vs balloon scope in wording).
- t0196 Harnesses — single, reasons wearing-only; wear/partner arms.
- t0237 Body worship — single, worshipping vs being worshipped both in reasons; give/receive arms (cf. t0238 Muscle Worship).
- t0271 Sexting — single, send vs receive; give/receive arms.
- t0275 Fetish Models — single, model vs view/collect; directional arms.
- t0281 Bull / Hotwife / Cuckold — triangle of complementary seats, empty pole text; per-seat arms/radar.
- t0286 FMF threesomes — single, seat unstated, widget mismatched with t0436; anchor seat / per-seat arms aligned with MMF repair.
- t0316 Squirting — single, squirting vs watching; give/receive arms.
- t0379 Mythical creatures — single, become vs partner-as-creature; give/receive arms (absorbs t0140 merge, Batch C).
- t0380 Aliens — single, alien vs abductee seats in reasons; directional arms.
- t0385 Crossdressing — single, dressing self only; wear/partner arms.
- t0406 Cuckqueen / stag / vixen — same complementary-seat triangle defect as t0281, empty pole text; per-seat arms/radar.
- t0407 Top / bottom / side — diamond with Versatile pole double-counting top+bottom and power/penetration conflation; remove versatile or convert to independent sliders.
- t0409 Sensation / power / intimacy — compatible drivers forced into triangle distribution; independent radar sliders.
- t0414 Orgasm dynamics — diamond mixing process (edging) with outcomes; radar or split process/outcome (ruined reasons already distinguish ruined from denied — fix pole label in passing).
- t0415 Intimacy geometry — combinable shapes forced into diamond; independent radar sliders.
- t0423 BDSM archetypes — Switch pole summarises opposed role poles on the same radar; remove/derive switch.
- t0424 Sensory modalities — impact is a mode among channels, visual/gustatory missing; re-pole to true channels.
- t0433 Compersion — triangle mixes belief/experience/aspiration; re-pole to experience vs aspiration, drop not-real vertex.
- t0434 24/7 or scene-only — "depends/negotiated" vertex is not a span position; replace with a real span (e.g. occasional/ritual-only).
- t0436 MMF threesomes — "situational" vertex not a position, seat unstated; replace pole and anchor seat, aligned with t0286.

## C — Split / merge / retire / add (24)

- t0004 Reward & correction — opposite-valence acts at one rating despite unified-feedback reasons; split reward / correction.
- t0081 Ball Kicking — explicitly inside t0082 Ballbusting wording (hand, knee, or kick); merge, keep kick reasons.
- t0101 Electrical Play — generic re-counts t0111 Violet Wand and t0114 Tens Unit; narrow to other e-stim or retire.
- t0124 Infantilism — labels/reasons near-identical to t0121 ABDL; merge into ABDL.
- t0125 Caregiver — generic re-counts caregiver sides of t0121/t0122/t0126; retire generic.
- t0126 Mommy/girl — gendered subset of t0122 DDlg (mommy already a DDlg seat); merge with gender reasons.
- t0127 Authority roles — generic re-counts teacher/doctor/librarian; retire or narrow to unlisted authorities (officer, boss).
- t0130 Medical — exam/instruments wording duplicates t0129 Doctor/patient; merge.
- t0136 Pet — generic re-counts puppy/pony/piggy; retire or narrow to other species.
- t0140 Creature fantasy — overlaps t0379 Mythical creatures and t0383 Furry transformation with no distinct facet; merge into directional creature topic (t0379, Batch B).
- t0142 Historical — generic re-counts 1950s/Victorian/pirates/medieval; retire or narrow to unlisted eras.
- t0168 Pumps — subset of t0167 High Heels as worded; merge with style reasons (office/dangling facet survives as reasons).
- t0176 Uniforms (general) — single-rating generic re-counting military/schoolgirl/maid/suit topics, seat also unstated; retire or narrow to unlisted uniforms.
- t0181 Lingerie — generic re-counting fishnets/stockings/corsets/panties, arm reasons also crossed; narrow to unlisted lingerie or retire.
- t0244 Fear — fear itself vs t0245 Fear Play staging rate the same position twice; merge.
- t0247 Military Interrogation — interrogation plus military frame, both already topics; merge into t0246 with frame reasons.
- t0267 Private Media — record / be recorded arms exist, but keep/share-beyond-scene boundary is a third position; split sharing stance out.
- t0268 Performance for a partner — near-identical to t0266 Watching & being watched (audience-of-one reasons both sides); merge.
- t0278 Threesomes — generic re-counts FMF/MMF, other shapes homeless; retire generic, add missing shapes or shape-neutral seat-anchored topic.
- t0280 Swinging — full-swap vs same-room/soft-swap bundled in question and reasons; split.
- t0336 Tease & Denial — conjunction of t0330 Teasing and t0327 Orgasm denial; retire conjunction.
- t0359 Acts of service — generic re-counts domestic service/maid/grooming and intimacy-languages service pole; retire or narrow to unlisted service.
- t0370 French Maids — labels identical to t0371 Maid, uniform/chores/service wording overlaps; merge with outfit reasons.
- t0384 Gender Play — single-rating umbrella over crossdressing/sissification/androgyny/butches, direction absent; retire or narrow to unlisted gender play with arms.

Coverage-gap additions (Batch C, from scan, spot-checked absent in skin): kissing/making
out, non-foot massage, shower/bath play, rope bondage/shibari, suspension, blindfolds/
sensory deprivation, wax play, breath restriction as its own anchored topic, positions
(cowgirl/doggystyle/etc. — see absent list above), primal/hunter-prey. Negotiation,
safer-sex, privacy, and partner-preference topics remain Batch D scope calls.

## D — Jason substantive ruling (10)

- t0017 Female Supremacy — ideology vs submitting vs being the ruling woman; ruling-man/same-gender variants homeless. Ruling: scope and gender anchoring.
- t0021 Pro Domme — hire vs be-hired arms, male professional counterpart absent. Ruling: add counterpart / reframe arms.
- t0230 BBC — race and size bundled in one single rating; reasons name the script honestly but cannot unbundle it. Ruling: split size from race-specific preference, or keep as named script.
- t0269 Public Play — reasons describe lawful/consensual-audience version, question still rates bystander risk. Ruling: split consensual exhibition from bystander-risk play.
- t0287 Interracial Sex — own/partner race unanchored, attraction vs taboo; note distinguishes it from race play. Ruling: anchoring or deliberate openness.
- t0334 Edge Play — umbrella over listed topics, labels "push past safe" undefined direction. Ruling: define as risk-appetite stance or retire umbrella.
- t0346 Liquor — intoxicant vs poured-on-skin vs drunk-from-body bundled, consent-relevant. Ruling: split intoxication appeal from body-shot/mess play.
- t0430 Exclusivity & Openness — sexual permeability vs romantic polyamory on one triangle; open-but-romantically-closed homeless. Ruling: split axes.
- t0435 Financial domination — triangle classifies belief (real/fetish/exploitation), no pay/receive appeal. Ruling: split directional appeal from classification stance.
- t0437 Race play — seats/races unanchored, reasons carry consent frame but not position. Ruling: anchor seats or record deliberate openness.

Plus scan's scope rulings: whether negotiation infrastructure, safer-sex/contraception
stance, privacy/discretion stance, and orientation/partner-gender preference belong on
this map at all.

## Dropped — cured by full text or absent (28)

Absent from skin (11): t0155 Vinyl (merged into t0154 PVC / vinyl — done),
t0312 Urethral (merged into t0089 Sounding / urethral play — done),
t0318 Cowgirl, t0319 Doggystyle, t0321 Reverse cowgirl, t0322 Spooning,
t0324 Queening (covered by t0293 Facesitting), t0325 Gorean Slave Positions,
t0352 Chase scenes, t0357 Pursuit & Capture, t0358 Primal — none exist as topics;
treat any return as Batch C additions with directional arms from the start.

Cured by question/reasons/widget (17):

- t0045 Escape play — already give/receive (devise puzzle vs struggle/solve), escape-success anchor in reasons.
- t0096 Heavy marking — welts/duration/craft position distinct from t0095 Bruises as souvenir; facet is real.
- t0119 Smoking — arms/reasons already perform-for-partner vs watch/smell; complementary as worded.
- t0221 Large Labia — on-them/on-me attraction and being-desired arms, not descriptive possession.
- t0225 Freckles — same on-them/on-me appeal structure.
- t0227 Braces — same; reasons frame adult chosen treatment.
- t0234 Size contrast — reasons explicitly make the gap itself, either direction, the position; single appeal is coherent.
- t0235 Uncut Cock — on-them/on-me attraction/being-desired arms.
- t0236 Body Modification — question/reasons already narrow to ink/piercings, permanence, authored body; no tattoo topic exists to duplicate.
- t0282 Polyamory with kink — kink inside multiple loving bonds is a facet neither t0430 nor t0415 rates.
- t0331 Breeding / pregnancy fantasy — question and reasons explicitly fantasy-only, contraception-bound, distinct from wanting pregnancy; actual-intent is a gap, not a conflation here. (Drops out of Batch D.)
- t0339 Lactation — reasons/note explicitly distinguish milk production/flow from t0343 nursing act; single milk-focus appeal coherent.
- t0369 Domestic Servitude — lived-arrangement position distinct from t0360 chores; span facet is servitude-specific, not just t0434.
- t0374 Religious Play — confessor/penance/taboo reasons distinct from t0367 Spiritual play reverence/surrender.
- t0389 Anime — question/reasons already erotic appeal to drawn characters/worlds, distinct from t0390 Hentai explicit media.
- t0404 Affection — mutual-concept single appeal, in/out of scene stated in question and reasons; direction arms would falsify it.
- t0425 Relational dynamics — Sternberg's seven named forms are held positions with distinct reasons on an independent radar; component sliders would lose the forms. (Aggregate double-count only if scores are summed across poles — a scoring question, not a topic defect; same caveat applies to t0423 if Jason prefers keeping Switch.)
