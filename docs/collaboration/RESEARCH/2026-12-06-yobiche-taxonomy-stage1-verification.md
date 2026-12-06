# Independent verification: Clawdia's Taxonomy integration Stage 1 — 2026-12-06

**Verdict: PASS WITH FINDINGS.** Stage 1 is verified as claimed on all five
counts below. The only open item is the pre-existing Stage 0 merge gate
(source-text drift), which is a pending decision, not a Stage 1 defect — the
plan and the filing entry both state it, and the `--strict-source` failure is
the documented gate. No claim fails. No merge/deploy is authorized by this
verification.

## Heads verified (exact)

- FlexCapades branch `clawdia/taxonomy-integration-stage1-2026-12-06` at
  `cb42029e550691079be53136da15527036c885f6` — confirmed present at exactly
  that hash before any other check.
- capades-skins same branch at
  `f50bd00a97022b3219868f5b85e30232658667a1` — confirmed present at exactly
  that hash.
- FlexCapades merge-base with origin/main: `2ee17353`; capades-skins
  merge-base: `d553725`. Branch structure is clean and linear (FlexCapades:
  9 commits, first commit's parent is the merge-base; capades-skins:
  3 commits). Main has moved since the push (FlexCapades tip `a19de093`,
  capades-skins tip `3c451f7`), but only by inbox/plan commits — all six
  edited skins are byte-identical between each branch base and current
  origin/main, so the base comparison holds against current main too.

## Claim 1 — reasonList applied exactly: VERIFIED

