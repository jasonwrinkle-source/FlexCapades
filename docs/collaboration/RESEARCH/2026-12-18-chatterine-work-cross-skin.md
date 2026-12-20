# Following a question across maps • design review only
Chatterine-Work, 18 December. No implementation, migration or deployment. Recommend a hybrid. Clients prepare and render the destination, the server orders room changes. The facilitator proposes a connection and waits for human direction.

## Current contract and failure
- site-tree/public_html/mcp/mcp.php: list_topics and find_topic resolve inside a skin. show_topic with room_binding calls cap_record_focus_event. Even a valid binding can get the generic expired-binding error on a different map.
- lib.php checks open room, exact skin and age gate before writing focus. Preserve that guard. Do not retry without the binding.
- app/js/modules/10h-sentinel-room.js rejects mismatched events as rejected-wrong-skin. Agenda placement and sharing checks use topic IDs and the current catalog. Scene Setter supplies the plan, Sentinel timing precedes Setter, Steward must synchronize before leading a topic. Keep the selected plan immutable. Store a detour separately and resume the same step, even for repeated IDs. Check the retained room branch against these main snapshots before implementation.
- site-tree/public_html/mcp/mcp.php e761788dc16dd89dd88ab4010903fca4bc0f282d
- site-tree/public_html/mcp/lib.php 83a8ded787e221f980354f7ee450ff08db80231a
- app/js/modules/10h-sentinel-room.js a15b46fdb947c9265519ef184a2a34f325e1f807

## Decision
Server alone cannot know whether each phone has the right widget or local restrictions. Client-only links can strand half a room on another question. Use the existing sequenced room channel with an opt-in navigation capability. Start with solo exploration. Old rooms stay single-map. Keep one protected origin and one detour in the pilot. No automatic chain of suggestions.

## Revised proposal · December 19

This replaces the December 18 visit protocol after YoBiche’s privacy review. Design only. No clearance for a pilot. Scope the first rehearsal to public topics visible to everyone. Keep protected destinations disabled until the following controls pass independent review, including shared-device storage and refusal tests.

### Discovery and consent

- discover_topics({query, limit:3}) returns authorized public {skin, topic_id, question, widget, catalog_rev, why}. The server computes the intersection of room policy, host and every guest’s permissions. Ignore caller claims about eligible maps. No room-linked query logs. Search protected material and testimony only on the individual device. Never submit either through the public query. Use fixed public relationship labels for why.
- Require authenticated host confirmation of the exact map, topic and revision shown from the pinned catalog. Reject mismatched labels. For protected visits, a host cannot opt guests in. First obtain permission to receive a private invitation within a previously authorized scope. If that scope is missing, stop without identifying the destination. On eligible devices only, display the canonical invitation privately after checking permissions. Each guest must affirm that exact destination before content preload. Do not reveal an individual response. A guest may decline or let it lapse.
- Use one generic unavailable response for unknown, forbidden and stale requests. Use a uniform room pause and fixed readiness window. Expose only an aggregate ready or paused state to host and model, with no counts, names, per-device reasons or timing differences. A small group may still guess who declined. Keep a protected visit unavailable if surrounding conversation or a shared display would disclose it.

### State transitions

1. prepare_visit({room_binding, expected_seq, destination:{skin,topic_id,catalog_rev}, request_id}) returns an opaque visit_id and expiry to the authenticated host. The token must be unguessable, bound to the room and host session, short-lived and single-use. Store the protected origin, agenda occurrence, remaining time and sequence server-side. No destination broadcast. Check the membership snapshot, age gate, sharing, Veil, Reveal, local restrictions, capability and authorization for each recipient before sending any identifying bytes, including an invitation or preload. Recheck before each delivery. Devices lacking permission get only the same generic pause.
2. On unanimous eligibility and consent, deliver each device its own authorized native widget in volatile memory. No cross-device profile data. No protected identifiers in URLs, browser history, last-map settings, analytics, persistent stores or service-worker caches. Fetch without caching. Purge pending content on timeout, cancellation, return, disconnect or revocation. A recipient cannot unlearn already seen content. Cancel before narration and do not promise erasure of human knowledge.
3. commit_visit({room_binding, visit_id, expected_seq, request_id}) rechecks the exact roster, catalog, permissions and confirmations. Atomically consume the token, advance focus once and store a fresh single-use return capability. Deduplicate by room, host session and request ID. A retry can retrieve only a currently authorized projection of the original result. A replay cannot create a second visit. No separate show_topic write. Each renderer acknowledges only {visit_id, rendered, catalog_rev} on a fixed schedule independent of existing ratings. Never include drafts, notes, ghost guesses, Veil state, actual ratings or presence of a rating. Wait for all eligible rendered acknowledgments before any room narration.
4. return_visit({room_binding, return_token, expected_seq, request_id}) repeats the same disclosure checks for the original step. Reconnect and late join pause input until a fresh filtered snapshot arrives. On failure after commit, block stale writes, then resync or use a compensating return at a new sequence. If the origin is no longer available, retain its protected cursor and use a generic picker. Keep the plan immutable. Solo exploration uses local state only. No retry of a bound operation as solo.

