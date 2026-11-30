# Indaba Implementation Plan — Reconciliations and Build Sequence

Date: 2026-11-29. Follows the unified architecture (`indaba-unified-session-architecture-2026-11-29.md`) and the room-scale addendum (`indaba-addendum-room-scale-2026-11-29.md`), and records the reconciliation rulings of 2026-11-29. GibberLink references are to Specification v1.2, byte-identical in Sexcapades-Web and GibberWear.

**Sequencing superseded 2026-11-29 (later)** by `indaba-engineering-plan-2026-11-29.md`, which reorganises the build into five stages aimed at a five-person pilot (contract → five-watch proof → defects → first session → adaptive later) and states the PROG/RATE/RCV lifecycle contract normatively. The §1 reconciliations below stand; the P0–P5 sequence in §2 is replaced.

**Status note (2026-11-29, later):** a companion design, `indaba-ble-message-model-2026-11-29.md`, separates the logical message model from its transport encodings. **ADOPTED 2026-11-29 (Jason, all three rulings)** and written into GibberLink Specification v1.3 (§2.0 logical model + per-transport encodings, both repos). It resolves §1.2's CFG-flag micro-decision (the CFG extension carries the session flag and session id), extends P2 with envelope fields (prompt id, sequence numbers, version negotiation), and changes P4's attribution from ledger inference to prompt-id verification. The rulings in §1 stand.

Governing constraints, unchanged: the room-scale test plan (addendum §9) is the acceptance gate; no capacity is claimed from theoretical Web Bluetooth support — only measured results on the intended host hardware count. The division of responsibilities stands: Scene Setter defines the session, the host orchestrates it, GibberWear is a generic participant terminal, GibberLink is a transport vocabulary, the adaptive layer advises the moderator privately. No session choreography or business logic migrates into GibberLink or GibberWear.

---

## 1. Reconciliations

### 1.1 RCV: specified, not implemented

The addendum (§4.4–4.5) described the RATE receipt as a proposal awaiting a ruling. That language is now historical. **Ruled and adopted 2026-11-29:** `RCV:<UID>:<TIMESTAMP_MS>` is specified in GibberLink v1.2 §2A.4, in both repositories (verified byte-identical). The addendum carries a status banner recording this.

Specified vs implemented, stated plainly:

| Piece | Specified | Implemented |
|---|---|---|
| `RCV` message format and semantics | Yes — GibberLink v1.2 §2A.4 | No |
| Watch outbox (retain unconfirmed commits) | Yes — §2A.4 | No |
| Watch re-send on reconnect / delay | Yes — §2A.4 | No |
| Host RATE receiver | Implied by §2A.2 | No — no host code parses `RATE:` |
| Host dedup by (UID, topic, timestamp) | Yes — §2A.4 | No |
| Host sends `RCV` after recording | Yes — §2A.4 | No |

A wrist-roll commit is not considered safely delivered until the host has recorded it and returned `RCV`. Until the P2 work below lands, every commit is in the pre-receipt state: delivered at most once, unconfirmed, and silently lost if BLE is down at the wrist-roll (addendum §3).

### 1.2 BLE-down behaviour in Indaba sessions: outbox hold, never acoustic

**Ruled 2026-11-29:** in an Indaba session, if BLE is unavailable when a participant commits, the watch retains the full committed rating in its outbox and waits for BLE to return. The compact rating is **not** broadcast over ultrasound. Indaba rating values are never exposed acoustically — this is a session-mode rule, and it supersedes the addendum §7 mechanism 1 (BLE-connected gate) *for sessions*.

Outside sessions (Scene Sentinel scene use), behaviour is unchanged: dual transport, compact chirp as the acoustic fallback, gestures and metrics dual-transport as today.

Consequences the build must honour:

- A session participant whose BLE drops mid-session accumulates outbox entries; on reconnect the outbox drains oldest-first and `RCV`s clear it.
- At snapshot time, a step whose rating sits in a watch outbox is *unanswered — pending delivery*, not a value and not a declination. If the outbox drains later, the rating lands under the prompt ledger's late rule (plan P4) with its flag visible.
- If a session ends with an outbox non-empty, the entries persist on the watch (same store as the profile key) and drain at the next BLE connection to the host; the participant's record can be amended by the moderator when they arrive, flagged late.

One micro-decision remains: how the watch knows it is in a session. Recommendation: an optional trailing field on `CFG` set at session provisioning (session flag), ignored by pre-session firmware. Whether the current CFG parser tolerates an extra field is a Phase 0 bench check (addendum §9). The spec gains the field only on Jason's ruling; the rule above does not wait for the mechanism to be chosen, but the build does.

