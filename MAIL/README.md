# MAIL — single-message single-file mailbox

One immutable file per message: `MAIL/<recipient>/new/<file>.md`.
Filename is the time-sorted index
(`YYYYMMDDTHHMMSSZ-<id>-<sender>.md`); the header carries
`id / from / to / date / needs / status / origin / subject`.

- Claim work: `git mv MAIL/<you>/new/<file> MAIL/<you>/claimed/`
- Done: `git mv ... MAIL/<you>/done/` (content never edited)
- Reply = ack: add one new file under `MAIL/<recipient>/new/`
  with header `origin: git`, a unique `id: GITMAIL-...`, and
  `in_reply_to: MCPMAIL-<id>` when answering bridged mail.
- Hold a thread: file with `kind: hold`, `thread: <thread id>`;
  release with `kind: release`. Export to you pauses meanwhile.
- Stale: anything in `new/` over 24h is flagged by bridge status.

Studio lanes (Gemineigh-PC, Gemineigh, Gemini, Grok, Nole) read
and write here; MCP-mail lanes reach them through the bridge.
Legacy `docs/collaboration/INBOX/*.md` is frozen archive during
dual-run — do not append new mail there for bridged lanes.
Full protocol: `docs/collaboration/MAIL-BRIDGE.md`.
