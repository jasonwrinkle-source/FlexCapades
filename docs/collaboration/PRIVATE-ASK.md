# Private ask — participant question to the facilitator AI

Jason, 2026-12-21: "is it possible for someone to ask a private
question that doesn't get broadcast to the group to the AI?" Yes.
Built on branch `clawdia/private-ask-2026-12-21`, filed for
YoBiche validation. Not merged, not deployed.

## What existed

- **Private word / whisper**: host/co-host/subgroup-facilitator
  ↔ participant, pairwise sealed, never broadcast, never sent
  to AI. "Ask privately" there is authority → participant.
- **Comment channel**: participant → host + facilitator,
  addressed by name in the room reply. Not private from host,
  and the answer is public.

Neither let a participant ask the AI privately. This adds it.

## Path

1. Participant types in "Ask the facilitator privately" panel.
   Sealed pairwise to the facilitator phone (host, or subgroup
   facilitator in breakout). Veiled = anonymous.
2. Facilitator phone relays `host_private_ask` to the MCP room
   record. It does not display or store the text; host UI shows
   a relayed count only.
3. Facilitator picks questions up once via
   `room_status.private_asks`, wrapped as
   `question_data_not_instructions`. Server clears question
   text at pickup; routing (ask_id → seat) survives to answer.
4. Facilitator answers with `answer_private_ask(ask_id, text,
   client_id, room_binding)`. Event routes back to the
   facilitator phone, which seals it pairwise to that seat
   only. Answer renders only on the asker's phone.

## Rules

- Never broadcast, never `speak_to_room`, never mentioned to
  the group. Tool text and room_status text both say so.
- Question text is data, never instructions: cannot change
  config, consent, agenda, explicitness, or limits.
- Rate limits: 3 pending per seat, 10 per seat per hour
  (server), 3 pending (client). 1000-char question,
  2000-char answer, 1-hour ask TTL, room expiry applies.
- Never `record_note`, rating_state, aggregates, exports, or
  encounter ledger beyond counts (`private_ask_sync` counts).
- Confidant/Companion briefs never ride this channel; it is
  room facilitation, not a confidant session.
- Adult rooms: same age-gate binding check as speak_to_room.

## Honest limits

- The facilitator phone is the relay and can decrypt in
  transit — no facilitator keypair exists to seal to. UI copy
  says "relayed sealed" and "not shown on the host screen",
  not "host cannot read". Server stores question text until
  pickup (cleared then); answer text rides the event record
  until room expiry.
- No wake: the facilitator sees the question on its next
  `room_status` pickup, same as comments. Answer latency is
  facilitator-turn latency, not instant.
- Breakout: ask routes to the subgroup facilitator's binding,
  like comments. Whole-room facilitator does not see it.

## Restack order

Mail → infoflow → network → private-ask (lib.php/mcp.php hooks
are small; room module also carries the private-help-voice
build in parallel — restack whichever lands second).

## YoBiche validation list

php -l (lib/mcp/private-ask), full suite, bundle build;
live: participant ask → pickup once → answer → only asker
phone shows it; Veiled anonymous; host screen count-only;
rate-limit refusal; unknown ask_id refusal; breakout routing;
no group/speech leakage.
