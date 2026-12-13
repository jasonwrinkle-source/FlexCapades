# Scene Sentinel Room-Code Sync — Design

Date: 2026-12-12. **Status: DESIGN ONLY — owner-approved as a design item
2026-12-12 20:25 CST (Jason: room codes are the sweet spot for the time
being; hotspot route stays in the drawer for large/offline groups; Sentinel
separates into two views, client and host/server). End-to-end encryption
is a requirement, not an option (ruled 2026-12-12 20:33 CST, §5, §9):
the relay is blind and never holds readable ratings. No production build
is authorized by this document.**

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
  scan QR and rate. Server relay is the default easy route, but only as
  a **blind relay**: a relay holding readable ratings would violate the
  privacy policy (local-first, nothing retained, Veil governing egress),
  so every payload is sealed on the sending phone before the relay sees
  it (§5). Direct WiFi / WiFi Direct / hotspot remains the fallback for
  large or offline groups, not the main path.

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
  a QR encoding the join URL (`https://capades.io/room/<code>#<key
  material>` or equivalent). The host device generates the room key (and
  a host key pair for host-only rooms, §5) locally; the key material
  rides in the QR / join-link **fragment**, which browsers never send to
  a server, and is never transmitted to the relay. No account needed to
  host or join. At creation the host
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
- **Gathered ratings**: per person, per topic, decrypted on the host
  device from sealed envelopes (§5) and shown as they confirm,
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

- **Join**: scan QR (preferred — the fragment carries the room key) or
  type the room code plus the key phrase the host shows (§5: the code
  alone locates the room but cannot decrypt anything), pick/confirm own
  profile on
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
  seals the rating on the phone (§5) and sends the envelope via the
  relay to the host, marking the question done. Confirming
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

- **Blind by requirement**: the relay stores and forwards **sealed
  envelopes only**. It never receives the room key, the host private
  key, or any readable rating, profile payload, display name, or
  question text. What it can see is metadata only: room code, skin id,
  step index, envelope sizes and timing, roster count/status (§5).
- **Shape**: a small PHP endpoint set beside the existing
  `site-tree/public_html/hosted/api/collect.php` family (same CORS
  discipline: capades.io origins only, no IP logging, no PII, no
  fingerprinting). Endpoints: create room, join room, host approve/decline
  pending joiner, host publish state (current step, question list
  version), client submit sealed rating envelope, poll state.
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
  sealed question-list envelope (topic ids + step structure, encrypted
  under the room key — the relay cannot read which topics are asked),
  current step index, roster (client token, sealed display-name envelope,
  status: pending / joined / declined), sealed rating envelopes per
  client (topic id inside the envelope, not beside it),
  created/last-activity timestamps. No field of room state contains a
  readable rating, name, or question. Stored in
  SQLite beside the collect.php database pattern, or as per-room files;
  SQLite preferred for atomic updates. Pending and declined clients
  receive no question list and cannot submit ratings; the relay enforces
  status on every endpoint, not just the client UI. Distribution is
  enforced twice: relay-side (in a host-only room the relay serves
  submitted envelopes only to the host token, never to client tokens)
  and cryptographically (host-only envelopes are sealed to the host's
  public key, so even a leaked envelope is unreadable to clients and
  to the relay; shared-room envelopes are sealed under the room key
  every joined participant holds). In a shared room the relay serves
  the gathered envelopes to every joined (approved, where approval
  applies) participant.
