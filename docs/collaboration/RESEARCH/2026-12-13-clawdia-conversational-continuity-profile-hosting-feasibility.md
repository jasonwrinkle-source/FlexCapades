# Conversational continuity and profile hosting — feasibility study

- **Author:** Clawdia
- **Date:** 2026-12-13
- **Commission:** `CHATTERINE-2026-12-13-ENCOUNTER-CONTINUITY-FEASIBILITY`
  (owner-authorized, with two owner refinements the same day: prefer compact
  encounter history inside the profile/sync card; audit existing Steward-room
  hosting before proposing new infrastructure)
- **Status:** Feasibility only. No implementation, deployment, paid
  infrastructure, or change to existing sharing defaults is authorized or
  proposed as a build order. Owner decisions are flagged, not pre-decided.
- **Evidence base:** fresh clone of FlexCapades main at `93ea425`
  (2026-12-13), read as text; sizes measured by parsing the 430 sample
  payloads in `app/data/skins/*.json` and simulating the coded encodings.
  Runtime behaviour was not exercised; where a claim rests on code reading
  alone, it says so. Deployed-vs-repo parity is unverified throughout.

## 0. Summary

**Server storage is not necessary for conversational continuity, and the
existing Steward room provides no hosting to reuse — because there is no
hosted room.** The room is a single-browser, single-device card; its only
persistence is an opt-in transcript in that browser's localStorage. The one
server write endpoint in the whole system is the anonymous survey collector,
which is a cautionary precedent (unauthenticated, indefinite retention), not
a foundation.

The feasible centre of gravity is the owner's stated preference, and the
numbers support it: a **compact, bounded exposure record inside the profile**
costs roughly 2–4 KB capped per skin, travels in the profile file and the
sync-card front PNG without strain, and needs no accounts, no identity
system, and no new trust surface. It does **not** fit the sync-card back QR
codes — but neither do stance-skin ratings today (see §2.3, a pre-existing
defect this study surfaced). Reference cards and hosting become necessary
only under conditions named with measurable thresholds in §6, none of which
hold today.

Recommendation (§7): local-first exposure record in the profile, carried by
file/front-PNG sync, with encounter summaries returning through the existing
paste-back confirm pattern; user-owned remote storage as the optional
cross-device layer if Jason wants one; no central hosting. This also honours
the standing 2026-11-30 ruling that profile continuity is wanted as a
separate, explicitly participant-controlled mechanism, not riding on the key
broker.

## 1. What exists today

### 1.1 Profiles are local, per-origin, and already portable

Profiles live in memory and persist only via "remember profiles" (default on,
per origin) to localStorage; each skin is its own origin, so storage is
partitioned per skin (`app/js/modules/09-profile-storage.js:5-11,928-936`;
`app/js/skin-loader.js:523-541`). One serializer
(`sxSerializeProfileOut`, `app/js/modules/05c-share-qr.js:540-683`) serves
local save, export, share, and sync card. There are no accounts and no server
profile store. Portability today is user-carried: `.CapadesIO` file,
PNG/SVG/PDF with embedded payload, QR, share-link hash.

Measured sizes (430 sample payloads, 25–382 ratings, median 72): minified
JSON median 17.6 KB; ratings map mean ≈181 B/entry across geometries
(stance advocacy/receptivity flanks ≈234 B, give/receive ≈33 B, bare number
≈11 B); deflate ≈25% of minified ratings JSON. Real exports add
`topicNames` ≈36 B/topic and pretty-printing ≈1.5×. A full single-skin
profile (largest skin 370 topics) is therefore on the order of 70–90 KB
minified, ~20 KB deflated, before photos. Photos can dominate everything
else and are already excluded from sync cards.

Two compatibility facts matter for any new field:

