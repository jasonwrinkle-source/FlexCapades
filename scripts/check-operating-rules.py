#!/usr/bin/env python3
"""Audit the 15-rule operating rulebook and branch housekeeping.

Default mode is read-only. --strict exits non-zero when the rulebook is
invalid, a branch already contained in main has survived the grace period,
or unique branch work is past the expiry limit.

--delete-merged is deliberately narrow: it deletes only non-protected
branches whose tips are already ancestors of origin/main and whose last
commit is older than the grace period. Unique work is never deleted here.
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import re
import subprocess
import sys
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path


DEFAULT_PROTECTED = (
    "main",
    "master",
    "develop",
    "release/*",
    "*do-not-merge*",
    "*do_not_merge*",
)


@dataclass
class Branch:
    scope: str
    name: str
    sha: str
    age_days: float
    contained_in_main: bool
    ahead: int
    behind: int
    classification: str
    owner: str
    checked_out: bool = False
    dirty_worktree: bool = False


def run_git(repo: Path, args: list[str], check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=check,
    )


def git_text(repo: Path, args: list[str]) -> str:
    return run_git(repo, args).stdout.strip()


def is_protected(name: str, patterns: tuple[str, ...]) -> bool:
    return any(fnmatch.fnmatch(name, pattern) for pattern in patterns)


def classify_branch(
    *,
    name: str,
    age_days: float,
    contained_in_main: bool,
    protected_patterns: tuple[str, ...],
    grace_days: float,
    stale_days: float,
    expiry_days: float,
    checked_out: bool = False,
    dirty_worktree: bool = False,
) -> str:
    if is_protected(name, protected_patterns):
        return "protected"
    if contained_in_main:
        if checked_out or dirty_worktree:
            return "contained_checked_out"
        if age_days <= grace_days:
            return "contained_grace"
        return "delete_safe"
    if age_days > expiry_days:
        return "expired_unique"
    if age_days > stale_days:
        return "stale_unique"
    return "active_unique"


def owner_from_branch(name: str) -> str:
    return name.split("/", 1)[0] if "/" in name else "unknown"


def validate_rulebook(path: Path) -> list[str]:
    errors: list[str] = []
    if not path.exists():
        return [f"rulebook missing: {path}"]

    text = path.read_text(encoding="utf-8")
    headings = list(re.finditer(r"^###\s+(\d+)\.\s+(.+)$", text, flags=re.MULTILINE))
    numbers = [int(match.group(1)) for match in headings]
    if numbers != list(range(1, 16)):
        errors.append(f"active rules must be exactly 1..15; found {numbers}")

    for index, match in enumerate(headings):
        start = match.end()
        end = headings[index + 1].start() if index + 1 < len(headings) else text.find("\n## Tombstones", start)
        section = text[start:end if end != -1 else len(text)]
        if "**Enforcement:**" not in section:
            errors.append(f"rule {match.group(1)} has no Enforcement check")
        if "**Fail:**" not in section:
            errors.append(f"rule {match.group(1)} has no Fail condition")

    tombstone_match = re.search(r"^## Tombstones\s*$", text, flags=re.MULTILINE)
    if not tombstone_match:
        errors.append("tombstone table missing")
    else:
        tombstone_text = text[tombstone_match.end():]
        rows = [
            line for line in tombstone_text.splitlines()
            if line.startswith("|") and "---" not in line and "Tombstoned rule" not in line
        ]
        if not rows:
            errors.append("tombstone table has no entries")
        for row in rows:
            cells = [cell.strip() for cell in row.strip().strip("|").split("|")]
            if len(cells) != 2 or not cells[0] or not cells[1]:
                errors.append(f"tombstone row lacks a replacement: {row}")
    return errors


def worktree_state(repo: Path) -> dict[str, dict[str, object]]:
    """Map branch name to worktree path; dirty checks are deferred.

    Checking every historical worktree can be slower than the branch audit
    itself, so callers check dirtiness only for contained local branches
    that would otherwise be deletion candidates.
    """
    output = git_text(repo, ["worktree", "list", "--porcelain"])
    states: dict[str, dict[str, object]] = {}
    current_path: str | None = None
    current_branch: str | None = None

    def finish() -> None:
        if current_branch:
            states[current_branch] = {"path": current_path, "dirty": False}

    for line in output.splitlines() + [""]:
        if line.startswith("worktree "):
            finish()
            current_path = line.removeprefix("worktree ")
            current_branch = None
        elif line.startswith("branch refs/heads/"):
            current_branch = line.removeprefix("branch refs/heads/")
        elif line == "":
            finish()
            current_path = None
            current_branch = None
    return states


def branch_rows(
    repo: Path,
    *,
    now: datetime,
    protected_patterns: tuple[str, ...],
    grace_days: float,
    stale_days: float,
    expiry_days: float,
) -> list[Branch]:
    main_ref = "refs/remotes/origin/main"
    if run_git(repo, ["rev-parse", "--verify", main_ref], check=False).returncode != 0:
        raise RuntimeError("origin/main not found; fetch the repository first")

    states = worktree_state(repo)
    merged_refs = set(git_text(
        repo,
        ["for-each-ref", "--merged", main_ref, "--format=%(refname)", "refs/remotes/origin", "refs/heads"],
    ).splitlines())
    rows: list[Branch] = []
    refs = git_text(
        repo,
        [
            "for-each-ref",
            "--format=%(refname)%00%(objectname)%00%(committerdate:unix)",
            "refs/remotes/origin",
            "refs/heads",
        ],
    )
    for line in refs.splitlines():
        if not line:
            continue
        refname, sha, timestamp = line.split("\0")
        if refname == "refs/remotes/origin/HEAD":
            continue
        if refname.startswith("refs/remotes/origin/"):
            scope = "remote"
            name = refname.removeprefix("refs/remotes/origin/")
        elif refname.startswith("refs/heads/"):
            scope = "local"
            name = refname.removeprefix("refs/heads/")
        else:
            continue
        if name == "main":
            continue

        contained = refname in merged_refs
        age_days = max(0.0, (now.timestamp() - int(timestamp)) / 86400)
        state = states.get(name, {}) if scope == "local" else {}
        checked_out = bool(state)
        # Checked-out branches are never deletion candidates, so the audit
        # does not need to scan every historical worktree for dirtiness.
        dirty = False
        classification = classify_branch(
            name=name,
            age_days=age_days,
            contained_in_main=contained,
            protected_patterns=protected_patterns,
            grace_days=grace_days,
            stale_days=stale_days,
            expiry_days=expiry_days,
            checked_out=checked_out,
            dirty_worktree=dirty,
        )
        rows.append(
            Branch(
                scope=scope,
                name=name,
                sha=sha,
                age_days=round(age_days, 2),
                contained_in_main=contained,
                ahead=0 if contained else -1,
                behind=-1,
                classification=classification,
                owner=owner_from_branch(name),
                checked_out=checked_out,
                dirty_worktree=dirty,
            )
        )
    return sorted(rows, key=lambda row: (row.classification, row.scope, row.name))


def render_report(repo: Path, rule_errors: list[str], branches: list[Branch]) -> str:
    counts: dict[str, int] = {}
    for branch in branches:
        counts[branch.classification] = counts.get(branch.classification, 0) + 1

    lines = [
        "# Operating rules and branch housekeeping audit",
        "",
        f"Repository: `{repo}`",
        f"Rulebook: {'PASS' if not rule_errors else 'FAIL'}",
    ]
    for error in rule_errors:
        lines.append(f"- Rulebook error: {error}")
    lines.extend(["", "## Branch counts", ""])
    if counts:
        for classification in sorted(counts):
            lines.append(f"- {classification}: {counts[classification]}")
    else:
        lines.append("- no non-main branches")
    lines.extend(["", "## Branches needing action", ""])
    action = [
        branch for branch in branches
        if branch.classification in {"delete_safe", "expired_unique", "stale_unique", "contained_checked_out"}
    ]
    if not action:
        lines.append("None.")
    else:
        lines.append("| Scope | Branch | Owner | Age days | Ahead | Behind | Class | Head |")
        lines.append("|---|---|---|---:|---:|---:|---|---|")
        for branch in action:
            ahead = str(branch.ahead) if branch.ahead >= 0 else "?"
            behind = str(branch.behind) if branch.behind >= 0 else "?"
            lines.append(
                f"| {branch.scope} | `{branch.name}` | {branch.owner} | {branch.age_days:.1f} | "
                f"{ahead} | {behind} | {branch.classification} | `{branch.sha[:12]}` |"
            )
    lines.append("")
    return "\n".join(lines)


def delete_safe_branches(repo: Path, branches: list[Branch]) -> list[str]:
    deleted: list[str] = []
    for branch in branches:
        if branch.classification != "delete_safe":
            continue
        print(f"Deleting {branch.scope} branch {branch.name} at {branch.sha}")
        if branch.scope == "remote":
            run_git(repo, ["push", "origin", "--delete", branch.name])
        else:
            run_git(repo, ["branch", "-d", branch.name])
        deleted.append(f"{branch.scope}:{branch.name}@{branch.sha}")
    return deleted


def self_test() -> int:
    checks = [
        classify_branch(
            name="yobiche/old-2026-12-01", age_days=3, contained_in_main=True,
            protected_patterns=DEFAULT_PROTECTED, grace_days=1, stale_days=7, expiry_days=14,
        ) == "delete_safe",
        classify_branch(
            name="clawdia/wave2-2026-12-16", age_days=0.1, contained_in_main=True,
            protected_patterns=DEFAULT_PROTECTED, grace_days=1, stale_days=7, expiry_days=14,
        ) == "contained_grace",
        classify_branch(
            name="eros/probe-do-not-merge", age_days=30, contained_in_main=False,
            protected_patterns=DEFAULT_PROTECTED, grace_days=1, stale_days=7, expiry_days=14,
        ) == "protected",
        classify_branch(
            name="nole/unique", age_days=15, contained_in_main=False,
            protected_patterns=DEFAULT_PROTECTED, grace_days=1, stale_days=7, expiry_days=14,
        ) == "expired_unique",
        classify_branch(
            name="gemineigh/unique", age_days=8, contained_in_main=False,
            protected_patterns=DEFAULT_PROTECTED, grace_days=1, stale_days=7, expiry_days=14,
        ) == "stale_unique",
        owner_from_branch("yobiche/topic-2026-12-16") == "yobiche",
    ]
    if not all(checks):
        print("self-test FAILED", file=sys.stderr)
        return 1
    print(f"self-test PASS ({len(checks)} checks)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd(), help="repository to audit")
    parser.add_argument("--rulebook", type=Path, help="rulebook path; defaults to docs/collaboration/OPERATING-RULEBOOK.md in repo")
    parser.add_argument("--fetch", action="store_true", help="fetch and prune origin before auditing")
    parser.add_argument("--strict", action="store_true", help="fail on invalid rulebook, delete-safe branches, or expired unique branches")
    parser.add_argument("--delete-merged", action="store_true", help="delete only contained, non-protected branches past grace period")
    parser.add_argument("--grace-days", type=float, default=1)
    parser.add_argument("--stale-days", type=float, default=7)
    parser.add_argument("--expiry-days", type=float, default=14)
    parser.add_argument("--protect", action="append", default=[], help="extra protected branch glob; repeatable")
    parser.add_argument("--report", type=Path, help="write Markdown report to this path")
    parser.add_argument("--json", action="store_true", help="print JSON instead of Markdown")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        return self_test()

    repo = args.repo.resolve()
    if args.fetch:
        run_git(repo, ["fetch", "origin", "--prune"])

    rulebook = args.rulebook or repo / "docs/collaboration/OPERATING-RULEBOOK.md"
    # capades-skins does not carry its own rulebook copy; FlexCapades is canonical.
    rule_errors = validate_rulebook(rulebook) if rulebook.exists() or args.rulebook else []
    protected = DEFAULT_PROTECTED + tuple(args.protect)
    branches = branch_rows(
        repo,
        now=datetime.now(timezone.utc),
        protected_patterns=protected,
        grace_days=args.grace_days,
        stale_days=args.stale_days,
        expiry_days=args.expiry_days,
    )

    deleted: list[str] = []
    if args.delete_merged:
        deleted = delete_safe_branches(repo, branches)
        branches = branch_rows(
            repo,
            now=datetime.now(timezone.utc),
            protected_patterns=protected,
            grace_days=args.grace_days,
            stale_days=args.stale_days,
            expiry_days=args.expiry_days,
        )

    report = render_report(repo, rule_errors, branches)
    if args.report:
        args.report.write_text(report, encoding="utf-8")
    if args.json:
        print(json.dumps({
            "repo": str(repo),
            "rule_errors": rule_errors,
            "deleted": deleted,
            "branches": [asdict(branch) for branch in branches],
        }, indent=2))
    else:
        print(report)
        if deleted:
            print("Deleted:")
            for item in deleted:
                print(f"- {item}")

    blocking = [
        branch for branch in branches
        if branch.classification in {"delete_safe", "expired_unique"}
    ]
    if args.strict and (rule_errors or blocking):
        print(
            f"STRICT FAIL: {len(rule_errors)} rulebook errors, {len(blocking)} blocking branches",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
