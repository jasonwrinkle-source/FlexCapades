# Conversational-ability extensions — audit

Date: 2026-12-20. Auditor: Clawdia, per
`YOBICHE-2026-12-20-CONVERSATIONAL-EXTENSIONS-AUDIT` (Jason
2026-12-20 04:38 CST). Design draft:
`2026-12-20-conversational-ability-extensions-design.md`.
Check date: 2026-12-22. **Audit only — nothing built; Jason
rules before any build.** Ground rules in the draft are
Jason's standing law and are not redesigned here: counters/
timestamps only, no content/private/Veil/free text; silence
is not a position; direction never contracted, per flank;
vanilla law; analytics never gated, disclosed in privacy
policy + Methodology before shipping; host own-rooms
aggregates only; Sex-room safety signals never repurposed;
degrade silently.

Grounded in current code including the statistics build
landed 2026-12-20 (exposure, reasons, order/dwell, room
aggregates, host statistics) and the docs audit same day.

## Verdict in one paragraph

Build one host-phone **room event ledger** (bounded,
in-memory, room-life only) fed by existing chokepoints —
floor intent, rating-envelope receipt, focus change, nudge
receipt, comment acceptance, highlight application, ghost
state — and derive most extensions from it. Steering audit
first (cheapest, lowest risk, mostly derivation over events
that already exist), with silence clocks and narrowed
airtime in the same first wave. Movement as live aggregate
only, no speaker/reason attribution in v1. Unasked
questions narrowed to agenda/nudge close-out. Repair as an
explicit control only. Affect proxy: **don't build as
designed** — its assumed substrate (heat/pulse room
signals) does not exist, and the only check-in in code is
the safety system that must stay firewalled. Aftermath:
defer; host-device-only if ever.

## What the statistics build gives us — and its soft spots

In place: always-on events stream with whitelist
(`collect.php`); topic/reason exposure with order, dwell,
latency, highlight/discussed/prompted counts; opt-out
survey carrying reason IDs (Veil-filtered, orphan IDs
dropped fail-closed) with append-only `survey_snapshots`;
host-reported `room_close` plus relay-observed room
aggregates (no room code, no seat IDs); cumulative host
statistics on the host device (`sx_host_stats`, own rooms
only); privacy/Methodology disclosure and a data
dictionary. That is the right shape to extend: aggregate
counters out, named material stays in the room.

Do not inherit: (1) `roomClose` fires only from host
`leaveRoom()`, always `completion: "left"`, duration
defaults to page-session age, `topics_focused` is step
index + 1, not topics focused — host stats inherit all
four errors; fix or bypass before building summaries on
them. (2) Exposure flush re-posts cumulative rows without
clearing, and reason "shown" fires per render — denominators
are soft. (3) `research_export.py` table dumps are row-level
(salted re-hashed UUIDs, longitudinal linkage intact) while
privacy text says aggregate-only publication; extensions
must not extend the row-level pattern. (4) Host stats are
cumulative-only, no per-room/per-skin/per-roster breakdown,
and die with the device profile.

## Draft assumptions that are wrong against current code

- **Hold-to-talk is identification + dictation, not a floor
  grant.** Pressing steals identification instantly (queue
  vestigial), release sends the dictated comment; anyone may
  speak/comment anytime. "Interruption count" would mostly
  count normal transfers. LiveKit voice has no speaking
  detection wired. Airtime can only be *identification* time
  plus comment counts.
- **Typed vs dictated comments are indistinguishable** — no
  source flag. One-line fix, but a change, not existing data.
- **Floor forwarding to MCP drops `seq`/`since`** — facilitator
  sees who holds, never how long or since when.
- **Heat and pulse are not room signals.** Heat is a
  per-profile compare setting, never synced into a room.
  There is no check-in pulse; the check-in that exists is
  the Scene Sentinel safety system — exactly what must not
  be repurposed. Extension 6 has almost no substrate.
- **Rating-change events do not exist.** Host overwrites
  `m.ratings[topicId]` on envelope receipt; no before/after,
  no receipt timestamp. Movement needs a new host-side diff.
- **Ghost confirm/dismiss counted only globally**, no topic.
  Per-topic clusters need new plumbing.
- **Stay/Next/Suggest has no history** — one vote per seat
  per focus, overwritten, no timestamps, and the tally is
  not in MCP `room_status` at all.
- **Agenda clock is conditional** (only when host starts the
  timer) and **the agenda mutates** — focusing an
  outside-agenda topic appends it, erasing the
  original-vs-visited baseline. Snapshot at room start.
- **Exploration suggestions are prompt text**, never logged;
  no "declined" event. **Participant-proposed topics don't
  exist** — `propose_topic` is facilitator-only; veto applies
  to facilitator proposals only.
- **Snapshots/roster thinner than implied**: append-only
  snapshots are server-side survey snapshots (opt-out,
  pseudonymous, host-inaccessible); roster is host-device
  preregistration with no stable group identity across rooms
  and no attendance history.
