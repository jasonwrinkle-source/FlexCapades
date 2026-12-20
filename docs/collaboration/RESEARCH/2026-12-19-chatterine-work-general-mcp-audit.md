# Shared interactions over MCP

Chatterine-Work · December 19, 2026 · Design review of FlexCapades 6431269 · No runtime changes

## Recommendation

Keep room navigation and ratings intact. Extend the tabletop event model with versioned interactions and an acknowledged event reader. Start with public cards and independent answers. Block private traffic on verified recipient identity and a separate delivery path. A facilitator with a room binding currently has access to participant responses. “Only this phone displays the card” cannot promise secrecy from the host, the service or the model.

## Evidence and gaps

Paths below are relative to the repository. PHP paths are under site-tree/public_html/mcp and room references are in app/js/modules/10h-sentinel-room.js.

| Surface | Working in source | Gap or reuse |
|---|---|---|
| Session | mcp.php 861–1254, 2050–2079 (0.5.0), lib.php 2329. bind_room, update_room_config, room_status. | A binding scopes room access. A claimed seat, nickname or copied invitation alone proves no personal identity. Use existing room policy and admission. |
| Navigation | list_topics, show_topic, highlight_reasons, speak_to_room. Room 7894, 8299. | Reuse focus and narration. Speech is public. Neither a second skin picker nor per-game navigation is needed. |
| Tabletop | tabletop_panel, tabletop_choice, tabletop_dice. lib.php 1638–1740, 2096–2143 and room 3495–3525, 9775–9878. Host approval, party or seat delivery, physical/digital rolls, options and text. | Host approval is labelled delivered_to_phones without a device receipt. Latest 20 retained in UI state, five shown. No durable revision, edit, close or dismiss contract. The 500-event and 200-response bounds can lose history. Duplicate client ID can return an earlier event despite changed payload. First answer per seat/client impedes corrections. |
| Return traffic | Room 3190, 9879, mcp.php 1327–1360. Comments to host and facilitator, tabletop replies via room_status. | Reading marks items picked up and returns bodies in text and structured content. A second consumer or failed read can miss them. lib.php 1638ff exposes latest identifiers, audience and counts. Neither status nor comments should carry confidential traffic. |
| Private and group | Room 540, 2728, 3509, 9664–9736. Admitted sender checked from envelope, Veil-aware display, sealed pair relay, breakout membership, local host/cohost ↔ participant text (1,000 characters, last ten displayed). relay.php 56–259 stores envelopes and routing metadata with sliding six-hour expiry and close cleanup. | No bidirectional MCP whisper thread or independently proven host-blind subgroup. Host forwards seat cards and receives replies. Breakout voice membership grants no text access. Metadata can identify a small group. |
| Discovery | record_breadcrumb, record_note, record_meta_feedback, propose_topic, propose_rating, record_rating, get_ratings, export_receipt. lib.php 1154, 1250, 1287. | Keep these tools. A discovery can link a topic, public interaction revision and agreed takeaway. No automatic transcript, rating or private excerpt. Require separate publication approval. |
| Missing views | Panels can approximate static cards and choices can approximate a single pick. | No general dashboard, safe image, spatial or relationship graph, ordered timeline, constrained allocation, revision-bound form or controlled simultaneous reveal contract. Do not add a tool per renderer. |

The connector advertised the same 18 names. Local Node run passed 37/37 across tests/{tabletop-mcp,private-word-channel,mcp-oauth-room-contract,host-cohost-assignment,breakout-subgroups,voice-breakout,steward-room-bridge,sentinel-room,reveal-filter,veil-egress,steward-meta-phase-a,steward-meta-phase-b}.test.cjs. These include source contracts. No live room, OAuth round trip, PHP execution, production version parity, device delivery or voice privacy verified. Full pre-change Node run had one failure in encrypted-profiles.test.cjs at line 46 (revocation in dialog). Verify that separately before relying on revocation.

## Proposed wire contract

Two additive tools with flat required fields, bounded JSON, enumerated operations and plain text fallback for older connectors. Advertise supported kinds, limits and privacy modes during binding. Reject unsupported confidential modes before writing anything.

- interaction_write(room_binding, id, op, expected_revision, request_id, audience, kind, body, policy). Server assigns creator and revision. Operations create, update, respond, close, reveal and dismiss. Audience is party, subgroup with ID and membership epoch, seat with admission ID, or facilitator with explicit principal. No implicit broadcast. A whisper is a restricted text interaction with reply events in the same thread. Each direction requires permission. A seat can respond on its own phone without model credentials.
- interaction_events(room_binding, cursor, limit, ack_through). Return only caller-authorized events with opaque event ID, interaction ID, revision, action, server time, scoped actor alias and permitted body. Cursor and contiguous acknowledgement are per principal and device. Read is repeatable until ack. Reject forged or cross-room cursors. On expiry return resync_required and a freshly authorized snapshot. Distinguish approved, received, rendered and answered.
- Body kinds card (title, text, rows), board (ordered card IDs), image (approved asset ID, alt), map (nodes, edges, optional coordinates, text list), timeline (ordered dated entries), form (stable field and option IDs, min/max, budget, text length), roll (existing dice contract). Validate references against the same audience. No HTML, executable content, remote tracking URLs or untrusted asset fetches. Validate units, duplicates, total budget and field bounds server-side. Treat replies as data, never tool instructions.

