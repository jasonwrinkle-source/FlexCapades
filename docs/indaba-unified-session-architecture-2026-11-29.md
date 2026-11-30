# The Live Indaba: Unified Session Architecture

**GibberWear · GibberLink · Sexcapades-Web host · Scene Setter · Adaptive Intelligence**

Date: 2026-11-29. Status: architectural assessment and recommended direction. No implementation is begun by this document. Every statement about current behaviour was verified against source on 2026-11-29 (GibberWear `app/src/main`, Sexcapades-Web `app/js`); where a claim rests on a specification rather than code, it is labelled as such.

---

## 1. Executive summary and recommended architecture

The live Indaba does not need a new protocol, a new wearable app, or a session-orchestration layer inside GibberLink. Almost everything it needs already exists somewhere in the two codebases; what is missing is concentrated in one place — **the host** — and in a handful of watch-side defects that are all fixable without touching the GibberLink wire format.

The recommended architecture, in one paragraph: **Scene Setter** authors a session once and emits two artefacts from the same definition — a human-readable moderator guide (it already produces guides today) and a machine-readable session plan (new, a JSON step list). The **host application** (Sexcapades-Web) runs the plan: it holds the session roster, the clock, and the current step; it selects the widget for each topic from the topic's shape in the skin; it prompts watches with the existing `PROG` message; it collects `RATE` responses over BLE, attributes them to the session roster, and snapshots state at each step. **GibberWear** stays a generic interaction layer: it presents the widget it is told to present, holds the participant's input in draft until a deliberate wrist-roll commit, and returns the response. **GibberLink** stays a small, dumb transport vocabulary. **Adaptive intelligence** reads the host's snapshots (never the live wire) and makes private, evidence-backed suggestions to the moderator — including, often, the suggestion to do nothing. The **Scribe** remains a post-session illustrative generator working from profiles; it does not record or summarise the live conversation. The **human moderator** decides everything that happens in the room.

```
        ┌─────────────────────── before the session ───────────────────────┐
        │  Scene Setter (Sexcapades-Web, BYOK)                             │
        │  one session definition ──► moderator guide (text, exists)       │
        │                         └──► session plan (JSON steps, NEW)      │
        └──────────────────────────────┬───────────────────────────────────┘
                                       │ plan
        ┌──────────────────────────────▼───────────────────────────────────┐
        │  HOST APPLICATION (Sexcapades-Web) — session orchestration       │
        │  roster & provisioning (CFG) · session state · clock · step      │
        │  runner · widget selection from skin shape · PROG prompts ·      │
        │  RATE collection & roster attribution · snapshots · lifecycle    │
        └───────▲──────────────────────┬───────────────────────▲───────────┘
                │ GibberLink           │ GibberLink            │ snapshots
        ┌───────┴──────────┐   ┌───────┴──────────┐   ┌────────┴────────────┐
        │  GibberWear      │   │  GibberWear      │   │  Adaptive           │
        │  (participant 1) │   │  (participant n) │   │  intelligence       │
        │  present widget  │   │  present widget  │   │  (private moderator │
        │  draft → commit  │   │  draft → commit  │   │  suggestions only)  │
        └──────────────────┘   └──────────────────┘   └─────────────────────┘
        Moderator: runs the room, advances or overrides the plan, owns
        judgment. Scribe: post-session, from profiles — not a recorder.
```

What this deliberately does **not** do:

- It does not implement the specified `CH_ADD`/`CH_ARM`/`SYNC` choreography messages. Host-level sequencing over the existing `PROG`/`CHK`/`RATE` vocabulary covers conversational pacing; nothing in an Indaba needs sub-second synchronised prompting across watches. (Section 5.)
- It does not put session logic, Indaba interpretation, or choreography into GibberWear or GibberLink. The watch cannot tell an Indaba prompt from a scene prompt, and should never be able to.
- It does not treat any unimplemented specification as a capability. Section 2 separates verified implementation, specification, and aspiration line by line.

The five previously reported defects resolve as: one rendering bug (B1, display only — the data was always right), one local state-management bug (B2, watch-only fix), one leftover from the v2 audio era (B3, delete code), one identity default that should never have shipped (B4, a one-line device change plus host roster logic that Indaba sessions need anyway), and one debug convenience misread as product behaviour (B5, remove or debug-gate). **None of the five requires a GibberLink protocol change.** Section 3 gives each in full, with severity, root cause, affected files, proposed correction, and acceptance criteria; Section 9 carries them as the active queue.

---

## 2. Verified current implementation vs specification vs aspiration

### 2.1 Transport matrix (verified from code)

GibberLink runs over two transports: GGWave ultrasound (protocol 4, 18.5–20 kHz) and a BLE GATT mirror. They are **not** symmetric — which messages use which transport matters for B2 and B4, so it is stated exactly.

Host → watch (all sent by `app/js/scene-sentinel/02-watch-link.js`, dual-transport send path):

| Message | Ultrasound | BLE | Sent by any shipping host code? |
|---|---|---|---|
| `CFG:<KEY>:<TIMER>` provisioning | ✓ | ✓ | Yes — on setup action; watch replies `ACK:<key>:CFG` |
| `HEAT:<KEY>:<VALUE>` heat-ring sync | ✓ | ✓ | Yes — ~1.5 s after a CFG ACK, when a heat value was attached |
| `CHK:<TARGET>` / `CHK:ALL` check-in pulse | ✓ | ✓ | Yes — the host holds the clock and fires pulses |
| `PROG:<TARGET>:<TOPIC>:<WIDGET>:<TIMEOUT>` | — | — | **No.** Specified and fully handled on the watch; **no host code constructs it** |
| `CH_ADD` / `CH_ARM` / `SYNC` choreography | — | — | **No.** Specified (widget spec §6.2–6.3); no branch on the watch, no sender on the host |

Watch → host (from `MainActivity.transmitTelemetry` and `sendWristRoll`):

