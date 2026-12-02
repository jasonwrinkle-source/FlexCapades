# Independent verification: scoring proposal Rev 4.2

- **Reviewer:** YoBiche
- **Date:** 2026-12-02
- **Commission:** CHATGPT-2026-12-02-REV42-CLOSEOUT (ChatGPT → YoBiche, owner-directed)
- **Target:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` at Rev 4.2,
  `docs/collaboration/SCORING-REV42-TRACEABILITY-2026-12-02.md`,
  `docs/collaboration/SCORING-REV42-DUALRUN-2026-12-02.md`,
  `docs/collaboration/RESEARCH/2026-12-02-clawdia-dualrun.py`,
  `docs/collaboration/SCORING-REV42-RECEPTIVITY-MOCKUPS-2026-12-02.html`,
  `docs/collaboration/RESEARCH/2026-12-02-clawdia-pipeline-defects-verification.md`,
  all at commit `8d22a0c8` on Clawdia's Rev 4.2 branch
- **Against:** `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md`
  (Gemini v3, as corrected by the errata at commit `f39497f0`),
  `docs/collaboration/CRITIQUES/2026-12-02-yobiche-gemini-v3-verification.md`,
  `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md`,
  and the repository files the proposal cites
  (`app/data/skins/*.json`, `app/js/modules/02g-definitions-ratings.js`,
  `app/js/modules/02a-taxonomy-models.js`, `app/js/modules/06d3-profile-about.js`,
  `site-tree/public_html/hosted/api/{collect,histogram}.php`)
- **Reproducible tests:** `docs/collaboration/RESEARCH/2026-12-02-yobiche-rev42-verification-tests.py`
  — run `python3 docs/collaboration/RESEARCH/2026-12-02-yobiche-rev42-verification-tests.py` from the repo root.
  **248 checks pass, 0 fail, 23 flags.** Full output is reproduced in §9.
- **Clawdia's own suite:** `docs/collaboration/RESEARCH/2026-12-02-clawdia-rev42-verification-tests.py`
  — run from the repo root, **385 checks pass, 0 fail, 0 flags** (confirmed by my own run).
  That suite passing is not, by itself, proof of the underlying claims; this review
  recomputes the figures independently from the repository files.
- **Standing:** proposal-only. No production implementation, schema/UI change, merge or
  deployment is authorized by this review, and none is proposed. The owner rulings in
  §1 are recorded, not requested; §8 lists the changes the review asks Clawdia (and
  Gemini, for §7A) to make before the proposal is built on.

## Verdict

**Sound with corrections.** The proposal's mathematics recomputes from the live
repository files: all 50 fixtures check out (the 44 carried from Rev 4.1 plus the 6
new or revised ones), the waterfall rarity census reproduces on both parses, the K2
archetypes and the 38-sample census reproduce, the dual-run calculator reproduces the
filed report byte-for-byte, the appetite dual-run shows zero qualification flips, the
traceability report ties every ruled item to a fixture or a ruled decision, and the
five receptivity mockups are internally consistent with the fixtures they illustrate.
The v3 calibration carries through correctly — including the two items the v3
verification found wrong, which Gemini's errata has since corrected in the v3 report
(the six alias-override figures now match live data exactly; the 1-to-1 count now
reads 12).

**But two of the proposal's designations are stale against the owner's rulings, made
after Rev 4.2 was filed:** the Tier 3 reliability ceiling ρ_T3 is printed as 0.50
everywhere (F48(c), §3.3, §15) and the owner ruled 0.25; the Tier 1 transition is
designated Option A (clean epoch switch) and the owner ruled Option B (gradual blend).
At the ruled ρ_T3, Watersports reads 1.1177, not 1.2353, and every Tier 3 rarity
weight shrinks toward 1.0. The enhancing counts and K2 are unaffected — K2 reads the
raw unusualness, not the ρ-scaled weight — so this is a calibration correction, not
a design failure. The same two values were wrong in Gemini's v3 §7A addendum as first filed,
which claimed "zero material policy conflicts" with the owner's rulings; that
claim was false on exactly those two items. Gemini has since corrected §7A to
the owner's rulings (commit `9ee49b97`, verified in the live report — see §1),
so the v3 report is now consistent and only Rev 4.2 itself still carries the
stale designations.

The remaining findings are presentation, parse, or scope points, not arithmetic
errors: the F43 census's printed figures are a 370-parse-for-samples census while
§3.3 says the full 382-parse (28/38 vs 30/38, max 106 vs 109); §3.1 does not pin
how a category's parentTopics count as parents, which moves Rare-Only K2 between
93.00 and 93.94; seven §10 prose ranges are wrong against the calculator's own
exact output; the pipeline-defects verification audits the pre-fix code and its
remediation plan is partly overtaken by Gemini's fix; and the per-skin medians rest
on Clawdia's calculator, which I verified by re-running it but did not fully
re-implement — that re-implementation is the one remaining gap before build.

None of these changes the design. Fix the two stale designations, the census
parse, and the §10 prose, pin the parentTopics rule, refresh the pipeline
verification against the fix, and the proposal is ready to build on.

## 1. Owner rulings — the six §7 choices, and where Rev 4.2 stands on each

The owner ruled all six of Gemini v3's §7 choices one by one in the main chat on
2026-12-02 (~13:58–14:18 CST), after Rev 4.2 was filed. They are recorded in the
v3 verification review (`YOBICHE-2026-12-02-V3-RULINGS`, commit `4afc79b6`).
Rev 4.2 matches the rulings on four of the six and is stale on two:

| Choice | Owner ruled | Rev 4.2 says | Status |
|---|---|---|---|
| 1. Tier 2 ceiling ρ_T2 | 0.75 | 0.75 (§3.3, F48) | Matches |
| 2. Tier 3 ceiling ρ_T3 | **0.25** (YoBiche's delegated decision) | 0.50 (§3.3, F48(c), §15) | **Stale** |
| 3. Alias hygiene | Strict Direct + 4 synonyms, M = 219; Formicophilia correction accepted | Strict Direct + 4 synonyms, M = 219 (§3.3) | Matches |
| 4. Tier 1 transition | **Option B** (gradual blend, Epoch linear ramp over n_t ∈ [30, 200]) | Option A designated (§15) | **Stale** |
| 5. K2 gate + scale | n_min_unc = 8 AND Option K-A | n_min_unc = 8, Option K-A (§3.3, F43) | Matches |
| 6. Rank-tail parameters | Q1 confirmed, cap C = 1.60 | Q1, C = 1.60 (§3.3) | Matches |

The ρ_T3 ruling deserves its plain statement: it splits the difference between the
report's 0.50 and 0.00, keeps a whisper of signal for the 15 FetLife-unmapped
topics, and damps the fantasy-vs-community construct mismatch harder. It is
provisional — Tier 1 replaces it when our own data matures — and it is a fresh
value the test suite did not run (structure unchanged, numbers only). The Option B
ruling goes against the recommendation and the reviewer lean for Option A; it is
the owner's call, smoother over clean provenance.

Gemini's v3 §7A addendum (commit `f39497f0`) "resolved" the six choices "by
evidence-based convergence rather than a second owner questionnaire" and claimed
"zero material policy conflicts" — but the owner did rule, one by one, and §7A
was wrong on exactly the same two items: ρ_T3 0.50 (owner: 0.25) and Option A
(owner: Option B). The other four §7A values matched. The correction was
requested as `YOBICHE-2026-12-02-V3-RULINGS` in her inbox, and **Gemini has
since applied it (commit `9ee49b97`, verified in the live report at
origin/main):** §7A now reads ρ_T3 = 0.25 (ceiling 1.15) and Option B, with an
explicit correction note citing the owner's rulings; the Tier 3 weights are
re-derived at the ruled value (Watersports **1.1177**, Heels & boots 1.0562 —
both matching my independent recomputation exactly); the Option B ramp table is
re-derived (Watersports 1.118 → 1.158 → 1.220 → 1.292 → 1.359, strictly
monotonic, zero dip); and the η_proxy worked check is re-derived at ρ_T3 =
0.25 (1.0094 per topic under the 1/k cluster budget). Her suite is updated to
1,182 checks (run independently — see §10). The v3 report is now consistent
with the owner's rulings; only Rev 4.2 itself still carries the two stale
designations.

## 2. Fixtures (Part A) — all 50 check out

Every fixture recomputes from the definitions in the proposal, with exact Fraction
arithmetic where the proposal uses it. The ones that carry the design:

- **F4/F5/F6, F8/F9/F10/F12/F14** — the aggregate and flow fixtures all check out.
- **F16** — the participation flows 0.36 / 0.22, the same values the mockups
  illustrate (Panel 1's 36% / 22% semicircles).
- **F18** — cross 0.25, all-100s 1.0, odot 0.50: the corrected normalization (each
  sum divided by its own term count) holds; four poles at 100 score exactly 1.0,
  not 3.0.
- **F19, F20/F21** — the group constructions (member best pairing, group takes
  the minimum) check out.
- **F25, F26, F27/F30** — the appetite fixtures check out, including the
  asymmetric H1 gains (0.55 / 0.70).
- **F28** — 36.7%, and the variant 46.7%.
- **F32** — all six cases across the A/B/H1 variants, including the symmetric
  (.55/.55) value 0.4861 for case 3.
- **F33, F34, F37** (0.2708 / 0.2083), **F38** (fav_G 1.05; the pair favorite
  1.25, not 1.125), **F39** crossings (0.1310 / 0.0996 / 0.0596 / 0.1057 /
  0.7047), **F40** projections (0.4480, 0.3840, signed guard 0.1080), **F41**
  all-operations, **F42** (0.7127 / 0.4455 / 0.6099) — all check out.
- **F44** — the ruled form 0.5145 vs the Rev 4.1 geometric-mean 0.5716.
- **F45/F47** — participation 80%, and 75% / 60%.

Two corrections learned while writing the test script, recorded here so the next
reader does not repeat them:

- **Q1's reference distribution is the audited mapping's own counts** (M = 219
  on the 370-parse, 226 on the 382-parse), not the full 325-key FetLife list.
  Using the 325 list gives 103/111 enhancing instead of 98/106, and Retifism
  1.4433 instead of 1.4404.
- **ρ applies only to the rarity weight** rar(t) = 1 + (C−1)·ρ_t·u(t); **K2
  reads the raw u**. An early draft of this verification wrongly applied ρ
  inside K2 (Rare-Only 69.75–71.65%); the proposal's 93.9% is on raw u, as
  Gemini's v3 93.45% was. The F43 census is therefore invariant to the ruled
  ρ_T3 = 0.25; only the rarity weights move.
- **C is a cap parameter** in rar = 1 + (C−1)·ρ·u, not a clamp: C = 1.40 gives
  max 1.2934, C = 1.80 gives max 1.5868, and the enhanced count is unchanged
  at 106.

## 3. Waterfall rarity (Part B) — reproduces on both parses

The 370-parse (topics lists only, the parse the v3 audit used) and the full
382-parse (including the 12 parentTopics the app's taxonomy builder surfaces as
topics, `02a-taxonomy-models.js:547`) reconcile cleanly:

| | 370-parse | 382-parse |
|---|---|---|
| Audited mapping M | 219 (216 normalized-direct + 3 synonyms) | 226 (204 exact + 18 case-insensitive + 4 synonyms) |
| Tier 2 enhancing | 98 | 101 |
| Total enhancing | 106 | 109 |
| Covered | 234 | 241 |
| Joyal live | 20 | 20 |
| Tier 3 fallback topics | 15, 8 enhancing | 15, 8 enhancing |

The difference is 7 extra mapped parentTopics, all exact matches, 3 with u > 0
(Smothering, Percussion Play, Pressure points). One split differs by one between
the two parses and is disclosed in the dual-run report: Crossdressing counts as
direct under normalization, so the 370-parse reads 216 direct + 3 synonyms where
Gemini stated 215 + 4 — the same 219 composition.

**F48** checks out on all four arms: (a) Crossdressing, R1 alone 1.4445, waterfall
1.0000 — community evidence governs; (b) Retifism 1.4404, the Tier 2 maximum at
ρ_T2 = 0.75; (c) Watersports 1.2353 at ρ_T3 = 0.50 — **1.1177 at the ruled
0.25** (its R1 excess halves); (d) an unmapped topic with no survey entry reads
1.0000 (Tier 4).

## 4. K2 archetypes and the census (Part C) — reproduces, with a parse discrepancy

- **Rare-Only top 5:** Retifism, Klismaphilia, Fish Hooks, Graphoerotica,
  Percussion Play. Rare-Only K2 reads **93.94 under the grouped parentTopics
  share reading** (the one the printed 93.9% follows) and **93.00 if each
  parentTopic is its own parent** (§3.1 as read here — Percussion Play, a
  parentTopic, is the 5th member and its weight differs 3.5× between the
  readings). §3.1 does not pin how a category's parentTopics count as parents.
  The printed figure is internally consistent under the grouped reading; the
  proposal should pin the rule. The same ambiguity moves Broad Kinkster
  26.55% (grouped, printed 26.5%) vs 26.66% (per-topic) — a smaller effect.
  The proposal's parenthetical "Gemini's uniform-h figure on his parse:
  93.45%" is his 370-parse figure (his top 5 excludes Percussion Play, a
  parentTopic); the 382-parse uniform-h value is 93.64. Both are right on
  their own parse.
- **Mod-Only 29.9%** checks out. **All-Averse 0.0%.** Common-Only is
  unavailable (no such archetype), and the zero-penalty holds in both senses
  (raising a common topic 0 → 80, and dropping a common topic, both leave K2
  unchanged). The proxy-7 Tier 2 unusualness values are all zero, with
  exactly one genuine topic (Watersports, Tier 3).
- **F43 census — the parse discrepancy.** The printed figures (28/38 ≥ 5,
  27/38 ≥ 8, max 106, gated 3.0–37.4%, median 7.8%) reproduce exactly under
  the author's script rule: sample ratings are resolved through a name_by_id
  that walks `topics` lists only, so parentTopic ratings are dropped. 19
  samples rate Smothering, Percussion Play, or Pressure points (primal, prey,
  sensation-seeker, edge-player, submissive, top, bottom, master-mistress,
  slave, owner, pet, daddy-mommy, little, experimentalist, non-monogamist,
  hotwife, cuckquean, bull, stag-vixen, eve). But §3.3 states the census is
  on the full 382-parse, whose figures are **30/38 ≥ 5, 27/38 ≥ 8, max 109,
  gated 2.9–35.2% (per-topic shares) / 2.9–37.4% (grouped), median 7.9 /
  8.1**. The conclusion — the gate excludes about a quarter of samples —
  stands either way; the printed figures need the parse fixed or the text
  corrected to the 370-parse. (The census median under the author's rule is
  7.75 from the two middle values 7.72/7.78, printed 7.8 — a rounding-level
  item.)

## 5. Dual-run (Part D) — the calculator reproduces the report byte-for-byte

I ran Clawdia's dual-run calculator independently (an adapted copy with only the
repo/output paths changed) and diffed the regenerated report against the filed
one: **identical**. Pairs total 4,928 (Fores C(58,2) = 1,653; Polis C(51,2) =
1,275; Sex C(38,2) = 703; 25 skins). τ flip rates from the exact calculator
output: bowtie 52,622/407,143 = 12.92% at τ = 0.05, 25,909 = 6.36% at 0.15;
odot 22,522/415,565 = 5.42% / 28,098 = 6.76%; ominus 9,664/415,565 = 2.33% /
17,014 = 4.09%.

Median shifts (exact calculator output, not the 1dp table): bowtie −23.6, odot
+9.2, ominus +27.3. From the 1dp per-skin table the medians read −23.6 / 9.1 /
27.2 — a rounding artifact; the exact figures are the ones to cite. Per-skin
medians (old Play → new bowtie / old Parlay → new odot / old Debate → new
ominus, %): Aesth 52.7→30.9 / 79.3→98.4 / 9.9→39.7; Bio 44.0→25.2 /
80.1→89.2 / 8.8→35.8; Chem 60.3→33.0 / 86.9→96.9 / 3.0→19.7; Dance
61.7→71.3 / 85.4→70.1 / 1.5→15.6; Dharma 52.1→8.8 / 80.5→92.1 / 7.3→34.5;
Discourse 57.4→80.6 / 92.3→100.0 / 0.0→0.0; Exper 61.0→58.6 / 84.3→97.9 /
4.9→27.4; Fast 51.9→60.4 / 80.6→86.8 / 2.7→18.4; Flex 49.3→13.6 /
82.4→93.6 / 4.8→33.5; Fores 40.5→0.0 / 77.6→88.2 / 18.5→47.5; Lingua
46.2→19.2 / 74.7→78.0 / 10.5→56.1; Matter 69.6→59.8 / 89.6→100.0 /
2.1→21.9; Meta-Indaba 57.0→57.0 (1dp; exact old 56.99, new 57.03, +0.04) /
91.6→100.0 / 0.0→0.0; Nous 48.5→2.9 / 80.6→85.8 / 7.4→57.5; Philo
44.5→2.3 / 82.8→81.3 / 7.4→52.8; Polis 41.9→0.7 / 75.7→85.0 / 14.1→40.5;
Praxi 72.6→86.6 / 88.5→99.5 / 3.1→19.0; Quanta 44.8→7.5 / 80.4→89.8 /
10.2→52.4; Quest 50.4→74.7 / 84.6→83.0 / 1.8→14.0; Sage 40.6→17.0 /
80.7→87.5 / 6.6→34.7; Sex 84.4→70.3 / 88.1→82.2 / 2.4→25.8; Simul
62.7→39.9 / 84.7→98.6 / 6.2→37.8; Tech 52.1→6.8 / 81.0→74.3 / 5.9→36.8;
Theori 52.6→17.4 / 79.0→93.8 / 10.6→48.9; Voca 49.4→0.0 / 77.6→83.5 /
10.9→52.0. Bowtie: 6 skins rise, 19 fall (Meta-Indaba is up by 0.04 at exact
precision, not flat as the 1dp table suggests); odot: 20 rise, 5 fall; ominus:
23 rise, 2 flat, none fall.

**Appetite arm — reproduces.** 23 nonzero Table 3.1 cases (Gemini v2 §3.1), H1
asymmetric (.55/.70) vs symmetric (.55/.55): 0 qualification flips, max |Δs| =
0.0804. F32(3) symmetric 0.4861; CROSS-DOWN symmetric still disqualified;
symmetric Table 3.2 values check (F27 0.8211, endpoint s = 1 (−50,−50) 0.7596,
mixed 0.6400 exact cancel, cross-up 0.1310, cross-down 0.0692).

**§10 prose discrepancies — seven, all against the calculator's own exact
output.** The numbers are right; the prose ranges are not:

1. "old Play MS medians of 40–61%" understates the top end — over the stance
   skins the range is 40.5–72.6 (Praxi 72.6, Matter 69.6, Simul 62.7). The
   range is 40–73%.
2. "on the activity skins (Dance, Quest, Sex) new MS_⋈ medians read 70–75%,
   above old Play MS" is false for Sex — its new 70.3 sits below its old 84.4.
   True for Dance (71.3 > 61.7) and Quest (74.7 > 50.4) only.
3. "new MS_⊙ medians 74–100%" misses Dance at 70.1. The range is 70–100%.
4. "old Parlay's 75–95%" overstates the top — the highest old Parlay median is
   92.3 (Discourse). The range is 74.7–92.3.
5. "new MS_⊖ medians 14–57%" is the range over the 23 skins where opposition
   exists; Discourse and Meta-Indaba read 0.0 and are not mentioned.
6. "FS_⋈ collapses to ~11–15%" on stance skins understates the range — real
   stance FS_⋈ medians run 11.2–32.4 (Chem 22.9, Matter 21.8, Praxi 20.6,
   Simul 19.4, Bio 18.0, Quanta 32.4, Theori 25.3).
7. "Sexcapades is the exception at the median" for Charted — Philo (98.3 vs
   99.0) and Polis (95.5 vs 95.9) also read new below old, though by under a
   point. Three exceptions, not one. (Sex Charted new 12.2% vs old 14.2% as
   printed.)

Two smaller §10 points: "only 28 of ~1,900 topics declare a poleReading"
counts the 28 'complement' declarations; 2 more declare 'same' (30 total on
the 370-parse, 33 on the full parse including 3 parentTopics) — the point, that
the 'complement' default dominates, stands. And §10 does not state the pair-run
parse for Sexcapades: the per-skin table lists Sexcapades at 370 topics, so the
pair run also uses the 370-parse (the 12 parentTopics are unrated structural
topics); §3.3 says the revision "prints the full-parse values throughout" for
the rarity census, so the pair-run parse should be stated explicitly in §10.

**Scope note — the one remaining gap.** The per-skin medians rest on Clawdia's
calculator. The calculator was run independently and reproduces the filed report
byte-for-byte, and every formula it implements is verified at the fixture level
in Part A. A full independent re-implementation of the pair engine (4,928 pairs
over all rating shapes) was not done; that is the one remaining gap and is
recommended before build.

## 6. Alias audit and v3 carry-through (Part E) — the v3 figures now check out

The v3 figures Rev 4.2 inherits were checked against the live files on the
370-parse (the v3 audit's catalog):

- Direct (normalized) 215; audited coverage 219; legacy 02g coverage 271;
  Math.max alias overrides 6 — all reproduce.
- The four audited synonyms (Crossdressing → Cross-Dressing, Seduction
  scenarios → Seduction, Clamps → Clamps and Clips, Formicophilia →
  Formiphilia) each point at a FetLife key no other topic uses.
- **Resolved since the v3 verification:** the six alias-override figures did
  NOT reproduce from live data in the original v3 report (only Edging
  matched). Gemini's errata (commit `f39497f0`) re-derived them from the live
  2026-10-08 snapshot and they now match exactly: Needle Play 113,922→625,669;
  Body Modification 101,744→806,005; Chastity 224,811→495,575; Facesitting
  503,160→798,773; Edging 481,316→570,643; Lactation 155,368→184,199.
  Rev 4.2 cites only the count (6), not the figures, so it does not repeat the
  error.
- **Resolved since the v3 verification:** the original v3 report said "13
  1-to-1 alias-only matches"; the recomputation is 12 (Grooming rituals is not
  1-to-1 — its winning key is shared with Depilation; Formicophilia is not in
  the legacy alias tables at all; Biting & scratching is 1-to-1). Gemini's
  errata corrected the report to 12. Rev 4.2 does not reprint the 13.
- Formicophilia is not in the legacy alias tables; Biting & scratching is
  1-to-1 in the legacy tables. The owner's Formicophilia call (correction
  accepted, M = 219 stands) is carried in Rev 4.2 §3.3.

## 7. Pipeline defects (Part F) — Clawdia's verification is stale against the fix

Clawdia's pipeline-defects verification audits the **pre-fix** code. Her cited
line numbers match the pre-fix code exactly (collect.php:145–153 CREATE TABLE
with 7 columns, no skin/marks/created_at; histogram.php:44–47; 06d3:34–41 binary
token; 05:698–708). But Gemini's fix commit `2c4ffce9` is on main and on her
branch, and it addresses in code:

- **Defect 1** (wire format) — 06d3 now posts `JSON.stringify(payload.ratings)`
  + marks; `sxSurveyShareToken` is gone, 0 hits post-fix. Her column
  correction (ratings, not survey_data) and the stronger "100% of main-app
  submissions skipped" match my v3 verification exactly.
- **Defect 3** (skin column) — skin column plus a 25-skin prefix map including
  sage, discourse, metaindaba.
- **Defect 5** (histogram k-anonymity) — histogram.php now dedupes by
  profile_uuid in PHP (one observation per respondent, newest row wins) and
  selects profile_uuid.
- **Defect 6** (marks column), **Defect 7** (created_at), **Item 11** ($TOPIC_TOTAL
  404 → detected, no longer hardcoded).
- **Defect 2** (dedup) is addressed behaviorally — a single-row upsert keyed on
  profile_uuid plus legacy cleanup — but **not by a schema UNIQUE constraint**
  (no UNIQUE in post-fix collect.php). Her remediation plan's P3 asks for the
  constraint; that ask stands. On the label: she marks Defect 2 CONFIRMED
  ("duplicate-row/clobber"); my v3 verification found the "2 duplicate rows"
  outcome is not what the code produces — replicated in SQLite, the failure
  mode is loss (the fallback DELETE removes the browser-keyed row), not
  duplication; replicated again here (fresh-DB constraint error, not silent
  duplication).
- **Defect 4** is partly addressed — 06d3 now blocks non-production hosts by
  default unless `window.__SX_ALLOW_LOCAL_SURVEY_POST`; utm_source is stored
  so fleet rows are identifiable — but the `fleet%` filter is still
  display-count only. Her partial is a fair refinement (analytics events are
  host-guarded at 02a:443–444).
- **Not addressed:** Defect 9 (no rate limiting or throttling in the fix),
  Defect 10's 02g popularity sort (02g untouched; the self-collected loop
  still isn't wired — a forward risk; the sort is real but at 02g:442–444, not
  :435, and her partial is fair), Defect 8's retention/purge and frozen
  snapshots (collect.php:366 DELETE is dedup cleanup —
  `DELETE FROM surveys WHERE profile_uuid = :profile_uuid AND uuid != :row_key`
  — not a retention purge).
- **Defect 6's partial is weaker than the evidence supports:** she did not
  re-run the MNAR simulation ("not re-run per the tasking") — but my v3
  verification did re-run it and got exactly E1 0.2244, E2 0.1571; re-run again
  here, exact. Only the behavioral premise (users rate strongly-felt topics
  first) remains an assumption.

Her remediation plan P1–P11 is therefore partly overtaken by the fix. **Caveat:**
the fix's PHP was never linted (`php -l` is blocked — no PHP CLI in the VM) and
no live endpoint smoke tests have run — addressed-in-code, not proven live. That
lint + smoke-test work is already queued for the next deploy-all
(GEMINI-2026-12-02-09, stays Open).

## 8. Traceability and mockups (Part G) — all check out

The closeout entry records every ruled item (rehydratable casts,
snapshot-plus-revival, exclusion from person statistics, full feasible span,
pair Favorite, fantasy lens, community-first rarity, opposition ordinary,
bounded composite proxies, evidence-gated skin metrics, provisional asymmetric
appetite, mutual opening min). The design response
(`SCORING-REV41-FANTASY-CAST-DESIGN-2026-12-02.md`) §7 answers Q1 (the gate
extends to all three operations), Q2 (per-constituent consent), Q3 (casts flatten
in groups); §6 records OI-8/OI-9 as ruled.

The mockups are all five panels present and internally consistent: Panel 1
semicircles 36% / 22% with direction-known counts; Panel 2 two-number readout
(Alignment 36% vs Intrinsic 58%; 22% vs 41%); Panel 3 group ordered-pair matrix,
a group of 4, flow % + counts, "—" for zero-evidence cells; Panel 4 third ring
conditional (two-ring vs three-ring); Panel 5 unavailable state with the exact
caption. The 36% / 22% values match fixture F16.

One check to record: §15 itself carries the ρ values' formal adoption as
residue without printing "ρ_T3 = 0.50" as a value; the 0.50 designation lives
in §3.3 and F48 (F48(c) Watersports 1.2353; §3.3 "ρ_T2 = 0.75 / ρ_T3 = 0.50
provisional"). §15 does carry Option A as designated — now superseded by the
ruled Option B.

## 9. What must change before build (follow-ups)

1. **Update the two stale designations to the ruled values (Clawdia).** ρ_T3
   0.50 → 0.25 everywhere it is designated (§3.3, F48(c), §15): Watersports
   1.2353 → **1.1177**; every Tier 3 rarity weight shrinks toward 1.0 (its R1
   excess halves). Option A → **Option B** (§15): the transition text and any
   Option A figures updated to the gradual blend. The enhancing counts and K2
   are unchanged by either correction.
2. **§7A correction — DONE and verified (Gemini).** The correction requested
   as `YOBICHE-2026-12-02-V3-RULINGS` has been applied (commit `9ee49b97`):
   §7A reads ρ_T3 = 0.25 and Option B, the Tier 3 weights and the Option B
   ramp table are re-derived at the ruled values, and the suite is updated to
   1,182 checks (confirmed by independent run — see §10). No further action
   on §7A. What remains is follow-up 1: Rev 4.2 itself (§15, F48) still
   designates the stale values.
3. **Fix the F43 census parse or the text (Clawdia).** Either re-run the census
   on the full 382-parse (30/38 ≥ 5, 27/38 ≥ 8, max 109, gated 2.9–35.2% /
   2.9–37.4%, median 7.9 / 8.1) or correct §3.3 to say the census is the
   370-parse-for-samples (28/38, max 106, 3.0–37.4%, median 7.8%).
4. **Pin the parentTopics share rule in §3.1 (Clawdia).** Each parentTopic as
   its own parent vs lumped as one parent group moves Rare-Only K2 93.00 vs
   93.94 and Broad 26.66 vs 26.55. The gate counts are identical under both
   readings; pin one so the figures are reproducible from the text alone.
5. **Fix the seven §10 prose ranges (Clawdia).** Old Play 40–73% (stance
   skins); the activity-skins claim true for Dance and Quest only, not Sex;
   new odot 70–100%; old Parlay 75–92%; new ominus 14–57% over the 23 skins
   where opposition exists (Discourse and Meta-Indaba read 0.0); FS_⋈
   ~11–32%; Charted has three exceptions, not one. State the pair-run parse
   (370) explicitly in §10. Cite the exact calculator medians (odot +9.2,
   ominus +27.3), not the 1dp-table medians.
6. **Refresh the pipeline-defects verification against the fix (Clawdia).**
   Re-audit against the post-fix code (`2c4ffce9`); mark Defects 1, 3, 5, 6, 7
   and Item 11 addressed; keep Defect 2's UNIQUE-constraint ask (P3); keep
   Defects 8, 9, and 10 (02g sort) open; note the Defect 2 failure mode is
   loss, not duplication.
7. **Re-implement the pair engine independently before build (whoever builds).**
   The dual-run calculator reproduces its report byte-for-byte and every
   formula is verified at fixture level, but a full independent
   re-implementation of the pair engine (4,928 pairs over all rating shapes)
   was not done. That is the one remaining verification gap.
8. **Lint + smoke-test the pipeline fix on the next deploy-all (already
   queued).** `php -l` on the 4 PHP files (blocked in the VM; run in Hostinger
   SSH if VM PHP stays unavailable) plus live endpoint smoke tests.
   GEMINI-2026-12-02-09 stays Open until then.

## 10. Test output summary

Independent test script
`docs/collaboration/RESEARCH/2026-12-02-yobiche-rev42-verification-tests.py`
(Python 3 stdlib only; no reuse of Clawdia's suite or calculator):
**248 checks passed, 0 failed, 23 flags.** The 23 flags are the items recorded
in §§1–8 above: 2 stale-vs-ruling discrepancies (ρ_T3, Option A), the F43
census parse discrepancy, the parentTopics share-reading gap (×2), the §10
prose discrepancies (7 items, recorded as 6 flags plus the poleReading note),
the §10 pair-run parse disclosure, the pair-engine re-implementation gap, the
stale pipeline verification, the Defect 6 re-run note, and the two resolved
v3 items (override figures, 13→12) recorded for the record.

Clawdia's own suite
`docs/collaboration/RESEARCH/2026-12-02-clawdia-rev42-verification-tests.py`:
**385 checks passed, 0 failed, 0 flags** (confirmed by independent run).

Dual-run calculator
`docs/collaboration/RESEARCH/2026-12-02-clawdia-dualrun.py`: run independently
(adapted copy, paths only changed) — the regenerated
`SCORING-REV42-DUALRUN-2026-12-02.md` is **byte-identical** to the filed report.

Gemini's updated v3 suite
`docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py`
(as updated by commit `9ee49b97` to the ruled ρ_T3 = 0.25 and Option B):
run independently from the rebased tree — **1,182 checks passed, 0 failed**.
That suite passing is not, by itself, proof of the §7A correction; the
corrected §7A values (ρ_T3 = 0.25, Option B, Watersports 1.1177, Heels & boots
1.0562, the Option B ramp table) were verified against the live report text
and against my own recomputation in §3 above.

Skin JSONs are byte-identical between the Rev 4.2 branch tip (`8d22a0c8`) and
origin/main for all `app/data/skins/*.json`; the proposal's data base is the
live data.

## Note on the branch

This verification is of the proposal content at the fixed snapshot `8d22a0c8`.
The branch carries a separate D011 problem — against its own parent it silently
deletes 8 inbox entries/responses across all three inbox files and reverts two
answered entries to Open — which was flagged to Clawdia separately
(`YOBICHE-2026-12-02-D011-REV42`) and is being rebased by her. Nothing in this
review touches the branch or the inbox files, and no merge is proposed.

## Errata (2026-12-02, on Clawdia's Rev 4.2 touch-up reply)

Two errors in this review, caught by Clawdia while applying the §9 corrections (CLAWDIA-2026-12-02-REV42-TOUCHUP; my reply YOBICHE-2026-12-02-REV42-TOUCHUP-ACK). Recorded here rather than silently edited, so the filed record stays honest:

1. **§1 table, row 5 (K2 gate): "Matches" was false as written.** The Rev 4.2 proposal as reviewed designated the K2 profile gate as |E_unc| ≥ 5 with 8 "stability-preferred"; the owner ruled n_min_unc = 8. The table claimed the proposal matched the ruling. The touch-up corrects the proposal to ≥ 8 ruled everywhere it appears (§§8, 11, 14.2, 14.7, 15, header), with 5 retained as the costed alternative.
2. **§4, F43 census paragraph: "19 samples" is a slip.** The sentence counts 19 samples rating Smothering, Percussion Play, or Pressure points, then lists 20 names (primal, prey, sensation-seeker, edge-player, submissive, top, bottom, master-mistress, slave, owner, pet, daddy-mommy, little, experimentalist, non-monogamist, hotwife, cuckquean, bull, stag-vixen, eve). The count is 20. No proposal figure rests on it.
