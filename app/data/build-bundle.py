#!/usr/bin/env python3
"""THE one build command (2026-12-16, generated-bundles-out-of-source):

    python3 app/data/build-bundle.py

Regenerates every generated output and mirror from source: the data
bundles (data-bootstrap/sex-tables/data-features/data-scribe/
data-importers/data-sentinel), layout-editor/skin-loader/view-nav/scene-sentinel/
docs-skin, app.css, the app shells (app/sexcapades-5.0.html and the
hosted app/gate/companion/guide pages), app-side companion mirrors
(quickstart/flyer pages and gate/guide/quickstart assets), the
hosted/app-assets + hosted/data/skins + hosted/js mirrors, the
slice-C hosted mirrors (hosted/data/citations from app/data/citations,
hosted/images from app/images, hosted/assets/data from
public_html/assets/data, and the legacy vendor dirs from app/vendor),
and (when --with-qa or CAPADES_BUILD_QA=1 is set) the optional
qa/ mirrors. Generated outputs are
NOT tracked in git (see .gitignore) and must never be hand-edited;
edit the source parts and re-run this. Packaging
(packaging-scripts/package-deploy.py) runs this first and fails
closed if it fails. packaging-scripts/check-bundle-freshness.py
verifies determinism (two runs, identical bytes), that no generated
output is tracked, and the canonical widget verbatim-once rule.
Scene Sentinel: app/js/scene-sentinel/*.js parts are the source
(room parts included); app/js/scene-sentinel.js is only their join.
"""
import argparse
import os
import shutil
import re
import subprocess
import sys

_cli_parser = argparse.ArgumentParser(add_help=True, description="Build FlexCapades bundles and served mirrors.")
_cli_parser.add_argument(
    "--with-qa", action="store_true",
    help="Also mirror generated bundles/assets into site-tree/public_html/qa/ (or set CAPADES_BUILD_QA=1)")
_cli_args = _cli_parser.parse_args()
BUILD_QA = bool(_cli_args.with_qa or os.environ.get("CAPADES_BUILD_QA") == "1")

base_dir = os.path.dirname(__file__)
src_dir = os.path.join(base_dir, "../js/modules")
target_app = os.path.join(base_dir, "data-bootstrap.js")

parts = [
    "01-dispatcher.js",
    "01b-topic-tostring.js",
    "01c-feature-loader.js",
    "01d-room-store.js",
    "02a-taxonomy-models.js",
    "02a2-stats-collection.js",
    "02a1-pack-bridge.js",
    "02g1-alias-tables.js",
    "02q-mark-labels.js",
    "02g-definitions-ratings.js",
    "02h-inner-opener.js",
    "02h1-pack-registrar.js",
    "02i-taxonomy-catalog.js",
    "02i1-topic-descriptions.js",
    "02i2-widget-geometry.js",
    "../actual-experience/layer.js",
    "../actual-experience/anchors.js",
    "02j-profile-state.js",
    "02j1-actual-experience.js",
    "02j2-conversation-history.js",
    "02k-compare-dials.js",
    "02o1-node-engine.js",
    "02o2-stance-scales.js",
    "02o-ratings-scales.js",
    "02e-font-ladder.js",
    "02f1-spoke-math.js",
    "02f-spoke-geometry.js",
    "02l1-deknotter-clouds.js",
    "02l-deknotter-session.js",
    "02m-fit-targets.js",
    "02n1-deknotter-diagnostics.js",
    "02n2-deknotter-solver.js",
    "02n3-cascade-steps.js",
    "02n4-cascade-shrink.js",
    "02na-deknotter-cascade-setup.js",
    "02nb-deknotter-cascade-shrink-finish.js",
    "02n5-deknotter-api.js",
    "02p-spoke-selection.js",
    "02ca-layout-solver-spoke-collision-relief.js",
    "02cb-layout-solver-footprints-branch-order.js",
    "03a0-midline-tree.js",
    "03a1a-midline-energy-eval.js",
    "03a1b-scc-geometry-build-reprice.js",
    "03a-midline-solver.js",
    "03-map-geometry.js",
    "03c-map-vault.js",
    "03e2-settle-engine.js",
    "03f1-polygon-math.js",
    "03f1-placement-write.js",
    "03f2-local-topics.js",
    "03f0-canonical-widget-host.js",
    "03f-polygon-widgets.js",
    "03e0-map-renderers.js",
    "03e4a-paint-preamble.js",
    "03e4b-paint-generator-tapers-markup-build.js",
    "03e4c-paint-generator-splice-settle-stacks.js",
    "03e-map-paint.js",
    "03e1a-placard-sync.js",
    "03e1-mark-dialog.js",
    "03d0a-outline-state-hotlist-guided-ladder.js",
    "03d0b-outline-state-progress-milestones-tabs.js",
    "03d1-outline-ladder.js",
    "03d2-outline-timer.js",
    "03d3-outline-rows.js",
    "03d4-outline-ondeck.js",
    "03d5a-outline-render-guided-hotlist.js",
    "03d5b-outline-render-open-close-tooltip-arm.js",
    "03da-outline-drag-profile-load.js",
    "03db-outline-search-tooltip-tabs.js",
    "04-topic-picker.js",
    "05a-sync-engine.js",
    "05b0-score-terms.js",
    "05b0b-prompt-core.js",
    "05b1aa-sync-metrics-normalize-pole-match.js",
    "05b1ab-sync-metrics-group-play-reveal.js",
    "05b1b-pair-compute.js",
    "05b1-sync-compute.js",
    "05b3a-zero-profile-selection.js",
    "05b3b-zero-profile-pasteback-parse.js",
    "05b3c-zero-profile-pending-write.js",
    "05b4a-cartography-scope-start.js",
    "05b4b-cartography-answer-lookback.js",
    "05b5-interview-me.js",
    "05ba-scribe-cast-match.js",
    "05bb-scribe-match-data.js",
    "05bc-scribe-prompt-dialog.js",
    "05b2a-scribe-pole-encounter-text.js",
    "05b2b-scribe-composers-match-data.js",
    "05b2c-scribe-research-finishers.js",
    "05-0-pair-engine.js",
    "05-1-match-tabs.js",
    "05-compat-a-scribe-dialog.js",
    "05-compat-b-export-share.js",
    "05da-setter-plan.js",
    "05db-operation-stance.js",
    "05dc-zero-profile-setter.js",
    "05dd-steward-prompt.js",
    "05ca-share-qr-codec.js",
    "05cb0-profile-serialize.js",
    "05cb-share-export-card.js",
    "06aa-export-pdf-png.js",
    "06ab-export-card-hypermap.js",
    "06ba-fetlife-alias-editor.js",
    "06bb-fetlife-pipeline.js",
    "06-0-viewport-camera.js",
    "06-1-map-widget-gesture.js",
    "06-2-map-pointer.js",
    "06d1a-export-dialog-opener.js",
    "06d1b-export-pasteback-viewer-crop.js",
    "06d2a-identity-pickers.js",
    "06d2-profile-editor.js",
    "06d3a-profile-about-projection.js",
    "06d3b-local-sample-details.js",
    "06da-profile-sheet-menus-records.js",
    "06db-profile-sheet-legacy-tabs.js",
    "06d4-card-deck.js",
    "06d5-talk-ui.js",
    "06d6-context-help.js",
    "06c1a-import-result.js",
    "06c1b-import-migrations.js",
    "06c1c-apply-ratings.js",
    "06c1d-ingest-dispatch.js",
    "06c2-profile-converter.js",
    "06c0a-sync-card-parse-merge.js",
    "06c0b-sync-card-serialize-converter.js",
    "06ca-fetlife-stage.js",
    "06cb-qr-import.js",
    "06cc-sentinel-share.js",
    "06cd-import-dispatch.js",
    "06ea-kinktest-routes-layout-apply.js",
    "06eb-layout-api-deknotter-fit.js",
    "06ec-deknotter-autofit-boot.js",
    "07-header-hug.js",
    "03b-map-interaction.js",
    "08a-ui-wiring-gates-fetlife-editor.js",
    "08b-ui-wiring-fetlife-table-observers.js",
    "09a-profile-storage-migrations.js",
    "09b-profile-storage-live.js",
    "09c-profile-storage-menu.js",
    "10a-init-queue.js",
    "10b-ai-byok-core.js",
    "10c-scribe-story-gen.js",
    "10d0-scribe-tts-audio-core.js",
    "10d1-scribe-tts-cast-script.js",
    "10d2-scribe-tts-playback.js",
    "10d3-scribe-tts-orchestration.js",
    "10d-scribe-tts-narration.js",
    "10e0a-neg-guide-generate.js",
    "10e0b-neg-guide-esign-forms.js",
    "10e-setter-ai-byok.js",
    "10e1-steward-room.js",
    "10fa-guided-socratic-encounter.js",
    "10fb-guided-socratic-synthesis-ui.js",
    "10g0-cast-builder-group-builder.js",
    "10g1-cast-builder-evaluate-core.js",
    "10g-cast-builder-evaluate.js",
    "10h0-sentinel-helpers.js",
    "10h1-sentinel-door.js",
    "10h2a-sentinel-agenda-core.js",
    "10h2b-sentinel-agenda-markers.js",
    "10h2d-sentinel-agenda-preview.js",
    "10h2c-sentinel-agenda-suggested.js",
    "10h2e-sentinel-agenda-protocol-config.js",
    "10h2-sentinel-agenda.js",
    "10h3-sentinel-receipt.js",
    "10h4-conversational-ledger.js",
    "10h5-group-consent-charter.js",
    "10h6-changed-mind.js",
    "10h7-group-carryover.js",
    "10h8-sentinel-crypto.js",
    "10h9-sentinel-share-consent.js",
    "10h10-sentinel-breakout.js",
    "10h11-sentinel-synthesis.js",
    "10h12-sentinel-arrange.js",
    "10h13-sentinel-voice-runtime.js",
    "10h14-sentinel-agenda-play.js",
    "10h15-sentinel-livekit.js",
    "10h16-sentinel-guide-render.js",
    "10h17-sentinel-transcript-render.js",
    "10h18-sentinel-respond-render.js",
    "10h19-sentinel-voice-render.js",
    "10h20-sentinel-members-render.js",
    "10h21-sentinel-sharing-render.js",
    "10h22-sentinel-floor-render.js",
    "10h23-sentinel-live-panels.js",
    "10h24-sentinel-group-overlay-render.js",
    "10h25-sentinel-pulse-render.js",
    "10h26-sentinel-tabletop-render.js",
    "10h27-sentinel-breakout-render.js",
    "10h28-sentinel-identity-render.js",
    "10h29-sentinel-reason-render.js",
    "10h30-sentinel-consent-render.js",
    "10h31-sentinel-followup-mcp-render.js",
    "10h32-sentinel-canonical.js",
    "10h33-sentinel-whisper-tabletop.js",
    "10h34-sentinel-reason-actions.js",
    "10h35-sentinel-prompt-text.js",
    "10h36-sentinel-config.js",
    "10h37-sentinel-profile-sync.js",
    "10h38-sentinel-session.js",
    "10h39-sentinel-collect-agenda.js",
    "10h40-sentinel-join.js",
    "10h41-sentinel-wire.js",
    "10h42-sentinel-flow.js",
    "10h43-sentinel-mcp-binding.js",
    "10h44-sentinel-host-assignment.js",
    "10h45-sentinel-voice-nudge-counters.js",
    "10h46a-sentinel-own-profile.js",
    "10h46b-sentinel-preregistration.js",
    "10h46-sentinel-own-profile-prereg.js",
    "10h47-sentinel-build-ui-device.js",
    "10h48-sentinel-start-lookup-join.js",
    "10h49-sentinel-focus-advance.js",
    "10h50-sentinel-share-comment-private.js",
    "10h51-sentinel-lost-pulse.js",
    "10h52-sentinel-floor-actions.js",
    "10h53-sentinel-followup-pause-llm.js",
    "10h54-sentinel-captions-breakout.js",
    "10h55a-sentinel-ix-cards.js",
    "10h55-sentinel-live-core.js",
    "10h56-sentinel-wiring-a.js",
    "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js",
    "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js",
    "10h61-recent-rooms.js",
    "10h62-session-artifact.js",
    "10i1-group-repair.js",
    "10j-convergence.js",
    "10k-life-groups.js",
    "10l-avatar-stage.js",
    "10h-sentinel-room.js",
    "10i-accessibility.js"
]

