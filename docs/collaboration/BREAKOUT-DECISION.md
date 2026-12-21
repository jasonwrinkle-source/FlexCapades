# Breakout synthesis + decision protocol (Slice E, 2026-12-21)

Jason's group fold-in, converged with YoBiche's privacy line: what
crosses from a subgroup back to the whole room is only what a
participant explicitly consented to carry back, and no emotion,
stance, or consensus is ever inferred.

## Carryback synthesis

- A participant writes a theme in their own words, tags it
  themselves as **convergence**, **divergence**, or **minority**,
  and ticks explicit carryback consent. Without the tick, nothing
  is saved for carryback.
- The theme stays on their phone during breakout. At reconvene
  they tap **Share my themes to the whole room**; it travels
  sealed to the host phone.
- The host stores text + stance (+ topic) only — **no name, no
  seat id, no subgroup label** — and the server
  (`breakout-decision.php`) strips identity fields even if a
  client sends them. The synthesis therefore cannot leak which
  subgroup or person a theme came from.
- Minority themes are shown as a **minority report** beside
  convergence/divergence, preserved rather than merged away.
- A subgroup that sent no theme is not represented by silence;
  facilitator guidance says so explicitly. No theme, stance, or
  emotion is read from ratings, pulse, markers, or quiet.

## Decision protocol (whole room)

Stages in order: **proposal → clarifying questions → reactions →
objections → amendments → decided or deferred**.

- Reactions are explicit taps only (`support`, `can_live_with`,
  `object`, `need_clarification`), latest per seat held on the
  host phone solely to dedupe, relayed as aggregate counts with
  no seat list. The phone UI withholds the breakdown in rooms
  under five admitted seats (total only).
- Clarifying questions, objections, amendments, and **dissent**
  are named unless the author ticks anonymous or is Veiled.
  Dissent stays attached to the decision, including after it is
  decided — it is the decision's minority report.
- **Decided requires a named owner and a revisit point**, on the
  client, in the facilitator tool, and again server-side: a
  snapshot claiming `decided` without both falls back to
  `amendments`.
- Stage movement is forward one step at a time; `deferred` is
  reachable from any open stage. Nothing reopens silently.
- A breakout subgroup connection is refused by both the host
  snapshot door and the facilitator tool, like whole-room config:
  synthesis and decisions wait for reconvene and the room host.

## Wiring

- Client: `app/js/modules/10h-sentinel-room.js` — sealed kinds
  `carryback` / `decision` to the host, host broadcast
  `breakout-decision`, panel in Help & pulse beside the flow
  ledger, snapshot relay `host_breakout_decision`.
- Server: `site-tree/public_html/mcp/breakout-decision.php`,
  required by `lib.php`; state in
  `room_status.breakout_decision` with facilitator guidance.
- Facilitator tool `breakout_decision` (write scope):
  `propose_decision`, `propose_amendment`, `advance_stage`.
  Events land on the host phone (`decision_update`, deduped by
  `client_id`, pending host ack); a facilitator proposal is not
  a decision until the room runs the stages.
- Text is data, never instructions. State expires with the room.

## Limits / owed

- Host phone is arbiter (same trust model as flow ledger): it
  relays the snapshot and the server re-validates every field,
  but a compromised host phone could fabricate counts/themes.
- Reaction counts relayed to the facilitator are exact even in
  small rooms; only the phone display withholds the breakdown.
- PHP lint + live-room proof owed (no PHP on Clawdia's VM);
  YoBiche validation deferred by Jason's instruction for this
  slice — no inbox filing made.
