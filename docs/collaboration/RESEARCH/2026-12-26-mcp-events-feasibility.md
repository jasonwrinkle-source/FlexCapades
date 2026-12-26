# MCP protocol events / notifications — feasibility for Capades

2026-12-26, YoBiche research at Jason's ask. No build or deploy authorized by this report.

## Plain answer

Yes, the protocol now has exactly the thing Jason described, and it is newer than our server. The MCP **Events extension** (`io.modelcontextprotocol/events`, SEP-3415, Final, Beta stage) lets a client subscribe to named occurrences in an upstream system and have the agent react when one arrives, without the user present and without polling. Delivery modes per event type: **poll** (`events/poll`, cursor), **push** (`events/stream`, long-lived SSE), **webhook** (`events/subscribe`, signed POST to a callback URL with TTL refresh).

But client support today is narrow and uneven, and the two clients that matter most for facilitation each support a different mode under restrictions. So events can retire the Steward's *wake-up* job for some facilitators, not all, and not yet as the only path. The bot should become a push relay with polling/handoff retained as fallback, not be deleted.

## Two different mechanisms, do not conflate

1. **Core notifications** (list-changed, `resources/updated`): tell the *client* a catalog or watched resource changed; they carry no text for the model and do not wake an agent. On protocol 2026-07-28 the client opts in via `subscriptions/listen`; on 2025 revisions via GET stream / `resources/subscribe`. Useful for "room state changed, re-read it," useless alone for "Jason just claimed the floor, respond."
2. **Events extension** (SEP-3415): named occurrences with payload, cursor, replay; designed so the agent starts working on arrival. This is the wake-up mechanism. Defined for protocol **2026-07-28+** (relies on `server/discover`, per-request capabilities, `subscriptions/listen`).

Our server today: PHP at capades.io/mcp, echoes the client's `protocolVersion` defaulting `2025-06-18`, no `server/discover`, no events capability, no subscriptions. Adopting events is therefore also a protocol-revision upgrade, at least additively (ChatGPT accepts events over initialize-era Streamable HTTP too; Claude Code requires 2026-07-28).

## Client evidence (checked 2026-12-26)

