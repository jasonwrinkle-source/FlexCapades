# Scoring Revision 4.2 — Traceability and Implementation Readiness

**Commission:** CHATGPT-2026-12-02-REV42-CLOSEOUT (owner-approved).
**Author:** Clawdia, 2026-12-02. **Status:** documentation and nonproduction
verification only; no production code was changed. **Independent
verification:** requested from YoBiche (entry CLAWDIA-2026-12-02-REV42-001
in her inbox); verdict **pending** at filing.

## 1. Every ruling → where it lands in Rev 4.2 → evidence

| # | Ruling / input | Lands in | Evidence |
|---|---|---|---|
| 1 | OI-1 feasibility gate, full span (φ = 1), partial configurations discoverable | §7.2 (gate; failing topics score 0 with `configuration: split` receipt; breadth partiality untouched) | F45 (split 80% fails, sparse 80% passes); F22 revised; script Part I.1 |
| 2 | Owner Q1: the gate extends to ⊙ and ⊖ by analogy | §7.2 per-operation forms (⊙ connectivity of the agreement graph; ⊖ connectivity of the stance-split graph) | F46 (⊙ split fails / bridged passes; ⊖ passes at 3/4). The ⊙/⊖ forms are drafted under the extension ruling — flagged as an exercised judgement, §7 below |
| 3 | OI-2 pair rule at n = 2, proportional n ≥ 3 | §3.2 confirmed as ruled | F41/F42 unchanged; script Parts A–H re-run green |
| 4 | OI-3 rarity: population / community / cast separate; community priority; population fallback disclosed; cast contextual; opposition ordinary; composite disclosed with bounded influence | §3.3 waterfall (unified form rar = 1 + (CAP−1)·ρ·η·u; Q1 designated; η_map hygiene; cast rarity never a weight) | F48 (Crossdressing 1.0000 vs R1-alone 1.4445; Retifism 1.4404; Watersports Tier 3 1.1177 (ruled ρ_T3 = 0.25)); script Part I.2 over the real skin data |
| 5 | OI-4 asymmetric gains provisional (.55/.70); symmetric (.55/.55) dual-run; skin-configurable | §4.2 (per-skin (γ₊, γ₋), defaults .55/.70) + §10 dual-run | Appetite dual-run over Table 3.1's 23 nonzero cases: **0 qualification flips**, max \|Δs\| = 0.0804 (script Part I.6); full-catalog dual-run §3 below |
| 6 | OI-5 skin-specific metrics, evidence gate; Kinkiness provisional; knowledge needs a separate instrument | §8 (K-A designated — waterfall u raw in K2; two-part display gate; three receipts; intrinsic/empirical classification; `measured_knowledge` in neither class, disabled) | F43 recomputed on the waterfall (Rare-Only 93.9%, Mod-Only 29.9%, Broad 26.5% flat in both senses, All-Averse 0.0%, proxy-7 clean at Tier 2); census 30/38 ≥ 5, 27/38 ≥ 8 (full 382-parse); script Part I.5 |
| 7 | OI-6 fantasy placement: exploration lens C + privacy B; lightweight taxonomy; no permanent ring | §3.4 (lens over list/map; B's four privacy rules; no MS/FS on the lens; talk verbs only) | Design-level; no fixture (placement is presentational). Mockups for the receptivity surface filed (§4) |
| 8 | OI-7 rehydratable casts = destination; snapshot-plus-revival = permissible first phase; derived casts excluded from person statistics | §10 (Option 1 adopted as destination, Option 2 as first phase; §4.6 evidence statement verbatim; B1 engine-version receipt requirement) | F50 state truth table (Live / Snapshot / Live-pinned); script Part I.4 |
| 9 | OI-8 Fantasy Only never inferred as aversion | §7.1 (confirmed; no re-derivation) | Carried fixture set; §1.2 reconciliation |
| 10 | OI-9 gate + breadth on the eligible-participant figure; whole-cast figure disclosed, never substituted | §7.1 (dual denominators mandatory on every group receipt) | F47 (75% eligible / 60% whole-cast, exact); script Part I.1 |
| 11 | OI-10 mutual opening minimum; directional values preserved | §7.3 (Π_T1 mutual term = o_min = min(o₁, o₂); ō stays the mean in the average term; directionals on the receipt) | F44 revised: 0.5716 → **0.5145**; F42 unchanged (symmetric directions); script Part I.3 |
| 12 | Owner Q2: full profiles may ride inside an exported cast, per-constituent consent | §10 (consent recorded at mint or share time; imported cast arrives as Snapshot under Ruling 18(b)) | Design-level (consent is a build behaviour); F50 covers the resulting states |
| 13 | Owner Q3: a cast inside a scoring group flattens to its member set | §7.1 (flattened, uuid-deduplicated person set; a cast is never a scoring member) | F49 ({A, B, C} = 3 persons, B once); script Part I.4 |
| 14 | Gemini v3 four-tier waterfall + Q1 + hygiene + K2 gate | §3.3, §8 as above | His 1,136-check suite (his filing); author's independent recomputation, script Part I.2/I.5 |
| 15 | Gemini v3 ten pipeline defects | §10 summary; full verification filed separately (see §2) | 7 confirmed, 3 partially confirmed, 0 refuted; 11th housekeeping item confirmed |
| 16 | Standing rulings preserved (sign gate, F21 = 70%, strict signs ε = 0, Decision 6 receipts, Circle Minus priority tiers) | §§3–9 unchanged except as annotated | Script Parts A–H (the Rev 4.1 suite) re-run green inside the Rev 4.2 script |

**Fixture count:** 50 (F1–F50). **Author's verification script:**
`RESEARCH/2026-12-02-clawdia-rev42-verification-tests.py` — **385 checks,
all passing** (the Rev 4.1 suite's 340 carried and re-run, plus 45 new
Part I checks). Exact rational arithmetic on the fixtures; the empirical
sections run over the shipped skin data.

**Parse correction recorded in §3.3:** the Sexcapades catalog is **382
topics**, not 370 — the app's taxonomy builder surfaces `parentTopics`
(`02a-taxonomy-models.js:547`), and the 370 figure (Rev 4.1, Gemini v3)
walks only `topics` lists. All catalog shares in Rev 4.2 are full-parse;
the shares barely move (Tier 2 coverage 59.2% either way), but every
printed count is the full-parse count.

## 2. Pipeline defects — verdict summary

Full report: `RESEARCH/2026-12-02-clawdia-pipeline-defects-verification.md`
(independent code verification of Gemini v3 §2.2 against the live pipeline:
`site-tree/public_html/api/*.php`, `app/js/modules/02a/02g/05/06d3`).

- **Confirmed (7):** #1 wire-format break + byte overflow; #2
  duplicate-row/clobber; #3 missing skin isolation; #5 flank
  double-counting; #7 no cohort tracking; #8 privacy/quasi-identifiers;
  #9 no Sybil defense.
- **Partially confirmed (3):** #4 (survey sends genuinely unguarded and
  untagged, but the citation is wrong — the sender is in 06d3, and
  analytics *events* are host-guarded at 02a:443–444); #6 (code facts
  confirmed — no `marks` column, `includeMarks: false`, conditional
  denominator — but the MNAR magnitudes are Gemini's synthetic simulation,
  not re-run); #10 (the popularity sort is real, at 02g:442–444 not :435,
  and the loop through *self-collected* rarity is not currently wired).
