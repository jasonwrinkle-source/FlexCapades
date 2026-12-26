# Capades chat-AI room — host guide (2026-12-16)

One public Capades MCP server (`https://capades.io/mcp`) creates room
bindings for any host. A stranger host needs no Hostinger credentials,
no Capades account, and no server of their own. The only setup is on
the host's own LLM account, once: add the Capades connector and allow
its tools. Guests do no setup at all — they scan the room QR code,
land in the room, and rate on their own active profile.

## The flow

Prepare with the three-step bar: Scene Setter → Scene Scribe → Room,
shown in both classic and Talk layouts with a prompt-carry status
line (Setter topics/guide, Scribe form/topics, Room agenda). No AI
submission happens between steps; material accumulates on the host
device into the one room prompt. Primary actions (Copy prompt, Copy
negotiation guide) sit beside their disclosures, never behind a
closed triangle; Scribe length is one preset up front with exact
controls in Advanced options.

1. Host (once, in their LLM account): add connector
   `https://capades.io/mcp`. Claude uses the API-key field; ChatGPT,
   Gemini and Grok use OAuth — the consent page is anonymous (no
   account, no email; it mints an opaque profile ID). Allow the tools
   when asked. Write tools (`show_topic`, `highlight_reasons`, `record_breadcrumb`, `record_rating`,
   `bind_room`) may ask for confirmation the first time; allow them
   for this connector.
2. Host phone: load your own profile, open Session, create the
   room (agenda optional), show the QR code. Guests scan and are in —
   no code, key phrase, account, or connector on their phones. A guest
   already inside the app uses Join a room → Scan host QR code (live
   camera capture, or capture/choose a QR photo); typed code + key
   phrase is only a no-camera fallback.
3. Host phone: **Connect chat AI (MCP) → Create binding → Copy prompt
   for chat AI.** Paste the prompt into the chat. That prompt is the
   full Scene Scribe / Scene Setter material, not just topic names:
   the full map with every topic's poles and recorded reasons, the
   recorded voices, the timed steps and notes, and the chosen
   Discussion/Story form (installments included). It is captured on
   the host phone only — it never rides the sealed room agenda, the
   server binding, or a guest phone. The old paste-a-reply
   another-tab room section was disabled 2026-12-16 because MCP
   supersedes it; its code is preserved commented out, dated,
   rather than deleted. The prompt is one-flush:
   Setter construction, Scribe details (form, brief, illustration,
   added topics), and Session timing accumulate locally as you move
   through the views — no intermediate LLM call between them. Only
   timing has precedence (Session, else Setter, else Scribe steps);
   topics and context accumulate. The facilitator evaluates the
   guide and Scribe material together once, silently, then starts
   the live session. The chat calls
   `bind_room`, then obeys the mandatory topic–widget
   synchronization protocol at the top of the prompt: before any
   response introducing, advancing to, skipping to, meandering to,
   or returning to a different topic, it resolves the exact ID,
   executes `show_topic`, inspects `room_sync`, and only then
   discusses the topic. Opening, next/skip/move-on, autonomous
   changes and returns all require it; staying on one topic does
   not reload. An outside-agenda topic waits for the host's Allow
   (`pending_host_approval` is not a move). `room_status` returns
   `room_sync.confirmed_topic_id` (actual phone topic). Host
   topic changes made directly on the host phone (advance, jump,
   back, timer, Allow) update that same record, so `room_status`
   immediately reports the new confirmed topic; the chat checks
   before each transition and follows the phones. Aggregate
   counts and the silent nudge only — never names or
   individual ratings. As the facilitator discusses or prompts
   specific recorded reasons on the confirmed topic, it calls
   `highlight_reasons` with exact reason IDs/pole keys and the
   correct flank (advocacy/receptivity separate; give/receive on
   activity maps). The host phone validates and broadcasts the
   highlight sealed; phones shade/flash those entries live in
   their pole tips — tap a pole label to open that pole's reasons
   (the all-reasons list is a secondary overview). Every reason
   is tappable in its pole tip, multi-select, discussed or not,
   to tag influential reasons in your pole selection; Steward
   highlights and your own tags are marked distinctly.
   Synchronization is conversationally invisible: the facilitator
   silently synchronizes topics and highlights reasons, mentions
   the widget only when genuinely helpful, and speaks so a
   listener can follow entirely by ear. Facilitation is
   map-driven, not bound to a single topic or agenda order — it
   may meander across topics as the conversation discovers
   (blocking topic synchronization on every change; outside-agenda
   topics still wait for host Allow), using recognizable reason
   language with natural paraphrase around it and not dwelling on
   increasingly narrow questions at the expense of the map.
   Notes, breadcrumbs, and reasons carry provenance — who said
   it, participant testimony vs facilitator observation/hypothesis
   vs canonical map material, topic/pole/reason, confirmed vs
   unconfirmed; facilitator inference is never participant
   testimony, and private/host-shared/Veiled boundaries are
   unchanged. Taps store a manual reason weight only on
   that person's own profile, never move the rating puck, and by
   default are never sent to the room, host, server, or
   facilitator — no taps, counts, or names return. The explicit
   exception is Signal Steward: a person may signal undiscussed
   picks, sending only those named reasons (username, or
   anonymous when Veiled) through the comment channel; the
   Steward then highlights and discusses them, never skipping
   merely because assent is unanimous or ratings match, since the
   same rating may rest on different reasons.
   `reason_sync` in `room_status` confirms highlight delivery
   only. The connector cannot gate the model's
   prose, so enforcement is prompt + inspectable sync state +
   host validation/ack, not a server-side guarantee.
