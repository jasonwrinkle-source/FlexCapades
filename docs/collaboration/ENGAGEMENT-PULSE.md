# Engagement pulse — Help & pulse panel

Jason, 2026-12-21 (voice): an indicator independent of the
widget/topic ratings — how the discussion itself is going /
engagement — with a slider present; plus lost / explain-more
buttons, without peppering the interface.

## Spec terms (GibberWear, exact)

From `GIBBERWEAR_RATINGS_WIDGET_SPECIFICATION.md` rings and
`GIBBERLINK_SPECIFICATION.md` three-ring example:

- Ring 1 (outer): **Give / Enjoyment (E)**
- Ring 2 (middle): **Heat / Intensity (H)**
- Ring 3 (inner): **Receive / Capacity (N)**
- Three-ring example "(enjoyment, heat, endurance)":
  `RATE:eve:top-kink-impact:80,60,-20:...` — values
  -100..+100 per ring.

Mapping to the room pulse:

- Enjoyment (E) → **Enjoyment** slider
  (not enjoying this ↔ enjoying this). The GibberWear
  term is kept as-is; no invented synonym (Jason,
  2026-12-21).
- Receive/Capacity (N) / endurance → **Endurance** slider
  (running low ↔ could keep going).
- Heat/Intensity (H): heat is the profile-level intensity — GibberLink syncs "the profile's current
  heat" (`HEAT:<KEY>:<VALUE>`) onto the heat ring — and
  its noun is **skinned** per skin via the terminology
  dictionary `heatNoun` (Sex "Heat", Polis "Engagement",
  Fores "Devotion"). Jason, 2026-12-21: surface it. It
  is not a discussion slider; it is shown read-only in
  the panel as the third ring (below).

## Design

- **One help affordance only.** The existing private-ask
  panel becomes **Help & pulse** and contains everything:
  the two slim persistent sliders, Clear pulse, and the
  existing Ask privately / Re-explain / catch me up /
  I'm lost. No new scattered buttons.
- Sliders are -100..+100, **UNSET until moved** (missing is
  never neutral or zero, same law as ratings); the unset
  slider renders dimmed with "not set". Clear returns both
  to unset. Sending happens on slider change (release), not
  every input tick.
- **Transport mirrors lost-signal**: sealed pairwise kind
  `pulse` to the facilitator phone (host, or breakout
  facilitator in their subgroup; host/co-host signal the
  same way). Latest value per seat, memory only, identity
  solely to dedupe, expires ~10 minutes. Veiled seats may
  signal: nothing attributed, rendered, or stored.
- **Aggregate only**: per slider, median + share-low
  (share ≤ -40) over distinct seats with a set value. A cue
  fires only when distinct seats ≥ `lostThreshold(admitted)`
  (≤6 admitted: half, min 2; larger: max(3, 30%)) **and**
  the aggregate is low (median ≤ -40 or at least half
  ≤ -40) or sharply dropped (≥50 below the recent baseline
  median, landing ≤ 0). Cooldown 10 minutes, phone and
  server.
- **Cue is bands only**: median band
  (very_low/low/dipping/steady), share band
  (most/half/some/none), drop flag. No names, no exact
  count in small rooms, no exact median/share stored.
  Relayed via `mcpPost` action `host_pulse_signal` to
  `pulse-signal.php` (lost-signal pattern); server
  re-checks the seat threshold, stores bands + admitted +
  time only, exposes `room_status.pulse_signal` for
  ~10 minutes, and the facilitator cue text is appended in
  `mcp.php`.
- **Privacy**: never in ratings, profile, export,
  `record_note`, or position aggregates; independent of
  topic widgets. Facilitator prompt guidance: pacing tact
  only — consider a pause, recap, or gentler pace; never
  name an emotion for a person, never single anyone out,
  never try to identify who signalled.

## Profile Heat surfaced (Jason, 2026-12-21)

- Where Heat lives: per-person **session** state
  (`sxcv.heat`, sessionStorage, -100..+100, default 0),
  set by the heat popover on the profile tab; never
  written into a profile. Group Heat defaults to the
  **lower** of live members' heats; couples always show
  that computed lower value. Zones: heatMax term
  (≥75, Sex "Horndog" / vanilla "Burning"), Hot, Warm,
  Neutral, Cooling, Chilled, heatMin term (≤-75, Sex
  "Turned off" / vanilla "Withdrawn").
- Panel readout: own active profile's Heat — skinned
  noun, zone, value — via read-only bridge
  `window.SX.sxOwnProfileHeat()` (05-0-pair-engine);
  no active profile, no readout. Read-only here; the
  profile tab remains where it is set.
- Facilitator aggregate: **opt-in per seat, default
  off** ("Share my Heat in the anonymous aggregate
  only"). Heat is profile intensity, so it never leaves
  the phone by default; **Veiled seats never share**
  (toggle replaced by a Veil note, payload forced
  null). **Veiling retracts shared Heat immediately**:
  opt-in switches off, an immediate heat:null pulse
  overwrites the facilitator's latest-per-seat copy, the
  facilitator clears that seat's Heat on the share/join
  veil transition even if the pulse is lost, a veiled
  seat's payload Heat is forced null facilitator-side,
  and `host_pulse_heat_retract` strips the heat band
  from any relayed server cue (cue deleted if Heat was
  its only band) — never waiting for TTL. When opted
  in it rides the same sealed pulse
  payload and the same threshold/bands/cooldown cue as
  Enjoyment/Endurance; server stores the heat band
  only, like the sliders. The relay carries the skinned
  noun/zone/skin labels (strict charset, labels only);
  a skin change that renames noun/zone re-sends the
  pulse at once when sharing is on, and the facilitator
  cue and `room_status` text use the skinned noun.
  Vanilla: noun and extreme
  zones are skinned terms; no adult wording is added
  by the panel.
- Honest limit: existing Heat conflates unset with 0
  ("Neutral") — the readout shows the session value
  as-is; distinguishing unset is profile-tab work, not
  invented here.

## Stacking

Built stacked on `clawdia/lost-signal-2026-12-21`
(private-ask + lost-signal), which was not on main when
this was filed. Merge order: private-ask → lost-signal →
engagement pulse → profile-heat; converge with the
private voice/help builds at merge.

## Validation owed (YoBiche)

php -l (lib/mcp/pulse-signal), full suite, bundle build,
live: unset slider sends nothing until moved; clear
returns to unset; below-threshold silence; low aggregate
cue bands only, no names/count; sharp-drop cue; cooldown;
Veiled counts; breakout routing; host/co-host signalling;
pulse never appears in ratings/export/record. Heat:
readout matches profile tab (skinned noun/zone/value,
group = lower of members); share default off sends
heat:null; opt-in aggregate bands only; Veiled cannot
share; veil-after-share retracts aggregate + relayed
cue immediately; skin change renames noun/zone in
readout and relay; no active profile shows no readout.
