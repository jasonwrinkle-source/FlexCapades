# Sexcapades Packaging & Deploy Pipeline

This directory holds the production release scripts for Sexcapades.

## The one pipeline (2026-11-28 consolidation)

**`package-deploy.py` is the single release entry point.** It runs, in order:
build-bundle → bump-build → package (all | app) → optional `--deploy`
(streaming tarball to Hostinger over SSH).

```
python3 packaging-scripts/package-deploy.py --mode all [--timestamp TS] [--deploy]
python3 packaging-scripts/package-deploy.py --mode app [--src exported.html]
```

- **`package-deploy-all-5.0.sh` / `package-deploy-app-5.0.sh`**: thin wrappers
  over `package-deploy.py`, kept for command compatibility. Do not add logic
  to them.
- **`check-bundle-freshness.py`**: runs the bundle build and exits non-zero if
  any generated output (data-bootstrap.js, patches.js, layout-editor.js,
  skin-loader.js, view-nav.js, scene-sentinel.js, docs-skin.js) was stale.
- **`sexcapades-5.0-optimize.py`**: the extraction, asset deduping, and
  minification engine invoked by `package-deploy.py`.
- **`optimize-skins.py`**: skin JSON optimizer (a different job from the site
  optimizer above).
- **`bump-build.py`**: build-number stamper, invoked by the pipeline.
- **`build-css.py` / `build-html.py` / `build_docs_skin.py`**: stage builders
  invoked by `app/data/build-bundle.py`; not run by hand.
- **`deploy-pull.sh <package-url> <md5>`**: server-side pull deploy — SSHes to
  `hostinger`, downloads the package there, MD5-verifies (aborts on mismatch),
  extracts into `~/domains`. Use when the package is hosted elsewhere and
  nothing large should cross the local uplink.
- **`quick-host.sh`**: separate temp-host workflow (package + upload to a
  throwaway host for a one-shot deploy command); not part of the release path.
- **`sexcapades-drive-upload.sh`**: Google Drive pre-release/snapshot backup uploader.

## Archived Scripts

- **`archive-v3.5/`**: Historical deployment scripts from the legacy v3.5 releases.
