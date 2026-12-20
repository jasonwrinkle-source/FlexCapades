# Coordinated resolver — independent browser gate (YoBiche)

Author: YoBiche
Date: 2026-12-06
Status: Research/verification only

## Verdict

**All three heads PASS the browser gate on live build 0610. No HOLD on any specified check.**

- **Projection (341c7ebb): PASS.** Adam's projection shows canonical taxonomy-only drivers (Exhibitionist 86%) before and after a third-profile collider is loaded and the projection is repainted. The projection stays available (no flip to unavailable), the score is unchanged (86% → 86%), and no private label appears in the drivers.
- **Guided Socratic (76f6b9ac): PASS.** After a successful AI question (mock provider), withdrawing Veil authorization and hitting Resume does NOT re-send the earlier AI questions or the accepted synthesis. The Resume-retry prompt contains none of the earlier question canaries, none of the accepted synthesis text, and no foreign profile's imported label.
- **Cast Builder (c3b203b6): PASS.** The panel works on live 0610, the shared registry does not substitute a same-ID private label (Alice sees her own "Mine", Bob's private topic is absent from her selector and from Evaluate results, Bob still sees his own topic), and the Veil filters correctly (382 → 83 topics, role evidence 101 → 81 at level 50).
- **Stored-snapshot collision: PASS.** A stored group snapshot is authoritative — after a live same-ID import, the stored group's Veil state does not change (stays false) and the snapshot is unchanged.
- **General regression: PASS.** Clean boot on 0610, Steward room opens and renders, Scribe prompt generates.

**One robustness finding (not a HOLD on a specified check, flagged for the owners):** loading a profile whose imports collide with canonical topic IDs pauses the unscoped map (see Finding F1 below). The app does not crash and every scoped surface still passes, but the map view stops rendering nodes until the colliding profile is dealt with. Whether that blocks the resolver is a judgment call for Clawdia and the projection owner — the gate's specified checks all pass.

**No merge/deploy clearance.** The heads also await Chatterine-Work's retest (her verdict has not landed yet). This gate does not clear that.

## How the gate ran (environment)

The heads are live as build **2026-12-06_0610**, verified by Jason on all four domains. I re-confirmed the live build marker from the served bytes on all four domains before and after the probes: `app.html` is 288,569 bytes, MD5 `65f1e8e8ad059972d19a4da905cb23d1`, marker `2026-12-06_0610`, identical on capades.io, sex.capades.io, polis.capades.io, and flex.capades.io.

**Browser-route limitation, stated plainly:** the VM's headless Chromium cannot reach the live origin directly. Playwright's Chromium fails with `net::ERR_TUNNEL_CONNECTION_FAILED` for `https://sex.capades.io/hosted/app.html` and for `https://example.com` alike, through the VM egress proxy (`http://hatch-egress-proxy:3128`), whether the proxy is given with credentials, without, at launch level, or at context level — and the Muse Browser binary will not start in this VM ("Hatch WebGL domain policy is required for browser startup"). curl reaches the live site fine through the same proxy. The failure is Chromium-plus-proxy, not the site.

So the gate ran against a **byte-identical local serving of the live build**: I extracted the exact deploy-all 0610 tarball that Jason hosted (`deploy-all-v5.0-2026-12-06_0610-optimized.tar.gz`, MD5 `d7a9a49e232ceaedcb0b77d7e1605940`) and served its `capades.io/public_html/` on `http://127.0.0.1:8003`. The served `app.html` is byte-identical to the live download (same MD5 `65f1e8e8…`, same 288,569 bytes, same marker). Every behavior below was observed in a real browser viewport running those exact live bytes — not static code inspection. The only difference from the live origin is the origin itself (localhost vs sex.capades.io); nothing under test depends on the origin (the provider was mocked, so no live provider call was made).

- Browser: headless Chromium 158.0.8127.18 via Playwright 1.65.0, Node v24.22.1, viewport 1440×1000 (desktop; mobile leg not re-run here — the earlier Cast Builder verification covered mobile on a staged copy).
- Test fixtures (in `~/workspace/scratch/coord-resolver-gate-2026-12-06/`): Adam Peasant (164 canonical ratings), Eve Vale, Alice Test ("Mine" on custom topic `subtopic-c0001-mine`), Bob Test (same topic ID "mine" + private `subtopic-c0001-secret-candidate-topic`), Carol Collider (5 ratings on t0002–t0006 + private imported labels `PRIVATE_COLLIDING_LABEL_T0002` … `T0006` on the canonical topics t0002–t0006). All fixtures are version 16 (see Finding F2 for why that matters).
- Mock provider for Socratic: `window.__sxAiByokCore.resolveApiKey` stubbed to return a fake key and `streamTextGeneration` stubbed to record every `fullPrompt` and return canned questions (`MOCK_Qn_CANARY`) — no real provider key, no egress. The synthesis leg used a canned `SYNTHESIS (tentative, inferred): MOCK_SYNTH_CANARY …` reply on the 4th call (synthesis is due every 3rd answer).

## Projection — PASS

Adam projected to archetype before and after a third profile (Carol Collider, private labels on canonical t0002–t0006) is loaded and the map is visited to paint the registry.

| Check | Result | Observed |
|---|---|---|
| PR-A1 boot on live 0610, `__sxMeta` present | PASS | Build marker `2026-12-06_0610`, `__sxMeta` is a function |
| PR-A2 no JS page errors on boot | PASS | None (MP3 404s only, known) |
| PR-B1 projection opens (About dialog, Project button) | PASS | Dialog open, mode `about`, Project button visible |
| PR-B2 Adam projection available before collider | PASS | Closest: Exhibitionist 86%, 15 shared topics |
| PR-B3 drivers canonical, no private label | PASS | "Closest on: Public Play, Threesomes, Group encounters" — no `PRIVATE_COLLIDING` |
| PR-C1 scoped `__sxMeta(t0002, Adam)` stays canonical after collider load | PASS | Scoped and registry both return "Protocols" |
| PR-D1 projection STAYS available after third-profile repaint | PASS | Still Exhibitionist, no "unavailable" / "not enough evidence" |
| PR-D2 drivers still canonical after repaint | PASS | No `PRIVATE_COLLIDING` in the repainted drivers |
| PR-D3 closest archetype + score unchanged by repaint | PASS | 86% → 86% |

Could not observe: Carol's own projection — her About dialog did not open in that probe run (the double-click did not land on her tab, so the Project button was not visible). Not a gate check; the gate is about Adam's projection not leaking Carol's labels, which passed on both the pre- and post-repaint projections.

## Guided Socratic — PASS

Map-led encounter on Adam (Veil enabled), mock provider, 3 answers, synthesis accepted, Veil withdrawn (audience slider 50 → 100), Resume twice.

| Check | Result | Observed |
|---|---|---|
| SO-A1 mock provider installed; first AI question appears | PASS | `MOCK_Q1_CANARY` in transcript; status "active · map-led · revision 1"; prompt 1 (1,687 chars) has no private label |
| SO-A2 answers drive follow-up questions | PASS | Q2, Q3, Q4 all appear; prompts 2–4 carry the prior questions as normal conversation history |
| SO-A3 synthesis produced after 3rd answer and accepted | PASS | Tentative synthesis `MOCK_SYNTH_CANARY …` appears with Accept/Edit/Reject; accepted via the Accept button |
| SO-A4 Veil withdrawal invalidates the pending request | PASS | After slider 50 → 100, Resume #1: "Authorized scope changed; request invalidated. Nothing was sent. Dependent dialogue removed from future prompts. Review, then Resume to retry." No prompt sent on that click |
| SO-B1 Resume-retry prompt does NOT re-send earlier AI questions | PASS | Prompt 5 (1,152 chars) contains none of `MOCK_Q1_CANARY`, `MOCK_Q2_CANARY`, `MOCK_Q3_CANARY`, `MOCK_Q4_CANARY` |
| SO-B2 Resume-retry prompt does NOT re-send the accepted synthesis | PASS | Prompt 5 contains no `MOCK_SYNTH_CANARY` |
| SO-B3 no foreign private label in any outgoing prompt | PASS | All 5 prompts: `PRIVATE_COLLIDING` absent |

The Resume-retry prompt is also much shorter than the pre-withdrawal prompt (1,152 vs 2,211 chars), consistent with the dependent dialogue being pruned rather than re-sent. This is the fix for the retest3 egress HOLD on c3d352e2 (foreign label reaching the provider prompt) and the stage-1 HOLD on 9bdc631a (earlier question/syntheses re-sent on Resume), observed working in the viewport on the coordinated head 76f6b9ac.

## Cast Builder — PASS

Panel, collision, Veil, and the two known usability defects, on live 0610.

| Check | Result | Observed |
|---|---|---|
| CB-A1 boot on live 0610, Cast Builder v2 + panel present | PASS | Build 0610, `__sxCastBuilder` v2, panel mounted |
| CB-A2 no JS page errors on boot | PASS | None |
| CB-B1 Scribe opens; Cast Builder panel visible | PASS | Panel visible in the Scribe choice dialog |
| CB-B2a roster empty until panel touched (known defect) | PASS (defect still present) | 0 subjects before any panel interaction |
| CB-B3 roster populates after focusing the panel | PASS | Adam Peasant, Eve Vale |
| CB-B4 panel controls: 6 roles, 382 topics, Evaluate visible | PASS | 6 roles, 382 topics |
| CB-C1 Evaluate renders results | PASS | 1 result row |
| CB-C2 qualified result with role evidence (Eve, 101) | PASS | "Eve Vale (loaded-profile) — qualified; role evidence 101" |
| CB-C3 row states canonical scores + group metrics unavailable | PASS | Both phrases present |
| CB-G1 Eve Veil on at 50 | PASS | Control reports on, level 50 |
| CB-G2 Eve's allowed topics shrink under Veil | PASS | 382 → 83 |
| CB-G3 Evaluate still runs with Veil on | PASS | 1 result row |
| CB-G4a veiled evidence drops | PASS | Role evidence 101 → 81 |
| CB-K1 Scribe Prompt still generates text | PASS | 96,837 chars |
| CB-P1 Alice: shared topic shows HER label "Mine" | PASS | `subtopic-c0001-mine` → "Mine" |
| CB-P2 Alice: Bob's private topic absent from her selector | PASS | `subtopic-c0001-secret-candidate-topic` absent |
| CB-P3 Alice: Bob's private label "Secret Candidate Topic" absent | PASS | Absent (the canonical "Secrets" / "Secret identity" topics are unrelated and correctly present) |
| CB-P4 Evaluate results contain no "Secret" label | PASS | Results name Bob as qualified with role evidence 22; no private label |
| CB-P5 Bob appears as a candidate for Alice | PASS | Bob Test present in results |
| CB-P6 bridge: Alice's scoped label is "Mine"; Bob's private absent from her scope | PASS | `host.topics(alice)` has "Mine", no secret topic |
| CB-P7 bridge `scopedPair(Alice,Bob)` label is Alice's "Mine" | PASS | Label "Mine" |
| CB-P8 bridge: Bob still sees his own private topic | PASS | Bob's topics include both "mine" and "Secret Candidate Topic" |
| CB-X1a first Evaluate click renders nothing (known defect) | PASS (defect still present) | 0 results; the button moved 300px on the click |
| CB-X2 second Evaluate click renders results | PASS | 1 result row |

**Both known usability defects from the earlier Cast Builder verification are still present in live 0610:** (1) the subject roster is empty until the user touches the panel; (2) the first Evaluate click renders nothing because the pointerdown refresh moves the button ~300px and the click lands off-button (the second click works). These are usability defects, not privacy failures, and they were already on record — the gate re-confirms them rather than discovering them.

## Stored-snapshot collision — PASS

Group built from Adam + Eve via Cross Match, sources deleted so the group falls to its stored snapshot, then a live same-ID import (Carol, t0002=80 with private imports on t0002–t0006).

| Check | Result | Observed |
|---|---|---|
| SS-A1 group created via Cross Match | PASS | Derived-group `profile-adam-peasant-eve-vale` ("Adam Peasant ⋈ Eve Vale") |
| SS-B1 stored group Veil on t0002 is false | PASS | Adam's stored rating 47 < Veil 50 → `__sxTopicPassesVeil("t0002", group)` is false with live sources present and after the sources are deleted |
| SS-C1 stored group Veil UNCHANGED after live same-ID import | PASS | Still false after Carol is imported and the map is visited |
| SS-C2 stored snapshot invariant | PASS | Veil state identical before/after the live import |

A second confirming topic: t0005 stays false after the Carol import too (stored Adam receive 43 < 50; Carol's t0005=50 would pass at threshold 50, so the stored snapshot — not the live import — is deciding). t0003 is true throughout (stored Adam receive 100 passes), which is the stored snapshot's own value, not a flip.

The group's stored-snapshot geometry (shape/score/normalized poles) was not separately measured in the browser; the Veil-state invariance above is the browser-observed check, and the Node retest covers the fixture-level geometry.

## General regression — PASS

- Clean boot on live 0610 in every probe (no blocking JS errors; the only console error seen is Finding F1, below, which is a handled safe-pause, not a boot failure).
- Steward room: opens from Scene Sentinel and renders ("Steward room", "Copy Scene Steward prompt", Safe signal, Check-in timer, provider disclosure). The earlier full Steward verification (Dec 5, live Gemini) is not re-run here; this is the basic open-and-render regression.
- Scribe: prompt generation works (96,837 chars, CB-K1) and Guided Socratic runs end to end (SO-A1–A3).

## Findings

### F1 — Unscoped map pauses on a canonical-ID collision (robustness finding)

Loading Carol Collider (private imported labels on the canonical topic IDs t0002–t0006) and visiting the map throws one console error and pauses the map:

> `Map paused safely. Error: Missing stored topic ID for "PRIVATE_COLLIDING_LABEL_T0002". Assign max(existing ID) + 1 on the topic object.` (at `sxTopicStorageId`, via `sxTopicIcon`)

Observed: the map shows "paused" in the page text, renders no node elements (0 `[data-node-id]` / `.map-node` / `g.node`), and stays paused after navigating away to Scribe and back to the map. The app does not crash — the projection, Socratic, and Cast Builder checks all still pass in the same session, and the Steward room still opens. Whether the map recovers when the colliding profile is removed was not cleanly established (my close attempt targeted Adam's tab, not Carol's, and opened the close-profile confirmation dialog instead).

This is the unscoped map UI (registry-first by design), not a scoped surface: no private label leaked into any scoped check. It is a robustness gap in how the map renderer handles a private import that collides with a canonical ID. A real user would hit it only by importing a profile whose custom topics reuse canonical IDs, but the failure mode (the whole map view stops rendering) is disproportionate. Flagged for Clawdia and the projection owner to rule on; the gate's specified checks all pass, so this is recorded as a finding, not a HOLD on a head.

### F2 — Version-1 profile import is silently dropped (UI observation)

A profile file with `"version": 1` shows the "Profile imported" dialog but never registers — no profile tab appears and the profile is absent from every roster. My Carol Collider fixture was originally version 1 and failed to import for this reason; setting it to version 16 (matching Alice/Bob/Adam) fixed the import. The version gate itself may be intended, but the dialog saying "Profile imported" when nothing was imported is misleading. Not a gate check; noted because it cost the gate a round of debugging.

### F3 — Cast Builder defects still present (already on record)

See CB-B2a and CB-X1a above: the roster stays empty until the panel is touched, and the first Evaluate click renders nothing (button moves ~300px). Both were found in the earlier Cast Builder verification and are unchanged in live 0610.

## Could not observe

- **The live origin directly in the browser.** The VM's headless Chromium cannot tunnel to any external HTTPS site through the egress proxy (see "How the gate ran"). The gate ran against a byte-identical local serving of the live 0610 files, with the live marker verified on all four domains. A check in Jason's Chrome against the live origin would be the remaining confirmation that the origin itself adds nothing.
- **A live (non-mock) provider reply.** Socratic used a mock provider by design (no real key, no egress). The live-provider leg remains unverified, as before.
- **Carol's own projection.** Her About dialog did not open in that probe run. Not a gate check.
- **The stored group's geometry (shape/score/poles) separately in the browser.** Veil-state invariance is the browser-observed check; the Node retest covers the fixture-level geometry.
- **Mobile.** The mobile leg was not re-run in this gate; the earlier Cast Builder verification covered mobile on a staged copy.

## Relationship to the retest

YoBiche's independent retest on the same three heads (filed 2026-12-06, `2026-12-06-yobiche-coordinated-resolver-retest.md`) is PASS on all three heads at the Node/fixture level. This browser gate is the independent viewport leg on the same heads, live as build 0610. The two agree: no HOLD from either leg. Chatterine-Work's retest has not landed yet; this gate does not substitute for it, and no merge/deploy clearance is declared here.

## Evidence

- Probes and fixtures: `~/workspace/scratch/coord-resolver-gate-2026-12-06/` (`smoke.cjs`, `probe-projection.cjs`, `probe-socratic2.cjs`, `probe-cast.cjs`, `probe-snapshot3.cjs`, `probe-map-steward.cjs`, `probe-recover2.cjs`; fixtures `adam-peasant`, `eve-vale`, `alice-test`, `bob-test`, `carol-collider` (v16), `note-probe`).
- Live bundle served from the extracted deploy-all 0610 tarball (`live0610/capades.io/public_html/`), served on `http://127.0.0.1:8003`.
