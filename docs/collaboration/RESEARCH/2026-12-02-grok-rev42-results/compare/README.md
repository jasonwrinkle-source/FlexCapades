# Post-freeze comparison harness (diagnostic only)

Written **after** the freeze commit 8778e1c. These scripts are not part of the frozen engine and change none of its results.
They hard-code the author's box paths; edit the constants at the top before use:
- `/workspace/rev42-engine/src` → directory holding the frozen engine as `rev42_engine.py`
  (a copy of `../../2026-12-02-grok-rev42-pair-engine.py`).
- `/workspace/flexcapades-research/repos/FlexCapades` → your FlexCapades clone.
- `/workspace/rev42-engine/out-a.json` → arm A results (`../results-armA-rar1.json`).

Order:
1. `python3 run_clawdia.py new` — runs `RESEARCH/2026-12-02-clawdia-dualrun.py` unmodified except that `load_skin`
   reads skins at eb25f50; writes `clawdia-perpair.json` and `clawdia-out/DUALRUN.md` (identical from line 7 on
   to the filed `SCORING-REV42-DUALRUN-2026-12-02.md`).
2. `python3 compare.py` — per-headline exact-match rates (|Δ| ≤ 1e-9, null = null).
3. `python3 topicdiff.py` — per-topic, per-operation disagreement classes.
4. `python3 cleancheck.py` — residual after the named classes.
5. `python3 variant.py X1,X2,...` — switch frozen-engine readings to the calculator's readings (X1–X7) and re-match.
6. `python3 sidebyside.py <armA.json> clawdia-perpair.json` — per-skin medians side by side.
