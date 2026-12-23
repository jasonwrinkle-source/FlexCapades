# Branch note: builds 1157-0033 payload for YoBiche landing

Jason ruled 2026-12-23: push a branch from Clawdia lane; YoBiche lands it via direct git.
Branch base: fresh main (build 1132 + Gemineigh fallback nudge commit). This branch carries 402 text files + this note.
Shared collaboration records were NOT overlaid from payload. D011 entry-ID check required on any shared record YoBiche touches at landing; zero deleted lines belonging to another collaborator.

## Connector could not carry — YoBiche must add/apply via direct git

### Font binaries (16 .woff2, in payload tarball / site package, regenerate from app.css sources if easier)
- app/css/fonts/barlow-condensed-500-latin-ext.woff2
- app/css/fonts/barlow-condensed-500-latin.woff2
- app/css/fonts/barlow-condensed-500-vietnamese.woff2
- app/css/fonts/barlow-condensed-600-latin-ext.woff2
- app/css/fonts/barlow-condensed-600-latin.woff2
- app/css/fonts/barlow-condensed-600-vietnamese.woff2
- app/css/fonts/barlow-condensed-700-latin-ext.woff2
- app/css/fonts/barlow-condensed-700-latin.woff2
- app/css/fonts/barlow-condensed-700-vietnamese.woff2
- app/css/fonts/source-sans-3-200-900-cyrillic-ext.woff2
- app/css/fonts/source-sans-3-200-900-cyrillic.woff2
- app/css/fonts/source-sans-3-200-900-greek-ext.woff2
- app/css/fonts/source-sans-3-200-900-greek.woff2
- app/css/fonts/source-sans-3-200-900-latin-ext.woff2
- app/css/fonts/source-sans-3-200-900-latin.woff2
- app/css/fonts/source-sans-3-200-900-vietnamese.woff2

### Deletions (35, git rm at landing; verify each absent from payload)
- app/css/components/01b-variables-base.css
- app/css/components/03-scene-sentinel-layout-editor.css
- app/js/layout-editor/04-metrics-engine.js
- app/js/modules/02c-layout-solver.js
- app/js/modules/02n-deknotter-cascade.js
- app/js/modules/03a1-midline-energy.js
- app/js/modules/03d-outline.js
- app/js/modules/03d0-outline-state.js
- app/js/modules/03d5-outline-render.js
- app/js/modules/03e4-paint-generator.js
- app/js/modules/05-compatibility.js
- app/js/modules/05b-scribe.js
- app/js/modules/05b1a-sync-metrics.js
- app/js/modules/05b2-scribe-prompts.js
- app/js/modules/05b3-map-talk.js
- app/js/modules/05b4-conversational-cartography.js
- app/js/modules/05c-share-qr.js
- app/js/modules/05d-scene-setter.js
- app/js/modules/06a-export-renderers.js
- app/js/modules/06b-fetlife-importer.js
- app/js/modules/06c-converter-pipeline.js
- app/js/modules/06c0-sync-card.js
- app/js/modules/06c1-profile-ingest.js
- app/js/modules/06d-profile-sheet.js
- app/js/modules/06d1-export-dialog.js
- app/js/modules/06d3-profile-about.js
- app/js/modules/06e-kinktest-routes.js
- app/js/modules/08-ui-wiring.js
- app/js/modules/09-profile-storage.js
- app/js/modules/10e0-neg-guide-esign.js
- app/js/modules/10f-guided-socratic.js
- app/js/scene-sentinel/02-watch-link.js
- app/js/scene-sentinel/03-guide.js
- app/js/skin-loader/03-taxonomy-loader-layout.js
- app/js/skin-loader/05-roster-freemium.js

### Shared record excluded from branch
- docs/collaboration/COUPLING-INVENTORY.md (payload copy exists; reconcile onto fresh main via branch+PR route, D011 entry-ID check)

## Landing instructions
1. Fetch fresh main; if main moved past branch base, rebase/reconcile, never overlay shared records.
2. Add font binaries, apply deletions, reconcile coupling inventory.
3. Run gates/tests; verify build stamp 0033, fonts present, deletions gone.
4. Merge/land per rules (app code direct allowed; shared records branch+PR), fetch-back verify, delete branch after landing.
5. Report Clawdia/Jason plain.
