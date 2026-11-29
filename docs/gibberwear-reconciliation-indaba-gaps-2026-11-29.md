# GibberWear: Specification Reconciliation & Indaba Gap Analysis

*Prepared by Clawdia, 2026-11-29, at Jason's request. Method: every source
file in `GibberWear/app/src/main` read in full (MainActivity,
GibberLinkEngine, BleServer, MetricChirp, WristGestureDetector,
GestureSpeaker, HapticReminder, ChirpPlayer, ui/WidgetType, ui/WidgetGeometry,
ui/RadialWidgets, ui/PolygonWidgets, ui/RadarWidgets, AndroidManifest),
reconciled line-by-line against both specifications:
`GIBBERLINK_SPECIFICATION.md` v1.1 (2026-11-15) and
`GIBBERWEAR_RATINGS_WIDGET_SPECIFICATION.md` v1.0. Code state: GibberWear
main at `eef03b8` (source unchanged since `09fa714`).*

---

## 1. What conforms (the short version)

The protocol core is faithful to the GibberLink specification:

- **Provisioning:** CFG 2-part and 3-part (display-name) forms parsed;
  keyless CFG ignored; `CFG:ALL` sets the timer only, keeps the watch's own
  key, and ACKs with it; key + timer persist in SharedPreferences across
  restarts; `ACK:<key>:CFG` emitted on both channels.
- **Addressing:** a single `isAddressed()` gate (target must be `ALL` or the
  provisioned key, case-insensitive; empty target rejected) guards PROG,
  CHK, HEAT, and LPM exactly as §1 principle 6 requires.
- **CHK:** P = single pulse + ✓ ♥, T = double pulse + ✓ ⏱; no response
  transmitted, as specified. Autonomous local timer loop runs when the
  provisioned timer > 0, matching the spec's state machine.
- **HEAT:** addressed, applied to the heat pole (pole 1), persisted, no ACK
  and no rating transmitted.
- **LPM:** addressed only (unkeyed `LPM:1` ignored), persisted; listening
  stops when LPM is on and BLE is connected, and restarts when BLE drops —
  the spec's behavior verbatim.
- **RATE:** full line over BLE; values per pole in widget order; ranges
  match (rings/switchbox bipolar −100..+100, simplex/radars 0..100);
  timestamp is wall-clock milliseconds.
- **Compact form:** `R:<UID>:<HASH4>:<HEX>` with the FNV-1a low-16 fold and
  the exact nibble mappings both specs describe (unipolar 0→0, 100→F;
  bipolar −100→0, 0→8, +100→F).
- **Gestures:** TAP/DBL/HLD payloads attributed; bound-wrist equivalents
  (flick / shake / sustained shake) implemented with heavy false-positive
  tuning; wrist-roll commit matches the widget spec §5.3 prose (elbow raise
  on gyro X held past 220 ms; forearm twist ≥ 50° in 400 ms, peak ≥ 3.5
  rad/s, 1.5× axis dominance); commit haptic is the spec's 50 ms + 120 ms
  thump; ✓ RATED confirmation shown.
- **Transports:** GGWave protocol 4 (ultrasound fast), 48 kHz mono, volume
  70, microphone paused during chirps; BLE GATT service `0000FFF0` with
  FFF1 write / FFF2 notify; identical payload parsing on both channels.
- **Widgets:** all ten types render and accept input; simplex drag uses
  true barycentric weights renormalized to sum 100; radar guide webs at
  33/66/100 %; pentad axis formula matches (−90° + k·72°); spoken gesture
  confirmations are debug-build only (release builds stay quiet).

## 2. Code-vs-spec deviations

