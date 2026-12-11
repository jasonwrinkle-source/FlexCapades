# Quest TaxoPolemics long-tail experiment — research report

**Date:** 2026-12-11
**Assignment:** `CHATTERINE-2026-12-11-QUEST-LONG-TAIL` (owner-requested, filed by Jason)
**Scope:** Questcapades only. Polis awaits review — not started.
**Status:** Research only. No canonical data changed, no production code, no merge, no deployment.

## 1. The question

TaxoPolemics is the reason-level map underneath FlexCapades: topics, poles, and the
reasons real people give for holding a position. The application is one use of it.
The question this experiment asks is whether the map has independent value apart
from the application — whether it records enough of what real people actually say
to let any conversation recognise a person more faithfully — and whether the
"long tail" of reasons beyond the current three-per-block cap adds anything real.

The experiment does not presume the long tail adds value. It builds the expanded
map, measures what is in it, and proposes the comparison that would test it.

## 2. The control: the canonical Quest taxonomy

The canonical taxonomy is preserved as the experimental control. Nothing in it
was edited. Its source revision is recorded here so the experiment is repeatable.

**Source revision**

| Copy | Location | Revision / hash |
|---|---|---|
| capades-skins | `questcapades.json` (repo root) | `origin/main` ae4dbe6 |
| FlexCapades site-tree mirror | `site-tree/public_html/hosted/data/skins/questcapades.json` | `origin/main` cfa1b001 |
| FlexCapades app copy | `app/data/skins/questcapades.json` | same commit |

All three copies are byte-identical: MD5 `1432f3cceac846ee426916c263e81aaf`.
Counts below were computed from the data itself, not from remembered numbers.

**Verified counts (canonical control)**

| Measure | Count |
|---|---|
| Topics | 82 |
| Reason blocks | 115 |
| Existing reasons (`reasonList`) | 234 |
| Rating dimensions | 143 (54 pole dimensions + 33 single + 28 give/receive × 2) |
| Samples (archetypes + samples) | 20 |

**The three-reason cap as it actually stands.** The cap is a maximum of 3, not a
uniform 3: 3 blocks hold 1 reason, 105 hold 2, 7 hold 3. The typical block has
2 reasons. The long tail therefore roughly triples to quadruples the reasons
per block rather than adding a thin margin.

**Structural quirk that matters.** The 28 give/receive topics (genres, boss
fights, traps, hosting, teaching, and others) carry a *single* `self` reason
block each, not one block per direction. The give and receive ratings are
separate numbers, but the reasons live in one shared block. The experimental
taxonomy preserves that keying exactly (schema compatibility) and tags added
reasons with a `direction` field (`give` / `receive` / `both`) instead of
restructuring the blocks. 159 added reasons carry a direction tag (87 both,
28 give, 44 receive).

**What the control already contains.** Every block has research text, a
statistic (some honestly marked "No reliable statistic found"), and a `move`
(the failure mode). No block lacks research. The control is complete as a
structure; the experiment tests its *breadth* of reasons, not its coverage of
topics.

## 3. Method

Eight researchers worked in parallel, one per Quest category, each reading the
same canonical inventory (topic, block, existing reasons) so additions could be
checked against what was already there.

**Sources.** Academic research on tabletop roleplay (Fine, Bowman, Mackay,
Yee's player motivations, IJRP papers), published surveys (Sly Flourish DM
surveys, the 2020 Troy Press PbtA player survey, D&D Beyond / Roll20 community
data), community discussion (Reddit r/rpg, r/DMAcademy, r/dndnext, ENWorld,
RPG.net, RPoL, Paizo and D&D Beyond forums), firsthand accounts (blogs, actual
play, designer writing, safety-tool documentation such as the TTRPG Safety
Toolkit), and genre criticism.

**Documented vs hypothesis.** A reason counts as *documented* only when it
traces to a real source the researcher retrieved, with 1–3 URLs recorded.
A reason is a *hypothesis* when it is plausible and stated in the voice of a
holder but no source was found — each carries a note on what would verify it.
Hypotheses have no URLs by design. Nothing was invented: no source URL was
fabricated, and claims that could not be sourced were left as hypotheses or
left out entirely (see §6 for examples of restraint).

**Deduplication.** Additions were checked semantically against the existing
reasons in the same block, not just for identical wording. A builder script
re-checked normalised text across the whole taxonomy and dropped 0 near
duplicates; no added reason text repeats across blocks.

