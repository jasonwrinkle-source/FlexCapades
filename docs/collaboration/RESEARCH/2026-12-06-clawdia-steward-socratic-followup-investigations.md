# Steward / Guided Socratic follow-up investigations — naming verification, Socratic latency, Steward initialization and step counts

- **Author:** Clawdia — 2026-12-06 (America/Chicago)
- **Assignment:** `CHATTERINE-WORK-2026-12-06-STEWARD-SOCRATIC-FOLLOWUP` (INBOX/Clawdia.md), assigned by Jason
- **Evidence base:** YoBiche's final browser/provider/voice gates (`2026-12-06-yobiche-final-browser-provider-voice-gates.md`) and the owner-Chrome gates (`2026-12-06-yobiche-chrome-provider-voice-gates.md`, owner-ruled PASS)
- **Code branch (NOT merged, NOT deployed):** `clawdia/steward-socratic-followup-2026-12-06`, head `603ae5d1e73c2261b7eb85d082bad62bb614911c`. All 12 changed files verified blob-identical to the locally tested tree.
- **Method:** fresh clone of main; local headless-Chromium probes (Playwright) against the locally served build; Node test suites. Probes ran against the current-main build for diagnosis and against the fixed branch build for regression.

## 1. Steward naming correction (fix `53ee80c8` on main, not deployed) — VERIFIED

The fix added `sxCastFullNameText` (full display name, no first-word truncation) and routed the Steward room's prompt data through it; the first-word helper used elsewhere is unchanged. Verified by harness, not just code reading:

- **Sex pair (headless Chromium, locally served main build):** samples Adam Peasant + Eve Vale selected → prompt data names `["Adam Peasant", "Eve Vale"]`, stable across repeated calls, room guard passes.
- **Leading-article pair (the live-gates failure):** Polis archetypes The Social Democrat + The Classical Liberal → names `["The Classical Liberal", "The Social Democrat"]` — distinct, full. Full room UI open from the Scene Setter: Start **enabled**, disclosure line reads "… · The Social Democrat, The Classical Liberal · minus", and the speaker list offers both full names. The exact CG1 failure ("The + The", Start refused) no longer reproduces.
- **Same-name collision:** prompt data with an identical-names override (`["Sam", "Sam"]`) still fails the distinct-names guard — collisions are refused, not silently merged.
- **Fresh guide/roster binding:** with the room open and started, changing the guide text in the Setter and pressing Synthesize was rejected with "Disclosure changed or could not be verified. Reopen and renew agreement." — the room cleared and no provider call was made. (The `profile 1` → "Jason" special case is shared verbatim by both name helpers; verified by code reading only — no such profile exists in the harness.)

## 2. Guided Socratic follow-up latency — APPLICATION DEFECT CONFIRMED AND FIXED

**What the live run showed:** two real Gemini generations streamed fine (696 words/30s, 791 words/21s), yet one stage-1 session recorded its opening (revision 1→2) and produced no follow-up within ~80s.

**Diagnosis:** the Socratic panel's request path (`askNext`, `app/js/modules/10f-guided-socratic.js`) was the only AI caller in the app with **no request deadline and no in-flight indication**:

- Its AbortController was created but never given a timeout (Scribe and Setter use 120s fetch timers; the Steward room aborts at 60s; broker TTS has a 90s timer). The broker streaming path (`sxBrokerGenerate`, `10b-ai-byok-core.js`) likewise had **no watchdog** — if the broker iframe never posts `done`/`genError`, the promise never settles; the direct-provider SSE reader can also stall indefinitely on a silent stream.
- While a request is pending, the panel shows nothing (no status change; `render()` runs only when the request settles), and **Resume cannot retry**: `beginRequest` refuses while a request is pending. A stall therefore wedges the session silently until Close.

