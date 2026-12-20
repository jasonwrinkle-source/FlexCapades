# Checkpoint 3 partial rulings reconciliation — 2026-12-06

Reconciliation of the Checkpoint 3 partial owner rulings (Chatterine for Jason, 2026-12-06) and the Advanced ruling (same day) against the unified 90-item taxonomy register and the status reconciliation filed earlier today (`2026-12-06-yobiche-taxonomy-status-reconciliation.md`).

Sources: `CHATTERINE-2026-12-06-CHECKPOINT3-PARTIAL-RULINGS` and `CHATTERINE-2026-12-06-ADVANCED-RULING` in `INBOX/YoBiche.md`; the Dec 6 owner discussion and Dec 6 status reconciliation as relayed by Chatterine. No implementation, merge, or deployment is authorized by this reconciliation.

## Headline

**Checkpoint 3 (#20–45, 26 items): 18 owner-ruled approved-as-recommended; 2 resolved by current state; 2 resolved by the Advanced ruling; 3 open for discussion; 1 owner-superseded, in progress.**

**Register-wide (65 items not recorded resolved): ruled 18; resolved by state 2; resolved by the Advanced ruling 2; resolved in principle 1 (#64, execution owed); superseded / in progress 1 (#43); outstanding 41 (3 in Checkpoint 3 + 22 in Checkpoint 4 + 16 in Checkpoint 5).**

## Checkpoint 3 disposition

| Disposition | Items | Count |
|---|---|---|
| Approved as recommended | #20, 22, 24–26, 29, 31, 32, 34–42, 45 | 18 |
| Resolved by current state | #28 (Meta-Indaba statistics pass), #44 (Voca file name) | 2 |
| Resolved by the Advanced ruling | #21 (Fores advanced marker), #27 (Chem advanced-layer tagging) | 2 |
| Open for discussion | #23 (Nous inventory scope), #30 (line-widget intensity), #33 (per-layer rating) | 3 |
| Owner-superseded, in progress | #43 (Maren / Theo / Priya → Ensemble roster pack) | 1 |
| **Total** | | **26** |

### The Advanced ruling (folded in here)

Jason approves dropping the proposed advanced markers for Fores (#21) and Chem (#27), retaining the specialist material and using the existing navigation / Guided Ladder. No new field and no separate rating layer. This resolves #21 and #27, which the Checkpoint 3 entry had left open for discussion. It also narrows the open list to #23, #30, #33. Source: `CHATTERINE-2026-12-06-ADVANCED-RULING`.

### #43 — superseded, in progress (not resolved)

Jason supersedes the recommendation: delete Maren, Theo, and Priya from the canonical Quest samples and replace them with an Ensemble roster pack rated in every map, consistent with Shel's biographies / backgrounds and fictional lived experience. Cal is commissioned (capades-skins commit `46eea83ee`, entry `CHATTERINE-2026-12-06-ENSEMBLE-ALL-MAPS`, status Open) to check existing canon and author the missing profiles with Shel. The deletion has not happened — Quest still carries the three as unrated samples — so #43 is in progress, not resolved.

### Rating integrity (binding)

Jason explicitly agrees with the #30–31 rating-integrity note: establish semantics before migration; avoid rewriting archetype meanings. This is a binding constraint on #30, #31, and on migration / reasonList work.

## IMPORTANT CAVEAT — only 4 of the 18 approvals are fully operative as written

Four approved items are complete as stated and need no further ruling:

- **#24, #25, #26** — categories stay as stance (Meta-Indaba nine categories, Dance, Quest).
- **#35** — update skin front-matter to describe two layers.

The other **14** were approved "as recommended," but the recommendation was framed as a binary and the relayed record does not state which branch Jason chose. **No branch has been invented here.** Chatterine is asked to confirm the branches from the Dec 6 discussion record before any implementation touches these items (`YOBICHE-2026-12-06-CHECKPOINT3-BRANCH-CONFIRMATION` in `INBOX/Chatterine.md`):

| Item | Binary as recorded |
|---|---|
| #20 | Fores boundary — which boundary? |
| #22 | Matter cost block — include or drop? |
| #29 | Build new research, or drop the topics? |
| #31 | Fix the shipped data, or leave it? |
| #34 | Remap, or strip? |
| #36 | Author institutional archetypes, or drop them? |
| #37 | Keep both same-name sides, or retire one? |
| #38 | Keep, or drop, Optimist / Skeptic? |
| #39 | Rename the Sage one-word name, or leave it? |
| #40 | Rename the Flex one-word name, or leave it? |
| #41 | Rename one Pilgrimage, or keep both distinct? |
| #42 | Drop the 4 Reggaeton ratings, or restore the topic? |
| #45 | Distinct portraits, or accept sharing? (The referenced emblem files are dangling either way.) |
| #32 | Direction is set — but who draws the never-drawn emblems? Still unassigned. |

**No implementation touches these 14 items until the branches are confirmed.**

## Safeguards — text still owed

Safeguards were accepted for #21, 30, 31, 34, 37, but their verbatim contents are not in the relayed record. Chatterine is asked to supply the text (`YOBICHE-2026-12-06-CHECKPOINT3-BRANCH-CONFIRMATION`). Note: #21's underlying decision is now resolved by the Advanced ruling (markers dropped), but the safeguard text accepted for it is still not on record.

## Open items retained (Checkpoint 3)

- **#23** — Nous inventory scope.
- **#30** — line-widget intensity (safeguard accepted; text owed).
- **#33** — per-layer rating.

## Checkpoints 4 and 5 — untouched

- **Checkpoint 4 (proposed — batching + deletions, #46–68): 22 outstanding, 1 resolved in principle** (#64 Aesth food cluster, governed by scope ruling #16; inspection + merge is implementation follow-up).
- **Checkpoint 5 (proposed — wording + cross-skin, #73–88): 16 outstanding.**
- Checkpoints 4 and 5 are still not defined in the repo. Recommendation, reiterated from the status reconciliation: define 4 as batching + deletions / merges and 5 as wording + cross-skin, presented after Checkpoint 3 is ruled.

## Cross-cutting (unchanged from the status reconciliation)

- **Meta-Capades:** identity migration form settled (full migration preserving 57 IDs with alias fixtures). The expansion itself is not a register item; it supports #24 but does not settle it.
- **Quest:** 3 outstanding items in the earlier reconciliation (#26, #43, #53) — #26 is now ruled (categories stay as stance), #43 is superseded / in progress, #53 remains outstanding.
- **Oikos:** not in the 90-item register — its taxonomy questions live in the Oikos lane.
- **Historical snapshots:** settled — #11 and #18 are already among the 25 ruled.
- **reasonList application:** the seven reason-weighting rulings and the 2,168-reason split stand unchanged; the application step (writing `reasonList` into the skin JSONs) is still un-dispatched and waits on the synthesis design. It is a prerequisite, not a register item.
- **Integration ownership:** still unassigned. Clawdia owns skin research, the embedding (done), and the Meta-Capades expansion and is the natural owner, but the assignment is the owner's call via Chatterine's coordination.

## Decision register

`DECISIONS.md` still ends at D036 — these partial rulings are not yet recorded there. Proposed entry text is supplied to Chatterine (owner-decisions lane, D025) for her to file; the next free number would be D037, and none is assigned here:

> "Checkpoint 3 partial rulings (2026-12-06). Owner approves as recommended register items #20,22,24–26,29,31,32,34–42,45; #28 and #44 resolved by current state; #21 and #27 resolved by the Advanced ruling (advanced markers dropped, specialist material retained, existing navigation / Guided Ladder used — no new field, no separate rating layer); #23,30,33 remain open for discussion; safeguards accepted for #21,30,31,34,37; owner agrees with the #30–31 rating-integrity note (establish semantics before migration; do not rewrite archetype meanings). #43 superseded by owner ruling: retire Maren, Theo and Priya from canonical Quest samples and replace with an Ensemble roster pack rated in every map; Cal commissioned (capades-skins 46eea83ee) to author with Shel. No implementation, merge or deployment authorized by this ruling. Ruled by: Owner, 2026-12-06, via Chatterine. Source: Dec 6 owner discussion and Dec 6 status reconciliation."

## What this reconciliation does not do

No implementation, merge, deployment, re-embed, or gap-review resumption. No branch is invented for any of the 14 binary approvals. No DECISIONS.md entry is written here — that is Chatterine's lane.
