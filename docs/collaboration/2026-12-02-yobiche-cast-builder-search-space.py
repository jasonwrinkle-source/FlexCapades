#!/usr/bin/env python3
"""Verification for CAST-BUILDER-ARCHITECTURE-2026-12-02.md v1.0.

Checks every computed figure the proposal quotes: search-space
combinatorics, the Sage roster/topic counts, and the 25-skin survey
(stance vs action split). Run from the FlexCapades repo root:
    python3 docs/collaboration/2026-12-02-yobiche-cast-builder-search-space.py
Exits 0 iff all checks pass.
"""
import glob
import json
import math
import os
import sys

PASS = 0
FAIL = 0


def check(name, got, want):
    global PASS, FAIL
    ok = got == want
    PASS += ok
    FAIL += not ok
    print(("PASS " if ok else "FAIL ") + f"{name}: got {got!r}, want {want!r}")
    return ok


def main():
    # --- §4 search space ---
    C = math.comb
    check("C(8,4) Sage model samples", C(8, 4), 70)
    check("C(8,3)", C(8, 3), 56)
    check("C(16,4) Sage full roster", C(16, 4), 1820)
    check("C(16,5) Sage full roster", C(16, 5), 4368)
    check("C(16,3)", C(16, 3), 560)
    check("C(16,2)", C(16, 2), 120)
    check("C(25,5) 25-candidate roster", C(25, 5), 53130)
    check("C(25,4)", C(25, 4), 12650)
    check("C(25,6)", C(25, 6), 177100)
    check("all subsets of 16", 2 ** 16, 65536)
    check("all subsets of 25", 2 ** 25, 33554432)
    # Exhaustive-at-Sage-scale claim: every C(16,k) for k<=5 under 5000.
    check("max C(16,k) k<=5 under 5000",
          max(C(16, k) for k in range(1, 6)) < 5000, True)

    # --- §1.4 skin survey ---
    skins = {}
    for path in sorted(glob.glob("app/data/skins/*.json")):
        with open(path, encoding="utf-8") as fh:
            skins[os.path.basename(path)] = json.load(fh)
    check("skin count", len(skins), 25)

    def has_give_receive(node):
        if isinstance(node, dict):
            if node.get("type") == "give_receive":
                return True
            return any(has_give_receive(v) for v in node.values())
        if isinstance(node, list):
            return any(has_give_receive(v) for v in node)
        return False

    action = sorted(n.replace("capades.json", "")
                    for n, d in skins.items()
                    if has_give_receive(d.get("categories", [])))
    check("action maps (give_receive)", action,
          ["chem", "dance", "quest", "sex"])

    # --- Sage (§0, §1.4) ---
    sage = skins["sagecapades.json"]

    def count_topics(node):
        n = 0
        if isinstance(node, dict):
            if "topics" in node and isinstance(node["topics"], list):
                n += len(node["topics"])
            n += sum(count_topics(v) for v in node.values())
        elif isinstance(node, list):
            n += sum(count_topics(v) for v in node)
        return n

    def count_poles(node):
        n = 0
        if isinstance(node, dict):
            if "topics" in node and isinstance(node["topics"], list):
                for t in node["topics"]:
                    if isinstance(t, dict):
                        n += len(t.get("poles", []) or [])
            n += sum(count_poles(v) for v in node.values())
        elif isinstance(node, list):
            n += sum(count_poles(v) for v in node)
        return n

    check("Sage topic count", count_topics(sage.get("categories", [])), 54)
    check("Sage pole count", count_poles(sage.get("categories", [])), 182)
    samples = sage.get("samples", {})
    sample_list = list(samples.values()) if isinstance(samples, dict) else samples
    check("Sage sample count", len(sample_list), 16)
    kinds = {}
    for s in sample_list:
        if isinstance(s, dict):
            kinds[s.get("kind")] = kinds.get(s.get("kind"), 0) + 1
    check("Sage model samples (kind=sample)", kinds.get("sample", 0), 8)
    check("Sage archetypes (kind=archetype)", kinds.get("archetype", 0), 8)
    check("Sage has no give_receive topics",
          has_give_receive(sage.get("categories", [])), False)

    print(f"\n{PASS} checks pass, {FAIL} fail.")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
