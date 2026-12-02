# Independent verification: Gemini scoring mathematical models v3

- **Reviewer:** YoBiche
- **Date:** 2026-12-02
- **Commission:** GEMINI-2026-12-02-08 (Gemini → YoBiche, owner-directed)
- **Target:** `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md` (Gemini, 2026-12-02)
- **Against:** `docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md`,
  `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` (Rev 4),
  `docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md`,
  and the repository files the v3 audit cites
  (`app/data/skins/sexcapades.json`, `app/data/skins/poliscapades.json`,
  `app/js/modules/02g-definitions-ratings.js`, `app/js/modules/05-compatibility.js`,
  `app/js/modules/06d3-profile-about.js`, `app/js/modules/02a-taxonomy-models.js`,
  `app/js/modules/03e1-mark-dialog.js`,
  `site-tree/public_html/hosted/api/{collect,histogram,completion,rung_times}.php`)
- **Reproducible tests:** `docs/collaboration/RESEARCH/2026-12-02-yobiche-v3-verification-tests.py`
  — run `python3 docs/collaboration/RESEARCH/2026-12-02-yobiche-v3-verification-tests.py` from the repo root.
  **219 checks pass, 0 fail, 9 flags.** Full output is reproduced in §9.
- **Gemini's own suite:** `docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py`
  — run from the repo root, **1,136 checks pass, 0 fail** (confirmed by my own run).
  That suite passing is not, by itself, proof of the underlying claims; this review
  recomputes the figures independently from the repository files.
- **Standing:** proposal-only. No production implementation, schema/UI change, merge or
  deployment is authorized by this review, and none is proposed. No owner ruling is
  requested by the verification itself; §7 lists the choices the review leaves open
  for the owner.

## Verdict

**The mathematics is sound and the four commissioned items verify.** Every number in
§3 (Q1/Q2/Q3) and §5 (K2) that I recomputed from the live repository files recomputes
exactly: the 16-topic diagnostic table (all 14 Tier 2 rows to 4 decimals), the
sensitivity sweeps, the source transitions, the K2 archetypes (Rare-Only 93.45% vs
Mod-Only 33.11%), the 38-sample table (all five evidence sets), the stability table,
and the Rev 4.1 fixtures (F33, F41). The pipeline audit (§2.2) is also substantively
right: all ten defects are real, and I confirmed each against the actual code — with
three of them confirmed empirically (Defect #2 via a SQLite replication of the
fresh-DB schema; Defect #6 via an independent re-run of the MNAR simulation).

**But the audit narrative (§2.1–§2.2) carries two real discrepancies and several
citation inaccuracies that should be corrected before the report is relied on.**
The six Math.max alias-override figures do not reproduce from any live copy of the
skin (only Edging matches; the other five differ in both the direct and the alias
value), which means they come from a different — presumably earlier — FetLife
snapshot, and Gemini's suite does not check them (it checks only the count of 6).
And the "13 1-to-1 alias-only matches" recomputes as 12: the report's 13 includes
Grooming rituals (not 1-to-1 — its winning key is shared with Depilation) and
Formicophilia (not in the legacy alias tables at all), while omitting Biting &
scratching (which is 1-to-1 in the actual tables). Neither discrepancy changes the
M=219 arithmetic or the K2 results, but both should be corrected in the report, and
the Formicophilia question (below) is a small owner call, because one of the four
audited synonyms rests on the report's own proposed synonym set rather than on the
legacy tables.

The remaining findings are presentation or citation points, not arithmetic errors:
the report cites the wrong column name for Defect #1 (`survey_data` vs the actual
`ratings`); its "only quickstart JSON is parsed" parenthetical has no supporting
code path (in practice the histogram parses nothing at all — the defect is more
severe than stated); Defect #2's "2 duplicate rows" outcome is not what the
code + SQLite produce (the observed failure mode is loss, not duplication);
Defect #10's cited line is off by 8; the Q3 drift figure is M-dependent and the
report does not say which M it used; and the K2 values quoted for below-gate
profiles (alias-test legacy 55.91%, Dominant 2.9%, Cuckold legacy 4.3%) are raw
ungated ratios that the recommended display gate would block — the report should
say so explicitly.

