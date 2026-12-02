# §10 Dual-run — old (sync-1.1) vs new (Rev 4.1) scoring, all 25 skins

Nonproduction calculator: `~/workspace/rev42/scripts/dualrun.py` (Python 3 stdlib, deterministic; skin data read from FETCH_HEAD of flexcapades-hotlist via `git show`). Machine-readable results: `results.json` beside this report.

New engine: Proposal §§3–6 — MS/FS per operation (τ=0.10), H1 appetite modulation (γ+=0.55, γ−=0.70), sign gate on ⊙, compatible-edges cross, limits excluded from compatibility but counted in Charted, fantasy set-aside for ⋈, Favorite ×1.25 either-member non-stacking, rar(t)=1 in the pair run. Old engine: GROUNDWORK formulas at Heat 0 — see Flags.

## Per-skin results

Medians [Q1–Q3] in percent. MS/FS unavailable = S (resp. Q) empty for that pair.

| Skin | Topics | Samples | Pairs | New Charted | Old Charted | Mutual cov. |
|---|---|---|---|---|---|---|
| dancecapades | 85 | 10 | 45 | 42.4 [40.3–87.1] | 36.3 [33.8–79.0] | 35.3 [27.1–41.2] |
| questcapades | 82 | 15 | 105 | 46.3 [31.1–48.2] | 42.9 [30.0–47.2] | 24.4 [22.0–31.7] |
| sexcapades | 370 | 38 | 703 | 12.2 [11.1–100.0] | 14.2 [12.4–100.0] | 10.5 [5.4–11.9] |
| aesthcapades | 50 | 8 | 28 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| biocapades | 46 | 6 | 15 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| chemcapades | 76 | 13 | 78 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| dharmacapades | 43 | 11 | 55 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| discoursecapades | 51 | 12 | 66 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| expericapades | 73 | 11 | 55 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| fastcapades | 33 | 5 | 10 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| forescapades | 118 | 58 | 1653 | 86.9 [74.8–90.7] | 81.8 [69.5–87.7] | 72.9 [62.7–84.7] |
| linguacapades | 40 | 5 | 10 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| mattercapades | 72 | 16 | 120 | 100.0 [98.6–100.0] | 100.0 [98.3–100.0] | 98.6 [98.6–100.0] |
| flexcapades | 32 | 7 | 21 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| metaindabacapades | 57 | 8 | 28 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| nouscapades | 55 | 7 | 21 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| philoscapades | 29 | 8 | 28 | 98.3 [96.6–100.0] | 99.0 [97.9–100.0] | 96.6 [95.7–96.6] |
| poliscapades | 111 | 51 | 1275 | 95.5 [93.7–100.0] | 95.9 [94.2–100.0] | 93.7 [90.1–95.5] |
| praxicapades | 75 | 13 | 78 | 100.0 [96.0–100.0] | 100.0 [94.4–100.0] | 96.0 [96.0–100.0] |
| quantacapades | 70 | 15 | 105 | 100.0 [96.4–100.0] | 100.0 [96.0–100.0] | 100.0 [92.9–100.0] |
| sagecapades | 54 | 16 | 120 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| simulcapades | 80 | 16 | 120 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| techcapades | 40 | 6 | 15 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| theoricapades | 74 | 18 | 153 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [97.3–100.0] |
| vocapades | 34 | 7 | 21 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |

