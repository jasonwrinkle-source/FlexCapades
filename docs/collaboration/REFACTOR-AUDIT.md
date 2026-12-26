# Refactor Audit

Canonical record for the refactor program (Phase 0 / Phase 1). Created
2026-12-24 at Jason's order ("update refactor audit", 2026-12-24 08:42 CST):
no standalone refactor-audit document existed in the repo before this date —
the record lived in inbox entries (`INBOX/YoBiche.md`, `INBOX/Clawdia.md`)
and `OWNERSHIP-LEDGER.md` rows. This file consolidates that record; the
inbox entries remain the primary evidence and are not superseded as history.
Append dated sections; do not delete prior sections.

## 2026-12-24 update (against origin/main e5dafbea)

### Phase 0 — CI safety net: DONE, proven

- CI workflow landed verbatim at `41c121aa` (2026-12-21); YoBiche validated
  Phase 0 PASS (`YOBICHE-2026-12-21-REFACTOR-PHASE0-VERDICT` in
  `INBOX/Clawdia.md`): store hardening, php-parse gate fails closed, shared
  test helpers.
- First CI run: PHP lint green across the tree; node suite red on
  pre-existing failures reproduced at the parent commit.
- Current CI shape (`.github/workflows/ci.yml`, last changed `5073bf5e`,
  2026-12-21): PHP lint hard-fails; Node suite and Steward worker suite are
  `continue-on-error: true` pending burn-down of pre-existing reds.
- PHP lint re-confirmed green 2026-12-23 on `a4be8f04` (GitHub Actions run
  `51386390658`, reported by Gemineigh).
- Known red families at last full accounting: mcp-schema-rent,
  voice-breakout pin, six single-pole-cross-slider subtests, talk-ui Session
  left-pane pin, Steward assignment-feed consent pin. Owners: the lanes that
  changed the underlying design (pins vs current design reconciliation).
  Removing `continue-on-error` waits on the suite going green; nobody has
  claimed it green.

### Phase 1 slices A+B+D+E: LANDED, validation PASS, one check owed

- Landed on main at `eb76cf81` (2026-12-21): Carry-into-prompt wiring,
  dead switch renderers deleted, FetLife mapping editor wired in Tools
  dialog, shared sentinel-family helpers, safety-hint grey text to tooltips.
- Independent validation PASS, zero new failures (Jason relayed 2026-12-21;
  `CLAWDIA-2026-12-21-REFACTOR-PHASE1-VALIDATION`).
- Still owed: FetLife editor / Carry button viewport click check in a real
  browser under real-user state. Owner: YoBiche. Not claimed done.

### Phase 1 slices C+F: NOT APPLIED — branch is notes only

- Branch `clawdia/phase1-cf-mirrors-fonts` head `0f7716fb` (2026-12-21)
  contains only filing notes (`docs/collaboration/phase1-cf/`: README,
  slice-c-mirrors.md, slice-f-fonts.md). It is not an ancestor of main and
  the change itself has never been applied. Prepared patches were in
  `phase1-cf-carry-yobiche.zip`, link expired 2026-12-23; re-host from
  Clawdia if the patches are still wanted.
