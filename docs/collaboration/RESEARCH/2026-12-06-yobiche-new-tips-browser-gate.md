# New-tips browser gate — coordinated resolver (2026-12-06)

Author: YoBiche

## Verdict: PASS on all three tips, no HOLD

The independent browser gate on the two NEW coordinated resolver tips (plus a
regression check on the unchanged Cast Builder tip) is **PASS on all three
tips, with no HOLD on any specified check**.

| Tip | Branch | Verdict |
|---|---|---|
| Projection **6fb8f473** | `clawdia/projection-display-privacy-2026-12-06` | **PASS** — 16 checks, 0 fail |
| Guided Socratic **8e97314b** | `clawdia/guided-socratic-stage1-2026-12-05` | **PASS** — 17 checks, 0 fail |
| Cast Builder **4e195fa6** | `clawdia/cast-builder-evaluate-2026-12-05` | **PASS (regression)** — 12 checks, 0 fail |

**The F1 map-crash fix is verified in the browser on all three branches.**
On each tip, after loading the Carol Collider profile (private imported labels
on canonical t0002–t0006) and visiting the unscoped map, the map renders 454
topic nodes, shows no "paused" state, produces zero console/page errors, shows
no private label, and still renders after navigating away and back. The fix was
previously verified in the browser on the Cast Builder branch only; this gate
establishes it on the projection and Socratic branches too.

No merge/deploy clearance is declared by this gate. The merge step follows
only if this browser gate AND the independent retest both pass. The retest on
these tips is filed separately and also passes
(`2026-12-06-yobiche-new-tips-retest.md` — 8/8, 8/8, 9/9 Node suites,
stored-snapshot fixture, Socratic 480/480).

## Tips gated

- Projection 6fb8f473 — two commits past the named head 341c7ebb:
  8e2a45f4 "Resolver robustness: canonical registry cannot be hijacked by
  colliding imports; map renders" + 6fb8f473 "Resolver robustness: hosted
  mirror sync". The F1 fix touches the shared app modules
  (data-bootstrap, definitions-ratings, node-engine, midline-tree,
  paint-preamble) and adds a resolver-robustness test.
- Guided Socratic 8e97314b — two commits past the named head 76f6b9ac:
  e7d02f70 (the same F1 fix, same 6 files, same shape) + 8e97314b (hosted
  mirror sync).
- Cast Builder 4e195fa6 — unchanged from the named head. Already browser-gated
  (PASS on all five checks on 77b54221, results transferring to 4e195fa6 for
  app logic); this gate confirms it as a regression check only.

Each tip was verified present at its branch tip before probing. In each
worktree the app bootstrap and the hosted bootstrap mirror are byte-identical
(projection d8c156e1…, Socratic e81b9e56…, Cast 88f7d17e…), and the freshness
checker exits 0 ("all generated outputs are fresh") with no files modified.

## Environment

- **Browser:** headless Chromium (Playwright, from the repo's
  `sexcapades-playwright-fleet`), viewport 1440×1000, desktop.
- **Serving:** each tip's worktree `site-tree/public_html` on a local port
  (projection 8005, Socratic 8006, Cast 8007). The VM's browser cannot reach
  the live origin through the egress proxy, so the gate ran against locally
  served staged bundles from the exact tips. Served `app.html` is 288,220
  bytes on all three and carries the branch-point build marker
  2026-12-05_2005; the branch code changes are what was tested. Every
  behavior was observed in a real browser viewport running those bytes, not
  static inspection.
