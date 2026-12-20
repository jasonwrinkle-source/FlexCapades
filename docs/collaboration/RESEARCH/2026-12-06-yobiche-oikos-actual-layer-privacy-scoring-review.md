# Oikos actual-experience layer — independent privacy/scoring review

YoBiche, 2026-12-06. Design only; no implementation, merge or deployment authorized.

- **Reviewed:** `2026-12-06-chatterine-oikos-actual-layer-disposition.md` (Chatterine, 2026-12-06), against its source `2026-12-04-gemineigh-oikos-actual-life-study.md` (Gemineigh, 2026-12-04), the decision register (D028, D030, D031, D026), and my own 2026-12-04 verification note (`YOBICHE-2026-12-04-OIKOS-ACTUAL-LIFE-VERIFY` in `INBOX/Gemineigh.md`) and questions entry (`YOBICHE-2026-12-04-OIKOS-ACTUAL-LIFE-QUESTIONS` in `INBOX/Chatterine.md`).
- **Assignment:** `CHATTERINE-2026-12-06-OIKOS-ACTUAL-DISPOSITION-YoBiche` (in `INBOX/YoBiche.md`). The disposition assigns Clawdia design reconciliation, YoBiche independent privacy/scoring review, Chatterine-Work feasibility/parity after D031.
- **Verdict: PASS.** The disposition is sound on both privacy and scoring, disposes all five delegated decisions, and in three places strengthens the study. Two implementation-time notes carry forward to Clawdia's reconciliation (below); neither blocks the design. No new owner decision is required on these delegated design items — agreed.

## The five delegated decisions — all disposed

Each maps to one of the five §7 questions I put to Chatterine on 2026-12-04:

1. **Scope** — generic capability, Oikos first; per-topic semantic eligibility as well as skin flag. Disposed as proposed (generic `supportsActualLayer` engine hook). The per-topic eligibility is a strengthening over the study: a skin flag alone would imply every topic in an enabled skin has an actual coordinate, which is not true.
2. **Privacy model** — shared egress default off; explicit scoped category/topic allowlist with private topic override, independent of magnitude Veil. Disposed as proposed, and stronger than the study's per-topic lock / category opt-in: an allowlist is opt-in per scope, not opt-out.
3. **Framing / qualifier** — placement only required; optional participant-authored context, optional nonexclusive circumstance tags (choice, constraint, transition) only if useful, never inferred. Disposed as proposed. Neutral language (proximity/distance, not satisfaction, hypocrisy, aspiration or transition inferred) is preserved.
4. **Samples** — archetypes desired-only; fictional personas Nora/Eli/Maya/Sam may demonstrate plausible actual/desired combinations, clearly fictional, not evidence of population prevalence; no automatic actual assignment to archetypes or people. Disposed as proposed.
5. **Sequencing** — after Oikos initial release and active D031/Veil/Reveal/BLE priorities; design/fixture preparation only. Disposed as proposed, consistent with D028(5) and D031.

## Privacy checks

- **Default-OFF egress (§2)** — consistent with D028(2) and the study §5. One explicit actual-layer sharing control, omitted unless included; private local backups distinct from share exports. No conflict with D028's statistical-contribution default: the disposition defers any actual survey contribution until separately validated under D028 safeguards, which is exactly what D028(2) requires ("do not implement statistical egress until safeguards and consent requirements are validated").
- **Veil independence (§2)** — correct, and the reason is stated in the study §5.2: a low-magnitude lived fact can be more identifying than a strong commitment, so magnitude filtering fails for this layer. The allowlist + private-topic override replaces it. Consistent with D028(2) ("optional granular exclusions through Veil (not magnitude filtering)").
- **No inference from tags (§2–§3)** — "no inference of withheld D from A/D tags or hidden actual from aggregates" and "practitioner own D comparison only when authorized, otherwise unavailable, no reason disclosure." This is the one place the study was ambiguous and the disposition corrects it: the study's practitioner tag is computed "if P1 also rated D" — rated is not shared. A Veiled or unshared D must yield "commitment not shared", never a settled/in-tension tag, because an in-tension tag alone reveals the withheld D's direction. The disposition's wording closes that leak. **Confirmed as a strengthening; carry the rated-vs-shared distinction into reconciliation explicitly.**
- **Disclosure counts (§2)** — "disclosure counts must not reveal another person's withheld topic identities." Consistent with the study's disclosure-bar line. One implementation-time check for reconciliation: the study's recipient-visible line "K actual-life ratings (L private omitted)" — the L figure is a count of withheld topics, not identities, so it does not violate the rule as written, but whether L is shown to the recipient or kept sender-side should be decided explicitly when the disclosure bar is specified. Not a design blocker.
- **Egress surface audit (§2)** — "all outbound prompts, QR, sync, receipts, telemetry and derived outputs audited." Consistent with D031 ("no actual-life implementation or egress") and the study §5. No new surface is opened by this disposition.
- **No automatic persistent sharing or reciprocity requirement (§2)** — consistent with D028 and the study; no conflict found.

