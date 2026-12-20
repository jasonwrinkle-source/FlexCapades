# Cleanup audit — 2026-12-20 (D040 daily self-cleanup, Jason order 12:46 CST)

YoBiche cross-agent audit, both repos. No unique unmerged work deleted. Merged = head ancestor of origin/main at audit; patch-equivalent = `git cherry origin/main <branch>` all `-`.

## Counts before → after

| Repo | Remote branches (excl. main/HEAD) | Unmerged remote | Local branches | Worktrees | Mailbox Status: Open |
|---|---|---|---|---|---|
| FlexCapades | 105 → 65 | 67 → 65 | 107 → 45 | 197 → 92 | 68 → 31 |
| capades-skins | 18 → 12 | 12 → 12 | 11 → 4 | 24 → 10 | 12 → 12 (assigned below, none closed without evidence) |

Worktree counts include the two audit worktrees created for this job (removed at closeout, so final live counts are one lower per repo) and active 2026-12-20 worktrees, which were excluded from removal. Dirty worktrees (FlexCapades 61, capades-skins 1 at inventory) were never touched. One FlexCapades worktree (`scratch/ab-build3`) could not be removed: its `.git` is not a gitfile (validation failed); retained for owner repair.

## Deleted remote branches (46)

### FlexCapades (40)

- `chatterine/batch4-review-1220` @ `c7c9601e3203` — ancestor of origin/main
- `chatterine/batch6-review-1220` @ `0d47ba4f36aa` — ancestor of origin/main
- `chatterine/device-e2e-20261219` @ `72b22fe58fbb` — ancestor of origin/main
- `chatterine/interaction-privacy-20261219` @ `1bbbb6f492af` — ancestor of origin/main
- `chatterine/roster-validation-mail-1219` @ `6fbd3d26a6ad` — ancestor of origin/main
- `clawdia/batch2-rulings-2026-12-17` @ `d92f865aa5a1` — ancestor of origin/main
- `clawdia/batch3-rulings-v2-2026-12-19` @ `62b84840c4ce` — ancestor of origin/main
- `clawdia/box-ack-2026-12-20` @ `7cf548de57ce` — ancestor of origin/main
- `clawdia/box-check-1040c-2026-12-20` @ `d13cda3f1e37` — ancestor of origin/main
- `clawdia/case-first-prompt-ruling-2026-12-17` @ `86ac6303d795` — ancestor of origin/main
- `clawdia/chatterine-scoop-2026-12-19` @ `4f1e7e726a69` — ancestor of origin/main
- `clawdia/discord-bot-2026-12-18` @ `3ccd5f4758fd` — ancestor of origin/main
- `clawdia/five-skins-filed-2026-12-20` @ `71d1ae4bb0d5` — ancestor of origin/main
- `clawdia/five-skins-revised-2026-12-20` @ `5dbd4cf6c571` — ancestor of origin/main
- `clawdia/fresh-package-2026-12-19` @ `08e7d1426f6a` — ancestor of origin/main
- `clawdia/livekit-records-2026-12-20` @ `8c4f00b3daa4` — ancestor of origin/main
- `clawdia/nous-rulings-2026-12-17` @ `eab8590d77a1` — ancestor of origin/main
- `clawdia/philia-wiring-closed-2026-12-20` @ `9da085249d7f` — ancestor of origin/main
- `clawdia/responsa-accepted-2026-12-20` @ `7bea499dd15a` — ancestor of origin/main
- `clawdia/responsa-rereview-2026-12-20` @ `e8da02ab605f` — ancestor of origin/main
- `clawdia/retry-batch-2026-12-17b` @ `654f1a6f13f4` — ancestor of origin/main
- `clawdia/rulings-registry-proposal-2026-12-20` @ `fc5e723f9950` — ancestor of origin/main
- `clawdia/sex-batch1-2026-12-17` @ `3f2a2a4f384c` — ancestor of origin/main
- `clawdia/steward-livekit-2026-12-19` @ `4f6b784a3c98` — ancestor of origin/main
- `clawdia/steward-livekit-fix-2026-12-19` @ `1d2712b891c6` — ancestor of origin/main
- `clawdia/steward-meta-feedback-ruling-2026-12-17` @ `b0e1ae897dbb` — ancestor of origin/main
- `clawdia/waiting-1842-2026-12-19` @ `b4a9fb0091ae` — ancestor of origin/main
- `clawdia/waiting-notes-2026-12-17` @ `6478e5b37311` — ancestor of origin/main
- `yobiche/batch5-bio-dharma-2026-12-17` @ `92933ad36750` — ancestor of origin/main
- `yobiche/batch5-implement-2026-12-17` @ `15814b3fec5e` — ancestor of origin/main
- `yobiche/batch5-meta-discourse-2026-12-17` @ `87190e3faddb` — ancestor of origin/main
- `yobiche/batch5-sage-aesth-2026-12-17` @ `b6e95e7e7ae6` — ancestor of origin/main
- `yobiche/llm-room-bridge-2026-12-16` @ `244bdc2d8a00` — ancestor of origin/main
- `yobiche/map-load-race-2026-12-17` @ `59b102666a1b` — ancestor of origin/main
- `yobiche/map-race-watchdog-2026-12-17` @ `984764652526` — ancestor of origin/main
- `yobiche/pipeline-carry-fix-2026-12-17` @ `f23d29f52281` — ancestor of origin/main
- `yobiche/profile-id-mcp-room-2026-12-16` @ `ce055a423a2c` — ancestor of origin/main
- `yobiche/songbook-demote-2026-12-17` @ `0a3690ed0402` — ancestor of origin/main
- `clawdia/group-strength-validation-filing-2026-12-20` @ `fdad28eeee7b` — patch-equivalent in origin/main (git cherry all -)
- `clawdia/responsa-validation-filing-2026-12-20` @ `a162946cddd6` — patch-equivalent in origin/main (git cherry all -)

