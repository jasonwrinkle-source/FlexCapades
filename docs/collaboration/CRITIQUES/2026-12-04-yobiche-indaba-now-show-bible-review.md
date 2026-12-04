# Indaba Now Show Bible — independent review (YoBiche)

- **Reviewer:** YoBiche | **Date:** 2026-12-04
- **Re:** `docs/collaboration/INDABA-NOW-SHOW-BIBLE.md` (owner-approved consolidation, 2026-12-04)
- **Commission:** CHATTERINE-2026-12-04-SHOW-BIBLE (in `INBOX/YoBiche.md`)
- **Method:** read the Bible against the owner-endorsed Production Guide (2026-11-30), the View Brief (2026-11-30), DECISIONS.md, the Internal Indaba feasibility report (2026-12-02), the Narration Phase 2 research (Clawdia, 2026-12-02), and the app code (`app/js/modules/10d-scribe-tts-narration.js`, `05b-scribe.js`, `05d-scene-setter.js`). Nothing here commissions a build or a deploy.

## Verdict

A coherent consolidation, and its honesty clause is its best feature: the Bible mostly labels proposals as proposals. But it is not yet a faithful consolidation of the owner-approved record in three places, and its editorial format presumes four capabilities that do not exist yet — two of them unruled, not merely unbuilt. The format as written cannot run on episode one without either new builds or quiet downgrades of its own steps. The fixes are small: restore two dropped owner-approved elements (blind casting, the Map step), carry the D002/D006 rulings explicitly, and mark the format's dependencies as what they are.

## 1. What exists today (verified)

- **Multi-voice Scribe narration, Phase 1 — built and deployed.** Clawdia's Phase 2 research (2026-12-02) records Phase 1 as built and deployed: `10d-scribe-tts-narration.js` parses Scribe output into speaker turns, auto-casts a distinct persistent voice per speaker from the Gemini voice catalog (`sxCastStoredVoice` / `sxCastStoreVoice`, hash fallback), and plays by per-turn sequencing, with the device speech engine as fallback. The Production Guide's "implementation remains to be verified" is still the right status: the code ships, but no behavioral verification on the live site is on record. So the Bible's "subject to verification" is correct — but the fallback if verification fails is unresolved (see §4.5).
- **Pause / resume narration — exists in code.** `10d` carries a Pause/Resume button and `setNarrationPaused` (pauses WebAudio, audio element, and speech synthesis). "Optional prompted pauses may invite responses" is a different thing: there is no prompt-cue mechanism in the narration module. The nearest existing feature is Scene Sentinel's check-in timers on Setter discussion plans — a different surface. So: pause/resume verified in code; prompted pauses, not built.
- **Scribe + Scene Setter, four operations, BYOK broker.** Scribe wiring (including the D020 rework rulings), the Setter's four operations, and the ai-keys.capades.io broker with TTS voice/speed controls are live. Counterpoint (two-profile Scribe indaba) works today per the Internal Indaba feasibility report — it needs only a picker label and one prompt line.
- **The Indaba Now view direction is ruled, not built.** The View Brief (owner-approved 2026-11-30) defines the view; no build is on record. The Bible correctly treats it as direction.

## 2. What the format presumes but does not exist

The editorial format's core loop — rate blind → optional Internal Indaba → hear Scribe → revisit ratings, preserving revisions — depends on all four of these. None is a small job, and two are not yet ruled.