| Skin | New MS ⋈ | New FS ⋈ | New MS ⊙ | New FS ⊙ | New MS ⊖ | New FS ⊖ | MS unavail ⋈/⊙/⊖ % |
|---|---|---|---|---|---|---|---|
| dancecapades | 71.3 [59.8–83.1] | 45.0 [40.6–48.6] | 70.1 [61.1–77.0] | 36.7 [33.2–40.5] | 15.6 [10.9–24.8] | 19.9 [15.9–27.2] | 0.0/0.0/0.0 |
| questcapades | 74.7 [69.7–81.0] | 36.1 [29.5–41.8] | 83.0 [75.3–90.0] | 41.7 [38.9–44.4] | 14.0 [7.4–19.3] | 26.4 [19.2–35.2] | 0.0/0.0/0.0 |
| sexcapades | 70.3 [50.6–80.7] | 46.2 [33.1–59.1] | 82.2 [54.0–94.0] | 31.6 [23.7–39.7] | 25.8 [9.2–45.5] | 17.9 [13.6–23.3] | 0.0/0.0/0.0 |
| aesthcapades | 30.9 [3.6–57.4] | 13.2 [12.2–14.7] | 98.4 [92.9–99.0] | 36.2 [33.7–40.3] | 39.7 [33.4–49.9] | 37.6 [34.0–40.4] | 0.0/0.0/0.0 |
| biocapades | 25.2 [11.5–32.5] | 18.0 [16.4–20.4] | 89.2 [82.5–94.8] | 34.1 [32.1–39.4] | 35.8 [22.6–63.1] | 32.7 [28.9–36.1] | 0.0/0.0/0.0 |
| chemcapades | 33.0 [24.6–43.5] | 22.9 [20.6–28.4] | 96.9 [95.1–99.0] | 42.9 [40.9–44.6] | 19.7 [15.4–22.9] | 28.4 [25.3–31.8] | 0.0/0.0/0.0 |
| dharmacapades | 8.8 [4.0–14.1] | 13.3 [12.5–13.9] | 92.1 [86.9–96.0] | 37.4 [34.2–40.2] | 34.5 [24.0–55.2] | 34.4 [29.9–39.3] | 0.0/0.0/0.0 |
| discoursecapades | 80.6 [56.4–97.9] | 12.8 [12.2–14.3] | 100.0 [100.0–100.0] | 51.8 [50.6–52.5] | 0.0 [0.0–0.0] | — (unavailable for all pairs) | 0.0/0.0/0.0 |
| expericapades | 58.6 [52.3–64.5] | 17.0 [16.6–18.0] | 97.9 [94.8–100.0] | 40.1 [38.4–43.0] | 27.4 [21.8–33.9] | 28.9 [25.5–32.7] | 0.0/0.0/0.0 |
| fastcapades | 60.4 [54.3–64.1] | 15.7 [13.7–16.4] | 86.8 [83.1–92.1] | 43.0 [39.8–44.7] | 18.4 [12.2–20.4] | 28.8 [22.5–34.3] | 0.0/0.0/0.0 |
| forescapades | 0.0 [0.0–1.1] | 11.3 [10.9–12.7] | 88.2 [84.8–93.9] | 48.1 [42.8–52.6] | 47.5 [33.2–56.3] | 51.2 [43.3–56.5] | 0.0/0.0/0.0 |
| linguacapades | 19.2 [12.3–33.9] | 14.9 [13.2–16.5] | 78.0 [67.8–82.4] | 30.9 [28.1–35.8] | 56.1 [38.5–58.8] | 31.9 [28.2–33.8] | 0.0/0.0/0.0 |
| mattercapades | 59.8 [34.1–72.1] | 21.8 [20.4–25.1] | 100.0 [99.7–100.0] | 49.2 [46.5–51.2] | 21.9 [13.1–30.4] | 21.1 [18.7–25.2] | 0.0/0.0/0.0 |
| flexcapades | 13.6 [7.1–18.8] | 12.6 [12.3–14.7] | 93.6 [78.7–98.0] | 35.5 [26.0–43.0] | 33.5 [27.1–46.2] | 23.8 [20.5–34.8] | 0.0/0.0/0.0 |
| metaindabacapades | 57.0 [1.9–94.1] | 12.4 [11.0–14.5] | 100.0 [100.0–100.0] | 51.2 [50.1–52.1] | 0.0 [0.0–0.0] | — (unavailable for all pairs) | 0.0/0.0/0.0 |
| nouscapades | 2.9 [1.8–5.4] | 12.9 [11.7–14.4] | 85.8 [83.6–91.0] | 29.1 [26.2–30.8] | 57.5 [38.6–64.3] | 25.6 [22.4–31.9] | 0.0/0.0/0.0 |
| philoscapades | 2.3 [0.0–7.8] | 11.8 [11.0–12.5] | 81.3 [75.9–85.3] | 26.7 [25.1–29.4] | 52.8 [42.1–64.2] | 26.4 [22.8–30.9] | 0.0/0.0/0.0 |
| poliscapades | 0.7 [0.0–1.7] | 11.6 [10.4–12.3] | 85.0 [76.5–95.4] | 33.6 [29.3–40.3] | 40.5 [28.4–51.7] | 45.8 [34.6–59.7] | 0.0/0.0/0.0 |
| praxicapades | 86.6 [76.2–92.6] | 20.6 [18.6–22.8] | 99.5 [98.0–100.0] | 53.5 [49.7–56.9] | 19.0 [13.8–30.6] | 27.4 [23.1–31.7] | 0.0/0.0/0.0 |
| quantacapades | 7.5 [5.7–11.4] | 32.4 [27.1–40.0] | 89.8 [85.4–95.8] | 32.0 [29.2–34.9] | 52.4 [45.2–61.3] | 31.2 [26.8–36.8] | 0.0/0.0/0.0 |
| sagecapades | 17.0 [9.4–30.2] | 14.1 [12.8–15.6] | 87.5 [81.0–95.3] | 33.0 [30.5–35.4] | 34.7 [24.8–40.6] | 31.6 [24.2–37.6] | 0.0/0.0/0.0 |
| simulcapades | 39.9 [25.5–54.2] | 19.4 [18.4–21.7] | 98.6 [96.6–100.0] | 45.9 [41.8–50.4] | 37.8 [30.6–45.1] | 29.2 [23.7–33.3] | 0.0/0.0/0.0 |
| techcapades | 6.8 [1.9–13.2] | 11.8 [11.3–13.2] | 74.3 [63.5–86.4] | 31.7 [28.8–33.8] | 36.8 [29.8–48.9] | 28.1 [25.2–30.1] | 0.0/0.0/0.0 |
| theoricapades | 17.4 [10.1–26.7] | 25.3 [20.8–37.2] | 93.8 [88.6–96.9] | 37.5 [35.0–41.4] | 48.9 [39.7–56.6] | 34.2 [29.3–40.7] | 0.0/0.0/0.0 |
| vocapades | 0.0 [0.0–6.5] | 11.2 [10.5–12.0] | 83.5 [72.9–92.9] | 29.8 [28.1–32.3] | 52.0 [39.3–60.6] | 31.4 [27.1–36.9] | 0.0/0.0/0.0 |