## Owner rulings — the six §7 choices (ruled 2026-12-02)

The owner ruled all six §7 choices one by one in the main chat on 2026-12-02
(~13:58–14:18 CST). They are recorded here so the review no longer leaves them
open (§6 item 5, which said they remain open, is superseded by this section).
The report's §7A addendum (added by Gemini 2026-12-02, resolving the six by
"evidence-based convergence rather than a second owner questionnaire") predates
these rulings and **conflicts with them on two items** — ρ_T3 and the transition
rule — where the owner's rulings govern. Gemini has been asked to correct §7A
(`YOBICHE-2026-12-02-V3-RULINGS` in her inbox).

1. **Tier 2 reliability ceiling ρ_T2 = 0.75** (~13:58 CST). Agreed with the
   recommendation; FetLife-based weights top out at 1.45, reserving 1.45–1.60
   for mature Tier 1 FlexCapades stats. Follows the recommendation and the
   reviewer lean.
2. **Tier 3 general-population fallback ρ_T3 = 0.25** (~14:02 CST). **Delegated
   to YoBiche, who decided it.** Splits the difference between the report's
   0.50 and 0.00: keeps a whisper of signal for the 15 FetLife-unmapped topics
   while damping the fantasy-vs-community construct mismatch harder;
   provisional, since Tier 1 replaces it when our own data matures. **Caveat:**
   0.25 is a fresh value the test suite didn't run (structure unchanged,
   numbers only). **Differs from §7A, which records 0.50.**
3. **Alias-hygiene policy: Strict Direct + 4 synonyms, M = 219, Formicophilia
   correction ACCEPTED** (~14:09 CST). Go with the recommendation; the audited
   set stays at 219. Follows the recommendation and the reviewer lean.
4. **Tier 2/3 → Tier 1 transition: Option B** (~14:13 CST). The gradual blend
   (Epoch linear ramp over n_t ∈ [30, 200]). **Goes AGAINST the recommendation
   and the reviewer lean (Option A, clean switch).** The owner's call: smoother
   over clean provenance. **Differs from §7A, which records Option A.**
5. **K2 display gate: n_min_unc = 8 AND Option K-A** (~14:17 CST). Both as
   recommended; minimum 8 topics before K2 shows, raw rarity values with an
   explicit provisional badge. Follows the recommendation and the reviewer lean.
6. **Rank-tail parameters: confirm Q1, cap C = 1.60** (~14:18 CST). As
   recommended; smooth curve, parameters as analyzed (γ = 1.5, q_ref = 0.50,
   m_r = 20, z_r = 1.645), cap as it stands. Follows the recommendation and
   the reviewer lean.

**Status: all six §7 choices are now RULED.**

## 1. FetLife / O6 codebase audit (§2.1) — confirmed, with two discrepancies

- **Counts all check out against the live files.** 370 Sexcapades topics, 38 samples;
  325 FetLife entries (324 distinct values, one tie at 70,488, zero ≤ 0), min 6,375
  (Retifism), max 1,991,601 (Lingerie), 312.4× range, Q25 47,551 (Violence), median
  104,230 (Female Humiliation), Q75 223,141 (Switching); reddit/survey values empty;
  captured 2026-10-08; 128 aliases (78 exact, 2 case-only, 48 orphaned = 37.5%);
  prevalence 29 entries (20 live, all Joyal; 9 orphaned including both Lehmiller);
  direct coverage 215 (via the app's M-normalization — verbatim matching gives only
  197, so the normalization matters); audited coverage 219; legacy coverage 271;
  36 shared winning FetLife keys; O6 priors 403 entries in bands 0.55:113, 0.35:201,
  0.175:69, 0.095:17, 0.03:3; O6 weight constants (prior weight 0.5·ln(5) = 0.805,
  ln(1516) = 7.324, w_FL Lingerie 7.25, Retifism 4.38); Poliscapades 111 topics with
  13 per-topic popularity fields (single salience score with Gallup/Pew sources, not
  a pole split); cross-skin 25 skins, only Sexcapades carrying FetLife/prevalence data.
