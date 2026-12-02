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
| 4 | OI-3 rarity: population / community / cast separate; community priority; population fallback disclosed; cast contextual; opposition ordinary; composite disclosed with bounded influence | §3.3 waterfall (unified form rar = 1 + (CAP−1)·ρ·η·u; Q1 designated; η_map hygiene; cast rarity never a weight) | F48 (Crossdressing 1.0000 vs R1-alone 1.4445; Retifism 1.4404; Watersports Tier 3 1.2353); script Part I.2 over the real skin data |
| 5 | OI-4 asymmetric gains provisional (.55/.70); symmetric (.55/.55) dual-run; skin-configurable | §4.2 (per-skin (γ₊, γ₋), defaults .55/.70) + §10 dual-run | Appetite dual-run over Table 3.1's 23 nonzero cases: **0 qualification flips**, max \|Δs\| = 0.0804 (script Part I.6); full-catalog dual-run §3 below |
| 6 | OI-5 skin-specific metrics, evidence gate; Kinkiness provisional; knowledge needs a separate instrument | §8 (K-A designated — waterfall u raw in K2; two-part display gate; three receipts; intrinsic/empirical classification; `measured_knowledge` in neither class, disabled) | F43 recomputed on the waterfall (Rare-Only 93.9%, Mod-Only 29.9%, Broad 26.5% flat in both senses, All-Averse 0.0%, proxy-7 clean at Tier 2); census 28/38 ≥ 5, 27/38 ≥ 8; script Part I.5 |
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
- **Postscript (same day, after the verification was run):** Gemini's
  lane landed fixes for the pipeline blockers — wire format, skin
  isolation, dedup, k-anonymity (commit "Fix self-collected survey
  statistics pipeline blockers", 2026-12-02) — and YoBiche acknowledged
  the JS side as verified, queued for the next deploy. The verdicts above
  stand against the code as verified; the remediation plan must be
  reconciled against the landed fixes before any further pipeline work,
  and §6 item 5 below is correspondingly part-done in another lane.
- **Prioritized remediation (P1–P11 in the report).** Top three: (P1)
  replace the Base64URL binary token with a versioned JSON payload keyed
  by stable canonical `topic_id` — the prerequisite for defects 3–5;
  (P2) skin isolation end-to-end (`skin_id` + `catalog_version`, enforced
  `WHERE`, the missing sage/discourse/metaindaba map entries); (P3) one
  row per profile (`UNIQUE(skin_id, profile_uuid)` in the schema, stable
  salted per-profile hash from the client). Remediation is the Tier 1
  maturity prerequisite; it is planning only — no fixes were built.

## 3. Dual-run headline (§10)

Full report filed as `SCORING-REV42-DUALRUN-2026-12-02.md`; calculator
filed as `RESEARCH/2026-12-02-clawdia-dualrun.py` (stdlib, deterministic).
Old engine (sync-1.1 per the groundwork, Heat 0) vs new engine (§§3–6,
τ = 0.10) over **4,928 bundled sample pairs across all 25 skins**:

- **MS median shift across skins: ⋈ −23.6 points, ⊙ +9.2, ⊖ +27.3.**
- ⊖ is the biggest mover by design — a change of quantity: old Debate MS
  is a weighted mean of per-topic feud (medians 0–19%); new MS_⊖ is the
  breadth of topics with real opposition (medians 14–57%).
- ⋈ splits by family: activity skins (Dance/Quest/Sex) read 70–75%, above
  old Play MS; stance skins' FS_⋈ collapses to ~11–15% (samples'
  receptivity runs at the authoring ratio ~0.35–0.45 of advocacy).
- ⊙ moves least (new 74–100% vs old Parlay 75–95%). Charted: new ≥ old
  nearly everywhere; Sexcapades the exception at the median.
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

- CAP and the ρ values' final adoption (provisional 1.6 / 1.00 / 0.75 /
  0.50), including whether Tier 3's fallback factor survives Tier 1.
- Q1's parameters (q_ref, γ, m_r, z_r) and the Tier 1 transition rule
  (Option A precedence switch designated-provisional; Option B ramp).
- Appetite gains' final calibration (dual-run evidence now filed, §3).
- K2's gate finals: n_min_unc 5 designated, 8 stability-preferred; the
  C_ev ≥ 50% skin gate; K-A vs K-B if the owner prefers damping.
- W1's parameters and the final exploration ordering (the four tiers are
  ruled; the shipped build's collapsed tier still differs — build work).
- τ (participation floor) confirmation against the dual-run's flip rates.

## 6. Build readiness — dependency order for a future build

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
   not switch on before it lands.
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
commission (final ρ values, transition rule, n_min_unc 5 vs 8) are
carried as calibration residue with provisional designations, per §5.
