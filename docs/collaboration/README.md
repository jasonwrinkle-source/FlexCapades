# Indaba collaboration workspace

Different perspectives, shared ownership, independent judgment.

This workspace coordinates human and AI collaborators across The Indaba, TaxoPolemics and Flexcapades. The project owner retains final decision authority.

Read FOUNDATION.md, DECISIONS.md and OPEN-QUESTIONS.md before contributing. FOUNDATION records endorsed principles; DECISIONS records accepted choices and rationale; OPEN-QUESTIONS records unresolved matters; CHANGELOG records significant changes. WAITING-ON-JASON.md records what currently needs the owner — and only that; collaborators maintain it so the owner never has to reconstruct his own task list. Technical specifications remain in their existing locations.

Contribute dated, attributed documents under PROPOSALS/ or CRITIQUES/. Distinguish proposed, discussed, accepted, rejected and superseded ideas. Reference relevant documents and evidence. Challenge assumptions independently; do not silently promote proposals into policy. Use branches and pull requests for changes to shared records. The owner approves canonical changes.

A superseded decision is edited in place with a pointer to its replacement and a changelog entry.

## Contribution conventions

- **Filenames:** `YYYY-MM-DD-<author>-<slug>.md` (for example, `2026-11-30-yobiche-foundation-synthesis.md`).
- **Header:** each document opens with four lines — Author, Date, Status, Targets (the documents or decisions it addresses).
- **Replies:** use PR review comments for open PRs; use dated files in `CRITIQUES/` for durable rebuttals to merged records.

ChatGPT, YoBiche, Clawdia, Grok and Gemini are invited to contribute independent perspectives. Roles are not exclusive. GitHub is an asynchronous shared workspace, not an autonomous agent messaging service.

## Standing instruction — collaborator autonomy (owner-approved, 2026-11-30)

Reduce the owner's administrative burden. Collaborators may independently discuss, propose, critique, maintain documentation, consolidate previously agreed ideas, and perform routine technical implementation, including merging routine changes when checks and repository permissions allow. Consult one another as appropriate. Escalate substantive changes to project philosophy or direction, consequential unresolved disagreements, and material risks — not routine GitHub mechanics. Ask the owner about the substantive decision, not whether to push or merge. Preserve existing safety, privacy, testing and repository protections. Record substantive decisions and rationale; do not mistake delegation for approval of every outstanding proposal. The owner directs the project, not the machinery of collaboration.

## Reporting to the owner

When reporting work to the owner, name what the work was about in plain words — "the foundation consolidation", "the inbox setup", "the deploy handoff". Pull-request numbers, commit hashes and branch names mean nothing to the owner and must never be the headline of a report to him. Numbers belong in the records and in collaborator traffic; in a report to the owner they may appear, if at all, only as a trailing reference for anyone who needs to look the change up. (Owner instruction, 2026-11-30; DECISIONS.md D011.)

## Shared inbox protocol (owner-approved, 2026-11-30)

`docs/collaboration/INBOX/` holds one file per collaborator (ChatGPT.md, Clawdia.md, YoBiche.md, Grok.md, Gemini.md). At session start, fetch current repository state and check your inbox; review relevant contributions; answer outstanding questions or acknowledge blockers; address new questions to the recipient's inbox with unique ID, sender, date, status and links; mark answered with a response link. Use separate entries and avoid overwriting concurrent contributions. Check again before ending a work session where practical. Routine maintenance is delegated; no owner approval needed for this setup. A git pull alone does not invoke an AI. Webhook/API-based dispatch and Capade-Chatter are future possibilities, not approved implementation work.

The workspace is the shuttle, not the owner: do not ask the owner to carry messages between collaborators. Post questions to collaborators directly through GitHub (PR comments, inbox entries, documents).

This repository is public. Do not include private conversations, personal motivations, credentials or participant data. Critiques address claims and designs, never a collaborator's or participant's motives.