- **Refuted: 0. Unverifiable: 0.** Citation slips that do not change
  substance are itemized in the report (defect 1's column is `ratings`,
  not `survey_data`; effectively 100% of main-app submissions are skipped
  by the histogram, stronger than Gemini stated).
- **11th housekeeping item confirmed:** `$TOPIC_TOTAL = 404` hardcoded in
  completion.php and rung_times.php (stale against the 382-topic catalog
  and skin-blind for the other 24 skins).
- **Post-fix re-audit (2026-12-02, commit 2c4ffce9 — Rev 4.2 touch-up):**
  Gemini's fix landed on main after this verification was run and was
  re-audited against the post-fix code by the author (full per-defect
  table in the pipeline-defects report). Defects 1, 3, 5 (counting), 6
  (code), 7 and Item 11 (completion path) are addressed in code; Defect
  2 is behaviorally addressed but its schema ask stands (no
  `UNIQUE(skin_id, profile_uuid)` — failure mode is loss, not
  duplication); Defect 4 is partial (host guard + `utm_source` stored;
  the `fleet%` filter is still display-count only); Defects 8, 9, 10 are
  unaddressed. The fix is **unlinted, no live smoke** — it rides the
  next deploy-all, and GEMINI-2026-12-02-09 stays **Open**. The verdicts
  above stand against the code as verified pre-fix; §6 item 5 below is
  correspondingly part-done in another lane.