| Message | Ultrasound | BLE | Host consumer today |
|---|---|---|---|
| `ACK:<key>:CFG` | ✓ (live-encoded) | ✓ | Yes — completes provisioning |
| `RATE:<UID>:<TOPIC>:<VALUES>:<TIMESTAMP_MS>` full line | ✗ (deliberately skipped — exceeds GGWave's byte budget) | ✓ notify | **None.** No host code parses `RATE:` |
| Compact rating `R:<UID>:<HASH4>:<HEX>` | ✓ (`MetricChirp.encodeHighDensity`) | ✗ | **None** in Indaba form |
| Gestures `<KEY>:TAP` / `:DBL` / `:HLD` | ✓ (live-encoded) **plus a pre-baked WAV — see B3** | ✓ | Yes — Scene Sentinel journal (enjoyment channel) |
| Simple metric chirps (scene E/H/N values) | ✓ | — | Yes — Scene Sentinel journal |

Two consequences deserve emphasis:

1. **Ratings today are effectively BLE-only in their full form**, which answers the B2 transport question directly: the full `RATE` line never travels by ultrasound. The compact rating form does chirp, but no host currently decodes it for Indaba purposes.
2. **The Indaba receive path does not exist yet.** The watch half of live prompting (PROG handling, draft, wrist-roll commit, RATE return) is built and conforms to spec. The host half — sending PROG and consuming RATE — is the genuine gap (GibberWear queue item 2, resolved as a finding on 2026-11-29). Any roadmap that builds watch features before the host loop is lighting a lamp with no circuit.

### 2.2 Component-by-component truth table

| Capability | Watch (GibberWear) | Host (Sexcapades-Web) | Spec | Status |
|---|---|---|---|---|
| Provisioning CFG + persistence + ACK | Implemented | Implemented (Scene Sentinel) | GibberLink §2 | **Live** |
| Addressed commands (`ALL` or provisioned key; keyless ignored) | Implemented — single `isAddressed()` gate | Sends targeted and `ALL` | GibberLink v1.1, ruled 2026-11-29 | **Live** |
| PROG prompt → draft → wrist-roll commit → RATE | Implemented | **No sender; no RATE consumer** | Both specs | **Half-built (host half missing)** |
| Check-in pulses CHK | Implemented | Implemented — host holds the clock by design | GibberLink | **Live** |
| HEAT sync | Implemented (see B2) | Implemented | GibberLink | **Live, with defect B2** |
| Low-power mode LPM | Implemented verbatim | Sender exists in sentinel family | GibberLink | **Live** |
| Choreography CH_ADD/CH_ARM/SYNC | **Absent** | **Absent** | Widget spec §6.2–6.3 | **Spec only — and §5 recommends keeping it that way for v1** |
| PROG timeout dismissal | Timeout field parsed, never read | n/a | Ruled 2026-11-29: follow GibberLink (accepted/stored, not used to dismiss) | **Ruled; dismissal rule still owed if prompts gain lifetimes** |
| Two-flank ratings (advocacy + receptivity) | One flank per RATE | Profiles store both flanks per pole per topic | Data model requires both (§4) | **Design in §4; no protocol change needed** |
| Session plan (machine-readable) | n/a | **Absent** — Scene Setter emits text guides only | Aspiration (§5) | **To build** |
| Session roster attribution | n/a | Partial — sentinel journals keyed and unkeyed signals; no Indaba roster | §8 | **To build (host logic only)** |
| Adaptive intelligence over session snapshots | n/a | Absent (feasibility study, Stage 1 design exists) | Aspiration | **Later stage** |
| Abort/discard a draft (widget spec §7.5) | **Absent — no discard path exists** | n/a | Widget spec §7.5 | **Spec only; §5.4 recommends adding with the session runner** |

### 2.3 What "Muse" is, in the current code

The brief asks whether *Muse* is an existing component, a conceptual name, or something to create. Verified answer: **there is no component named Muse in either repository** — no module, service, or process. The word appears exactly once as a host name, in a watch-side comment on the HEAT handler: *"Copy the profile heat onto the heat ring. Sent by Muse as HEAT:<key>:<value>"* (`MainActivity.applySyncedHeat`). In other words, "Muse" is currently the informal name for **the host side as a whole** — the Sexcapades-Web application that provisions, prompts, and listens.

Recommendation: in this architecture, **"host application" means Sexcapades-Web** (today's Scene Sentinel surface for scenes; a new session-runner surface for Indabas, same app, same watch-link code). If the name Muse is wanted for anything, the honest candidate is the adaptive-intelligence layer — an assistant that advises the moderator — and §7 draws that boundary explicitly so the name never blurs into the deterministic host machinery, whose behaviour must stay predictable and auditable.

---

## 3. The five defects, reassessed (B1–B5)

### B1 — Simplex display geometry: a rendering bug, not a data bug

**What the participant rates.** A simplex (triad) topic in Flexcapades is a composition: three poles, one puck inside a triangle. The puck's position *is* the rating — its barycentric weights (w₀, w₁, w₂), summing to 1, say how the participant divides their position among the three poles. A second, independent scalar — **intensity** — says how strongly the composition is held.

**The web widget (Flexcapades), verified.** In `app/js/modules/06-2-map-pointer.js`, a pointer position is converted to barycentric weights (`sxPointToBarycentric`), and the stored per-pole advocacy values are `round(wᵢ × intensity)` (intensity taken from placard memory, defaulting to 70). The puck is then drawn at exactly those weights (`sxMapTriadPuckAt` in `06-1-map-widget-gesture.js`). Position and data are the same thing, in both directions: where the puck sits is what is stored; what is stored is where the puck sits. Advocacy and receptivity are two separate pucks on the same screen, one per flank.

**The watch widget, verified.** The watch's draft model is also a composition, and a correct one: `W3_SIMPLEX` pole values are 0..100 weights (`WidgetType.kt`: *"Ring and switchbox poles are bipolar (−100..+100). Simplex and radar poles are 0..100"*), kept summing to 100 as the participant edits (`normalizeSimplexAround` in `MainActivity.kt` redistributes the remainder whenever one pole moves; `scaleSimplexTo100` renormalises on display). A wrist roll transmits those weights verbatim in the RATE line. **The data is right.**

**The bug is only in the drawing.** The simplex composable in `app/src/main/java/app/gibberwear/ui/PolygonWidgets.kt` computes the puck position as:

```kotlin
val v0 = (poleValues.getOrElse(0) { 0 } + 100f).coerceIn(0f, 200f)   // ×3 poles
val w0 = v0 / (v0 + v1 + v2)                                          // barycentric weights
```

That `+100` is the bipolar shift — the correct conversion for ring/switchbox values in −100..+100, applied to simplex values that are already 0..100 weights. The rendered weight is therefore rᵢ = (vᵢ + 100) / (Σv + 300) = 0.25 + vᵢ/400 for any draft summing to 100.

**Concrete example.** A participant rates a triad topic entirely for pole A:

| | Flexcapades web | GibberWear watch |
|---|---|---|
| Participant's intent | All-in on pole A | All-in on pole A |
| Underlying values | weights (1.00, 0, 0); advocacy = weights × intensity (e.g. (70, 0, 0) at intensity 70) | draft weights (100, 0, 0) |
| Puck shown at | **Vertex A exactly** | **(0.50, 0.25, 0.25)** — halfway from vertex A toward the centre |
| Transmitted | (70, 0, 0) + intensity | `RATE:…:100,0,0:…` — the correct composition |

A mixed rating fares no better: a (60, 30, 10) composition renders at (0.40, 0.325, 0.275) — a near-centre blob barely distinguishable from no opinion. Because rᵢ is confined to [0.25, 0.50], **the puck can never leave the central triangle whose vertices are the permutations of (0.50, 0.25, 0.25) — the middle quarter of the triangle's area.** Every simplex rating on the watch *looks* moderate and hedged, whatever the participant expressed. The harm is feedback corruption: a wearer who sees a hedged puck for an unhedged rating will distrust the device, or keep adjusting against a display that never agrees with them. The transmitted values stay valid throughout — which is why this is a display defect, not a data-integrity defect.

**Is the watch's simplification itself appropriate?** Separately from the bug: yes in part, with one honest caveat. A single puck carrying a three-way composition is exactly right for a small round screen, and the watch's interaction (drag/crown to shift weight, deliberate wrist-roll to commit) is arguably cleaner than the web's. The caveat is semantic, not visual: the web separates *mix* (weights) from *strength* (intensity); the watch fixes the total at 100, so a weakly-held mix and a strongly-held mix transmit identically. Whether Indaba analysis needs simplex intensity from the watch is a genuine open decision (§11, item D-a) — but it is a data-model question, and it should not be conflated with the rendering bug, which should simply be fixed.

- **Severity / priority:** Medium. Data correct; wearer feedback wrong on every simplex rating. Fix before any live Indaba uses W3.
- **Root cause:** Bipolar value conversion reused in the one widget whose values are not bipolar. `PolygonWidgets.kt`, W3 simplex composable (~lines 36–44).
- **Proposed correction:** Compute puck weights directly from the 0..100 draft values (wᵢ = vᵢ / Σv, centre on Σv = 0). No other widget is touched; ring/switchbox rendering keeps its shift.
- **Dependencies:** None. Watch-only.
- **Acceptance criteria:** Draft (100, 0, 0) renders the puck at vertex 0; (34, 33, 33) at the centroid; (60, 30, 10) at the true barycentric point; transmitted RATE values unchanged for identical drafts (regression-checked against the pre-fix build).
- **Protocol impact:** None.

### B2 — HEAT synchronisation vs an unfinished draft: a local state bug, not a protocol or transport problem

**Transport, answered first.** HEAT is host→watch only, sent by the host over both transports (ultrasound + BLE) ~1.5 s after a CFG ACK when a heat value was attached to provisioning. On the watch, both transports feed a single message handler, so *which* transport carried a given HEAT is invisible to the handling code — and irrelevant to the defect. Ratings, for completeness, travel watch→host as the full RATE line over **BLE only** and as the compact form over ultrasound only (§2.1). Nothing about B2 is a Bluetooth synchronisation problem, and **the correction requires no GibberLink change.**

**What the code does.** `MainActivity.applySyncedHeat` (with `HEAT_POLE = 1`):

1. If the current widget does not display a heat ring (only W1x2 and W3_RINGS do), it **forces a widget switch** to W3_RINGS — keeping the topic and the draft values.
2. It moves focus to pole index 1 and **overwrites `poleValues[1]`** with the heat value.
3. It fires interaction/focus UI state and a haptic pulse.

**When it can actually bite.** HEAT normally arrives during provisioning, before any PROG prompt or draft exists — in that window the overwrite lands on an empty draft and is harmless (the value is also persisted and re-applied when a heat widget is next shown). The corruption requires a CFG→HEAT cycle *while a draft is open*: re-provisioning a watch mid-session, a second setup send, or a moderator re-sending configuration to fix a problem — precisely the moments when the room is already disrupted and the participant's unfinished rating is most worth protecting. In that case the participant loses pole 2 of their draft, loses focus, and may be looking at a different widget than the one the host prompted — with no indication anything changed.

- **Severity / priority:** Medium-high for data integrity, low frequency. Prioritise the correction ahead of live Indaba use; it is the only defect that can silently alter a participant's own input.
- **Root cause:** `applySyncedHeat` writes directly into the live draft array and UI focus instead of into the heat slot. `MainActivity.kt` (~lines 495–512).
- **Proposed correction (watch-only):** Track draft-open state (set by PROG, cleared by wrist-roll commit or draft discard). If a draft is open when HEAT arrives: persist the value (`PREF_HEAT`, already implemented) and defer display — apply it the next time a heat-displaying widget is shown with no draft open (that application path already exists, ~line 164). Do not switch the widget, move focus, or touch `poleValues` mid-draft. If no draft is open, behave exactly as today.
- **Dependencies:** None. (A draft-discard path, §5.4, makes "draft open" a cleaner state but is not required.)
- **Acceptance criteria:** Open a PROG draft, change values, then send CFG+HEAT: draft values, focused pole, and displayed widget are byte-identical before and after; the wrist roll transmits the participant's values; the synced heat appears on the next heat widget shown. With no draft open, HEAT behaviour is unchanged.
- **Protocol impact:** None.

### B3 — Duplicate gesture chirps: v2-era leftover, delete it

**Root cause.** Every outbound payload goes through `MainActivity.transmitTelemetry`, which sends on **three** paths: BLE notify; a live GGWave encoding of the payload text (skipped for RATE lines); and — when a `fallbackAudioResId` is supplied — playback of a pre-generated WAV via `ChirpPlayer`. The three gesture senders (`sendTap`, `sendDoubleTap`, `sendHold`) all supply one (`R.raw.chirp_tap` etc.). So each gesture is emitted acoustically **twice**: once as a live-encoded GibberLink chirp carrying `"<KEY>:TAP"`, and once as a baked v2-era tone. The two can overlap, garbling each other and taxing every other listener in the room.

**Expected behaviour:** one gesture → one acoustic emission (the live encoding, which is the protocol channel) + one BLE notify.

- **Severity / priority:** Low-medium. No data loss, but acoustic noise in a room whose design goal is unobtrusiveness (§8), and a real risk of decode collisions.
- **Root cause / affected files:** `MainActivity.kt` (`transmitTelemetry` ~line 378; gesture senders ~lines 626–645), `ChirpPlayer.kt`, `res/raw/chirp_*.wav` (dead once the calls go).
- **Proposed correction:** Remove the WAV playback from gesture sends (drop the `fallbackAudioResId` argument or pass null at the three call sites); retire `ChirpPlayer` and the WAV resources if nothing else references them.
- **Dependencies:** None.
- **Acceptance criteria:** One gesture produces exactly one chirp at the host microphone and exactly one journal entry; BLE notify still fires; ACK and RATE paths unchanged.
- **Protocol impact:** None — the removed emission was never protocol.

### B4 — Unprovisioned telemetry: the watch ships impersonating "adam"

**Correction to the earlier finding.** The original gap analysis described malformed empty-key telemetry (`:TAP`, `RATE::…`). Against current source that is not what happens: `MainActivity` defines `DEFAULT_PROFILE_KEY = "adam"` (line 63), loads it whenever no key has been provisioned, and transmits under it. The real defect is worse in a quieter way: **a factory-fresh, never-provisioned watch participates as "adam"** — a real sample profile's key. Two fresh watches in one room are indistinguishable; a fresh watch's gestures and ratings are attributed to a person who may not be present. There is no empty-key guard on any outbound path because, with this default, the key is never empty.

**Host side, and an existing design rule.** The host deliberately accepts unattributed signals: under Jason's backward-compatibility rule (2026-11-08, recorded in `02-watch-link.js`), unkeyed TAP/DBL/HLD, metric readings, and ACKs are processed as **broadcast — never dropped** — so un-setup watches and older builds keep working in the scene context, landing on a Broadcast card and in the journal. Any B4 fix must respect that rule rather than override it: the scene tool's tolerance is a feature there. The Indaba context needs attribution integrity *in addition*, and the place to add it is the session layer, not the wire.

**Recommendation — the smallest reliable solution, three parts, no protocol change:**

1. **Device-side prevention (the actual fix).** Change the default key from `"adam"` to empty. Gestures from an unprovisioned watch then go out unkeyed and land in the host's existing broadcast bucket — visible, unattributed, harmless, and consistent with the 2026-11-08 rule. The wrist-roll RATE path additionally requires a provisioned key: if unprovisioned, the watch shows a "NOT SET UP" state (haptic + label) instead of transmitting a rating under a borrowed identity. The watch face should carry a persistent unprovisioned indicator until CFG arrives. (Provisioning itself is unchanged: any CFG re-keys the watch, which §8 also puts to work for session-scoped identity.)
2. **Host-side validation (Indaba sessions).** A session has a roster — the keys provisioned for it. Incoming keyed telemetry from a key **not on the roster** is quarantined: logged to a "not in this session" view, never attributed to a participant, never silently dropped. Roster logic lives in the host's session layer; the scene surface keeps its current broadcast behaviour untouched.
3. **Session-level authorisation & recovery.** Provisioning becomes an explicit pre-session step (host sends CFG per participant, waits for ACK — the flow already exists). A participant whose watch is unprovisioned discovers it at setup, not mid-conversation: the host's setup screen shows which roster keys have ACKed, and the watch's unprovisioned indicator tells the wearer to raise a hand. Mid-session, a watch that loses its key falls back to broadcast gestures and cannot rate — a visible, recoverable state, re-provisioned by one CFG send.

- **Severity / priority:** Medium. Identity integrity: silent misattribution is the failure mode the whole Indaba data model depends on avoiding.
- **Root cause:** A development default (`"adam"`) left as the shipping default. `MainActivity.kt` line 63 (+ prefs load, line 156).
- **Affected files:** `MainActivity.kt` (default, RATE guard, indicator); host session layer for roster/quarantine (new code, §5 — no change to the scene surface).
- **Dependencies:** Host roster work rides with the session runner (§5); the device-side change is independent and can land first.
- **Acceptance criteria:** A factory-reset watch in a provisioned room produces only broadcast-bucket gestures and no RATE; its face shows unprovisioned state; after CFG it participates under its own key; a keyed signal from a non-roster key appears in the quarantine view and in no participant's record.
- **Protocol impact:** None.

### B5 — Swipe-to-change-widget: debug behaviour, and the host already owns widget selection

**How widget selection actually works.** The host owns it, by design, end to end: `PROG:<TARGET>:<TOPIC>:<WIDGET>:<TIMEOUT>` carries a widget code; the watch resolves it (`WidgetType.fromCode`) and calls `showWidget(widget, resetTopic = false, clearValues = true)` — the prompted widget, a fresh draft, the prompted topic. Absent a PROG, the watch boots to W3_RINGS. That is the whole production story, and it is the right one: the widget is part of the question being asked (its geometry *is* the rating's meaning), so the session layer that chose the topic must choose the widget.

**The debug paths.** Two local overrides exist in shipping code, neither gated by build type:

1. **Hub swipe** (`cycleWidgetType`, bound to swipe up/down; `WidgetGeometry.kt` even reserves the hub for it: *"Hub is reserved for swipe-to-cycle"*). It cycles through all ten widget types, carrying draft values across (clamped/rescaled) and resetting the topic to the placeholder — which is literally named `PLACEHOLDER_TOPIC = "debug-widget-cycle"` (`MainActivity.kt` line 69). A wrist roll after a swipe sends a RATE under that placeholder topic: garbage, but at least visibly garbage.
2. **Centre double-tap** (`toggleTriadLayout`, bound via `onToggleTriad`) switches between W3_RINGS and W3_SIMPLEX *keeping the topic and the draft values*. This is the dangerous one: the same three numbers are silently reinterpreted between bipolar rings (−100..+100 per pole) and a 0..100 composition — a draft's meaning transmutes with no trace in the RATE line, which carries no widget field.

**Should a participant ever change widgets independently mid-session?** No — and the reason is semantic, not paternalistic. Changing the widget mid-answer changes the question's geometry mid-answer; no downstream analysis can recover what the participant meant. The local control a participant *should* have is over their answer, not the instrument: edit the draft freely, decline to commit, discard the draft (§5.4). All three are within-widget acts.

- **Severity / priority:** Low as a defect (it is a debug convenience, not a malfunction) — but remove before live Indaba use, because path 2 can silently corrupt a rating's meaning.
- **Root cause:** Development affordances left wired in production interaction. `MainActivity.kt` (`cycleWidgetType` ~line 614, swipe bindings ~lines 244–245, `toggleTriadLayout` ~line 556), `WidgetGeometry.kt` (hub reservation).
- **Proposed correction:** Remove the swipe-cycle and triad-toggle bindings from the production interaction surface (or gate both behind a debug build flag, if they earn their keep in development). Widget changes then arrive only from the host: PROG (session) and the HEAT ring display (host-driven). Keep the placeholder-topic guard as belt-and-braces: a wrist roll with the placeholder topic should not transmit.
- **Dependencies:** None.
- **Acceptance criteria:** In a release build, no on-watch gesture changes the presented widget; a PROG for each widget code presents exactly that widget; a wrist roll always transmits under the prompted topic with the prompted widget's pole count and value range.
- **Protocol impact:** None.

---

## 4. Advocacy and receptivity: the two-flank live rating

Flexcapades stores advocacy and receptivity independently — per pole, per topic, two flanks, each with its own intensity. That distinction is the Indaba's most valuable signal (receptivity moving while advocacy holds still is close to the definition of the thing an Indaba exists to notice), so the live data model must preserve both flanks independently. The question is purely interactional: how does a watch capture two flanks without forcing two dimensions into one cramped gesture?

### 4.1 Options evaluated

**Option A — Second pass (recommended).** The host prompts the same topic twice: a normal PROG for advocacy, then — where the session plan calls for it — a second PROG for receptivity, presented by the watch in a visibly distinct mode (mode label + colour treatment: e.g. "YOUR POSITION" vs "HOW OPEN"). Each pass is its own draft and its own wrist-roll commit; a participant can commit either, both, or neither. The watch needs **no new widget** — the same geometry serves both flanks, exactly as the web uses the same triangle for both pucks, presented sequentially instead of simultaneously. Attribution of flank needs **no protocol change**: the host knows it armed a receptivity pass for that topic and participant, and attributes RATEs arriving inside that window accordingly — the same contextual attribution the host already performs when it tags journal entries with the current schedule. The honest risk is window-boundary error (a very late advocacy commit landing inside the receptivity window); it is mitigated by the watch's mode display (the participant can see which flank they are committing) and, if practice shows boundary errors, by the minimal protocol hardening noted in §11 (item D-b) — an optional flank field, added only if earned by observed failures.

**Option B — Two pucks on the watch.** Rejected for the wearable. Two simultaneous barycentric pucks on a small round display is not reliably operable with crown-and-drag input, and a mis-dragged second puck silently corrupts the flank the participant wasn't attending to. Sequential presentation (A) yields equivalent meaning with one attended object at a time — which is also how people actually answer the two questions ("where do I stand?" then "how open am I?").

**Option C — Receptivity asked selectively.** Not an alternative to A but a scheduling policy on top of it, and recommended as the default: the session plan requests a receptivity pass only where it earns its time — topics the plan flags as central, topics where the pre-session snapshots predict divergence, or topics the adaptive layer flags mid-session (subject to moderator approval). A blanket second pass on every topic roughly doubles rating time and trains participants to rush the second answer.

**Option D — Derive receptivity, don't ask.** Rejected. Receptivity derived from advocacy movement or response latency would be inference dressed as data, and it violates the design principle that a participant's receptivity is theirs to state (§8). The format already treats the flanks as independent testimony; the live channel must too.

### 4.2 Implications

- **Participant experience:** One question at a time, clearly labelled; each pass independently declinable. The receptivity pass should be framed in the moderator's spoken introduction as *how open you are to the other positions you've heard*, not agreement — and the watch label should carry the same care.
- **Session timing:** A receptivity pass costs roughly one extra prompt cycle (~15–30 s including settling). Selective use (Option C) keeps a 90-minute session's total rating load near the single-flank budget.
- **Watch UI:** One addition — a flank mode indicator on the prompted widget (label + restrained colour shift), driven by which pass the host armed. No new geometry, no new gestures.
- **Host state:** The session runner tracks (participant × topic × flank) as separate cells: `unasked / prompted / committed / declined-by-silence`. Silence is recorded as *unanswered*, never as a value (§8).
- **Data representation:** Identical in shape to the profile model — advocacy and receptivity flanks per topic, per pole, each with intensity where the widget family carries it — so live snapshots and stored profiles are directly comparable, which is what makes pre/post Indaba analysis (and the adaptive layer's "receptivity rose, advocacy didn't") possible at all.
- **Later analysis:** Two independent passes preserve the full two-flank structure; nothing is collapsed at capture time, so no analysis question is foreclosed by the interaction design.

## 5. Session and choreography model: the host conducts, the protocol carries

### 5.1 The position

Choreography belongs at the host/application level. GibberLink's job is to carry a small vocabulary reliably between a host and some watches; the moment it grows step sequencing, branching, or timing semantics, it stops being reusable by the scene tools that share it and starts being a second, worse session engine in the wrong layer. The host already emits and handles every message a conducted session needs. **The basic Indaba loop requires zero protocol additions:**

```
moderator starts step ─► host sends PROG (topic, widget, target)
                       ─► participant drafts; wrist-roll commits ─► RATE (BLE)
                       ─► host attributes to roster + current step + flank window
                       ─► step closes on: plan rule (all answered / quorum /
                          dwell elapsed) or moderator advance — always
                          moderator-overridable, never moderator-blocking
                       ─► host snapshots session state; next step
```

`CHK` already provides the host-fired attention pulse; the host already "holds the clock" as a stated design principle in the sentinel code. `CH_ADD`/`CH_ARM`/`SYNC` stay unimplemented — they solve synchronised multi-watch spectacle timing, which a conversation never needs. If a future format genuinely needs watches to fire in lockstep, that is the day those messages earn implementation, with this paragraph as the record that their absence was a decision, not an oversight.

### 5.2 Scene Setter: one definition, two outputs

Scene Setter today produces a moderator-facing guide (text, via BYOK generation, with per-skin genre/output configuration). The recommendation is to make the **session definition** the primary artefact — a structured object: ordered steps, each `{kind: prompt | discuss | pause, topic ref, flank passes, target, dwell, moderator note}` — and render both outputs from it:

- **The moderator guide** (human): the plan in prose — arc of the session, why each topic is there, what to watch for, the spoken framing for the receptivity pass. This is what the moderator reads beforehand and glances at during.
- **The session plan** (machine): the same steps in the JSON form the host runner consumes.

Generating both from one definition guarantees the guide the moderator read and the plan the host runs can never drift apart — the failure mode of every two-document workflow. Scene Setter does not interpret participant behaviour and does not adapt the plan mid-session; adaptation is the adaptive layer *suggesting* and the moderator *deciding* (§7), with any accepted change becoming a plan edit the host then executes.

### 5.3 Prompt targeting and rounds

PROG's target field already supports `ALL` and individual keys. The session model uses both: broadcast prompts for whole-room rounds (the common Indaba case — everyone rates the same topic at the same conversational moment), targeted prompts for small-group or follow-up work. A published plan (§8) means the schedule of prompts is agreed in advance; the host fires them as the conversation reaches each step, not on a wall-clock timer — the moderator's advance is the normal path, plan dwell times are advisory backstops.

### 5.4 The missing discard

One watch gap belongs in this section rather than §3, because the session model depends on it: the widget specification's abort affordance (§7.5 — hardware double-click / two-finger long-press discards a draft) **is not implemented; the watch has no discard path at all.** A conducted session needs a clean "I'm not answering this one" that is distinguishable from "I haven't answered yet": discard gives the participant agency, and gives the host a definite per-cell state instead of an ambiguity that lingers until step close. Recommend implementing discard alongside the session runner (watch-only change; the host learns of it only as the absence of a RATE, plus optionally a gesture-channel signal — no protocol addition required for v1).

## 6. Host-side widget selection and delivery

The mapping from topic to widget already exists in embryo: the web app computes a widget configuration per topic from the topic's shape in the skin (`sxWidgetConfig`), and the watch's `WidgetType.fromCode` accepts the corresponding codes. The host's selection rule is therefore a lookup, not a judgement:

| Topic shape (from skin) | Widget code | Watch widget | Value model |
|---|---|---|---|
| 1 pole | `W1` | W1_MONO | bipolar −100..+100 |
| 2 poles, bipolar pair | `W1X2` (or `W2` switchbox where the shape is a crossed pair) | W1X2 / W2_SWITCHBOX | bipolar per pole |
| 3 poles, bipolar | `W1X3` | W3_RINGS | bipolar per pole |
| 3 poles, composition | `W3` | W3_SIMPLEX | weights 0..100, sum 100 (see B1) |
| 4–8 poles, composition/profile | `W4`–`W8` | radar polygons | 0..100 per pole |

Delivery is one PROG per prompt: `PROG:<target>:<topic>:<code>:<timeout>`. The timeout field is carried but, per the 2026-11-29 ruling, not used by the watch to dismiss; step lifetime is the host's business (§5.1). The watch presents exactly the widget it was sent (with B5's local overrides removed), in the flank mode the host armed (§4). Delivery confirmation is asymmetric today — CFG has an ACK, PROG does not — and the recommendation is to leave it that way for v1: the observable confirmation of a PROG is the participant's RATE or their visible non-response, and adding a PROG-ACK round-trip is protocol complexity purchased before any evidence it is needed (§11, item D-c, records the question).

---

## 7. Component responsibility boundaries and data flows

| Component | Owns | Never does |
|---|---|---|
| **GibberWear** (watch app) | Presenting the prompted widget; draft state; deliberate commit (wrist roll) and discard; visual/haptic feedback; transmitting responses; confirming delivery where the transport allows | Session logic; Indaba interpretation; choosing topics or widgets (B5); retaining session data beyond its provisioning and last heat value |
| **GibberLink** (protocol) | A small message vocabulary over ultrasound + BLE; addressing (`ALL` / key); compact encodings | Choreography, sequencing, interpretation, identity policy, business logic of any application |
| **Host application** (Sexcapades-Web) | Provisioning; session identity and roster; the session plan's execution; widget selection; prompt delivery; response collection and roster attribution; timestamped snapshots; session lifecycle and data integrity | Interpreting what a rating *means* for the conversation (that's the moderator, advised by the adaptive layer) |
| **Scene Setter** | Session planning: the definition from which the moderator guide and the machine-readable plan are both rendered | Interpreting participant behaviour; adapting a live session |
| **Adaptive intelligence** | Reading host snapshots (pre/post and per-step); detecting candidate developments — common ground forming, one disagreement that is really two questions, receptivity moving without advocacy moving, a position being steelmanned accurately by an opponent, a hidden assumption surfacing, a new distinction worth offering; presenting each privately to the moderator with evidence and confidence; recommending doing nothing when nothing clears the bar | Addressing participants; touching the wire; altering the plan; recording anything of its own |
| **Scribe** | Post-session illustrative content generated from profiles (stories for the Sex skin, discussion artefacts for Polis/Flex) | Recording, transcribing, or summarising the actual live conversation — it is not a witness |
| **Human moderator** | The room. Judgment, pacing, inclusion, and every decision the technology merely informs | — |

**Data flows.** Down: plan (Setter → host), PROG/CHK/CFG/HEAT (host → watch, GibberLink). Up: RATE/ACK/gestures (watch → host, GibberLink). Sideways: snapshots (host → adaptive layer, host → post-session exports). The adaptive layer has **no path to the watch** and no path to participants; the Scribe has **no path from the session** except the profiles and snapshots the moderator chooses to give it afterwards. These absences are load-bearing.

**On "Muse" (see §2.3):** the host application's responsibilities above are Sexcapades-Web's. If a name is wanted for the advisory presence in the room, it belongs to the adaptive-intelligence row — a suggester with evidence, behind the moderator — and not to the deterministic host machinery.

## 8. Privacy, consent, identity, and retention: design for the participant

The Indaba's premise is that people think together better when they do not feel measured. The architecture treats that as a design constraint with mechanical consequences, not a policy paragraph:

- **Deliberate disclosure is the only disclosure.** The watch's draft-then-commit model is the strongest privacy feature in the system: nothing leaves the wrist until a deliberate wrist roll. It is preserved absolutely — no auto-send, no draft telemetry, no "started rating" signals. The discard path (§5.4) completes the symmetry: not answering is an act the participant controls, not a timeout that happens to them.
- **A missing response is not a neutral response.** Host state records *unanswered* as its own value. No aggregation, export, or adaptive-layer observation may impute a midpoint, a zero, or a prior value into an unanswered cell. A participant may rate nothing all evening and the record says exactly that: present, unrated.
- **Receptivity is not a virtue metric.** Neither flank is a measure of cooperativeness, intelligence, or worth, and no surface — moderator dashboard included — may rank participants by receptivity or advocacy movement. The adaptive layer reports *patterns in the room's positions*, attributed at the level the moderator needs and no finer by default.
- **Movement is not persuasion.** Advocacy change is recorded as change, full stop. The system's language — guide, plan, dashboards, adaptive suggestions — must not label it "persuasion", "concession", or "agreement"; receptivity change likewise is not agreement. The data says where people stood at two moments; the meaning is the conversation's, not the database's.
- **Session-scoped identity.** A participant's key should be an ephemeral, per-session assignment (provisioned by CFG at setup — the re-keying mechanism already works), not their persistent profile key carried across every gathering. The host's roster maps session key → participant **for that session**; the mapping's retention is a session-data decision (below), not a device property. (This is the identity half of the not-observed revision package, GibberWear queue item 5, which awaits Jason's ruling; this document recommends adopting it as part of the session-runner build.)
- **Timestamps.** RATE currently carries wall-clock milliseconds — more precision than a conversation needs and exactly the kind of trace that makes a room feel logged. For Indaba sessions the host should record step-relative time (which step, in what order) as primary, keeping wall-clock only at session granularity (start/end). Changing the watch's RATE field is a protocol-visible change and is *not* recommended for v1; the host can simply decline to persist the fine-grained field. Precision refused at storage is privacy gained at zero protocol cost.
- **Values and the open channel.** Ultrasound is a broadcast medium: anything chirped is decodable by any receiver in the room. Gestures and prompts are low-sensitivity and may chirp; **rated values should travel BLE-only in Indaba sessions** (the full RATE line already does; the compact rating chirp should be suppressed in session mode — a watch-side behaviour switch, not a protocol change). This is the one place the current watch behaviour and the not-observed constraint genuinely conflict, and BLE-only values resolve it without touching GibberLink.
- **Consent and control.** Participation in rating is opt-in per session and revocable per prompt (discard / silence). A participant may ask what the host recorded of them and receive it — the host's per-participant session record is small, structured, and exportable by design. The wearer needs one control the protocol currently denies them: a **wearer-controlled silent mode** the host cannot override (today the only silence, LPM, is host-sent). Recommend a watch-local silent mode (hardware gesture; watch stops transmitting and shows muted state) as part of the session build — again a device behaviour, not a protocol message.
- **Retention.** Default: the moderator keeps the session's snapshots and the aggregate record; per-person raw RATE lines are working data for building those, and the session definition states their retention (recommendation: discard raw lines after the post-session snapshot set is confirmed, keep per-participant flank data only as the participant's own profile export offers it back to them). Retention is set per session in the plan, visible to participants in the guide's plain-language summary of how the session's technology works — a paragraph the moderator reads aloud at the start. A room that has heard the rules does not feel surveilled by them.