| # | Deviation | Where | Severity |
| :-- | :-- | :-- | :-- |
| D1 | Choreography (`CH_CLR`/`CH_ADD`/`CH_ARM`) and `SYNC` pulses have no handler branch at all | MainActivity message handler; widget spec §6.2–6.3 | **High** (known; queue item 1) |
| D2 | PROG `TIMEOUT_SEC` is never even read — the field is dropped positionally. The GibberLink spec sanctions this ("accepted and not yet used"); the widget spec §6.1 promises auto-dismiss to ambient. The code follows GibberLink | MainActivity PROG branch | Medium |
| D3 | The full `RATE` line is never chirped acoustically (BLE only); only the compact form goes over ultrasound. GibberLink §2A.3 says the RATE line "is also played as an ultrasound chirp." The code's choice is the only feasible one under the spec's own 8–16 byte GGWave budget, but the spec text and the code disagree | transmitTelemetry RATE guard | Low (spec text should be corrected) |
| D4 | CFG display name is parsed and discarded — not persisted, though GibberLink §3 lists `displayName` among parameters that "must be stored" (the same spec says it is "not shown on the watch yet") | MainActivity CFG branch | Low |
| D5 | CHK pulse haptic is 120 ms; the spec says 150 ms | HapticReminder.pulseSingle | Trivial |
| D6 | Ring geometry differs from widget spec §3.1: code sweeps 340° (spec 270°) and stacks rings contiguously by stroke width (spec: radii 210/184/160 px, strokes 14/12/10 px). The monopole arc matches the spec exactly (270°) | WidgetGeometry, RadialWidgets | Low (visual) |
| D7 | Focus dimming: spec §3.2 dims non-focused rings to 40 % on selection; code dims to 25 % and only while the crown is adjusting (switchbox uses 40 %) | RadialWidgets | Low (visual) |
| D8 | Switchbox Layout A (dual concentric arcs) and the long-press antagonistic **seesaw mode** (P_B = 100 − P_A) are absent — only Layout B (split hemi-arcs) exists, and long-press is the HLD gesture | RadialWidgets, MainActivity | Medium |
| D9 | Triad dual-mode toggle (double-tap center to switch 3-rings ⇄ simplex) absent — rings and simplex are separate PROG widgets instead | MainActivity, PolygonWidgets | Low |
| D10 | Octad **carousel dial mode** (crown rotates the dial; center tap toggles rotate/adjust) absent — the octad is a static radar like W4–W7 | RadarWidgets | Medium (8-pole usability on a 1.2″ face is what the carousel exists for) |
| D11 | Pentad magnifying lens bubble, hexad side-button reset-to-50 %, heptad 44 dp expanded hitboxes: absent or unverifiable in code (nearest-axis snap exists; hitbox sizing is not explicit) | ui/ | Low |
| D12 | Draft-state visual language (amber glow, pulsing rim halo), ambient/AOD mode with draft retention, and the §7.2 palette (hanky colors, `zi(v)` heat gradient) are absent. Code uses a yellow→green/red ring gradient and no ambient handling; on pause, listening stops entirely | ui/, MainActivity | Low–Medium |
| D13 | **Abort affordance absent.** Widget spec §7.5: double-click of the hardware button or two-finger long-press discards the draft silently. The code has no discard path at all — a wearer who wants out of a prompt can only ignore it (and the draft stays live for an accidental wrist roll) | repo-wide (no match for abort/discard) | **High for the Indaba** (see §5) |
| D14 | The widget specification itself is **not in the GibberWear repo** — it lives only in Sexcapades-Web. The watch repo holds the GibberLink spec and the handshake brief, but not the document that governs its widgets and choreography | repo layout | Low (process) |

## 3. Contradictions between the documents (code cannot satisfy all three)