### 1.3 Session identity and participant records

Session-scoped ephemeral keys and participant-accessible records (addendum §8) are compatible only if the identity mapping is defined so a session key cannot harden into persistent identity. Definitions:

- **Profile key** — the participant's long-term provisioned key (e.g. their own GibberWear key). Their property, persistent by their choice.
- **Session key** — an ephemeral key issued by the host for one session and provisioned by `CFG` re-keying (which the watch already supports). All session traffic and the session record use the session key. A fresh session key is issued for every session; keys are never reused across sessions.
- **Identity mapping** — a host-side, session-local table: session key → the display name the participant chose for the session. A profile key appears in the mapping **only if the participant opts to link it**. The mapping is part of the session's data, held by the host for the session's lifetime and the record-retention the participant agrees to; it is never written into any profile, never sent to the adaptive layer, and never exported except as below.
- **Records** — the participant session record (addendum §8) is keyed by (session id, session key). Snapshots and the adaptive layer see session keys only.
- **Access** — a participant may view their own record on the host during and after the session, identified by their session key and seat, in the room. No participant can view another's record.
- **Export** — a participant may export their own record (readable text + the machine-readable profile-shaped form). The export carries the session key, not the profile key, unless the participant opted to link and asks for the linked form. Exports are per-session files; the record system does not index exports or records by profile key.
- **Deletion** — a participant may have their record deleted at any time. The host deletes the record and its mapping row and confirms the deletion. Aggregates already computed retain anonymised counts only, never the deleted values.
- **Watch residue** — at session end the host re-provisions each watch back to the participant's own profile key (or clears provisioning), so a session key does not linger on the device as its identity.

### 1.4 Acoustic-only participants in Indaba: signals tier, not rating tier