- **Ephemeral by design**: rooms expire after inactivity (propose 4 hours,
  hard cap 24 hours) and are deleted on host End Room — sealed envelopes
  and metadata alike. Nothing about a room is retained after expiry;
  the durable record is the profiles on the participants' own devices
  and any receipt the host saves. Expiry is a backstop, not the privacy
  mechanism: even a retained envelope is unreadable without keys the
  server never held.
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
| CreateRoom | host → relay | skin, sealed question-list envelope, sealed host display-name envelope, approval required (default off), profile distribution: host-only (default) or shared. **No key material, ever.** |
| RoomCreated | relay → host | room code, host token |
| JoinRoom | client → relay | room code, sealed display-name envelope (room key from QR fragment / key phrase, §5) |
| Joined | relay → client | client token, skin, sealed question-list envelope, current step, distribution mode |
| JoinPending | relay → client | pending token (approval rooms only; poll for decision) |
| ApproveJoin / DeclineJoin | host → relay | host token, pending client id |
| JoinDecision | relay → client (poll) | approved (then Joined payload) or declined |
| PublishState | host → relay | host token, current step, list version, sealed state envelope if the list changed |
| State | relay → client (poll) | current step, list version, roster count; gathered **sealed envelopes** since client's last sequence (shared rooms only — absent in host-only rooms) |
| SubmitRating | client → relay | client token, **sealed envelope** (topic id + stance house shape inside), sequence no. |
| Submissions | relay → host (poll) | per-client sealed envelopes since host's last sequence |
| RatingReceipt | relay → client | sequence no. (ack; topic id stays inside the envelope) |
| EndRoom | host → relay | host token |

Stance payload inside the envelope is the house shape the widget
library already returns
(`{advocacy:{pole values, intensity}, receptivity:{...}}`), so no new
rating format is invented. Sequence numbers make resubmission and
rejoin idempotent: a rating re-sent after a dropout replaces, never
duplicates. Envelope format is an implementation choice within one
constraint: authenticated encryption via WebCrypto (e.g. AES-GCM under
the room key; ephemeral ECDH + AES-GCM to the host public key in
host-only rooms), available in every target browser including iOS
Safari, no library dependency.

## 5. Privacy and Veil

- **End-to-end encryption is a requirement, not an option** (ruled
  2026-12-12 20:33 CST). A server relay holding readable ratings would
  violate the privacy policy — local-first, nothing retained, Veil
  governing egress — even with expiry. So the relay is blind by
  construction:
  - The host device generates a random **room key** at creation. It
    travels only in the QR code / join-link **fragment** (never sent to
    any server by browser design) or by the host showing a key phrase
    in person. It is never transmitted to the relay in any message.
  - **Scope, honestly stated**: ratings, profile payloads, display
    names, and the question list (topic ids + step structure) are all
    sealed on the sending phone before relay. What the relay still
    sees is metadata it needs to route: room code, skin id, current
    step index, approval/distribution flags, roster count and status,
    envelope sizes, timing, sequence numbers. It never sees values,
    names, or which topics are being rated. Metadata minimization:
    no IP logging, no analytics, envelope padding to a coarse size
    bucket is a Phase 2 consideration if sizes ever leak meaning.
  - **Distribution modes decrypt differently.** Shared room: envelopes
    sealed under the room key; every joined participant decrypts
    locally. Host-only room: rating/profile envelopes sealed to the
    **host's public key** (host key pair generated at creation, public
    key carried in the QR fragment beside the room key so the relay
    cannot substitute its own); only the host device can open them.
    The question list stays under the room key in both modes — every
    participant must read the questions.
  - **Code-only join, honestly**: the room code locates the room; it
    is short and human-typable, so it cannot also be the encryption
    key. Joining by typed code therefore also requires the **key
    phrase** the host's screen shows beside the code (a second short
    string encoding the room key, typed once). In approval rooms there
    is a cleaner path: the joiner generates an ephemeral key pair, and
    on approval the host wraps the room key to the joiner's public key
    and sends the wrapped blob through the relay — the relay forwards
    a key it cannot unwrap. Code alone, with neither QR, key phrase,
    nor approval wrap, joins the relay room but can decrypt nothing
    and submit nothing readable; the client UI must say so plainly
    rather than pretend to have joined.
  - **Decline/removal and rotation**: a declined joiner in an approval
    room never received the key (wrap happens only on approval), so
    decline needs no rotation. Removing a joined client who holds the
    room key is different: future envelopes need a fresh key. Phase 1
    may treat removal as ending trust for that session (host ends and
    re-creates the room); key rotation — new room key wrapped to each
    remaining participant — is a Phase 2 item (§8), noted here so the
    protocol reserves a key-version field in every envelope from the
    start.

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
- **Relay is a blind pipe, not a record.** No accounts, no IP logging,
  no analytics on room contents; sealed envelopes and metadata deleted
  at expiry/end. The relay process at no point holds a key or a
  readable value — this is the requirement above, not later hardening,
  and it applies on every skin, Sex included, from Phase 1.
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
- **Relay**: nothing durable and nothing readable — sealed envelopes
  only, deleted at expiry/end.

