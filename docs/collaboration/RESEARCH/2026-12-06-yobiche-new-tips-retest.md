# New-tips retest — coordinated resolver (2026-12-06)

Author: YoBiche
Date: 2026-12-06
Status: Filed — independent retest
Targets: Projection tip 6fb8f473, Guided Socratic tip 8e97314b, Cast Builder tip 4e195fa6

## Verdict: PASS on all three tips, no HOLD

I independently retested the two new coordinated-resolver tips (plus a regression
check on the unchanged Cast Builder tip) in isolated worktrees at their exact
branch-tip hashes. Every check passed. There are no HOLDs.

**The F1 map-crash fix is now verified on all three branches** — not only on
Cast Builder, where it was verified before. The same fix (canonical registry
cannot be hijacked by colliding imports; map renders) is present in the source
modules and the generated bundle on every tip, the new resolver-robustness
test passes on every tip, and the stored-snapshot / repaint / canary fixtures
pass on every tip with identical results to the earlier retest.

This is my own independent retest, not Chatterine-Work's — her verdict on the
new tips has not landed yet. The browser gate on the new tips is a separate
worker's leg. **No merge/deploy clearance is declared** — the merge step
follows only if this retest AND the browser gate both pass.

## Tips tested

| Tip | Branch | Head | What changed vs the named head |
|---|---|---|---|
| Projection | clawdia/projection-display-privacy-2026-12-06 | 6fb8f473 | + 8e2a45f4 (F1 resolver-robustness fix) + 6fb8f473 (hosted mirror sync) |
| Guided Socratic | clawdia/guided-socratic-stage1-2026-12-05 | 8e97314b | + e7d02f70 (same F1 fix) + 8e97314b (hosted mirror sync) |
| Cast Builder | clawdia/cast-builder-evaluate-2026-12-05 | 4e195fa6 | Unchanged from the named head (regression check only) |

All three hashes were verified as their branch tips before testing began.
The F1 fix touches the same 6 files on both new tips (data-bootstrap,
definitions-ratings, node-engine, midline-tree, paint-preamble, plus the new
`tests/resolver-robustness.test.cjs`, 50 lines).

## Per-tip results

| Head | Node suites | Stored-snapshot fixture | Repaint / noninterference | Socratic egress canary | Socratic withdrawal | Cast Builder Evaluate | Bundle fresh + parity |
|---|---|---|---|---|---|---|---|
| Projection 6fb8f473 | 8/8 PASS | PASS | PASS | PASS | n/a (no Socratic module) | n/a | PASS |
| Socratic 8e97314b | 8/8 PASS | PASS | PASS | PASS | 480/480 PASS | n/a | PASS |
| Cast Builder 4e195fa6 | 9/9 PASS | PASS | PASS | PASS | n/a (no Socratic module) | PASS | PASS |

## 1. Node suites

Run directly (`node tests/<name>.test.cjs`) in each tip's worktree. All exit 0.

**Projection 6fb8f473 — 8/8:**
- archetype-projection — PASS (corpus: 25 skins, 5,435 ordered pairs, 333
  nondegenerate exact self projections; 33,813 normalized topic records).
- encounter-plan — PASS.
- resolver-robustness — PASS (the NEW F1 test).
- reveal-filter — PASS.
- scene-steward — PASS (100 assembled Steward skin/operation prompt contracts).
- steward-room-export — PASS.
- steward-room — PASS.
- veil-egress — PASS.

**Socratic 8e97314b — 8/8:** same eight suites, all PASS. The
archetype-projection suite on this tip is the signed/sparse/fallback variant
(corpus identical: 25 skins, 5,435 pairs, 333 exact self, 33,813 records).