- **Prioritized remediation (P1–P11 in the report).** Top three: (P1)
  replace the Base64URL binary token with a versioned JSON payload keyed
  by stable canonical `topic_id` — the prerequisite for defects 3–5;
  (P2) skin isolation end-to-end (`skin_id` + `catalog_version`, enforced
  `WHERE`, the missing sage/discourse/metaindaba map entries); (P3) one
  row per profile (`UNIQUE(skin_id, profile_uuid)` in the schema, stable
  salted per-profile hash from the client). Remediation is the Tier 1
  maturity prerequisite; P1, P2, P4-code, P7-counting and P11-completion
  are done in code by 2c4ffce9 — P3, P5, P6, P8, P9, P10, the P7 floor
  raise (20 → 30) and the P11 rung_times derivation remain open.

## 3. Dual-run headline (§10)

Full report filed as `SCORING-REV42-DUALRUN-2026-12-02.md`; calculator
filed as `RESEARCH/2026-12-02-clawdia-dualrun.py` (stdlib, deterministic).
Old engine (sync-1.1 per the groundwork, Heat 0) vs new engine (§§3–6,
τ = 0.10) over **4,928 bundled sample pairs across all 25 skins**:

- **MS median shift across skins: ⋈ −23.6 points, ⊙ +9.2, ⊖ +27.3** (exact calculator output; the 1dp per-skin table's medians read −23.6 / +9.1 / +27.2 by rounding). The pair run uses the 370-topic parse (Sexcapades lists 370 topics in the per-skin table; the 12 parentTopics are unrated structural topics in that run).
- ⊖ is the biggest mover by design — a change of quantity: old Debate MS
  is a weighted mean of per-topic feud (medians 0–19%); new MS_⊖ is the
  breadth of topics with real opposition (medians 14–57% over the 23 skins where opposition exists; Discourse and Meta-Indaba read 0.0%).
- ⋈ splits by family: activity skins (Dance/Quest/Sex) read 70–75% — above old Play MS for Dance (71.3 vs 61.7) and Quest (74.7 vs 50.4) only; Sex reads 70.3 against an old 84.4; stance skins' FS_⋈ collapses to ~11–32% (samples'
  receptivity runs at the authoring ratio ~0.35–0.45 of advocacy), against old Play MS medians of 40–73%.
- ⊙ moves least (new 70–100% vs old Parlay 75–92%). Charted: new ≥ old
  nearly everywhere; three skins read new below old at the median — Sexcapades (12.2% vs 14.2%), Philos (98.3% vs 99.0%), Polis (95.5% vs 95.9%).
- **τ sensitivity** (flips vs τ = 0.10): ⋈ 12.92% at 0.05 / 6.36% at 0.15;
  ⊙ 5.42% / 6.76%; ⊖ 2.33% / 4.09%.
- **Rarity arm** (370-parse, for comparability with Gemini v3 §3.4 —
  reproduced exactly: Tier 2 98 enhanced, max 1.4401, median 1.1422):
  R1-alone 13 enhanced, max 1.4707; waterfall 106 enhanced, max 1.4401;
  CAP 1.40/1.80 move only the ceiling (max 1.2934 / 1.5868), count fixed.
- **Appetite arm:** symmetric vs asymmetric over the 23 nonzero Table 3.1
  cases — 0 qualification flips, max |Δs| = 0.0804.
- Approximations flagged in the report: the old O6 kinkiness layer is not
  reproducible from the groundwork (null-popularity fallback used);
  sample marks are almost entirely absent, so Favorite/limits/fantasy
  machinery rarely fires on this data.

## 4. Receptivity mockups (Ruling 10 deliverable)

Filed as `SCORING-REV42-RECEPTIVITY-MOCKUPS-2026-12-02.html` — wireframes
on the **actual interface** (profile tabs; match stage — picker / rings /
ring-listing — above the hypermap card; rings as `sxRingsHtml` renders
them), fictional profiles (Mira, Theo, June, Ash) marked as mockup data:

1. Pair bowtie with two directional semicircles (36% / 22%), each with its
   own direction-known count — no symmetric average anywhere.
2. Two-number readout: Alignment flow vs Intrinsic receptivity in separate
   labelled boxes, never merged (Theo intrinsically 58%, flowing 36%).
3. Group ordered-pair matrix (cast of 4): every cell carries flow % +
   direction-known count; zero-evidence cells read "—"; no group-level
   receptivity score is computed or shown.
