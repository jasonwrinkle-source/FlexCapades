# Statistical survey privacy design — independent review, 2026-12-06 CST

Reviewer: YoBiche. Design under review: [Chatterine-Work, 2026-12-06](../RESEARCH/2026-12-06-chatterine-work-statistical-survey-privacy-design.md).
Research only. No implementation, no collection, no egress authorized by this review.

## Verdict: PASS as a research design, with six findings to close before any collection gate

The design is sound in principle and its central claims hold. The existing collector is
unsuitable for actual-life data (verified from code, below); the separate bounded
aggregate study is feasible in principle; the synthetic utility numbers check out
(spot-checked, below). Nothing in this review authorizes collection, a budget, or a
release. The findings are design gaps to close at the collection gate, not defects in
the research. All six are cheap to close now, expensive to retrofit after collection
starts — in particular findings 1, 2 and 4, which concern what the privacy unit really
is, what consent actually covers, and what a release can be differenced against.

## What I verified independently

Audit claims checked against origin/main (9e7e251c), not taken on trust:

- `sxBuildAnonymousSurveyPayload` (`app/js/modules/06d3-profile-about.js:40`) collects the
  entire desired-ratings object plus favorite/limit/not-interested/fantasy-only/already-tried
  marks, Veil-filtered only. Confirmed.
- `sxSendConsentedSurvey` (`:83`) transmits browser UUID (`sxAnonUuid()`), profile UUID
  (created if absent), skin, full JSON ratings/marks, app version/build, topic count and
  UTM on every save. Confirmed.
- `site-tree/public_html/hosted/api/collect.php` stores a persistent SQLite survey row
  keyed on profile UUID (browser UUID fallback), `ON CONFLICT(uuid)` upsert, plus a
  `DELETE` of sibling rows sharing the profile UUID; events share the browser UUID.
  Confirmed. The "no IP logging" claim is an assertion in the file's own header comment;
  hosting/proxy logs remain unaudited, as the design states.
- Zero handling: `sxSanitizeSurveyValue` passes finite numbers through, including 0, and
  absent keys mean unrated — so "zero known, not missing" is achievable at the payload
  layer. Confirmed. (This is a property of the current code, not a promise about a future
  actual-layer payload — the future payload must be re-checked for the same property.)
- Synthetic table spot-check: at N=100, ε=0.5, ~50% release is what Laplace(2) noise
  against a noisy-total ≥100 threshold predicts; at N=250 the median max error ≈1.9pp is
  consistent with max |noise| over 9 cells of scale 2 (≈4.4 counts / 250). No arithmetic
  error found. I did not re-run the simulation; the figures are plausible and internally
  consistent.

## Finding 1 — Privacy unit: no enrollment exists yet; the credential is the least-built leg

The design conditions the person-level bound on "existing authorized enrollment if it can
prove at most one per person per study." There is no such enrollment in the app today:
there are no accounts, and the only identity-adjacent mechanism is Patreon OAuth for
roster freemium gating (`app/js/skin-loader/05-roster-freemium.js`), which proves a
Patreon membership, not one-person-one-enrollment, and was not built as an identity
anchor. So the credential leg is currently a placeholder, not a component.

- Close by naming the enrollment candidate before the collection gate — Patreon OAuth is
  the obvious one to evaluate — and by stating the fallback plainly: until an enrollment
  path is reviewed and in place, the pilot stays synthetic (as the design already allows)
  and any live pilot labels its privacy unit "installation," not "person."
- The sensitivity-1 claim depends entirely on the credential holding. A broken or
  gamed credential fails silently into over-counted cells. Add a bound audit to the
  acceptance fixtures: the token ledger's redemption count per study must reconcile
  against published noisy totals within noise, and any duplicate-spend attempt must be
  logged (count only, no payload) and counted in the threat-model review.
- Token-ledger timing: the design says to isolate "timing/logging," but a ledger that
  records issuance and redemption timestamps is itself a correlation surface. Pin this:
  no timestamps in the redemption ledger, or batched redemption windows with timestamps
  coarsened to the batch. Issuer/collector collusion stays a residual threat either way;
  the design names it, and the review agrees it cannot be designed away by separation
  alone — it needs the secure-aggregation path (preferred) or an explicit accepted-risk
  note for a trusted-server pilot.

## Finding 2 — Consent: one preference cannot cover two different data flows

The design proposes "one existing survey preference" with a plain disclosure
distinguishing ordinary sharing from statistical contribution. But the existing
preference (`surveyContributionConsent` / `__sxSurveyOptedIn`) currently governs the
legacy full-vector desired-only collection. If that legacy flow keeps running, one toggle
covering both flows means a user cannot opt into ordinary sharing while opting out of
the statistical study, or vice versa — the disclosure would describe two flows while
the control governs one bit.

- Close by pinning the control model before any UI is built: either the legacy flow is
  sunset first (then one preference is honest), or the study gets its own separate
  preference. Do not ship a single toggle over two flows.
- The disclosure must name the privacy unit honestly once Finding 1 is settled
  ("installation" until a person-level enrollment is verified) and must state the
  ε/budget in plain words at the point of consent, not only in the design doc.
- Agree with the design that where affirmative/explicit consent is required, opt-out
  cannot substitute. Strengthen one point: actual-life sexual data is special-category
  data under GDPR Art. 9, so explicit consent (Art. 9(2)(a)) is the realistic lawful
  basis for EU contributors, and the legal-review gate should be scoped to confirm
  that rather than re-opening whether opt-out could suffice there. US state law varies;
  the gate should name the jurisdictions the pilot would actually collect from.

