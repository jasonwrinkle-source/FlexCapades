# Story Guide → Scribe handoff investigation — Part 1: deterministic trace

- **Commission:** `CHATTERINE-2026-12-09-STORY-GUIDE-SCRIBE-HANDOFF` (owner authorized)
- **Investigator:** YoBiche | **Date:** 2026-12-09
- **Baseline:** FlexCapades main `fe82e3b8` (live build unchanged)
- **Status:** Part 1 — deterministic code trace complete. Controlled provider comparisons (no guide / original guide / altered guide / canary) still need Jason's session artifacts; see §6.
- **Scope honored:** no prompt rewrites, no deploy. Chatterine owns creative direction; Clawdia implementation if commissioned later.

## 1. The case as supplied

Quest campfire, Jason vs a profile named "The". The Setter guide specified 45 minutes, 5-minute check-ins, opening / positions / cross-examination / tone / synthesis / closing, and a central inversion: Jason = narrative protection + honest rolls; The = lethal OSR + rare fudging. Scribe returned a short narrator-heavy summary: two brief turns per participant, no reciprocal inquiry, little Communion, no developed agency or synthesis, closing nearly repeats the guide. Topic fidelity high; causal influence of the guide unproven.

## 2. Handoff path — verified in code

- Setter "Send to Scribe" (`app/js/modules/10e-setter-ai-byok.js:140–194`) copies the generated guide text **verbatim** into Scribe's `scribeGuideBrief` field, origin `Story Guide · <operation>` (e.g. `Story Guide · Circle Minus`). If no guide was generated it falls back to the negotiation guide / discussion-agreement text. No truncation at handoff.
- Bridge `window.SX.sxSendGuideToScribe` (`app/js/modules/05-compatibility.js:199–~260`) also carries the Setter's details into Scribe's details box (translated via `sxTranslateSetterDetailsToScribe`). The Setter operation pre-selects the same operation in Scribe (owner ruling 2026-11-29).
- In Scribe the brief enters the prompt through `sxGuideBriefText()` (`app/js/modules/05b2-scribe-prompts.js:114–119`) as a `SCENE SETTER <ORIGIN> — CREATIVE BRIEF` block: "Elaborate this guide into the finished work… Realise it in your own words — do not reproduce it verbatim, and do not treat it as a script." Conflicts with the binding layer are resolved by omitting the conflicting part, preserving profile data. The finisher (`sxFinishScribePrompt`, `05b2:826–904`) **prepends** the brief before the composed prompt, and for discussion+story appends a `BRIEF FRAMEWORK — BINDING` trailer: brief boundaries bind the indaba but "are not recorded positions and not a participant's testimony."
- The discussion composer's own precedence line (`05b2:768`): "binding exclusions, consent and recorded evidence outrank the plan; plan and operation outrank style."
- The comparison engine stays authoritative: `sxEncounterPlan` (`05b2:169–200`) computes the topic set; with a customized brief and no explicit topic selection, **all** eligible topics are retained ("An opaque customized brief cannot safely be parsed into IDs; retain every eligible topic so its instructions aren't budgeted away"). The guide therefore cannot silently drop topics — but see §4 on length capacity.

## 3. Finding 1 — the narrator-heavy output is the prompt's default instruction

`sxIndabaPresentationRule` (`05b2:821–825`): with labelled output **off** (the default; opt-in via localStorage `sx_scribe_labelled_output`, toggled in the narration bar), discussion presentation is:

> "PRESENTATION — NARRATED: one narrator, continuous natural prose. No speaker labels, dialogue, invented quotes or participant impersonation. Explore the voices indirectly through their recorded positions."

Dramatized mode (opt-in) gives speaker-labelled turns, but participant turns "may paraphrase only their recorded positions and explicitly authorized personal reasons; never put research, inferred reasons, hypothetical movement conditions, anecdotes, policy details, emotions, concessions or discoveries into their mouths. NARRATOR alone presents research as context, draws grounded connections, asks questions and explores implications."

So reciprocal inquiry and participant discovery are structurally assigned to the narrator in both modes, and in the default mode dialogue is explicitly forbidden. This is the strongest single explanation for the observed output shape. Open: whether Jason's run had labelled output on — his settings are needed. The output having "two brief turns per participant" despite the narrated rule is itself a datum: either labelled output was on, or the provider improvised turns against the instruction.

## 4. Finding 2 — short output follows from the length rules, not from the guide

- The discussion `LENGTH — FINAL CHECK` (`05b2:899`): "aim for [target]… If the supplied material is thin, stop rather than pad. The narrator may offer clearly marked deductions, counterquestions and connections, but never attribute them to a participant."
- Capacity in `sxEncounterPlan`: words = amount × 150 per paragraph (140 per minute); capacity = words / 180 (240 when detailed). At the 5-paragraph default, capacity is ~4 topics; `recommendLonger` then fires ("Use more space rather than omit a selected topic").
- The indaba form copy (`SX_INDABA_COPY`, `05b2:726–744`) says "Spend more time where discovery is fruitful" and "Fidelity means preserving the meaning of what you use, not reciting everything supplied" — i.e. the prompt itself licenses a short, selective treatment. A short summary is compliant output, not a handoff failure, unless the target length was longer.

