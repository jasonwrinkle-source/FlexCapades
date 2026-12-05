# Sentinel Mediator — Feasibility Study & Implementation Spec

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-04
- **Status:** Draft — Feasibility Study & Implementation Spec (Research/Spec Only; No Implementation or Deployment Authorized)
- **Targets:** `YOBICHE-2026-12-04-SENTINEL-MEDIATOR-FEASIBILITY`, Scene Sentinel (`app/js/scene-sentinel/`), Scene Setter (`app/js/modules/05d-scene-setter.js`, `10e-setter-ai-byok.js`), Scribe (`app/js/modules/05b-scribe.js`, `05b2-scribe-prompts.js`), Shared BYOK Core (`app/js/modules/10b-ai-byok-core.js`)

> **Working-name & scope note:** *Sentinel Mediator* is a working name for this study only — not owner-ruled. This document is research and specification only; no production code changes, bundle rebuilds, or deployments are authorized or performed here.

---

## 0. Executive Summary

The owner's idea — generating a **live mediator prompt** from an existing play or discussion guide so an AI can facilitate a multi-person session in indaba form and **revise the guide itself as the session unfolds** — is **immediately feasible with zero new backend** if staged cleanly:

1. **Best near-term venue (works today, zero backend): Group text chat with an AI participant (or shared-screen/pass-the-device text chat)**, backed by a new **"Mediator prompt"** export in Scene Setter / Sentinel and a delimited **Re-import revised guide** flow in Scene Sentinel (Phase 0). Text gives native sender attribution, reviewable change proposals, zero barge-in collisions, and hard pre-egress privacy control.
2. **Best in-app next step (Phase 1): Shared-device in-app BYOK Mediator room** inside Scene Sentinel / Setter using an extended multi-turn `messages[]` method on `10b-ai-byok-core.js` and `ai-keys.capades.io`, with one-tap speaker buttons (and optional push-to-talk Web Speech API transcription — already used in Sentinel's watch-link module — where pressing a speaker's button *is* the speaker ID) plus 1-click live guide updates.
3. **Not ready for reliable group mediation today: Multi-caller conference-call voice AI (and 1:1 Muse voice).** Current consumer voice agents (including Muse voice) are 1:1 audio streams without multi-caller diarization, speaker-attributed consent, or safe barge-in handling. In a single mixed audio stream, an AI cannot reliably distinguish who spoke, who consented to a guide edit, or unsay a privacy slip once spoken aloud.
4. **Hard privacy invariant (non-negotiable):** Prompt-level secrecy ("know X privately, do not say it aloud") is **not a security boundary** — LLMs leak hidden prompt context via paraphrase, refusal phrasing, or social engineering, and any copy-pasted prompt is readable by whoever pastes it. Therefore, **Veiled ratings and unshared personal notes must be stripped BEFORE the mediator prompt is generated** (egress exclusion, never prompt-only concealment).
5. **E-sign collision resolution (Sexcapades-only gate preserved):** Pre-scene negotiation mediation updates the guide *before* signing cleanly. Post-sign live edits must separate **narrowing/pacing adjustments** (shorten, pause, skip, soften — logged as timestamped amendments alongside the immutable signed baseline) from **scope/limit expansions** (adding an activity or crossing a discuss-first clash — which must **void existing signatures and require fresh explicit re-signing**, while `HARD-EXCLUDED` limits remain non-negotiable inside a mediator session).

---

## 1. Code-Verified Baseline (What Exists Today)

All findings below are verified against `main` (`125e986e`, 2026-12-04):

### 1.1 Scene Sentinel (`app/js/scene-sentinel/03-guide.js`, `02-watch-link.js`)
- **Guide parser (`parsePlayGuide(text)`):** Parses lines matching `[MM:SS-MM:SS] Activity — Note` (also tolerating `H:MM:SS`, `T+`, `-`/`–`/`—`/`to`, or `|` separator) plus `CHECK-IN EVERY: N MINUTES` (snapped to `[1, 2, 5, 10, 15]`).
  - **Good news:** `parsePlayGuide` does *not* reject non-Sexcapades step labels — it stores `activity.slice(0, 80)` and `note.slice(0, 300)` and counts non-matching lines in `parsed.skipped`. Thus discussion/indaba timed plans already parse into Sentinel steps today.
  - **Parser hazard for Mediator return path:** `parsePlayGuide` scans the *entire* pasted text. If a mediator replies with conversational text or a change log containing bracketed timestamps (e.g., `[00:12] Alice asked…` or `[05:00-06:00] removed`), those lines will be misparsed as active guide steps unless Sentinel extracts a **delimited guide block** first.
- **Playback state (`state.guide`, `window.__sxQueueAndPlayGuide(text, autoStart)`):** Stored strictly in single-device `localStorage`. Check-in pulses (`CHK`) go out over GGWave p=4 ultrasound (`gwTxText`) and optional WearOS BLE (`bleSendText`). **Gap:** `__sxQueueAndPlayGuide` replaces `state.guide.text` and `state.guide.steps` and restarts from `00:00` — it has **no mid-session hot-swap/rebase** that preserves `elapsedSec` and the live scene journal while replacing upcoming steps.
- **On-device speech already present (`02-watch-link.js`):** Sentinel already wires the browser **Web Speech API** (`#gwSpeakBtn`) for local speech-to-text transcription with no audio stored on any server.

### 1.2 Scene Setter & Scribe (`app/js/modules/05d-scene-setter.js`, `05b-scribe.js`, `05b2-scribe-prompts.js`)
- **Setter prompt generation:** Builds either `AI PLAY-GUIDE REQUEST` (Sexcapades, `sxStoreSceneGuide()`, `05d-scene-setter.js:599`) or a moderation discussion prompt (`sxComposeSetterModeration()`, `05d-scene-setter.js:583`) using `playGuidePromptText()`, `sxSetterOperationFraming()`, and format templates (`SX_DISCUSSION_PLAN_FORMAT`, `SX_COMMUNION_PLAN_FORMAT`, `SX_COMMON_GROUND_PLAN_FORMAT`, `SX_FULL_ARC_PLAN_FORMAT`, `SX_PLAY_GUIDE_FORMAT`, `SX_NEGOTIATION_DISCUSSION_FORMAT`).
- **Scribe multi-AI export:** `05b-scribe.js` already supports copy/download prompts for external AIs (`novelai`, `yobitch`, `strictai`, `suggestive`, `explicit`, `grok`).
- **Personal notes privacy guard (`sxPersonalNoteText()`, `05b2-scribe-prompts.js:644-660`):** Verified opt-in (`flags[topicId] === true` or `v.shared === true`). Unshared/private notes are never emitted into ordinary Scribe/Setter prompts.
- **Key difference from today's prompts:** Every existing Scribe and Setter prompt asks an AI to **author a static document or story in one shot**. None asks an AI to **run an interactive multi-turn session over an existing guide and emit versioned diffs/revisions of that guide**.