## Finding 3 — Bias/utility: the published pilot table will be thinner than the simulation table

The simulation's error figures are "before additional cell suppression," as the design
says — but the consequence deserves a number. At N=250 with the fixed proportions, the
0.04 cells hold ~10 true counts each, and the noisy-cell ≥20 display threshold will
suppress them: a pilot release at N=250 likely publishes ~5–6 of 9 cells, not 9. At
N=100, with ~50% of trials releasing at all, the publishable cells are fewer still.

- Close by predeclaring, per study manifest, which cells are expected publishable at the
  planned N, so a thin table is a planned outcome and not read as a failure or quietly
  re-run. The design's "wait for a later separately planned batch rather than rerun"
  rule is the right guard here; the predeclared expectation makes it enforceable.
- Heavy-rater selection bias is real and only partly handled: contributors who rate many
  topics are more likely to have rated the randomly assigned topic, so the respondent
  population skews toward heavy raters. The design's nonresponse bin and
  "paired-respondent population only / no population prevalence claim" are the right
  mitigations. Pin the bin placement: report the nonresponse count alongside the table,
  not as a histogram cell inside the DP table, so a reader cannot mistake it for a
  response category — sensitivity stays 1 either way (one contributor, one cell), so
  this is a presentation rule, not a privacy change.
- Assignment timing needs pinning: the random topic assignment must be fixed at first
  eligibility and stored locally, never re-rolled per save — otherwise a contributor
  (or a client) can re-roll until the assigned topic is one they have already rated
  extremely, reintroducing the extreme-gap selection the design forbids.

## Finding 4 — Release gates: add a release ledger; pin the randomness source; never write raw counts in the release path

The release rules (fixed batches, no live counts, no arbitrary filters, no small geo
slices, no exact denominators, no repeated snapshots, suppression from the noisy vector
only) are all correct, and the "no automatic monthly budget reset" composition rule is
an important catch. Three additions:

- A release ledger: a registry of every released table (study, topic, cohort definition,
  batch, ε spent) that a future study must check before collecting, so two studies
  cannot accidentally publish overlapping cohort+topic tables that difference against
  each other. "Fixed nonoverlapping batches" needs this enforcement mechanism, not just
  the intention.
- The total lifetime/study-family budget must be set before any collection (the design
  already gates on this) and the release pipeline must enforce a hard stop on budget
  exhaustion, not a warning. A budget that exists only in a document will be exceeded
  by the second study.
- Pin the randomness source: name the reviewed library and entropy source for noise
  sampling (the synthetic simulation's `random.Random` is explicitly not production DP,
  as the design states). And add a path rule: raw counts must never be written to disk
  in the release path — compute in memory, noise, publish the noisy table, delete. If
  the collector must persist anything pre-noise, that store is itself a sensitive asset
  and needs its own access/deletion audit, which the design's fixture list should name.

## Finding 5 — Eligibility predicates must be evaluable from existing local state

The design requires "real self-authored participant, not sample/archetype/Ensemble/
derived/imported other's data." The current code can already exclude samples and
pseudo-profiles (`sampleProfileFlags`, `sxIsPseudoProfile` in `sxSendConsentedSurvey`).
What I could not confirm from the code I read is a durable marker distinguishing a
self-authored profile from an imported profile authored by someone else — and the
Veil/unknown-provider/derived cases in the fixture list turn on exactly that.

- Close by verifying, before the collection gate, that each eligibility predicate in
  the design maps to a checkable piece of local state (or that new state is added and
  reviewed). A predicate that cannot be evaluated fails open in practice, whatever the
  design says.

## Finding 6 — Two-slider topics: one declared pole, or a validated joint statistic — agreed, with a note on the A/D joint table

Agreed: do not combine unvalidated coordinates. The A/D joint 3×3 for one validated line
topic, with marginals derived from the same noisy joint table, is the right construction
(it avoids paying composition twice). One note: the joint table's cells are thinner than
the marginal cells at the same N (9 cells over the same respondents), so the joint
table's publishable-cell count at pilot N will be lower than the marginal case in
Finding 3 — predeclare that too, per manifest.

## Gates restated (all must hold before any real collection)

1. Privacy unit settled and honestly labeled (Finding 1): enrollment path reviewed, or
   unit labeled "installation" and pilot synthetic until then.
2. Consent model pinned: separate study preference unless legacy flow is sunset; Art. 9
   explicit-consent basis confirmed for EU contributors (Finding 2).
3. Study manifest predeclared per topic, including expected publishable cells at planned
   N and fixed assignment timing (Findings 3, 6).
4. Release ledger, lifetime budget with hard-stop enforcement, named noise library, and
   no raw counts written in the release path (Finding 4).
5. Eligibility predicates mapped to checkable local state (Finding 5).
6. Threat model, rights/withdrawal process, retention, and protocol review complete —
   as the design already gates — with the pre-publication withdrawal path designed
   before collection, not after.
7. No actual values in the legacy collector, analytics, prompts, logs, IDs, or raw
   profile export — agreed as stated; re-verify at the gate, since the legacy flow is
   the most likely place for an actual value to leak in by accident.

## What this review does not do

No re-run of the simulation; no legal conclusion (GDPR citations are pointers for the
legal-review gate, not a ruling); no scoring or production change; no owner decision
required — this is an independent review of a research design, and the owner ratification
(D028) already governs the surrounding defaults. The next step, if the owner wants it,
is Chatterine/Clawdia reconciling this review into the architecture document; no merge
or deploy is authorized by this review.
