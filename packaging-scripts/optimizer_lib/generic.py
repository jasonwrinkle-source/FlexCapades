"""Optimizer generic profile (split from sexcapades-5.0-optimize.py, 2026-11-28).

The extract-everything profile used for gate / guide / quickstart pages.
"""
import base64
import hashlib
import os
import re
import sys

from .helpers import _strip_leading_comments


# ---------------------------------------------------------------------------
# Generic profile (gate / guide / quickstart) -- 2026-10-20.
#
# Jason's definition of deploy: EVERY artifact page goes through the
# optimizer into a split bundle, not just the app. These pages do not share
# the app's structure, so instead of the app's marker-based extraction this
# profile extracts whatever the page actually contains:
#   0. Strip build-history HTML comments (same rule as the app).
#   1. All <style> blocks -> <assets>/<page>.css; base64 images embedded in
#      the CSS (the gate repeats one ~635KB PNG background three times) are
#      decoded ONCE per unique payload -> <assets>/images/css-img-N.<ext>
#      and the url(...) references rewritten to match.
#   2. Base64 <img> tags -> <assets>/images/img-N.<ext> (document order).
#   3. Deferred data-URI scripts -> vendor files (content-sniffed names:
#      QRCode / data-bootstrap keep their canonical names).
#   4. __loadScriptOnce("data:...") lazy libraries -> vendor files, URLs
#      swapped (jsPDF / svg2pdf keep their canonical names).
#   5. Plain inline scripts -> <assets>/<page>.js, one deferred tag at the
#      first bundled block's position, document order preserved. Kept
#      inline: non-JS blocks (JSON), document.write users (defer changes
#      their semantics), and per-page before-paint scripts -- for the
#      guide, the age-verified bounce (it must run at parse time, exactly
#      like the app's age-gate script stays inline).
# ---------------------------------------------------------------------------

_IMG_EXT = {"jpeg": "jpg", "jpg": "jpg", "png": "png", "webp": "webp",
            "gif": "gif", "svg+xml": "svg", "x-icon": "ico"}


def _img_ext(mime_subtype):
    return _IMG_EXT.get(mime_subtype.lower(), re.sub(r"[^a-z0-9]", "", mime_subtype.lower()) or "bin")


