#!/usr/bin/env python3
"""Sexcapades 5.0 Unified Packaging & Deployment Engine.

Replaces the legacy package-deploy-all-5.0.sh and package-deploy-app-5.0.sh shell
scripts with a single, high-performance Python engine.

Key improvements:
- Zero filesystem traversal delays / shell timeout traps (no 'find ... -exec chmod').
- Fast, in-memory archive streaming via tarfile with custom TarInfo permissions filter.
- Stamping of ?v=<build>, SW cache name, and PWA manifests with full integrity verification.
- Supports both 'all' and 'app' modes.
- Supports optional direct deployment to Hostinger via streaming tarball over SSH.
"""

import argparse
import datetime
import gzip
import hashlib
import json
import os
import posixpath
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import zoneinfo

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OPTIMIZER = os.path.join(ROOT_DIR, "packaging-scripts", "sexcapades-5.0-optimize.py")
BUMP_SCRIPT = os.path.join(ROOT_DIR, "packaging-scripts", "bump-build.py")
STAMP_SCRIPT = os.path.join(ROOT_DIR, "packaging-scripts", "stamp-asset-versions.py")
BUILD_BUNDLE = os.path.join(ROOT_DIR, "app", "data", "build-bundle.py")
SKIN_CHECK = os.path.join(ROOT_DIR, "packaging-scripts", "check-skin-sync.py")
METAINDABA_SHELL_SYNC = os.path.join(
    ROOT_DIR, "packaging-scripts", "sync-metaindaba-shell.py")

# Keep in sync with _manifest_files in app/data/build-bundle.py.
# Lazy packs are NOT precached (2026-12-22 lazy-trigger audit):
# data-sentinel.js (~429KB gzip) downloaded on every install/update
# for users who never open a room. It runtime-caches on first room
# intent via the SW fetch handler, so repeat/offline room entry
# still works; only a first-ever offline room open pays.
# Fonts (2026-12-22 externalize): only the latin subsets precache via
# the SW manifest (every subset would undo unicode-range for installed
# users; the rest runtime-cache on first use), unstamped like images
# because app.css requests fonts/<name>.woff2 with no query and the SW
# cache-first match is exact-URL.
EXPECTED_MANIFEST_FILES = [
    "app.css",
    "app.js",
    "vendor/qrcode.min.js",
    "data-bootstrap.js",
    "unrated-map-template.js",
    "skin-catalog.js",
    "fonts/barlow-condensed-500-latin.woff2",
    "fonts/barlow-condensed-600-latin.woff2",
    "fonts/barlow-condensed-700-latin.woff2",
    "fonts/source-sans-3-200-900-latin.woff2",
    "images/guide-avatar.jpg",
    "images/hanky-chart.jpg",
    "images/avatar-1.jpg",
    "images/avatar-2.jpg",
    "images/avatar-3.jpg",
    "images/avatar-4.jpg",
    "images/avatar-5.jpg",
    "images/avatar-anon.webp",
    "images/avatar-eve.webp",
    "images/avatar-eve-portrait.webp",
    "images/img-13.webp",
    "images/img-14.webp",
    "images/deknotter-icon.webp",
]

# Generated outputs are untracked (2026-12-16): packaging runs the
# one build command (app/data/build-bundle.py) first and fails
# closed if generation fails or any primary output is missing.
# Staging copies the freshly generated files from disk; git tracking
# is irrelevant to the tar. --skip-bundle is only for a tree the
# build just ran in, and still verifies every primary output exists.
GENERATED_PRIMARY = [
    "app/data/data-bootstrap.js", "app/data/sex-tables.js",
    "app/data/data-features.js", "app/data/data-scribe.js",
    "app/data/data-importers.js", "app/data/data-sentinel.js",
    "app/data/data-talk.js", "app/data/data-deknotter.js",
    "app/data/data-export.js",
    "app/js/layout-editor.js", "app/js/skin-loader.js",
    "app/js/view-nav.js", "app/js/scene-sentinel.js",
    "app/js/docs-skin.js", "app/css/app.css",
    "app/sexcapades-5.0.html",
    "site-tree/public_html/hosted/data/skins/questcapades.json",
    "site-tree/public_html/hosted/js/docs-skin.js",
    # Slice C mirrors (2026-12-25): one representative per generated
    # mirror dir, so --skip-bundle on a tree that never built the
    # mirrors fails closed instead of shipping a tar without them.
    "site-tree/public_html/hosted/data/citations/sexcapades.json",
    "site-tree/public_html/hosted/images/avatar-anon.webp",
    "site-tree/public_html/hosted/assets/data/popularity.json",
    "site-tree/public_html/assets/vendor/svg2pdf.umd.min.js",
    "site-tree/public_html/hosted/assets/vendor/qrcode.min.js",
]


def verify_generated_outputs():
    missing = [f for f in GENERATED_PRIMARY
               if not os.path.isfile(os.path.join(ROOT_DIR, f))]
    if missing:
        raise RuntimeError(
            "Generated outputs missing (run python3 "
            f"app/data/build-bundle.py): {missing}")


SKIN_PREFIXES = [
    "sex", "flex", "polis", "fores", "chem", "aesth", "experi", "dharma",
    "matter", "philo", "praxi", "quanta", "simul", "tech", "theori", "voca", "nous",
    "dance", "quest", "fast", "bio", "lingua"
]


def run_command(cmd, cwd=ROOT_DIR):
    """Run a subprocess command and check return code."""
    res = subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed ({res.returncode}): {' '.join(cmd)}\n{res.stderr}\n{res.stdout}")
    return res.stdout


def merge_optimizer_assets(src_assets_dir, dest_assets_dir):
    """Merge optimizer output into the staged assets folder.

    NEVER replace the destination folder: a page's stylesheet (or any
    other asset) may be external in the site tree rather than inline
    in the page, in which case the optimizer emits no replacement
    for it and replacing the folder deletes the very file the
    packaged page links to (2026-12-20_1752: quickstart.css deleted
    when the selector's inline script made the optimizer emit only
    quickstart.js). Everything else staged survives.

    Same-name .js/.css collision: the staged file is the page's
    external script/style and the optimizer file is the page's
    extracted inline blocks under the same name (2026-12-20_1757:
    selector-only guide.js/quickstart.js overwriting the external
    guide.js/quickstart.js). Neither may replace the other, so the
    extracted inline code is appended to the external file, unless
    it is already contained in it. Other files overwrite as usual.
    """
    if not os.path.isdir(src_assets_dir):
        return
    for root, _dirs, files in os.walk(src_assets_dir):
        rel = os.path.relpath(root, src_assets_dir)
        dest_root = dest_assets_dir if rel == "." else os.path.join(
            dest_assets_dir, rel)
        os.makedirs(dest_root, exist_ok=True)
        for name in files:
            src_file = os.path.join(root, name)
            dest_file = os.path.join(dest_root, name)
            if (name.endswith((".js", ".css"))
                    and os.path.isfile(dest_file)
                    and os.path.getsize(dest_file) > 0):
                with open(src_file, encoding="utf-8") as f:
                    extracted = f.read()
                with open(dest_file, encoding="utf-8") as f:
                    external = f.read()
                if extracted.strip() and extracted.strip() not in external:
                    with open(dest_file, "w", encoding="utf-8") as f:
                        f.write(external.rstrip("\n") + "\n\n" + extracted)
                continue
            shutil.copy(src_file, dest_file)


def get_default_timestamp():
    try:
        tz = zoneinfo.ZoneInfo("America/Chicago")
        now = datetime.datetime.now(tz)
    except Exception:
        now = datetime.datetime.now()
    return now.strftime("%Y-%m-%d_%H%M")


def parse_build_marker(app_html_path):
    with open(app_html_path, "r", encoding="utf-8") as f:
        content = f.read()
    m = re.search(r'Version [0-9.]+ · Build (\d{4}-\d{2}-\d{2}_\d{4})', content)
    if not m:
        raise ValueError(f"Could not read build marker from {app_html_path}")
    return m.group(0), m.group(1)


def tar_filter_permissions(tarinfo):
    """Set standard permissions in-memory without recursive filesystem chmod."""
    if tarinfo.name.rstrip("/") == "capades.io/capades-data" and tarinfo.isdir():
        tarinfo.mode = 0o700
    elif tarinfo.name == "capades.io/capades-data/voice-tenants.example.json":
        tarinfo.mode = 0o600
    elif tarinfo.isdir():
        tarinfo.mode = 0o755
    elif tarinfo.name.endswith(".sh"):
        tarinfo.mode = 0o755
    else:
        tarinfo.mode = 0o644
    tarinfo.uid = 0
    tarinfo.gid = 0
    tarinfo.uname = "root"
    tarinfo.gname = "root"
    return tarinfo