**What was not done.** No new topics or poles were added to the taxonomy —
candidate stances are flagged separately (§7). No ratings, samples, or
canonical text were touched. No interviews were conducted; this pass is
desk research over published and posted material.

## 4. What the long tail contains

| Cluster | Blocks | Added | Documented | Hypotheses |
|---|---|---|---|---|
| A — Your seat at the table | 12 | 65 | 65 | 0 |
| B — Systems & weight | 17 | 79 | 71 | 8 |
| C — Genres & settings | 12 | 51 | 49 | 2 |
| D — Dice, death & danger | 18 | 78 | 71 | 7 |
| E — Story & character | 20 | 103 | 98 | 5 |
| F — Combat & challenge | 14 | 69 | 67 | 2 |
| G — The table itself | 16 | 79 | 73 | 6 |
| H — Formats & fandom | 6 | 33 | 28 | 5 |
| **Total** | **115** | **557** | **522** | **35** |

**Totals:** 234 canonical reasons + 557 added = **791 reasons**. Every one of
the 115 blocks gained additions (3–7 per block, mean 4.84). 377 distinct source
URLs support the documented reasons. No block came back empty.

The tail is not more of the same. The kinds of reasons it adds, which the
three-cap structurally excluded, include:

- **Accessibility reasons.** Aphantasia and spatial-memory limits as a reason
  for preferring the grid — not a tactical choice but a perceptual one. Diceless
  play as an accessibility stance. A phone at the table as an ADHD fidget
  lifeline rather than a distraction. Music actively harmful on video calls,
  recorded as a counter-voice inside an enthusiasm block rather than suppressed.
- **Identity and professional reasons.** Professional GMing as a livelihood.
  Co-GMing as a named seat. Teaching new players as table succession — keeping
  the table alive by growing the next GM.
- **Social and relational reasons.** Gap-filling as a reluctant compromise
  ("someone has to play the cleric"), not an identity. Hosting's real money
  cost. The scheduler's emotional labour. Being taught, from the taught
  player's side — nearly all teaching material is teacher-side.
- **Practical and logistical reasons.** Hexcrawl and West Marches play as a
  *scheduling* solution, not just an aesthetic. Hybrid play (one remote player
  Zoomed into an in-person table) as a valued mode. Session zero as a
  revisitable living agreement rather than a one-off meeting.
- **Economic reasons.** Book hoarding as out-of-print insurance and idea
  mining. Dice collecting as sensory material and per-character sets — a
  different hobby from book collecting, though the taxonomy files them together.
- **Mediated and fandom reasons.** Deliberate non-consumption of actual play:
  people who avoid polished shows on purpose because they make a home game
  feel inadequate (the "Mercer effect"). Watching small or indie streams for
  reasons the Critical Role-centric literature never covers.
- **Negative and settlement stances.** Stances held *against* something or as a
  settlement: "balanced" and "medium-crunch" defended as a compromise, almost
  never championed as an identity; incidental loot as a default rather than an
  advocated position; the anti-boss stance existing only as design critique,
  not player advocacy.

The most useful single finding is probably the negative one: several blocks
are not "positions with reasons" so much as *defaults, settlements, or absences*
that the taxonomy's symmetrical shape dresses up as stances. The long tail
makes that visible instead of hiding it.

## 5. Where the tail runs thin

Honest thin spots, recorded per block in the cluster files:

- **Settlement blocks near their ceiling.** `xqu0083 balanced` (combat share)
  gained 0 documented reasons and 3 hypotheses — it is defended as a
  settlement, almost never championed. `xqu0009 medium-crunch` is the same.
  These blocks are probably near their real ceiling; more reasons would be
  padding.
- **GM-side reasons are thin across the board.** Most discussion is
  player-facing or literary. Genre GM motivations beyond the existing "toybox"
  reasons were hard to source. Teaching is almost entirely teacher-side.
  Zero-prep advocacy is almost entirely GM-side (workload and anxiety); the
  player-side case for preferring a zero-prep table is barely documented.
- **Genre sub-modes.** Weird West has almost no firsthand "why I love this
  genre" testimony outside Deadlands. Non–Star Wars space opera is thin.
  Horror GM testimony is thin next to player-facing horror discussion.
- **Incidental and default stances.** Incidental loot, TPK relish, and the
  "heist planning is the fun" stance are asserted to exist but lack firsthand
  advocates in retrieved sources; they are recorded as gaps, not documented
  reasons.