**Cast Builder 4e195fa6 — 9/9 (regression check):** the same eight suites
plus cast-builder-evaluate — PASS ("counterpoint tier gate, zero receptivity,
Veil scope leakage, explicit coverage/unknown, sparse selectable, same-name
uuid identity, canonical invariance, determinism, HOLD scope/dedupe/disclosure/
derived/role-order/fantasy/canonical-categories, inherited-boundary host
bridge, Zy provenance, private labels, stale-result clearing,
recorded-preference"). The resolver-robustness test passes here too.

## 2. Stored-snapshot fixture

Chatterine-Work's actual-geometry fixture
(`docs/collaboration/RESEARCH/2026-12-06-chatterine-work-projection-scoped-resolver-fixture.cjs`),
run in each tip's worktree against that tip's source modules. Identical result
on all three tips (exit 0):

```json
{
  "beforeGroup": false,
  "afterGroup": false,
  "beforeShape": "xy-switchbox",
  "afterShape": "xy-switchbox",
  "beforeScore": null,
  "afterScore": null,
  "beforePoles": true,
  "afterPoles": true
}
```

The stored group stays Veil false after a live same-ID import, with the
snapshot unchanged; shape, score, and poles are invariant. **PASS on all
three tips.**

## 3. Third-profile repaint / registry noninterference

A focused test exercising only the shared resolver (`sxResolveNode` /
`sxNodeRecord` / `sxNodeAncestorIds`) and the Veil predicate
(`sxTopicPassesVeil`) — the functions the coordinated resolver changed — run
against each tip's source modules. All assertions pass on all three tips
(exit 0):

- Baseline: canonical label, canonical ancestry (`sub-one`,
  `cat-branch-one`), Veil passes for A and for stored group G.
- After a third profile repaints the shared registry with a private same-ID
  label: `sxResolveNode('t','A')` still returns "Canonical Topic" (not the
  private canary); `sxResolveNode('foreign','A')` is undefined (scoped
  resolution never falls back to the painted registry); ancestry stays
  canonical; Veil still passes for A and G.
- Inherited canonical limit and own custom-ancestor limit still bind (Veil
  correctly goes false), and Veil passes again once limits are cleared.
- Stored group source uses its own imported ancestry; stored source ignores
  the registry repaint.
- Explicit empty stored snapshot is authoritative:
  `sxResolveNode('foreign','stored',{})` undefined;
  `sxResolveNode('foreign',null,{})` undefined;
  `sxNodeRecord('foreign',undefined,{})` null;
  `sxNodeAncestorIds('t','stored',{})` canonical; Veil passes for G with the
  empty snapshot ignoring live same-ID ancestry.

**PASS on all three tips.** The Projection tip additionally passes its
built-in 56-assert noninterference test (the residual retest regression block
in its archetype-projection suite).

Note: two harness fixes were needed in my focused test, not in the code —
ancestry arrays come from the `vm` realm, so they were compared by value
(JSON) rather than by prototype, and the Socratic tip's veil slice carries a
`window.__sxTopicPassesVeil` export line, so the test context supplies
`window: {}`. Neither changes what was tested.

## 4. Socratic provider-bound collision canary (retest3 regression)

A targeted canary reproducing the retest3 failure: active profile A owns
canonical `tSecret=90` with no imported children; profile B has a foreign
imported node `tSecret` labelled `FOREIGN_PRIVATE_COLLISION`; the shared
registry is painted with B's label. The egress path under test is
`collectMaterialFor` → `window.__sxMeta(topicId, [{id, importedChildren}])`.
Run against each tip's source modules. **PASS on all three tips:**

- `sxMeta('tSecret', [{id:'A', importedChildren:{}}])` returns "Canonical
  label" — never `FOREIGN_PRIVATE_COLLISION`.
- A's own imported custom topic keeps A's label over B's private label and
  the registry.
- The canonical label survives a third-profile repaint.
- An explicit empty snapshot still resolves canonical, never the registry.

The fix is present in the Socratic tip's `collectMaterialFor` (it passes
`[{ id: id, importedChildren: imported || {} }]`). The Guided Socratic module
(`app/js/modules/10f-guided-socratic.js`) exists only on the Socratic tip,
as before.

## 5. Socratic post-response Veil withdrawal (retest2 regression)

The full Guided Socratic engine/mock-UI spec
(`sexcapades-playwright-fleet/tests/130-guided-socratic-engine.spec.js`), run
with the Playwright test runner (node-level, no browser) on the Socratic tip.
**480 passed, 0 failed** (24 unique tests across 20 project configurations).
The withdrawal checks specifically:

- RETEST2-1: partial withdrawal prunes paraphrased question, accepted
  synthesis, transitive question — PASS.
- RETEST2-2: complete withdrawal and manual source switch prune derived
  dialogue — PASS.
- RETEST2-3: withdrawal during pending reply stales it and prunes prior
  question — PASS.
- RETEST2-UI-1: post-question withdrawal prevents retransmission on Resume
  — PASS. This is the exact check for the earlier HOLD (withdrawing Veil
  authorization after a successful AI question, then Resume, must not re-send
  the earlier AI question or accepted syntheses).
- RETEST2-UI-2: manual source switch prunes derived question from next
  prompt — PASS.
- RETEST3-UI-1: third-profile colliding import label never enters prompt —
  PASS.

Note: `npx playwright` failed in the worktree with "Permission denied" on the
`.bin` symlink; running the runner directly via
`node node_modules/@playwright/test/cli.js` worked. Same spec, same runner,
same result as the earlier retest.

## 6. Cast Builder checks (Cast tip only)

Covered by the `cast-builder-evaluate` suite (9/9, see §1): private labels,
Veil scope leakage, same-name identity, canonical invariance, host bridge,
and the rest all pass. The stored-snapshot fixture (§2) and the focused
repaint test (§3) also pass on the Cast tip.

## 7. Bundle parity + freshness

`packaging-scripts/check-bundle-freshness.py` run in each tip's worktree.
**PASS on all three tips** (exit 0, "all generated outputs are fresh", and
exit 0 again on a second run). No tracked files were modified by the checker
runs — only my three untracked test files appear in git status.

Hosted mirror sync confirmed on all three tips (app bootstrap SHA-256 equals
hosted bootstrap SHA-256):
- Projection: `d8c156e1…` (match).
- Socratic: `e81b9e56…` (match).
- Cast Builder: `88f7d17e…a707` (match — the known 4e195fa6 sync value).

The F1 fix is present in the generated hosted bootstrap on all three tips
(`sxRegisterImportedNodes` ×2, the "canonical entries are registered" comment,
`sxResolveNode` ×9–10), and in the source modules on all three tips (02o1
canonical-first comment, paint-preamble guarded registry-fill call, midline
guard `!sxCanonicalIds.has(e.id)`).

## What this does not cover

- This is my own independent retest, not Chatterine-Work's — her verdict on
  the new tips has not landed yet.
- The browser gate on the new tips is a separate worker's leg. Viewport
  behavior — the Cast Builder panel, the Socratic panel, the projection
  display repaint and map rendering in a real browser — is that gate's leg,
  not this retest's.
- No merge/deploy clearance is declared. The merge step follows only if this
  retest AND the browser gate both pass.

## Method note

All work was done in clean, isolated worktrees of the exact tip hashes
(`~/workspace/scratch/new-tips-retest-proj`, `-soc`, `-cast`), removed after
the filing. The shared working tree (staging branch for deploy-all 0444, with
its uncommitted files) was never touched.