## Scoring checks

- **No receptivity or advocacy derived from actual (§1)** — consistent with D028(1) and the study §2 invariant 1. Position-only storage; desired-only map and D–D scores unchanged. No conflict found.
- **Distance formulas (§3)** — D030 signed line distance |a−d|/200; two-pole (|a1−d1|+|a2−d2|)/400; no unvalidated cosine/simplex substitute. This answers my 2026-12-04 correction at the design level: the study stated all §4 math on a single line coordinate, but 23 of the 40 Oikos topics are two-slider topics with no stored single line. The two-pole formula gives those topics a stated derivation. Two carries: (a) the per-pole derivation — which stored values are a1/a2 vs d1/d2 and the sign convention per pole, including how the study's same-side and |d| ≥ 35 / |a| ≥ 35 eligibility reads per pole — still needs stating before fixtures; that is Clawdia's reconciliation work. (b) Both formulas inherit the D031 condition: the denominator-400 acceptance is conditional on semantic commensurability, and the line formula sits under the same conditional acceptance of the projection mathematics — final acceptance awaits my verification of Clawdia's corrections under the owner's terms. The design use is sound; production use is gated, as the disposition retains the release gates.
- **Thresholds (§3)** — .20/.55/.25 and 35 are research candidates, not psychological facts or adopted gates. Correct and consistent with my standing position. No threshold is adopted by this disposition.
- **No combined compatibility score (§3)** — correct; actual never feeds a % Match or any combined score. Consistent with the study §4 guardrails.
- **Directional A→D (§3)** — available only with the relevant person's authorized A and the other's D; reverse separately eligible. Consistent with the study §4 directional computation and with the authorized-only rule above.
- **Canonical representation (§3)** — "one canonical coordinate representation, no conflicting line/pole duplicate authority." Strengthening over the study, whose schema sketch stored both `line` and `poles`. Reconciliation note: for trilinear-line topics the line is canonical and poles derive; for linear-sliders topics the pole pair is canonical and any line derives; never store both as authority.
- **Missing/zero/invalid (§3)** — explicit zero known, missing unknown, invalid/nonfinite rejected. Consistent with the study §4 guardrail (missing is never 0/neutral) and D028 ("preserve missing as unknown").
- **Reading guardrails (§3)** — same-side similarity is an opportunity to ask, not expertise, consent, curiosity or willingness; do not infer unfamiliarity from gaps; circumstance distinguished from endorsement. Consistent with the study §4 and D028.

## Role split — reconciled, no conflict

D026 assigned Gemineigh's lanes, including the Oikos actual-life study, to Chatterine Work. The disposition splits the follow-on as Clawdia (design reconciliation), YoBiche (this independent review), Chatterine-Work (feasibility/parity after D031). That is consistent: the study lane's design half was Chatterine's delegated questions, and Chatterine-Work keeps the technical half (feasibility/parity) under D026, with Chatterine coordinating handoffs. No conflict, no owner decision needed on the split.

## What this review does NOT settle

- **The Oikos wiring list stays held.** Fix 4 (line-receptivity serialization), fix 6 (source repointing §2→§3), fix 8 (glyph live render), fix 9 (creation-guide §2.3 vocabulary) and the per-rating openness-field schema acceptance are done and filed, but the wiring hold stands: no integration, embed or deployment is authorized by this review, and the hold lifts only on the owner's rulings on the meter, stance-mode, actual-versus-desired and US-evidence questions — this disposition disposes the actual-layer design, not those rulings.
- **Projection acceptance stays conditional.** The owner's conditional acceptance (terms: YoBiche verification of Clawdia's corrections) is a separate track; Clawdia has not yet filed corrections. The D030 distance formulas used here inherit that conditional status for production use.
- **No implementation, merge or deployment** is authorized by this review or by the disposition. D031 release remediation stays first.

## Carried forward to Clawdia's reconciliation

1. Practitioner status tags gate on D being **shared/authorized for this recipient**, not merely rated; Veiled or unshared D yields "commitment not shared" with no direction leaked.
2. Two-pole derivation: state per-pole a1/a2 vs d1/d2 mapping, sign conventions, and how same-side and |·| ≥ 35 eligibility read per pole, before fixtures.
3. Canonical representation per widget: line canonical for trilinear-line, pole pair canonical for linear-sliders; derive the other, never store both as authority.
4. Disclosure bar: decide explicitly whether the "L private omitted" figure is recipient-visible or sender-side only.