def stage_app_assets(staged_hosted_dir, src_app_html, build_num):
    """Common logic for staging modular app assets into hosted/."""
    app_assets = os.path.join(staged_hosted_dir, "app-assets")
    os.makedirs(os.path.join(app_assets, "vendor"), exist_ok=True)
    os.makedirs(os.path.join(app_assets, "images"), exist_ok=True)

    dest_app_html = os.path.join(staged_hosted_dir, "app.html")
    with open(src_app_html, "r", encoding="utf-8") as f:
        html = f.read()

    # Rewrite relative references to /hosted/app-assets/
    html = html.replace('href="css/app.css"', 'href="/hosted/app-assets/app.css"')
    html = html.replace('href="data/', 'href="/hosted/app-assets/')
    html = html.replace('src="vendor/', 'src="/hosted/app-assets/vendor/')
    html = html.replace('src="data/', 'src="/hosted/app-assets/')
    html = html.replace('src="js/', 'src="/hosted/app-assets/')
    html = html.replace('src="images/', 'src="/hosted/app-assets/images/')

    with open(dest_app_html, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)

    # Stamp build markers on the staged app.html copy only so tracked
    # source HTML files stay clean unless --stamp-sources is requested.
    run_command([sys.executable, BUMP_SCRIPT, build_num, "release", dest_app_html])
    _, staged_build = parse_build_marker(dest_app_html)
    if staged_build != build_num:
        raise RuntimeError(
            f"Staged app.html build stamp mismatch: got {staged_build}, want {build_num}")

    # Stamp ?v= on all local assets
    run_command([sys.executable, STAMP_SCRIPT, build_num, dest_app_html])

    # Copy files
    shutil.copy(os.path.join(ROOT_DIR, "app", "css", "app.css"), os.path.join(app_assets, "app.css"))
    # External fonts: app.css references url(fonts/<name>.woff2)
    # relative to itself, so the whole fonts/ source dir stages
    # beside it (every subset, not only the precached latin ones).
    shutil.copytree(os.path.join(ROOT_DIR, "app", "css", "fonts"),
                    os.path.join(app_assets, "fonts"), dirs_exist_ok=True)
    for item in os.listdir(os.path.join(ROOT_DIR, "app", "vendor")):
        s = os.path.join(ROOT_DIR, "app", "vendor", item)
        if os.path.isfile(s):
            shutil.copy(s, os.path.join(app_assets, "vendor", item))

    for item in os.listdir(os.path.join(ROOT_DIR, "app", "data")):
        if item.endswith(".js"):
            shutil.copy(os.path.join(ROOT_DIR, "app", "data", item), os.path.join(app_assets, item))

    for item in os.listdir(os.path.join(ROOT_DIR, "app", "js")):
        if item.endswith(".js"):
            shutil.copy(os.path.join(ROOT_DIR, "app", "js", item), os.path.join(app_assets, item))

    for item in os.listdir(os.path.join(ROOT_DIR, "app", "images")):
        s = os.path.join(ROOT_DIR, "app", "images", item)
        d = os.path.join(app_assets, "images", item)
        if os.path.isfile(s):
            shutil.copy(s, d)
        elif os.path.isdir(s):
            shutil.copytree(s, d, dirs_exist_ok=True)

    # Also sync hosted/images/
    hosted_images = os.path.join(staged_hosted_dir, "images")
    os.makedirs(hosted_images, exist_ok=True)
    for item in os.listdir(os.path.join(ROOT_DIR, "app", "images")):
        s = os.path.join(ROOT_DIR, "app", "images", item)
        d = os.path.join(hosted_images, item)
        if os.path.isfile(s):
            shutil.copy(s, d)
        elif os.path.isdir(s):
            shutil.copytree(s, d, dirs_exist_ok=True)

    # Bundle app.js
    bundle_parts = ["view-nav.js", "layout-editor.js", "scene-sentinel.js"]
    bundled_code = []
    for bp in bundle_parts:
        with open(os.path.join(ROOT_DIR, "app", "js", bp), "r", encoding="utf-8") as f:
            bundled_code.append(f.read())
    with open(os.path.join(app_assets, "app.js"), "w", encoding="utf-8") as f:
        f.write("\n".join(bundled_code))

    # Version manifest
    manifest_data = {
        "build": build_num,
        "files": []
    }
    for asset in EXPECTED_MANIFEST_FILES:
        asset_path = os.path.join(app_assets, asset)
        if not os.path.isfile(asset_path):
            raise FileNotFoundError(f"Manifest asset missing from package: {asset}")
        as_type = ("image" if asset.startswith("images/")
                   else "font" if asset.startswith("fonts/")
                   else "style" if asset.endswith(".css") else "script")
        url = f"/hosted/app-assets/{asset}"
        if as_type not in ("image", "font"):
            url += f"?v={build_num}"
        manifest_data["files"].append({"url": url, "as": as_type})

    with open(os.path.join(app_assets, "version-manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest_data, f, indent=2)


def catalog_skin_prefixes():
    """Authoritative skin prefixes from app/js/skin-catalog.js.

    SKIN_PREFIXES above is only the 22 icon skins (manifests cover all catalog skins since 2026-12-25); the broker
    allowlist must cover every catalogued map (27), including Trip and
    Oikos, whose omission made the broker silently ignore them.
    """
    catalog = open(os.path.join(ROOT_DIR, "app", "js", "skin-catalog.js"),
                   encoding="utf-8").read()
    prefixes = re.findall(r'prefix: "([^"]+)"', catalog)
    if len(prefixes) != len(set(prefixes)) or len(prefixes) < 27:
        raise ValueError(f"Skin catalog prefixes look wrong: {prefixes}")
    return prefixes


def stage_broker(capades_dir, build_num):
    """Stage ai-keys broker and build-stamp its script URL.

    broker.js was loaded unversioned under a 7-day CDN max-age, so a
    fixed broker could stay invisible for a week. The stamped URL is a
    new cache key every build (and .htaccess serves stamped JS
    immutable), so hosting a package takes effect immediately.
    """
    broker_src = os.path.join(ROOT_DIR, "site-tree", "ai-keys.capades.io")
    broker_dest = os.path.join(capades_dir, "ai-keys")
    shutil.copytree(broker_src, broker_dest, symlinks=True)
    index_path = os.path.join(broker_dest, "index.html")
    with open(index_path, encoding="utf-8") as f:
        index = f.read()
    index = index.replace("__SX_CACHE__", build_num)
    if "__SX_CACHE__" in index or f'broker.js?v={build_num}' not in index:
        raise ValueError("Broker index.html cache stamp failed")
    with open(index_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(index)


def verify_broker(tar, build_num):
    """Gate: every catalog skin origin allowlisted, providers present,
    and broker.js loaded via the build-stamped (cache-busting) URL."""
    broker_js = tar.extractfile(
        "capades.io/public_html/ai-keys/broker.js").read().decode("utf-8")
    catalog = open(os.path.join(ROOT_DIR, "app", "js", "skin-catalog.js"),
                   encoding="utf-8").read()
    staged = set(re.findall(r'prefix: "([^"]+)"[^}]*staged: true', catalog))
    for prefix in catalog_skin_prefixes():
        origin = f'"https://{prefix}.capades.io"'
        if prefix in staged:
            # Nonpublic staging gate: staged skins stay out of the broker
            # allowlist until public release (Thana, 2026-12-26).
            if origin in broker_js:
                raise AssertionError(f"broker.js allowlists staged skin {origin}")
            continue
        if origin not in broker_js:
            raise AssertionError(f"broker.js allowlist lacks {origin}")
    for needle in ("'deepseek'", "'openrouter'", "'mistral'"):
        if needle not in broker_js:
            raise AssertionError(f"broker.js lacks {needle}")
    broker_index = tar.extractfile(
        "capades.io/public_html/ai-keys/index.html").read().decode("utf-8")
    if "__SX_CACHE__" in broker_index:
        raise AssertionError("Broker index.html carries literal __SX_CACHE__")
    if f'<script src="broker.js?v={build_num}"></script>' not in broker_index:
        raise AssertionError("Broker index.html lacks build-stamped broker.js URL")
    if '<script src="broker.js"></script>' in broker_index:
        raise AssertionError("Broker index.html loads unversioned broker.js")
    # Client side: the broker iframe URL must be build-keyed too, or a
    # cached broker document (stale allowlist) survives the deploy in
    # already-open tabs / HTTP cache (Trip, 2026-12-15).
    try:
        bundle = tar.extractfile(
            "capades.io/public_html/hosted/app-assets/data-features.js"
        ).read().decode("utf-8")
    except KeyError:
        bundle = ""
    if bundle:
        if 'SX_BROKER_ORIGIN + "/?v="' not in bundle:
            raise AssertionError(
                "Client broker frame URL is not cache-busted")
        if 'f.src = SX_BROKER_ORIGIN + "/";' in bundle:
            raise AssertionError(
                "Client loads bare broker root (stale-cache trap)")


def package_app(build_num, out_tar_path, src_app_html):
    """Build app-only deploy tarball."""
    print(f"=== Packaging Sexcapades 5.0 App Deploy (Build {build_num}) ===")
    with tempfile.TemporaryDirectory() as work_dir:
        staged_pkg = os.path.join(work_dir, "pkg")
        capades_dir = os.path.join(staged_pkg, "capades.io", "public_html")
        hosted_dir = os.path.join(capades_dir, "hosted")
        os.makedirs(hosted_dir, exist_ok=True)

        stage_app_assets(hosted_dir, src_app_html, build_num)
        stage_broker(capades_dir, build_num)

        # Service worker
        sw_src = os.path.join(ROOT_DIR, "site-tree", "public_html", "sw.js")
        with open(sw_src, "r", encoding="utf-8") as f:
            sw_content = f.read()
        sw_staged = os.path.join(capades_dir, "sw.js")
        with open(sw_staged, "w", encoding="utf-8") as f:
            f.write(sw_content.replace("__SX_CACHE__", build_num))

        create_tarball(staged_pkg, out_tar_path)
    verify_app_tarball(out_tar_path, build_num)


def package_all(build_num, out_tar_path, src_app_html):
    """Build full deploy-all tarball."""
    print(f"=== Packaging Sexcapades 5.0 Deploy-All (Build {build_num}) ===")
    static_src = os.path.join(ROOT_DIR, "site-tree", "public_html")
    with tempfile.TemporaryDirectory() as work_dir:
        staged_pkg = os.path.join(work_dir, "pkg")
        capades_dir = os.path.join(staged_pkg, "capades.io", "public_html")
        os.makedirs(os.path.join(staged_pkg, "capades.io"), exist_ok=True)

        print("1. Copying static site tree...")
        shutil.copytree(static_src, capades_dir, symlinks=True)

        # Remove *.db and qa/
        for root, dirs, files in os.walk(staged_pkg, topdown=False):
            for file in files:
                if file.endswith(".db"):
                    os.remove(os.path.join(root, file))
        qa_path = os.path.join(capades_dir, "qa")
        if os.path.exists(qa_path):
            shutil.rmtree(qa_path)

        print("2. Stamping service worker...")
        sw_staged = os.path.join(capades_dir, "sw.js")
        with open(sw_staged, "r", encoding="utf-8") as f:
            sw_content = f.read()
        with open(sw_staged, "w", encoding="utf-8") as f:
            f.write(sw_content.replace("__SX_CACHE__", build_num))

        print("2b. Stamping PWA manifests...")
        manifest_shared = os.path.join(capades_dir, "manifest.json")
        manifests_dir = os.path.join(capades_dir, "manifests")
        manifest_files = [manifest_shared] + [
            os.path.join(manifests_dir, f) for f in os.listdir(manifests_dir) if f.endswith(".json")
        ]
        expected_manifests = len(catalog_skin_prefixes())
        if len(manifest_files) - 1 != expected_manifests:
            raise ValueError(f"Expected {expected_manifests} per-skin manifests, found {len(manifest_files) - 1}")

        for m_path in manifest_files:
            with open(m_path, "r", encoding="utf-8") as f:
                content = f.read()
            content = content.replace("__SX_CACHE__", build_num)
            if "__SX_CACHE__" in content:
                raise ValueError(f"Manifest stamp failed in {m_path}")
            if f"v={build_num}" not in content:
                raise ValueError(f"Manifest lacks build-stamped icon URLs: {m_path}")
            with open(m_path, "w", encoding="utf-8") as f:
                f.write(content)

        print("2c. Stamping picker.html...")
        picker_staged = os.path.join(capades_dir, "picker.html")
        if os.path.isfile(picker_staged):
            with open(picker_staged, "r", encoding="utf-8") as f:
                picker_content = f.read()
            picker_content = picker_content.replace("__SX_CACHE__", build_num)
            if "__SX_CACHE__" in picker_content:
                raise ValueError(f"picker.html stamp failed in {picker_staged}")
            if f"v={build_num}" not in picker_content:
                raise ValueError(f"picker.html lacks build-stamped asset URL: {picker_staged}")
            with open(picker_staged, "w", encoding="utf-8") as f:
                f.write(picker_content)

        print("3. Staging and Bundling App...")
        hosted_dir = os.path.join(capades_dir, "hosted")
        app_html_dest = os.path.join(hosted_dir, "app.html")
        if os.path.exists(app_html_dest):
            os.remove(app_html_dest)
        app_assets = os.path.join(hosted_dir, "app-assets")
        if os.path.exists(app_assets):
            shutil.rmtree(app_assets)

        stage_app_assets(hosted_dir, src_app_html, build_num)

        print("5. Optimizing Gate...")
        gate_src = os.path.join(ROOT_DIR, "app", "gate.html")
        gate_export = gate_src if os.path.isfile(gate_src) else os.path.join(ROOT_DIR, "site-tree", "public_html", "hosted", "gate.html")
        gate_work = os.path.join(work_dir, "gate")
        run_command([sys.executable, OPTIMIZER, gate_export, gate_work, "gate.html", "gate-assets", "gate"])
        # app/gate.html references js/skin-catalog.js relative to app/;
        # hosted/gate.html must point at the carried app-assets copy
        # (same rewrite build-html.py applies to the site-tree page).
        with open(os.path.join(gate_work, "gate.html"), encoding="utf-8") as f:
            gate_html = f.read()
        gate_html = gate_html.replace(
            'src="js/skin-catalog.js"',
            'src="/hosted/app-assets/skin-catalog.js"')
        with open(os.path.join(hosted_dir, "gate.html"), "w", encoding="utf-8") as f:
            f.write(gate_html)
        merge_optimizer_assets(
            os.path.join(gate_work, "gate-assets"),
            os.path.join(hosted_dir, "gate-assets"))

        print("6. Optimizing Quickstart...")
        qs_export = os.path.join(ROOT_DIR, "site-tree", "public_html", "hosted", "quickstart.html")
        qs_work = os.path.join(work_dir, "qs")
        run_command([sys.executable, OPTIMIZER, qs_export, qs_work, "quickstart.html", "quickstart-assets", "quickstart"])
        shutil.copy(os.path.join(qs_work, "quickstart.html"), os.path.join(hosted_dir, "quickstart.html"))
        merge_optimizer_assets(
            os.path.join(qs_work, "quickstart-assets"),
            os.path.join(hosted_dir, "quickstart-assets"))

        print("7. Optimizing Companion...")
        guide_src = os.path.join(ROOT_DIR, "app", "companion.html")
        guide_export = guide_src if os.path.isfile(guide_src) else os.path.join(ROOT_DIR, "site-tree", "public_html", "hosted", "companion.html")
        guide_work = os.path.join(work_dir, "guide")
        run_command([sys.executable, OPTIMIZER, guide_export, guide_work, "companion.html", "guide-assets", "guide"])
        shutil.copy(os.path.join(guide_work, "companion.html"), os.path.join(hosted_dir, "companion.html"))
        # Legacy route: guide.html is a redirect stub to companion.html.
        stub_src = os.path.join(ROOT_DIR, "app", "guide.html")
        if os.path.isfile(stub_src):
            shutil.copy(stub_src, os.path.join(hosted_dir, "guide.html"))
        merge_optimizer_assets(
            os.path.join(guide_work, "guide-assets"),
            os.path.join(hosted_dir, "guide-assets"))

        print("7b. Stamping staged Gate, Quickstart, and Companion build markers...")
        run_command([
            sys.executable, BUMP_SCRIPT, build_num, "release",
            os.path.join(hosted_dir, "gate.html"),
            os.path.join(hosted_dir, "quickstart.html"),
            os.path.join(hosted_dir, "companion.html"),
        ])

        print("8. Bundling release pipeline scripts...")
        pipeline_dir = os.path.join(staged_pkg, "capades.io", "pipeline")
        os.makedirs(pipeline_dir, exist_ok=True)
        site_pipeline = os.path.join(ROOT_DIR, "site-tree", "pipeline")
        if os.path.isdir(site_pipeline):
            for item in os.listdir(site_pipeline):
                s = os.path.join(site_pipeline, item)
                d = os.path.join(pipeline_dir, item)
                if os.path.isdir(s):
                    shutil.copytree(s, d, dirs_exist_ok=True)
                else:
                    shutil.copy(s, d)
        shutil.copy(OPTIMIZER, pipeline_dir)
        p_app_sh = os.path.join(ROOT_DIR, "packaging-scripts", "package-deploy-app-5.0.sh")
        if os.path.isfile(p_app_sh):
            shutil.copy(p_app_sh, pipeline_dir)
        handover = os.path.join(ROOT_DIR, "sexcapades-site-handover.md")
        if os.path.isfile(handover):
            shutil.copy(handover, pipeline_dir)

        print("8b. Staging Indaba subdomain tree...")
        # indaba.capades.io docroot is capades.io/public_html/indaba
        # (Hostinger subdomain folder inside the main docroot) — proven
        # live 2026-12-14: capades.io/indaba/ serves the same index.html
        # as indaba.capades.io/, and build 1722 staging a sibling
        # indaba.capades.io/public_html tree changed nothing live
        # (skins.html kept 403ing; its on-server copy is unreadable).
        # Stage the tree inside public_html/indaba so extraction in
        # ~/domains overwrites it with 644 files.
        indaba_src = os.path.join(ROOT_DIR, "site-tree", "indaba.capades.io")
        indaba_dest = os.path.join(
            staged_pkg, "capades.io", "public_html", "indaba")
        shutil.copytree(indaba_src, indaba_dest, symlinks=True)
        # Sync MetaIndaba shell questions on the staged copy so tracked
        # site-tree/indaba.capades.io/data/metaindabacapades.json stays untouched.
        out = run_command([
            sys.executable, METAINDABA_SHELL_SYNC,
            "--out", os.path.join(indaba_dest, "data", "metaindabacapades.json"),
        ])
        print("    " + out.strip().splitlines()[-1] if out.strip() else "    [MetaIndabaShell] OK")

        print("8c. Staging AI key broker tree...")
        # ai-keys.capades.io docroot is capades.io/public_html/ai-keys
        # (Hostinger subdomain folder inside the main docroot, same as
        # indaba; proven live 2026-12-02 when broker.js was copied to
        # ~/domains/capades.io/public_html/ai-keys/broker.js). Until
        # 2026-12-15 deploy-all never carried the broker, so broker
        # updates silently never reached the server.
        stage_broker(capades_dir, build_num)

        print("8d. Staging private LiveKit config template (no secrets)...")
        voice_template_src = os.path.join(
            ROOT_DIR, "site-tree", "capades-data",
            "voice-tenants.example.json")
        voice_template_dest_dir = os.path.join(
            staged_pkg, "capades.io", "capades-data")
        os.makedirs(voice_template_dest_dir, exist_ok=True)
        shutil.copy(voice_template_src, os.path.join(
            voice_template_dest_dir, "voice-tenants.example.json"))

        print("9. Creating tarball with memory permissions filter...")
        create_tarball(staged_pkg, out_tar_path)

    verify_all_tarball(out_tar_path, build_num)


def create_tarball(staged_dir, out_tar_path):
    """Archive directory into .tar.gz applying tar_filter_permissions."""
    with tarfile.open(out_tar_path, "w:gz") as tar:
        tar.add(
            os.path.join(staged_dir, "capades.io"),
            arcname="capades.io",
            filter=tar_filter_permissions
        )


def _verify_app_html_assets(app_html, build_num):
    """Verify hosted/app.html rewrote every relative asset ref and stamped ?v=<build_num>."""
    unrewritten = re.findall(r'(?:src|href)="(?:data|js|css|vendor|images)/[^"]+"', app_html)
    if unrewritten:
        raise AssertionError(f"Unrewritten relative asset ref(s) in app.html: {unrewritten}")
    expected_preload = f'href="/hosted/app-assets/data-bootstrap.js?v={build_num}"'
    if expected_preload not in app_html:
        raise AssertionError(f"app.html lacks rewritten/stamped boot preload: {expected_preload}")
    refs = re.findall(r'"(/hosted/app-assets/[^"]+)"', app_html)
    for ref in refs:
        if ref.endswith(".js") or ref.endswith(".css"):
            raise AssertionError(f"Unstamped app-assets ref in app.html: {ref}")
        if ("?v=" in ref) and (not ref.endswith(f"?v={build_num}")):
            raise AssertionError(f"Wrong build stamp in app.html ref: {ref}")


def _verify_linked_assets(tar, names, page_paths):
    """Every local .css/.js a packaged page links to must be in the tar.

    Catches asset-folder replacement deleting an externally-linked
    stylesheet the optimizer never emitted (2026-12-20_1752
    quickstart.css), and any other dangling local css/js reference
    on the gate / Quick Start / Companion pages. External URLs and
    template placeholders are skipped; ?v= stamps and #fragments are
    stripped before resolving against the page's tar directory
    (absolute refs resolve against capades.io/public_html).
    """
    for page_path in page_paths:
        html = tar.extractfile(page_path).read().decode("utf-8")
        for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
            if ref.startswith(("http://", "https://", "//", "data:")):
                continue
            if "${" in ref or "{{" in ref:
                continue
            clean = ref.split("?", 1)[0].split("#", 1)[0]
            if not clean.endswith((".css", ".js")):
                continue
            if clean.startswith("/"):
                resolved = posixpath.normpath(
                    "capades.io/public_html" + clean)
            else:
                resolved = posixpath.normpath(posixpath.join(
                    posixpath.dirname(page_path), clean))
            if resolved not in names:
                raise AssertionError(
                    f"{page_path} links missing asset {ref} "
                    f"(resolved {resolved})")


def _verify_canonical_widget(tar, names, canonical_js=None, canonical_css=None):
    """Single-source gate (owner order 2026-12-15): the app bundle and
    app.css must carry the library page's placard-widget bytes
    verbatim, and the deleted widget-pack duplicate must stay gone."""
    if "capades.io/public_html/hosted/app-assets/widget-pack.js" in names:
        raise AssertionError("widget-pack.js duplicate resurfaced in tarball")
    boot = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/data-bootstrap.js").read()
    app_css = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/app.css").read()
    if canonical_js is None:
        canonical_js = tar.extractfile(
            "capades.io/public_html/widgets/placard-widget.js").read()
    if canonical_css is None:
        canonical_css = tar.extractfile(
            "capades.io/public_html/widgets/placard-widget.css").read()
    if canonical_js not in boot:
        raise AssertionError("data-bootstrap.js lacks canonical placard-widget.js verbatim")
    if canonical_css not in app_css:
        raise AssertionError("app.css lacks canonical placard-widget.css verbatim")


def _verify_app_css_fonts(tar, names):
    """External-fonts gate (2026-12-22): packaged app.css carries no
    embedded data:font URI, and every url(fonts/...) it references
    resolves to a file in the tar beside it — a missing subset would
    silently fall back to a system font for those glyphs."""
    app_css = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/app.css").read().decode("utf-8")
    if "data:font" in app_css:
        raise AssertionError("app.css still carries an embedded data:font URI")
    font_refs = sorted(set(re.findall(r"url\(fonts/([^)]+)\)", app_css)))
    if not font_refs:
        raise AssertionError("app.css references no external fonts")
    for font_name in font_refs:
        resolved = ("capades.io/public_html/hosted/app-assets/fonts/"
                    + font_name)
        if resolved not in names:
            raise AssertionError(
                f"app.css references missing font {font_name} "
                f"(resolved {resolved})")


def _verify_generated_mirrors(names):
    """Slice C gate (2026-12-25): the generated hosted mirrors ship
    complete. Every source file must appear in the tar under its
    hosted path, the legacy vendor files must be present, and the
    retired vendor aliases must never resurface."""
    def source_files(rel_dir):
        base = os.path.join(ROOT_DIR, rel_dir)
        out = []
        for dirpath, _dirs, files in os.walk(base):
            for f in files:
                out.append(os.path.relpath(os.path.join(dirpath, f), base))
        return sorted(out)

    checks = [
        ("app/data/citations",
         "capades.io/public_html/hosted/data/citations/"),
        ("app/images",
         "capades.io/public_html/hosted/images/"),
        ("site-tree/public_html/assets/data",
         "capades.io/public_html/hosted/assets/data/"),
    ]
    for src_dir, tar_prefix in checks:
        for rel in source_files(src_dir):
            if tar_prefix + rel.replace(os.sep, "/") not in names:
                raise AssertionError(
                    f"generated mirror missing from tar: {tar_prefix}{rel} "
                    f"(source {src_dir}/{rel})")
    for req in ("capades.io/public_html/assets/vendor/jspdf.umd.min.js",
                "capades.io/public_html/assets/vendor/svg2pdf.umd.min.js",
                "capades.io/public_html/hosted/assets/vendor/jspdf.umd.min.js",
                "capades.io/public_html/hosted/assets/vendor/svg2pdf.umd.min.js",
                "capades.io/public_html/hosted/assets/vendor/qrcode.min.js"):
        if req not in names:
            raise AssertionError(f"legacy vendor file missing from tar: {req}")
    for retired in ("capades.io/public_html/assets/vendor/html2canvas.min.js",
                    "capades.io/public_html/assets/vendor/qrcode-local.js",
                    "capades.io/public_html/hosted/assets/vendor/html2canvas.min.js",
                    "capades.io/public_html/hosted/assets/vendor/qrcode-local.js",
                    "capades.io/public_html/hosted/assets/qrcode.bundle.js"):
        if retired in names:
            raise AssertionError(f"retired vendor alias resurfaced: {retired}")


BOOTSTRAP_GZIP_WARN = 800_000
BOOTSTRAP_GZIP_MAX = 820_000


def verify_pack_sizes(tar):
    """Gate (2026-12-23, build 2203): keep initial boot pack
    data-bootstrap.js under the gzip budget so first-load speed
    never regresses silently."""
    member = "capades.io/public_html/hosted/app-assets/data-bootstrap.js"
    raw = tar.extractfile(member).read()
    gz_size = len(gzip.compress(raw, compresslevel=6))
    print(f"  pack size: data-bootstrap.js {len(raw):,} B raw / {gz_size:,} B gzip")
    if gz_size > BOOTSTRAP_GZIP_MAX:
        raise AssertionError(
            f"data-bootstrap.js gzip size {gz_size:,} B exceeds "
            f"BOOTSTRAP_GZIP_MAX ({BOOTSTRAP_GZIP_MAX:,} B)")
    if gz_size > BOOTSTRAP_GZIP_WARN:
        print(f"  WARNING: data-bootstrap.js gzip size {gz_size:,} B "
              f"exceeds BOOTSTRAP_GZIP_WARN ({BOOTSTRAP_GZIP_WARN:,} B)")


def verify_talk_pipeline(tar, app_html):
    """Regression gate (2026-12-17; Talk-only 2026-12-18; flowbar
    and selector numbers retired 2026-12-19): the unnumbered,
    sectioned view selector (Stager, Session, then Setter and
    Scribe under "Optional preparation") must survive merges and
    packaging, the flowbar and duplicate
    Start/Join doors must stay gone, and classic layout stays
    retired. Verify packaged bytes, not just source files.
    Boot lazy packs (2026-12-20) moved the room modules into the
    lazy data-sentinel.js pack, so the room needles (and the retired
    surfaces) are checked there too, not only in the bootstrap."""
    boot = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/data-bootstrap.js"
    ).read().decode("utf-8")
    sentinel_pack = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/data-sentinel.js"
    ).read().decode("utf-8")
    for needle in ("06d5-talk-ui", "sxTalkUi", "VIEW_SECTIONS",
                   "Optional preparation", "Map & Rate", "Utility",
                   "Stager", "Setter", "Scribe", "Session",
                   "No room yet. Start or join in Stager."):
        if (needle not in boot and needle not in app_html
                and needle not in sentinel_pack):
            raise AssertionError(
                f"Selector regression: packaged app lacks {needle}")
    for retired in ("Scene flow", "0 \u00b7 Stager", "1 \u00b7 Setter",
                    "2 \u00b7 Scribe", "3 \u00b7 Sentinel",
                    "Try Talk layout", "Back to classic",
                    "Continue to Scribe", "Continue to Room",
                    "sx-pipeline", "data-pipeline",
                    "data-room-shell", "data-room-join-open"):
        if retired in boot or retired in app_html or retired in sentinel_pack:
            raise AssertionError(
                f"Retired surface resurfaced in packaged app: {retired}")
    app_css = tar.extractfile(
        "capades.io/public_html/hosted/app-assets/app.css"
    ).read().decode("utf-8")
    if "body.sx-talk-mode" not in app_css:
        raise AssertionError("Selector regression: app.css lacks body.sx-talk-mode")
    if ".sx-pipeline" in app_css:
        raise AssertionError("Retired flowbar CSS resurfaced in app.css")

def _php_unescaped_quote(text):
    """First place a PHP string ends right before a bare word
    character (the shape an unescaped apostrophe inside a
    single-quoted string leaves), or None. Tracks line/block
    comments, single/double quotes and heredocs; a valid string
    is always followed by an operator, punctuation or whitespace."""
    i, n, state = 0, len(text), None
    while i < n:
        c = text[i]
        if state is None:
            if text.startswith("/*", i):
                state = "block"
                i += 2
                continue
            if text.startswith("//", i) or c == "#":
                j = text.find("\n", i)
                i = n if j < 0 else j
                continue
            if text.startswith("<<<", i):
                m = re.match(r"<<<['\"]?([A-Za-z_][A-Za-z0-9_]*)['\"]?",
                             text[i:])
                if m:
                    j = text.find("\n", i)
                    if j < 0:
                        return "unterminated heredoc"
                    end = re.search(r"(?m)^[ \t]*" + re.escape(m.group(1))
                                    + r"\b", text[j:])
                    if not end:
                        return "unterminated heredoc"
                    i = j + end.end()
                    continue
            if c in "'\"":
                state = c
            i += 1
        elif state == "block":
            if text.startswith("*/", i):
                state = None
                i += 2
                continue
            i += 1
        else:
            if c == "\\":
                i += 2
                continue
            if c == state:
                nxt = text[i + 1] if i + 1 < n else ""
                if nxt.isalnum() or nxt == "_":
                    line = text.count("\n", 0, i) + 1
                    return (f"line {line}: string ends "
                            f"{text[max(0, i - 25):i + 1]!r} then bare "
                            f"{nxt!r}")
                state = None
            i += 1
    return f"unterminated {state}" if state else None


def verify_mcp(tar, names):
    """Gate (2026-12-16): the MCP widget server ships in deploy-all
    from the canonical site tree — endpoint, shared OAuth/room
    library, host room endpoints, routes — and never carries secrets:
    the legacy bearer token and all state live server-side in
    capades.io/mcp-private/, outside the docroot and outside git."""
    required = [
        "capades.io/public_html/mcp-server/mcp.php",
        "capades.io/public_html/mcp-server/lib.php",
        "capades.io/public_html/mcp-server/lib-oauth.php",
        "capades.io/public_html/mcp-server/lib-rooms.php",
        "capades.io/public_html/mcp-server/lib-rooms-setup.php",
        "capades.io/public_html/mcp-server/lib-rooms-sync.php",
        "capades.io/public_html/mcp-server/lib-rooms-host.php",
        "capades.io/public_html/mcp-server/mcp-helpers-lib.php",
        "capades.io/public_html/mcp-server/mcp-room-tools-lib.php",
        "capades.io/public_html/mcp-server/mcp-record-tools-lib.php",
        "capades.io/public_html/mcp-server/lib-ratings.php",
        "capades.io/public_html/mcp-server/tool-registry.php",
        "capades.io/public_html/mcp-server/tool-schema.php",
        "capades.io/public_html/mcp-server/interactions.php",
        "capades.io/public_html/mcp-server/room.php",
        "capades.io/public_html/mcp-server/index.html",
        "capades.io/public_html/mcp-server/.htaccess",
    ]
    for req in required:
        if req not in names:
            raise AssertionError(f"Missing MCP entry: {req}")
    for name in names:
        if "mcp-private" in name:
            raise AssertionError(f"Tarball carries private MCP state: {name}")
        if name in ("capades.io/public_html/mcp-server/config.php",):
            raise AssertionError(f"Tarball carries MCP config/secrets: {name}")
    # Phase 2 slices A+D: endpoint source spans mcp.php plus the
    # tool-schema/tool-registry files, and the library spans lib.php
    # plus its oauth/rooms/ratings seams; needles read them as one.
    def _mcp_text(name):
        return tar.extractfile(
            f"capades.io/public_html/mcp-server/{name}").read().decode("utf-8")
    mcp_php = "\n".join(_mcp_text(n) for n in
                         ("mcp.php", "mcp-helpers-lib.php", "mcp-room-tools-lib.php",
                          "mcp-record-tools-lib.php", "tool-schema.php",
                          "tool-registry.php"))
    for needle in ("export_receipt", "bind_room", "room_status",
                   "securitySchemes", "mcp/www_authenticate",
                   "oauth-protected-resource", "$eagerAuth", "case 'oauth':",
                   "capades.read",
                   "capades.write", "cap_require_adult_room_binding",
                   "age-gated adult room"):
        if needle not in mcp_php:
            raise AssertionError(f"mcp.php/tool-schema/tool-registry lacks {needle}")
    lib_main = _mcp_text("lib.php")
    lib_php = "\n".join([lib_main] + [_mcp_text(n) for n in
                         ("lib-oauth.php", "lib-rooms.php", "lib-rooms-setup.php",
                          "lib-rooms-sync.php", "lib-rooms-host.php",
                          "lib-ratings.php")])
    # Every module lib.php requires must ship: a missing require is a
    # load-time fatal that 500s the whole MCP endpoint (2026-12-21).
    for mod in re.findall(r"require_once __DIR__ \. '/([a-z0-9-]+\.php)'",
                          lib_main):
        entry = f"capades.io/public_html/mcp-server/{mod}"
        if entry not in names:
            raise AssertionError(f"Missing MCP module lib.php requires: {entry}")
    # Same for the endpoint chain: mcp.php requires tool-registry.php,
    # which requires tool-schema.php (plain require in mcp.php).
    for src in ("mcp.php", "tool-registry.php", "lib-rooms.php"):
        for mod in re.findall(
                r"require(?:_once)? __DIR__ \. '/([a-z0-9-]+\.php)'",
                _mcp_text(src)):
            entry = f"capades.io/public_html/mcp-server/{mod}"
            if entry not in names:
                raise AssertionError(
                    f"Missing MCP module {src} requires: {entry}")
    # PHP 8 rejects unparenthesized nested ternaries and unescaped
    # apostrophes at parse time (info.php 2026-12-21, mcp.php
    # 2026-12-27). Scan and lint EVERY shipped .php file in the
    # tarball (mcp-server, hosted/api, and any other PHP), not only
    # mcp-server/ (P4 refactor, 2026-12-27).
    php_bin = shutil.which("php")
    for name in names:
        if name.endswith(".php"):
            text = tar.extractfile(name).read().decode("utf-8")
            if re.search(r":\s*\$[A-Za-z_][A-Za-z0-9_]*\s*===?[^?;]*\?",
                         text):
                raise AssertionError(
                    f"Unparenthesized nested ternary in {name}")
            bad = _php_unescaped_quote(text)
            if bad:
                raise AssertionError(
                    f"Unescaped quote in PHP string in {name}: {bad}")
            if php_bin:
                with tempfile.NamedTemporaryFile(
                        "w", suffix=".php", delete=False,
                        encoding="utf-8") as tf:
                    tf.write(text)
                    tf_path = tf.name
                try:
                    lint = subprocess.run(
                        [php_bin, "-l", tf_path],
                        capture_output=True, text=True)
                finally:
                    os.unlink(tf_path)
                if lint.returncode != 0:
                    raise AssertionError(
                        f"php -l failed for {name}: "
                        f"{(lint.stdout + lint.stderr).strip()[:300]}")
    for needle in ("https://capades.io/mcp", "code_challenge",
                   "refresh_token", "client_id_metadata_document_supported",
                   "profile_uuid", "host_secret", "bind_secret",
                   "age_gate_attested_18_plus", "age_gate_required"):
        if needle not in lib_php:
            raise AssertionError(f"mcp/lib.php seams lack {needle}")
    if "cap_store_decode_file" not in lib_php or ".bak" not in lib_php:
        raise AssertionError("private store backup/restore missing (deploy wipe guard)")
    if "sexcapades is held out" in mcp_php or "sexcapades is held out" in lib_php:
        raise AssertionError("Sex MCP holdout wording remains; adult-room gate expected")
    for label, text in (("mcp.php+schema/registry", mcp_php),
                        ("mcp-server/lib.php+seams", lib_php)):
        if re.search(r"Bearer (?![a-z_]+=)[A-Za-z0-9_\-]{24,}", text):
            raise AssertionError(f"{label} appears to embed a bearer token")
    # Library/schema modules are never web-readable (Phase 2 A+D).
    mcp_ht = _mcp_text(".htaccess")
    for mod in ("lib-oauth", "lib-rooms", "lib-rooms-setup",
                "lib-rooms-sync", "lib-rooms-host", "lib-ratings",
                "mcp-helpers-lib", "mcp-room-tools-lib",
                "mcp-record-tools-lib", "tool-registry", "tool-schema"):
        if mod not in mcp_ht:
            raise AssertionError(f"mcp-server/.htaccess does not deny {mod}.php")
    # Bare /mcp must reach mcp.php, not mod_dir's slash redirect to the
    # human /mcp/ index (2026-12-23 live break). Round 3 (Jason ruled
    # option 1): folder renamed mcp/ -> mcp-server/ so /mcp is not a
    # directory; DirectorySlash rounds 1-2 did not stop it live.
    if any(n.startswith("capades.io/public_html/mcp/") for n in names):
        raise AssertionError("tar still carries old public_html/mcp/ folder")
    if "THE_REQUEST" not in mcp_ht or "/mcp-server/" not in mcp_ht:
        raise AssertionError("mcp-server/.htaccess lacks direct-access guard")
    root_ht = tar.extractfile(
        "capades.io/public_html/.htaccess").read().decode("utf-8")
    for needle in ("^mcp$", "^mcp/$", "^mcp/oauth/?$",
                   "/mcp-server/mcp.php", "/mcp-server/index.html",
                   "oauth-protected-resource",
                   "oauth-authorization-server", "(?:oauth/)?"):

        if needle not in root_ht:
            raise AssertionError(f"root .htaccess lacks MCP route {needle}")


def verify_songbook(tar, names, app_html):
    """Gate (2026-12-19, Jason, reversing 2026-12-17): clicking
    YoBiche's avatar plays the verse in-app, so app.html must load
    the player; the avatar keeps its /songbook/ href as no-JS
    fallback. Standalone songbook page still ships seven tracks."""
    page = "capades.io/public_html/songbook/index.html"
    if page not in names:
        raise AssertionError(f"Missing songbook page: {page}")
    sb = tar.extractfile(page).read().decode("utf-8")
    if sb.count("<audio ") != 7:
        raise AssertionError("songbook page must carry the seven existing tracks")
    for needle in ("a room where a conversation can see itself",
                   "The Shape We Make", "requestIdleCallback",
                   'preload="none"', "https://flex.capades.io/"):
        if needle not in sb:
            raise AssertionError(f"songbook page lacks {needle}")
    if 'href="/songbook/"' not in app_html:
        raise AssertionError("app.html avatar lacks plain /songbook/ link")
    for needle in ("avatar-music.js", "sx-songbook.js", "Play the verse"):
        if needle not in app_html:
            raise AssertionError(f"app.html lacks avatar music player: {needle}")
    qs = tar.extractfile(
        "capades.io/public_html/hosted/quickstart.html").read().decode("utf-8")
    if "A room that remembers" not in qs or 'href="/songbook/"' not in qs:
        raise AssertionError("quickstart lacks room-that-remembers lead / songbook link")
    comp = tar.extractfile(
        "capades.io/public_html/hosted/companion.html").read().decode("utf-8")
    if "A room that remembers" not in comp or 'href="/songbook/"' not in comp:
        raise AssertionError("companion lacks room-that-remembers lead / songbook link")

def verify_app_tarball(tar_path, build_num):
    print("Verifying app tarball...")
    with tarfile.open(tar_path, "r:gz") as tar:
        names = set(tar.getnames())
        required = [
            "capades.io/public_html/hosted/app.html",
            "capades.io/public_html/hosted/app-assets/app.js",
            "capades.io/public_html/hosted/app-assets/unrated-map-template.js",
            "capades.io/public_html/hosted/app-assets/data-bootstrap.js",
            "capades.io/public_html/hosted/app-assets/version-manifest.json",
            "capades.io/public_html/sw.js",
        ]
        for req in required:
            if req not in names:
                raise AssertionError(f"Missing required entry: {req}")

        for name in names:
            if name.endswith(".db"):
                raise AssertionError(f"Tarball contains .db files: {name}")
            if name == "capades.io/app.html":
                raise AssertionError("Stray capades.io/app.html")
            if name == "capades.io/index.html":
                raise AssertionError("Stray capades.io/index.html")

        # Check app.html build marker
        f_app = tar.extractfile("capades.io/public_html/hosted/app.html")
        app_html = f_app.read().decode("utf-8")
        if f"Build {build_num}" not in app_html:
            raise AssertionError(f"app.html lacks expected build marker Build {build_num}")

        # Broker: every catalog origin allowlisted + cache-stamped script
        verify_broker(tar, build_num)

        # Check version manifest
        f_man = tar.extractfile("capades.io/public_html/hosted/app-assets/version-manifest.json")
        man = json.loads(f_man.read().decode("utf-8"))
        if man["build"] != build_num or len(man["files"]) != len(EXPECTED_MANIFEST_FILES):
            raise AssertionError(f"version-manifest.json invalid: {man}")

        # Check sw.js cache name
        f_sw = tar.extractfile("capades.io/public_html/sw.js")
        sw_text = f_sw.read().decode("utf-8")
        if f"sexcapades-v{build_num}" not in sw_text:
            raise AssertionError(f"sw.js lacks sexcapades-v{build_num}")

        # Check asset references in app.html
        _verify_app_html_assets(app_html, build_num)

        with open(os.path.join(ROOT_DIR, "site-tree/public_html/widgets/placard-widget.js"), "rb") as fh:
            _cjs = fh.read()
        with open(os.path.join(ROOT_DIR, "site-tree/public_html/widgets/placard-widget.css"), "rb") as fh:
            _ccss = fh.read()
        _verify_canonical_widget(tar, names, _cjs, _ccss)
        _verify_app_css_fonts(tar, names)
        verify_pack_sizes(tar)
        verify_talk_pipeline(tar, app_html)

    print("All verification gates passed for app package.")


def verify_all_tarball(tar_path, build_num):
    print("Verifying deploy-all tarball...")
    with tarfile.open(tar_path, "r:gz") as tar:
        names = set(tar.getnames())
        required = [
            "capades.io/public_html/.htaccess",
            "capades.io/public_html/index.html",
            "capades.io/public_html/404.html",
            "capades.io/public_html/sitemap.xml",
            "capades.io/public_html/sw.js",
            "capades.io/public_html/hosted/app.html",
            "capades.io/public_html/hosted/app-assets/app.js",
            "capades.io/public_html/hosted/app-assets/data-bootstrap.js",
            "capades.io/public_html/hosted/app-assets/version-manifest.json",
            "capades.io/public_html/hosted/gate.html",
            "capades.io/public_html/hosted/gate-assets/gate.css",
            "capades.io/public_html/hosted/gate-assets/gate.js",
            "capades.io/public_html/hosted/quickstart.html",
            "capades.io/public_html/hosted/quickstart-assets/quickstart.css",
            "capades.io/public_html/hosted/quickstart-assets/quickstart.js",
            "capades.io/public_html/hosted/companion.html",
            "capades.io/public_html/hosted/guide.html",
            "capades.io/public_html/hosted/guide-assets/guide.js",
            "capades.io/public_html/hosted/flyer.html",
            "capades.io/public_html/widgets/index.html",
            "capades.io/public_html/widgets/all.html",
            "capades.io/public_html/widgets/placard-widget.js",
            "capades.io/public_html/widgets/placard-widget.css",
            "capades.io/public_html/widgets/character-mortality.html",
            "capades.io/public_html/widgets/placard.html",
            "capades.io/public_html/indaba/index.html",
            "capades.io/public_html/indaba/skins.html",
            "capades.io/public_html/indaba/app.js",
            "capades.io/public_html/indaba/style.css",
            "capades.io/public_html/ai-keys/index.html",
            "capades.io/public_html/ai-keys/broker.js",
        ]
        for req in required:
            if req not in names:
                raise AssertionError(f"Missing required entry: {req}")

        skins_mode = tar.getmember(
            "capades.io/public_html/indaba/skins.html").mode
        if skins_mode != 0o644:
            raise AssertionError(
                f"indaba/skins.html mode {oct(skins_mode)}, want 0o644")

        for name in names:
            if name.startswith("indaba.capades.io/"):
                raise AssertionError(
                    "Sibling indaba.capades.io tree: docroot is "
                    "capades.io/public_html/indaba")
            if name == "capades.io/.htaccess":
                raise AssertionError(".htaccess at domain root")
            if name.endswith(".db"):
                raise AssertionError(f"Tarball contains .db files: {name}")
            if name == "capades.io/app.html":
                raise AssertionError("Stray capades.io/app.html")
            if name == "capades.io/index.html":
                raise AssertionError("Stray capades.io/index.html")

        # Check app.html build marker and asset references
        f_app = tar.extractfile("capades.io/public_html/hosted/app.html")
        app_html = f_app.read().decode("utf-8")
        if f"Build {build_num}" not in app_html:
            raise AssertionError(f"app.html lacks expected build marker Build {build_num}")
        if f'content="{build_num}" name="sexcapades-build"' not in app_html:
            raise AssertionError(f"app.html lacks sexcapades-build meta for {build_num}")
        _verify_app_html_assets(app_html, build_num)

        # Check version manifest
        f_man = tar.extractfile("capades.io/public_html/hosted/app-assets/version-manifest.json")
        man = json.loads(f_man.read().decode("utf-8"))
        if man["build"] != build_num or len(man["files"]) != len(EXPECTED_MANIFEST_FILES):
            raise AssertionError(f"version-manifest.json invalid: {man}")

        _verify_canonical_widget(tar, names)
        _verify_app_css_fonts(tar, names)
        _verify_generated_mirrors(names)
        verify_pack_sizes(tar)
        verify_talk_pipeline(tar, app_html)

        # Broker: every catalog origin allowlisted + cache-stamped script
        verify_broker(tar, build_num)

        # MCP widget server: canonical tree present, no secrets aboard
        verify_mcp(tar, names)

        # Private LiveKit config: template outside public_html only;
        # the real tenant file and its secrets never ship.
        voice_template = "capades.io/capades-data/voice-tenants.example.json"
        if voice_template not in names:
            raise AssertionError("Missing LiveKit config template outside public_html")
        if "capades.io/capades-data/voice-tenants.json" in names:
            raise AssertionError("Tarball carries real LiveKit tenant config")
        for private_voice in ("capades.io/capades-data/voice-master.key",
                              "capades.io/capades-data/voice_lane.db"):
            if private_voice in names:
                raise AssertionError(f"Tarball carries private voice file {private_voice}")
        if tar.getmember("capades.io/capades-data").mode != 0o700:
            raise AssertionError("capades-data dir mode must be 700")
        if tar.getmember(voice_template).mode != 0o600:
            raise AssertionError("LiveKit template mode must be 600")
        template_text = tar.extractfile(voice_template).read().decode("utf-8")
        if "REPLACE_WITH_LIVEKIT_API_SECRET" not in template_text:
            raise AssertionError("LiveKit template must carry placeholders only")
        voice_entry = tar.extractfile(
            "capades.io/public_html/hosted/api/voice-token.php").read().decode("utf-8")
        for mod in re.findall(
                r"require(?:_once)? __DIR__ \. '/([a-z0-9-]+\.php)'",
                voice_entry):
            entry = f"capades.io/public_html/hosted/api/{mod}"
            if entry not in names:
                raise AssertionError(
                    f"Missing hosted/api module voice-token.php requires: {entry}")
        voice_php = "".join(tar.extractfile(
            "capades.io/public_html/hosted/api/" + _vf).read().decode("utf-8")
            for _vf in ("voice-token.php", "voice-token-lib.php",
                        "voice-typed-asks-lib.php",
                        "voice-token-store-lib.php",
                        "voice-token-session-actions-lib.php",
                        "voice-token-facilitator-actions-lib.php",
                        "voice-token-private-actions-lib.php"))
        for needle in ("canonicalDataDir", "legacyDataDir",
                       "tenantConfigReady", "voice-tenants.json",
                       "tenant_setup", "aes-256-gcm", "host_voice_key"):
            if needle not in voice_php:
                raise AssertionError(f"voice-token.php lacks {needle}")

        # Songbook demotion: own page, plain link, intro leads
        verify_songbook(tar, names, app_html)

        # Check .htaccess no-cache rule
        f_ht = tar.extractfile("capades.io/public_html/.htaccess")
        if "version-manifest" not in f_ht.read().decode("utf-8"):
            raise AssertionError(".htaccess lacks version-manifest rule")

        # Check sw.js
        f_sw = tar.extractfile("capades.io/public_html/sw.js")
        sw_text = f_sw.read().decode("utf-8")
        if f"sexcapades-v{build_num}" not in sw_text:
            raise AssertionError(f"sw.js lacks sexcapades-v{build_num}")
        if f"/icons/skins/flex-512.png?v={build_num}" not in sw_text or \
           f"/icons/skins/flex-192.png?v={build_num}" not in sw_text:
            raise AssertionError("sw.js precache lacks stamped flex icon URLs")

        # Check manifests count and stamping
        skin_manifests = [n for n in names if re.match(r"^capades\.io/public_html/manifests/.*\.json$", n)]
        if len(skin_manifests) != len(catalog_skin_prefixes()):
            raise AssertionError(f"Per-skin manifest count {len(skin_manifests)} != {len(catalog_skin_prefixes())}")
        for sm in skin_manifests:
            sm_txt = tar.extractfile(sm).read().decode("utf-8")
            if "__SX_CACHE__" in sm_txt:
                raise AssertionError(f"Manifest carries literal __SX_CACHE__: {sm}")
            if f"v={build_num}" not in sm_txt:
                raise AssertionError(f"Manifest lacks build-stamped icon URLs: {sm}")

        # Check shared manifest
        f_sm = tar.extractfile("capades.io/public_html/manifest.json")
        sm_txt = f_sm.read().decode("utf-8")
        if "/icons/skins/flex-512.png" not in sm_txt or "/icons/icon-512.png" in sm_txt or "__SX_CACHE__" in sm_txt:
            raise AssertionError("Shared manifest invalid or carries old/unstamped paths")

        # Check per-skin icons (22 skins * 2 = 44)
        for p in SKIN_PREFIXES:
            for s in ("192", "512"):
                icon_path = f"capades.io/public_html/icons/skins/{p}-{s}.png"
                if icon_path not in names:
                    raise AssertionError(f"Missing per-skin icon: {icon_path}")

        # Check gate, Companion, quickstart contents
        gate_js = tar.extractfile("capades.io/public_html/hosted/gate-assets/gate.js").read().decode("utf-8")
        if "getReturnDestination" not in gate_js:
            raise AssertionError("gate.js lacks getReturnDestination")

        guide_js = tar.extractfile("capades.io/public_html/hosted/guide-assets/guide.js").read().decode("utf-8")
        if "showGuidePage" not in guide_js:
            raise AssertionError("guide.js lacks showGuidePage")

        gate_html = tar.extractfile("capades.io/public_html/hosted/gate.html").read().decode("utf-8")
        if f"Build {build_num}" not in gate_html:
            raise AssertionError(f"gate.html lacks expected build marker Build {build_num}")

        qs_html = tar.extractfile("capades.io/public_html/hosted/quickstart.html").read().decode("utf-8")
        if "#app/scan" not in qs_html:
            raise AssertionError("quickstart.html lost #app/scan")
        if f"Build {build_num}" not in qs_html:
            raise AssertionError(f"quickstart.html lacks expected build marker Build {build_num}")

        guide_html = tar.extractfile("capades.io/public_html/hosted/companion.html").read().decode("utf-8")
        if "sexcapades_age_verified" not in guide_html:
            raise AssertionError("companion.html lost sexcapades_age_verified check")
        if f"Build {build_num}" not in guide_html:
            raise AssertionError(f"companion.html lacks expected build marker Build {build_num}")

        # Linked-asset gate: no packaged page may link a css/js the
        # tar does not carry (asset-merge regression guard).
        _verify_linked_assets(tar, names, [
            "capades.io/public_html/hosted/gate.html",
            "capades.io/public_html/hosted/quickstart.html",
            "capades.io/public_html/hosted/companion.html",
        ])

        # Check picker.html stamping
        if "capades.io/public_html/picker.html" not in names:
            raise AssertionError("Missing required entry: capades.io/public_html/picker.html")
        picker_html = tar.extractfile("capades.io/public_html/picker.html").read().decode("utf-8")
        if "__SX_CACHE__" in picker_html:
            raise AssertionError("picker.html carries literal __SX_CACHE__")
        if f"v={build_num}" not in picker_html:
            raise AssertionError("picker.html lacks build-stamped asset URL")

    print("All 16 verification gates passed for deploy-all package.")


def deploy_to_hostinger(tar_path):
    print(f"Deploying {tar_path} to Hostinger...")
    cmd = ["ssh", "hostinger", "cd ~/domains && tar -xzf -"]
    with open(tar_path, "rb") as f:
        res = subprocess.run(cmd, stdin=f, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Deploy failed ({res.returncode}):\n{res.stderr}\n{res.stdout}")
    print("Deployment successfully streamed to Hostinger!")


def main():
    parser = argparse.ArgumentParser(description="Sexcapades 5.0 Unified Packaging & Deployment")
    parser.add_argument("--mode", choices=["all", "app"], default="all", help="Package mode (all or app)")
    parser.add_argument("--timestamp", "-t", default=None, help="Build timestamp (default: America/Chicago now)")
    parser.add_argument("--src", default=os.path.join(ROOT_DIR, "app", "sexcapades-5.0.html"), help="Source app HTML")
    parser.add_argument("--deploy", action="store_true", help="Stream tarball to Hostinger via SSH")
    parser.add_argument("--skip-bundle", action="store_true", help="Skip running build-bundle.py")
    parser.add_argument("--skip-skin-check", "--skip-skin-sync", dest="skip_skin_check",
                        action="store_true",
                        help="Explicitly skip the cross-repo skin sync check; "
                             "recorded as SKIN-SYNC SKIPPED in output and deploy record")
    parser.add_argument("--skins-repo", default=None,
                        help="Path to the capades-skins checkout for the skin-sync "
                             "gate (or set CAPADES_SKINS_REPO); gate fails loudly "
                             "if no sibling checkout can be found")
    parser.add_argument("--stamp-sources", action="store_true",
                        help="Also mutate tracked source HTML files in-place via "
                             "bump-build.py (default: stamp staged copies only so "
                             "git working tree stays clean)")
    args = parser.parse_args()

    ts = args.timestamp or get_default_timestamp()
    outdir = os.path.join(ROOT_DIR, "deploy-output")
    os.makedirs(outdir, exist_ok=True)
    tar_name = f"deploy-{args.mode}-v6.0-{ts}-optimized.tar.gz"
    out_tar_path = os.path.join(outdir, tar_name)

    if not args.skip_bundle:
        print("1. Running build-bundle.py (the one build command)...")
        run_command([sys.executable, BUILD_BUNDLE])
    else:
        print("1. --skip-bundle: verifying generated outputs exist...")
    verify_generated_outputs()

    # Skin-sync gate (fail-loud, 2026-12-20): a missing capades-skins
    # sibling checkout fails the package instead of silently skipping the
    # cross-repo side. The only way past it is an explicit skip, recorded
    # prominently in the output and the deploy record.
    skin_sync_status = "passed"
    skip_skin = args.skip_skin_check or os.environ.get("SKIP_SKIN_SYNC") == "1"
    if skip_skin:
        skin_sync_status = "SKIN-SYNC SKIPPED (explicit --skip-skin-sync)"
        print("\n" + "=" * 72)
        print("!! SKIN-SYNC SKIPPED — cross-repo skin check NOT run for this package.")
        print("!! FlexCapades skins were NOT verified against capades-skins.")
        print("=" * 72 + "\n")
    else:
        print("1.5. Checking skin sync across repos (check-skin-sync.py)...")
        cmd = [sys.executable, SKIN_CHECK]
        if args.skins_repo:
            cmd += ["--skins-repo", args.skins_repo]
        out = run_command(cmd)
        print("    " + out.strip().splitlines()[-1] if out.strip() else "    [SkinSync] OK")

    if args.stamp_sources:
        # Legacy in-place mode: sync MetaIndaba shell and bump tracked HTML sources.
        print("1.6. Syncing MetaIndaba shell questions from the app skin (in-place)...")
        out = run_command([sys.executable, METAINDABA_SHELL_SYNC])
        print("    " + out.strip().splitlines()[-1] if out.strip() else "    [MetaIndabaShell] OK")

        print(f"2. Bumping build in tracked sources to timestamp: {ts}...")
        run_command([sys.executable, BUMP_SCRIPT, ts])
        _, build_num = parse_build_marker(args.src)
    else:
        if not re.match(r"^\d{4}-\d{2}-\d{2}_\d{4}$", ts):
            raise ValueError(
                f"Invalid build timestamp {ts!r}; expected YYYY-MM-DD_HHMM")
        build_num = ts
        print(f"2. Staging-only build stamp: {build_num} (tracked sources left untouched)")

    print(f"Target Build Number: {build_num}")

    if args.mode == "app":
        package_app(build_num, out_tar_path, args.src)
    else:
        package_all(build_num, out_tar_path, args.src)

    tar_bytes = open(out_tar_path, "rb").read()
    md5 = hashlib.md5(tar_bytes).hexdigest()
    size_mb = os.path.getsize(out_tar_path) / (1024 * 1024)
    if skin_sync_status != "passed":
        print("\n" + "=" * 72)
        print(f"!! {skin_sync_status} — this package is NOT skin-sync verified.")
        print("=" * 72)
    print(f"\nPackage generated: {out_tar_path}")
    print(f"Skin-sync: {skin_sync_status}")
    print(f"Size: {size_mb:.2f} MB")
    print(f"MD5: {md5}")
    # Deploy record (2026-12-16): generated outputs are untracked, so
    # the durable record of a deploy is the build marker plus tar
    # checksums and the version manifest, not committed bundles.
    # This replaces the stamped-outputs commit for generated files
    # (D019 conflict flagged in AGENTS.md / DECISIONS.md).
    with tarfile.open(out_tar_path, "r:gz") as tar:
        manifest = json.loads(tar.extractfile(
            "capades.io/public_html/hosted/app-assets/version-manifest.json"
        ).read().decode("utf-8"))
    record = {
        "build": build_num, "mode": args.mode, "tar": tar_name,
        "md5": md5, "sha256": hashlib.sha256(tar_bytes).hexdigest(),
        "size_bytes": len(tar_bytes), "version_manifest": manifest,
        "skin_sync": skin_sync_status,
    }
    record_path = out_tar_path + ".record.json"
    with open(record_path, "w", encoding="utf-8") as rf:
        json.dump(record, rf, indent=2)
        rf.write("\n")
    print(f"Deploy record: {record_path}")

    if args.deploy:
        deploy_to_hostinger(out_tar_path)


if __name__ == "__main__":
    main()