- **Facilitator live use is pull-only** on MCP (signals land
  at next `room_status`; nothing wakes the facilitator), and
  there are **two facilitator surfaces** — MCP `room_status`
  and host-device `roomStateForLlm`. Every live signal must
  land in both or it works for one facilitator kind only.
  Breakouts are separate bindings; subgroup signals never
  reach the whole-room host.

Cost scale: S ≈ ≤300 lines / 2–4 files, M ≈ 300–1000 /
4–8, L ≈ more, each including tests and disclosure text.

## Priority three

### 1. Airtime and floor — build narrowed, first wave (M)

Exists: claim/release arbitration on host phone with holder
`since`/expiry, steal semantics, Veiled holders anonymous,
broadcast, holder forwarded to MCP; comments carry
name/topic/timestamp. Missing: any history/aggregation,
typed-vs-dictated flag, `since` in MCP floor, never-spoken
set (derivable from admitted roster minus holders).

Privacy: speaking is public in-room, but a persistent
per-person balance is a new record about a person. Named
airtime stays in-room (facilitator + host, room life only);
close-out and research get distribution aggregates only
(max share, seats never identified, turn count), no names
or seat IDs. In a 3-person room "one seat never spoke"
identifies by elimination — suppress never-spoken naming
below ~5 admitted; never name a Veiled seat's silence.
Vanilla exposure negligible if kept topic-free.

Failure modes: identification time ≠ speaking time (holding
while thinking, speaking without holding, dictation
failures); steal-as-interruption mislabels transfer — call
it "transfers while held", never interruption; button-holding
gaming; facilitator quota-pressuring quiet seats turns
silence into a deficit — prompt text frames invitation,
never obligation.

**Recommendation:** identified-seconds, turns,
last-identified, never-identified (named only non-Veiled,
room ≥5), typed/dictated comment counts live; aggregates at
close. Drop "interruption count" as named.

### 2. Movement attribution — build narrowed, defer attribution (M–L)

Exists: shared-rating snapshot to facilitator with audience
labels and changed-topic deltas; host receives shared
envelopes (group/host opt-ins only; private/Veiled send
nothing — correctly); highlights with current/history sets;
focus with timestamp/source/seq; ghost counts. Missing:
before/after diff at receipt, receipt/highlight timestamps,
speaker history to correlate against, per-flank direction
across shapes (pole bags, give/receive, scalar, unrate —
absent-before is not zero; never averaged).

Privacy: highest of the priority three. A named rating
trajectory with timestamps is materially more sensitive
than the shared value people opted into. Host-audience
movement must never reach group/subgroup facilitators.
Sample is biased to sharers — "nobody moved" may mean
nobody shared. Always-on analytics carry only value-free
counters (counts by topic/flank/direction bucket), never
seat-level before/after; suppress small counts in anything
persisted ("three moved" in a four-person room is
near-identification). Vanilla exposure high: topic IDs +
skin in every record; Sex-topic movement must never surface
in a vanilla summary or unseparated cross-skin aggregate.

Failure modes: correlation sold as causation (five reasons
highlighted, two people spoke); facilitator herding/credit-
claiming; puck-wiggle gaming; movement toward the
facilitator's framing rewarded, principled stuckness
pathologised. Share-snapshot on admit creates apparent
movement; revocation deletes values; ghost-confirm vs
manual indistinguishable in the envelope; debounce
coalesces drags.

**Recommendation:** second wave, live aggregate only — "N
shared ratings changed on the current topic since focus /
since last highlight, per flank, direction counts", no seat
attribution beyond already-shared values, **no speaker/
reason attribution in v1**; host close-out per-topic moved
counts. Correlation, if ever, is research-only aggregate
with explicit window labelling, after ledger data shows
base rates.

### 3. Steering audit — build first (S–M)

Most substrate of any extension: MCP room record event log
(focus/reasons/config/ghost/proposed/breadcrumb/note/meta/
speech, timestamped with source and host decision, capped
500), `encounter_ledger` counts in `room_status`, agenda
add/remove/reorder, host focus moves with source, veto
decisions, server-clock pace events incl. manual goto,
proposed surfaced/vetoed counts, wandering visible as
focus skin ≠ room skin. Missing: derived summary (time per
topic from focus timestamps, coverage vs original agenda,
deviation trail), original-agenda snapshot, nudge tallies
in MCP + per-topic history, planned step windows outside
clock registration, host advance/back/jump distinction.

Privacy lowest of the eight — facilitator/host conduct.
Vanilla medium: a summary listing wandered-to Sex topics is
fine in the Sex room, must be impossible to render for a
vanilla room; carry skin per topic, filter at emission.
Failure modes: deviation ≠ steering — meandering is the
design ("pacing guide, not a script"), so report deviation
neutrally or facilitators learn to march the agenda;
500-event cap truncates long rooms (note truncation);
pending vs approved conflated; show_topic spam gaming
coverage.

**Recommendation:** build first — derivation over existing
events plus agenda snapshot and nudge-tally capture. Also
the cheapest proof of the ledger pattern.

## Remaining five

### 4. Silence timing — build narrowed, with the ledger (S on ledger)

