// Regression (2026-12-20_1752): Quick Start's stylesheet is external,
// the selector's inline script made the optimizer emit only
// quickstart.js, and the packager replaced the whole
// quickstart-assets folder with optimizer output — deleting
// quickstart.css, which the packaged page still links to.
// The packager must MERGE optimizer assets into the staged folder
// (gate, Quick Start, Companion alike), and the tar gate must fail
// if any packaged page links a local css/js the tar does not carry.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

const PY = `
import importlib.util, io, os, tarfile, tempfile
spec = importlib.util.spec_from_file_location(
    "package_deploy", "packaging-scripts/package-deploy.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

with tempfile.TemporaryDirectory() as td:
    # Staged folder carries an external stylesheet + a stale script;
    # optimizer emits only a fresh script (the 1752 shape).
    dest = os.path.join(td, "quickstart-assets")
    src = os.path.join(td, "optimizer", "quickstart-assets")
    os.makedirs(dest); os.makedirs(src)
    open(os.path.join(dest, "quickstart.css"), "w").write("css")
    open(os.path.join(dest, "quickstart.js"), "w").write("external();")
    open(os.path.join(src, "quickstart.js"), "w").write("inlineSelector();")
    mod.merge_optimizer_assets(src, dest)
    assert open(os.path.join(dest, "quickstart.css")).read() == "css", \\
        "merge deleted the external stylesheet"
    merged = open(os.path.join(dest, "quickstart.js")).read()
    assert "external();" in merged and "inlineSelector();" in merged, \\
        "same-name js must keep external code AND extracted inline code"
    # Merging again must not duplicate the extracted inline code.
    mod.merge_optimizer_assets(src, dest)
    merged = open(os.path.join(dest, "quickstart.js")).read()
    assert merged.count("inlineSelector();") == 1, merged
    # Missing optimizer folder leaves the staged folder untouched.
    mod.merge_optimizer_assets(os.path.join(td, "nope"), dest)
    assert open(os.path.join(dest, "quickstart.css")).read() == "css"

    # Linked-asset gate: missing css fails, present css/js passes.
    page = "capades.io/public_html/hosted/quickstart.html"
    html = ('<link href="quickstart-assets/quickstart.css?v=1">'
            '<script src="quickstart-assets/quickstart.js"></script>'
            '<script src="https://example.com/x.js"></script>')
    def make_tar(entries):
        path = os.path.join(td, "t.tar.gz")
        with tarfile.open(path, "w:gz") as tar:
            for name, body in entries.items():
                data = body.encode()
                info = tarfile.TarInfo(name); info.size = len(data)
                tar.addfile(info, io.BytesIO(data))
        return path
    missing = make_tar({page: html,
        "capades.io/public_html/hosted/quickstart-assets/quickstart.js": "js"})
    with tarfile.open(missing) as tar:
        try:
            mod._verify_linked_assets(tar, set(tar.getnames()), [page])
        except AssertionError as e:
            assert "quickstart.css" in str(e), str(e)
        else:
            raise SystemExit("gate passed with quickstart.css missing")
    complete = make_tar({page: html,
        "capades.io/public_html/hosted/quickstart-assets/quickstart.js": "js",
        "capades.io/public_html/hosted/quickstart-assets/quickstart.css": "css"})
    with tarfile.open(complete) as tar:
        mod._verify_linked_assets(tar, set(tar.getnames()), [page])
print("packager-asset-merge python checks ok")
`;

const { pythonBin } = require('./helpers/shared.cjs');

test('optimizer assets merge, never replace; linked-asset gate bites', () => {
  const out = execFileSync(pythonBin(), ['-c', PY], { encoding: 'utf8' });
  assert.match(out, /python checks ok/);
});

test('gate, Quick Start and Companion all merge (no folder rmtree)', () => {
  const src = readFileSync('packaging-scripts/package-deploy.py', 'utf8');
  assert.equal((src.match(/merge_optimizer_assets\(/g) || []).length, 4,
    'definition + gate + quickstart + companion call sites');
  for (const folder of ['gate-assets', 'quickstart-assets', 'guide-assets']) {
    assert.ok(!new RegExp(`rmtree\\([^)]*${folder}`).test(src),
      `${folder} must never be rmtree-replaced`);
  }
});