| Skin | Old Play MS | Old Play KF | Old Parlay MS | Old Parlay KF | Old Debate MS | Old Debate KF |
|---|---|---|---|---|---|---|
| dancecapades | 61.7 [54.8–71.3] | 21.4 [15.2–29.9] | 85.4 [75.6–89.6] | 33.4 [23.3–41.0] | 1.5 [0.7–3.4] | 0.1 [0.0–0.3] |
| questcapades | 50.4 [44.5–57.7] | 31.5 [27.8–36.1] | 84.6 [79.8–88.2] | 46.4 [40.2–52.4] | 1.8 [1.0–3.6] | 0.4 [0.1–1.1] |
| sexcapades | 84.4 [74.7–87.5] | 18.7 [9.7–35.3] | 88.1 [68.2–94.6] | 23.5 [11.0–47.1] | 2.4 [0.6–5.7] | 0.1 [0.0–0.2] |
| aesthcapades | 52.7 [51.2–57.7] | 52.4 [50.8–57.7] | 79.3 [75.9–84.0] | 52.4 [50.8–57.7] | 9.9 [6.4–13.1] | 7.0 [4.8–9.9] |
| biocapades | 44.0 [41.8–48.3] | 44.0 [41.8–48.3] | 80.1 [75.3–85.6] | 44.0 [41.8–48.3] | 8.8 [3.5–12.2] | 5.2 [2.0–8.4] |
| chemcapades | 60.3 [58.9–62.1] | 54.5 [52.8–56.6] | 86.9 [84.0–88.9] | 57.5 [55.4–60.0] | 3.0 [2.5–3.8] | 1.9 [1.5–2.4] |
| dharmacapades | 52.1 [47.5–56.0] | 52.1 [47.5–56.0] | 80.5 [75.2–83.7] | 52.1 [47.5–56.0] | 7.3 [5.1–13.5] | 5.2 [3.7–9.9] |
| discoursecapades | 57.4 [56.6–58.6] | 57.4 [56.6–58.6] | 92.3 [90.9–93.5] | 57.4 [56.6–58.6] | 0.0 [0.0–0.0] | 0.0 [0.0–0.0] |
| expericapades | 61.0 [58.8–63.8] | 59.3 [57.0–61.9] | 84.3 [81.8–88.9] | 61.0 [58.6–63.7] | 4.9 [3.0–7.1] | 3.7 [2.2–5.2] |
| fastcapades | 51.9 [48.7–54.6] | 51.9 [48.7–54.6] | 80.6 [79.2–84.5] | 51.9 [48.7–54.6] | 2.7 [1.9–3.5] | 1.7 [0.9–2.3] |
| forescapades | 40.5 [36.4–46.1] | 40.5 [36.4–46.1] | 77.6 [72.5–82.9] | 40.5 [36.4–46.1] | 18.5 [12.4–25.4] | 13.9 [9.3–19.8] |
| linguacapades | 46.2 [43.7–49.8] | 46.2 [43.7–49.8] | 74.7 [71.9–80.2] | 46.2 [43.7–49.8] | 10.5 [6.3–12.2] | 6.9 [4.2–8.3] |
| mattercapades | 69.6 [67.5–71.6] | 64.7 [62.1–67.1] | 89.6 [87.6–91.4] | 68.5 [65.3–71.1] | 2.1 [1.1–3.6] | 1.6 [0.9–2.7] |
| flexcapades | 49.3 [40.3–57.5] | 49.3 [40.3–57.5] | 82.4 [78.6–86.6] | 49.3 [40.3–57.5] | 4.8 [2.0–9.7] | 2.6 [1.3–6.0] |
| metaindabacapades | 57.0 [56.4–58.3] | 57.0 [56.4–58.3] | 91.6 [90.2–93.2] | 57.0 [56.4–58.3] | 0.0 [0.0–0.0] | 0.0 [0.0–0.0] |
| nouscapades | 48.5 [22.9–55.3] | 48.5 [22.9–55.3] | 80.6 [76.7–84.7] | 48.5 [22.9–55.3] | 7.4 [3.4–9.8] | 4.8 [1.8–6.2] |
| philoscapades | 44.5 [38.7–48.3] | 44.5 [38.7–48.3] | 82.8 [80.2–85.2] | 44.5 [38.7–48.3] | 7.4 [5.2–10.7] | 4.8 [3.1–7.3] |
| poliscapades | 41.9 [37.8–47.7] | 41.9 [37.8–47.7] | 75.7 [69.0–84.7] | 41.9 [37.8–47.7] | 14.1 [6.8–20.5] | 9.1 [4.6–14.1] |
| praxicapades | 72.6 [69.5–76.2] | 69.6 [66.3–73.7] | 88.5 [85.4–91.5] | 73.3 [69.7–77.5] | 3.1 [1.7–5.1] | 2.6 [1.3–4.1] |
| quantacapades | 44.8 [41.4–47.7] | 41.2 [37.4–44.3] | 80.4 [76.3–82.9] | 42.5 [38.3–45.6] | 10.2 [7.3–14.1] | 6.6 [4.6–9.2] |
| sagecapades | 40.6 [35.2–45.1] | 40.6 [35.2–45.1] | 80.7 [77.4–84.3] | 40.6 [35.2–45.1] | 6.6 [3.3–9.2] | 4.0 [1.9–6.1] |
| simulcapades | 62.7 [59.3–66.6] | 60.5 [57.2–65.2] | 84.7 [80.7–87.7] | 63.1 [59.3–68.0] | 6.2 [3.9–10.2] | 4.7 [3.1–7.7] |
| techcapades | 52.1 [49.8–53.1] | 52.1 [49.8–53.1] | 81.0 [77.4–84.9] | 52.1 [49.8–53.1] | 5.9 [4.4–8.2] | 4.1 [2.8–5.2] |
| theoricapades | 52.6 [49.5–57.0] | 49.5 [45.4–53.5] | 79.0 [75.2–84.1] | 50.9 [46.5–55.4] | 10.6 [6.5–15.5] | 7.4 [4.5–10.8] |
| vocapades | 49.4 [46.9–52.9] | 49.4 [46.9–52.9] | 77.6 [73.1–80.2] | 49.4 [46.9–52.9] | 10.9 [5.7–14.1] | 7.0 [3.8–9.7] |

