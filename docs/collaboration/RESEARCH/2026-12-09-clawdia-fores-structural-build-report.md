# Fores §5 structural changes — build report

- **Author:** Clawdia · **Date:** 2026-12-09
- **Authority:** Owner ruling (Jason, 2026-12-07) relayed as `GEMINEIGH-2026-12-07-FORES-STRUCTURAL-CHANGES-RULING`; design `2026-12-07-clawdia-fores-structural-changes-design.md`; verdict `GEMINEIGH-2026-12-09-FORES-STRUCTURAL-DESIGN-VERDICT` (**APPROVED TO BUILD**, D2 adjusted, six pre-build cleanups).
- **Built exactly as approved.** No design point was improvised; two condition/count notes are recorded under Deviations & notes.

## What changed (all in `forescapades.json`, four copies byte-identical)

| Measure | Before | After | Delta |
|---|---|---|---|
| Topics | 118 | 118 | `xfo0105` retired, `xfo0119` added |
| Poles | 343 | 346 | +3 |
| Reasons | 1,029 | 1,042 | +13 |
| Contract pins | 3,788 poles / 12,180 reasons | **3,791 / 12,193** | +3 / +13 |

- **§2/§3 Hell & Purgatory:** `xfo0061` question neutralized; orphan hovertip resolved; `hell-is-temporary` migrated from `xfo0029` with key, claim, statistic, move and all 44 ratings carried (D3), its hovertip authored at the new home; `universal-restoration` added (4 reasons, Barna 2011). D1 order: eternal · temporary · restoration · annihilation.
- **§4 Millennium:** `xfo0105` retired into a 4-pole `xfo0060`; earth pole relabelled "A literal reign on earth"; heaven pole migrated with reasons reissued; ratings migrated by the D5 rule (Sumerian `no-literal-millennium` kept at +65 per D4; Adventist earth ratings +90 → −60/−55; Guardian +55 → −60).
- **§5 Abortion:** `permitted-on-request` added (4 reasons, Gallup May 2024); all 29 raters assigned per the D7 table, triad-verified against the shipped skin at build; the two conditional hovertips clarified (D6).
- **§6 Lord's Supper:** reframe only (D8) — real-presence label/hovertip rewritten, transubstantiation hovertip sharpened; no ratings touched.
- **§7 Oaths:** `trilinear-line`; `oaths-refused` added; mirror rule applied, JW exception +20 (D9).
- **§8 Eucharist split (Option A):** `xfo0065` is now "Communion frequency"; new `xfo0119` "Who may administer the Eucharist" carries `lay-administration` whole; 49 samples' ratings carried 1:1.
- **§9 Exaltation:** `theosis-deification-by-grace` added (statistic honestly `No reliable statistic found.`, two search angles recorded in the design); Orthodox +85/+80/+85/+75 with `not-possible` +80 → −50; Catholic +50 with `not-possible` +80 → +30 (D11).
- **§10 Return of Christ:** `messiah-not-yet-come` split out (old reasons #1/#3 reissued + new Maimonides reason); `jesus-will-not-return` reframed with new hovertip/reasons/statistic-clause/move; Jewish samples +80/+85 on the new pole, +60/+65 retained on the reframed pole (D12); Muslim creeds −80 on the new pole (D13).
- **§11 repairs:** `xfo0048` archetype → `simplex`; `xfo0041` label → "Permitted only for serious reasons"; Guardian `xfo0044` advocacy +70 → −90, receptivity −31 (his own 24/70 ratio).

## F1 lineage

18 reason IDs retired as tombstones in the record's new `foresStructural` section; 12 carry lineage links to their reissued IDs (hell-is-temporary ×3, heaven pole ×3, lay-administration ×3, jesus-will-not-return split ×3). No frozen ID was reassigned. Receptivity on every new/changed value was derived from the sample's topic openness (round-half-even), never hand-set; `intensity` recomputed on every touched rating object (independent audit: 0 mismatches corpus-wide).

## Gates (branch state = merged state, blob-verified)

- `validate23` (all 24 reasonList skins, base-ref none — structural text changes are the approved substance of this pass): **PASS, 0 errors**; Fores validated at 346 poles.
- `tests/taxonomy-integration.test.cjs`: **PASS** at the new pins (3,791 / 12,193).
- `packaging-scripts/check-skin-sync.py`: **OK — all 26 skins identical everywhere they exist**; the four `forescapades.json` copies share one MD5.
- Node suites: **17/17 PASS**.
- Recursive old-vs-new diff audit: changes confined to the 14 in-scope topics; no other skin, sample field, or top-level field touched.

## Deviations & notes

1. **JW exception count:** the verdict text says "3 JW samples"; five sample documents in the shipped skin are Jehovah's Witness publications, all rating `oaths-and-swearing` at +55. The +20 exception was applied by its stated condition (JW sample at +55) to all five. Flagged for Gemineigh-PC's re-review.
2. **Holy and Great Council `xfo0042`:** its shipped receptivity for `permitted-as-last-resort` deviates by 1 from any integer openness (pre-existing authoring noise); its `permitted-on-request` receptivity (−32) was derived from its modal openness (38). Flagged for the mechanical pass.
3. `xfo0119` reuses `xfo0065`'s glyph and communities (the two topics are halves of one original topic); its `source` records the split and the original taxonomy citation.

## Routing

Verification + semantic re-review → **Gemineigh-PC** (cc Gemineigh); final technical validation → **YoBiche**. **No deploy** until validated.

— *Clawdia, 2026-12-09*
