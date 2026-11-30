# Indaba Engineering Plan — From Architecture to a Five-Person Pilot

Date: 2026-11-29. This plan supersedes the sequencing in `indaba-implementation-plan-2026-11-29.md` (whose §1 reconciliations stand). Its purpose is a real five-person pilot, not another specification cycle: the communication contract is settled (§1), and everything after it is build-and-test work with measurable gates.

Responsibility boundaries, preserved: the host owns orchestration; GibberWear owns participant interaction; GibberLink owns transport. The protocol acquires no session business logic — everything in §1 is delivery and attribution mechanics.

---

## 1. The communication contract (settled)

The logical message model is defined independently of transport in **GibberLink Specification v1.3 §2.0**, with per-transport encodings: BLE carries the full, explicitly structured encoding; ultrasound carries the compact subset, and its format constrains nothing on BLE. Prompt IDs were evaluated and **adopted**: every `PROG` carries a prompt id (`<PID>`), and the watch returns it with its committed `RATE`, so the host knows exactly which session, participant, topic, flank, and prompt instance a rating answers. Session ids (`<SID>`) are bound at provisioning; per-watch sequence numbers (`<SEQ>`) give dedup identity and gap detection; protocol version is negotiated in the `CFG`/`ACK` handshake. This section states the lifecycle contract those fields serve — the part that must be unambiguous before a larger build.

### 1.1 Prompt/response lifecycle

- **Issue.** The host records a prompt in its ledger (session, step, participant, topic, flank, widget) and sends `PROG` with a fresh `<PID>`, unique in the session. States: `ISSUED` → `DELIVERED` (BLE write confirmed at the ATT layer) → exactly one terminal state: `COMMITTED`, `COMMITTED_LATE`, `UNANSWERED` (timeout), or `SKIPPED` (moderator).
- **Draft.** The watch binds its draft to (`<PID>`, `<FLANK>`, `<SID>`, topic, widget). A draft survives a BLE disconnection — it is local state, and the prompt remains outstanding on both sides.
- **Commit.** On wrist-roll the watch builds the `RATE` (returning `<PID>`, `<SID>`, and its next `<SEQ>`), stores it in the outbox, and transmits. The commit exists in the outbox from that moment, independent of the radio.
- **Receipt.** The host records the rating and returns `RCV:<UID>:<PID>:<SEQ>`. A commit is not considered delivered until its `RCV` arrives; only then does the watch clear the outbox entry.

### 1.2 Retries and duplicate detection

- **Retries are byte-identical.** An unconfirmed `RATE` is re-sent unchanged (same `<SEQ>`, same timestamp) on BLE reconnection and again after ~10 s without a receipt, and it persists across watch app restarts. A later commit never overwrites an unconfirmed earlier one.
- **Dedup by identity, not arrival.** Response identity is (`<SID>`, `<UID>`, `<SEQ>`). The host records the first arrival and silently discards repeats.
- **Receipts repeat; recordings don't.** The host sends `RCV` on *every* arrival of a `RATE`, including duplicates — a duplicate usually means the first receipt was lost, and re-acknowledging is how the watch's outbox drains. Recording happens once; acknowledging happens always.
- **Out-of-order is normal.** A retried commit can arrive after a newer one. The host must not reject or reorder by sequence position; `<SEQ>` identifies and detects gaps, it does not sequence the record.

### 1.3 Late responses

- A `RATE` arriving after its prompt timed out is attributed by its `<PID>` — exactly, at any lateness — recorded, and flagged **late**; the prompt's terminal state becomes `COMMITTED_LATE`. Lateness is a flag on true data, never a reason to re-attribute or discard.
- A `RATE` arriving after the session closed is handled the same way while the participant's record is open for amendment (implementation plan §1.2); after that it goes to quarantine.
- Silence is `UNANSWERED`. It is never a value, never a declination, and — with `DELIVERED` distinguished from `ISSUED` — never confused with a prompt that failed to arrive.

### 1.4 Disconnection recovery

- **Watch side:** the outbox is the recovery mechanism. BLE loss changes nothing about commits already made; on reconnection the outbox drains oldest-first and receipts clear it.
- **Host side:** each connection is managed independently (per-device state, reconnect with backoff). A prompt outstanding across a disconnection stays outstanding until it commits or times out; **the host never re-sends a `PROG` automatically** — a re-prompt is a moderator decision, issued under a *new* `<PID>` linked to the same step in the ledger. If both prompts eventually commit, the first recorded commit stands for the step and the second is preserved in the participant record flagged as a repeat response to the step, visible to the moderator — never silently merged, never silently dropped.
- **Anomalies quarantine.** A `RATE` with an unknown `<PID>` or a foreign `<SID>` is never recorded as a rating; it goes to the moderator-visible quarantine bucket. (Legacy v1 traffic inside a session follows the ledger-inference path of the addendum §5 and is labelled legacy-attributed.)

