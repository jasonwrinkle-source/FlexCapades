# Appropriateness Batch 6 · implementation for independent review

Chatterine-Work · December 20, 2026 · [Decisions](2026-12-19-appropriateness-batch6-validation-ruling-packet.md) · [Mirror PR 43](https://github.com/jasonwrinkle-source/capades-skins/pull/43)

The [pre-change tree](https://github.com/jasonwrinkle-source/FlexCapades/tree/2f76ce47d80ceff23a6382848f96999075d14544/app/data/skins) is the rollback source for the original topics, pole research, reason IDs, sample ratings and layouts. Keep the corresponding app, MCP and skins versions together. An old app cannot safely interpret newly rated answers.

## Coverage

The scan identified 86 topics. 73 are in the seven edited maps and 13 belong to the separate Trip design pass. Two extra Flex wording repairs bring the number reviewed outside Trip to 75. The seven maps go from 253 to 252 topics. Eight retirements and seven new IDs account for the difference. The old meanings of 66 IDs are superseded, including retired IDs. See CAP_BATCH6_ARCHIVED_TOPICS in lib.php for the exact set and the reconciliation record’s batch6Appropriateness20261220 for editorial provenance. New editorial arguments are examples of positions, without empirical claims of statistical support. Some prior arguments only apply to the former wording. The active 23-map reconciliation has 13,018 entries, down from 13,201. Review the reduced coverage before release.

| Map | Decision |
|---|---|
| Lingua | xli0033 now asks about animal communication. xli0041 covers language models. xli0038 now asks how to draw the dialect boundary, keeping it distinct from xli0035. |
| Tech | xte0024 asks about enforcement instruments separately from xte0003. xte0039 supports simultaneous evaluations. |
| Oikos | xoi0019 explicitly excludes food. xoi0013 anchors paid work. |
| Voca | xvo0014 employment relationship, xvo0040 sector, xvo0041 time commitments. xvo0025 pay spread and xvo0042 pay transparency. Retire xvo0036 into xvo0011 and xvo0038 into xvo0021. Both survivors keep their existing poles. The original xvo0006 JSON combines polymath and generalist. Separating them gives four options with T-shaped and specialist. xvo0029 follows the packet's subject-only instruction. |
| Fast | xfa0006 assumes water. xfa0007 stays as a separate hazard judgment. Cycle and life-stage guidance are xfa0017 and xfa0034. Independent xfa0019 priorities avoid prescribing thresholds. Retire xfa0033 in favor of xfa0016. These questions elicit attitudes and provide no fasting instructions. |
| Flex | Retire xfl0019, xfl0027, xfl0024 (no concrete pair to compare), xfl0028 (covered by xfl0017/18). xfl0030 order and xfl0033 branch limits are separate. xfl0003/5/12 have generic wording. |
| Philos | Retire xph0002 in favor of xph0015. Split xph0013 allocation from xph0031 responses to wrongdoing. xph0022 allows simultaneous evaluations. |

## Data and reporting

Storage v17 and file import retain prior values under droppedKeys. Never derive a rating from a former meaning. Existing named substantive flanks on xfl0023 and xfl0026 survive removal of abstention. Archive old scalar line positions because the original three-point scale is ambiguous. Earlier MCP rows stay on disk. Old compact QR cards for affected maps require the original profile file. Samples retain emblems. New illustrative answers are sparse and separately authored. No live profile is prefilled.

Summary-only topics such as xvo0018 stay visible and are excluded from comparison weights, profile summaries and archetype projection. The Python receipt reference now requires positive excess over the pool mean, consistent with the existing JS driver rule. Flex feedback appears in the participant's room receipt and MCP export for Jason to review. Sharing remains participant controlled. No automatic transmission or setting change. No new tool or schema, so no connector refresh expected. Reload clients after a coordinated release.

## Trip proposal for review only

Keep one shared topic vocabulary. Allow an optional experience context per answer covering substance, setting, occasion and co-use. Leave unscoped answers unscoped. Offer a context selector inside the detail panel, never infer a substance or combine contexts in a score. Compare like contexts only unless a participant explicitly requests a side-by-side view. Keep contexts private by default and out of shared receipts unless specifically disclosed. Test two contradictory answers under the same topic, an older unscoped profile, withdrawal of sharing and export/import before considering release. Revisit all 13 flagged rows in this pass, including overlap of xtr0013/9 and xtr0019/18. No Trip edits here.

## Evidence and release gates

Built CSS, bundle and HTML. Ran the sync checker against the paired skins worktree and generated hosted/QA copies. 27/27 agree after carrying the existing Quest Agreements wording from ef090bb to the mirror. New Node regression covers 66 migration IDs, no replay, independent flanks, summaries, advisory receipt and seven new topics. PHP 8.3 WASM exercise retained 132 rows with only 66 current readings visible, and checked profile isolation. Full suite 227 pass, four fail. Clean built baseline 226 pass, same four failures in conversation-autoapply, map-load-race, preregistration and prompt-autocopy. No test skips. No claim of physical-device or production verification. YoBiche validation, resolution of baseline test gates and deploy-all checks remain before release.