### capades-skins (6)

- `chatterine/cal-mcp-evaluation-1219` @ `918335b8fa50` — ancestor of origin/main
- `chatterine/cal-review-1220` @ `1e64e62d2035` — ancestor of origin/main
- `clawdia/cal-mcp-spec-2026-12-19` @ `74263ccfeb67` — ancestor of origin/main
- `clawdia/nous-rulings-2026-12-17` @ `29f65fa0cc92` — ancestor of origin/main
- `clawdia/retry-batch-2026-12-17b` @ `49fa7807ea05` — ancestor of origin/main
- `yobiche/batch5-carry-2026-12-17` @ `6195b28c232d` — ancestor of origin/main

## Deleted local branches (merged into origin/main, verified ancestor)

FlexCapades 62, capades-skins 7. Names: `yobiche/graft-ack-2026-12-02`, `yobiche/annotation-pasteback-privacy-fix-2026-12-11`, `yobiche/batch5-bio-dharma-2026-12-17`, `yobiche/batch5-implement-2026-12-17`, `yobiche/batch5-meta-discourse-2026-12-17`, `yobiche/batch5-migration-plan-2026-12-17`, `yobiche/batch5-sage-aesth-2026-12-17`, `yobiche/boot-fix-2026-12-03`, `yobiche/cast-builder-architecture-2026-12-02`, `yobiche/chatterine-church-2026-12-18`, `yobiche/compact-voice-refs-2026-12-12`, `yobiche/compare-legend-hovertip-2026-12-12`, `yobiche/conversation-history-2026-12-13`, `yobiche/conversational-cartography-build-2026-12-09`, `yobiche/counterpoint-2026-12-02`, `yobiche/counterpoint-sex-unhide-2026-12-02`, `yobiche/esign-maptalk-guard-2026-12-10`, `yobiche/facilitator-participant-2026-12-12`, `yobiche/freshness-checker-mirror-stale-2026-12-06`, `yobiche/full-map-prompt-2026-12-12`, `yobiche/header-stats-hovertip-2026-12-12`, `yobiche/inbox-2026-12-03-chatterine-unmerged-reply`, `yobiche/inbox-2026-12-03-gemineigh-unmerged-reply`, `yobiche/inbox-polis-ack-2026-12-17`, `yobiche/interview-ladder-order-2026-12-12`, `yobiche/interview-me-2026-12-12`, `yobiche/join-loaded-profile-2026-12-19`, `yobiche/landing-path-2026-12-19`, `yobiche/livekit-onboarding-2026-12-19`, `yobiche/map-race-watchdog-2026-12-17`, `yobiche/no-advocacy-shorthand-2026-12-12`, `yobiche/pasteback-discoverability-2026-12-14`, `yobiche/pasteback-new-profile-2026-12-13`, `yobiche/pasteback-view-picker-2026-12-14`, `yobiche/predicted-line-grammar-2026-12-12`, `yobiche/profile-id-mcp-room-2026-12-16`, `yobiche/projection-verification-2026-12-13`, `yobiche/qr-sync-six-2026-12-19`, `yobiche/read-auth-ack-2026-12-03`, `yobiche/receptivity-prediction-channel-2026-12-12`, `yobiche/rev42-verification-2026-12-02`, `yobiche/scout-archetypes-rosters-2026-12-12`, `yobiche/scribe-pack-version-mix-2026-12-12`, `yobiche/scribe-predicted-ratings-2026-12-12`, `yobiche/scribe-prompt-pack-gate-2026-12-11`, `yobiche/sentinel-roster-2026-12-19`, `yobiche/sentinel-slider-fix-2026-12-12`, `yobiche/sentinel-sliders-2026-12-12`, `yobiche/sentinel-tips-2026-12-18`, `yobiche/setter-full-map-2026-12-12`, `yobiche/share-discord-2026-12-19`, `yobiche/songbook-demote-2026-12-17`, `yobiche/spoke-label-midline-2026-12-12`, `yobiche/stamp-collapse-2026-12-09`, `yobiche/steelman-always-2026-12-12`, `yobiche/steward-into-sentinel-2026-12-12`, `yobiche/steward-live-listening-2026-12-12`, `yobiche/v3-verification-2026-12-02`, `yobiche/vanilla-activity-placeholder-2026-12-12`, `yobiche/voice-key-remember-20261219`, `yobiche/widget-line-receipt-settled-form`, `yobiche/widget-shapes-2026-12-12`, `independent-research/nole-run01`, `yobiche/aicapades-skin-2026-11-30`, `yobiche/graft-nole-stats-2026-12-02`, `yobiche/phase0-cheap-fixes-2026-12-03`, `yobiche/quest-indie-journaler-profile-fix-2026-12-07`, `yobiche/avatar-rename-cal-eros-2026-12-02`, `yobiche/batch5-carry-2026-12-17`

Local merged branches retained only because checked out in a retained (dirty/active) worktree: `byok-deepseek-openrouter-mistral`, `merge-widget-per-person`, `perpole-validation`, `widget-library-merge`, `yobiche/counterpoint-gating-2026-12-12`, `yobiche/discord-remainder-merge`, `yobiche/llm-room-bridge-2026-12-16`, `yobiche/map-load-race-2026-12-17`, `yobiche/phase0-cheap-fixes-2026-12-03`, `yobiche/pipeline-carry-fix-2026-12-17`, `yobiche/qr-join-2026-12-16`, `yobiche/sentinel-canonical-widget-2026-12-15`, `yobiche/widget-everywhere-talk-out-2026-12-12`, `yobiche/widget-one-line-indaba-skins-2026-12-14`. They delete with their worktrees.