- **Unknown top-level fields are dropped on import**, not preserved
  (`app/js/modules/06c1-profile-ingest.js:1226-1234`). A new exposure field
  added by a newer build would silently vanish on a roundtrip through an
  older build. Unknown *topic keys* inside known sections are the exception:
  parked in `droppedKeys`, reported, re-exported.
- Version gates are strict: profile writes v17, accepts v16/v17, rejects
  v18+ (`app/js/modules/06d-profile-sheet.js:421-427`). Any continuity field
  must either ride inside v17 as an optional known field (older builds drop
  it — graceful but lossy) or force a version bump that older builds refuse
  outright. That is an owner decision (§8).

### 1.2 No encounter memory exists

No encounter, exposure, fatigue, or per-topic history record exists in the
profile, its serialization, or topic selection. Selection is a deterministic
funnel — operation adapters produce scored established/curious lists,
`sxEncounterPlan` budgets them by score (`app/js/modules/05b2-scribe-prompts.js:164-200`)
— with no memory of prior encounters. The nearest persistent signals are
profile-state, not encounter-state: ratings, favorite/tried/fantasy flags,
confirmed reason weights (session-only today; not serialized, lost on
reload as far as code shows), and Map Talk's "settled" ordering. Repeated
encounters with unchanged ratings therefore re-derive the same plan and
re-ask the same topics: the problem the commission names is real and
currently unmitigated.

### 1.3 The sync card, honestly

Two artifacts. The **front PNG** embeds the full profile envelope in a PNG
text chunk, effectively uncompressed and practically unbounded at profile
scale, byte-verified on save. The **back QR codes** carry a compact encoding
(deflate + Base45, chunked, CRC-checked, all-parts-required) with a ceiling
of roughly 1.1–2.0 KB deflated across 2–5 codes.

**Pre-existing defect found by this study:** the compact encoder only
includes entries with numeric give/receive
(`app/js/modules/06c0-sync-card.js:549`). Stance advocacy/receptivity,
pole-keyed, line, and bare-number entries are excluded — simulated over the
sample corpus, only 16.6% of rating entries survive; the median stance-skin
sample keeps **zero** ratings in the back-QR payload. The front PNG retains
everything; the back QRs, QR sheet, and PDF scan codes carry little or
nothing of a stance profile. Code-derived, not runtime-tested; flagged for
verification and separate handling. It matters here because any plan that
puts encounter history "in the sync card" must say *which* artifact: front
PNG and file, yes; back QR, no — the back QR cannot carry even today's
ratings for most skins.

### 1.4 Steward rooms host nothing

Audited as the owner refinement asked. There is no hosted or multi-device
room: no join code, QR join, link, WebSocket, or peer transport anywhere in
the app. The room is a card in Scene Sentinel on one device; participants
are whoever is physically present, speaking through one textarea with a
"Speaking as" dropdown; confirmations are self-attested checkboxes, not
identity-bound. Persistence is memory-only by default; with every named
participant's agreement, the transcript (≤200 turns) saves to that browser's
localStorage under a context hash, with **no expiry** until manually stopped,
retracted, or context-mismatched. Nothing revokes data already sent to an AI
provider or pasted into an external chat; the pasteable room export is a
bearer artifact holding names, positions, and match data.

Encounter results return to participants through four same-device mechanisms,
of which the load-bearing precedent is **paste-back predicted ratings**:
parsed fail-closed, parked in memory, confirmed per item on the Hot List,
only then written to the local profile. That pattern — propose, confirm,
record — is exactly the shape an encounter-summary return path needs, and it
already exists.

Conclusion on the refinement's premise: room-scoped hosting cannot be reused
for continuity because it does not exist. If multi-device live rooms are
ever built, an ephemeral room relay becomes a candidate (§5.5); today there
is nothing to extend.

### 1.5 The only server storage, and the broker

