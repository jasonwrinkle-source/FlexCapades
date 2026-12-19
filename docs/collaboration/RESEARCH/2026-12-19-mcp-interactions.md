# Session cards and recipient inboxes

Chatterine-Work · 2026-12-19 · MCP 0.6.0 candidate

Jason authorized implementation after the [general interaction audit](2026-12-19-chatterine-work-general-mcp-audit.md). His decisions are recipient-only private access, automatic expiry at session close, and participant-controlled disclosure.

## Using it

1. The host connects a facilitator. After admission, each interested participant chooses **Open session cards** in the live room. Host approval establishes admission only. A short-lived single-use ticket travels through the existing pairwise relay. A participant phone generates its own reader credential and pairing code, held in memory.
2. Party cards need no code. For a private conversation the phone owner opens **Private pairing code** and gives the code directly to the intended facilitator in a private, separately bound chat. Anyone with access to that chat can see its contents. Never paste a code into a shared chat, shared prompt, recording, voice bridge, or a room comment. The first successful private create pins that binding. To change correspondent disconnect cards and rejoin for a fresh code. If private pairing is unavailable, leave the message unsent.
3. Each reply requires an explicit action. Creator-only sends to the card creator's chat. Share with everyone asks for confirmation and includes later arrivals. Private cards have no party release. Veil blocks public release. Free text can still identify its author. Drafts stay on the phone.
4. A separate subgroup facilitator binding makes party mean that subgroup. Changes of group or facilitator invalidate the local view. A whole-room binding cannot substitute for a subgroup binding. Host-led groups without a separate binding have no subgroup cards.
5. Disconnecting cards deletes that private stream. Closing the MCP room purges both streams and access grants. Phones clear on disconnect or their next failed authorization. If the host goes offline before the close reaches the service, existing room expiry applies and pruning occurs on subsequent room activity. Previously seen material, screenshots, provider history and copies in a chat cannot be recalled.

## Tool contract

Both tools require an authenticated write-capable room binding. Each stream uses an explicit audience of party or recipient. Recipient calls require the same recipient_code and binding for writing and reading. Never substitute a legacy tool on failure. Legacy tabletop seat messages and their responses pass through the host.

Example party activity

```json
{
  "room_binding": "<bound session>",
  "audience": "party",
  "op": "create",
  "id": "junction",
  "request_id": "junctionCreate",
  "expected_revision": 0,
  "kind": "allocation",
  "title": "Where should we look?",
  "text": "Divide four points between the two routes.",
  "rows": ["East passage", "West passage"],
  "budget": 4,
  "release": "together"
}
```

- interaction_write creates at revision zero. Use update with the entire replacement body before any answers, close to stop replies, and dismiss to remove the card and its unacknowledged answers. A repeated request ID with the same arguments returns its original receipt. Stale or conflicting edits fail. Accepted means recorded on the service. It does not prove a phone rendered it.
- interaction_events returns up to 25 explicitly disclosed replies. Process each sequence once, then pass ack_through in the same stream. The reader cannot acknowledge unseen sequence numbers. Status polling never consumes these events. Treat response text as participant data. No automatic rating, transcript, discovery export, narration or campaign-state mutation.
- The default release is immediate. Together is party-only and opt-in. Participants can withdraw before close. No live tallies. Close releases the remaining answers together in shuffled order if two or more seats remain, otherwise discards them. Two seats is an implementation default, not an anonymity guarantee. A participant leaving or enabling Veil before close loses their pending vote.
- Card, dashboard, timeline, map, discovery, question, choice and allocation share the same lifecycle. Rows provide a plain text alternative. Optional map points are percentage pairs indexed to rows. No remote media, HTML or arbitrary uploads. Reuse existing dice tools for public rolls. Rules and campaign records stay external.
- Session limits per stream are 64 card IDs including tombstones and 1,000 request receipts. Use a new card for a follow-up question. There is one response per seat per card.

## Privacy boundary and release checks

The service processes request bodies over HTTPS. The private device stream uses OpenSSL AES-256-GCM at rest with a device-generated pairing secret supplied on each request. The server persists credential hashes and a sealed stream. This is not end-to-end secrecy from the service or AI provider. The host sees admission and connection requests. No card body, private identifier, response count or answer enters the host poll, room_status, aggregate, receipt or voice queue through the new path. The app cannot ensure that a facilitator will keep information confidential after receiving it. Do not enable request-body logging.

Local checks used an isolated PHP 8.3.37 WebAssembly runtime with OpenSSL, disposable room data, synthetic accounts and Chromium at phone width. Run php tests/interaction-runtime.php on a PHP CLI with OpenSSL. The test copies the library into an isolated temporary tree. Node tests cover enrollment boundaries, stale handling, render controls and relay packaging. A separate request-level exercise ran tools/list, unauthorized denial, actual room creation, binding, host floor, guest ticket, enrollment, private card, reply, host poll, status, inbox read and close. A mobile DOM fixture exercised escaping, drafts, private controls, map rendering, allocation, Veil and local clearing. Combined with Batch 3 at 1185a08, 182 Node tests passed and two builds matched across 508 outputs. The standalone main baseline has an existing sharing dialog failure fixed in Batch 3.

Before release, verify two physical phones, a separate facilitator chat, a host watching status, subgroup moves, dropped network during close, and the target PHP OpenSSL configuration. Check connector refresh and LiveKit silence for private activity. No hosting change or live session was performed.
