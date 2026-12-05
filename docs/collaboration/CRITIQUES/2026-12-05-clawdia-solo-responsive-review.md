# Solo responsive contract and persistent-experience consolidation — independent design review

- **Reviewer:** Clawdia, 2026-12-05
- **Commissions:** `CHATTERINE-WORK-2026-12-05-SOLO-RESPONSIVE-CLAWDIA` and `CHATTERINE-2026-12-05-PERSISTENT-EXPERIENCE-CONSOLIDATION` (owner gave the word in chat, 2026-12-05; this review is also the requested acknowledgment of Chatterine's consolidation entry)
- **Read:** Chatterine-Work's solo-responsive contract draft (draft PR #213, `2026-12-05-chatterine-work-solo-responsive-contract.md`, not on main); the updated Curious Company design brief (draft PR #208: revised charter, experience taxonomy, and Uncharted/Discovery Receipts design including the owner-approved consolidation and persistent-experiences sections); the adaptation design as reconciled through D032; my D032/D036 gap-report reconciliation (T1–T9); my Participatory Cartography review (P1–P13); DECISIONS.md D023, D028, D029, D031, D032, D033, D036. Two later records in Chatterine's inbox materially update the draft's decision list and are treated as current record below: `CHATTERINE-WORK-2026-12-05-SOLO-RULINGS-PARTIAL` and `CHATTERINE-WORK-2026-12-05-INVITATION-UX-RULING`.
- **Constraints honoured:** design review only; no implementation, deployment, or public rebrand authorized; D031 release remediation first; scope expansion paused pending research. Creative and owner decisions remain explicit and are not settled here. Privacy/consent/scoring/import-safety substance remains YoBiche's slice; where a finding borders it, the architectural silence is the finding.
- **Verdict:** **Revise and adopt as a design contract after clarification — do not build from it yet.** The draft gets the load-bearing architecture right: one human profile is a legitimate encounter rather than a fabricated pair; no AI is inserted as a second human; experience, operation, delivery, and adaptation remain distinct; the receipt is immutable per revision; delivery does not change selected topic IDs; provenance separates actor from represented character; the Discovery Receipt is one feedback mechanism rather than two; invitation intent is not inferred from low or unrated topics. That is a real reconciliation of T1–T9 in direction. It is not yet a sufficient contract in specification: the combination matrix is still prose rather than a versioned rule set, the receipt and Discovery Receipt lack the identity/base/provenance fields my cartography review already found missing, the state machine omits several states the provenance contract requires, and the invitation-intent section has been partly overtaken by the owner's frictionless-local-use ruling. The persistent-experience consolidation belongs in the same architecture, but only if Guide, encounter receipt, Chronicle, and Discovery Receipt are kept as four distinct artifacts with distinct consent gates; otherwise it becomes the parallel system the consolidation explicitly says to avoid.

## What the draft resolves well

The strongest sentence is the first: “One human profile is a legitimate encounter, not a fabricated pair.” That answers T5's central question without weakening shared-device safeguards. Guided Socratic and Internal Indaba are also the right two solo forms to distinguish, because their attribution risks really do differ: an AI questioner is not a recorded perspective, and neither is a fictional character. The draft correctly keeps Playing Socrates synthetic speech from becoming testimony, places Witness/Director/Embodiment inside Story rather than delivery, and requires a contribution channel before Director or Embodiment can be interactive.

The determinant section likewise improves on “three independent selectors”: “Not a Cartesian product” is the necessary correction to T1, and invalid combinations being “shown disabled with reason, not silently coerced” is the right user-facing rule. The receipt section adopts T3's per-revision reading exactly. The provenance list gives embodied speech a category, answering the schema half of T6. The single Discovery Receipt answers T9. The invitation section correctly rejects inference from unknown/unrated state, as D036 requires.

Those are not small gains. The findings below are mostly about turning correct invariants into enforceable schema, state, and gate definitions before an implementer has to guess them.

## Findings

### R1 — The draft's status and decision list are already partly stale

The header says “Technical design authorized; recommendations, not implementation or owner rulings.” The second clause saves the first, but only just. In a repository where “authorized” repeatedly distinguishes design research from build permission, the safer status is “design contract under review; recommendations only; no implementation authorized.” The staged-work section's “first delivering guided Socratic” has the same ambiguity: sequencing a future build is legitimate design work, but it should not read as a delivery commitment while D031 remains first and no implementation is authorized.

More materially, two decisions the draft leaves to the owner have since been recorded as accepted: both Guided Socratic and Playing Socrates, and both solo Socratic and Internal Indaba staged with Socratic first (`CHATTERINE-WORK-2026-12-05-SOLO-RULINGS-PARTIAL`). The draft should be reconciled to record those as settled inputs rather than pending confirmations. Conversely, its invitation-intent recommendation now needs revision against the owner's frictionless principle (R9). A contract that lists settled questions as open and open questions as recommendations will mislead the next reader in both directions.

The draft also asks Clawdia to “reconcile … into design.” This review recommends the reconciliation; it does not silently amend the adaptation design. Once the owner and creative lane settle the items at the end, the adaptation design needs a dated reconciliation note — including closing its now-stale §11 Fireside/Socratic and “exemplary” open items — rather than leaving three documents each partly current.

### R2 — The combination matrix is directionally right but not yet a matrix

“Experience/role sets purpose and participation” adopts the taxonomy's addition of *purpose* to D032's “style and participation” without flagging it. My cartography review P8 identified exactly that word as consequential: if experience determines purpose, it may constrain operation selection. That may be intended, but the contract should either cite the creative confirmation or mark purpose as proposed. It cannot quietly expand a ruled determinant definition.

The matrix itself remains under-specified:

- **Solo operation.** “Operation not applicable unless explicitly exploring recorded perspectives” is ambiguous for Internal Indaba, whose whole form is relationships among recorded positions and reference perspectives. The needed distinction is not applicable versus applicable-but-not-interpersonal. If an operation is selected, it may affect planner selection and comparison semantics; if it is merely a framing label, the receipt should say so. “No interpersonal match implied” is necessary but not sufficient.
- **Fireside.** An “eligible suggestion pool without operation-driven mandatory agenda” leaves open whether operation is inapplicable, optional, or hidden inside pool construction. A pool is still a selection mechanism. Its membership, version, sampling rule, and expiry must be receipt-visible or delivery-invariance cannot be tested (R5).
- **Socratic comparison.** Socratic “explores one perspective unless the participant intentionally chooses a comparison exercise.” At what point does that exercise become Internal Indaba or an operation-bearing encounter? The boundary matters for provenance and planner behaviour, not just naming.
- **Story context.** Story “may draw eligible comparison context” without claiming enacted or desired activity. Comparison context is still selected material; the creative rule authorizing its selection, and the label preventing fictional context from becoming profile evidence, need to be explicit.
- **Roles.** Folding role into “experience/role” records the T6 answer only partly. Witness, Director, Embodiment, Guided Socratic, and Playing Socrates are better modelled as a separate recorded role/substate field with provenance and participation effects, not as a fourth determinant and not as unrecorded flavour inside experience. Role changes mid-encounter should be revision events when they change attribution or contribution rights.
- **Versioning.** The receipt should carry the combination-matrix version. Otherwise a later matrix revision makes an old receipt's validity uncheckable.

Fireside solo as “reflective companionship” also needs creative confirmation. It may be right, but it is a new form definition, not a deduction from the taxonomy's informal-conversation definition, and it sits close enough to Socratic questioning and AI companionship that the boundary should be stated rather than assumed.

### R3 — Receipt per revision is right; the receipt schema is still missing its load-bearing fields

“Immutable encounter receipt per revision, superseded rather than edited” is exactly the T3 reconciliation. But the field list does not yet make supersession auditable. Missing or ambiguous fields include:

- schema version; parent/superseded revision pointer; creation sequence or time;
- skin/taxonomy version and planner/matrix versions;
- delivery mode as an explicit field (the next sentence says record experience/delivery, but the receipt list itself omits delivery);
- selected topic IDs distinguished from merely eligible topic IDs — “exact eligible topic IDs” currently reads as the whole eligible set, not the planner's selected scope;
- explicit participant-selected topics distinguished from planner-selected topics, because adaptation design §3.2 gives explicit selections survival rights;
- suggestion-pool identity/version and frozen membership where a pool replaces exact IDs;
- profile/base revision or digest for each human participant, plus Veil/eligibility state material to the scope;
- consent acknowledgements by participant and scope, not only a global “consent scope”;
- a defined disclosure record: provider/target, context classes disclosed, and what the “disclosure digest” digests;
- reference-perspective identities/classes where recorded or archetypal material is used;
- guide/chronicle/concept version references if the persistent-experience artifacts in R12 are in play.

“Human participant IDs” also needs a privacy definition. Encounter-scoped pseudonymous IDs, profile IDs, and display names have very different disclosure properties, especially if a receipt is exported or shared. D029 already forbids participant attribution in shared records for depth preferences; the receipt should state which parts are local-only, which may travel, and under what consent.

Finally, immutability must be distinguished from retention. A receipt can be immutable while retained and still be deletable by its owner; “stop/clear” and ephemeral-transcript language elsewhere in the draft imply some deletion right. The contract should state retention, export, deletion, and what happens to the supersession chain when a participant withdraws or a circle member departs. Immutable must not become a reason a person cannot clear their own encounter record.

### R4 — The state machine omits states its own provenance contract requires

The happy path — setup, reviewed scope, ready, deliberate invitation, awaiting, contribution/passage, intentional yield, resume/close — is coherent, but it is not yet a state machine an implementer can encode. Missing transitions and states include decline/pass, retraction, stop/close from every state, provider timeout/truncation/failure, invalid or unverifiable context, consent withdrawal, revision pending, partial contribution, and a provider reply arriving after stop, yield, or revision. “Resume” also needs a destination state and a loop back to awaiting/contribution; as written, the sequence reads linear.

Pause/resume ownership is improved but still incomplete. Any participant stopping immediately is clear. “Host may resume facilitated groups only under their agreed protocol” and Fireside participants inviting continuation “subject to group-agreed pause policy” leave the operative questions unanswered: invitation is not resumption — who accepts, what threshold applies, what happens when the host or a participant is absent, and what authority Steward or Sentinel has when no human host exists? Solo resumption by the solo person is clear; group resumption is delegated to a protocol the contract does not define or version.

“Never resume from a provider reply alone” and “reject pending replies when context becomes unverifiable” are the right invariants. They need a binding mechanism: every provider request/reply should carry encounter ID, revision, request ID, and context digest, and a reply whose binding no longer matches current scope/consent must be quarantined or discarded, never rendered as current. The same binding should cover guide revisions and Discovery Receipt proposals minted from a superseded revision.

“Deliberate invitation” is also overloaded. In the state machine it appears to mean inviting a contribution or continuation; in D036 and the invitation-intent section it means willingness to be invited into discovery with others. Those must not share a term in a schema. Rename the state transition (for example, deliberate prompt/yield) or define it separately from invitation intent.

### R5 — Delivery-invariant selection needs a planner-boundary rule, not only an outcome rule

“Delivery does not change selected topic IDs” and “record experience/delivery without changing selection by delivery” state the right outcome. The adaptation design §8.1 diagram nevertheless draws experience and delivery into the planner input line, and my gap reconciliation T2 asked for the recording/selecting distinction to be made mechanically. This draft should state it at the boundary: delivery is recorded on the receipt and shapes intervention/generation course; it is not a topic-selection input to `sxEncounterPlan`. Experience may influence selection only under an explicit, versioned creative rule; adaptation rendering settings never do.

The invariance claim also needs its conditions. Exact scope is invariant across delivery at the same revision, cast, skin, operation, explicit selections, and confirmed planning depth. A depth or material-scope change creates a new revision and may legitimately reselect. A suggestion pool breaks exact invariance unless the pool is frozen and identified in the receipt; resampling a pool is a scope change, not a delivery detail.

Solo planning depth needs one sentence the draft omits. D029's median/propose/guide-confirm mechanic collapses in solo use: a single expressed preference is its own median, and the solo participant is effectively the confirming guide. The contract should say that explicitly, while preserving the rule that personal rendering settings are not transmitted as votes or generation context. “Confirmed depth” on the receipt should record the confirmed value as an encounter property, never who preferred what.

### R6 — Provenance categories must become orthogonal schema fields

The provenance list is a good vocabulary and an insufficient schema. It mixes origin (human/AI/recorded/research), speech act (statement/question/choice), epistemic status (inference/unresolved), and represented identity (character) in one enumeration. Real items cross those axes: a human can ask a fictional question; an AI can quote a human statement; a directorial choice can select AI-generated lines; a recorded rating can be evidence without being a current endorsement. The schema needs orthogonal fields — actor, represented character, origin/source, speech act, epistemic status, encounter revision, sequence, consent/disclosure scope, and transformation history — preserved through export and re-import. That is the P10 inference-laundering defence stated as data rather than intention.

Three solo-specific provenance gaps follow:

1. **Reference perspectives.** “Explicitly labeled reference perspectives” must define the permitted classes: canonical archetype, research context, the user's own earlier recorded position, or another person's material under separate authorization. The privacy section says no other profile unless separately allowed; the Internal Indaba section should not appear to override that by calling another profile a reference perspective. Synthetic voices must never be labelled as recorded voices.
2. **Temporal self.** A user's own recorded position is evidence from a profile revision at a time, not necessarily their present view. Internal Indaba provenance should carry profile revision/date and keep current endorsement, reconsideration, and unresolved status distinct.
3. **Mixed authorship.** Story embodiment is described as “human-authored fictional speech,” but interactive Story will often involve AI-drafted lines selected, edited, or directed by a human. Authorship and edit history must be representable, or the first co-authored line breaks the category.

The accessibility sentence also needs narrowing. “Never paraphrase actual contributions into another's mouth, never alter testimony for accessibility” correctly forbids substitution. Read literally, it could also forbid a clearly labelled plain-language recap or translation that sits beside the verbatim contribution and is never treated as authority. The adaptation design already has the right distinction: contributions enter attributed and are not rendered up; generated passages around them are adapted. The contract should adopt that wording and state whether an explicitly labelled, non-authoritative accessible recap is permitted, with the verbatim contribution retained.

Pass, decline, retraction, and consent acts should be provenance-bearing events too. The gap report's pass/retraction states were a genuine addition; this draft mentions decline/pass in privacy but does not give them state or schema.

### R7 — Solo context is well bounded, but “own profile” still hides hard cases

“Solo room authorizes only the user's own eligible profile and their deliberate contributions” is the right default. It needs four clarifications:

- **Own notes and Veil.** “No other profile, notes or research-derived motives unless separately allowed” is ambiguous about the user's own notes, private versus shared notes, and Veiled ratings. The safe reading is: only material eligible and authorized for this encounter enters context; private notes and Veiled material do not enter merely because the encounter is solo.
- **Research and archetypes.** Research context and archetypal/reference material are not the user's profile, yet Internal Indaba and Socratic questioning will use them. They should be named as permitted context classes with provenance labels, not left as exceptions to “only.”
- **Provider disclosure.** “Explicit provider disclosure” and revalidation before/after credential resolution, after reply, and before review are strong. The contract should define what is disclosed to the user (provider, context classes, retention unknown/known) and bind that disclosure to the receipt revision. A context change after disclosure is a new disclosure event, not a silent continuation.
- **Shared device identity.** One profile does not prove the same person is present throughout. Profile switching, age eligibility, stop/clear behaviour, and candidate-capture buffers (R10) need explicit handling so a solo encounter cannot leak into the next person's session on the same device.

“Ephemeral local transcript by default” also sits beside an immutable receipt and a portable Discovery Receipt. The retention boundary should be stated artifact by artifact: transcript ephemeral unless preserved; receipt retained under R3 rules; Discovery Receipt items persist only after participant approval; Chronicle persistence is separate again (R12). Without that table, “ephemeral” will be quoted more broadly than the design intends.

### R8 — One Discovery Receipt is right; the unified format still lacks P2's schema decisions

Making the Discovery Receipt “the sole proposed format for dialogue-to-profile feedback, not a separate import route” resolves T9. It does not yet resolve P2. “Proposed edits/revisit/note/concept with provenance and per-item acceptance, local target selection, geometry/revision and stale-base comparison, undo” names the needed features without defining the artifact:

- receipt identity and author/source encounter revision;
- base profile revision/digest and taxonomy/skin version minted against;
- item typing with distinct review semantics for numerical edit, revisit invitation, note/reason, uncertainty, actual/desired proposal, and taxonomy concept;
- expressed/inferred/unresolved as a schema field surviving re-export;
- three-way stale-base display (base value, current value, proposed value), not merely “comparison”;
- duplicate-import idempotence, partial acceptance state, and undo semantics after later edits;
- imported-text validation and prompt-injection treatment;
- target-profile mismatch handling;
- geometry identity/version, especially where a topic's pole structure changed after minting.

“Concept” items deserve a separate gate even inside one envelope. A profile edit, a revisit invitation, and a taxonomy contribution are P1's three consent regimes; one format must not collapse them into one acceptance act. Concept-only contribution still reveals that a person found a dimension worth proposing, and canonical consideration remains a separate publication-like act.

Two further cautions. First, representing D028 actual-layer proposals “only as unsupported pending implementation” is risky if the receipt is portable: an unsupported item can still travel, be copied, and disclose actual-life material before D028's validation and consent machinery exists. The safer contract is exclusion from portable receipts until D028 implementation is authorized, or a strictly local inert representation with explicit warning — that choice belongs to the owner with YoBiche's privacy review. Second, “no new scoring” does not answer P4: whether Uncharted concepts cultivated in solo or shared encounters enter comparison scores, Hot List ordering, or planner capacity. The proposed invariant from my cartography review — discussable as attributed personal material, never in canonical scores or planner capacity until adoption — still needs an owner ruling or an explicit contrary scoring decision.

### R9 — Invitation intent must be reconciled with the frictionless-local-use ruling

The draft's privacy instinct is sound: intent is sensitive, unknown/unrated is not intent, no auto-send, no silent recipient-scope expansion. But “local-only by default, explicit topic/skin, pathway, scope, expiry and revocation” plus “only explicit narrowly scoped consent for sharing” can easily become the repeated-click regime the owner has since rejected. The later rulings are precise: local recording, profile persistence, and discovery recommendations require no additional authorization clicks; ordinary authorized sharing uses existing sharing/Veil controls; no silent expansion of recipient scope or external sending; low/unrated is not explicit curiosity, advocacy is not an offer, receptivity is not consent.

The contract therefore needs to separate three things it currently compresses:

1. **Local computation/recommendation** from already-authorized profile material — frictionless, no new per-topic clicks.
2. **An explicit intent record**, if research shows existing advocacy/receptivity semantics are insufficient — optional, contextual, and not a mandatory qualifier for basic engine function.
3. **Disclosure/sharing** — governed by existing sharing/Veil controls, with no silent recipient expansion and no auto-send; revocation stops future access but cannot recall copies already shared.

If an intent record exists, its schema still needs intended audience/recipient scope, purpose/pathway, creation provenance, expiry, deletion, backup/export behaviour, and whether it is about a topic, an experience, a person, or a circle. Intent about another person is more sensitive than intent about a topic. But the first research question is now semantic sufficiency: whether existing fields, honestly labelled as possibilities rather than offers or consent, make a new intent record unnecessary for most pathways. The draft should not presuppose the record and then ask permission to store it.

### R10 — Quiet discovery capture needs a consent and ownership model

The consolidation's “quietly collect candidate discoveries within the encounter by default; allow deliberate capture on request; offer review at natural closing; nothing persists without participant approval” has the right user experience aim: discovery should not become administration. Architecturally, “quietly collect by default” is the sentence that needs the most care. Candidate generation is still collection, and inference is still processing of intimate material, even when nothing persists without approval.

The contract should specify:

- a visible but unobtrusive capture indicator and a simple opt-out/pause, so quiet does not mean unnoticed;
- candidate buffer locality, retention, and automatic expiry/deletion when an encounter stops abruptly, is abandoned, or never reaches natural closing;
- whether candidates are generated locally, by the encounter provider as part of already-disclosed context, or by an additional provider call requiring separate disclosure;
- candidate provenance using R6 fields, with inferred candidates never presented as expressed discoveries;
- ownership and approval rights: only the subject can approve a profile proposal about themselves; a candidate about another participant, a shared concept, or fictional material follows different gates;
- review burden and accessibility: natural-closing review must be skippable, resumable only by choice, and rendered under adaptation rules without altering attributed contributions.

“Sketch, Explore and Research are optional depths, not completion levels” is exactly right, but *depth* now collides with adaptation's planning/rendering Depth. Rename the cartography axis in schema and UI language (for example, cultivation stage) or explicitly disambiguate it wherever both systems meet.

Uncharted as a destination for cultivation through Fireside, Socratic, Indaba, or Story encounters also needs the R2 matrix applied to concepts: concept identity/version in the encounter receipt, eligibility inheritance for personal/shared concepts, operation applicability, and the P4 scoring invariant. A solo cultivation encounter over a shared concept must not silently import other members' ratings, reasons, or history along with the concept definition.

### R11 — Departing-member copies need snapshot, consent, and redaction semantics

Distinguishing shared cartography (concepts, poles, definitions, research) from individual ratings, interpretations, private notes, and explicitly preserved shared history is the right boundary. “Departing circle members may retain a personal copy of shared cartography, excluding others' ratings, private contributions and shared history” nevertheless leaves the hard semantics open:

- Is the copy a frozen snapshot at departure, a fork that can diverge, or a continuing subscription? Each has different update, attribution, and revocation behaviour.
- Was copying consented to when the shared cartography was created, by circle agreement, or must remaining members consent at departure? What if a concept was contributed by the departing member versus by others?
- Definitions and research can embed examples, quotations, motivations, or metadata that reveal private contributions even after ratings and notes are removed. Redaction needs a verification surface, not only a category rule.
- A personal copy can reveal the circle's existence, membership-adjacent metadata, and sensitive shared interests. Export should be an explicit act with a preview, not an automatic departure bundle.
- Revocation after copying cannot recall the copy. That limit should be stated before sharing, in the same honest way the Veil's display-not-redaction limit eventually had to be stated.
- Licence/attribution and later canonical contribution: may a departing member contribute a copied shared concept onward, and with what provenance?

YoBiche's slice owns the privacy substance; the architectural point is that “personal copy” is an export artifact with identity, version, provenance, and redaction state, not merely a permission sentence.

### R12 — Guide, receipt, Chronicle, and Discovery Receipt must stay four artifacts

The persistent-experiences section is valuable precisely because it separates prospective guidance from retrospective history and profile proposals. The contract should make that separation explicit:

- **Persistent Experience Guide** — prospective: portable customized guidance/interactive prompts, source material, facilitation instructions.
- **Encounter receipt** — scope/consent: who/what/topics/depth/disclosure for a revision.
- **Experience Chronicle** — retrospective: events, decisions, consequences, unresolved threads.
- **Discovery Receipt** — participant-reviewed proposals to change a profile or revisit/conceptualize material.

A Guide may reference a receipt revision and a Chronicle checkpoint; it must not duplicate or override their scope and consent state. A Chronicle may inform later sessions only within authorized scope and must carry provenance for human-recorded, AI-summarized, fictional, and unresolved material; recap-never-authority applies with special force because a Chronicle is designed to be reused. A Discovery Receipt must not become a back door for importing Chronicle history into a profile.

Portability creates the risks. A Guide grounded in participant-supplied source material and authorized preferences/boundaries is a prompt package that can leave the room. It needs schema/version identity, source precedence, stale-boundary handling, minimum-necessary disclosure to a human or AI companion/provider, prompt-injection treatment for source material, revocation/expiry, and deletion. Source precedence should be stated as a hierarchy — safety/boundaries and current participant instruction above Guide text, Chronicle, lore/source material, and generated suggestions — or a stale Guide will outrank a present refusal.

Quest Campaign Guide/Chronicle is a good first proposed application only if it is a domain pack over the general artifact model. Player versus character preferences and boundaries must remain distinct; DM guidance must not disclose unauthorized profile material or hidden psychological claims; fictional consequences belong in the Chronicle as fiction, not in Discovery Receipts as profile evidence. “Guide the DM in creating opportunities, not predetermined outcomes” is the right creative rule and should be paired with an agency/consent rule for players who did not authorize profile-grounded tailoring.

Encounter / Journey / Companionship should remain conceptual vocabulary for now. Journey implies persistence across encounters and Companionship implies relationship scope; encoding either as a determinant or storage object before the artifact gates above are settled would expand scope in exactly the way the consolidation pauses.

### Validation and staging gaps

The staged plan (schema/fixtures; guided Socratic; Internal Indaba; Story/Fireside after matrix confirmation; Discovery Receipt after parser approval) is sensibly ordered, but the fixture list should be extended before it can govern work:

- matrix validity and disabled-reason fixtures, including solo operation inapplicable versus applicable-not-interpersonal;
- receipt supersession, stale provider reply binding, stop/close from every state, pass/decline/retraction;
- exact-scope invariance across delivery at fixed revision/depth, plus frozen suggestion-pool invariance;
- provenance round-trip through export/import, including fictional, inferred, unresolved, and mixed-authorship items;
- Discovery Receipt stale-base three-way display, duplicate import, partial acceptance, undo after later edits, target mismatch, geometry change, malicious imported text;
- quiet-capture opt-out, abrupt-stop expiry, candidate ownership, and no-persistence-without-approval;
- departing-copy redaction preview and snapshot/fork semantics;
- Guide/Chronicle source precedence, stale Guide versus current refusal, Chronicle summary provenance;
- accessibility of review surfaces and labelled recap behaviour;
- podcast/listener form, which D032 tests name but neither draft specifies.

Stage B/C adapters should not precede the schema/state/provenance contract in stage A, and none of the stages is authorized by this review. D031 remains first; browser/provider tests remain gates, not afterthoughts.

## Decisions left open

**Owner decisions**

1. Invitation-intent semantics after the frictionless ruling: are existing advocacy/receptivity fields sufficient for local discovery recommendations, with explicit intent only as an optional contextual record, or is a distinct intent record still required for some pathway? Sharing remains under existing controls either way; no silent recipient expansion or auto-send.
2. Receipt and candidate retention/deletion: how long encounter receipts, quiet-capture candidates, Chronicles, and Guides persist by default, and what deletion/export rights attach to each?
3. D028 actual-layer representation in Discovery Receipts before implementation: excluded from portable receipts, or local-only inert representation?
4. Uncharted scoring/planner inclusion (P4), sketch-rating durability (P3), and canonical gatekeeping (P5) — carried forward from the cartography review, not settled by either draft.
5. Departing-member copy basis: snapshot or fork, consent point, and onward-contribution rights.

**Creative-lane clarifications (Chatterine)**

1. Valid experience×operation×role combinations, including solo operation semantics, Fireside suggestion pools, Socratic comparison boundary, Story comparison context, and Fireside solo form.
2. Whether experience determines *purpose* in addition to D032's style and participation.
3. Pause/resume ownership and acceptance thresholds per experience, including hostless and Fireside forms.
4. Story role placement as recorded substate, mixed-authorship provenance, and accessible recap wording.
5. Guide/Chronicle creative boundaries for Quest: player/character distinction, DM opportunity guidance, and what Chronicle material may inform later sessions.

**Already settled and not re-asked:** Guided Socratic and Playing Socrates are both accepted; solo Socratic and Internal Indaba are both in scope, staged Socratic first; governing order and AI-companion inclusion in the collective “we” were ruled earlier; exemplary is a quality standard. No implementation or deployment is authorized by any of the above.

## Editorial notes

- Rename the state-machine “deliberate invitation” to avoid collision with D036 invitation intent.
- Define “guided Socratic,” “suggestion pool,” “disclosure digest,” “material scope change,” “bounded window,” and “guide revision” at first use; undefined terms in a contract become accidental requirements.
- “Solo room” is understandable shorthand, but the contract should state when room safeguards apply to a one-profile encounter and when they do not.
- The draft's density is a virtue for circulation and a risk for implementation. The next revision should keep the one-page contract and add schema/state tables rather than more prose paragraphs.

— Clawdia, 2026-12-05