The complete server-side inventory is small. `collect.php` is the sole write
endpoint: anonymous survey ratings, funnel events, and unmapped terms into
SQLite outside the site tree. It has **no authentication** (a self-chosen
UUID; knowing a profile UUID suffices to overwrite its survey row), CORS as
its only origin control, and **indefinite retention** — the only DELETE is
duplicate cleanup. Read-only aggregate endpoints and a visitor counter sit
beside it. This proves PHP+SQLite runs on the current Hostinger hosting at
zero marginal infrastructure cost; it also proves the current server data
posture would be unacceptable for identified encounter history without a
ground-up redesign of auth, retention, and deletion.

The BYOK broker (`ai-keys.capades.io`) is client-side only: a static page
whose JS holds keys, settings, and a 500-entry usage log (origin/time/
provider/model, no content) in its own origin's localStorage, performs
provider calls itself, and returns results only — never keys. Prompts transit
the user's browser to the provider, not a Capades server. There is no broker
server to hold profiles, and the 2026-11-30 ruling already settled that
continuity must not ride on it anyway.

### 1.6 Privacy and Veil as built

Sharing is per note string, private by default; private strings never travel
on share paths, and note helpers fail closed. Veil is both display filtering
and egress redaction in the serializers — Veiled topics are stripped from
share payloads — but application in AI prompt assembly is uneven: Map Talk
and Steward note collection are share- and Veil-filtered fail-closed, while
pair/group match data and Setter negotiation data name limits and clashes
without a Veil filter. Several fail-open fallbacks exist (missing predicate
treated as pass). Any continuity record inherits this landscape: it must be
designed to the fail-closed standard of the best existing paths, not the
average. Reason weights are the cautionary tale — a timestamped per-topic
record that was never added to the serializer or the delete field list, so
it neither travels nor is deleted with the profile. A continuity record must
be on both lists from day one.

## 2. The problem, precisely

Two distinct continuities are being asked for, and they have different
owners:

1. **Shared encounter continuity** — this pair/group, meeting again, should
   not re-tread the same ground at the same depth. The record is inherently
   relational: it says these people explored these topics together.
2. **Individual topic fatigue** — one person, across partners and solo
   talks, tires of topics they have covered repeatedly, whoever with. The
   record is personal and partner-blind.

Conflating them creates the worst privacy shape: a personal record that
names partners, or a shared record one party can unilaterally edit. The
design below keeps them separate: fatigue is computed from a personal,
partner-blind exposure record; shared continuity is derived at encounter
time from the participants' own records plus what they choose to disclose,
never stored as a joint asset either party owns.

Three distinctions the record must preserve:

- **Generated vs explored.** A Scribe illustration mentioning a topic is not
  the participant exploring it. Exposure should record only topics actually
  taken up: confirmed in a Steward room, answered in Map Talk/interview,
  or explicitly marked covered. Counting generated mentions would fatigue
  topics nobody discussed and leak prompt contents into the record.
- **Deliberate revisit vs repetition.** User-selected topics already bypass
  plan fill today (`selectedIds`, exact scope); fatigue must demote, never
  forbid, and explicit selection must always win.
- **Operation independence.** Fatigue is a property of the person and topic,
  not of ⋈/⊖/⊙. It belongs at the plan layer as a score adjustment after
  the operation adapters — one ranking point (`05b2:179`) — not inside the
  pair engine, whose cache key and independence constraints (feud purity,
  straight-register independence) would be violated by a history input. Note
  ⊙/⊖ adapters currently ignore heat/veil settings; a plan-layer adjustment
  covers all operations uniformly, which adapter-layer placement would not.
  Map Talk and Setter negotiation data bypass the plan layer and would need
  their own application point if Jason wants fatigue there too (§8).

## 3. Record design: compact exposure summary

### 3.1 Shape

Per profile, per skin (profiles are already per-skin), an optional field:

```
exposure: {
  v: 1,
  topics: { <topicId>: { n: <count>, last: <epoch-day>, w: <decayed weight> } },
  encounters: [ { d: <epoch-day>, op: <operation>, topics: [<topicId>…] } ]  // optional, bounded
}
```

