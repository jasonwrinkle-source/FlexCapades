# Group convergence (2026-12-21)

Six group slices folded onto `clawdia/mcp-private-restack-2026-12-21`
(head 62f2d6d7) as `clawdia/group-converged-2026-12-21`, for YoBiche
validation. Not merged, not deployed.

## Slices + renames (prefix collisions resolved)

- Accessibility: `10i-accessibility.js` (core bundle, after the room
  module) + `90-accessibility.css`.
- Repair: `10i-group-repair.js` -> `10i1-group-repair.js` (sentinel pack).
- Consent charter: `10h5-group-consent-charter.js` (sentinel pack).
- Changed mind: `10h5-changed-mind.js` -> `10h6-changed-mind.js`.
- Carryover/async: `10h4-group-carryover.js` -> `10h7-group-carryover.js`
  (10h4 is the conversational ledger) + `carryover.php`.
- Breakout/decision: `breakout-decision.php` + client hooks re-applied
  onto the fresh restack `10h-sentinel-room.js` (stale-base copy NOT
  pushed over it).

## Wiring

- `app/data/build-bundle.py`: five sentinel-pack modules added to
  `parts` + `SENTINEL_PARTS` before `10h-sentinel-room.js`;
  accessibility in core `parts` after it.
- `lib.php`: requires `breakout-decision.php` + `carryover.php`;
  host actions `host_breakout_decision` + `host_carryover`;
  `room_status.breakout_decision` + `room_status.carryover`.
- `mcp.php`: tools `breakout_decision` (write), `carryover_status`
  (read), `answer_parked_question` (write) — defs, scopes, handlers,
  dispatch; breakout status narration in `room_status` text.
  Carryover host/state/answer glue written at convergence in
  `carryover.php` (`cap_host_carryover`, `cap_carryover_state`,
  `cap_carryover_answer`) per the slice's wiring spec.

## Deliberately NOT folded here (separate stacks, do not clobber)

- Flow ledger (its own branch): the breakout slice's stale shared
  files also carried flow-ledger hooks; those were stripped, not
  carried — flow wiring lands with its own stack.
- Depth-signal / citations branches: untouched.
- Pulse endurance/capacity noun rename seen in the breakout stale
  base: not carried (belongs to its own slice).

## Deferred / owed

- Room UI for consent charter, changed-mind close prompt, carryover
  packet review, repair tension button (module logic + server wired;
  phone UI per each slice doc).
- Caption sources (TTS/transcript push) + settings panel mount.
- php -l (no PHP on Clawdia VM), full suite + bundle build, live-room
  proof — YoBiche validation.

## Restack fix (2026-12-21, YoBiche FAIL-narrow)

Restacked onto current main (union + citations + flow + depth merged; flow marker sealed/expiry, depth, Capacity preserved). Fixes: breakout_decision tool def closing + annotations (PHP parse), broadcastBreakoutDecision catch logs via sxErrLog, accessibility announce routes through TimerManager, three group tools dispatch via cap_module_call (call_tool stays thin), carryover glue unsets caller `now` and sets packet_id server-side, glue refusal pins added.