4. Each phone rates its own profile (a fresh guest with no profile, or a sample active, gets an own blank recording profile created and activated on join so the widget responds; samples never record) (unique profile ID; the
   same ID follows a person across maps via profile/roster import,
   with per-map display name/about prepopulated and editable).
   Ratings are private by default and stay on each phone; joining
   shares nothing, even in a room configured for group sharing.
   Each person may opt in to share agenda-topic ratings (or
   explicitly all-map) with the host or, where the room allows it,
   the whole group. Host-audience copies travel pairwise-sealed to
   the host; group copies travel room-sealed. Veil overrides
   sharing, and revoking at any time clears recipients' room copy.
   Private/host-only ratings never reach the facilitator; only
   group opt-ins do. The chat widget's own rating is partitioned
   to the host profile ID.
5. Export: ask the chat in writing for your receipt
   (`export_receipt`, latest reading per topic, advocacy/receptivity
   separate, unrated absent), or use the room's own-profile export.
   Receipts are never spoken aloud.

Privacy: no accounts anywhere. The public server stores room bindings
(hashed secrets, ≤12h expiry), focus/reason-highlight events, and
chat-widget ratings partitioned by profile ID. It never receives
guests' ratings or influential-reason tags, except the named
reasons a person explicitly signals to the Steward. The Sex map works
through MCP only inside an 18+ adult room: the host must pass the
age gate before creating the binding (the host phone attests that
to the server, which refuses Sex room creation without it), every
guest phone passes the same gate before joining, and solo Sex
tool calls (topic list, widget, ratings, export outside a bound
adult room) stay closed. Ratings remain private by default with
opt-in sharing and Veil override, exactly as on other maps.

## Which chat host is easiest? (checked 2026-12-16)

1. **Claude — easiest, proven.** Custom connector with API-key field;
   widget rendered in-chat in Jason's live test. One-time add + tool
   permission in the host account.
2. **Gemini — easy for US personal accounts.** Gemini Apps Developer
   Mode (gemini.google.com/devmode) connects a custom MCP app by URL;
   OAuth linking, interactive MCP Apps widgets. Conditions apply
   (18+, US, personal account, Keep Activity on, English, web).
   Gemini Enterprise also supports MCP Apps but needs workspace admin
   registration — not the stranger path.
3. **Grok — surface-dependent.** Grok Bot / Grok Build support remote
   MCP + interactive `ui://` cards with OAuth; ordinary grok.com chat
   widget rendering is not clearly documented. Test on the exact
   surface before relying on it. Capades OAuth is one read/write
   permission bundle (`capades.read capades.write`): every
   authorization consents to both scopes on the anonymous consent
   page, whatever subset the client requested. Tokens issued narrow
   before the bundle existed are normalized server-side at
   authentication and refresh, because some clients reuse their
   refresh token across a disconnect/reconnect cycle without
   re-running authorization — a stored narrow grant would otherwise
   keep `bind_room` and the write tools reporting insufficient
   scope no matter how often the person reconnects. No reconnect is
   needed for the scope fix itself.