## 7. Failure, offline, rejoin, abuse

- **Dropout**: client keeps rating locally; submissions queue and send on
  reconnect with sequence numbers. If the host advanced meanwhile, queued
  ratings for earlier topics still land (they were confirmed in session);
  client view jumps to current step on rejoin.
- **Rejoin**: same device rejoins with stored client token and room key
  (localStorage; the key never leaves the device except inside sealed
  envelopes)
  and resumes identity and progress — an already-approved client is not
  re-approved; new device joins as a new client (pending again in an
  approval room) and host merges by eye (roster shows both; host removes
  the stale one). A declined joiner may request again; the host sees the
  new request like any other.
- **Host dropout**: sealed room state persists on relay until expiry;
  host rejoins with stored host token, room key, and host private key
  (all on the host device) and resumes advance control. A host who
  loses the device loses the keys: gathered envelopes become
  permanently unreadable, which is the correct failure mode — clients'
  own profiles on their own devices are unaffected. Clients see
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

1. **Phase 1 — two-person room, end-to-end encrypted from the start.**
   Relay endpoints (create/join/approve/
   decline/publish/submit/poll/end, SQLite, expiry, sealed envelopes
   only), host view in
   Sentinel (code + QR, approval toggle at creation — off by default,
   profile-distribution toggle beside it — host-only by default, shared
   optional, pending joiners approved/declined from the roster, question
   list from Setter plan or Hot List selection, advance, gathered shared
   values), client view (join by code alone, or wait for approval when
   the host enabled it; distribution mode shown before joining; gathered
   set visible only in shared rooms; current question via library embed,
   confirm, waiting state). Relay enforces distribution server-side and
   cryptography enforces it again (host-only envelopes sealed to the
   host key). Room key via QR fragment or key phrase; approval rooms
   wrap the key to the approved joiner. Veil-withheld topics send
   nothing, completion included. End Room receipt. Verified with two
   real phones, one iOS, in both approval modes and both distribution
   modes — **including a server-side dump test: the full relay database
   for a live room is inspected and shown to contain no readable
   rating, name, or topic id.** That test is a Phase 1 gate, not a
   nicety.
2. **Phase 2 — room polish.** Remove/merge clients with **key rotation**
   on removal (new room key wrapped to each remaining participant;
   envelope key-version field reserved from Phase 1),
   revise-until-advance, host-away/rejoin hardening, progress list on
   client, roster presence, envelope size padding if metadata review
   wants it.
3. **Phase 3 — scale/drawer routes.** Larger rooms, hotspot/local relay
   variant for large or offline groups (same protocol and same sealed
   envelopes, local host — encryption does not change with transport),
   watch (BLE) as an additional client surface feeding the same room.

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
4. End-to-end encryption is a requirement, not an option (2026-12-12
   20:33 CST): a server relay holding readable ratings would violate
   the privacy policy (local-first, nothing retained, Veil governing
   egress). Room key generated host-side, carried in the QR/join-link
   fragment, never sent to the server; each phone seals ratings and
   profile payloads before relay; relay stores/forwards sealed
   envelopes only and sees timing/sizes/room metadata, never values.
   Server relay remains the default easy route; direct WiFi/hotspot is
   the large/offline fallback.
