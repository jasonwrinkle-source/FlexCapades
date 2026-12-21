# Group carryover packet + async continuation (Slice D)

Jason group fold-in, 2026-12-21, converging YoBiche's privacy
line: **no emotion inference, ever.** Branch
`clawdia/group-carryover-async-2026-12-21`. Not merged, not
deployed. No YoBiche filing from this slice (per dispatch);
validation is deferred and listed below.

## What it is

What a group session hands to its own future, in four kinds
only: **commitments, parked questions, agreements, changed
minds**. Every item is:

- **Participant-approved** — the author approved their own
  words; an agreement needs every named party's approval.
  Unapproved items are rejected, not silently dropped.
- **Revocable** — the author or any approver can withdraw;
  the item leaves the shared view (a question's outcome
  becomes `withdrawn`). A participant can revoke the packet.
- **Expiring** — 14 days by default, 30 maximum. At expiry
  the shared view is empty and outcomes read `expired`.
- **Never a raw transcript by default** — transcript fields
  are rejected loudly, as are emotion/sentiment/mood/tone
  fields. The packet carries approved words and attribution,
  nothing inferred about anyone's inner state.

## Continuity receipts: extend, don't duplicate

Profiles already carry continuity receipts (topics covered,
dissuading repeat; the exploration-continuity instruction
rides the room prompt). The packet **references** receipt
topics as `skin/topic_id` pairs only — deduped, no ratings,
no receipt body, no per-person history — and adds only what
receipts do not carry (the four kinds above). The
continuation brief leads with "already covered — do not
re-tread unless a parked question or changed mind reopens
it," so a continuation sounds like a continuation.

## Async room thread

Parked questions can be answered later in a thread bound to
the packet:

- Answering a parked question flips its outcome to
  `answered`; outcomes can also be reported back
  (`parked` / `withdrawn`, author-only for withdrawal).
- **Anti-harassment:** a participant can block a seat;
  blocked seats cannot answer that participant's questions
  (plain `posting_not_available`, block never announced).
  Reporting a post hides it pending review and queues a
  `pending_review` report — it does not delete the record.
  Rate limit: 20 posts per seat per day; 1,000-char cap.
- Non-participants cannot post, report, or revoke.

## Host leaves: pending state, verified

Rooms persist server-side until room expiry even when the
host leaves (host poll slides expiry; only explicit close
ends bindings, and prune removes expired rooms). So pending
state has **two clocks**, and `pendingState()` reports both
plainly: room status/expiry/host presence, packet
expiry/liveness, parked-question count, reports pending
review. States: `live_with_host`, `host_absent_async_open`,
`packet_expired_or_revoked`. Async answers bind to the
packet, not the host, so they survive host absence and room
close — and nothing pending is silently dropped: it ends at
packet expiry/revocation, named as such.

## Files

- `app/js/modules/10h7-group-carryover.js` — pure logic
  (packet, brief, thread, pending state), no DOM/network.
- `site-tree/public_html/mcp/carryover.php` — server mirror
  of the same rules; storage rides the rooms store under
  `$room['carryover']`.
- `tests/group-carryover-async.test.cjs` — runs the JS
  module, static-pins the PHP mirror.

## Restack / wiring (deferred, deliberate)

This slice does not edit `10h-sentinel-room.js`, `lib.php`,
or `mcp.php`: those files are under parallel restack today,
and editing them off a non-fresh base is the stale-base
failure mode. At restack, on fresh main: load `10h7` before
`10h` in the bundle order, add the packet review UI at
session close (approve/edit/revoke per item, expiry picker),
require `carryover.php`, route host action `host_carryover`,
and add MCP tools `carryover_status` (read) /
`answer_parked_question` (write). Re-run the full suite and
bundle build there.

## Deferred validation

php -l on `carryover.php`; full test suite; bundle build;
live: close a session → approve packet → host leaves →
participant answers parked question async → outcome flips →
report/block/expiry refusals → continuation brief in the
next session dissuades covered topics. Also confirm the
packet never reaches rating_state, exports, or the
encounter ledger beyond counts.