## Shift summary

- MS median shift (new − old, median across skins), bowtie: -23.6 points.
- MS median shift (new − old, median across skins), odot: +9.2 points.
- MS median shift (new − old, median across skins), ominus: +27.3 points.
- Biggest mover: ⊖ (disagreement). Old Debate MS is a weighted mean of per-topic feud over all shared topics (medians 0-19% across skins); new MS_⊖ is the breadth of topics with real opposition (medians 14-57% over the 23 skins where opposition exists; Discourse and Meta-Indaba read 0.0%) — the two are different quantities and the new one reads far higher almost everywhere.
- Second mover: ⋈ on stance skins. New ⋈ reads only placement flows and pole-vector crosses, so on skins whose samples' receptivity runs at ~0.35-0.45 of advocacy (the archetype authoring ratio) FS_⋈ collapses to ~11-32% and MS_⋈ ranges from 0% (Fores, Voca medians) to 87% (Praxi) — versus old Play MS medians of 40-73% on the same skins, which were carried by the agreement path. On the activity skins (Dance, Quest, Sex) new MS_⋈ instead reads 70-75% — above old Play MS for Dance (71.3 vs 61.7) and Quest (74.7 vs 50.4) only; Sex reads 70.3 against an old 84.4.
- ⊙ moves least: new MS_⊙ medians (70-100%) sit near old Parlay MS (75-92%), because both count shared negatives as ground; the sign gate removes only opposite-sign components. Charted: new >= old on most skins (any stored rating, including explicit 0, is evidence; the old ratedE test required a flank to clear Heat-ε), with three exceptions at the median — Sexcapades (12.2% vs 14.2%; its two real-user samples pull the old weighted mean up via flag sums), Philos (98.3% vs 99.0%) and Polis (95.5% vs 95.9%).