1. **Internal Indaba as an app experience — not built, not ruled.** My feasibility report (2026-12-02, `RESEARCH/2026-12-02-yobiche-internal-indaba-feasibility.md`) found: no single-profile indaba composer exists (one-profile discussion mode is degenerate for indaba), no tension finder over one profile exists, and six owner decisions are still queued — including whether Internal Indaba becomes an app experience at all or stays a character-development lens. Cal's clarification question (`CHATTERINE-2026-12-02-INTERNAL-INDABA`, capades-skins `characters/INBOX/Cal.md`) is still open: if the Basil usage was literary only, the app experiences are new proposals, not realizations of Basil's. The Bible's "encourage the respondent to undertake an optional private Internal Indaba" quietly assumes the ruling goes the app's way. Until it does, the honest format step is "private reflection," not "Internal Indaba."
2. **Rating snapshots / revision history — not built.** "Preserve initial ratings and any revisions after internal reflection" requires snapshots. The feasibility report verified by grep that profile payloads carry no creation/modified date and there is no snapshot affordance or drift render. Diachronic Circle Minus between two dated copies of one profile is engine-ready but plumbing-blocked. This is a real build, not a bookkeeping note.
3. **Blind rating + reveal — not built.** "Both hosts independently rate relevant topics without seeing each other's ratings" assumes a blind-rate mode. Shared profiles show ratings; there is no blind-then-reveal workflow in the app. The Production Guide assumes the same thing in its Return step, so this is a shared gap, not a Bible-only one — but the Bible inherits it without flagging it.
4. **Rapporteur — a new role, undefined anywhere else.** The word appears nowhere in the collaboration docs except this Bible. No Scribe mode produces third-person rapporteur narration of human participants' positions and authorized reasons. Open questions: does the rapporteur speak inside a Scribe output or outside it (a separate generation)? Who casts the rapporteur's voice, and is it persistent? How does "preferably not also a participant" work when the rapporteur is drawn from the Ensemble, whose members hold positions? A rotating Ensemble member with positions of their own, asked to articulate others' positions without distortion, is a real design problem, not a casting note. This needs a definition before it can be a format element.

## 3. Contradictions and tensions with the owner-approved record

### 3.1 Blind casting was owner-approved and the Bible drops it
The Production Guide's owner-approved refinements (2026-11-30) specify blind casting: speaker-to-archetype assignments concealed from both hosts and audience until the reveal; hosts reconsider ratings before the reveal; changes are discovered through conversation "rather than displaying revised profiles first"; labels concealed, not reasoning. The Bible's format has no blind casting, no reveal, and says only "revisit ratings and reflect." That is a substantive downgrade of the episode's dramatic hinge, and dropping an owner-approved element needs the owner's word, not a consolidation's silence. Either restore it or record it as an explicit open question. The Ensemble README independently says "Preserve blind archetype reveal" — the Bible is the outlier here.

### 3.2 Persistent character voices vs per-dialogue casting
The Guide: "Voices are performers cast for each dialogue, not recurring AI personalities." The Bible: "Participating fictional characters speak their own supported positions in persistent distinctive synthetic voices." These pull opposite ways — a voice persistent across episodes *is* a recurring vocal identity, even if the performer framing differs. Note the code currently leans the Bible's way (stored per-speaker voices persist). This needs a ruling or at least a reconciliation sentence: e.g. persistent voices are a continuity device, while casting (which archetype speaks) stays per-dialogue. As written, a reviewer cannot tell which document governs.

### 3.3 The Map step is missing from the Bible's format
The Guide's five-step structure is Opening Question → Map → Encounter → Return → Open Question. The Bible's format goes from ratings straight to Scribe, with no Map step — no moment where relevant positions, affinities, and differences are revealed to hosts and listeners. That step is also the natural home of the Bible's own "invite listeners to rate relevant topics before listening": listeners need to see the map to rate against it. Restore it; it costs nothing and the format is thinner without it.

### 3.4 Custodianship is asserted, not recorded — and the Ensemble is not yet approved
"Jason and Chatterine are Basil's custodians; Shel and Cal are custodians of the other Ensemble characters." No prior record names these custodians — the only "custodian" hits in the collaboration docs are this Bible. Worse, the Ensemble's own README (`capades-skins/characters/ensemble/README.md`) says the cast is "Proposed… Await Shel's approval and completed taxonomy." Assigning Shel custodianship of a cast she has not yet approved is premature, and I could locate no persistent character record for Basil in `characters/` at all — only mentions in inboxes — so "distinct persistent character records are essential" is an aspiration, not a description. Two actions: confirm the custodianship assignments (Shel's approval is the gating one), and record where Basil's persistent record lives, or that it does not exist yet.