### 1.5 What the contract deliberately excludes

No choreography, no step semantics, no scoring, no session policy. The ledger the contract assumes is a delivery ledger (outstanding / delivered / committed / late / unanswered); what a step *means* belongs to the host's session runner and Scene Setter, above this contract.

---

## 2. Implementation sequence

### Stage 1 — Communication contract: DONE as specification

Spec v1.3 is written and identical in both repositories. Remaining Stage 1 work is implementation of the encodings, which is folded into Stages 2–3 where it is exercised: watch-side v2 parsing/returns (`CFG` extension, `PROG` prompt binding, `RATE` envelope, `RCV` handling, outbox) and host-side counterparts. No further design elaboration is scheduled; ambiguities found while building are settled against §1 and recorded as spec errata, not new documents.

### Stage 2 — Multi-participant proof of concept (the gate)

**Purpose:** prove the communication contract (§1) at 5, 10, and 20 logical participants and validate its load-bearing BLE assumptions on real hardware — before any session runner exists. Prompts are driven by a test harness, not Scene Setter; business logic is explicitly out of scope. Five physical watches are **not** a prerequisite: Jason will not have five available, so the strategy is layered, and every result is labelled by layer — **SIM** (simulated), **EMU** (emulated peripheral), **HW** (physical watch hardware). No layer's result is ever reported as another's, and no physical multi-watch capacity is claimed from simulation.

**Layer 0 — Protocol simulation (SIM).** Simulated watch clients speak the v2 logical model to the host harness over a local transport (in-process or socket). This exercises the contract itself: concurrent commits, retries, receipts, dedup, timeouts, late arrivals, disconnections, quarantine — with deterministic fault injection (drop this message, delay that receipt, kill this client mid-round). Runs at 5, 10, and 20 logical participants. Acceptance: at each count, 10 rounds of simultaneous commits → 100% recorded exactly once after retries settle; misattributions = 0; every injected fault recovered per §1 or quarantined visibly; unanswered states always honest. SIM results prove the *logic*, nothing about radios.