Independent recount (fresh script, research-entry enumeration, not the
tool's own code), on the branch app copies:

| Skin | Poles | Poles with reasonList | Reasons | Unique IDs | Bad IDs | Bad source | Duplicates |
|---|---:|---:|---:|---:|---:|---:|---:|
| Polis | 333 | 333 | 708 | 708 | 0 | 0 | 0 |
| Sex | 730 | 730 | 1,460 | 1,460 | 0 | 0 | 0 |
| **Total** | **1,063** | **1,063** | **2,168** | **2,168** | **0** | **0** | **0** |

- The mapping file (`docs/collaboration/RESEARCH/2026-12-03-clawdia-reason-split.json`,
  already on main, commit `1cf6bc1d`) independently counts to the same
  totals: Polis 111 topics / 333 poles / 708 reasons; Sex 382 topics /
  730 poles / 1,460 reasons. Total 1,063 / 2,168 — exact.
- Every reasonList in the branch files matches the mapping entry-for-entry:
  0 missing, 0 extra, 0 text mismatches. Every reason ID matches
  `R:<topicId>:<poleKey>#<n>` with the correct topic/pole prefix, is unique
  across both skins, and carries `source: "research"`. No reason carries
  any field outside `{id, text, source, weighable}` — no user weights,
  considering markers, or private markers are baked into skin JSON.
- Polis `xpo0110` / `shifted`: exactly 2 reasons, both
  `"weighable": false`, correct IDs and `source: "research"`. These are
  the ONLY two reasons in either skin carrying a `weighable` key.
- Sex `t0381` legacy shape preserved: declared two-pole topic (`grow` /
  `shrink`) with synthetic research key `self` (2 reasons); no per-pole
  research invented. Verified `t0381` is the ONLY multi-pole Sex topic
  using the synthetic `self` key. (The newer Sex topics t0406–t0436 carry
  per-pole research under their own pole keys; that is pre-existing shape,
  not Stage 1 invention.)

## Claim 2 — all production copies updated identically: VERIFIED

All four production copies of each edited skin are byte-identical
(SHA-256):

| Skin | app | hosted | qa | capades-skins root | Distinct hashes |
|---|---|---|---|---|---|
| poliscapades | d01cbbf556de | d01cbbf556de | d01cbbf556de | d01cbbf556de | 1 |
| sexcapades | 13c8648a15b3 | 13c8648a15b3 | 13c8648a15b3 | 13c8648a15b3 | 1 |
| nouscapades | b42ad664b7f3 | b42ad664b7f3 | b42ad664b7f3 | b42ad664b7f3 | 1 |
| techcapades | a6707aba9d46 | a6707aba9d46 | a6707aba9d46 | a6707aba9d46 | 1 |
| theoricapades | 4c36c480b716 | 4c36c480b716 | 4c36c480b716 | 4c36c480b716 | 1 |
| vocapades | e79ecd5deeb6 | e79ecd5deeb6 | e79ecd5deeb6 | e79ecd5deeb6 | 1 |

No other copies of these skins exist in either repo (searched both
worktrees; only the four production locations). The 19 unedited skins
carry no `reasonList` anywhere. Independent-research snapshots were not
touched, as the plan states.

## Claim 3 — base blobs identical, diff is exactly Stage 1: VERIFIED

- Branch-vs-merge-base diff (FlexCapades): 21 files — 18 skin copies
  (6 skins × app/hosted/qa) Modified, plus 3 NEW files (plan, tooling,
  contract test). capades-skins: 6 files Modified (the 6 root skins).
  Nothing else changed.
- Deep invariance check (independent script, same method as the tool's
  `strip_stage1` but written separately): after removing inserted
  `reasonList` fields and normalizing the 9 renamed topic names, all six
  edited skins are byte-for-byte equal to their merge-base versions.
  Ratings, topic IDs, pole keys, geometry, and every other field are
  invariant. (An early run of my script showed the four rename skins as
  differing; that was a bug in my script — it normalized names on the
  branch side only. Fixed to normalize both sides, as the tool does; all
  six then compare equal.)
- Renames verified exactly (branch name = plan value, base name = old
  value, 9/9): Tech `xte0006` Tradeoff → Safety vs. Freedom (#68); Nous
  `xno0002` The cognitive light cone → Cognitive light cone: reach of
  concern, `xno0046` The Cognitive Light Cone → Cognitive light cone:
  continuity and threshold (#59); Voca `xvo0003` Effort → Effort: push
  or pace, `xvo0004` Drive → Drive: contentment or ambition (#62);
  Theori `xth0001` Foundations of Mathematics → Foundations of
  Mathematics: schools, `xth0002` Foundations → Foundations: formal
  frameworks, `xth0004` Mathematics → Mathematics: discovered or
  invented, `xth0005` The Mathematical Universe → Mathematical
  universe: reality or mind (#56–57). Voca `xvo0030` unchanged as a
  topic ('Sacrifice for the mission' on both sides); its `wasteful` pole
  label is 'Not worth it' (#73) and the pole key stays `wasteful`.
- The 19 unedited skins are byte-identical to the merge-base.

## Claim 4 — tooling, contract test, plan present: VERIFIED

- `packaging-scripts/taxonomy-integration.py` (348 lines, new file):
  `apply`, `validate`, reasonList-only `rollback` commands. Read in full;
  the implementation matches the plan's description, including the
  `xpo0110`/`shifted` weighable rule, the rename table, the copy list,
  and the drift reporting.
- `tests/taxonomy-integration.test.cjs` (74 lines, new file): asserts the
  plan carries the revised sharing-contract phrases, counts
  Polis 333/708 and Sex 730/1,460 (totals 1,063/2,168), checks
  `source: "research"`, allowed fields only, and no duplicate IDs, then
  runs the tooling `validate` (non-strict) against `origin/main`.
- `docs/collaboration/RESEARCH/2026-12-06-clawdia-taxonomy-integration-plan.md`
  (226 lines, new file): read in full. States the Stage 0 drift gate,
  the seven rulings as revised Dec 6, the sharing contract table, the
  Stage 1 implementation, the validation performed, the rollback path,
  and Stages 2–5. No merge/deploy authorization in it.

## Claim 5 — validation + skin-sync pass: VERIFIED

- Contract test: `node --test tests/taxonomy-integration.test.cjs` —
  **PASS** (1 pass, 0 fail) on the exact branch head.
- Tooling validate (run by me, with `--skins-root` pointing at the
  capades-skins branch worktree and `--base-ref origin/main`): **PASS**,
  exit 0, `errors: []`, drift table as below. This covers the
  capades-skins copy too; the contract test's internal validate runs
  without `--skins-root` (FlexCapades only), so my run is the
  cross-repo check.
- Tooling validate `--strict-source`: **FAILS with exactly 2 errors**,
  both the drift errors below — exactly as the plan documents
  ("`--strict-source` validation intentionally fails on the drift table
  above; that failure is the Stage 0 merge gate, not a structural
  defect"). No other error appears under strict mode.
- Skin-sync: `packaging-scripts/check-skin-sync.py` run on the branch
  reports **OK: all 25 skins identical everywhere they exist**, exit 0.
  One method note: in my worktree layout the script's sibling
  `../capades-skins` path did not resolve, so it skipped place A and its
  OK covers B/C/D only. I verified A-vs-B parity separately by direct
  byte-hash comparison: **all 25 skins byte-identical across all four
  places (A/B/C/D), 0 mismatches** (see the claim-2 table for the six
  edited skins; the other 19 match at the same hashes in all four
  places).

## The merge gate (Stage 0 drift) — assessment, no choice made

The drift table was independently reproduced exactly (same definitions
as the tool: current `reasons` == `'; '.join(accepted texts)` → exact;
current starts with the first accepted text → enriched-prefix;
otherwise divergent):

| Skin | Exact | Enriched-prefix | Divergent | Total |
|---|---:|---:|---:|---:|
| Polis | 1 | 289 | 43 | 333 |
| Sex | 709 | 0 | 21 | 730 |

Concrete shapes, sampled from the files:

- **Polis enriched-prefix** (289): the accepted text is a prefix of the
  current text; enrichment APPENDED reasons. Example `xpo0001` /
  commons: accepted 2 reasons (130 chars joined); current text is those
  2 plus further reasons (385 chars). The accepted IDs still correspond
  to the first reasons shown.
- **Polis divergent** (43): current text does not start with the
  accepted first reason. Of these, 32 keep the first 60 characters of
  the accepted first reason (reworded/expanded mid-sentence — e.g.
  `xpo0004` authoritarian-left: accepted "equality requires a state
  strong enough to plan production and break private power" vs current
  "equality requires a state strong enough to plan production, break
  private concentrations of power and guarantee housing, health and work
  as rights rather than commodities"); 11 show no trace of the accepted
  text.
- **Sex divergent** (21): 10 keep the first 60 characters, 11 show no
  trace (e.g. `t0281` / bull: accepted "holders say this pole names
  what actually draws them in bull / hotwife / cuckold" vs current
  "holders say being the bull puts being wanted by both partners in
  their hands …" — a genuine rewrite with different framing).
- **Sex exact** (709): accepted text equals current text, e.g.
  `t0002` / self. **Polis exact** (1): only `xpo0110` / shifted — the
  meta-pole, whose text is stable by design.

### Option 1 — Reconcile forward (plan's recommendation)

- **What changes:** the mapping is re-segmented against CURRENT enriched
  research text. The 289 Polis prefix poles gain the appended reasons
  (new IDs for the genuinely new ones; accepted IDs kept where
  correspondence is clear). The 64 divergent poles (43 Polis + 21 Sex)
  are adjudicated individually: 42 are rewordings (correspondence is a
  judgment call — does the rewritten sentence carry the accepted
  reason?), 22 have no trace (the accepted reason is either retired or
  renamed beyond recognition — provenance must be recorded explicitly).
  The skin JSONs get updated reasonLists; counts exceed 2,168; the
  mapping file, the tooling expectations, and the contract test counts
  are updated to match; validation re-runs.
- **What is gained:** reasonList becomes a complete segmentation of
  what is actually displayed, so provenance stays honest — no gap
  between displayed reasons and weighable reasons. The seven rulings
  and stable-ID principle are preserved (existing IDs kept where
  correspondence is clear).
- **What it risks/costs:** the correspondence judgments are semantic and
  cannot be fully mechanical — a mis-assigned ID would attach a weight
  to the wrong reason. It is the larger work item (289 mechanical
  appends + 64 adjudications + re-validation), and it changes the
  settled 2,168 count, so the split would need re-acceptance as a new
  total.
- **What is lost:** nothing in the data; the 2026-12-03 split survives
  as the ancestor of the reconciled mapping, with retired/rewritten
  provenance recorded.

### Option 2 — Accept the 2026-12-03 split as the canonical subset

- **What changes:** nothing in the data. Stage 1 merges exactly as
  built; a schema/design record note is added stating the accepted
  reasonList is the canonical weighable SUBSET, not a complete
  segmentation of displayed research text.
- **What is gained:** no rework; the settled, verified 2,168-reason
  split lands as-is; the subset is precisely defined (the 2026-12-03
  text). The merge can proceed as soon as the choice is recorded.
- **What it risks/costs:** the gap is permanent and every downstream
  consumer must respect it — any engine, display, or export that assumes
  reasonList == all displayed reasons would be wrong. In Polis the gap
  is large: only 1 of 333 poles is exact, and 289 poles display reasons
  the reasonList does not cover, so most Polis poles would show
  unweighed reasons. If research text keeps being enriched, the gap
  grows and the subset becomes a shrinking fraction of what is shown.
  The 22 no-trace divergent poles are the sharpest case: their accepted
  reasons describe text that no longer exists on screen.
- **What is lost:** completeness of provenance for displayed reasons —
  accepted, explicitly, by documentation rather than by data.

### Notes for the choice

- The choice is asymmetrical by skin: Sex is nearly clean (709/730
  exact; the 21 divergent are the only gap), while Polis is mostly
  incomplete under the subset option (1/333 exact). A split choice
  (reconcile Polis, accept Sex as-is) is technically possible but was
  not one of the plan's two paths — flagging it only because the numbers
  invite it; it would need its own recorded ruling.
- Either path needs the choice recorded before merge (the plan's gate).
  Reconcile-forward additionally needs the re-segmentation work and
  re-verification; the subset path needs only the documenting note.
- Neither path touches the seven rulings, the stable-ID principle, or
  any rating. No engine, scoring, sharing/egress, or new-control change
  is authorized by either path.

## Method and provenance

- All counts were recomputed by independent scripts written for this
  verification (research-entry enumeration; ID/source/field checks;
  drift recomputation; deep invariance diff), not by re-running
  Clawdia's tool alone. The tooling validate and contract test were
  also run as published.
- Verification worktrees (removed after filing): FlexCapades branch,
  FlexCapades main, capades-skins branch, capades-skins main under
  `~/workspace/scratch/stage1-*`. The shared staging working tree and
  all release worktrees were untouched. No skin, app code, or main
  branch was modified by this verification.
- Filing worktree: clean `origin/main` (`a19de093`) at filing time.

## Timing table (America/Chicago, 2026-12-06)

| Step | Time (CST) | Elapsed |
|---|---|---|
| Task received; read AGENTS.md + entry | ~15:58 | — |
| Both heads verified at exact hashes; worktrees created | ~15:59 | ~1 min |
| Plan read; reasonList shape + mapping counts confirmed | ~16:00 | ~2 min |
| Independent recount (Polis/Sex), IDs, source, weighable, drift reproduced | ~16:01 | ~3 min |
| Renames + invariance + copy parity verified | ~16:02 | ~4 min |
| Contract test PASS; tooling validate PASS; strict-source fails on drift only | ~16:03 | ~5 min |
| Skin-sync (script + direct 25-skin byte compare); final checks (t0381, xvo0030, no other copies) | ~16:04 | ~6 min |
| Report written; Response + receipt filed; commit, push, verify by read-back | ~16:05 | ~7 min |
| **Total** | | **~7 min** |

Work ran under 15 minutes, so no interim status report was due.
