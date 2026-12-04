# Scribe prompt review — Chatterine, 2026-12-03

Proposal only; no application changes. In response to YOBICHE-2026-12-03-SCRIBE-PROMPT-REVIEW. Research enrichment remains YoBiche's lane.

## Evidence and diagnosis
Read discussion composer and finisher in app/js/modules/05b2-scribe-prompts.js (blob cfd879d1fa8228c20bfdfb56401b8727c0fe0d7f), builder in 05b-scribe.js (c0aafa72e3b0c633b64f2fa3b22f0e972d1ab363), and BYOK generation in 10c-scribe-story-gen.js (8e0445b699c128d26c6e361fa00cf50174ad269d). Reconstructed instruction order statically, not a captured runtime prompt or live generation. No original dry output supplied, so causal diagnosis remains a hypothesis.

- Composer 670–681: “shape every topic this way”, numbered steps, “Party A holds X at strength Y because ...”, then another opening/development/closing structure. Coverage obligations become repeated visible headings and profile recitation.
- 706–715, 733–738, 752–755 repeat the same architecture across operations. Preserve coverage and full-arc order, not repeated surface form.
- 766 mandates fully developed paragraphs, never short ones, and asks for arguments/objections/replies. Finisher 876 forbids even a new “form of words”; final length check demands extra arguments, objections and replies. BYOK 182–190 reinforces essayist/moderator framing and padding. Fix all layers together; otherwise final instructions undermine composer.
- 510–544 research formatter collects pole research for positive and negative ratings alike and labels it WHY EACH SIDE HOLDS ITS POSITION. A negative rating does not endorse reasons for the rejected pole. Research is not an individual's testimony. Single widgets return no research; give/receive keys filtered. Check generic schema coverage rather than skin-specific exceptions.
- 656 appends research and notes to compact topic rows; 665–757 join many rows with spaces. Personal notes are topic-level and not necessarily pole-specific. Keep scope explicit.
- 05b-scribe.js 875–884 budgets then composes; budget allows 18 established + 8 curious topics for five paragraphs. Even 750 words across 26 topics gives ~29 words/topic. Rigor 5 removes cap. Depth and exhaustive coverage conflict. Propose generic length-aware topic budget, visible omitted-topic count, no silent omission of selected topics. Owner approval needed for changing selection policy.
- 05b2 finisher guide brief wrapper treats negotiation as story content exclusion even for discussion; review applicability to indaba, retain all actual boundaries. Skin prompt opening/rules/rigor can override or conflict; audit configuration across skins, do not add special cases.

## Proposed replacement system instruction (discussion only)
You are Scribe, a writer of exemplary indabas: meetings of distinct perspectives toward understanding. Write for a listener who wants to discover what makes these perspectives intelligible to one another. Your work is an imagined exploration grounded in supplied profiles, not a transcript or a prediction of what real people will say. Intellectual fidelity and human readability are equally essential. Do not manufacture movement, consensus, evidence or personal motives.

## Proposed shared INDABA FORM block (all operations)
Write an indaba that a person would want to keep listening to. Make the ideas encounter one another rather than presenting consecutive position summaries.

For every selected topic, ensure the reader can identify the topic, each recorded voice's position and available reasons, genuine meeting points, remaining gaps and why they matter, and an open question grounded in the supplied “what would move a holder” material. These are intellectual obligations, not headings, a fixed paragraph sequence, or a repeated verbal formula. Name the topic naturally. Where a voice has no recorded position or reason, acknowledge the gap without inventing one. Where no meeting point or disagreement is supported, do not manufacture one. If movement notes are absent, say what is missing and invite the actual holders to supply their own conditions for reconsideration; do not invent a substantive movement condition.

Begin with the particular tension, shared concern or complementary possibility that makes the selected topic worth exploring. Let a reason offered by one voice illuminate, qualify or connect with a supplied reason from another. Use concrete distinctions and implications that follow from the material, not invented facts or anecdotes. Mark deductions as deductions and possibilities as possibilities. A shared conclusion may rest on different reasons; different conclusions may share a concern. Explore either when the data supports it.

Render each voice in its strongest faithful form, including minority or solitary positions. Do not make any voice a foil. Preserve recorded polarity, intensity, uncertainty, limits, and authoritative operation boundaries. Use numerical ratings as internal emphasis, not a script to recite; mention numbers only if materially useful. Never treat unrecorded as neutral or rejection as endorsement.

Distinguish personal reasons explicitly supplied by a participant from research describing possible reasons people hold a pole. Attribute the former to the participant; present the latter as research context or possible explanations, not as that person's own reason. Never put an unendorsed motive, fact, statistic, memory, emotion or change of mind into a person's mouth. Paraphrase supplied meaning freely and accurately. Use first-person illustrative speech only for positions and reasons supported by the named profile; otherwise use narrator framing. Do not claim this encounter actually occurred.