## 9. Active development queue (defects only; features live in §10)

All five items are watch-side or host-logic; **none changes GibberLink**. Full analysis in §3.

| # | Item | Severity | Correction | Depends on | Acceptance (headline) |
|---|---|---|---|---|---|
| B1 | Simplex puck rendered from bipolar formula on 0..100 weights | Medium | Drop the +100 shift for W3 in `PolygonWidgets.kt` | — | (100,0,0) renders at the vertex; RATE bytes unchanged |
| B2 | HEAT overwrites pole 2 + steals focus/widget mid-draft | Medium-high (integrity), low frequency | Park heat while a draft is open; apply on next idle heat-widget show | — | CFG+HEAT mid-draft leaves draft/focus/widget byte-identical |
| B3 | Gestures chirp twice (live encode + baked WAV) | Low-medium | Remove WAV playback from gesture sends; retire `ChirpPlayer`/WAVs | — | One gesture = one chirp = one journal entry |
| B4 | Unprovisioned watch transmits as `"adam"` | Medium | Default key → empty; RATE requires provisioning; unprovisioned indicator; host roster quarantine for Indaba sessions | Roster part rides with §10 Stage B | Factory watch yields broadcast gestures only, no RATE, no impersonation |
| B5 | Swipe/triad-toggle change widget locally (debug paths) | Low (remove pre-live) | Remove or debug-gate both bindings; placeholder-topic wrist-roll guard | — | Release build: no on-watch gesture changes the widget |

