# Statistical research — reconciliation of the five owner rulings against D028 / PR #205, 2026-12-06

Reviewer: YoBiche. Sources: the rulings (`RESEARCH/2026-12-06-chatterine-statistical-research-owner-rulings.md`); D028 (`DECISIONS.md`); draft PR #205 as amended (cross-epoch unlinkability, aggregation-server trust, published-aggregate withdrawal wording — verified at `a21c8352` in my D031-rebuilt verdict); the bounded-study design (`RESEARCH/2026-12-06-chatterine-work-statistical-survey-privacy-design.md`); my independent review of that design (`RESEARCH/2026-12-06-yobiche-statistical-survey-privacy-review.md`, PASS as a research design, six findings).

Research/design only. No implementation, collection, budget, release or egress authorized by this reconciliation. No new owner decision required — the five objectives are already owner-approved; this maps them onto the existing design and names what still needs closing.

## Verdict: reconciled

All five objectives are consistent with the D028 / PR #205 design as reviewed. None of them supersedes a safeguard, and none of them authorizes anything the design does not already gate. Three closing items carry forward from my survey review (below); they are the conditions on which objectives 2 and 5 are satisfiable, not new disagreements.

## Objective 1 — Preserve marginal, within-topic and cross-topic relationships; validate aggregate methods, not linked profiles

Holds. The design's construction is exactly this: one topic per contributor, marginals and pair statistics derived from the same noisy joint table (no composition paid twice), fixed nonoverlapping batches, no raw linkage anywhere. My review confirmed the synthetic utility figures are internally consistent and the joint-table construction is the right one (Finding 6). One feasibility note carried forward: cross-topic joint cells are thinner than marginals at pilot N — predeclare expected publishable cells per manifest (my Findings 3 and 6), so a thin table is a planned outcome, not a quiet re-run.

## Objective 2 — Continuous frictionless contribution; revisions replace, no mandatory questionnaire; disclosed persistent opt-out where lawful; applicable consent; Veiled excluded; validate dedup and update semantics without identifiable histories

Holds in direction; two specified gaps to close before the collection gate.

- Continuous/frictionless: the design adds no questions and no per-topic clicks; contribution rides ordinary rating. The legacy collector already replaces on save (profile-UUID upsert), but the new bounded study has no linked identity to replace against — so "revisions replace rather than duplicate" needs a stated mechanism in the design: either credential re-presentation replaces the prior cell, or contributions are immutable per batch and a revision is a new bounded contribution under the same credential. Either is workable; neither is specified yet. This is the one genuine specification gap this reconciliation surfaces.
- Dedup without identifiable histories: not yet validated — the design conditions the person-level bound on an enrollment that does not exist yet (my Finding 1: no accounts; Patreon OAuth proves membership, not one-person-one-enrollment). Until an enrollment path is reviewed, the pilot stays synthetic and any live pilot labels its privacy unit "installation", not "person". The objective frames this as validation work, which is exactly where it sits.
- Consent: the design's "one existing survey preference" needs my Finding 2 correction — a separate study preference unless the legacy flow is sunset first; disclosure must name the privacy unit and ε at the point of consent; where explicit consent is required (Art. 9 for EU contributors on actual-life data) opt-out cannot substitute. The objective's "where legally permitted" and "applicable consent requirements" already say this; the design must be pinned to it before any UI is built.
- Veiled excluded: holds — the Veil egress strip is live (build 2100, verified from served bytes) and the design honors layer exclusion + Veil, fail-closed.

## Objective 3 — Distinguish participant statistics, external population research, theoretical archetypes; sample limitations explicit; no mandatory demographics; associations may inform future archetype research

Holds. The design collects participant statistics only and no demographics at all; it states "no population prevalence claim" and preserves the ability to distinguish self-selected contributors from the population. One presentation addition: published tables should carry the "self-selected contributor sample" label on the table itself, not only in the design doc. "May inform future archetype research" is consistent with the standing rule that ratings are never extended by inference — associations inform research; they are not written back as archetype ratings.

## Objective 4 — Validated aggregate findings freely accessible; optional exploration through existing rarity/topic surfaces where practical; prevalence, intensity, receptivity, actual-desired discrepancy, association; insufficient evidence explicit; rarity is not desirability or correctness

Holds as an objective; two feasibility notes.

- The five quantities span both collectors: prevalence / intensity / receptivity aggregates on the desired side already exist (histogram + completion endpoints, k-anonymity 20, verified live 2026-12-05); the new study covers the actual side, including A/D discrepancy via the joint 3×3 construction (my Finding 6 agrees; cells thinner — predeclare). A/D discrepancy is an objective, not a current capability: no actual-layer egress until validated, per the rulings doc itself and D031's conditional /400 acceptance (semantic commensurability already validated in my D030 reconcile: two-pole signed [−100,100], /400, example 0.20).
- Existing surfaces: routing validated findings through the rarity/topic-info surfaces is feasible where practical — the minimum-respondent mechanism already exists — but the surface must label the source (participant statistics vs external research), show insufficient-evidence states, and carry "rarity is not desirability or correctness" as framing. That labelling is new specification, not new policy.

## Objective 5 — Cross-skin and longitudinal aggregate research as long-term objectives, not initial requirements; no permanent linked profiles or identifiable histories; new methods require validation

Holds. The design is single-skin, single-epoch bounded studies; cross-skin and longitudinal work is explicitly not an initial requirement, and the design does not authorize it. The guards travel with the objective: longitudinal work must not silently override unlinkability (my Finding 1 — no enrollment, no identifiable histories to link); within-person change needs separate validated methods before it is studied at all; cross-topic/cross-skin associations must not expose rare combinations (the release ledger + lifetime budget + fixed nonoverlapping batches from my Finding 4 are the enforcement — the ledger does not exist yet and must be built before any second study publishes).

## Retained safeguards — checked, none superseded

- Cross-epoch unlinkability: in PR #205 as amended (verified `a21c8352`).
- Explicit aggregation-server trust assumptions: in PR #205 as amended.
- Bounded contributions: design mechanism (one topic, one coarse cell per contributor per study).
- Minimum cells: noisy-cell ≥20 display threshold (candidate, not guaranteed real count — my Finding 3).
- Repeated-release differencing protection: fixed nonoverlapping batches + release ledger (ledger still to be built — my Finding 4).
- Consent/retention/withdrawal validation: consent model per my Finding 2; withdrawal pre-publication path to be designed before collection (my review's gate 6).

## Closing items (carried, not new)

1. Revision/replacement semantics for the unlinkable credential — specify before the collection gate (Objective 2's one genuine specification gap).
2. Consent model — separate study preference unless the legacy flow is sunset; Art. 9 explicit-consent basis for EU contributors (my Finding 2).
3. Release ledger + lifetime budget with hard-stop enforcement + predeclared publishable cells per manifest (my Findings 3–4).

Next step, if the owner wants it: Chatterine/Clawdia fold this reconciliation and the six findings into the architecture document. Ordinary profile sharing stays governed by the separately ratified Oikos decisions, not by survey rules — the rulings doc states this and nothing here touches it.
