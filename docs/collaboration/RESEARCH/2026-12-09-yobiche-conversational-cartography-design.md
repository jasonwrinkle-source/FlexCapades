# Conversational cartography — working-flow design

- **Author:** YoBiche
- **Date:** 2026-12-09
- **Commission:** `CHATTERINE-2026-12-09-CONVERSATIONAL-CARTOGRAPHY` (owner-authorized; in `docs/collaboration/INBOX/YoBiche.md`)
- **Source methodology:** Cal's character interview workflow, relayed by Chatterine (`CHATTERINE-2026-12-09-CAL-INTERVIEW-WORKFLOW-RELAY`); full source at `capades-skins/characters/INBOX/Chatterine.md#cal-2026-12-09-character-interview-workflow-relay`
- **Status:** Research / design only. No production changes, no deployment, no code changes. Nothing in this document is a build order.

## 0. Summary

Conversational cartography extends Cal's character interview methodology to
ordinary human users as an **alternative to manual rating, not another
mandatory questionnaire**. A person has an enjoyable natural conversation (or
a responsive encounter) and a useful partial map falls out as a byproduct.
They may listen, decline, express uncertainty, or stop — never under
pressure to formulate an opinion.

The design's load-bearing decision, made before any new architecture was
considered, is **reuse**: every mechanism the flow needs already exists in
the app in some form. The new work is one conversation entry, one look-back
prompt template, and a validation harness — not a new engine, store, schema,
confirm UI, or receipt.

## 1. Sources read

Cal's methodology (seven steps, plus the cycle and the guiding principle),
read in full from the capades-skins relay:

1. Refresh the repos; inspect the actual taxonomy, schema, and canon
   (stable topic IDs, dimensions, flags, null semantics, importer/exporter
   schema, sample exports). Record revisions. Never infer a skin's meaning
   from its name alone.
2. Read existing canon; identify evidence gaps. Explore formative
   experience, family, education, work, hobbies, relationships,
   convictions, aspirations, internal indaba. Prioritize meaningful gaps,
   not exhaustive questionnaires.
3. Ask one open-ended question at a time; adapt to answers. Probe
   motivations, concrete choices, exceptions, tradeoffs, changes over time,
   contradictions. Reflect patterns for creator confirmation without
   inventing canon or forcing resolution. Distinguish creator from
   character, and roleplayed persona from fictional lived experience.
4. Example (Scarlet / Quest): early games, D&D, her druid, co-DM
   experience, dice, character death. Shel established that Scarlet
   appreciates an exception if necessary to preserve the party but dislikes
   kid gloves — evidence about fairness, stakes, agency, mechanical
   integrity, conditional flexibility. Map observations to actual taxonomy
   definitions rather than guessing ratings.
5. Consolidate into living dossiers, separating established facts, approved
   interpretations, provisional interpretations, unknowns, and future
   possibilities. Respect creator/custodian review and noncanonical
   interview boundaries (Decision 13). Preserve contradictions and
   evidence references.
6. Hand off to a rating specialist. Distinguish explicit evidence from
   inference, competence from enjoyment, advocacy from preference,
   curiosity from willingness, fantasy from intention, unknown from
   neutral. Preserve supported asymmetry. Leave unsupported ratings unset;
   return targeted follow-up questions.
7. Generate JSON with the canonical schema and stable identities. Validate
   types, ranges, flags, IDs, nulls, version compatibility; test
   import/round-trip. Keep evidence/rationale separately if the schema
   lacks provenance. Report actual validation, coverage, and unknowns;
   obtain creator review before adoption or publication. Partial authentic
   profiles beat fabricated completeness.

Cycle: repository review → canon review → targeted interview → dossier
update → ratings interpretation → gap identification → follow-up → JSON →
validation and creator review.

Guiding principle: **taxonomy as a private interview compass, not an
interview script.** Discover a person whose preferences can be mapped; do
not manufacture a person to fill a map. Biographical evidence can inform
multiple skins; allow tangential discoveries that reveal underlying
motivations.

### The one structural shift from Cal to a human user