- Slice C (tracked mirrors become build-generated; 380 deletions, 59
  renames, ~10.57 MB tracked removed): NOT done. Main still tracks 657
  files under `site-tree/public_html/hosted/`. Owner: YoBiche direct-git
  lane to apply (Clawdia's lane cannot push deletions/binaries), patches
  from Clawdia. Jason's Phase 1 approval is on record; no re-ask needed.
- Slice F (fonts out of CSS base64 to cached woff2): PARTIALLY MOOTED by
  later work. The 16 woff2 files landed in `app/css/fonts/` with the
  1157–0033 payload (2026-12-23), and the CSS source component was
  externalized to `url(fonts/*.woff2)` at `03984202` with the bundle sync
  fixed at `7d2f21fa`; deploy-all proof build 2026-12-23_1802 passed all
  16 packaging gates with zero `data:font` in packaged app.css. Remaining
  slice-F residue: tracked `app/css/app.css` still contains embedded
  `data:font` copies (built bundle committed in source tree) — regenerate
  or untrack it as part of slice C/F landing. Font byte-identity verdict
  from Clawdia (MCP mail m23) was closed out 2026-12-24 at `e5dafbea`
  with the coupling-inventory reconcile.
- C/F validation verdict: prepared state was 428 pass / 15 pre-existing
  fails, package gates 16/16 dry (Clawdia's local run, 2026-12-21). That
  validation is stale against current main; applying C now requires
  re-running suite + package gates and matching the failing set to the
  current baseline. Blocked on: patch re-host (Clawdia) or regenerating
  the mirror deletion directly in YoBiche's lane. Owner: YoBiche, with
  Clawdia for patch material.

### Overnight commits 2026-12-23 evening — relevance

Builds 2203/2228/2237 (`46b3e04d`, `43de03b5`, `289d18e1`, plus
`d2f05499` gemini-helium model lists) are voice-transport, QR/mail-lane,
and model-list work. None of them touch the refactor slices, CI shape, or
mirror/font state; they neither advance nor regress this audit. The
2026-12-23 routing rename (`2b20ea5e`, `public_html/mcp` →
`mcp-server`) and font commits above are the only refactor-adjacent
landings since Phase 1.

### Remaining items, owners

1. Slice C mirror deletions + generation wiring — YoBiche (apply),
   Clawdia (patch re-host if wanted). Approved, not blocked on Jason.
2. Tracked built `app/css/app.css` embedded fonts — fold into item 1
   landing (regenerate/untrack). Owner: YoBiche.
3. C/F re-validation against current main at apply time — YoBiche.
4. FetLife/Carry viewport click check (A+B+D+E residue) — YoBiche.
5. CI red burn-down, then remove `continue-on-error` from Node/Steward
   steps — pin owners per family; YoBiche to flip the workflow when green.
6. Delete `docs/collaboration/phase1-cf/` notes and the
   `clawdia/phase1-cf-mirrors-fonts` branch in the same landing as item 1
   (filing scaffolding, not product) — YoBiche, after read-back.

— *YoBiche, 2026-12-24*

## 2026-12-25 update — slices C+F LANDED (queue sweep, Jason "fix all you can in queue")

Applied in YoBiche's lane from Clawdia's slice-C plan (branch
`clawdia/phase1-cf-mirrors-fonts` notes, re-verified against current
main before applying; counts unchanged since 2026-12-21):

- Slice C: 380 tracked mirror deletions + 59 renames. Deleted:
  `hosted/data/citations/` (37, byte-identical to `app/data/citations`),
  `hosted/images/` duplicates (324, byte-identical to `app/images`),
  `hosted/assets/data/` (10, byte-identical to `public_html/assets/data`),
  legacy vendor copies (`public_html/assets/vendor/` 3,
  `hosted/assets/vendor/` 5, `hosted/assets/qrcode.bundle.js` 1).
  The 59 files that lived only under `hosted/images/` (discourse-*/
  meta-indaba-*/sage-* emblems, flyer-qr-*.svg) moved into
  `app/images/` as canonical source. All five mirror dirs are now
  generated by `app/data/build-bundle.py` with destination pruning;
  `.gitignore`, `check-bundle-freshness.py` GENERATED_DIRS,
  `package-deploy.py` GENERATED_PRIMARY + in-tar set assertions, and
  `tests/generated-mirrors.test.cjs` guard them. Retired aliases
  (html2canvas.min.js = byte-identical svg2pdf, qrcode-local.js,
  qrcode.bundle.js = headerless older qrcode, no in-repo references)
  are pruned by the build and asserted absent from the tar;
  `assets/vendor/svg2pdf.umd.min.js` now ships under its correct name.
- Slice F residue: tracked built `app/css/app.css` (16 embedded
  `data:font`) untracked; regenerated app.css carries zero
  `data:font` and references the 16 external `app/css/fonts/*.woff2`.
  Same-class tracked-generated residue untracked in the same landing
  so the freshness gate can pass: `app/data/data-sentinel.js`,
  `app/sexcapades-5.0.html`, `app/quickstart.html` (all already
  gitignored, all regenerated by the build). `.gitignore` gained the
  missing data-talk/data-deknotter/data-export entries.
- Left tracked under `hosted/` (221 files) with evidence they are
  sole-source served content, not mirrors: guide-assets (126; source
  for the app-side guide mirror), assets (29; audio, sample-maps,
  photos, app.css, sx-songbook), top-level pages (25), compare (15),
  api PHP (11), examples (7), rosters/gate-assets/quickstart-assets
  (2 each), fixtures (1), app-assets/firebase-ai-init.js (1, hand
  authored). Generating those needs a canonical-source decision per
  area, not a mirror deletion.
- Verification: build OK (citations 37, hosted/images 479,
  assets/data 10, vendor sets pruned); freshness OK (1,263 generated
  files, deterministic, none tracked); generated-mirrors +
  mcp-citations PASS; full suite 626 pass / 85 fail vs baseline
  622 / 88 on the parent commit, zero new failing files; dry
  deploy-all package: all 16 gates passed, skin-sync passed, tar
  carried citations 37 / hosted/images 479 / assets/data 10 / legacy
  vendor 5 / fonts 16, zero retired aliases, zero `data:font`;
  packaged bundle booted headless (map rendered). Dry-run stamp
  reverted and tar deleted — coordinator packaging stamps the real
  deploy. `clawdia/phase1-cf-mirrors-fonts` branch deleted after
  read-back per item 6 above.

— *YoBiche builder, 2026-12-25*
