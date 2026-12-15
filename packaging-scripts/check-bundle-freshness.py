#!/usr/bin/env python3
"""Bundle freshness check (2026-11-28).

Runs app/data/build-bundle.py, which regenerates every built output
(data-bootstrap.js, layout-editor.js, skin-loader.js,
view-nav.js, scene-sentinel.js, docs-skin.js, app.css incl. canonical widget styles) from its sources and prints
[Freshness] lines. This wrapper turns that into an exit code:

  exit 0 - every generated output was already up to date
  exit 1 - at least one output was STALE (the build has now fixed it;
           review the resulting diff before committing)

Note the check is also the fix: there is no read-only mode, because the
build's other sync steps (skins, css, html) are part of the same pass.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "app", "data", "build-bundle.py")

res = subprocess.run([sys.executable, BUILD], cwd=ROOT,
                     stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
sys.stdout.write(res.stdout)
if res.returncode != 0:
    print("[Freshness] build-bundle.py failed", file=sys.stderr)
    sys.exit(2)
stale = [ln for ln in res.stdout.splitlines() if "STALE -> FIXED" in ln]
if stale:
    print(f"[Freshness] {len(stale)} generated output(s) were stale; the build regenerated them.")
    sys.exit(1)
print("[Freshness] all generated outputs are fresh.")
