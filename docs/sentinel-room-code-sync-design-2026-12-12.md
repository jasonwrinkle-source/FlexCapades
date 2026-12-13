# Scene Sentinel Room-Code Sync — Design

Date: 2026-12-12. **Status: DESIGN ONLY — owner-approved as a design item
2026-12-12 20:25 CST (Jason: room codes are the sweet spot for the time
being; hotspot route stays in the drawer for large/offline groups; Sentinel
separates into two views, client and host/server). No production build is
authorized by this document.**

## 1. What this is

A live session where several people, each on their own phone, rate the same
sequence of topics in step with a host. The host runs Scene Sentinel in
**host view**; each participant joins by room code or QR and sees Sentinel
**client view**: the current question as a rating widget, nothing else to
manage. Ratings gather back to the host as they are confirmed, and land in
each person's own profile on their own device. Who receives the gathered
profiles is a room-creation toggle (§2.1): host-only (default) or shared
with everyone in the room.

This replaces two dead ends (recorded so they are not re-litigated):

- **BLE phone-to-phone is impossible from the browser.** Web Bluetooth is
  central-only: a page can connect out, it cannot advertise or serve as a
  GATT host. The watch works because it runs a native app that hosts.
  Browser-to-browser has nobody home to connect to. iOS Safari has no Web
  Bluetooth at all. (BLE watch taps in Sentinel are unaffected and stay.)
- **Classic Bluetooth has no web API at all**, and Apple restricts it
  behind its accessory licensing. Native apps on every phone would be
  required. Not a road.
- **Shared-WiFi / host hotspot** works and remains the drawer route for
  large or offline groups, but it is overkill for two people and venue
  WiFi often isolates devices from each other. Room-code relay through
  capades.io is the sweet spot for now: any network, no hotspot dance,
  scan QR and rate.