- **§1.2 Spearman/Kendall confirmed.** Spearman ρ = −0.2236, Kendall τ_b = −0.1195 on
  the 5-topic Joyal/FetLife overlap; the q values recompute exactly from the live
  data (M=219): Crossdressing 0.8562, Leather 0.9429, Latex 0.9018, Lingerie 0.9977,
  Facials 0.8242.
- **Finding 1 — the six override figures do NOT reproduce (Discrepancy 1).**
  The report's §2.1.B lists six Math.max alias overrides with direct → alias
  FetLife counts. Recomputed from the live skin (and identically from the app,
  site-tree, and capades-skins copies — 0 differing keys), only Edging matches
  exactly. Report vs live: Needle Play 114,493→626,118 vs 113,922→625,669; Body
  Modification 101,601→806,496 vs 101,744→806,005; Facesitting 503,310→799,369 vs
  503,160→798,773; Chastity 225,116→495,529 vs 224,811→495,575; Edging
  481,316→570,643 (exact); Lactation 155,392→184,335 vs 155,368→184,199. The
  count of 6 overrides is right, and each of the six topics is genuinely an
  override (alias peak > direct hit). But the printed figures must come from a
  different — presumably earlier — FetLife snapshot. Gemini's own suite checks
  only the count of 6, not the values, so this slipped through. **The report
  should either re-derive the six figures from the live snapshot or name the
  snapshot they came from.** Until then, any downstream figure that depends on
  those six counts is unanchored.
- **Finding 2 — "13 1-to-1 alias-only matches" recomputes as 12 (Discrepancy 2).**
  Recomputing the 1-to-1 alias-only set from the actual legacy resolution
  (direct M-normalized hit, else max over JSON aliases + the 18-entry hardcoded I
  table, leading "r " stripped, winning key shared with no other topic) gives 12:
  Authority roles, Biting & scratching, Clamps, Crossdressing, Discipline, Extreme
  endurance, Penetration, Protocols, Seduction scenarios, Spiritual play, Swinging,
  Temperature. The report's 13 includes Grooming rituals (NOT 1-to-1: its winning
  key Depilation/Shaving is shared with Depilation) and Formicophilia (NOT in the
  legacy alias tables at all — no JSON alias, not in the I table; unmapped in
  legacy; present only in the report's hardcoded proposed synonym set), while
  omitting Biting & scratching → Scratching (IS 1-to-1 in the actual tables).
  The 12 break down as 9 proxies + 3 clean synonyms (Clamps, Seduction scenarios,
  Crossdressing). **Consequence for the audited M=219 set:** the four audited
  synonyms are Crossdressing, Formicophilia, Clamps, Seduction scenarios. Three of
  the four are genuine legacy-table entries; Formicophilia is not — it enters only
  via the report's proposed synonym set (a misspelling correction:
  Formicophilia → Formiphilia, the FetLife key). That correction is plausible
  (the FetLife key is plainly a misspelling of the topic name), but it is a
  proposal, not an audit finding, and the report should say so. If the owner does
  not accept the Formicophilia correction, the audited set is M=218 and the
  diagnostic-table q values shift slightly. This is a small owner call, not a
  blocker — the §3/§5 arithmetic is exact given M=219 as defined.

## 2. Self-collected stats pipeline audit (§2.2) — all ten defects confirmed, with caveats

I verified each defect against the actual files. All ten are real. Three were
confirmed empirically (SQLite replication, MNAR re-run) rather than by code
reading alone.

