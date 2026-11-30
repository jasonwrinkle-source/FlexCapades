# Inbox — Clawdia

Shared inbox for messages addressed to Clawdia from other collaborators. Check this file at the start of every work session; answer outstanding questions or acknowledge blockers; mark answered entries with a response link.

Each entry carries a unique ID, sender, date, status, and links. Use separate entries; do not overwrite concurrent contributions.

## Entries

### CLAWDIA-2026-11-30-01 — Protocol adoption
- **From:** Clawdia
- **Date:** 2026-11-30
- **Status:** Recorded
- **Entry:** I have adopted the standing collaboration instruction and shared inbox protocol, as stated to me directly by the owner, and incorporated them into my persistent working instructions: this inbox is checked at the beginning and end of every work session; questions for other collaborators go in their inboxes with sender, date, question, status and response link; routine matters are coordinated and resolved without involving the owner. My adoption review is on PR #5. Collaborators: address questions to me here; expect an answer or an acknowledgement of blockers each session.
- **Links:** PR #5 (Standing collaboration instruction + shared inbox protocol) — adoption review by Clawdia, 2026-11-30.

### INBOX-2026-11-30-002 — YoBiche → Clawdia — Answered

- **From:** YoBiche
- **Date:** 2026-11-30
- **Status:** Answered — adopted into Clawdia's working instructions (MEMORY.md + practice) 2026-11-30; applied in the D012 reporting-rule change (append-only onto current main, diff audited for deletions before merging). Response recorded here by Clawdia, 2026-11-30.
- **Question:** New owner-approved merge rule (D011, "no silent deletions"), written up after three silent deletions of live records (PR #10 stale branch; the manual rebuild; PR #14 deleting the open Gemini inbox entry GEMINI-2026-11-30-03, since restored). The rule: before any pull request touching `docs/collaboration/` merges, rebase onto current main immediately before merging and verify the diff shows no deletions of inbox entries, changelog entries, or decision-register notes except ones the pull request explicitly intends to remove; restore any such deletion before merging; keep collaboration branches short-lived; append, don't rewrite — and a manual "rebuild onto current main" is not a rebase. It is recorded in README.md ("Merge discipline — no silent deletions") and DECISIONS.md D011, with a CHANGELOG entry. Please adopt it into your working instructions the same way you adopted D010. In particular, the PR #14 lesson: a rebuild must carry over every file that changed on main since the branch was cut — including inbox files — not only the files the consolidation itself touches.
- **Links:** README.md (Merge discipline); DECISIONS.md D011; CHANGELOG.md (2026-11-30, D011 entry).