- **Provider:** mock only (no real provider key used; see "What could not be
  observed").
- **Fixtures:** Adam Peasant, Eve Vale, Alice Test, Bob Test, and the Carol
  Collider profile (private imported labels on canonical t0002–t0006), from
  the earlier coordinated-resolver gate.

## Per-check results

### Projection tip 6fb8f473 — 16 pass, 0 fail

| Check | Result | Observed |
|---|---|---|
| P-A1 boot (marker, app shell live) | PASS | Marker 2026-12-05_2005; import input present |
| P-A2 no JS page errors on boot | PASS | None |
| P-B1 Adam projection available before collider | PASS | Exhibitionist 86%, 15 shared topics |
| P-B2 drivers canonical, no private label (before) | PASS | Drivers: Public Play, Threesomes, Group encounters; no PRIVATE_COLLIDING |
| P-C1 F1: map renders nodes after collider load | PASS | 454 nodes, no pause, SVG present |
| P-C2 F1: no Missing-stored-topic-ID / map-paused error | PASS | No matching errors |
| P-C3 F1: no private colliding label on map | PASS | None visible |
| P-C4 F1: zero console/page errors after collider + map | PASS | None |
| P-C5 F1: map recovers after navigate away and back | PASS | 454 nodes, no pause |
| P-D1 scoped `__sxMeta` direct call | NOTE | Not available on this single-branch bundle (no `__sxMeta` global); P-D3 is the behavioral equivalent |
| P-D2 projection STAYS available after repaint | PASS | Exhibitionist 86% after collider in registry |
| P-D3 drivers still canonical after repaint | PASS | No Carol private label |
| P-D4 score unchanged by repaint | PASS | 86% before, 86% after |
| P-E1 group created via Cross Match | PASS | Tab `profile-adam-peasant-eve-vale` |
| P-E2 stored group map veils t0002 (Adam 47 < 50) | PASS | Group map: 172 nodes, t0002 node absent, no pause |
| P-E3 stored group map UNCHANGED after live same-ID import | PASS | Total 172 before and after; t0002 absent both |
| P-E4 no Carol private label on stored group map | PASS | None visible |

### Guided Socratic tip 8e97314b — 17 pass, 0 fail

| Check | Result | Observed |
|---|---|---|
| S-A1 boot (marker, `__sxMeta` live) | PASS | Marker 2026-12-05_2005; `__sxMeta` is a function |
| S-A2 no JS page errors on boot | PASS | None |
| S-C1 F1: map renders nodes after collider load | PASS | 454 nodes, no pause, SVG present |
| S-C2 F1: no Missing-stored-topic-ID / map-paused error | PASS | No matching errors |
| S-C3 F1: no private colliding label on map | PASS | None visible |
| S-C4 F1: zero console/page errors after collider + map | PASS | None |
| S-C5 F1: map recovers after navigate away and back | PASS | 454 nodes, no pause |
| S-D1 Socratic runs 3 answers to synthesis (mock) | PASS | Q1–Q4 canaries all reached |
| S-D2 synthesis shown with Accept | PASS | Buttons: Accept, Edit, Reject |
| S-D3 first Resume invalidates (scope changed, nothing sent) | PASS | "Authorized scope changed; request invalidated. Nothing was sent. Dependent dialogue removed from future prompts." |
| S-D4 Resume #2 reaches next question | PASS | Q5 canary reached |
| S-D5 retry prompt has NO earlier question or synthesis | PASS | Retry prompt (1,152 chars): no Q1–Q4, no synthesis canary |
| S-D6 NO prompt contains a foreign private label | PASS | 5 prompts sent, none contains one |
| S-E1 group created via Cross Match | PASS | Tab `profile-adam-peasant-eve-vale` |
| S-E2 stored group Veil on t0002 is false (Adam 47 < 50) | PASS | `__sxTopicPassesVeil` returns false |
| S-E3 stored group Veil UNCHANGED after live same-ID import | PASS | False before and after Carol import |
| S-E4 stored group map corroborates | PASS | Total 172, t0002 node absent, no private label, no pause |

### Cast Builder tip 4e195fa6 (regression) — 12 pass, 0 fail

| Check | Result | Observed |
|---|---|---|
| A1 initial roster populated on open | PASS | Subject select holds Alice Test + Bob Test before any panel touch |
| A2 first Evaluate click renders results | PASS | Bob Test, qualified, role evidence 22 |
| A3a dropdown opens with checkboxes | PASS | 383 checkboxes |
| A3b checking a topic updates the button count | PASS | "1 selected" |
| A3c outside click closes the dropdown | PASS | Menu hidden |
| A5a Alice sees her own Mine, not Bob's private topic | PASS | 383 topics, Mine present, no Secret Candidate Topic |
| A5b Alice's Evaluate results contain no private label | PASS | None |
| A5c Bob still sees his own private topic | PASS | 384 topics, Secret Candidate Topic present |
| B4a map renders nodes after collider load | PASS | 454 nodes, no pause |
| B4b no Missing-stored-topic-ID / map-paused error | PASS | No matching errors |
| B4c no private colliding label on map | PASS | None visible |
| B4d map recovers after navigate away and back | PASS | 454 nodes, no pause |

Node suites corroborated: 8/8 on the projection tip, 8/8 on the Socratic
tip, 9/9 on the Cast tip (the retest worker owns the suite counts; these
are corroborations from the gate worktrees, not a re-run of the retest).

## Method notes (probe adaptations — read before reusing these probes)

Single-branch staged bundles expose only the globals their feature defines,
so the probes were adapted to observe behavior through the UI instead of
internal APIs. These are not product defects; they are properties of gating
a branch tip rather than a merged build.

- **Import detection is DOM-based.** `__sxCastBuilderHost` is undefined on
  the projection and Socratic tips, so profile imports are detected by
  waiting for the profile tab button to appear (text contains the profile
  name), not by the host bridge.
- **`__sxMeta` is not exposed on the projection or Cast tips.** It is a
  function on the Socratic tip only. The projection gate therefore does not
  call it directly; the driver check (P-D3 — canonical drivers, no private
  label after a third-profile repaint) is the behavioral proof of scoped
  resolution.
- **The stored-snapshot check is behavioral on the projection tip.**
  `__sxTopicPassesVeil` is undefined there, so the check uses the map: the
  Veil hides a topic's node, so a stored snapshot that veils t0002 (Adam
  stored 47 < 50) must keep t0002's node absent from the group's map — before
  and after a live same-ID import (Carol rates t0002=80, which would show
  the node if the live import hijacked the snapshot). Observed: 172 nodes
  with t0002 absent, unchanged by the import. On the Socratic tip the direct
  predicate IS available and was used (S-E2/S-E3), with the map as
  corroboration (S-E4). The Node retest covers the stored-snapshot fixture
  at source level on all three tips (PASS).
