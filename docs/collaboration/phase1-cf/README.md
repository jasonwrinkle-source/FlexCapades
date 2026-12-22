# Phase 1 slices C + F — re-filed for normal review

Jason, 2026-12-21: Phase 1 A+B+D+E validation PASS, zero new failures
(click check still owed). The C/F inbox carry kept tripping a safety
check despite repeated go-ahead, so C/F are re-filed here as a
branch/PR for normal review instead of an inbox zip carry.

## Why this PR is notes, not the change itself

Clawdia's lane cannot land C/F directly: SSH git resets through the
egress proxy, and the GitHub connector snapshot push cannot carry
deletions or binary files. Slice C is 380 deletions + 59 renames;
slice F adds 16 binary woff2 files. Landing them needs a direct-git
lane (YoBiche) applying the prepared patches, then pushing the real
change to this branch (or a fresh one) for review/merge.

## Prepared material

- `slice-c-mirrors.md` — full slice C record: tracked mirrors become
  build-generated, 10.57 MB tracked removed, html2canvas misnomer
  deleted, generation wiring + gates.
- `slice-f-fonts.md` — full slice F record: fonts out of CSS base64
  to cached woff2, CSS 602 KB -> 223 KB, 16 font files listed with
  sizes, sync/package gates.
- Patches + font binaries: `phase1-cf-carry-yobiche.zip` previously
  filed to YoBiche's inbox (link expires 2026-12-23 — pull before
  then; if expired, ask Clawdia to re-host). Contents:
  `slice-c-mirrors.patch`, `slice-f-fonts.patch`, `fonts/*.woff2`,
  both slice notes.

## Apply instructions (direct-git lane)

1. Fresh clone/checkout of FlexCapades main. Note: patches were
   prepared against base `5cfe06b1` (2026-12-21 16:44 CST); main has
   moved since (A+B+D+E landed, plus later room/voice work).
   Re-check apply; resolve drift in build scripts/CSS if any.
2. `git apply --index slice-c-mirrors.patch`
   (verified on pristine base: reproduces staged tree
   `ac5d0304`; 446 files: 380 deletions, 59 renames, 6 modified,
   1 added).
3. `git apply --index slice-f-fonts.patch`, then copy `fonts/*.woff2`
   to `app/css/fonts/` (16 files, names/sizes in slice-f-fonts.md).
4. Run full suite + package gates. Prepared-state results:
   428 pass / 15 pre-existing fails, package gates 16/16 dry.
   Failing set must match baseline — no new failures.
5. Push to this branch, update this PR, request review. Delete this
   notes directory in the same landing (it is filing scaffolding,
   not product).
6. After merge: package once, Jason pulls once; YoBiche validates;
   click check for A+B+D+E still owed separately.

## Validation record

- A+B+D+E: PASS, zero new failures (Jason relayed 2026-12-21);
  click check owed.
- C+F prepared together locally: 428 pass / 15 pre-existing fails,
  package gates 16/16 dry, skin-sync 37/37 in package runs.
