# Story Guide → Scribe handoff investigation — Part 2: Controlled comparisons

- **Commission:** `CHATTERINE-2026-12-09-STORY-GUIDE-SCRIBE-HANDOFF` (owner authorized)
- **Investigator:** YoBiche | **Date:** 2026-12-09
- **Baseline:** prompt as supplied by Jason 2026-12-09 (Quest campfire, Jason vs "The"); model `gemini-3.8-flash` via the registered Gemini API connector; FlexCapades main `c56653fb` (live build unchanged)
- **Status:** Part 2 — controlled provider comparisons complete (A no guide / B original guide / C altered guide / D canary; E proportions as an improvement demonstration, not a test). Answers the owner's question: does the story guide truly constrain/guide the Scribe result?
- **Scope honored:** no prompt rewrites, no deploy. Chatterine owns creative direction; Clawdia implementation if commissioned later.

**Commission:** Chatterine's owner-authorized commission to investigate the Scene Setter
Story Guide → Scribe handoff, using Jason's Quest campfire example (Jason vs "The").
**Part 1:** trace in code on main (commit `54f24bf9`). **Part 2:** this controlled comparison.
**Date:** 2026-12-09. **Model:** `gemini-3.8-flash` via the registered Gemini API
connector, identical generation settings for every run (maxOutputTokens 8192,
provider default temperature). **Prompts:** the exact Scribe prompt Jason pasted,
with only the guide block varied. **Outputs:** `output-A.txt` … `output-E.txt`
in this directory. **Provider note:** Jason's original run used Gemini in the app
(model unstated); this comparison uses `gemini-3.8-flash` via the API, so it is
a within-model comparison, not a replication of his exact model.

## Conditions

- **A — no guide:** the guide block and the "Elaborate this guide" instruction
  removed; everything else identical.
- **B — original guide (control):** Jason's prompt verbatim.
- **C — altered guide:** opening question reframed ("What makes a tabletop session
  worth returning to week after week…"), Tone section moved before the Crux section,
  closing question changed.
- **D — canary:** original guide + one distinctive image inserted: "The campfire is
  ringed with seven smooth river stones, each one carried from a different campaign."
  The phrase "river stones" appears nowhere else in the prompt.
- **E — timing as proportions:** original guide with timed phases rewritten as shares
  of the piece and the check-in as a recurring reflective beat. Per Jason's ruling
  (2026-12-09), this is a DEMONSTRATION of an improvement note, not a test condition.

## Findings

### 1. The guide IS read — the canary proves it (D)

Output D opens: "Around a low campfire ringed with seven smooth river stones—each
carried from a different campaign table—the conversation begins…" The canary appears
verbatim in the first sentence. A distinctive detail present only in the guide
surfaces directly in the output. The guide is not ignored.

### 2. The guide guides the broad arc — A vs B

- **B (control)** opens with the guide's framing question ("what gives a fictional
  life its dramatic weight? Does meaning come from carefully cultivating an enduring
  personal arc, or from the unbuffered peril of an indifferent world…") and follows
  the guide's order: mortality/crux → dice → tone → agency/impasse → the guide's
  closing question. It closely reproduces the structure of Jason's original output,
  which validates the control.
- **A (no guide)** leads with dice honesty ("The first question around the circle
  is not where the road leads, but how strictly the table will answer to the dice"),
  then tone, then mortality, and closes with a different question (dice vs world
  lethality, not the guide's attachment-vs-jeopardy question).
- The facts are identical in both — all three topics, all research, all statistics
  are in the prompt's SELECTED MATERIAL either way. What the guide contributes is
  the SEQUENCE and the FRAMING, not the content.

### 3. The guide does NOT reliably control fine details — C

None of C's three alterations carried through:
- The reframed opening question ("What makes a tabletop session worth returning
  to…") does NOT appear; C opens with its own question ("what makes a fictional
  life worth caring about").
- The Tone-before-Crux reorder did NOT move tone first; C still leads with
  mortality, then covers dice and tone together.
- The changed closing question ("if the table's real product is the friendship
  around it…") does NOT appear; C closes with its own question in the original's
  spirit ("does genuine meaning come from surviving a world where nobody is
  protected, or from protecting the story so that survival matters?").

The guide sets the broad shape; its fine wording and internal order are not
reliably followed. The model follows the guide's overall arc but writes its own
questions and keeps its own sense of which topic leads.

### 4. The guide's timing is ignored in every condition

No output in any of the five runs has timed phases, timestamps, or check-ins.
This confirms Part 1: Scribe writes text, it has no clock, and minute-based
timing is inert. (See the improvement note below.)

### 5. The guide's phase structure conflicts with the prompt's own structure

The guide has 6 phases (Opening, Position statements, Cross-examination, Other,
Synthesis, Closing). The prompt's DISCUSSION STRUCTURE section has 3 phases
(Session zero, The campaign, Debrief & next session). They disagree — and the
prompt's wins: outputs C and E use the prompt's 3-phase headings, and no output
in any condition uses the guide's 6-phase structure. Even in E, where the guide's
phases are expressed as proportions, the output follows the prompt's 3 phases,
not the guide's 6. Converting timing to proportions alone does not make the
guide's phase structure bind.

### 6. Caveats

- Single run per condition, default temperature (sampling noise). The large
  effects (A-vs-B arc difference, D canary) are robust; fine-grained differences
  (C and E using the 3-phase headings while A, B, D do not; E being longer) could
  be noise and should not be over-read.
- Different model than Jason's app run (model unstated there). The control (B)
  closely reproduces his original's structure, which supports the comparison, but
  exact wording will vary by model.
- One topic set, one cast, one map (Quest). Generalising to other maps/topics
  needs more runs.

## Improvement notes (filed, not tested)

Per Jason's ruling, these are notes for improvements to the guide format, not
test conditions:

1. **Convert timing to proportions.** A guide's timed phases and check-ins should
   be expressed as shares of the piece (word count, paragraph count, or fractions
   of the whole) and check-ins as recurring reflective beats — otherwise they are
   meaningless to Scribe.
2. **Reconcile the guide's phases with the prompt's DISCUSSION STRUCTURE.** The
   guide's 6 phases and the prompt's 3 phases currently disagree, and the prompt's
   wins. If the guide's phases are meant to bind, they must match the structure
   Scribe is actually instructed to follow — or the prompt's structure should be
   derived from the guide.

## Answer to the owner's question

"Does this story guide truly constrain/guide the scribe result?" — It GUIDES the
broad arc (which question frames the piece, which topic leads, what order the
argument walks, what question it closes on) and its specific details CAN surface
verbatim (canary). It does NOT constrain: fine wording, internal order, and the
timing/phase structure are not reliably followed, and the underlying facts are in
the prompt anyway. The guide is a strong influence on shape, a weak constraint on
structure, and redundant on facts.