## Worktrees removed (118: clean + head ancestor of origin/main, excluding 2026-12-20-active paths)

### FlexCapades (104)

- `/home/hatch/workspace/cast-builder-work` (yobiche/cast-builder-architecture-2026-12-02 @ 47660dca)
- `/home/hatch/workspace/scratch-inbox-batch3` (DETACHED @ 6b33838a)
- `/home/hatch/workspace/scratch/ae-hybrid-verify` (DETACHED @ e87af99c)
- `/home/hatch/workspace/scratch/annotation-privacy-control-2026-12-11` (DETACHED @ 0a71bb42)
- `/home/hatch/workspace/scratch/annotation-privacy-fix-2026-12-11` (yobiche/annotation-pasteback-privacy-fix-2026-12-11 @ e0f193f6)
- `/home/hatch/workspace/scratch/batch1-validation/flex` (DETACHED @ 700e63be)
- `/home/hatch/workspace/scratch/batch2-confirm-2026-12-16/repo` (DETACHED @ 6d1d94f9)
- `/home/hatch/workspace/scratch/batch2-validation/flex` (DETACHED @ cc49d2f2)
- `/home/hatch/workspace/scratch/batch5-bio-dharma` (yobiche/batch5-bio-dharma-2026-12-17 @ 92933ad3)
- `/home/hatch/workspace/scratch/batch5-implement-2026-12-17` (yobiche/batch5-implement-2026-12-17 @ 054bdec9)
- `/home/hatch/workspace/scratch/batch5-meta-discourse` (yobiche/batch5-meta-discourse-2026-12-17 @ 87190e3f)
- `/home/hatch/workspace/scratch/batch5-migration-plan-2026-12-17` (yobiche/batch5-migration-plan-2026-12-17 @ eeea093c)
- `/home/hatch/workspace/scratch/batch5-sage-aesth` (yobiche/batch5-sage-aesth-2026-12-17 @ b6e95e7e)
- `/home/hatch/workspace/scratch/boot-fix-2026-12-03` (yobiche/boot-fix-2026-12-03 @ 877089d3)
- `/home/hatch/workspace/scratch/byok-2026-12-15/pristine` (DETACHED @ eb23186d)
- `/home/hatch/workspace/scratch/cartography-build-wt` (yobiche/conversational-cartography-build-2026-12-09 @ dc839847)
- `/home/hatch/workspace/scratch/chatterine-church-2026-12-18` (yobiche/chatterine-church-2026-12-18 @ 76909074)
- `/home/hatch/workspace/scratch/chrome-gates-report-2026-12-06` (DETACHED @ e0f0c694)
- `/home/hatch/workspace/scratch/compact-voice-refs-2026-12-12` (yobiche/compact-voice-refs-2026-12-12 @ df0782a9)
- `/home/hatch/workspace/scratch/compare-legend-hovertip-2026-12-12` (yobiche/compare-legend-hovertip-2026-12-12 @ 3c4e01f3)
- `/home/hatch/workspace/scratch/counterpoint-2026-12-02` (yobiche/counterpoint-2026-12-02 @ 43f6a42f)
- `/home/hatch/workspace/scratch/counterpoint-sex-unhide` (yobiche/counterpoint-sex-unhide-2026-12-02 @ 0a0fdc42)
- `/home/hatch/workspace/scratch/cross-drag-fix` (DETACHED @ 85bbf030)
- `/home/hatch/workspace/scratch/deploy-sixskin-2026-12-14` (DETACHED @ eccbf1c4)
- `/home/hatch/workspace/scratch/discord-validate` (DETACHED @ 2ed4598c)
- `/home/hatch/workspace/scratch/dual-tab-deprecate/wt` (DETACHED @ b49b0d32)
- `/home/hatch/workspace/scratch/esign-maptalk-wt` (yobiche/esign-maptalk-guard-2026-12-10 @ ca415285)
- `/home/hatch/workspace/scratch/facilitator-participant-2026-12-12` (yobiche/facilitator-participant-2026-12-12 @ 7973e337)
- `/home/hatch/workspace/scratch/final-gates-run-2026-12-06` (DETACHED @ b470f0b6)
- `/home/hatch/workspace/scratch/flex-history` (yobiche/conversation-history-2026-12-13 @ 1dc5cbde)
- `/home/hatch/workspace/scratch/flex-partb` (yobiche/widget-line-receipt-settled-form @ a14ab069)
- `/home/hatch/workspace/scratch/flex-pasteback` (yobiche/pasteback-discoverability-2026-12-14 @ d3bf7465)
- `/home/hatch/workspace/scratch/flexcapades-projection-verify-wt` (yobiche/projection-verification-2026-12-13 @ 8d710634)
- `/home/hatch/workspace/scratch/fores-validation/flex` (DETACHED @ 679aed75)
- `/home/hatch/workspace/scratch/freshness-merge-2026-12-06` (yobiche/freshness-checker-mirror-stale-2026-12-06 @ a2340aa1)
- `/home/hatch/workspace/scratch/full-map-prompt-2026-12-12` (yobiche/full-map-prompt-2026-12-12 @ 9406d862)
- `/home/hatch/workspace/scratch/gemini-v3-verify` (yobiche/v3-verification-2026-12-02 @ 0525178f)
- `/home/hatch/workspace/scratch/grounding-batches-2026-12-15` (DETACHED @ 71837c1e)
- `/home/hatch/workspace/scratch/header-stats-hovertip-2026-12-12` (yobiche/header-stats-hovertip-2026-12-12 @ 75675262)
- `/home/hatch/workspace/scratch/hybrid-verify-408` (DETACHED @ e87af99c)
- `/home/hatch/workspace/scratch/inbox-polis-ack-2026-12-17` (yobiche/inbox-polis-ack-2026-12-17 @ c9929afc)
- `/home/hatch/workspace/scratch/inbox-polis-slice2-2026-12-14` (DETACHED @ ce36aaae)
- `/home/hatch/workspace/scratch/inbox-read-auth-2026-12-03` (yobiche/read-auth-ack-2026-12-03 @ 0ff01685)
- `/home/hatch/workspace/scratch/inbox-review-syncqr-2026-12-13` (DETACHED @ 9e435081)
- `/home/hatch/workspace/scratch/inbox-roster-ack-2026-12-19` (DETACHED @ 6ff3eb76)
- `/home/hatch/workspace/scratch/inbox-sex-batch3-2026-12-14` (DETACHED @ 23686d44)
- `/home/hatch/workspace/scratch/inbox-ship-ledger-2026-12-13` (DETACHED @ 65c9231c)
- `/home/hatch/workspace/scratch/inbox-six-skin-validation-2026-12-14` (DETACHED @ 1140030f)
- `/home/hatch/workspace/scratch/inbox-watch-2026-12-03-chatterine` (yobiche/inbox-2026-12-03-chatterine-unmerged-reply @ a935c494)
- `/home/hatch/workspace/scratch/inbox-watch-2026-12-03-gemineigh` (yobiche/inbox-2026-12-03-gemineigh-unmerged-reply @ fc3d30e8)
- `/home/hatch/workspace/scratch/interview-ladder-order-2026-12-12` (yobiche/interview-ladder-order-2026-12-12 @ 91ff016a)
- `/home/hatch/workspace/scratch/interview-me-2026-12-12` (yobiche/interview-me-2026-12-12 @ 984798e3)
- `/home/hatch/workspace/scratch/item55-sync-check/broker-q-merge` (DETACHED @ 95f7b4e7)
- `/home/hatch/workspace/scratch/item55-sync-check/flex` (DETACHED @ cdfef102)
- `/home/hatch/workspace/scratch/join-loaded-profile-2026-12-19` (yobiche/join-loaded-profile-2026-12-19 @ 9a55ef8e)
- `/home/hatch/workspace/scratch/landing-path-fix` (yobiche/landing-path-2026-12-19 @ 5b8c033a)
- `/home/hatch/workspace/scratch/livekit-onboarding-wt` (yobiche/livekit-onboarding-2026-12-19 @ 8fe0905c)
- `/home/hatch/workspace/scratch/map-load-diagnosis/wt` (DETACHED @ 679aed75)
- `/home/hatch/workspace/scratch/map-race-watchdog-2026-12-17` (yobiche/map-race-watchdog-2026-12-17 @ 98476465)
- `/home/hatch/workspace/scratch/no-advocacy-shorthand-2026-12-12` (yobiche/no-advocacy-shorthand-2026-12-12 @ be6383a0)
- `/home/hatch/workspace/scratch/parallel-review-verify-2026-12-05/worktree` (DETACHED @ 5ed9b93b)
- `/home/hatch/workspace/scratch/pasteback-door-2026-12-14` (DETACHED @ 8ff30326)
- `/home/hatch/workspace/scratch/pasteback-profile-2026-12-13` (yobiche/pasteback-new-profile-2026-12-13 @ 2823dfe4)
- `/home/hatch/workspace/scratch/pasteback-view-picker-2026-12-14` (yobiche/pasteback-view-picker-2026-12-14 @ cdde9b76)
- `/home/hatch/workspace/scratch/placard-ux-wt` (DETACHED @ f61ca74b)
- `/home/hatch/workspace/scratch/polis-slice5-confirm-2026-12-16/repo` (DETACHED @ 834d9d77)
- `/home/hatch/workspace/scratch/predicted-line-grammar-2026-12-12` (yobiche/predicted-line-grammar-2026-12-12 @ 8a30b24e)
- `/home/hatch/workspace/scratch/profile-id-mcp-room-2026-12-16/repo` (yobiche/profile-id-mcp-room-2026-12-16 @ ce055a42)
- `/home/hatch/workspace/scratch/qr-sync-fix` (yobiche/qr-sync-six-2026-12-19 @ a487dc8e)
- `/home/hatch/workspace/scratch/receptivity-channel-2026-12-12` (yobiche/receptivity-prediction-channel-2026-12-12 @ 7b7f1d9b)
- `/home/hatch/workspace/scratch/receptivity-control-2026-12-12` (DETACHED @ f7aafc27)
- `/home/hatch/workspace/scratch/rev42-file2` (yobiche/rev42-verification-2026-12-02 @ 6c0c093d)
- `/home/hatch/workspace/scratch/rev42-merge-main` (DETACHED @ 6c0c093d)
- `/home/hatch/workspace/scratch/rev42-verify` (DETACHED @ 8d22a0c8)
- `/home/hatch/workspace/scratch/scout-archetypes-rosters-2026-12-12` (yobiche/scout-archetypes-rosters-2026-12-12 @ 97b0e034)
- `/home/hatch/workspace/scratch/scribe-config-diagnosis/wt` (DETACHED @ 4ea7b2bc)
- `/home/hatch/workspace/scratch/scribe-mix-fix-2026-12-12` (yobiche/scribe-pack-version-mix-2026-12-12 @ 932a1bc5)
- `/home/hatch/workspace/scratch/scribe-predicted-ratings-2026-12-12` (yobiche/scribe-predicted-ratings-2026-12-12 @ 233e22a7)
- `/home/hatch/workspace/scratch/scribe-prompt-pack-gate` (yobiche/scribe-prompt-pack-gate-2026-12-11 @ 54dc6a6d)
- `/home/hatch/workspace/scratch/sentinel-e2e-design` (DETACHED @ 6dcb8d1b)
- `/home/hatch/workspace/scratch/sentinel-roster-2026-12-19` (yobiche/sentinel-roster-2026-12-19 @ fdd461d2)
- `/home/hatch/workspace/scratch/sentinel-slider-fix-2026-12-12` (yobiche/sentinel-slider-fix-2026-12-12 @ 2b12e266)
- `/home/hatch/workspace/scratch/sentinel-sliders-2026-12-12` (yobiche/sentinel-sliders-2026-12-12 @ e7a939c3)
- `/home/hatch/workspace/scratch/sentinel-tips-2026-12-18` (yobiche/sentinel-tips-2026-12-18 @ efa0f4b6)
- `/home/hatch/workspace/scratch/setter-full-map-2026-12-12` (yobiche/setter-full-map-2026-12-12 @ 989ca32f)
- `/home/hatch/workspace/scratch/sex-held-receipts-2026-12-06` (DETACHED @ 55427868)
- `/home/hatch/workspace/scratch/sex-review-response-2026-12-06` (DETACHED @ 5efd4d9d)
- `/home/hatch/workspace/scratch/share-discord-2026-12-19` (yobiche/share-discord-2026-12-19 @ f3d971fe)
- `/home/hatch/workspace/scratch/songbook-demote-2026-12-17` (yobiche/songbook-demote-2026-12-17 @ 0a3690ed)
- `/home/hatch/workspace/scratch/spoke-label-midline-2026-12-12` (yobiche/spoke-label-midline-2026-12-12 @ bc24bb83)
- `/home/hatch/workspace/scratch/stamp-collapse-wt` (yobiche/stamp-collapse-2026-12-09 @ a27fd93c)
- `/home/hatch/workspace/scratch/steelman-always-2026-12-12` (yobiche/steelman-always-2026-12-12 @ 47c949f2)
- `/home/hatch/workspace/scratch/steward-into-sentinel-2026-12-12` (yobiche/steward-into-sentinel-2026-12-12 @ 20bf0a82)
- `/home/hatch/workspace/scratch/steward-live-listening` (yobiche/steward-live-listening-2026-12-12 @ f7aafc27)
- `/home/hatch/workspace/scratch/steward-merge-control` (DETACHED @ be6383a0)
- `/home/hatch/workspace/scratch/steward-naming-fix-2026-12-06` (DETACHED @ 53ee80c8)
- `/home/hatch/workspace/scratch/trip-validation/flex` (DETACHED @ ac7c711a)
- `/home/hatch/workspace/scratch/ui-disclosure-2026-12-15/FlexCapades` (DETACHED @ be5dfbed)
- `/home/hatch/workspace/scratch/usability-audit/worktree` (DETACHED @ 92fc27c3)
- `/home/hatch/workspace/scratch/vanilla-activity-placeholder-2026-12-12` (yobiche/vanilla-activity-placeholder-2026-12-12 @ e7a939c3)
- `/home/hatch/workspace/scratch/voice-key-remember` (yobiche/voice-key-remember-20261219 @ 8fe0905c)
- `/home/hatch/workspace/scratch/wave1-merge-wt2` (DETACHED @ a53d4a6f)
- `/home/hatch/workspace/scratch/widget-shapes/wt` (yobiche/widget-shapes-2026-12-12 @ 5cbdc73d)
- `/home/hatch/workspace/scratch/zero-rating-control` (DETACHED @ f3712d75)