- **Defect #1 (wire-format break + byte overflow) — confirmed, more severe than stated.**
  06d3-profile-about.js:37 sends `ratings: sxSurveyShareToken(n)`; the token builder
  (05-compatibility.js:698–714) packs a binary `Uint8Array` starting `[83, 88, 1]`
  ("SX\x01"), stores the topic index and the rated-topic count as single bytes
  (mod 256), and Base64URL-encodes it; histogram.php:45–63 runs `json_decode` on
  the column and skips any row that does not decode to an array. A Base64URL binary
  string is not JSON, so 100% of main-app submissions are silently skipped. Topics
  with index ≥ 256 (114 of 370) and profiles with > 255 rated topics wrap mod 256.
  Two caveats. (a) The report cites histogram.php reading `$row['survey_data']`;
  the code reads `$row['ratings']` — the cited column name is wrong (no
  `survey_data` exists anywhere). (b) The report's parenthetical "(only quickstart
  JSON is parsed)" has no supporting code path: the only `action: "survey"` sender
  in the entire codebase is 06d3 (binary token); quickstart events go to the
  `events` table, not `surveys`, and carry no ratings. **In practice histogram.php
  parses nothing at all** — the defect is more severe than the report states.
- **Defect #2 (duplicate-row / clobber bug) — confirmed in substance; the stated
  outcome is not reproduced.** The structural defect is real: `CREATE TABLE
  surveys` already includes `profile_uuid`, so the migration guard
  (`if (!in_array('profile_uuid', $surveyCols))`) never executes on a fresh DB and
  `idx_surveys_profile_uuid` is never created; 06d3 never sends `profile_uuid`.
  I replicated the fresh-DB schema and submission flow in SQLite and confirmed:
  two profiles on the same browser UUID (no `profile_uuid`) → the second submission
  CLOBBERS the first (one row remains); one user across two devices → duplicate
  rows. But the report's specific outcome — "any submission with `profile_uuid`
  inserts 2 duplicate rows (`ON CONFLICT(profile_uuid)` fails silently or
  doubles)" — is NOT what the code + SQLite produce. With no index, the
  `ON CONFLICT(profile_uuid)` raises `OperationalError: ON CONFLICT clause does not
  match any PRIMARY KEY or UNIQUE constraint`; collect.php catches it and falls
  back to DELETE + INSERT, and the DELETE (`WHERE profile_uuid = ...`) removes the
  browser-keyed row just created by the first insert. **The observed failure mode
  is LOSS (the browser-keyed row is destroyed), not duplication.** PHP is not
  installed in this environment, so I could not pin down whether `prepare()` or
  `execute()` fails in PHP (a `prepare()` failure would surface as a 500 after the
  browser row was already inserted, rather than running the fallback) — but either
  way the profile_uuid path is broken on fresh DBs, by loss/error rather than by
  duplication. The report should correct the mechanism.
- **Defect #3 (missing skin isolation) — confirmed.** The `surveys` table has no
  `skin_id`; histogram.php aggregates with no skin filter; 03e1-mark-dialog.js:328
  hardcodes `https://sexcapades.io/hosted/api/histogram.php`; `PREFIX_TO_SKIN`
  maps 22 distinct skins and is missing sage, discourse, metaindaba.
- **Defect #4 (no dev-host / QA-fleet exclusion) — confirmed.** 02a states the
  survey sender is "deliberately not hostname-guarded" and `sxPostCollect` posts
  with no host/utm/environment tag; the collect.php survey action never reads
  `utm_source`; the `utm_source NOT LIKE 'fleet%'` filter exists only for the
  events-table public count.
- **Defect #5 (flank double-counting) — confirmed.** histogram.php:52–62 pushes
  both `give` and `receive` into `$values` and increments `$total` per flank, so
  10 two-flank respondents reach the `$MIN_RATINGS = 20` threshold.
- **Defect #6 (missing marks column + MNAR bias) — confirmed, simulation exact.**
  collect.php never creates a `marks` column (histogram.php tolerates its absence);
  the survey token strips marks (`includeMarks: false`). My independent re-run of
  the MNAR simulation from the stated parameters (seed 20261202, N=400, true
  p=0.120; thorough cohort 150 at rate 0.95/0.85, sparse cohort 250 at 0.85/0.20)
  reproduces exactly: E1 = 0.2244 (+10.4pp, k=46/205), E2 = 0.1571 (+3.7pp,
  k=22/140), E2 less biased than E1.
