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

### Stage 2 — Five-watch proof of concept (the gate)

**Purpose:** prove the communication contract on the intended host hardware with five simultaneous watches — before any session runner exists. Prompts are driven by a test harness, not Scene Setter; business logic is explicitly out of scope.

**Entry conditions (dependencies):**
- Five physical GibberWear watches with the v2 watch build installed (builds from Jason's Chromebook). *Open dependency: the physical watch count — the recorded tester pool is small; five working watches must be confirmed before this stage can be scheduled.*
- The intended host hardware and browser, named in the test report before testing starts. Results do not transfer across hardware.
- Watch build includes: v2 encodings, outbox + `RCV`, session-mode chirp suppression — and defect fixes **B4 and B2** (Stage 3), because attribution tests are meaningless while a watch can impersonate a default identity, and draft-corruption would contaminate commit data. B4/B2 are therefore pulled forward as PoC prerequisites.
- Host build includes: multi-device BLE (per-device connection map replacing the single `ble` record), a minimal prompt/commit harness implementing §1 (issue `PROG`, record `RATE`, dedup, return `RCV`, ledger states), no session runner.

**Tests and acceptance criteria** (all measured on the named host hardware; the addendum §9 Phases 0–1 bench items run first as preliminaries):
- **Soak:** 5 watches connected simultaneously for 60 minutes. ≤ 1 disconnect per watch; every disconnect recovers automatically within 10 s.
- **Prompt delivery:** 100 prompts, mixed individually-addressed and group. ≥ 99% confirmed delivered (ATT confirmation plus the prompted widget observed on the watch).
- **Simultaneous commits:** 10 rounds × 5 watches, all wrist-rolls inside a 2-second window. 100% of commits recorded exactly once within 30 s of the round; **misattributions = 0** (every rating's `<PID>` matches its issued prompt); duplicates recorded = 0.
- **Fault injection:** one watch's BLE killed mid-round — its commit arrives after reconnection, flagged correctly, outbox empty afterwards. One watch taken out of range for 5 minutes mid-test — returns, drains, zero loss.
- **Receipts:** every recorded `RATE` was receipted; at test end, every watch's outbox is empty.
- **Ultrasound, separately:** collision characterisation only (simultaneous chirps at 0 / 200 / 500 / 1000 ms offsets × 20 trials; decode rates reported). No pass/fail gate — ultrasound carries no session data, and this test exists to keep that decision evidence-based.
- **Reporting rule:** results are reported as measured, with hardware named. Five-watch success licenses a five-person pilot (Stage 4) and nothing more; it is never extrapolated into ten- or twenty-watch capacity, which would need its own test at that scale.

### Stage 3 — Watch defects B1–B5

Proceed with all five (GibberWear queue item 6 carries the per-defect analysis and acceptance criteria), **reprioritised 2026-11-29: B4 (identity integrity) and B2 (draft protection) first** — both are also Stage 2 prerequisites (above). Then B1 (simplex render), B5 (local widget-switching), B3 (duplicate chirps). These are watch-code fixes kept separate from protocol work: none of them changes a message format, and none waits on the v2 build except where the same code paths are already open.

### Stage 4 — First complete Indaba session

Only after the Stage 2 gate passes. The minimal complete loop:

- **Scene Setter** authors one session definition (moderator guide + machine-readable plan from the same source, per the architecture).
- **Host session runner** executes it: roster and session provisioning (fresh session keys per §1.3 of the implementation plan), prompt delivery and the §1 ledger, response collection.
- **Watches** (and/or phone participants, per the phones-as-view direction) receive prompts and commit.
- **Attribution** is by prompt id end-to-end; snapshots are views over participant records.
- **Participant-accessible records** from day one of the pilot: view own record, export, delete (implementation plan §1.3).
- **Scope discipline:** one topic; two passes — advocacy, then receptivity — each measured independently **per pole**. Receptivity is never collapsed into a topic-wide openness figure, in the pilot or later.
- **Pilot form:** five people, the Stage 2 hardware set, a moderator running the guide. Success = the loop completes with record integrity intact (every rating prompt-exact, every unanswered honestly labelled), not any conversational outcome.

### Stage 5 — Adaptive intelligence: LATER

Unchanged from the architecture: moderator-private suggestions over snapshots, only after session data collection and record integrity are proven in Stage 4 pilots. No Stage 5 work is scheduled, designed further, or allowed to block Stages 2–4.

---

## 3. Status: implemented / specified / untested

| | |
|---|---|
| **Implemented today** | Watch v1 protocol end-to-end (provisioning, PROG handling, widgets, draft + wrist-roll, gestures, BLE GATT server, GGWave engine). Host Scene Sentinel v1: CFG/CHK/HEAT sending, gesture/metric receiving, exactly one BLE connection. The B4 defect's precondition (default `adam` key) is implemented behaviour — and is precisely what Stage 3 removes. |
| **Specified, not implemented** | Everything v2: prompt ids, session ids, sequence numbers, CFG extension + version negotiation, RCV (both forms), the watch outbox, session-mode chirp suppression. Multi-device BLE host. PROG sender and RATE receiver. The delivery ledger. Participant records. The session runner. Spec v1.3 is the normative text for the protocol items. |
| **Untested** | Concurrent-link ceiling and stability of the intended host adapter. `getDevices()` re-grant behaviour. Parser tolerance of appended fields (v1 parsers meeting v2 forms) beyond the negotiation design. GGWave decode behaviour in real rooms. Chirp durations per payload. Everything about five watches at once. |

## 4. Dependencies, in order

1. Five physical watches confirmed + v2 watch build (Jason's Chromebook) — gates Stage 2 scheduling.
2. B4 + B2 fixes — gate Stage 2 data integrity.
3. Multi-device BLE host + §1 harness — gates Stage 2 execution.
4. Stage 2 gate passed — gates Stage 4.
5. Scene Setter dual output (guide + plan) — gates Stage 4's definition side; the runner can be built against a hand-authored plan first if Setter output lags.
6. Stage 4 pilot integrity — gates any Stage 5 consideration.