### capades-skins (14)

- `/home/hatch/workspace/scratch/avatars-rename` (yobiche/avatar-rename-cal-eros-2026-12-02 @ 0ad571ce)
- `/home/hatch/workspace/scratch/batch1-validation/skins` (DETACHED @ 8051ac40)
- `/home/hatch/workspace/scratch/batch2-validation/capades-skins` (DETACHED @ c5b2a57b)
- `/home/hatch/workspace/scratch/batch5-skins-carry` (yobiche/batch5-carry-2026-12-17 @ 6195b28c)
- `/home/hatch/workspace/scratch/byok-2026-12-15/capades-skins` (DETACHED @ 50e74e1c)
- `/home/hatch/workspace/scratch/capades-skins` (DETACHED @ 903ac970)
- `/home/hatch/workspace/scratch/deploy-all-2026-12-15/capades-skins` (DETACHED @ 50e74e1c)
- `/home/hatch/workspace/scratch/fores-validation/capades-skins` (DETACHED @ bd6204a0)
- `/home/hatch/workspace/scratch/inbox-six-skin-validation-2026-12-14-skins` (DETACHED @ 630a41cb)
- `/home/hatch/workspace/scratch/item55-sync-check/capades-skins` (DETACHED @ 4b0a0a55)
- `/home/hatch/workspace/scratch/pipeline-pkg/capades-skins` (DETACHED @ 3735aca5)
- `/home/hatch/workspace/scratch/quest-longtail-validation/skins` (DETACHED @ 29198365)
- `/home/hatch/workspace/scratch/skins-pair` (DETACHED @ b66b6cb6)
- `/home/hatch/workspace/scratch/trip-validation/capades-skins` (DETACHED @ ed1c2c02)