Companion item (feature, not defect): **draft discard** (widget spec §7.5) — implement with Stage B; the session model's per-cell state depends on it.

## 10. Staged development roadmap

**Stage A — Defect remediation (watch-only, no protocol change).** B1, B2, B3, B4-device, B5. Each is small; together they make the existing watch trustworthy in a live room. Verified on Jason's Chromebook builds (no Android SDK on the agent VM) against §9's acceptance criteria. *Exit: §9 table green.*

**Stage B — Host session loop (the genuine gap).** PROG sending from the host; RATE reception over BLE with roster attribution and quarantine (B4-host); session state (participant × topic × flank cells) and per-step snapshots; draft discard on the watch; wearer silent mode; values-BLE-only session behaviour. Single-flank (advocacy) is sufficient for this stage's exit. *Exit: a conducted end-to-end session on the bench — plan-less, moderator-driven prompts — with a correct, attributed record.*

**Stage C — Scene Setter dual output + conducted sessions.** Session definition → moderator guide + machine-readable plan; host plan runner (moderator advance, advisory dwells); receptivity second pass with flank-mode watch display and window attribution (§4). *Exit: a full pilot Indaba run from a Setter-authored plan, two flanks captured, pre/post snapshots exported.*

**Stage D — Adaptive intelligence, moderator-private.** Snapshot differencing and pattern detection per the feasibility study's Stage 1 (prep/debrief first, live suggestions only once the debrief form proves its judgement); every suggestion evidence-cited, confidence-stated, and "do nothing" a first-class output. *Exit: moderator-rated usefulness over several sessions; kill criterion as set in the feasibility study.*