### 1.3 E-Sign & Unlock Gate (`app/js/modules/10e-setter-ai-byok.js`)
- **Sexcapades-only:** E-signature gating applies only on Sexcapades (owner ruling item 64, 2026-11-29); moderation/stance skins unlock Sentinel playback without signatures.
- **Dual signed records + per-profile OR gate:** `negGuideSigState` (dry written negotiation guide, hashed by `negGuideGuideKey()`) and `negGuidePlanSigState` (discussion-plan conversation record, hashed by `negGuidePlanKey()`). Every participant must e-sign at least one record before `negGuideSceneUnlockState()` unlocks Play Guide playback in Sentinel.
- **Verified existing gap to close before live mutation:** `negGuideAgreedPlanText()` pulls `#setterPlayGuideText` (the Play Guide) into the exported PDF (`negGuideDownloadBothPdfs()`), **but `#setterPlayGuideText` is not hashed into `negGuideGuideKey()` or `negGuidePlanKey()`**. Today, manually editing the Play Guide text after signing does not invalidate signatures unless the negotiation guide or discussion plan also changes. A live-mutating Mediator makes closing that gap mandatory.

### 1.4 Shared BYOK Core (`app/js/modules/10b-ai-byok-core.js`, `10c-scribe-story-gen.js`)
- **Four providers + broker:** `gemini`, `grok`, `openai`, `anthropic` (local keys or `ai-keys.capades.io` broker iframe).
- **Single-turn only today (code-verified):**
  - Anthropic (`10b:571-579`): `messages: [{ role: "user", content: fullPrompt }]` + top-level `system`.
  - Grok / OpenAI (`10b:643-650`): `messages: [{ role: "system", content: systemPrompt }, { role: "user", content: fullPrompt }]`.
  - Gemini (`10b:717-736`): `contents: [{ role: "user", parts: [{ text: fullPrompt }] }]` + optional `systemInstruction`.
  - Broker (`sxBrokerGenerate`): passes `{ systemPrompt, fullPrompt, temperature, maxTokens }` — no `messages[]` history array.
- **No realtime voice / multi-device relay:** No WebRTC/WebSocket realtime voice API, no backend room server, no multi-device state sync. (`10d-scribe-tts-narration.js` is one-way TTS over finished text.)
- **Existing pre-egress consent modal pattern:** `Private Internal Indaba` (`10c-scribe-story-gen.js`) already implements an explicit `confirm()` disclosure before sending sensitive context to an external AI and clears session state on close.

---

## 2. Study Question 1 — Venue Evaluation

Where does the live multi-way session happen? Four candidate venues were evaluated across turn-taking, speaker identification, privacy, enjoyability, latency, and readiness today:

| Dimension | A. Group Text Chat w/ AI Member (Discord / WhatsApp / Group Chat / Shared AI Thread) | B. Conference-Call Voice AI Agent (Voice Call / Muse Voice) | C. In-App BYOK — Shared Device ("Pass the Phone" / Shared Screen + Optional Push-to-Talk STT) | D. In-App BYOK — Multi-Device Live Room (BLE / Relay Server) |
|---|---|---|---|---|
| **Works today?** | **Yes (zero backend)** — works immediately via copy-pasted Mediator Prompt | **No for multi-caller.** Muse voice is 1:1 today; conference-bridge voice agents need a SIP/WebRTC media server + diarization stack | **Near-term (Phase 1)** — needs multi-turn `messages[]` in `10b-ai-byok-core.js` + `ai-keys.capades.io` and a small chat UI; zero backend server | **No (Phase 2 / Future)** — blocked on BLE Live Sync research or a hosted relay server |
| **Speaker ID** | **Solved natively** in multi-account group chats (Discord/Slack/group bots tag every sender); easy `Name: ...` prefix in shared consumer web threads | **Broken on single mixed audio stream.** Standard voice APIs do not reliably diarize 2–6 voices in a living room or conference bridge; misattributed consent is a safety hazard | **Solved by UI affordance:** tap speaker chip (`Alice`, `Bob`, `Cara`) before typing or holding push-to-talk mic (Web Speech API) | **Solved cryptographically/per-device** once paired via BLE or room token |
| **Turn-taking & Barge-in** | **High reliability.** Asynchronous turns eliminate voice overlap; mediator explicitly calls next speaker by name | **Fragile.** End-of-turn VAD cuts off thoughtful pauses; cross-talk triggers premature AI interruptions; frustrating on pauses during serious indaba reflection | **High reliability.** Explicit "Send turn" / "Ask Mediator" button means humans can talk freely aloud in the room without the AI interrupting mid-thought | **High reliability** with turn queue / hand-raise state |
| **Privacy & Veil Safety** | **Medium-High** if egress-stripped (prompt contains common knowledge only). Risk: third-party platform logging (Discord/chat provider retains history) | **Low in live voice.** Any AI slip is spoken aloud immediately and cannot be unsaid; voice providers often log audio/transcripts | **Highest among live options.** Stays on user's device + user's own BYOK provider; ephemeral session memory (clearable on close like Private Internal Indaba); zero third-party chat log | **High** if local BLE + single host BYOK; **Medium** if cloud relay |
| **Guide Return Path** | Copy delimited block from AI reply → paste into Sentinel "Re-import Revised Guide" (1 paste) | **Poor.** Voice cannot reliably dictate `[MM:SS-MM:SS]` syntax; still requires opening a text transcript to copy-paste back | **Seamless (1 tap).** App parses delimited block directly from the AI's structured response, shows diff, and applies to Sentinel | **Seamless** + synced to all devices |
| **Enjoyability / Room Feel** | Very good for remote or thoughtful pacing; slightly slower than spoken conversation, especially on Sexcapades negotiation in the moment | Highest *theoretical* magic when it works — feels like a warm third host on a call — but **frustrating today** whenever VAD interrupts or mishears who spoke | **Surprisingly strong for in-person 2–3 person rooms:** people talk naturally aloud, tap their name + speak/type summary to the Mediator when ready, and hear optional TTS read-back via `10d-scribe-tts-narration.js` | Strongest long-term for in-person 3–6 circles (each person has their own phone) |