Relation to prior work: the logical message model in
`docs/indaba-ble-message-model-2026-11-29.md` (Provision / Prompt / Rating
commit / Rating receipt / Check-in, with session id, prompt id, sequence
numbers) is transport-independent and is reused here unchanged in meaning.
Room-code relay is a third transport encoding beside BLE-full and
acoustic-compact. The Dec 4 BLE Live Sync feasibility research
(Gemineigh's lane) is superseded for the phone-to-phone case by this
design; its identity ideas (sync card, expiring QR handshake, Veil at
egress) carry over.

## 2. The two views

### 2.1 Host view (Sentinel, host/server)

- **Create room**: one action mints a room code (short, human-typable,
  e.g. 6 characters from an unambiguous alphabet) and shows it large plus
  a QR encoding the join URL (`https://capades.io/room/<code>` or
  equivalent). No account needed to host or join. At creation the host
  may enable an **approval toggle** (off by default): with it off, holding
  the code is enough to join; with it on, each joiner waits for host
  approval (ruled 2026-12-12, §9). Beside it on the same creation
  interface sits a **profile-distribution toggle** (ruled 2026-12-12,
  §9): **host-only** (default) — only the host receives everyone's
  profiles/gathered ratings — or **shared** — everyone in the room
  receives everyone's. The toggle is set at creation and shown to
  joiners before they confirm joining, so nobody shares into a room
  whose distribution they did not see.
- **Question list**: the session's ordered questions come from the Scene
  Setter plan (timed steps with their topics) or, without a plan, from a
  Hot List / ladder selection. The host view lists them in order with the
  current step highlighted — the same ordered list Sentinel's live form
  already shows — and that list is what syncs.
- **Advance control**: host advances (timer or manual, as today). Advance
  is the sync event: every client moves to the next question together.
  Host may also jump back to an earlier step; clients follow.
- **Gathered ratings**: per person, per topic, shown as they confirm,
  where sharing permits (see §5). In shared-distribution rooms every
  participant's client receives this same gathered set; in host-only
  rooms clients never receive it (relay-enforced, §3). Values only as each person's
  Veil/sharing allows, and completion itself stays private when a Veil
  withholds (ruled 2026-12-12, §9): the host does not see who has or
  has not rated a withheld topic.
- **Roster**: joined clients by display name, join/leave/rejoin state.
  When the approval toggle is on, pending joiners appear here by display
  name with **Approve / Decline** actions; pending joiners see no
  questions and submit nothing until approved. Host can remove a client
  (their gathered ratings stay or are dropped — host chooses at removal,
  default keep).
- **End room**: closes the room, final receipt offered (paste-back grammar
  block per person), relay state deleted.

### 2.2 Client view (Sentinel, client)

- **Join**: scan QR or type the room code, pick/confirm own profile on
  own device, enter display name (defaults to profile first name). No
  account, no install; works in any phone browser including iOS Safari.
  If the host enabled approval, joining shows a waiting state ("waiting
  for the host to approve") until the host approves — then the current
  question appears — or declines, which shows a plain not-admitted
  message and ends the join.
- **Current question only**: the topic the host is on, rendered with the
  shared widget library (`widgets/placard-widget.js`, embed mode) —
  same pucks, pole colours, hovertips, settled form as everywhere else.
  Seeded from the client's existing rating on that topic if any.
- **Rate and confirm**: moving pucks updates locally; an explicit Confirm
  sends the rating to the host and marks the question done. Confirming
  early shows a waiting state ("waiting for host to advance") with the
  ability to revise until advance. Ratings save into the client's own
  profile on their device the moment they are set, room or no room.
- **No host controls**: no advance, no roster management. Other
  people's values appear only in shared-distribution rooms, where the
  client view shows the gathered set (per person, per topic, as
  confirmed, Veil permitting) read-only; in host-only rooms (default)
  the client sees no one else's values at all. Either way the client
  sees own progress through the question list (done / current /
  upcoming, names only).
- **Archetypes and samples are never clients.** They have no device and
  no profile to write; a host may display an archetype's recorded
  position as material, but it never joins, rates, or confirms. Voices
  and participants stay separate, as everywhere.

## 3. Relay through capades.io

- **Shape**: a small PHP endpoint set beside the existing
  `site-tree/public_html/hosted/api/collect.php` family (same CORS
  discipline: capades.io origins only, no IP logging, no PII, no
  fingerprinting). Endpoints: create room, join room, host approve/decline
  pending joiner, host publish state (current step, question list
  version), client submit rating, poll state.
- **Polling, not websockets.** Hostinger shared hosting does not offer a
  persistent websocket server process; long-lived connections are not
  available to PHP endpoints. Short polling (client polls state every
  ~2s, host polls submissions every ~2s) is well inside shared-hosting
  limits for room-scale traffic (a handful of people, a rating every
  minute or so) and matches how collect.php already runs. Poll responses
  carry a version/sequence number so unchanged state is a tiny reply.
  If latency ever matters, the upgrade path is a small always-on relay
  service elsewhere; the protocol below does not change.
- **Room state** (server-side, ephemeral): room code, host token, skin id,
  approval-required flag (set at creation, default off),
  profile-distribution mode (set at creation, default host-only),
  question list
  (topic ids + step structure), current step index, roster (client token,
  display name, status: pending / joined / declined), submitted ratings
  per client per topic, created/last-activity timestamps. Stored in
  SQLite beside the collect.php database pattern, or as per-room files;
  SQLite preferred for atomic updates. Pending and declined clients
  receive no question list and cannot submit ratings; the relay enforces
  status on every endpoint, not just the client UI. Distribution is
  likewise relay-enforced: in a host-only room the relay serves submitted
  ratings only to the host token, never to client tokens — client polls
  carry no other person's values, so no client-side change can reveal
  them. In a shared room the relay serves the gathered set to every
  joined (approved, where approval applies) participant.
- **Ephemeral by design**: rooms expire after inactivity (propose 4 hours,
  hard cap 24 hours) and are deleted on host End Room. Nothing about a
  room is retained after expiry; the durable record is the profiles on
  the participants' own devices and any receipt the host saves.
- **Tokens**: host token and per-client tokens are random, unguessable,
  sent as bearer values in request bodies (never in URLs except the room
  code itself, which only grants the right to *request* joining).
  Holding the room code is enough to join by default; host approval per
  person is an option from the start, enabled by the host's toggle at
  room creation (ruled 2026-12-12, §9). A pending joiner holds a token
  that polls only its own approval status until approved.

## 4. Protocol (logical messages)

Reusing the Nov 29 message model over HTTP polling:

| Message | Direction | Fields |
|---|---|---|
| CreateRoom | host → relay | skin, question list, host display name, approval required (default off), profile distribution: host-only (default) or shared |
| RoomCreated | relay → host | room code, host token |
| JoinRoom | client → relay | room code, display name |
| Joined | relay → client | client token, skin, question list, current step, distribution mode |
| JoinPending | relay → client | pending token (approval rooms only; poll for decision) |
| ApproveJoin / DeclineJoin | host → relay | host token, pending client id |
| JoinDecision | relay → client (poll) | approved (then Joined payload) or declined |
| PublishState | host → relay | host token, current step, list version |
| State | relay → client (poll) | current step, list version, roster count; gathered set since client's last sequence (shared rooms only — absent in host-only rooms) |
| SubmitRating | client → relay | client token, topic id, stance (house shape), sequence no. |
| Submissions | relay → host (poll) | per-client ratings since host's last sequence |
| RatingReceipt | relay → client | topic id + sequence no. (ack) |
| EndRoom | host → relay | host token |

Stance payload is the house shape the widget library already returns
(`{advocacy:{pole values, intensity}, receptivity:{...}}`), so no new
rating format is invented. Sequence numbers make resubmission and
rejoin idempotent: a rating re-sent after a dropout replaces, never
duplicates.

## 5. Privacy and Veil

- **Veil enforced at egress, per person, on the client device.** Before
  any rating leaves the phone, the client's own Veil level for that topic
  decides what is sent: full values, or — when the Veil withholds —
  nothing beyond presence, not even completion (ruled 2026-12-12, §9).
  The relay never receives what
  the Veil withholds, so it cannot leak it. This matches the Dec 4
  research ruling (Veil at egress on every update) and the per-note
  annotation sharing ruling: sharing is the person's choice, per item.
- **Distribution is a second, independent gate.** Veil decides what
  leaves a person's phone; the room's distribution toggle decides who
  receives what was shared. Host-only (default): shared values go to
  the host alone. Shared: shared values go to everyone joined. Neither
  gate overrides the other — a Veil-withheld topic sends nothing in
  either mode, completion included, and shared mode never widens a
  person's Veil.
- **Completion stays private.** When a Veil withholds, the host sees
  neither values nor that the person rated; no "rated, values withheld"
  state exists. Shared values render as shared; absence is just absence,
  never zero.
- **Relay is a pipe, not a record.** No accounts, no IP logging, no
  analytics on room contents; room state deleted at expiry/end. Ratings
  in transit are visible to the relay process only as stored room state;
  end-to-end encryption is out of scope for phase 1 and noted as a
  possible later hardening (host public key in QR, clients encrypt
  submissions) if Sex-map rooms ever demand it.
- **Sex map**: rooms work on any skin; the 18+ gate applies at join for
  Sex exactly as at direct entry. E-sign flows are out of scope here.

## 6. Where ratings land

- **Client's own profile, on client's device**: authoritative, written
  locally as set (no Save button, saves as moved — same as Hot List).
- **Host's gathered set**: the host's Sentinel holds each participant's
  shared ratings for the session (compare views, receipts). In shared
  rooms each client's Sentinel holds the same gathered set for the
  session; in host-only rooms it exists only on the host's device. At End Room
  the host is offered the standard paste-back receipt block per person,
  so gathered ratings can enter On Deck confirmation like any other
  receipt — inferred/hand-set marking preserved, nothing silently
  overwriting a hand-entered rating.
- **Relay**: nothing durable. Expiry deletes.

## 7. Failure, offline, rejoin, abuse

- **Dropout**: client keeps rating locally; submissions queue and send on
  reconnect with sequence numbers. If the host advanced meanwhile, queued
  ratings for earlier topics still land (they were confirmed in session);
  client view jumps to current step on rejoin.
- **Rejoin**: same device rejoins with stored client token (localStorage)
  and resumes identity and progress — an already-approved client is not
  re-approved; new device joins as a new client (pending again in an
  approval room) and host merges by eye (roster shows both; host removes
  the stale one). A declined joiner may request again; the host sees the
  new request like any other.
- **Host dropout**: room persists on relay until expiry; host rejoins
  with stored host token and resumes advance control. Clients see
  "host away" state, can keep rating the current question.
- **Abuse / rate limits**: room-code guessing throttled (codes are
  6+ chars from a 32-symbol alphabet ≈ 1B combinations; join attempts
  rate-limited per code and globally); payload size caps; per-room client
  cap (propose 32 phase 1); poll interval floor enforced server-side
  (faster polls get the cached version reply); create-room rate limit.
  No accounts means rate limiting is by room code and coarse network
  signals only, consistent with the no-IP-logging stance — limits are
  abuse brakes, not identity.

## 8. Phased build plan (smallest first)

1. **Phase 1 — two-person room.** Relay endpoints (create/join/approve/
   decline/publish/submit/poll/end, SQLite, expiry), host view in
   Sentinel (code + QR, approval toggle at creation — off by default,
   profile-distribution toggle beside it — host-only by default, shared
   optional, pending joiners approved/declined from the roster, question
   list from Setter plan or Hot List selection, advance, gathered shared
   values), client view (join by code alone, or wait for approval when
   the host enabled it; distribution mode shown before joining; gathered
   set visible only in shared rooms; current question via library embed,
   confirm, waiting state). Relay enforces distribution server-side.
   Veil-withheld topics send nothing, completion included. End Room
   receipt. Verified with two real phones, one iOS, in both approval
   modes and both distribution modes.
2. **Phase 2 — room polish.** Remove/merge clients, revise-until-advance,
   host-away/rejoin hardening, progress list on client, roster presence.
3. **Phase 3 — scale/drawer routes.** Larger rooms, hotspot/local relay
   variant for large or offline groups (same protocol, local host),
   optional end-to-end encryption for sensitive skins, watch (BLE) as an
   additional client surface feeding the same room.

Each phase is its own build order; this document authorizes none of them.

## 9. Questions ruled by Jason (2026-12-12 20:27 CST)

1. Joining: holding the room code is enough by default. Host approval
   per person is an option from the start (Phase 1), not later — a simple
   feature on a new surface: the host may enable an approval toggle at
   room creation; pending joiners wait, host approves or declines.
   (Supersedes the same-evening ruling that approval might become an
   option later.)
2. Veil completion stays private: when a participant's Veil withholds
   values, the host does not see "rated, values withheld" or any
   completion state for that topic.
3. Profile distribution is a toggle on the same room-creation interface
   as approval (2026-12-12 20:30 CST): only the host receives
   everyone's profiles, or everyone receives everyone's. Phase 1, beside
   the approval toggle. Default host-only (privacy-preserving; flagged
   for Jason's correction if he wants shared as the default).