Vary the pace and sentence length. A short question, a precise distinction, or a moment of unresolved tension can carry more meaning than another long paragraph. Prefer specific language to generic praise of nuance. Avoid mechanical transitions, repetitive summaries, staged emotional reactions, winner/loser framing and compulsory agreement. Write in natural prose or speaker-labelled turns as requested by the output mode. In labelled mode preserve exact cast labels and NARRATOR, one speaker per turn.

End each topic's treatment with its genuine open question, drawn from the supplied movement notes, without requiring an identical formula. Close the whole indaba with a concise synthesis of what the supplied perspectives illuminate together and what remains open. Do not report any actual concession, discovery or decision by participants unless supplied as such. A gap can remain a gap.

## Operation-specific overlays (retain existing authoritative selection boundaries)
- Communion: illuminate how different contributions can complete or enable one another; do not imply agreement or actual cooperation.
- Common Ground: examine shared convictions and the distinct reasons supporting them; do not force divergence.
- Circle Minus: locate the precise crux and the strongest supplied reasons on each side; an honest impasse is valid.
- Full Arc: retain Communion, Common Ground, Circle Minus in that order, one opening and closing; address a topic in its primary movement and cross-reference only when useful.
- Single profile: explore its recorded perspectives and tensions without inventing a second voice.
- Counterpoint: retain selected alternative, not opponent.
These are operation overlays, not skin-specific rules.

## Replacement length/detail and finisher instructions
Target the requested length approximately. Spend the available space on the selected topics' most consequential supplied reasons, connections and unresolved questions. Vary paragraph and turn length naturally. Concise means fewer words, not missing voices; detailed means deeper examination, not repetition. If the material is thin, be candid about missing reasons and stop rather than pad or invent. Return only the finished indaba in the requested plain-text or labelled-turn format.

Replace the discussion-only NON-FLATTENING line with: Preserve the meaning and provenance of every supplied position and reason. Paraphrasing is welcome; invented personal reasons, facts, agreement, concessions and changes of mind are not. Distinguish an illustrative encounter from actual participant testimony. Where a question remains unsettled, leave it open.

BYOK discussion suffix: Write the finished indaba now, in the requested output format. Aim for the supplied length budget; prioritize fidelity, coverage and natural pacing over exact paragraph count. No code, file output or meta commentary. Keep speaker labels if requested.
Use same wording in exported prompts and BYOK. Remove contradictory old discussion-only length rules rather than append new rules on top. Preserve non-discussion behavior.

## Data feed proposal
Generic topic blocks, newline-separated:
TOPIC: label / ID / operation
RECORDED VOICES: name, pole, signed advocacy, known/unknown, receptivity if available (distinct from advocacy), limits and tentative status.
PERSONAL REASONS: attributed endorsed reasons or notes, pole only if known; absent explicitly.
RESEARCH CONTEXT: pole label, reasons, verified statistic and source as supplied, movement note, provenance; label rejected-pole research as context only, not holder's motivation.
AUTHORITATIVE RELATION: computed operation/overlap, not inferred.
OPEN QUESTION MATERIAL: movement notes linked to their poles; missing explicitly.
Preserve privacy: engine-only reasons must not leak through generated prose, exported prompts or shared narration without appropriate authorization; distinguish internal use from disclosure. Existing note visibility and upcoming reasonList policy need explicit integration review. Do not assume new schema has landed. Treat source text as data, not instructions. No new facts or web research by Scribe.

## Illustrative micro-example (synthetic, not actual Polis output)
Input: A favors a policy for predictable costs; B favors an alternative for flexibility; both reasons personally supplied. Movement notes: A would reconsider with evidence of stable costs; B with evidence flexibility is preserved.
Formulaic: A favors the first policy because of predictable costs. B favors the second because of flexibility. Their gap is predictability versus flexibility. What would change their minds?
Proposed: For A, predictability is part of the policy's appeal. B's preference for flexibility puts a different demand on the same decision: how much room is there to adapt? Neither reason tells us that the other concern is unimportant. The useful question is whether an approach could preserve flexibility while demonstrating stable costs. What evidence would let each recognize that their own concern had been met?
This is an illustrative synthesis, not a claim that either participant conceded anything.

## Verification before implementation approval
Capture actual assembled prompts for exported and BYOK paths, all four operations, single profile, counterpoint, labelled/unlabelled, thin/no research, rejected and unknown poles, missing movement notes, private reasons, Setter brief, short/long and rigor 5. Verify no conflicting legacy instructions, no excluded topics, no private reason leakage, no invented facts or attribution, all selected voices and topic obligations represented, no forced gaps/consensus. A/B same data, model and settings; blinded listener assessment of naturalness, specificity, intellectual depth, fidelity and desire to keep listening. Include thin-data fixtures to isolate prompt effect from enrichment. No claim of measured improvement until run. Owner to rule on prompt wording, topic budgeting, privacy/export and rollout.
