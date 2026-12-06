# Statistical survey — six-finding reconciliation and owner-ruling alignment
2026-12-06 CST · Chatterine-Work · research/design only.
Sources: [original design](2026-12-06-chatterine-work-statistical-survey-privacy-design.md), [YoBiche's independent review](2026-12-06-yobiche-statistical-survey-privacy-review.md), [five ratified owner research objectives](2026-12-06-chatterine-statistical-research-owner-rulings.md). This supplements the earlier design; its continuous update and aggregate association requirements extend the one-off pilot without approving collection. No app code, live data, budget commitment, deployment, or legal conclusion.

## 1. Privacy unit, deduplication, and frictionless replacement

Source review at engine main 3feed05: 05-roster-freemium.js implements Patreon OAuth for roster gating, not verified one-person enrollment. The importer assigns/reuses profile UUIDs, and current desired survey sender excludes sampleProfileFlags and sxIsPseudoProfile; no reliable proof of self-authorship or one participant across devices was found. These UUIDs are not person-level privacy units.

Candidate to evaluate: use an eligible, already authorized Patreon enrollment (not a new login requirement for ordinary app use), but account ≠ person; multiple accounts, household sharing, recovery and resets must be bounded by an independently reviewed enrollment policy. Evaluate blind issuance via an established protocol such as IETF Privacy Pass RFC 9578, not homegrown cryptography. The RFC only addresses issuance; it neither proves person uniqueness nor supplies our update or withdrawal protocol. No account-wide credential identifier, Patreon ID, profile UUID, browser UUID, IP, exact timestamp or issuance serial can be stored beside ratings. No production enrollment exists today. Synthetic pilot remains the default; any separately approved installation-level pilot must state it protects installations rather than people (and remain gated by legal, security, utility review); installation reset cannot promise person-level privacy.

Per epoch (a predeclared fixed aggregation window, not a public rolling count):
- Local client fixes a topic/assignment at first eligibility, independent of values, and stores it locally; no re-roll per save or reset. The issuer enforces the study-family cap and fixed manifest, but sees no rating. Redemption ledger stores only spent blinded token digests or epoch-scoped capability and counters; no precise timestamps, use batch windows. Avoid tiny timing batches and audit all platform logs.
- A single-use token activates a fresh random, epoch-only update capability; subsequent authenticated revisions replace that capability's one currently valid cell, never append observations. No linkage to previous epochs; issuer may track entitlement/budget only, not which cell or redemption belongs to an enrolled identity.
- Prefer two separately administered aggregation servers. Store encrypted/secret-shared current one-hot cell per epoch capability (not an individual profile or plaintext), atomically replace old shares, validate one-hot proof/domain, bind manifest and revision sequence, reject stale or conflicting replay and cross-epoch tokens. Idempotent retries do not add a second cell. This is a protocol requirement, not a built or proven secure aggregation implementation. Server collusion, timing correlation, malicious clients, dropout, recovery, and adaptive probing are explicit threats. Central trusted-server alternative would see the current cell and requires a separately reviewed trust and retention decision; do not silently substitute it.
- No historical per-capability rating list, no version archive or backup of previous cells. A no-longer-eligible entry or opt-out before close must be removable via epoch capability, not a zero-valued response. If the withdrawal capability is lost, rights and recovery feasibility must be addressed before collection. At cutoff, freeze the current aggregate once and destroy update linkages under the reviewed retention policy; published noisy aggregate cannot later be unmixed. No public rolling snapshots.
- Internal bound audit at closure: independently reconcile accepted current entries with active token ledger count and in-memory total, exactly before noise; count duplicate-spend attempts without payloads or IDs in general logs. A public noisy total is not an exact audit proof; comparing it with confidential ledger total is only a sanity check within expected noise. Keep raw audit totals internal and ephemeral. Test concurrent writes, rollback, double-token recovery, and cross-device/multi-account misuse. If the bound cannot be guaranteed at the declared privacy unit, stop.
- Continuous experience means feedback-free replacement on ordinary saves; no mandatory questionnaire/completion or repeated confirmation. Network transmission may batch asynchronously; later releases use newly budgeted epochs. Existing Veil authorization and opt-out always checked before update; privacy state changed while offline must retract current entry where feasible before any further submission.

## 2. Standing preference, consent and controls

Recommendation to preserve one statistical control long-term: sunset the legacy linked-vector collection first through a separately authorized transition and retention disposition; obtain new valid standing study consent or clear opt-out where lawful, never reinterpret existing legacy consent. Until a sunset is approved/completed, each simultaneously active collector requires its own distinguishable standing preference. No per-topic switches or per-save clicks. Ordinary profile sharing and its single layer exclusion remain governed by ratified Oikos terms, not by survey rules. Statistical participation preference does not change ordinary sharing. Disclose collector trust, actual study scope, unit (installation vs person), numeric epsilon and cumulative budget in plain words, limits of anonymization, retention and withdrawal before submission. No default participation where affirmative consent is required. EU special-category sexual-life data realistically requires explicit consent if relying on GDPR Art.9(2)(a); counsel must confirm applicable basis and jurisdictions (including US states, age and minors), not a new legal ruling. No statutory claim based on the DP guarantee. See official GDPR text and NIST links in original report. No collection until scope and preference migration verified.

## 3. Manifest, fixed assignment, nonresponse and utility

Each manifest freezes taxonomy/version, canonical allowlist, layer pairing and semantic validation, public estimand, bins, assignment/randomization rule, declared unit, contribution cap, cohort/epoch/cutoff, planned assigned and paired N, expected publishable-cell counts, nonresponse definition, publication policy, and budget. For one A/D pair use 3x3 joint cells; any single contributor increments exactly one cell, including at most one permitted nonresponse category if the assignment and its reporting are authorized. Nonresponse appears separately in UI, not as a response category. Do not classify private/Veiled values as nonresponse or reveal why an assignment is unavailable; those cases send no values or status and retract any previous cell. The nonresponse count covers only eligible authorized participants whose assigned topic genuinely lacks a paired response; it cannot reveal total site population, opt-outs or excluded/unknown status. No reroll, no forced rating. Paired respondents form the estimand; heavy raters are overrepresented, no population prevalence inference.

Synthetic fixture (120,000 trials): 12 scenarios, 10,000 each; assigned N=100/250/1000, paired nonresponse 0% or 25%, epsilon .5 or 1. Ten-cell vector (nine response cells plus authorized generic nonresponse), one contributor in exactly one cell; Laplace noise independently scale 1/epsilon, clip negative, threshold on noisy paired sum >=100; visible response cells noisy count>=20, nonresponse separate noisy count from same vector. No raw counts or independently noised totals released. Values below display threshold marked insufficient, not zero. No exact total or separately published margin; complement may expose noisy hidden-cell mass, never raw cell values. Additional suppression/rounding derived solely from noisy vector. All numbers illustrative, not approved production settings.

| Assigned N | Nonresponse | ε | % table released | Mean visible cells (of 9), among releases | Median max visible-cell error pp |
|--:|--:|--:|--:|--:|--:|
|100|0%|.5|51.95|1.47|2.24|
|100|0%|1|50.51|1.21|1.09|
|100|25%|.5|0.29|0.90|4.14|
|100|25%|1|0.00|—|—|
|250|0%|.5|100|5.02|1.57|
|250|0%|1|100|5.01|0.79|
|250|25%|.5|100|3.17|1.89|
|250|25%|1|100|3.01|0.85|
|1000|0%|.5|100|9.00|0.48|
|1000|0%|1|100|9.00|0.24|
|1000|25%|.5|100|8.99|0.64|
|1000|25%|1|100|9.00|0.32|

A table-release threshold alone is not a useful-table guarantee: some releases have zero visible cells, in which case present insufficient evidence and do not redraw noise. Error statistic is conditional on at least one visible cell; selection makes it non-comparable to the earlier all-cell maximum. No observed release ≠ zero probability. At 250 assigned and 25% missing only about 3 cells on average visible at epsilon .5, vs 5 with no missing. At 1000 assigned the 9-cell table is materially more complete. For 25% missing, median absolute nonresponse count error among released tables at N250 was 1.37 (.5) or .69 (1). These are synthetic assumptions, not estimates of actual site behavior. Fixed assignment across 40 topics makes thinness worse; narrow first pilot to a few approved constructs. Predeclare expected publishability by topic and joint cell before study. A later independently preplanned batch may accumulate evidence, but never regenerate a sparse release from the same data.

Reproducible research-only standard-library simulation (not production mechanism):
```python
import math,random,statistics
rng=random.Random(60261206)
p=[.18,.08,.04,.08,.24,.08,.04,.08,.18]
for N in (100,250,1000):
 for miss in (0,.25):
  n=round(N*(1-miss)); h=[round(n*v) for v in p]
  h[4]+=n-sum(h); h.append(N-n)
  for eps in (.5,1):
   cells=[]; errs=[]; nonresp=[]; release=0
   for _ in range(10000):
    def lap():
     z=rng.random()-.5
     return -math.copysign(1,z)*math.log1p(-2*abs(z))/eps
    x=[max(0,v+lap()) for v in h]; t=sum(x[:9])
    if t>=100:
     release+=1
     visible=[i for i in range(9) if x[i]>=20]
     cells.append(len(visible)); nonresp.append(abs(x[9]-h[9]))
     if visible:
      errs.append(max(abs(x[i]/t-h[i]/n)*100 for i in visible))
   print(N,miss,eps,round(release/100,2),
         round(statistics.mean(cells),2) if cells else None,
         round(statistics.median(errs),2) if errs else None,
         round(statistics.median(nonresp),2) if nonresp else None)
```

## 4. Release ledger, hard stop and audited randomness

One epoch contribution, one one-hot cell = add/remove L1 sensitivity 1 (replacement 2); one update replaces a cell before the single aggregate release, so the final vector still obeys the one-contribution bound, but the collector's provisional state is sensitive and requires separate protection. If future manifests allow K cells per unit, bound sensitivity K and account all cross-topic/skin/time releases; different public tables and cohorts must not leak through overlapping exact queries. A new epoch is not a free budget reset.

Release ledger is immutable metadata (study, manifest digest, cohort definition, approved unit, issue cap, epoch, query family, ε and δ if relevant, release/frozen output digest, status, policy and cumulative spend); no ratings, raw totals, member lists, redemption ledger joins. Atomic reserve budget before collection; verify overlap risk and upper bound cumulative study-family/lifetime expenditure under conservative sequential composition; only treat disjoint cohorts as parallel composition after proven disjointness at declared unit. Hard stop if bound, release identity, budget, or trust assumptions cannot be verified; failures after noise generation never retry with new noise under same release key. Commit cached noisy output and budget spend atomically; repeated fetches return identical artifact. An aborted release that could have escaped still consumes its reserved budget. No publication before noise. Exact pre-noise aggregate computed in authorized process memory, not written to disk/logs/traces/swap, erased after single release; encrypted per-epoch share storage if necessary is a sensitive asset with independently tested deletion, recovery, access audit and retention. No raw query/admin/debug API. Crash recovery cannot reveal partial raw counts or resample a released vector.

Pin candidate implementation: OpenDP vector Laplace with integer counts, L1 metric, exact reviewed version/features, OpenSSL secure noise generation backed by verified operating-system entropy; verify build uses secure mode, no seeded simulation RNG, no unvetted or idealized numerics shortcuts, abort on entropy failure. Official OpenDP docs identify vector L1 Laplace and default use-openssl feature; actual pinned production version, proof/vetting status, entropy and runtime still need validation. No library installed or implemented now.

## 5. Checkable eligibility gate

| Predicate | Existing evidence | Required closure before egress |
|---|---|---|
| canonical topic/revision, valid numeric placement | catalog, normalizers for desired only; actual layer not built | validate approved construct, canonical ID, exact version, finite signed coordinate, explicit zero versus missing, no fallback label/import alias leakage |
| sample/archetype/derived/pseudo excluded | sampleProfileFlags and sxIsPseudoProfile in current desired survey path | verify every actual producer and local provenance, fail closed if flag unavailable; test Ensemble and group derivations |
| self-authored participant | profile UUID assigned/reused by importer; no proof found that imports are self-authored | add reviewed local provenance/ownership state if needed; ambiguous imported or restored profiles never eligible until independently authorized, no new rating click needed |
| consent, authorization, exclusion | current survey preference governs legacy desired flow; actual controls unbuilt | new standing consent/opt-out or approved legacy transition; current actual layer authorization, Veil and disclosure canaries on every contribution and revision/retraction; never infer ownership from UUID |
| declared unit, one active entry, fixed assignment | absent | reviewed enrollment/token bound and atomic update/recovery tests, no eligibility inferred from authentication alone |

No actual values should reach legacy collector, analytics, identifiers, telemetry or raw *survey* exports; separately authorized ordinary profile sharing is not globally forbidden by that rule. Verify client/server/storage canaries with public/synthetic profiles only.

## 6. Associations and longitudinal objectives

Owner goals (all five ratified): ordinary rating frictionless, marginal and within/cross-topic associations, separate participant statistics from external population research and theoretical archetypes, public validated aggregates in existing rarity/topic surfaces where practical, cross-skin and longitudinal aggregates as later goals. Preserve all, not permanent linked individual profiles:
- Marginal prevalence/intensity/receptivity/accessibility measures from approved coarse histograms; within-topic A/D discrepancy, only semantically comparable coordinates and validated signed bins. Derive margins and relationship summaries from same noised joint vector, no extra raw queries. Report thin/suppressed cells honestly, not a disguised zero. Do not claim rarity equals desirability or correctness.
- Cross-topic association: predeclare particular pairs and a coarse validated joint statistic (e.g. one approved coordinate per topic × 3 bins, 3×3; not a whole map). Randomly assign eligible pair independently of answers. One bounded contribution, predeclared missingness, no per-person row export, no rare-combination disclosure. If multiple pairs or statistics release together account K or separate composed budgets. Cross-topic relation is association, not causation. Cross-skin analogous only after semantic/version compatibility and unlinkability validation; never join existing full-profile vectors.
- Longitudinal aggregate: repeated separately budgeted cross-sectional release of equivalent construct/cell definition across declared epochs. Describe population trends among participating samples; composition, shifts in respondents, sampling, calibration and noise can alter results. No inferred individual change or identifiable histories. Within-person change is a different estimand: would require a separately reviewed local paired change summary from two timepoints with explicit scope, no server joins, bounded and noised aggregate release, independent legal and privacy validation; not a feature of initial pilot. Never label aggregate trend individual development.
- Empirical associations may inform archetype research later, not convert human datasets to archetypes automatically. Keep external population evidence, participant sample statistics and theoretical archetypes visibly separate. Self-selection/coverage limitations explicit; no forced demographics.
- Existing rarity/topic exploration surfaces may display immutable validated tables and uncertainty/insufficient evidence; no arbitrary interactive cohort filters or raw counts. Do not establish release authority from UI visibility.

## 7. Concrete staged gates (all OPEN for real collection)

G0 research (current): independent review and owner rulings reconciled; synthetic test only. G1 semantic/legal/design: approve eligible construct, full consent text and legal basis/jurisdiction/age, preference transition, ownership and rights/withdrawal policy. G2 protocol proof: settle unit and trust assumptions; review enrollment, blind credential/update protocol, atomic ledger, bounded duplicate/revision/concurrent replay and recovery, cross-epoch unlinkability and timing/metadata red-team; no real identity access until authorized. G3 privacy engine: exact-pinned reviewed noise library, contribution sensitivity and ledger composition proofs, budget pre-reservation and concurrency/crash hard stops, no raw path or logs, secure aggregation dropout/rollback and retention audit. G4 synthetic end-to-end: consent/Veil/unknown/imported/nonfinite/exclusion/no-reroll canaries; replacement rather than duplicate; stale/duplicate update, withdraw before cutoff, forbidden cross-epoch join, same immutable release on repeat, budget exhaustion, suppressed/empty cells, no exact complementary data, timing/backup/analytics leakage. G5 separately authorized pilot only after G1–G4 and independent privacy/utility review; actual-layer no-egress gate and Oikos initial/implementation release prerequisites retained. G6 validated publication distinct from collection; if planned cell coverage or accuracy not sufficient report insufficient evidence, no redraw; broader associations/longitudinal require new validated methods and accounted budgets.

References: NIST SP 800-226 final https://csrc.nist.gov/pubs/sp/800/226/final ; official GDPR https://eur-lex.europa.eu/eli/reg/2016/679/oj ; Privacy Pass RFC 9578 https://datatracker.ietf.org/doc/rfc9578/ ; OpenDP measurement https://docs.opendp.org/en/stable/api/user-guide/measurements/index.html and secure-mode feature https://docs.opendp.org/en/stable/contributing/development-environment.html . External references support candidate evaluation, not approval.

Disposition: all six design findings reconciled, including owner's five broader objectives. No new user decisions required for research; all real collection/release and implementation remain gated. Any coexistence of two survey flows requires distinct honest controls; one-control sunset is a recommendation requiring separate authorization. No changes to existing scoring, ordinary sharing, or deployed survey.