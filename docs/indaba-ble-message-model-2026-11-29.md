# Indaba Design — Logical Message Model and Transport Encodings (BLE-Rich / Acoustic-Compact)

Date: 2026-11-29. **Status: ADOPTED 2026-11-29 (Jason: all three rulings in §8 — adopt the split and richer BLE, adopt the CFG/ACK negotiation, restructure the specification).** The GibberLink specification is now v1.3, restructured per §7 in both repositories. This document remains the design rationale; the specification is the normative text. Adopted ≠ implemented: no watch or host code speaks the v2 encodings yet.

Clarification recorded (Jason, 2026-11-29): "keep GibberLink small" was always about the **ultrasound transport's** bandwidth and payload limits. It is not a general constraint on the BLE protocol. BLE is now the primary transport for participant-specific communication (spec v1.2) and should be used as such: reliable attribution, delivery guarantees, and extensibility are not to be sacrificed to preserve acoustic compactness on a channel that does not need it.

---

## 1. Two layers: logical model, transport encodings

From here on, the protocol is described in two layers:

- **The logical message model** — the messages that exist, their direction, and their fields, defined once, independent of transport. This is the protocol's semantics.
- **Transport encodings** — how a logical message is written on a given channel. BLE carries the **full** encoding: every field, explicitly structured. Ultrasound carries a **compact subset**: only the messages and fields that fit its bandwidth, in the existing terse forms.

Rules:

- **BLE is the authoritative channel.** Where a value could arrive by both transports, the BLE full form is the record; the acoustic form is its shadow (dedup §4).
- **Interoperability where useful, not uniformity.** A logical message exists in an acoustic encoding only if §4 lists it. Absence from the acoustic subset is a design fact, not a gap.
- **The acoustic subset does not shape the BLE format.** Fields the room needs (prompt identity, session identity, sequencing) are added to BLE freely; the acoustic encoding simply omits them.

## 2. The logical message model

| Message | Direction | Logical fields |
|---|---|---|
| Provision (CFG) | host → watch | key, timer, display name, **session id**, **session flag**, **protocol version** |
| Provisioning ACK | watch → host | key, **protocol version** |
| Prompt (PROG) | host → watch | target key, topic, widget, timeout, **prompt id**, **flank**, **session id** |
| Rating commit (RATE) | watch → host | key, topic, per-pole values, watch timestamp, **prompt id**, **session id**, **sequence no.** |
| Rating receipt (RCV) | host → watch | key, **prompt id + sequence no.** (session form) / watch timestamp (legacy form) |
| Check-in (CHK) | host → watch | target key or ALL, pulse kind |
| Heat sync (HEAT) | host → watch | key, value, **session id** (in session) |
| Low power (LPM) | host → watch | target, on/off |
| Gestures (TAP/DBL/HLD) | watch → host | key, gesture, **session id + sequence no.** (BLE, in session) |
| Metrics (E/H/N) | watch → host | key, metric, value, **session id + sequence no.** (BLE, in session) |

Bold fields are new in this design. Everything else exists today.

## 3. BLE encoding (proposed, "v2")

The BLE encoding stays in the family's idiom — ASCII, colon-delimited, one message per write/notification — with fields appended positionally. It is negotiated, not assumed (§3.3).

### 3.1 Envelope fields

- **Session ID (SID)** — a short host-issued identifier for one session (e.g. 6 ASCII characters). Bound to the watch at provisioning (in CFG), echoed by session messages thereafter. It keys records natively (implementation plan §1.3: records are keyed by (session id, session key)) and keeps one session's traffic unambiguous even if a key is ever reused.
- **Sequence number (SEQ)** — a per-watch, per-session monotonic counter on every watch → host BLE message. It gives the host three things timestamps cannot: exact dedup identity, gap detection (a missing SEQ means a message is in flight or in the outbox), and ordering within the device. Response identity becomes **(SID, key, SEQ)**; the v1.2 identity (key, topic, timestamp) remains the legacy fallback.
- **Prompt ID (PID)** — §5.
- **Flank** — `ADV` / `REC` on PROG. The watch needs this in its own right: the receptivity pass must present a different prompt ("how open are you to each pole") on a small screen with no other context. Attribution alone would not justify the field; presentation does.

### 3.2 Message forms (BLE, v2)

```text
CFG:<KEY>:<TIMER_SEC>:<DISPLAY_NAME>:<SID>:<FLAGS>:<V>     FLAGS: S = session mode
ACK:<KEY>:CFG:<V>
PROG:<KEY>:<TOPIC_ID>:<WIDGET>:<TIMEOUT_SEC>:<PID>:<FLANK>:<SID>
RATE:<UID>:<TOPIC_ID>:<VALUES>:<TIMESTAMP_MS>:<PID>:<SID>:<SEQ>
RCV:<KEY>:<PID>:<SEQ>                                       (session form)
RCV:<KEY>:<TIMESTAMP_MS>                                    (legacy/scene form, as v1.2 §2A.4)
HEAT:<KEY>:<VALUE>:<SID>                                    (in session)
```

Broadcasts (`CHK:ALL`, room pulses) carry no SID: they are room signals, not session data. Addressed host → watch messages in a session carry SID; a watch ignores a session message whose SID is not its provisioned session.

The CFG extension also resolves the implementation plan's open micro-decision: **the FLAGS `S` field is how a watch knows it is in a session** (outbox-hold, no acoustic rating emission — plan §1.2), and the SID field binds it to that session at the same moment.

The watch stores PID + flank + SID **with the draft**. A draft is then the answer to one exact prompt, not to "the last topic shown" — which also hardens the B5 placeholder-topic guard.

