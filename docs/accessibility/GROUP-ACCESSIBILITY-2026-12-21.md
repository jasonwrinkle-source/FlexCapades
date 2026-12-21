# Group accessibility — slice A (2026-12-21)

Live captions, plain language, text-only parity, reduced motion,
keyboard / screen-reader audit fixes. Built as disjoint new files
only, for the coordinator to fold into the one restack
(`clawdia/mcp-private-restack-2026-12-21`) before YoBiche validation.
No shared file is touched by this slice; the three wiring steps
below are the convergence points.

Base inspected: `main` at 21f20e26, restack head 62f2d6d7
(2026-12-21 ~13:12 CST). No caption, aria-live,
prefers-reduced-motion, or accessibility code existed on main
(code search, zero hits) — this is greenfield, nothing to reconcile.

## Files (all new)

- `app/js/modules/10i-accessibility.js` — standalone IIFE,
  `window.SXAccessibility`, `module.exports` for tests (same shape
  as the 10h sentinel modules). Contents:
  - Caption bus: verbatim text + optional speaker label, interim
    lines replaced by finals by id, 50-line ring buffer, overlay
    renders last 3 lines in an `aria-live="polite"` log region.
  - Plain language: 18-term glossary (indaba, pole, flank,
    advocacy, receptivity, Veiled, ghost rating, …) with plain
    words + one-line meanings; `plainText()` swap and
    `data-plain` attribute swap that round-trips exactly.
  - Text-only parity: `describeWidget()` / `describeTopics()`
    turn a rating widget into words. Unset is "no position set",
    never neutral; give/receive keep their own vocabulary.
  - Reduced motion: pref `auto|reduce|full`, auto follows
    `prefers-reduced-motion`; class on `<html>`.
  - Announcer: polite/assertive live regions, clear-then-set.
  - Audit + safe fixes: `audit(root)` reports img-alt,
    button-name, input-label, clickable-keyboard,
    positive-tabindex; `fix(root)` makes `[data-sx-clickable]`
    keyboard-operable (tabindex, role, Enter/Space) and promotes
    icon-button titles to aria-labels. Alt text and labels are
    reported, never invented.
  - Settings panel: `mountPanel(el)`, real checkboxes, plain
    words first.
- `app/css/components/90-accessibility.css` — caption overlay,
  sr-only, reduced-motion (media query + class), text-only
  decorative hiding, `:focus-visible` outline, panel rows.
- `tests/accessibility-captions.test.cjs` — passes under
  `node --test` (root `npm test` picks it up by glob).

## Privacy gates (enforced in code + tests)

- **No emotion inference.** Caption objects are rebuilt from
  scratch; `emotion`, `sentiment`, `tone`, `mood`, `intent`,
  `affect`, `stress`, `sincerity`, `engagement`,
  `confidence_score` are stripped on entry and never rendered.
- **Veiled stays unnamed.** Speaker "Veiled"/"anonymous"/empty is
  captioned "A participant"; non-speech kinds carry no speaker.
- **Prefs are device-local.** `localStorage` key
  `sx_a11y_prefs_v1`, known keys only. Never written to a profile,
  room payload, QR card, or any synced surface. No network calls.

## Wiring for the coordinator (convergence, not in this slice)

1. `app/data/build-bundle.py`: add `"10i-accessibility.js"` to
   `parts` after `"10h-sentinel-room.js"` (core bundle; it is
   small and settings/captions should exist before any pack
   loads). Confirm `packaging-scripts/build-css.py` globs
   `app/css/components/*.css`; if it uses an explicit list, add
   `90-accessibility.css` there.
2. Caption sources (verbatim text that already exists):
   - Scribe TTS narration (`10d-scribe-tts-narration.js`): push
     each spoken segment as `{kind:"narration", text}`.
   - Room transcript / facilitator speech: push
     `{speaker, text, id, final}`; interim STT lines use
     `final:false` with a stable id.
   - Call `SXAccessibility.applyPrefs()` once at boot and
     `mountPanel()` into the settings/help surface.
3. Run `SXAccessibility.audit(document)` on the main views and
   file findings; call `fix(document)` after dynamic renders
   until clickable divs carry real buttons.

## Deferred (not claimed)

- A live speech-to-text caption source itself (browser
  SpeechRecognition / LiveKit transcription) — this slice is the
  caption sink, overlay, and gates it must feed.
- Widget-level ARIA inside the canonical placard widget library
  (`site-tree/public_html/widgets/placard-widget.js`) — shared
  file, coordinator/YoBiche lane; `describeWidget()` is the
  text equivalent to wire beside it.
- Contrast audit of pole colours and a full manual screen-reader
  pass (NVDA/VoiceOver) on real devices.
- `data-plain` attributes across existing views (glossary +
  `plainText()` ship now; tagging copy is a copy pass).
- Captions for Discord/LiveKit voice paths.
