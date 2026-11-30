# Indaba Architecture — Addendum: Room-Scale Reliability, Attribution, and Rulings

Date: 2026-11-29. Companion to `indaba-unified-session-architecture-2026-11-29.md`. Written in response to Jason's rulings and questions of 2026-11-29 (relayed with ChatGPT's input). Every claim below is labelled:

- **[CODE]** — verified by reading the current source (GibberWear watch app; Sexcapades-Web Scene Sentinel / watch-link).
- **[DESIGN]** — follows from the protocol/library design, not from a room trial.
- **[UNTESTED]** — cannot be settled from source; the test plan in §9 is how it gets settled.

No protocol redesign is begun here. Two small vocabulary candidates are *proposed for a ruling* (§5.3, §7), nothing more.

> **Status update — 2026-11-29 (later).** Since this addendum was written: (1) The RATE receipt `RCV` has been **adopted** — it is specified in GibberLink Specification v1.2 §2A.4, byte-identical in both repositories. It is *specified, not implemented*: no watch or host code sends, receives, or acts on `RCV` yet. References below to the receipt as a "proposal" or "candidate" are historical. (2) The BLE-down session behaviour is **ruled** (§7): in Indaba session mode a committed rating waits in the watch outbox for BLE and is never broadcast acoustically. (3) Acoustic-only participation is **ruled**: Indaba rating participation requires BLE; ultrasound carries low-sensitivity signals only, and acoustic-tier signals are never merged into rating records. (4) Session identity and records are defined compatibly with ephemeral keys in the implementation plan: `indaba-implementation-plan-2026-11-29.md`, which also sequences the build. A further design, `indaba-ble-message-model-2026-11-29.md` (proposed, awaiting ruling), separates the logical message model from its transport encodings and would supersede §5's inference-based attribution with explicit prompt IDs; the ledger otherwise stands as the prompt state manager.

---

## 1. The acoustic transport in a crowded room

**A1. The room's air is a single half-duplex channel with no medium-access protocol. [CODE]**
GGWave (protocol p=4, ULTRASOUND_FAST, 48 kHz mono) has one frequency band and one decoder per receiver. Nothing in either implementation arbitrates access to it:

- The watch's engine serialises only *its own* transmissions (a playback mutex in `GibberLinkEngine`); before playing, it *stops listening* — a transmitting watch is deaf for the duration of its chirp plus restart. There is no listen-before-talk, no random backoff, no retry, and no delivery expectation at the engine level.
- The host likewise runs exactly one ggwave-wasm decoder instance fed by one microphone stream (`02-watch-link.js`), and its own send path plays one waveform at a time with no transmit queue (`03-guide.js` `gwTxText`); the CFG flow's comment — "do NOT arm mic until outgoing sound finishes to avoid acoustic collision" — is a convention in one code path, not a lock.
- GGWave's Reed–Solomon error correction repairs errors *within* one message. Two overlapping transmissions in the same band are not two messages with errors; they are one garbled waveform, and the decoder returns nothing (the host then drops it silently — only payloads matching TAP/DBL/HLD, a metric, or an ACK become journal entries).

Consequence: two participants committing at the same moment lose *both* acoustic messages. Simultaneous commits are not an edge case in an Indaba — a prompt lands, the room thinks, and wrist-rolls cluster.

**A2. A watch can miss a broadcast prompt because it was transmitting. [CODE]**
Because a sending watch stops its microphone, a participant who commits a rating (or taps a gesture) at the moment the host chirps the next prompt never hears that prompt. The same applies in reverse: a watch chirping while the host chirps garbles both. Prompt loss of this kind is invisible to the host today — nothing records that a prompt was sent into a collision.

**A3. Conversation itself is mostly not the problem. [DESIGN]**
Speech energy above ~18 kHz is negligible, and the p=4 band sits at 18.5–20 kHz, so people talking do not directly jam the channel. The real acoustic adversaries are (a) other watches, (b) the host's own speaker, (c) incidental ultrasonic noise (keys, metal, some chargers/displays), and (d) range: watch speakers are small, the rated 2–5 m is a quiet-room figure, and a lively room shortens it. How much is **[UNTESTED]** — §9 measures decode rates in a real room.