## τ sensitivity (new engine)

Instance = one comparable pair-topic strength for an operation. A flip = the instance's qualification state at the stated τ differs from its state at τ=0.10.

- bowtie: at tau=0.05, 52622 flips / 407143 instances = 12.92%; at tau=0.15, 25909 flips = 6.36%
- odot: at tau=0.05, 22522 flips / 415565 instances = 5.42%; at tau=0.15, 28098 flips = 6.76%
- ominus: at tau=0.05, 9664 flips / 415565 instances = 2.33%; at tau=0.15, 17014 flips = 4.09%

## Rarity arm (Sexcapades only, 370-topic catalog)

- Live Joyal topics: 20. FetLife mapping: 216 direct (normalized) matches + synonyms → audited M = 219.
- (a) Rev 4.1 R1 over live Joyal only, CAP 1.6: 13 enhanced, max 1.4707, median among enhanced 1.1796.
- (b) Rev 4.2 waterfall, CAP 1.6: Tier-2 Q1 enhanced 98 of M (Tier-2-only max 1.4401, median among Tier-2 enhanced 1.1422); Tier-3 fallback on 15 unmapped live Joyal topics (8 enhanced); total 106 enhanced, max 1.4401, median among enhanced 1.1246 (1.1289 at the superseded ρ_T3 = 0.50). Examples: Retifism 1.4401, Clowns 1.2458, Watersports 1.1177, Lingerie 1.0, Crossdressing 1.0.
- (c) CAP 1.40: 106 enhanced, max 1.2934. CAP 1.80: 106 enhanced, max 1.5868.
- Cross-check vs Gemini v3 §3.4: he reports, for the audited M=219 Tier-2 set alone, 98/219 enhanced at ρ_T2=0.75 with max ≈1.4401 and median-among-enhanced ≈1.1422. This run's Tier-2 count/max/median are printed above from arm (b)'s Tier-2 subset equivalents (total enhanced includes the Tier-3 fallback, which Gemini counts separately: his full waterfall is 106/370 with u>0). Any residual difference traces to the direct/synonym split documented in Flags (normalized matching: 216+3 here vs his stated 215+4 — the audited M and the rank set are the same 219 counts).

## Flags and approximations