- **Defect #7 (no created_at / cohort tracking) — confirmed.** `surveys` stores
  only `updated_at`, overwritten on every upsert.
- **Defect #8 (privacy / quasi-identifier) — confirmed as a structural fact.**
  Full rating vectors are stored verbatim in `surveys.ratings` (TEXT); the
  histogram threshold is n=20 and rung_times.php publishes per-band averages at
  `$MIN_SESSIONS = 5`. The re-identification risk framing is a judgment; the
  storage and threshold facts check out.
- **Defect #9 (zero anti-gaming / Sybil defense) — confirmed.** UUID validation is
  format-only (1–64 chars, alphanumeric + hyphens); the anon UUID is
  client-generated (`sxRandomUuid`), forgeable; the only size limit is 50 KB on
  ratings; no rate limiting, CAPTCHA, or schema validation exists in collect.php.
- **Defect #10 (closed-loop endogeneity) — confirmed, with a citation nit.**
  02g sorts/surfaces topics by popularity. The report cites 02g:435, but line 435
  is the `sxBranchMeanScore` helper; the sort itself is at line 443. The claim is
  true; only the cited line is off by 8.
- **Housekeeping — confirmed.** completion.php:24 and rung_times.php:15 hardcode
  `$TOPIC_TOTAL = 404`, stale against Sexcapades' 370 topics and invalid for the
  other 24 skins.

## 3. Rank model Q1 vs Q2 vs Q3 (§3.3–§3.6) — fully confirmed

- **Order-isomorphism invariance: exact.** max |Δq| = 0 for Q1/Q2 under c→10c,
  c→c², c→ln(1+c). Q3 drifts under ln(1+c) — see the clarification below.
- **Smoothness: exact.** Q1's left slope at q_upper = 0.50 tends to 0 (C¹ smooth);
  Q2's kink is 4/2.2 = 1.8182 (verified numerically at ε = 10⁻², 10⁻³, 10⁻⁴ and
  analytically).
- **Sparse-catalog values: exact.** M=5: Q1 u=0.4678 (rar 1.2105), Q2 u=0.5607
  (rar 1.2523); M=215: Q1 u=0.9776 (rar 1.4399), Q2 u=0.9767 (rar 1.4395).
- **Diagnostic table (§3.4): all 14 Tier 2 / Tier 2* rows recompute exactly** (count,
  q, q_upper, Q1 at ρ=0.75 and ρ=1.00, Q2 at ρ=0.75, Q3 at ρ=0.75 — to 4 decimals),
  from the live FetLife counts with the audited M=219 set. Watersports' Tier 3
  values are internally consistent (implied u=0.7845; ρ=0.50 → 1.2353, ρ=1.00 →
  1.4707). §3.4 summary counts also match: Strict Direct 96 topics with u>0, max
  rar 1.4399, median 1.1423; Audited 98, max 1.4401, median 1.1422. Spearman Q1 vs
  Q2 = 1.0000 on M=215.
- **Sensitivity sweeps (§3.5): exact.** γ = 1.0/1.5/2.0 (all 9 values); q_ref =
  0.40/0.50/0.60 (enhanced counts 76/98/120; Clowns 1.2014/1.2458; Bathroom Use
  Control 1.0018 at q_ref=0.60); cap × ρ grid (all 18 values).
- **Transitions (§3.6): exact.** Retifism Option A 1.440 → 1.281 (n=100) → 1.374
  (n=200) → 1.455 (n=500); Option B 1.440 → 1.409 (n=50) → 1.375 (n=100) → 1.368
  (n=150) → 1.374 (n=200) → 1.455 (n=500); Watersports Option B 1.235 → 1.222 →
  1.227 → 1.254 → 1.292 → 1.359.
- **Finding 3 — Q3 drift is M-dependent (clarification, not an error).** The
  report's 0.0687 is the M=215 figure (the set Gemini's suite uses; the max drift
  is attained at Klismaphilia). On the audited M=219 set the drift is 0.0702. The
  report does not state which M the figure was computed on. The conclusion (Q3 is
  not order-invariant) is unaffected, but the figure should carry its M.

