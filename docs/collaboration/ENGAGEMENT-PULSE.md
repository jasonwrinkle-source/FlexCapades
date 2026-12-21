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
- Receive/Capacity (N) / endurance → slider noun
  **skinned** (Jason, 2026-12-21): **Endurance** in the
  original context (enduring degradation/pain — the Sex
  skin keeps it), **Capacity** in discussion skins
  (running low ↔ could keep going). Terminology
  dictionary `enduranceNoun` in the skin loader term
  table (`sex: "Endurance", vanilla: "Capacity"`, skin
  JSON `terms` override allowed) and beside `heatNoun`
  in the taxonomy dictionaries; the panel reads it via
  `__SX_TERMS`, falling back to "Capacity". Internal
  key, wire payload, and server bands stay `endurance`.
  Distinct from Enjoyment: Enjoyment is liking this,
  Capacity is stamina to keep going — a seat can enjoy
  the talk and be running low, or endure without
  enjoying; low Capacity is not merely negative
  Enjoyment. The facilitator cue noun is skinned the
  same way server-side ("endurance (stamina)" in a Sex
  room, "capacity (stamina)" in discussion skins) and
  carries the same do-not-conflate line.
- Heat/Intensity (H): heat is the profile-level intensity — GibberLink syncs "the profile's current
  heat" (`HEAT:<KEY>:<VALUE>`) onto the heat ring — and
  its noun is **skinned** per skin via the terminology
  dictionary `heatNoun` (Sex "Heat", Polis "Engagement",
  Fores "Devotion", Trip "Conviction", Oikos
  "Commitment") — now a skin-loader term-table row
  (`sex: "Heat"`, `vanilla: "Engagement"`, per-skin
  dictionary forms layered in `resolveTerms`, skin JSON
  override allowed) so `__SX_TERMS.heatNoun` actually
  reaches the panel bridge instead of always falling
  back to "Heat". Jason, 2026-12-21: surface it. It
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
  null). When opted in it rides the same sealed pulse
  payload and the same threshold/bands/cooldown cue as
  Enjoyment/Capacity; server stores the heat band
  only, like the sliders. Vanilla: noun and extreme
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
share; no active profile shows no readout.

## Depth signal (Jason, 2026-12-21)

The Scribe's one 1–5 control (`scribeExplicitness`) is skinned
per skin: Sex **Explicitness** (Tame → Extreme), discussion
**Depth** (Overview → Dissertation defense; the rigor knob,
`scribeRigor`), Dance **Detail** (Outline → The stuff of
legend) — plus a separate detail level
(concise/balanced/detailed). That control is now surfaced in
the room's Help & pulse panel with the skin's own label and
level names: participants signal the level they *want*.
Unset until moved; missing is not neutral.

Aggregate only, same sealed transport, seat threshold,
10-minute expiry/cooldown, and bands-only server storage as
pulse. Median desire ≤2 (or half signalling ≤2) cues
`too_deep` — talked over heads: facilitator simplifies, plain
words, lowers Depth/rigor, recaps. Median ≥4 (or half ≥4)
cues `too_shallow` — raise rigor/detail, strongest
objections. Middle desire is silent. No names, no exact
count, Veiled may signal, never ratings/profile/export.
