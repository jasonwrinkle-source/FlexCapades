# Questcapades rating coherence audit — Clawdia's independent findings

Author: Clawdia, 2026-11-30. Written independently against
[the audit brief](QUEST-RATING-COHERENCE-AUDIT.md), before reading any
other auditor's findings; reconciliation follows separately.

Method: all 82 current Quest topics (ids xqu0001–xqu0083; xqu0047 does
not exist) taken from the skin JSON, with each topic's **rendered**
widget verified against the app's widget-assignment chain (loader
registry → legacy labels → type fallthrough), not assumed from
configuration. Rendered forms: 2 triangles, 9 trilinear lines,
8 xy-switchboxes, 25 give/receive cross-slider pairs (Advocacy and
Receptivity crosses, each leaning between the topic's two role verbs
with its own appetite arm), 38 singles (one appetite slider,
−100…+100, under the skin's meter word "fun"). Verdicts use the
brief's vocabulary: retain / reword / relabel / change widget / split /
remove. Nothing here is implemented; per the brief, no rating meaning
changes silently.

## Cross-cutting findings

**C1. The measurement model mostly fits — the exceptions are
concentrated.** Activities are rated by enjoyment (singles, cross
appetite arms), conventions by advocacy/receptivity (crosses, dual
placements), experience characteristics by preference (spectra). The
misfits are specific: three spectra that are not continua (C5 in the
table: Advancement, Build optimisation, Loot), a handful of singles
whose construct is not "fun" (C3), and four singles hiding a role pair
or a norm (Teaching, Moral dilemmas, Character death, Phones).

**C2. Unfamiliar / indifferent / uninterested: two of three are
representable; do not add a control.** Indifferent is a placed 0 on
every slider form (and the centre of every spectrum); uninterested is
negative appetite; the marks add explicit no-stake (indifferent) and
red-line (a boundary — correctly distinct from mere disinterest).
Unfamiliar has no representation: it collapses into *unrated*, which
the ladder also uses for "not reached yet". Recommendation is
semantic, not structural: exports and any DM layer must treat unrated
as **unknown**, never as neutral or as tacit consent — and a rater who
has never tried an activity should be counselled (in help text, not a
new control) to leave it unrated rather than zero it.

**C3. The meter word "fun" mismeasures the norm and logistics
singles.** The skin's meter is "fun" globally; per-topic meter
overrides exist in the format and are unused in Quest. Session zero
and Safety tools measure **value/adoption**, not fun — a low "fun"
score for lines & veils reads as opposition to a consent layer, which
is a meaning the rater may not intend and a DM must not infer.
Scheduling measures tolerance/commitment; Romance measures appetite
and comfort (a willingness construct — per the brief, willingness is
not enjoyment, and this topic is exactly where they diverge).
Recommend per-topic meter words: Session zero → "value", Safety
tools → "value", Scheduling the game → "commitment", Romance in
game → "appetite". No widget or scale changes; stored values keep
their numeric meaning, only the label of the construct is corrected.

**C4. All 25 give/receive topics lack hovertips.** Every cross-pair
topic's verbs ("run it / play in it", "set them / spring them") carry
no gloss; a newcomer who does not know what "running" a game means
gets no help on precisely the topics whose questions presume GM
literacy. (As of today the topic hovertip at least falls back to the
question text; the verbs themselves remain unexplained.) Recommend
authoring hovertips for the 25 — data work for the owner's ruling,
noted here because it gates newcomer comprehensibility for a third of
the skin.

**C5. Three overlaps to resolve by wording, not removal.**
Character death (single) vs Character Mortality (trilinear): the
first is about finality and aftermath, the second about likelihood —
distinguishable, but only if the single is reworded and re-widgeted
(see table). Game mastering / Playing a character (singles) vs Your
seat (triangle): proportion of seat time vs appetite per role — a
sound pairing, retain both. Spectating / Watching streams /
Actual-play podcasts: three media of the same posture, retain as a
family.

**C6. Receptivity survives the audit.** Cross pairs carry a full
Receptivity cross per topic; polygon widgets carry dual placements;
spectra and switchboxes rate a position whose receptivity is the
position itself. Singles have no receptivity channel, which is
correct: for a single appetite, willingness *is* the appetite. No
change.

**C7. Migration rules for whatever the owner adopts.** Rewords and
meter-word changes: no migration (ids, poles, scales untouched).
Pole **reorders** on trilinear topics (Build optimisation, Loot):
stored stances are keyed by pole, so profiles survive; sample/
archetype exports should be re-derived and spot-checked after.
**Widget changes** (Advancement, Character death, Phones, Teaching,
Moral dilemmas): the old single values cannot be mapped honestly
onto the new semantics — retire them to unrated with a profile
migration note, visibly, never silently.

## Topic-by-topic

### Your seat at the table
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Your seat | triangle | Retain | Roles genuinely mix; rotating *is* the blend. |
| Player styles | triangle | Retain | Stances coexist in one player across a campaign; barycentric mix is honest. |
| Game mastering | single | Retain | Appetite per role complements the triangle's proportions (C5). |
| Playing a character | single | Retain | As above. |
| GM-less games | single | Retain | A format appetite; no hidden role pair (nobody runs it — that is the point). |
| Spectating | single | Retain | See C5 family note. |
| Solo roleplay & journaling games | single | Retain | Solo by definition; no complement exists. |
| Playing by post | single | Retain | Format appetite, independent of medium topics elsewhere. |

### Systems & weight
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| System weight | trilinear | Retain | A true continuum of machinery. |
| Old-school (OSR) play | cross pair | Reword | Genre: question asks behaviour ("do you run it") where the rating means desire — "would you run it, play in it, or both?" (applies to all 17 genre topics below). |
| Story games | cross pair | Reword | As above. |
| Simulationist detail | cross pair | Reword | As above; also C4. |
| One-page & micro games | cross pair | Reword | As above; note many are GM-less, so the run/play lean is thinner here — still the table's best available frame. |
| Licensed worlds | cross pair | Reword | As above. |
| Homebrew & house rules | single | Retain | A disposition; "fun" approximates advocacy well enough. |
| Rulings vs. Rules | xy-switchbox | Retain | Independence is the weakest of the eight (a table's default is a lean), but per-situation mixing is real practice; both-high reads as "strongly situational", which is a position. |
| Advancement and XP | trilinear | **Change widget → triangle** | XP, milestone and skill-based advancement are methods that **coexist** (XP for skills + milestone for levels is common), not points on one line. A triangle still forces a fixed sum — say so in help — but it admits mixes a line forbids. |
| Build optimisation | trilinear | **Relabel — reorder poles** | Current order [Optimised, Expressive, Balanced] puts the middle position at the end of the line. The spectrum is [Optimised (min-max), **Balanced**, Expressive (character first)]. Keyed storage makes this safe (C7). |

### Genres (Fantasy & mythic / Sci-fi & dark / Period & pulp)
All 12 are cross pairs; all take the genre reword above; the role
pair itself is meaningful for genres — GM vs player is the hobby's
load-bearing split, and the appetite arms carry enjoyment.
| Topic | Verdict | Note |
|---|---|---|
| High Fantasy | Reword | — |
| Sword & Sorcery | Reword | — |
| Urban Fantasy | Reword | — |
| Superheroes | Reword | — |
| Science Fiction | Reword | — |
| Space Opera | Reword | — |
| Cyberpunk | Reword | — |
| Post-Apocalyptic | Reword | — |
| Horror | Reword | The brief's complementary-roles case par excellence: running horror and enduring it are different pleasures; the pair earns its keep here. |
| Historical | Reword | — |
| Weird West | Reword | — |
| Pirates & Swashbuckling | Reword | — |

### Dice, death & danger
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Dice honesty | trilinear | Retain | A genuine continuum of intervention. |
| Random character generation | single | Retain | Independent method appetites — the model Advancement should have followed. |
| Lifepath character creation | single | Retain | As above. |
| Point-buy building | single | Retain | As above. |
| Character death | single | **Change widget → trilinear + reword** | As a "fun" single it is the skin's most ambiguous rating (fun of death? finality? grief?). Its real question is finality: poles [Permanent — death is death, Costly but reversible, Cheap resurrection]. Resolve the boundary with Character Mortality by wording: that topic owns *likelihood*, this one owns *finality*. Widget change ⇒ C7 migration. |
| Total party kills | single | Reword | The construct is attitude (legend vs wound), not fun; reword the question toward attitude and let the slider carry appetite. |
| Diceless play | single | Retain | Resolution-method appetite; coexists with dice topics honestly. |
| Card-based resolution | single | Retain | As above. |
| Character Mortality | trilinear | Retain | Lethality is close enough to a continuum (protection → signalled fairness → meat-grinder); the middle pole is qualitatively distinct but positionally honest. |
| Loot and treasure | trilinear | **Change widget → triangle** (lesser fix: reorder) | The purposes **coexist** — loot can be the point *and* a tool. As a line, the order is also wrong: on centrality it runs [The point, A tool, Incidental], not [The point, Incidental, A tool]. A triangle admits the coexistence; a reorder is the minimum honest fix. |

### Campaign format
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Plot structure | trilinear | Retain | A continuum of pre-plottedness; "structured sandbox" is a true middle. |
| Long campaigns | single | Retain | Format appetite. |
| One-shots | single | Retain | Format appetite; independent of Long campaigns by design (a table can love both). |
| West Marches | single | Retain | A format with its own appetite; not a point between the two above. |

### Roleplay & drama
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Backstories | single | Reword | The question asks an *amount* ("how much past") while the slider measures appetite. Reword to appetite ("how much do you love a deep backstory…") or the high end is uninterpretable. |
| Character voices & accents | single | Retain | The brief floats a role pair; the complement of voicing is listening, which Spectating already covers. A single appetite is the honest measure. |
| Romance in game | single | Retain widget; meter → "appetite" | See C3: willingness ≠ enjoyment, and this is the topic where conflating them does harm. |
| Player-versus-player | single | Retain | Appetite; overlaps Spotlight & Party Cohesion only at the friction edge — acceptable. |
| Moral dilemmas | single | **Change widget → cross pair** | The brief's case holds: setting a dilemma and facing one are different pleasures with different appetites. Verbs: "set them / face them". Widget change ⇒ C7 migration. |

### Style & collaboration
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Tone | xy-switchbox | Retain | The brief's exemplar: comedy and darkness vary independently; the pad is the right geometry. |
| Prep vs. Improvisation | trilinear | Retain | A continuum of preparation; the middle pole is a style as much as an amount, but its position between the ends is honest. |
| Shared Worldbuilding | xy-switchbox | Retain | Co-authorship and GM-held mystery genuinely coexist in one campaign. |
| Acting vs. Third-Person Narration | xy-switchbox | Retain | Players mix both inside a single scene; independence is realistic. |

### Combat & fights
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Grid vs. Theater of the Mind | xy-switchbox | Retain | Hybrid practice (grid for set-pieces, mind for skirmishes) makes the axes independent enough. |
| Boss Fights | cross pair | Retain | "run it / face it" is a true complementary pair. |
| Challenge Style | xy-switchbox | Retain | Per-challenge mixing (rolls for combat, ingenuity for traps) justifies independence. |
| Combat share of the session | trilinear | Retain | The brief's natural continuum; pole order is correct as-is. |

### Dungeons & hazards / Exploration & intrigue
All six are cross pairs with true complementary roles; retain all.
| Topic | Verdict | Note |
|---|---|---|
| Dungeon Delving | Retain | run it / delve in it |
| Traps | Retain | set them / spring them — the skin's best verb pair |
| Puzzles & Riddles | Retain | write them / solve them (brief's case ✓) |
| Hexcrawl Exploration | Retain | run it / roam it |
| Political Intrigue | Retain | run it / scheme in it |
| Heists | Retain | run it / pull it off |

### Table norms & safety
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Session zero | single | Retain widget; meter → "value" | C3. |
| Safety tools — lines & veils | single | Retain widget; meter → "value" | C3 — the audit's clearest construct error. |
| Phones at the table | single | **Change widget → xy-switchbox** | A "fun" score for phones is uninterpretable (welcome? tolerated? enjoyed?). The topic is a norm with two live positions: poles [Tool & lifeline, Immersion's natural predator] as a switchbox, intensity carrying strength of feeling. Widget change ⇒ C7 migration. |
| Metagaming & Table Talk | xy-switchbox | Retain | Fog vs writers' room mixes by scene in real play; note it is, with Rulings vs. Rules, the weakest independence case of the eight. |

### Logistics & hosting
| Topic | Widget | Verdict | Rationale |
|---|---|---|---|
| Hosting & snacks | cross pair | Retain | host / be hosted — a real pair. |
| Weekly game night | single | Retain | Commitment appetite; "fun" is near enough. |
| Scheduling the game | single | Retain widget; meter → "commitment" | C3. Nobody finds scheduling fun; many are devoted anyway — the current meter cannot say that. |
| Teaching new players | single | **Change widget → cross pair** | The brief's case holds: teaching and being taught are different appetites, and the hobby's reproduction runs on both. Verbs: "teach them / learn from them" (owner to wordsmith). Widget change ⇒ C7 migration. |
| Spotlight & Party Cohesion | xy-switchbox | Retain | A unified party can still hold secrets; the axes coexist. |

### Play aids & atmosphere / Formats & fandom
All singles, all appetites for aids and media that coexist freely;
independent singles are the correct geometry throughout. Retain all:
Playing on a VTT; Miniatures & terrain; Maps & handouts; Music &
ambience; Actual-play podcasts; Watching streams (C5 family);
Session write-ups (its writer/reader split is real but thin — not
worth a pair); Campaign journals & wikis; Publishing your own
adventures; Dice & book collecting.

## Priority order for the owner's rulings

1. **Build optimisation pole reorder** — a plain error, cheap and safe.
2. **Meter words** for Session zero, Safety tools, Scheduling, Romance (C3) — label-only, no migration.
3. **Character death** disambiguation + widget (finality spectrum) — the most ambiguous live rating.
4. **Advancement → triangle; Loot → triangle or reorder** — false continua.
5. **Genre question rewords** (17 topics, behaviour → desire) — wording only, no migration.
6. **Teaching and Moral dilemmas → cross pairs; Phones → switchbox** — widget changes, C7 migration each.
7. **Hovertips for the 25 cross-pair topics** (C4) — authoring work, gates newcomer comprehension.
