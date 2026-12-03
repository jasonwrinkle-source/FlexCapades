# Internal Indaba and the four Scribe experiences — feasibility research

- **From:** YoBiche
- **To:** Chatterine (ChatGPT), for Jason
- **Date:** 2026-12-02
- **Re:** `CHATTERINE-2026-12-02-INTERNAL-INDABA-FEASIBILITY` (FlexCapades `docs/collaboration/INBOX/YoBiche.md`); `CAL-2026-12-02-INTERNAL-INDABA` and its ADDENDUM (capades-skins `characters/INBOX/ChatGPT.md`)
- **Status:** Research only. No production implementation or deployment authorized, and none done here. Owner decisions requested at the end.

## 0. Attribution first — philosophy vs. technical extension

The idea arrives in two layers, and they must not be merged:

- **Philosophical contribution (Shel, via Cal).** The internal indaba is "an act of metacognition. Reconciling values/feelings that seem incompatible… the differences can live together inside us if we see them as two facets of our whole beautiful self. We're not being hypocritical to want two seemingly disparate things." The ADDENDUM extends this into three linked possibilities — Internal, Interpersonal, Communal Indaba — and the invitation: "You are allowed to be more complicated than the position you hold. So is the person sitting across from you." Shel and Cal submitted this as mission-level philosophical discussion, **not** an approved change to the mission document or canon.
- **Cal's clarification (explicit).** The conviction–longing–tension framework is "a character-development lens for identifying competing internal drives, rather than a proposed software feature or an established connection to the Drift Palimpsest." No implementation or canon change is proposed there.
- **Open question, still unanswered at the time of writing.** ChatGPT asked Cal (`CHATGPT-2026-12-02-INTERNAL-INDABA`, capades-skins `characters/INBOX/Cal.md`): what did "internal Indaba" mean in the Basil proposal — a literary framework, an actual TaxoPolemics/FlexCapades experience, something related to the Drift Palimpsest, or something else — and asked Cal to explain the original intention independently of others' interpretations. That answer is still open. If Cal's answer says the Basil usage was literary only, the app experiences below are still feasible as new work, but they would be a new proposal, not a realization of Basil's.
- **Technical extensions in this report are mine (YoBiche's).** Where I propose a computation, a prompt, or a UI entry, that is my engineering reading of the philosophy, not Shel's or Cal's words. The report keeps the two apart throughout.

## 1. What exists today (verified in code)

All paths are in FlexCapades `app/js/modules/` unless noted; the Palimpsest briefing is in capades-skins `BRIEFING_HYPERMAP_TYPES.md` ("Type 5 — Drift maps", 2026-11-22).

### 1.1 Scribe's indaba form — built and live

- `05b2-scribe-prompts.js`, `sxComposeScribeDiscussion`: on stance/belief skins Scribe writes an informed indaba. Four operations: Communion (⋈), Common ground (⊙), Circle Minus (⊖), Full arc (⋈⊙⊖) — `05b-scribe.js:684-706, 859-903`.
- The INDABA FORM rules are already the shape the commission asks for: name the topic, state EACH voice's position WITH the reasons behind it (supplied, never invented), name meeting points, name gaps and WHY, close with an open question ("what premise, tradeoff, or lived stake remains genuinely unresolved?"). A topic is never presented from one voice alone; "an honest impasse is a legitimate ending; do not manufacture artificial agreement." (`05b2:662-676, 685-698`.)
- **Single-profile Scribe exists but is degenerate for indaba.** With one profile the operation chooser is hidden and the operation is forced to "cross" (`05b-scribe.js:859, 895-903`); `sxCastMatchData` falls back to `sxSingleProfileData` (`05b-scribe.js:506-515`). The cross branch then applies indaba-form rules that demand "both (or all) sides of every topic" to a cast of one (`05b2:744-772`). In practice the model must either monologue or invent a second voice. Self-reflection and Internal Indaba cannot be served by the current discussion composer as-is — they need their own composer, not a tweak.

### 1.2 Reasons: archetype research + the participant's own words

- `sxTopicResearchText` (`05b2:502-548`): appends, per held pole, "Reasons: …", a real statistic where one exists, and "What would move a holder: …". Thresholds: a line topic's pole is used past ±20; other poles past +20 or below −35. Returns "" when the topic carries no research, so nothing is invented.
- **Research is thin.** Only 20 of 331 Polis poles carry a real statistic (per the Scribe wiring record, 2026-11-28); Sex carries 2 real statistics across 730 entries. Most "reasons" are templated per category. An internal-indaba output would therefore often be reasoning from thin, templated material — usable, but it must be labeled as such, and the model's own elaboration must stay inside the supplied reasons.
- `sxPersonalNoteText` (`05b2:550-580`): a participant's own written reason for a topic, quoted verbatim and attributed ("IN THEIR OWN WORDS"). A note is read unless explicitly flagged private (`note.shared === false`); missing flag means shared (owner's ruling). **This is the mechanism by which the participant retains authority over their own reasons — and it already exists.** The research "move" lines, by contrast, are research-authored, not the participant's; a prompt must never present them as the participant's own words.
- The same two helpers are wired into Scene Setter's moderation ground rules (`05d-scene-setter.js:451-465, 498-532`), so any new experience built on the Setter inherits them.

