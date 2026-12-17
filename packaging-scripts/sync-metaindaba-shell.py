#!/usr/bin/env python3
"""Keep the indaba.capades.io MetaIndaba shell tracking the app skin.

Jason's ruling (2026-12-16): the stripped shell copy tracks the app
skin's questions automatically. The shell is the app skin minus the
per-topic `research` payload; its question surface (topic name,
question, hovertip, poles, widget) is regenerated from
app/data/skins/metaindabacapades.json so wording changes in the app
skin can never silently drift from the shell again (the xmi0022-xmi0025
drift YoBiche flagged 2026-12-15).

Usage:
  sync-metaindaba-shell.py            regenerate the repo shell copy
  sync-metaindaba-shell.py --check    exit 1 if the shell has drifted
  sync-metaindaba-shell.py --out PATH write the synced shell to PATH
                                      (packaging syncs the staged copy)
"""
import copy
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP_SKIN = os.path.join(ROOT, "app", "data", "skins", "metaindabacapades.json")
SHELL = os.path.join(
    ROOT, "site-tree", "indaba.capades.io", "data", "metaindabacapades.json")

# The question surface: fields the shell must always take from the app
# skin. `research` is deliberately excluded (stripped shell); layout and
# sample data stay shell-local.
QUESTION_FIELDS = ("name", "question", "hovertip", "poles", "widget", "risk")


def topics(skin):
    out = {}
    for cat in skin.get("categories", []):
        for t in cat.get("topics", []):
            out[t["id"]] = t
        for sub in cat.get("subcategories", []):
            for t in sub.get("topics", []):
                out[t["id"]] = t
    return out


def synced(app, shell):
    """Return (new_shell, drifted_topic_ids)."""
    out = copy.deepcopy(shell)
    app_topics = topics(app)
    drifted = []
    for tid, topic in topics(out).items():
        src = app_topics.get(tid)
        if src is None:
            drifted.append(tid)
            continue
        changed = False
        for field in QUESTION_FIELDS:
            if topic.get(field) != src.get(field):
                if field in src:
                    topic[field] = copy.deepcopy(src[field])
                else:
                    topic.pop(field, None)
                changed = True
        if "research" in topic:
            del topic["research"]
            changed = True
        if changed:
            drifted.append(tid)
    missing = sorted(set(app_topics) - set(topics(out)))
    return out, drifted, missing


def render(skin):
    return json.dumps(skin, ensure_ascii=False, separators=(",", ":"))


def main(argv):
    check = "--check" in argv
    out_path = SHELL
    if "--out" in argv:
        out_path = argv[argv.index("--out") + 1]
    with open(APP_SKIN, encoding="utf-8") as f:
        app = json.load(f)
    with open(SHELL, encoding="utf-8") as f:
        shell = json.load(f)
    new_shell, drifted, missing = synced(app, shell)
    if missing:
        print(f"[MetaIndabaShell] topics in app skin missing from shell: {missing}")
        return 1
    if check:
        if drifted:
            print(f"[MetaIndabaShell] DRIFT on {len(drifted)} topic(s): {drifted}")
            return 1
        print("[MetaIndabaShell] OK: shell questions track the app skin.")
        return 0
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(render(new_shell))
    print(f"[MetaIndabaShell] synced {out_path} "
          f"({len(drifted)} topic(s) updated: {drifted})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
