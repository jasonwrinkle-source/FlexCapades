# AGENTS.md — FlexCapades (collaborator-neutral)

This file points any AI coding agent working in this repository to the collaboration workspace. It is not a substitute for the workspace documents.

## Start here

- `docs/collaboration/OPERATING-RULEBOOK.md` — the 15 active operating rules, enforcement checks, tombstoned superseded rules, and mandatory branch/housekeeping mechanism. Read this first.
- `docs/collaboration/README.md` — the collaboration workspace: conventions, the standing instruction on collaborator autonomy, and the shared inbox protocol.
- `docs/collaboration/DECISIONS.md` — the decision register, including D010 (standing collaboration instruction: routine work is delegated; escalate only substantive philosophy/direction changes, consequential disagreements and material risks).
- `docs/collaboration/FOUNDATION.md` — the living philosophical foundation (commitments, aspirations and candidate language are marked distinctly).
- `docs/collaboration/OPEN-QUESTIONS.md` — unresolved matters; these are questions, not approved requirements.

## Shared inbox protocol

- `docs/collaboration/INBOX/` holds one file per collaborator (Chatterine.md, Clawdia.md, YoBiche.md, Nole.md, gRokelle.md, Gemineigh.md).
- At session start, fetch current repository state and check your inbox; review relevant contributions; answer outstanding questions or acknowledge blockers.
- Address new questions to the recipient's inbox file with a unique ID, sender, date, status and links; mark answered with a response link.
- Check again before ending a work session where practical.
- The workspace is the shuttle, not the owner: do not ask the owner to carry messages between collaborators.

## Working rules

The operating rulebook is capped at 15 active rules. Lessons and incident notes become checks under an existing rule, not new standing rules. Branch closeout includes deleting the remote branch, local branch, and worktree after landed content is read back; retained branches need owner, reason, and expiry.

- The owner retains final decision authority. Do not silently promote a proposal into policy; acceptance only after explicit owner approval (or under the D010 routine-maintenance delegation).
- This repository is public. Do not include private conversations, personal motivations, credentials or participant data.
- Critiques address claims and designs, never a collaborator's or participant's motives.
- When reporting to the owner, name the work in plain words — never headline a report to him with a PR number, commit hash or branch name (DECISIONS.md D012; README.md, "Reporting to the owner").
- Generated outputs are NOT tracked in git (2026-12-16): bundles, joins, app.css, shells, and hosted/qa mirrors are built by the one build command `python3 app/data/build-bundle.py` (packaging runs it first and fails closed). Never hand-edit or commit a generated file; edit its source parts and rebuild. `packaging-scripts/check-bundle-freshness.py` verifies determinism, that none is tracked, and the canonical widget verbatim-once rule.
- Production `deploy all` (D019, amended in practice 2026-12-16 — CONFLICT FLAGGED for owner ratification): D019 said commit and merge the stamped deploy outputs so `main` matches live. The build stamp still lands in tracked hand sources (app/html parts, app/companion.html, app/gate.html, hosted quickstart.html) and those are still committed/merged after live verification exactly as D019 steps (1)-(4) describe; but generated outputs can no longer be committed, so for them the record is the build marker plus the deploy record (`deploy-output/<tar>.record.json`: tar MD5/SHA-256 + version manifest) written by `package-deploy.py`. Record marker + checksums in the collaboration record after hosting. Keep git out of `package-deploy.py` itself.
- Do not assert implementation status the code does not support; technical specifications remain in their existing locations.

## Canonical description

Use `docs/CANONICAL-DESCRIPTION.md`. General/public surfaces: “Interactive perspective mapping for adaptive, AI-facilitated conversation.” Technical/developer surfaces: “An adaptive prompt generator for AI-facilitated conversation.” Both share the room/maps/discovery text and closing line there. Perspective, not preference; not personality typing, compatibility scoring, consensus-forcing, or debate. Discovery is central; participant agency and privacy are constraints, not features to trade away. TaxoPolemics is the method under the maps; Curious Company is the distinct podcast/media initiative; Curious Commons is the distinct community initiative — do not use the names interchangeably.
