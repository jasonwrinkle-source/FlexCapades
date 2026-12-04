# Group C — Culture & society: taxonomy-first analysis

Worker: Group C. Date: 2026-12-03. Sources read fresh (origin/main, ~10:00 CST):
`scratch/taxonomy-first/production-inventory.json`; `capades-skins/<skin>capades.json`;
`independent-research/grokelle-2026-12-01-run01/comparison/<prefix>-comparison.md` +
`<prefix>-synthesis.md`; `comparison/inventory/<skin>-inventory.json` +
`<skin>-inventory-notes.md` (polis, discourse only); `CONSOLIDATED-REPORT.md`;
`MANIFEST.md`. No repo writes; no re-fetch.

## Verification (all five skins)

- **Counts verified in the JSON, not taken from the comparison:** Polis **111** topics
  (not 110 — the comparison itself says 111; older notes saying 110 are stale),
  Discourse 51, Meta-Indaba 57, Dharma 43, Lingua 40. Sample refs: Polis 51,
  Discourse 12, Meta-Indaba 8, Dharma 14, Lingua 6.
- **App copies byte-identical:** md5 of `capades-skins/<skin>capades.json` ==
  `FlexCapades/app/data/skins/<skin>capades.json` for all five skins. No content
  drift anywhere in Group C.
- **Freeze:** independent side frozen at `da15f36` (polis, dharma, lingua),
  `0b80f9c` (discourse), `d5d3297` (metaindaba). Post-freeze production work is
  NOT measured by the comparisons; where it already satisfies a recommendation
  it is listed under ALREADY IMPLEMENTED.
- **New-topic ID rule (house rules):** next free number on the skin prefix —
  Polis `xpo0112+`, Discourse `xdi0052+`, Meta-Indaba `xmi0058+`, Dharma
  `xdh0044+`, Lingua `xli0041+`. Independent IDs (`pol/dsc/mid/dha/lingua…`)
  must NOT be carried over. New topics break nothing: new IDs leave saved
  profiles untouched. Renaming a topic *name* is also migration-safe (ratings
  key by ID); renaming a *category* name is load-bearing (icon/glyph looked up
  by NAME) and must be flagged for the catalog in the same pass. Deleting a
  topic requires removing its ratings from every sample (bridge rule 2) and is
  always an owner ruling.
- **Geometry rule on every adoption below:** independent topics arrive as
  2-pole `slider`s (rate each pole independently). Per house rules they must be
  converted, not copied: `trilinear-line` where the poles are ends of one
  dimension (middle = real position), `xy-switchbox` where two crossed yes/no
  questions, `triangle` where three genuine positions. "Geometry" is stated
  per item or per block below.
- **Schema gap (all skins, owner/platform decision, not per-skin):** the
  consolidated report notes the schema has no layer field — two documents per
  skin vs. a layer field, archetype sharing/splitting across layers, and
  whether pairing uses stance, inventory, or both are all undecided. Nothing
  below assumes an answer; inventory proposals are assessed as separate
  `<skin>capades-inventory` files, which is the form they were built in.

---

## 1. Polis (poliscapades.json)

**Verdict in the comparison:** Combine (existing US depth + independent
international scope). Treat as a starting point, not a verdict: the scopes
barely overlap in jurisdiction, and the independent side is the least
statistically sourced of the skins compared (4% of poles).

### Production
- **111 topics, 8 categories, 51 sample refs** (party platforms by year +
  ideological archetypes). Meter `conviction`. Domain: "Political Economy,
  Civic Allocation & Governance". Widgets: trilinear-line 83, triangle 5,
  linear-sliders 5, xy-switchbox 4, monopole-slider 4, diamond 2, star-radar 2,
  hexad-radar 2, heptad-radar 2, quad-compass 1, quad-sliders 1.
- Categories: The Economy 24, Democracy & Government 26, Rights & Freedoms 18,
  Foreign Policy & Defence 14, Climate/Energy/Environment 9, Health & Care 7,
  Immigration & Borders 7, Education & Culture 6. The two 24+ categories are
  oversized; synthesis proposes splitting them (a restructure, needs owner
  ruling on the split lines — category renames are load-bearing).
- **Naming trap checked:** Income tax rates (xpo0015) vs. The income tax
  (xpo0098) are NOT duplicates — xpo0015 asks how much each level should pay,
  xpo0098 asks whether the tax should exist at all (poles: keep / flat-or-
  consumption / abolish). Keep both; the comparison's "1 near-duplicate pair"
  does not survive a read of the questions.

### MISSING (independent proposes, production lacks)
Independent has 44 topics; ~19 are covered in production (see ALREADY
IMPLEMENTED), ~9 partly covered, ~16 genuinely missing. Genuinely missing,
grouped — provenance `run01`, all need new IDs from `xpo0112+`, no migration
break, geometry trilinear-line unless noted:

- **Courts & constitutions (synthesis: retain this block):** Compulsory
  voting is elections, see below. Missing: Term limits for top judges
  (pol0008; cf. production Term limits for Congress xpo0107 — judges are a
  different office); Immunity for leaders (pol0010); Emergency powers
  (pol0011); Staying in the European Convention (pol0009 — UK/Europe-specific;
  adopting it needs a jurisdiction-framing ruling, see NEEDS OWNER RULING).
- **Elections:** Compulsory voting (pol0002); Votes at 16 (pol0003);
  Citizens' referendums / direct democracy (pol0006 — production has no
  referendum topic at all).
- **Liberty & crime:** Limits on protest (pol0014); Assisted dying (pol0016);
  Age of criminal responsibility (pol0022); Trial by jury (pol0023).
- **Economy:** Rent control (pol0028).
- **Borders, nations, history (synthesis: retain this block):** Offshore asylum
  processing (pol0032 — distinct practice from Safe haven xpo0047's general
  asylum process); Integration or multiculturalism (pol0034); Contested
  monuments (pol0036).
- **War, peace, planet (synthesis: retain this block):** Ending the war in
  Ukraine (pol0038 — time-sensitive, needs a snapshot date); The International
  Criminal Court (pol0042 — cf. International institutions xpo0103, which does
  not name the ICC); Recognising Palestine (pol0043 — cf. The Middle East
  xpo0090, which does not pose recognition as a position).