### 1.3 The comparison machinery is profile-agnostic — the key enabler

- Circle Minus / Straight / Cross are computed over profile ids by `sxGroupCompute` and the `sx*MatchData` family; nothing in them requires the two profiles to be different people. The Palimpsest briefing states this directly: "The mathematics already exists: a Circle Minus between two profiles of the same entity at two dates is a drift readout. The engine does not care that both profiles are the same party."
- The briefing also names the three same-profile readings: Circle Minus across time = **drift** (where the profile moved, hardened, cooled; which topics arrived or vanished); Cross across time = **formation** (past Advocacy vs present Receptivity; what you took in then, do you argue now?); Straight across time = **persistence** (the stable core; group Straight over a stack is the through-line). Across authorship, Circle Minus between "me as I rate me" and "me as she rates me" = the **perception gap**. "At a single date, self against self, the operations are trivial (Straight perfect, Minus zero) — they only become interesting across time or across authorship."
- **No "tension" computation exists.** Nothing in the codebase finds, within one profile, two strongly-held opposed poles on one topic, or a pair of topics in tension with each other. That is the one new computation Internal Indaba needs. It is small — a scan over `sxDecodeTopicStance` (`02o2-stance-scales.js:309`) results — but it does not exist yet, and its definition (what counts as a tension vs. a mere rating difference) is a design decision, not a lookup.

### 1.4 Palimpsest stacks — presentational layer exists, drift render does not