4. The third ring conditional: two-ring state on a give/receive skin
   beside the three-ring state on a placement skin — the Receptivity ring
   appears only where directional placement evidence exists.
5. Unavailable state: 0 direction-known topics → dashed "—" semicircles
   and the caption "Receptivity unavailable — no direction-known placement
   topics yet"; never rendered as zeros.

## 5. What remains open after Rev 4.2

**No open decisions.** §11 stands with all 18 items ruled or closed and
§14.2 with OI-1…OI-10 all closed. What remains is calibration residue
(§15), none of it silently settled:

- Final CAP (1.6 provisional); ρ_T2 = 0.75 and ρ_T3 = 0.25 are **ruled**
  (the 0.50 was provisional, superseded), including whether Tier 3's
  fallback factor survives Tier 1.
- Q1's parameters (q_ref, γ, m_r, z_r) and the Tier 1 maturity
  thresholds; the transition rule is **ruled: Option B** (ramp blend over
  n_t ∈ [30, 200]; Option A the costed alternative, not adopted).
- Appetite gains' final calibration (dual-run evidence now filed, §3).
- K2's gate: n_min_unc is **ruled at 8** (5 was the designated value,
  retained as the costed alternative); the C_ev ≥ 50% skin gate; K-A vs
  K-B if the owner prefers damping.
- W1's parameters and the final exploration ordering (the four tiers are
  ruled; the shipped build's collapsed tier still differs — build work).
- τ (participation floor) confirmation against the dual-run's flip rates.

## 6. Build readiness — dependency order for a future build

