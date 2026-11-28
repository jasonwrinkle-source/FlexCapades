"""Optimizer text helpers (split from sexcapades-5.0-optimize.py, 2026-11-28)."""
import base64
import hashlib
import os
import re
import sys


def _strip_leading_comments(text):
    """Strip leading whitespace and /* ... */ block comments, repeatedly.

    Identity-check helper only (2026-10-29, QR swap): the pinned qrcode
    1.5.4 bundle starts with an MIT license banner comment, so a decoded
    head no longer starts literally with "var QRCode=". Stripping leading
    comments before the startswith check restores identification WITHOUT
    touching the payload: callers still write the full decoded bytes
    verbatim, license banner included, to the packaged vendor file.
    An unterminated comment stops stripping (returns the remainder).
    """
    s = text
    while True:
        s = s.lstrip()
        if s.startswith("/*"):
            end = s.find("*/", 2)
            if end == -1:
                break
            s = s[end + 2:]
            continue
        break
    return s


def _stamp_asset_refs(html, assets_dir, build):
    """Append ?v=<build> to every generated JS/CSS asset reference in the
    shell (link/script tags pointing into <assets_dir>/). The service
    worker matches cached assets by exact URL, query string included, so
    a stamped reference can only ever be satisfied by its own build's
    file. Images are deliberately left unstamped (not code; the packager
    gate checks JS/CSS references only). Returns (html, count)."""
    ref_re = re.compile(
        r'((?:href|src)=")(' + re.escape(assets_dir) +
        r'/[^"]+?\.(?:js|css))(")')
    return ref_re.subn(
        lambda m: f"{m.group(1)}{m.group(2)}?v={build}{m.group(3)}", html)


