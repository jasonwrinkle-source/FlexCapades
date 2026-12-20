# Actual experience layer — implementation foundation, 2026-12-11

Owner authorized implementation in CHATTERINE-2026-12-11-ACTUAL-EXPERIENCE and reiterated separation from Already Tried. Base 47847ee1909ed1e7e2206f0396c07878bac749eb includes Scribe predicted-ratings paste-back. No overlap with YoBiche's annotation implementation (no edits to those files).

## Distinction

Already Tried is historical yes/no metadata, not a degree of experience or preference. Actual experience is an optional, separately anchored present placement. For example, someone can have tried shared living previously, currently live alone, and prefer shared living: these are three separate facts. Neither entry derives the other, nor does actual modify advocacy, receptivity, fantasy, desired ratings, completion, or compatibility. Unknown/not applicable means absent; zero only permitted where a topic's anchor defines a genuine middle. No new circumstance tags.

## Implemented and tested

- Pure reusable engine under app/js/actual-experience/layer.js: strict anchor-versioned coordinate validation, independent edit, local backup serialization and import, distinct ordinary-profile default-on export with single exclusion, existing allowed-ID and Veil predicates both mandatory; other transport modes fail closed. Numeric comparison conditional on explicitly validated common construct and authorization, /200 line or /400 two-pole, signed direction; no composite score. Legacy missing fields remain absent. No automatic actual assignment.
- Optional DOM editor under app/js/actual-experience/editor.js: approved anchors only, unknown as separate option, actual wording and distinction from Tried. Does not mount for archetype/group/Reveal profiles. It is currently a reusable component, NOT wired into application dialogs or bundle.
- Tests use synthetic eligible anchors, not approved production topic metadata. Existing actual-layer research and five ratified rulings preserved. Local backup/import and ordinary sharing tests exercise the adapter, not the application's end-to-end transport.

## Explicit gates and applicability

Oikos is not in app/data/skins at the base; earlier wired research copy exists in capades-skins research. D028 initial desired-only release precedes activation. The eight Tier A arrangement topics (building form, home size, household sharing, generations, household animals, transport, possessions, food pattern) are candidates for actual-only anchors; no numerical gap validated. Binary topics cannot invent a midpoint.

Nous has 55 topic IDs in its current conceptual catalog (some IDs absent). xno0035 Your own light cone and xno0038 One self or a committee are promising actual-only candidates: current felt reach of concern and felt unity/plurality of self, respectively, not metaphysical proof of self structure. Meditation xno0044 and psychedelics xno0045 existing poles describe interpretations of experiences, not experiential intensity; Tried can record exposure but actual placement would require different anchors. No claim of objective evidence or clinical inference. xno0055 free will, cognition without brains, etc. are philosophical convictions, not lived placement. No existing catalog poles changed, no production topic marked enabled.

Next implementation phase: approved actual-only anchor metadata for eligible topics, then bind component to exact active individual profile and canonical taxonomy resolver, profile lifecycle/storage/import/export and share-point toggle. Verify every egress implementation (including compact QR/Sync Cards, Reveal, receipts, AI, survey, telemetry) separately before activating. Old-reader potential field loss must be visibly disclosed at import/export. Numeric comparisons require independent empirical validation and scoped resolver; no numerical portable receipts/survey/telemetry before separately approved safeguards. This foundation is not yet a user-facing release, no merge/deploy requested.