**A4. The gesture double-chirp (B3) is also a self-collision. [CODE]**
A gesture today emits the GGWave text chirp *and* a pre-baked WAV at the same time (`transmitTelemetry` + `playLocalSound`). Two simultaneous acoustic emissions from the same wrist can degrade each other and raise the room's noise floor for everyone else. Removing the WAV path (B3, already ordered) is therefore also a room-reliability fix, not just a host-journal fix.

**A5. The "existing queue" does not address any of this. [CODE]**
There is no cross-device queue anywhere. The watch's playback mutex queues one watch's own chirps. The host's sends are fire-and-forget promises. Neither mechanism schedules, staggers, or retries across devices — they only serialise output from a single device, which was the suspicion behind the question, and it is confirmed.

**A6. Payload duration makes acoustic responses unscalable. [DESIGN]**
A short gesture payload takes on the order of a second of airtime; the compact rating form (~15 characters) similar; a full RATE line (~40+ characters) several seconds — one reason it never chirps. Even with perfect scheduling, ten participants answering acoustically cost ten-plus clean seconds per round and one collision restarts the count. Acoustics cannot be the response path at room scale. (Exact durations: **[UNTESTED]**, measured in test Phase 0.)

**A7. Dual-transport duplicates are already possible. [CODE]**
While BLE is connected, the host keeps the acoustic listener live as "backup", and the watch sends gestures/metrics on both. `gwHandlePayload` creates a journal entry per arrival with a random id and **no deduplication** — one tap can be journaled twice. Any response-collection design must dedup as a first principle (§5.4).

## 2. The BLE transport with many watches

**B-1. The watch side is not the bottleneck. [CODE]**
The watch is the GATT *server*; `BleServer` keeps connected centrals in a set and loops notifications over all of them. Android's GATT server can serve more than one central. In an Indaba the only central is the host, so this headroom is not what matters — but nothing on the watch prevents the host connecting.

**B-2. The host side is hard-wired to exactly one watch. [CODE]**
The host's BLE state is a single record — `ble = { device, txChar, rxChar, on, want, busy, attempts, timer }` (`02-watch-link.js`). One `requestDevice` chooser grant, one GATT connection, one notify subscription. There is no device list, no per-device state, no second connection path; the silent-reconnect helper even falls back to `devices[0]`. **The present host implementation's BLE capacity is one watch.** This is a code architecture limit, not a Web Bluetooth limit.

**B-3. What Web Bluetooth itself allows. [DESIGN]/[UNTESTED]**
Chrome's Web Bluetooth can hold simultaneous GATT connections to several granted devices — each is a separate `BluetoothDevice` with its own `gatt.connect()`. The practical ceiling is the host adapter's concurrent-link budget (commonly single digits to ~7 on consumer chipsets; chipset- and OS-dependent), plus two workflow costs: every watch must be granted once through a user-gesture chooser (later re-grants via `getDevices()` are browser-dependent), and each connection is an independent failure domain needing its own reconnect handling — the current code has a reasonable backoff loop (3 s × attempts, capped 15 s) but only for its one device. Whether the actual host hardware sustains 5, 10, or 20 stable links is **[UNTESTED]** and is the single most important number the test plan exists to produce.

**B-4. Watch→host notifications are unconfirmed, and loss is silent. [CODE]**
`BleServer.sendNotification` calls `notifyCharacteristicChanged(..., confirm=false)` — ATT notifications, fire-and-forget, no delivery signal — and if no central is connected it loops over an empty set and the payload is gone. Combined with the commit path (`sendWristRoll` in `MainActivity`), this is the sharpest reliability fact in the system:

> **A committed rating exists exactly once, at the moment of the wrist-roll. If BLE is disconnected or the notification is dropped, the full RATE is silently lost.** The watch keeps no outbox, no copy, no retry. Only the coarse compact chirp (nibble-quantised values, HASH4 topic) goes out acoustically as a partial shadow of the rating.

