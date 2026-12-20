# Shared canonical topics — independent feasibility review (Clawdia)

Date 2026-12-06. Review of `docs/collaboration/RESEARCH/2026-12-06-chatterine-shared-canonical-topics-feasibility.md`
(assignment `CHATTERINE-2026-12-06-SHARED-TOPIC-FEASIBILITY`). Research/design only; no runtime
implementation, migration, merge, or deploy authorized or performed. Static trace of fresh main;
Cast Builder Evaluate is not on main yet (isolated branch, merge pending), so its trace is from the
filed design/gate reports, not main code.

**Cost gate (owner, via `CHATTERINE-2026-12-06-SHARED-TOPIC-COST-GATE`):** engineering
investment in #88 pauses pending YoBiche's verified semantic count. This review was already
complete when the gate landed, so it is filed as existing findings only. No prototype or
implementation; if the count shows only a handful of redundant ratings across >1,000 topics,
the recommendation is to abandon the feature. Ordinary taxonomy synthesis continues.

## Verdict

**Agree: conditionally feasible, one canonical rating identity with multiple skin placements.**
The contract in the research doc is sound. Three corrections sharpen it:

1. **The proposed Bio/Chem pilot crosses meters.** Bio's meter is `perspective`, Chem's is
   `understanding` (skin JSON `meter` field). A shared question rated under two meters is not one
   construct. Pilot in a same-meter pair instead: Chem + Matter (both `understanding`), or
   Tech + Simul (both `stance`). Science-practice fits Chem/Matter.
2. **There are no existing exact duplicates to share.** Across 25 skins / 1,863 topics, zero
   questions match exactly (case-insensitive full-string). So phase one is necessarily *new*
   shared questions or semantic-audit-certified equivalences — never a mechanical dedup of
   existing topics. This confirms the doc's new-question pilot and makes YoBiche's semantic
   audit the gating artifact for any existing-topic sharing.
3. **Cross-origin is the hard boundary, not identity.** Skins are separate subdomains
   (`<prefix>.capades.io`, `app/js/skin-catalog.js`), so `localStorage` profile storage
   (`sexcapades_2x_remembered_profiles`, `09-profile-storage.js`) is per-origin. The same person
   rating on bio.* and chem.* has two unrelated local stores today. `?skin=` switching is
   same-origin only. Any "rate once, appears in both skins" promise across subdomains needs a
   cross-origin mechanism that does not exist for ratings.

## Trace findings

### Identity
- Profiles already carry a durable `profileUuid`: minted on creation, preserved on ingest when
  well-formed (`06c1-profile-ingest.js`), emitted in every serialized export (`05c-share-qr.js`
  `sxSerializeProfileOut`). It is a usable person/profile key for a canonical store — but it is
  also already a correlation identifier in shared payloads, so keying canonical ratings by it
  must not widen where it travels.
- Nothing links the same profile across origins automatically; linkage happens only by explicit
  export/import. Never link by display name (doc is right); imported participants, archetypes/
  samples, and personas stay distinct records keyed by their own uuids.
- Session state is a set of parallel per-profile maps (`02j-profile-state.js`): ratings,
  annotations, fantasyOnly, alreadyTried, notes + noteShared flags, importedChildren, veils,
  droppedKeys, etc., all keyed by local topic ID. A canonical rating therefore has *side maps*
  that must canonicalize too, or annotations/notes/limits will fork per placement while the
  rating itself is shared — the worst of both.

### Storage and origins
- One versioned localStorage payload per origin (`PROFILE_STORAGE_VERSION = 8`; newer payloads
  left alone by older readers — good forward-compat precedent). A canonical store can ride this
  payload same-origin; cross-origin it cannot.
- The AI-key broker (`ai-keys.capades.io`, iframe + postMessage, `10b-ai-byok-core.js`) is the
  only cross-origin trusted-storage precedent. It holds keys and narration settings, performs
  calls itself, and returns results only. Extending that pattern to ratings would put
  participants' stance data in a central origin readable by every skin — a substantive privacy
  and trust decision for Jason, not an engineering default. Do not assume it.
- Alternatives in order of increasing commitment: (a) same-origin pilot only (`?skin=` or one
  host serving both placements); (b) explicit export/import carries canonical ratings (already
  works via profileUuid + serializer, once codecs know canonical IDs); (c) broker-style shared
  origin — owner decision, separate design.

### Codecs
- `sxSerializeProfileOut` is the single egress chokepoint for profile data (full export, filtered
  export, share payload, Sync Card, local save with `includePrivate`). It rewrites slug keys to
  canonical topic IDs, Veil-filters allowed IDs on every non-local path, and strips private
  notes. This is the right seam: resolve canonical identity *before* this filter, emit only
  active-scope local placements. One seam to fix beats auditing every caller.
- But the payload carries many local-ID-keyed maps (ratings, ratingSources, annotations,
  fantasyOnly, alreadyTried, notes, importedChildren, lists, topicNames, importAttention).
  Canonicalization must cover all of them or none leak/fork.
- Ingest drops keys outside the active skin's topic set, loudly (`droppedKeys`, named in a
  dialog). Consequence: a canonical ID emitted raw would be dropped by current readers, and a
  placement ID for skin B imported into skin A is dropped today. Legacy readers must receive
  projected local keys only; canonical IDs in payloads need a versioned, additive field old
  loaders ignore (the `taxonomyVersion`/`topicNames` precedent), never a replacement key space.
- Share token/QR codecs (`SCP2J:`/`SCP3:`, base45/deflate) carry the serialized profile; they
  inherit whatever the serializer emits. No separate canonical handling if the seam holds.

