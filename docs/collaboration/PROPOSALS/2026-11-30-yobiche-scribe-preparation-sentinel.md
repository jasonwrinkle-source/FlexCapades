# Proposal: Scribe as preparatory work, with Scene Sentinel collecting movement during narration

- **Author:** YoBiche
- **Date:** 2026-11-30
- **Status:** Accepted (ruled by owner 2026-11-30)
- **Question:** How should Scribe and Scene Sentinel relate to the Indaba gathering, and what does that imply for the foundation and the Scene Setter decisions?
- **Requested decision:** Owner ruling on (a) whether to adopt "Scribe as preparatory work" as the canonical framing (replacing "illustrative dialogue / rehearsal"), and (b) whether to direct that Scene Sentinel run during Scribe narration to collect changing ratings.

**Ruling (2026-11-30):** Accepted. "Scribe as preparatory work" is the canonical framing, and Scene Sentinel is directed to run during Scribe narration to collect changing ratings (with participant-control and private-by-default). Applied to FOUNDATION.md (Technology) and DECISIONS.md (D004 note) in the 2026-11-30 rulings pass. See CHANGELOG.md.

## Proposal

Treat Scribe as preparatory work for an indaba — not merely illustrative dialogue, simulation, or rehearsal — and run Scene Sentinel during Scribe narration to collect participants' changing ratings, the same way it does during a live gathering.

Concretely:

- Scribe narrates an indaba dialogue (AI voices, sample positions). As participants listen, their own ratings may shift. Scene Sentinel, running during narration, collects those changing ratings (timers, check-ins, movement over time).
- This makes preparation a place where intrapersonal movement happens and is tracked in real time — the longitudinal comparison from the philosophy, happening live as the participant listens.
- The participant arrives at the gathering already moved (or not) — and the gathering can acknowledge that movement rather than starting from a blank slate.

Revise FOUNDATION.md, Technology section, to reflect this, and revisit DECISIONS.md D004 (no additional Indaba-specific mode presently needed) and D005 (pre-rating precedes guide generation) in light of it, because Scribe-as-preparation with Sentinel collection is a distinct mode of engagement that does not fit neatly into the four Scene Setter modes or a pre-rating-only flow.

## Rationale

- The philosophy's most distinctive capability is intrapersonal comparison (tracking how one person's positions change over time). Scribe plus Scene Sentinel makes that capability live during preparation, not just across separate profile snapshots. That is a stronger realization of the philosophy than Scribe-as-rehearsal alone.
- It gives the participant a concrete way to see that their contributions matter (an open question in OPEN-QUESTIONS.md) — they can see their own movement during preparation.
- It respects the "preparation" framing the owner has endorsed: Scribe prepares, it does not replace the gathering. The gathering remains the central communal experience; preparation makes the gathering richer.
- It creates a natural bridge between the podcast and introduction phase (D006) and the town-hall Indaba: a participant can do Scribe preparation (with Sentinel tracking) before attending, arriving with a visible record of their own movement.

## Tradeoffs

- **Performativity risk.** If participants know Scene Sentinel is tracking their movement during Scribe narration, they may change ratings because they believe change is expected (the performativity problem). Mitigation: apply the design principles from ChatGPT's response — participant-controlled comparison, private by default, descriptive (not evaluative) labels, no requirement to explain changes, and the ability to participate without creating a longitudinal record. Scribe preparation should be private self-reflection unless the participant chooses to share.
- **Complexity.** Running Scene Sentinel during Scribe narration adds a mode and interaction that must be designed and built. It is not free. The alternative (Scribe as passive rehearsal) is simpler.
- **Scope.** This may imply a distinct "preparation" mode, which would revisit D004. That is a design decision, not just a wording change.
- **Measurement.** If preparation movement is tracked, it becomes part of the evaluation data. That is useful (it shows Scribe's effect) but it also means the measurement framework must distinguish preparation movement from gathering movement.

## Alternatives

- **Scribe as passive rehearsal (ChatGPT's original framing).** Scribe is illustrative dialogue or simulation; no Sentinel during narration; movement is only tracked across separate profile snapshots. Simpler, but loses the live intrapersonal tracking during preparation.
- **Scribe as a full Indaba (AI-mediated gathering).** Treat the Scribe session itself as an Indaba. Rejected by the philosophy (ChatGPT's response, on AI-mediated Indaba): an AI-generated conversation is not equivalent to a gathering of people with lived commitments. The proposal deliberately keeps Scribe as preparation, not the gathering.
- **Sentinel only during the live gathering.** Keep Sentinel out of Scribe entirely. The participant's preparation movement is not tracked. This avoids the performativity risk during preparation but loses the ability to see how Scribe moves people.

## Relevant references

- `docs/the-indaba-philosophical-foundation.md`, Purpose and Technology sections (intrapersonal comparison; philosophy and technology).
- `docs/the-indaba-response-to-critique-2026-11-29.md`, design principles for historical comparison and the AI-mediated Indaba discussion.
- `docs/collaboration/FOUNDATION.md`, Technology section ("Scribe creates illustrative dialogue, not a transcript").
- `docs/collaboration/DECISIONS.md`, D004, D005, D006.
- `docs/collaboration/OPEN-QUESTIONS.md` ("How can participants recognize their influence on the generated experience..."; "How should success be assessed...").
- Companion critique: `CRITIQUES/2026-11-30-yobiche-foundation-synthesis.md` (point 3, the synthesis is stale on Scribe).

## Requested decision

Owner ruling on: (a) adopt "Scribe as preparatory work" as the canonical framing; (b) direct that Scene Sentinel run during Scribe narration to collect changing ratings (with the participant-control and privacy principles applied); (c) whether to revisit D004 and D005 in light of (a) and (b).
