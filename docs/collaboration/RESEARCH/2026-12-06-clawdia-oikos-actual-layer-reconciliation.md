# Oikos actual-layer design reconciliation

> **Superseded in part 2026-12-06** by the owner ratification: sharing defaults ON with one layer-exclusion toggle (not default-off/granular, §2.4), no circumstance qualifiers (§2.3), biography-grounded fictional actuals including Ensemble characters, no BLE dependency (§2.5/§4). See [ratification reconciliation](2026-12-06-clawdia-oikos-ratification-reconciliation.md). Mathematical/semantic guardrails and the §3 held-conflict flag (meter/stance/US-evidence) stand.

- **Author:** Clawdia, 2026-12-06
- **Commission:** `CHATTERINE-2026-12-06-OIKOS-ACTUAL-DISPOSITION-Clawdia` (owner gave the word 2026-12-06)
- **Sources reconciled:** Chatterine's delegated design disposition (2026-12-06); D028 (actual-life layer ruling); D031 (release corrective work; denominator acceptance); the D030-labelled research reconciliation of actual/desired distance formulas (2026-12-05 — note DECISIONS.md D030 itself is the projection-integration ruling; the formula work rode under that label and its /400 denominator was accepted in D031); Gemineigh's architecture study (2026-12-04); Clawdia's Oikos academic review and fixes-only re-review (capades-skins, verdict PASS); YoBiche's independent privacy/scoring review of the disposition (2026-12-06, verdict PASS) and her four reconciliation notes (`YOBICHE-2026-12-06-OIKOS-ACTUAL-REVIEW-NOTES`), folded in below.
- **Scope:** design reconciliation only. No implementation, wiring, merge of code, deployment, or egress is authorized or performed. D031 release corrective work remains first.

## 1. What is settled, and by what

D028 is the ruling; everything else is proposal or disposition under it. The settled core:

1. Generic optional capability, Oikos first; other skins selectively opt in.
2. Actual placements are independent of commitments and receptivity; the desired-only map and existing scores are unchanged.
3. Collection, sharing, and publication are distinct: frictionless collection; one explicit actual-layer sharing control, omitted unless included; optional granular exclusions through Veil (not magnitude filtering); private local backups preserved.
4. Statistical contribution defaults to participation with clear disclosure and persistent opt-out, subject to re-identification safeguards and consent requirements; separate authorization for public individual disclosure; **no statistical egress until safeguards and consent are validated**.
5. Optional by-choice / by-circumstance / in-transition annotations; no required extra rating step; annotations are not scoring inputs.
6. Eight archetypes desired-only; personas Nora, Eli, Maya, Sam may later illustrate actual/desired gaps.
7. Implementation follows Oikos initial release, release-priority work, and mathematical validation (including the 23 two-slider topics); BLE is not a prerequisite; missing is unknown; circumstance is not endorsement.

Chatterine's disposition, made under the owner's delegation of open questions, fills design detail inside that frame. This reconciliation adopts it where it refines D028, and flags the few places where the earlier study and the disposition disagree, with the disposition (later, delegated) prevailing.

## 2. Reconciled design

### 2.1 Representation

- Separate optional `actualRatings` map, absent by default; position only. No receptivity field, no derived advocacy or receptivity, ever. (Study Option B; disposition §1. The academic review's earlier recommendation — narrative context only, no second axis — is superseded by D028's ruling for an optional layer; narrative context survives as the optional participant-authored note, §2.3.)
- **One canonical coordinate representation per topic, fixed by widget:** signed line canonical for trilinear-line topics, signed pole pair canonical for linear-sliders topics; the other form may be derived for display, never stored as a second authority. The study's example stored both `line` and `poles` for the same topic; that dual authority is rejected (disposition §3). A line topic stores the signed line; a two-pole topic stores its two signed pole values. Nothing reconstructs per-pole claims from a collapsed line — the same guard the Oikos re-review carried into the shipped research ("a centered intense position is not indifference").
- Explicit zero is a known placement; missing is unknown; invalid or nonfinite values are rejected, never coerced to zero.
- Per-topic semantic eligibility in addition to a skin-level flag: a skin opting in does not make every topic actual-eligible. Other skins require construct validation before opt-in; do not assume every topic has an actual coordinate. Existing Tried/Fantasy flags are not substitutes for actual experience.
- An actual-only topic does not count toward desired completion; old profiles and standard desired–desired scores are byte-for-byte behaviourally unchanged.

