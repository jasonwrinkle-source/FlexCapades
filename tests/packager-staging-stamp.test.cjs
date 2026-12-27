// P2 regression guard (2026-12-27):
// 1. Default packaging stamps build IDs on staged copies only, leaving
//    tracked source HTML files byte-identical (unless --stamp-sources).
// 2. build-bundle.py gates the ~46 MB duplicate public_html/qa/ mirror
//    behind --with-qa / CAPADES_BUILD_QA=1, while package-deploy-qa.sh
//    passes --with-qa.
// 3. sexcapades-playwright-fleet/node_modules stays untracked in git.
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { pythonBin } = require('./helpers/shared.cjs');

const PY_STAGE_CHECK = `
import hashlib, importlib.util, json, os, shutil, tempfile

spec = importlib.util.spec_from_file_location(
    "package_deploy", "packaging-scripts/package-deploy.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

with tempfile.TemporaryDirectory() as td:
    # Synthetic source HTML carrying an older build marker + local asset refs.
    src_html = os.path.join(td, "source-app.html")
    orig_body = (
        '<!doctype html><html><head>'
        '<meta content="2026-01-01_0001" name="sexcapades-build"/>'
        '<meta content="release-6.0-0101-0001" name="sexcapades-build-tag"/>'
        '<!-- BUILD-MANIFEST {"build": "2026-01-01_0001", "version": "6.0", "channel": "release"} -->'
        '<link rel="stylesheet" href="css/app.css"/>'
        '<link rel="preload" as="script" href="data/data-bootstrap.js"/>'
        '<script defer src="data/data-bootstrap.js"></script>'
        '<script defer src="js/view-nav.js"></script>'
        '<script defer src="vendor/qrcode.min.js"></script>'
        '</head><body>'
        '<span class="app-about-version">Version 6.0 · Build 2026-01-01_0001</span>'
        '</body></html>\\n'
    )
    with open(src_html, "w", encoding="utf-8", newline="\\n") as fh:
        fh.write(orig_body)
    before_sha = hashlib.sha256(open(src_html, "rb").read()).hexdigest()

    staged_hosted = os.path.join(td, "hosted")
    os.makedirs(staged_hosted)
    target_build = "2099-12-31_2359"
    mod.stage_app_assets(staged_hosted, src_html, target_build)

    # Source HTML must be byte-for-byte untouched.
    after_sha = hashlib.sha256(open(src_html, "rb").read()).hexdigest()
    assert before_sha == after_sha, "stage_app_assets mutated source HTML!"

    # Staged HTML must carry the new build stamp and ?v= asset stamps.
    staged_html = open(os.path.join(staged_hosted, "app.html"), encoding="utf-8").read()
    assert f'content="{target_build}" name="sexcapades-build"' in staged_html
    assert 'content="release-6.0-1231-2359" name="sexcapades-build-tag"' in staged_html
    assert f'Version 6.0 · Build {target_build}' in staged_html
    assert f'/hosted/app-assets/data-bootstrap.js?v={target_build}' in staged_html
    assert "2026-01-01_0001" not in staged_html

    # Version manifest must also match target_build.
    man = json.loads(open(os.path.join(staged_hosted, "app-assets", "version-manifest.json"), encoding="utf-8").read())
    assert man["build"] == target_build

    # Staged Gate/Quickstart/Companion stamping via bump-build.py leaves originals untouched.
    gate_copy = os.path.join(td, "gate.html")
    qs_copy = os.path.join(td, "quickstart.html")
    comp_copy = os.path.join(td, "companion.html")
    shutil.copyfile("app/gate.html", gate_copy)
    shutil.copyfile("site-tree/public_html/hosted/quickstart.html", qs_copy)
    shutil.copyfile("app/companion.html", comp_copy)
    mod.run_command([mod.sys.executable, mod.BUMP_SCRIPT, target_build, "release", gate_copy, qs_copy, comp_copy])
    for p in (gate_copy, qs_copy, comp_copy):
        txt = open(p, encoding="utf-8").read()
        assert f"Build {target_build}" in txt, f"{p} not stamped"

print("packager-staging-stamp ok")
`;

test('stage_app_assets and staged companion stamping leave source HTML byte-identical', () => {
  const out = execFileSync(pythonBin(), ['-c', PY_STAGE_CHECK], { encoding: 'utf8' });
  assert.match(out, /packager-staging-stamp ok/);
});

test('package-deploy.py defaults to staging-only stamping (in-place requires --stamp-sources)', () => {
  const src = readFileSync('packaging-scripts/package-deploy.py', 'utf8');
  assert.match(src, /--stamp-sources/);
  assert.match(src, /if args\.stamp_sources:/);
  assert.match(src, /Staging-only build stamp:/);
  assert.match(src, /METAINDABA_SHELL_SYNC,\s*"--out"/);
});

test('build-bundle.py gates qa/ mirror behind --with-qa / CAPADES_BUILD_QA=1', () => {
  const build = readFileSync('app/data/build-bundle.py', 'utf8');
  assert.match(build, /--with-qa/);
  assert.match(build, /CAPADES_BUILD_QA/);
  assert.match(build, /if BUILD_QA:/);
  const qaSh = readFileSync('packaging-scripts/package-deploy-qa.sh', 'utf8');
  assert.match(qaSh, /build-bundle\.py"\s+--with-qa/);
});

test('sexcapades-playwright-fleet/node_modules is not tracked in git', () => {
  const tracked = execFileSync(
    'git', ['ls-files', 'sexcapades-playwright-fleet/node_modules'],
    { encoding: 'utf8' }
  ).trim();
  assert.equal(tracked, '', 'node_modules files must not be tracked in git');
});