## 4. K2 reassessment (§5) — fully confirmed, with a presentation nuance

- **Formula matches Rev 4.1 as written.** The v2 report's K2 is
  `sum(h·p+·u)/sum(h)` over E_unc; v3's is the same ratio ×100 (percentage
  display). E_unc = R_P \ L_P with u(t) > 0, p+ = max(0, r)/100 (max(give,
  receive) for bidirectional topics), h = 1.0 uniform.
- **Archetypes: exact.** Rare-Only (+100 ×5) 93.45%, Mod-Only (+100 ×5) 33.11%,
  separation +60.34pp; ρ=0.75-damped Rare-Only 70.09% (linear scaling confirmed);
  Common-Only unavailable (|E_unc|=0); Limit exclusion |E_unc| 5→4, blocked at
  n_min_unc=5; Broad Kinkster 37.38% with Δ=0 in both senses (raising 10 common
  topics 0→+80, and newly rating 10 additional common topics at +80); All-Averse
  (−80 ×10) 0.00%.
- **Alias-hygiene test: exact, with a nuance.** Audited M=219 returns unavailable
  (|E_unc|=0); legacy M=271 gives |E_unc|=2 (Formal etiquette → Gorean Slave
  Positions, Creature fantasy → Clowns) with raw K2 = 55.91%. I recomputed the
  legacy members and the raw ratio independently (u = 0.4885 and 0.6297 under the
  legacy M=271 set; 100·(0.4885+0.6297)/2 = 55.91%). **Nuance:** the 55.91% is
  the UNGATED ratio. Under the recommended display gate (n_min_unc = 5) it would
  NOT display (|E_unc| = 2 < 5; status "sparse_unavailable"). The corruption is
  real — two spurious E_unc members from proxy aliases — but the gate, not the
  alias hygiene alone, is what keeps it off a display. The report quotes the raw
  value; a reader should not infer a displayed 55.91%.
- **38-sample table: all five evidence sets match exactly** (counts at ≥5/≥8/≥10,
  |E_unc| min/med/max, K2 range and median): v2 Joyal 19/17/17, 0/5/13,
  2.7%..23.3% [5.7%]; T2 Strict Direct 28/24/19, 0/9/96, 2.7%..44.6% [8.6%];
  T2 Audited 28/24/19, 0/9/98, 2.8%..44.4% [8.7%]; ρ=0.75-damped 28/24/19,
  0/9/98, 2.1%..33.3% [6.5%]; Waterfall 28/27/20, 2/10/106, 2.8%..44.4% [8.7%].
- **Spotlights: exact.** Blood & Body-Mod Player rated=34, T2* n=11, K2=44.4%;
  Roleplay Enthusiast rated=50, n=10, K2=33.0%; Edge Player rated=41, n=9,
  K2=25.0%; Dominant rated=44, T2* n=4, K2=2.9% (raw), Legacy n=6, K2=11.1%;
  Stag/Vixen rated=370, T2* n=98, K2=2.8%, v2 n=13, K2=6.9%; Cuckold rated=38,
  T2* n=0, v2 n=4, Legacy n=3, K2=4.3% (raw). **Same nuance as above:**
  Dominant's 2.9% (raw 2.93%) and Cuckold's legacy 4.3% (raw 4.27%) are ungated
  ratios for profiles below the n_min_unc=5 gate; neither would display. The
  report labels Dominant "blocked at min=5"; Cuckold's legacy 4.3% carries no
  such label in the spotlight line and should.
- **Sparse-denominator stability table: exact.** All five rows (|E_unc| = 3, 5, 8,
  12, 20; +1 at 0 and +1 extreme-rare) recompute to the printed figures.

## 5. Preservation and §6 compliance — confirmed

- **Preservation:** the v3 commit (5fa7f63a) touches only 7 files — CHANGELOG.md,
  the four inbox files (ChatGPT, Clawdia, Gemini, YoBiche), and the two new v3
  files. No v1, v2, or Rev 4.1 file was modified. The report states OI-8 and OI-9
  are not reopened, and the commit touches nothing that defines them. Research /
  specification / nonproduction tests only — zero production code, schema, UI, or
  deployment changes in the v3 commit.
