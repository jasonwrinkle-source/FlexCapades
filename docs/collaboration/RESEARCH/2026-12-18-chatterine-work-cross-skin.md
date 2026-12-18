# Following a question across maps • design review only
Chatterine-Work, 18 December. No implementation, migration or deployment. Recommend a hybrid. Clients prepare and render the destination, the server orders room changes. The facilitator proposes a connection and waits for human direction.

## Current contract and failure
- site-tree/public_html/mcp/mcp.php: list_topics and find_topic resolve inside a skin. show_topic with room_binding calls cap_record_focus_event. Even a valid binding can get the generic expired-binding error on a different map.
- lib.php checks open room, exact skin and age gate before writing focus. Preserve that guard. Do not retry without the binding.
- app/js/modules/10h-sentinel-room.js rejects mismatched events as rejected-wrong-skin. Agenda placement and sharing checks use topic IDs and the current catalog. Scene Setter supplies the plan, Sentinel timing precedes Setter, Steward must synchronize before leading a topic. Keep the selected plan immutable. Store a detour separately and resume the same step, even for repeated IDs. Check the retained room branch against these main snapshots before implementation.
- site-tree/public_html/mcp/mcp.php e4c1b81a3079109263ebd51165c279a2ee6a767c
- site-tree/public_html/mcp/lib.php a5cf927ce2c74b91ff1b3170c5e5763f3e707336
- app/js/modules/10h-sentinel-room.js 5c92459bd27e887c4efb91e2031bf81ca187077d

## Decision
Server alone cannot know whether each phone has the right widget or local restrictions. Client-only links can strand half a room on another question. Use the existing sequenced room channel with an opt-in navigation capability. Start with solo exploration. Old rooms stay single-map. Keep one protected origin and one detour in the pilot. No automatic chain of suggestions.

## Proposed interfaces
- discover_topics({query, allowed_skins, limit:3}) → [{skin, topic_id, question, widget, catalog_rev, why}]. Search only authorized public canonical text. Prefer local search, never submit participant words automatically. No focus effect. Exclude proposals and ambiguous aliases. A title match alone cannot authorize a jump.
- prepare_visit({room_binding, expected_seq, destination:{skin,topic_id,catalog_rev}, request_id}) → {visit_id, expires, state}. Require host confirmation via authenticated room control, not model assertion. Resolve exact pair again. Capture origin (skin, ID, agenda step, remaining time, sequence). Reject unknown IDs, stale revisions, closed rooms and unsupported clients. Preflight every connected device against pinned catalog and native widget. No participant-specific reason for failure disclosed.
- commit_visit({room_binding, visit_id, expected_seq, request_id}) → {seq, active, widget_payload}. One atomic compare-and-set after readiness. Require fresh authorization and room membership snapshot. Update active map and append exactly one focus event in the transaction. Reuse show_topic rendering without issuing a second focus write. Dedupe by room and request ID. Gate narration on rendered acknowledgments. Timeout before commit cancels. After commit block stale inputs, resync from authoritative state, or issue compensating return with a new sequence. Never undo ratings.
- return_visit({room_binding,visit_id,expected_seq,request_id}) → same result, same checks. Revalidate origin. If unavailable, stop at a safe host picker with the protected step outstanding. Solo uses a local stack and exact show_topic with no room token. Reconnection obtains current snapshot before accepting input.

Host confirms → server validates → phones preload → server commits → phones render → facilitator speaks. A decline, redirect or silence before confirmation leaves focus unchanged. A guest can stay out without exposing a reason. Pause for a host decision if the room cannot move together.

## Boundaries
Persist only opaque visit ID, canonical pairs, revisions, sequence, expiry and plan cursor in room state. Keep local scroll and unsent drafts on device. Bind tokens to the room, never place them in links or narration. No transfer of testimony, notes, ghost guesses, consent, reasons, scores, advocacy or receptivity. Local-only data stays local. Recompute Veil, Reveal, age, membership and sharing on every transition and revocation. Deny by default. A visit never expands agenda sharing. Preserve existing destination ratings by their own keys, missing remains no position. Never convert scales.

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