- **Partly covered (adopt as a reframe/extension of the production topic, not
  a new topic, unless the owner wants both):** Courts striking down laws
  (pol0007 → inside Supreme Court xpo0057); Sex in equality law (pol0012 →
  inside LGBTQ+ rights xpo0068 / Women's equality xpo0078); Race in
  university admissions (pol0017 → inside Civil Rights xpo0076); A wealth tax
  (pol0024 → inside Wealth Distribution xpo0019); Secession (pol0035 → inside
  Political status xpo0056); Reparations for slavery *and colonialism*
  (pol0037 → Reparations for slavery xpo0101 covers slavery only; colonialism
  is the extension); Banning nuclear weapons (pol0041 → inside Nuclear Weapons
  xpo0092); Net zero targets (pol0044 → inside Climate Change xpo0036).

### REDUNDANT / DUPLICATE
- **No production topic is redundant against the independent side.** The
  production-only depth is the point of the skin: the whole Economy block
  (24), Health & Care (7), Education & Culture (6), and the democracy depth
  (The Electoral College xpo0053, Voting Systems xpo0054, Proportional
  representation xpo0111, Choosing Senators xpo0105, The nature of the Union
  xpo0106, Administrative State xpo0094, Constitutional Design xpo0095,
  Section 230 xpo0099, Net neutrality xpo0109) have no independent
  counterpart. Keep — this is depth, not duplication.
- **Label-duplicating pole text — real, widespread defect (cheap fix, no
  research needed):** 89 hovertip poles across ~50 topics restate the label
  instead of defining the pole, e.g. Paid Leave (xpo0034) "Leave it to
  employers: leave it to employers."; Income tax rates (xpo0015) "Higher taxes
  on the wealthy: Higher taxes on the wealthy"; Guns (xpo0070), Abortion
  (xpo0065) "Pro-choice: Pro-choice". Affected topic IDs include xpo0013–
  xpo0015, xpo0020–xpo0028, xpo0030–xpo0034, xpo0037–xpo0045, xpo0047–xpo0050,
  xpo0052, xpo0054–xpo0056, xpo0059–xpo0063, xpo0065–xpo0066, xpo0068,
  xpo0070–xpo0076, xpo0080–xpo0086, xpo0088–xpo0090, xpo0092–xpo0093 (full
  list regenerable by scanning hovertip poles whose text equals the label
  modulo case/punctuation). Fix = rewrite the `text` field; no ID, geometry,
  or rating changes; no owner ruling needed for the wording itself.
- **Geometry quirk (verify, don't assume):** five topics carry widget
  `trilinear-line` with only 2 poles and no middle — Proportional
  representation (xpo0111), Choosing Senators (xpo0105), Administrative State
  (xpo0094), Constitutional Design (xpo0095), Neutrality vs. Common Good
  (xpo0096). Either the middle is genuinely absent (then the widget should be
  a 2-pole form) or a middle position was never authored. Needs a check
  against the widget spec before any adoption work touches these topics.

### LAYER DECISION
- **Both layers (owner decision a). Stance map:** existing economy/democracy
  depth + independent Courts & Constitutions, Borders/Nations/History, and
  War/Peace/Planet blocks (see MISSING). **Inventory layer:** EXISTS as a
  proposal — `comparison/inventory/polis-inventory.json`
  (skin `poliscapades-inventory`, meter `interest`, 28 topics in 6 categories,
  6 archetypes, 0 validation failures). All topics plain-affinity `single`
  (one number, negative = aversion); every sample rates all 28 topics.
  Categories: Following politics (xpo5001–xpo5005), Taking part (xpo5006–
  xpo5010), Community and service (xpo5011–xpo5015), Learning how it works
  (xpo5016–xpo5020), Talking politics (xpo5021–xpo5024), Places and events
  (xpo5025–xpo5028). Archetypes: The News Junkie, The Local Volunteer, The
  Campaigner, The Student of Government, The Reluctant Citizen, The
  Dinner-Table Debater.
- **Assessment of the proposal:** topics belong — all are genuine civic
  engagement (doing/following/visiting), none duplicates a stance topic, and
  wording avoids parties/causes (neutral). IDs are safe *within* the skin
  (stance max is xpo0111; 5001+ cannot collide). Two cautions: (1) the
  notes file warns `xpo` IDs "also appear in production Discourse,
  Meta-Indaba and Sage" — verified: true, but only inside those files'
  `defaultLayout` geometry blobs (see NOTES), not as real topics, so no
  cross-file ID collision exists; the inventory file itself correctly omits
  `defaultLayout`, which must be generated fresh at wiring, never copied.
  (2) Archetype ratings are authored by rule, not survey-calibrated, and no
  statistics are used (every `statistic` reads "No reliable statistic
  found.") — acceptable for an interest inventory, but say so in the plan.
  What breaks if adopted: nothing in the stance map (separate file/skin);
  the open questions are the schema-level ones (layer field vs. two
  documents; whether pairing uses stance, inventory, or both).
- **Fit caveat (synthesis + consolidated report agree):** poor. Politics in
  both versions is a stance domain; the inventory is newly built, not
  inherited. That is fine — it is what decision (a) requires — but the plan
  should not pretend the inventory is research-derived.

### ALREADY IMPLEMENTED
- Independent topics already in production (do not re-add): Photo ID to Vote
  (→ Voting Access xpo0051), Money in Politics (→ Campaign finance xpo0052),
  Drawing electoral districts (→ Redistricting xpo0055), Hate speech laws
  (→ Free Speech xpo0063), Gun control (→ Guns xpo0070), Policing public
  space (→ Policing xpo0071), Drug laws (→ Drug Policy xpo0074), The death
  penalty (→ Death penalty xpo0073), Universal basic income (→ xpo0100),
  Minimum-wage law (→ Minimum wage xpo0013), Tariffs (→ inside Trade Policy
  xpo0020), Public debt (→ National debt xpo0018), Birthright citizenship
  (→ xpo0049), Defence spending (→ Defense Spending xpo0085), Military
  service (→ Compelled service xpo0086), Prison and punishment (→ inside
  Criminal Justice xpo0072), Central bank independence (→ inside Monetary
  Policy xpo0023), Immigration levels (→ inside Legal Immigration xpo0046).
- The 111-topic count (incl. xpo0094–xpo0111) predates the freeze — those
  topics landed 2026-11-28/30, not post-freeze — so the comparison already
  measured them. No post-freeze topic additions to Polis were found.

### NEEDS OWNER RULING
- **Audience/jurisdiction:** US-only depth block + international block on one
  map, or one map per jurisdiction family (consolidated report §5 floats the
  latter)? Adopting ECHR (pol0009), Ukraine (pol0038), Palestine (pol0043)
  and ICC (pol0042) topics presupposes the answer; a US-centred map that
  suddenly poses UK/Europe treaty positions needs framing.
- **Older platform editions as separate archetypes:** synthesis says keep
  latest-edition platforms only. That demotes ~30+ dated platform samples
  (Democratic/Republican 2000–2020 editions etc.) — a deletion-scale change to
  samples, not topics. Archetype review is suspended, so this is recorded
  here, not proposed: owner must rule before any sample is removed, and
  removal must also remove/adjust nothing in topics (ratings live on the
  samples, so topic files are unaffected — but the plan must say so).
- **Splitting the 24- and 26-topic categories:** restructure; owner rules the
  split lines. Category renames are load-bearing (glyph catalog).
- **Sourced statistics:** independent topics carry statistics on only 4% of
  poles. The synthesis says add sourced statistics; that is new research
  work, not a merge step. Owner decides whether to fund it before adoption
  or adopt unsourced and source later.

### NOTES
- **Blind status:** NOT fully blind — the creation guide's worked politics
  example was seen before the run (audit item 108). Treat the independent
  Polis as semi-independent; its topic *selection* may track the guide
  example. This weakens "Combine" further for Polis.
- **Neutrality:** sampled production poles are mostly neutral with real
  middles; gun control, hate speech, immigration are charged in both skins
  (expected for the domain). New international topics need neutral wording
  and a snapshot date (Ukraine, Palestine, ICC are event-tied).
- **Migration:** all proposed additions are new topics (IDs xpo0112+); no
  topic ID changes, no saved-profile breakage. No deletions proposed.

---

## 2. Discourse (discoursecapades.json)

**Verdict in the comparison:** Preserve existing. The synthesis then
recommends adopting *selected* independent blocks onto the stance map — those
two must be reconciled by the owner (see NEEDS OWNER RULING). The two skins
address different subjects: dialogue ethics for a community (production)
vs. the practice of public argument (independent).

### Production
- **51 topics, 8 categories, 12 sample refs.** Meter `commitment`. Domain:
  "dialogue and community". Widgets: xy-switchbox 48, triangle 3 — the most
  geometrically uniform skin in the group. Categories are even: Purpose 6,
  Knowledge 6, Expression 6, Power 6, Decisions 6, Membership 6,
  Relationships 6, Conflict 9.
- Production research is a 7 KB review document with 2 author-year strings
  and no per-pole statistics; the comparison read only its headers. Its
  provenance (built from another AI research package) was noted, not used.
- **Naming trap (verified):** two topics share the English name "Exit" with
  different IDs and different questions — Exit (xdi0034, Membership: when
  membership is burdensome but exit is feasible, which duty takes
  precedence?) vs. Exit (xdi0051, Conflict: when a member leaves over an
  unresolved disagreement, how should the community read the leaving?). Not
  duplicates; same-name/different-topic. Any name-based matching (as the
  comparisons do) will conflate them. If either is ever renamed, rename for
  disambiguation, not deletion.

### MISSING (independent proposes, production lacks)
The independent skin's 44 topics are *mostly* absent from production — but
that is a scope difference, not a gap list to be applied wholesale, because
the verdict is Preserve existing. Grouped by the synthesis's own selection:

- **Adopt (synthesis-selected blocks — provenance `run01`, new IDs from
  `xdi0052+`, geometry: convert 2-pole sliders to trilinear-line or
  xy-switchbox per the house rule; question-framed independent titles
  ("Is Civility a Duty?") must be reworded as neutral positions):**
  - *Civility block:* Call out or call in? (dsc0023); Is cancel culture real?
    (dsc0024); Content warnings (dsc0025); Politics at the family table
    (dsc0026); Heckling as free speech (dsc0027). (Is civility a duty?
    dsc0021 is already covered by Civility xdi0016; ridicule-as-argument
    dsc0022 is partly inside it.)
  - *Facts and corrections block:* Do corrections change minds? (dsc0028);
    Should fact-checkers rate politicians? (dsc0029); Balance or due weight?
    (dsc0030); Should journalists say 'lie'? (dsc0031); Should lying by
    politicians be sanctioned? (dsc0032).
  - *Deliberation across divides block:* Deliberative polls (dsc0034); Does
    group talk make views more extreme? (dsc0035); Cross-party dialogue
    groups (dsc0037); Should you seek out the other side? (dsc0038); Listen
    first, then argue? (dsc0039). (Long conversation changing minds, dsc0036,
    is partly inside Continued engagement xdi0043.)
- **Not selected by the synthesis (recorded, not proposed — adopt only on an
  owner ruling to widen the skin's subject):** the whole Persuasion &
  Rhetoric block (steelman dsc0008, naming fallacies dsc0009, repetition and
  slogans dsc0007, answering every bad claim dsc0011, admitting you were
  wrong dsc0012, argue-to-win vs. find-truth dsc0006 — the last partly inside
  Truth and understanding xdi0001); the Debate-as-format block (debaters
  argue both sides dsc0015, speed/jargon dsc0016, TV election debates
  dsc0018, who runs election debates dsc0019, live fact-checking dsc0020,
  experts debate cranks dsc0017 — partly inside Expertise xdi0009);
  institutions/online (universities take stances dsc0040, schools teach
  controversial issues dsc0041, comment sections dsc0042, pile-ons/dunking
  dsc0043, argue with strangers online dsc0044); argument culture as such
  (dsc0014).
- **Covered already (do not re-add):** Proof burden (dsc0010 → Proof burden
  xdi0012); Civility as a duty (dsc0021 → Civility xdi0016).

### REDUNDANT / DUPLICATE
- **No production topic is redundant.** The 51 production topics are the
  skin's subject (dialogue ethics); the independent skin covers civility and
  conflict only in part and nothing else. The two "Exit" topics (above) are
  a naming collision, not a duplication.
- **Label-duplicating poles:** 7 hovertip poles restate the label in short
  form (e.g. Success criteria xdi0006 "Improved justification: better
  reasons for belief"; Peer disagreement xdi0007 "Conciliation: reduce
  confidence"; Testimony xdi0008 "Presumptive trust: accept unless
  defeated"). Small fix, same treatment as Polis (rewrite `text`, no ID or
  rating change).
- **One-word names:** 30 of 51 topics are one-word ("Civility", "Care",
  "Admission"). Synthesis proposes renaming them as questions. That is a
  bulk rename of the skin's voice; it is migration-safe (IDs unchanged) but
  needs an owner ruling as a whole (see below), not topic-by-topic drift.

### LAYER DECISION
- **Both layers (owner decision a). Stance map:** existing eight even
  categories as the base + the three selected independent blocks above.
  **Inventory layer:** EXISTS as a proposal —
  `comparison/inventory/discourse-inventory.json`
  (skin `discoursecapades-inventory`, meter `interest`, 28 topics in 6
  categories, 6 archetypes, 0 validation failures). All topics
  plain-affinity `single`; every sample rates all 28 topics. Categories:
  Kinds of conversation (xdi5001–xdi5005), Formats and clubs (xdi5006–
  xdi5010), Listening (xdi5011–xdi5014), Online talk (xdi5015–xdi5019), The
  craft of talking (xdi5020–xdi5024), Across difference (xdi5025–xdi5028).
  Archetypes: The Deep Talker, The Debater, The Host, The Listener, The
  Online Regular, The Bridge Builder.
- **Assessment of the proposal:** topics belong — all are things one does
  (talk formats, clubs, listening habits), cleanly separated from stance
  ("how much do you enjoy…" not "what do you hold"). IDs safe within the
  skin (stance max xdi0051; 5001+ cannot collide). Same two cautions as
  Polis: ratings authored by rule, no statistics used; and `defaultLayout`
  correctly omitted — generate fresh at wiring. One overlap to resolve at
  wiring: inventory topic "Competitive debating" (xdi5006) vs. the
  not-adopted independent stance topic on competitive debate (dsc0016) —
  different layers, different questions (enjoyment vs. position), so no
  conflict, but the shared wording should be checked so users don't read
  them as the same question twice.
- **Fit caveat (synthesis):** poor — neither version is a habit inventory of
  how one actually talks day to day; the inventory is new work built to
  satisfy decision (a). The synthesis is explicit that the inventory is
  empty until built; the proposal file now fills that slot.

### ALREADY IMPLEMENTED
- Proof burden (xdi0012) and Civility (xdi0016) already cover dsc0010/dsc0021.
- Nothing else: no post-freeze topic additions to Discourse were found, and
  the inventory file is a new proposal, not production.

### NEEDS OWNER RULING
- **Preserve vs. adopt:** the comparison verdict is Preserve existing; the
  synthesis adopts three independent blocks. The owner must rule which
  stands — full preserve (inventory only, no stance additions), or preserve
  plus the three blocks. If the three blocks are adopted, the skin's subject
  widens from dialogue ethics toward public argument; that is a scope
  ruling, not a merge detail.
- **Bulk rename of 30 one-word topics as questions:** migration-safe but
  voice-changing; rule it as one decision.
- **Target subject:** dialogue ethics or public argument? (Synthesis's own
  outstanding question.) Both can sit on the stance map only if the owner
  says the skin covers both.
- **Meter:** production `commitment` vs. independent `conviction` vs.
  inventory `interest` — three meters across two layers. Owner/platform
  decision; do not unify silently.

### NOTES
- **Blind status:** NOT fully blind — exposed to the app's Indaba wording
  (audit 124). Production research was read by header only, so any
  "production lacks X" claim for Discourse is thinner than for skins whose
  research was read in full. Name-based matching is the weak point
  (two "Exit" topics; abstract one-word names).
- **Neutrality:** sampled production poles are short and symmetric — a
  strength ("Restraint: require considerate delivery" / "Candor: protect
  direct criticism despite discomfort"). Independent topics are phrased as
  leading yes/no questions and need rewording on adoption. Production pole
  voice is the one to keep.
- **Cross-skin overlap:** Discourse and Meta-Indaba overlap strongly in
  dialogue ethics and conflict (consolidated report §5); the report floats
  merging them into one skin with two layers. That is a catalog-level
  hypothesis for the owner, not a Group C proposal — recorded here because
  it directly affects this skin's future.
- **Migration:** stance additions are new topics (xdi0052+); no breakage. The
  inventory is a separate file; no stance IDs touched.

---

## 3. Meta-Indaba (metaindabacapades.json)

**Verdict in the comparison:** Two layers (values stance, procedure
inventory); remains a skin (owner decision c). The consolidated report's
least-trusted-combine warning applies squarely here: the scopes barely
overlap (abstract values vs. meeting procedure), so "combine" here really
means "keep both as separate layers", not a merged taxonomy.

### Production
- **57 topics, 13 categories, 8 sample refs.** Meter `conviction`. Domain:
  "the Indaba itself". Widgets: xy-switchbox 57 — every topic a 2-pole
  switchbox. Categories run 3–8 topics; five categories have only 3 topics
  (Experience of difference, Discovery, Intellectual affection) or 4.
- **Naming trap (verified):** two topics share the English name "Criticism"
  with different IDs and questions — Criticism (xmi0034, Boundaries and
  stakes: when a claim is experienced as degrading, what should determine
  moderation?) vs. Criticism (xmi0039, Founding authorship: what makes
  criticism meaningful when members cannot directly amend the foundation?).
  Not duplicates; same-name/different-topic. Name-based matching will
  conflate them.
- **44 of 57 topic names are one word** ("Difference", "Threat", "Silence",
  "Taxonomy", "AI"). Synthesis proposes renaming as questions and merging
  3-topic categories.

### MISSING (independent proposes, production lacks)
The independent skin's 41 procedure topics are *almost entirely* absent
from production — by design, since production is values and independent is
procedure. Under decision (c) + the synthesis, they are the proposed
**inventory layer**, not stance additions. Listed here as the inventory
candidate set (provenance `run01`; geometry if restated as stance would be
xy-switchbox/trilinear-line, but as inventory they would need re-authoring
— see LAYER DECISION):

- **Consensus, consent or majority (6):** Consensus or majority by default?
  (mid0001); What counts as consensus? (mid0002); Consent instead of
  consensus? (mid0003 — note: production Consent xmi0025 is a different
  sense, shared-possibility consent, not a decision rule; do not merge);
  Is a single block legitimate? (mid0004); Fall back to a vote? (mid0005);
  Deadlines or open-ended talk? (mid0006).
- **Facilitation and process (6):** Neutral facilitator or participant chair?
  (mid0007); Structure or structurelessness? (mid0008); Formal techniques or
  organic talk? (mid0009); Who sets the agenda? (mid0010); Sense of the
  meeting or count? (mid0011); Is silence part of the meeting? (mid0012 —
  partly inside Silence xmi0029, different sense: meeting procedure vs.
  dialogue ethics).
- **Who gets a seat (6):** Random sample, stakeholders or open door?
  (mid0013); Equal voice or weighted by stake? (mid0014); A seat for the
  absent? (mid0015); Elders first or equals? (mid0016); Rules for equal
  speaking time? (mid0017); Open or closed doors? (mid0018 — partly inside
  Transparency xmi0040).
- **Dissent and the minority (6):** Devil's advocate or real dissent?
  (mid0019); Record dissent or present a united front? (mid0020); Is
  standing aside enough? (mid0021); Does psychological safety come first?
  (mid0022); Is consensus dangerous? (mid0023); Share what only you know?
  (mid0024).
- **Traditions of meeting (6):** Can the Indaba travel? (mid0025); Ubuntu as
  a meeting ethic? (mid0026); Is Quaker discernment a model for secular
  groups? (mid0027); Sociocracy and Holacracy at work? (mid0028); Circles
  for repair? (mid0029); Is consensus universal or cultural? (mid0030).
- **Conflict and mediation (5):** Facilitative or evaluative mediator?
  (mid0031); Interests or positions? (mid0032); Include the spoilers?
  (mid0033); Acknowledgement before agreement? (mid0034 — partly inside
  Acknowledgment xmi0006, different sense: mediation sequence vs.
  recognition); Wait for the ripe moment? (mid0035).
- **How meetings end (6):** Is no agreement a failure? (mid0036 — partly
  inside Failure xmi0049, different sense); Agree to disagree? (mid0037);
  Constructive ambiguity? (mid0038); Package or piece by piece? (mid0039);
  Too many meetings? (mid0040); Minute in the room or after? (mid0041).
- **Stance-map additions: none proposed.** No independent topic belongs on
  the values stance map as written; the synthesis retains only existing
  values categories (Covenant, Recognition, Dialogue ethics, Founding
  authorship) for stance.

### REDUNDANT / DUPLICATE
- **No production topic is redundant.** The 57 values topics have no
  independent counterpart; the overlaps listed above are same-word/different-
  sense (Consent, Silence, Acknowledgment, Failure, Criticism), not
  duplicates. Do not merge any of those pairs without reading both questions.
- **Structural redundancy (synthesis):** 13 categories for 57 topics, five
  at 3–4 topics, is over-fragmented for browsing. Merging 3-topic categories
  is proposed — but merging categories means moving topics between categories
  (IDs unchanged, safe) and possibly renaming categories (load-bearing —
  glyph catalog). Owner rules the target structure.
- **Label-duplicating poles:** 2 short-text hovertip poles (Revision
  disclosure xmi0020; Privacy xmi0047). Minor; same fix as Polis.

### LAYER DECISION
- **Both layers (owner decision a) + remains a skin (owner decision c).**
  **Stance map:** existing values categories. **Inventory layer:** NO
  inventory file exists for Meta-Indaba — it must be built. The synthesis
  assigns the independent meeting-procedure topics to the inventory, but
  **that assignment does not fit the inventory shape used for Polis/
  Discourse**: those inventories are interest/affinity ("how much do you
  enjoy doing X", meter `interest`, plain `single` topics), while the
  procedure topics are *positions on how meetings should run* (stance-shaped,
  e.g. "Consensus or majority by default?"). Three ways to resolve it, and
  the plan must pick one with the owner:
  1. **Procedure inventory as practice/preference:** re-author the 41
     procedure topics as practices one does or prefers (e.g. "chairing by
     consensus", "facilitating open discussion") with an interest/preference
     meter — real re-authoring, not a copy.
  2. **Procedure as a second stance block:** keep the procedure topics as
     stance positions alongside the values block on the stance map (two
     blocks, one map). This contradicts the synthesis's layer assignment but
     fits the content's shape.
  3. **Interest inventory from scratch** (like Polis/Discourse: attending
     meetings, facilitating, taking minutes…) and leave the procedure topics
     unadopted or as stance. This needs new work.
  Do not adopt the procedure topics into an interest inventory verbatim —
  that would rate *agreement with a procedure* on an *enjoyment* meter.
- **Fit caveat:** the consolidated report names Meta-Indaba explicitly as a
  skin that "risks self-reference" (a skin about the discovery process
  itself) with thin evidence on both sides (independent: 14% of poles
  sourced; production research: 9 KB review, headers only). The inventory
  decision does not cure that; it is a standing property of the skin.

### ALREADY IMPLEMENTED
- Nothing: no independent procedure topic exists in production, and no
  inventory file exists. Post-freeze production work on Meta-Indaba found:
  a 2026-11-30 reframe of the Shared possibilities cluster (xmi0022–xmi0025)
  onto Foundation terms (questions/hovertips rewritten; IDs, pole keys, and
  sample ratings unchanged) — a wording change, not a topic change, and it
  predates the comparison read. Not an adoption of any independent topic.

### NEEDS OWNER RULING
- **Inventory shape (options 1–3 above).** The synthesis's assignment
  ("procedure → inventory") is underspecified; adopting it literally breaks
  the interest-meter semantics. Owner must choose the shape before any
  build.
- **Is the skin about the Indaba concept or meeting practice?** (Synthesis's
  own outstanding question.) Both layers is the ruled answer at the skin
  level, but the *content* split (values vs. procedure) is what the ruling
  has to pin down.
- **Bulk rename of 44 one-word topics as questions + merging 3-topic
  categories.** Migration-safe (IDs unchanged) but voice- and structure-
  changing; rule as one decision. Note the self-reference risk: renaming
  "The name" (xmi0056), "The map itself" (xmi0057), "The promise" (xmi0052)
  as questions changes topics that are *about* the project itself.
- **Neutrality of named practices:** Ubuntu, Quaker discernment, Sociocracy/
  Holacracy as topics risk reading as endorsement. If adopted, neutral
  framing + owner sign-off on wording.

### NOTES
- **Blind status:** NOT fully blind — exposed to the app's Indaba framing
  (audit 128). Production research read by header only. Evidence thin on
  both sides; the synthesis's "combine" rests on complementarity of subject,
  not on strength of evidence.
- **DefaultLayout defect (verified in the JSON):** Meta-Indaba's
  `defaultLayout.positions.branches` reference **26 Polis topic IDs
  (xpo…) and zero Meta-Indaba IDs (xmi…)** — the saved map geometry is
  another skin's layout, copied in and never regenerated. Same defect in
  Discourse (26 xpo, 0 xdi). Per house rules `defaultLayout` is
  machine-generated and the bridge overwrites edits, so this is a
  regeneration job at wiring/deploy time, not a hand edit — but it must be
  on the plan: any inventory build must generate a fresh layout, and no
  layout should ever be copied between skins. (Sage shows the same pattern;
  not Group C's skin, noted for the coordinator.)
- **Migration:** no stance additions proposed; inventory is new work. No
  deletions proposed. No saved-profile breakage from anything in this
  section.

---

## 4. Dharma (dharmacapades.json)

**Verdict in the comparison:** Combine (similar coverage; existing has
tradition archetypes, independent has evidence). This is one of the
better-trusted combines: scopes genuinely overlap, and the independent side
is the best-evidenced in the group (40% of poles sourced vs. production 2%).

### Production
- **43 topics, 6 categories, 14 sample refs** (tradition archetypes: Theravada,
  Zen, Pure Land, Tibetan, Advaita, Vaishnava Bhakti, Confucian, Jain, Sikh,
  Daojia, Carvaka, Daojiao, Secular Mindfulness, Shaiva-Shakta). Meter
  `practice`. Domain: "Eastern Religions — Dharmic & Taoic Traditions".
  Widgets: trilinear-line 11, diamond 10, triangle 8, xy-switchbox 6,
  linear-sliders 3, octad-radar 2, star-radar 2, hexad-radar 1 — the widest
  widget spread in the group, with many 4-position (diamond) topics.
- Categories: Dharma & The Way 10, Practice & Discipline 10, Liberation &
  Enlightenment 7, Ethics & Conduct 7, Community & Lineage 6, Deity & The
  Divine 3 (undersized — synthesis proposes merging it into Dharma & The
  Way).
- **Naming trap (verified):** "Buddhism" (xdh0003, the tradition) vs.
  "Buddha" (xdh0021, the figure) — different topics, confusable names.
  Name-based matching will conflate them.

### MISSING (independent proposes, production lacks)
Independent has 42 topics; ~15 covered/partly, ~27 missing. The missing
fall into two blocks the synthesis explicitly retains (boundary questions and
religion-and-state), plus doctrinal gaps. Provenance `run01`; new IDs from
`xdh0044+`; no migration break; geometry: triangle where the independent
topic has 3 genuine positions, trilinear-line where a single dimension
(convert, don't copy the 2-pole sliders):

- **Boundary questions — "Where traditions begin and end" (synthesis:
  retain; production has almost none of these):** Is Confucianism a
  religion? (dha0025); Daoism: philosophy or religion? (dha0026); Who is a
  Sikh? (dha0027); Is yoga a religious practice? (dha0028); Is Shinto a
  religion? (dha0029); Is Buddhism part of Hinduism? (dha0030).
- **Religion, state and nation (synthesis: retain; production lacks the whole
  category):** Hindutva and Hindu identity (dha0031); Conversion: right or
  threat? (dha0032); Should a state give one religion pride of place?
  (dha0033); Should cow slaughter be banned? (dha0034); Who may enter the
  temple? — Sabarimala (dha0035); Should monks enter politics? (dha0036).
- **Doctrinal/practice gaps:** Is being born a harm? (dha0006); Is the deity
  present in the image? (dha0009 — image-worship; cf. Buddha xdh0021 /
  Divine quadrants xdh0019, neither poses it); Is heaven a will or a way?
  (dha0010); Are all paths one? (dha0011 — perennialism; cf. Three Teachings
  xdh0005, which does not pose it); Are composite things real? (dha0012);
  Who is the Sikh Guru today? (dha0015 — Guru Granth Sahib; cf. Guru
  xdh0025, which does not pose it); Who will recognise the next Dalai Lama?
  (dha0016); How far does filial piety go? (dha0023 — cf. Confucian Social
  Order xdh0032, which does not pose it); Astrology and auspicious times
  (dha0037); Should clergy be celibate? (dha0038); Who speaks for a
  tradition abroad? (dha0042 — diaspora authority).
- **Partly covered (extend the production topic, don't duplicate):** Is
  rebirth literal? (dha0002 → inside Samsara xdh0002); Is there a self that
  is reborn? (dha0001 → inside Selfhood xdh0011 / Samsara); Are the
  Mahāyāna sūtras the Buddha's word? (dha0017 → inside Scripture and
  authority xdh0035); Should full ordination for women be restored? (dha0018
  → inside Women's spiritual equality xdh0041); Do ancestor rites help the
  dead? (dha0039 → inside Ritual & Ancestral Efficacy xdh0031); Godmen,
  miracles and gurus (dha0041 → inside Guru xdh0025).
- **Covered already (do not re-add):** How does karma work? (→ Karma
  xdh0001); What is liberation? (→ Liberation xdh0009); Sudden or gradual
  awakening (→ Enlightenment xdh0010 / Innate Purity vs. Gradual
  Purification xdh0029); Brahman (→ xdh0020); Self-power or other-power
  (→ xdh0030); Caste and varna (→ xdh0033); Vegetarianism (→ Food and
  non-violence xdh0042); Is violence ever righteous? (→ When is force
  justified? xdh0037); Tantra (→ xdh0014); Vedas as final authority (→
  inside Scripture and authority xdh0035); Living guru (→ Guru xdh0025);
  Renunciant or householder (→ inside Way of life xdh0028); Ritual as heart
  of virtue (→ inside Ritual & Ancestral Efficacy xdh0031).

### REDUNDANT / DUPLICATE
- **No production topic is redundant against the independent side.** The
  production-only depth is real content: The Four Purusharthas (xdh0004),
  The Three Gunas (xdh0007), The Five Mahabhutas (xdh0008), Archetypal
  energies (xdh0006), The Noble Eightfold Path (xdh0016), The Six Classical
  Yogas (xdh0018), Kundalini (xdh0015), Somatic & Yogic Subtle Body (xdh0034),
  The body (xdh0039), The Divine: Four Quadrants (xdh0019), Ahimsa: Three
  Schools (xdh0022), Precepts (xdh0023), Two wings (xdh0024), Where does
  right come from? (xdh0043), Sangha (xdh0026), Tradition (xdh0027),
  Liberation for whom? (xdh0038), Liberation in this life or beyond it?
  (xdh0040), Can the truth be spoken? (xdh0036). Keep.
- **Structural:** Deity & The Divine has 3 topics (xdh0019–xdh0021);
  synthesis proposes merging it into Dharma & The Way. Moving topics is
  ID-safe; the category name would disappear (load-bearing only if the
  catalog lists it — flag for the catalog pass).
- **One-word names:** 16 of 43 ("Karma", "Guru", "Buddha", "Tantra",
  "Sangha", "Tradition"). Synthesis proposes renaming as questions.
  Migration-safe, voice-changing; rule as one decision.
- **Label-duplicating poles:** 2 short-text poles (Two wings xdh0024:
  "Karuna: Compassion." / "Prajna: Wisdom."). Minor; same fix as Polis.
- **Taoic coverage is thin on both sides** (synthesis): production has one
  combined topic (Confucian Social Order vs. Taoist Withdrawal xdh0032);
  independent has one boundary topic (dha0026). The synthesis says "add
  further Taoic topics" without naming any — that is new research, not an
  adoption. Do not invent Taoic topics from this note.

### LAYER DECISION
- **Both layers (owner decision a). Stance map:** independent categories
  (incl. boundary + religion-and-state blocks) + statistics + role
  archetypes, with existing tradition archetypes and multi-position doctrinal
  poles retained. **Inventory layer:** NO inventory file exists for Dharma —
  it must be built. The synthesis assigns existing Practice & Discipline
  (yoga, meditation, tantra, ritual) as the practice inventory, "with
  one-word names rewritten as questions" — but **that assignment has the same
  shape problem as Meta-Indaba's**: Practice & Discipline topics as written
  are *stance* topics (positions on yoga, meditation, tantra), not practice
  inventory (what you do / how often / how much you enjoy it). Renaming is
  not re-authoring. The plan must decide: (1) re-author the 10 Practice &
  Discipline topics as a genuine practice inventory (new questions, new
  poles or single-affinity ratings, meter `practice` already fits), with the
  stance versions kept or retired — retiring stance topics is a deletion and
  needs an owner ruling + sample-rating cleanup; or (2) build an interest
  inventory from scratch (like Polis/Discourse) and leave Practice &
  Discipline on the stance map. Do not present option (1) as a rename job.
- **Fit:** reasonable (synthesis) — doctrine on stance, practice on
  inventory — *provided* the re-authoring in the paragraph above is scoped
  as real work.

### ALREADY IMPLEMENTED
- The 15 covered topics listed under MISSING (Karma, Liberation, Brahman,
  Caste, Vegetarianism, Force, Tantra, etc.) — do not re-add.
- **Sample counts grew post-freeze:** the comparison records 11 archetypes;
  production now has 14 sample refs. The +3 (Daojiao xdh-…, Secular
  Mindfulness, Shaiva-Shakta) landed in the 2026-12-02 Item 55 churn build
  (92d03bc), after the comparison read production. The comparison's archetype
  table is stale on counts; no archetype proposal follows from this (review
  suspended) — recorded so the plan doesn't re-derive the gap from stale
  numbers.
- **Evidence graft available, not yet done:** independent sources 45 of 113
  poles (40%) with 176 author-year strings; production sources 3 of 147
  poles (2%) with 4 author-year strings. Grafting statistics + Move lines
  onto production poles is the highest-value evidence work in Group C, but
  sources must be re-verified first (consolidated report §6.4) — it is a
  research task, not a merge step.

### NEEDS OWNER RULING
- **Meter:** `practice` (production) vs. `conviction` (stance map per the
  synthesis's own question). Practice fits the inventory; the stance map may
  want a different meter. Rule it — do not let the skin carry two meters
  by accident.
- **Inventory shape (options 1–2 above)** — re-author Practice & Discipline
  vs. build from scratch; and if re-authoring, whether stance versions are
  kept or retired (retirement = deletion = owner ruling).
- **Merge the 3-topic Deity category** into Dharma & The Way (synthesis) —
  small, but a category deletion; rule it.
- **Bulk rename of 16 one-word topics as questions** — rule as one decision.
- **Neutrality sign-off on the religion-and-state block** (Hindutva dha0031,
  cow slaughter dha0034, Sabarimala dha0035, conversion dha0032): the most
  sensitive topics in Group C. The synthesis retains the block; the owner
  should confirm the block *and* the wording approach (neutral positions,
  no endorsement) before build. Note the comparison's own caveat:
  outside-view accounts of traditions may be under-weighted in the
  independent skin.

### NOTES
- **Blind status:** clean — the only fully-blind comparison in Group C
  (built from the three guides + open web; no production file opened before
  the freeze). This is the comparison to trust most on scope.
- **Neutrality:** sampled production topics present up to four positions in
  neutral phrasing — a strength. The force topic (When is force justified?
  xdh0037) is the most sensitive in either skin; the new religion-and-state
  block raises the stakes further.
- **Migration:** all additions are new topics (xdh0044+); no ID changes, no
  saved-profile breakage. No deletions proposed in this section (category
  merge and any stance-version retirement are the only deletion-adjacent
  items, both flagged above).

---

## 5. Lingua (linguacapades.json)

**Verdict in the comparison:** Combine, existing topics, independent
archetypes. One of the best-trusted combines (scopes genuinely overlap;
independent is far better evidenced: 33% of poles sourced vs. production
8%). Note the task brief's headline stands: near-equal scope, 5 archetypes
in the comparison's count — see ALREADY IMPLEMENTED for the count update.

### Production
- **40 topics, 7 categories, 6 sample refs.** Meter `sensibility`. Domain
  (current): "Linguistics — How Language Lives, Changes, and Travels Between
  Tongues". Widgets: trilinear-line 14, linear-sliders 13, triangle 8,
  xy-switchbox 4, monopole-slider 1. Categories: Rules & standards 7, The
  world's tongues 8, Writing & script 5, Language & thought 5, Words in
  motion 5, Learning & machines 6, Dialect & identity 4.
- **Pole voice:** production poles are vivid ("Drown usefully" for immersion;
  "A flattening" for machine translation) — engaging, slightly tilted per the
  comparison. Independent wording is plainer. Keep the voice; fix the tilt
  where a pole label pre-judges the position.

### MISSING (independent proposes, production lacks)
Independent has 42 topics; ~15 covered/partly, ~27 missing. The synthesis
retains the independent Language Policy and Rights + Identity, Power and
Speech blocks on the stance map. Provenance `run01`; new IDs from `xli0041+`;
no migration break; geometry: trilinear-line where poles are ends of one
dimension (the independent 2-pole sliders must be converted — production's
own three-pole lines are the model, e.g. "Both, in turn" middles), triangle
where three genuine positions:

- **Language policy and rights (synthesis: retain):** An official national
  language (lingua0022 — cf. Polis English as official language xpo0108,
  which is a *different skin*; Lingua has no such topic); Protecting a
  minority language by law (lingua0026 — cf. Revival xli0015, adjacent but
  not the legal-protection question); Language tests for residence and
  citizenship (lingua0028).
- **Identity, power and speech (synthesis: retain):** Accent discrimination
  (lingua0036); Person-first or identity-first language (lingua0038); Who
  owns English (lingua0042); Plain language in law and government
  (lingua0040); Accent bias in speech technology (lingua0034); Gender-
  inclusive language (lingua0019); Singular they (lingua0017); Language
  academies (lingua0018); Is language declining? (lingua0016); Slurs and
  reclamation (lingua0037 — partly inside Taboo words xli0026; reclamation
  specifically is the gap).
- **Mind, meaning, theory:** Origins of language (lingua0003 — cf. Origin of
  grammar xli0011, a different question); Recursion as the core of language
  (lingua0006); Do language models understand? (lingua0008); Meaning: use or
  truth? (lingua0009); Formal or functional linguistics (lingua0010);
  Language: for thought or communication? (lingua0012); Language models and
  linguistic theory (lingua0013); Metaphor and cognition (lingua0014).
- **Technology and learning:** Technology for small languages (lingua0032);
  Screens and children's language (lingua0035).
- **Partly covered (extend, don't duplicate):** Innate grammar (lingua0001
  → inside Origin of grammar xli0011); The bilingual advantage (lingua0007
  → inside Bilingual minds xli0013); Animal language (lingua0005 → inside
  Animal & AI language xli0033); Dialect in the classroom (lingua0021 →
  inside Dialects & prestige xli0006 / Grammar in school xli0003);
  Mother-tongue education (lingua0024 → inside Childhood bilingualism &
  education xli0018); Sign language and deaf children (lingua0027 → inside
  Sign languages xli0034); Machines and translators (lingua0029 → inside
  Machine translation xli0032); Foreignising or domesticating (lingua0031 →
  inside Translation philosophy xli0031).
- **Covered already (do not re-add):** Linguistic relativity (→ Sapir-Whorf
  xli0010); Critical period (→ xli0030); Language universals (→ Are there
  true universals? xli0036); Prescribe or describe (→ Prescriptivism
  xli0001); Spelling reform (→ xli0004); Endangered languages (→ xli0014);
  English as a global language (→ Global lingua franca xli0016);
  Untranslatability (→ Untranslatable words xli0012); Texting and emoji
  (→ Texting & writing xli0021 / Emoji xli0022); Loanwords and purism (→
  xli0005); Teaching grammar in schools (→ Grammar in school xli0003).

### REDUNDANT / DUPLICATE
- **No production topic is redundant.** Production-only topics are genuine
  content the independent skin lacks: Who decides correctness? (xli0002),
  Where does grammar live? (xli0035), Can a native speaker be wrong?
  (xli0039), African American English (xli0007), Code-switching (xli0008),
  Slang (xli0009), Heritage languages (xli0017), Dead languages (xli0019),
  What counts as a language? (xli0038), Creoles (xli0040), Scripts &
  identity (xli0020), Prose style (xli0023), Speech or writing? (xli0037),
  Semantic drift (xli0024), Neologisms (xli0025), Deliberate language reform
  (xli0027), Etymology (xli0028), Immersion vs grammar-first (xli0029).
  Keep — these are the "existing topics" half of the verdict, and the
  writing/script + learning blocks are also the synthesis's inventory
  candidates (see below).
- **Both-sides overlap, not duplication:** bilingualism and sign language
  exist on both sides with different angles (Bilingual minds xli0013 vs.
  The bilingual advantage lingua0007; Sign languages xli0034 vs. Sign
  language and deaf children lingua0027). Extend, don't duplicate.
- **Label-duplicating poles:** none found by scan (0) — Lingua is clean on
  this defect.
- **One-word names:** 9 of 40 ("Slang", "Emoji", "Etymology"). Not flagged
  for bulk rename by the synthesis; leave unless the owner wants
  consistency with the other skins' rename proposals.

### LAYER DECISION
- **Both layers (owner decision a). Stance map:** independent Language Policy
  and Rights + Identity, Power and Speech + overlapping debates; the 17
  independent archetypes; sourced statistics. **Inventory layer:** NO
  inventory file exists for Lingua — it must be built. The synthesis assigns
  existing Writing & script, Learning & machines, emoji and texting
  (personal language habits) to the inventory, keeping production's
  three-position poles "where they describe practice".
- **Assessment — same shape problem as Dharma/Meta-Indaba, milder:** Writing
  & script and Learning & machines topics as written are *stance* topics
  (positions on scripts, emoji, immersion vs. grammar-first), not habit
  inventory. "Keep the three-position poles where they describe practice"
  is doing real work in that sentence: some topics re-author cleanly as
  habits (Texting & writing xli0021, Emoji xli0022, Immersion vs
  grammar-first xli0029 as a learning-method preference), others do not
  (Scripts & identity xli0020, Speech or writing? xli0037 are positions,
  not habits). The plan must decide per topic: re-author as habit, or leave
  on stance and build the inventory from scratch. Do not present the
  assignment as a move; it is a re-authoring pass with per-topic calls.
  Meter note: production `sensibility` vs. independent `usage` — the
  synthesis's own open question. `usage` fits the inventory; the stance map
  may want a different meter. Rule it; don't carry two meters by accident.
- **Fit:** reasonable (synthesis).

### ALREADY IMPLEMENTED
- **Placeholder domain line — FIXED post-freeze.** The comparison (and the
  consolidated report §2.6) records production's domain as the placeholder
  `'lingua.capades.io'`. Current production reads "Linguistics — How Language
  Lives, Changes, and Travels Between Tongues", and `lingua.capades.io`
  appears nowhere in the file. Git history: the placeholder string was last
  touched by the 2026-12-02 Item 55 churn build (92d03bc) — i.e. fixed after
  the freeze and after the comparison read production. Cheap defect fix,
  done. Do not re-list it as open work.
- **Sample count grew post-freeze:** comparison records 5 archetypes;
  production now has 6 sample refs (the +1 is `foreignizer`, added in the
  same 2026-12-02 Item 55 build). The comparison's archetype table is stale
  on counts; no archetype proposal follows (review suspended).
- The 15 covered topics listed under MISSING — do not re-add.
- **Evidence graft available, not yet done:** independent sources 30 of 90
  poles (33%) with 307 author-year strings; production sources 7 of 90 poles
  (8%) with 5 author-year strings. Same treatment as Dharma: graft after
  re-verifying sources; a research task, not a merge step.

### NEEDS OWNER RULING
- **Meter:** `sensibility` vs. `usage` (synthesis's open question), across
  stance vs. inventory. Rule it.
- **Inventory per-topic calls** (re-author as habit vs. leave on stance vs.
  build from scratch) — the synthesis assigns whole categories; the reality
  is per-topic. Owner (or a delegated pass with owner sign-off on the
  list) must approve the list before build.
- **Charged topics:** slurs/reclamation (lingua0037) and identity-first
  language (lingua0038) are politically charged in the independent wording;
  gender-inclusive language (lingua0019) likewise. Adopt with neutral
  wording and owner sign-off on the poles — do not copy the independent
  pole text verbatim.
- **Nothing else:** no deletions, no ID renames, no schema changes proposed
  for Lingua. The "existing topics, independent archetypes" verdict is
  archetype work, which is suspended — the topic half is what this section
  covers.

### NOTES
- **Blind status:** clean — fully blind (guides + open web only). Jointly
  with Dharma, the most trustworthy comparison in Group C.
- **Neutrality:** production pole voice is vivid and slightly tilted
  ("Drown usefully", "A flattening"); independent wording is plainer but its
  identity/slur topics are charged. On adoption, take the independent
  *topics* with production-style poles rewritten neutrally — neither side's
  pole text verbatim.
- **Migration:** all additions are new topics (xli0041+); no ID changes, no
  saved-profile breakage. No deletions proposed.
- **Widget note:** production's 13 `linear-sliders` topics are two-pole
  independent sliders — the same shape the house rule disfavours for
  single-dimension positions. If Lingua topics are ever re-widgetted, the
  line/switchbox rule applies to production topics too, not just adopted
  ones. Flagged, not proposed (out of scope for a taxonomy merge).

---

## Cross-cutting items for the coordinator

1. **"Combine" is the weak verdict for three of these five skins.** Polis
   (jurisdiction split + contaminated + 4% sourced), Discourse (verdict is
   Preserve, synthesis adds blocks — unresolved tension), Meta-Indaba
   (scopes barely overlap; "combine" = two layers, not a merged taxonomy).
   Dharma and Lingua are the trusted combines (genuine scope overlap;
   Dharma/Lingua comparisons fully blind). The plan should sequence
   Dharma/Lingua merges first and treat Polis/Discourse/Meta-Indaba as
   scope rulings first, merges second.
2. **Inventory shape is the open question in 3 of 5 skins.** Polis and
   Discourse have built, validated inventory proposals (interest meter,
   `single` topics, IDs 5001+/c51). Meta-Indaba, Dharma, Lingua have no
   inventory file, and their syntheses assign *stance-shaped* content to the
   inventory (procedure topics, Practice & Discipline, writing/learning
   topics). That assignment needs a per-skin owner decision on shape
   (re-author as practice/preference vs. second stance block vs. build from
   scratch) — it cannot be executed as a move.
3. **Schema/platform decisions needed before any inventory wires up:** layer
   field vs. two documents per skin; archetype sharing/splitting across
   layers; whether pairing uses stance, inventory, or both (consolidated
   report, "Spec and platform implications"). These are not Group C
   decisions; the plan should not let five skins each invent an answer.
4. **Cheap defect fixes (no research, no ruling except where noted):**
   Polis label-duplicating poles (89); Discourse same (7); Meta-Indaba (2);
   Dharma (2); Lingua placeholder domain — already fixed; Dharma/Lingua
   sample-count staleness in the comparison tables (counts only, no action).
   DefaultLayout regeneration for Discourse and Meta-Indaba (branches are
   100% Polis IDs — verified in the JSON).
5. **Evidence grafts (research tasks, re-verify sources first):** Dharma
   (40% → 2%), Lingua (33% → 8%), Discourse (34% → ~0%, production research
   is a 7 KB review with no per-pole stats), Meta-Indaba (14% → ~0%, 9 KB
   review). Polis is the exception: independent is *less* sourced than
   production (4% vs. 6%) — no graft there; production is the evidence
   source.
6. **Name collisions to keep on a list (same English name, different IDs,
   different questions — never merge on name alone):** Discourse "Exit"
   xdi0034/xdi0051; Meta-Indaba "Criticism" xmi0034/xmi0039; Dharma
   "Buddhism" xdh0003 vs. "Buddha" xdh0021; Polis "Income tax rates"
   xpo0015 vs. "The income tax" xpo0098 (distinct questions, keep both).
7. **No new skins proposed. No archetype work proposed** (review suspended);
   archetype counts are reported only where the comparison's numbers are
   stale (Polis 51 current — matches; Dharma 11→14; Lingua 5→6, both via
   the 2026-12-02 Item 55 build).
8. **Post-freeze production changes found (all 2026-12-02, Item 55 build
   92d03bc, unless noted):** Lingua domain placeholder fixed; Lingua +1
   sample; Dharma +3 samples; Meta-Indaba Shared-possibilities reframe
   (2026-11-30, pre-comparison-read, IDs/ratings unchanged). No post-freeze
   topic additions in any Group C skin.