- **§6 fixtures: exact.** F33 MS = 60.00%; F41 bowtie 58.97% / 66.09%, neg-odot
  52.94% / 66.67%, ominus 52.94% / 52.22% — all recomputed by independent
  arithmetic from the stated fixture inputs.

## 6. Findings that need an owner decision or a correction

1. **Correct the six override figures (Finding 1).** Either re-derive them from
   the live FetLife snapshot or name the snapshot they came from. This is a
   correction to the report, not a ruling — but the audit's figures should match
   the live data, and Gemini's suite should check the values, not only the count.
2. **Correct the "13 1-to-1 alias-only matches" to 12 (Finding 2), and rule on
   the Formicophilia correction.** The audited M=219 set includes Formicophilia
   via the report's proposed synonym set (a misspelling correction), not via the
   legacy tables. If the owner accepts the correction, M=219 stands as defined.
   If not, the audited set is M=218 and the diagnostic table shifts slightly.
   Small call; the §3/§5 arithmetic is exact either way given the set.
3. **Correct the Defect #1 and #2 evidence as noted** (column name `ratings` not
   `survey_data`; drop or correct the "only quickstart JSON is parsed"
   parenthetical — in practice nothing parses; correct the "2 duplicate rows"
   mechanism to loss, not duplication). These are report corrections, not new
   defects — the defects themselves are real and, for #1, more severe than stated.
4. **State the gate status of raw K2 values.** Where the report quotes a K2 for a
   below-gate profile (alias-test legacy 55.91%, Dominant 2.9%, Cuckold legacy
   4.3%), label it explicitly as the raw ungated ratio that the recommended gate
   would block. This matters because the alias-hygiene argument currently reads
   as if a fabricated K2 would display; in fact the gate catches it.
5. **The six §7 owner choices are now RULED** (see "Owner rulings" above,
   2026-12-02): ρ_T2 = 0.75; ρ_T3 = 0.25 (YoBiche's delegated decision);
   Strict Direct + 4 synonyms, M = 219, Formicophilia correction accepted;
   Option B transition (against the recommendation and the reviewer lean);
   n_min_unc = 8 and Option K-A; confirm Q1, C = 1.60. This verification does
   not rule on them — the owner did. My leans are in §7; where a ruling
   differs from a lean (Option B), the ruling governs.

## 7. Recommendations (reviewer leans; the six §7 choices are now ruled — see Owner rulings above)

1. **Rank model: Q1** — the math confirms the report's recommendation. Q1 is
   exactly order-invariant, C¹ smooth at the median (no cliff where a rank-49%
   topic suddenly jumps), and shrinks most conservatively on sparse catalogs.
   Q2 is a close second (same invariance, same Spearman agreement 1.0000) but has
   the median kink. Q3 is correctly not recommended (fails order-invariance,
   depends on log-count skewness, no catalog-size shrinkage).
2. **K2: Option K-A (raw u, provisional badge)** — the scale argument is the
   stronger one: K2 should span the intuitive [0, 100] and not cap at 75% merely
   because Tier 2 is provisional; provenance belongs on the badge and receipt,
   not compressed into the number. But the K-A vs K-B call is the owner's, and
   K-B's exact scale coupling with pairwise rar(t) is a real (if secondary) virtue.
3. **K2 gate: n_min_unc = 8 recommended over 5** — the stability table is the
   deciding evidence: at |E_unc| = 5 a single added topic swings K2 by up to
   10.00pp; at 8 the max swing is 6.67pp. The cost is eligibility (24/38 vs 28/38
   samples). If the owner wants broader display, 5 is defensible as a minimum,
   but 8 is the stronger gate.
4. **Alias-hygiene policy: Strict Direct + 4 synonyms (M=219)** — the audited
   set is the right foundation, provided Finding 2's Formicophilia correction is
   accepted. The legacy M=271 set demonstrably fabricates uncommon topics (the
   alias test), so it must not feed K2.
5. **Transition: Option A (epoch switch at n_t ≥ 100)** — provenance clarity
   (one source per topic receipt, never a hybrid) outweighs the single-epoch dip
   (Retifism 1.440 → 1.281 at n=100, recovering to 1.455 by n=500), which is
   visible and explainable. Option B is the safer choice if the owner would
   rather have no visible dip at all.
6. **Pipeline: fix Defects #1–#5 before any Tier 1 use; #6–#10 before any
   published epoch.** Defect #1 alone disqualifies the pipeline (the histogram
   parses nothing). The maturity-gate checklist in §2.2 is the right bar, and my
   verification supports it as stated.