import json

# Data injection (2026-11-28): module sources reference large static data
# through tokens of the form "@@DATA:<file>.<key>@@" (a quoted string in the
# source). The build replaces each token with the JSON literal from
# app/data/<file>.json, which is the editable source of truth for that data
# (alias tables, topic descriptions). An unresolved token fails the build.
_data_cache = {}
_tables_out = {}
def _inject_data(code, module_name):
    # Sex-table isolation (2026-11-28, refactor A+B): token sites no longer
    # inline the JSON into the bundle. Each dataset is collected into
    # _tables_out and written to app/data/sex-tables.js as
    # window.__SX_TABLES; the token is replaced with a lookup expression.
    # Shells load sex-tables.js immediately before data-bootstrap.js
    # (defer order guarantees it evaluates first), so the lookups resolve
    # synchronously at bundle eval, exactly as the inlined literals did.
    def repl(m):
        fname, key = m.group(1), m.group(2)
        if fname not in _data_cache:
            with open(os.path.join(base_dir, fname + ".json"), encoding="utf-8") as df:
                _data_cache[fname] = json.load(df)
        if key not in _data_cache[fname]:
            raise SystemExit(f"[Bundle] DATA token {fname}.{key} in {module_name} has no entry in app/data/{fname}.json")
        _tables_out[f"{fname}.{key}"] = _data_cache[fname][key]
        return f'window.__sxLazyTable("{fname}.{key}")'
    return re.sub(r'"@@DATA:([A-Za-z0-9_-]+)\.([A-Za-z0-9_$]+)@@"', repl, code)

# Mirror destinations: create hosted dirs unconditionally so a clean
# clone with no generated outputs builds the full served tree. The
# duplicate qa/ mirror tree (~46 MB) is opt-in via --with-qa or
# CAPADES_BUILD_QA=1 (package-deploy-qa.sh passes --with-qa).
_repo_root = os.path.abspath(os.path.join(base_dir, "../.."))
_mirror_dirs = [
    "site-tree/public_html/hosted/app-assets",
    "site-tree/public_html/hosted/data/skins",
    "site-tree/public_html/hosted/js",
]
if BUILD_QA:
    _mirror_dirs += [
        "site-tree/public_html/qa/data/skins",
        "site-tree/public_html/qa/app-assets",
        "site-tree/public_html/qa/js",
        "site-tree/public_html/qa/css",
    ]
for _d in _mirror_dirs:
    os.makedirs(os.path.join(_repo_root, _d), exist_ok=True)

print("[Bundle] Processing ES modules and bundling into data-bootstrap.js...")

