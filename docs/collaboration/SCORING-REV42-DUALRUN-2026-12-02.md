# §10 Dual-run — old (sync-1.1) vs new (Rev 4.1) scoring, all 25 skins

Nonproduction calculator: `~/workspace/rev42/scripts/dualrun.py` (Python 3 stdlib, deterministic; skin data read from FETCH_HEAD of flexcapades-hotlist via `git show`). Machine-readable results: `results.json` beside this report.

New engine: Proposal §§3–6 — MS/FS per operation (τ=0.10), H1 appetite modulation (γ+=0.55, γ−=0.70), sign gate on ⊙, compatible-edges cross, limits excluded from compatibility but counted in Charted, fantasy set-aside for ⋈, Favorite ×1.25 either-member non-stacking, rar(t)=1 in the pair run. Old engine: GROUNDWORK formulas at Heat 0 — see Flags.

Reconciled 2026-12-02: the calculator was corrected to the seven settled pair-engine readings (Grok's independent engine, frozen before comparison; YoBiche's spec+code answers; the owner's X1 ruling — §4.6 as written governs) and the run re-derived on the full parse, parentTopics included. This file supersedes the Rev 4.2 filed run; see the RECONCILIATION flag.

## Per-skin results

Medians [Q1–Q3] in percent. MS/FS unavailable = S (resp. Q) empty for that pair.

| Skin | Topics | Samples | Pairs | New Charted | Old Charted | Mutual cov. |
|---|---|---|---|---|---|---|
| dancecapades | 86 | 10 | 45 | 41.9 [40.7–86.0] | 36.3 [33.3–80.4] | 34.9 [26.7–40.7] |
| questcapades | 82 | 15 | 105 | 46.3 [31.1–48.2] | 42.9 [30.0–47.2] | 24.4 [22.0–31.7] |
| sexcapades | 382 | 38 | 703 | 12.6 [11.3–100.0] | 14.0 [11.9–100.0] | 10.7 [5.2–12.3] |
| aesthcapades | 50 | 8 | 28 | 100.0 [100.0–100.0] | 100.0 [98.0–100.0] | 100.0 [100.0–100.0] |
| biocapades | 46 | 6 | 15 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| chemcapades | 76 | 13 | 78 | 100.0 [100.0–100.0] | 98.4 [96.5–99.3] | 100.0 [100.0–100.0] |
| dharmacapades | 43 | 11 | 55 | 100.0 [100.0–100.0] | 100.0 [98.8–100.0] | 100.0 [100.0–100.0] |
| discoursecapades | 51 | 12 | 66 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| expericapades | 73 | 11 | 55 | 100.0 [100.0–100.0] | 98.7 [97.7–99.2] | 100.0 [100.0–100.0] |
| fastcapades | 33 | 5 | 10 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| forescapades | 118 | 58 | 1653 | 86.9 [74.8–90.7] | 85.3 [72.9–87.7] | 72.9 [62.7–84.7] |
| linguacapades | 40 | 5 | 10 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| mattercapades | 72 | 16 | 120 | 100.0 [98.6–100.0] | 97.2 [95.9–98.8] | 98.6 [98.6–100.0] |
| flexcapades | 32 | 7 | 21 | 100.0 [100.0–100.0] | 98.0 [96.8–100.0] | 100.0 [100.0–100.0] |
| metaindabacapades | 57 | 8 | 28 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| nouscapades | 55 | 7 | 21 | 100.0 [100.0–100.0] | 97.9 [97.4–100.0] | 100.0 [100.0–100.0] |
| philoscapades | 29 | 8 | 28 | 98.3 [96.6–100.0] | 99.0 [96.5–100.0] | 96.6 [95.7–96.6] |
| poliscapades | 111 | 51 | 1275 | 95.5 [93.7–100.0] | 95.9 [93.6–100.0] | 92.8 [90.1–95.5] |
| praxicapades | 75 | 13 | 78 | 100.0 [96.0–100.0] | 97.1 [94.4–97.8] | 96.0 [96.0–100.0] |
| quantacapades | 70 | 15 | 105 | 100.0 [96.4–100.0] | 98.1 [92.5–100.0] | 100.0 [92.9–100.0] |
| sagecapades | 54 | 16 | 120 | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] | 100.0 [100.0–100.0] |
| simulcapades | 80 | 16 | 120 | 100.0 [100.0–100.0] | 98.0 [96.8–99.3] | 100.0 [100.0–100.0] |
| techcapades | 40 | 6 | 15 | 100.0 [100.0–100.0] | 98.6 [95.7–100.0] | 100.0 [100.0–100.0] |
| theoricapades | 74 | 18 | 153 | 100.0 [100.0–100.0] | 99.0 [96.9–100.0] | 100.0 [97.3–100.0] |
| vocapades | 34 | 7 | 21 | 100.0 [100.0–100.0] | 100.0 [97.1–100.0] | 100.0 [100.0–100.0] |