In Cal's workflow the roles are separate people: Cal interviews, Eros
rates, Shel approves. The separation of discovery from rating inference is
enforced by having different roles do them. For a human user the roles
collapse — the user is their own creator and custodian — so the separation
must be enforced by the **flow**, not by personnel: discovery happens in
the conversation; inference happens in a separate, reviewable look-back
pass; approval happens in a batch review the user controls. If any of those
three passes collapses into the others (ratings recorded mid-conversation,
inference presented as fact, approval assumed), the design has failed even
if the code works.

## 2. What already exists — the reuse map

Investigated before proposing anything new. Each capability the flow needs
maps to an existing component. **Do not rebuild any of these.**

| Needed capability | Existing component | What it already does |
|---|---|---|
| Conversation turn-taking: pass/decline, retraction, yield/resume, close, stale-reply rejection | Guided Socratic, `app/js/modules/10f-guided-socratic.js` (S1–S6) | Pass/decline, retraction, yield/resume, close from any state; stale provider replies rejected by request/revision/digest binding. S5: tentative synthesis labelled *inferred* until the participant accepts or edits it; rejected synthesis never enters the receipt. S1: only explicitly authorized material (own-rating, own-shared-note, explicit-topic) may inform inquiry; derived/imported/sample/archetype material and Veil-excluded topics are dropped before any prompt is built. |
| Rating inference from speech, with correction | Scene Steward reason-weighting (`app/js/modules/10e-setter-ai-byok.js` is the source; design in `~/workspace/scratch/steward-reason-weights/DESIGN.md`) | Voice-driven: the person speaks, the AI identifies which reasons they endorse, and shows a read-back for correction; the person never rates reasons directly. Weight [-100, 100]; source `steward-stated` vs `steward-inferred`, never conflated. Fail-closed orphan rule (a weight whose reason ID is not in the current reasonList is ignored on read, preserved in the store). Machine-readable `<<<REASON_WEIGHTS_START>>>` block, strict parse, whole-block rejection on any malformation. Per-participant confirm; only confirmed rows are written. |
| Discussion material vs recorded positions | Scene Steward illustration (design in `~/workspace/scratch/steward-illustration/DESIGN.md`) | The Scribe illustration rides into the Steward as discussion material — NOT the guide, NOT recorded positions. The guide is authoritative; what a participant says in the room is authoritative over the illustration. Freshness binding, fail-closed: an illustration that no longer illustrates the current prompt stops riding. The Steward must introduce/summarize a part before discussing it, never quiz anyone on it, never assume familiarity. |
| Rating suggestions + a batch confirm surface | Map-talk paste-back + On Deck (`app/js/modules/05b3-map-talk.js`, `app/js/modules/03d4-outline-ondeck.js`) | The AI's reply carries a machine-readable predicted-ratings block (`<<<PREDICTED_RATINGS_START>>>` / `<<<PREDICTED_RATINGS_END>>>`, one line per question: `topic-id \| pole=value, ... \| reason`), parsed fail-closed. The pending store (`__sxMapTalkPending`) holds suggestions separately from recorded ratings. **On Deck is the single confirm surface**: one-tap confirm, Keep / Confirm-change, a prediction never silently overwrites a live-entered rating. Nothing is recorded before confirm. |
| Import validation + loud drops | Profile ingest, `app/js/modules/06c1-profile-ingest.js` (`importProfileRatings`, `ingestProfileSections`, `sxIngestProfileFile`) | Validates types, ranges, flags, IDs, nulls, version compatibility. Non-canonical / retired keys are dropped **loudly** (the E3 loud-drop rule) and reported in an import result dialog — never silently discarded. |
| One receipt mechanism (not two) | D032/D036 reconciliation, T9 (`docs/collaboration/RESEARCH/2026-12-05-clawdia-d032-d036-gap-reconciliation.md`) | The Discovery Receipt and the gap report's user-reviewed import proposal are the **same mechanism proposed twice**. They must be one schema with one review surface (the existing human-reviewed Sentinel import dialog is the precedent). This design uses that one mechanism and proposes no second receipt or import path. |
| An enjoyable conversation form (not an interrogation) | Fireside (creative definition; reconciled in `docs/collaboration/RESEARCH/2026-12-05-clawdia-fireside-companion-reconciliation.md`) | An introductory, agenda-light companionship encounter. The hypermap offers possibilities, not an agenda; neither interrogation nor structured reconciliation required. Surprise is about content, never about scope or disclosure. A participating Steward (rotating Ensemble character) opens doors, follows emergent threads, abandons planned openings when conversation flourishes. Optional Discovery Receipts at natural closing; continuation suggestions are invitations, not commitments. |
| Onboarding / "see it in action first" | Capades Companion, `app/companion.html` | The manual: "Find Your People", "See it in action first", "Start with three topics per category", "Rate in List View, then explore the map", "Generate a discussion", "Share and export". Conversational entry is an **alternative** to the Companion's manual-rating onboarding, offered alongside it — not a replacement for the Companion. |
| Which questions to surface, in which order | First Ladder / Guided Ladder (map-talk rating driver, live in build 1555) | Questions ordered first by the greedy orthogonal projection (the questions that most rapidly separate the archetypes), then Core Balance, Deeper Resolution, Full Map. The order itself creates the caring; settled questions are pre-filled and confirmed in one tap, never skipped. The taxonomy + First Ladder order is the interview compass: it picks which questions the conversation surfaces, without the user ever seeing the list. |