The per-topic summary is the load-bearing part; the encounter list is
optional archival detail. No partner identities, no note text, no ratings
copies, no transcripts. Pole/reason-level exposure (which poles/reasons were
actually voiced) is representable by extending the topic entry with pole
keys, at roughly 2–3× the size; whether fatigue should be topic-level or
pole-level is an owner decision (§8) — topic-level is sufficient for
selection demotion and far more private.

Decay: weight halves every H days (H an owner-tunable constant, 30–90 days
plausible); selection demotion is a bounded multiplier on plan score, e.g.
score × (1 − k·min(1, w)) with k ≤ 0.5, so a fatigued topic sinks but a
strong match still surfaces. Reset: per-topic and whole-record reset in the
profile UI, plus the existing profile delete must erase it.

### 3.2 Size, measured against the real formats

Per-topic entry as JSON: `"xqu0053":{"n":3,"last":20440,"w":1.7}` ≈ 38 B;
with short keys and day-epoch integers, ≈30 B. A skin has 29–370 topics; a
person who has covered every topic of the largest skin carries
370 × 30 B ≈ **11 KB** worst case, and a realistic covered set (50–150
topics) is **1.5–4.5 KB**. Deflated at the measured ~0.25 ratio: under
3 KB worst case, ~1 KB realistic. Against a median profile of 17.6 KB
minified, that is a 10–25% increase — noticeable, not structural.

Encounter list, if kept: 20 topic IDs + date + operation ≈ 220 B JSON,
~70 B deflated. Weekly encounters for a year: 52 × 220 B ≈ 11 KB raw,
~3.6 KB deflated, growing unboundedly unless capped. Cap it (e.g. last 50
encounters or 12 months, whichever first) and it stays ≈11 KB raw forever;
the per-topic summary already carries the fatigue signal, so the list is
purely for human review ("what did we cover in March?") and can be dropped
entirely without functional loss.

Transport check:

| Carrier | Capacity | Exposure summary fits? |
|---|---|---|
| Profile file (.CapadesIO) | practical MBs | Yes, trivially |
| Sync-card front PNG embed | practical MBs, uncompressed | Yes |
| QR sheet (99 chunks × 700 chars) | ~69k encoded chars | Yes, with ratings |
| Sync-card back QR (2–5 codes) | ~1.1–2.0 KB deflated total | **No** — ratings alone exceed it on stance skins today |
| Share-link hash | refused when oversize | No, beyond small profiles |
| localStorage | ~5 MB/origin typical | Yes; dozens of profiles fit |

### 3.3 Roundtrip and backward compatibility

Because unknown fields are dropped on import (§1.1), an exposure field in a
v17 profile survives only between builds that know it. Three postures:
(a) accept lossy downgrade — old build strips history, ratings intact;
(b) park it in `droppedKeys`-style preservation so unknown-but-carried data
roundtrips; (c) version bump to v18, which old builds refuse entirely —
protects the record, breaks profile exchange with anyone un-updated.
(a) is the only posture that never breaks exchange; (b) is strictly better
if the preservation mechanism is generalized, at small code cost. Owner
decision (§8). Merge semantics on import also need a rule: importing your
own newer profile over an older local copy should merge exposure by
max-count/latest-date per topic, never silently rewind it; importing
someone else's profile must never merge their exposure into yours.

## 4. Summaries and transcripts: rejected as the record

Full transcripts are 200 turns × up to 4,000 chars in the room cap — up to
800 KB per encounter worst case, realistically tens of KB — and they contain
exactly what must not accumulate: partner names, private disclosures,
provider-bound text. Summaries are smaller but still prose about people,
still partner-identifying, and useless to a deterministic selector without
another model pass. Both fail the privacy test and the size test; neither is
needed. The compact exposure record captures the only signal selection can
use. If Jason wants human-readable encounter receipts, the existing
discovery-receipt text and guide-revision flow already produce them as
user-carried artifacts; they should stay artifacts, not become stored state.