Host→watch writes are better off: the host uses `writeValueWithResponse`, so a completed write is confirmed at the ATT layer (the watch's GATT server received it — not, by itself, proof the app displayed anything).

**B-5. Attribution over BLE is sound where it exists. [CODE]**
Notifications arrive per-connection (`characteristicvaluechanged` on that device's characteristic), and payloads carry the profile key — so with per-device connection objects, simultaneous RATE notifications from different watches are independently received and correctly attributed. There is no interleaving hazard at this layer; BLE characteristics deliver whole values, not a byte stream. The attribution risks live in the acoustic path (A1) and in the flank question (§6), not in BLE delivery.

**B-6. Nothing on the host consumes RATE today. [CODE]**
`gwHandlePayload` recognises ACK, TAP/DBL/HLD, and E/H/N metrics. A RATE line or a compact `R:` line arriving by either transport is parsed by nothing and dropped. (Stated in the architecture document; restated here because the capacity answer depends on it.)

## 3. Realistic capacity of the present implementation

| Configuration | Capacity today | Basis |
|---|---|---|
| Rated Indaba session (PROG out, RATE in) | **0 watches** — no PROG sender exists and no RATE consumer exists | [CODE] |
| Scene Sentinel over BLE | **1 watch**, fully attributed | [CODE] |
| Scene Sentinel over ultrasound | Several watches' gestures/metrics in a quiet room *if* signals are naturally staggered; unmeasured loss under simultaneity; dual-transport duplicates possible; journal caps at 200 entries | [CODE] + [UNTESTED] |
| Provisioning | One watch at a time (single pending-CFG slot, 4.5 s ACK wait) | [CODE] |

One-watch success demonstrates the payload designs, not the room design. Nothing about the current host generalises past one BLE watch without the rework in §5.

## 4. Recommended communication strategy

Principles first: **BLE carries everything personal; ultrasound carries everything public; the host schedules the room; a commit is not done until the host has it.**

**4.1 BLE is the primary path for all participant-specific data.** Prompts (targeted PROG), ratings (full RATE), and provisioning ride BLE for every connected watch. This follows from A1/A6 (acoustics cannot carry responses) and B-5 (BLE attribution is sound). The host's `ble` record must become a per-device map (device, chars, state, reconnect) — a contained rework of `02-watch-link.js`, not a new transport.

**4.2 Ultrasound is restricted to broadcast and low-sensitivity signals.** Room-wide CHK pulses and broadcast prompts *to acoustic-only watches* may chirp; gestures (green/yellow/red) may chirp — they are low-sensitivity and their loss is tolerable; rating values never chirp in session mode (§8). Acoustic-only participants form a degraded tier: room-paced prompts, compact-form responses, coarse values — labelled as such in the moderator's view, never silently treated as full participants.

**4.3 The host schedules; the room does not contend.** Under BLE-primary there is nothing to schedule on the response path (connections are independent). Scheduling matters only for the acoustic tier: broadcast prompts are single transmissions by design, and if acoustic responses are ever expected, the host staggers prompt rounds by subgroup rather than inviting a room-wide simultaneous answer. Do not build acoustic response scheduling unless the acoustic tier proves necessary — BLE is the answer to contention, not a MAC protocol.

**4.4 A watch retains a committed response until the host confirms receipt.** (Proposal — needs Jason's ruling, §5.3 of the deliverable list; stated here as the strategy's load-bearing piece.) The watch keeps an outbox of unconfirmed commits (in memory, small FIFO, ~8 entries, persisted across app restart in the same store as the profile key). It re-sends on: BLE reconnect, a fixed delay (~10 s) without confirmation, and keeps the compact chirp as the last-resort shadow only when BLE has never connected. The host confirms each RATE it records with a short receipt message, and dedups repeats (§5.4) so retries are harmless. This closes B-4's silent-loss hole; without it, no BLE design is trustworthy, because ATT notifications themselves are unconfirmed.

**4.5 The receipt message is a small, precedented vocabulary candidate.** The CFG exchange already establishes the pattern of a short confirmation tied to a key. A host→watch receipt (working name `RCV:<key>:<watch-timestamp>`, echoing the RATE's own timestamp so the watch can match it to its outbox entry) is the smallest addition that makes §4.4 work. It is *not* begun; it is one line of vocabulary, and if adopted it goes into the GibberLink specification in both repos like every other spec change. **[Status 2026-11-29: adopted — `RCV:<UID>:<TIMESTAMP_MS>` is GibberLink v1.2 §2A.4 in both repositories. Specified, not yet implemented.]** Alternatives considered: piggybacking confirmation on the next prompt (too implicit — a participant who answers the last prompt of a session would never be confirmed) and relying on ATT write responses (wrong direction — they confirm host→watch writes, not watch→host notifications).

**4.6 Deduplication is a host rule, stated once.** A response's identity is (participant key, topic, attributed prompt, watch timestamp). The host records the first arrival and silently discards later duplicates from any transport. This kills A7's double-journalling for session data (the scene journal's gesture duplicates are a separate, cosmetic instance of the same rule).

**4.7 If one host adapter cannot hold the room, the escape hatch is a BLE coordinator, not a protocol change.** Should §9 testing show the browser/adapter ceiling below the target room size, the fallback architecture is a small dedicated coordinator (a native companion app or a single-board bridge) that holds the N BLE links and speaks to the host over one local channel. GibberLink payloads are unchanged; only the fan-out moves. This is a contingency to evaluate with test data, not a build recommendation today.

## 5. Flank attribution — concrete design

Jason's concern is correct, and the architecture document's phrasing is hereby tightened: **a room-global time window alone is not a reliable attribution mechanism.** If the room advances from the advocacy pass to the receptivity pass while a participant is still composing, a late advocacy rating lands inside the receptivity window and a window-only host records receptivity values the participant never gave. In a system whose entire value is that the two flanks are independent measurements, that error is disqualifying. The design below removes the timing assumption from the common path.

**5.1 Per-(watch, topic) prompt serialisation — the key move.** The host keeps, for every participant, a prompt ledger: for each (watch, topic) pair, at most one prompt is *outstanding* (sent, not yet resolved). Prompts for different topics may be outstanding simultaneously — a RATE names its topic, so cross-topic attribution is never ambiguous. A prompt resolves when (a) its RATE arrives, (b) it times out and is marked *unanswered*, or (c) the moderator skips it. Only then may the host prompt that watch for that topic again (e.g. the other flank).

**5.2 Attribution rule.** A RATE from watch W for topic T is attributed to W's outstanding prompt for T, or — if none is outstanding — to the most recently resolved prompt for (W, T) under the late rule (§5.3). The flank recorded is *that prompt's* flank. Arrival time is never the primary evidence; the ledger is.

**5.3 Late responses.** If the prompt timed out (marked unanswered) and its RATE arrives later, before any newer prompt for (W, T) was sent: attribute to the timed-out prompt's flank, flag the response **late**, and include it in the snapshot with the flag visible to the moderator (default: included; the moderator may exclude). If a newer prompt for (W, T) *is* already outstanding when the stray RATE arrives, the response is genuinely ambiguous between two flanks: it goes to a **quarantine** bucket, shown to the moderator with both candidate flanks and the watch's own timestamp (timestamps from one watch are mutually ordered — same clock — so the moderator usually can tell; cross-device clock comparison is never used). The moderator assigns or discards it. Nothing is ever silently attributed in the ambiguous case, and silence remains *unanswered*, never a value — serialisation makes this residual case rare by construction: it requires a timeout, a re-prompt, *and* a very late commit.

**5.4 Comparison with an explicit flank identifier.** Adding a flank field to PROG/RATE would eliminate §5.3's quarantine entirely and remove all ledger dependence. Its costs: a GibberLink vocabulary change (spec edits in both repos), watch and host build changes, and a new failure mode (a watch echoing a field its firmware version doesn't know). The ledger design costs: host bookkeeping (which the session loop needs anyway for snapshots) and a rare, moderator-visible quarantine. **Recommendation: adopt the ledger design (§5.1–5.3) now — least complicated *reliable* approach, no protocol change — and let the room-scale test measure the quarantine rate. If quarantined responses exceed ~2% of commits, or a session format emerges where moderator resolution is unacceptable, adopt the flank field then, with evidence.** This preserves the architecture's "earn it" posture while removing the unreliable mechanism Jason rightly rejected.

**5.5 Acoustic-tier caveat.** Serialisation is enforceable per watch only when prompts are individually addressed (BLE). For acoustic-only participants, prompts are room broadcasts, so their attribution necessarily falls back to room windows plus the compact form's limits — one more reason that tier is degraded and labelled (§4.2).

## 6. CFG ACK vs PROG ACK — the distinction

These confirm different things, and the existing CFG ACK must not be treated as covering PROG:

- **CFG ACK (exists).** `ACK:<key>:CFG`, watch→host, after provisioning. It confirms a *state change the host must rely on*: the watch received the CFG, stored the profile key and timer, and is now addressable as that key. The host gates real behaviour on it (the pending-CFG slot, the 4.5 s wait, the follow-up HEAT sync at +1.5 s). Without it the host cannot know which key a watch answers to.
- **PROG ACK (proposed in the architecture, questioned by Jason).** Would confirm a *prompt's receipt and display*: the watch got the PROG, was addressed by it, parsed it, and put the widget on screen. The failure it prevents is specific: **false "declined by silence".** If a prompt is lost — acoustic collision (A2), out of range, BLE drop — a host without delivery knowledge records the participant as having not answered, and the session's language may slide toward treating that as a choice. A PROG ACK converts "we don't know if they saw it" into knowledge.
- **Whether reliable response handling works without it.** On the BLE-primary path, largely yes: host→watch writes use `writeValueWithResponse`, so the host knows the watch's GATT server received the prompt bytes. What remains unconfirmed is app-level display — a much smaller failure class, and one the session UI can surface ("prompt sent, no response" vs "prompt delivery failed"). On the acoustic path, no: there is no delivery signal of any kind, so prompts to acoustic-only watches must be labelled *delivery unconfirmed* and their silence never read as declination.
- **Recommendation (unchanged lean, now reasoned): no PROG ACK for the BLE-primary path in v1.** Spend the vocabulary budget on the RATE receipt (§4.5), which protects data that exists, rather than on acknowledging prompts whose non-delivery is already visible. If acoustic prompting of rated steps is ever required, add `ACK:<key>:PROG` then — it mirrors the CFG pattern exactly.

## 7. Session mode: rating values over BLE only (D-d enforcement)

The ruling is enforceable at exactly one site. **[CODE]** The compact rating chirp is emitted at a single call — `sendWristRoll`'s explicit `sendChirp(MetricChirp.encodeHighDensity(...))`, separate from `transmitTelemetry`. Gating that one call gates the behaviour; nothing else in the watch chirps rating values (the full RATE line already never chirps).

**Ruled 2026-11-29 (Jason): the session rule is the behaviour described in mechanism 2 — in an Indaba session, a BLE-down watch holds its committed rating in the outbox until BLE returns and never emits rating values acoustically. Mechanism 1 describes behaviour outside sessions.** Two mechanisms were considered:

1. **BLE-connected gate (no protocol change, recommended).** Skip the compact chirp when a BLE central is connected at commit time: the full values have already gone by BLE, so the chirp is pure fallback, and fallback is only needed when BLE is absent. This also helps non-Indaba use rather than disrupting it — and today it loses nothing at all, because no host code parses the compact `R:` form (B-6); the chirp currently plays to a room where nothing records it. Gestures and metrics are untouched: they are low-sensitivity and remain dual-transport.
2. **Explicit session flag (vocabulary decision, only if needed).** If a future host ever consumes compact ratings acoustically and needs strict in-session suppression even with BLE down, the host would set a session mode at provisioning time. This is now the ruled session behaviour; how the watch knows it is in a session (a provisioning-time flag) is the one small vocabulary decision the implementation plan carries for a ruling.

## 8. Retention model (D-f, as ruled by Jason)

Jason's ruling supersedes the architecture document's lean (which proposed discarding raw RATE lines and keeping snapshots): **participants get individual, accessible records of their own contributions.** The model below implements that while keeping raw transport data minimal.

**What is kept — the participant session record.** One record per participant per session, held by the host: session id; the participant's session key; and for every prompted step: step id, topic, flank, the committed per-pole values (advocacy and receptivity separately, per pole — §10 of Jason's rulings), step-relative commit time, and status (committed / late / unanswered). Snapshots the moderator works from are views over these records, not a separate store.

**Participant access.** During and after the session, a participant can view their own record on the host and export it as a file (readable text plus the machine-readable form, shaped like the existing profile payload so it can flow back into their own profile where topics match). Access to *others'* records is not part of the model: the moderator sees records for running the session; the adaptive layer reads snapshots under the architecture's moderator-private rule.

**What is not kept.** Raw transport traffic is not the record. BLE lines and chirp texts exist in the live journal only; once a RATE is parsed into the participant record, the raw line is discarded. Microphone audio is never stored (already true in code). During the room-scale testing phase only, a transport-level debug log may be kept on the host device for 24 hours to diagnose loss; it is off by default afterwards.

**Deletion and transparency.** A participant may ask for their record to be deleted at any time; the host deletes it and confirms; aggregates already computed retain only anonymised counts, never the deleted values. The moderator guide's plain-language paragraph (architecture §8) states: what is recorded, that it is per-person and exportable, who can see it, and how to get or delete a copy. Retention of the records themselves follows the moderator's stated session policy, printed in the same paragraph — the system's default is that records persist as the participants' own property until they say otherwise, because they are the participants' data, not the room's.

## 9. Room-scale test plan

Equipment: the actual intended host device (the machine/browser that will really host — results on other hardware do not transfer, per B-3); as many GibberWear watches as exist (the pool is small — Sexcapades-Web queue §2 records 3 of 12 testers — so later phases use phones as BLE stand-ins where noted, with fidelity caveats); a quiet room and a normally-noisy room; a stopwatch-and-spreadsheet protocol or the session build's own logs once they exist.

**Phase 0 — Bench (1 watch).** Measure: chirp duration per payload type (gesture, compact rating, CFG-length); BLE notify latency and RATE capture over 100 commits; baseline acoustic decode rate at 1 m / 3 m / 5 m. *Purpose: replace every [DESIGN] duration estimate with a number.*

**Phase 1 — Collision characterisation (2–3 watches).** Simultaneous commits at controlled offsets (0 ms, 200 ms, 500 ms, 1 s), 20 trials each, acoustic-only. Measure per-offset decode survival. *Expected result: near-total loss at 0 ms — the point is to document it, not to fix it.* Repeat with BLE: expect ~100% capture; any loss documents the notify path.

**Phase 2 — Five-watch session rehearsal (5 people).** Ten scripted prompt rounds over BLE, mixed flanks, natural pacing, one deliberate late responder per round. Success criteria: RATE capture ≥ 98% *after* outbox retries; **misattributions = 0**; quarantined responses ≤ 2% of commits; prompt delivery (ATT-confirmed) ≥ 99%; every "unanswered" correctly labelled. Failure of the misattribution criterion at any count stops the line — attribution is the product.

**Phase 3 — Ten watches, real room.** Same script, normal conversation noise, people moving, one watch deliberately taken out of BLE range mid-session and returned. Adds: adapter stability (disconnects per hour ≤ 1 per watch), reconnect success, outbox drain on return, duplicate rate after dedup = 0 recorded duplicates.

**Phase 4 — Twenty watches (stand-ins permitted for the second ten).** Same criteria. If the host adapter cannot hold 20 links, this phase is where the §4.7 coordinator evaluation begins — with the Phase 3 numbers as the evidence base.

**Standing failure conditions (any phase):** a single silent misattribution; RATE loss > 2% after retries at the phase's participant count; acoustic prompt loss > 5% in any flow that depends on acoustic prompting; sustained adapter drops above the Phase 3 bound. Any of these returns the design to this document's strategy section before more building.

## 10. HEAT park-and-apply — state transitions and acceptance tests (D-g)

Verified current behaviour **[CODE]**: `applySyncedHeat` in `MainActivity` persists the value, and if the currently shown widget has no heat display it forces `showWidget(W3_RINGS)`, sets `focusedPoleIndex = HEAT_POLE` (index 1), and writes `poleValues[1]` — applied on receipt, whatever is on screen. A stored copy is re-applied when the heat widget is next shown (~line 164), which is the seam the fix uses.

**Ruled behaviour — transitions:**

| Watch state on HEAT receipt | Behaviour |
|---|---|
| No draft open (no prompt widget displayed-and-uncommitted) | Apply immediately, exactly as today. |
| Draft open (a PROG widget is displayed and uncommitted, whether or not values have been touched) | **Park**: write the value to the persisted heat slot only. No widget switch, no focus change, no pole write. If a value is already parked, the newer replaces it. |
| Draft resolves (wrist-roll commit, prompt dismissal per the C2 follow-up rule, or replacement by a new PROG) | Apply the parked value through the normal idle path, then clear the park. The application must write the persisted heat state, never the *current* widget's pole array. |
| CFG re-provisioning mid-draft (the realistic trigger: the host's post-ACK HEAT at +1.5 s) | Same parking — the follow-up HEAT is an ordinary HEAT for this rule. |

**Acceptance tests.** (1) PROG a simplex, edit values, send HEAT: widget, values, and focus unchanged; wrist-roll; the RATE carries the pre-HEAT values; the heat value appears the next time the heat widget is shown. (2) HEAT with no draft: behaviour byte-identical to today. (3) Two HEATs during one draft: the second is the one applied. (4) Parked HEAT + draft ended by a new PROG: parked value applied to heat state without touching the new prompt's draft values. (5) HEAT addressed to another key or keyless: ignored as today (addressing unchanged).

## 11. Rulings record — Jason's decisions of 2026-11-29, against Clawdia's leans

| # | Decision | Jason's ruling | vs. Clawdia's lean |
|---|---|---|---|
| D-a | Simplex intensity | Composition-only for live watch ratings; do not complicate the interaction; keep the distinction from web ratings (mix × intensity) documented so live data is never mistaken for web-equivalent | **Agrees** |
| D-b | Flank attribution | Time-window alone not accepted as reliable; concrete design required | **Differs** — the window mechanism is replaced by the prompt-ledger design (§5); the "no flank field unless earned" posture is preserved, with the quarantine rate as the earning test |
| D-c | PROG ACK | Analysis requested before ruling; CFG ACK not to be conflated with it | Open — §6 recommends none for the BLE-primary path, RATE receipt instead; ruling remains Jason's |
| D-d | Values over ultrasound | In Indaba sessions, rating values travel by BLE, not acoustic broadcast; enforce as a session mode without disrupting non-Indaba use | **Agrees** — enforcement design at §7 (BLE-connected gate on the single chirp site) |
| D-e | The name "Muse" | Reserved for the adaptive-intelligence layer, not for host/session orchestration | **Agrees** |
| D-f | Retention | Participant-accessible individual session records, exportable by the participant; transparent policy; raw transport data minimised | **Differs** — supersedes the discard-after-snapshot lean; model at §8 |
| D-g | HEAT during a draft | Park-and-apply-later accepted: retain the update, never touch the active widget/focus/draft, apply when idle | **Agrees** — transitions and acceptance tests at §10 |
| — | Receptivity granularity | Receptivity is per-pole within each topic, independent of advocacy per pole; never collapsed into a topic-wide openness score | **Agrees** — this is the existing Flexcapades model and the architecture's §4; recorded so no future design "simplifies" it |
| — | Division of responsibilities | Endorsed: Setter authors one session definition → guide + machine plan; host owns roster/provisioning/lifecycle/timing/prompts/collection/attribution/snapshots; GibberWear presents, drafts, commits, returns; GibberLink stays a small transport vocabulary unless room-scale testing proves a limitation; adaptive intelligence advises the moderator privately and never controls the room; Scribe stays post-session/illustrative; the human moderator decides | **Agrees** — with one recorded design consequence: the session definition must carry each step's intellectual purpose and intended progression (positions → disagreements → assumptions → receptivity → possible movement → unresolved questions), not only topic ids and durations; the plan schema in the Stage C work must have fields for both |

Also recorded from the same ruling set: the B1–B5 fix directions are accepted as proposed in the architecture document (B1 formula correction; B2 draft protection per §10; B3 duplicate-chirp removal; B4 removal of the default "adam" identity, no unprovisioned rating transmission, session roster quarantine; B5 removal/debug-gating of local widget-switching with the placeholder-topic guard preserved), narrowly scoped, tested against the architecture's acceptance criteria. GibberWear queue item 6 carries them.

## 12. What could not be verified from source

- Concurrent GATT-link ceiling and stability of the actual host adapter/browser (§9 Phases 3–4).
- GGWave decode survival under real room noise, distance, and watch-speaker variation (Phases 0–1, 3).
- Whether `getDevices()` re-granting works on the host browser, deciding whether a 10–20 watch room needs 10–20 chooser gestures at setup (Phase 2 setup timing).
- Wear OS GATT-server behaviour under reconnect storms (many watches dropping and re-advertising at once, e.g. after a host restart) (Phase 3).
- Chirp durations and thus acoustic round timings (Phase 0).
- Human factors: whether participants experience per-(watch, topic) serialisation (§5.1) as pacing or as lag — a rehearsal observation, not a metric.