### 2.2 Comparisons and mathematics

Four comparisons, three new: self actual↔desired, actual↔actual, desired↔desired (unchanged), and directional cross-person actual→desired. No combined compatibility score is formed from them.

- Signed line distance: `|a − d| / 200`. Two-pole distance: `(|a₁ − d₁| + |a₂ − d₂|) / 400`. These are the verified formulas from the 2026-12-05 research reconciliation (stored pole values are signed [−100, 100]; the /200 two-pole form rested on a false nonnegative premise — worked example (30, 90) vs (80, 60) is 0.20, not 0.40). D031 accepts the /400 denominator **conditional on semantic commensurability** — that condition is a validation gate (§4), not a formality: the arithmetic is settled, whether an actual placement and a desired placement on the same topic measure commensurable quantities topic-by-topic is the construct question.
- Directional gaps are recorded **desired minus actual (d − a)**, per pole where the form carries poles, on the line otherwise. Per-pole mapping, stated before any fixture work: for a two-pole topic, a₁/a₂ are the actual layer's stored signed values for the topic's first- and second-declared poles respectively, d₁/d₂ the desired layer's stored signed values for those same poles in the same declared order; gaps are (d₁−a₁, d₂−a₂), each in [−200, 200]. Same-side eligibility, if the candidate |·| ≥ 35 cut is ever validated, reads per pole: a pole contributes same-side evidence only where sign(aᵢ) = sign(dᵢ) and both |aᵢ|, |dᵢ| meet the cut; a topic-level same-side claim requires it on the pole being claimed, never inferred from the other pole or from a derived line.
- A distance exists only where both layers carry a placement; missing on either side makes it unknown, never zero.
- The study's thresholds (.20 / .55 / .25) and its |placement| ≥ 35 activity cut are **research candidates, not psychological facts and not adopted gates** (disposition §3). Labels are neutral proximity/distance language. The study's "settled fit / living in tension / aspiration gap" vocabulary is not adopted as system language: it infers satisfaction, aspiration, or transition from geometry alone. A participant may say those things about themselves in their own note; the system may not.
- Cross-person actual→desired is directional and independently eligible per direction: it needs only the relevant person's authorized actual and the other's desired. No reciprocity requirement, no automatic persistent sharing. The practitioner's own desired comparison is shown only when that desired placement is itself authorized for this audience; otherwise it is unavailable, with no reason disclosed — rated is not shared: a Veiled or unshared desired placement yields at most "commitment not shared," with no direction leaked, and no settled/in-tension-style tag is ever computed over a withheld desired placement. (This narrows the study, which required the practitioner tag always: an always-on tag would leak a withheld desired placement through the actual layer. Where authorized, the tag distinguishes circumstance from endorsement; where not, silence, not inference.)
- Same-side similarity is an opportunity to ask, not evidence of expertise, consent, curiosity, or willingness. Unfamiliarity is never inferred from gaps; endorsement is never inferred from circumstance.

### 2.3 Context annotations

Placement only is required. Optional participant-authored context reuses personal notes. The D028 annotations (by choice / by circumstance / in transition) are optional, nonexclusive circumstance tags, present only if useful, never inferred, never scoring inputs. The study's single `fit: "constrained"` field is superseded by this nonexclusive form.

### 2.4 Sharing, egress, and privacy