### 3.3 Versioning and legacy degradation

- Version is negotiated at provisioning: CFG carries the host's protocol version; the ACK echoes the watch's. The host speaks v2 to a watch only if the watch declared it.
- Whether the current parsers tolerate appended fields is a Phase 0 bench check (test plan). If a legacy (v1) watch is provisioned into a v2 session, the host sends it v1 PROG forms; its RATEs arrive without PID and are attributed by the ledger's inference (§5.3), labelled **legacy-attributed** in the record. Nothing is silently upgraded or downgraded.

## 4. Acoustic subset (unchanged in kind)

The ultrasound encoding keeps today's compact forms and carries only:

- `CHK` pulses (broadcast and targeted), gestures TAP/DBL/HLD, metric chirps — low-sensitivity room signals.
- `CFG` + `ACK:CFG` — the provisioning fallback for hosts with no Web Bluetooth (the iOS case).
- `LPM` — broadcast power management.
- The compact rating `R:<KEY>:<HASH4>:<HEX>` — **scene use only**; suppressed in session mode (plan §1.2). It carries no PID, SID, or SEQ: it cannot, and it does not need to, because it is not a session message.

Full RATE, PROG-for-rating, RCV, and HEAT-in-session have **no acoustic encoding**. If the same commit somehow arrives in both forms (dual-transport legacy paths), the host records the BLE form and dedups the compact shadow against it by (key, topic, watch timestamp).

## 5. Flank attribution, revised: explicit prompt identity

### 5.1 The mechanism

The host assigns every PROG a **prompt ID**, unique within its session (a short counter or token; SID + PID is globally unique). The watch returns the PID with its committed RATE. The host looks the PID up in the ledger and knows — exactly, not by inference — the prompt's session, step, topic, and flank.

### 5.2 What the ledger still does

The prompt ledger (addendum §5) is retained in full as the **state manager**: outstanding prompts, timeouts, late responses, unanswered states, per-(watch, topic) serialisation. What changes is its job in attribution: it no longer *infers* the flank from timing. It *verifies* the PID against the prompt's recorded state.

The late case that motivated the ledger design dissolves: a RATE arriving after its prompt timed out, even after the session advanced, names its prompt. It is attributed to that prompt's flank and flagged **late** — knowledge, not a guess. A newer outstanding prompt for the same (watch, topic) creates no ambiguity, because the RATE does not claim the newer prompt; it claims its own.

### 5.3 What quarantine becomes

Quarantine shrinks to genuine anomalies:

- A RATE whose PID the host never issued, or whose SID is not the current session — cross-session contamination or version skew. Moderator-visible, never recorded as a rating.
- PID-less RATEs from legacy v1 watches (§3.3) — attributed by ledger inference as in the addendum design, labelled legacy-attributed, and quarantined when the inference is ambiguous (the addendum's original rule, now scoped to the legacy tier only).

For the BLE v2 tier, silent misattribution is not merely unlikely; there is no mechanism left by which it could occur. The test plan's stop-line (misattributions = 0) remains, now as a check on implementation rather than on design.

### 5.4 Relation to the session-mode and tier rulings

Nothing in §§1.2–1.4 of the implementation plan changes. Tier B (acoustic-only) participants still cannot submit ratings — the acoustic subset has no session RATE to submit with. Tier A attribution is now exact rather than ledger-inferred, which strengthens the plan's "never silently combine unlike data" rule: Tier A records carry prompt-exact provenance.

## 6. Field evaluations, summarised

| Candidate field | Verdict | Reason |
|---|---|---|
| Prompt ID on PROG/RATE | **Adopt** | Eliminates flank ambiguity at the root; watch draft binds to an exact prompt |
| Flank on PROG | **Adopt** | The watch must present advocacy vs receptivity passes differently; attribution is a bonus |
| Session ID (CFG-bound, echoed) | **Adopt** | Native record keying; cross-session hygiene; enables the session flag |
| Sequence numbers (watch → host BLE) | **Adopt** | Exact dedup identity, gap detection, ordering; timestamps alone do none of these reliably |
| Protocol version | **Adopt, negotiated** | Carried in CFG/ACK handshake, not in every message; contains the v1/v2 skew |
| RCV echo: PID + SEQ | **Adopt (session form)** | Precise outbox matching; timestamp-echo form retained for legacy/scene |
| Richer structuring (JSON etc.) on BLE | **Not now** | Colon-delimited positional fields already carry everything above within the family's parser idiom; revisit only if a field type appears that the idiom cannot express |

## 7. What adoption would change

- **GibberLink specification → v1.3**, restructured: §2 becomes the logical message model, with per-transport encoding subsections (BLE full / acoustic subset). The v1.2 §2A.4 RCV text gains the session form. Both copies, same pass, as always.
- **Addendum §5** — attribution design superseded in its central mechanism by §5 above (ledger retained as state manager); a status note records this, as with RCV.
- **Implementation plan** — P2 gains the envelope fields (CFG extension, SEQ, RCV session form); P4's ledger becomes verify-and-manage rather than infer; the CFG-flag micro-decision is resolved by the CFG extension in §3.2.
- **GibberWear queue item 11** — gains the envelope work alongside the outbox.

## 8. Rulings requested

1. Adopt the two-layer model and the BLE v2 encodings (§3.2) as the design the build follows?
2. Adopt the CFG extension (SID + FLAGS + V) and ACK version echo as the version/session negotiation?
3. On adoption, restructure the specification to v1.3 as in §7?