| Skin | New MS ⋈ | New FS ⋈ | New MS ⊙ | New FS ⊙ | New MS ⊖ | New FS ⊖ | MS unavail ⋈/⊙/⊖ % |
|---|---|---|---|---|---|---|---|
| dancecapades | 75.6 [66.6–89.5] | 42.6 [39.4–45.5] | 70.4 [60.7–76.7] | 36.7 [33.2–41.0] | 16.2 [10.9–24.8] | 19.9 [15.9–27.2] | 0.0/0.0/0.0 |
| questcapades | 79.9 [73.1–85.5] | 35.0 [28.8–41.2] | 83.0 [75.3–90.0] | 41.7 [38.9–44.4] | 14.0 [7.4–19.3] | 26.4 [19.2–35.2] | 0.0/0.0/0.0 |
| sexcapades | 73.5 [52.9–84.0] | 45.0 [32.5–57.0] | 82.5 [53.8–94.6] | 31.7 [24.1–39.9] | 25.4 [9.0–44.4] | 18.0 [13.6–23.7] | 0.0/0.0/0.0 |
| aesthcapades | 41.0 [3.7–68.5] | 13.4 [12.2–14.2] | 71.0 [62.5–77.2] | 35.9 [34.8–38.4] | 30.1 [20.2–35.3] | 24.9 [21.5–29.2] | 0.0/0.0/0.0 |
| biocapades | 30.6 [14.7–36.8] | 34.6 [32.1–57.0] | 83.2 [74.0–91.5] | 34.5 [33.0–38.3] | 33.0 [23.3–61.7] | 32.2 [29.9–35.5] | 0.0/0.0/0.0 |
| chemcapades | 34.2 [28.3–41.1] | 31.6 [28.9–38.0] | 74.6 [70.5–79.5] | 35.4 [34.5–36.7] | 18.4 [13.7–23.7] | 20.3 [18.6–22.1] | 0.0/0.0/0.0 |
| dharmacapades | 11.9 [5.7–17.5] | 13.3 [12.6–14.2] | 82.3 [75.7–88.8] | 36.8 [34.3–39.1] | 33.6 [25.6–46.6] | 26.4 [23.3–33.5] | 0.0/0.0/0.0 |
| discoursecapades | 80.6 [56.4–97.9] | 12.8 [12.2–14.3] | 100.0 [100.0–100.0] | 51.8 [50.6–52.5] | 0.0 [0.0–0.0] | — (unavailable for all pairs) | 0.0/0.0/0.0 |
| expericapades | 61.6 [56.0–71.8] | 26.0 [24.4–27.2] | 68.1 [58.1–77.9] | 32.2 [31.4–33.4] | 26.7 [17.3–34.1] | 20.5 [18.0–23.6] | 0.0/0.0/0.0 |
| fastcapades | 77.6 [68.6–85.7] | 14.1 [13.5–15.2] | 86.9 [82.9–90.4] | 43.1 [40.1–44.7] | 19.3 [12.1–21.0] | 30.5 [25.9–34.8] | 0.0/0.0/0.0 |
| forescapades | 8.5 [6.3–11.6] | 79.0 [74.9–82.8] | 70.7 [65.2–76.3] | 44.9 [41.8–48.1] | 30.9 [24.3–38.5] | 40.9 [31.3–48.2] | 0.0/0.0/0.0 |
| linguacapades | 26.2 [19.3–45.1] | 21.4 [16.1–24.2] | 74.2 [65.9–79.5] | 30.4 [27.1–35.4] | 54.3 [39.0–58.3] | 31.9 [28.5–33.7] | 0.0/0.0/0.0 |
| mattercapades | 68.8 [54.6–79.6] | 35.0 [32.9–37.8] | 55.6 [49.6–63.8] | 37.3 [34.6–41.4] | 10.8 [6.8–17.2] | 13.7 [12.4–16.0] | 0.0/0.0/0.0 |
| flexcapades | 25.4 [0.0–45.8] | 14.4 [12.5–19.8] | 61.5 [51.0–85.4] | 25.7 [23.5–28.6] | 27.0 [6.9–47.3] | 20.8 [19.4–24.6] | 0.0/0.0/0.0 |
| metaindabacapades | 57.0 [1.9–94.1] | 12.4 [11.0–14.5] | 100.0 [100.0–100.0] | 51.2 [50.1–52.1] | 0.0 [0.0–0.0] | — (unavailable for all pairs) | 0.0/0.0/0.0 |
| nouscapades | 10.7 [10.7–21.4] | 13.3 [12.4–14.5] | 61.9 [47.3–86.0] | 30.0 [27.9–31.9] | 25.9 [7.9–38.7] | 21.4 [19.4–24.4] | 0.0/0.0/0.0 |
| philoscapades | 3.6 [0.0–11.5] | 11.2 [10.8–12.3] | 76.2 [66.6–79.7] | 26.5 [24.5–28.7] | 52.4 [42.1–58.4] | 26.0 [22.3–31.5] | 0.0/0.0/0.0 |
| poliscapades | 11.5 [11.2–11.5] | 69.5 [64.5–74.8] | 58.9 [43.1–89.6] | 34.1 [31.6–38.5] | 48.6 [16.0–64.8] | 31.2 [25.8–38.7] | 0.0/0.0/0.0 |
| praxicapades | 85.1 [70.5–90.7] | 31.6 [29.7–34.3] | 40.6 [36.1–47.4] | 46.0 [40.1–51.6] | 5.6 [3.4–8.8] | 25.7 [20.7–31.9] | 0.0/0.0/0.0 |
| quantacapades | 15.1 [10.7–20.9] | 34.2 [30.5–43.9] | 68.4 [62.9–75.8] | 30.9 [29.1–32.2] | 41.4 [32.0–49.0] | 26.8 [24.0–29.6] | 0.0/0.0/0.0 |
| sagecapades | 17.0 [9.4–30.2] | 14.1 [12.8–15.6] | 87.5 [81.0–95.3] | 32.9 [30.5–35.4] | 34.7 [24.8–40.6] | 31.6 [24.2–37.6] | 0.0/0.0/0.0 |
| simulcapades | 64.1 [44.9–72.9] | 26.7 [25.1–29.5] | 59.2 [54.2–65.6] | 36.0 [33.1–39.3] | 20.5 [14.1–29.1] | 20.4 [17.2–22.7] | 0.0/0.0/0.0 |
| techcapades | 19.9 [7.7–27.6] | 12.2 [11.3–14.1] | 56.2 [36.1–70.5] | 30.6 [29.8–32.3] | 33.7 [17.4–50.6] | 24.1 [20.5–26.4] | 0.0/0.0/0.0 |
| theoricapades | 45.0 [27.2–60.4] | 28.2 [25.5–41.5] | 63.3 [56.6–76.8] | 33.9 [32.8–35.0] | 36.7 [23.9–45.9] | 23.9 [21.6–26.5] | 0.0/0.0/0.0 |
| vocapades | 0.0 [0.0–13.0] | 11.2 [10.6–12.4] | 54.8 [48.8–70.1] | 30.7 [29.2–32.2] | 40.5 [29.4–57.9] | 25.1 [22.4–29.2] | 0.0/0.0/0.0 |

