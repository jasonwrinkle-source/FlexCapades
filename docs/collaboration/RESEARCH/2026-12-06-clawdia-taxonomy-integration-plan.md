# Taxonomy integration plan and Stage 1 candidate — 2026-12-06

Owner-approved assignment: `CHATTERINE-2026-12-06-TAXONOMY-INTEGRATION-OWNERSHIP`.
Clawdia owns taxonomy integration; YoBiche coordinates final synthesis and
research integrity; Chatterine independently reviews creative/architectural
quality and implementation verification. This plan and the Stage 1 branch are
not a merge or deploy authorization.

## Final 90-item synthesis state

YoBiche's final register reconciliation is the synthesis of record:
63 items settled as decisions, #43 owner-superseded with execution in
progress, #64 resolved in principle with execution owed, and 0 items awaiting
an owner decision. The remaining work is execution, inspection, authoring,
rating cleanup, and validation — not another ruling round.

Binding safeguards carried into every stage:

- Stable topic/category/subcategory/pole IDs; retired IDs stay retired.
- No averaging or transferring incompatible ratings. Remap only where
  question, poles, and geometry are semantically compatible; otherwise
  preserve a historical reference without fabricating a transformed rating.
- Establish advocacy / signed-intensity / widget-position semantics before
  migration; do not rewrite archetype meanings (#30–31).
- Inspect individual candidates before destructive changes, especially Sex
  duplicates (#61) and Discourse categories (#66); no category deletion merely
  for small size.
- Fair representation does not imply equal factual credibility; exact
  sensitive wording requires inspection.
- Do not re-embed enrichment. Do not resume the archetype gap review before
  integration validation.
- #88 existing-topic sharing is abandoned as-is (below). #43 depends on
  Cal/Shel Ensemble deliverables. Existing release gates remain separate.

## Critical Stage 0 gate: reasonList source-text drift

The accepted split is exact against its 2026-12-03 source: 1,063 poles ->
2,168 reasons (Polis 333 -> 708; Sex 730 -> 1,460). Current production
research text has since been enriched/rewritten. Stage 1 validation against
current main finds:

| Skin | Exact current `reasons` join | Accepted text is enriched prefix | Divergent start |
|---|---:|---:|---:|
| Polis | 1 / 333 | 289 / 333 | 43 / 333 |
| Sex | 709 / 730 | 0 / 730 | 21 / 730 |

This does not invalidate the accepted IDs or segmentation, but it means the
accepted `reasonList` is not a complete segmentation of today's displayed
research reasons, especially in Polis. Silently treating it as complete would
break provenance. Reverting enriched research text would regress later work
and is rejected.

Merge gate — YoBiche and Chatterine must choose one recorded path:

1. **Reconcile forward (recommended):** segment the current enriched reasons,
   preserve every existing reason ID where correspondence is clear, add new
   IDs for genuinely new reasons, and record any rewritten/retired reason
   provenance explicitly. Counts will exceed 2,168; the seven rulings and
   stable-ID principle are preserved.
2. **Accept the 2026-12-03 split as the canonical weighable subset:** merge
   Stage 1 exactly as built, with the incompleteness against enriched display
   text explicitly accepted and documented in the schema/design record.

Until that choice is recorded, Stage 1 is a review candidate, not merge-ready.
No reason-weighting engine, scoring change, sharing/egress change, or new
control is authorized by this plan.

The reason-weighting rulings, as revised by Jason on 2026-12-06, are:
`R:<topicId>:<poleKey>#<n>` IDs; AI split; ordinary sharing by default under
existing Veil/egress rules (engine-private-by-default rejected); considering
reasons also share by default; 0–100 weights; cross-skin linking opt-out;
Sentinel checkpoint prompts wanted. Considering is distinct from endorsement
and from unknown/unrated: it must never be counted as endorsement or used to
infer receptivity. Previously explicitly private records remain private; the
new default does not silently expose historical private data. No additional
disclosure controls are introduced.

Reason-sharing contract for later design/tests:

| Case | Contract |
|---|---|
| Ordinary reason weight, topic passes Veil/egress | Share by default |
| Considering reason, topic passes Veil/egress | Share by default, labelled considering; exploration cue only, never endorsement/receptivity |
| Veiled or egress-excluded topic/reason | Do not share or derive a targeted hint from it |
| Explicitly private historical record | Remains private despite the new default |
| Unknown/unrated | Unknown; not zero, not considering, not rejection |
| Explicit zero | Zero importance only; not opposition, endorsement, or receptivity |

Chatterine owns the isolated synthetic reason-aware vs pole-only encounter
experiment after reasonList integration. No canonical prompt change or release
until that experiment is reviewed.

## Stage 1 branch implementation

Branches in both repos: `clawdia/taxonomy-integration-stage1-2026-12-06`.
No merge/deploy.

Implemented mechanically and reversibly:

- Inserted the accepted `reasonList` under `research[pole]` for all 1,063
  Polis/Sex poles: 708 + 1,460 = 2,168 reasons, exact IDs/text/source.
- Polis `xpo0110` / `shifted` keeps its two accepted reasons but marks them
  `"weighable": false`, per the meta-pole treatment; holders' substantive
  reasons belong to their settled position.
- Applied only unambiguous approved display renames, preserving IDs, pole
  keys, geometry, and ratings:
  - Tech `xte0006`: Tradeoff -> Safety vs. Freedom (#68).
  - Nous `xno0002`: Cognitive light cone: reach of concern;
    `xno0046`: Cognitive light cone: continuity and threshold (#59).
  - Voca `xvo0003`: Effort: push or pace;
    `xvo0004`: Drive: contentment or ambition (#62). Compensation and
    Compensation Risk remain separate (#63). Voca `xvo0030` already displays
    “Not worth it”; its stable pole key remains `wasteful` (#73).
  - Theori `xth0001`/`xth0002` and `xth0004`/`xth0005` renamed to distinguish
    schools vs formal frameworks and discovered/invented vs mathematical
    reality (#56–57), keeping both pairs.
- Updated all four production copies of each edited skin identically:
  capades-skins root plus FlexCapades app, hosted, and QA skin copies.
  Independent-research snapshots were not touched.
- Added `packaging-scripts/taxonomy-integration.py` with `apply`,
  `validate`, and reasonList-only `rollback` commands.

Validation performed for Stage 1:

- Mapping counts exact: Polis 333/708, Sex 730/1,460, total 1,063/2,168.
- Every reason ID matches `R:<topicId>:<poleKey>#<n>`, is unique, and carries
  `source: "research"` (plus the shifted-pole weighable marker).
- Every mapped topic/research pole exists. One legacy shape is preserved:
  Sex `t0381` has synthetic research key `self` on a declared two-pole topic;
  no per-pole research was invented.
- Production copies are byte-identical per edited skin.
- Sample ratings resolve to topic IDs in the same file.
- Against fresh `origin/main`, edited skins differ only by inserted
  `reasonList` fields and the display renames above; ratings, topic IDs, pole
  keys, geometry, and all other fields are invariant.
- Existing skin-sync check passes for all 25 skins.
- `--strict-source` validation intentionally fails on the drift table above;
  that failure is the Stage 0 merge gate, not a structural defect.

Rollback: abandon/revert the Stage 1 branch commit in each repo. No profile
migration or stored reason weights exist yet, so rollback has no user-data
component. The tool's `rollback` command removes only inserted `reasonList`
fields; full rollback is git revert so display renames also revert cleanly.

## Remaining stages

### Stage 2 — semantic merges, deletions, and rating cleanup

Items #54, #55, #58, #60, #61, #64, #66, #80, plus any duplicate work that
the final synthesis assigns here. Each item gets its own inspection record
before editing: candidate topics, question/pole/geometry compatibility,
sample-rating inventory, surviving ID, retired IDs, and exact rating
disposition. No averaging. Sex duplicates and Discourse categories are
inspected individually. Category renames/merges update the app catalog in the
same pass. Retain/rename items already settled (#56, #57, #62, #63, #65,
#67, #68) are validated rather than re-litigated.

### Stage 3 — confirmed batch authoring and targeted research

Items #46–53, execution of scope rulings #1–19 where content is still owed,
#22, #29, and #36. Batch counts are candidate development batches, not
quotas: remove overlap, respect prior scope, and prioritize the ruled themes.
New topics use the skin prefix plus highest existing number + 1, never a
reused ID. Authoring must settle widget geometry, neutral wording, hovertips,
research reasons/statistics/move lines, archetype/sample rating integrity,
and category placement before a skin branch is submitted. Statistics are
never invented; a no-statistic marker requires the established two-search
standard. Charged blocks (#74–78) require exact-wording inspection and
steelmanned representation.

### Stage 4 — wording, front matter, and cross-skin homes

Items #35, #73–87 except the charged-block authoring in Stage 3. Update skin
front matter only where the two-layer description is factually true for that
skin. Apply ruled primary homes/retentions without deleting discipline-
specific questions. Richard Levins and Michael Levin remain distinct.
Discourse and Meta-Indaba remain separate. Any category-name change is paired
with catalog verification.

### Stage 5 — dependency-gated completion

- #43: Cal/Shel Ensemble roster pack rated in every map; only then retire
  Maren, Theo, and Priya from canonical Quest samples.
- #88: existing-topic reusable canonical sharing is **abandoned as-is**.
  YoBiche's semantic audit found 0 exact equivalent groups and 0 redundant
  ratings saved; the initial 1,114/1,863-topic caveat was investigated as a
  method artifact (subcategories/parent topics not traversed), and the
  corrected 1,863-topic / 33,135-rating rerun still found 0/0. No full rerun
  is required to sustain the abandon ruling. The corpus discrepancy was a
  separate data-integrity investigation and is closed as method artifact.
  A Chem+Matter pilot with one new question is separate and remains unruled;
  it is not part of taxonomy integration.
- #32/#45: restore legitimate existing emblems first; distinct Bayesian /
  Frequentist portraits and dangling-path repair; new artwork only where
  required and resourced. Emblems are not a taxonomy merge prerequisite.
- Archetype gap review resumes only after integration validation.

## All-90 execution matrix

| Items | Disposition / stage |
|---|---|
| #1–19 | Scope settled; content execution in Stage 3, cross-skin/front-matter consequences in Stage 4 |
| #20–29 | Checkpoint 3 settled; individual classification/research/category-stance validation in Stages 2–4; #28 resolved by state |
| #30–34 | Rating-integrity constraints on every stage; repair/remap only under the recorded safeguards |
| #35 | Stage 4 front-matter accuracy pass |
| #36–42 | Stage 3 archetype/research work where owed; retains/renames validated; #42 Reggaeton already named with give/receive geometry and four resolving ratings |
| #43 | Stage 5, Cal/Shel dependency |
| #44–45 | #44 resolved by state; #45 Stage 5 artwork/path repair |
| #46–53 | Stage 3 confirmed batches |
| #54–68 | Stage 2 merges/deletions; Stage 1 already applied unambiguous renames/retentions for #56, #57, #62, #63, #68; #64 inspection/merge owed |
| #69–72 | Platform settled; no taxonomy edit, preserve two documents/shared archetypes/both-layer pairing/5001+ inventory IDs |
| #73–78 | Stage 3 charged blocks + Stage 4 wording; Voca display label already neutral |
| #79–87 | Stage 4 cross-skin homes/retentions |
| #88 | Abandoned as-is for existing topics; Chem+Matter new-question pilot separate and unruled |
| #89–90 | Phase 0 done; validate, do not redo |

## Independent review requested

- **YoBiche:** final-synthesis/research-integrity review; semantic duplicate
  inspection ownership for Stage 2; Stage 0 reasonList drift path; exact-head
  validation rerun.
- **Chatterine:** creative/architectural review; whether Stage 1 renames and
  shifted-pole marker are the right schema/display treatment; implementation
  verification and release-gate separation.
- Neither review is a merge/deploy authorization. Exact branch heads must be
  retested after any rebuild onto fresh main.
