#!/usr/bin/env python3
"""Generated-output check (rewritten 2026-12-16: bundles out of source).

Generated outputs are no longer tracked in git, so "freshness"
against a committed copy is meaningless. This check verifies the
properties that replace it:

  1. The one build command (python3 app/data/build-bundle.py)
     succeeds from the current tree and creates every primary
     output and hosted mirror.
  2. Determinism: a second build produces byte-identical outputs
     (same sources -> same bundles, every time).
  3. No generated output is tracked in git (the .gitignore rules
     and the index agree; a force-added bundle fails here).
  4. The canonical widget library rides verbatim exactly once in
     data-bootstrap.js and its styles verbatim once in app.css.

Exit 0 = all pass; 1 = a property failed; 2 = the build failed.
qa/ mirrors are checked only when a local qa/ tree exists.
"""
import hashlib
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "app", "data", "build-bundle.py")

PRIMARY = [
    "app/data/data-bootstrap.js", "app/data/sex-tables.js",
    "app/data/data-features.js", "app/data/data-scribe.js",
    "app/data/data-importers.js", "app/data/data-sentinel.js",
    "app/data/data-talk.js", "app/data/data-deknotter.js",
    "app/data/data-export.js",
    "app/js/layout-editor.js", "app/js/skin-loader.js",
    "app/js/view-nav.js", "app/js/scene-sentinel.js",
    "app/js/docs-skin.js", "app/css/app.css",
    "app/sexcapades-5.0.html", "app/quickstart.html", "app/flyer.html",
    "app/gate-assets/gate.css", "app/gate-assets/gate.js",
    "app/guide-assets/guide-fonts.css",
    "app/guide-assets/guide-manifest.json",
    "app/guide-assets/guide.css", "app/guide-assets/guide.js",
    "app/quickstart-assets/quickstart.css",
    "app/quickstart-assets/quickstart.js",
    "site-tree/public_html/hosted/app.html",
    "site-tree/public_html/hosted/gate.html",
    "site-tree/public_html/hosted/companion.html",
    "site-tree/public_html/hosted/guide.html",
    "site-tree/public_html/hosted/js/docs-skin.js",
]
APP_ASSETS = [
    "alias-tables.json", "app.css", "app.js", "avatar-music.js",
    "data-bootstrap.js", "data-features.js", "data-importers.js",
    "data-scribe.js", "data-sentinel.js", "data-talk.js", "data-deknotter.js",
    "data-export.js", "docs-skin.js", "embedded-communities.js",
    "fetlife-import.json", "layout-editor.js", "pitch-pitcher-bank.js",
    "pitch-pitcher.js", "scene-sentinel.js", "sex-tables.js",
    "shell-boot.js", "shell-head.js", "shell-overlay.js",
    "shell-post.js", "shell-runtime.js", "skin-catalog.js",
    "skin-loader.js", "sx-songbook.js", "topic-descriptions.json",
    "unrated-map-template.js", "version-manifest.json", "view-nav.js",
]
GENERATED = PRIMARY + [
    "site-tree/public_html/hosted/app-assets/" + f for f in APP_ASSETS
]
# Whole generated mirror directories (source: app/data/skins,
# app/images, app/vendor; qa/ is a local-only mirror tree).
GENERATED_DIRS = [
    "site-tree/public_html/hosted/data/skins/",
    "site-tree/public_html/hosted/app-assets/images/",
    "site-tree/public_html/hosted/app-assets/vendor/",
    "site-tree/public_html/hosted/app-assets/fonts/",
    # Slice C mirrors (2026-12-25): citations, hosted images,
    # hosted assets/data, legacy vendor dirs.
    "site-tree/public_html/hosted/data/citations/",
    "site-tree/public_html/hosted/images/",
    "site-tree/public_html/hosted/assets/data/",
    "site-tree/public_html/assets/vendor/",
    "site-tree/public_html/hosted/assets/vendor/",
    "site-tree/public_html/qa/",
]


def run_build():
    res = subprocess.run([sys.executable, BUILD], cwd=ROOT,
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True)
    if res.returncode != 0:
        sys.stdout.write(res.stdout)
        print("[Freshness] build-bundle.py failed", file=sys.stderr)
        sys.exit(2)
    return res.stdout


def hashes():
    out = {}
    paths = list(GENERATED)
    for d in GENERATED_DIRS:
        base = os.path.join(ROOT, d)
        if os.path.isdir(base):
            for dirpath, _dirs, files in os.walk(base):
                for f in files:
                    paths.append(os.path.relpath(
                        os.path.join(dirpath, f), ROOT))
    for rel in sorted(set(paths)):
        fp = os.path.join(ROOT, rel)
        if os.path.isfile(fp):
            with open(fp, "rb") as fh:
                out[rel] = hashlib.sha256(fh.read()).hexdigest()
    return out


def main():
    failures = []

    # 3. Nothing generated is tracked.
    tracked = subprocess.run(["git", "ls-files"], cwd=ROOT,
                             stdout=subprocess.PIPE, text=True,
                             check=True).stdout.splitlines()
    gen_set = set(GENERATED)
    bad = [f for f in tracked
           if f in gen_set or f.startswith(tuple(GENERATED_DIRS))]
    if bad:
        failures.append(f"generated outputs tracked in git: {bad[:10]}"
                        f" ({len(bad)} total)")

    # 1+2. Build twice; outputs complete and byte-identical.
    run_build()
    first = hashes()
    missing = [f for f in GENERATED if f not in first]
    if missing:
        failures.append(f"build did not create: {missing}")
    run_build()
    second = hashes()
    if first != second:
        diff = sorted(k for k in set(first) | set(second)
                      if first.get(k) != second.get(k))
        failures.append(f"non-deterministic outputs: {diff[:10]}")

    # 4. Canonical widget verbatim exactly once.
    def read(rel):
        with open(os.path.join(ROOT, rel), "rb") as fh:
            return fh.read()
    boot = read("app/data/data-bootstrap.js")
    css = read("app/css/app.css")
    canon_js = read("site-tree/public_html/widgets/placard-widget.js")
    canon_css = read("site-tree/public_html/widgets/placard-widget.css")
    if boot.count(canon_js) != 1:
        failures.append("canonical placard-widget.js not verbatim "
                        "exactly once in data-bootstrap.js")
    if boot.count(b"window.SXPlacardWidget = {") != 1:
        failures.append("window.SXPlacardWidget defined != 1 time")
    if css.count(canon_css) != 1:
        failures.append("canonical placard-widget.css not verbatim "
                        "exactly once in app.css")

    if failures:
        for f in failures:
            print(f"[Freshness] FAIL: {f}")
        sys.exit(1)
    print(f"[Freshness] OK: build deterministic across two runs "
          f"({len(first)} generated files hashed), none tracked, "
          f"canonical widget verbatim exactly once.")


if __name__ == "__main__":
    main()
