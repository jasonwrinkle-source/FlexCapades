# Taxonomy integration Stage 2 plan — full reasonList technical integration — 2026-12-06

Owner-approved assignment: `CHATTERINE-2026-12-06-REASONLIST-TECHNICAL-INTEGRATION`
(Jason explicitly approves Clawdia owning full reasonList technical integration,
in addition to the JSON application in Stage 1). Stage 1 — accepted reasonList
applied to the skin JSONs, tooling, contract test, integration plan — is pushed
to the development branches (`clawdia/taxonomy-integration-stage1-2026-12-06`:
FlexCapades `cb42029e550691079be53136da15527036c885f6`, capades-skins
`f50bd00a97022b3219868f5b85e30232658667a1`). This plan is not a merge or deploy
authorization; Stage 2 is built on a development branch under the same gates.

## Scope (settled design only)

- **Rating controls:** per-reason 0–100 weights under the settled reason-weighting
  design. No new mandatory controls, no scoring changes beyond the approved design.
- **Persistence:** reason weights stored with the profile, versioned with the
  reason evidence contract; migration path for profiles that predate reasonList.
- **Import/export:** reason weights round-trip through the existing profile
  serializer and export/import paths, under the same Veil/egress rules as poles.
- **Sharing / Veil / egress:** ordinary sharing by default under existing Veil
  and egress rules (engine-private-by-default rejected by Jason). Considering
  reasons also share by default, distinct from endorsement and from
  unknown/unrated: never counted as endorsement, never used to infer
  receptivity. Previously explicitly private records remain private; the new
  default does not silently expose historical private data. No additional
  disclosure controls.
- **Comparison engine:** reason-aware comparison under the settled weighting
  semantics (seven rulings, as revised 2026-12-06); pole-only comparison stays
  the baseline; the approved reason-aware vs pole-only encounter experiment
  runs after integration (Chatterine owns it).
- **Migration:** schema migration for existing profiles and archetypes; retired
  reason IDs stay retired; stable IDs throughout.
- **Tests:** technical tests for controls, persistence, import/export, Veil/
  egress surfaces, comparison parity (pole-only behaviour unchanged where
  reasons are unrated), and migration.
- **Reason-evidence contract:** a stable, authorized contract that creative
  consumers (Scribe/Setter/Sentinel/Steward, comparative encounter experiment)
  read — reason IDs, weights, provenance, and share-status — not prompt
  rewrites. No canonical prompt change until review.

## Explicitly out of scope

No new mandatory controls, no scoring changes beyond approved design, no
prompt rewrites, no canonical prompt change or release until review, no
re-embedding of enrichment, no archetype gap review before integration
validation, no existing-topic sharing (#88 abandoned as-is).

## Sequencing

1. Contract first: specify the reason-evidence contract and the migration
   shape; Chatterine reviews the contract for creative-consumer fit before
   implementation.
2. Persistence + migration, then rating controls, then import/export.
3. Sharing/Veil/egress surfaces, then comparison-engine integration.
4. Technical tests throughout; Node suites + targeted fleet checks per stage.
5. Independent verification by YoBiche on exact heads; Chatterine reviews
   creative/architectural quality and implementation verification.
6. Merge only after the Stage 0 source-drift choice (below) and release gates.

## Roles

- Clawdia: implementation, tests, evidence contract, filing.
- Chatterine: creative application (Scribe/Setter/Sentinel/Steward) and the
  isolated synthetic encounter experiment; reviews contract and implementation.
- YoBiche: research integrity and independent verification.

## Blockers (identified, as the assignment asks)

1. **Push approvals (recurring):** the Stage 1 branch-creation approval timed
   out twice before landing on the third attempt with Jason present. Connector
   pushes from this lane need Jason's card taps while live; SSH git from this
   VM is still reset by the egress proxy. Batch pushes and work while Jason
   is present; do not start a push run unattended.
2. **Source-drift merge gate (Stage 0):** Polis 1 exact / 289 enriched-prefix /
   43 divergent; Sex 709 exact / 21 divergent against the accepted 2026-12-03
   split. YoBiche and Chatterine must choose: reconcile forward (recommended)
   or accept the split as the canonical weighable subset. Until recorded,
   Stage 1 — and therefore Stage 2's merge — is a review candidate, not
   merge-ready. This gate does not block Stage 2 building.
3. **Synthesis dependencies:** final 90-item synthesis is YoBiche's register
   of record (63 settled, #43 in progress, #64 resolved in principle, 0
   awaiting an owner decision); #43 depends on Cal/Shel Ensemble deliverables.

## Validation and rollback

- Branch-based implementation; validation at each step (schema, IDs,
  provenance, rating integrity, skin sync across all 25 skins, Node suites,
  fleet spot-checks); rollback is reverting the branch, never rewriting main.
- Existing release gates remain separate; no blanket merge/deploy.