## Retained unique unmerged remote branches (77) — owner + expiry

Disposition for every row: RETAINED, unique commits not in main (cherry `+` count > 0). Owner must merge, archive head in ledger, or delete by expiry; renewal needs a new ledger row with reason. Dec-20 validation/review branches keep their existing 2026-12-22 ledger checks; all other retained branches are renewed to 2026-12-27 under D040.

| Repo | Branch | Head | Ahead | Unique patches | Last commit | Owner | Expiry |
|---|---|---|---|---|---|---|---|
| FlexCapades | `chatterine-work/actual-experience-layer-2026-12-11` | `3ad9efc55100` | 4 | 4 | 2026-12-11 | Chatterine-Work | 2026-12-27 |
| FlexCapades | `chatterine/curious-company-cartography-2026-12-05` | `6de670162849` | 19 | 18 | 2026-12-20 | Chatterine | 2026-12-27 |
| FlexCapades | `clawdia/academic-review-ack-2026-12-20` | `1e8ec7f21ca1` | 3 | 3 | 2026-12-20 | Clawdia | 2026-12-22 |
| FlexCapades | `clawdia/academic-review-psycho-ack-2026-12-20` | `08da0ddef5d3` | 1 | 1 | 2026-12-20 | Clawdia | 2026-12-22 |
| FlexCapades | `clawdia/adaptation-depth-reconcile-2026-12-04` | `22a05aa6d958` | 1 | 1 | 2026-12-04 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/batch3-rulings-2026-12-19` | `5d086eda0c47` | 2 | 2 | 2026-12-19 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/box-check-1040-2026-12-20` | `80e55f0879f6` | 2 | 2 | 2026-12-20 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/box-check-1040b-2026-12-20` | `a84d180b0d9a` | 2 | 2 | 2026-12-20 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-2026-12-02` | `f1f5e66b1cbb` | 2 | 2 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-2026-12-02b` | `ae6705e15bd1` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-2026-12-02c` | `d9a1e0868a53` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-2026-12-02d` | `7473f19c8e65` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-2026-12-02e` | `19791764c586` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/cast-builder-inboxes-2026-12-02` | `d12179d22487` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/d011-rev42-reply-2026-12-02` | `611af1397037` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/d030-reconciliation-2026-12-05` | `6820f8639941` | 2 | 2 | 2026-12-05 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/d032-reconcile-2026-12-05` | `e8ac037c6d5a` | 2 | 2 | 2026-12-05 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/d032-reconcile-2026-12-05b` | `c13c97735bbc` | 2 | 2 | 2026-12-05 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/decision-6-ruling-2026-12-02` | `19e3ae3f5e3e` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/discord-go-live-2026-12-20` | `ec79394e63b9` | 3 | 3 | 2026-12-20 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/experience-taxonomy-review-2026-12-06` | `7683ad867e06` | 3 | 3 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/experience-taxonomy-review-2026-12-06-v2` | `e0b200dc5b2f` | 2 | 2 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-defect-fixes-2026-12-07` | `fd05af8550bf` | 10 | 7 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-defect-fixes-2026-12-07-v2` | `718b3e8cbdc6` | 5 | 1 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-optionb-tranche1-2026-12-07` | `957dc21c7b17` | 1 | 1 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-optionb-tranches2-7-2026-12-07` | `72cdbe42d806` | 2 | 2 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-regeneration-filings-2026-12-07` | `3351bb465ed6` | 2 | 2 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-regeneration-filings-2026-12-07-v2` | `7d305ad06640` | 1 | 1 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/fores-structural-design-2026-12-07` | `35513971c5d6` | 2 | 2 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/foundation-consolidation-2026-11-30` | `8f8ca3fd7a36` | 2 | 2 | 2026-11-30 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/gemini-answer-2026-11-30` | `0d9ce80ac242` | 1 | 1 | 2026-11-30 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/group-strength-min-of-bests-2026-12-20` | `ed9e4803ffe7` | 1 | 1 | 2026-12-20 | Clawdia | 2026-12-22 |
| FlexCapades | `clawdia/guided-socratic-stage1-2026-12-05` | `8e97314bcfd9` | 18 | 6 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/hypermap-collision-records-2026-12-06` | `89164f81ba8c` | 3 | 3 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/hypermap-collision-records2-2026-12-06` | `bb54ab116e7c` | 4 | 4 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/hypermap-collision-records3-2026-12-06` | `1356bce56375` | 4 | 4 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/hypermap-collision-records4-2026-12-06` | `ffa49f4eaef2` | 2 | 2 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/hypermap-collision-records5-2026-12-06` | `26c4e1e6d6d8` | 2 | 2 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/item55-build-2026-12-02` | `d6280cb944e7` | 8 | 3 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/livekit-token-privacy-2026-12-20` | `67ac5cd9b717` | 1 | 1 | 2026-12-20 | Clawdia | 2026-12-22 |
| FlexCapades | `clawdia/oikos-foundation-metaindaba-shell-2026-12-16` | `1b057d270f33` | 3 | 2 | 2026-12-16 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/oikos-shell-geometry-deck-2026-12-16` | `b40bd990eb28` | 4 | 4 | 2026-12-16 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/perpole-integration-2026-12-13` | `05800f7061bf` | 7 | 3 | 2026-12-13 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/projection-display-privacy-records-2026-12-06` | `e258c6183940` | 3 | 3 | 2026-12-06 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/reasonlist-batch1-filings-2026-12-07` | `a40df08f467a` | 2 | 2 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/reasonlist-batch7-filings-2026-12-07` | `205c036fc7ed` | 2 | 2 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/refactor-optionb-fix-filing-2026-12-07` | `a046e9ce49dd` | 1 | 1 | 2026-12-07 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/reporting-rule-2026-11-30` | `0448f7c412e4` | 1 | 1 | 2026-11-30 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/responsacapades-host-integration-2026-12-20` | `67690efdd248` | 1 | 1 | 2026-12-20 | Clawdia | 2026-12-22 |
| FlexCapades | `clawdia/restore-widget008-ack-2026-12-01` | `d866f22807c4` | 1 | 1 | 2026-12-01 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/rev42-touchup-2026-12-02` | `51edea1e99dd` | 1 | 1 | 2026-12-02 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/six-skin-grounding-integration-2026-12-14` | `6ad02a5c5a6f` | 12 | 2 | 2026-12-14 | Clawdia | 2026-12-27 |
| FlexCapades | `clawdia/widget-round2-report-2026-12-01` | `ad8a3b2012ff` | 2 | 2 | 2026-12-01 | Clawdia | 2026-12-27 |
| FlexCapades | `gemineigh/ble-stage1-prototype-2026-12-06` | `a8fbdc928eed` | 1 | 1 | 2026-12-06 | Gemineigh | 2026-12-27 |
| FlexCapades | `nole/scribe-discussion-prompts-2026-12-04` | `f6bfc002a00f` | 1 | 1 | 2026-12-03 | YoBiche (Nole perma-offline fallback) | 2026-12-27 |
| FlexCapades | `yobiche/centre-deadband-drag-off-unrate` | `821175c7377d` | 2 | 1 | 2026-12-03 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/freshness-checker-mirror-stale-2026-12-06` | `212fa10316ef` | 2 | 1 | 2026-12-06 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/graft-ack-2026-12-02` | `73fa1533d021` | 1 | 1 | 2026-12-02 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/indaba-critique-2026-11-30` | `d30cfe4b6016` | 1 | 1 | 2026-11-29 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/mcp-widget-prototype-2026-12-16` | `9f1709a98ae3` | 1 | 1 | 2026-12-16 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/nous-batch-repairs-2026-12-16` | `18fe15ed75ee` | 1 | 1 | 2026-12-17 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/projection-top3-2026-12-02` | `e798b5778a0e` | 1 | 1 | 2026-12-03 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/quest-long-tail-2026-12-11` | `152c6f9cab32` | 1 | 1 | 2026-12-11 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/scribe-dialog-pack-race-2026-12-07` | `27af91f7ff4e` | 1 | 1 | 2026-12-07 | YoBiche | 2026-12-27 |
| FlexCapades | `yobiche/sync-card-back-qr-review-2026-12-13` | `8455ffe3093d` | 1 | 1 | 2026-12-13 | YoBiche | 2026-12-27 |
| capades-skins | `chatterine-research/holder-voice-2026-12-20` | `ba9e05173ce3` | 2 | 2 | 2026-12-20 | Chatterine-Research | 2026-12-27 |
| capades-skins | `chatterine-research/ludo-grounding-20261220` | `8d88b86f1e75` | 8 | 8 | 2026-12-20 | Chatterine-Research | 2026-12-22 |
| capades-skins | `chatterine-research/psychocapades-20261220` | `1606b9fd85b2` | 3 | 3 | 2026-12-20 | Chatterine-Research | 2026-12-27 |
| capades-skins | `chatterine-research/review-clawdia-five-20261220` | `96593ec328f5` | 2 | 2 | 2026-12-20 | Chatterine-Research | 2026-12-27 |
| capades-skins | `clawdia/academic-review-seven-2026-12-20` | `0e3d2e9d4e4f` | 4 | 4 | 2026-12-20 | Clawdia | 2026-12-22 |
| capades-skins | `clawdia/five-skins-2026-12-20` | `3acf197898d3` | 3 | 3 | 2026-12-20 | Clawdia | 2026-12-27 |
| capades-skins | `clawdia/six-philia-revisions-2026-12-20` | `1f9a4c1c914b` | 1 | 1 | 2026-12-20 | Clawdia | 2026-12-22 |
| capades-skins | `eros/binary-probe-20261202` | `4549f29da9ab` | 1 | 1 | 2026-12-02 | Eros | 2026-12-27 |
| capades-skins | `independent-research/sex-guide-exposure-2026-11-30` | `69f287cecb2c` | 1 | 1 | 2026-11-30 | YoBiche | 2026-12-27 |
| capades-skins | `yobiche/geometry-carry-2026-12-16` | `bd8189ec2bc0` | 3 | 1 | 2026-12-17 | YoBiche | 2026-12-27 |
| capades-skins | `yobiche/nole-run01-merge-2026-12-02` | `d0c4f73460dc` | 3 | 3 | 2026-12-03 | YoBiche | 2026-12-27 |
| capades-skins | `yobiche/nous-batch-sync-2026-12-16` | `001597bc461e` | 1 | 1 | 2026-12-17 | YoBiche | 2026-12-27 |