**Stage E — Only if earned.** CH_ADD/CH_ARM/SYNC implementation; a flank field or PROG-ACK in GibberLink; HASH4 widening (ruled 2026-11-29: only if cross-skin sessions become real); transcript awareness (last, optional, and only under §8's consent model). Each item in this stage requires its own ruling with observed need from Stages B–D.

Dependencies in one line: A is independent. B needs A's B4/B5 (identity and instrument integrity) to be worth building on. C needs B. D needs C's snapshots. E needs evidence from B–D.

## 11. Unresolved decisions requiring Jason's input

- **D-a. Simplex intensity from the watch.** The watch transmits composition only (total fixed at 100); the web separates mix from intensity. Should live simplex ratings carry an intensity, and if so, by what watch interaction — or is composition-only an accepted session semantic? (Affects analysis comparability, not B1's fix.)
- **D-b. Flank attribution hardening.** §4 recommends host window attribution for the receptivity pass, with an optional GibberLink flank field only if boundary errors are observed. Confirm the "earn it" posture, or specify the field now.
- **D-c. PROG acknowledgement.** No PROG-ACK exists. v1 recommendation: none. Confirm, or state the failure it should prevent.
- **D-d. Values over ultrasound in Indaba mode.** §8 recommends suppressing the compact rating chirp in sessions (BLE-only values). This changes watch behaviour in session mode; needs a ruling, ideally with GibberWear queue item 5 (the not-observed package: ephemeral session keys, round-relative time, wearer silent mode, aggregate-round contract — §8 adopts its substance as recommendations).
- **D-e. The name "Muse".** §2.3/§7 recommend reserving it, if used, for the adaptive layer rather than the host machinery. Confirm or correct.
- **D-f. Retention default.** §8 recommends discarding raw RATE lines after the confirmed snapshot set, with per-participant data returned to participants as profile exports. Confirm the default; it will be printed in the session guide's plain-language paragraph.
- **D-g. B2 guard behaviour.** Park-and-apply-later is recommended; the alternative (apply heat but never into a heat-invisible widget's draft) is simpler and slightly lossier. Either is defensible; the queue carries the recommended form.

---

*Sources: GibberWear source (`MainActivity.kt`, `ui/WidgetType.kt`, `ui/PolygonWidgets.kt`, `ui/WidgetGeometry.kt`, `MetricChirp.kt`, `BleServer.kt`, `GibberLinkEngine.kt`); Sexcapades-Web (`app/js/scene-sentinel.js`, `app/js/scene-sentinel/02-watch-link.js`, `app/js/modules/05d-scene-setter.js`, `06-1-map-widget-gesture.js`, `06-2-map-pointer.js`, `05b/05b2` Scribe, `10b–10e` feature pack); GIBBERLINK_SPECIFICATION v1.1; GIBBERWEAR_RATINGS_WIDGET_SPECIFICATION v1.0; docs/gibberwear-reconciliation-indaba-gaps-2026-11-29.md; docs/adaptive-indaba-feasibility-2026-11-29.md; GibberWear ACTIVE-QUEUE.md items 1–7; Sexcapades-Web ACTIVE-QUEUE.md item 3. Companion rulings recorded 2026-11-29: C1 (keyless ignored, explicit ALL), C2 (PROG timeout stored, not dismissive), C3/D14 (spec corrections, both-repo sync), HASH4 width (16-bit, widen only if earned).*