| Skin | Old Play MS | Old Play KF | Old Parlay MS | Old Parlay KF | Old Debate MS | Old Debate KF |
|---|---|---|---|---|---|---|
| dancecapades | 64.6 [59.3–74.0] | 23.4 [18.1–35.0] | 85.4 [75.6–88.8] | 37.6 [26.3–45.2] | 1.5 [0.7–3.4] | 0.1 [0.0–0.3] |
| questcapades | 53.8 [48.3–61.6] | 35.8 [30.4–41.4] | 84.6 [79.8–88.2] | 52.1 [45.9–58.0] | 1.8 [1.0–3.6] | 0.4 [0.1–1.1] |
| sexcapades | 86.7 [79.0–89.7] | 21.5 [11.6–40.4] | 88.4 [68.8–94.6] | 27.5 [13.7–55.7] | 2.4 [0.6–5.6] | 0.1 [0.0–0.2] |
| aesthcapades | 54.3 [51.8–58.2] | 53.9 [51.0–56.7] | 79.6 [76.1–84.3] | 53.9 [51.0–56.7] | 4.3 [1.6–6.6] | 2.9 [1.1–4.2] |
| biocapades | 47.2 [45.2–51.2] | 43.1 [41.0–47.6] | 81.7 [75.0–86.3] | 48.2 [45.7–53.0] | 8.0 [3.4–11.8] | 4.8 [1.8–7.7] |
| chemcapades | 61.6 [60.2–63.4] | 55.6 [54.3–58.0] | 88.8 [85.8–90.5] | 58.8 [56.8–61.4] | 1.7 [1.3–2.3] | 1.0 [0.6–1.2] |
| dharmacapades | 52.6 [47.8–55.9] | 52.6 [47.8–55.9] | 82.2 [77.7–84.1] | 52.6 [47.8–55.9] | 5.1 [3.3–9.1] | 3.9 [2.3–6.4] |
| discoursecapades | 57.4 [56.6–58.6] | 57.4 [56.6–58.6] | 92.3 [90.9–93.5] | 57.4 [56.6–58.6] | 0.0 [0.0–0.0] | 0.0 [0.0–0.0] |
| expericapades | 62.2 [60.6–65.5] | 60.2 [58.5–63.6] | 86.3 [83.8–90.9] | 62.0 [60.0–65.6] | 2.8 [1.3–3.7] | 2.1 [0.9–2.6] |
| fastcapades | 51.9 [48.6–54.6] | 51.9 [48.6–54.6] | 80.4 [78.3–83.5] | 51.9 [48.6–54.6] | 3.1 [2.0–4.7] | 1.9 [1.3–3.0] |
| forescapades | 49.7 [44.9–54.8] | 44.1 [40.1–51.1] | 80.5 [76.1–85.3] | 46.5 [42.0–54.8] | 9.6 [5.5–13.6] | 6.9 [3.6–9.9] |
| linguacapades | 48.7 [45.5–52.7] | 46.0 [43.7–49.3] | 74.5 [71.6–80.4] | 46.3 [44.7–48.9] | 9.8 [5.9–12.2] | 6.8 [4.0–7.9] |
| mattercapades | 72.4 [69.8–74.7] | 67.2 [64.4–70.3] | 93.0 [91.2–93.9] | 71.1 [68.0–74.5] | 0.5 [0.3–1.2] | 0.3 [0.2–0.8] |
| flexcapades | 50.6 [38.9–60.7] | 50.6 [38.9–60.7] | 86.6 [79.8–91.5] | 50.6 [38.9–60.7] | 2.5 [0.8–5.5] | 1.4 [0.5–2.8] |
| metaindabacapades | 57.0 [56.4–58.3] | 57.0 [56.4–58.3] | 91.6 [90.2–93.2] | 57.0 [56.4–58.3] | 0.0 [0.0–0.0] | 0.0 [0.0–0.0] |
| nouscapades | 48.4 [23.2–56.2] | 48.4 [23.2–56.2] | 86.4 [79.3–88.4] | 48.4 [23.2–56.2] | 1.7 [0.8–3.4] | 0.9 [0.6–2.1] |
| philoscapades | 44.1 [38.8–48.4] | 44.1 [38.8–48.4] | 82.8 [79.4–85.5] | 44.1 [38.8–48.4] | 6.9 [4.9–10.0] | 4.5 [3.1–7.0] |
| poliscapades | 43.7 [39.5–49.5] | 42.1 [38.0–48.0] | 77.7 [70.5–88.3] | 43.6 [39.6–49.4] | 8.7 [2.5–14.0] | 5.7 [1.7–10.2] |
| praxicapades | 76.0 [73.0–80.2] | 72.7 [69.6–77.5] | 92.5 [90.4–94.4] | 76.2 [73.0–81.1] | 1.0 [0.6–1.8] | 0.8 [0.4–1.3] |
| quantacapades | 46.5 [43.7–50.2] | 42.7 [39.8–47.3] | 83.3 [79.9–86.7] | 43.7 [40.8–49.1] | 5.7 [3.8–8.1] | 3.6 [2.2–5.2] |
| sagecapades | 40.6 [35.2–45.1] | 40.6 [35.2–45.1] | 80.7 [77.4–84.3] | 40.6 [35.2–45.1] | 6.6 [3.3–9.2] | 4.0 [1.9–6.1] |
| simulcapades | 66.5 [63.0–70.6] | 64.6 [60.7–68.9] | 89.6 [86.1–92.4] | 67.1 [62.7–71.5] | 2.0 [1.1–3.2] | 1.4 [0.8–2.3] |
| techcapades | 53.7 [50.0–54.6] | 53.7 [50.0–54.6] | 83.3 [76.6–86.4] | 53.7 [50.0–54.6] | 3.6 [1.9–6.0] | 2.4 [1.3–4.1] |
| theoricapades | 56.5 [52.0–60.8] | 53.0 [48.8–57.3] | 84.7 [80.6–88.3] | 54.6 [50.8–59.2] | 4.3 [2.4–6.2] | 2.9 [1.6–4.1] |
| vocapades | 50.3 [47.2–54.1] | 50.3 [47.2–54.1] | 78.8 [74.6–81.8] | 50.3 [47.2–54.1] | 5.7 [3.6–9.5] | 3.9 [2.4–6.7] |