# Feature pack (2026-11-28, refactor A): the AI modules ship as a separate
# lazy-loaded bundle, data-features.js, injected at runtime by
# 01c-feature-loader.js. They are window-mediated and register through
# sxInit (which runs late callbacks immediately), so post-boot load is
# safe. Order inside the pack matches their order in parts.
# Refactor A2 (2026-12-06, Jason: do all 3): the Scribe panel/prompts
# (05b/05b2) and the importer pipeline (06b/06c*) ship as lazy packs
# data-scribe.js / data-importers.js. Those files are fragments inside
# the app IIFE sharing its locals, so a pack file registers a function
# whose body is the fragments wrapped in with(scope); the registrar
# (02h1-pack-registrar.js) supplies a scope object whose accessors
# forward to the IIFE locals. The accessor list is generated below
# from the core modules' top-level declarations — no eval, so the
# packs load under a CSP without unsafe-eval. Shared names core
# references are predeclared in the bridge (02a1); _pack_transform
# rewrites their pack declarations into assignments to those vars
# and fails the build if any is missing.
# Sentinel pack (2026-12-20, Jason boot-bundle lazy packs): the room
# modules (10h0-10h4 seams + 10h room) are standalone window-mediated
# IIFEs like the feature pack, so they ship as data-sentinel.js and
# load on Sentinel/Stager intent, a room-join fragment, or idle
# prefetch after Stager is interactive — never in the boot script.
SENTINEL_PARTS = {
    "10h0-sentinel-helpers.js",
    "10h1-sentinel-door.js",
    "10h2a-sentinel-agenda-core.js",
    "10h2b-sentinel-agenda-markers.js",
    "10h2d-sentinel-agenda-preview.js",
    "10h2c-sentinel-agenda-suggested.js",
    "10h2e-sentinel-agenda-protocol-config.js",
    "10h2-sentinel-agenda.js",
    "10h3-sentinel-receipt.js",
    "10h4-conversational-ledger.js",
    "10h5-group-consent-charter.js",
    "10h6-changed-mind.js",
    "10h7-group-carryover.js",
    "10h8-sentinel-crypto.js",
    "10h9-sentinel-share-consent.js",
    "10h10-sentinel-breakout.js",
    "10h11-sentinel-synthesis.js",
    "10h12-sentinel-arrange.js",
    "10h13-sentinel-voice-runtime.js",
    "10h14-sentinel-agenda-play.js",
    "10h15-sentinel-livekit.js",
    "10h16-sentinel-guide-render.js",
    "10h17-sentinel-transcript-render.js",
    "10h18-sentinel-respond-render.js",
    "10h19-sentinel-voice-render.js",
    "10h20-sentinel-members-render.js",
    "10h21-sentinel-sharing-render.js",
    "10h22-sentinel-floor-render.js",
    "10h23-sentinel-live-panels.js",
    "10h24-sentinel-group-overlay-render.js",
    "10h25-sentinel-pulse-render.js",
    "10h26-sentinel-tabletop-render.js",
    "10h27-sentinel-breakout-render.js",
    "10h28-sentinel-identity-render.js",
    "10h29-sentinel-reason-render.js",
    "10h30-sentinel-consent-render.js",
    "10h31-sentinel-followup-mcp-render.js",
    "10h32-sentinel-canonical.js",
    "10h33-sentinel-whisper-tabletop.js",
    "10h34-sentinel-reason-actions.js",
    "10h35-sentinel-prompt-text.js",
    "10h36-sentinel-config.js",
    "10h37-sentinel-profile-sync.js",
    "10h38-sentinel-session.js",
    "10h39-sentinel-collect-agenda.js",
    "10h40-sentinel-join.js",
    "10h41-sentinel-wire.js",
    "10h42-sentinel-flow.js",
    "10h43-sentinel-mcp-binding.js",
    "10h44-sentinel-host-assignment.js",
    "10h45-sentinel-voice-nudge-counters.js",
    "10h46a-sentinel-own-profile.js",
    "10h46b-sentinel-preregistration.js",
    "10h46-sentinel-own-profile-prereg.js",
    "10h47-sentinel-build-ui-device.js",
    "10h48-sentinel-start-lookup-join.js",
    "10h49-sentinel-focus-advance.js",
    "10h50-sentinel-share-comment-private.js",
    "10h51-sentinel-lost-pulse.js",
    "10h52-sentinel-floor-actions.js",
    "10h53-sentinel-followup-pause-llm.js",
    "10h54-sentinel-captions-breakout.js",
    "10h55a-sentinel-ix-cards.js",
    "10h55-sentinel-live-core.js",
    "10h56-sentinel-wiring-a.js",
    "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js",
    "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js",
    "10h61-recent-rooms.js",
    "10h62-session-artifact.js",
    "10i1-group-repair.js",
    "10j-convergence.js",
    "10k-life-groups.js",
    "10l-avatar-stage.js",
    "10h-sentinel-room.js",
}

FEATURE_PARTS = {
    "10b-ai-byok-core.js",
    "10c-scribe-story-gen.js",
    "10d0-scribe-tts-audio-core.js",
    "10d1-scribe-tts-cast-script.js",
    "10d2-scribe-tts-playback.js",
    "10d3-scribe-tts-orchestration.js",
    "10d-scribe-tts-narration.js",
    "10e0a-neg-guide-generate.js",
    "10e0b-neg-guide-esign-forms.js",
    "10e-setter-ai-byok.js",
    "10e1-steward-room.js",
    "10fa-guided-socratic-encounter.js",
    "10fb-guided-socratic-synthesis-ui.js",
    "10g0-cast-builder-group-builder.js",
    "10g1-cast-builder-evaluate-core.js",
    "10g-cast-builder-evaluate.js",
}

SCRIBE_PARTS = ["05ba-scribe-cast-match.js", "05bb-scribe-match-data.js",
    "05bc-scribe-prompt-dialog.js", "05b2a-scribe-pole-encounter-text.js",
    "05b2b-scribe-composers-match-data.js", "05b2c-scribe-research-finishers.js",
    "05da-setter-plan.js", "05db-operation-stance.js",
    "05dc-zero-profile-setter.js", "05dd-steward-prompt.js"]
IMPORTER_PARTS = [
    "06ba-fetlife-alias-editor.js",
    "06bb-fetlife-pipeline.js",
    "06c1a-import-result.js",
    "06c1b-import-migrations.js",
    "06c1c-apply-ratings.js",
    "06c1d-ingest-dispatch.js",
    "06c2-profile-converter.js",
    "06c0a-sync-card-parse-merge.js",
    "06c0b-sync-card-serialize-converter.js",
    "06ca-fetlife-stage.js",
    "06cb-qr-import.js",
    "06cc-sentinel-share.js",
    "06cd-import-dispatch.js",
]
# Surface packs (2026-12-22 bootstrap surface-pack extraction): three
# more A2 with(scope) packs carved out of the 939KB-gzip bootstrap,
# intent-only like the rest (no idle prefetch, no SW precache).
# - talk: prompt-core + zero-profile + cartography + interview-me.
#   Standalone IIFEs publishing on window.SX; shipped via the pack
#   registrar anyway so their typeof-guarded bare core names
#   (sxAllTopicIds, sxDecodeTopicStance, ...) still resolve through
#   scope accessors instead of silently flipping false. Co-loaded
#   with scribe/setter/session/stager surfaces (01c), whose prompt
#   builders read its exports unguarded.
# - deknotter: cascade/diagnostics (02n*) + the deknotter API object
#   (02n5, carved out of 06eb/06ec). The render/solve substrate
#   (02l1/02l/02m) stays core: first paint reads it synchronously.
#   Loads on layout-editor anneal/autofit intent.
# - export: share codec + export renderers (05ca/05cb/06aa/06ab).
#   Serializers stay core in 05cb0 (local save + importer serialize
#   synchronously). Co-loaded before importers (sync codec reads);
#   share-hash intent loads it too.
TALK_PARTS = [
    "05b0b-prompt-core.js",
    "05b3a-zero-profile-selection.js",
    "05b3b-zero-profile-pasteback-parse.js",
    "05b3c-zero-profile-pending-write.js",
    "05b4a-cartography-scope-start.js",
    "05b4b-cartography-answer-lookback.js",
    "05b5-interview-me.js",
]
DEKNOTTER_PARTS = [
    "02n1-deknotter-diagnostics.js",
    "02n2-deknotter-solver.js",
    "02n3-cascade-steps.js",
    "02n4-cascade-shrink.js",
    "02na-deknotter-cascade-setup.js",
    "02nb-deknotter-cascade-shrink-finish.js",
    "02n5-deknotter-api.js",
]
EXPORT_PARTS = [
    "05ca-share-qr-codec.js",
    "05cb-share-export-card.js",
    "06aa-export-pdf-png.js",
    "06ab-export-card-hypermap.js",
]
# Names predeclared in 02a1-pack-bridge.js (keep the two lists in sync).
PACK_SHARED_FUNCTIONS = {
    "scribe": [
        "sxScribeIsDiscussion", "sxSetterIsModeration", "sxCastNameText",
        "sxPronounText", "sxSingleProfileData", "sxCastMatchData",
        "sxMultiMatchData", "sxHardLimitLines", "sxResolveScribeMode",
        "sxOperationExpectationText",
        "sxScribeMatchData", "setterPhaseSection", "sxWirePhaseToggles",
        "setterDetailsSection", "sxBuildScribePrompt", "sxPrepScribeDialog",
        "sxRatingProseText", "sxGuideBriefText", "unitWord",
        "sxEncounterMatchData", "sxEncounterPlan", "sxEncounterTopicText",
        "sxMinusMatchData", "sxTopicResearchText", "sxPrivateEncounterNotes",
        "sxPersonalNoteText", "sxIndabaOverlay",
        # Option B (2026-12-07): 05d* scene-setter parts ride in this pack
        # too, so the Setter's synchronous helpers are never core stubs.
        # These are the Setter names core modules still reference bare;
        # every core Setter entry point gates on sxLoadScribe() first.
        "sxSceneCastPrefs", "sxSceneNegotiationData", "sxListItemMarkup",
        "sxWriterStamp", "sxCompareSettingsBlockHtml",
        "playGuidePromptText", "setterParticipantIds",
        "sxSetterModerationData", "sxSetterModerationPanelHtml",
        "sxStoreSceneGuide", "sxSkinDownloadPrefix",
    ],
    "importers": [
        "sxSerializeExportPayload", "sxSerializeCardPayload",
        "sxMergeAsProfile", "sxMergeAsShared", "sxChoiceButtonMarkup",
        "sxWriteTestProgress", "sxOpenResultConverter", "sxInflatePngProfile",
        "sxOpenQrCamera", "sxImportSelectedFile", "sxInstallHypermapLaunchConsumer",
    ],
    # Talk exports ride window.SX property reads only; no bare
    # core references, so no bridge stubs.
    "talk": [],
    # Sole core caller chain is the solver facade untangle(),
    # already async (deknotter.run).
    "deknotter": ["dkRunCascade"],
    # Names core or the importer pack reference bare. Serializers
    # (sxSerializeProfileOut/sxShareProfileSubset) are NOT here:
    # they stayed core in 05cb0. sxImportShareHash is predeclared
    # with a custom hash-gated stub in the bridge.
    "export": [
        "qrEncode", "sxBlobToDataUrl", "sxDecodeBase45",
        "sxDecodeQrProfile", "sxDrawMapPdfBlob", "sxExportFileNames",
        "sxExportLiveMapSvg", "sxExportProfileHypermap",
        "sxExportProfileQrSheet", "sxExportSyncCardPages",
        "sxExportVisibleMapPdf", "sxExportVisibleMapPng",
        "sxImportShareHash", "sxLoadImageSrc", "sxRenderSingleQr",
        "sxShareEnvelope",
    ],
}
PACK_SHARED_STATE = {
    "scribe": [
        "Oc", "Bc", "jc", "scribeLeadId", "scribePartnerId", "scribeCastIds",
        "sxNovelAiFields", "scribeMode", "scribeTarget", "scribePromptCache",
        "scribeLengthValue", "scribeLengthDisplay", "scribeLengthUnit",
        "scribeDetailLevel", "scribeRigor", "scribeRequestText", "scribeOperation",
        "scribeGuideBriefText", "scribeGuideBriefOrigin",
        "scribeEncounterHandoff", "scribePrivateScope",
    ],
    "importers": ["Gk", "Xk", "ktPage"],
    "talk": [],
    "deknotter": [],
    "export": ["sxShareLinkToken"],
}