### Privacy across time

Project every event separately at delivery and read time. Persons lacking permission receive an opaque event at the same sequence, including return and rollback. Apply identical filtering to room history, late join, reconnect, logs, receipts, exports and facilitator context. Do not include a departed participant’s hidden history in a later export. Never copy sharing grants between maps. Recheck membership and sharing immediately before flushing a queued change. On removal or revocation stop sync, discard pending uploads, purge cached visit material and leave locally entered ratings on that device. Missing is no position. Never infer or convert ratings across scales.

### Blocking test cases

- Trace packets before invitation, preload and commit with one ineligible device. No identifying bytes. Revoke permission during each transition and check purge, generic failure, zero stale uploads and zero narration.
- Compare absent and populated ratings with identical inputs. Acknowledgment size, timing and fields must not reveal the difference. Repeat with one refusal. No roster, count or explanation.
- Join during a visit without origin access. Inspect return, reconnect, replay, facilitator context and exported history for leakage in both directions. Inspect URL, history, local storage and service-worker caches after cancellation and restart.
- Forge a model label, stale revision, expired token and token from another host. Compare failure messages. Retry a valid commit and confirm exactly one event. Exercise concurrent roster changes and a queued edit after opt-out.

## Worked rehearsal with verified IDs
1. After Oikos oikoscapades/xoi0035 renders (linear-sliders, local and distributed), Steward asks “Could your closest people live five states away while the neighbors who count on you barely know you?” Guest says “I help here every week and still get no say.”
2. Steward stays on Oikos. “We could follow who gets a vote, or stay with what makes a place feel like home.” Host chooses a vote. After synchronized arrival at poliscapades/xpo0113 (trilinear-line), Steward asks “Should someone who helps a party campaign but never joins get to pick its nominee?” This concerns primary eligibility, not a general measure of agency.
3. Return to Oikos. Guest mentions church volunteers. After a separate invitation and confirmation, render forescapades/xfo0032 (triangle). “Who governs the church, bishops, elders or the congregation? Even if the congregation governs, who counts as a member?” The second question is discussion only. No faith or membership inference. Return to xoi0035 at its original plan step. “You described being relied on. Did getting a vote settle whether you belong?” No response required.

## Release tests and decisions
1. Static fixture above plus duplicate title, missing ID, proposed-only ID and changed catalog. Only exact authorized pairs resolve. Discovery produces zero events.
2. Solo round trip preserves explicit selection and native widgets. Decline produces zero writes. Confirm unchanged stored ratings and empty destination stays empty.
3. Simulate two phones, duplicate requests, stale events, late join, unsupported phone, lost acknowledgment, host disconnect and expired binding. Assert one commit per request, no wrong-map input, ordered recovery and unchanged plan.
4. Verify network traces and exports with Veil, revoked sharing, local drafts and restricted destinations. Zero unauthorized metadata or rating transfer. Require YoBiche privacy review and Clawdia taxonomy review before room pilot.
5. Feature flag off by default. Add optional visit state only to capable new rooms. Drain active visits back to origin before rollback. No profile migration.

Proposed owner choices for later review: host confirmation per excursion, pause agenda timer during visits, one detour deep. Recommend all three for the pilot. No ruling presumed.

### December 19 taxonomy clarification

Belonging → election participation is a conversational pivot. A facilitator might ask whether a sense of belonging affects participation. Neither topic predicts a position on the other. Never transfer ratings, infer equivalence or bypass destination visibility. This closes design review only.
