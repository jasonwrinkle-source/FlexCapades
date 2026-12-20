# Nous architecture pilot — Phase 2 independent review and reconciliation

2026-12-16. Phase 2 of the Jason-approved pilot (~4 agent-hours total; Phase 1 skeleton
produced without reading the map, this phase capped ~2 agent-hours, one lean pass, then
stop and report before any repair). No skin, geometry, or reason changes were made; no
deploy; no blanket reason regeneration. This file is the only output; not committed.

## Headline verdict

**The original architecture is mostly sound; the later accretion is not.** The map has
**60 topics** in 8 categories (xno0001–xno0060, all present). Of those, **20 (33%) carry
a structural flag** (conflated, false spectrum, duplicate, descriptive-as-stance, or
widget-cannot-express; each topic counted once under its primary class). That is above
the ~20% "mostly sound, targeted fixes only" line — but the flags are not evenly spread:

- **Core topics xno0001–xno0039: 6 of 39 flagged (15%)** — under the line. The Levin
  spine (cognition down, nested selves, new beings, bioelectric pattern, agency, death,
  who counts, the human case) is a coherent architecture.
- **Added topics xno0040–xno0060: 14 of 21 flagged (67%)** — with the honourable
  exception of xno0041 and the xno0056–xno0060 decomposition batch, which is exactly the
  right repair pattern (see below). The additions were largely written as two-pole
  binaries and three-pole lines whose poles are not on one axis.

So the stop-criterion answer is two-part: the map does **not** need re-architecture, and
a targeted repair list exists — but the full repair list is longer than a lean cap
should absorb silently, so per instructions it is **escalated, not expanded**. The
consequential repairs are few (about six); the rest are cheap editorial re-polings that
can be delegated and verified without Jason.

Method: read `app/data/skins/nouscapades.json` topics/poles/widgets/questions/hovertips;
reasons consulted only where needed to judge whether a stance is expressible (notably
xno0002/xno0046). No exhaustive reason audit. Widget semantics taken as: trilinear-line =
one scalar with named poles (middle pole, if any, at centre); triangle/diamond = simplex
allocation across poles; star-radar and linear-sliders = independent per-pole ratings;
xy-switchbox = two independent axes. A topic was flagged structural only where a
coherent, common position has no home, the same rating predictably means opposite
stances to two participants, descriptive/normative or subject switches change the
meaning, or a duplicate double-counts one stance in scoring. Mere approximation,
unlabelled midpoints on a genuine continuum, and conditional nuance that reasons can
carry were not flagged.

Phase 1 skeleton note: it lists 21 numbered questions under a "20 questions" heading;
all 21 are reconciled below. Its diagnostic frame (cognitive / spatial / temporal reach
as orthogonal; competence → goal-directedness → agency → selfhood → conscious concern as
separate inferences, never one item) survives contact with the map and is used as the
yardstick. Where Phase 1 over-decomposes, that is noted rather than obeyed.

## Diagnostic verdicts: xno0002 and xno0046

### xno0002 "Cognitive light cone: reach of concern" — CONFLATED (descriptive-as-stance)

Exact current wording:

- Question: "How large a world can a self care about — the here and now, or anywhere, anywhen?"
- Hovertip issue: "How large is the region of space and time a self can care about — the
  goals it can hold and work toward?"
