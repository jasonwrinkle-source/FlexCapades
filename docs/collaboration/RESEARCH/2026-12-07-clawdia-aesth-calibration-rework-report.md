# Aesth calibration rework — report (Clawdia, 2026-12-07)

- **Authority:** `2026-12-07-chatterine-aesth-calibration-adjudication.md` (Chatterine), applying Gemineigh's calibration review `2026-12-06-gemineigh-reasonlist-aesth-calibration-review.md`. Owner order to proceed: Jason, 2026-12-07.
- **Scope:** Aesth only. The other 22 skins are untouched.
- **Branches (isolated rework branches, based on the 23-skins branch heads):**
  - FlexCapades `clawdia/reasonlist-aesth-rework-2026-12-07` (base `8ae54051`)
  - capades-skins `clawdia/reasonlist-aesth-rework-2026-12-07` (base `d63303e`)
- **Result:** Aesth 560 → **564 reasons** (140 poles unchanged), exactly the adjudication's expected count: +7 subdivisions, −1 wrap-up merge, −2 non-weighable exclusions. Displayed research text, ratings, topics and pole structure unchanged; all four production copies byte-identical after the change.

## What changed, per pole

### Subdivisions (7) — bundled independent-endorsement clauses split at the connective; the gap is documented connective-only glue (`, and ` / `, and that `), no semantic content lost

| Pole | Was | Now |
|---|---|---|
| `xae0035/autonomous-work` | #2 "the dead cannot be punished by our abstention, and the work's other collaborators and audiences are innocent" | #2 "the dead cannot be punished by our abstention" · #3 "the work's other collaborators and audiences are innocent" (old #3→#4, #4→#5) |
| `xae0032/pure-subjective-preference` | #1 "beauty is in the beholder's nervous system, full stop, and declarations of superiority are status signals wearing philosophy" | #1 "beauty is in the beholder's nervous system, full stop" · #2 "declarations of superiority are status signals wearing philosophy" (old #2→#3, #3→#4, #4→#5) |
| `xae0025/casual` | #3 "casual dining is democratic, unbooked and unceremonious, and its regulars form a kind of parish" | #3 "casual dining is democratic, unbooked and unceremonious" · #4 "its regulars form a kind of parish" (old #4→#5) |
| `xae0039/open-remix-collage` | #2 "remix is not the copy age's fall but its folk process, and originality was always recombination with nerve" | #2 "remix is not the copy age's fall but its folk process" · #3 "originality was always recombination with nerve" (old #3→#4, #4→#5) |
| `xae0004/flat` | #2 "flatness is the screen age's native look, and holders prize its control and clarity" | #2 "flatness is the screen age's native look" · #3 "holders prize its control and clarity" (old #3→#4, #4→#5) |
| `xae0031/authentic-purism` | #2 "the purist holds that a dish's identity is a real thing, and that fusion too often means two cuisines' clichés at once" | #2 "the purist holds that a dish's identity is a real thing" · #3 "fusion too often means two cuisines' clichés at once" (old #3→#4, #4→#5) |
| `xae0019/curated-plenty` | #3 "curation is the skill both purisms skip, and it scales from a shelf to a life" | #3 "curation is the skill both purisms skip" · #4 "it scales from a shelf to a life" (old #4→#5) |

### Merge (1)

- `xae0046/emotional-knowledge`: #4 "holders locate art's epistemic dignity exactly there." merged into #3 as contiguous verbatim text — new #3: "emotional knowledge is the precondition of empathy, which is a moral capacity, not a mood; holders locate art's epistemic dignity exactly there." No standalone weight for the anaphoric wrap-up; no new schema.

### Non-weighable exclusions (2) — spans retained verbatim in the source research text, removed from `reasonList`, recorded in the reconciliation record's `calibrationRework.excludedSpans`

| Pole | Excluded span | Category |
|---|---|---|
| `xae0027/lacto-ovo-vegetarian` (old #4) | "survey evidence shows vegetarian identification remains a small but durable minority practice." | `demographic-statistic-not-personal-reason` |
| `xae0028/keto` (old #1) | "high fat, very low carbohydrate, kept strictly enough to stay in ketosis" | `definitional-non-weighable` |

(For keto, the remaining reasons renumber: old #2→#1, #3→#2, #4→#3. For lacto-ovo-vegetarian, #1–#3 are unchanged.)

### Kept together per the adjudication (no change)

- `xae0007/art` #1 (discomfort is elaboration of the difficulty/innovation argument), `xae0009/character` #2, `xae0020/rejection` #1, `xae0046/emotional-knowledge` #2.

## IDs and tombstones

Renumbering is positional under the Stage-1 ID rules. Every old (id, text) binding from the unpublished 23-skins branch that does not survive unchanged — 27 bindings — is recorded in the reconciliation record under `calibrationRework.tombstones`, with the full action log under `calibrationRework.actions`. The record's `poles` map and the Aesth skin count (564) are updated; the contract test's 23-skin total moves 12,184 → 12,188 accordingly.

## Validator representation (data-side only; proposed to YoBiche for coordination)

- The reconciliation record gains a `calibrationRework` section: actions, `excludedSpans` (skin, pole, category, verbatim text), and tombstones. This is the metadata of record for non-weighable spans.
- `validate23` tiling now allows a gap only when it consists of separators, documented connective-only glue (`and` / `and that`), and/or spans explicitly recorded in `calibrationRework.excludedSpans`. Negative controls verified: a gap carrying real content still fails; an unrecorded statistic span still fails; a recorded span passes.
- No skin-schema change (reason objects remain `{id, text, source}`), no runtime change. If a runtime representation of non-weighable spans is wanted later, that needs owner confirmation — flagged, not built.

## Validation

- `validate23` (Aesth only, base = 23-skins branch): **PASS** (140 poles).
- `validate23` (all 23 skins, same base): **PASS**, 0 errors.
- Contract test `tests/taxonomy-integration.test.cjs`: **PASS**.
- `check-skin-sync.py`: **OK** — all 25 skins identical everywhere they exist.
- All four Aesth copies byte-identical (one SHA-256 across app, hosted, QA and capades-skins copies).

## Gates

No merge, no deploy. Next: Gemineigh re-review of the exact rework heads; YoBiche independent validation and coordination on the validator representation above.
