# Oikos paired-anchor design — Tier A line fixture

- **Author:** Clawdia, 2026-12-06
- **Commission:** `CHATTERINE-WORK-2026-12-06-OIKOS-ANCHOR-FIXTURE-FEASIBILITY` (Jason gave the word 2026-12-06), following Chatterine-Work's anchor-fixture feasibility report and the Oikos semantic specification reconciliation.
- **Companion fixture:** `2026-12-06-clawdia-oikos-anchor-fixtures.json` — candidate anchor sets and fictional acceptance cases in machine-readable form.
- **Scope:** anchor design and research fixtures only. No catalog change, UI input, implementation, wiring, collection, survey egress, merge of code, or deployment is authorized or performed. No topic is promoted to numeric eligibility. YoBiche's independent semantic/egress review is the next gate on this design; empirical cognitive validation remains a separate, separately authorized study.

## 1. What this design is, and the bridge it must not assume

All eight Tier A direct arrangement candidates are `trilinear-line` topics, so the first fixture is line-only. That is a tractability choice, not a finding: it avoids solving the signed two-slider construct at the same time, and it promotes nothing.

The central hazard is unchanged from the semantic specification. The stored desired placement records **desired-life advocacy** — signed endorsement strength on the commitment meter. An actual placement records **lived arrangement**. The paired anchors below therefore name an arrangement quantity on both sides:

- **Actual (research wording):** "In your current ordinary arrangement, where does [topic arrangement] sit on this continuum?"
- **Preferred arrangement (research wording):** "In the arrangement you would prefer, where would [topic arrangement] sit on that same continuum?"

These are research stimuli for testing whether readers take both placements to name the same quantity. They are **not** a rewrite of the released desired question, not a new UI input, and not evidence that a stored desired coordinate already means preferred-arrangement location. Comparing an actual placement to a stored desired coordinate numerically is permitted only if empirical comprehension work establishes that bridge for that topic. If the stored coordinate expresses endorsement strength, indifference, opposition, or salience rather than arrangement location, the honest output remains qualitative juxtaposition, desired–desired scoring is untouched, and any separate desired-arrangement input would need its own owner authorization — none is proposed here.

## 2. Anchor rules applying to every Tier A topic

1. **Same quantity, same poles, same period.** Both wordings name the same arrangement, keep declared pole order (−100 first pole, +100 second), and state the identical reference period. Status topics use the current ordinary arrangement; practice topics use a typical recent period stated in the wording (§3). A period the participant cannot see is not part of the anchor.
2. **Zero is an arrangement, or it is nothing.** 0 means a genuine middle or mixed arrangement where the topic admits one. It never means unknown, indifference, refusal, no opportunity, or "does not apply." Where a single ordinary arrangement is discrete (building form, animals, generations, and sharing for many households), a midpoint exists only as a genuine split arrangement; if validation finds no defensible middle, the topic keeps qualitative juxtaposition and a desired 0 of indifference licenses no numeric distance.
3. **Unknown is first-class and distinct.** No applicable household context, no relevant episode, or no information means unknown/not-applicable — never neutral, never negative, never coerced. Explicit zero is known only under rule 2. Invalid, nonfinite, boolean, string, or out-of-range values are rejected, not normalized into validity.
4. **No inference across constructs.** Circumstance is not endorsement; endorsement is not circumstance. No inference of desire, satisfaction, values, wealth, expertise, intent, or preparedness from an actual placement, and none of arrangement from a desired placement.
5. **No added questions, controls, or qualifiers.** No circumstance qualifiers, per-topic privacy settings, required notes, or extra confirmations. Existing notes remain the only context channel. Ordinary sharing stays default-ON with the single layer-exclusion toggle, disclosure naming inclusion plainly at the share point.
6. **Geography is semantic.** Anchors must be checked in the locales they will be read in, per the confirmed targeted international enrichment with geographic limits. No anchor may silently assume one country's housing forms, household composition, transport systems, or food norms. Enrichment widens evidence; it validates nothing.
7. **Canonical metadata only.** Topic identity, labels, ancestry, and eligibility come from canonical taxonomy and the evaluated profile's own authorized material. Another profile's imported same-ID label or registry repaint must not change anchor meaning, eligibility, or result — the shared scoped-resolver gate is inherited, not re-decided.
8. **Fictional fixtures stay fictional.** Every numeric case in the companion fixture is authored test material with fictional provenance. Archetypes remain desired-only; persona/Ensemble actuals require biography grounding and a fictional label, with unsupported magnitudes left missing.