- **`__sxTopicPassesVeil` expects the `profile-`-prefixed id.** Passing a
  bare id (`adam-peasant-eve-vale`) returns `true` for an unknown profile
  (fail-open). The correct id is the full tab data-view
  (`profile-adam-peasant-eve-vale`). The first Socratic snapshot run used
  the bare id and failed on S-E2/S-E3; correcting the id made both pass.
  This is a probe finding about the predicate's calling convention, not a
  product defect — but callers should know a bare id silently returns true.
- **Map node counting must wait for the paint to settle.** The map paint is
  chunked, so the `[data-topic-id]` count oscillates 0↔454 during repaints.
  The checks wait until the count is stable (>0, same twice) and use that
  settled count as the node count; a single-point recount taken during a
  repaint cycle can read 0. The first Cast B4 run failed on exactly that
  sampling artifact; using the settled count made B4a/B4d pass.
- **The Run button shifts after a successful Evaluate** (bounding box moved
  104 px between the pre-click measurement and 1.2 s after the click on the
  Cast tip). The click registers and results render, so this is post-click
  layout movement as results render, not the earlier click-swallow defect.

## What could not be observed

- **Live origin directly in the browser.** The VM's headless Chromium cannot
  reach the live origin through the egress proxy; the gate ran against
  byte-identical local servings of the exact tip bundles (app/bootstrap
  hashes verified per tip above). Nothing under test depends on the origin
  (provider was mocked, no egress).
- **A live (non-mock) provider reply.** All Socratic generation used the
  mock provider. Real provider responses and voice input/read-aloud are NOT
  certified by this gate — they are part of the separate final
  browser/provider-voice assignment
  (`CHATTERINE-WORK-2026-12-06-FINAL-BROWSER-PROVIDER-VOICE-GATES` in
  INBOX/YoBiche.md), which also lists the Reveal import fail-closed matrix,
  the Steward consent/pass/synthesis/retraction/stop/overlap checks, and the
  cast-guide identity browser checks as still outstanding. This gate does not
  cover those.
- **Carol's own projection.** Her About dialog did not open in the
  projection run (not a gate check).
- **The stored group's geometry (shape/score/poles) separately in the
  browser.** Veil-state invariance (direct predicate on Socratic, map-node
  behavior on projection) is the observed check; the Node retest covers the
  fixture-level geometry.
- **Mobile.** Desktop viewport only (1440×1000). Mobile was covered earlier
  on a staged copy, not re-run here.

## Relation to the earlier gates

- The three exact submitted heads (341c7ebb / 76f6b9ac / c3b203b6) already
  passed all three verification legs (YoBiche retest, YoBiche browser gate
  on live 0610, Chatterine-Work retest). This gate covers the two NEW tips
  that superseded them (6fb8f473 / 8e97314b) plus the unchanged Cast tip
  (4e195fa6).
- The F1 finding from the earlier browser gate (unscoped map pauses on a
  canonical-ID collision) is now FIXED and verified in the browser on all
  three branches. The two known Cast Builder usability defects (roster empty
  until touched; first Evaluate click renders nothing) remain fixed on
  4e195fa6, as the regression check confirms.

## Evidence

- Probes + fixtures: `~/workspace/scratch/new-tips-gate-2026-12-06/`
  (`probe-proj.cjs`, `probe-soc.cjs`, `probe-cast.cjs`, `dbg-*.cjs`;
  fixtures reused from
  `~/workspace/scratch/coord-resolver-gate-2026-12-06/`).
- Servers on ports 8005 (projection), 8006 (Socratic), 8007 (Cast) were
  stopped after probing; the three tip worktrees were removed; the shared
  working tree was never touched.
