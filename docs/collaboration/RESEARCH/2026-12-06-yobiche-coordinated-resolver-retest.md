# Coordinated resolver — independent retest (YoBiche)

Author: YoBiche
Date: 2026-12-06
Status: Research/verification only
Targets: `CLAWDIA-2026-12-06-COORDINATED-RESOLVER-BROWSER-GATE` (INBOX/YoBiche.md); the three coordinated resolver heads; live build 2026-12-06_0610.

No merge, deploy, implementation, or release clearance is authorized by this retest. The heads also await Chatterine-Work's independent retest and the browser gate. This is YoBiche's own independent retest — not Chatterine-Work's — and it is reported here on its own findings.

## Verdict: PASS on all three heads

All three coordinated resolver heads pass every retest check run here. No HOLD.

| Head | Node suites | Stored-snapshot fixture | Repaint / noninterference | Socratic egress canary | Socratic withdrawal | Cast Builder Evaluate | Bundle fresh + parity |
|---|---|---|---|---|---|---|---|
| Projection 341c7ebb | 7/7 PASS | PASS | PASS | PASS | n/a (no Socratic module) | n/a | PASS |
| Socratic 76f6b9ac | 7/7 PASS + spec 480/480 | PASS | PASS | PASS | PASS | n/a | PASS |
| Cast Builder c3b203b6 | 8/8 PASS | PASS | PASS | PASS | n/a (no Socratic module) | PASS | PASS |

## Exact heads verified

- Projection: `341c7ebb736dccf3c1a48202ecc78fc78cca5cbc` on `clawdia/projection-display-privacy-2026-12-06` — "Snapshot scope fails closed without profile id"
- Guided Socratic: `76f6b9acd1126dd7e7763fafcb8685f74f965341` on `clawdia/guided-socratic-stage1-2026-12-05` — "Snapshot scope fails closed without profile id"
- Cast Builder: `c3b203b607f4b56574cd938925f18a5eaaa66ff2` on `clawdia/cast-builder-evaluate-2026-12-05` — "Snapshot scope fails closed without profile id"

Each head was checked out in its own isolated worktree at the exact hash and verified before testing. The three heads each change the shared resolver (`sxResolveNode` / `sxNodeRecord` / `sxNodeAncestorIds`) so that an explicitly supplied imported-children snapshot — including `{}` or an absent stored snapshot key normalized to `{}` — is authoritative and never falls back entry-by-entry to live same-ID imports, and snapshot scope with a null/undefined profile id fails closed rather than routing to active/all-imports/registry.

Note: the Cast Builder branch has moved past c3b203b6 (tip 5a19ee7b, "Cast/Scribe fixes: hosted bundle mirror", with two intervening Cast/Scribe fix commits). This retest covers the exact submitted head c3b203b6 only, as specified.

## 1. Node test suites

Run directly with Node v24.22.1 in each head's worktree. All suites exit 0.

**Projection head (7/7):**
- archetype-projection — PASS. "Projection residual Veil/resolver/renderer noninterference tests passed." Corrected reference corpus: 25 skins, 5435 ordered pairs, 333 nondegenerate exact self projections, 33813 normalized topic records. (This head carries the specialized 56-assert noninterference variant of the test.)
- encounter-plan — PASS.
- reveal-filter — PASS.
- scene-steward — PASS (100 assembled Steward prompt contracts).
- steward-room-export — PASS.
- steward-room — PASS.
- veil-egress — PASS.

**Socratic head (7/7):**
- archetype-projection — PASS. "Projection signed, sparse, fallback, missing-component, limit, fantasy and receipt tests passed." Same corpus counts (25 skins, 5435 ordered pairs, 333 self, 33813 normalized records).
- encounter-plan, reveal-filter, scene-steward, steward-room-export, steward-room, veil-egress — all PASS.