## 3. Candidate anchor sets — Tier A

Wording below is candidate research stimulus text. "Current" and "preferred" share each row's continuum and reference period; only the framing sentence in §1 differs.

### xoi0002 Building form — detached / attached

- **Reference period:** current ordinary home (the home usually lived in now).
- **−100:** the home is a detached residential building, sharing no walls with another home.
- **0 (conditional):** ordinary living is genuinely split between detached and attached homes. A single home has no midpoint on this topic.
- **+100:** the home shares residential walls with other homes.
- **Unknown:** no current ordinary home to describe.
- **Controls:** an apartment dweller who advocates detached living is actual-positive, desired-negative — the endorsement-conflict case. A shared workspace is not a home. Semi-detached forms must be tested explicitly in cognitive work rather than assigned by rule here; if readers place them inconsistently, the topic stays qualitative.

### xoi0004 Home size — small / large

- **Reference period:** current ordinary home, judged against the same household's needs on both sides.
- **−100:** very limited floor area for this household's ordinary needs.
- **0:** floor area in the middle for this household's ordinary needs — neither cramped nor ample.
- **+100:** ample floor area for this household's ordinary needs.
- **Unknown:** no current ordinary home, or no stable household reference.
- **Controls:** the same floor area under different household needs is a different placement; this is not an income or wealth proxy, and no absolute area threshold is imposed across locales or household forms.

### xoi0006 Household sharing — private / shared

- **Reference period:** current ordinary domestic arrangement.
- **−100:** a separate household; no co-residence with others outside the household.
- **0 (conditional):** ordinary living is genuinely split between separate and co-resident arrangements, or domestic life is partly shared in a way readers consistently place mid-continuum. Cognitive validation must distinguish split residence from shared facilities; if readers conflate them, no midpoint is claimed.
- **+100:** a co-resident household sharing domestic arrangements.
- **Unknown:** no current ordinary domestic arrangement to describe.
- **Controls:** a private bedroom inside shared domestic arrangements is not a separate household. Perceived autonomy is not the quantity; co-residence is.

### xoi0007 Generations — separate / together

- **Reference period:** current ordinary living arrangement.
- **−100:** the relevant adult generations live in separate homes.
- **0 (conditional):** ordinary living is genuinely split between separate and shared homes across the relevant generations.
- **+100:** the relevant adult generations share a home.
- **Unknown:** no applicable second adult generation — this is unknown/not-applicable, never neutral and never separate-by-default.
- **Controls:** living nearby is proximity, not co-residence, and is not a midpoint. Desired closeness does not establish current co-residence.

### xoi0010 Household animals — animals / animal-free

- **Reference period:** current ordinary household.
- **−100:** companion animals live in the household as part of ordinary life.
- **0 (conditional):** ordinary living is genuinely split between households with and without companion animals. A single household has no midpoint on this topic.
- **+100:** no companion animals live in the household.
- **Unknown:** no current ordinary household to describe.
- **Controls:** an animal-free household may endorse pet companionship — actual-positive, desired-negative. A visiting animal is not thereby a household companion animal. Absence of animals encodes arrangement only, never opposition to animals.

### xoi0011 Daily transport — car / car-light

- **Reference period:** typical recent ordinary trips — candidate wording: "your ordinary trips over the last four weeks." The period is a research candidate to be tested for recall and stability, not an adopted parameter.
- **−100:** ordinary trips are predominantly dependent on a private car.
- **0:** practical reliance is split about evenly between private car and shared or active travel.
- **+100:** ordinary trips are predominantly by shared or active travel.
- **Unknown:** no ordinary trips in the reference period.
- **Controls:** owning a car is not evidence of using it; not owning one is not evidence of car-light practice. Environmental values are not the quantity; trip reliance is. Locale checks must cover places where shared/active options barely exist — constrained practice is still the arrangement, and must not be read as endorsement.

### xoi0021 Possessions — few / many

- **Reference period:** current household inventory, judged against the same household/use reference on both sides.
- **−100:** a minimal inventory for this household's ordinary life.
- **0:** a middle inventory for this household's ordinary life.
- **+100:** an extensive inventory for this household's ordinary life.
- **Unknown:** no current household inventory to describe, or no stable reference.
- **Controls:** inherited or forced inventory is arrangement, not endorsement of abundance; minimal inventory does not imply simplifying values. The same item count across differently sized households is not commensurate, and no universal count threshold is imposed.

