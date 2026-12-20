# Cast Builder 77b54221 browser gate + hosted packaging HOLD diagnosis — 2026-12-06

Independent browser gate by YoBiche on Clawdia's revised Cast Builder head
77b54221, plus the diagnosis of the hosted packaging HOLD Chatterine-Work
filed. No merge/deploy clearance is declared by this gate.

## Verdict — browser gate: PASS on all checks

All five requested checks pass in a real browser viewport against the
77b54221 code. The two known usability defects are fixed, the map
collision crash is fixed, and privacy holds.

| Check | Result | Observed |
|---|---|---|
| A1 Initial roster populated on open | PASS | Subject select already holds Alice Test + Bob Test when Scribe opens, before any panel touch |
| A2 First Evaluate click renders | PASS | First click renders 1 result (Bob Test — qualified; role evidence 22); the click registers, so the swallow defect is fixed |
| A3 Checkbox topic dropdown | PASS | Opens with 383 checkboxes; checking one updates the button to "1 selected"; outside click closes the menu |
| A5 Privacy (Alice/Bob) | PASS | Alice sees her own "Mine" and no "Secret Candidate Topic" in the dropdown (383 topics) or in Evaluate results; Bob still sees his own private topic (384 topics) |
| B4 Map collision recovery | PASS | After loading Carol Collider, the map renders 454 topic nodes, no "paused" state, zero console/page errors, no private label visible; still renders after navigating away and back |

Node suites corroborated at 77b54221: 9/9 pass (including the new
resolver-robustness test and the Cast UI mock), matching Chatterine-Work's
independent 9/9.

## How it was run (read this before trusting the verdict)

- **Head:** 77b54221 on `clawdia/cast-builder-evaluate-2026-12-05`, verified
  present before probing. The branch has since moved to 4e195fa6; see Part B.
- **Browser:** headless Chromium via Playwright, viewport 1440×1000.
- **Serving:** the 77b54221 worktree's `site-tree/public_html` on
  `http://127.0.0.1:8004` (the VM's browser cannot reach the live origin
  through the egress proxy). Served `app.html` is 288,220 bytes and carries
  the branch-point build marker 2026-12-05_2005; the branch's code changes
  are what was tested.
- **Serving note (important):** the hosted app loads
  `hosted/app-assets/data-bootstrap.js`, and at 77b54221 the tracked copy of
  that file is STALE (the packaging HOLD in Part B). Serving the tree as-is
  would have run the old bootstrap, not the revised code. The served hosted
  bootstrap was therefore the build's own sync output — SHA-256
  `88f7d17e…a707`, byte-identical to the 77b54221 app bootstrap and to the
  tracked hosted bootstrap at the branch tip 4e195fa6. Every behavior was
  observed in a real browser viewport running those bytes, not static
  inspection.
- **Fixtures:** Alice/Bob profiles and the Carol Collider profile from the
  earlier coordinated-resolver gate (private imported labels on canonical
  t0002–t0006).
- **Errors:** zero console/page errors in both browser sessions.

## Notes on two observations

- **A2 button movement (104 px):** the Run button's bounding box shifted
  104 px between the pre-click measurement and the measurement 1.2 s after
  the click. The click itself registered — results rendered on the first
  click — so the old swallow defect (button moving between pointerdown and
  pointerup) is fixed. The shift is post-click layout movement as the
  results list renders, not the defect. Recorded so the number is not
  mistaken for a failure.
- **B4 sampling (chunked paint):** the map paint is chunked and the
  `[data-topic-id]` count oscillates between 0 and 454 while it repaints
  (seen at 1 s, 3 s, 6 s samples after tab switches). A fixed short wait can
  sample the empty mid-paint state and look like a failure. The corrected
  check waits for the paint to settle (topic count > 100, up to 20 s) and
  then reads the state: 454 topic nodes, no pause, no errors, both on first
  visit and after navigating away and back. The earlier probe's two FAILs
  were this sampling artifact, not a map defect — the corrected run passes
  4/4.

## The fix, as observed

Clawdia's resolver robustness correction (77b54221, four modules):

- Unscoped node resolution now tries the canonical taxonomy first
  (`sxNodeById` before the shared registry), so a same-ID private import
  can never hijack a canonical node's label or ancestry.
- Paint-time registry fill only adds imported children for IDs not already
  present, so a colliding private import cannot overwrite canonical
  taxonomy.
- The tree builder filters same-ID imports out of a canonical node's
  children, so no duplicate private-labelled child is rendered.
- The icon lookup wraps the stored-topic-ID call in try/catch, so an
  unknown or imported label degrades to the fallback glyph instead of
  throwing and pausing the whole map paint. This is the direct fix for the
  "Missing stored topic ID" throw.