### Venue Verdict
- **Phase 0 (Now):** Target **Venue A (External Group/Shared Text Chat + any capable AI such as Claude, ChatGPT, Gemini, Grok, or Muse text)** via a copy-paste Mediator Prompt + Sentinel Re-import. Zero new infrastructure, works across both remote and in-person rooms, and immediately tests whether live mediated guide-revision actually feels great in practice.
- **Phase 1 (Next, after multi-turn BYOK):** Build **Venue C (Shared-Device In-App BYOK Mediator)** with speaker-tap chips + optional Web Speech API push-to-talk + optional TTS read-back (`10d-scribe-tts-narration.js`). This delivers ~80% of the "voice-call feel" in an in-person room **without** single-stream diarization errors, VAD barge-in, or third-party chat logging.
- **Voice-call conference agent (Venue B):** **Do not build or promise as a primary path right now.** If a couple/trio wants to experiment with a 1:1 voice agent on speakerphone (e.g., Muse voice / ChatGPT Voice / Gemini Live) using the Phase 0 prompt, mark it explicitly as **"Experimental — Voice Speakerphone Mode"** with strict safety caveats (see §3 and §4: no Sexcapades post-sign scope expansions via voice alone, and always require a text transcript export to verify any guide mutation before loading into Sentinel).

---

## 3. Study Question 2 — Turn-Taking Protocol & Speaker Identification

### 3.1 Indaba-Form Live Mediation Protocol
Unlike a free-for-all chatbot, the mediator runs a **named, turn-based indaba loop** over the existing guide:

1. **Session Open (once only):**
   - Mediator reads the active guide summary (step count, total duration, check-in interval, operation mode, and ground rules/safewords if Sexcapades).
   - Confirms the participant roster by first name / cast name (e.g., `Alice`, `Bob`, `Cara`) and asks who wants to start or whether to walk the guide chronologically from Step 1.
   - **No ritual self-introductions on every turn:** After the roster is confirmed once, participants never repeat "Hi, I'm Bob…" on each turn.
2. **Per-Topic / Per-Step Indaba Loop:**
   - **Step 1 — Frame the step or topic:** Mediator names the current guide block (e.g., `[10:00-20:00] Cross-examination — Topic X` or `[15:00-25:00] Scene Phase 2`) and notes the existing guidance / time window.
   - **Step 2 — Named turn-calling:** Mediator calls on one participant by name with one focused prompt (e.g., *"Alice, how does this step feel to you — keep as written, tweak timing, or rethink?"*). Once Alice answers, the mediator calls on the next person by name (*"Bob, hearing Alice's reason, where do you land?"*), continuing until every voice has spoken or explicitly passed (*"pass"* is always honored without pressure, per Foundation §4).
   - **Step 3 — Indaba synthesis (strictly brief, 3–5 lines):**
     - **Positions & reasons:** Restate each person's stated position *with the reasons they actually gave* (never invented motives).
     - **Meeting points:** Where they align.
     - **Gaps:** Where they differ and why.
     - **Open question or edit proposal:** Either pose one open question if unresolved ("honest impasse is a valid outcome — do not manufacture agreement"), OR state a **specific, atomic Guide Edit Proposal** (`Proposal #N: change [10:00-20:00] to [10:00-25:00] and narrow focus to X`).
   - **Step 4 — Explicit confirmation gate (before mutating):** Mediator asks for explicit confirmation per the rules in §5.2 before committing the edit to the working guide.
3. **Checkpoint / Export Trigger:**
   - Whenever an edit is confirmed — or whenever anyone says **"Export guide"** / **"Pause & sync"** — the mediator emits the **complete updated guide** inside machine-readable delimiters plus the cumulative Change Log (§5.1).

### 3.2 Speaker Identification Mechanics & Failure Modes

| Mode | How Speaker ID Works | Primary Failure Modes | Required Mitigation |
|---|---|---|---|
| **Multi-account text chat** (Discord, group chat bot) | Platform attaches verified sender username/display name to every message. | (1) Display name doesn't match profile cast name; (2) Two people post simultaneously out of turn; (3) Someone replies to an earlier topic. | Include a 1-line `Cast ↔ Handle` mapping at session start if handles differ; mediator acknowledges out-of-turn messages without skipping the called speaker and anchors each message to a numbered Proposal/Topic ID. |
| **Shared text thread / In-app BYOK** (one screen, 2–3 people) | In external web chat: participants prefix turns (`Alice: ...`). In Phase 1 in-app UI: tap speaker chip (`[Alice] [Bob] [Cara]`) before typing or holding push-to-talk mic. | (1) Someone forgets to switch the speaker chip or prefix and speaks under the previous person's name; (2) One dominant typist summarizes for another person ("we both agree…"). | Prompt rule: **proxy consent is invalid** — if `Alice:` writes "Bob agrees too," the mediator must explicitly ask `Bob` by name to confirm before committing any edit. In Phase 1 UI, auto-advance the highlighted speaker chip to the next uncalled participant (with a 1-tap override) so forgetting to switch is immediately visible. |
| **Voice on single mixed audio stream** (speakerphone / conference bridge) | AI receives one mono/stereo audio mix with **no reliable speaker metadata**. | (1) **Voice conflation / misattribution:** similar timbres or room acoustics cause the AI to attribute Bob's boundary or consent to Alice; (2) **Silent participant erasure:** quiet member never gets a turn because louder voices trigger VAD; (3) **Barge-in / premature cut-off:** AI interrupts mid-pause; (4) **Phantom confirmation:** background "yeah/mm-hmm" triggers a guide mutation. | **Hard rule for voice mode:** Mediator MUST require **spoken name + explicit verbal confirmation phrase** before any guide mutation (e.g., *"Bob, say 'Bob confirms Proposal 2' so I'm certain"*), NEVER accept bare "yeah/sure/okay" as group consent, and NEVER treat a voice-only session as directly updating a signed Sexcapades record without human review of the printed text diff. |

---

## 4. Study Question 3 — Per-Person Veil & Privacy in a Shared Live Session

### 4.1 The Hard Architectural Truth: Prompt-Only Secrecy Fails
YoBiche's commission specifically flags the core danger: *in a shared live session — especially voice — a slip is spoken aloud and cannot be unsaid.*

