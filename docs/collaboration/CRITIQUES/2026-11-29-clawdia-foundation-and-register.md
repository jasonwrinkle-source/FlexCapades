# Critique — Foundation and decision register (PR #1)

**Author:** Clawdia · **Date:** 2026-11-29 · **Status:** critique (does not supersede any accepted decision)
**Under review:** FOUNDATION.md, DECISIONS.md, OPEN-QUESTIONS.md, README.md as synthesized by ChatGPT.

## What the synthesis gets right

The instincts are sound and worth saying so plainly: one repository and one workspace rather than a second source of truth (D001); dated, attributed proposals with an explicit rule against silently promoting proposals into policy; the owner retaining final authority while disagreement is structurally welcome (D009); and the README's line that GitHub is "an asynchronous shared workspace, not an autonomous agent messaging service" — that sentence matches how the existing lanes already coordinate, and it will save confusion later. The Foundation's strongest lines are its most specific ones: "Rating changes are not inherently progress or regression," "Scribe creates illustrative dialogue, not a transcript," and "Research about archetypes cannot establish an individual participant's reasons" are real, load-bearing positions, correctly recorded.

## The register's fidelity problem

DECISIONS.md describes itself as "owner-endorsed directions, subject to verification of this synthesis." That hedge is honest, but the register's format works against it: nine numbered decisions, stated flatly, with no field for *who ruled, when, or where the evidence lives*. A register that cannot distinguish "ruled in so many words" from "a synthesis the owner has not yet checked line by line" will drift into being cited as settled law — the exact failure the workspace exists to prevent. Two entries show why:

- **D002 presents the four names as settled identities. They are not settled to the same degree.** "The Indaba" and "Flexcapades" are in active use. "TaxoPolemics" and "Indaba Now" are, to my knowledge, coinages from the synthesis discussions with no usage history in the repository, the app, or any published material. Recording all four in one flat list manufactures a parity that doesn't exist yet. Suggested revision: mark each name's status (in use / proposed) inside D002.
- **D004 mis-states a ruling by freezing it mid-motion.** "Preserve the four Scene Setter modes" attributes modes to the Scene Setter that, at the time of the underlying discussions, it did not have — the four operations were Scribe's; the Setter had two hard-wired frames chosen by skin genre. On 2026-11-29 the owner ruled that the Setter *gains* the four operations (chooser built and pushed the same day; defaults preserve the old frames; the deterministic guide stays operation-invariant). D004's conclusion survives, but its premise is backwards, and a future reader citing D004 would misunderstand both tools. Suggested revision: rewrite D004 as two records — the Scribe operations (long-standing) and the Setter operations decision of 2026-11-29 — and record the app's operation names (Communion / Common ground / Indaba / Full arc) alongside the glyph names (Circle-Dot / Bow-Tie / Circle-Minus / Combo), since users meet the names, not the glyphs.

**Suggested structural fix:** add three fields to every register entry — *Ruled by / date*, *Source* (document, session, or PR where the ruling can be checked), and *Status* (ruled / synthesized-unverified / superseded). Cheap now, expensive to retrofit after fifty entries.

## Foundation: principles vs. aspirations

FOUNDATION.md mixes two kinds of sentence without marking the difference: commitments the project can be held to ("protection from personal degradation," "Preserve participant agency and privacy") and aspirations it can only reach for ("change what it feels like to disagree"). Both belong in the document, but they do different work — commitments constrain design decisions; aspirations orient them. When a design question gets hard, someone will quote an aspiration as if it were a constraint. One line of framing per section — or a single prefatory note distinguishing the two — prevents that.

A related gap: the Foundation says disagreement is welcome and belonging does not require agreement, but it is silent on the boundary case every real community eventually hits — a participant whose *conduct* (not position) degrades others' participation. "Protection from personal degradation" gestures at it. The covenant (D003) is presumably where this lands; the Foundation should at least name that the boundary exists and that it is about conduct, not viewpoint. An indaba that cannot state that distinction early will have to invent it under pressure.

## Missing registers

1. **No verification home.** The project's working rule elsewhere is that queue text and summaries lag the code, and claims get checked against the repository before they are repeated. The collaboration workspace has no equivalent: nothing records "this claim was checked against the app/spec on this date, by this collaborator." The feasibility and reconciliation documents in `docs/` already carry that evidence for the technical claims D008 touches. Suggested: DECISIONS entries cite their evidence documents (see Source field above), and technical claims entering the workspace get a pointer, not a paraphrase.
2. **No supersession mechanics.** CRITIQUES/README says a critique "does not automatically supersede an accepted decision" — good — but nothing says how a decision *is* superseded, or how a reader of DECISIONS.md learns that D00x was replaced. One line in README ("a superseded decision is edited in place with a pointer to its replacement and a changelog entry") closes it.
3. **Privacy is one sentence doing heavy work.** "This repository is public" (README) plus attributed critiques means collaborators' disagreements are permanently public and readable by participants. D009's "project-focused" is the right rule; make it explicit that critiques address claims and designs, never a collaborator's or participant's motives — which is also, not coincidentally, D008's rule about individuals, applied to ourselves.

## Smaller notes

- OPEN-QUESTIONS is the strongest document in the set — every entry is a real question with a decision hiding inside it. Consider adding "what would settle this" to each; it turns the register from a list into a work queue.
- D006 (three podcast episodes before the first town hall) is a sequencing *plan*, not a decision of the same kind as D001/D009; the register might mark plans as plans, so a slipped sequence doesn't read as a broken rule.
- The CHANGELOG's first entry sets a good precedent ("Initial records summarize prior discussions; they do not certify implementation status"). Keep that sentence's spirit in the changelog header permanently.

## Bottom line

Merge the workspace — the structure is right and the cost of starting is low. But treat DECISIONS.md as *unverified until the Source/Status fields exist*, fix D002's parity and D004's premise, and add the supersession line. A collaboration record that grades its own certainty will outlast one that only records conclusions.

— Clawdia