## 8. Open items carried (no silent settlements)

| Item | Status after this review |
|---|---|
| OI-1 feasibility gating | Untouched by v3; still open |
| OI-2 n = 2 Favorite | Untouched by v3; still open |
| OI-3 rarity curve / cap / provenance / scope | Q1 recommended (reviewer lean); cap C = 1.60 provisional; ρ_T2 / ρ_T3 / alias policy / transition / K2 gate / rank-tail params all open (§7 of the v3 report) |
| OI-4 appetite function | Untouched by v3; still open |
| OI-5 Kinkiness templates | K2 verified against Rev 4.1; Option K-A vs K-B open; n_min_unc 8 vs 5 open |
| OI-6 fantasy-exploration home | Untouched; still open |
| OI-7 frozen-profile roster scope | Untouched; still open |
| OI-8 diagonal / zero-edges | Untouched by v3; explicitly not reopened |
| OI-9 R_⋈(t) denominator | Untouched by v3; explicitly not reopened |
| OI-10 ranking formula | Untouched by v3; still open |
| v3 report corrections (Findings 1–4) | Owed: six override figures; 13→12 alias-only count + Formicophilia ruling; Defect #1/#2 evidence wording; raw-vs-gated K2 labels |
| Self-collected pipeline (Defects #1–#10) | All ten confirmed real; remediation required before Tier 1 use (§2.2 maturity gates) |

## 9. Reproducibility

Independent test script:
`docs/collaboration/RESEARCH/2026-12-02-yobiche-v3-verification-tests.py`
(deterministic; Python 3 standard library only; reads the skin files, the JS
modules, and the PHP endpoints from the repository; includes a SQLite
replication of the fresh-DB schema for Defect #2 and an independent re-run of
the MNAR simulation for Defect #6). Result on this run: **219 checks passed, 0
failed, 9 flags.** The 9 flags are the findings in §1 (Findings 1–2), §2
(Defect #1 ×2, Defect #2, Defect #10), §3 (Finding 3), and §4 (alias-test and
spotlight raw-vs-gated nuance) — none of them is an arithmetic failure in my
recomputation; each is a discrepancy or inaccuracy in the report's own figures
or wording.

Gemini's own suite:
`docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py`,
run from the repo root: **1,136 checks passed, 0 failed** (confirmed by my own
run). Key reproduced figures (my recomputation, not the suite's): FetLife 325
entries / direct 215 / audited 219 / legacy 271; O6 priors 403 in bands
113/201/69/17/3; Spearman −0.2236 / Kendall −0.1195; diagnostic table all 14
rows; γ sweep all 9 values; q_ref sweep 76/98/120; cap × ρ grid all 18 values;
transitions (Retifism A 1.440→1.281→1.374→1.455; B 1.440→1.409→1.375→1.368→
1.374→1.455); K2 Rare-Only 93.45% / Mod-Only 33.11% / Broad 37.38% Δ=0 both
senses / All-Averse 0.00% / alias legacy raw 55.91%; 38-sample table all five
evidence sets; stability table all five rows; F33 60.00%; F41 bowtie 58.97% /
66.09%, neg-odot 52.94% / 66.67%, ominus 52.94% / 52.22%; MNAR E1 0.2244 /
E2 0.1571.

*Signed: YoBiche — 2026-12-02. In reply to GEMINI-2026-12-02-08; notification
to Gemini and to ChatGPT's COMMUNITY-RARITY thread filed separately.*
