# Conversation-completeness audit — 2026-12-21

Jason's question: does the app now cover everything about a
conversation that is needed/helpful/necessary in person-to-person
talk, and extend it sufficiently — the best tool for making
conversations great again? All missing components included, each
with a build-cost class. Audited against FlexCapades main at the
subset-removal commit (single full MCP list, 46 tools).

Cost classes: **S** = surface/wire existing logic (hours, one
lane); **M** = new room feature on existing transport (a day-ish);
**L** = new subsystem / cross-session persistence / protocol.

## Urgent verification: room pulse in the UI — YES

Jason will not be disappointed on pulse. It is surfaced in the
room UI in current main, in one **Help & pulse** panel
(`app/js/modules/10h-sentinel-room.js`, `privateAskHtml`,
rendered in the room card for host and admitted participants):

- **Enjoyment** slider ("not enjoying this / enjoying this"),
  unset until moved, missing is not neutral.
- **Capacity** (discussion skins) / **Endurance** (original
  context) slider via `pulseEnduranceNoun()` — "running low /
  could keep going".
- **Depth** control (`depthControlHtml`): Overview…Dissertation
  defense, label from skin explicitness terms where present.
- **Profile Heat** surfaced (`profileHeatHtml`), noun-skinned.
- **I'm lost** button + **Re-explain / catch me up** in the same
  panel; lost is aggregate-only, names nobody, facilitator cued
  to recap only past a threshold of distinct seats; host sees
  "Several participants signalled they are lost" cue.