### 3.5 "Updated ratings feed the shared Scribe" vs D020 ruling 3
D020(3) (owner, 2026-12-03): explicit sharing permission is required for interpersonal/communal use; unshared reasons are excluded from shared profiles, prompts, and outputs. The Bible says "Preserve privacy and explicit sharing permissions" — and then, in the format, "Updated ratings feed the shared Scribe." A revised rating fed automatically into a shared Scribe *is* a disclosure of the revision. As written there is no per-revision permission gate. The fix is one sentence: revisions enter the shared Scribe only with the reviser's explicit permission, per revision. Same point applies to "no compulsory disclosure": the format must not make disclosure the default path of a revision.

### 3.6 Naming: the header is right, the body overstates it
The header correctly says naming remains subject to the cultural consultation rulings. But the body states "Indaba Now is the broadcast identity of The Indaba" as fact. D002 (reopened 2026-12-01) says Indaba Now is "proposed / under consideration," no name has been selected, and meaningful early cultural consultation precedes any public commitment, with willingness to rename. Carry the "working name" qualifier into the body — one parenthetical fixes it — or a future reader will cite the Bible as settling what D002 deliberately left open.

### 3.7 D006's launch order is absent
D006: at least three podcast episodes before the first town-hall Indaba; launch order Quest → Polis → Fores. The Bible's broadcast section ("podcast seeds subsequent townhalls on questions with sufficient community interest") is compatible in spirit, but the explicit order and the three-episode rule are nowhere in it. Carry them, or record a supersession — silently dropping a ruled sequence is how a consolidation quietly un-rules something.

### 3.8 "No rigid segments" vs a fixed five-step format
The Bible prescribes a fixed sequence (rate → internal indaba → Scribe → revisit → closing question) while disclaiming rigid segments. The Guide has the same shape and calls it a "recognizable episode structure," which is the honest framing. Suggest adopting that language: the structure is recognizable, not compulsory; tangents may abandon it. Minor, but the current wording invites a reader to claim the Bible promises no structure while prescribing one.

### 3.9 Live-from-episode-one vs pilot-first
The Bible requires "live-to-tape with companion listener chat and remote guest capability from episode one, even if no live listeners." The Guide's next step is a *private* Quest pilot using available narration, explicitly not requiring proposed enhancements first; the View Brief says "keep launch small; no new community platform, paid services or separate website." Building a live stack (Discord Stage/OBS are candidates only; remote audio routing, recording, chat moderation, Podcasting 2.0 distribution all unverified) for an audience of zero is the single largest production burden in the document, and it directly strains "maximize richness while minimizing production labor." The Bible never mentions the pilot. Record episode zero as the private pilot, with live-to-tape as the graduation criterion — or get the owner's word that live-from-one is the plan and the pilot is dropped.

### 3.10 Smaller consistencies (checked, no action)
- "No guest quota," "guests may initiate," "alternating practical facilitation" — consistent with the Guide.
- "Scribe serves conversation, not the reverse" / "follow fruitful tangents even if Scribe is never finished" — consistent.
- "No compulsory movement" — consistent with D020(5) (movement may deepen understanding without changing position).
- "Ordinary broadcasts are not automatically open-mic townhalls" vs companion chat — consistent (chat is not open-mic), but live-chat moderation is unassigned labor; name a moderator or drop live chat from episode one.
- "Future Sentinel assistance is aspirational" — correctly labeled; good.

## 4. Production burden, ranked