Exists: focus timestamps, agenda elapsed, comment
timestamps, floor `since`, solo exposure latency. Missing:
first-*visible*-response detection (shared rating, comment,
floor claim, nudge — receipt currently untimestamped), tick
machinery, facilitator wake-up (doesn't exist).
Privacy low–medium, per-topic timing only. Failure modes:
private raters invisible, so "silence" often means
"responded privately"; thinking vs technical trouble vs
breakout absence indistinguishable; facilitator filling
thinking silences. **Recommendation:** two neutral elapsed
counters live (since focus, since last visible response),
first-visible-response latency per focus in close-out
aggregates. Never label a topic "dead".

### 5. Repair signals — explicit control only (M)

Exists: Signal Steward (explicit, consent-scoped),
help-request comments, global ghost dismiss counts,
highlight history sets, focus history. Missing:
clarification control, per-topic ghost dismissal,
re-highlight counts/timestamps, revisit counts. A proper
explicit control is a new sealed signal (relay whitelist +
host tally + MCP forward + prompt); reusing comments with a
magic prefix mixes content and counters — don't. Privacy:
explicit is consent-clean, named-vs-anonymous sender's
choice, Veiled always anonymous; inferred clusters leak
private-ghost existence in small rooms. Failure modes:
dismiss means "inference wrong", not "confused";
re-highlight means emphasis; revisits are often productive.
**Recommendation:** explicit "say that again / I'm lost"
aggregate counter + revisit counts; defer inferred
clustering.

### 6. Affect proxy — don't build as designed

Heat/pulse/check-in room signals do not exist (above); pace
nudges are current-focus only. A real version is a new
self-report control — a product feature, not an
aggregation. Highest mislabelling risk of the eight;
inferring emotion from velocity/pace contradicts "never
name an emotion" in spirit. Safety signals stay firewalled,
no shared code path. **Recommendation:** don't. If Jason
wants the barometer, commission an explicit aggregate-only
self-reported pulse separately (M). Pace-vote history
belongs in steering, labelled pace, not affect.

### 7. Unasked questions — build narrowed (S–M)

Exists: proposed topics with surfaced/vetoed counts/IDs,
agenda-vs-focus diff computable host-side, nudge
suggestions (current tally), Find with suggest-to-facilitator.
Missing: original-agenda snapshot, nudge suggestion history,
exploration-suggestion offered/declined (doesn't exist),
participant-proposed topics (don't exist),
search-without-rating (Find is local/private — tracking it
converts private exploration into surveillance; solo
exposure already covers shown-vs-rated). Privacy medium:
avoidance patterns sensitive; veto material host-only, and
a vetoed topic must never be resurfaced by the facilitator
(that overrides the host); proposed names are free text —
counters/IDs only in persisted aggregates. Vanilla critical
at resurface time. Failure modes: skipped ≠ avoided (time
ran out); shaming a group for its road-not-taken.
**Recommendation:** pre-close facilitator list + host
close-out of agenda-topics-never-focused and
nudge-suggested-never-focused; vetoed count only, never
resurfaced. Skip search and suggestion-declined tracking.

### 8. Aftermath and retention — defer (M host-only, L server)

Exists: preregistered group/roster on host device,
per-person conversation history (local, partner-keyed,
stripped on share — by design not group data), server
survey snapshots (opt-out drift substrate, host-inaccessible),
return-interval buckets, cumulative host stats; rooms/relay
expire. Missing: stable group identity, attendance history,
guest-to-member conversion, cadence, host-visible drift.
Server-side identity creates the longitudinal linkage the
architecture deliberately avoids. Privacy highest of the
eight — roster attendance over time, especially Sex-room
attendance, is sensitive in itself; cross-group linkage
must stay impossible; small groups re-identify trivially;
a roster used across skins must not surface Sex-session
attendance in a vanilla context. **Recommendation:** defer.
If built, host-device-only per-roster session log (date,
size, returning-seat count, topics-focused count), no
server store, no named drift. Research retention stays with
return-interval + survey snapshots under opt-out/suppression.

## Sequencing

1. **Foundation ledger + steering (3) + silence clocks (4)
   + narrowed airtime (1)** — one build, derivation-heavy,
   lowest privacy risk, immediate facilitator/host value.
   Fix/bypass the statistics room-close duration/topics
   errors in the same pass.
2. **Unasked close-out (7)** — small derivation on the ledger.
3. **Movement aggregate (2)** — after ledger data exists to
   sanity-check counts; no attribution v1.
4. **Repair explicit control (5)** — new signal path, own
   landing.
5. **Aftermath local log (8)** — only if Jason wants
   host-device group memory.
6. **Affect proxy (6)** — don't; explicit pulse only as a
   separately commissioned feature.

Every landing: privacy + Methodology updated before it
ships; aggregate-only persistence with small-count
suppression; Veiled/private excluded by construction (host
phone is the enforcement point); silent degradation with no
voice/facilitator/solo room; both facilitator surfaces
(`room_status`, `roomStateForLlm`) updated together; every
topic-ID emission carries skin and passes existing vanilla
checks.

## Timing

| Step | Time |
|---|---|
| Design draft + statistics-build code grounding (read-only) | ~4.5 min |
| Audit synthesis + this report | ~10 min |
| Builds | none — audit only, Jason rules first |
