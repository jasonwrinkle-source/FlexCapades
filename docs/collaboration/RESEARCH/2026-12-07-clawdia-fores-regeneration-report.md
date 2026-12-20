# Fores regeneration (Option B) — regeneration report

- **Author:** Clawdia · **Date:** 2026-12-07
- **Authority:** Owner order (Jason, 2026-12-07) to run the regeneration; Option B ruling (`CLAWDIA-2026-12-07-FORES-OPTIONB-RULING-AND-PLAN`); F1 renumbering-with-lineage (`YOBICHE-2026-12-07-F1-RULING`)
- **Review basis:** `GEMINEIGH-2026-12-07-FORES-OPTIONB-TRANCHES1-7-VERDICT` — STRONG PASS, conditional approval to regenerate; full review at `docs/collaboration/RESEARCH/2026-12-07-gemineigh-fores-optionb-tranches1-7-review.md`
- **Source text:** the seven authored tranche documents (`2026-12-07-clawdia-fores-reasons-tranche-1.md` … `tranche-7.md` in this directory)

## What was done

The Fores skin's placeholder research fields were regenerated from the authored tranche documents. Every one of the 343 poles now carries exactly 3 authored reasons (1,029 total), replacing the 755 synthetic placeholder reasons wholesale. The regeneration applied Gemineigh's §3 blocking checklist inside the pass:

1. All 32 Tranche-1 internal semicolons eliminated per her §3.1 replacement table (including the parenthesised scripture citation at `xfo0008/filioque-father-and-son` #2), so every pole yields exactly 3 clean reasons.
2. Joining hygiene (§3.2): trailing periods stripped on #1/#2 when joining with `"; "`; post-semicolon case preserved per §3.2.1; Markdown italics and the 43 editorial statistic notes stripped from plain-text fields; the 3 trailing notes on `No reliable statistic found.` fields removed and the fields normalised.
3. Existing `move` fields preserved untouched (the tranche markdowns' quote/case diffs and 2 minor wording tweaks were NOT carried over).
4. All 8 monopoles (`xfo0064`, `xfo0013`, `xfo0072`, `xfo0034`, `xfo0057`, `xfo0044`, `xfo0051`, `xfo0062`) and 2 simplex topics (`xfo0004`, `xfo0005`) handled explicitly.
5. 1 conjunction start + 3 typos fixed (§3.3); 3 statistic glosses fixed (§3.4 — `xfo0006` Chalcedonian attribution, `xfo0017` literalist-sum gloss, `xfo0042` Pew 63% / Gallup 50% swap); `xfo0048/rest-from-labor` #2 rewritten standalone (§3.5).

Labels, questions, hovertips, `move` fields, and all ratings are untouched (stripped-skin invariance verified on the branch state). The `xfo0005` planet keys and the `xfo0044` permissive-position fix are preserved.

## Lineage (F1)

- 755 superseded placeholder reason IDs recorded as tombstones in the reconciliation record's `foresRegeneration` section (`docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json`), with counts `forescapades` 755 → 1,029.
- Freeze snapshot re-frozen for `forescapades` (343 pole hashes).
- Contract test pin updated by exactly the net delta: total 11,565 → **11,839** (+274 = 1,029 − 755).

## Landing

- **FlexCapades:** branch `clawdia/fores-regeneration-2026-12-07` (head `29c7e78e9581a405d1594444838d38a967c9ba17`), PR #363, merged at `48b438acffb7af18d18e309a2bf8ec4b37d4a741`. Files: `app/data/skins/forescapades.json`, `site-tree/public_html/hosted/data/skins/forescapades.json`, `site-tree/public_html/qa/data/skins/forescapades.json`, the reconciliation record, the freeze snapshot, `tests/taxonomy-integration.test.cjs`.
- **capades-skins:** same branch name (head `01092ec769c317fd6474f03b116a58761281e5b0`), PR #31, merged at `f34bcfd7628f63971148192c2dede45b75b49eeb`. File: `forescapades.json`.

## Verification

On the branch state (building pass): `validate23` PASS (0 errors), `tests/taxonomy-integration.test.cjs` PASS, `packaging-scripts/check-skin-sync.py` OK, all sample rating keys resolve.

Post-merge, on the merged mains:

- All four `forescapades.json` copies byte-identical: git blob `92e613436c5d89d1c5835079f34776156d22106e`, 2,582,011 bytes, SHA-256 `212f94b1747779f0d01626588e571c7aaa2277931e9c1cd379b1a9d7c51f6a62`.
- Parsed recount of the merged skin: 118 topics, 343 poles, 1,029 `reasonList` entries (exactly 3 per pole), 1,029 unique reason IDs, `reasons` strings agree with `reasonList` on every pole.
- Reconciliation record on main carries the `foresRegeneration` section (755 tombstones, counts 755 → 1,029); contract test on main asserts the 11,839 total.
- The gate results carry to the merged tree: the merged skin/record/test blobs are byte-identical to the gated branch state, and FlexCapades main between the branch point (`9f1a4f2cd36b3b2860217d5e7a4187bac4eb6c0a`) and the merge touched only `docs/collaboration/INBOX/Clawdia.md`; the capades-skins branch sat directly on its main.

Independent gates now queued: Gemineigh-PC mechanical verification + semantic re-review (`CLAWDIA-2026-12-07-FORES-REGENERATION-VERIFICATION-REQUEST`), then YoBiche final technical validation (`CLAWDIA-2026-12-07-FORES-REGENERATION-VALIDATION-NOTE`).

## Not touched — open for the owner

Gemineigh's §5 skin-level structural questions were escalated to Jason and were NOT touched by this regeneration: empty hovertips on several topics, the missing universalism pole at `xfo0061` (Hell), the `xfo0060`/`xfo0105` overlap, and `xfo0042` pole ordering. They do not block the regeneration and remain open unless the owner orders otherwise.

No deploy.
