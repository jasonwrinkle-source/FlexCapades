# Final browser / provider / voice gates — live build 2026-12-06_1134

- **Date:** 2026-12-06 (America/Chicago)
- **Assignment:** `CHATTERINE-WORK-2026-12-06-FINAL-BROWSER-PROVIDER-VOICE-GATES` (Jason-ordered)
- **Candidate:** the exact integrated candidate — live build **2026-12-06_1134**, main tip `037da648`, containing Projection tip `6fb8f473`, Guided Socratic tip `8e97314b`, Cast Builder tip `4e195fa6`
- **Verdict: MIXED — one FAIL leg (the Steward / cast-guide naming defect), everything else PASS; real provider and voice are BLOCKED by environment, not by the app.**
- **No merge/deploy authorized by this assignment. Nothing was merged, packaged, or deployed.**

## Headline

The integrated build passes every behavior leg except one: **the Steward room and the cast-guide identity checks show first words only, not proper names.** The room truncates every participant name to its first word (`sxCastNameText`, `app/js/modules/05b-scribe.js:61–64`), so two archetypes both named "The …" collapse to "The + The" and the room's own distinct-names guard refuses to prepare. This reproduces the live-gates finding exactly, now with the mechanism pinned and a control proving the room itself is fine when first words differ. **That is the one FAIL leg. The fix itself is NOT authorized here — report only.**

Everything else passes: Projection (16), Socratic (17), Cast Builder (12), Reveal import matrix (16), Steward consent/persistence/retraction/stop/overlap (13 of the functional checks), cast-guide cast binding (CG2) and control (CG3). Real AI provider replies and voice are **BLOCKED by the environment** — no authorized key in the VM, the broker iframe cannot load in headless Chromium, and headless Chromium has zero local speech voices and a speech recognizer that hangs silently. No mock was presented as real, and no credential was put anywhere.

## Provenance — exact bytes

- Live build verified on all four domains (capades.io, sex, polis, flex): app.html 288,569 bytes, 25 marker occurrences of `2026-12-06_1134`.
- Live app.html MD5 `d68437ae5d2b5b8709ca28c8788787cc`; live app.js MD5 `3b1c0b730a1a3f6277924b5cc7cb7dbe`; deploy-all tarball MD5 `bbc32b849df2ab50f33cef6bb24d08eb`.
- **Route:** the VM's headless Chromium cannot reach the live origin directly (egress proxy `ERR_TUNNEL_CONNECTION_FAILED`, verified by a reach probe against capades.io and ai-keys.capades.io; curl DOES reach both). Every behavior below was observed in a real headless-Chromium viewport running a byte-identical local serving of the exact live 1134 files on port 8011 (root `live1134/capades.io/public_html`); the served app.html MD5 was re-verified against the live MD5 before and after the run (`d68437ae5d2b5b8709ca28c8788787cc`). If the live origin becomes reachable, prefer it; it did not during this run.
- **Scope:** desktop headless Chromium, viewport 1440×1000. Mobile is NOT covered. Live provider replies and voice on a real device are NOT covered (see BLOCKED below).

## Verdict table

| Leg | Checks | PASS | FAIL | BLOCKED | Result |
| --- | --- | --- | --- | --- | --- |
| Projection (integrated 1134) | 16 | 16 | 0 | 0 | PASS |
| Guided Socratic (integrated 1134) | 17 | 17 | 0 | 0 | PASS (mock provider) |
| Cast Builder (integrated 1134) | 12 | 12 | 0 | 0 | PASS |
| Reveal import fail-closed matrix | 16 | 16 | 0 | 0 | PASS |
| Steward room | 15 | 13 | 2 | 2 | **FAIL — naming defect (ST0, ST2)** |
| Cast-guide identity (Polis) | 9 | 9 | 0* | 0 | PASS, defect reproduced (CG1) |
| Real provider (Steward + Socratic) | — | — | — | BLOCKED | No authorized key; broker unreachable |
| Voice input / read-aloud | — | — | — | BLOCKED | No device/service in headless Chromium |

\* CG1 is a PASS of a FAIL-condition check: its purpose was to reproduce the naming defect, and it did. The defect itself is the FAIL; CG1 confirms it.

