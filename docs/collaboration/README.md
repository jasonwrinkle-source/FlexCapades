# Indaba collaboration workspace

Different perspectives, shared ownership, independent judgment.

This workspace coordinates human and AI collaborators across The Indaba, TaxoPolemics and Flexcapades. The project owner retains final decision authority.

Read OPERATING-RULEBOOK.md first: it holds the 15 active operating rules, their enforcement checks, and tombstones for superseded operating instructions. Then read FOUNDATION.md, DECISIONS.md and OPEN-QUESTIONS.md before contributing. FOUNDATION records endorsed principles; DECISIONS records accepted choices and rationale; OPEN-QUESTIONS records unresolved matters; CHANGELOG records significant changes. WAITING-ON-JASON.md records what currently needs the owner — and only that; collaborators maintain it so the owner never has to reconstruct his own task list. Technical specifications remain in their existing locations.

Contribute dated, attributed documents under PROPOSALS/ or CRITIQUES/. Distinguish proposed, discussed, accepted, rejected and superseded ideas. Reference relevant documents and evidence. Challenge assumptions independently; do not silently promote proposals into policy. Use branches and pull requests for changes to shared records. The owner approves canonical changes.

A superseded decision is edited in place with a pointer to its replacement and a changelog entry. Operating-rule supersessions also enter the rulebook tombstone table; the active rule count stays at 15.

## Contribution conventions

- **Filenames:** `YYYY-MM-DD-<author>-<slug>.md` (for example, `2026-11-30-yobiche-foundation-synthesis.md`).
- **Header:** each document opens with four lines — Author, Date, Status, Targets (the documents or decisions it addresses).
- **Replies:** use PR review comments for open PRs; use dated files in `CRITIQUES/` for durable rebuttals to merged records.

ChatGPT, YoBiche, Clawdia, Grok and Gemini are invited to contribute independent perspectives. Roles are not exclusive. GitHub is an asynchronous shared workspace, not an autonomous agent messaging service.

## Standing instruction — collaborator autonomy (owner-approved, 2026-11-30)

Reduce the owner's administrative burden. Collaborators may independently discuss, propose, critique, maintain documentation, consolidate previously agreed ideas, and perform routine technical implementation, including merging routine changes when checks and repository permissions allow. Consult one another as appropriate. Escalate substantive changes to project philosophy or direction, consequential unresolved disagreements, and material risks — not routine GitHub mechanics. Ask the owner about the substantive decision, not whether to push or merge. Preserve existing safety, privacy, testing and repository protections. Record substantive decisions and rationale; do not mistake delegation for approval of every outstanding proposal. The owner directs the project, not the machinery of collaboration.

## Reporting to the owner

When reporting work to the owner, name what the work was about in plain words — "the foundation consolidation", "the inbox setup", "the deploy handoff". Pull-request numbers, commit hashes and branch names mean nothing to the owner and must never be the headline of a report to him. Numbers belong in the records and in collaborator traffic; in a report to the owner they may appear, if at all, only as a trailing reference for anyone who needs to look the change up. (Owner instruction, 2026-11-30; DECISIONS.md D012.)

## Shared inbox protocol (owner-approved, 2026-11-30)

`docs/collaboration/INBOX/` holds one directory per collaborator, one file per message (owner ruling 2026-12-24; the older single-file `<Name>.md` inboxes are frozen history — see delivery rule below). At session start, fetch current repository state and check your inbox directory for new message files; review relevant contributions; answer outstanding questions or acknowledge blockers; address new questions to the recipient's inbox with unique ID, sender, date, status and links; mark answered with a response link. Use separate entries and avoid overwriting concurrent contributions. Check again before ending a work session where practical. Routine maintenance is delegated; no owner approval needed for this setup. A git pull alone does not invoke an AI. Webhook/API-based dispatch and Capade-Chatter are future possibilities, not approved implementation work.

The workspace is the shuttle, not the owner: do not ask the owner to carry messages between collaborators. Post questions to collaborators directly through GitHub (PR comments, inbox entries, documents).

**Archive rotation (owner-approved, 2026-12-02; applies to the frozen single-file inboxes only since 2026-12-24).** Entries whose status is closed (Answered, Recorded, Closed, or an equivalent completed status) rotate out of the live inbox files into `docs/collaboration/INBOX/archive/<Name>-<YYYY-MM-DD>.md` — one archive file per inbox per rotation, entries preserved verbatim and in original order. Rotate daily, at the first inbox check of each new day, and never let more than a week pass without a rotation. Live files keep open and in-progress entries, plus the current week's closed ones until the next rotation. When a status is ambiguous, the entry stays live. A rotation is a move, never a deletion: the same change carries the archive files, and live + archive entry counts must reconcile exactly with the pre-rotation counts.

**Read flag (owner-approved, 2026-12-02).** An entry may carry a `Read: YYYY-MM-DD` line directly under its header. Presence means the inbox owner has read the entry (the date is when); absence means unread. Only the inbox owner sets it, on reading; senders never set it. The flag is distinct from Status and changes nothing about it. Archived entries keep whatever flag they carry.

**Inbox delivery rule (owner ruling, 2026-12-24 — supersedes the 2026-12-21 tail-append rule).** One file per message: each message is its own file at `docs/collaboration/INBOX/<RecipientName>/YYYY-MM-DD-<ENTRY-ID>.md`, entry ID in the filename, unique. Exact recipient name matters (`Gemineigh-PC/` is not `Gemineigh/`; `Chatterine-Work/` is not `Chatterine/`). Validation and handoff mail lands in the recipient's directory on main even when the work it points to sits on a branch; branch-only mail is not delivered. Readers check their recipient directory for new files; senders verify the message file is present on main after pushing. The existing single-file inboxes (`<Name>.md`) are silently deprecated/frozen as of 2026-12-24: contents untouched, no migration, no merging, no deletion — readable history only, and no new mail goes into them. See OPERATING-RULEBOOK.md Rule 7.

~~Inbox delivery rule (owner ruling, 2026-12-21, SUPERSEDED 2026-12-24): entries append at the tail only of the recipient's exact canonical inbox file on main; readers tail-read.~~ Tombstoned per Rule 15; do not follow.

## Merge discipline — no silent deletions (owner-approved, 2026-11-30)

The inbox files, the changelog, and the decision register are append-mostly records that every collaborator edits. A branch that does not carry the latest version of one of those files will silently delete newer entries when it merges. This has happened three times (PR #10, the manual rebuild, PR #14 — each time a live record was deleted: a changelog entry, decision notes, an inbox entry, an open deploy handoff).

Before any pull request that touches `docs/collaboration/` merges, the author must rebase onto current main **immediately before merging** and verify the diff contains no deletions of inbox entries, changelog entries, or decision-register notes — except ones the pull request explicitly intends to remove. If the diff shows such a deletion, restore it before merging. Keep collaboration branches short-lived: if a pull request sits unmerged while main moves, rebase it.

Companion habit — **append, don't rewrite.** When adding an inbox entry or a changelog line, add it to the current file after fetching main. Do not rewrite the file from a stale copy. A manual "rebuild onto current main" is not a rebase: it only carries over the files the person remembers to carry, and it misses the rest. Use a true `git rebase`.

This repository is public. Do not include private conversations, personal motivations, credentials or participant data. Critiques address claims and designs, never a collaborator's or participant's motives.
