#!/usr/bin/env python3
"""Cross-repo skin sync check (2026-11-28).

Every skin JSON lives in up to four places:
  A  capades-skins repo (sibling clone, ../capades-skins) — research source
  B  Sexcapades-Web/app/data/skins — app source of truth
  C  Sexcapades-Web/site-tree/public_html/hosted/data/skins — build copy of B
  D  Sexcapades-Web/site-tree/public_html/qa/data/skins — build copy of B

C and D are regenerated from B by build-bundle.py, so B vs C/D drift means a
stale build. A vs B drift is the dangerous one: the two repos are edited by
different lanes and nothing else watches them (the 3 Quanta question fields
present in B but missing in A, found 2026-11-28, are the proof case).

Exit 0 when every skin agrees everywhere it exists; exit 1 with a per-skin
report otherwise. Differences are summarized by top-level key and topic
field so the owning lane can judge direction — this script never copies
anything.

Fail-loud rule (2026-12-20): if the capades-skins sibling checkout (place A)
cannot be found, this gate FAILS (exit 2) instead of silently skipping the
cross-repo side — a gate that passes vacuously is worse than no gate, and
deploy packages built from worktrees with no sibling checkout did exactly
that. Point it at a checkout with --skins-repo PATH or CAPADES_SKINS_REPO.
The only way past a missing sibling is an explicit --skip-skin-sync flag
(or SKIP_SKIN_SYNC=1), which prints a SKIN-SYNC SKIPPED banner so the skip
is recorded in the build output, never silent.
"""
import argparse
import glob
import subprocess
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B_DIR = os.path.join(ROOT, "app", "data", "skins")
PLACES = {
    "B app/data/skins": B_DIR,
    "C hosted": os.path.join(ROOT, "site-tree", "public_html", "hosted", "data", "skins"),
    "D qa": os.path.join(ROOT, "site-tree", "public_html", "qa", "data", "skins"),
}

def _looks_like_skins_repo(d):
    """A capades-skins checkout has the skin JSONs at its top level."""
    return bool(d) and os.path.isfile(os.path.join(d, "flexcapades.json"))

def locate_skins_repo(explicit=None):
    """Find the capades-skins checkout, or return None.

    Order: explicit --skins-repo / CAPADES_SKINS_REPO, then the classic
    sibling clone (../capades-skins), then builder worktree layouts
    (capades-skins* beside this worktree or one level up, e.g.
    ~/workspace/scratch/wt-*/ paired with ~/workspace/scratch/capades-skins*),
    then the standing clone at ~/workspace/capades-skins. The path actually
    used is printed by main() so a stale clone is visible, not silent.
    """
    env = os.environ.get("CAPADES_SKINS_REPO")
    # An explicit path that is wrong must fail loudly, never fall through
    # to some other checkout the caller did not mean.
    for given in (explicit, env):
        if given:
            given = os.path.abspath(os.path.expanduser(given))
            return given if _looks_like_skins_repo(given) else None
    candidates = []
    parent = os.path.dirname(ROOT)
    grandparent = os.path.dirname(parent)
    candidates.append(os.path.join(parent, "capades-skins"))
    for base in (parent, grandparent):
        candidates.extend(sorted(glob.glob(os.path.join(base, "capades-skins*"))))
    candidates.append(os.path.expanduser(os.path.join("~", "workspace", "capades-skins")))
    seen = set()
    found = []
    for c in candidates:
        c = os.path.abspath(os.path.expanduser(c))
        if c in seen or c == ROOT:
            continue
        seen.add(c)
        if _looks_like_skins_repo(c):
            found.append(c)
    if not found:
        return None
    # Prefer a checkout sitting exactly on its origin/main over a stale
    # clone/worktree (2026-12-20: a stale scratch checkout shadowed the
    # paired origin worktree and reported phantom drift). Explicit paths
    # above are always honoured as given.
    def freshness(c):
        try:
            head = subprocess.run(["git", "-C", c, "rev-parse", "HEAD"],
                                  capture_output=True, text=True, timeout=10)
            origin = subprocess.run(["git", "-C", c, "rev-parse", "origin/main"],
                                    capture_output=True, text=True, timeout=10)
            if head.returncode == 0 and origin.returncode == 0:
                return 0 if head.stdout.strip() == origin.stdout.strip() else 1
        except Exception:
            pass
        return 2
    return min(found, key=freshness)

SKIP_BANNER = (
    "\n" + "=" * 72 + "\n"
    "!! SKIN-SYNC SKIPPED — cross-repo skin check NOT run.\n"
    "!! This package was built without verifying FlexCapades skins against\n"
    "!! capades-skins. The skip was explicit (--skip-skin-sync / SKIP_SKIN_SYNC=1).\n"
    + "=" * 72 + "\n"
)