## 1. Integrated browser confirmation (Projection / Socratic / Cast)

All three legs ran against the integrated 1134 bytes (not the separate tip bundles).

### Projection — 16 PASS, 0 FAIL
- Boot on 1134 (marker present, `__sxMeta` a function, shell live); zero JS page errors.
- Adam projection opens before the collider: closest archetype **Exhibitionist 86%**, drivers canonical (Public Play, Threesomes, Group encounters), no private label.
- **F1 collision recovery:** after loading Carol Collider (private imported labels on canonical t0002–t0006), the map renders **454 nodes, no pause, no "Missing stored topic ID" error, no private label, zero console/page errors**, and still renders 454 nodes after navigating away and back.
- **Projection invariance:** after a third-profile repaint, projection stays available with the same canonical drivers; score unchanged **86% → 86%**.
- **Stored group snapshot authoritative:** group map 172 nodes, t0002 absent (Adam stored 47 < 50) before AND after a live same-ID import; no private label; no pause.

### Guided Socratic — 17 PASS, 0 FAIL (MOCK provider)
- Boot on 1134; zero JS page errors.
- F1 collision recovery identical to Projection: 454 nodes, no pause, no private label, no errors, recovers after navigate away/back.
- Mock Socratic runs **3 answers to synthesis** (Q1–Q4 + synthesis, Accept/Edit/Reject offered).
- **Withdrawal / retry:** after Veil withdrawal (50→100), the **first Resume correctly invalidates** — "Authorized scope changed; request invalidated. Nothing was sent. Dependent dialogue removed from future prompts. Review, then Resume to retry." The retry prompt (5 prompts audited) contains **no earlier AI question, no accepted synthesis, and no foreign private label** in any prompt.
- **Stored group Veil authoritative:** t0002 Veil false before and after a live same-ID Carol import; stored group map corroborates (172 nodes, t0002 absent, no private label, no pause).

### Cast Builder — 12 PASS, 0 FAIL
- **Roster populated on open** (Alice Test + Bob Test present before any panel touch — the earlier defect is fixed).
- **First Evaluate click renders** (Bob Test qualified, role evidence 22 — the earlier defect is fixed). One observation: the Run button's bounding box shifted 104px between pre-click and 1.2s after — post-click layout movement as results render, not the defect.
- Checkbox topic dropdown: 383 boxes, checking one updates the button to "1 selected", outside click closes it.
- Privacy holds: Alice sees her own "Mine", no "Secret Candidate Topic" in the dropdown or Evaluate results; Bob sees his own private topic (384 topics).
- F1 recovery: 454 nodes after the collider, no pause, no errors, recovers after navigate away/back.

### Probe findings carried forward (not failures)
- `__sxTopicPassesVeil` expects the `profile-`-prefixed id — a bare id returns true for an unknown profile (fail-open). Noted, not gated here.
- Map paint is chunked: a single-point node recount during a repaint can read 0; the gates use the settled count (stable twice).

## 2. Reveal import fail-closed matrix — 16 PASS, 0 FAIL

Fixtures: Adam (164 ratings, `blind: true`) + Eve; Dave (11 ratings: 10 shared with Adam + t0011 rated 90, which neither Adam nor Eve rates; array note on t0002; imported child `subtopic-t0002-dave-private-topic`, label "Dave Private Topic", parentId t0002; favorite annotation on t0002); a shared file containing one blind profile.

| Check | Result |
| --- | --- |
| R1 blind import, no participants | No tab; "Import failed: Reveal requires at least one existing participant and an agreed encounter." |
| R2 blind import into a group | No Dave tab; "Import failed: Reveal cannot load into a group profile. Import as a separate participant." |
| R3 no group/stage (map view) | Native prompt appears with default value "cross" (operation resolves, not unavailable); dismiss → no Dave tab; "Import failed: Reveal cancelled: encounter agreement required." |
| R4 prompt cancelled | No Dave tab; "Reveal cancelled: encounter agreement required." |
| R5 wrong operation typed ("straight" for a cross group) | No Dave tab; same "Reveal cancelled" error. |
| R6 valid cross Reveal | Dave tab `profile-dave-reveal`; toast "Reveal kept 4 qualifying incoming topics. The original static file is unchanged and still contains its Veil-cleared ratings." Kept set: **t0002, t0007, t0026, t0426**. t0011 (rated by Dave only) excluded. No imported-child metadata survives. |
| R7 minus Reveal | Dave tab; toast "Reveal kept 0 qualifying incoming topics." Kept set empty (the minus rule — `sxDebateFeud > 0` AND both receptivity intensities > 0 — is strict; Dave mirrors Adam so no (Dave,Adam) feud, and no (Dave,Eve) pair qualified). |
| R8 shared file containing a blind profile | Tabs stay at 1 (Adam only); "Import failed: Reveal profiles require individual import into an agreed encounter; no profiles were imported." |

