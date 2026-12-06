# Stale Pages Archive

The files in `archive-nov06-exports/` are historical artifact exports from Muse (2026-11-06).

**Canonical source of truth for pages:**
- **Age Gate:** `site-tree/public_html/hosted/gate.html` (symlinked as `app/gate.html`)
- **Capades Companion:** `site-tree/public_html/hosted/companion.html` (source `app/companion.html`; `guide.html` is a redirect stub)
- **Quickstart:** `site-tree/public_html/hosted/quickstart.html` (symlinked as `app/quickstart.html`)
- **Flyer:** `site-tree/public_html/hosted/flyer.html` (symlinked as `app/flyer.html`)
- **Sexcapades App:** `app/sexcapades-5.0.html` (symlinked into `site-tree/public_html/hosted/app.html`)

Packaging scripts (`package-deploy-all-5.0.sh` and `package-deploy-app-5.0.sh`) build directly from these canonical locations.
