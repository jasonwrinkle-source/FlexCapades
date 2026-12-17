# Geometry splits/merges applied — 2026-12-16 — clawdia

Jason approved 2026-12-16 10:36, retry tapped 22:58. Applied exactly per
migration plan (`2026-12-16-clawdia-geometry-migration-plan.md`) by
`2026-12-16-geometry-scripts/apply_splits_merges.py` + `splits_data.py`
(deterministic; run in FlexCapades root and capades-skins `--flat`), plus
oversize-six labels/missing sides via `apply_geometry.py` (Simul, Matter,
Quanta, Chem, Theorica, Fores). Order between the two scripts does not
matter: no topic overlap (verified).

## Splits (7) — old axis rating archived, new end poles unrated

- Praxi xpr0069 -> 4 quad-sliders poles; 230/546 -> 232/550 poles/reasons.
- Simul xsi0074 -> 4; xsi0001/xsi0003 questions sharpened, no rating move.
- Quanta xqa0065 -> 4; xqa0050 ultralight -> fuzzy dark matter + QCD axion,
  4 -> 5 poles star-radar, other three poles keep ratings.
- Chem xch0075, xch0047 -> 4 each. Theorica xth0043 -> 4.
- Axis-itself reasons retired (6): Simul 2, Chem 2, Theorica 2, IDs in
  script log/record. Carried reason IDs verbatim; fresh reasons floor 2/pole.
- Sample fixtures: split topic rating removed (archived), lumped-pole key
  removed with intensity recomputed; counts updated. No rating invented.

## Merges (2 Sex) — survivor stands, never averaged, IDs verbatim

- PVC t0154 + Vinyl t0155 -> "PVC / vinyl" (t0154). Sounding t0089 +
  Urethral t0312 -> "Sounding / urethral play" (t0089); Catheters t0313
  separate. Sex 382 -> 380 topics, 747 -> 743 poles, 1,600 reasons carried.
- Validator (`taxonomy-integration.py`) now recognises recorded merges:
  retired topics absent, carried reason IDs keep original topic prefix.

## Re-freeze (same landing, local verified)

Snapshots regenerated, record23 poles/skins regenerated, Sex reconciliation
record updated with merge map, taxonomy test pins: Sex 743 poles, total
1,076; 23-set 3,999 poles / 12,883 reasons. Local gates PASS:
taxonomy-integration validate + check-links, taxonomy test, skin-sync
27/27 (app/hosted/qa/capades-skins identical after bundle build).

## Carry needed (connector per-file limit, YoBiche direct-git lane)

Oversize skin files cannot cross Clawdia's connector. Exact final MD5s
(app = hosted = qa = capades-skins, byte-identical):

- praxicapades 2fd0bebfb80e574340caadaa3eb31396 (844,439 B, under limit)
- simulcapades 328827a9b1ea2314d05871d369f7c5f3
- quantacapades 6343fe1272683f2a3e8e3a2d4e9af952
- chemcapades 3a2151fe8f8b18783e3aa05ee12eaea3
- theoricapades 648f0d93f3f44888c141296ddd40d0e9
- sexcapades 7ea17b1f2dd2ee70717bcb7e6227be68
- mattercapades 6ddbddb0cf8523181fdb426f04dab8f6 (geometry labels/sides)
- forescapades 688d16b021722c69a527752e085d656e (geometry labels/sides)

YoBiche: run both scripts from this record against fresh mains (or take
files matching MD5s), land skins both repos + snapshots + record23
(4.8MB) + Sex record + taxonomy test/validator pins in one landing,
validate. Until carry lands, main taxonomy stays green on pre-split
snapshots; do not land snapshots/test alone. Deploy package built from
the applied tree ships deck opt-in + merge + splits/merges; repo carry
reconciles to the same MD5s.

Undo: restore pre-change skin files + reopen pre-change profile export.