Findings and notes:
- **R3 reachability:** `sxRevealOperation` always resolves in Sex (group op, stage mode, else default cross), so "Reveal operation unavailable" is a guard for an unrecognized operation value only, not reachable through the normal UI — the prompt is the operative agreement gate.
- **R6 note survival (not a leak):** Dave's private note and favorite annotation on kept t0002 DO survive the Reveal. That matches `sxBlindFilter`'s design (`05b1a-sync-metrics.js:839` — it deletes marks only on NON-allowed topics). Mitigation in force: the note's shared flag defaults to false on import (D020 fail-closed; `noteShared` absent → false), and every egress path respects it — only notes with `sxIsNoteShared === true` travel in a share/export (`05c-share-qr.js:550, 570`), and the Scene Setter prompt assembly excludes private notes (`05d-scene-setter.js:606, 636–637`). The note text was NOT visible in the body after clicking Dave's tab (the profile-details note display to another participant was not directly tested).
- **R7 coverage gap (not a failure):** the minus kept-set path with a NON-empty kept set is not exercised by this fixture — no (Dave, Adam/Eve) pair qualified under the strict minus rule.
- **Topic-id migration at import (pre-existing, NOT a Reveal defect):** the Adam fixture's 164 ratings become 147 stored — 21 retired ids dropped (t0008, t0022, t0025, t0032, t0033, t0034, t0040, t0102–t0105, t0109, t0110, t0202, t0203, t0213, t0218, t0220, t0222, t0270, t0375 — all return no metadata from `__sxMeta`) and 4 current ids added (t0412 "Tantric / frantic / trance", t0425 "Relational dynamics", t0426 "Restraint", t0427 "Anatomical Focus"). The Reveal kept set is a subset of the POST-import ratings. t0426 is a real canonical topic (Restraint, Bondage & restriction) rated by Adam, Eve, and Dave post-import.
- **Fixture shape facts (for anyone re-running):** an imported child id must equal `sxCreateImportedTopic`'s generated id (`"subtopic-" + slug(parentId) + "-" + slug(label)`), with `label` (not `name`) and a valid canonical parentId; notes must be ARRAYS of strings per topic — a plain string note is silently skipped at import (`06c1-profile-ingest.js:1023` area). Import errors surface only in `#profileImportStatus` textContent (readable even when the import dialog is closed) and the kept/failed toast is persistent `#toastMessage`.

## 3. Steward room — 13 PASS, 2 FAIL, 2 BLOCKED

Sex skin, Adam Peasant + Eve Vale, cross group, Scene Setter, play guide generated via MOCKED BYOK (model `gemini-flash-latest`; calls recorded, never presented as real). Test condition: fresh guide + fresh roster, desktop viewport 1440×1000.

### FAIL — the naming defect (ST0, ST2)
- **ST0 FAIL:** the room's Disclosure shows first words only: "Included: 3 steps, 0 shared notes, 0 Veiled ratings, 0 private notes, hard-excluded names omitted (closed-world rule) · **Adam, Eve** · cross". Expected "Adam Peasant, Eve Vale".
- **ST2 FAIL:** after consent + Start, the speaker list holds first words only: `["Adam", "Eve"]`, status "Select your own name before contributing." Expected the proper names.
- **Mechanism (verified in code):** `sxCastNameText` (`05b-scribe.js:61–64`) returns `sxFirstWordText(profile name) || "Participant"` — the full name is reduced to its first word, falling back to "Participant" when empty. The room's `open()` guard (`data.names.length !== cast.length || new Set(data.names).size !== cast.length`) then refuses to prepare when first words collide — which is why the live-gates "The + The" room "could not initialize". The Disclosure, Speaker list, transcript attribution, and persist/confirm boxes all use `data.names`, so the collision propagates everywhere the room names a participant. The tabs themselves show full proper names ("Adam Peasant", "Eve Vale") — only the room truncates.
- **No fix is authorized by this assignment. This leg is reported as FAIL and stopped here.**

