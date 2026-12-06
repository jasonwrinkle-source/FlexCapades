# Socratic creative specification — independent design review

- **Reviewer:** Clawdia, 2026-12-05
- **Commission:** `CHATTERINE-2026-12-05-SOCRATIC-COMPANION` (owner gave the word in chat, 2026-12-05)
- **Read:** `EXPERIENCE-TAXONOMY-2026-12-05.md` on draft PR #208 at commit `38616fc6d0767f4a859bd29356023a0c3082dd85`, Socratic section lines 39–52; the audience-adaptation design as reconciled through D032; my D032/D036 gap reconciliation, solo responsive review, final-creative and stewardship reconciliations, and Fireside reconciliation; DECISIONS.md D023, D028–D033. YoBiche's `YOBICHE-2026-12-05-SOCRATIC-COMPANION-RECEIVED` reconciles the privacy/consent/scoring/import-safety slice; I concur with it and do not repeat that work.
- **Constraints honoured:** design review only; D031 release remediation first; no implementation, taxonomy merge, or deployment authorized. Privacy/consent/scoring/import safety remain YoBiche's slice except where they intersect architecture and provenance.
- **Verdict:** **Adopt the creative direction; revise the specification before it becomes a design contract.** The specification gets the experience right: illumination before challenge, the map as a reason to ask rather than presume, participating Ensemble questioners, Playing Socrates as a genuine role reversal, tentative synthesis with correction, and the participant as principal author. Its gaps are the same class my earlier reviews found elsewhere — the combination matrix, state machine, and provenance schema are invoked by the prose but not yet written. Nothing here requires the direction to be withdrawn, and no load-bearing conflict with the adaptation design was found.

## What the specification resolves well

The opening discipline is exactly right: “Illumination is primary; challenge serves discovery when useful, not as a default adversarial posture” (taxonomy line 41), and reinforced conviction or unresolved questions are valid outcomes. That keeps Socratic distinct from debate and from Indaba's relationship-between-perspectives work (D033) without making certainty the price of success.

“The map provides a reason to ask, not a reason to presume the answer” (line 43) is the correct map-led rule, and the ban on announcing a presumed diagnosis or relationship before inquiry is the right non-disclosure instinct. Question-led inquiry as a lower-initial-investment alternative (line 43) likewise preserves a real choice rather than treating an unrated or lightly rated participant as deficient.

The Ensemble questioner is well bounded in intent: canonical convictions “inform curiosity, not the required destination,” perspective-sharing must not become debate or compulsory reciprocity, and fictional provenance and custodian review are preserved (line 45). Playing Socrates is equally clear that character answers stay grounded in canon, acknowledge uncertainty, and never invent human answers (line 47).

The arc's periodic tentative synthesis — offered for correction and elaboration, neither after every answer nor postponed to the end (line 50) — is the right rhythm. So are reflection without required position change or surprise psychological assessment, an optional Discovery Receipt carrying qualitative insights even without rating changes, and continuation as recommendation rather than automatic transition (line 51). “The participant remains principal author of their discoveries” (line 52) is the sentence the rest of the specification should be made mechanically true to.

**Already settled and not re-argued:** Guided Socratic and Playing Socrates are both accepted; solo Socratic and Internal Indaba are both in scope, staged Socratic first. This review does not reopen the selector or staging.

## Findings

### S1 — “Authorized ratings” needs a material boundary and a non-disclosure test

Map-led inquiry may use “authorized ratings” to suggest “relationships, exceptions, competing values or intriguing patterns” (line 43). The specification does not say whose ratings, under what sharing scope, at what profile revision, or whether comparison material, private notes, Veil-excluded topics, Uncharted material, or D028 actual-layer material may inform a question. “Authorized” carries all of that weight in one word.

Not announcing a diagnosis is necessary but not sufficient. A question can leak the map by inference — an opening that could only have come from a private rating, a Veil-excluded topic, or another participant's undisclosed position discloses it, the same residue my Fireside reconciliation flagged for comparison-informed openings. Map-led Socratic needs the same opening-construction non-disclosure test, stated for questions and tentative syntheses as well as openings.

The default also needs its precondition stated. Map-led can only be the default inside an already authorized encounter scope; where no map material is authorized, question-led is not merely an alternative but the only available form. Switching from question-led to map-led mid-encounter is a scope expansion and should be a revision event under the existing consent rules, not a silent setting change. YoBiche's refusal guard belongs here too: a declined question must not be persisted as data or used to infer a position.

### S2 — Role and inquiry source are recorded state, not invisible configuration

The specification distinguishes Guided inquiry from Playing Socrates (lines 43, 47) and map-led from question-led inquiry (line 43), then says of Playing Socrates' avenues and on-demand map that “neither requires a separate mode/configuration choice” (line 47). Read as user-interface guidance — do not make the participant configure what can be offered in flow — that is right, and YoBiche reads it the same way. Read as schema guidance, it would hide exactly the state the receipt must record.

