# Phase 1 slice C — tracked mirrors -> build-generated (PREPARE ONLY, not pushed)

Base head: `5cfe06b197a60c9e0251d264126dbb90ccfc678c`
("Rename profile-sharing mailbox Steward to Sentinel", main at
2026-12-21 16:44 CST, verified via GitHub connector list_commits).
SSH git retry failed (egress proxy reset, as usual) and /tmp was
100% full, so the fresh clone was made locally from the
package-2026-12-21-1645 repo at the identical head into
`~/workspace/refactor-phase1/work-c` (stale dirty
`~/workspace/Sexcapades-Web` untouched). Patch:
`slice-c-mirrors.patch` (6.9MB, mostly citation JSON deletions;
verified `git apply --index` on a pristine clone of the base head
reproduces the exact staged tree `ac5d03044dcde3af3d66ac4d48cbcd61ffb23667`).
446 files changed: 380 deletions, 59 renames, 6 modified, 1 added.

## MB saved: 10.57 MB tracked removed (10.08 MiB)

| mirror | files | MB |
|---|---|---|
| hosted/data/citations (dup of app/data/citations) | 37 | 4.94 |
| hosted/images (dup part of app/images) | 324 | 3.98 |
| hosted/assets/data (dup of assets/data) | 10 | 0.58 |
| legacy vendor copies + aliases | 9 | 1.08 |
| **total** | **380** | **10.57** |

Not the audit's full 15.75MB: the rest is not tree-to-tree mirrors
with a clear canonical source (see "Left tracked" below).

## What changed

Generation added to the existing one build command
(`app/data/build-bundle.py`, same mechanism as hosted/data/skins and
hosted/app-assets), with destination pruning so a source deletion
cannot linger in the served tree/tar:

- `app/data/citations/*.json` -> `site-tree/public_html/hosted/data/citations/`
  (+ `qa/data/citations/` when qa/ exists). Load-bearing: MCP
  `evidence.php cap_citations()` reads `hosted/data/citations/<skin>.json`
  at runtime (fallback URL is the same hosted path).
- `app/images/**` -> `site-tree/public_html/hosted/images/**`.
  Load-bearing: flyer/faq/picker link `/hosted/images/...`.
  59 files existed ONLY under hosted/images (discourse-*, meta-indaba-*,
  sage-* emblems, flyer-qr-*.svg; 44 of them referenced by skin JSON
  emblem paths and missing from app/images) — moved into `app/images/`
  as canonical source (59 renames, listed below). This also fixes
  105 skin emblem paths missing from the local hosted/images tree
  (package staging was papering over that drift).
- `app/vendor/{jspdf,svg2pdf}.umd.min.js` -> `assets/vendor/` +
  `hosted/assets/vendor/`; `app/vendor/qrcode.min.js` ->
  `hosted/assets/vendor/` (legacy paths kept generated for
  cached/hotlinked URLs; the load-bearing vendor path
  hosted/app-assets/vendor was already generated).
- `assets/data/**` -> `hosted/assets/data/**`.

html2canvas correctness check: both `html2canvas.min.js` copies
(assets/vendor + hosted/assets/vendor) were byte-identical to
`svg2pdf.umd.min.js` (yWorks svg2pdf, sha256 ccab7a76...). Nothing
in the repo loads the html2canvas name; PDF export loads
`vendor/jspdf.umd.min.js` then `vendor/svg2pdf.umd.min.js` from
app-assets (`shell-runtime.js __loadPdfLibs`, `pdfDoc.svg()` in
06a-export-renderers). So the misnamed files are deleted, not
generated; `assets/vendor/svg2pdf.umd.min.js` now exists under the
correct name. Same pass: `qrcode-local.js` x2 and
`hosted/assets/qrcode.bundle.js` (aliases of a headerless older
qrcode copy, unreferenced) deleted; generated
`hosted/assets/vendor/qrcode.min.js` now carries the canonical
app/vendor copy with its license header (same library code).

Guards so generation cannot silently break deploy/hosted:

- `.gitignore`: the five generated dirs.
- `check-bundle-freshness.py`: GENERATED_DIRS += the five dirs
  (determinism + none-tracked now cover them).
- `package-deploy.py`: GENERATED_PRIMARY += one representative file
  per mirror (fails closed with --skip-bundle); `verify_all_tarball`
  asserts every app/data/citations file, every app/images file, and
  every assets/data file is in the tar under its hosted path, the
  five legacy vendor files are present, and
  html2canvas/qrcode-local/qrcode.bundle never resurface.
  (Packaging already runs build-bundle first, then copytrees the
  whole site-tree from disk, so generated files ship; stage_app_assets
  also restages app/images -> hosted/images in-tar.)
- `tests/generated-mirrors.test.cjs` (new): generated sets ==
  source sets byte-for-byte, retired aliases absent.
- `tests/mcp-citations.test.cjs` + `tests/helpers/ensure-bundles.cjs`:
  fresh-clone test runs build first (hosted citations/images are
  generated now; CI runs npm test on a clean checkout).

## Exact git rm / move paths (if applying by hand instead of patch)