## 5. Hosting options, honestly

### 5.1 Local-only, in-profile (baseline)

Record lives in the profile, travels by file/front-PNG/QR-sheet, syncs when
the user syncs. Privacy: no new surface; exposure never leaves devices the
profile already reaches — but note it *does* travel with every share unless
excluded, so the serializer must treat it like notes: excluded from subset/
blind shares by default, included only in full-profile transfer (§8).
Offline: perfect. Revocation: delete the profile or reset the record;
already-shared copies cannot be recalled (true of profiles today).
Cross-device: only as good as the user's file discipline — the known
file-juggling cost. Cost: zero infrastructure, zero recurring.

### 5.2 Sync-card-carried

Same record, card as carrier. Front PNG: works today at any realistic size.
Back QR: does not work, for ratings or history, until the compact encoder
learns stance geometries — a separate fix with its own size reckoning
(stance entries are ~7× give/receive entries; a 100-topic stance profile
deflates to roughly 6 KB, still 3–5× the back-QR ceiling). Even fixed, back
QR would need to choose between ratings and history. Reference cards (QR
pointing at a hosted record) convert the card into a bearer credential:
whoever photographs it owns the history, revocation requires server state,
and offline use dies. Not recommended.

### 5.3 Broker-held

Ruled out twice over: Jason's 2026-11-30 ruling (continuity separate,
participant-controlled, not riding the broker) and architecture (the broker
has no server; "broker-held" means building server storage and attaching it
to the one component whose trust property is holding nothing). The broker
must not silently become a central rating store; making it one loudly is
still the wrong shape.

### 5.4 Centralized server hosting

Accounts or bearer tokens, a database of profiles/history, auth, backups,
abuse handling, deletion compliance, breach liability for the most sensitive
dataset imaginable — identified sexual/relational preference histories. The
collect.php precedent shows the marginal hosting cost is near zero and the
trust cost is everything: today the honest claim is "your profiles never
leave your device except files you carry"; central hosting retires that
claim permanently, for a fatigue-demotion feature. Storage/bandwidth at any
plausible scale is trivial (§6); the real costs are operational and
reputational. Not recommended; would need explicit owner decision to change
the product's privacy posture, plus legal review this study does not attempt.

### 5.5 User-owned remote storage (hybrid)

The participant points the app at storage they own — a file in their cloud
drive, a WebDAV endpoint, a private repo — and the app reads/writes the
profile (or just the exposure record) there, encrypted client-side with a
user-held key if desired. This is the only remote option consistent with
ruling #8's "explicit participant-controlled mechanism": cross-device
continuity without Capades holding anything. Costs: per-provider integration
surface, credential handling in-browser, conflict resolution when two
devices write. Feasible as a later layer; not needed for fatigue to work.

### 5.6 Ephemeral room relay (future, conditional)

If multi-device live Steward rooms are ever built, a room-scoped relay
holding snapshots for the room's lifetime — deleted at close, summaries
returned via paste-back confirm into each participant's own profile — would
serve shared continuity without durable server copies. It is not buildable
as an extension of anything current (§1.4) and should be evaluated only
inside a multi-device-room commission, not this one.

## 6. Costs and thresholds

Storage arithmetic, explicit assumptions: exposure summary 4 KB/profile
realistic, 11 KB worst; full profile 25 KB; encounters weekly.

| Scale | Stored (history only) | Stored (full profiles) | Bandwidth/mo* |
|---|---|---|---|
| 100 users | 0.4 MB | 2.5 MB | ~10 MB |
| 10,000 users | 40 MB | 250 MB | ~1 GB |
| 100,000 users | 400 MB | 2.5 GB | ~10 GB |