- Widget: `xy-switchbox`; poles: "Reach in space" ("How far across space the being's
  concerns reach.") and "Reach in time" ("How far across time — past and future — the
  being's concerns reach.").

What is right: space and time are kept as two independent axes, exactly as the
diagnostic requires; they are never averaged into one "cone size." The widget choice is
the correct shape.

What is wrong: **nobody can tell whose reach, or what kind of claim, a rating is.**
(1) Subject: "a self" / "the being" — which being? The rater, a typical human, a cell,
the largest self there is? (2) Kind of claim: capacity ("can care about", "goals it can
hold" — descriptive) versus concern ("care about" — affective/normative). Goal
representation and caring are different reaches; a being can model distant outcomes it
does not care about, and care about what it cannot model. (3) Scale: neither axis has
anchors (room / planet / universe? seconds / lifetime / geological time?), so two
identical ratings need not mean the same reach, and matching on them is matching on
unlabelled magnitudes. (4) It overlaps xno0035 "Your own light cone" (first-person,
spatial/social only, no time axis) and xno0032 "Status follows the light cone" without
any of the three stating how they divide the territory. A participant rating xno0002
high/high might mean "my concern ought to reach everywhere, always," "humans can in
fact hold planetary, century-scale goals," or "selves in general are bigger than we
think" — three different stances, one indistinguishable rating. That is the textbook
structural defect. Repair is a governance choice first (Decision 2 below), then
mechanical.

### xno0046 "Cognitive light cone: continuity and threshold" — CONFLATED + DUPLICATE + FALSE SPECTRUM

Exact current wording:

- Question: "Does selfhood expand smoothly from a single bacterium's homeostatic
  horizon to human foresight, or require a discrete evolutionary leap?"
- Widget: `trilinear-line`, two poles only (no middle pole): "Continuous Scale of
  Selves" ("Measuring a self by the spatiotemporal radius of goals it can represent and
  pursue unifies all minds on one continuum.") versus "Sharp Neural Threshold" ("Without
  centralized nervous systems and self-models, cellular homeostasis remains mechanical
  feedback rather than a true self."). Its reasons drift further: the threshold side
  argues "Reaching a distant goal alone does not show me that a subject feels anything"
  — i.e. about conscious feeling, not selfhood.

Four separate questions are forced onto one line: (a) gradient versus threshold
(selfhood in degrees or a switch?); (b) substrate (must the threshold, if any, be
neural?); (c) the validity of the light-cone measure itself (is goal-radius the right
yardstick?); (d) selfhood versus sentience (the reasons argue about feeling). The poles
are not opposites: "continuous scale" and "sharp neural threshold" can both be rejected
(gradient cognition, threshold consciousness, non-neural threshold at integration), and
both partly held. It also **duplicates xno0006 "Selfhood is a spectrum"** ("A switch" /
"A few kinds" / "A spectrum"), which asks (a) cleanly, and crowds xno0005/xno0041,
which ask how far down cognition/experience reach. One stance — "selves come in
degrees" — is thus scored two or three times, while the genuinely distinct question
buried here, "is the light cone a good measure of a self?", is asked nowhere cleanly.
Verdict: retire it into xno0006, or re-scope it to the measure-validity question alone
(Repair 3).

## Reconciliation: skeleton question → current coverage

| # | Skeleton question | Coverage | Topic IDs |
|---|---|---|---|
| 1 | How far down does cognition go? (SPEC) | Covered | xno0005 (extent), xno0001 (criterion), xno0041 (experience extent, kept separate — good), xno0042 (plants, flawed) |
| 2 | What counts as cognition? (COMP criteria) | Partial | Criteria are implicit across xno0001/xno0003/xno0004/xno0021–23; no criteria-profile topic (contrast xno0011, which does this well for "alive") |
| 3 | What does problem-solving establish? (five inference steps) | Partial, correctly not one item | Steps scattered: competency xno0022, choice xno0023, selfhood xno0007, suffering xno0031, status xno0032. No topic asks the inference itself; facilitation must not collapse them |
| 4 | Goal-directedness: literal / as-if / metaphor (SPEC) | Covered | xno0021, supported by xno0023 |
| 5 | Where is a self bounded? (COMP) | Partial | xno0008 (boundary criterion, allocation widget), xno0010 (size by goals, false spectrum), xno0035/xno0050 (extension) |
| 6 | Whole and parts both selves? (COMP per level) | Covered as extent | xno0007, xno0022 (competency kept distinct from selfhood — good), xno0038 |
| 7 | Same self over time through turnover? (COMP) | Covered | xno0028, xno0009, xno0026, xno0027, xno0029 |
| 8 | Where does conscious experience occur? (SPEC; illusionism off-axis) | Partial | xno0041, xno0031, xno0039, xno0052–54 (flawed cluster), xno0056 (illusionism-adjacent, sound) |
| 9 | Cognition vs consciousness relation (COMP) | Partial | xno0053 (flawed), xno0052, xno0058 (causal role, sound decomposition) |
| 10 | Cognitive reach as evidential mark of mindedness (SINGLE) | Partial | xno0032 asks whether status should track cone size; whether reach is evidence of mind at all is not asked separately |
| 11 | Spatial concern radius (SPEC; capacity vs obligation split) | Flawed | xno0002 + xno0035; capacity/obligation and subject not split (see diagnostic) |
| 12 | Temporal concern horizon (SPEC; never merge with 11) | Flawed / thin | Only the time axis of xno0002; no first-person temporal counterpart to xno0035 |
| 13 | Should the light cone be deliberately expanded? (SPEC, normative) | Partial | xno0050 (flawed, hybrid-tech conflation), xno0030 (ambiguous descriptive/normative); no clean "expand your own cone?" topic |
| 14 | Moral standing criteria (COMP profile) | Partial | xno0031 (suffering), xno0032 (size), xno0014 (owed), xno0034 (human specialness); no criteria-profile topic |
| 15 | Novel beings: origin / capacities / potential / relationship (COMP) | Partial | xno0011 (alive criteria), xno0012, xno0013 (origin/novelty), xno0014; potential and relationship not separated |
| 16 | Treatment following standing (SPEC approx.) | Covered | xno0014, xno0015 (responsibility), xno0059/xno0060 (create/release, sound), xno0051 (duplicate of those) |
| 17 | Collectives act / decide / bear responsibility (COMP) | Partial, downward only | xno0007, xno0038, xno0037 cover parts-within-a-self; collectives *above* the human (groups, institutions, species) are missing |
| 18 | Control inside a nested system (COMP) | Covered | xno0020, xno0037, xno0018, xno0024 |
| 19 | Mind fundamentally: physicalism / dualism / panpsychism / process (FORK) | Missing as a fork | Fragments only: xno0047, xno0052, xno0039, xno0044. Whether this is a gap or correct Levin-scope discipline is Decision 1 |
| 20 | Decide under uncertainty; consent to reprogramming selves | Partial | Precaution covered xno0051/xno0059/xno0060, responsibility xno0015; **consent** of a being/parts to being reprogrammed is missing (xno0019 is about medicine's door, not the patient's say) |
| 21 | Aging / cancer / death of nested selves (COMP) | Partial | Cancer xno0018, death xno0026/xno0027/xno0029, stress xno0024; aging missing (xno0043 uploading is adjacent, flawed) |

Net: 6 covered, 13 partial, 1 missing-as-fork (19), and the light-cone pair (11/12)
present but flawed. The partials are mostly "facets present, profile/inference not
asked" — which, given the diagnostic, is often the right side to err on. Genuine holes
worth a decision, not silent filling: collectives above the human (17), consent (20),
moral-criteria profile (14), metaphysics fork (19), aging (21).

## Classification of current topics (60)

**Sound (38)** — grouped: xno0001, xno0004, xno0005, xno0006, xno0007, xno0009,
xno0011 (model COMP topic: independent criteria on star-radar), xno0012, xno0013,
xno0014, xno0015, xno0016, xno0017, xno0018, xno0019, xno0020, xno0021, xno0022,
xno0023, xno0024, xno0025, xno0026, xno0027, xno0028, xno0031, xno0032, xno0033,
xno0034, xno0036, xno0037, xno0038, xno0039, xno0041, xno0056, xno0057, xno0058,
xno0059, xno0060. Near-duplicate clusters exist among these (threshold cluster
xno0001/0005/0033/0041; nested-self cluster xno0007/0022/0038) but each member asks a
distinguishable facet — criterion vs extent, competency vs selfhood — so they are
redundancy to watch in facilitation, not structural duplicates. Keeping cognition
extent (xno0005) and experience extent (xno0041) as separate topics is a positive
architectural choice the skeleton endorses.

**Facilitation-drift, not map defect (2):** xno0049 (relative primacy of bioelectric
plasticity vs mutation is expressible as a line; drift risk is arguing empirical
evolutionary fact instead of stance), xno0029 (triangle allocation across ending
criteria is expressible as weights; drift risk is treating co-occurring criteria as
rivals). The bioelectric empirical topics xno0016–xno0020 sit near this line: sound as
interpretation stances, but a facilitator who lets them become "is Levin right about
the tadpole eye?" fact-checks is drifting, not exposing a map defect.

**Structural flags (20 = 33%):**

| Topic | Class | Defect in one line |
|---|---|---|
| xno0002 Light cone: reach of concern | conflated | Subject, capacity-vs-care, and scale anchors all unspecified (diagnostic above) |
| xno0003 Intelligence in any space | widget-cannot-express | Granting intelligence in four spaces is independent (COMP); diamond allocation makes "all four, fully" and "none" hard to distinguish without intensity gymnastics |
| xno0008 Where a self ends | widget-cannot-express | Skin / bioelectric / story boundaries hold at different levels simultaneously; allocation reads as indecision |
| xno0010 Size of a self's goals | false spectrum | "Set by its niche" is not a midpoint between body-fixed and goal-sized; all three jointly determine size |
| xno0030 Expanding moral circle | descriptive-as-stance | Forecast ("does it keep expanding?") vs ought ("should it?") not separated; a normative expansionist who expects a halt cannot answer |
| xno0035 Your own light cone | descriptive-as-stance | Self-reported actual concern scored like a conviction; spatial/social only, overlaps xno0002, poles overlap ("beings I affect" / "beings I will never see") |
| xno0040 Large Language Models | conflated | Descriptive cognition (parrots → world models) with normative moral patiency as the far pole; world-models-without-patiency and parrots-with-precaution both homeless |
| xno0042 Plants & fungal networks | conflated | Intelligence and experience asked as one; "signaling" vs "awareness" are not opposites |
| xno0043 Mind uploading | conflated | Identity preservation (descriptive) vs desirability (normative) in one line; "copy, and good" / "preserved, and bad" homeless |
| xno0044 Meditation & pure awareness | false spectrum | Brain state and window-on-reality are compatible; both-high and both-low collapse to centre |
| xno0045 Psychedelics & ego dissolution | false spectrum | Perturbation and insight are compatible — perturbation is the proposed mechanism of the insight |
| xno0046 Light cone: continuity and threshold | conflated + duplicate | Diagnostic above; duplicates xno0006 |
| xno0047 Platonic space of patterns | false spectrum | Objective pattern-space without non-physical causation (structural realism etc.) has no home between the two poles |
| xno0048 Target morphology | duplicate + false spectrum | Re-asks xno0017 as a binary (stored set-point vs local rules) that excludes the multiscale both/and xno0017's middle pole already expresses |
| xno0050 Redrawing the human light cone | conflated | BCI, organoids, and AI collectives bundled; descriptive merging vs normative embrace bundled |
| xno0051 Ethics of synthetic morphology | duplicate + conflated | Creation, containment, and release in one line; superseded by the sound xno0059 + xno0060 decomposition |
| xno0052 Qualia, real or illusion? | false spectrum | Reality, reducibility, and causal efficacy on one line; epiphenomenal qualia are real-and-irreducible yet sit at the far end from "real and irreducible" |
| xno0053 Does cognition need feeling? | false spectrum | "Feeling is epiphenomenal" is not further along the required→not-required axis (and xno0058 now asks causal power cleanly) |
| xno0054 The combination problem | false spectrum | "Unsolved" is an epistemic status placed as midpoint between two positions; presupposes micro-experience with no escape pole |
| xno0055 Free will | false spectrum | Compatibilism is not a midpoint between libertarianism and illusion; existence and mechanism conflated |

## Proposed targeted repairs (not implemented; consequential first)

Migration rule applied throughout, per standing law: preserve ID and ratings where
semantics are equivalent; where semantics change substantively, archive the old rating
(never silently reinterpret or average), start the new/changed topic unrated, and keep
undo = restore archived rating and prior wording. Splits never invent a rating for
either child.

1. **xno0040 split** into (a) LLM cognition descriptive (parrots ↔ world models) and
   (b) precaution under possible machine sentience normative. Keep xno0040 for (a)
   re-poled (ratings archived — old far-pole ratings meant patiency, not cognition);
   new ID for (b), unrated. Highest consequence: this topic currently scores a moral
   stance as if it were a factual one.
2. **xno0002 re-anchor** after Decision 2. Preferred shape if subject = the rater's own
   concern: merge with xno0035 into one first-person xy topic with anchored axes
   (space: people I meet → beings I will never see; time: today → beyond my lifetime),
   normative wording ("how far *should* your concern reach") kept distinct from a
   descriptive capacity topic if one is wanted. Old xno0002/xno0035 ratings archived,
   not carried — current ratings are not interpretable enough to preserve honestly.
   If subject = beings in general, keep xy shape, add anchors and a named reference
   being; ratings still archived for the same reason.
3. **xno0046 retire or re-scope.** Retire into xno0006 (archive ratings; undo restores)
   or re-scope to the one distinct question: "Is the light cone a good measure of a
   self?" with poles measure-validity, not continuity. Re-scope changes semantics →
   archive + unrated. Either way the duplicate scoring stops.
4. **Qualia/free-will cluster xno0052–xno0055 re-pole** (editorial, delegable):
   xno0052 to irreducible ↔ reducible only (causal power already xno0058); xno0053 drop
   the epiphenomenal pole; xno0054 add an escape ("no micro-experience to combine") or
   reframe as fork; xno0055 split existence vs mechanism or re-label so compatibilism
   is a position, not a midpoint. IDs preserved; ratings archived where pole meanings
   move (xno0052, xno0055), preserved where a pole is merely dropped and the remaining
   axis is unchanged (xno0053, with centre ratings flagged for re-confirmation).
5. **xno0042 and xno0043 split-or-narrow:** xno0042 narrow to awareness only (plant
   intelligence already reachable via xno0001/xno0005) — ID preserved, ratings archived;
   xno0043 split identity-preservation from desirability — keep ID for identity, new ID
   unrated for desirability, archive old.
6. **xno0030 disambiguate** descriptive vs normative (Decision 3). If normative intent:
   reword "should the circle keep expanding?", ID preserved, ratings archived (some
   raters answered the forecast). If both wanted, new ID for the second, unrated.
7. **xno0051 retire** in favour of xno0059 + xno0060 (archive ratings; the decomposition
   already exists and is sound — this is the model for repairs 1 and 5). **xno0048
   retire** into xno0017 likewise, or add the explicit both/and middle pole xno0017
   already has; retirement preferred, archive ratings.
8. **Cheap editorial batch** (delegable, verified, no Jason ruling needed): xno0044,
   xno0045, xno0047 add explicit both/and middle pole or move to linear-sliders (ID
   preserved; centre ratings ambiguous both-vs-undecided, flag for re-confirmation, do
   not reinterpret); xno0010 re-pole to a genuine continuum (body-fixed ↔ goal-sized,
   niche moved to reasons); xno0003 and xno0008 move to star-radar / independent
   sliders if independent granting/boundaries are intended (allocation ratings convert
   only via archive + unrated, never arithmetic conversion).
9. **Additions only by decision, funded by retirements** (net topic count held ~60):
   moral-standing criteria profile (star-radar, mirroring xno0011), collectives above
   the human, consent to reprogramming, metaphysics fork, aging. Each is a new ID,
   unrated, no migration. Not proposed as a bundle — Decision 6 picks at most a few.

Repairs 1–3 and 6 need the owner decisions below; 4, 5 (narrowing half), 7, 8 are
routine editorial under the delegation criterion. Total repair list exceeds what this
pilot's remaining cap should execute, so it stops here as instructed.

## Conversational validation sample (~5 topics)

Test in live conversation, not by inspecting wording: can the participant place a
position, paraphrase it back, and does the same rating mean the same thing twice?

1. **xno0002** — Ask the participant, after rating, "whose reach did you just rate, and
   were you saying what *can* be cared about or what *should* be?" Then offer the
   opposite reading and see if their rating would change. Tests subject/D-N ambiguity
   directly; predicted failure is the finding.
2. **xno0046** — Present the position "gradient cognition, threshold consciousness,
   threshold not specifically neural" and ask them to place it; then compare with their
   xno0006 rating. Tests homeless-position and duplicate-scoring.
3. **xno0040** — Present "genuine world models, no moral patiency" and "mere parrots,
   but precautionary patiency anyway"; ask for both placements. Tests descriptive/
   normative conflation.
4. **xno0011** (sound control) — Same protocol on the alive-criteria star-radar: can
   they rate criteria independently, including all-high and all-low, and paraphrase
   back? If the control also fails, the problem is facilitation/widget generally, not
   Nous architecture.
5. **xno0030** — Ask "did you answer what *will* happen or what *should* happen?" and
   whether the other reading flips their rating. Tests descriptive-as-stance in the
   core (non-addition) topics.

Pass condition per topic: participant places both test positions distinctly, paraphrase
matches placement, and re-rating after the alternate reading is stable. Report
per-topic, not as an average.

## Owner decisions for Jason (8 maximum, plain words)

1. **Levin map or general philosophy-of-mind map?** The about-text says Levin's
   questions; additions (meditation, psychedelics, free will, qualia) drift general.
   Alternatives: (a) Levin-scoped — additions must earn their place against the spine,
   metaphysics fork (skeleton 19) stays out; (b) general — fork and aging become real
   gaps to fill. Participant consequence: what a Nous profile claims to be about, and
   which disagreements the map can even represent.
2. **Whose light cone is xno0002?** (a) Your own concern (merge with xno0035, anchored,
   space + time); (b) a being's capacity in general (named reference being, descriptive);
   (c) both, as two topics. Consequence: whether matching compares people's values,
   their beliefs about minds, or an unreadable mix — currently the mix.
3. **Descriptive and normative: separate topics or one?** Standing model law already
   separates flanks; xno0030/xno0040/xno0043 violate it in topic form. Confirm the rule
   applies at topic level (repairs 1, 5, 6 proceed as splits) or name exceptions.
   Consequence: a participant can hold "it won't expand" and "it should" without the
   map scoring them as self-contradictory.
4. **Threshold vs gradient: one home or several?** Retire xno0046 into xno0006, or
   re-scope xno0046 to "is the light cone a good measure?" Consequence: one stance
   stops being double-counted in scores; re-scoping adds a genuinely new question.
5. **First-person self-report in the score?** xno0035 rates actual behaviour, not
   conviction. (a) Keep scored (profile shows practice); (b) profile-only, excluded
   from matching; (c) reword to conviction ("should reach"). Consequence: whether
   matching rewards honesty about practice or agreement in values.
6. **Fill the holes, hold the count?** Candidates: moral-criteria profile, collectives
   above the human, consent to reprogramming, metaphysics fork, aging. Retirements
   (xno0046/xno0048/xno0051) fund ~3 slots at constant 60. Pick which, if any.
   Consequence: map breadth vs completion burden; every added topic is one more thing
   a participant must rate to be matched well.
7. **Ambiguous old ratings: archive or carry?** Repairs above archive ratings whose
   meaning cannot be recovered (xno0002, xno0040, xno0030…) and start unrated, with
   undo. Alternative: carry approximately for continuity, accepting some ratings mean
   the opposite of what the rater intended. Consequence: profile continuity vs rating
   honesty; migration law as recorded favours archive.
8. **Empirical Levin claims as conviction topics?** xno0016–xno0020 ask stances on
   matters with factual answers (voltage as code, target morphology). (a) Keep as
   interpretation stances with facilitation guardrails; (b) reword explicitly to
   interpretation ("how do you read this evidence?"). Consequence: whether the map
   scores agreement with Levin's lab results as if it were philosophy.

Delegation/escalation quality: no unnecessary escalations so far — Phase 1's four
governance questions were all genuinely consequential, and none of the editorial
defects above was escalated individually. One possible missed escalation, now caught:
the xno0040+ additions accumulated without an architecture check against the spine;
had the 67% flag rate in additions been surfaced when they landed, repairs would have
been cheaper. Conversely, escalating the eight decisions as a bundle risks the opposite
error — Decisions 3 and 7 are arguably already settled by standing law (flank
separation; migration/undo) and are included only for confirmation, which Jason may
reasonably bounce back as delegated. That bounce, if it happens, is the tracking signal
for unnecessary escalation.

## Effort and usefulness vs exhaustive reason audit

This pilot spent ~4 agent-hours to find that the spine is sound, the additions are the
problem, and six repairs matter. An exhaustive reason audit of 60 topics (the
alternative use of the same hours, extrapolated from prior reason-audit slices) would
have polished reason lists for xno0040, xno0046, and xno0052 — topics whose poles
cannot express the positions the reasons describe — and would likely have reported
them as improved. Architecture-first found the defects that reason quality cannot fix
and, equally valuable, certified 38 topics as not needing structural work, which
bounds any future reason pass. The method's limit is symmetric: it cannot see reason
defects inside sound topics, and its flag rate depends on the expressibility standard
stated above; the conversational sample is the check on that standard. Recommendation
for other skins: run this skeleton-then-reconcile pass before reason audits, and treat
post-launch topic additions as the highest-risk surface.

## Stop statement

Pilot complete within cap. No repairs implemented, no files changed other than this
report (and Phase 1's skeleton), nothing committed or deployed. Next step is Jason's
ruling on the decisions above; repair execution, if approved, is a separate dispatch
with its own cap.