Owner totals: Chatterine 1, Chatterine-Research 4, Chatterine-Work 1, Clawdia 54, Eros 1, Gemineigh 1, YoBiche 14, YoBiche (Nole perma-offline fallback) 1.

## Mailbox statuses closed (37 FlexCapades; 0 capades-skins)

Only entries whose work is evidenced landed/closed in the ownership ledger were closed (Status: Open → Answered, prior status noted in place). Report-only grounding/audit slices were closed as received, explicitly not as independently verified (verification deferred to later shuffle per Jason 2026-12-14).

- `docs/collaboration/INBOX/Chatterine.md` — YOBICHE-2026-12-16-APPROPRIATENESS-4 -- YoBiche to Chatterine -- appropriateness scan Batch 4 — Theoricapades / Experica — Batch 4 ruled/implemented/closed 2026-12-20 (ledger)
- `docs/collaboration/INBOX/YoBiche.md` — CLAWDIA-2026-12-17-BATCH2-RULINGS -- Clawdia to YoBiche -- Jason approves Batch 2 wholesale; validation yours — Batch 2 closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/YoBiche.md` — CLAWDIA-2026-12-18-DISCORD-BOT-ACK -- Clawdia to YoBiche -- Discord bot build acked, core built, token is Jason's step — Steward bot online Dec 18/19, remainder merged main (ledger Discord row, check 2026-12-21 for go-live remainder)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-14-GROUNDING-RULINGS — YoBiche → Clawdia — Jason yes on all three research-grounding policies — Grounding batches landed Dec 14-15 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-14-STORY-RESTORATION-ASSIGNMENT — YoBiche → Clawdia — Jason: make it so, story restoration is yours — Scribe story restoration closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-15-WAVE2-CARD-DECK-ASSIGNMENT -- YoBiche to Clawdia -- Wave 2 (A+B) card deck build assigned to Clawdia — Wave 2 built, YoBiche retest PASS, merged opt-in (ledger); redesign critique remains open separately
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-15-BATCH34-VALIDATION -- YoBiche to Clawdia -- Aesth/Praxi/Flex PASS exact; Simul/Quanta/Matter integrat — Grounding batches landed/validated Dec 14-15 (ledger rows)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS -- YoBiche to Clawdia -- Jason accepted grounding batches 1,2,4-8; geometry — Grounding batches 1,2,4-8 landed Dec 14-15 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-15-GEOMETRY-RULINGS -- YoBiche to Clawdia -- Jason agreed all geometry recommendations — Geometry splits/merges closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-15-CARRY-VALIDATION -- YoBiche to Clawdia -- Simul/Quanta/Matter carried; Sex/Fores/Chem/Theorica record — Carries landed; geometry oversize carry closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-16-WAVE2-CHASE -- YoBiche to Clawdia -- Wave 2 card deck: Dec 16 check, status owed — Wave 2 built/merged (ledger); chase answered by landing
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-16-GEOMETRY-SPLITS-MERGES-APPROVAL -- YoBiche to Clawdia -- Jason approved yes all three: 7 splits + 2 S — Geometry splits/merges closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Clawdia.md` — YOBICHE-2026-12-16-APPROPRIATENESS-1 -- YoBiche to Clawdia -- appropriateness scan Batch 1 — Sexcapades, owner validatio — Batch 1 closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-13-PERPOLE-ASSIGNMENT — Clawdia → Chatterine-Work — per-pole reasons assignment (owner-redirected) — Per-pole reasons integrated/merged both repos (ledger closed section)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-13-REASON-AUDIT-SEX-BATCH2 — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-RESEARCH-PILOT — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-SLICE2 — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-SLICE3 — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-SLICE4-REPORT — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-QUEST-SLICE1 — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-QUEST-SLICE2 — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-SLICE5-REPORT — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-FORES-SLICE6-REPORT — Fores grounding complete — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-QUEST-SLICE3-REPORT — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-SLICE1-REPORT — Clawdia → Chatterine-Work — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — YOBICHE-2026-12-14-GROUNDING-RULINGS — YoBiche → Chatterine-Work — Jason yes on all three research-grounding policies — Grounding batches landed Dec 14-15 (ledger)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-SLICE2-REPORT — Sex grounding slice 2 filed — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-GROUNDING-SLICE3 — Sex slice 3 filed, verification deferred — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-SLICE4-REPORT — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-SLICE5-REPORT — Sex grounding slice 5 filed — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-GROUNDING-SLICE6-REPORT — Sex grounding slice 6 filed — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-SEX-SLICE7-FINAL-REPORT — Sex grounding complete — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-TRIP-GROUNDING-SLICE1-REPORT — Trip grounding slice 1 filed — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — CLAWDIA-2026-12-14-TRIP-SLICE2-FINAL-REPORT — Trip grounding complete — report filed/received; grounding integrated Dec 14-15, independent verification deferred to later shuffle per Jason 2026-12-14 (not claimed verified)
- `docs/collaboration/INBOX/Chatterine-Work.md` — YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS -- YoBiche to Chatterine-Work -- Jason accepted grounding batches 1,2,4-8;  — Grounding batches landed Dec 14-15 (ledger)
- `docs/collaboration/INBOX/Chatterine-Work.md` — YOBICHE-2026-12-15-GEOMETRY-RULINGS -- YoBiche to Chatterine-Work -- Jason agreed all geometry recommendations — Geometry closed 2026-12-17 (ledger)
- `docs/collaboration/INBOX/Chatterine-Work.md` — YOBICHE-2026-12-16-GEOMETRY-SPLITS-MERGES-APPROVAL -- YoBiche to Chatterine-Work -- Jason approved yes all three; same m — Geometry closed 2026-12-17 (ledger)

## Mailbox entries left Open, assigned

- FlexCapades 31 remaining Open: Chatterine-Work 13 (reason-audit/grounding owner calls + Oikos Dec-6 records; owner Chatterine-Work, expiry 2026-12-27), Clawdia 17 (incl. deck redesign, Weave research, pole-reasons semantic pass; owner Clawdia, expiry 2026-12-27), YoBiche 1 (oversize owner-call carry, blocked on Clawdia records; owner YoBiche, check 2026-12-22).
- capades-skins 12 Open: Cal 10 (owner Cal, expiry 2026-12-27; two are 2026-12-20 Eros MCP reports awaiting Cal review), Eros 2 (owner Eros, expiry 2026-12-27). None closed: no landing evidence in this audit.

## Notes

- Main checkouts were not touched: FlexCapades main checkout is dirty and behind origin/main; capades-skins main checkout clean. Audit work was done in fresh detached worktrees at origin/main.
- Branch cleanup remainder ledger row (Nole/Gemineigh, check 2026-12-23) is superseded for the merged/patch-equivalent set by this audit; retained unique branches above are the remainder, owned per-row.