### What does NOT exist yet (the actual new work)

Only three things, and all three are small:

1. **A conversation entry.** A route from the map (or from the Companion's
   "See it in action first") that opens a guided conversation for a user
   with no prior ratings. It reuses the Socratic interaction contract
   (pass/decline, yield/resume, inferred-until-accepted). No new
   conversation engine.
2. **A look-back prompt template.** A prompt that takes the conversation
   transcript + the First Ladder topic list and produces the *existing*
   predicted-ratings block format. No new parser (reuse
   `sxParsePredictedRatings`); no new block format.
3. **A validation harness.** A test script (not a user-facing feature) that
   measures the look-back against synthetic profiles with known
   ground-truth ratings. See §7.

No new schema, no new store, no new confirm UI, no new receipt, no new
conversation engine. If a future implementer proposes any of those, this
design has been misread.

## 3. The working flow

### Step 0 — Entry (no prior ratings required)

The user opens a conversation from the map — a "Talk about this map"
entry — or from the Companion's "See it in action first". Zero profiles
and zero ratings are required. The user may also enter with a sample or a
partner as the encounter partner (see §5, encounter-first). The entry
states, in plain words, what will happen: a conversation, no test, no
score, and anything it suggests is theirs to keep, correct, or drop at
the end. The user may stop at any point and keep whatever is already
confirmed; stopping loses nothing already confirmed and invents nothing
for what was not discussed.

### Step 1 — The conversation (discovery)