4. **ChatGPT — hardest today.** Custom MCP servers are web-only;
   full read+write tools are documented for Business/Enterprise/Edu,
   Pro is read/fetch only, Plus/Free not listed. Our tools are writes
   (`show_topic` moves phones, `record_rating` saves), so a personal
   ChatGPT account may refuse them even though the OAuth route and
   widget are implemented. If your plan allows writes, the same
   connector URL + anonymous OAuth consent works with no bearer key.

## Write-tool test (any host, 2 minutes)

1. Add the connector, allow tools, paste the room prompt.
2. Say: "Bind the room, then take up Character Mortality."
   Pass: `bind_room` succeeds and every phone shows that widget.
3. Drag the in-chat widget; it should say Saved. Then ask in writing:
   "Give me my export receipt." Pass: a written block with map,
   topic ID/name, advocacy and receptivity separate.
4. Say: "Meander to Rulings vs. Rules." Pass: phones move; if the
   topic is outside the agenda, the host phone asks Allow first.
5. Discuss one recorded reason for the current topic. Pass: that
   reason shades/flashes on every phone; tapping it (or any
   undiscussed reason) marks it influential only on your own
   profile, your rating does not move, and the facilitator
   receives no tap or count unless you press Signal Steward for
   undiscussed picks, which sends only those named reasons for
   discussion — unanimous assent does not skip them.
5. Voice mode: keep interviewing and change topic. Note whether the
   widget appears during voice, after voice, or not at all — that
   part is per-host and still being proven.

## Breadcrumbs and TaxoPolemics structure (2026-12-16)

The facilitator prompt now carries the TaxoPolemics discipline
(question/poles, recorded positions and intensity, strongest
reasons, similarity/complementarity/disagreement, what might move
a position, unresolved remainder), productive-meandering
guardrails, and single-pole semantics (one appeal dimension,
advocacy/receptivity, pole_key=self; give/receive only on
give/receive topics). Discoveries beyond the map are echoed back
for participant confirmation, then recorded with the new
`record_breadcrumb` tool (additional-reason / additional-pole /
additional-topic) as a private note on the host profile via the
existing notes infrastructure; `room_status.breadcrumb_sync`
confirms delivery. Adding a tool changes connector metadata:
refresh connectors once after hosting to discover
`record_breadcrumb`; until then the prompt-carried discipline
still applies and breadcrumbs simply cannot be saved from that
chat. Relevant host notes/breadcrumbs for agenda topics ride the
host-local copied prompt with provenance labels.


## Usernames, banter, attribution (2026-12-16)

Each phone's room username is copied from its own profile, and the facilitator addresses participants (host included, on their own device) by exactly those names. Veiled participants are never named, addressed, or attributed individually. Facilitator banter must be sourced — what a person said this session, group-shared ratings/reasons, confirmed notes/breadcrumbs, or canonical reasons — never private/host-only ratings, reason taps, silent votes, or unshared profile details. Transcript lines are attributed to a named username only for a confirmed, non-Veiled speaker; uncertain speakers stay unattributed.

Speaker introductions: near the opening the facilitator runs a brief introduction round — host first, then each addressable participant says their exact profile username aloud plus one short line; that spoken name is their voice name tag for distinguishing speakers. Late joiners introduce themselves on arrival; Veiled participants may pass. Uncertain voices are asked about or left unattributed, never guessed.

Hold to talk: every admitted phone (host included) has one Hold to talk control beside the comment box. When the host has enabled voice, holding it claims the floor and publishes the microphone into the room/subgroup voice channel; releasing mutes and clears speaker identification. Speaking to the group means the facilitator hears you too, so it does not talk over you — there is no separate AI-hearing switch or toggle. Veiled seats are heard anonymously. A private word belongs in a side conversation, not group voice. When voice is not enabled or the channel/mic fails, holding falls back to dictating a comment (speech recognition where the browser offers it; typing always works), and release sends it. Comments are addressed by the sender's copied profile username — Veiled senders anonymous — sealed pairwise to the host, forwarded by the host phone into the MCP room record, and picked up by the facilitator through room_status before its next reply, addressed by name. Each comment is recorded on the sender's own device as a profile note and rides in their own room receipt.

## Exploration modes and speaker identification (2026-12-16; Dance ruling 2026-12-17)