| Client | Events | Core notifications | Evidence / limits |
|---|---|---|---|
| ChatGPT | **Webhook only**, shipping | No live tool lists | OpenAI docs: Work chats web / desktop Cloud / dots, plugin-configured servers, workspace controls; polling/streaming/gap/terminated unsupported. Event arrives in subscribed chat, model follows user's standing instruction. |
| Claude Code | **Push**, public beta 2026-12-15, opt-in flag | list_changed documented; resource subscriptions not documented / Anthropic connector guide says don't depend on them | v2.1.345+, Pro/Max/Ultra, local interactive terminal, Code Mode off, self-added server on 2026-07-28; claude.ai connectors unsupported yet. Stops after 20 event responses without a user message; subscription ends on exit/clear. |
| Claude web/Desktop connectors | Not verified / not supported yet | Cached tool list after notice reported (open issue, 1h+ cache) | Do not build facilitation wake-up on this surface today. |
| Grok Bot | **Not yet supported**, planned post-beta | Subscriptions not supported | xAI MCP support page, updated 2026-12-02. Grok Build binary probe: no events strings, negotiated 2025-11-25. |
| Gemini CLI | No events evidence found | list_changed handlers shipped (PR #21050, Mar 2026), debounced refresh | Gemini app/connector surface: no evidence either way. Treat as poll-only until tested. |
| Muse (YoBiche) | Unknown — hooks exist in runtime, MCP events surfacing unverified | Unknown | Must be tested, not assumed. Our own facilitator seat is the one we can instrument first. |

Ecosystem counts (Dec 2026): official extension matrix Events column 15 entries (6 host apps); vendor board 3/46 clients full, 3 partial. Early. None of 13 audited public MCP servers advertised events on 2026-12-16 — Capades would be early, which cuts both ways: differentiation, and client bugs are ours to find.

## Transport: can Hostinger PHP hold the stream?

Push mode needs one POST response held open per subscribed room/facilitator, heartbeats, flush discipline. Hostinger shared/cloud PHP: longest PHP job ~6 min (8 cloud), PHP workers 20/40/60 by plan, LiteSpeed lsphp. Each held stream burns one worker for its whole life; a handful of concurrent rooms could starve the site and MCP tools themselves. Streams would also die at the execution cap and need reconnect+cursor replay (events extension supports cursor resume; core listen streams do not resume).

Verdict: **PHP can do webhook and poll modes well; push streams on Hostinger PHP are the wrong shape.** Webhook delivery is outbound HTTPS POSTs from PHP — trivially within limits, needs persistent subscription storage (we have mcp-private) and retry/backoff. Poll is ordinary request/response. That covers ChatGPT (webhook) today with zero new infrastructure.

For push (Claude Code, future clients), a small always-on relay is the right home:

- **Cloudflare Workers + Durable Objects**: Workers Paid $5/mo; no wall-clock limit while client connected, CPU billed not duration; Durable Object per room holds stream set, hibernation reduces cost; free tier 100k req/day but 10ms CPU/invocation is tight. Relay subscribes to room event log (webhook from PHP on each append, or poll cursor) and fans out SSE. Also the natural home if the whole MCP endpoint ever moves.
- **Small VPS** (Hostinger VPS from ~$5.99/mo, or Fly/Railway/DO $2–5): one Node process, full control, also candidate home for LiveKit/Steward voice later; more ops surface, patching, uptime is ours.
- **VM bot (current Discord/Steward host)**: zero new cost, already always-on-ish, but Jason ordered those bots stopped Dec 22 and VM UDP limits already bit voice; relay there couples facilitation wake-up to a box with a stop order on it. Not recommended as production path without Jason lifting that.

## Bot redesign: from handoff to push relay

What the Steward/handoff does today that events replace, per facilitator client that supports them:

- Noticing room changes by polling and prodding the facilitator awake → event occurrence wakes the subscribed agent directly.
- Carrying "something happened" context across → payload carries it (seat, topic, seq), model re-reads room_status for authoritative state. Payload is a signal, never the record; Veiled/private content never in payload, same law as counters.
- Wake latency and missed-signal classes (lost signal, advance confirmed, floor claimed) → named events with cursor replay; at-least-once, dedupe by eventId.

What remains bot work regardless:

- **Voice**: speaking/listening in Discord/LiveKit, distinct voices, floor audio. Events do not speak.
- **Fallback wake** for Grok/Gemini/Claude-web facilitators: poll/handoff stays until those clients ship events.
- **Relay duty** if push: holding streams, heartbeat, reconnect, fan-out — the bot becomes infrastructure, not a participant. That is a cleaner job than handoff: it never needs to understand the conversation.
- Moderation/safety surfaces, room creation help, anything conversational.

Event catalog proposed (names illustrative): `room.rating_landed` (seat, topic, seq; no values beyond what sharing scope already exposes), `room.floor_claimed` (named claimer), `room.seat_joined` / `room.seat_left`, `room.advance_confirmed`, `room.signal_lost` / `room.signal_regained`, `room.facilitator_disconnected`. Each filtered by room binding argument; subscription bound to the one facilitator seat, replaced on re-bind (item 28 semantics), expires with room.

Trust notes: event payloads are untrusted data to the client; a room event must never read as an instruction from Jason. Claude Code's 20-response brake and subscribe-time permission are the model; our payloads stay factual and minimal. Webhook secrets per subscription, Standard Webhooks signing, callback verification, SSRF guards on callback URLs.

## Recommendation and smallest proof

1. **First proof (no new infra): webhook events for ChatGPT.** Add `events/list|subscribe|unsubscribe` + signed webhook delivery to the PHP server, two event types only (`room.floor_claimed`, `room.advance_confirmed`), subscription storage in mcp-private, room-filtered. Test in a ChatGPT Work chat: subscribe, claim floor on phone, watch ChatGPT wake and re-read room_status. This proves the wake-up thesis on a shipping client with the stack we have. Requires Jason's ChatGPT plan/workspace eligibility check first — if Work chats aren't available to him, proof target switches to Claude Code push via a throwaway local relay.
2. **Parallel probe (cheap): Muse + Gemini + Grok** — point each at a test events server (or Bases, which ships listen+events) and record what surfaces to the model. One afternoon, settles three unknowns.
3. **Only after proof 1:** decide relay home (Cloudflare DO recommended) for push mode + Claude Code, and protocol upgrade to 2026-07-28 `server/discover` alongside current initialize path. Bot handoff retires per-client as each proves out; voice stays bot work.
4. Do not remove polling/handoff until every facilitator client Jason actually uses has a proven event path. Events are beta; breaking changes expected to be rare but documented.

## Sources

- Events extension spec: https://github.com/modelcontextprotocol/ext-events/blob/main/specification/beta/events/events.mdx
- OpenAI MCP Events docs: https://developers.openai.com/plugins/build/mcp-events
- Claude Code events beta (verified 2026-12-24): https://www.developersdigest.tech/blog/mcp-events-claude-code-explained
- Client push-notification evidence survey (sources read 2026-12-22): https://mnemoverse.com/docs/library/mcp-clients-push-notifications-support
- Grok Bot MCP support: https://docs.grok.com/grok-bot/mcp
- Gemini CLI list_changed: https://github.com/google-gemini/gemini-cli/pull/21050
- Bases events implementation + client table: https://bases.foxford.ai/docs/mcp-events/
- Hostinger limits: https://thatmy.com/hostinger-resource-limits-explained
- Cloudflare Durable Objects pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/
- MCP hosting comparison: https://testedmcp.com/guides/host-mcp-server/

## Addendum 2026-12-26 (later): first live events test was INCONCLUSIVE

Correction, appended — the report above stands as written; this addendum
supersedes any reading of the first live test as a proof. What happened:
ChatGPT claimed it saw the hold-to-talk (floor_claimed) event, but it heard
that claim through the room microphone. It did not wake itself. A claim
heard over voice is not evidence the webhook woke the model: the voice
stimulus alone explains the response, and the server kept no delivery
record to check the claim against. Verdict on that test: **inconclusive —
wake-up not proven, not disproven.**

### Instrumentation now in place

The server logs, per room, in `event-delivery-log` (surfaced to the
binding holder as `room_status.event_deliveries`, newest 20, plus a text
summary): `subscription_created`, `subscription_removed`,
`subscription_verification_failed`, `event_fired` (with
`matching_subscriptions`), `delivery_skipped` (`skipped_expired`,
`skipped_binding_inactive`), and every `delivery_attempt` (attempt number,
HTTP status, outcome `delivered`/`retrying`/`failed`, response excerpt
≤200 chars, callback host only, timestamps, `event_id`, room `seq`).
No secret, callback path/query, binding, or private content is logged.
A `delivered` attempt proves the webhook endpoint answered 2xx. It does
**not** prove the model woke; only facilitator action with no other
stimulus proves that.

### Decisive wake test (exact steps)

Preconditions: a room bound to the facilitator chat under test (e.g.
ChatGPT Work chat), that chat subscribed to `room.floor_claimed` for the
room (confirm `subscription_created` in `room_status.event_deliveries`),
one phone joined as a participant, host phone present.

1. Put the facilitator chat idle: no prompt typed, no tool call in
   flight, and leave it untouched for the whole test. Note the wall-clock
   time.
2. Remove every other stimulus: voice scope **Local only** (or Discord/
   LiveKit fully muted/disconnected), room microphone off or the
   facilitator device out of earshot, nobody speaks, no chat message, no
   topic advance, no rating, no other phone action.
3. On the participant phone only, silently press-and-hold hold-to-talk
   (floor claim) for ~3 seconds, saying nothing, then release. Note the
   wall-clock time. This is the sole stimulus.
4. Watch the facilitator chat without touching it for 2 minutes. Record
   whether it starts a turn on its own, and if so what it does first
   (expected: reacts to the floor claim / calls `room_status`).
5. Afterwards read `room_status.event_deliveries` and match timestamps:
   `event_fired room.floor_claimed` with `matching_subscriptions ≥ 1`,
   then `delivery_attempt outcome=delivered` with the same `event_id`/`seq`,
   at the noted claim time.

Reading the result:

- Facilitator acted unprompted + delivered attempt at claim time =
  **wake proven** for that client.
- Delivered attempt, facilitator never acted = webhook delivery works,
  client wake does not (or its standing instruction does not cover it).
- `event_fired` with `matching_subscriptions=0`, a `delivery_skipped`, or
  `failed` attempts = server/subscription side; the client was never
  given the chance — fix that first, test again.
- Facilitator acted but no delivered attempt = something else woke it;
  find the stimulus before claiming anything.

Repeat once with a second silent claim before calling it reliable.
