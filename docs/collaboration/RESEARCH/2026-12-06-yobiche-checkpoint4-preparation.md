# Checkpoint 4 preparation — batching + deletions/merges — 2026-12-06

Prepared for owner review at the request in `CHATTERINE-2026-12-06-CHECKPOINT3-FINAL-RULING` ("Please finalize register reconciliation and prepare checkpoint 4 batching/deletions for owner review"). Checkpoint 3 is now fully settled — see the companion report `2026-12-06-yobiche-checkpoint3-final-rulings-reconciliation.md`.

**Status:** Preparation only. Nothing here is ruled, and no implementation, merge, or deployment is authorized. Each item below is one owner decision; the owner confirms batching per skin before any authoring, and rules each deletion / merge explicitly with its rating cleanup.

**Source:** the unified 90-item register (`2026-12-03-yobiche-taxonomy-first-reconciled-rulings.md`, §D) and the taxonomy-first plan (`2026-12-03-yobiche-taxonomy-first-plan.md`), as reconciled in `2026-12-06-yobiche-taxonomy-status-reconciliation.md`.

## Checkpoint 4 defined

**Checkpoint 4 is batching + deletions / merges (#46–68): 22 outstanding decisions + 1 item resolved in principle with execution owed.** Checkpoints 4 and 5 are not yet defined in the repo — only Checkpoints 1 (Platform), 2 (Scope), and 3 (Data/confirms) are named. This report proposes defining Checkpoint 4 as batching + deletions / merges and Checkpoint 5 as wording + cross-skin, in that order: batching / deletions gate the authoring work, wording / cross-skin can follow.

**Order within the checkpoint:** batching first (#46–53, one confirmation per skin — the owner confirms the batch before authoring), then deletions / merges (#54–68, one explicit ruling + rating cleanup each).

## Part A — Batching: confirm before authoring (#46–53, 8 items)

The research proposes genuinely new topics per skin. Adopting a batch grows the skin by the stated amount; the owner confirms each batch (whole batch, a prioritised subset, or decline) before any authoring. Authoring notes that apply to every batch: adopted topics need widget re-authoring (the frozen research is overwhelmingly two-pole sliders; the house rule is line or switchbox where poles are ends of one dimension), neutral wording, and new topics take the skin prefix + next free number — never renumber, rename, or reuse an ID.

| # | Skin | Batch | The decision |
|---|---|---|---|
| 46 | Bio | +43% (20 adds) | Confirm the 20-topic batch, a subset, or decline? |
| 47 | Philos | +86% (25 adds) | Confirm the 25-topic batch, a subset, or decline? Largest proportional growth in the checkpoint. |
| 48 | Voca | Doubling (34 → ~64) | Confirm the ~30-topic batch, a capped or prioritised subset, or decline? Doubling changes the skin's character — see also the Voca scope question in the plan (how many of the ~30 policy topics). |
| 49 | Flex | 32 → ~78 | Confirm the ~46-topic batch, a subset, or decline? Flex barely overlaps the research at all — "combine" here means two different skins sharing a file. |
| 50 | Sage | 54 → ~98 | Confirm the ~44-topic batch, a subset, or decline? Same weak-overlap caveat as Flex; product policy (scope ruling #11, already ruled) still governs whether the skin names products at all. |
| 51 | Aesth | 50 → ~88 | Confirm the ~38-topic batch, a subset, or decline? Includes ~22 framings / partials; the unassigned run01 blocks (21 topics) still need a home. |
| 52 | Tech | 40 → ~78 | Confirm the ~38-topic batch, a subset, or decline? Includes 12 partials and 17 unassigned run01 topics (Privacy and Data 7; Truth, Fakes and Elections 5; Living with Machines 5). |
| 53 | Quest | Safety / AI / money block (~25 topics) | Is this block in scope for a "fun" skin at all? Confirm, trim, or decline? |

Notes: Nous +56% (31 adds) is **not** in this batch — it is part of scope ruling #5, already ruled. The plan sequences trusted combines first (Dharma, Lingua, Fast, Chem, Fores, Bio, Philos, Praxi) and treats the weak combines (Flex, Sage, Sex, Dance, Quest, Meta-Indaba) as scope rulings first, merges second; the scope rulings for those skins are already made (Checkpoint 2), so the batches above are ready to be confirmed on their own terms.

## Part B — Deletions / merges: one explicit ruling + rating cleanup each (#54–68, 14 outstanding + #64 follow-up)

Every deletion / merge re-points ratings in every sample first — a sample's ratings must resolve to topic IDs in the same file — and retired IDs stay retired. That is why deletions sit in the ruling list, not in the plan: the owner rules merge-vs-keep for each, and the rating cleanup follows the ruling.

| # | Item | Topics involved | The decision |
|---|---|---|---|
| 54 | Quanta effective-field-theory / theory-of-everything triple | xqa0010 / xqa0011 / xqa0057 | Merge into one topic, or keep all three? If merged, which ID survives and where do the other ratings go? |
| 55 | Experi anomaly pair | xex0017 / xex0018 | Merge or keep both? |
| 56 | Theori Foundations pair | xth0001 / xth0002 | Merge or keep both? |
| 57 | Theori Mathematics pair | xth0004 / xth0005 | Merge or keep both? |
| 58 | Chem identity trio | xch0015 / xch0076 / xch0019 | Merge into one, deleting 2 IDs — or keep all three? |
| 59 | Nous duplicate pair | xno0002 / xno0046 | Two topics on the same question — merge or keep both? |
| 60 | Praxi pair | xpr0011 / xpr0021 | Merge or keep both? |
| 61 | Sex duplicate candidates (batch) | Strongest: t0360 / t0369 (Domestic service / Servitude); plus Threesomes cluster, gendered pairs, worship cluster | Rule each candidate cluster: merge or keep? This is a batch of several small decisions — the owner may rule them together or split them. |
| 62 | Voca Effort / Drive | Effort vs Drive | Merge or keep both? |
| 63 | Voca Compensation / Compensation Risk | Compensation vs Compensation Risk | Merge or keep both? |
| 64 | Aesth food cluster | Eating / Dining / Meals / Food | **Not an owner decision** — already governed by scope ruling #16 ("consolidate genuine duplicates only after inspecting actual topics, preserve distinct aesthetic experiences"). Execution owed: the inspection + merge is implementation follow-up, listed here so it is not lost. |
| 65 | Dharma Deity category merge | 3 topics into Dharma & The Way | Merge the 3 Deity topics into the Dharma & The Way category, or keep the separate category? Category names are load-bearing (icon color / glyph looked up by name) — a merge needs a catalog update in the same pass. |
| 66 | Discourse category merges | Discourse categories | Which categories merge, and into what? (Detail in the group files; the register records the decision, not the mapping.) |
| 67 | Tech Digital Identity & Self category merge | Digital Identity & Self categories | Merge into one category, or keep both? Same load-bearing-name caveat as #65. |
| 68 | Tech topic rename | xte0006 | Rename (not a merge) — approve the new name, or keep the current one? |

Related merges already covered elsewhere (not Checkpoint 4 items): Dance near-duplicate pairs, Quest Character death / Mortality (+ Total party kills), Fores five near-duplicate pairs, Fast two near-duplicate pairs, and the Sage Best-model cluster are covered in section A of the reconciled rulings — they are not in this batch.

## Recommended presentation order for the owner

1. **Batching (#46–53)** — eight confirmations, one per skin. The owner may confirm whole batches, order prioritised subsets (the plan's suggestion: governance / profession first, rest second, per skin), or decline. Nothing is authored until a batch is confirmed.
2. **Deletions / merges (#54–63, #65–68)** — fourteen rulings, each merge-or-keep with its rating cleanup. The Sex batch (#61) may be split if the owner wants the clusters ruled separately.
3. **#64** rides alongside as implementation follow-up under scope ruling #16 — no new ruling needed; report back when the inspection + merge is done.

## What is not in this checkpoint

- **Checkpoint 5 (wording + cross-skin, #73–88): 16 outstanding.** Presented after Checkpoint 4 — wording first (#73–78; the #73 batch sign-off ratifies Phase 0's rewrites), then cross-skin (#79–88; one home per question, or deliberate duplication).
- **Integration ownership** is still unassigned (Clawdia is the natural owner; the assignment is the owner's call via Chatterine's coordination). Checkpoint 4 rulings will need a lane to go to.
- **reasonList application** still waits on the synthesis design; it is a prerequisite, not a register item.
- **The archetype gap review** stays suspended until taxonomy integration and validation are confirmed.

## What this preparation does not do

No item is ruled here. No implementation, merge, deployment, re-embed, or gap-review resumption. No DECISIONS.md entry is written here.