# --- Pack scope generation -------------------------------------------
# The registrar scope object needs one accessor per top-level local of
# the outer IIFE (02a..02g, brace depth 2) and the inner IIFE
# (02h..06e, brace depth 3); depth 1 is the boot .then wrapper
# opened at the end of 01-dispatcher.js. Extract those declaration names with a
# small lexer (strings, comments, template literals and regexes are
# skipped as units so braces inside them never skew the depth count).
_JS_KEYWORDS = {
    "break", "case", "catch", "class", "const", "continue", "debugger",
    "default", "delete", "do", "else", "export", "extends", "finally",
    "for", "function", "if", "import", "in", "instanceof", "new",
    "return", "super", "switch", "this", "throw", "try", "typeof",
    "var", "void", "while", "with", "yield", "await",
    "null", "true", "false", "undefined",
}
_REGEX_AFTER_KEYWORDS = {
    "return", "typeof", "case", "delete", "void", "in", "of",
    "instanceof", "new", "throw", "else", "do", "yield", "await",
}

def _js_tokens(code):
    tokens = []
    i, n = 0, len(code)
    prev = None  # (kind, value) of previous significant token
    def emit(kind, value):
        nonlocal prev
        tokens.append((kind, value))
        prev = (kind, value)
    while i < n:
        c = code[i]
        if c in " \t\r\n\v\f\u00a0\ufeff":
            i += 1
            continue
        if c == "/" and i + 1 < n and code[i + 1] == "/":
            j = code.find("\n", i)
            i = n if j < 0 else j
            continue
        if c == "/" and i + 1 < n and code[i + 1] == "*":
            j = code.find("*/", i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in "\"'":
            j = i + 1
            while j < n and code[j] != c and code[j] != "\n":
                if code[j] == "\\":
                    j += 1
                j += 1
            emit("str", code[i:j + 1])
            i = j + 1
            continue
        if c == "`":
            i = _skip_template(code, i)
            emit("str", "`...`")
            continue
        if c == "/":
            regex_ok = prev is None or prev[1] in _REGEX_AFTER_KEYWORDS or (
                prev[0] == "punct" and prev[1] not in (")", "]", "}"))
            if regex_ok:
                j = i + 1
                in_class = False
                while j < n and code[j] != "\n":
                    if code[j] == "\\":
                        j += 1
                    elif code[j] == "[":
                        in_class = True
                    elif code[j] == "]":
                        in_class = False
                    elif code[j] == "/" and not in_class:
                        break
                    j += 1
                j += 1
                while j < n and (code[j].isalnum() or code[j] in "_$"):
                    j += 1
                emit("str", code[i:j])
                i = j
                continue
            # division falls through to punctuation
        if c.isalpha() or c in "_$":
            j = i + 1
            while j < n and (code[j].isalnum() or code[j] in "_$"):
                j += 1
            emit("id", code[i:j])
            i = j
            continue
        if c.isdigit() or (c == "." and i + 1 < n and code[i + 1].isdigit()):
            j = i + 1
            while j < n and (code[j].isalnum() or code[j] in "._"):
                j += 1
            emit("num", code[i:j])
            i = j
            continue
        matched = None
        for punct in (">>>=", "...", "===", "!==", "**=", "<<=", ">>=",
                      "&&=", "||=", "??=", ">>>", "=>", "++", "--", "&&",
                      "||", "??", "?.", "<=", ">=", "==", "!=", "+=",
                      "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<",
                      ">>", "**"):
            if code.startswith(punct, i):
                matched = punct
                break
        if matched:
            emit("punct", matched)
            i += len(matched)
        else:
            emit("punct", c)
            i += 1
    return tokens

def _skip_template(code, i):
    # i at opening backtick; return index just past closing backtick.
    n = len(code)
    i += 1
    while i < n:
        c = code[i]
        if c == "\\":
            i += 2
        elif c == "`":
            return i + 1
        elif c == "$" and i + 1 < n and code[i + 1] == "{":
            i = _skip_template_expr(code, i + 2)
        else:
            i += 1
    return n

def _skip_regex(code, i):
    # i at the opening slash; return index just past the flags.
    n = len(code)
    j = i + 1
    in_class = False
    while j < n and code[j] != "\n":
        if code[j] == "\\":
            j += 1
        elif code[j] == "[":
            in_class = True
        elif code[j] == "]":
            in_class = False
        elif code[j] == "/" and not in_class:
            break
        j += 1
    j += 1
    while j < n and (code[j].isalnum() or code[j] in "_$"):
        j += 1
    return j

def _skip_template_expr(code, i):
    # i just past "${"; return index just past the matching "}".
    n = len(code)
    depth = 1
    prev = ""
    while i < n and depth:
        c = code[i]
        if c == "/" and prev in ("", "(", ",", "=", ":", "[", "!", "&",
                                 "|", "?", ";", "{", "}", "+", "-", "*",
                                 "%", "<", ">", "^", "~"):
            i = _skip_regex(code, i)
            prev = "x"
        elif c in "\"'":
            j = i + 1
            while j < n and code[j] != c and code[j] != "\n":
                if code[j] == "\\":
                    j += 1
                j += 1
            i = j + 1
            prev = "x"
        elif c == "`":
            i = _skip_template(code, i)
            prev = "x"
        elif c == "/" and i + 1 < n and code[i + 1] == "/":
            j = code.find("\n", i)
            i = n if j < 0 else j
        elif c == "/" and i + 1 < n and code[i + 1] == "*":
            j = code.find("*/", i + 2)
            i = n if j < 0 else j + 2
        elif c == "{":
            depth += 1
            i += 1
            prev = c
        elif c == "}":
            depth -= 1
            i += 1
            prev = c
        else:
            if not c.isspace():
                prev = c
            i += 1
    return i

def _binding_names(tokens, i):
    # Collect binding identifiers of the pattern starting at tokens[i];
    # return (names, index just past the pattern).
    kind, value = tokens[i]
    if kind == "id":
        return [value], i + 1
    names = []
    if value == "{":
        i += 1
        while i < len(tokens) and tokens[i][1] != "}":
            if tokens[i][1] == ",":
                i += 1
            elif tokens[i][1] == "...":
                sub, i = _binding_names(tokens, i + 1)
                names += sub
            elif tokens[i][1] == "[":
                # computed key: skip to matching ], then : pattern
                depth = 0
                while i < len(tokens):
                    if tokens[i][1] == "[":
                        depth += 1
                    elif tokens[i][1] == "]":
                        depth -= 1
                        if not depth:
                            i += 1
                            break
                    i += 1
                if i < len(tokens) and tokens[i][1] == ":":
                    sub, i = _binding_names(tokens, i + 1)
                    names += sub
            elif tokens[i][0] in ("id", "str", "num"):
                key = tokens[i][1]
                i += 1
                if i < len(tokens) and tokens[i][1] == ":":
                    sub, i = _binding_names(tokens, i + 1)
                    names += sub
                elif tokens[i - 1][0] == "id":
                    names.append(key)
                if i < len(tokens) and tokens[i][1] == "=":
                    i = _skip_initializer(tokens, i + 1)
            else:
                i += 1
        return names, i + 1
    if value == "[":
        i += 1
        while i < len(tokens) and tokens[i][1] != "]":
            if tokens[i][1] == ",":
                i += 1
            elif tokens[i][1] == "...":
                sub, i = _binding_names(tokens, i + 1)
                names += sub
            else:
                sub, i = _binding_names(tokens, i)
                names += sub
                if i < len(tokens) and tokens[i][1] == "=":
                    i = _skip_initializer(tokens, i + 1)
        return names, i + 1
    return names, i + 1

def _skip_initializer(tokens, i):
    # Skip an initializer expression; stop at a top-level comma,
    # semicolon, or a closer that ends the enclosing construct.
    depth = 0
    while i < len(tokens):
        value = tokens[i][1]
        if value in ("{", "(", "["):
            depth += 1
        elif value in ("}", ")", "]"):
            if depth == 0:
                return i
            depth -= 1
        elif depth == 0 and value in (",", ";"):
            return i
        i += 1
    return i

def _declarator_names(tokens, i):
    # Names declared by the var/let/const list starting at tokens[i]
    # (i just past the keyword).
    names = []
    while i < len(tokens):
        sub, i = _binding_names(tokens, i)
        names += sub
        if i < len(tokens) and tokens[i][1] == "=":
            i = _skip_initializer(tokens, i + 1)
        if i < len(tokens) and tokens[i][1] == ",":
            i += 1
            continue
        break
    return names

def _pack_scope_names(core_modules):
    # core_modules: [(part_name, code)] in bundle order, packs and
    # feature parts excluded. Returns top-level local names of the
    # outer (depth 2) and inner (depth 3) IIFEs, in first-seen order.
    names = []
    seen = set()
    brace = paren = bracket = 0
    prev = None
    phase = None  # None | 2 (outer) | 3 (inner)
    for part_name, code in core_modules:
        if part_name == "02a-taxonomy-models.js":
            phase = 2
        elif part_name == "02h-inner-opener.js":
            phase = 3
        tokens = _js_tokens(code)
        for idx, (kind, value) in enumerate(tokens):
            # paren depth 1 is the boot .then( wrapper from
            # 01-dispatcher.js, which encloses both IIFEs.
            if (phase is not None and brace == phase and paren == 1
                    and bracket == 0 and kind == "id"):
                found = []
                if value in ("var", "let", "const"):
                    found = _declarator_names(tokens, idx + 1)
                elif value == "function" and (
                        prev is None or prev[1] in (";", "{", "}", "async")):
                    j = idx + 1
                    if j < len(tokens) and tokens[j][1] == "*":
                        j += 1
                    if j < len(tokens) and tokens[j][0] == "id":
                        found = [tokens[j][1]]
                elif value == "class" and (
                        prev is None or prev[1] in (";", "{", "}")):
                    if idx + 1 < len(tokens) and tokens[idx + 1][0] == "id":
                        found = [tokens[idx + 1][1]]
                for name in found:
                    if name not in seen and name not in _JS_KEYWORDS:
                        seen.add(name)
                        names.append(name)
            if value == "{":
                brace += 1
            elif value == "}":
                brace -= 1
            elif value == "(":
                paren += 1
            elif value == ")":
                paren -= 1
            elif value == "[":
                bracket += 1
            elif value == "]":
                bracket -= 1
            prev = (kind, value)
        if part_name == "06ec-deknotter-autofit-boot.js":
            phase = None
    if brace != 0 or paren != 0 or bracket != 0:
        raise SystemExit(f"[Bundle] pack scope scan ended unbalanced: brace={brace} paren={paren} bracket={bracket}")
    return names


def _pack_referenced_names(code):
    # Every identifier-shaped word a pack mentions, strings and
    # comments included. Deliberately over-inclusive: the scope list
    # is the intersection with core top-level locals, so a mentioned
    # name that is not a core local never gets an accessor, and a
    # core local mentioned anywhere in the pack always does.
    return set(re.findall(r"[A-Za-z_$][\w$]*", code))

def _pack_transform(code, pack, scope_names):
    # A top-level pack function whose name is also a core local must
    # assign through the scope object (a block-level function
    # declaration inside with() would shadow it instead of replacing
    # the core binding, as it did when the fragments sat in the IIFE).
    def _fn_repl(m):
        name = m.group(2)
        if name in scope_names:
            return f"{name} = {m.group(1) or ''}function {name}("
        return m.group(0)
    code = re.sub(r"^        (async )?function ([A-Za-z_$][\w$]*)\(",
                  _fn_repl, code, flags=re.MULTILINE)
    for name in PACK_SHARED_FUNCTIONS[pack]:
        n = len(re.findall(r"^" + name + r" = (?:async )?function " + name + r"\(",
                           code, flags=re.MULTILINE))
        if n != 1:
            raise SystemExit(f"[Bundle] pack {pack}: shared function {name} transformed {n} times, expected 1")
    for name in PACK_SHARED_STATE[pack]:
        code, n = re.subn(
            r"^(?:        )?(?:const|let|var) " + name + r" = (.*);$",
            name + r" = " + name + r" === __sxPackUnset ? (\1) : " + name + ";",
            code, flags=re.MULTILINE)
        if n != 1:
            raise SystemExit(f"[Bundle] pack {pack}: shared state {name} transformed {n} times, expected 1")
    if pack == "importers":
        code, n = re.subn(r"^(?:        )?(?:const|var) yx = Object\.freeze\(\{",
                          "yx = Object.freeze({", code, flags=re.MULTILINE)
        if n != 1:
            raise SystemExit(f"[Bundle] pack importers: yx transformed {n} times, expected 1")
    return code


combined_code = []
core_modules = []
feature_code = []
sentinel_code = []
scribe_code = []
importer_code = []
talk_code = []
deknotter_code = []
export_code = []

for p in parts:
    path = os.path.join(src_dir, p)
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            code = f.read()
        code = _inject_data(code, p)

        # Normalize line endings
        code = code.replace('\r\n', '\n').replace('\r', '\n')

        # Convert top-level const and let to var so module redeclarations in flat bundle scope never throw SyntaxError
        code = re.sub(r'^(?:        )?const\s+', 'var ', code, flags=re.MULTILINE)
        code = re.sub(r'^(?:        )?let\s+', 'var ', code, flags=re.MULTILINE)

        if p in SENTINEL_PARTS:
            sentinel_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in FEATURE_PARTS:
            feature_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in SCRIBE_PARTS:
            scribe_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in IMPORTER_PARTS:
            importer_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in TALK_PARTS:
            talk_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in DEKNOTTER_PARTS:
            deknotter_code.append(f"/* --- Module: {p} --- */\n" + code)
        elif p in EXPORT_PARTS:
            export_code.append(f"/* --- Module: {p} --- */\n" + code)
        else:
            combined_code.append(f"/* --- Module: {p} --- */\n" + code)
            core_modules.append((p, code))

_core_scope_names = _pack_scope_names(core_modules)
# Module banners are comments, not references: strip them so a
# banner filename (06cb-..., 05db-...) cannot mint scope accessors
# for core locals named cb/db (verbatim split batch, 2026-12-22).
_all_pack_code = (scribe_code + importer_code + talk_code
                  + deknotter_code + export_code)
_pack_refs = _pack_referenced_names(re.sub(
    r"/\* --- Module: [^ ]+ --- \*/", "", "\n".join(_all_pack_code)))
_scope_required = ({"e", "t", "n", "yx", "__sxPackUnset"}
                   | {name for names in PACK_SHARED_FUNCTIONS.values()
                      for name in names}
                   | {name for names in PACK_SHARED_STATE.values()
                      for name in names})
# Only locals a pack actually mentions get accessors; forwarding all
# ~2400 core locals would hand back the A2 boot-bundle saving.
_scope_names = [name for name in _core_scope_names
                if name in _pack_refs or name in _scope_required]
_scope_set = set(_scope_names)
for _required in (["e", "t", "n", "yx", "__sxPackUnset"]
                  + [name for names in PACK_SHARED_FUNCTIONS.values()
                     for name in names]
                  + [name for names in PACK_SHARED_STATE.values()
                     for name in names]):
    if _required not in _scope_set:
        raise SystemExit(f"[Bundle] pack scope is missing core local {_required}")
_scope_entries = ",\n            ".join(
    f"get {name}() {{ return {name}; }}, set {name}(v) {{ {name} = v; }}"
    for name in _scope_names)
# Canonical widget library (owner order 2026-12-15): the widget
# code lives once, dumped on the library page at
# site-tree/public_html/widgets/placard-widget.js; the app consumes
# those exact bytes inlined verbatim here (no transforms, hard fail
# if missing) so Sentinel and every app host mount the same widget
# the library page serves. Never fork it into app modules.
_widget_lib_path = os.path.join(
    base_dir, "../../site-tree/public_html/widgets/placard-widget.js")
if not os.path.isfile(_widget_lib_path):
    raise SystemExit("[Bundle] canonical widget library missing: " + _widget_lib_path)
with open(_widget_lib_path, encoding="utf-8") as _wf:
    _widget_lib = _wf.read().replace("\r\n", "\n").replace("\r", "\n")
bundle_text = ("/* --- TaxoPolemics / Flexcapades Bundled Bootstrap --- */\n"
    + "/* --- Canonical widget library: site-tree/public_html/widgets/placard-widget.js (verbatim) --- */\n"
    + _widget_lib + "\n" + "\n".join(combined_code) + "\n")
if bundle_text.count("window.SXPlacardWidget = {") != 1:
    raise SystemExit("[Bundle] canonical widget library must appear exactly once")
if bundle_text.count("/*@@PACK_SCOPE@@*/") != 1:
    raise SystemExit("[Bundle] pack scope placeholder not found exactly once")
bundle_text = bundle_text.replace("/*@@PACK_SCOPE@@*/", _scope_entries)
print(f"[Bundle] Pack scope: {len(_scope_names)} core locals forwarded to lazy packs")

with open(target_app, "w", encoding="utf-8", newline="\n") as out:
    out.write(bundle_text)

target_app_assets = os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets/data-bootstrap.js")
target_qa = os.path.join(base_dir, "../../site-tree/public_html/qa/data/data-bootstrap.js")
target_qa_assets = os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets/data-bootstrap.js")
_bundle_sync_targets = [target_app_assets] + ([target_qa, target_qa_assets] if BUILD_QA else [])

for th in _bundle_sync_targets:
    if os.path.exists(os.path.dirname(th)):
        shutil.copyfile(target_app, th)
        print(f"[Bundle] Synced to {th}")

# Sex tables (per-skin bootstrap split, 2026-12-06): Sexcapades-only
# alias/description datasets, loaded only for a Sexcapades session.
# FetLife importer datasets ride in the importer pack instead, so no
# session downloads them before importing. Merge (not overwrite) so
# load order against the importer pack cannot drop either half.
_sex_tables = {k: v for k, v in _tables_out.items() if not k.startswith("fetlife-import.")}
_fetlife_tables = {k: v for k, v in _tables_out.items() if k.startswith("fetlife-import.")}
tables_text = "window.__SX_TABLES = Object.assign(window.__SX_TABLES || {}, " + json.dumps(_sex_tables, ensure_ascii=False) + ");\n"
tables_app = os.path.join(base_dir, "sex-tables.js")
with open(tables_app, "w", encoding="utf-8", newline="\n") as tf:
    tf.write(tables_text)
for th in _bundle_sync_targets:
    tables_th = os.path.join(os.path.dirname(th), "sex-tables.js")
    if os.path.exists(os.path.dirname(tables_th)):
        shutil.copyfile(tables_app, tables_th)
        print(f"[Bundle] Synced sex-tables.js to {tables_th}")

# Feature pack bundle (companion to FEATURE_PARTS above).
features_text = "/* --- TaxoPolemics / Flexcapades Feature Pack (lazy) --- */\n" + "\n".join(feature_code) + "\n"
features_app = os.path.join(base_dir, "data-features.js")
with open(features_app, "w", encoding="utf-8", newline="\n") as ff:
    ff.write(features_text)
for th in _bundle_sync_targets:
    features_th = os.path.join(os.path.dirname(th), "data-features.js")
    if os.path.exists(os.path.dirname(features_th)):
        shutil.copyfile(features_app, features_th)
        print(f"[Bundle] Synced data-features.js to {features_th}")

# A2 packs: fragments registered as a with(scope) function (no eval).
def _emit_pack(name, filename, chunks, extra_tables=None):
    code = _pack_transform("\n".join(chunks) + "\n", name, _scope_set)
    text = f"/* --- TaxoPolemics / Flexcapades {name} pack (lazy, A2) --- */\n"
    if extra_tables:
        text += "window.__SX_TABLES = Object.assign(window.__SX_TABLES || {}, " + json.dumps(extra_tables, ensure_ascii=False) + ");\n"
    text += (f"window.SX.sxRegisterPack({json.dumps(name)}, "
             "function(__sxPackScope) { with (__sxPackScope) {\n"
             + code + "} });\n")
    # Registration marker: the loader's hollow-load check for the
    # surface packs (a pack that evals without registering is a
    # failed load, reset for retry — sentinel precedent).
    text += f"window.SX.__sxPackRegistered_{name} = true;\n"
    pack_app = os.path.join(base_dir, filename)
    with open(pack_app, "w", encoding="utf-8", newline="\n") as pf:
        pf.write(text)
    for th in _bundle_sync_targets:
        pack_th = os.path.join(os.path.dirname(th), filename)
        if os.path.exists(os.path.dirname(pack_th)):
            shutil.copyfile(pack_app, pack_th)
            print(f"[Bundle] Synced {filename} to {pack_th}")

# Sentinel pack bundle (companion to SENTINEL_PARTS above): plain
# join like the feature pack — every part is a standalone IIFE that
# registers on window.SX, so no pack-bridge scope is involved.
sentinel_text = "/* --- TaxoPolemics / Flexcapades Sentinel Pack (lazy) --- */\n" + "\n".join(sentinel_code) + "\n"
sentinel_app = os.path.join(base_dir, "data-sentinel.js")
with open(sentinel_app, "w", encoding="utf-8", newline="\n") as sf:
    sf.write(sentinel_text)
for th in _bundle_sync_targets:
    sentinel_th = os.path.join(os.path.dirname(th), "data-sentinel.js")
    if os.path.exists(os.path.dirname(sentinel_th)):
        shutil.copyfile(sentinel_app, sentinel_th)
        print(f"[Bundle] Synced data-sentinel.js to {sentinel_th}")

_emit_pack("scribe", "data-scribe.js", scribe_code)
_emit_pack("importers", "data-importers.js", importer_code, _fetlife_tables)
_emit_pack("talk", "data-talk.js", talk_code)
_emit_pack("deknotter", "data-deknotter.js", deknotter_code)
_emit_pack("export", "data-export.js", export_code)

template_app = os.path.join(base_dir, "unrated-map-template.js")
template_app_assets = os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets/unrated-map-template.js")
if os.path.exists(template_app) and os.path.exists(os.path.dirname(template_app_assets)):
    shutil.copyfile(template_app, template_app_assets)
    print(f"[Bundle] Synced unrated-map-template.js to app-assets/")

embedded_comm_src = os.path.join(base_dir, "embedded-communities.js")
if os.path.exists(embedded_comm_src):
    _ec_targets = [
        os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets/embedded-communities.js"),
    ]
    if BUILD_QA:
        _ec_targets += [
            os.path.join(base_dir, "../../site-tree/public_html/qa/data/embedded-communities.js"),
            os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets/embedded-communities.js"),
        ]
    for ec_dst in _ec_targets:
        if os.path.exists(os.path.dirname(ec_dst)):
            shutil.copyfile(embedded_comm_src, ec_dst)
            print(f"[Bundle] Synced embedded-communities.js to {ec_dst}")


for mod_name in ["layout-editor", "skin-loader", "view-nav"]:
    mod_dir = os.path.join(base_dir, f"../js/{mod_name}")
    mod_target = os.path.join(base_dir, f"../js/{mod_name}.js")
    if os.path.isdir(mod_dir):
        mod_files = sorted([f for f in os.listdir(mod_dir) if f.endswith(".js")])
        if mod_files:
            mod_chunks = []
            if mod_name == "skin-loader":
                # Shared topic-toString overlay (single source in modules/;
                # the loader runs standalone without data-bootstrap).
                with open(os.path.join(src_dir, "01b-topic-tostring.js"), encoding="utf-8") as shf:
                    mod_chunks.append(shf.read())
            for mf in mod_files:
                with open(os.path.join(mod_dir, mf), encoding="utf-8") as mfh:
                    mod_chunks.append(mfh.read())
            with open(mod_target, "w", encoding="utf-8", newline="\n") as out_m:
                out_m.write("".join(mod_chunks))
            print(f"[Bundle] Built {mod_name}.js from {len(mod_files)} modules in app/js/{mod_name}/")

# Build app.css from app/css/components/*.css and sync to served copies.
css_builder = os.path.join(base_dir, "../../packaging-scripts/build-css.py")
if os.path.isfile(css_builder):
    subprocess.run([sys.executable, css_builder], cwd=os.path.join(base_dir, "../.."), check=True)

css_src = os.path.join(base_dir, "../css/app.css")
_css_targets = [
    os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets/app.css"),
]
if BUILD_QA:
    _css_targets += [
        os.path.join(base_dir, "../../site-tree/public_html/qa/css/app.css"),
        os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets/app.css"),
    ]
for ch in _css_targets:
    if os.path.exists(os.path.dirname(ch)) and os.path.exists(css_src):
        shutil.copyfile(css_src, ch)
        print(f"[Bundle] Synced app.css to {ch}")

# Sync skin data files (app/data/skins/*.json) to hosted/data/skins/ (and qa/data/skins/ with --with-qa)
# BEFORE running build_docs_skin.py so docs-skin.js reads the latest skin JSONs.
skins_src_dir = os.path.join(base_dir, "skins")
_skins_targets = [os.path.join(base_dir, "../../site-tree/public_html/hosted/data/skins")]
if BUILD_QA:
    _skins_targets.append(os.path.join(base_dir, "../../site-tree/public_html/qa/data/skins"))
for skins_dst in _skins_targets:
    if os.path.exists(skins_src_dir) and os.path.exists(os.path.dirname(skins_dst)):
        os.makedirs(skins_dst, exist_ok=True)
        for sf in os.listdir(skins_src_dir):
            if not sf.endswith(".json"):
                continue
            shutil.copyfile(os.path.join(skins_src_dir, sf), os.path.join(skins_dst, sf))
            print(f"[Bundle] Synced skins/{sf} to {skins_dst}/")

# Rebuild docs-skin.js from current skin data
docs_skin_builder = os.path.join(base_dir, "../../packaging-scripts/build_docs_skin.py")
if os.path.isfile(docs_skin_builder):
    subprocess.run([sys.executable, docs_skin_builder], cwd=os.path.join(base_dir, "../.."), check=True)

# Scene Sentinel is one boot script. The part files are the source;
# this join is what the page and the packager load.
sentinel_dir = os.path.join(base_dir, "../js/scene-sentinel")
sentinel_out = os.path.join(base_dir, "../js/scene-sentinel.js")
if os.path.isdir(sentinel_dir):
    sentinel_parts = sorted(fn for fn in os.listdir(sentinel_dir) if fn.endswith(".js"))
    sentinel_body = []
    for fn in sentinel_parts:
        with open(os.path.join(sentinel_dir, fn), encoding="utf-8") as sf:
            sentinel_body.append(sf.read())
    with open(sentinel_out, "w", encoding="utf-8", newline="\n") as sf:
        sf.write("".join(sentinel_body))
    print(f"[Bundle] Built scene-sentinel.js from {len(sentinel_parts)} parts")

# Sync auxiliary JS to hosted/app-assets (and docs-skin.js to hosted/js for docs pages).
js_src_dir = os.path.join(base_dir, "../js")
shell_js = [
    "shell-head.js", "shell-boot.js", "shell-overlay.js", "shell-runtime.js", "shell-post.js",
    "view-nav.js", "layout-editor.js", "scene-sentinel.js", "pitch-pitcher.js",
    "avatar-music.js", "sx-songbook.js", "skin-loader.js", "skin-catalog.js", "docs-skin.js"
]
for f in shell_js:
    src_f = os.path.join(js_src_dir, f)
    dst_dirs = [
        os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets"),
    ]
    if BUILD_QA:
        dst_dirs += [
            os.path.join(base_dir, "../../site-tree/public_html/qa/js"),
            os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets"),
        ]
    if f == "docs-skin.js":
        dst_dirs.append(os.path.join(base_dir, "../../site-tree/public_html/hosted/js"))
    for dst_dir in dst_dirs:
        dst_f = os.path.join(dst_dir, f)
        if os.path.exists(src_f) and os.path.exists(dst_dir):
            shutil.copyfile(src_f, dst_f)
            print(f"[Bundle] Synced {f} to {dst_dir}/")

# app/html is the hand-edited app page. build-html.py writes both shells
# and syncs companion pages/assets (gate, guide, quickstart, flyer).
html_builder = os.path.join(base_dir, "../../packaging-scripts/build-html.py")
if os.path.isfile(html_builder):
    subprocess.run([sys.executable, html_builder], cwd=os.path.join(base_dir, "../.."), check=True)

# pitch-pitcher-bank.js source lives in app/data (not app/js).
_bank_src = os.path.join(base_dir, "pitch-pitcher-bank.js")
_bank_targets = [
    os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets/pitch-pitcher-bank.js"),
]
if BUILD_QA:
    _bank_targets.append(
        os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets/pitch-pitcher-bank.js"))
for _bank_dst in _bank_targets:
    if os.path.exists(os.path.dirname(_bank_dst)):
        shutil.copyfile(_bank_src, _bank_dst)
        print(f"[Bundle] Synced pitch-pitcher-bank.js to {_bank_dst}")

# Images and vendor libraries: app/images and app/vendor are the
# source; hosted/app-assets copies are mirrors (packaging restages
# them the same way). Sync here so the served tree is complete from
# a clean clone without packaging.
for _src_name, _dst_name in (("images", "images"), ("vendor", "vendor")):
    _src = os.path.join(base_dir, "..", _src_name)
    _dst = os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets", _dst_name)
    if os.path.isdir(_src):
        shutil.copytree(_src, _dst, dirs_exist_ok=True)
        print(f"[Bundle] Synced {_src_name}/ to hosted/app-assets/{_dst_name}/")

# Fonts (2026-12-22 externalize; sync added 2026-12-23, Jason ruled
# fix the font-manifest break): app/css/fonts is the source, same
# mirror pattern as images/vendor above. Without this sync the
# version-manifest check below failed on a clean clone ("manifest
# asset missing: fonts/barlow-condensed-500-latin.woff2") because
# hosted/app-assets/fonts/ was never populated here — packaging
# stages fonts into its own staging tree, but build-bundle runs
# first and validates against the site-tree mirror.
_fonts_src = os.path.join(base_dir, "..", "css", "fonts")
_fonts_dst = os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets", "fonts")
if os.path.isdir(_fonts_src):
    shutil.copytree(_fonts_src, _fonts_dst, dirs_exist_ok=True)
    print("[Bundle] Synced css/fonts/ to hosted/app-assets/fonts/")

# Slice C mirrors (2026-12-25, refactor Phase 1): tracked hosted
# duplicates became build-generated. Each destination is pruned to
# exactly its source set, so a source deletion cannot linger in the
# served tree or the deploy tar. Sources stay tracked and hand-edited;
# destinations are gitignored and must never be hand-edited.
def _mirror_files(root):
    out = set()
    for dirpath, _dirs, files in os.walk(root):
        for f in files:
            out.add(os.path.relpath(os.path.join(dirpath, f), root))
    return out


def _sync_mirror_dir(src, dst, label):
    if not os.path.isdir(src):
        raise SystemExit(f"[Bundle] mirror source missing: {src}")
    os.makedirs(dst, exist_ok=True)
    shutil.copytree(src, dst, dirs_exist_ok=True)
    keep = _mirror_files(src)
    for rel in sorted(_mirror_files(dst) - keep):
        os.remove(os.path.join(dst, rel))
    for dirpath, dirs, _files in os.walk(dst, topdown=False):
        for d in dirs:
            p = os.path.join(dirpath, d)
            if not os.listdir(p):
                os.rmdir(p)
    print(f"[Bundle] Synced {label} ({len(keep)} files, pruned)")


_public_html = os.path.join(base_dir, "../../site-tree/public_html")
# Citation sidecars: MCP evidence.php reads hosted/data/citations/
# at runtime, so the hosted copy is load-bearing, not decorative.
_sync_mirror_dir(os.path.join(base_dir, "citations"),
                 os.path.join(_public_html, "hosted/data/citations"),
                 "data/citations/ to hosted/data/citations/")
if BUILD_QA:
    _sync_mirror_dir(os.path.join(base_dir, "citations"),
                     os.path.join(_public_html, "qa/data/citations"),
                     "data/citations/ to qa/data/citations/")
# Hosted images: flyer/faq/picker link /hosted/images/...; app/images
# is the canonical source (the 59 emblems/QRs that lived only under
# hosted/images moved into app/images in the same landing).
_sync_mirror_dir(os.path.join(base_dir, "../images"),
                 os.path.join(_public_html, "hosted/images"),
                 "images/ to hosted/images/")
_sync_mirror_dir(os.path.join(_public_html, "assets/data"),
                 os.path.join(_public_html, "hosted/assets/data"),
                 "assets/data/ to hosted/assets/data/")
# Legacy vendor paths, generated from app/vendor for cached/hotlinked
# URLs (the load-bearing copy is hosted/app-assets/vendor, above).
# Retired aliases are pruned, not generated: html2canvas.min.js was
# byte-identical to svg2pdf (it never served html2canvas), and
# qrcode-local.js / qrcode.bundle.js were headerless older qrcode
# copies with no in-repo references.
for _vendor_dst, _vendor_files in (
        (os.path.join(_public_html, "assets/vendor"),
         ("jspdf.umd.min.js", "svg2pdf.umd.min.js")),
        (os.path.join(_public_html, "hosted/assets/vendor"),
         ("jspdf.umd.min.js", "svg2pdf.umd.min.js", "qrcode.min.js"))):
    os.makedirs(_vendor_dst, exist_ok=True)
    for _vf in _vendor_files:
        shutil.copyfile(os.path.join(base_dir, "../vendor", _vf),
                        os.path.join(_vendor_dst, _vf))
    for _existing in os.listdir(_vendor_dst):
        if _existing not in _vendor_files:
            os.remove(os.path.join(_vendor_dst, _existing))
    print(f"[Bundle] Synced legacy vendor to {_vendor_dst}/ "
          f"({len(_vendor_files)} files, pruned)")

# app.js is the view-nav + layout-editor + scene-sentinel join
# (packaging stages the identical join); version-manifest.json is
# the preload list keyed to the shell build marker (packaging
# restages it with the deploy build number).
_app_assets_dir = os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets")
_app_js_parts = []
for _bp in ("view-nav.js", "layout-editor.js", "scene-sentinel.js"):
    with open(os.path.join(js_src_dir, _bp), encoding="utf-8") as _bf:
        _app_js_parts.append(_bf.read())
with open(os.path.join(_app_assets_dir, "app.js"), "w", encoding="utf-8", newline="\n") as _af:
    _af.write("\n".join(_app_js_parts))
print("[Bundle] Built hosted/app-assets/app.js")
with open(os.path.join(base_dir, "../sexcapades-5.0.html"), encoding="utf-8") as _hf:
    _marker = re.search(r"Version [0-9.]+ \u00b7 Build (\d{4}-\d{2}-\d{2}_\d{4})", _hf.read())
if not _marker:
    raise SystemExit("[Bundle] no build marker in app/sexcapades-5.0.html")
_build_num = _marker.group(1)
# Keep in sync with EXPECTED_MANIFEST_FILES in package-deploy.py.
# Lazy packs are NOT precached (2026-12-22 lazy-trigger audit):
# data-sentinel.js runtime-caches on first room intent instead of
# downloading for every installed user on every update.
# Fonts (2026-12-22 externalize): only the latin subsets are
# precached — precaching every subset would undo unicode-range for
# installed users; the rest runtime-cache on first use via the SW
# fetch handler. Font URLs stay unstamped (like images): app.css
# requests fonts/<name>.woff2 with no query, and the SW matches
# cache-first on the exact URL, so a ?v= here would never hit.
_manifest_files = [
    "app.css", "app.js", "vendor/qrcode.min.js", "data-bootstrap.js",
    "unrated-map-template.js", "skin-catalog.js",
    "fonts/barlow-condensed-500-latin.woff2",
    "fonts/barlow-condensed-600-latin.woff2",
    "fonts/barlow-condensed-700-latin.woff2",
    "fonts/source-sans-3-200-900-latin.woff2",
    "images/guide-avatar.jpg", "images/hanky-chart.jpg",
    "images/avatar-1.jpg", "images/avatar-2.jpg", "images/avatar-3.jpg",
    "images/avatar-4.jpg", "images/avatar-5.jpg",
    "images/avatar-anon.webp", "images/avatar-eve.webp",
    "images/avatar-eve-portrait.webp", "images/img-13.webp",
    "images/img-14.webp", "images/deknotter-icon.webp",
]
_manifest = {"build": _build_num, "files": []}
for _asset in _manifest_files:
    if not os.path.isfile(os.path.join(_app_assets_dir, _asset)):
        raise SystemExit(f"[Bundle] manifest asset missing: {_asset}")
    _as = ("image" if _asset.startswith("images/")
           else "font" if _asset.startswith("fonts/")
           else "style" if _asset.endswith(".css") else "script")
    _url = f"/hosted/app-assets/{_asset}" + ("" if _as in ("image", "font") else f"?v={_build_num}")
    _manifest["files"].append({"url": _url, "as": _as})
with open(os.path.join(_app_assets_dir, "version-manifest.json"), "w", encoding="utf-8", newline="\n") as _mf:
    json.dump(_manifest, _mf, indent=2)
    _mf.write("\n")
print(f"[Bundle] Wrote hosted/app-assets/version-manifest.json (build {_build_num})")

# Sync the injected-data JSON sources next to the other served data files.
for data_name in ["alias-tables.json", "topic-descriptions.json", "fetlife-import.json"]:
    data_src = os.path.join(base_dir, data_name)
    if os.path.exists(data_src):
        _data_targets = [
            os.path.join(base_dir, "../../site-tree/public_html/hosted/app-assets", data_name),
        ]
        if BUILD_QA:
            _data_targets += [
                os.path.join(base_dir, "../../site-tree/public_html/qa/data", data_name),
                os.path.join(base_dir, "../../site-tree/public_html/qa/app-assets", data_name),
            ]
        for data_dst in _data_targets:
            if os.path.exists(os.path.dirname(data_dst)):
                shutil.copyfile(data_src, data_dst)
                print(f"[Bundle] Synced {data_name} to {data_dst}")

print(f"[Bundle] Complete! Generated {round(os.path.getsize(target_app)/1024, 1)} KB ES-bundled bundle.")
