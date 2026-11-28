#!/usr/bin/env python3
"""Build app/js/docs-skin.js from the hosted skin JSONs.

Thin entry (split 2026-11-28): the work lives in docs_skin_lib —
helpers.py (hot-list/BRR mirrors), catalog.py (catalog build),
emit.py (template + write). Run from the repo root, as build-bundle.py
does; the output path is relative, exactly as before.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from docs_skin_lib.catalog import build_catalog
from docs_skin_lib.emit import emit


if __name__ == "__main__":
    _catalog, catalog_json_str = build_catalog()
    emit(catalog_json_str)