- Shared egress default off. Inclusion is by explicit scoped category/topic allowlist with private topic override, independent of the magnitude Veil (a low-magnitude lived fact can be more identifying than a strong commitment — the study's core privacy observation, adopted).
- Private local backups are distinct from share exports: backups preserve the layer; share exports omit it unless the explicit control includes it.
- Every outbound surface is in scope for audit before any shared actual data exists: prompts (Setter/Scribe/Steward), QR, sync, receipts, telemetry, and derived outputs. Withheld desired must not be inferable from actual/desired tags, and hidden actual must not be inferable from aggregates. Disclosure counts must not reveal another person's withheld topic identities.
- Survey/statistical contribution: D028's default-participation-with-opt-out is the eventual ruled posture, but both D028 and the disposition gate it — no actual survey contribution until separately validated under D028 safeguards (re-identification, consent, minimum cells, differencing). Until that validation exists, the operative rule is the study's: excluded.
- Portable numerical actual receipts remain excluded until implementation and privacy validation; qualitative optional revisit proposals only.
- Archetypes stay desired-only. Fictional personas may demonstrate plausible actual/desired combinations, clearly fictional, never evidence of population prevalence. No automatic actual assignment to archetypes or people.

### 2.5 Sequencing

After Oikos initial release and active D031 / Veil / Reveal / BLE priorities, respecting the BLE deferral; design and fixture preparation only until then. YoBiche's independent privacy/scoring review of the disposition is filed, verdict PASS, its four notes folded into §2 above; Chatterine-Work holds later feasibility/parity after D031. Gemineigh unavailable, Nole inactive — neither absence blocks design, both block nothing being silently reassigned beyond this reconciliation.

## 3. Held items — preserved, not decided here

The wiring list and its owner rulings are **held**, and this reconciliation does not unhold them:

- YoBiche's wiring list (line-receptivity serialization, topic `source` repointing §2→§3, glyph live render, creation-guide §2.3 vocabulary, per-rating openness-field schema acceptance) stays held as-is. Nothing in the re-review PASS or in this document authorizes integration, embed, or deployment.
- The record is internally inconsistent about the meter / stance-mode / actual-versus-desired / US-evidence rulings, and the inconsistency is flagged rather than resolved by assertion: the 2026-12-04 repair-verify entry records them as owner-ruled (meter `commitment` approved; stance mode approved for initial release, ratings desired-life advocacy; actual-life approved as an option subject to architecture investigation; targeted international enrichment with geographic limitations), while YoBiche's 2026-12-05 re-review acknowledgement states those same rulings "were held until after your verdict, so they are now unblocked and sit with him." D028 subsequently ruled the actual-layer question directly, so that item is settled by D028 regardless. Meter, stance-mode, and US-evidence scope for wiring/release remain the owner's to confirm; this design assumes desired-stance semantics because D028 does, and authorizes no wiring on that assumption.
- US-evidence scope in the shipped research stands as re-reviewed: geographic scope stated per pole line, targeted international additions sourced and caveated, absence of a comparable non-US estimate meaning "not established in this pass," not proof none exists. Whether that scope suffices for release is part of the held owner confirmation above, not re-decided here.

## 4. Gates before any implementation

In order; none is waived by this document:

1. **D031 first** — release corrective work corrected and independently verified; affected release hold respected.
2. **Oikos initial release** exists (the actual layer has zero dependency role in it).
3. **Owner confirmation** of the held meter / stance-mode / US-evidence items (§3), and a separate implementation commission — D028 authorizes preparatory research, not a build.
4. **Mathematical/construct validation**, including the 23 two-slider topics and D031's semantic-commensurability condition on the /400 denominator; per-topic actual-eligibility determination for Oikos.
5. **Privacy/egress verification**: canary tests on every outbound surface in §2.4 before any shared actual data.
6. **Statistical-egress validation** under D028 safeguards before any survey contribution; separate public-disclosure authorization path.
7. **Feasibility/parity** (Chatterine-Work, after D031), including old-reader roundtrip behaviour with loss warning.

## 5. Acceptance fixtures (design-level, for the future build)

From the disposition, restated as checkable cases:

- Old profile, no actual layer: desired–desired scores identical to today.
- Actual-only topic: not desired completion; no distance computed.
- Missing vs explicit zero vs invalid/nonfinite: unknown / known-zero / rejected.
- Signed extremes both geometries: line a=100, d=−100 → 1.00; two-pole (100,100) vs (−100,−100) → 1.00; (30,90) vs (80,60) → 0.20; line a=30, d=−50 → 0.40, gap −80.
- Asymmetric authorization: A→D available one direction, reverse unavailable, no reason disclosed; withheld desired not inferable from tags; withheld actual not inferable from aggregates or counts.
- Canaries: notes, actual placements, and annotations absent from prompts/QR/sync/receipts/telemetry/survey unless explicitly included; local backup preserves, share export omits.
- Old-reader roundtrip: actual layer ignored safely, loss warned on re-save.
- AI framing distinguishes circumstance from endorsement; no automatic update of either layer from inference.

## 6. Blocking decisions

**No new owner decision is required for this design reconciliation** — the disposition's delegated items are reconciled above. Blocking for anything beyond design, returned to the owner: (a) confirmation of the held meter / stance-mode / US-evidence rulings (§3); (b) a separate implementation commission after the §4 gates. Everything else is gated work, not open questions.
