#!/usr/bin/env python3
import os
import shutil

base_dir = os.path.dirname(__file__)
app_css_dir = os.path.join(base_dir, "../app/css/components")
app_css_out = os.path.join(base_dir, "../app/css/app.css")

target_app_assets = os.path.join(base_dir, "../site-tree/public_html/hosted/app-assets/app.css")
# Canonical widget styles (owner order 2026-12-15): single source on
# the library page; app.css carries those exact bytes verbatim.
widget_css = os.path.join(base_dir, "../site-tree/public_html/widgets/placard-widget.css")

if os.path.exists(app_css_dir):
    files = sorted([f for f in os.listdir(app_css_dir) if f.endswith(".css")])
    css_code = []
    for fn in files:
        with open(os.path.join(app_css_dir, fn), encoding="utf-8") as f:
            css_code.append(f"/* --- Component: {fn} --- */\n" + f.read())
    if not os.path.isfile(widget_css):
        raise SystemExit("[CSS] canonical widget styles missing: " + widget_css)
    with open(widget_css, encoding="utf-8") as f:
        css_code.append("/* --- Canonical widget library: site-tree/public_html/widgets/placard-widget.css (verbatim) --- */\n" + f.read())
    if css_code:
        # @charset must be the very first bytes: served text/css carries
        # no charset header, and without this the checkmark etc. render
        # as mojibake (Jason, 2026-12-17 picker "âœ“").
        full_css = '@charset "UTF-8";\n' + "\n".join(css_code)
        with open(app_css_out, "w", encoding="utf-8", newline="\n") as out:
            out.write(full_css)

if os.path.exists(os.path.dirname(target_app_assets)) and os.path.exists(app_css_out):
    shutil.copyfile(app_css_out, target_app_assets)

print("[CSS] Built and synced app.css successfully!")