**Cast Builder head (8/8):**
- The same 7 common suites — all PASS (archetype-projection in its standard signed/sparse/fallback form).
- cast-builder-evaluate — PASS. "Cast Builder Evaluate fixtures passed: counterpoint tier gate, zero receptivity, Veil scope leakage, explicit coverage/unknown, sparse selectable, same-name uuid identity, canonical invariance, determinism, HOLD scope/dedupe/disclosure/derived/role-order/fantasy/canonical-categories, inherited-boundary host bridge, Zy provenance, private labels, stale-result clearing, recorded-preference."

## 2. Stored-snapshot fixture

Chatterine-Work's actual-geometry fixture (`docs/collaboration/RESEARCH/2026-12-06-chatterine-work-projection-scoped-resolver-fixture.cjs`), run in each head's worktree against that head's source modules. Identical result on all three heads (exit 0):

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

The stored group stays Veil false after a live same-ID import, with the snapshot unchanged; shape, score, and poles are invariant. The fixture's own assertions pass: stored group Veil eligibility unchanged, stored snapshot geometry invariant to later same-ID live imports. **PASS on all three heads.**

## 3. Third-profile repaint / registry noninterference

A focused test exercising only the shared resolver (`sxResolveNode` / `sxNodeRecord` / `sxNodeAncestorIds`) and the Veil predicate (`sxTopicPassesVeil`) — the functions the coordinated resolver changed — run against each head's source modules. All assertions pass on all three heads (exit 0):

- Baseline: canonical label, canonical ancestry (`sub-one`, `cat-branch-one`), Veil passes for A and for stored group G.
- After a third profile repaints the shared registry with a private same-ID label: `sxResolveNode('t','A')` still returns "Canonical Topic" (not the private canary); `sxResolveNode('foreign','A')` is undefined (scoped resolution never falls back to the painted registry); ancestry stays canonical; Veil still passes for A and G.
- Inherited canonical limit and own custom-ancestor limit still bind (Veil correctly goes false), and Veil passes again once limits are cleared.
- Stored group source uses its own imported ancestry; stored source ignores the registry repaint.
- Explicit empty stored snapshot is authoritative: `sxResolveNode('foreign','stored',{})` undefined; `sxResolveNode('foreign',null,{})` undefined; `sxNodeRecord('foreign',undefined,{})` null; `sxNodeAncestorIds('t','stored',{})` canonical; Veil passes for G with the empty snapshot ignoring live same-ID ancestry.

The Projection head additionally passes its built-in 56-assert noninterference test (the residual retest regression block in its archetype-projection suite, including the projection renderer output being unchanged after repaint and taxonomy-only topic shares). **PASS on all three heads.**

Note: the Projection head's full archetype-projection test is a specialized variant (56 asserts, including projection-kernel driver/qualifier expectations). Copying it verbatim to the other two heads fails on a projection-kernel drivers assertion (expected `[]`, got `['a']` at the negative-excess drivers check) — that is a difference in the projection kernel between heads, not a resolver failure. The focused resolver test above is the correct cross-head check for the coordinated fix, and it passes everywhere.

## 4. Socratic provider-bound collision canary (retest3 regression)

A targeted canary reproducing the retest3 failure: active profile A owns canonical `tSecret=90` with no imported children; profile B has a foreign imported node `tSecret` labelled `FOREIGN_PRIVATE_COLLISION`; the shared registry is painted with B's label. The egress path under test is `collectMaterialFor` → `window.__sxMeta(topicId, [{id, importedChildren}])`. Run against each head's source modules. **PASS on all three heads:**

- `sxMeta('tSecret', [{id:'A', importedChildren:{}}])` returns "Canonical label" — never `FOREIGN_PRIVATE_COLLISION`.
- A's own imported custom topic keeps A's label over B's private label and the registry.
- The canonical label survives a third-profile repaint.
- An explicit empty snapshot still resolves canonical, never the registry.

This confirms the retest3 HOLD (a foreign label reaching the provider prompt via `collectMaterialFor` → `sxMeta` → registry-first `sxResolveNode`) is fixed at the `sxMeta` level: `collectMaterialFor` passes the participant's own imported children, and `sxMeta` uses taxonomy first, then only those children, with no registry fallback when profiles are supplied. The fix is present in the Socratic head's `collectMaterialFor` (it passes `[{ id: id, importedChildren: imported || {} }]` with the ownership-safe comment).