def _extract_css_images(css, images_dir, report):
    """Decode data-URI images out of CSS text, deduped by payload hash.
    Returns the rewritten CSS. url() targets become images/<file>, relative
    to the CSS file's own directory (<assets>/)."""
    import hashlib
    pat = re.compile(
        r'url\(\s*(["\']?)data:image/([a-z+.-]+);base64,([A-Za-z0-9+/=]+)\1\s*\)')
    seen = {}
    order = []

    def repl(m):
        quote, subtype, b64 = m.group(1), m.group(2), m.group(3)
        key = hashlib.sha256(b64.encode()).hexdigest()
        if key not in seen:
            fname = f"css-img-{len(order) + 1}.{_img_ext(subtype)}"
            data = base64.b64decode(b64)
            with open(os.path.join(images_dir, fname), "wb") as fh:
                fh.write(data)
            seen[key] = fname
            order.append((fname, len(data) // 1024))
        return f'url({quote}images/{seen[key]}{quote})'

    new_css = pat.sub(repl, css)
    report["css_images"] = order
    report["css_images_deduped"] = len(pat.findall(css)) - len(order)
    return new_css


def optimize_generic(src, outdir, entry, assets_dir, page):
    with open(src, encoding="utf-8", errors="replace") as fh:
        html = fh.read()
    orig_len = len(html)
    assets_path = os.path.join(outdir, assets_dir)
    images_dir = os.path.join(assets_path, "images")
    vendor_dir = os.path.join(assets_path, "vendor")
    os.makedirs(images_dir, exist_ok=True)
    os.makedirs(vendor_dir, exist_ok=True)
    report = {"images": [], "vendor": [], "css_images": []}

    # --- 0. Strip build-history comments (same deploy-only rule as app).
    build_comment_re = re.compile(
        r'<!--\s*Build \d{4}-\d{2}-\d{2}_\d{4}\b.*?-->', re.S)
    report["build_comments_stripped"] = len(build_comment_re.findall(html))
    html = build_comment_re.sub("", html)

    # --- 1. Style blocks -> <page>.css (+ CSS-embedded image extraction)
    # NOTE (2026-10-25): same tag-name rule as the app profile — '<style-folder>'
    # inside a comment must not match as a style tag.
    styles = list(re.finditer(r"<style(?:\s[^>]*)?>(.*?)</style>", html, re.S))
    css_text = None
    if styles:
        first_start = styles[0].start()
        css_parts = []
        for sm in reversed(styles):
            css_parts.append(sm.group(1))
            html = html[:sm.start()] + html[sm.end():]
        css_parts.reverse()
        css_text = "\n".join(css_parts)
        css_text = _extract_css_images(css_text, images_dir, report)
        with open(os.path.join(assets_path, f"{page}.css"), "w",
                  encoding="utf-8") as fh:
            fh.write(css_text)
        html = (html[:first_start] +
                f'<link rel="stylesheet" href="{assets_dir}/{page}.css"/>' +
                html[first_start:])
        report["css_kb"] = len(css_text.encode("utf-8")) // 1024
        report["css_blocks"] = len(styles)

    # --- 2. Base64 <img> tags -> images/img-N.<ext> (document order)
    img_tags = list(re.finditer(
        r'<img\b[^>]*?src="data:image/([a-z+.-]+);base64,([A-Za-z0-9+/=]+)"[^>]*>',
        html))
    for i, tagm in enumerate(reversed(img_tags), start=1):
        idx = len(img_tags) - i + 1
        subtype, b64 = tagm.group(1), tagm.group(2)
        fname = f"img-{idx}.{_img_ext(subtype)}"
        data = base64.b64decode(b64)
        with open(os.path.join(images_dir, fname), "wb") as fh:
            fh.write(data)
        new_tag = tagm.group(0).replace(
            f'src="data:image/{subtype};base64,{b64}"',
            f'src="{assets_dir}/images/{fname}"')
        assert new_tag != tagm.group(0), "img src replacement failed"
        html = html[:tagm.start()] + new_tag + html[tagm.end():]
        report["images"].append((fname, len(data) // 1024))
    report["images"].reverse()

    # --- 3. Data-URI scripts -> vendor files (content-sniffed)
    # (2026-10-25 generic leftover rule: deferred OR NOT — a new embedded
    # script such as the player-music songbook mirror is non-deferred and
    # must not survive into the page to trip the leftover assertion.
    # The tag's defer attribute is preserved so execution order does
    # not change.)
    du = list(re.finditer(
        r'<script( defer="")? src="data:application/javascript;base64,'
        r'([A-Za-z0-9+/=]+)">', html))
    for i, dm in enumerate(reversed(du), start=1):
        raw = base64.b64decode(dm.group(2))
        text = raw.decode("utf-8", errors="replace")
        # Same comment-tolerant QR identity as the app profile (2026-10-29):
        # strip leading comments/whitespace for the CHECK only; the full
        # raw bytes (license banner included) are written verbatim below.
        if _strip_leading_comments(text).startswith("var QRCode="):
            rel = "vendor/qrcode.min.js"
        elif "__SEXCAPADES_DATA_READY" in text:
            rel = "data-bootstrap.js"
        elif "SX-SONGBOOK" in text:
            rel = "vendor/sx-songbook.js"
        else:
            rel = f"vendor/data-script-{len(du) - i + 1}.js"
        with open(os.path.join(assets_path, rel), "wb") as fh:
            fh.write(raw)
        defer = dm.group(1) or ""
        html = (html[:dm.start()] +
                f'<script{defer} src="{assets_dir}/{rel}"></script>' +
                html[dm.end():])
        report["vendor"].append((rel, len(raw) // 1024))
    report["vendor"].reverse()

    # --- 4. __loadScriptOnce("data:...") lazy libraries -> vendor files
    lazy = list(re.finditer(
        r'__loadScriptOnce\("data:application/javascript;base64,'
        r'([A-Za-z0-9+/=]+)"\)', html))
    for i, lm in enumerate(lazy, start=1):
        raw = base64.b64decode(lm.group(1))
        if b"jsPDF" in raw[:200]:
            rel = "vendor/jspdf.umd.min.js"
        elif b"svg2pdf" in raw[:200000].lower():
            rel = "vendor/svg2pdf.umd.min.js"
        else:
            rel = f"vendor/lazy-{i}.js"
        with open(os.path.join(assets_path, rel), "wb") as fh:
            fh.write(raw)
        html = html.replace(
            f'__loadScriptOnce("data:application/javascript;base64,{lm.group(1)}")',
            f'__loadScriptOnce("{assets_dir}/{rel}")')
        report["vendor"].append((rel, len(raw) // 1024))

    # --- 5. Bundle plain inline scripts -> <page>.js (deferred)
    # Keep inline: src'd tags, non-JS blocks, document.write users, and
    # per-page before-paint scripts (guide: the age-verified bounce).
    keep_markers = {
        "guide": ["sexcapades_age_verified"],
    }.get(page, [])
    blocks = []
    for sm in re.finditer(r"<script\b([^>]*)>(.*?)</script>", html, re.S):
        attrs, body = sm.group(1), sm.group(2)
        if "src=" in attrs:
            continue
        tm = re.search(r'type="([^"]*)"', attrs)
        if tm and tm.group(1) not in ("", "text/javascript", "module"):
            continue
        if not body.strip():
            continue
        if "document.write(" in body:
            continue
        if any(k in body for k in keep_markers):
            continue
        blocks.append(sm)
    js_text = None
    if blocks:
        first_start = blocks[0].start()
        parts = [b.group(2) for b in blocks]
        for b in reversed(blocks):
            html = html[:b.start()] + html[b.end():]
        js_text = "\n".join(
            f"/* ---- inline block {i + 1} (document order) ---- */\n{p}"
            for i, p in enumerate(parts))
        with open(os.path.join(assets_path, f"{page}.js"), "w",
                  encoding="utf-8") as fh:
            fh.write(js_text)
        html = (html[:first_start] +
                f'<script defer="" src="{assets_dir}/{page}.js"></script>' +
                html[first_start:])
        report["js_kb"] = len(js_text.encode("utf-8")) // 1024
        report["js_blocks"] = len(blocks)

    # --- final verification (generic) ---
    assert 'src="data:' not in html, "leftover data: src in HTML"
    assert "data:image/" not in html, "leftover data: image in HTML"
    if css_text is not None:
        assert "data:" not in css_text, "leftover data: URI in extracted CSS"

    with open(os.path.join(outdir, entry), "w", encoding="utf-8") as fh:
        fh.write(html)

    new_len = len(html.encode("utf-8"))
    print(f"input : {orig_len//1024} KB single file")
    print(f"output: {entry} {new_len//1024} KB")
    print(f"  build-history comments stripped: "
          f"{report['build_comments_stripped']}")
    if css_text is not None:
        print(f"  {assets_dir}/{page}.css  ({report['css_blocks']} blocks) "
              f"{report['css_kb']} KB")
        for fname, kb in report["css_images"]:
            print(f"  {assets_dir}/images/{fname:<22} {kb} KB (from CSS)")
        if report.get("css_images_deduped"):
            print(f"  (CSS image payloads deduped: "
                  f"{report['css_images_deduped']} duplicate(s) collapsed)")
    if js_text is not None:
        print(f"  {assets_dir}/{page}.js   ({report['js_blocks']} blocks) "
              f"{report['js_kb']} KB")
    for fname, kb in report["images"]:
        print(f"  {assets_dir}/images/{fname:<22} {kb} KB")
    for fname, kb in report["vendor"]:
        print(f"  {assets_dir}/{fname:<28} {kb} KB")
    print("All content/code checks passed.")