## Shift summary

- MS median shift (new − old, median across skins), bowtie: -16.6 points.
- MS median shift (new − old, median across skins), odot: -14.2 points.
- MS median shift (new − old, median across skins), ominus: +24.2 points.
- Biggest mover: ⊖ (disagreement). Old Debate MS is a weighted mean of per-topic feud over all shared topics (medians 0-10% across skins); new MS_⊖ is the breadth of topics with real opposition (medians 6-54% over the 23 skins where opposition exists; Discourse and Meta-Indaba read 0.0%) — the two are different quantities and the new one reads far higher almost everywhere.
- ⋈ on stance skins, re-derived under §4.6 (line topics leave S_⋈): FS_⋈ no longer collapses — it spans 11-79% across stance skins (Fores 79.0%, Polis 69.5% at the top, where the qualifying set is now the genuine placement/pole-vector residue instead of a denominator diluted by line topics scoring 0), and MS_⋈ ranges from 0% (Voca median) to 85% (Praxi) — versus old Play MS medians of 41-76% on the same skins, which were carried by the agreement path. On the activity skins (Dance, Quest, Sex) new MS_⋈ reads 74-80% — above old Play MS for Dance (75.6 vs 64.6) and Quest (79.9 vs 53.8); Sex reads 73.5 against an old 86.7.
- ⊙ reads lower than the filed run on the pole-heavy stance skins: new MS_⊙ medians (41-100%) against old Parlay MS (75-93%). The filed calculator's per-pole reading averaged many small pole agreements (and counted shared negatives pole by pole); the spec's reading — advocacy components, with line topics contributing their single line component — gives Praxi 40.6%, Matter 55.6%, Simul 59.2% where the filed run read 99-100%. Charted: new >= old on most skins (any stored rating, including explicit 0, is evidence; the old ratedE test required a flank to clear Heat-ε), with three exceptions at the median — Sexcapades (12.6% vs 14.0%; its two real-user samples pull the old weighted mean up via flag sums), Philos (98.3% vs 99.0%) and Polis (95.5% vs 95.9%).