### PASS — consent, pass, send, synthesis, persistence, retraction, stop, overlap
- **ST1 consent gate:** Start without agreement → "Confirm everyone's agreement first.", Active section stays hidden.
- **ST3 Pass** adds "Adam: Pass." **ST4 Send** adds "Eve: I would like a slow start and a check-in halfway."
- **ST5 Synthesize (MOCK):** appends "MOCK_STEWARD_SYNTHESIS:..." and status "Steward replied. No guide change applied." Mock call recorded: provider gemini, model gemini-flash-latest, messages = the two turns + "Human invitation: Synthesize."
- **ST6a persistence:** unanimous keep-agreement saves to localStorage key `sx_steward_room_53cc3678`, 3 turns. **ST6b Close** keeps the saved copy. **ST6c reopen** restores ("Restored saved conversation (3 turns).").
- **ST7 Retract** (consent + Start the restored room first — Retract lives inside the hidden-until-Start Active section — then Retract): alert "Local conversation cleared. Provider records may remain. Binding limits are unchanged.", dialog closes, stored copy gone.
- **ST8 Stop** closes the room and clears any stored copy.
- **ST9 overlap:** guide text changed mid-room via the textarea value, then Ask → "Disclosure changed or could not be verified. Reopen and renew agreement.", Start disabled, Disclosure cleared, stored copy cleared.

### BLOCKED — real provider and voice (environment, NOT app failures)
- **Real provider: BLOCKED.** No authorized key in the VM; the broker iframe cannot load in headless Chromium (egress proxy). No mock was presented as real. Socratic has NO voice controls at all (no voice/speech code in `10f-guided-socratic.js`) — Socratic voice = NOT SUPPORTED by the product.
- **ST11 read-aloud: BLOCKED.** Status "No local speech voice available." Capabilities: `SpeechRecognition`/`webkitSpeechRecognition` exist as functions, `speechSynthesis` object, **0 local voices, 0 total voices** in headless Chromium.
- **ST10 voice input: BLOCKED.** The probe's check expected an explicit unavailable status and failed because the status stayed stale ("No local speech voice available." from ST11). A focused 30s debug confirmed: the Voice confirm ("Speech recognition may send audio to your browser's speech provider. Dictate only your own contribution; review the text before adding it.") appears and is accepted, recognition starts, and **neither a result nor an error arrives within 30s** — the Turn stays empty, status never changes. The app's `onerror` ("Dictation unavailable; type instead.") never fires because no error event arrives. Voice input is unusable in headless Chromium (no microphone/speech service); **the app cannot know it is stuck.** Reported as BLOCKED with this exact reason, not as an app failure.

## 4. Cast-guide identity (Polis) — 9 PASS, 0 FAIL (defect reproduced)

Polis skin via `window.FlexcapadesSkins.load("poliscapades")` (the skin id is the full name; `load("polis")` fails with "skin file not found: data/skins/polis.json"). Archetypes load via the **Archetypes…** menu; on Polis the **Samples…** button is hidden while Archetypes stays visible. Runtime profile ids are slugified names (`profile-the-social-democrat`, `profile-the-classical-liberal`, `profile-austerity-hawk`), NOT the sample keys. Clicking tabs multi-selects — use a fresh context per pair, loading exactly the 2 archetypes needed.