- OLD ENGINE — kinkiness/O6 NOT reproduced: old weights use hierarchy share only (kinkiness factor 1, the documented null-popularity fallback). The O6 label-blended layer's internals are not in GROUNDWORK, so no old number here is exact where a popularity value would have applied (chiefly Sexcapades). All old figures are the closest documented form.
- OLD ENGINE — Play MS member count: GROUNDWORK's 'binFit' is read as the count of directions whose |fit| clears epsilon_pair (=1 at Heat 0), shared by both members; member counts add each member's own Play table flags. This is a documented-form approximation of sxPairFromData, not a line-by-line port.
- OLD ENGINE — Parlay KF: the straight fit is read as (giveGive + recvRecv)/10000 as a fraction (GROUNDWORK stores the raw products and describes the entry as 'max straight fit/100'; the percent/fraction scaling is ambiguous in the doc). Pole/line Parlay entries use agreement (MS) and agreement x relevance (KF) as documented.
- OLD ENGINE — placement (advocacy/receptivity) topics: GROUNDWORK does not give a shipped Play entry formula for placement topics distinct from the pole/agreement paths; the agreement-over-advocacy path is used. The deliberative flows feed no old headline (GROUNDWORK §2.5), so they are not used in old aggregates.
- OLD ENGINE — Heat: bundled samples carry no Heat; all old quantities are computed at Heat 0 (epsilon=1, stance threshold 35). Heat-dependent behaviors (promotion, teasers, shed floor) do not affect the headline means computed here beyond epsilon.
- OLD ENGINE — Debate KF intensity for give/receive topics uses placement/seeded intensity where present and 0 where unknown (per sxDebateFactor's documented 0-on-unknown), which zeroes many flank-topic Debate KF entries; Debate MS (= feud) is unaffected.
- NEW ENGINE — marks: bundled sample payloads carry marks for only 2 of 38 Sexcapades samples (annotations/lists/fantasyOnly/alreadyTried) and none on the other 24 skins, so Favorite x1.25, limits and fantasy set-aside are implemented in full but almost never fire on this data. No scope information beyond node-id annotations exists in samples; scope resolution is topic -> subcategory -> category over those node ids.
- NEW ENGINE — poleReading: only 30 of ~1,900 topics declare one on the 370-parse (28 'complement', 2 'same'; 33 on the full parse, including 3 parentTopics). Default used where undeclared: 'complement' (all ordered i!=j pole pairs compatible except declared poleEnemies, which are empty arrays on every topic checked). 'same' topics: cross = 0. The diagonal (placement flows) is never edge-gated (§4.5).
- NEW ENGINE — placement flow relevance factor reads the sender's advocacy intensity and the receiver's receptivity intensity; a missing intensity on either makes that flow unavailable (Ruling 14). Pole-vector bowtie relevance uses seeded intensities (signed largest-|value| pole, Groundwork §4).
- NEW ENGINE — odot/ominus signed components for placement topics are the advocacy poles known to both sides (receptivity is not a position; §4.4's advocacy-only rule is extended to odot, whose F18 reading uses the pole affinities). Bare numbers contribute give+receive components; generic pole maps contribute their pole keys.
- NEW ENGINE — rarity: rar(t)=1 in all pair aggregates (Proposal §3.3: no credible per-topic data is wired into the pair run; rarity is costed separately in the rarity arm). Favorite scope is the data's node-id annotations only.
- HIERARCHY SHARES: computed from each skin JSON's own category tree exactly as sxTopicShares is documented (branch = category; parents = subcategories plus each direct topic as its own parent). No ambiguity was found; no substitute tree was needed.
- RARITY ARM — Joyal n: the prevalence block carries percentages only; n=1516 is taken from Gemini v3 §2.1's audit of the same block (Joyal et al. 2015). R1 in arm (a) is undamped (Rev 4.1 configuration, rho=1); the waterfall's Tier-3 fallback damps by rho_T3=0.25 (ruled 2026-12-02; Gemini v3 §7A corrected).
- RARITY ARM — FetLife direct mapping: exact name match gives only 197/370; Gemini's 215 'direct' matches are reproduced only under case/punctuation-normalized name matching (216, which already includes Crossdressing -> Cross-Dressing). This calculator uses normalized direct matching plus the remaining synonyms, reaching the same audited M=219 by a slightly different split (216 direct + 3 synonyms vs Gemini's stated 215 + 4). See the rarity section.
