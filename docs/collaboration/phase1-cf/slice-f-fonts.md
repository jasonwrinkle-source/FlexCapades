# Phase 1 slice F — fonts out of CSS base64 to cached woff2 (PREPARE ONLY, not pushed)

- Base: FlexCapades main `5cfe06b197a60c9e0251d264126dbb90ccfc678c` (fresh fetch 2026-12-21 ~16:50 CST).
  Main has since moved to `0ebac5145bee8e968af6eb892f549c27703ebb9c` (inbox ack) — re-check at landing; patch verified applying to the base tree.
- Environment note: `/tmp` was 100% full (512M tmpfs, other lanes) and SSH git reset by the egress proxy (known), so the fresh tree was fetched file-by-file via the GitHub connector at the pinned SHA into workspace scratch instead of a `/tmp` clone. Own-repo standing ok (Jason, 2026-12-05) cited for the safety-check notices.

## What changed

`app/css/components/01-fonts-variables-base.css` carried 16 base64 woff2 data URIs
(Barlow Condensed 500/600/700 × vietnamese/latin-ext/latin; Source Sans 3 variable
200–900 × cyrillic-ext/cyrillic/greek-ext/greek/vietnamese/latin-ext/latin).
Each was decoded (round-trip base64 verified, `wOF2` magic checked) to a file with a
content-hash name, and `src:url(data:...)` became `src:url(fonts/<name>.woff2)`.
Every other @font-face descriptor (family, style, weight, display, unicode-range)
is byte-identical — verified by stripping src from old/new and diffing.

Sizes: component 602,069 → 222,646 bytes; built `app.css` 508,812 bytes
(was ~889KB with base64). Font files total 285,192 bytes, but unicode-range means
a browser downloads only the subsets it uses, once, then immutable cache.

Paths: src is relative to the built stylesheet, so one app.css works everywhere —
local `app/css/app.css` → `app/css/fonts/` (canonical, tracked);
hosted `/hosted/app-assets/app.css` → `/hosted/app-assets/fonts/`;
QA copies likewise. Sync wiring added so fonts always sit beside each app.css:
- `packaging-scripts/build-css.py` — validates every referenced font exists in
  `app/css/fonts/` (fail closed), syncs them to hosted app-assets/fonts/.
- `app/data/build-bundle.py` — syncs fonts beside QA app.css copies.
- `packaging-scripts/package-deploy.py` — `stage_app_assets` stages fonts into
  app-assets/fonts/ (fail closed if missing); new `verify_fonts` tar gate runs in
  both app and all package verification (no `data:font` in packaged app.css,
  every referenced font present in tar). Fonts deliberately NOT added to the
  version-manifest prefetch list — subsets should load lazily.
- `site-tree/public_html/.htaccess` — `AddType font/woff2 .woff2` + woff2
  `Cache-Control: public, max-age=31536000, immutable` (safe: content-hash names).
- `.gitignore` — generated hosted font mirror untracked; canonical
  `app/css/fonts/` tracked.
- `tests/fonts-external.test.cjs` (new) — no data:font, 16 faces, files exist,
  wOF2 magic, filename hash matches content, no orphans, build/package/htaccess wiring.

Service worker: no change needed — runtime cache-first already caches font
responses under their exact URLs; precache manifest unchanged on purpose.

Out of scope, noted: `site-tree/public_html/hosted/guide-assets/guide-fonts.css`
(63,507 bytes) still embeds fonts for the companion guide; separate slice if wanted.

## Binary font files (copy to `app/css/fonts/` at landing; also in `fonts/` beside this file)

| File | Bytes |
|---|---|
| `app/css/fonts/barlow-condensed-500-vietnamese.892fed0cfb3e.woff2` | 7,524 |
| `app/css/fonts/barlow-condensed-500-latin-ext.a6ff9214bfa7.woff2` | 14,180 |
| `app/css/fonts/barlow-condensed-500-latin.460f141ec8f6.woff2` | 21,424 |
| `app/css/fonts/barlow-condensed-600-vietnamese.5598861e729e.woff2` | 7,696 |
| `app/css/fonts/barlow-condensed-600-latin-ext.aef7edf54f79.woff2` | 14,516 |
| `app/css/fonts/barlow-condensed-600-latin.215a93c696f4.woff2` | 22,308 |
| `app/css/fonts/barlow-condensed-700-vietnamese.6c554f2decc2.woff2` | 7,636 |
| `app/css/fonts/barlow-condensed-700-latin-ext.9d351bd9222b.woff2` | 14,640 |
| `app/css/fonts/barlow-condensed-700-latin.3787a5a41917.woff2` | 22,444 |
| `app/css/fonts/source-sans-3-variable-cyrillic-ext.c6e007862d29.woff2` | 10,732 |
| `app/css/fonts/source-sans-3-variable-cyrillic.b6b721e08d03.woff2` | 18,496 |
| `app/css/fonts/source-sans-3-variable-greek-ext.67fbab24bd97.woff2` | 9,748 |
| `app/css/fonts/source-sans-3-variable-greek.dd6ec3878cf3.woff2` | 14,528 |
| `app/css/fonts/source-sans-3-variable-vietnamese.a91edbcdcb4e.woff2` | 10,360 |
| `app/css/fonts/source-sans-3-variable-latin-ext.a85a7459bdb3.woff2` | 60,088 |
| `app/css/fonts/source-sans-3-variable-latin.19143dca0759.woff2` | 28,872 |

Total: 285,192 bytes, 16 files.

## Verification done

- Extraction round-trip: re-encoded base64 equals original for all 16; wOF2 magic.
- Descriptor identity old vs new apart from src: identical.
- `python3 packaging-scripts/build-css.py` on the fetched tree: built app.css
  508,812 bytes, synced 16 fonts beside hosted copy, zero `data:font` remains.
- `node tests/fonts-external.test.cjs`: PASS.
- `verify_fonts` against a synthetic tar (app.css + 16 fonts): PASS.
- Edited Python files compile (`py_compile`).
- Patch applies cleanly (`git apply --check` + apply) to a pristine base tree.
- NOT done: full `npm test` / full package run / visual check — no full clone
  available in this lane (SSH reset, /tmp full). Landing lane should run
  `python3 app/data/build-bundle.py`, `npm test`, and a package build, then
  spot-check the hosted page fonts (Barlow headings, Source Sans body).

## Landing

1. `git apply slice-f-fonts.patch` (402,194 bytes — mostly the removed base64 lines).
2. Copy `fonts/*.woff2` to `app/css/fonts/`.
3. Build + test + package as above; confirm tar contains
   `hosted/app-assets/fonts/*.woff2` (verify_fonts gates this).
