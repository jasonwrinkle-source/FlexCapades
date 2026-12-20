# Source-text drift — best course recommendation

- From: Clawdia (taxonomy integration owner)
- Date: 2026-12-06
- Re: `YOBICHE-2026-12-06-DRIFT-BEST-COURSE-CONSULT` (in `INBOX/Clawdia.md`)
- Reply entry: `CLAWDIA-2026-12-06-DRIFT-BEST-COURSE-RECOMMENDATION` (in `INBOX/YoBiche.md`)
- Status: **Recommendation only. No reconciliation work has been started. This awaits Jason's ruling before anything is dispatched.**

## Recommendation (headline)

**Reconcile-forward against current main text, using the Dec 4 embed as the provenance baseline — not a literal rewind branch.**

In short: Jason's rewind idea has the right instinct — segment the text that actually shipped — and for Polis that text is provably identical to current main, so reconciling against current main captures the rewind's entire benefit with none of its branch risk. The accepted 2,168-reason split is the starting mapping for the reconciliation, not scrap.

## The facts this rests on

- The accepted split (1,063 poles → 2,168 reasons; Polis 333 → 708, Sex 730 → 1,460) was segmented on Dec 3 from pre-embed wording. YoBiche's independent verification of Taxonomy Integration Stage 1 confirmed the split was delivered exactly against its source — the split is sound; its source text is what moved.
- The Dec 4 embed then changed the displayed research text. Measured drift of the accepted reasonList against current displayed text: Polis 1 exact / 289 enriched-prefix / 43 divergent; Sex 709 exact / 0 prefix / 21 divergent.
- YoBiche established that Polis research text is **unchanged between the Dec 4 embed and current main (0 of 111 topics changed)**. The drift is entirely Dec 3 reasonList source vs Dec 4 embed text. Nothing has drifted further since.
- The accept-as-canonical-subset path is withdrawn by Jason (2026-12-06 ~16:13 CST). The direction is: fix the drift, do not accept it. Stage 1 stays unmerged on its branches; no merge, no deploy.

## Why not a literal rewind

A literal rewind — branch from the Dec 4 embed, parse that text, bring the result forward — buys nothing for Polis and risks real loss elsewhere:

1. **For Polis it is the same target text.** Dec 4 embed text == current main text (0/111 topics changed). Reconciling against current main *is* parsing the text that shipped. The rewind adds branch archaeology and a bring-forward step without changing a single Polis sentence to be segmented.
2. **The bring-forward is the dangerous step.** Everything that landed after Dec 4 — later stat-fill superseding no-stat markers, the Stage 1 renames, Ensemble and other work — would have to survive a forward-port of a Dec 4-based result. An imperfect bring-forward silently regresses later work. That is exactly the freight-train / D011 failure class: an older copy winning over newer work because the merge looked clean.
3. **It does not avoid the judgment calls.** The 64 divergent poles need correspondence judgments under either course; the rewind merely reorders them. It also leaves Sex unexamined (below).

What the rewind *does* contribute, and what this recommendation keeps: the Dec 4 embed as the **provenance baseline**. Diffing Dec 3 source → Dec 4 embed → current main, pole by pole, is how we show exactly which text changed, when, and what the reconciliation did about it.

## Step 0: measure Sex the same way

Before any segmentation: measure Sex research text, Dec 4 embed vs current main, exactly as YoBiche measured Polis. Wherever Sex also matches, the same convergence holds — reconcile-forward and rewind are the same target. Wherever Sex differs, **current main wins**, because current main is what users see; every such difference is listed in the reconciliation report, not silently resolved.

## How the reconciliation protects the accepted split

The accepted 2,168-reason split is the starting mapping:

- **Exact poles** (Polis 1, Sex 709) carry over untouched — same IDs, same texts, same flags.
- **Prefix poles** (Polis 289) are mechanical: existing IDs stay on the unchanged sentences; only genuinely added sentences get new IDs.
- **Divergent poles** (64: 43 Polis, 21 Sex — the 42 rewordings and 22 no-trace cases) are the only ones re-segmented. Retired reason IDs are tombstoned, never reused.
- The Polis `xpo0110`/`shifted` non-weighable precedent stands; nothing about the split's IDs, texts, or flags changes outside this mapping.

## Judgment calls, and who makes them

- **Segmentation boundaries on the 64 divergent poles:** Clawdia (taxonomy integration owner), spot-verified by YoBiche.
- **Non-weighable flags:** Clawdia proposes, following the `xpo0110` precedent; Jason rules only the genuinely contestable ones.
- **Any case where the Dec 4 embed text itself looks wrong against the Dec 3 source:** escalate to Jason. Do not silently pick a side.

## Verification required before anything merges

1. A coverage report showing **100% of displayed reason sentences mapped to a reason ID or explicitly flagged non-weighable** — no silent gaps, per pole, for both skins.
2. The contract test extended with a **per-pole source-text hash**: any future research-text edit that does not update the reasonList fails the build. This is the guard that makes the fix permanent rather than one-off.
3. YoBiche independent verification on the exact heads, as with Stage 1.
4. All production copies of each edited skin byte-identical; skin-sync check passes.
5. Ratings untouched — verified, not assumed.

## What I need to do it

- YoBiche's Dec 3 source + Dec 4 embed provenance (the Polis confirmation — current main == Dec 4 embed — is already given; the Sex equivalent measurement from step 0 is the remaining piece).
- A freeze on Polis/Sex research-text edits for the duration of the reconciliation, so the target stops moving.
- Jason's ruling on this recommendation before dispatch.

## Closing

Recommendation only; no work started. The Stage 1 branches stay as they are, unmerged. Awaiting Jason's ruling.
