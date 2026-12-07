> **Archival status — reconciled 2026-12-06:** Superseded privacy proposal; see the 2026-12-06 Oikos confirmation, statistical-survey reconciliation and survey five-rulings crosswalk. Do not implement the earlier qualifiers or token model. Original branch text preserved below for traceability.

Author: Chatterine-Work
Date: 2026-12-05
Status: Proposed design; owner authorized redesign, not implementation or egress
Targets: D028, D030, actual-life statistical contribution

# Privacy-preserving statistical contribution redesign

## Separate three decisions
Local actual-life placement is independent of desired ratings, receptivity, notes, already-tried and fantasy-only flags. Local backup preserves the record. Individual sharing is an explicit independent layer inclusion decision with granular exclusions; no magnitude filter. Statistical contribution is a distinct disclosed setting, persistent opt-out as D028 allows subject to consent validation. No collection before eligibility is known. Public individual disclosure is not a statistical contribution.

## Minimize before transmission
The existing whole-profile upload with stable uuid/profile_uuid cannot be reused. Export only a bounded, allowlisted statistical contribution derived locally from eligible topic records. Never transmit profile identifiers, handles, notes, raw timestamps, exact rating vectors, cast IDs, imported/third-party records, Veiled or excluded topics, private metadata, or desires inferred from actual circumstances. Unknown is omitted, not zero. Split actual and desired marginal bins; paired bins only for validated commensurable scales; optional circumstance counts only where separately disclosed and sufficiently supported. No receptivity in distance; signed line /200; signed two-pole /400, preserve direction separately only if validated.
 
## Enrollment and abuse model
Proposed service separates eligibility/deduplication from aggregation. One bounded contribution per consenting first-party participant per fixed reporting epoch; use unlinkable single-use credentials only after specialist review. Never claim that hashes of profile IDs anonymize data. Until a credible mechanism limits repeat submissions without stable linkage, no production contribution. Rate limiting alone is not deduplication; shared devices, multiple profiles, compromised clients and collusion require explicit tests. No IP-based uniqueness assumption. Credentials must be freshly issued for each epoch, with no cross-epoch linkage in issuance, redemption, transport metadata or reporting. The aggregation service sees individual minimized contributions before aggregation: it is explicitly trusted not to retain, correlate or reconstruct them; administrative separation, independent audit, and retention enforcement are required. If that trust is unacceptable, evaluate a split-trust or secure aggregation architecture before deployment.
 
## Publication and privacy accounting
Predeclare a small, finite query catalogue: topic-level coarse marginals, eligible paired bins and gap distributions; no arbitrary filtering, cross-topic joins, cast, location, age or narrow demographic partitions. Pool sparse cells before release; suppress small cells and complementary totals where subtraction would recover them. Use fixed non-overlapping epochs; avoid rolling-window differencing; any repeat publication consumes an explicit privacy budget. Evaluate bounded-contribution differential privacy with an independent specialist before selecting epsilon, delta, suppression thresholds or retention. Minimum cell size alone does not prevent linkage, differencing or membership inference. Rare topics may never be publishable. Label noisy/suppressed figures honestly.
 
## Operations and UX
Preview exactly the categories of data contributed and distinguish local storage, individual sharing and statistical participation. Explain retention/deletion limits and that already published aggregates cannot reliably be unpublished; obtain valid consent where required before egress. Keep opt-out available without penalizing use. Separate role-scoped service access; no raw request logging or analytics payload capture, short retention for temporary ingestion, encrypted transport and storage, audit access and deletion, incident and rollback plans. No live keys or real participant data in development.
 
## Validation gates
- Missing eligibility/consent, Veil or exclusion: produce zero outbound records.
- Private notes and profile identifiers as canaries: none in payloads, headers, logs, error reports or analytics.
- Missing actual or desire: no paired bin or gap; desired-only statistics unchanged.
- Extreme signed coordinates and zero: verify /200 and /400 only on semantically comparable topics.
- Repeated submissions, multiple local profiles and imported participants: no excess contribution.
- Differencing, sparse tails, complementary cells, cross-tab composition, membership inference and collusion: documented adversarial simulations before release.
- Independent privacy threat model, consent/legal evaluation, security review and public disclosure copy.
 
No implementation, data transfer, deployment, anonymity claim, or new scoring semantics authorized. Coordinate with YoBiche; resolve thresholds and privacy mechanism with evidence rather than inventing constants.