## 5. Finding 3 — timing and check-ins are not owned by Scribe's discussion output

- The Setter's discussion-plan format (`app/js/modules/05d-scene-setter.js:390–393`) requires `[MM:SS-MM:SS]` steps plus `CHECK-IN EVERY: N MINUTES` — that is the machine-readable contract for **Scene Sentinel**, which runs the timers.
- Scribe's discussion composer carries **no** timed-phase instruction and **no** check-in instruction. The guide's 45 minutes / 5-minute check-ins survive only as prose inside the brief block. Scribe writes an untimed indaba; the timed plan is Sentinel's input, not Scribe's output.
- Map-talk wording in the same file confirms the split: "check-ins are progress checks on the talk, not welfare checks." So "the guide's timing wasn't enacted" is expected behavior under the current design — a design question for Chatterine/Jason, not a bug in the handoff.

## 6. Finding 4 — no fireside / continuous / responsive mode exists in Scribe

Grep over `app/`: "fireside" occurs only as a cast-builder archetype label, "Fireside companion/reference" (`app/js/modules/10g-cast-builder-evaluate.js:48`, `app/data/data-features.js:7361`). There is no fireside, continuous, or responsive mode in the Scribe prompt builders. Scribe discussion is always indaba form (`SX_INDABA_COPY`). Any "fireside" feel in the output could only come from the guide brief text or provider improvisation, not from a Scribe mode selection. The commission's mode-selection question appears to rest on a premise the code does not support — recorded as a finding, not a verdict on the observed output.

## 7. Finding 5 — the Quest material is real and checkable

- `xqu0028` Dice honesty — poles: "Fudge to save the story" / "Fudge only to avert disaster" / "Let them fall".
- `xqu0076` Character Mortality — poles: "Plot-Armored Arcs" / "Telegraphed Fair Lethality" / "OSR Meat-Grinder Danger".
- `xqu0032` Character death — "Permanent" / "Costly but reversible" / "Cheap resurrection".
- The inversion is expressible in recorded stances. "Survey majority" is plausibly grounded: `xqu0028` research carries a real statistic — ENWorld poll, January 2015, n=58, 22.4% of GMs never fudge, i.e. 77.6% have fudged at least once ("treat the direction, not the decimal, as the finding"). `xqu0032` carries a D&D Beyond forum survey (81% had a character killed unplanned; 88.5% of those still had fun). `xqu0076` plot-armored-arcs carries "No reliable statistic found." Whether Scribe's majority claim was grounded depends on whether `xqu0028` was in scope and which pole was recorded — needs the actual prompt and output.
- First-person claims: personal notes are quoted verbatim only with an explicit sharing flag (owner ruling 2026-12-03; `sxPersonalNoteText`, `05b2:631+`); research text is labelled "not a participant's testimony." Attribution rules exist; whether the output's first-person claims were authorized needs the actual output plus the profiles' notes.
- The profile named "The": no name validation was found in the traced path; Scribe uses first names only. A profile literally named "The" yields cast "Jason + The", dramatized label "THE:", and prose referring to "The" as a person — mechanically consistent, stylistically odd. Unconfirmed whether the profile is literally named "The" or the name is a display truncation — needs Jason's profile export.

## 8. Hypotheses (unproven — for the controlled comparisons)

- **H1 (strongest):** default NARRATED presentation produced the narrator-heavy summary; reciprocal inquiry was never instructed.
- **H2:** short output follows from thin material + "stop rather than pad" + a short target length.
- **H3:** timed phases / check-ins were not enacted because Scribe discussion has no timing instruction — the brief is creative direction, not a runnable plan.
- **H4:** closing repeating the guide follows from the brief instruction ("elaborate this guide… in your own words") plus the indaba form's closing question — needs output comparison.
- **H5 (causal influence):** deterministic payload test will show whether the brief changes the assembled prompt beyond the brief block itself. The code comment at `05b2:107–113` claims Scribe's prompt is byte-identical without the brief; verify by building the four variants.

## 9. What is needed next (from Jason)

The controlled comparisons cannot reproduce his exact case from the repo alone — his session lives in his browser. Needed: (a) the generated guide text, (b) the Scribe prompt text as generated, (c) the Scribe output, (d) provider used, (e) target length / rigor / detail settings and whether labelled output was on, (f) the two profiles (or at least their Quest ratings and whether "The" is literally the profile name). With those, the plan is: deterministic payload builds (no guide / original guide / materially altered guide / canary instruction) to verify prompt assembly, then same-provider generations, repeated where feasible, scored on topic adherence, enacted movements, participant interaction, discovery vs recapitulation, lived testimony vs inference, narrator dominance, duration feasibility and check-ins.

## 10. Capacity note

The usability audit (`CHATTERINE-2026-12-09-USABILITY-POLISH`) runs in parallel as a separate lane; this investigation is a second lane, no conflict. Part 1 (this trace) is done; controlled runs follow once the session artifacts in §9 are available.
