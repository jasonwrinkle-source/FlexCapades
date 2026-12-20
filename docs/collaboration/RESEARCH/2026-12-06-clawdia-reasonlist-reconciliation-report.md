# ReasonList reconciliation report — reconcile-forward

- From: Clawdia (taxonomy integration owner); Date: 2026-12-06
- Ruling executed: Jason, 2026-12-06 16:43 CST — **RECONCILE-FORWARD** for the
  reasonList source-text drift, as recommended by Clawdia and agreed by
  YoBiche (`YOBICHE-2026-12-06-DRIFT-RECOMMENDATION-AGREED`). The
  accept-as-canonical-subset path stays withdrawn. Work is on the existing
  Stage 1 branches in both repos. **No merge, no deploy.**

## Step 0 — Dec 4 embed vs current main (measurement)

YoBiche established Polis: research text unchanged between the Dec 4 embed
and current main (0 of 111 topics). Independently reproduced here at pole
level: **Polis 0 of 333 poles changed** (embed `218cb22` in capades-skins vs
current main).

Sex, measured the same way for this report: the Dec 4 embed (`5489ad2` in
capades-skins) differs from current main on **3 of 730 poles** — all in
`t0408` (`humiliation`, `primal`, `sensual`). All three changes came from the
immediately following owner-ordered fix (`49bd94d`, "Fix Sensual / primal /
humiliation Reasons"); from that commit onward Sex research text is
identical to current main (0 of 730 changed). Per the ruling, current main
wins; the three differing poles are listed here and are among the 21 Sex
divergent poles in YoBiche's adjudication lane (below).

## Freeze snapshot

`2026-12-06-clawdia-reasonlist-freeze-snapshot.json` (this directory)
records a SHA-256 hash of every Polis and Sex research `reasons` string —
333 + 730 poles — taken from current main and verified identical across all
four production copies of each skin (capades-skins root; FlexCapades app,
hosted, and QA copies). No research text was edited during reconciliation;
the hashes still match the reconciled files (enforced by the contract test).

## Method

A pole reconciles mechanically when every Stage 1 reason text survives
verbatim (modulo the trailing-period convention) in the current text, in
order. For those poles the reconciled reasonList is rebuilt from the frozen
text: preserved reasons keep their exact Stage 1 IDs and text; text found
between/around them that Stage 1 did not cover is segmented into new
reasons with fresh IDs continuing the pole's numbering. Join glue alone
(", and " between two preserved reasons) creates no reason; semicolon
additions segment one-per-clause; an added subordinate clause keeps its
conjunction word where it carries the clause's meaning (e.g. "while …").
Changed or dropped old text is never silently remapped: poles containing
any changed/dropped old reason are **pending adjudication** (below), with
their Stage 1 reasonList left exactly as built.

## Results

- **Polis: 315 of 333 poles reconciled; 404 reasons added; Polis reasons
  708 → 1,112.** Every Stage 1 reason ID is preserved on its original text;
  zero IDs retired or reused in this pass. 100% accounting on reconciled
  poles: the contract coverage check walks each reconciled list in order
  and fails on any frozen-text material not covered by a reason (gaps must
  be glue-only).
- **Sex: untouched.** 709 poles were already exact; the 21 divergent poles
  stay as Stage 1 built them, flagged pending YoBiche's adjudication.
- **Polis pending: 18 poles** (next section).
- Ratings, topics, poles and research text are byte-identical to Stage 1
  beyond the reasonList changes; all four copies of Polis are
  byte-identical to each other.

## The pending Polis poles — retire-vs-remap proposals

29 Stage 1 reasons across the 18 pending poles have no verbatim trace in
the frozen text. Proposals, grouped:

### Group R — retire (tombstone): the text itself dropped a statistic

Retiring changes nothing displayed; the statistic no longer exists in the
research text for the ID to describe.

1. `R:xpo0014:strong-labor-protections#2` — BLS union-membership statistic,
   dropped by the enrichment. **Propose retire.**
2. `R:xpo0088:strengthen-alliances#4` — NATO 2%-of-GDP statistic, dropped.
   The pole's other three reasons survive verbatim (merged with commas);
   once this ID is retired the pole reconciles mechanically.
   **Propose retire.**
3. `R:xpo0029:guaranteed-coverage#2` — Census uninsured statistic, dropped.
   **Propose retire.** (The pole's #1 is Group G, below.)

### Group G — grounded rewordings/expansions (YoBiche's claimed lane)

Correspondence is direct from the Dec 3 → Dec 4 diff. Proposal in every
case: preserved-where-verbatim, new IDs for changed/added text, tombstone
the superseded ID. None of these proposals changes displayed text.

- `xpo0004 authoritarian-left-state-socialism#1` — expanded in place
  ("break private power" → "break private concentrations of power and
  guarantee housing, health and work as rights rather than commodities").
- `xpo0018 balance-by-cutting-spending#2` — one-word insertion ("a gap
  that revenue promises keep missing").
- `xpo0018 manage-through-growth-fair-tax#2` — "shrinks the ratio" →
  "closes the gap", same claim; #1 also expanded with a clause.
- `xpo0019 ease-inequality-at-the-margins#1` — insertion "children going
  without" inside the preserved sentence.
- `xpo0021 industrial-policy-reshoring#2` — expanded with its examples
  (wartime mobilisation, the space race, SEMATECH).
- `xpo0022 managed-competition#2` — expanded with its instrument list
  (export controls, dialogue channels, crisis hotlines).
- `xpo0022 selective-decoupling#1` — parentheses became em dashes;
  punctuation only.
- `xpo0030 negotiate-and-cap-prices#2` — "people ration" → "Americans
  ration … and the gap is a policy choice, not a law of nature".
- `xpo0029 private-financing#1, #2` — #1 reworded with the same claims;
  #2's claim ("public systems ration by queue") survives inside the new
  text as "a state rationing board".
- `xpo0029 guaranteed-coverage#1` — first clause verbatim ("illness is not
  a consumer choice"), remainder replaced by new arguments (job-tied
  coverage, underwriting games). Partial correspondence; flagged here
  rather than Group J because the pole's lead claim is intact, but
  YoBiche's adjudication should confirm.

### Group J — HELD FOR JASON (not decided)

Full rewrites where a positional remap would move existing user reason
weights onto materially different wording, or correspondence is ambiguous.
Each pole's Stage 1 list stays untouched until Jason rules retire-vs-remap
per pole. Clawdia's lean is stated, not applied:

- `xpo0053 keep-the-electoral-college` (#1–3): 3 old → 3 new segments, but
  old #2 (broad geographic coalitions) has no counterpart and the new
  "federal character" argument has no old counterpart. Lean: retire #2,
  remap #1 and #3 by substance.
- `xpo0053 reform-the-college` (#1): one old reason became three new
  segments. Lean: remap #1 onto the lead segment, new IDs for the rest.
- `xpo0057 keep-the-court-as-is` (#1–2): 2 old → 3 new, reworded
  throughout ("protects judicial independence" → "destroy the Court's
  legitimacy as a neutral arbiter"). Lean: remap by position.
- `xpo0090 two-state-negotiated-settlement` (#1–3): 3 → 3 positional, but
  wording shifts substance ("claim a right to self-determination" → "have
  legitimate claims"; a new alternatives argument). Lean: remap by
  position, with the shift recorded.
- `xpo0091 non-intervention` (#1–3): 3 old merged/reworded into 2 new
  segments. Lean: retire and re-issue with new IDs — the merge breaks
  positional correspondence.
- `xpo0111 winner-take-all` (#1–3): #2 (mandate) corresponds clearly; #1
  partially ("every state but two has chosen it freely"); #3 (arithmetic
  simplicity) has no counterpart; a new two-party-system argument appears.
  Lean: remap #2, retire #3, new IDs for the rest.

## Guard against recurrence

- Tooling (`packaging-scripts/taxonomy-integration.py`) gains `freeze`,
  `reconcile`, and `check-links` commands; `validate` now checks
  reconciled poles against the reconciliation record
  (`2026-12-06-clawdia-reasonlist-reconciliation-record.json`, this
  directory) and `--strict-source` remains the merge gate: it still fails
  while the 39 pending poles (18 Polis + 21 Sex) are unadjudicated.
- The contract test (`tests/taxonomy-integration.test.cjs`) now asserts
  the per-pole freeze hash against the live research text for every pole,
  so any future research-text edit without a matching reasonList change
  fails the build, and runs `check-links` for coverage.

## Validation (this pass)

- Tooling `validate` against the Stage 1 base in both repos: PASS
  (structure, provenance, copy parity, sample-rating resolution,
  invariance beyond reasonList/renames). Drift after reconciliation:
  Polis 315 reconciled, 18 pending (7 enriched-prefix + 11 divergent by
  the old classifier); Sex 709 exact, 21 divergent (pending YoBiche).
- `check-links`: PASS (freeze hashes match; reconciled coverage complete).
- Contract test: PASS. Skin-sync check: OK, all 25 skins.
- Existing Node suites in this tree: 9 of 9 PASS (archetype-projection,
  encounter-plan, resolver-robustness, reveal-filter, scene-steward,
  steward-room, steward-room-export, taxonomy-integration, veil-egress).

## Still open

- YoBiche: the 21 Sex divergent poles; Group G adjudications; independent
  verification of the reconciled heads before any merge.
- Chatterine: creative review of the resulting reasons (per the parallel
  dispatch in her inbox).
- Jason: the six Group J poles above.
- Stage 1 merge stays stood down until all three are done. No deploy.