### Comparison and Cast Builder
- Pair/group compute indexes topics by local ID (`topicsById`, `05b1-sync-compute.js`) and
  aggregates weighted contributions with denominators over the considered set. Two placements of
  one construct in one comparison scope would double-count numerator and denominator unless
  canonicalized/deduplicated *before* pair compute. Within one skin this is avoidable by
  validator (one placement per canonical ID per skin); across a union scope it needs the dedup
  step the doc specifies.
- Rarity/kinkiness weighting uses per-topic popularity; a shared construct must contribute once
  with one popularity figure, not one per placement. Population statistics must not transfer
  across skins' populations (doc is right).
- Cast Builder Evaluate (branch, not main) already enforces Veil-scoped, subject-authorized,
  taxonomy-only canonical metadata and dedupes explicit topic IDs. A canonical placement must
  enter its candidate scope once; its existing dedupe-by-ID helps only if placements resolve to
  one ID before scope construction. Re-verify against the merged Cast code when it lands.
- Archetype/sample ratings live in skin JSON keyed by local IDs; a shared topic needs sample
  ratings authored once canonically and materialized per placement at build time, or samples
  will drift. Historical snapshots keep original IDs/definitions; no rewriting.

### Egress inventory (all must resolve canonical identity first, then apply existing policy)
1. Serializer paths: export file, share link/QR, Sync Card, PNG-embedded profile, PDF/SVG
   renderers (`06a-export-renderers.js`, `06c0-sync-card.js`, `06d-profile-sheet.js` callers).
2. Scribe / Scene Setter AI prompts — Veil-filtered per local ID today (`05b-scribe.js`,
   `05d-scene-setter.js`); a Veiled canonical rating must not surface via its other placement's
   label, score, coverage count, or topic selection.
3. Survey/collector (`SX_COLLECT_URL` POST in `02a-taxonomy-models.js`; completion stats fetch in
   `05a-sync-engine.js`) — count a canonical construct once, in the active skin's population
   only; anonymous-survey exclusions unchanged.
4. Scene Sentinel / BLE watch link (`scene-sentinel/02-watch-link.js`) — RATE values leave by
   radio; canonical topics in a session must not chirp a rating the active scope hides.
5. Cached/derived outputs: projection annotations, profile-about lists, comparison dials —
   recompute from canonical resolution, never cache per-placement copies that outlive a Veil
   change.

## Minimal isolated pilot (design only; needs owner authorization to build)

- **Stage 0 (paper):** registry schema `(skin, localTopicId) -> (canonicalId, semanticVersion)`;
  canonical definition owns question, pole keys/order, widget, meter, schema; placement owns
  category/glyph/layout. Validator rules: same meter, same geometry, one placement per skin,
  no unresolved references. YoBiche semantic audit certifies the pilot question's equivalence
  across contexts (see coordination entry in her inbox).
- **Stage 1 (synthetic, same-origin, isolated branch):** one *new* open-science-data question,
  trilinear-line, placed in Chem + Matter (both `understanding`), build-time materialized into
  both skin documents from one canonical definition. Canonical rating store keyed
  `profileUuid + canonicalId + semanticVersion` inside the existing versioned local payload;
  legacy consumers see projected local keys. Synthetic profiles only; no live migration; no
  cross-origin claim. Tests: edit in A visible in B and reverse (same origin), unknown vs zero
  vs neutral distinct, both flanks/intensity preserved, delete propagates without resurrection,
  distinct personas isolated, Veiled placement leaks through no egress path above, comparison
  and Cast scope count it once, old export/import round-trips, rollback restores originals.
- **Stage 2 (only after owner authorization):** decide the cross-origin question explicitly —
  same-origin-only product, export/import carriage, or broker-style shared origin. This is the
  real product decision; everything before it is reversible.
- **Stage 3:** migration of existing topics only per semantic-audit-certified exact equivalences,
  conflicts preserved unresolved, no averaging, no last-write-wins (doc's rules stand).

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Cross-origin expectation gap: users rate on one subdomain, don't see it on another | High if marketed as "rate once" | Trust | Pilot same-origin; name the limit plainly; Stage 2 decision before any promise |
| Side-map fork (notes/annotations/limits per placement) | High | Data incoherence | Canonicalize all serializer maps together; test each |
| Veil leak via alias placement in prompts/scores/coverage | Medium | Privacy | Resolve canonical before Veil filter at serializer + prompt seams; alias canary tests |
| Double-count in comparison/Cast/rarity | Medium | Score distortion | Dedup before pair compute; one-placement-per-skin validator |
| Meter/geometry mismatch disguised as equivalence | Medium | Construct corruption | Semantic audit gate; validator rejects meter/widget mismatch (Bio/Chem catch) |
| Old clients drop canonical data on import | Medium | Data loss | Projected local keys for legacy; additive versioned fields only |
| Broker-style central rating store creep | Low | Privacy/trust | Explicit owner decision; never by engineering default |
| Sample/archetype drift between placements | Medium | Incoherent casts | Build-time materialization from canonical definition |

Effort estimate (design-stage, rough): Stage 0 registry+validator design ~1 session; Stage 1
synthetic pilot ~2–4 sessions including egress canaries; Stage 2 depends entirely on the
cross-origin choice (export/import carriage small; shared origin large). Semantic audit is
YoBiche's lane and gates any existing-topic sharing, not the new-question pilot.

## Coordination

- YoBiche: candidate semantic audit requested via her inbox (exact-equivalence criteria:
  question, poles, geometry, meter, context, schema; negative controls as in the research doc).
- Ordinary taxonomy synthesis need not wait; avoid destructive cross-skin migrations that
  foreclose canonical identity. #79–81 primary homes stand meanwhile.
- No runtime edits, migration, merge, or deployment performed or authorized by this review.