```
git rm -r site-tree/public_html/hosted/data/citations \
          site-tree/public_html/hosted/images \
          site-tree/public_html/hosted/assets/data \
          site-tree/public_html/assets/vendor \
          site-tree/public_html/hosted/assets/vendor \
          site-tree/public_html/hosted/assets/qrcode.bundle.js
```
Before that, copy these 59 sole-source files from
`site-tree/public_html/hosted/images/` to `app/images/` (same
relative path): emblems/discourse-{accommodator,agonist,deliberator,
disputant,experimentalist,explorer,inclusionist,liberal,pluralist,
restorative,steward,traditionalist}.svg,
emblems/meta-indaba-{agonist,autonomist,collaborator,dialogist,
examiner,recognizer,skeptic,traditionalist}.svg,
emblems/sage-{Claude,builder,chatgpt,claude,deepseek,frugal,gemini,
grok,llama,local,loyalist,mistral,picker,qwen,skeptic,speed,
subscriber}.svg, flyer-qr-{aesth,bio,chem,dance,dharma,experi,fast,
flex,fores,lingua,matter,nous,philo,polis,praxi,quanta,quest,sex,
simul,tech,theori,voca}.svg.
(Note sage-Claude.svg and sage-claude.svg both exist — case-only
pair, preserved as-is; hazard on case-insensitive filesystems,
pre-existing.)

Code files modified: `.gitignore`, `app/data/build-bundle.py`,
`packaging-scripts/check-bundle-freshness.py`,
`packaging-scripts/package-deploy.py`, `tests/mcp-citations.test.cjs`,
`tests/helpers/ensure-bundles.cjs`; added
`tests/generated-mirrors.test.cjs`.

## Verification (all in work-c at base head + slice)

- Build: `python3 app/data/build-bundle.py` OK; synced citations 37,
  hosted/images 479 (=420+59), hosted/assets/data 10, vendor sets.
- Freshness: `check-bundle-freshness.py` OK — deterministic across
  two runs, 1,235 generated files hashed, none tracked.
- Skin-sync: `check-skin-sync.py --skins-repo <fresh capades-skins>`
  OK, all 37 skins identical everywhere.
- Package: `package-deploy.py --mode all` (with skin-sync gate)
  OK, all 16 verification gates passed, tar 56.54MB. Tar contains
  hosted/data/citations 37, hosted/images 479 files,
  hosted/assets/data 10, assets/vendor 2, hosted/assets/vendor 3,
  app-assets/vendor 6, hosted/data/skins 37; zero
  html2canvas/qrcode-local/qrcode.bundle.
- Tar diff vs pre-slice 1648 package tar: only removals are the 5
  intended vendor aliases/misnomers (+ voice-worker.json, an
  untracked local file in that packaging tree, unrelated); only
  additions are assets/vendor/svg2pdf.umd.min.js (correct name) and
  the 59 moved emblems/QRs now also under app-assets/images.
  hosted/images set in-tar is unchanged.
- Clean-clone proof: patch applied to pristine clone (hosted/images
  absent), `node tests/generated-mirrors.test.cjs` triggered the
  build via ensure-bundles and passed, mcp-citations passed.
- Full suite: `npm test` 415 pass / 15 fail. The failing files
  (mcp-mail-bridge, mcp-php-parse, mcp-schema-rent, session-rename,
  talk-ui, voice-breakout, single-pole-cross-slider) fail
  identically on a pristine base-head clone (same failure names,
  verified) — pre-existing, not this slice. generated-mirrors and
  mcp-citations pass in the full run.
- Package stamp dirt (5 files, build-marker only) was inspected
  and reverted; staged tree contains only the slice.

## Left tracked, and why (remaining ~4.3MB of audit duplicates)

- `hosted/guide-assets/` art duplicated in `hosted/assets/images/`
  (opening/closing/paw ~1.66MB) and guide hanky full/preview:
  guide-assets is partly optimizer-generated, partly hand assets;
  which side is canonical needs a decision, not a guess.
- `hosted/assets/` sole-source content (audio, sample-maps,
  app.css, sx-songbook.js, photos): not mirrors of a tracked
  canonical in the same shape; sample-maps/hero duplicates
  (~0.64MB) are different served names, both plausibly linked.
- `public_html/assets/{data,images}` (~1.11MB): now the canonical
  source for hosted/assets/data; its images duplicate app/images
  under different names (alex-photo=avatar-1 etc.) — generating
  them needs an alias table or a delete-the-legacy-path decision.
- app/images internal aliases (hanky-chart-preview=hanky-chart,
  img-14=avatar-eve, etc., ~1.5MB): both names referenced by
  manifest/code; alias generation is a separate, deliberate step.
- Legacy vendor paths are still generated (not deleted) purely for
  cached/hotlinked URLs; if server logs show no hits, a later slice
  can drop generation + paths entirely (~0.98MB of tar, 0 tracked).

## Risks

- Anyone serving the site-tree without running the build first
  (raw static serve of a fresh clone) now 404s hosted/images,
  hosted/data/citations, hosted/assets/data and legacy vendor —
  same contract as hosted/data/skins and app-assets since
  2026-12-16; packaging and tests both build first. Deploy tar
  extraction does not delete server files, so live copies of the
  retired vendor aliases persist on the server until cleaned.
- External hotlinks to html2canvas.min.js/qrcode-local.js/
  qrcode.bundle.js would 404 on a fresh server (no in-repo
  references; html2canvas name never served html2canvas anyway).
- Citations/hosted-images freshness now depends on the build
  running before package — enforced by package-deploy (builds
  first, GENERATED_PRIMARY + in-tar set assertions) and by the
  freshness checker; a hand-rolled tar of site-tree would ship
  stale generated copies if the build was skipped locally.