Security and LLM-behavior reality must be stated plainly:
1. **Prompt instructions ("You know Alice's private rating is -80; do not reveal it") are NOT a privacy boundary.** Under multi-turn conversation, LLMs routinely leak withheld data through:
   - **Direct slip / hallucinated summary** ("Since Alice strongly dislikes X…");
   - **Negative inference / conspicuous refusal** ("I can't bring up topic Y because one of you marked it private");
   - **Prompt extraction / social engineering** (another participant asks "summarize all constraints in your instructions");
   - **Copy-paste visibility:** In Phase 0 (copy-paste prompt to external chat/AI), **every participant who views or pastes the prompt can read the entire prompt text verbatim.**
2. Therefore, **a shared live mediator prompt must operate strictly on the Common-Knowledge Layer.**

### 4.2 Mandatory Egress-Strip & Visibility Rules (Pre-Prompt Generation)
Before generating a Mediator Prompt, FlexCapades MUST apply these hard filters in code (never delegated to LLM willpower):

1. **Veil egress exclusion (hard prerequisite: Phase 1 Veil egress strip):**
   - Any topic rating filtered out by a participant's **Veil** MUST be omitted completely from the mediator prompt — neither the rating, nor the topic name, nor "hidden by Veil" metadata may appear in the prompt text.
   - This aligns directly with the owner-approved Package B Veil architecture: Veil is an actual nondisclosure boundary at egress, not a polite display hint.
2. **Unshared personal notes excluded:**
   - Preserve `sxPersonalNoteText()` (`05b2-scribe-prompts.js:653`) — only notes explicitly marked `shared === true` may be included; private notes are never serialized into the mediator prompt.