- Aggregate low-pulse cue to host/facilitator ("Room pulse is
  low — consider pacing, a pause, or a recap"), no names,
  nothing stored.
- MCP side: `site-tree/public_html/mcp/pulse-signal.php` +
  engagement-pulse test; bands only.

Caveat: panel sits inside the room card below comments — visible
in a room, not on Stager/landing. Discoverability is a UX
question, not an existence question.

## Component audit

| Component | State | Evidence | Cheapest path | Cost |
|---|---|---|---|---|
| Positions (where people stand) | Covered | Widgets, radar/compass/cross-slider/triangle, hypermap | — | — |
| Reasons (why) | Covered | Per-pole sourced reasons, pole-tap overlay, highlight pulse | — | — |
| Openness/receptivity | Covered | Advocacy disc / receptivity ring, appetite vs lean | — | — |
| Common ground ⊙ | Covered | Pair engine, stance sets, Agreements | — | — |
| Difference ⊖ | Covered | Circle Minus operation, stance sets | — | — |
| Complementarity ⋈ | Covered | Communion operation, give/receive | — | — |
| Memory in-room | Covered | Room record, breadcrumbs, notes, agenda, flow ledger | — | — |
| Between-session continuity | Partial | Continuity receipts (90-day fade), carryover packet logic + MCP `carryover_status`/`answer_parked_question`; packet UI unwired | Wire carryover packet into room close/open | S–M |
| Turn-taking | Covered | Floor identification + queue, hold-to-talk, comments | — | — |
| Quiet voices | Partial | Rating-participation row, floor queue visible; no "hasn't spoken" facilitator surface (by design silence ≠ position) | Facilitator-only participation counts (already in conversational ledger counters) rendered as invitation cue, never naming pressure | S |
| Repair — lost ("I don't understand") | Covered | I'm lost button, re-explain private, aggregate recap cue, verbal path via private voice | — | — |
| Repair — misheard ("you didn't get me") | Partial | Group-repair protocol built (`10i1-group-repair.js`, GROUP-REPAIR.md: six steps, explicit triggers only) but **not wired into room UI**; tension marker exists in flow ledger; verbal "I don't think you understood me" works today through facilitator, who can moderate/comment/rule | Wire repair panel + a "You didn't get me" button beside I'm lost (pair: lost = I can't follow; misheard = you can't follow me), broadcast or facilitator-addressed, facilitator mediation steps from existing protocol | S |
| Unanswered/parked questions | Covered | Flow ledger question queue (group/private, asker confirms answered), parked-question MCP tools, async answers via carryover | Surface queue more prominently than inside Help & pulse panel | S |
| Commitments | Covered in-room | Flow ledger commitment capture, opt-in confirmed, facilitator proposal + participant confirm UI | — | — |
| Commitment follow-through | Partial | Carryover packet carries commitments; no next-session "did it happen" check-in surface | On room open with packet: commitments list with done/not-yet, owner-confirmed | S–M |
| Emotional weather / pulse | Covered | Help & pulse panel above | Discoverability pass | S |
| Closure / leaving-with | Partial | Agreements, stance sets, session artifact MCP tool, receipt module; no shared "what we're leaving with" ritual surface | Close-out card assembling agreements + commitments + parked + changed minds (all exist) for room confirmation | S |
| Consent / Veiled | Covered | Veil, rating-sharing ceilings, revocation; group consent charter logic built (`10h5`) but unwired | Wire charter at room open | S |
| Evidence / sources | Partial | Sourced reasons, citations parsed, MCP `topic_evidence`/`reason_source`; no in-room evidence surface when a claim is challenged | Reason overlay already shows reasons; add source line/link there from citation data | S |
| Mode: explore vs decide | Partial | Operations (⊖/⋈/⊙), agenda, breakout decision tool + UI; no explicit room mode declaration facilitator honors | Mode chip (Explore / Decide / Repair / Close) in room config, carried in facilitator brief like Responsa modes | S |
| Changed minds | Partial | `10h6-changed-mind.js` logic + tests; unwired | "I moved / I learned / I'm unconvinced" capture in close-out card | S |
| Accessibility | Partial | `10i-accessibility.js` captions/plain-language logic; wiring is coordinator step per its header | Bundle + caption source wiring | S–M |
| UX friction | Partial | Stager→Sentinel streamlined Dec 19; Help & pulse + flow ledger buried in one long room card; panel proliferation risk | One room drawer with sections; pulse/lost/misheard reachable in ≤2 taps | M |

## Existing but unsurfaced — inventory

Jason expects these in the UI. Each exists as logic/tool/data
with no (or buried) participant-facing surface:

1. **Group repair protocol** (`10i1-group-repair.js`) — six
   steps, tests pass, no room wiring. Flag: wire.
2. **Group carryover packet** (`10h7-group-carryover.js`) —
   pure logic, "wiring is a restack step" per header; MCP
   `carryover_status` exists. Flag: wire close/open.
3. **Changed-mind capture** (`10h6-changed-mind.js`) — logic +
   tests, no UI. Flag: close-out card.
4. **Group consent charter** (`10h5-group-consent-charter.js`) —
   state machine, no render. Flag: room-open charter.
5. **Accessibility captions/plain language**
   (`10i-accessibility.js`) — disjoint module, mount pending.
   Flag: bundle + mount.
6. **Conversational ledger counters** (`10h4`) — participation/
   pace/floor counters, facilitator-invisible. Flag: quiet-voice
   + pace cue surface (aggregate, no naming).
7. **Room aggregate** (MCP `room_aggregate`, info.php) —
   facilitator-only; no host UI view. Flag: host aggregate card.
8. **Meta-feedback** (`record_meta_feedback`, agenda module) —
   host-filed export, participants never see their influential
   tags reflected. Flag: private "what shaped this" view.
9. **Session artifact / guide share / host announce / cohost
   finder** (MCP tools) — facilitator-side only, no room UI.
   Flag: host tools drawer or explicitly facilitator-only by
   ruling.
10. **Evidence tools** (`topic_evidence`, `reason_source`) — no
    in-room source surface. Flag: reason overlay source line.
11. **Flow ledger** — surfaced but buried inside Help & pulse
    panel (queue, markers, commitments). Flag: own section.
12. **Calendar coordination** (3 MCP tools) — agent-side by
    design; no UI needed unless hosts want a decree view.
    Flag: decide, don't drift.
13. **Breakout decision** — UI exists in panel; verify host
    discoverability.
14. **Director steer / LiveKit** — facilitator-side; participant
    surface is voice itself. Not a gap.

## Verdict

Jason's suspicion is right: the missing components are mostly
cheap because the expensive parts — transport, consent model,
aggregate signaling, state machines, tests — already exist.
Nothing on the missing list is an L. The pattern of the last
two days (build disjoint logic, defer wiring) created a
wiring backlog, not a capability backlog. Recommended order:
(1) misheard button + repair wiring, (2) close-out card
(agreements/commitments/parked/changed minds), (3) carryover
open/close wiring + follow-through, (4) charter + accessibility
mount, (5) facilitator aggregate/quiet-voice surface,
(6) evidence source line + mode chip. All S/S–M; one
convergence pass, not six projects.