def load(d, name):
    p = os.path.join(d, name)
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def topic_map(skin):
    out = {}
    for cat in skin.get("categories", []):
        for t in cat.get("topics", []):
            out[t.get("id")] = t
        for sub in cat.get("subcategories", []):
            for t in sub.get("topics", []):
                out[t.get("id")] = t
    return out

def summarize(a, b):
    """Short human summary of how skin dict b differs from a."""
    notes = []
    ka, kb = set(a), set(b)
    for k in sorted(ka | kb):
        if a.get(k) == b.get(k):
            continue
        if k == "categories":
            ta, tb = topic_map(a), topic_map(b)
            only_a, only_b = sorted(set(ta) - set(tb)), sorted(set(tb) - set(ta))
            if only_a: notes.append(f"topics only in first: {only_a[:4]}{'...' if len(only_a)>4 else ''} ({len(only_a)})")
            if only_b: notes.append(f"topics only in second: {only_b[:4]}{'...' if len(only_b)>4 else ''} ({len(only_b)})")
            fields = {}
            for tid in set(ta) & set(tb):
                if ta[tid] != tb[tid]:
                    for f in set(ta[tid]) | set(tb[tid]):
                        if ta[tid].get(f) != tb[tid].get(f):
                            fields[f] = fields.get(f, 0) + 1
            for f, n in sorted(fields.items()):
                notes.append(f"topic field '{f}' differs on {n} topic(s)")
            if not notes:
                notes.append("categories differ outside topics (order/metadata)")
        elif k == "samples":
            notes.append(f"samples differ ({len(a.get(k) or [])} vs {len(b.get(k) or [])})")
        else:
            notes.append(f"top-level '{k}' differs")
    return notes

def main(argv=None):
    parser = argparse.ArgumentParser(description="Cross-repo skin sync check (fail-loud)")
    parser.add_argument("--skins-repo", default=None,
                        help="Path to the capades-skins checkout (or set CAPADES_SKINS_REPO)")
    parser.add_argument("--skip-skin-sync", action="store_true",
                        help="Explicitly skip the cross-repo check; prints a SKIN-SYNC SKIPPED banner")
    args = parser.parse_args(argv)
    skip = args.skip_skin_sync or os.environ.get("SKIP_SKIN_SYNC") == "1"
    if skip:
        print(SKIP_BANNER)
        return 0
    skins_repo = locate_skins_repo(args.skins_repo)
    if skins_repo is None:
        print("[SkinSync] FAIL: capades-skins sibling checkout not found; "
              "refusing to pass vacuously.", file=sys.stderr)
        print("[SkinSync] Looked for: --skins-repo / CAPADES_SKINS_REPO, "
              "../capades-skins, capades-skins* beside this worktree or one "
              "level up, ~/workspace/capades-skins.", file=sys.stderr)
        print("[SkinSync] Fix: check out capades-skins beside this tree "
              "(paired worktrees at origin/main) or re-run with "
              "--skins-repo PATH / CAPADES_SKINS_REPO=PATH. "
              "To build anyway, pass --skip-skin-sync explicitly; the skip "
              "will be recorded in the package output and deploy record.",
              file=sys.stderr)
        return 2
    print(f"[SkinSync] capades-skins checkout: {skins_repo}")
    places = {"A capades-skins": skins_repo, **PLACES}
    active = {}
    for label, d in places.items():
        if os.path.isdir(d):
            active[label] = d
        else:
            print(f"[SkinSync] note: {label} directory does not exist here ({d}); skipped")
    if "B app/data/skins" not in active:
        print("[SkinSync] FAIL: app/data/skins not found; nothing was checked",
              file=sys.stderr)
        return 2
    globals()["PLACES_ACTIVE"] = active
    names = set()
    for d in active.values():
        names |= {f for f in os.listdir(d) if f.endswith(".json")}
    drift = 0
    for name in sorted(names):
        skins = {label: load(d, name) for label, d in active.items()}
        present = {l: s for l, s in skins.items() if s is not None}
        missing = [l for l, s in skins.items() if s is None]
        base_label = "B app/data/skins" if skins["B app/data/skins"] is not None else next(iter(present), None)
        rows = []
        if missing:
            rows.append("missing from: " + ", ".join(missing))
        for label, s in present.items():
            if label != base_label and s != present[base_label]:
                for n in summarize(present[base_label], s):
                    rows.append(f"{label}: {n}")
        if rows:
            drift += 1
            print(f"DRIFT {name} (base: {base_label})")
            for r in rows:
                print(f"    {r}")
    if drift:
        print(f"\n[SkinSync] {drift} of {len(names)} skins differ somewhere. Nothing was copied; direction is a ruling for the owning lane.")
        return 1
    print(f"[SkinSync] OK: all {len(names)} skins identical everywhere they exist.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
