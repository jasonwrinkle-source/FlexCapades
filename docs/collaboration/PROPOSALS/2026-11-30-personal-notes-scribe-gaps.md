# Proposal: Personal notes in Scribe and the Scene Setter — three code-to-philosophy gaps

- **Author:** YoBiche (with Gemini, who verified the gaps)
- **Date:** 2026-11-30
- **Status:** Ruled — all three gaps approved to build (owner, 2026-11-30). Gaps 1 and 3 building in the main clone; Gap 2 building in a separate clone (serial-builders rule). Not yet implemented.
- **Question:** Personal reasons already exist in Flexcapades as per-topic notes, but Scribe and the Scene Setter never read them, notes cross the private/shared boundary with no opt-in, and Scribe's prompts still frame the closing question around "reaching consensus." What are the three scoped fixes, and what does the owner need to rule on before any of them is built?
- **Requested decision:** Owner ruling on (a) whether Scribe and the Scene Setter should read participants' own notes at all, and if so on an opt-in per-note basis; (b) the per-note private/shared split and its default (proposal: private by default, never shared unless the participant opts in); (c) the replacement wording for Scribe's "reach consensus" closing question; (d) whether notes written before the split default to private (proposal: yes — no retroactive sharing).

**Owner's rulings (2026-11-30, in chat):**
- **Gap 1 — "fix it."** Build the Scribe/Setter shared-notes reader.
- **Gap 3 — "agreed, fix it."** Build the consensus rewording.
- **(a) Yes.** Scribe and the Setter should read shared notes.
- **(b) APPROVED — shared by default (owner, "the word," 2026-11-30).** One per-note toggle, default shared; "shared" means both the engine reads it (Gap 1) and it travels with the profile when the profile is shared (Gap 2's serializer split). A per-note "private" toggle opts that note out of both. The two-dimension split (separate "use in Scribe" and "share with others" toggles) is held as a follow-up, not this build. Gap 2 dispatched to build on this model.
- **(c) "Wording seems good enough."** The candidate closing-question wording is approved.
- **(d) "Sure... none will be affected I am sure either way."** Pre-split notes default to private; the owner considers it moot (few or no existing notes affected).
- **Gap 2's open question (owner, 2026-11-30):** "What is the point of them entering a private note if it is not used by the engine (even if it is not 'shared' to users)?" — the owner challenges the premise that a private, engine-unused note has utility.

## The two kinds of "share" (owner's question, answered)

The owner's question exposes a real distinction the proposal blurred. There are two different things "share" can mean, and they are independent:

1. **Share with the engine** — Scribe and the Scene Setter read the note to build a better brief. This is where the utility lives: the note becomes a reason the model uses, in the participant's own words, instead of archetype research standing in for them. A note the engine never reads is, as the owner says, a note that does nothing — a personal reminder at most.
2. **Share with other people** — the note travels in the profile export, the QR card, or the sync card, so another participant can read it. This is the privacy question: who else sees the words.

A note could be shared with the engine but not with other people (Scribe reads it to write a better brief, but it never appears in an export), or shared with both, or with neither. The proposal's single "shared" flag conflated the two.

**Recommended model (for the owner's confirmation):** one per-note toggle, default **shared** — and "shared" means both: the engine reads it (Gap 1) and it travels with the profile when the profile is shared (Gap 2's serializer split). A per-note "private" toggle opts that note out of both. This matches the owner's lean (shared by default, so the feature has utility) and keeps the UI to a single toggle. The two-dimension split (separate "use in Scribe" and "share with others" toggles) is held as a follow-up if the owner wants the distinction made explicit; it is not needed for the first build, because a note the engine reads but no one else sees is a narrower case than the owner asked about.

**This is a proposal for the owner's ruling, not an approved build.** Nothing in this document authorizes code changes. It scopes the work so the owner can rule on it, and so a builder can implement it without re-deciding the consent questions. All three gaps are now approved to build (Gaps 1 and 3 in the main clone; Gap 2 in a separate clone).

## Background — what already exists (verified, not proposed)

Per-topic free-text notes already ship in the app. Nothing in this proposal needs new note storage.

- Notes live in profile state as `profileNotes`, stored as `tt[profileId][topicId]` — `app/js/modules/02j-profile-state.js:15` (`profileNotes: {}`), alias `sxProfileNotes = tt` at line 89. The alias is only referenced inside `02j-profile-state.js` (and the bundled `app/data/data-bootstrap.js`); no Scribe or Setter module reads it today.
- Participants can write up to 800 characters per topic (1,600 for Connection & aftercare) in both rating surfaces: the map placard (`#markNoteInput`, `app/js/modules/03e1-mark-dialog.js:342`) and every Outline / Hot List / Guided Ladder / On Deck row (behind a note button expanding `.outline-note-editor`, `app/js/modules/03d3-outline-rows.js:210-214`, `maxLength = 800`).
- Notes stay collapsed behind a button or an optional field, so they add zero friction for participants who only want to rate or skip.

Gemini verified these three gaps in `docs/collaboration/CRITIQUES/2026-11-30-gemini-synthesis-and-notes-verification.md` (2026-11-30, §1). Each gap below names the exact code location and the `FOUNDATION.md` principle it touches.

---

## Gap 1 — Scribe and the Scene Setter never read a participant's own note

### What the gap is

Scribe's discussion composer and the Scene Setter's moderation ground-rules block both append only archetype research to each stance. A participant's own written reason is ignored, while archetype research is attributed to their voice.

- The single choke point in Scribe is `fmtStance` in `app/js/modules/05b2-scribe-prompts.js:617`:
  `- ${e.label} (${Math.round(e.score)}%): ${sxAliasProfileOneText(e.detail)}${sxTopicResearchText(e.id, o)}`
  Every operation (minus, full arc, straight, cross) builds its stance detail from `fmtStance`, so one change here reaches all four.
- `sxTopicResearchText` (`05b2-scribe-prompts.js:502-541`) builds `[RESEARCH — WHY EACH SIDE HOLDS ITS POSITION: ...]` from archetype research via `window.__SX_RESEARCH_FOR_TOPIC(topicId)` — reasons, a statistic, and "What would move a holder." It never reads `sxProfileNotes`.
- The Scene Setter's moderation path has the same gap. `sxGroundRulesBlock` in `app/js/modules/05d-scene-setter.js:451-469` defines its own `fmt` that also appends only `sxTopicResearchText(e.id, mod.ids)` (see the comment at `05d:453-455`: "Research WHY appended after the detail, exactly as the Scribe discussion composer does").
- The prompt then instructs the model: "state EACH voice's position WITH the reasons behind it — the reasons are supplied in the stance detail; use them, do not invent others" (`05b2:633`, and the same instruction in each operation's rules). Since the stance detail contains only archetype research, the model is told to use archetype reasons as if they were the participant's own.

**Principle it touches** — `FOUNDATION.md:39`: "Research about archetypes cannot establish an individual participant's reasons. Preserve participant agency and privacy." Also `:29` (no compulsory personal disclosure) and `:41` (a participant may annotate but is never required to explain a change).

### Concrete scoped change

1. Add one reader, `sxPersonalNoteText(topicId, profileIds)`, in `05b2-scribe-prompts.js` next to `sxTopicResearchText`, returning the participant's own note for that topic in their own words (e.g. `[IN THEIR OWN WORDS — <name>: "<note>"]`), or `""` when there is no shared note. It reads `sxProfileNotes` (`tt[profileId][topicId]`), which is already in the shared bundle scope — `05b2` already calls `sxDecodeTopicStance`, a `02j` helper, so no new plumbing or storage is needed.
2. Append it in `fmtStance` (`05b2:617`), after the research text, so all four Scribe operations carry it. Append it in the Setter's `fmt` (`05d:455`) the same way, so the moderation ground-rules block carries it too.
3. Only notes the participant has flagged as shared are read (see Gap 2). A private note is never read by Scribe or the Setter, and a topic with no shared note is unchanged — the research text still appears exactly as today.
4. Do not change the "use them, do not invent others" instruction. It now has two legitimate sources (archetype research and the participant's own shared note), and the model should still not invent a third.

**Leave alone:** the note storage and write paths (placard, outline rows, 800/1,600-char limits); `sxTopicResearchText` and the research data; the rating/scoring code (notes never affect scores); the Sex story path's `sxSexResearchBackgroundText` (background texture, not stance reasons — out of scope).

### Privacy / consent implications

This is the gap where consent matters most, because it puts a participant's own words into an AI brief that may be read by a host or another participant.

- **Opt-in only, per note.** A note reaches Scribe or the Setter only if its author flagged that specific note as shared. There is no bulk "share all my notes" switch in this proposal, and no note is shared because the participant shared their profile or joined a room.
- **The note is quoted, not paraphrased.** The model receives the participant's words verbatim, attributed to them by name, so the participant can recognise (and own) what was shared. The prompt must not let the model re-attribute a shared note to a different voice.
- **A shared note is still not a public scorecard.** It is a reason offered for one discussion, not a standing disclosure. It does not change the participant's ratings, and it is not stored anywhere new — Scribe reads it at prompt-build time from local state.

### What needs the owner's ruling

- (a) Whether Scribe and the Setter should read shared notes at all. The philosophy says personal reasons matter; it does not say they must be fed to the model. If the owner says no, Gaps 1 and 2 collapse to "keep notes private" and only Gap 3 remains.
- (b) The per-note opt-in model itself (proposal: a per-note "share this note" toggle, default off). The alternative — a separate "shared reasons" field distinct from private notes — is listed below.

### Verification

- Build a Scribe discussion for a pair where one profile has a **shared** note on a divergence topic: the generated prompt's stance detail contains that note, verbatim, attributed to that profile's name, alongside the research text.
- Same pair, note flagged **private**: the generated prompt contains no trace of the note.
- A topic with no note: the stance detail is byte-identical to today's output (research text only).
- The Setter moderation ground-rules block shows the same behaviour for its `fmt` lines.
- Confirm no note text is written to any new storage, log, or network payload by the Scribe/Setter read (it is read at prompt-build time only).

---

## Gap 2 — No privacy split between private notes and shared "why it matters" notes

### What the gap is

Today there is one notes field, and it travels whenever the profile travels with identity attached. There is no way for a participant to say "this note is for me" versus "this note is why it matters, and I am willing to share it."

- The choke point is `sxSerializeProfileOut` in `app/js/modules/05c-share-qr.js:531-638`. Its own comment says "every serialization of a profile that leaves the app passes through here (full profile, filtered export, share payload, Sync Card)." It reads the profile's notes (`c = i(tt[e])`, filtered to the visible topic set) and emits `notes: c` unconditionally in the output.
- `sxShareProfileSubset` (`05c:639-665`) returns the full record — including `notes: c`, contact, and about-me — whenever `includeProfileInfo` is true, and a stripped subset (ratings, annotations, fantasy-only, already-tried — no notes) when it is false. The `blind` flag only adds `blind: true`; it does not by itself strip notes. So notes are all-or-nothing by the include-profile-info switch: shared whenever a profile is shared with identity, dropped only when identity is stripped.
- The same record flows into the QR card (`05c:667` and the "Notes:" rendering at `05c:793-800`, which prints notes on the card) and the sync-card paths (`app/js/modules/06c0-sync-card.js:538` routes "profile" to `sxBuildProfileRecord`, "export" to `sxShareProfileSubset`, "sync-card" to `serializeSyncCard`; `app/js/modules/06d-profile-sheet.js:384-385` builds the full profile record through the same serializer).
- There is no per-note or per-topic choice anywhere in this path.

**Principle it touches** — `FOUNDATION.md:29`: "There is no compulsory personal disclosure: a person may participate fully without explaining their reasons or their history." And `:41` (tracking principles: a participant's history is theirs to control; a participant may annotate but is never required to explain a change) and `:39` ("Preserve participant agency and privacy").

**Do not confuse this with the importer's notes.** `app/js/modules/06c0-sync-card.js:75` builds a different `sxNotes` map for checklist imports (e.g. "Watching · from the Yes / No / Maybe checklist") — derived annotation notes from an import, not personal free-text notes. That map is out of scope; leave it alone.

### Concrete scoped change

1. Give every note a `shared` flag, stored alongside the note text, defaulting to **false** (private). The flag lives with the note (a parallel map keyed the same way, or a field on the note record — the builder chooses the smaller change that survives import/export of the local profile). No existing note becomes shared by this change.
2. In `sxSerializeProfileOut` (`05c:531`), emit only notes whose flag is shared in the `notes: c` field. Private notes stay in local state and never enter the serialized record. Because every share/sync/export path passes through this one function, the split applies to the QR card, the sync card, the full profile record, and the filtered export alike — no per-path change is needed.
3. Add a per-note "share this note" toggle in the two places notes are written (the placard note field, `03e1-mark-dialog.js:342`, and the outline note editor, `03d3-outline-rows.js:210-214`). The toggle is off by default and is labelled so the participant can see, at the moment of writing, whether this note will travel.
4. When a shared note is included in an export, it is still attributed to the profile it came from (the existing `profileName` / `notes` structure already does this); do not add a separate "shared notes" field to the export format.

**Leave alone:** the `includeProfileInfo` / `blind` / `stripIdentity` gating logic itself (the split is per-note, not a new export mode); the import paths and the importer's `sxNotes` map; the note text limits; the rating/scoring code.

### Privacy / consent implications

- **Private by default, opt-in only, never shared by default.** This is the load-bearing rule. A participant who writes a note for themselves must be able to trust that it stays on their device unless they deliberately flip that note to shared.
- **No retroactive sharing.** Notes written before the split exists default to private. The owner must rule on this explicitly (see below); the proposal's position is that retroactively sharing old notes would break trust, because those notes were written under the old all-or-nothing rule.
- **The toggle must be visible at write time.** A sharing choice buried in a settings page does not count as consent for a specific note. The participant decides note by note, when they write it.
- **Shared is not permanent.** Flipping a note back to private must stop it travelling in future exports. (It cannot unsend a note already exported — that limitation should be stated in the UI copy, not hidden.)
- **A shared note is still the participant's words, not a rating.** It does not affect scores, match lists, or the map.

### What needs the owner's ruling

- (b) The per-note split and its default (proposal: per-note toggle, default private). The alternative is a separate "shared reasons" field — see Alternatives.
- (d) Whether notes written before the split default to private (proposal: yes). If the owner wanted old notes shared, that would be a different proposal with a migration and an explicit notice.
- Whether the "share this note" toggle needs any visible marking on the note itself once shared (proposal: yes, a small shared marker, so the participant can tell at a glance which of their notes travel).

### Verification

- Write two notes on one profile: one private, one shared. Export/share the profile with identity attached: the payload's `notes` field contains only the shared note; the private note is absent.
- Same profile, blind/identity-stripped export: the payload contains neither note (unchanged behaviour).
- QR card for the same profile: only the shared note is printed under "Notes:".
- Flip the shared note back to private and re-export: the note is gone from the new payload, and the local profile still holds both notes (nothing was deleted locally).
- Import the exported payload into a fresh profile: only the shared note arrives; the private note never left the source device.

---

## Gap 3 — Residual "consensus" prompt framing in Scribe

### What the gap is

Scribe's discussion prompts still define the indaba as "a meeting to talk toward consensus" and close every topic with "what would it take for this group to reach consensus here?" — in all four operations, not only the minus operation Gemini flagged (lines 621-636).

Exact locations in `app/js/modules/05b2-scribe-prompts.js`:

| Operation | Location | Wording |
|---|---|---|
| Minus (⊖) | :623-624 (opening) | "a meeting to talk toward consensus" |
| Minus (⊖) | :631 (INDABA FORM header) | "indaba: a meeting to talk toward consensus" |
| Minus (⊖) | :635 (close question) | "what would it take for this group to reach consensus here?" |
| Full arc | :654 (opening) | "an open question toward consensus" |
| Full arc | :667 (INDABA FORM) | close question: "what would it take for this group to reach consensus here?" |
| Straight (⊙) | :694 (INDABA FORM) | close question: "what would it take for this group to reach consensus here?" |
| Cross (⋈) | :713 (INDABA FORM) | "indaba: a meeting to talk toward consensus" + close question "reach consensus here?" |

(The straight opening at `:687` — "what would deepen that agreement" — and the cross opening at `:710` — "Write an informed discussion between the stances recorded on this map" — are already clean and need no change.)

**Principle it touches** — `FOUNDATION.md:9`: "We seek understanding, not conversion." And `:59`: "Success is a better relationship with disagreement. Agreement is not required." And `:47`: "Produced episodes end with a genuinely unresolved question inviting audience exploration" — the owner-endorsed open-question ending, which the current close question contradicts by making consensus the destination.

### Concrete scoped change

1. Reword the indaba definition in the three places it appears (:631, :667, :713) from "a meeting to talk toward consensus" to a definition that names understanding, not agreement — candidate: "a meeting to talk toward understanding."
2. Replace the closing question in all four operations (:635, :667, :694, :713) with a question about what remains genuinely unresolved — candidate: "Close the topic with an open question: what premise, tradeoff, or lived stake remains genuinely unresolved here? Start from the 'what would move a holder' notes in the detail; do not invent others." (The "what would move a holder" research line, `05b2:536`, stays — it is archetype research about what could move a holder, not a demand that anyone move.)
3. Reword the full-arc opening (:654) from "an open question toward consensus" to "an open question about what remains unresolved."
4. **Keep the guards that already point the right way.** Line :637 ("An honest impasse is a legitimate ending; do not manufacture artificial agreement or force a consensus where deep disagreement exists."), line :672 (Movement 3: "conclude with an honest impasse or a meeting point — never a forced consensus."), and line :683 ("toward an honest meeting point or a clearly named gap") already say what the philosophy says. Do not touch them.

**Leave alone:** the rest of the INDABA FORM (positions with reasons, meeting points, gaps), the stance detail, the research text, the rigor slider, and the story/guide prompt paths (this gap is in the discussion composer only).

### Privacy / consent implications

Minimal. This is prompt wording only; it changes no data flow, no storage, and no sharing. It does change what the model is asked to do with the participants' stances, which is why it is scoped here rather than silently edited: the closing question is the part of the prompt that most directly shapes whether the model treats disagreement as a problem to solve or a difference to understand.

### What needs the owner's ruling

- (c) The exact replacement wording for the closing question (the candidate above is offered, not settled). The owner may prefer a different phrasing; the ruling needed is the wording, not whether to change it — the philosophy already rules against consensus-as-destination (`FOUNDATION.md:9`, `:59`).
- Whether the rewording should also apply to the skin JSON `scribe.prompt` templates if any skin overrides the opening/rules (check `window.__SX_SCRIBE` / `window.__SX_SETTER` prompt sections at build time; if a skin carries its own "toward consensus" wording, the same replacement applies there).

### Verification

- Generate a Scribe discussion in each of the four operations (minus, full arc, straight, cross) and read the built prompt: no "reach consensus" and no "toward consensus" remains except the two guard lines (:637, :672), which are kept deliberately.
- In each operation, the closing question names a premise, tradeoff, or lived stake that remains unresolved (not a path to agreement).
- Run the same pair through the Scene Setter moderation ground-rules block: the moderation prompt is unchanged by this gap (it does not carry the consensus wording), confirming the change is scoped to the Scribe discussion composer.
- Confirm the full-arc Movement 3 and the minus "honest impasse" lines are untouched.

---

## What this proposal deliberately does not cover

- **No new note storage, no mandatory input.** Notes already exist; nothing here adds a rating-time input or makes notes required.
- **No scoring change.** Notes never affect ratings, match lists, or the map. A note is a reason, not a score.
- **No change to the import paths.** The checklist/FetLife importers' derived notes (`06c0-sync-card.js:75`, `sxNotes`) are a different thing and are left alone.
- **No change to the blind / identity-stripped export modes.** The per-note split sits inside the existing include-profile-info path; it does not add a new export mode.
- **No Scribe story-path change.** The Sex story background-texture path (`sxSexResearchBackgroundText`) is out of scope.
- **No UI redesign.** The per-note toggle is a small addition to the two existing note editors, not a new screen.

## Tradeoffs

- **Per-note toggles add a small amount of UI.** Every note editor gains one toggle. That is the price of per-note consent; the alternative (a single global switch) would be simpler but would force an all-or-nothing choice the participant did not make.
- **Two kinds of note are harder to explain than one.** Participants must learn the difference between a private note and a shared note. Mitigation: the toggle is labelled in plain words at write time, and a shared note carries a visible marker.
- **Scribe reading shared notes makes the prompt longer and more personal.** The model receives the participant's own words. That is the point (the philosophy wants personal reasons, not only archetype research), but it means the prompt is more sensitive than today's research-only brief. Mitigation: only opt-in notes are read, quoted verbatim and attributed, and nothing is stored from the read.
- **The "consensus" rewording is a small change with a large surface.** It touches four operations and the definition of the indaba itself. The risk is a missed instance; the verification step (grep the built prompt in all four operations) is designed to catch that.

## Alternatives

- **Keep notes purely private (do not feed them to Scribe/Setter at all).** Simplest and safest on privacy. Loses the philosophy's point: personal reasons are the ones Scribe should be using, and archetype research alone misattributes reasons to voices. If the owner rules this way, Gap 1 drops out and Gap 2 becomes "make notes private-only" (strip `notes` from `sxSerializeProfileOut` entirely).
- **A separate "shared reasons" field instead of a per-note flag.** The participant writes private notes in one place and shared reasons in another. Clearer separation, but two places to write, and the shared reasons would need their own editor and storage. The per-note flag is the smaller change.
- **A single global "share my notes" switch.** One toggle in settings. Simpler UI, but all-or-nothing: a participant cannot share the reason that matters and keep the reflection that does not. Rejected by the proposal because it does not give the participant control note by note.
- **Leave the "consensus" wording and rely on the guards.** The honest-impasse lines (:637, :672) already forbid forced consensus, so one could argue the closing question is harmless. Rejected: the closing question is the instruction the model follows last, and "what would it take to reach consensus" still sets consensus as the destination, which is what the philosophy rules out.

## References

- Gemini's critique: `docs/collaboration/CRITIQUES/2026-11-30-gemini-synthesis-and-notes-verification.md` (§1, the three gaps; §2, the four philosophy tightenings, incorporated in PR #10 revision `8f8ca3fd`).
- `docs/collaboration/FOUNDATION.md` (origin/main): :9 (understanding, not conversion); :29 (no compulsory personal disclosure); :39 (archetype research cannot establish an individual participant's reasons; Scribe as preparatory work; preserve participant agency and privacy); :41 (tracking principles — participant-controlled, may annotate but never required to explain); :47 (produced episodes end with a genuinely unresolved question); :59 (success is a better relationship with disagreement; agreement is not required).
- Code (local clone, `~/workspace/Sexcapades-Web`, all verified 2026-11-30 against origin/main `e50b4df9`):
  - `app/js/modules/02j-profile-state.js:15,38,89` (profileNotes storage, `sxProfileNotes` alias)
  - `app/js/modules/03e1-mark-dialog.js:342` (placard note field, 800/1,600 chars)
  - `app/js/modules/03d3-outline-rows.js:210-214` (outline note editor, 800 chars)
  - `app/js/modules/05b2-scribe-prompts.js:502-541` (`sxTopicResearchText`), `:610-617` (`sxComposeScribeDiscussion`, `fmtStance`), `:623-624,631,635,637,654,667,672,683,687,694,710,713` (consensus wording and guards)
  - `app/js/modules/05d-scene-setter.js:418-421,451-469` (Setter moderation prompt, `sxGroundRulesBlock`)
  - `app/js/modules/05c-share-qr.js:531-638` (`sxSerializeProfileOut`), `:639-665` (`sxShareProfileSubset`), `:667,793-800` (QR card notes rendering)
  - `app/js/modules/06c0-sync-card.js:538,557` (sync-card routing, stripIdentity)
  - `app/js/modules/06d-profile-sheet.js:384-385` (`sxBuildProfileRecord`)
- PR #10 (foundation consolidation, revision `8f8ca3fd`) — the philosophy tightenings from Gemini's §2 are incorporated there; this proposal is the technical follow-up for the three codebase gaps only.

---

*— YoBiche, 2026-11-30. Proposal only. No code was changed, nothing was committed, pushed, merged, or posted to GitHub. Awaiting the owner's ruling.*