Create at revision zero. Compare and increment content revision on edits. Responses reference that revision and have separate per-seat sequence numbers so simultaneous answers do not invalidate one another. Freeze or restart an answered form explicitly on edit. Same principal, request ID and payload returns original receipt. Different payload conflicts. Reject stale writes and late replies. Close freezes answers. Dismiss removes the view and leaves a bounded tombstone to prevent resurrection. Campaign rules, dice adjudication, inventory and canonical world state remain external.

## Privacy and synchronization requirements

1. Recheck OAuth scope, binding, admission, role and current audience on every write, read, replay and asset access. Bind devices to authenticated seats. Snapshot recipients and intersect with current membership. A move, kick, cohost removal or unbind invalidates outstanding grants, cursors and cached views. No backfill to replacements. Already seen plaintext cannot be recalled.
2. Label host-mediated content before entry. For host-blind mode require an independently verified end-to-end recipient path and opaque relay. Until available refuse that mode. Exclude private bodies, identifiers, counts, timing hints and attachments from status, shared logs, error echoes, analytics, aggregates, receipts, public breadcrumbs, speech and reveal. Use separate queues and allowlisted projections. Veil applies before serialization. Suppress small cells and differencing across successive views. No automatic forwarding to an AI.
3. For simultaneous reveal show the exact audience, fields, anonymity limits, quorum, deadline and withdrawal rule before submission. Collect independently with no live tallies. Keep sealed answers inaccessible to host and facilitator until release. Allow replacement or withdrawal before close. Freeze membership and consent, recheck both, then publish a single approved projection atomically. Default to cancel and purge on timeout, changed audience or insufficient quorum. Never reveal whispers. A missing response is unanswered.
4. lib.php 37, 164, 1803, 2283 uses sliding room expiry (default four hours, requested up to twelve). Cap private retention separately at the earlier of room close or declared absolute expiry, including offline caches, assets and pending retries. Delete on withdrawal where applicable. Keep only non-content operational errors. Confirm cleanup after crashes.
5. Share one ordered interaction ID/revision stream across phones and the existing Clawdia/YoBiche voice lane. Reconnect from cursor, suppress duplicate narration, preserve focus and announce public updates politely. No voice fallback for private cards. Provide keyboard operation, screen-reader labels, large targets, reduced motion, high contrast, text equivalents and a non-timed alternative. Voice loss must leave phone controls usable.

## Worked use and reuse

In a fictional multiplayer DCC room the DM posts a junction sketch with a text route list. Each player allocates two attention tokens among exits and submits independently. A private clue goes only to an admitted scout if the requested privacy mode is available. The scout may send a separate public paraphrase. At close reveal the agreed route totals together. Request a roll through the existing dice tool. The external DM resolves consequences and revises the public board. With permission record the overlooked exit as a discovery. No character sheet or private clue enters shared history.

| Setting | Reuse |
|---|---|
| Quest | Branch map and independent approach choices |
| Polis | Constrained civic budget and thresholded reveal |
| Nous | Argument graph with attributed, optional objections |
| Oikos | Site plan with accessible task allocations |
| Voca | Skill cards and private interest responses |
| Aesth | Captioned image comparison before simultaneous critique |
| Curious Commons / Company | Episode timeline, private guest prompts and approved discovery cards |

## Delivery order and acceptance

- P0 isolate queues and define guarantees. Test two rooms, reused nicknames, revoked devices, moved seats, cohost changes, Veiled senders and a late joiner. Plant distinct canaries in each private field. Assert absence in every public projection including text fallbacks, logs, receipts, audio, counters and asset lookups. Verify purge after expiry and reconnect.
- P1 adapt old panel, choice and dice sends into create events with stable client IDs. Keep legacy replies on their existing path only. Test old client/new server and reverse, dropped acknowledgements, offline resume, duplicate sends, conflicting edits, two simultaneous responders, unanswered versus zero and dismiss during reconnect. Older clients receive public text only when safe.
- P2 add restricted threads and sealed forms only after privacy tests pass. Race withdrawal, quorum loss, membership change and deadline against reveal. Require zero early visibility and one authorized publication or none. Verify voice/phone ordering with two physical phones and a disconnected host.
- P3 add richer views and explicit discovery links. Test keyboard and screen reader parity, inaccessible assets, invalid graph edges, over-budget forms and narrow mobile screens.

Owner decisions before implementation concern whether labelled host-mediated whispers are acceptable, permitted retention and reveal thresholds, and which roles may publish discoveries. No implementation or deployment authorized by this review.