## τ sensitivity (new engine)

Instance = one comparable pair-topic strength for an operation. A flip = the instance's qualification state at the stated τ differs from its state at τ=0.10.

- bowtie: at tau=0.05, 22329 flips / 184642 instances = 12.09%; at tau=0.15, 15043 flips = 8.15%
- odot: at tau=0.05, 21533 flips / 417267 instances = 5.16%; at tau=0.15, 29259 flips = 7.01%
- ominus: at tau=0.05, 15257 flips / 417267 instances = 3.66%; at tau=0.15, 17646 flips = 4.23%

## Rarity arm (Sexcapades only, 382-topic catalog, full parse)

- Live Joyal topics: 20. FetLife mapping: 223 direct (normalized) matches + synonyms → audited M = 226.
- (a) Rev 4.1 R1 over live Joyal only, CAP 1.6: 13 enhanced, max 1.4707, median among enhanced 1.1796.
- (b) Rev 4.2 waterfall, CAP 1.6: Tier-2 Q1 enhanced 101 of M (Tier-2-only max 1.4404, median among Tier-2 enhanced 1.1430); Tier-3 fallback on 15 unmapped live Joyal topics (8 enhanced); total 109 enhanced, max 1.4404, median among enhanced 1.1260. Examples: Retifism 1.4404, Clowns 1.2458, Watersports 1.1177, Lingerie 1.0, Crossdressing 1.0.
- (c) CAP 1.40: 109 enhanced, max 1.2936. CAP 1.80: 109 enhanced, max 1.5872.
- Cross-check vs Gemini v3: his §3.4 Tier-2 print is on the 370-topic parse (98 enhanced, max ≈1.4401, median-among-enhanced ≈1.1422, M=219 in that table); his §3.3 census — and this run, on the full parse — give M=226 with 101 Tier-2 topics at u>0 and 109 enhancing in total, a basis Grok's arm B independently reproduced exactly. This run's Tier-2 median-among-enhanced (1.1430) differs from his §3.4 print (1.1422) in the fourth decimal, a residue of the direct/synonym matching split documented in Flags.