### xoi0028 Food pattern — plant-centered / mixed

- **Reference period:** typical recent ordinary meals — candidate wording: "your ordinary meals over the last four weeks," tested as in xoi0011.
- **−100:** ordinary meals are predominantly plant-centered, with animal foods rare or absent.
- **0:** ordinary meals sit mid-continuum — plant-centered and mixed meals both regular parts of the pattern.
- **+100:** ordinary meals regularly combine plant and animal foods as the normal pattern.
- **Unknown:** no retained information about ordinary meals in the period.
- **Controls:** the endpoints must stay distinguishable — "mostly plants" that still regularly includes animal foods belongs toward the middle, not at −100 by label. No arbitrary share threshold is imposed; if readers cannot place the continuum consistently, the topic stays qualitative. Economic or medical constraint is arrangement, not ethical endorsement.

## 4. Mathematics — preserved, conditional

Nothing here changes an equation. Line distance `|a − d| / 200` and directional gap `d − a` are preserved exactly, and exist only where both placements are known **and** the topic has passed its semantic gate, including the stored-desired bridge in §1. Otherwise the comparison is qualitative juxtaposition or unavailable — never a fabricated zero, neutral, or scalar compatibility score. Candidate thresholds remain research candidates, not gates. Cross-person actual→desired stays directional and independently eligible per direction, with withheld desired yielding silence and no reverse inference. The companion fixture's numeric expectations all carry an explicit hypothetical `commensurable` flag; with it false, every numeric expectation is unavailable, which is the current state of every topic.

## 5. Fixture design

The companion JSON encodes, per topic: pole keys in declared order, reference period, candidate −100/0/+100 anchor text, midpoint status (`meaningful`, `conditional-split`, or `none-claimed`), unknown conditions, and negative controls. Acceptance cases cover: identical arrangements; opposite extremes; genuine middle; discrete-topic midpoint refusal; endorsement conflict (actual and desired opposite signs, no inference either way); missing actual; missing desired; unknown/no-opportunity distinct from zero; invalid values rejected; semantics-differ equality (equal numbers, unavailable result); layer exclusion removing all actual and derived material; repaint invariance under a foreign same-ID label; and no numeric actual in portable receipts. All cases are fictional; none assigns a placement to a real person or catalog persona.

## 6. Validation procedure and gates

In order, none skipped by this design:

1. **YoBiche independent semantic/egress review** of this design and fixture — anchor wording, midpoint claims, unknown handling, exclusion and receipt canaries — before any participant-facing use.
2. **Cognitive validation**, only under a separately authorized, consented study: paired-anchor comprehension (do both placements name the same quantity?), endorsement-conflict direction checks, midpoint meaning per topic, reference-period recall, repeatability on unchanged vignettes, across diverse household, geographic, and life-stage settings. Counterbalance actual/preferred wording and order in the research setting; no permanent new UI. Sample sizes and empirical cutoffs are research candidates, not adopted parameters, and no collection is authorized by this document.
3. **Fixture acceptance** against the companion cases on the exact specification proposed for enablement, including repaint invariance via the shared scoped resolver.
4. **Separate implementation commission** before any code, catalog, or UI change; Oikos initial release, egress/versioned-transport verification, and D028 statistical gates remain independent prerequisites. No survey egress, telemetry, or portable numeric actual receipt before D028 validation.

If validation cannot bridge the stored desired coordinate and actual arrangement for a topic, that topic retains qualitative juxtaposition permanently unless a future owner decision authorizes a separate desired-arrangement input. That outcome is a valid research finding, not a failure to be engineered around.

## 7. Blockers and coordination

- **No new owner decision is needed for this design.** Downstream gates: YoBiche review (§6.1), empirical validation (§6.2), fixture acceptance (§6.3), implementation commission (§6.4).
- The statistical survey reconciliation owns aggregate-collection design under D028 and must not borrow eligibility from these anchors. The experience-taxonomy contract must preserve these gates. The shared scoped-resolver correction is a prerequisite for any future calculation surface.
- Wiring remains held. Nothing here authorizes implementation, collection, merge of code, or deployment.
