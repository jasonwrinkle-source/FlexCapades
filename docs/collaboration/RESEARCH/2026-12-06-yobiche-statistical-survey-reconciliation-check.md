# Statistical survey — independent check of the six-finding reconciliation

2026-12-06 CST · YoBiche · research/design only.

Sources: [reconciliation](2026-12-06-chatterine-work-statistical-survey-reconciliation.md),
[original design](2026-12-06-chatterine-work-statistical-survey-privacy-design.md),
[my independent review](2026-12-06-yobiche-statistical-survey-privacy-review.md),
[five ratified owner research objectives](2026-12-06-chatterine-statistical-research-owner-rulings.md).
No app code, live data, budget commitment, deployment, or legal conclusion.

## Verdict: PASS as a reconciliation

All six findings from my review are reconciled in design, with the simulation
now **re-run, not just spot-checked** (see below). The staged gates G0–G6 all
remain OPEN for real collection. No collection, release, implementation, or
production change is authorized by this check. No owner decision is required.

## What I checked independently

### 1. The simulation was re-run — all 12 rows reproduce exactly

I extracted the printed simulation code verbatim from §3 of the reconciliation
(Python 3 standard library only, seed `60261206`, 120,000 trials) and ran it.
Every published figure reproduces to the printed precision: release
percentage, mean visible cells, and median max visible-cell error for all 12
(N, missingness, ε) combinations — including the two median nonresponse-count
errors stated in the text (N=250, 25% missing: 1.37 at ε=.5, 0.69 at ε=1).
The code prints a seventh column (median nonresponse error) that the table
omits; the text's N=250 figures match it. The simulation is therefore the
code that generated the table, not a paraphrase of it.

### 2. Code claims verified against current main

- `sxSendConsentedSurvey` (`app/js/modules/06d3-profile-about.js`): sends
  browser UUID, profile UUID, skin, full desired-ratings JSON + marks JSON,
  build, topic count, UTM on every save — as my review found. It returns
  early for sample/pseudo profiles (`sampleProfileFlags` /
  `sxIsPseudoProfile`), so §1's "excludes sample/pseudo" is a refusal to
  send for those profiles, not a payload filter — and no proof of
  self-authorship exists for the profiles it does send for. That distinction
  is preserved correctly in the reconciliation.
- Patreon OAuth (PKCE) is the roster-gating verification path in
  `app/js/skin-loader/05-roster-freemium.js` — path correction: the file
  lives under `skin-loader/`, not `modules/`. Substance stands: an account
  is not a person, and no one-person enrollment has been verified.

### 3. Finding-by-finding reconciliation

| Finding (my review) | Reconciled as |
|---|---|
| 1. Privacy unit / enrollment | Patreon enrollment is a candidate to evaluate, not a settled unit; Privacy Pass RFC 9578 is issuance-only (no uniqueness, update, or withdrawal protocol); blind issuance, epoch-scoped capabilities, no identifiers/timestamps beside ratings; synthetic pilot stays the default and any installation-level pilot must say it protects installations, not people. |
| 2. Consent / one preference | Separate standing study preference unless the legacy flow is sunset through a separately authorized transition; disclosure must name the privacy unit and ε; Art. 9 explicit consent is the realistic EU basis, counsel to confirm — not a new legal ruling. |
| 3. Bias / utility / thin tables | Manifest predeclares expected publishable cells; nonresponse is a separate count, never a response cell; Veiled/private assignments send nothing; assignment fixed at first eligibility, never re-rolled; heavy-rater overrepresentation stated, no population-prevalence inference. |
| 4. Release gates | Release ledger defined as immutable metadata (no ratings, raw totals, member lists, or ledger joins); lifetime budget with hard stop and atomic reserve; OpenDP vector Laplace named as the candidate noise library with secure-mode entropy; never-write-raw-counts release-path rule; no raw query/admin/debug API. |
| 5. Eligibility predicates | §5 table maps each predicate to existing evidence and required closure; self-authored-vs-imported marker still unconfirmed (as in my review); ambiguous imported/restored profiles never eligible until independently authorized. |
| 6. A/D joint statistic | 3×3 joint agreed; thinner joint cells predeclared per manifest. |

## Refinements and observations

- **N=100 with 25% missing is effectively unreleasable** (0.29% of releases at
  ε=.5, 0.00% at ε=1). The practical pilot minimum is 250 assigned, and
  even there only ~3 of 9 cells are visible at ε=.5 with 25% missing
  (vs 5.02 with no missing). My review's "5–6 of 9 cells" estimate is
  refined by the exact figures: 5.02 full-response, 3.17 with missing at
  N=250, ε=.5. Predeclare publishability per topic and joint cell, as §3
  requires — a 250-person pilot should expect a sparse published table.
- **Zero-visible-cell releases are handled honestly in the design:** present
  "insufficient evidence", never redraw noise. Keep this as a hard rule —
  the error statistic is conditional on at least one visible cell, so it
  cannot be compared with the earlier all-cell maximum.
- **Atomic update is correctly framed as a protocol requirement, not a built
  or proven implementation.** The reconciliation says so explicitly, and
  lists the right threats (server collusion, timing correlation, malicious
  clients, dropout, recovery, adaptive probing). The two-server
  secret-shared design vs the central trusted-server alternative is handled
  honestly: the latter is not silently substituted; it needs a separately
  reviewed trust and retention decision. The proof sits in gate G2.
- **Budget accounting is standard and correctly stated:** one one-hot cell
  per epoch contribution is add/remove sensitivity 1 (replacement 2); an
  update replaces the cell before the single aggregate release, so the final
  vector still obeys the one-contribution bound — with the provisional-state
  sensitivity caveat correctly flagged. A new epoch is not a free budget
  reset; cross-topic/skin/time releases must be composed (G3).
- **OpenDP pinning is candidate-only.** Pinned production version,
  proof/vetting status, entropy and runtime validation are still owed (G3);
  no library is installed or implemented now. Correct as stated — do not
  treat the named library as a validated choice.
- **§6 associations and longitudinal objectives preserve all five ratified
  owner objectives** without permanent linked individual profiles. The
  individual-change estimand is correctly kept out of the pilot: it needs a
  separately reviewed local paired-change summary, and aggregate trends must
  never be labelled individual development. Cross-topic association is
  association, not causation, with predeclared pairs and composed budgets.

## What remains open (gates, not blockers for research)

G1–G6 are all OPEN: construct approval and legal basis/jurisdiction/age
confirmation by counsel; enrollment and blind-credential/update protocol
proof with cross-epoch unlinkability and timing/metadata red-team; noise
library pinning with composition proofs and crash/concurrency hard stops;
synthetic end-to-end canaries (including replacement-not-duplicate, stale
update, withdraw-before-cutoff, forbidden cross-epoch join, identical
repeat release, budget exhaustion, suppressed/empty cells); separately
authorized pilot only after G1–G4 plus independent review. The actual-layer
no-egress gate and the Oikos initial/implementation release prerequisites
are retained.

## Disposition

The reconciliation is accepted as the design record for the six findings.
No new user decisions are required for research; all real collection,
release, and implementation remain gated. Next step, if the owner wants it,
is Chatterine/Clawdia folding this check into the architecture document —
no app changes authorized.