- **Single-designer dependence.** Structured-sandbox advocacy traces almost
  entirely to one designer (Justin Alexander / The Alexandrian); independent
  second sources are scarce.
- **Analogy, flagged.** A few reasons transfer by analogy (open-world video
  games for sandbox play; an Instagram reel summary for GM-authored mystery,
  corroborated by a forum thread). Each is flagged in its note or gaps field,
  not presented as direct tabletop evidence.

## 6. Restraint: what was left out

The researchers left material out rather than force it, which is evidence the
documented/hypothesis line held:

- The therapeutic-GM angle (a poster calling their table "more group therapy
  instead of hack and slash") was left out for lack of a dedicated source.
- Solo journaling's therapeutic claims are contested — no published trial of a
  commercial solo journaling RPG exists, and a 2018 review found no significant
  expressive-writing effect — so the reflective motive is framed as
  self-reported practice, not evidenced outcome.
- One near-duplicate was deliberately not claimed: post-apocalyptic
  generational rebuilding restates an existing reason.
- The ADHD fidget reason cites general ADHD literature with an explicit caveat
  that it is not tabletop-specific.

## 7. Missing topics and poles (flagged, not added)

37 candidate stances were flagged where real discussion treats a position as
distinct but the taxonomy has no pole for it. They are **not** in the
experimental taxonomy — they are listed here and in the coverage summary for a
separate ruling. Grouped:

**Missing seats and roles (xqu0001, xqu0005):** Co-GM / assistant GM; GM-with-a-PC
(DMPC); spectator at a live table; GM-less vs GM-full as two stances.

**Missing system stances (xqu0009, xqu0072, xqu0081, xqu0082):** freeform/diceless
play as distinct from rules-light; no-advancement / static characters;
session-based and downtime advancement; table-consensus rulings; random/rolled
builds.

**Missing genre modes (xqu0018, xqu0019, xqu0023, xqu0024, xqu0025):** hard SF vs
science fantasy; cosmic vs folk/gothic horror; street-level vs cosmic supers;
post-masquerade urban fantasy; alternate history vs strict historical.

**Missing death, danger, and resolution stances (xqu0028, xqu0032, xqu0033,
xqu0035):** fudging *up* against the players; death as transformation (returned
changed); TPK-proof by design; cards as oracle only.

**Missing story stances (xqu0036, xqu0037, xqu0042, xqu0043, xqu0045, xqu0074,
xqu0078):** linear structure vs GM force (conflated in "Guided story"); PC-PC
vs PC-NPC romance; non-violent/social vs lethal PvP; short-arc / mini-campaign
between one-shot and long campaign; emergent no-answer mystery (Brindlewood Bay
style); earnest/heroic tone with no pole in the comedy×darkness cross;
mixed/switching first↔third person stance.

**Missing combat stances (xqu0046, xqu0050, xqu0077, xqu0083):** gridless map /
zones and range bands as a third option; boss as negotiable / non-combat climax;
hybrid "player proposes, character rolls to confirm"; principled zero combat.

**Missing table stances (xqu0055, xqu0056, xqu0059, xqu0063, xqu0075):**
"Ask first" / "Yes, please" content-requesting as distinct from
boundary-setting; GM-only devices; hybrid play; tactical-only table talk;
session zero as a revisitable agreement.

**Missing fandom stances (xqu0066, xqu0067, xqu0071):** deliberate
non-consumption of actual play (podcasts and streams) because polished shows
make home games feel inadequate; dice collecting and book collecting as two
distinct hobbies filed under one topic.

The pattern in the flags is itself a finding: the taxonomy's symmetrical,
balanced shape systematically misses *asymmetries* — stances that exist only on
one side (deliberate non-consumption, TPK-proof, zero combat), stances that
split a topic the taxonomy treats as one (dice vs books, PC-PC vs PC-NPC
romance), and stances that are practices rather than preferences (revisiting
session zero, table-consensus rulings).

## 8. Does the long tail add value?

Not proven — and this report does not claim otherwise. What the evidence
supports:

**For the tail being real.** Every block gained documented reasons (522 of
them, 377 distinct sources). The additions are not rewordings: they include
whole kinds of motivation the cap excluded (accessibility, identity,
logistics, economics, mediated fandom). The give/receive direction split alone
produces reasons that cannot live in a single shared block without blurring.
The tail is a real record of human variety, not padding.

**Against equating density with value.** Density is uneven and partly an
artifact of how much a stance is discussed online, not how widely it is held.
Several blocks are near their ceiling. Some additions are settlements and
defaults, not advocacies — useful as a record, but they do not make a
conversation *better* at recognising a person, they make it more honest about
what a stance is. And nothing in this pass involved a real person: no one has
yet endorsed or rejected a single added reason. A reason nobody endorses is
not value, however well documented.

**Verdict.** The long tail adds *coverage* — that is established. Whether it
adds *value* is exactly what the comparison in §10 must test. The honest
prior is mixed: the tail should help on breadth (more of a real person's
reasons are present to be recognised) and may hurt on precision (more
suggestions to sift, more chances to misfire). The comparison is designed to
measure both, not to confirm a hope.

## 9. Coverage and sampling limitations

- **English-language only.** No non-English sources were consulted. The
  tabletop world is larger than the Anglophone internet.
- **Platform skew.** Reddit, ENWorld, and RPG.net dominate the sources.
  Discord, private tables, and non-indexed communities are absent.
- **System skew.** D&D 5e and its orbit dominate discussion volume; OSR and
  story-game sources are dense but narrow; many systems have no firsthand
  advocacy literature at all.
- **Self-selection.** The surveys cited (Sly Flourish, Troy Press, community
  polls) are self-selected; two canonical statistics the inventory already
  carries are self-selected polls, noted in the gaps fields.
- **No interviews.** This pass is desk research. No one was asked anything.
  Firsthand accounts are quoted from public posts, not elicited.
- **Search-result sampling.** Sources are what search returned and the
  researchers opened in one pass. Absence from this report is absence from
  that pass, not proof of absence in the world.
- **Single pass, no inter-rater reliability.** Eight researchers, one pass
  each, no second reader per block. The documented/hypothesis line was held
  by discipline and spot-checking, not by independent re-review.
- **Temporal snapshot.** Sources as of December 2026. Community discussion
  moves; a 2027 re-pass would find different emphases.
- **Verification is URL-level.** Sources were verified as retrieved pages,
  not fact-checked line by line. A cited thread may itself be wrong, jokey,
  or unrepresentative — the reason is documented as *stated*, not as true.

## 10. Proposed comparison: ordinary conversation vs original vs expanded taxonomy

**Purpose.** Test whether the expanded taxonomy helps a conversation recognise
a real person better than (a) an ordinary LLM conversation with no taxonomy
and (b) the original three-cap taxonomy — isolating the value at the *reason*
level, not the rating level.

**Arms (three, same topics, same flow).**

- **Arm 0 — ordinary LLM conversation.** A person talks with a generic LLM
  about their tabletop tastes across ~10 First Ladder Quest topics. No
  taxonomy, no reason list. Afterwards the LLM writes up what it learned
  (positions + reasons, in its own words).
- **Arm 1 — original taxonomy.** The same conversation, but the look-back
  draws its predicted reasons only from the canonical 234-reason vocabulary,
  and the confirm step offers only those reasons.
- **Arm 2 — expanded taxonomy.** Identical flow to Arm 1, except the
  look-back draws from the 791-reason experimental vocabulary.

Arms 1 and 2 differ in exactly one variable: the reason vocabulary. That is
what isolates reason-level value. Arm 0 isolates the taxonomy's value against
no taxonomy at all.

**Participants and materials.**

- **Phase A — synthetic (pilot).** 5 fictional users with known ground-truth
  ratings *and* known ground-truth reasons on 10–12 Quest topics, written
  before the arms run (same harness pattern as the conversational-cartography
  validation: a deterministic reference look-back as the AI stand-in, so the
  measurement is of the vocabulary, not of a live model's variance).
- **Phase B — real users (pilot).** 5 users per arm (15 total), Quest only,
  consented, on their own devices. No ratings recorded, screenshotted, or
  retained beyond the session without explicit consent; reason endorsements
  recorded as counts only.

**Procedure per participant.** A 30-minute conversation covering ~10 First
Ladder topics. A look-back produces predicted ratings and reasons. The
participant confirms, corrects, or drops each suggested reason (the On Deck
confirm surface in Arms 1–2; an equivalent list in Arm 0). Nothing is recorded
before confirm. Each round's confirmed ratings feed the next prompt, as in the
existing circular pattern.

**Metrics (reason-level).**

| Metric | Definition | Why it matters |
|---|---|---|
| Recall of self-stated reasons | Fraction of the person's own stated reasons present in the suggestions | Breadth — the tail's claimed win |
| Precision of suggested reasons | Fraction of suggested reasons the person endorses | Cost of breadth — the tail's risk |
| False-inference rate | Suggested reasons the person actively rejects / contradicts | Harm, not just noise |
| Discovery rate | Endorsed reasons the person says they would not have articulated unprompted | Value beyond mirroring |
| Long-tail hit rate | Of the endorsed reasons in Arm 2, what fraction came from `#LT` additions | Direct measure of the tail's contribution |
| Time to complete | Minutes to cover the topic set | Cost of a larger vocabulary |
| Satisfaction | One question: "did this feel like you?" (1–5) | The person's own verdict |

**Pass criteria (pilot, not proof).** Expanded recall ≥ original recall + 15
points; precision ≥ 0.80 in both taxonomy arms; false-inference rate ≤ 5%;
discovery rate > 0; long-tail hit rate reported, not thresholded (it is the
finding, not the gate); time increase ≤ 20%; no arm's satisfaction below the
others by more than 1 point. Arm 0 reported as baseline for context, not
gated.

**Blinding and analysis.** The scorer of endorsements is blind to arm. The
participant is not told which vocabulary is in play. Analysis is per-reason
endorsement tables, per-block breakdowns (which blocks' long-tail reasons
actually got endorsed — that is the actionable result), and qualitative notes.
A reason nobody endorses is reported as such, however well documented.

**Risks.** Synthetic profiles inherit the researchers' blind spots — Phase A
can only confirm the vocabulary covers what the researchers imagined. Small
N in Phase B means the pilot can falsify a large effect, not establish a
small one. LLM variance in Arm 0 is a confound the harness cannot fully
remove. Reason endorsement is not the same as reason truth — a person can
endorse a flattering misreading. The comparison tests the vocabulary, not the
taxonomy's topic/pole structure (the 37 flagged missing stances are a separate
question).

**Decision point.** After the pilot: adopt the expansion as-is, adopt
partially (keep only the long-tail reasons that were actually endorsed), or
reject it. The per-block endorsement table is what makes a partial adoption
possible — the tail does not have to be all or nothing.

## 11. Deliverables and traceability

All on isolated branch `yobiche/quest-long-tail-2026-12-11` from
`origin/main` cfa1b001. No canonical file was touched; the branch carries only
new research files.

| File | Contents |
|---|---|
| `docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-canonical-inventory.json` | Control: all 82 topics, 115 blocks, 234 reasons verbatim, with source revision |
| `docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-experimental-taxonomy.json` | Experimental taxonomy: canonical reasons verbatim + 557 added reasons (`#LT` IDs, provenance per reason) |
| `docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-coverage-summary.json` | Per-cluster stats, blocks without additions (none), near-duplicates dropped (0), all 37 missing-pole flags, full source list |
| `docs/collaboration/RESEARCH/build-experimental-taxonomy.py` | Builder script that assembled the taxonomy from inventory + cluster files (reproducible) |
| `docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-research-report.md` | This report |

Cluster working files live outside the branch at
`~/workspace/scratch/quest-long-tail-research/cluster-{a..h}.json`.

**ID scheme.** Canonical reasons keep their IDs (`R:<topicId>:<blockKey>#<n>`)
and text verbatim. Added reasons are `R:<topicId>:<blockKey>#LT<n>`, a
separate namespace that cannot collide with any future canonical numbering.
Each added reason carries `status` (documented/hypothesis), `direction`
(give/receive/both/null), `sources` (URLs, documented only), and `note`.

**Verification performed.** All 234 canonical reasons present and unchanged
in the taxonomy (0 missing, 0 changed). All 557 added reasons carry a status;
0 documented reasons lack sources; 0 hypotheses carry sources. All added IDs
unique. No added text repeats across blocks. Topic and block IDs match the
inventory exactly.

## 12. What is not claimed; next steps

- Not claimed: that the long tail adds value. That is the comparison's job.
- Not claimed: that the 37 flagged stances should become poles. They are
  flags for a separate ruling.
- Not claimed: representativeness. The sampling limits in §9 stand.
- Next step if approved: run the §10 comparison pilot (Phase A synthetic
  first — cheap, no humans — then Phase B real users).
- Polis awaits review. It was not started and is not part of this delivery.
- The experimental taxonomy is not a candidate for the live skin. It is a
  research artifact on an isolated branch until the comparison says otherwise.