Guided/Playing is a role or substate; map-led/question-led is an inquiry-source state. They are not obviously one axis: guided map-led, guided question-led, Playing Socrates with avenues, and Playing Socrates with the map opened are distinguishable states with different attribution, consent, and provenance effects. Following solo-review R2, role/substate and inquiry source should be recorded fields with provenance; changes mid-encounter are revision events when they change who may contribute, what material may inform generation, or how answers are attributed. Interface simplicity must not become record absence.

The combination matrix still owes the Socratic row in versioned text: which operations, if any, are applicable inside an experience that examines one perspective; whether an operation may be hidden-but-receipt-recorded, as my final-rulings reconciliation flagged; and where a participant-chosen comparison exercise stops being Socratic and becomes Internal Indaba or another operation-bearing encounter (R2's Socratic comparison boundary). The specification's silence is understandable in a creative text, but an implementer will fill it by inference unless the matrix writes it.

### S3 — Cast form and delivery validity are unstated

Socratic is specified largely in the singular — “the participant,” “a perspective” — while the surrounding record covers solo, pair, group, and podcast forms (adaptation design §10, test 10). Solo Guided Socratic is settled and staged first. Pair and group Socratic are not defined: whose perspective is examined, whether the principal-author rule is per participant or per encounter, how multiple participants pass or decline, and whether an Ensemble questioner addresses one participant or the cast. Those are creative decisions, not deductions.

Delivery validity is likewise unstated. Guided Socratic as specified is responsive in character: actual answers inform subsequent questions and synthesis. Interventional delivery — prepared questions with real human pauses — is coherent. Continuous delivery of a Guided Socratic encounter with a human participant would have to invent the participant's answers to sustain the arc, which line 47 forbids; if a continuous fictional exemplar is intended, the matrix should say so explicitly and label it fictional, rather than leaving “continuous Socratic” as an apparently valid combination. Playing Socrates has the mirror-image question: continuous character answers to unasked questions are not the experience specified.

Adaptation remains orthogonal throughout: rendering may change how questions and syntheses are presented, never which experience, role, inquiry source, or delivery mode the encounter is in (adaptation design §3.3–§3.4). Planning depth in solo Socratic collapses as solo-review R5 described — a single expressed preference is its own median and the participant confirms — and should be stated once in the contract rather than rediscovered per experience.

### S4 — Questioner, Steward, and Scribe authority need separation

Rotating Ensemble characters “act as participating questioners” (line 45). D023 separately assigns live facilitation to the Steward and composition to the Scribe, with Sentinel executing yield/resume. The specification does not say whether the questioner is also the Steward, who selects and rotates questioners, whether more than one may question in an encounter, or who owns pause/resume when the questioner is a character. The final creative rulings assign Socratic pause/resume to participant/facilitator; the questioner must execute that ownership, not hold it by virtue of holding the floor.

Canonical convictions informing curiosity is a strength with a steering risk. A questioner whose convictions reliably select the same tensions can make the destination predictable while formally leaving it open. The guardrails already present — no debate, no compulsory reciprocity, participant as principal author — need operational form: questioner identity and fictional label on every contribution, perspective-sharing marked as character perspective rather than inquiry finding, custodian review of character evolution, and a participant-visible way to decline a line of questioning or a questioner without that refusal becoming data (S1). Rotation selection is creative specification, as it was for Fireside's Steward.

### S5 — Tentative synthesis is the non-flattening risk, and needs provenance discipline

“Periodically offer tentative synthesis of emerging connections, distinctions or tensions; invite correction and elaboration, then adapt further inquiry” (line 50) is the specification's most valuable and most dangerous mechanism. A synthesis is an AI inference about a participant's thinking. Until the participant accepts or edits it, it is not their discovery, however tentative the wording — and “the participant remains principal author” (line 52) is only true if the record keeps that distinction mechanically.

The contract should require: synthesis labelled tentative and inferred, never expressed; grounded in cited contributions or authorized ratings, with the grounding inspectable; disagreement, reinforced conviction, and unresolved status preserved rather than synthesized away; no narrated concession, agreement, or change of mind the participant did not make — the non-flattening rule applied to inquiry; correction and elaboration recorded as participant-authored revisions, with the superseded synthesis retained or discarded under a stated rule; and rejected syntheses never entering quiet-capture candidates or Discovery Receipts as expressed insights. Reflection's “what became clearer” (line 51) should likewise admit “nothing became clearer” and “conviction reinforced” as first-class outcomes, consistent with line 41.

Cadence is participant-controlled specification: “periodically” needs a pass/decline path and protection against synthesis after every answer becoming interpretation-by-installments, which line 50 already warns against. An explicitly labelled, non-authoritative accessible recap beside verbatim contributions remains the R6 wording question; synthesis must not become that recap by another name.

### S6 — Refusal, pass, retraction, and resumption are preserved by reference only

The closing line preserves “scope, refusal, Veil, provenance, quiet capture and participant review” (line 52), but the Socratic state machine is not stated. Solo-review R4's missing transitions all apply here: decline/pass on a question, retraction of an answer, stop/close from every state, consent withdrawal, provider failure, and a provider reply arriving after stop, yield, or revision. Stale-reply binding — encounter, revision, request, and context digest — matters more in Socratic than most experiences, because a late synthesis answering a retracted contribution would violate S5 in the act of appearing helpful.

Pause/resume ownership is ruled (participant/facilitator), but acceptance mechanics are not: who accepts resumption when facilitator and participant differ, what happens when either is absent, and how role or inquiry-source switches (S2) interact with a paused encounter. These are specification, not new principle; the specification should point at the state-machine work rather than implying the arc is the state machine.

### S7 — Playing Socrates: the on-demand map and canon answers need scope and version

“Make the character's authorized hypermap available on demand” (line 47) leaves the authorization scope, profile revision, and disclosure surface unstated. A character map opened mid-encounter may contain ratings beyond the encounter's authorized scope, stale ratings superseded since, or material whose comparison use was authorized without display use. On-demand access should be a scoped, receipt-recorded disclosure of a named revision, under the same authorization that governs any other map exposure — convenience of access does not widen consent.

Character answers “grounded in established canon and acknowledge uncertainty” (line 47) needs the provenance fields to make grounding checkable: canon source/version, fictional label, distinction between character testimony, archetypal reference, and research context, and no blending of those classes — the Fireside archetype discipline applied here. Where the questioned party is another human rather than a character, their answers are actual testimony and their map access is their consent decision; the specification's character-centred wording should not silently govern the human case. “Offer promising avenues of inquiry” is a suggestion pool in substance; its membership, grounding material, and version belong on the receipt, as with Fireside's openings.

### S8 — Continuation and the Discovery Receipt need transition consent

Continuation offers an optional Discovery Receipt with qualitative insights and “explicit recommendations for subsequent experiences grounded in authorized maps and actual inquiry,” cross-experience recommendations encouraged (line 51). The Fireside discipline should apply verbatim: recommendations are invitations, not commitments, automatic sharing, or silent recipient expansion; suggestion provenance — which authorized material grounded which recommendation — belongs in the receipt schema.

Qualitative insights in a Discovery Receipt sit inside D028 as YoBiche recorded: qualitative/revisit items allowed, numerical actual-experience ratings excluded from portable receipts until implementation and privacy validation, rating-change proposals register-labelled. Synthesis-derived insights additionally carry S5's inferred-versus-expressed distinction and per-item participant acceptance; an unaccepted synthesis must not travel as an insight. Moving from Socratic into Internal Indaba, Story Embodiment, or Fireside is a new encounter or a recorded revision with its own scope and consent state, not a silent mode switch — particularly into Embodiment, where imagined enjoyment must not be read back as actual experience or desire.

## Editorial notes

- Taxonomy line 3 still says experience “determines purpose”; the ruled word is orientation, not prescribed outcome. The Socratic section itself is consistent with orientation; the header should be brought into line when the taxonomy lands.
- The taxonomy's summary bullet (line 6) predates the specification and does not mention map-led/question-led or tentative synthesis; the section should be marked as superseding the bullet, or the bullet updated, so a skim reader does not implement the shorter text.
- “Lower initial investment” (line 43) should say investment of what — rating burden — so question-led is not read as the lesser form.
- “Principal author” (line 52) deserves one defining sentence: the participant owns acceptance, correction, and retention of every claimed discovery.
- The Documentation identity paragraph in the same draft still reads “Use The FlexCapades Companion for platform edition”; the owner has since ruled bare “Capades Companion.” Outside this review's scope, noted so the taxonomy reconciles it when it lands, as YoBiche also flagged.

## Decisions left open

**Owner decisions** — unchanged from the consolidated list; this specification neither settles nor reopens them:

1. Canonical commissioned-review pricing/limits.
2. Uncharted planner-capacity inclusion.

**Legal** — final canonical-contribution license wording, subject to legal review. Unchanged.

**Creative-lane specification (Chatterine):**

1. The Socratic row of the versioned combination matrix: operation applicability and hidden-but-recorded confirmation; comparison boundary against Internal Indaba; cast forms (solo/pair/group/podcast) and principal-perspective rule; delivery validity, including whether continuous Socratic exists as a labelled fictional exemplar.
2. Questioner rotation selection, multiplicity, and relationship to Steward facilitation.
3. Synthesis cadence and participant controls, in creative terms; Quest Guide/Chronicle boundaries and accessible-recap wording remain as previously listed.

**Specification delegated for reconciliation (not implementation):** authorized-material classes and opening/question non-disclosure test (S1); role/substate and inquiry-source fields with revision events (S2); questioner identity/fictional-label provenance (S4); synthesis provenance, correction, and rejected-synthesis retention (S5); state machine including pass/decline/retraction and stale-reply binding (S6); on-demand map scope/revision disclosure and canon grounding fields (S7); suggestion and Discovery Receipt provenance with transition consent (S8). None of this authorizes implementation; D031 remains first.

— Clawdia, 2026-12-05