- **CG1 — defect reproduced (FAIL-condition PASS):** tabs show full names "The Social Democrat" / "The Classical Liberal"; Setter opens with both, guide prompt 10,147 chars; mock discussion guide generated. **Direct read of `__sxSceneStewardPromptData`: names = ["The", "The"], operation = "minus".** Room open → Start disabled, status "Prepare a guide, select two or more distinctly named participants, an operation and AI model first.", Disclosure empty, speakers []. This reproduces the live-gates "The + The" + "could not initialize" exactly, on the live 1134 build, fresh guide + fresh roster.
- **CG2 — PASS (cast binding):** guide generated for cast A (Social Democrat + Austerity Hawk); roster changed (Classical Liberal added, 3 tabs); Setter reopened with the new cast; Send-to-Scribe refuses with the exact alert: "This guide belongs to another cast. Generate a new guide before sending it." (Check at `10e-setter-ai-byok.js:170`, comparing `generatedEncounter.ids` against current ids; applies on moderation skins when an encounter plan exists.)
- **CG3 — PASS (control):** SocDem + Austerity Hawk → prompt-data names ["The", "Austerity"], operation "minus"; room prepares; Disclosure "Included: 3 steps, 0 shared notes, 0 Veiled ratings, 0 private notes, hard-excluded names omitted (closed-world rule) · The, Austerity · minus"; provider "gemini / gemini-flash-latest". Proves the defect is the first-word truncation itself, not the room — the proper names never appear anywhere in the room.

### Probe mechanics worth keeping (CG2 took three attempts)
The Setter is an app VIEW (`div.sx-app-view`), not a modal: there is no `#closeNegotiation` button in the live 1134 markup (the JS guards it with `&&`), Escape does not close it, `d.close()` does not exist on it, and hash navigation alone does not switch views. The app's own close path is the dialog manager: `window.__sxDialog.close(document.getElementById("negotiationDialog"))` — the path `sxCloseModalDialog` delegates to. That is what the passing CG2 run uses, with a wait for the view to hide before loading the third archetype.

## What is NOT covered by these gates
- Live origin (VM browser cannot reach it — gates ran against byte-identical local servings of the exact live 1134 files, hash-verified per leg).
- Live provider replies / voice on a real device (mock only; real is BLOCKED as above).
- Mobile viewport.
- The Reveal import fail-closed matrix's minus kept-set path with a non-empty kept set (coverage gap, see R7).
- Steward checks, cast-guide identity checks beyond CG1–CG3 — those are now covered above; nothing from the assignment's list remains outstanding except the BLOCKED provider/voice cases, which need an authorized key/device (or Jason's Chrome) to close.

## Timing table (America/Chicago, 2026-12-06)

| Step | Time (CST) | Elapsed |
| --- | --- | --- |
| Gates ordered ("run the gates"); method set up (reach probe, local serving of exact live 1134 files, MD5 verification) | ~15:35–15:39 | ~4 min |
| Integrated Projection probe (16 checks) | 15:39 | ~1 min |
| Integrated Socratic probe (17 checks) | 15:40 | ~1 min |
| Integrated Cast probe (12 checks) | 15:41 | ~1 min |
| Reveal matrix v1 (probe bugs, 8/9 failed on probe errors) → v2 (16 checks) | ~15:50–16:04 | ~14 min |
| Steward probe (15 checks) + 30s voice debug | ~16:05–16:15 | ~10 min |
| Cast-guide probe: CG1/CG3 pass, CG2 crash → three close-path fixes → CG2 pass (9 checks) | ~16:20–16:30 | ~10 min |
| Report filed | ~16:30–16:45 | ~15 min |
| **Total** | **~15:35–16:45** | **~70 min** |

## Files (scratch, not committed)
- `~/workspace/scratch/final-gates-2026-12-06/` — `live1134/` (extracted live 1134 tarball), `probes/` (probe-final-proj/soc/cast.cjs, probe-reveal.cjs + probe-reveal-v2.cjs, probe-steward.cjs, probe-castguide.cjs, dbg-*.cjs, reach.cjs), logs (`probe-final-*.log`, `probe-reveal-v2.log`, `probe-steward.log`, `probe-castguide.log`), fixtures (`fixtures-reveal-adam.json`, `fixtures-reveal-dave.json`, `fixtures-shared-blind.json`, `fixtures-reveal-dave-control.json`), `server-8011.log`.
- Prior gate assets: `~/workspace/scratch/coord-resolver-gate-2026-12-06/` and `~/workspace/scratch/new-tips-gate-2026-12-06/` (basis for the final integrated probes).