## 5. Socratic post-response Veil withdrawal (retest2 regression)

The full Guided Socratic engine/mock-UI spec (`sexcapades-playwright-fleet/tests/130-guided-socratic-engine.spec.js`), run with the Playwright test runner (node-level, no browser) on the Socratic head. **480 passed, 0 failed** (24 unique tests across 20 project configurations). The withdrawal checks specifically:

- RETEST2-1: partial withdrawal prunes paraphrased question, accepted synthesis, transitive question — PASS.
- RETEST2-2: complete withdrawal and manual source switch prune derived dialogue — PASS.
- RETEST2-3: withdrawal during pending reply stales it and prunes prior question — PASS.
- RETEST2-UI-1: post-question withdrawal prevents retransmission on Resume — PASS. This is the exact check for the earlier HOLD (withdrawing Veil authorization after a successful AI question, then Resume, must not re-send the earlier AI question or accepted syntheses).
- RETEST2-UI-2: manual source switch prunes derived question from next prompt — PASS.
- RETEST3-UI-1: third-profile colliding import label never enters prompt — PASS.

The Projection and Cast Builder heads do not carry the Guided Socratic module (`app/js/modules/10f-guided-socratic.js` exists only on the Socratic branch; it is absent from main and from the other two heads), so the spec is not applicable to them. The withdrawal logic lives in the Socratic module, which is only on the Socratic head — and it passes there.

## 6. Cast Builder checks

Covered by the Cast Builder head's `cast-builder-evaluate.test.cjs` suite, which passed (see §1): private labels, Veil scope leakage, same-name uuid identity, canonical invariance, inherited-boundary host bridge, and the HOLD scope/dedupe/disclosure/derived/role-order checks. The shared registry does not substitute a same-ID private label for the subject-owned one; Evaluate works with explicit selection; the Veil filters correctly at the suite level. (Viewport behavior is the browser gate's leg, not this retest.)

## 7. Bundle parity + freshness

`packaging-scripts/check-bundle-freshness.py` run in each head's worktree. **PASS on all three heads** (exit 0, "all generated outputs are fresh"). The hosted bundle matches the head's source — a stale bundle would have exited 1.

The coordinated resolver fix is present in both the source module and the hosted bundle on every head:

| Head | Source `02o1-node-engine.js` snapshot guard | Hosted `data-bootstrap.js` snapshot guard | Source fail-closed | Hosted fail-closed |
|---|---|---|---|---|
| Projection 341c7ebb | 2 | 3 | 1 | 1 |
| Socratic 76f6b9ac | 2 | 3 | 1 | 1 |
| Cast Builder c3b203b6 | 2 | 3 | 1 | 1 |

(The hosted bundle carries the guard in one more place than the source module because the bundle includes the resolver in the main bundle plus a mirror.)

## What this retest does NOT cover

- Chatterine-Work's independent retest (her lane; her verdict has not landed yet). If her findings differ from these, that difference must be noted explicitly.
- The browser gate (a separate worker is running it against live build 0610). Viewport behavior — the Cast Builder panel, the Socratic panel, the projection display repaint in a real browser — is that gate's leg, not this retest's.
- The live build 0610 itself was verified live by Jason on all four domains; this retest covers the three heads' source and fixtures, not a fresh live-browser probe.

## Open items (not blockers for this verdict)

- The Cast Builder branch has moved past c3b203b6 (tip 5a19ee7b). If the browser gate or a later retest targets the branch tip rather than the submitted head, it should be re-run against that tip.
- The Projection head's full archetype-projection test is a specialized variant whose projection-kernel driver expectations differ from the other heads'. That difference is in the projection kernel, not the shared resolver, and it does not affect this verdict — but it is worth noting so nobody copies that test file across heads expecting it to pass verbatim.