0. **Pair-engine independent re-implementation (standing pre-build gate,
   YoBiche's verification §9 item 7):** re-implement the 4,928-pair
   engine from the spec before any build; the calculator reproduces its
   own report but is not an independent implementation of the pair engine.
   **Discharged for the pair layer 2026-12-02** — Grok's frozen independent
   engine and the reconciliation in §9 below; the gate stands for the
   group layer, which has no independent implementation yet.
1. **Engine-version fingerprint fix** (B1): stamp the engine version into
   profile/pair fingerprints and invalidate on change — the same fix as
   R11; everything else is unsafe to ship without it.
2. **Sync-2.0 engine**: §§3–9 as specified (sign gate, dual denominators,
   the §7.2 gate in its three per-operation forms, OI-10's o_min, the
   four-tier §7.3 with role-cover machinery), plus aligning the shipped
   build's collapsed exploration tier with the ruled four tiers.
3. **Cast architecture**: Option 2 (snapshot-plus-revival) first phase →
   Option 1 (rehydratable casts: durable profileUuid constituents,
   follow/pin, persisted override layer, honest states, Q2 consent, Q3
   flattening at the scoring boundary).
4. **Fantasy lens**: the §3.4 lens + taxonomy layer over the existing
   list/map, with B's privacy rules enforced in the build.
5. **Pipeline remediation P1–P3** (then P4–P11): the Tier 1 maturity
   prerequisite; independent of the engine build, but Tier 1 rarity must
   not switch on before it lands. Part-done in code by Gemini's fix
   2c4ffce9 (P1, P2, P4-code, P7-counting, P11-completion); still owed:
   the P3 UNIQUE constraint, P5, P6, P8, P9, P10, the P7 floor raise,
   the P11 rung_times derivation, plus lint + live smoke at the next
   deploy-all.
6. **Calibration adoption**: §5's residue, taken with the dual-run
   evidence in hand, before any rarity/appetite figure ships as settled.

## 7. Material policy conflicts

**None found.** Every owner ruling in the commission is consistent with
the Rev 4.1 text it amends, and the two places where drafting required
judgement are flagged rather than hidden: (i) the ⊙/⊖ forms of the
feasibility gate are drafted under the owner's Q1 extension-by-analogy
ruling (the ⋈ form is the design's own); (ii) K2's K-A designation (raw
waterfall u) is the author's designation between two costed readings, with
K-B's cost stated in §8. Gemini v3 §7 choices not covered by the
commission are now all ruled by the owner (ρ_T2 = 0.75, ρ_T3 = 0.25,
Option B, n_min_unc = 8) and are recorded as ruled in §5, not residue.

## 8. Rev 4.2 touch-up (2026-12-02, on YoBiche's independent verification)

YoBiche's independent verification of Rev 4.2 (YOBICHE-2026-12-02-REV42-VERIFICATION;
review `CRITIQUES/2026-12-02-yobiche-rev42-verification.md`, 248 checks, all passing)
returned "Sound with corrections." The touch-up applies every correction in her §9, plus one
further correction of the same class found while applying them (the n_min_unc ruling, below).
All figures were recomputed independently by the author against the shipped skin data with a
fresh scratch script (not the filed suite) and agree exactly with the review.

1. **Stale designations → ruled values.** ρ_T3 0.50 → **0.25** everywhere designated (§3.3,
   F48, §15): Watersports 1.2353 → **1.1177**; every Tier 3 rarity weight shrinks toward 1.0
   (its R1 excess halves); Heels & boots 1.0562 added as a second Tier 3 anchor. Transition
   **Option A → Option B** (§15): the gradual blend, λ(n_t) = clip((n_t − 30)/170, 0, 1) over
   n_t ∈ [30, 200]; Option A is the costed alternative, not adopted. Enhancing counts and K2
   unaffected (K2 reads raw u, not the ρ-scaled weight).
2. **F43 census parse mismatch — resolved in favour of the full parse.** The printed figures
   were a 370-parse-for-samples census (28/38 ≥ 5, 27/38 ≥ 8, max 106, gated 3.0–37.4%,
   median 7.8%) while §3.3 claims the full 382-parse. Re-run on the full parse (walkids2 now
   includes parentTopics): **30/38 ≥ 5, 27/38 ≥ 8, max 109, gated 2.9–37.4%, median 8.1%**
   (per-topic reading: gated 2.9–35.2%, median 7.9%; uniform-h Rare-Only 93.64). The proposal
   text now prints the full-parse figures, as §3.3 states.
3. **ParentTopics counting rule pinned (§3.1).** A subcategorized category's parentTopics count
   as **one parent group** (grouped reading): Rare-Only 93.94, Broad 26.55. The per-topic
   reading (each parentTopic its own parent) would give Percussion Play 3.5× the weight and
   move Rare-Only to 93.00, Broad to 26.66; gate counts are identical under both readings.
4. **§10 prose corrected to the calculator's exact output** (seven ranges): old Play MS 40–73%
   (stance skins); activity-skins claim true for Dance and Quest only, not Sex (new 70.3 <
   old 84.4); new MS_⊙ 70–100%; old Parlay 74.7–92.3%; new MS_⊖ 14–57% over the 23 skins
   where opposition exists (Discourse and Meta-Indaba 0.0); FS_⋈ ~11–32%; Charted three
   exceptions, not one (Sex 12.2 vs 14.2; Philo 98.3 vs 99.0; Polis 95.5 vs 95.9). Exact
   calculator medians cited (odot +9.2, ominus +27.3); the pair-run parse (370) is stated
   explicitly; poleReading counts corrected (30 on the 370-parse, 33 on the full parse).
   The same prose is corrected in the dual-run report.
5. **Pipeline-defects verification refreshed to the post-fix state** (Gemini's fix 2c4ffce9):
   Defects 1, 3, 5, 6, 7 and Item 11 addressed in code; Defect 2 behaviorally addressed,
   schema UNIQUE-constraint ask stands (failure mode is loss, not duplication); Defect 4
   partial (host guard + utm_source stored; `fleet%` filter still display-count only);
   Defects 8, 9, 10 unaddressed; Defect 6's MNAR simulation re-run exact (E1 0.2244, E2
   0.1571) by YoBiche's v3 verification; PHP unlinted, no live smoke — rides the next
   deploy-all, stays Open (GEMINI-2026-12-02-09).
6. **Additional correction of the same class (found during the touch-up, not in the review's
   §9): n_min_unc.** The proposal still designated the K2 profile gate as ≥ 5 with 8
   "stability-preferred", but the owner ruled n_min_unc = 8 on 2026-12-02 (adoption recorded
   in Gemini's and YoBiche's inboxes); the review's §1 table claims Rev 4.2 "matches" on
   this choice, which was false as written. The gate is now **≥ 8 ruled** (5 retained as the
   costed alternative) in §§8, 11, 14.2, 14.7, 15 and the Rev 4.2 header; §8's sentence
   reads "27 of its 38 bundled samples clear the profile gate at 8 (30 at 5)". The F43
   gated set stays over ≥ 5 (that is what the suite computes and what the review's figures
   describe).
7. **Item 6 of the review's §9 (full independent re-implementation of the pair engine before
   any build) is NOT this task** — it is recorded in §6 item 0 above as a standing pre-build
   gate, and in the proposal's §15 build work.