No profile, a blank profile, a single rating, and a rich profile
are one exploration journey. The control hierarchy is Form
(Discussion / Story) beside Mode — **Co-explore the map** or
**Explore each other** — with Cross (⋈), Straight (⊙), and Circle
Minus (⊖) subordinate to Explore each other only. Pre-existing
ratings influence the default mode (anyone sparse defaults to
Co-explore; two or more people each carrying recorded positions
default to Explore each other) and influence the route as doorways,
never as a boundary. A one-person or blank-profile Scribe carries
into the room with ladder exploration topics topping up the agenda;
archetype voices are material, never cast or a counterpart.

Tap-to-floor is speaker identification, not seizure: tap to
identify yourself as speaking so testimony is attributed to the
right username; queue to identify next when someone else is
identified; tap Done to clear, and identification passes
automatically. There is no enforced speaking order and no gag —
anyone may speak or comment at any time, identified or not. The
host phone arbitrates identification state (guests send sealed
tap intents), broadcasts it to every phone, and forwards it to
the MCP room record, so `room_status.floor` names the identified
speaker and identification queue for the facilitator (Veiled
anonymous, never to be identified). A speaker who goes quiet for
two minutes, leaves, or is removed clears automatically; the
host identifies themselves the same way.

## Ghost suggested ratings (Dance inference, 2026-12-17)

Inference is allowed; committing unconfirmed inference is not.
The facilitator may call `propose_rating` with a named,
non-Veiled participant's exact username, flank values grounded
in that person's attributed testimony (advocacy/receptivity
separate; give/receive only on give/receive topics; shape topics (2+ poles)
take exact pole values, line/single-pole topics leaning+appetite; an unsupported flank is omitted — missing
stays unset, never neutral), exact inferred influential reason
IDs, a basis naming the testimony, and a stable `client_id`
(idempotent retries). On thin evidence it abstains — by not
calling, or `insufficient_evidence=true`, which posts nothing.

The host phone routes the proposal sealed pairwise (relay kind
`ghost`) to that participant only; a Veiled, unnamed, absent, or
ambiguous participant is rejected plainly and nothing is shown.
On their phone a dashed violet suggested rating draws beside their solid
confirmed marker with the movement shown, inferred reasons are
marked ◐ (tap pole labels to include/exclude), and a quiet
inline panel offers Confirm / drag-to-adjust-then-confirm /
Dismiss — no interruption, no focus steal. Dragging alone
records nothing. Only Confirm commits, through the existing
placement path on their own profile (plus included influential
reasons and a private provenance note); Dismiss commits nothing
and reverts any adjustment. Provisional values are private to
that participant: excluded from sharing, comparisons, aggregates,
and `rating_state`; `room_status.ghost_sync` reports counts only
(posted / delivered / confirmed-by-participant / dismissed /
rejected — no values, names, reasons, or basis back to the
facilitator). A newer proposal for the same person/topic replaces
the unconfirmed suggested rating. Sex map: age-gated adult room only.

Solo in-chat, `propose_rating` without `room_binding` renders
the same suggested rating in the MCP widget beside the person's confirmed
marker; Confirm commits through `record_rating`, Dismiss
commits nothing.

`record_rating` is the commit path for a widget movement or
suggested-rating confirmation, and the model may also call it when the
person explicitly requests or authorizes recording, revising, or
removing a rating in the authorized profile partition
(`stance=null` removes it). It must never invent a rating or
silently create, modify, or remove one. Inferred ratings are
wanted as suggested ratings through `propose_rating`, not as
direct commits; a missing rating means no position, never
neutral.

Changing these tool descriptions changes connector metadata:
refresh connectors once after hosting so clients pick up the
current `record_rating` / `propose_rating` boundary.

## Single full endpoint + calendar coordination (2026-12-21)

Jason ruled against terseness and against subset endpoints: one
endpoint, `https://capades.io/mcp`, lists all tools with full
descriptions for everyone. Schema rent is carried by client prompt
caching instead — the server serves byte-stable initialize/tools/list
bodies with ETag revalidation so caches can hit; do-not-store stays
scoped to private content responses.

Calendar coordination tools are in the full list:
`calendar_availability` (free/busy windows only, never event
details), `calendar_decree` (host/co-host decrees candidate dates;
weighted tally, host/co-host first), `calendar_respond` (agents
answer from personal calendars). Decree-first, not poll-first; any
connector user may enter availability.