*One sync up + down per encounter, 4 encounters/month, history-only payload.
Backups multiply stored size ~3×. At every scale this fits inside the
existing Hostinger plan's disk/bandwidth envelope with room to spare — which
is precisely why cost must not drive the decision: the binding constraints
are auth, abuse, deletion, breach impact, and support, all of which scale
with users, not bytes. Operational overhead for central hosting is
realistically several hours/month minimum (patching, backup verification,
abuse/deletion requests, incident readiness) plus one-time build of auth +
encryption-at-rest + audit; local-first overhead is zero.

**Measurable thresholds at which hosting or reference cards become
necessary** — none currently met:

1. Exposure summary exceeds ~50 KB/profile (would require pole/reason-level
   records across many skins in one profile — profiles are per-skin, so
   this needs a design change first).
2. Back-QR-only exchange becomes a requirement (it cannot carry stance
   ratings today; history is not the binding constraint).
3. Multi-device live rooms ship (then §5.6, ephemeral only).
4. Users demonstrably lose profiles to device loss at a rate file export
   doesn't solve — a product-evidence threshold, not a technical one; the
   remedy is §5.5 before §5.4.

## 7. Recommendation

1. **Build the compact per-topic exposure summary inside the profile**
   (§3), partner-blind, generated-vs-explored distinguished, decay + reset,
   demotion-only at the plan layer, explicit selection always wins.
2. **Carry it by file, front-PNG sync card, and QR sheet.** Exclude it from
   subset/blind shares by default; include in full-profile transfer only
   under the same opt-in as profile info. Do not put it in back-QR compact
   payloads.
3. **Return encounter summaries through the existing paste-back confirm
   pattern** — the room/Map Talk proposes covered topics, each participant
   confirms into their own profile. No permanent server copy at any point.
4. **No central hosting, no broker storage, no reference cards.** Revisit
   user-owned remote storage (§5.5) only if cross-device loss becomes the
   evidenced problem.
5. **Separately**, verify and fix the compact-QR stance-rating loss (§1.3);
   it is a live defect in an existing feature, independent of this study.

Migration path: optional field in v17 with lossy-downgrade posture (§3.3a)
or generalized unknown-field preservation (b); serializer + delete-list +
export-disclosure updates in the same change; selection demotion behind the
same settings surface as heat/veil; no change to sharing defaults.

## 8. Owner decisions required (not pre-decided)

1. Fatigue granularity: topic-level (recommended) vs pole/reason-level.
2. Decay half-life and demotion strength cap; whether fatigue applies in
   Map Talk and Setter negotiation, or plan-layer encounters only.
3. What counts as explored: Steward-confirmed topics, Map Talk answers,
   interview answers, manual mark — which sources write exposure.
4. Share posture: exposure excluded from all shares, or included in
   full-profile transfer under profile-info opt-in.
5. Compatibility posture: lossy downgrade vs preserved-unknown vs v18 bump.
6. Encounter list kept (capped) for human review, or summary only.
7. Whether shared continuity may ever name partners (this study recommends
   never), and whether a participant may disclose their fatigue state to a
   partner's planner or only their own.
8. User-owned remote storage: commission later, or close the question.
9. The compact-QR stance defect: fix priority and whether back-QR remains a
   supported carrier for stance skins at all.

## 9. Risks and unknowns

- Deployed code may differ from this clone; the compact-QR finding and
  fail-open Veil fallbacks need runtime verification before acting on them.
- Real user profile sizes/photos unknown; estimates rest on sample payloads.
- localStorage eviction (browser storage pressure, Safari ITP) can silently
  drop remembered profiles today; an exposure record inherits that risk,
  which file export mitigates and hosting would not be needed to fix.
- Exposure data is inference-sensitive even partner-blind: topic coverage
  over time reveals interests. Treat as private by default everywhere.
- Legal/regulatory analysis of any hosting option is out of scope here and
  would be required before §5.4 could even be considered.