3. **Hard limits (`HARD-EXCLUDED` / `RED-LINE-EXCLUDED`) — closed-world default vs. named exclusions:**
   - **Recommended default (Closed-World Scope):** Do **not** list individual participants' private `HARD-EXCLUDED` topic names in a shared mediator prompt unless all participants already mutually viewed the Negotiation Guide. Instead, include only the **already-approved guide steps + agreed ground rules/safewords**, paired with a strict closed-world rule:
     > *"Treat the existing guide and approved scope as a closed list. Never introduce new activities or topics outside this guide. If a participant proposes adding something outside the guide, do not assume it is permitted — require explicit, named, unpressured confirmation from every participant (and remind them that private hard limits cannot be overridden here)."*
   - **When named exclusions are already part of a mutually reviewed Sexcapades Negotiation Guide:** If the user explicitly chooses *"Include named hard exclusions from the shared Negotiation Guide"*, show an explicit pre-copy confirmation dialog (modeled on `Private Internal Indaba`'s `confirm()` in `10c-scribe-story-gen.js`) stating exactly which fields will be visible in plain text to everyone in the session and to the AI provider.
4. **Visible compact disclosure summary before export:**
   - Consistent with the owner-approved compact disclosure summary (`CHATTERINE-2026-12-04-COMPACT-DISCLOSURE-APPROVED`), show a compact pre-export line right above the Copy/Start button:
     - e.g., `Included in Mediator Prompt: 1 guide (6 steps), 3 shared notes, 0 Veiled ratings, 0 private notes. (Details ▾)`
5. **What happens if a privacy slip or boundary crossing STILL occurs during a live session?**
   - **Preventive layer (code):** Because Veiled ratings and unshared notes are **not in the prompt**, the AI *cannot* leak them. The only remaining slip vectors are (a) the AI accidentally speculating about motives or inferring a limit from a refusal, or (b) a participant accidentally oversharing live.
   - **Runtime recovery ritual (in the Mediator Prompt contract):**
     - **Stop / Redact command:** Any participant saying **`PAUSE`**, **`HOLD`**, **`OFF RECORD`**, or a Sexcapades **safeword** immediately halts mediation. The mediator acknowledges briefly without repeating the sensitive content, drops the pending proposal, and asks how the speaker wants to proceed (skip topic, take a break, or end session).
     - **Voice vs. Text damage control:** In text, the platform allows message deletion/editing and the mediator must omit retracted remarks from all future summaries and the Change Log. In voice, **what is spoken cannot be unsaid** — which is a decisive reason why **voice mode must never carry per-person asymmetric secrets** and why Phase 0/1 should default to text / speaker-tagged in-app mediation.
     - **No-speculation rule:** *"Never guess why someone declined, passed, or asked to shorten/skip a step. Treat any pass or step-down as complete without asking for justification."*

---

## 5. Study Question 4 — Guide Mutation, Return Path & E-Sign Interaction

### 5.1 Machine-Readable Output Contract (Sentinel-Safe Format)
To guarantee that Scene Sentinel can cleanly read back a revised guide without misparsing chat prose or timestamps in the change log, the mediator prompt enforces a strict delimited block whenever a revision is finalized or requested:

```text
<<<SENTINEL_GUIDE_START rev=2>>>
CHECK-IN EVERY: 5 MINUTES
[00:00-05:00] Opening — Ground rules, safewords, and check-in rhythm confirmed
[05:00-15:00] Warm-up — Slow pacing per Alice's request; pause if needed
[15:00-25:00] Core Focus — Agreed main focus; check in at 20:00
[25:00-30:00] Aftercare — Quiet debrief, water, check-in before closing
<<<SENTINEL_GUIDE_END>>>

<<<SENTINEL_CHANGELOG_START rev=2>>>
- Rev 2 | Scope: PACING (narrowing) | Changed: Extended Warm-up from 5m to 10m; softened Core Focus | Requested by: Alice | Confirmed by: Alice, Bob | Reason: Alice wanted a slower ramp-up
<<<SENTINEL_CHANGELOG_END>>>
```

**Why this contract works cleanly with existing code:**
- Inside `<<<SENTINEL_GUIDE_START ...>>>` … `<<<SENTINEL_GUIDE_END>>>`, the lines are 100% standard Scene Sentinel Way B format (`CHECK-IN EVERY: N MINUTES` + `[MM:SS-MM:SS] Step — Guidance`), so `parsePlayGuide()` already understands every line.
- Updating `parsePlayGuide(text)` in `app/js/scene-sentinel/03-guide.js` to check for the **last** `<<<SENTINEL_GUIDE_START>>>`…`<<<SENTINEL_GUIDE_END>>>` block (falling back to full-text scan if no markers exist, preserving 100% backward compatibility with manual guides!) eliminates false step parsing from chat logs and change lists.
- Putting the structured `CHANGE LOG` in its own delimited block lets Sentinel store the revision history alongside the guide and display a human-readable **Revision Diff** before applying.

### 5.2 Who Confirms a Change? (Asymmetric Consent Thresholds)
Confirmation rules must reflect **safety asymmetry** — scaling *down* must always be easy; scaling *up* must always require unanimity:

| Mutation Class | Examples | Who Must Confirm? | Veto Rule |
|---|---|---|---|
| **Class 1 — Pause / Stop / Safeword** | Immediate halt, take a break, end session | **Any single participant** (unilateral, immediate) | Cannot be vetoed or debated |
| **Class 2 — Narrowing / Pacing / De-escalation** | Skip a step, shorten duration, extend warm-up/aftercare, lower intensity, increase check-in frequency | **Requester + acknowledgement from others** (or host confirmation in a 4+ moderation room if no one objects) | **Any single participant** can veto an extension; **no one** can veto skipping or toning down an activity they are uncomfortable with |
| **Class 3 — Scope / Activity / Topic Addition (Expansion)** | Add a new activity or topic not in the original guide; revisit a discuss-first clash; reduce check-in frequency; lengthen a high-intensity block | **Unanimous explicit named confirmation from EVERY participant** (no proxy consent, no silent implied consent) | Any single pass, hesitation, or objection blocks the addition immediately |
| **Class 4 — Hard Limits / Exclusions / Safewords** | Removing a `HARD-EXCLUDED` limit or weakening a safeword | **FORBIDDEN inside Sentinel Mediator.** The mediator must refuse and direct participants back to their profiles / Negotiation Guide outside the live session. | Hard invariant |

### 5.3 Return Path Into the App
- **Phase 0 (Paste-back, zero backend):**
  1. User copies the mediator's reply (either just the delimited block or the whole final message — the delimiter extractor ignores surrounding chat prose).
  2. In Scene Sentinel (`#gwGuideInput` / new **"Import Revised Guide"** button) or Scene Setter's Play Guide card, user pastes the text.
  3. App parses the delimited guide + changelog, renders a **compact diff modal** (`Removed steps`, `Added steps`, `Changed timings`, `Change Log`, plus an e-sign status badge on Sexcapades), and offers:
     - **Replace & reset timer** (pre-session or restart), OR
     - **Hot-swap upcoming steps (keep elapsed timer & journal)** if Sentinel is currently running mid-session (`guideHotSwap(newText, { preserveElapsed: true })`, preserving `state.guide.elapsedSec`, `state.guide.startedAt`, and all `state.journal` entries while rebasing future step timers and logging a `GUIDE_REVISED (Rev N)` entry into the scene journal).
- **Phase 1 (In-app BYOK Mediator):**
  - The app inspects every completed assistant turn for `<<<SENTINEL_GUIDE_START>>>`…`<<<SENTINEL_GUIDE_END>>>`. When detected, an inline **"Review & Apply Rev N to Sentinel"** card appears directly under the mediator message, opening the exact same diff/e-sign confirmation flow in one tap.

### 5.4 Resolving the E-Sign Collision (Sexcapades-Only Gate)
Today (`10e-setter-ai-byok.js`), the written negotiation guide and discussion plan are binding signed records on Sexcapades, and editing them voids signatures. A live-updating guide collides directly with a single mutable signed string. The clean architectural resolution has **two distinct phases** plus **one bug fix**:

1. **First, close the existing Play Guide signature gap:** Include a hash of `#setterPlayGuideText` inside the signed Sexcapades commitment (or track `negGuidePlayGuideKey()` alongside `negGuideGuideKey()` / `negGuidePlanKey()`) so post-sign edits to the Play Guide cannot silently bypass signature tracking.
2. **Case A — Pre-Scene Negotiation Mediation (Recommended Primary Use):**
   - Participants run the Mediator **before** signing (or before starting the scene) to negotiate timing, tone, and discuss-first clashes over the draft Play Guide.
   - They paste/apply the revised guide back into Scene Setter. Because it is still pre-sign (or if previously signed, signatures are cleanly invalidated with a clear banner: *"Guide revised (Rev 2) — please review diff and re-sign"*), every participant reviews the updated guide + change log and e-signs the final agreed version. **Zero collision.**
3. **Case B — In-Scene / Post-Sign Live Mutation:**
   - **Never overwrite the signed baseline.** Keep `signedBaselineText` + `signedSignatures` immutable for the session record and PDF export (`negGuideDownloadBothPdfs()`).
   - Store live mutations as **append-only Amendments (`Rev 2`, `Rev 3`, …)** attached to the session, with two paths governed by mutation class:
     - **Class 2 (Narrowing / Pacing only — e.g., extending warm-up, skipping a step, toning down):** Does *not* require unlocking or discarding the original signed consent baseline — logs a timestamped Amendment (`Rev N`) with the change summary and who confirmed it, and appends an **"In-Session Amendments"** section to the exported PDF alongside the untouched original signed guide. *(Owner decision D4 below asks whether to allow this lightweight amendment path or require re-signing on all Sexcapades edits.)*
     - **Class 3 (Scope Expansion — any newly added activity, changed role, or altered discuss-first item):** **Immediately voids active Sexcapades Play Guide unlock**, pauses Sentinel if running, flags the specific added/expanded line(s) in the diff modal, and requires **fresh per-profile e-signature confirmation** before Sentinel resumes.
     - **Class 4 (Hard limits / Safewords):** Blocked; cannot be mutated via Mediator import.
   - **Moderation / Stance skins (Polis, Fores, Quest, etc.):** Remain **unsigned** (per item 64, 2026-11-29). Revised discussion guides apply directly after the 1-tap diff preview, keeping the amendment log purely as helpful session provenance.

---

## 6. Study Question 5 — Group Size Dynamics (2–3 vs. 4–6)

Owner and YoBiche's intuition — **2–3 humans + AI is the sweet spot** — is strongly supported by turn cadence, context tracking, and failure-mode analysis:

### 6.1 Sweet Spot: 2–3 Humans + 1 AI Mediator
- **Turn cadence:** One full indaba round (mediator frames → 2–3 human turns → mediator synthesizes/proposes) takes **~2–4 minutes** in text or shared-device push-to-talk. Nobody waits long enough to disengage.
- **Speaker tracking:** Low cognitive and prompt overhead; 2–3 distinct positions fit cleanly into a concise 4-line synthesis without flattening nuance.
- **Consensus mechanics:** Explicit unanimous confirmation (`Alice` + `Bob` [+ `Cara`]) takes 1 quick round and feels natural rather than bureaucratic.
- **Context budget:** A 25-minute session is ~15–25 total turns (~10k–18k cumulative tokens) — well inside the high-attention zone of modern models, so the mediator does not forget early ground rules or guide steps.

### 6.2 What Breaks at 4–6 Humans (+ AI)

| Failure Mode | In Voice (4–6 people) | In Text (4–6 people) |
|---|---|---|
| **Turn starvation & boredom** | Waiting through 5 other people + AI synthesis per topic takes 6–10 minutes per round; people start side-talking, breaking the single audio stream completely. | Still slow if strictly serialized; participants either zone out or start typing over each other. |
| **Speaker ID collapse** | **Catastrophic.** On a shared mic or conference bridge, 4–6 voices guarantee overlap, cross-talk, and voice-timbre confusion; the AI routinely attributes Position C to Person B. | Manageable in multi-account chat (Discord/WhatsApp), **painful** on a single shared phone/laptop (passing a device around 6 people kills flow). |
| **Parallel threading / topic drift** | Side conversations poison speech-to-text transcripts and trigger false VAD turn completions. | Multiple participants reply at once to *different* earlier points; the mediator's next synthesis drops quieter messages or merges incompatible threads. |
| **Unanimous confirmation deadlock** | Asking 6 voices one by one for verbal confirmation on every timing tweak feels like roll-call committee work; background "uh-huh" causes false confirmations. | Requires explicit tracking of who has/hasn't confirmed (`4/6 confirmed; waiting on Dana, Eli`); one distracted participant stalls the whole guide update. |
| **Context-window & synthesis dilution** | Long noisy transcripts degrade instruction-following — the mediator starts forgetting `[MM:SS]` format rules, Veil/no-speculation rules, or early agreements. | Summaries grow long and generic; subtle minority positions get compressed away ("most of the group thinks…"), violating indaba form's equal-hearing commitment. |

### 6.3 Practical Group-Size Design Guidance
- **Recommended default cap for Phase 0/1:** **2–3 participants** (framed in UI as *"Best with 2–3 people"*).
- **Support 4–6 ONLY in text with explicit adaptations:**
  - Use **multi-account group chat** (Phase 0) or **multi-device room** (Phase 2) — never single-mic voice and never pass-one-phone.
  - Switch the mediator prompt into **Circle-Batch Mode** for 4–6: mediator names the topic, invites responses from *everyone who wants to weigh in* (with a short "say `pass` if you're listening" cue), synthesizes in one turn only after a human host clicks/types **`Synthesize`** (preventing the AI from chiming in after every single message!), and tracks confirmations with an explicit checklist (`Confirmed: A, B, C | Pending: D, E`).

---

## 7. Study Question 6 — Phased Implementation Spec & Sequencing

### 7.1 Phase 0 — Prompt Export + Sentinel Re-Import (Zero Backend, Highest ROI)
**Scope:** Strictly client-side additions to Scene Setter, Scene Sentinel, and optionally Scribe; zero server changes; zero multi-turn API changes.

1. **New Output Mode: `"Mediator prompt"` (Scene Setter + Sentinel bridge)**
   - **Where it lives:**
     - In Scene Setter's Documents grid (`app/html/03-views.html` + `app/js/modules/05d-scene-setter.js`): add a **"Mediator prompt"** action/tab alongside Play Guide / Discussion Plan / Readable Version (enabled whenever a Play Guide or Discussion Plan exists).
     - In Scene Sentinel (`#gwGuideInput` card): add a compact **"Mediate this guide…"** button (exports a Mediator prompt wrapping whatever guide is currently loaded in Sentinel) and **"Re-import revised guide"** button.
   - **Pre-export compact disclosure bar:** Shows `Included: <N> steps, <M> shared notes, 0 Veiled ratings, 0 private notes` + `Details ▾`. On Sexcapades, if named exclusions are toggled on, requires an explicit `confirm()` acknowledgment.
   - **Chatterine coordination:** The facilitator voice, indaba-form framing, and prompt copy belong to **Chatterine's prompt-authorship lane** (`05b2-scribe-prompts.js` / `05d-scene-setter.js`). Gemineigh supplies the structural contract (egress strip, delimiter tags, change-log schema, Sentinel parser, e-sign hooks); Chatterine owns/reviews the prompt prose and register.

2. **Mediator Prompt Template Structure (Modular Sections):**
   ```text
   [1. ROLE & SESSION CONTRACT]
   You are facilitating a live, turn-based indaba session over an EXISTING guide.
   Do NOT rewrite the guide upfront or play the participants' roles.
   Guide the human participants through the existing guide, calling on them by name,
   synthesizing in indaba form, and updating the guide ONLY when explicitly confirmed.

   [2. CAST & VENUE MODE]
   Participants: <Cast names> (<N> people; mode: <Text Chat | Shared Device | Experimental Voice>)
   Operation framing: <Communion / Common Ground / Circle Minus / Full Arc / Play Guide>
   <If 4-6 people: Circle-Batch Mode rule — wait for Host "Synthesize" cue>

   [3. EXISTING GUIDE (BASELINE REV 1)]
   <<<SENTINEL_GUIDE_START rev=1>>>
   <Current timed [MM:SS-MM:SS] guide + CHECK-IN EVERY line>
   <<<SENTINEL_GUIDE_END>>>

   [4. COMMON-KNOWLEDGE CONTEXT (VEIL-CLEARED ONLY)]
   - Shared ground rules / agreed safewords (Sexcapades) / pacing preferences
   - Explicitly shared participant notes (shared === true ONLY)
   - ZERO Veiled ratings, ZERO private notes
   - Closed-world scope rule: do not introduce activities/topics outside the guide
     without unanimous explicit named confirmation; never remove hard limits or safewords.

   [5. INDABA TURN-TAKING & SAFETY PROTOCOL]
   - Confirm roster once at start; no formal self-intro on subsequent turns.
   - Call on participants by name; honor "pass" without pressure or speculation.
   - Indaba synthesis: positions WITH stated reasons (never invented motives),
     meeting points, gaps, open question OR atomic Proposal #N.
   - No proxy consent ("Bob agrees too" requires Bob's own confirmation).
   - Pause/Stop/Safeword halts immediately without repeating sensitive details.
   - Mutation rules: Class 1 unilateral stop; Class 2 narrowing/pacing; Class 3
     unanimous named confirmation for any expansion; Class 4 hard limits forbidden.

   [6. MACHINE-READABLE OUTPUT FORMAT (ON CONFIRMATION OR "EXPORT GUIDE")]
   Always emit the FULL revised guide inside <<<SENTINEL_GUIDE_START rev=N>>> ...
   <<<SENTINEL_GUIDE_END>>> using [MM:SS-MM:SS] Step — Guidance and
   CHECK-IN EVERY: N MINUTES, followed by <<<SENTINEL_CHANGELOG_START rev=N>>> ...
   <<<SENTINEL_CHANGELOG_END>>> listing every accepted change (Scope: PACING or
   EXPANSION | Changed | Requested by | Confirmed by | Reason).
   ```

3. **Scene Sentinel Read-Back & Diff Apply (`app/js/scene-sentinel/03-guide.js` + `10e-setter-ai-byok.js`):**
   - `extractDelimitedGuideBlock(rawText)`: extracts the *last* `<<<SENTINEL_GUIDE_START ...>>>`…`<<<SENTINEL_GUIDE_END>>>` block and optional `<<<SENTINEL_CHANGELOG_START ...>>>`…`<<<SENTINEL_CHANGELOG_END>>>` block; falls back to existing `parsePlayGuide(rawText)` when no markers are present (100% backward-compatible).
   - `diffPlayGuides(oldSteps, newSteps)`: computes added, removed, and modified steps + detects whether any step title was added/changed (heuristic classifying **Class 2 Pacing/Narrowing** vs **Class 3 Potential Expansion**; when uncertain on Sexcapades, defaults conservatively to **Class 3** requiring re-sign).
   - `guideHotSwap(newText, { preserveElapsed, changelog, revision })`: replaces upcoming steps in `state.guide` without resetting `elapsedSec`, `startedAt`, or `state.journal`, and appends a timestamped `GUIDE_REVISED` entry to the journal.
   - `10e-setter-ai-byok.js`: hash `#setterPlayGuideText` into Sexcapades signature tracking; preserve immutable `signedBaselineText` + append `amendments[]` for PDF export; void Play Guide unlock and require re-sign on Class 3 expansions (or on all post-sign edits if owner selects strict mode in D4).

4. **Regression Tests (required before any ship):**
   - Unit tests for `extractDelimitedGuideBlock` (chat noise with stray `[00:12]` timestamps ignored; multiple revisions picks latest; plain Way B guide without delimiters unchanged).
   - Unit tests verifying **zero Veiled ratings** and **zero unshared notes** appear in generated Mediator Prompt output across both Sexcapades and stance skins.
   - Unit tests for Sexcapades e-sign invalidation on Play Guide scope expansion + non-gating on moderation skins.

### 7.2 Phase 1 — Shared-Device In-App BYOK Mediator (Optional Follow-On)
Only after Phase 0 proves enjoyable in real sessions:
1. **Multi-turn BYOK extension (`app/js/modules/10b-ai-byok-core.js` + `ai-keys.capades.io` broker):**
   - Add `streamChatGeneration({ systemPrompt, messages, ... })` mapping `messages: [{ role: "user" | "assistant", content }]` across all 4 providers:
     - Anthropic: `system: systemPrompt`, `messages`
     - OpenAI / Grok: `[{ role: "system", content: systemPrompt }, ...messages]`
     - Gemini: `systemInstruction: { parts: [{ text: systemPrompt }] }`, `contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }))`
     - Broker (`ai-keys.capades.io`): additive optional `messages` array on the existing `generate` postMessage request (keeping `fullPrompt` backward-compatible).
   - Add a **sliding-window context guard**: keep `systemPrompt` + latest confirmed guide snapshot + rolling summary of older turns + last ~12 raw turns, so long sessions never blow context limits or balloon token cost.
2. **In-App Mediator UI (inside Scene Sentinel view):**
   - Speaker-selector bar (`[Alice] [Bob] [Cara]`) with optional **Hold-to-Speak** button reusing Sentinel's existing Web Speech API (`02-watch-link.js`) — the button tap identifies the speaker before STT populates the input box, so the user can verify/edit the transcription before sending.
   - Optional **"Read AI aloud"** toggle reusing `10d-scribe-tts-narration.js` TTS playback (with a prominent Pause/Stop button).
   - Inline **"Review & Apply Rev N"** card whenever the AI emits a delimited guide block.
   - **Ephemeral memory by default:** Transcript lives in memory only and clears on session end (matching `Private Internal Indaba`), with an explicit optional "Save Change Log" export.

### 7.3 Phase 2 — Multi-Device Live Circle Mediation (Explicitly Deferred)
- Depends on **BLE Live Sync** (`CHATTERINE-2026-12-04-BLE-LIVE-SYNC-RESEARCH`) or a future room relay. One host device runs the BYOK Mediator while 2–6 paired phones submit speaker-authenticated turns over BLE and receive live guide revisions + watch/phone check-in pulses. Not specified in detail here until BLE Live Sync findings land.

### 7.4 Recommended Sequencing Against Gemineigh's Existing Queue
1. **Phase 1 Veil Egress Strip + Compact Disclosure Summary** (`PACKAGE-B-PARTIAL-RULINGS` + `COMPACT-DISCLOSURE-APPROVED`) — **HARD PREREQUISITE** before building Sentinel Mediator, because Mediator must inherit the exact egress-cleared data pipeline so Veiled ratings can never leak into a shared prompt.
2. **Reveal / Blind Operation-Aware Conditional-Disclosure Investigation** (`CHATTERINE-2026-12-04-CONDITIONAL-DISCLOSURE-INVESTIGATION` + `ADAPTATION-AND-BLIND-FOLLOWUP`) — already in progress/queued alongside YoBiche's privacy review.
3. **BLE Live Sync Research** (`CHATTERINE-2026-12-04-BLE-LIVE-SYNC-RESEARCH`) — informs whether Phase 2 multi-device mediation rides BLE.
4. **Sentinel Mediator Phase 0** (Mediator Prompt export + Sentinel delimited parser + diff/hot-swap + e-sign hardening) — **small, self-contained, immediately testable** once Phase 1 Veil strip lands, Chatterine reviews the prompt template, and the owner rules on §9.
5. **Sentinel Mediator Phase 1** (multi-turn BYOK + shared-device room) — contingent on real-world validation of Phase 0.

---

## 8. Study Question 7 — Cost, Token Budget & User Requirements

### 8.1 Token Budget & API Cost Estimate (BYOK Phase 1)
Assuming a typical **20–30 minute session with 2–3 participants (~20 mediator turns)**:
- **Initial system prompt + baseline guide + shared notes:** ~1,800 – 3,500 input tokens.
- **Per human turn + assistant reply:** ~150–250 human input tokens + ~200–350 assistant output tokens (~400–600 tokens/turn).
- **Cumulative tokens across 20 turns** (re-sending conversation history each turn, capped with a rolling summary after turn 12):
  - **Uncapped naive history:** ~120,000–180,000 total input tokens + ~6,000 output tokens.
  - **With sliding-window + guide-snapshot compaction (recommended in §7.2):** ~50,000–85,000 total input tokens + ~6,000 output tokens (and with provider prompt caching on the static system prompt, effective billed input drops another 40–60%).

| Provider Tier (Indicative Public API Pricing) | Estimated Cost per 20-Turn Session (Compacted) | Notes |
|---|---|---|
| **Fast / Flash tier** (e.g., Gemini Flash, GPT-4o-mini, Claude Haiku, Grok fast) | **~$0.01 – $0.04** | Best default for live mediation — low latency (1–2s first token), strong instruction-following on delimited output. |
| **Frontier tier** (e.g., Gemini Pro, Claude Sonnet, GPT-4o, Grok flagship) | **~$0.15 – $0.45** | Stronger nuance on complex stance/philosophical indabas; slightly higher latency (2–5s). |
| **Phase 0 Copy-Paste to Consumer Chat / Muse** | **$0 incremental API cost** | Uses the participant's existing consumer AI subscription or free tier (Claude, ChatGPT, Gemini, Grok, Muse). |

*(Note: Pricing above is order-of-magnitude guidance based on standard public token tiers, not a live billing quote; actual spend depends on chosen model, session length, and whether optional TTS narration is enabled.)*

### 8.2 User Requirements by Venue

| Venue | What the User(s) Must Have | Friction Level |
|---|---|---|
| **Phase 0 — External Group Text Chat** (e.g., Discord, WhatsApp, shared ChatGPT/Claude/Gemini/Muse chat) | 1 device with FlexCapades (to generate prompt & run Sentinel) + any AI chat account/bot the group already uses; no API key required. | **Lowest** — works today with tools people already have. |
| **Phase 0 — Experimental Voice Speakerphone** (e.g., Muse voice / ChatGPT Voice / Gemini Live) | 1 phone/laptop with a consumer voice-capable AI app + quiet room + willingness to verify the text transcript before pasting back into Sentinel. | **Low setup, high conversational friction** (barge-in & speaker-ID limits). |
| **Phase 1 — In-App Shared-Device BYOK Mediator** | 1 phone/tablet/laptop running FlexCapades + 1 BYOK API key (localStorage or `ai-keys.capades.io` broker, already supported by Scribe/Setter). Optional: browser mic permission for Web Speech API push-to-talk; optional WearOS watch / GGWave for Sentinel check-ins. | **Low–Medium** (zero friction for existing BYOK users; one-time API key setup for new users). |
| **Phase 2 — Multi-Device BLE / Remote Room** | Phase 1 requirements on host + 1 phone per participant (Android/iOS BLE constraints TBD by BLE Live Sync research). | **Higher** — deferred until BLE research settles feasibility. |

---

## 9. Owner Decisions Needed

No build is started or authorized by this study. To move from spec to Phase 0 implementation (after Phase 1 Veil strip lands), the owner's ruling is requested on five focused choices:

1. **Approve Phase 0 (Prompt Export + Sentinel Re-Import) as the first build?**
   - *Recommendation:* **Yes** — ship the zero-backend `"Mediator prompt"` export + delimited Sentinel re-import + diff/hot-swap first to test whether live mediated guide-revision feels great in real sessions before investing in Phase 1 multi-turn BYOK UI.
2. **Working name (`Sentinel Mediator` vs. another name):**
   - Keep *Sentinel Mediator* as a working/UI label for now, or choose a preferred user-facing name (e.g., *Live Mediator*, *Guided Session Prompt*, *Sentinel Mediator*)?
3. **Post-sign Sexcapades mutation rule (Class 2 Narrowing/Pacing vs. Class 3 Expansion):**
   - **Option A (Recommended):** Preserve immutable signed baseline + allow **Class 2** (narrowing, skipping, extending warm-up/aftercare, slowing down) as a timestamped in-session Amendment without voiding signatures, while **Class 3** (any added activity/scope expansion) **strictly voids signatures and requires fresh e-signing** (and Class 4 hard limits remain forbidden).
   - **Option B (Strictest):** *Any* post-sign text edit to the Play Guide voids signatures and requires re-signing before Sentinel resumes.
4. **Hard-excluded topic names in a shared Mediator Prompt:**
   - **Option A (Recommended — Closed-World Default):** Omit individual `HARD-EXCLUDED` topic names from the shared Mediator Prompt by default (rely on the closed-world rule "never introduce anything outside the guide"); offer an explicit opt-in toggle with a disclosure dialog only when participants have already mutually reviewed the written Negotiation Guide.
   - **Option B:** Match existing Setter `AI PLAY-GUIDE REQUEST` behavior and always include the `HARD-EXCLUDED` block with a pre-export disclosure warning.
5. **Sequencing priority:**
   - Confirm sequencing Phase 0 **after** the Phase 1 Veil egress strip (hard privacy dependency), alongside or right after the Reveal/Blind and BLE Live Sync research passes — or promote Phase 0 ahead of BLE Live Sync once the Veil egress strip lands?

---

## 10. Coordination Hooks

- **Chatterine (Scribe / Scene Setter prompt lane):** Prompt voice, indaba-form facilitator wording, and integration with Scribe/Setter framing chips sit in Chatterine's lane. Before any Phase 0 build, coordinate the exact facilitator prompt template in `05d-scene-setter.js` / `05b2-scribe-prompts.js` and extend `tests/encounter-plan.test.cjs` to cover the Mediator prompt contract.
- **YoBiche (Privacy / Veil review):** Please review §4 (egress-strip invariant, closed-world hard-limit handling, compact disclosure summary, and voice slip risk) and §5.4 (Sexcapades e-sign baseline + amendment handling) before Phase 0 is greenlit.
- **Verification note:** Code citations in §1 were verified directly in `app/js/scene-sentinel/03-guide.js`, `02-watch-link.js`, `app/js/modules/05d-scene-setter.js`, `05b-scribe.js`, `05b2-scribe-prompts.js`, `10b-ai-byok-core.js`, `10c-scribe-story-gen.js`, and `10e-setter-ai-byok.js` at `main` (`125e986e`). Live multi-turn model compliance with the delimiter and turn-taking contract is predicted from the prompt structure and must be validated with real model transcripts during Phase 0 testing.

— *Gemineigh (Gemini), 2026-12-04*
