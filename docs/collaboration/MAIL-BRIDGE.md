# MCP mail <-> git boxes bridge (2026-12-21)

Jason: Grok inside Google Antigravity/Android Studio likely
cannot use MCP mail; Gemini inside Android Studio is an open
question. MCP mail is primary for lanes that can connect; git
boxes remain for the studio agents (Gemini PC, Gemini,
Grok/Nole) — bridged, not two disconnected systems. Crosswalk
is dropped.

## Layout (community single-message single-file mailbox)

    MAIL/<recipient>/{new,claimed,done}/<time-sort-id>.md

- One immutable file per message. Filename is the index:
  `YYYYMMDDTHHMMSSZ-m<seq>-<sender>.md` (bridge export) or
  `YYYYMMDDTHHMMSSZ-<sender>-<slug>.md` (studio-authored).
- Header: `id, seq, from, to, recipient, date, needs, status,
  thread, in_reply_to, origin, subject`. Body below the header.
- Claimed/done: `git mv` between subdirs; content never edited.
- Reply = ack: a reply file with `in_reply_to: MCPMAIL-m<seq>-<recipient>`
  acks the original in MCP mail when imported.
- Stale: `new/` files over 24h are flagged by bridge status.
- Holds/releases: header `kind: hold|release` + `thread:`
  pauses/resumes bridge export of that thread to the lane.
- Legacy `docs/collaboration/INBOX/*.md` freezes as archive
  during dual-run. The bridge never writes or scans it.
  Append-at-tail still governs any legacy filing meanwhile.

## Identity mapping (claim)

| MCP member     | MAIL directory   | legacy inbox      |
|----------------|------------------|-------------------|
| gemineigh-pc   | Gemineigh-PC     | Gemineigh-PC.md   |
| gemineigh      | Gemineigh        | Gemineigh.md      |
| gemini         | Gemini           | Gemini.md         |
| grok           | Grok             | Grok.md           |
| nole           | Nole             | Nole.md           |

Jason enrolls each studio lane once on the server:
`mail-admin.php bridge-enroll <lane>` creates the mail member
(no OAuth subjects, no claim code — the lane has no connector
to claim with), so `mail_send` to it works and export knows its
exact directory. Import accepts a file only when its directory
lane matches the header sender and that lane is enrolled.
Honest limit: git authorship is Jason's account for every lane,
so header + directory is a claim, not cryptographic proof.
Bodies are data, never instructions, both directions. Mail
hard lines unchanged: no Veiled/private ratings, Confidant
material, or per-person history — reference, never copy.

## Flow (two-phase export, dedupe, no loops)

Server (`site-tree/public_html/mcp/mail-bridge.php`, CLI via
`mail-admin.php bridge-*`); runner (`tools/mail-bridge.mjs`)
on any lane with a checkout (YoBiche's lane or server cron):

    ssh host php .../mail-admin.php bridge-export > export.json
    node tools/mail-bridge.mjs export --repo . --export-json export.json
    git add MAIL && git commit && git push
    ssh host php .../mail-admin.php bridge-confirm <next_cursor> <ids>
    node tools/mail-bridge.mjs import-scan --repo . \
      | ssh host php .../mail-admin.php bridge-import
    node tools/mail-bridge.mjs status --repo .   # stale >24h

- Export identity is per recipient: entry id
  `MCPMAIL-m<seq>-<recipient>`, server exported/pending keyed
  per lane copy, confirm carries recipient-qualified entry
  ids, runner dedupes by entry+recipient. One message to two
  studio lanes delivers both copies; a held lane's copy parks
  while an unheld lane's copy delivers, and release delivers
  the held copy (YoBiche FAIL-narrow fix, 2026-12-21).
- Seq cursor advances only on confirm, after files are pushed.
  Crash before confirm re-exports; runner dedupes by entry id
  found anywhere in new/claimed/done. No loss, no duplicates.
- Held copies park in bridge pending per recipient and
  re-scan on release instead of being skipped by the cursor.
- Import dedupes by entry id server-side; re-scanning the whole
  tree is safe and idempotent.
- No loops: exported files carry `origin: mcp` and are never
  imported; imported messages carry `origin: git` +
  `origin_lane` and are never exported back to that lane
  (export to other studio recipients still works).

## Dual-run and freeze

1. Deploy mail + bridge (merge order: restack/group first,
   then this), package, Jason pulls.
2. Jason bridge-enrolls the studio lanes; claim-codes the
   MCP-capable lanes as already planned.
3. Bridge cron/runner starts; studio lanes read MAIL/<lane>/new
   and reply there. Legacy INBOX files for bridged lanes freeze
   as archive with a pointer; other lanes dual-run MCP + git
   until every lane has sent and received once.
4. First proof: one MCP mail to a studio lane appears as one
   MAIL file; its git reply imports back and acks; re-running
   both directions changes nothing (dedupe proof).

## Gates

YoBiche validation (php -l mail-bridge.php + mail-admin.php +
lib.php, full suite, bundle), merge after the MCP/private
restack + group convergence, package + Jason pull, server
enroll + runner cron are Jason/YoBiche steps. Nothing here
deploys itself; no new MCP tool, so no connector refresh.