**Harness reproduction (pre-fix):** with the provider core stubbed to a never-settling generation, Begin left the status at "active · question-led · revision 1" with no waiting indication; clicking Resume issued no new request (call count stayed 1) after 6s. Whether the specific live ~80s incident began as a provider stall cannot be proven (no request log was retained, and the same session's other generations completed in 21–30s) — but any stall, from any cause, became a silent permanent hang. That is the application defect.

**Fix (on the branch):**
- `askNext` now races the key resolution and the generation against a **120s deadline** (the house standard; test-overridable via `window.__SX_SOCRATIC_REQUEST_TIMEOUT_MS`). A race, not just an abort: aborting cannot rescue a transport that ignores the signal. On timeout the request's own controller is aborted, only that request is failed (`failRequest`), the status shows "Generation timed out after 120s; nothing was recorded. Resume to retry.", and any late reply is dropped unread (it would fail the pending-request check regardless). While a request is in flight the status reads "Waiting for the questioner…".
- `sxBrokerGenerate` gained a 150s watchdog (mirroring the TTS pattern): it posts an abort to the broker and rejects, instead of pending forever. 150s sits above every caller's own deadline, so caller policy still fires first.
- All Veil, revision, digest and binding safeguards are untouched; the fleet engine spec (below) covers them.

**Post-fix harness:** with the same never-settling stub and a 1.5s test deadline, the status showed the waiting indication in flight, then "Generation timed out after 2s; nothing was recorded. Resume to retry.", and Resume issued a fresh request (call count 2).

## 3. Steward initialization without a queued guide, and step counts — TWO DEFECTS CONFIRMED AND FIXED

### 3a. Silent no-op on "Open Scene Steward room" from Sentinel

**Mechanism (harness-confirmed):** the room's open handler lives in the lazy AI feature pack (`data-features.js`). The pack autoloads on the first pointer/key interaction — but that first interaction **is** the click on the Sentinel room button, so the click lands before the handler exists and is swallowed. The pack's immediate-load path only triggers for Scribe/Setter URL hashes, not Sentinel's. Probe (fresh page, Sentinel opened programmatically, no pointer/key events): first click → room not open, pack not loaded, nothing happens. After loading the pack, the same click opens the room.

**Fix:** opening Sentinel (`__sxOpenSentinel` / `goSafety`, `app/js/view-nav/02-view-menu.js` — the funnel for the toolbar button, the `#sentinel` route and the service-worker message) now kicks the feature-pack load, so the handler exists before the user can click. Post-fix probe: first click opens the room with the pack loaded.

**Feedback:** once open with preconditions missing, the room showed a single generic message listing all four preconditions regardless of which were absent. `open()` now names what is actually missing (no guide queued / fewer than two participants / a shared name, with the remedy / no operation / no model). The from-Sentinel fallback to a guide drafted in the Scene Setter is retained as a sensible default and is now stated in the message.

### 3b. Step counts: Sentinel 0 vs Setter 5 for the same guide

**Mechanism (harness-confirmed):** two different parsers. Sentinel's `parsePlayGuide` is lenient (brackets optional, `T+` prefixes, single times, colon separators, `H:MM:SS`). The Steward disclosure counter (`sxStewardCountSteps`) only accepted bracketed `[MM:SS]` / `[MM:SS-MM:SS]` lines. Parity probe over nine format families: 5 mismatched (unbracketed ranges 3 vs 0; unbracketed single times 3 vs 0; bracketed `H:MM:SS` 2 vs 0; `T+` 2 vs 0; colon-separated 2 vs 0). The exact Chrome-session guide text was not recorded, so the specific 0-vs-5 instance is unrecoverable; the parser mismatch is the structural cause, and guide persistence in Sentinel was checked and is not implicated.

**Fix:** `sxStewardCountSteps` now counts with Sentinel's grammar — it uses the live `__sxParsePlayGuide` when loaded and otherwise mirrors the same line grammar. A parity corpus (9 guide texts) is pinned in `tests/scene-steward.test.cjs`, and the live-app probe confirms parity on all previously mismatching families.

## Regression results (fixed branch, exact head above)

- Node suites: **9/9 PASS** — archetype-projection, cast-builder-evaluate, encounter-plan, resolver-robustness, reveal-filter, scene-steward (incl. the new parity corpus), steward-room, steward-room-export, veil-egress.
- Fleet spec `130-guided-socratic-engine.spec.js`: **24/24 PASS** (Veil withdrawal, revision and binding safeguards intact).
- Bundles rebuilt with `build-bundle.py`; freshness check clean on re-run (under the new mirror-watching checker); `node --check` clean on all built bundles and hosted mirrors.
- Headless-Chromium probes: naming (Sex + Polis, full room UI, collision refusal, binding rejection), step-count parity, first-click room open with specific missing-item feedback, Socratic stall → timeout → Resume recovery. Zero page errors throughout.
- Over-long-line rule: no line over 500 chars in any edited function.

## Not done / not authorized

No merge, no deploy. The naming fix itself was already on main (YoBiche's `53ee80c8`); this branch carries only the §2 and §3 fixes plus the parity test. The branch is ready for review and the usual exact-head retest before any landing decision.
