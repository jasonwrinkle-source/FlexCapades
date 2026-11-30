# Scene Setter → Scribe Workflow — Implementation Inspection and Smallest-Change Proposal

Date: 2026-11-29. Written per the implementation brief of the same date: inspect first, propose the smallest compatible change, commit to no new data structure or UI design beyond it. **No code was modified.** All claims below are from reading the current source (`app/js/modules/05d-scene-setter.js`, `10e-setter-ai-byok.js`, `05b-scribe.js`, `05b2-scribe-prompts.js`, `10c-scribe-story-gen.js`, `05-0-pair-engine.js`).

---

## 1. What exists today

### 1.1 The four modes are the pair operations — already shared by both tools

The Match tabs come in three kinds — `circledot`, `bowtie`, `circleminus` (05-0) — and the Scribe operations are `cross` (⋈, "Communion"), `straight` (⊙, "Common ground"), `minus` (⊖, "Indaba" for two profiles, "Polylectic" for three or more), and `full_arc`, whose own label is "Full arc (⋈⊙⊖)" — the combination of the other three. The brief's four modes (Circle-Dot, Bow-Tie, Circle-Minus, Combo) are these operations. Scene Setter and Scribe already operate over the same casts and the same operation vocabulary; neither tool needs a new mode for the workflow, and the Indaba-named operation (`minus` on a discussion skin) already exists.

### 1.2 Scene Setter already produces a structured brief — three of them

From one structured data object (`sxSceneNegotiationData(ids)`: per-participant limits, reds, terms, safewords, mutual exclusions, discuss-first clashes, warm-up / main / aftercare topic sets, teasers), the Setter derives and stores, all as text on the negotiation panel's dataset:

- **The Negotiation Guide document** (`sxStoreNegotiationGuide` → `dataset.negotiationGuide`): the deterministic, binding agreement — sections for roles, cast, per-person limits and reds, mutual exclusions, clashes, safewords, aftercare, hard-excluded notice. This is the facilitation blueprint in the brief's sense.
- **The AI request text** (`dataset.copy`, mirrored to `dataset.playGuide`): source material + the binding checklist + roles/cast/terms blocks — the prompt the Setter's own AI generation consumes.
- **The generated Play Guide**: the BYOK output (10e), held in the `setterPlayGuideText` textarea, ending in the machine-readable timed plan (`SX_PLAY_GUIDE_FORMAT` / `SX_DISCUSSION_PLAN_FORMAT`) that Scene Sentinel already parses back to run the live session's timers and watch check-ins.

On moderation skins the same machinery emits a **discussion plan** instead of a play guide — the Indaba-facing variant already exists, with no Indaba-specific code.

### 1.3 Scribe already consumes structured briefs — its own

`sxBuildScribePrompt` (05b) computes match data for a cast (`sxScribeMatchData`), renders an on-screen brief (`sxRenderScribeBrief`), and composes the generation prompt through three composers — `sxComposeScribeStory`, `sxComposeScribeDiscussion`, `sxComposeScribeGuide` (05b2) — all fed by one shared-sections builder (`sxScribeSharedSections`) and one finisher (`sxFinishScribePrompt`). The finished prompt lands in an editable textarea (`scenePromptText`), which the Scribe BYOK panel (10c) sends. Scribe's genre follows the skin: story on Sex, **discussion** on Polis/Flex. Its independence is total: cast + operation in, prose out, no Setter involvement anywhere.

### 1.4 The precedent for the missing piece already exists — in the Setter

The Setter's prompt has a **participant-provided free-text section**: the `setterDetails` textarea, injected by `setterDetailsSection()` as a headed block ("SCENE DETAILS — PROVIDED BY THE PARTICIPANTS") with a binding-layer conflict rule (weave it in; omit anything that conflicts with a hard limit). User-supplied text entering a generation prompt as a labelled, subordinate section is an established pattern in this codebase — the Scribe side simply has no equivalent slot yet.

## 2. The brief's §7.3 question: is the Play Guide sufficient for Scribe to consume?

**Yes — in both of its forms, with no new format.**

- Scribe consumes *text prompts*; every Setter artifact above is already text in the exact idiom Scribe's composers produce and consume (headed sections, binding layers, phase structure — the phase-section helper `sxPhaseSection` and the phase-toggle wiring are literally shared between the two dialogs).
- The deterministic guide carries everything a creative brief needs: who, what topics in what roles (warm-up/main/aftercare or positions), what is binding, what is excluded, and the intended progression. The generated Play Guide additionally carries the timed step sequence.
- The one real limitation is **storage, not structure**: all three artifacts live in page state (DOM dataset + a textarea). A Setter → Scribe handoff is therefore naturally a same-session, in-page action. Persisting a guide for a later session is a separate storage decision the workflow does not require.

## 3. The smallest compatible change (proposal)

Three small pieces, each in an existing module, none touching a mode, a format, or either tool's standalone path:

1. **A "Send to Scribe" action in the Setter's guide area** (10e, beside Copy / Download PDFs). It takes the guide text — the generated Play Guide if one exists (`setterPlayGuideText`), otherwise the stored Negotiation Guide (`dataset.negotiationGuide`) — and the current participant ids, and opens the Scribe dialog with the same cast selected and the guide text loaded into the new brief slot (piece 2). It copies text; it moves nothing.
2. **One optional brief slot in Scribe**, modelled exactly on `setterDetails`: a module-level brief value with a small editable textarea in the Scribe dialog ("Play Guide brief — optional"), and one section added in `sxScribeSharedSections` so all three composers receive it identically: a headed block, `SCENE SETTER PLAY GUIDE — CREATIVE BRIEF`, the guide text verbatim, and one instruction in house style — *elaborate this guide into the output; the guide's binding limits remain binding; treat the guide as a brief to realise, not text to reproduce.* Empty brief ⇒ the composed prompt is byte-identical to today.
3. **Nothing else.** No new outline format (the guide text is the interface), no fifth mode (the user picks the existing operation — for an Indaba, `minus` on a moderation skin, whose Scribe genre is already "discussion"), no storage change, no Sentinel change (Sentinel already runs the guide's timed plan in the live gathering, which is step 5 of the brief's workflow, already built).

**Preservation, point by point against the brief's §8:** the four operations are untouched; the Setter's guides are generated exactly as before and remain in their panel (the handoff copies, never moves — §4's "must not overwrite" is satisfied structurally, not by discipline); Scribe's independent path is the default path, with the brief strictly additive; Sex-skin scripting and Sex-Map Literotica are unaffected because the change is one optional section in a shared prompt builder and one button in an existing panel.

**For the Indaba specifically:** Setter (moderation skin) produces the discussion-plan guide → Send to Scribe → Scribe, in its discussion genre under the Indaba operation, authors the illustrative dialogue from the guide → participants encounter the dialogue → the human gathering is facilitated from the **original guide**, whose timed plan Scene Sentinel already executes. The script is a starting artifact; the guide stays authoritative. No Indaba-specific toolchain appears anywhere in the path.

## 4. Risks and verification

- **Prompt length:** a full guide plus Scribe's own brief can be long. Mitigation already in the codebase: the Setter's length tiers (compact/standard/full) bound guide size, and `sxBudgetPromptMatchData` shows the budgeting idiom if the brief section needs a cap. Flagged, not solved — measure with a real guide before adding machinery.
- **Binding-layer conflicts:** a Sex-skin play guide sent to a discussion-genre Scribe (or vice versa) mixes registers. The brief section's instruction line should name the guide's origin (play guide vs discussion plan) so the composer can frame it; the existing hard-limit conflict rule from `setterDetailsSection` applies verbatim.
- **Bundle reality:** 05b/05b2 are inside the core bundle (the A2 split has not moved them), so the change ships as a normal bundle rebuild; 10e is in the lazy feature pack. No structural work is required by this proposal.
- **Verification when built:** fleet characterization — Scribe prompt with empty brief byte-identical to the pre-change prompt (the independence guarantee, made testable); Setter suites unchanged; a manual pass of the full workflow on a moderation skin and on the Sex skin.

---

## Implementation record (2026-11-29, built at Jason's order)

The proposal above was built as specified, with the seams the inspection identified:

- **Brief slot (Scribe):** state vars `scribeGuideBriefText` / `scribeGuideBriefOrigin` (05b); section builder `sxGuideBriefText()` beside `sxCreativeRequestText` (05b2), prepended by `sxFinishScribePrompt` for every non-NovelAI target, ahead of the creative-request section. The Prompt button's collector (05-compatibility) reads the new `#scribeGuideBrief` field exactly as it reads `scribeDetails`. Empty brief ⇒ the section builder returns "" and the finisher adds nothing — the independence guarantee holds by construction.
- **Handoff:** `window.__sxSendGuideToScribe(ids, text, origin)` (05-compatibility, beside `sxOpenScribeChoice`) validates the cast against loaded profiles and the text for non-emptiness, copies the guide into the brief field with its origin label, and opens Scribe's normal choice view. The "Send to Scribe" button (03-views.html, beside Copy / Download) is handled in 10e: the generated guide wins when present, otherwise the stored negotiation guide / discussion agreement; origin is labelled Play Guide / Discussion plan / Negotiation Guide / Discussion agreement by skin genre and source. Nothing is moved; the Setter's guide stays in its panel.
- **Verification:** bundles rebuilt (`build-html.py` + `build-bundle.py`, freshness STALE → FIXED), `node --check` clean on both bundles. Fleet: new **Squad 9** (`tests/90-setter-scribe-brief.spec.js`) pins the DOM surface, the bridge's guard contract (empty cast / unknown ids / blank text all rejected, brief field untouched), and the no-guide status path — 3/3 pass. Regression squads S0, S3, S7, S8 all pass. Not covered by the fleet: the bridge's success path and a composed prompt carrying the brief, both of which need a loaded rated cast the fleet boot state does not provide — they rest on the bridge's own validation and the finisher's single conditional prepend, and are the first thing to check in a manual pass with real profiles.