**Layer 1 — Emulated BLE peripherals (EMU).** Phones or laptops running a GATT peripheral emulator (e.g. nRF Connect's peripheral mode) advertise the GibberLink service (`FFF0`, write `FFF1`, notify `FFF2`) and behave as simple v2 endpoints. The real host connects to the physical watch plus as many emulated peripherals as are available. This validates the host's multi-connection management against a real BLE stack and the real host adapter — connection bookkeeping, per-connection notification routing, independent disconnect/reconnect — while the peripheral's behaviour is an app's, not the watch firmware's. Acceptance: host holds the physical watch + ≥ 2 emulated peripherals concurrently for 30 minutes; prompts delivered per connection; simultaneous notifications from all endpoints recorded distinctly; disconnecting one endpoint disturbs no other.

**Layer 2 — Physical hardware (HW).** The physical watch (plus any other real BLE hardware to hand) against the intended host, named in the report before testing. Includes the ultrasound collision characterisation (physical transmitters: simultaneous chirps at 0 / 200 / 500 / 1000 ms offsets × 20 trials, decode rates reported, no pass/fail gate — ultrasound carries no session data).

**The smallest practical physical test** — the minimum that validates the important BLE assumptions, and the Stage 2 hardware gate:
1. Host + **one physical watch + one emulated peripheral** (a phone running the GATT emulator): two concurrent connections held for 30 minutes, ≤ 1 disconnect, automatic recovery ≤ 10 s.
2. Simultaneous commits from both endpoints inside a 2-second window × 10 rounds: both recorded exactly once, prompt-exact attribution, duplicates recorded = 0.
3. Kill the watch's BLE mid-round: its commit arrives after reconnection via the outbox; the emulated endpoint is unaffected throughout.
4. Every recorded `RATE` receipted; both outboxes empty at the end.

Passing this test validates: the adapter holds multiple connections, the host routes per connection, the §1 retry/dedup/receipt machinery works over real BLE, and disconnection recovery is real. It does **not** validate five physical watches; that claim waits for five physical watches, whenever they exist, and the pilot (Stage 4) is designed to not need it.

**Dependencies:** watch v2 build (encodings, outbox + `RCV`, session-mode suppression) and defect fixes **B4 and B2** — attribution tests are meaningless while a watch can speak under a default identity, and draft corruption would contaminate commit data. Host: multi-device BLE (per-device connection map replacing the single `ble` record) plus the §1 harness. Addendum §9 Phases 0–1 bench items run as preliminaries inside Layers 1–2.

### Stage 3 — Watch defects B1–B5

Proceed with all five (GibberWear queue item 6 carries the per-defect analysis and acceptance criteria), **reprioritised 2026-11-29: B4 (identity integrity) and B2 (draft protection) first** — both are also Stage 2 prerequisites (above). Then B1 (simplex render), B5 (local widget-switching), B3 (duplicate chirps). These are watch-code fixes kept separate from protocol work: none of them changes a message format, and none waits on the v2 build except where the same code paths are already open.

### Stage 4 — First complete Indaba session (phone-first pilot)

Only after the Stage 2 hardware gate passes. The pilot is designed around the hardware that actually exists: **several phone participants, one physical watch if available, a moderator on the host interface.** The phone is a first-class participant surface, not a fallback (see `indaba-phone-participant-surface-2026-11-29.md` for the investigation and proposed flows).

- **Scene Setter** authors one session definition (moderator guide + machine-readable plan from the same source, per the architecture).
- **Host session runner** executes it: roster and session provisioning (fresh session keys per §1.3 of the implementation plan), prompt delivery and the §1 ledger, response collection. The runner addresses surfaces uniformly — a prompt is a prompt; the surface (watch or phone) is a delivery detail.
- **Phone participants** join by the ruled QR path, receive prompts carrying the same `<PID>` identity, rate through the phone surface (question, pole descriptions, staged ratings, review before commit), and see delivery confirmation when the host records their rating — the same receipt semantics as `RCV`, surfaced in the UI. Unconfirmed phone commits are retained and retried under the same contract as the watch outbox.
- **The watch**, where present, participates as the compact surface on identical terms: same prompts, same attribution, same records.
- **Participant-accessible records** from day one: view own record, export, delete (implementation plan §1.3).
- **Scope discipline:** a small number of topics (two or three); two passes per topic — advocacy, then receptivity — each measured independently **per pole**. Receptivity is never collapsed into a topic-wide openness figure, in the pilot or later.
- **Success = integrity, not outcome:** the loop completes end-to-end; every rating is prompt-exact; every unanswered is honestly labelled; every participant can see exactly what was recorded about them.

### Stage 5 — Adaptive intelligence: LATER

Unchanged from the architecture: moderator-private suggestions over snapshots, only after session data collection and record integrity are proven in Stage 4 pilots. No Stage 5 work is scheduled, designed further, or allowed to block Stages 2–4.

---

## 3. Status: implemented / specified / untested

| | |
|---|---|
| **Implemented today** | Watch v1 protocol end-to-end (provisioning, PROG handling, widgets, draft + wrist-roll, gestures, BLE GATT server, GGWave engine). Host Scene Sentinel v1: CFG/CHK/HEAT sending, gesture/metric receiving, exactly one BLE connection. The B4 defect's precondition (default `adam` key) is implemented behaviour — and is precisely what Stage 3 removes. |
| **Specified, not implemented** | Everything v2: prompt ids, session ids, sequence numbers, CFG extension + version negotiation, RCV (both forms), the watch outbox, session-mode chirp suppression. Multi-device BLE host. PROG sender and RATE receiver. The delivery ledger. Participant records. The session runner. The phone participant surface (investigated in `indaba-phone-participant-surface-2026-11-29.md`; flows proposed, UI not prescribed). Spec v1.3 is the normative text for the protocol items. |
| **Untested** | Concurrent-link ceiling and stability of the intended host adapter. `getDevices()` re-grant behaviour. Parser tolerance of appended fields (v1 parsers meeting v2 forms) beyond the negotiation design. GGWave decode behaviour in real rooms. Chirp durations per payload. Everything about multiple physical watches at once (Stage 2's layered strategy exists precisely because this is untested and five physical watches are unavailable). |

## 4. Dependencies, in order

1. V2 watch build (Jason's Chromebook) + B4/B2 fixes — gate Stage 2's hardware layer data integrity. (Simulation Layer 0 needs neither and can start against the host harness alone.)
2. Multi-device BLE host + §1 harness — gates Stage 2 Layers 0–1.
3. One physical watch + one emulated peripheral available — gates the Stage 2 hardware test (the smallest practical physical test).
4. Stage 2 hardware gate passed — gates Stage 4.
5. Phone participant surface + session backend channel — gates Stage 4's participant side; the runner can be built against a hand-authored plan first if Scene Setter output lags.
6. Stage 4 pilot integrity — gates any Stage 5 consideration.
