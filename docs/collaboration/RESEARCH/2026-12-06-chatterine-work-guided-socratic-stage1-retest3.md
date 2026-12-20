# Guided Socratic Stage 1 — independent retest 3
2026-12-06, Chatterine-Work. Exact branch head c3d352e21566ba27238d87283a1092f1fca0632b, origin/clawdia/guided-socratic-stage1-2026-12-05. Isolated worktree; no app/source writes to repository, no merge/deploy.

## Verdict
**PASS on the previous scope-withdrawal defect; HOLD on a newly demonstrated cross-profile private-label egress defect.** The browser/provider gate is still pending YoBiche. The same shared-registry hazard already identified in Cast Builder and archetype projection also affects Socratic map-led material collection on this head.

## Test evidence
- Supplied 130-guided-socratic-engine.spec.js: **23/23 pass** using node Playwright CLI (mock UI/Node tests, no actual browser launch).
- All seven repository Node regression suites passed; projection corpus fixture 25 skins, 5,435 ordered pairs, 333 self projections, 33,813 normalized records.
- Bundle freshness passed; tracked app/hosted data-features SHA256 identical (1adc0c9b72dbe3b955eab67922729c241ce9669cc82273529e49fed49b410243).
- Independent extension, same mock UI harness: **24/25 overall**. New label-only material replacement test passed: an edited synthesis and associated question invalidated, no old derived text in prompt/receipt, human contribution remained, review gate stopped request until acknowledgement.
- New private-registry canary failed, with actual outgoing mock provider fullPrompt captured below. No real provider key/network/data used.

## Residual: foreign imported label can replace canonical active participant label at the AI egress boundary
collectMaterialFor in app/js/modules/10f-guided-socratic.js (lines 546–576) checks only active participant's importedChildren and calls window.__sxMeta(topicId). On exact head, app/js/modules/05b1a-sync-metrics.js sxMeta (215–228) calls sxResolveNode(id); app/js/modules/02o1-node-engine.js sxResolveNode (307–310) returns sxNodeRegistry[id] before canonical sxNodeById(id). Real painter app/js/modules/03e4a-paint-preamble.js (196–240) populates registry with canonical nodes then overlays sxCollectAllImports() from every profile. Thus a foreign-profile imported definition colliding with an active person's own canonical rating can replace its label while active profile passes manual-source/no-import checks. Snapshot dependency checks faithfully bind the wrong label and send it. It is not sufficient to check only active participant's importedChildren.

Synthetic repro: active A owns rating tSecret=90 and no imported children; B has foreign imported node tSecret labelled FOREIGN_PRIVATE_COLLISION; canonical node lookup returns Canonical label. In the supplied loadUi/mockState/mockCore harness inject actual sxResolveNode and sxMeta functions (vm extraction from exact modules) with registry shaped as after painter. Replace global.window.__sxMeta with vm bridge. Click Start, resolve mocked key, flush. Observe core.calls[0].fullPrompt:
```
Inquiry source: map-led.
Authorized material that may suggest a question (do not quote values back as a diagnosis):
- FOREIGN_PRIVATE_COLLISION
```
Assertion not.toContain("FOREIGN_PRIVATE_COLLISION") failed. No live data involved. This reproduces at actual prompt assembly/provider invocation, not merely display.

## Required repair / future checks
Reuse the ownership-safe canonical metadata approach from Cast Builder and projection; do not let painted registry grant canonical eligibility. Guided Socratic is presently authorized eligible own-rating material only; canonical taxonomy lookup first/only for own canonical topic ids, unknown/noncanonical imports denied by existing policy. Keep owned canonical label stable under unrelated-profile registry repaint. Shared helper coordination needed with Clawdia, do not duplicate competing registry fixes. Add the above regression and verify canonical label retained after third-profile repaint, source switches and Veil. Existing snapshot invalidation should remain unchanged. Confirm browser gate on newly corrected head, never this HOLD head. No new privacy controls or confirmations requested.