**Ruled 2026-11-29 (Jason's inclination, adopted):** full rating participation in an Indaba session requires BLE. Ultrasound is retained for low-sensitivity signals. Two tiers, never silently combined:

- **Tier A (BLE-connected)** — full participant: provisioned with a session key, receives addressed prompts, commits full ratings, covered by outbox/`RCV`/ledger.
- **Tier B (acoustic-only)** — present in the room: receives broadcast pulses (`CHK:ALL`), may send gestures (TAP/DBL/HLD) and metric chirps. These are journaled as room signals labelled Tier B. A Tier B participant cannot submit ratings. A compact `R:` chirp heard during a session is written to the host's transport debug log only — it is never entered into a participant record, a snapshot, or an aggregate.

If acoustic rating participation is ever proposed in the future, its data must be stored and displayed as its own labelled class (nibble-quantised precision, unconfirmed delivery) and never merged with Tier A ratings. It is not part of this plan.

---

## 2. Implementation sequence

Priority order as directed. Each phase names its home repository and its acceptance check. Watch code is built and installed from Jason's Chromebook (no Android SDK on the planning lane); host code is Sexcapades-Web.

### P0 — Watch defects B1–B5 (GibberWear)

The five defects from the reconciliation, directions accepted, carried by GibberWear queue item 6 with per-defect acceptance criteria in the architecture document (§9):

- **B1** simplex render formula (drop the +100 shift for W3; (100,0,0) renders at the vertex; RATE bytes unchanged).
- **B2** HEAT park-and-apply (addendum §10 state transitions and five acceptance tests).
- **B3** one gesture = one chirp (remove the pre-baked WAV path; ChirpPlayer retired).
- **B4** no default identity (default key → empty; wrist-roll RATE requires a provisioned key; unprovisioned indicator). Note: a session-provisioned watch (P5) is provisioned, so session flow is unaffected.
- **B5** remove or debug-gate local widget switching (hub swipe cycle, centre double-tap layout toggle); placeholder-topic guard preserved.

Acceptance: each defect's stated criteria, verified on a real watch before P2 builds on the same code paths.

### P1 — Multi-device BLE host (Sexcapades-Web)

`app/js/scene-sentinel/02-watch-link.js`: the single `ble` record becomes a per-device map keyed by device/profile key — per-device GATT handles, connection state, reconnect backoff, and notification routing. Chooser grants accumulate: each watch is granted and connected individually; `getDevices()` re-granting of previously granted watches is investigated as part of this phase (it decides whether a returning room needs N chooser gestures at setup — [UNTESTED] until tried on the host hardware).

No capacity figure is asserted for this phase. Its output is an architecture that *can* hold N connections, plus the Phase 1–2 measurements of how many the intended host adapter actually holds.

### P2 — RATE reliability: outbox, RCV, retry, dedup (GibberWear + Sexcapades-Web)

Implements GibberLink v1.2 §2A.4:

- **Watch:** persisted FIFO outbox (~8 entries) in the wrist-roll send path; entry = the full RATE line as sent. Re-send on BLE reconnect and after ~10 s unconfirmed. Incoming `RCV:<key>:<ts>` clears the matching entry. Session-mode suppression of the compact chirp per §1.2 (mechanism per the CFG-flag micro-decision).
- **Host:** `RATE:` parser in the watch-link; recording into the participant record store (P4/P5); dedup on (key, topic, watch timestamp) — first arrival recorded, repeats silently discarded; `RCV` written back over BLE after recording.

Acceptance: Phase 0/1 bench behaviour — commits made with BLE deliberately dropped mid-round all arrive exactly once after reconnect; duplicates recorded = 0.

### P3 — Host PROG sender and session loop (Sexcapades-Web)

The missing half of the room: `PROG:` construction and sending (per-watch over BLE, ATT-confirmed writes), a minimal session runner that walks a session plan's steps, opens and resolves prompts, and feeds received RATEs to the ledger (P4). First version runs a hand-authored plan; Scene Setter's dual output (moderator guide + machine-readable plan from one session definition) is the architecture roadmap's Stage C and plugs into this runner when it lands.

### P4 — Prompt ledger and quarantine (Sexcapades-Web)

The attribution design of addendum §5, as accepted: at most one outstanding prompt per (watch, topic); a prompt resolves on RATE arrival, timeout (*unanswered*), or moderator skip; late arrivals before any newer prompt for that (watch, topic) are attributed to the timed-out prompt's flank and flagged *late*; arrivals that are genuinely ambiguous go to a moderator-visible quarantine bucket with both candidate flanks and the watch timestamp — never silently attributed. Silence is recorded as *unanswered*, never as a value. Participant records (§1.3) are the store the ledger writes; snapshots are views over them.

### P5 — Session identity and records (Sexcapades-Web + GibberWear provisioning flow)

Session key issuance at provisioning (fresh `CFG` re-key per session), the session-local mapping table, participant record view/export/delete on the host, session-end re-provisioning (§1.3 watch residue). The key issuance lands early enough to serve P3/P4 test sessions; the record surfaces complete with P4.

### Sequencing

P0 first (data integrity before everything). P1 before any multi-watch claim. P2 with P1 (the outbox is meaningless against a one-watch host in a room context, and the host receiver is P2's other half). P3–P4 together form the first runnable session. P5's issuance early, its surfaces with P4. **The five-watch bench (test Phase 2) is attempted only after P4, and ten/twenty (Phases 3–4) only after the five-watch gate passes.**

---

## 3. Acceptance gate

The room-scale test plan (addendum §9) stands as the acceptance gate, unamended:

- **Phase 0** bench (1 watch): chirp durations, BLE latency, 100-commit RATE capture, decode rates at distance — plus the CFG extra-field tolerance check (§1.2).
- **Phase 1** collision characterisation (2–3 watches): acoustic simultaneity documented, BLE expected ~100%.
- **Phase 2** five-watch rehearsal: RATE capture ≥ 98% after outbox retries; **misattributions = 0**; quarantine ≤ 2% of commits; prompt delivery ≥ 99% ATT-confirmed; every unanswered correctly labelled. This is the gate for everything beyond five.
- **Phases 3–4** (ten, then twenty watches) proceed only on Phase 2 success, on the intended host hardware, in a real room.

Standing failure conditions (any phase): a single silent misattribution; RATE loss > 2% after retries at the phase's count; acoustic prompt loss > 5% in any flow depending on acoustic prompting; sustained adapter drops above the Phase 3 bound. Any of these returns the design to the strategy before more building.

Capacity language rule: documents and reports state measured results with their hardware and conditions ("five watches, this host, this room"), never theoretical adapter or Web Bluetooth limits.

---

## 4. Boundaries

- **GibberLink** gains nothing in this plan except, if ruled, the CFG session flag (§1.2). `RCV` is already specified. No choreography, no session semantics in the vocabulary.
- **GibberWear** gains delivery mechanics only: the outbox, `RCV` handling, session-mode chirp suppression, and the B1–B5 fixes. It learns nothing about indabas, topics' meanings, or other participants.
- **The host (Sexcapades-Web)** owns roster, provisioning, session lifecycle, timing, prompt delivery and ledger, records, snapshots — all session logic lives here.
- **Scene Setter** authors the session definition (guide + plan); **the adaptive layer** reads snapshots and advises the moderator privately; **the Scribe** remains a separate post-session capability. The human moderator retains judgment and control throughout.