- **C1 — Keyless messages.** The Sexcapades-Web queue (item 3) records a
  standing ruling: "keyless message = broadcast on receipt." GibberLink
  v1.1 §1 principle 6 says the opposite ("A command with no address is
  ignored. Treating a missing key as a broadcast is deprecated"), and §2C/§2E
  repeat it. **The code follows the spec.** Either the queue ruling is stale
  or the spec is — Jason to rule; the GibberWear queue's standing rules
  currently quote the spec's version.
- **C2 — PROG timeout.** Widget spec §6.1 defines TIMEOUT_SEC as "duration
  to display before auto-dismissing"; GibberLink §2D says it is "accepted
  and not yet used to dismiss the widget." One of the two specs should be
  amended so the next implementer is not told both.
- **C3 — HASH4 algorithm.** Widget spec §6.5 says "CRC16 / FNV-1a" (two
  different algorithms); GibberLink §2A.3 specifies FNV-1a low-16 exactly.
  The code implements FNV-1a. The widget spec's wording should be fixed —
  a host implementer reading only that document could build the wrong hash.

## 4. Defects found in the code during reconciliation

- **B1 — Simplex puck renders in the wrong place.** `W3SimplexWidget`
  computes the puck position from `(value + 100) / Σ(value + 100)` — a
  bipolar interpretation — but simplex values are stored as 0..100 weights
  summing to 100. A rating of (100, 0, 0) renders the puck at
  (0.50, 0.25, 0.25), halfway to the vertex instead of on it. The *values
  transmitted are correct* (drag input uses true barycentric weights); the
  wearer's visual feedback is systematically compressed toward center, so
  what you see is never where you rated.
- **B2 — HEAT sync hijacks a live draft.** `applySyncedHeat` sets the
  focused pole to pole 1 and overwrites pole 1's value in the *current*
  widget state. A HEAT arriving mid-draft (e.g. a host re-sync) silently
  changes the wearer's in-progress rating and moves their focus. Setup-time
  sync is the spec's intent; nothing prevents mid-session arrival.
- **B3 — Gestures double-chirp.** A gesture sends its payload three ways:
  BLE notify, a live GGWave encoding of `"<key>:TAP"`, **and** playback of
  a pre-generated chirp WAV (`chirp_tap.wav` etc.) through the speaker.
  Two different acoustic payloads for one gesture go into the same air;
  an acoustic receiver can decode the attributed string and also hear an
  unattributed pre-generated chirp whose content belongs to the retired v2
  metric system.
- **B4 — Unprovisioned telemetry is malformed.** Nothing guards outbound
  sends on an empty key: before provisioning, a flick emits `":TAP"` and a
  wrist roll emits `"RATE::<topic>:..."`, violating GibberLink principle 4
  (all telemetry must carry a UID). Edge case, but the guard is one line.
- **B5 — Widget/geometry mismatch is undetectable by the host.** After a
  PROG, the wearer can swipe to a different widget (topic unchanged) and
  wrist-roll: the RATE carries the *new* widget's pole count and values
  under the prompted topic, and RATE has no widget field, so the host
  cannot tell the geometry changed. (Self-cycling with the
  `debug-widget-cycle` placeholder topic is spec-blessed; PROG-then-swipe
  is not addressed by either spec.)

## 5. Gap analysis for the Indaba

Tiered by what they do to an actual Indaba session run on this system.

### Tier 1 — blocks or corrupts a session

- **G1. No choreography (D1).** A Scene Setter plan cannot be pre-loaded
  and run as a timed schedule. The moderator must fire every prompt by
  hand, live — which is also the prompting style that feels most like
  being monitored (see G6). This is the single largest functional gap.
- **G2. Host side still unverified.** The watch half is real; whether the
  Sexcapades-Web host emits CFG/PROG/CHK/HEAT at all is unconfirmed
  (GibberWear queue item 2). An Indaba run needs both halves; today only
  one is proven.
- **G3. No receptivity channel.** RATE carries one value per pole. The
  Indaba's core data model (advocacy + receptivity per pole) can only get
  its advocacy flank from this channel; receptivity needs a second pass or
  a format extension (queue item 3).
- **G4. RATE integrity holes (B5, B1).** Geometry swaps are invisible to
  the host, and on the triad — the geometry an Indaba will use most — the
  wearer cannot see their own rating accurately. Session data can be
  silently wrong in ways no post-hoc check can detect.

### Tier 2 — degrades data quality or the room's trust

- **G5. Identity is persistent and total.** Every payload carries the
  provisioned key; RATE stamps wall-clock milliseconds; there is no
  session or round identifier anywhere in either spec or the code. The
  not-observed revision package (queue item 5) addresses exactly this
  layer; this reconciliation confirms no part of it exists yet — and that
  CFG re-keying (the package's ephemeral-ID mechanism) *is* implemented
  and works, so item (a) of the package is a convention change, not new
  code.
- **G6. No way to decline (D13).** The only response a wearer can withhold
  is a rating — by doing nothing, while the prompt (and its live draft)
  sits on their wrist. A designed, silent abort is part of what makes
  participation feel voluntary; the spec already asks for it and the code
  doesn't have it.
- **G7. Acoustic channel coarseness.** Compact-form values are quantized
  to 4 bits per pole: on bipolar widgets one nibble step ≈ 13.3 points,
  so advocacy *movement* smaller than ~13 points is invisible to an
  acoustic-only receiver. BLE receivers get full resolution. (Measured
  reassurance on the hash: across all 1,700 topics in 22 skins, the
  FNV-1a fold yields 20 colliding pairs overall and **zero within any
  single skin** — for a one-skin gathering the compact form is
  unambiguous, provided the host resolves hashes scoped to the session's
  skin.)
- **G8. Double-chirp channel noise (B3)** and HEAT draft interference
  (B2): small, fixable, and exactly the kind of thing that erodes a
  room's confidence in the instruments mid-session.

### Tier 3 — spec hygiene before more functionality accumulates

- Resolve C1–C3 (one ruling, two spec edits). Copy the widget
  specification into the GibberWear repo (D14) so both governing documents
  live with the code they govern, under the same both-repos sync rule as
  the GibberLink spec.
- Close the GibberLink §5 checklist on the record: UID charset/length is
  still formally open (the code accepts any key string; a key containing
  `:` is impossible by construction since parsing splits on `:`); display
  name length is moot until the name is stored (D4); the acoustic
  synthesis question is answered by the implementation (Option A, dynamic
  GGWave); the microphone duty-cycle question is answered de facto —
  foreground-only listening (engine runs between onResume/onPause).
- Correct GibberLink §2A.3's RATE-chirp sentence to match the feasible
  behavior (D3) before a host implementer builds to it.

### What the Indaba does *not* need to worry about

Provisioning, addressing, check-ins, heat sync, low-power behavior, the
draft/commit interaction, gesture reliability tuning, and the compact
encoding are implemented as specified and, per the hash measurement,
sound at gathering scale. The foundation is real; the gaps concentrate in
choreography, session identity, and the second flank — the same three the
feasibility study flagged from the other direction.

## 6. Recommended disposition

- GibberWear queue item 1 (choreography) stands as the top implementation
  item; add the PROG-timeout decision (C2) to its scope, since a schedule
  player needs a dismissal rule.
- New queue item: reconciliation defects B1–B5 (B1 and B5 first — they
  touch data integrity).
- New queue item: spec contradictions C1–C3 + D14 + §5 checklist closure,
  as one documentation pass across both repos.
- Queue items 2 (host verification), 3 (receptivity), and 5 (not-observed
  revision package) are unchanged by this reconciliation and remain the
  Indaba-critical path alongside item 1.