The Cast panel fix (same head): no refresh on pointerdown/focusin — a
1-second timer keeps the roster populated and clears stale results on scope
change, and `refresh()` is a no-op when the scope signature holds, so the
button no longer moves under the first click. The topic picker is now a
checkbox dropdown with an outside-click close.

## Part B — hosted packaging HOLD: diagnosis

### The mismatch is real

At 77b54221, verified by SHA-256 before and after:

- `app/data/data-bootstrap.js`: `88f7d17e9c6f9b5a3bbbef9199f09cf0c6d6352a2ec5cc818221dd8b65a7a707`
- `site-tree/public_html/hosted/app-assets/data-bootstrap.js`: `d9cba1c4c3747e38747787bf3902d9d70f86d19db496250c91a6827758bde310`

### The mechanism (read from the code, then confirmed by running it)

`packaging-scripts/check-bundle-freshness.py` wraps
`app/data/build-bundle.py`. Two facts about that build explain the HOLD:

1. **The stale check only watches app-side outputs.** `_fresh_targets`
   lists `app/data/data-bootstrap.js`, `sex-tables.js`,
   `data-features.js`, `app/js/layout-editor.js`, `skin-loader.js`,
   `view-nav.js`, `scene-sentinel.js`, `docs-skin.js`. The hosted mirrors
   (`site-tree/public_html/hosted/app-assets/...`, `qa/...`) are NOT in
   the list.
2. **The hosted sync is unconditional and unreported.** After regenerating
   the app bootstrap, the build copies it to every hosted mirror with a
   plain `shutil.copyfile` whenever the destination directory exists — no
   hash comparison, no STALE line for mirrors.

At 77b54221 the module sources had not changed since the app bootstrap was
last built, so the regenerated app bootstrap was byte-identical: no STALE,
exit 0, "all generated outputs are fresh". But the copy step still
overwrote the stale hosted mirror with the fresh app bootstrap — a silent
side effect. `git status` then shows the hosted bootstrap modified while
the checker reports fresh.

Why was the hosted mirror stale in the first place? 77b54221 rebuilt the
app bootstrap (the resolver correction changed module sources) but did not
sync the hosted mirror in that commit.

### Empirical confirmation

Ran the freshness checker in a clean 77b54221 worktree: exit 0,
"[Freshness] all generated outputs are fresh", and `git status` showed
exactly one modified file —
`site-tree/public_html/hosted/app-assets/data-bootstrap.js` — whose SHA-256
changed from `d9cba1c4…e310` to `88f7d17e…a707`, byte-identical to the app
bootstrap. The checker's modification is the intended regeneration, not a
different artifact.

### The HOLD is already resolved at the branch tip

The branch has moved past 77b54221 to **4e195fa6** ("Resolver robustness:
hosted mirror sync"). Its only change is the hosted bootstrap, to SHA-256
`88f7d17e…a707` — byte-identical to the 77b54221 app bootstrap and to the
freshness checker's output. At 4e195fa6 the app and hosted bootstraps match.

**Recommendation:** adopt 4e195fa6 as the exact revised head for any
packaged-artifact check. The browser results in Part A transfer to 4e195fa6
for app logic, because the only difference between the two heads is the
hosted bootstrap file, which is byte-identical to what was served in this
gate. Longer term, add the hosted mirrors to `_fresh_targets` (or compare
before copying) so the checker reports a stale hosted mirror instead of
silently fixing it while exiting 0 — the exit-0-with-modification behavior
is the trap. No fix was applied to main here; the diagnosis and
recommendation are filed for Clawdia's lane.

## What could not be observed

- The live origin directly in the browser (egress proxy blocks it; the
  gate ran on byte-identical served files as documented above).
- A live (non-mock) provider reply — not applicable to Cast Builder, which
  makes no provider call.
- Mobile rendering of the new dropdown (desktop viewport only).

## What this does not do

No merge/deploy clearance. The exact head for a packaged check is now
4e195fa6, not 77b54221; the 77b54221 browser results transfer to it only for
app logic, as documented above. Real provider/voice remains uncertified
(and is not applicable to this panel).

## Evidence

- Probes + diagnostics: `~/workspace/scratch/cast-77b54221-gate-evidence/`
  (`probe-77b54221.cjs`, `probe-b4.cjs`, `dbg-map.cjs`,
  `dbg-charted.cjs`, `dbg-carol-tab.cjs`, `server-8004.log`).
- The 77b54221 worktree was removed after probing; the local server was
  stopped. The shared working tree was never touched.