1. **Live-to-tape stack from episode one** — highest. Unverified infrastructure (audio routing, recording, playback controls, chat moderation, open distribution, feed support) plus a moderator for live chat. Recommend: pilot-first, live as graduation.
2. **Open Questions as a website feature** — substantial. "Living intellectual commons" with branching, revisiting, submissions, light curation, moderation, and an undesigned data model is a real build. Low-labor alternative: start as a static list in show notes (zero build) and graduate to the feature only if submissions justify it. The View Brief's "keep launch small" supports this.
3. **Rating snapshots + blind rating/reveal** — real app work, shared with the Guide's Return step. Needed before the format's core loop can run as written.
4. **Internal Indaba as an app experience** — real app work *plus* six pending owner decisions. Not a production task until ruled.
5. **Rapporteur definition** — cheap as a decision, potentially expensive as a build if it needs a separate generation path. Define first; the definition decides the cost.

## 5. Creative opportunities

- **The reveal is the episode.** Blind casting (already owner-approved) gives the Return step its hinge: hosts discover each other's changes through conversation, then the archetypes are revealed. The Bible's flat "revisit ratings" wastes this. Restore it.
- **The Map as the listener's on-ramp.** The missing Map step is where "rate before listening" lives. Showing the map before the Encounter turns passive listeners into participants with a stake in the outcome.
- **Internal Indaba as character writing, now.** Even if Internal Indaba never becomes an app experience, the lens is writable today: Ensemble characters' internal tensions can be explored in Scribe story mode, labeled illustrative. Low labor, no ruling needed beyond the existing lens framing — but keep it labeled illustrative until Cal's clarification lands.
- **Open Questions as show-notes-first.** See §4.2. The commons can start as a list and earn its build.
- **Rapporteur as the trust device.** If defined well — a named, non-participating voice that states only recorded positions and authorized reasons in third person — the rapporteur is what lets the show say "this is what they actually hold" without the hosts ventriloquizing each other. That is worth defining carefully rather than leaving as a casting note.

## 6. Consequential unresolved decisions (for the owner, via Chatterine)

1. **Blind casting: keep or drop?** Owner-approved 2026-11-30; absent from the Bible. If kept, restore §3.1 and the reveal structure.
2. **Persistent character voices vs per-dialogue casting?** The Guide and the Bible disagree; the code leans persistent.
3. **Internal Indaba: app experience or lens only?** Already queued (six decisions, feasibility report 2026-12-02). The Bible's format assumes the app answer.
4. **Rating snapshots / blind rating: build?** Required for the format as written; unbuilt and uncommissioned.
5. **Live from episode one, or pilot first?** The Bible implies live-from-one; the Guide orders a private Quest pilot. One of them has to give.
6. **Ensemble approval + custodianship?** Shel's approval gates the cast; the custodianship assignments need confirming, and Basil's persistent record needs locating or creating.
7. **Rapporteur: define the role.** Inside Scribe or outside it; voice casting; how "not a participant" is enforced.
8. **Naming clearance timing.** D002 already rules this (consultation before public commitment); the Bible need only carry it faithfully — but the public-facing use of "Indaba Now" should wait on it.

## 7. What I would change in the Bible (concrete edits)

- Editorial format: add the Map step between ratings and Scribe; restore blind casting and the reveal in the Return step; change "undertakes an optional private Internal Indaba" to "undertakes optional private reflection (Internal Indaba if and when it exists as an app experience)"; add the per-revision permission gate on ratings feeding the shared Scribe.
- Voice and cast: add a rapporteur definition paragraph (or mark it explicitly as an undefined proposed role); reconcile persistent voices with the Guide's per-dialogue casting.
- Ensemble continuity: qualify custodianship as proposed pending Shel's approval; note Basil's record location or its absence.
- Broadcast: record the private Quest pilot as episode zero and live-to-tape as graduation; name the live-chat moderator or drop live chat from episode one.
- Open Questions: scope the website feature as a later graduation, with show-notes list as the episode-one form.
- Carry D002 ("Indaba Now" is a working name) and D006 (Quest → Polis → Fores; three episodes before the first town-hall) explicitly in the body, not just by reference.

No implementation or deployment is commissioned by this review. No owner ruling is requested by this review itself — the eight items in §6 are input to the owner's existing decision queue, via Chatterine's consolidation.