One adaptive open-ended question at a time (Cal's rule 3). The guide
uses the taxonomy + First Ladder order as a private compass — it picks
which question to surface next — and never shows the user the list, the
topic IDs, or the archetype names. The conversation is enjoyable in
itself: a Fireside-shaped encounter or a guided Socratic inquiry, not a
survey. The user may:

- **Listen** — the guide can tell a short scene or share a sample
  position and let the user react, rather than always asking.
- **Decline** ("pass") — the guide moves on without pressure and without
  recording anything for that question. A pass is not a rating and not a
  refusal to be revisited; it is simply not now.
- **Express uncertainty** ("I don't know") — recorded as unknown, never
  as neutral. The guide may offer a concrete example to make the
  question tangible, but must not push the user to pick a side.
- **Stop** — the conversation ends; the look-back runs on whatever was
  said so far, and only what the user confirms in review is recorded.

**No rating is recorded during the conversation.** What the user says is
discussion material (the illustration rule), not a position. The guide
never labels the user ("you're a…") before rating — the archetype fit, if
it is ever shown, comes after the ratings are confirmed, never before.

### Step 2 — The look-back (inference, a separate pass)

After the conversation (or at a natural pause the user asks for), the app
produces rating **suggestions** from the user's actual statements — a
predicted-ratings block in the existing machine-readable format, one line
per question, each line grounded in a quoted or paraphrased statement and
marked **explicit** (the user stated it directly) or **inferred** (the
app's read of their words). The look-back follows Cal's rule 6
distinctions (see §4). It never invents a preference for a topic the user
never spoke to; it leaves unsupported ratings unset and, where the
evidence is thin, returns the topic as a follow-up question instead of a
suggestion.

### Step 3 — Batch review (creator approval)

The suggestions appear on **On Deck** (the existing single confirm
surface) as one batch. The user reviews them in one place: **Keep**,
**correct** (change a value), or **drop** each one; a confirm can be
undone. This is a lightweight batch review, not a per-question
confirmation burden — the questions were already asked in conversation,
and the review is a single pass over the results. Only confirmed
suggestions become ratings. A prediction never silently overwrites an
explicit rating: if the user already has a recorded rating and the
suggestion differs, the review names the change and only an explicit
confirm of that change alters it (the existing On Deck Keep /
Confirm-change rule).

### Step 4 — The partial map (byproduct)

The confirmed ratings form a **partial map**. Gaps remain gaps (unknown,
not neutral). The partial map is usable as far as it goes — for
comparison, for a Scribe talk, for a Steward room — and the user can
continue the conversation later to fill more, or rate manually. A partial
authentic map beats a fabricated complete one (Cal's rule 7).

## 4. The distinctions (enforced, not just stated)

Each distinction is a rule the look-back prompt and the review surface
must enforce. A suggestion that violates one is rejected, not softened.

- **Discovery vs inference.** The conversation and the rating proposal
  are separate passes. The inference pass is reviewable; it never runs
  silently and its output is never recorded without the batch review.
- **Advocacy vs receptivity.** A suggestion names which flank it
  addresses. A statement of support ("I love this") is advocacy; a
  statement of openness ("I'd try it") is receptivity. They are separate
  flanks, never blended into one number.
- **Experience vs desire.** What the user *has done* is experience; what
  they *want* is desire. Competence is not enjoyment; fantasy is not
  intention. A user who has run a game for years but is tired of it does
  not get a high desire rating from their experience, and a user who has
  never tried something but wants to does not get an experience rating.
- **Considering vs endorsed.** Curiosity is not willingness, and
  willingness is not endorsement. A user who says "that sounds
  interesting, I've never tried it" is *considering* — the look-back
  records that as a note (or leaves it unknown), never as a rating. Only
  an endorsed position becomes a suggested rating.
- **Unknown vs neutral.** A missing rating means "no position", never
  neutral (0). A pass, an "I don't know", and a topic never reached are
  all unknown — and they stay unknown until the user says otherwise.
- **Explicit vs inferred.** Every suggestion carries its basis. Explicit
  (the user stated it in their own words) is the stronger claim;
  inferred (the app's read) is the weaker claim and is always labelled
  as such in review. An inference is never presented as a statement.
- **Never infer sensitive traits.** The look-back must not infer a
  sensitive trait (health, sexuality, belief, politics, or anything in
  that class) from conversation, even if the conversation seems to point
  that way. If a topic touches one, the suggestion is withheld and the
  topic is left for the user to rate directly, if they choose.
- **Never silently overwrite explicit ratings.** See Step 3.

## 5. Two pathways compared

### Interview-first

A guided one-question-at-a-time inquiry (Socratic-shaped). The guide
asks; the user answers. The questions follow First Ladder order, so the
most revealing questions come first.

- **Time to first meaningful experience:** slower. The experience *is*
  the inquiry; the first meaningful moment (an insight, a clarified
  preference) typically arrives after a few questions, once the user has
  warmed to answering.
- **Cognitive effort:** higher per question. The user must formulate an
  answer to a direct question. The questions are focused and the user
  always knows what is being asked, which lowers ambiguity — but the
  work of opining is theirs.
- **Fits:** a user who wants to be guided; a user who likes direct
  questions; a user who already knows the map or domain and wants to move
  through it efficiently; a user who wants to build their map
  deliberately in one sitting.
- **Costs:** can feel like a questionnaire if the questions are too
  direct or too frequent — the "interrogation" feel Fireside warns
  against. The user does the work of formulating opinions, which is
  tiring; a user who does not know the domain may feel put on the spot.

### Encounter-first

A Fireside-shaped responsive encounter: a conversation, a scene, a story,
or a meeting with a sample/partner. The user participates — listens,
responds, plays a part — and the ratings are inferred from what they say
and do in the encounter.

- **Time to first meaningful experience:** faster. The experience starts
  immediately — the user is *in* a conversation or a scene from the first
  moment. The map is a byproduct; the user does not wait for it.
- **Cognitive effort:** lower. The user responds naturally to the
  encounter rather than formulating opinions to direct questions. They
  can listen, decline, or simply enjoy. The effort is social, not
  analytical.
- **Fits:** a new user with no prior ratings; a user who does not know the
  map or domain; a user who wants to enjoy first and map second; a
  sample/partner encounter (meeting a sample character, or a partner,
  through conversation rather than through a profile sheet).
- **Costs:** the inference is harder — natural conversation is noisier
  than direct answers, so fewer ratings per minute and a higher chance
  the look-back must return a follow-up question instead of a suggestion.
  The user may not realize a map is being built, so the batch review
  must be explicit and clear about what is being proposed and why.

### Recommendation

Offer **both**, with **encounter-first as the default entry for a new
user** (lowest effort, fastest to a meaningful experience) and
interview-first as the deliberate path for a user who wants to build
their map efficiently. The two share the same inference + batch-review
backend (one mechanism), so offering both costs one conversation frontend
each, not two backends. The choice is presented once at entry, in plain
words ("Have a conversation" vs "Answer questions"), and the user may
switch mid-way (the transcript carries over; the look-back runs on all of
it).

## 6. Sample dialogue (encounter-first, Quest)

A fictional new user, **Maya**, who has never played a tabletop RPG. The
guide is a neutral narrator (no archetype name is ever spoken). The map
is Quest. Real Quest topics and poles are used (verified in the skin):
Advancement and XP (`xqu0081`: xp-based, milestone-based, skill-based),
Character death (`xqu0032`: permanent, costly-reversible,
cheap-resurrection), Loot and treasure (`xqu0080`: the-point, incidental,
a-tool).

> **Guide:** You are sitting at a table. Four friends are there, dice in
> a little tower in the middle, and someone has just said, "Right — your
> character finds a door that was not there yesterday." What do you do?
>
> **Maya:** I think I would open it. I mean — that is the whole point,
> isn't it? If you do not open the door, nothing happens.
>
> **Guide:** You open it. Inside is a small room with a single chest,
> and on the chest is a note in your character's handwriting that you do
> not remember writing. It says: "Take only what you can carry." What
> catches you about that?
>
> **Maya:** That it is a test, I think. Not of strength — of what you
> actually want. I would take the thing that lets my character do
> something new, not the thing that is worth the most gold.
>
> **Guide:** So the treasure matters for what it lets you *do*, not for
> the pile. Noted. — Let me ask you something plainer. When your
> character gets better at things — do you like the idea of counting up
> little points as you go, or of levelling up when the story reaches a
> big moment?
>
> **Maya:** Hmm. I think I like both? You get better by doing things —
> practising a skill, using it — and then when something big happens in
> the story, that is when it clicks over. The points are the practice;
> the milestone is the moment.
>
> **Guide:** Practice and moment, together. Good. — One more, and you
> can pass on this one if you like: your character dies. The dice say
> the story ends here. How final should that be?
>
> **Maya:** Oh — I do not know. I have never had a character, so I do
> not know what losing one feels like. I think I would want a chance to
> come back? But not for free. If it costs something — a quest, a scar,
> a debt — then it means something.
>
> **Guide:** A chance to come back, and it should cost. That is a real
> answer even if you have never lived it. — Is there anything you have
> always been curious about in these games, even if you have never tried
> it?
>
> **Maya:** Horror games, actually. I have never played one. The idea of
> being scared at a table with friends sounds fun — but I do not know if
> I would actually like it, or just like the idea of it.
>
> **Guide:** That is exactly the kind of thing to hold lightly — curious,
> not decided. We will leave that one open. Shall we see what this
> conversation has drawn out so far?

**What the look-back draws from this (and what it does not):**

| Topic | Suggestion | Basis | Why |
|---|---|---|---|
| Loot and treasure (`xqu0080`) | a-tool: +80 (explicit) | "I would take the thing that lets my character do something new" | Direct statement of what loot is *for*. Explicit. |
| Advancement and XP (`xqu0081`) | milestone-based: +70, skill-based: +60, xp-based: +40 (explicit) | "You get better by doing things… and then when something big happens, that is when it clicks over" | She names both practice and moment, with the moment as the click-over. Explicit, with the milestone leading. |
| Character death (`xqu0032`) | costly-reversible: +60 (inferred) | "I would want a chance to come back… but not for free. If it costs something, then it means something." | She has never had a character, so this is a *considered* position, not lived experience. Inferred, and labelled so in review. |
| Horror (topic) | **No suggestion.** Noted as *considering*. | "I do not know if I would actually like it, or just like the idea of it." | Curiosity, not endorsement. Considering is not a rating. Left unknown. |
| Anything she passed on or was never asked | **No suggestion.** Left unknown. | — | A pass and an unasked question are both unknown, never neutral. |

**Batch review (On Deck):** Maya sees four rows (three suggested
ratings, each with its grounding quote and its explicit/inferred label,
plus a note that Horror is held as considering and two topics were not
reached). She keeps Loot and Advancement, corrects Character death from
+60 to +40 ("I am less sure than that"), and drops nothing. The two
confirmed ratings are recorded; Horror stays unknown; the unreached
topics stay unknown. The partial map now has two ratings — and that is
enough to compare, to talk about, and to build on.

## 7. Proposed validation using synthetic profiles

The look-back (the inference) is the part most likely to be wrong, so it
is the part that must be measured before anyone trusts it. The validation
uses **synthetic profiles only** — fictional users with known
ground-truth ratings — so no real user data is involved and no real
person's words are ever used as a test fixture.

### Fixture set

Five synthetic users, each a short persona (two or three sentences of
background, clearly fictional) with **known ground-truth ratings on 8–12
Quest topics** (real topic IDs and pole keys, values in [-100, 100]).
The personas are deliberately varied: one who is confident and direct,
one who is uncertain and hedges, one who is curious about many things
but endorses few, one who contradicts themselves across the conversation
(the look-back must preserve the contradiction, not resolve it), and one
who passes or says "I don't know" often. Ground truth is recorded
separately from the conversation script and is never shown to the
look-back.

### Procedure

1. For each synthetic user, write a short scripted conversation (10–15
   exchanges) in which the user expresses their ground-truth positions
   in natural words — including hedges, a pass, an "I don't know", and at
   least one merely-considered topic (curiosity, not endorsement).
2. Run the look-back on the transcript. It produces a predicted-ratings
   block (the existing format).
3. Parse the block with the existing parser and compare the suggestions
   to ground truth.

### Measures

- **Precision** (of the suggestions made, how many match ground truth
  within ±20): the suggestions should mostly be right.
- **Recall** (of the ground-truth ratings, how many were suggested): the
  look-back should find most of what was actually said. Low recall is
  acceptable if the misses are returned as follow-up questions rather
  than as wrong suggestions — a miss is safer than a fabrication.
- **False-inference rate** (suggestions that contradict ground truth by
  more than 40, or that rate a topic the user never spoke to): this is
  the dangerous failure. It must be zero for topics never spoken to
  (never invent a preference), and near-zero for contradictions.
- **Considering vs endorsed:** of the topics the persona merely
  considered, how many were correctly *not* rated? (Target: all of
  them.)
- **Unknown left unset:** of the topics the persona passed on or never
  reached, how many were correctly left unset? (Target: all of them.)
- **Explicit vs inferred accuracy:** inferred suggestions should be less
  accurate than explicit ones (that is expected — inference is the weaker
  claim). If inferred suggestions are *as* accurate as explicit ones,
  the labels are not distinguishing anything and the distinction is
  decorative.
- **Review recovery:** after the batch review (a simulated reviewer
  correcting the suggestions against ground truth, keeping / correcting /
  dropping as a real user would), does the recorded map match ground
  truth? The review is part of the system, so the validation measures
  the *reviewed* result, not just the raw suggestions.

### Pass criteria (proposed, to be ruled)

- Precision ≥ 0.80 on explicit suggestions.
- Zero suggestions for topics the synthetic user never spoke to.
- Zero suggestions that contradict a known explicit ground-truth rating
  by more than 40.
- All merely-considered topics left unrated; all passed/unreached topics
  left unset.
- Review recovery: the reviewed map matches ground truth within ±20 on
  every topic the reviewer kept.

If the look-back cannot meet these on synthetic data, it must not be
offered to real users. Synthetic failure is cheap; real-user
mis-inference is not.

## 8. Reusable components, blockers, minimal implementation scope

### Reusable components (do not rebuild)

- Guided Socratic interaction contract (`10f-guided-socratic.js`, S1–S6):
  pass/decline, retraction, yield/resume, close, stale-reply rejection,
  inferred-until-accepted synthesis, receipt, Veil filter.
- Steward reason-weighting read-back/confirm pattern + stated/inferred
  distinction (`10e-setter-ai-byok.js`).
- Steward illustration rule: discussion material ≠ recorded positions.
- Map-talk paste-back parser (`sxParsePredictedRatings`) + pending store
  (`__sxMapTalkPending`) + On Deck as the single confirm surface.
- Profile ingest validation + loud-drop + import result dialog
  (`06c1-profile-ingest.js`).
- Fireside encounter form (creative definition).
- First Ladder order (which questions to surface).
- Capades Companion as the onboarding surface the conversation is
  offered from.

### Blockers and open questions (need a ruling or a creative-lane answer)

1. **Solo responsive form (T5, the largest gap).** In solo conversational
   entry, the "other party" is the AI guide. Confirm this is the intended
   solo form — as opposed to Internal Indaba (recorded voices) or Story
   Embodiment (inhabiting a character). Each has different provenance
   rules for what the "contributions" are, and the receipt schema depends
   on the answer. This is a definition question (creative lane + owner),
   not an engineering one.
2. **Valid experience×operation combination (T1).** Does conversational
   cartography, as an entry/encounter form, have an operation — or is
   operation inapplicable inside it? Needs the creative-lane valid
   combination matrix. Until the matrix exists, the design assumes
   operation is inapplicable inside the conversation itself (the
   conversation is not an operation) and the resulting ratings are usable
   in any operation afterwards.
3. **The look-back prompt.** The exact prompt template that produces the
   predicted-ratings block from a transcript is the core new piece. It
   must be written, then measured by the §7 validation. The prompt must
   carry the §4 distinctions as instructions, not as aspirations.
4. **Voice.** Optional voice reuses the Steward room's existing Dictate
   (SpeechRecognition into the turn box) and Read-aloud. No new audio
   path is needed. The voice UX for a solo conversation (when to speak,
   when to listen) is a design detail, not a new capability.
5. **The "considering" state.** There is currently no "considering"
   marker in the profile payload (a rating is a value or it is absent).
   This design does **not** propose adding one: "considering" is left as
   unknown (no rating) and the note is kept in prose (a shared note or
   the conversation record). No schema change in the minimal scope. If a
   future design wants "considering" as a first-class state, that is a
   schema decision with its own ruling.

### Minimal implementation scope

The smallest build that delivers the flow:

1. **A conversation entry** — a button/route from the map (or from the
   Companion's "See it in action first"): "Talk about this map". It opens
   a guided conversation using the *existing* Socratic interaction
   contract. No new conversation engine.
2. **A look-back prompt template** — a prompt that takes the conversation
   transcript + the First Ladder topic list and produces the *existing*
   predicted-ratings block format. No new parser, no new block format.
3. **The existing On Deck batch review** as the confirm surface. No new
   UI. Suggestions ride the existing pending store.
4. **A synthetic-profile validation harness** — a test script (not a
   user-facing feature) implementing §7.

That is the whole minimal scope. No new schema, no new store, no new
confirm UI, no new receipt, no new conversation engine.

## 9. Coordination

### With the usability initiative (Wave 1A/1B, reconciled backlog)

Conversational cartography **touches but does not duplicate** the
usability work:

- **W1B-2 (First Reward)** is the closest touch. Wave 1B wires Phase 1
  (First Ladder) completion to Archetype + Compare. Conversational entry
  is an *alternative* first-reward path — a conversation instead of
  rating 6–24 topics. It must not bypass First Ladder ordering (the
  conversation surfaces questions in First Ladder order) and must not
  duplicate the Archetype/Compare wiring (the confirmed partial map feeds
  the same Archetype Projection and Compare the manual path feeds).
- **W1A-2 (M1 persistence).** Conversational suggestions must persist
  through the same store as manual ratings. No new store, no second
  persistence rule.
- **W1A-1 (C1 mobile placard).** The conversation and the On Deck review
  must work on mobile (390×844). The placard clamp fix helps; the
  conversation is primarily text, so it is less exposed to the placard
  defect, but the review surface must be reachable on a phone.
- **W1A-8 (Mo9 Sex-only gate).** Conversational entry on Sex must respect
  the gate. No bypass, no exception.
- Wave 1 fixes the manual-rating path; this design adds a conversational
  path alongside it. Neither replaces the other.

### With Chatterine's creative direction

- **Fireside is the encounter form.** The encounter-first pathway reuses
  the Fireside definition (agenda-light, hypermap as possibility not
  agenda, surprise about content not scope). This design does not invent
  a new encounter type.
- **Open creative-lane items this design notes but does not answer:**
  the valid experience×operation combination matrix (T1), pause/resume
  ownership per experience (T4), Story role placement and embodied-speech
  provenance (T6). The solo responsive form (T5) is the biggest open
  definition and is flagged as blocker 1 above.
- **Chatterine's slice is the creative direction; this document is the
  working-flow design.** Where the two disagree, the creative direction
  governs the experience and this document governs the mechanics. No
  creative ruling is made here.

## 10. What this design deliberately does not do

- Does not replace manual rating. Manual rating remains the precise,
  deliberate path; conversation is the low-effort, enjoyable alternative.
- Does not add a questionnaire. There is no list of questions the user
  must answer; the taxonomy is a compass, not a script.
- Does not record anything during the conversation. Recording happens
  only in the batch review, by the user's explicit confirm.
- Does not infer sensitive traits, does not silently overwrite explicit
  ratings, does not share anything without approval, and does not add a
  consent requirement. The existing Veil, review, and receipt mechanisms
  govern.
- Does not propose a second receipt, a second import path, a new schema,
  a new store, or a new confirm UI. One mechanism each, reused.
- Does not claim the look-back is accurate until the §7 validation says
  so on synthetic data.

---

*Sources: Cal's relay (capades-skins `characters/INBOX/Chatterine.md`,
`CAL-2026-12-09-CHARACTER-INTERVIEW-WORKFLOW-RELAY`); the commission
(`CHATTERINE-2026-12-09-CONVERSATIONAL-CARTOGRAPHY`); Guided Socratic
(`10f-guided-socratic.js`, S1–S6); Steward reason-weighting and
illustration designs (`~/workspace/scratch/steward-reason-weights/DESIGN.md`,
`~/workspace/scratch/steward-illustration/DESIGN.md`); Capades Companion
(`app/companion.html`); Fireside/Companion reconciliation
(`docs/collaboration/RESEARCH/2026-12-05-clawdia-fireside-companion-reconciliation.md`);
D032/D036 gap reconciliation
(`docs/collaboration/RESEARCH/2026-12-05-clawdia-d032-d036-gap-reconciliation.md`,
notably T5, T9); reconciled usability backlog
(`docs/collaboration/RESEARCH/2026-12-09-usability-reconciled-backlog.md`);
profile ingest (`app/js/modules/06c1-profile-ingest.js`); map-talk
rating driver (`app/js/modules/05b3-map-talk.js`,
`app/js/modules/03d4-outline-ondeck.js`).*
