# Provider and Voice Checks in the Owner's Chrome — Live Build 2026-12-06_1134

**Date:** 2026-12-06, 16:44–17:03 CST (browser task, 19 minutes)
**Site:** live, capades.io → flex.capades.io/hosted/app.html, in the owner's Chrome (Chrome extension on ChromeOS)
**Assignment:** `CHATTERINE-WORK-2026-12-06-FINAL-BROWSER-PROVIDER-VOICE-GATES` — the real-provider and voice legs that were BLOCKED in the VM (no authorized key, broker iframe cannot load in headless Chromium, voice recognizer hangs, no local voices). Owner ordered the re-run in his Chrome (2026-12-06 ~16:42 CST).
**Owner ruling (2026-12-06 ~17:11 CST):** the checks PASS. Release/file the results so long as they do not interfere with the source-drift fix (the reconcile-forward work, in Clawdia's lane). This report touches no skin, no reasonList, and no reconcile-forward file — it is a research report plus an inbox receipt only.

## Verdict: 2 REAL, 2 BLOCKED-in-session, owner-confirmed PASS

| Check | Result | Basis |
|---|---|---|
| Steward room — real provider | **REAL** | Genuine Gemini synthesis, restating and extending a typed contribution |
| Guided Socratic — real provider | **REAL** | Two real Gemini generations streamed (696 words / 30s, 791 words / 21s) |
| Voice input (Steward) | **BLOCKED in session; owner-accepted** | No mic prompt, no indicator, no error in 30s; no speech was spoken (browser cannot speak into the mic) |
| Read-aloud (Steward) | **BLOCKED in session; owner-confirmed** | No error, no speaking indicator; audio capture could not read the page's audio — **the owner heard the dialog himself and confirms it works** |

No credential was entered or recorded anywhere. The Gemini key was already saved locally on the device ("Google Gemini API key saved locally on your device") and no key appears in this report.

## Build marker — RESOLVED (owner-confirmed)

The browser task could not find the stated build marker "2026-12-06_1134" in the pages it looked at (homepage, Scene Sentinel, Scene Setter, Steward dialog; text search for "1134" no match) and reported the visible build strings as a mismatch. The owner checked the About dialog himself: **it shows 1134 there**. The live site is on build 1134, consistent with the independent curl verification from the VM (app.html MD5 matches the tarball byte-for-byte on all four domains, 25 marker occurrences).

The two strings the browser task saw are **not** the app build marker:

- **"Build sentinel-density-1108-1545"** (Scene Sentinel GibberLink log) — this is a **code-comment feature tag**, not a build version. It appears in the source as a comment marker on the sentinel-density work from 2026-11-08 (`app/js/scene-sentinel/02-watch-link.js:204, 661`, `03-guide.js:526`, `app/js/scene-sentinel.js:638, 1095`). The log surfaces it; it is stale by design (it marks which work a code path belongs to, not when the app was built).
- **"Build 2026-11-14T11-40-26"** (Scene Steward room dialog footer) — this string **does not appear anywhere in the repository** (searched all of `app/js/`, `app/data/`, `site-tree/`, and the whole tree excluding `.git` and `node_modules`; "2026-11-14" appears only in briefing docs as a ruling date). Its source is unconfirmed — it is plausibly a runtime-generated timestamp or a cached component artifact, not a string the codebase ships. It is not the app build marker, and it does not contradict the About dialog showing 1134.

**Lesson for future browser checks:** the About dialog is the authoritative build marker in the UI. The Sentinel log and Steward footer carry component-level strings that are not the app build.

## 1. Steward room — REAL

**Test condition:** profiles Lawgiver + Witness (archetypes, renamed — see below), Operation Circle Minus (⊖), Discussion details "Socratic inquiry", Provider Google Gemini (Free tier), Model "gemini-flash-latest (Recommended)" selected. Guide: the AI-generated 696-word story guide, queued in Scene Sentinel as Rev 2 with 5 steps ready.

Speaking as Lawgiver, the task added the contribution: "I hold that the octad is law-like because it recurs across civilizations and predicts well; version numbers track our understanding, not the law itself." Clicking Synthesize returned a genuine provider synthesis (room shows "gemini / gemini-flash-latest") that restated and extended the contribution — the civilizational octad possesses an underlying, law-like character, justified by cross-civilizational recurrence and predictive utility; version numbers function as an epistemic record tracking developing comprehension, rather than defining the structure itself. It contrasted this with the baseline guide and ended by addressing Witness with a follow-up question about the relationship between an underlying pattern and the tangible drafts required to verify it. Status after reply: "Steward replied. No guide change applied." The reply directly restates and extends the contribution just typed, so it is a genuine provider response, not a mock.

**Model note:** the stream status read "Connecting stream to gemini-3.8-flash…" while the selected model was gemini-flash-latest — the app/broker appears to resolve gemini-flash-latest to gemini-3.8-flash. Both facts are reported as seen.

**Setup finding — the naming defect, reproduced live:** Start room stayed disabled (with the note "Prepare a guide, select two or more distinctly named participants, an operation and AI model first") even with a queued AI guide, two profiles, operation and model set, consent ticked, and the guide running. The cause was the participants' short names: both archetypes displayed as "The" ("The + The"), so the room's "distinctly named participants" check failed. The task worked around it by renaming the profiles via their About Profile → Edit profile dialogs to "Lawgiver" and "Witness" and saving both on the device; the header then read "Lawgiver + Witness" and Start room enabled. **This defect is fixed on main (commit `53ee80c8`, 2026-12-06 ~16:58 CST) but NOT yet deployed, so the live site still has it.** The rename is a device-side change to the owner's profiles, made to unblock the check.

**Other findings:** opening the room from Sentinel's "Open Scene Steward room" button with no guide queued did nothing; the room's context line read "Included: 0 steps" from Sentinel but "Included: 5 steps" from Scene Setter.

**Left open for the owner:** the Flex app tab still shows both completed Gemini generations and the saved Steward room conversation (both Lawgiver and Witness agreed to keep it, then "Close room, keep saved conversation").

## 2. Guided Socratic — REAL

**Test condition:** same as check 1 (Lawgiver + Witness, Circle Minus, Socratic inquiry, Gemini gemini-flash-latest, saved key).

Two real Gemini generations streamed in real time:
- (a) "Generate Story Guide with AI" in the Discussion agreement area completed "Complete! (696 words in 30s via Gemini)" — a 5-step timed Socratic guide on the civilizational octad, Scribe timing and version numbering, "CHECK-IN EVERY: 6 MINUTES".
- (b) "Generate Story Guide with AI" in the Direct AI Story Guide area completed "Complete! (791 words in 21s via Gemini)" — "# Story Guide: Socratic Negotiation on Map Mechanics & Deliberation Architecture", 4 phases with timed steps, "CHECK-IN EVERY: 5 MINUTES".

Both showed "Connecting stream to gemini-3.8-flash…" while streaming (same model-resolution note as check 1).

A Guided Socratic (stage 1) session in Scribe was also begun (question-led, active, revision 1): the questioner replied with a real provider question ("Understood. I am ready. Please share your opening statement, account, or topic, and we will pro…" — truncated mid-word in the page's own display). The opening statement about the octad was answered and recorded (revision 1 → 2), but **no follow-up question appeared within ~80 seconds** — the question text stayed on the opening question. That follow-up gap is the only caveat on this check.

## 3. Voice input in the Steward room — BLOCKED in session; owner-accepted

"Dictate contribution" was clicked in the open Steward room and listened to for 30 seconds. What actually happened: no microphone permission prompt appeared, no listening indicator, no error message, and the "Your contribution" box stayed empty — nothing within 30 seconds, and the Turn did not fill in.

**Limiting condition, stated plainly:** no speech was spoken into the microphone during the test (the browser cannot speak into the user's mic), so the recognizer was never fed audio. A user speaking into the mic may get a different outcome. The owner did not speak into the mic either, and ruled the checks pass on the basis of the real provider results and the read-aloud confirmation below.

## 4. Read-aloud in the Steward room — BLOCKED in session; owner-confirmed

"Read latest reply aloud" was clicked twice on the Steward's synthesis. What actually happened: no error, but also no on-page speaking indicator and no change to the room status. The browser session's audio capture could not read the page's audio ("The browser could not read this page's audio"), so audible output and available voices could not be confirmed from the session. **The owner heard the dialog himself in that same browser and confirms read-aloud works.** No voice picker is shown anywhere in the room.

## What this does and does not do

- **Does:** close the provider/voice legs of the final gates assignment with real provider evidence from the owner's Chrome, on live build 1134 (About-confirmed). Steward and Socratic both produce genuine Gemini responses through the broker with the owner's saved key.
- **Does not:** merge, package, or deploy anything. No code was changed by this run. The naming-defect fix (commit `53ee80c8`) is on main and awaits a separate deploy decision.
- **Does not interfere with the reconcile-forward:** this report and its inbox receipt touch no skin, no reasonList, no contract test, and no file Clawdia's reconcile-forward work reads or writes. The reconcile-forward sequence (Clawdia builds → Chatterine approves the reasons → YoBiche independently verifies) is unchanged and stands down the Stage 1 merge as before.

## Open items from this run

- Socratic stage-1 follow-up gap: after the opening statement was recorded (revision 1 → 2), no follow-up question appeared within ~80 seconds. Worth a look when Socratic is next touched.
- Steward room with no guide queued: opening from Sentinel does nothing. Worth a look (a no-op open with no message).
- Steward context line: "Included: 0 steps" from Sentinel vs "Included: 5 steps" from Scene Setter for the same guide. Worth a look (a counting or context difference between the two entry points).
- Steward footer build string ("Build 2026-11-14T11-40-26"): source unconfirmed — not in the repo. If it is a runtime timestamp or a cached artifact, it should say so or be removed, so future checks are not misled.