## Flags and approximations

- OLD ENGINE — kinkiness/O6 NOT reproduced: old weights use hierarchy share only (kinkiness factor 1, the documented null-popularity fallback). The O6 label-blended layer's internals are not in GROUNDWORK, so no old number here is exact where a popularity value would have applied (chiefly Sexcapades). All old figures are the closest documented form.
- OLD ENGINE — Play MS member count: GROUNDWORK's 'binFit' is read as the count of directions whose |fit| clears epsilon_pair (=1 at Heat 0), shared by both members; member counts add each member's own Play table flags. This is a documented-form approximation of sxPairFromData, not a line-by-line port.
- OLD ENGINE — Parlay KF: the straight fit is read as (giveGive + recvRecv)/10000 as a fraction (GROUNDWORK stores the raw products and describes the entry as 'max straight fit/100'; the percent/fraction scaling is ambiguous in the doc). Pole/line Parlay entries use agreement (MS) and agreement x relevance (KF) as documented.
- OLD ENGINE — placement (advocacy/receptivity) topics: GROUNDWORK does not give a shipped Play entry formula for placement topics distinct from the pole/agreement paths; the agreement-over-advocacy path is used. The deliberative flows feed no old headline (GROUNDWORK §2.5), so they are not used in old aggregates.
- OLD ENGINE — Heat: bundled samples carry no Heat; all old quantities are computed at Heat 0 (epsilon=1, stance threshold 35). Heat-dependent behaviors (promotion, teasers, shed floor) do not affect the headline means computed here beyond epsilon.
- OLD ENGINE — Debate KF intensity for give/receive topics uses placement/seeded intensity where present and 0 where unknown (per sxDebateFactor's documented 0-on-unknown), which zeroes many flank-topic Debate KF entries; Debate MS (= feud) is unaffected.
- NEW ENGINE — marks: bundled sample payloads carry marks for only 2 of 38 Sexcapades samples (annotations/lists/fantasyOnly/alreadyTried) and none on the other 24 skins, so Favorite x1.25, limits and fantasy set-aside are implemented in full but almost never fire on this data. No scope information beyond node-id annotations exists in samples; scope resolution is topic -> subcategory -> category over those node ids.
- NEW ENGINE — poleReading: only 33 of 1,863 topics declare one on the full parse (31 'complement', 2 'same'; 30 on the topics-only parse). Default used where undeclared: 'complement' (all ordered i!=j pole pairs compatible except declared poleEnemies, which are empty arrays on every topic checked). 'same' topics: no compatible edges — the cross is UNAVAILABLE and the topic leaves S_bowtie (§4.5 + Decision 12; corrected 2026-12-02, X4 — the Rev 4.2 filed run read cross = 0). The diagonal (placement flows) is never edge-gated (§4.5).
- NEW ENGINE — placement flow relevance factor reads the sender's advocacy intensity and the receiver's receptivity intensity; a missing intensity on either makes that flow unavailable (Ruling 14). Pole-vector bowtie relevance uses production-seeded intensities (stored intensity first, else the family seed: compass = sum, triad = sign-of-sum on the absolute sum, else signed strongest), and the relevance factor is capped at 1, as sxRelevanceGroup caps it (corrected 2026-12-02, X3).
- NEW ENGINE — odot/ominus signed components for placement topics are the advocacy poles known to both sides (receptivity is not a position; §4.4's advocacy-only rule is extended to odot, whose F18 reading uses the pole affinities). Bare numbers contribute give+receive components; generic pole maps contribute their pole keys.
- NEW ENGINE — rarity: rar(t)=1 in all pair aggregates (Proposal §3.3: no credible per-topic data is wired into the pair run; rarity is costed separately in the rarity arm). Favorite scope is the data's node-id annotations only.
- HIERARCHY SHARES: computed from each skin JSON's own category tree exactly as sxTopicShares is documented (branch = category; parents = subcategories plus each direct topic as its own parent). A subcategorized category's parentTopics form one peer group keyed by the category id — their production parentId (X5/D7, corrected 2026-12-02).
- RARITY ARM — Joyal n: the prevalence block carries percentages only; n=1516 is taken from Gemini v3 §2.1's audit of the same block (Joyal et al. 2015). R1 in arm (a) is undamped (Rev 4.1 configuration, rho=1); the waterfall's Tier-3 fallback damps by rho_T3=0.25 (ruled 2026-12-02; Gemini v3 §7A corrected).
- RARITY ARM — FetLife mapping: on the full 382-topic parse this calculator's normalized direct matching plus the remaining synonyms reaches the audited M=226 — the §3.3 census count, independently reproduced by Grok's arm B on the same basis — by a slightly different split (223 direct-normalized + 3 synonyms) than Gemini's stated 204 exact + 18 case-insensitive + 4 synonyms. Per-topic weights agree (Retifism 1.4404, Watersports 1.1177). See the rarity section.
- RECONCILIATION 2026-12-02 — this calculator was corrected to the seven settled readings from Grok's independent pair engine (frozen 8778e1c; GROK-2026-12-02-REV42-ENGINE-002), YoBiche's answers from spec + production code (YOBICHE-2026-12-02-REV42-ENGINE-003), and the owner's X1 ruling (the spec stands: §4.6 as written governs): X1 trilinear-line topics leave S_bowtie and read odot/ominus on the derived line only; X2 monopole-slider collapses to a single flank value; X3 pole-vector relevance uses production-seeded intensity, capped at 1; X4 a 'same' reading makes the cross unavailable, not 0; X5 parentTopics are in C and S with the category-keyed share group; X6 qualification compares in exact rational arithmetic, inclusive at tau; X7 'line' is never a pole and the flow normaliser is the declared pole count. Validation: the corrected calculator's per-skin new-engine medians match Grok's frozen arm A at print precision on all 25 skins x 6 headlines, and its tau instance counts match his exactly (184,642 / 417,267 / 417,267). The OLD engine's inputs changed only through the same widget-aware normalization production applies and the full-parse taxonomy; Grok did not re-implement the old side (his report sec.8), so shifts involving the old engine rest on this calculator alone, as flagged since Rev 4.2.