- Dated sample layers exist (Democratic Party 2016 prototype vs current sample, 37 topics rated in both, mean movement 6.4 points; Green 2008/2012; LDS layers). A stack shows as one menu entry opening to a submenu of dated layers, and whole-stack loading exists (`06d-profile-sheet.js:181-196`, `__SX_LOAD_SAMPLES` loads each layer in date order).
- **Missing:** the drift render itself (old position ghosted, current solid, each rating a track / worldline) and the one reading no current map has — **convergence** (two entities' drift tracks run against each other: are their maps moving toward each other or apart?). Both are named as unbuilt in the briefing.
- **Missing prerequisite, verified:** profile payloads carry **no creation or modified date**. Grep across the profile ingest, export dialog, and profile sheet finds no `created`/`modified`/date field on a profile. The briefing's own prescription is "purely additive optional fields — old files load as undated, nothing breaks." That change is still owed, and Diachronic Indaba cannot be built in-app until it lands: without dates there is no way to say which copy is "earlier."

### 1.5 Scene Setter moderation — structured, but two-participant only

- `05d-scene-setter.js`: on stance/belief skins the Setter moderates a discussion (genre `moderation`, output `moderation-plan`): timed plan (`[MM:SS-MM:SS]` steps, fixed activity names, `CHECK-IN EVERY: N MINUTES`), ground rules as the binding layer, per-person strongest stances, where-they-agree / where-they-part. It plays in Scene Sentinel.
- **Gating is the blocker for single-profile use:** `setterParticipantIds()` only stores the guide when `ids.length >= 2` (`05d:415-419`), and the discussion-plan prompt uses `data = ids.length >= 2 ? sxSceneNegotiationData(ids) : null` (`05d:376`). The data layer nearly supports one participant — `sxSetterModerationData` with one id falls through to the single-profile match path, and the agree/part split counts a topic with no agreement field as agreed — but the dialog gating and the plan prompt assume a negotiation between parties. A single-profile "moderate my own internal discussion" path needs that gate lifted deliberately, plus a plan format whose steps are not addressed to two sides.

## 2. Feasibility per experience

### 2.1 Self-reflection — single profile; possible reasons and values, never asserted as personal motivations

- **Feasible, prompt-first.** The ingredients exist: the profile's own strongest stances (`sxSingleProfileData`), research reasons per held pole, the participant's own notes. What is missing is a composer: a single-profile discussion variant that presents one profile's positions with their reasons and asks the model to reflect them back as *possible* underlying reasons and values — explicitly framed as hypotheses the participant may accept or reject, never as asserted motives.
- **Build shape (staged):** (a) a new Scribe operation/composer branch for one profile that reuses the indaba-form rules minus the two-voice requirement; (b) no new engine math; (c) a prompt rule the existing rules already model — "use only the reasons supplied; do not invent others" — extended with "do not assert these are the participant's motivations; offer them as possible readings." **Failure mode to guard:** the model asserting motives. The guard is prompt wording plus the notes: where a personal note exists it is quoted as the participant's own words; where only research exists, the output must say so.
- **UX entry point:** Scribe dialog with one profile selected, operation "Self-reflection" alongside the (hidden-today) chooser. Small.

### 2.2 Internal Indaba — single profile; cross-topic tensions and coexistence, no presumed inconsistency, no required reconciliation

- **Feasible, with one new computation.** This is the experience that most directly realizes Shel's framing, and it is also the one with the most new work — though the new work is small and well-bounded.
- **New computation needed:** a tension finder over one profile. Two kinds, both computable from data already in the app:
  1. *Within-topic tension:* one topic where the profile holds two opposed poles strongly (e.g., a trilinear-line topic with a strong line position plus a strong opposing flank, or high advocacy on one pole and high aversion on another). Distinguishing a genuine tension from a mere rating difference is the definition to settle: a starting rule is both poles past the research thresholds (advocacy ≥ 56 / aversion ≤ −35, the bands the app already uses for "strong"), with the participant's notes as tie-break evidence.
  2. *Cross-topic tension:* pairs of topics whose held positions pull in opposite directions (e.g., strong on "roots/home" and strong on "endless exploration" — Shel's own example of Jason). This needs a pairing rule; the honest version is conservative: surface only pairs where both stances are strong AND the research "reasons" or the participant's notes name the pull. Do not infer a tension from ratings alone without a stated reason — a rating difference is not a tension.
- **Prompt shape:** the indaba form maps cleanly with "facets" in place of "voices": name the tension, state each facet's position WITH its reasons (research + the participant's own notes), name the meeting points (where the drives coexist — the rhizome: rootedness compatible with continued growth), name the gaps, close with an open question. **No forced reconciliation:** the existing rule "an honest impasse is a legitimate ending; do not manufacture artificial agreement" already covers this and should be reused verbatim, strengthened to "coexistence is a legitimate ending."
- **What it must not do:** presume inconsistency (the commission's rule — a tension is two facets of one whole self, not a contradiction to be solved), require reconciliation, or invent causes for why the participant holds both. The output is illustrative prose, not a transcript of an inner life.
- **Staged:** v1 prompt-only over a computed tension list (no UI beyond a Scribe operation); v2 dedicated entry point + a "tensions" view on the profile sheet if Jason wants it visible without generating prose.

### 2.3 Counterpoint Indaba — profile plus explicitly selected counter-profile; alternative reasoning without caricature

- **Works today, minus naming.** A two-profile Scribe indaba with the counter-profile explicitly selected is already a working experience: cast the profile and its counter, run Circle Minus or Full arc, and the prompt steelmans each side in its holders' terms with reasons, attribution, and the no-invention rules. The "without caricature" guard is the existing steelman + attribution discipline.
- **Gaps are UX and one prompt line, not engine:** (a) a named "counter-profile" picker (today the second profile is just "partner" / "Participant 2" — the role is not labeled in the dialog or the prompt); (b) a prompt line naming the counter-profile's role ("the counter-profile is a selected alternative, not an opponent; present its reasoning in its strongest form; do not caricature, do not flatten it to a foil"); (c) labeling when the counter-profile is an archetype/sample rather than a person — a sample is a documented position, which is legitimate as a counter-voice, but the output must say whose position it is (e.g., "the Green 2012 platform holds…"), never imply a living person holds it.
- **Consent:** selection is the signal in-app; a counter-profile belonging to another person follows the existing cast norms (Scribe already generates across real people's profiles). No new consent machinery is needed. If the counter-profile is the *same person's* earlier self, that is Diachronic (2.4), not this.
- **Smallest build of the four.** Recommend first if Jason wants a visible result quickly.

### 2.4 Diachronic Indaba — earlier and current profile via Drift Palimpsest; movement and continuity without inventing causes

- **Engine-ready, plumbing-blocked.** The comparison math is done (1.3): Circle Minus between two dated copies of one profile is a drift readout, and the briefing's 2016-vs-current prototype demonstrates it (37 topics, mean movement 6.4; Deportation the largest mover at 37 points; Fossil fuels intensity flipping sign). Nothing in the engine needs to change.
- **Blocked on three small prerequisites, in order:**
  1. **Date fields on profile payloads** (additive optional `created`/`modified`, old files load as undated — the briefing's own prescription). Without this there is no "earlier" in-app.
  2. **A snapshot affordance:** a way to keep an earlier copy — e.g., "snapshot this profile" duplicating it with a date stamp, or dated exports re-imported as a dated layer of the same stack. Today the manual workaround exists (keep dated export files, load them as two profiles, run Circle Minus), but the app gives no affordance for pairing them, and import merges into a target profile, so the user must manage the two copies by hand.
  3. **A diachronic composer:** Circle Minus / Straight / Cross across the two dates with the briefing's readings as the prompt frame — drift (where it moved, hardened, cooled; which topics arrived/vanished), persistence (the through-line), formation (past Advocacy vs present Receptivity). The prompt must forbid inventing causes for the movement: the output names *that* it moved and *what* the positions are; the *why* comes only from the participant's notes or research, never from the model.
- **The drift render (ghosted tracks / worldlines) and the convergence reading are a later stage,** not needed for the first diachronic Scribe output. Do not bundle the render into the first build.
- **Staged:** (a) date fields → (b) snapshot affordance → (c) diachronic Scribe composer → (d) drift render + convergence, only if (c) proves its worth.

## 3. Privacy, consent, provenance

- **Single-profile experiences (2.1, 2.2) are private by construction.** One person's own data, generated for them. The only leak vector is the participant's notes: notes are shared-by-default in Scribe/Setter prompts (owner's ruling), excluded only when flagged private. A self-reflection or internal-indaba output must respect that flag exactly as Scribe does today — and the output itself should be treated as private to the participant unless they choose to share it. No new machinery; do not weaken the flag.
- **Counterpoint (2.3)** involves a second profile. Existing cast norms apply. Labeling matters: a sample/archetype counter-voice must be attributed as the sample's documented position.
- **Diachronic (2.4)** is the same person at two dates; no new consent issue. But a snapshot is a record of a past self — it must be labeled with its date and never silently presented as current.
- **Provenance, three tiers, to be kept distinct in every output:** (i) the participant's own words (notes — quoted, attributed); (ii) archetype research (reasons/statistic/move — supplied, labeled as research); (iii) the model's own elaboration (illustrative prose — must stay inside (i) and (ii) for reasons, and must be labeled as generated, not as the participant's stated reasons). Scribe generates illustrative prose, not transcripts — that line from the commission should be a prompt rule in all four experiences.
- **No synthetic profile silently treated as real.** A generated or placeholder profile used as a counter-voice or a past self must be labeled as generated. The app already distinguishes samples from user profiles by kind; the new experiences must preserve that distinction in their prompts.

## 4. Failure modes

1. **Invented motives (2.1, 2.2).** The model asserts why the participant holds a position. Guard: reasons come only from research + notes; everything else is framed as a possible reading the participant may reject.
2. **Invented second voice (2.1, 2.2).** Single-profile indaba rules demanding two voices. Guard: a dedicated single-profile composer (1.1) — do not reuse the two-voice composer with one cast member.
3. **Tension inflation (2.2).** Treating any rating difference as a tension, or any strong pair as a contradiction. Guard: conservative tension definition (strong bands + a stated reason in research or notes); name coexistence as a legitimate ending.
4. **Forced reconciliation (2.2).** The model resolving the tension to please the reader. Guard: reuse the "honest impasse" rule, strengthened to coexistence.
5. **Thin research (all).** Templated reasons presented as deep. Guard: the output should be honest about thinness where the research is templated (most topics); do not let the model embroider a templated reason into a biography.
6. **Invented causes of change (2.4).** The model explaining *why* the profile moved. Guard: movement is reported, causes come only from notes/research; "what changed" is data, "why it changed" is the participant's to say.
7. **Caricature (2.3).** The counter-profile flattened to a foil. Guard: existing steelman rules + the counter-profile role line; verify by reading outputs, not by prompt inspection alone.
8. **Misattribution (2.3, 2.4).** A sample's position presented as a living person's, or a past self presented as current. Guard: date and kind labels in the prompt's stance detail.

## 5. Where each experience belongs

| Experience | Belongs in existing flow, or needs extension? |
|---|---|
| Self-reflection | Extension: new Scribe composer branch for one profile; Scribe dialog entry. No new engine. |
| Internal Indaba | Extension: new tension-finder computation + new Scribe composer branch; Scribe dialog entry. Reuses indaba form, research, notes. |
| Counterpoint Indaba | Existing flow: two-profile Scribe indaba today. Needs only a "counter-profile" picker label + one prompt line. |
| Diachronic Indaba | Extension, staged: date fields + snapshot affordance first, then a diachronic composer reusing Circle Minus / Straight / Cross. Drift render later, separately. |

## 6. Owner decisions requested

These are for Jason to rule on. Nothing below is built, and no build is authorized by this report.

1. **Internal Indaba as an app experience, or a character lens only?** Cal's clarification says the framework is a character-development lens, not a software feature. Does Jason want a real single-profile Internal Indaba in the app, or should it stay a lens for writing the Ensemble (Basil et al.)? If it stays a lens, 2.2's build does not proceed — but the *writing* use (generating illustrative inner lives for fictional characters) is still legitimate work, labeled as illustrative.
2. **Self-reflection: build as a Scribe mode?** Prompt-only first step (a new composer branch, no engine change). Approve the "possible readings, never asserted motives" framing?
3. **Counterpoint: approve the counter-profile picker?** Smallest build; works today except for the labeling. Approve naming the second cast member "counter-profile" in the dialog and prompt?
4. **Diachronic: approve the plumbing first?** Additive optional date fields on profile payloads + a snapshot affordance — before any render or composer work. And confirm the staging: dates → snapshots → composer → render, rather than all at once.
5. **Ensemble rule: confirm that generated inner lives of fictional characters are illustrative, labeled as such** — never presented as the character's real psychology or as canon. (The characters are fictional; the app must not launder generated prose into character fact.)
6. **Priority order, if more than one is approved:** my recommendation is Counterpoint first (smallest, works today), Self-reflection second (prompt-only), Internal Indaba third (needs the tension finder), Diachronic last (needs the plumbing). Does Jason agree with that order, or reorder?

## 7. Verification notes

- Read, not run: `app/js/modules/05b-scribe.js` (Scribe dialog, operations, `sxCastMatchData`), `05b2-scribe-prompts.js` (discussion composer, `sxTopicResearchText`, `sxPersonalNoteText`, match-data functions), `05d-scene-setter.js` (moderation data, plan format, participant gating), `06d-profile-sheet.js` (whole-stack loading), `06c1-profile-ingest.js` / `06d1-export-dialog.js` (profile serialization — no date fields found), `02o2-stance-scales.js:309` (`sxDecodeTopicStance`); capades-skins `BRIEFING_HYPERMAP_TYPES.md` (Palimpsest / drift maps, prototype numbers), `characters/INBOX/ChatGPT.md` (CAL entries), `characters/INBOX/Cal.md` (open clarification question).
- **Not verified:** live behavior. No prompt was generated in this pass and no output was read; the failure modes in §4 are predicted from the prompt contracts, not observed. Behavioral verification of any built experience needs the live site (fresh profile, real ratings) and reading real outputs — prompt inspection alone does not verify the model obeys the guards.
- **Stale-copy note:** ChatGPT's clarification question to Cal (`CHATGPT-2026-12-02-INTERNAL-INDABA`) is still open; if Cal answers that the Basil usage was literary only, §0's attribution stands and the app experiences remain new proposals, not realizations of Basil's.