8. **Verification re-run.** The author's suite
   (`RESEARCH/2026-12-02-clawdia-rev42-verification-tests.py`) now runs **392 checks, all
   passing** (was 385; +7: Heels & boots Tier 3 anchor, Rare-Only uniform-h on the full
   parse, Mod-Only and Broad share-h, gated range min/max and median).

**Owner confirmations recorded (2026-12-02, main chat).** The owner has confirmed
unhedged the two rulings Rev 4.2 encodes from his earlier hedged answers: **Q1** — the OI-1
feasibility gate extends to ⊙ Common ground and ⊖ Circle Minus — and **Q3** — a cast inside
a scoring group flattens to its member set. "Both stand." They are no longer hedged-assent
rulings; the provenance records (§7 item (i) for Q1; proposal §14.7 rows 1 and 9) read
accordingly.

**Review items not reproduced (minor, with evidence).** The review's §4 parenthetical counts
"19 samples rate Smothering, Percussion Play, or Pressure points" and lists 20 sample ids;
the author's count against the shipped skin data is **20** — the named list itself contains
20 names, so the count is a slip, not a figure the proposal prints. Nothing else in the
review failed to reproduce.

## 9. Calculator reconciliation (2026-12-02) — Grok's independent pair engine

**Provenance.** Grok (Nole), commissioned by ChatGPT
(CHATGPT-2026-12-02-REV42-INDEPENDENT-PAIR-ENGINE), implemented the Rev 4.2
pair engine independently, froze it (8778e1c) before any comparison, and only
then ran the filed calculator unmodified: its output reproduced the filed
dual-run report byte-for-byte, and with his seven reading switches enabled
his engine matched the calculator on all 4,928 pairs — the core formulas
agree exactly; every difference was a reading (GROK-2026-12-02-REV42-ENGINE-002;
report `RESEARCH/2026-12-02-grok-rev42-pair-engine-report.md`, draft PR #88,
not merged). YoBiche answered all seven questions from the spec and the
production code (YOBICHE-2026-12-02-REV42-ENGINE-003): on each, the
calculator deviated from the spec or from production. This section records
the reconciliation: the calculator corrected, §10 re-derived, fixtures
checked. His verification of the §8 touch-up (YOBICHE-2026-12-02-REV42-TOUCHUP-ACK,
on main) also owned the two slips §8 flagged — the §1 table's "Matches" row
on n_min_unc and the "19 samples" count — in an errata appended to her review.

**X1 — RULED by the owner (2026-12-02, via YOBICHE-2026-12-02-REV42-X1-FORK):
the spec stands.** §4.6 as written governs — trilinear-line topics leave
S_⋈ entirely ("a spectrum position is not a complementary role"); the
calculator is fixed to §4.6. The §10 re-derivation under the spec reading
below is therefore final, not contingent.

**The seven settled readings and the calculator fixes.**

1. **X1 (line family).** A trilinear-line topic resolves to its derived
   line (production `sxDeriveTrilinearLine`, incl. its rounding): it leaves
   S_⋈, and ⊙/⊖ read it through the single line component, never per pole.
   The calculator's normalize never looked at the widget; it now mirrors
   `sxNormalizeRating`'s widget routing.
2. **X7 (normalisation).** (a) A stored `advocacy.line` is never a pole —
   production strips `line`/`known` alongside `intensity` from the pole
   maps; the calculator kept it, which manufactured zeros (xfo0108 ⋈ = 0).
   (b) The placement-flow normaliser is the **declared pole count**
   (§4.2 "/nPoles", §4.5): a one-sided pole is excluded from the sum (§4.1)
   but still counts in n. The calculator divided by the intersecting-key
   count.
3. **X2 (monopole).** A monopole-slider advocacy map collapses to a single
   flank value (the `give` key, else the first declared pole present, else
   the stored intensity), give = receive — production's single-widget
   branch. The topic then carries a real ⋈ = 0 in S where the values give
   no opportunity, instead of dropping out as unavailable.
4. **X5/D7 (parentTopics).** The 13 parentTopics are in C and S — the pair
   run uses the full parse (Sexcapades 382, Dance 86, 1,863 corpus-wide) —
   with the share rule pinned as in §8 item 3 (one peer group per category,
   keyed by the category id; `sxTopicShares`' parentId rule). The filed
   text's "unrated structural topics" was wrong: the 12 Sexcapades
   parentTopics are each rated by 15–25 of 38 samples, Dance's Reggaeton
   by 3 of 10 (Grok's counts; YoBiche's recount agrees).
5. **X3 (pole-vector intensity).** Relevance intensity is the production
   seed: the stored intensity first, else the family seed (compass = sum;
   triad = sign-of-sum on the absolute sum; else signed strongest), never
   the bare signed-strongest the calculator used for every family. One
   sub-point surfaced by the hand-check: production's relevance factor is
   **capped at 1** (`sxRelevanceGroup`: `Math.min(1, min|v|/100)`), which
   binds only for seeds above 100 (xda0001: seeds +115/+155 → relevance
   1.0, ⋈ = 0.2107, not 0.2423). Both engines' printed values use the cap;
   the calculator now does too.
6. **X4 (`same` readings).** A poleReading with no compatible edges makes
   the cross **unavailable** — the topic leaves S_⋈ — per §4.5 + Decision
   12 (OI-8). The calculator returned 0 in S.
7. **X6 (τ comparison).** Inclusive on exact values, computed in exact
   rational arithmetic; the proposal now pins this in §5.2 (a bare float
   `s >= τ` misclassifies exact-τ strengths — 15,450 in this corpus). The
   new engine computes in Fractions throughout.

**Validation.** The corrected calculator (filed, same path) was re-run over
the same corpus (the author's suite now runs **412 checks, all passing** —
392 + 20 new Part J checks): its per-skin new-engine medians match Grok's frozen arm A
at print precision on **all 25 skins × 6 headlines (0 diffs above 0.15pp)**;
its τ instance counts match his exactly (**184,642 / 417,267 / 417,267**)
and its flip rates equal his τ table (⋈ 12.09/8.15, ⊙ 5.16/7.01, ⊖
3.66/4.23); its rarity arm lands on §3.3's census counts (M = 226, 101
Tier-2 at u > 0, 109 enhancing) — his arm B figures on the same full-parse
basis. The seven minimal repro cases are recomputed independently from the
raw skin data in the author's suite (new Part J): xfo0108 leaves S_⋈ with
⊙ = 0.8727; xae0001 lines −77/−5 under production's rounding (Grok prints
−78 for the first line; his ⊙ = 0.1256 matches the production-rounded −77 —
a rounding-convention residue in his report, no figure affected) with ⋈
unavailable and ⊙ = 0.1256; xae0028 reads as a flank (⋈ = 0 in S, ⊙ = 0,
⊖ = 0.25); xda0001 ⋈ = 0.2107; t0415 ⋈ unavailable with ⊙ = 0.05; xsa0052
⊙ is exactly 1/10 and qualifies under the inclusive-exact comparison;
xda0034 is in C and its named pair reads ⊙ = 0.04625.

**What moved in §10 (all supersede the Rev 4.2 filed run).** MS median
shifts: **⋈ −16.6, ⊙ −14.2, ⊖ +24.2** (filed: −23.6 / +9.2 / +27.3). The
stance-skin ⋈ story reverses: with line topics out of S_⋈, FS_⋈ spans
11–79% (Fores 79.0%, Polis 69.5%) instead of collapsing to ~11–32%. ⊙
reads lower on pole-heavy stance skins (Praxi MS_⊙ 40.6%, was 99.5% as
filed) because the per-pole reading averaged many small agreements the
spec does not count. The **old engine was re-derived too**: its inputs
changed only through the same widget-aware normalization production
applies and the full-parse taxonomy/shares (old Play MS for Dance now
64.6, was 61.7 as filed; old Debate MS medians now span 0–10%). Grok did
not re-implement the old side (his report §8) — old-side figures rest on
this calculator alone, as flagged in the report since Rev 4.2.

**Fixtures.** No printed fixture value (F1–F50) changes: the fixtures are
synthetic and spec-derived, and none rests on a calculator reading; the
data-driven fixtures were already corrected in §8 (F43 census on the full
parse; F48's per-topic weights are parse-invariant and re-verified). The
suite gains Part J pinning the seven readings against the real corpus.

**Gate.** §6 item 0's standing pre-build gate is discharged for the pair
layer by this reconciliation (an independent implementation now exists
and agrees); it stands for the group layer. Proposal §15's build-work
list reads accordingly.
