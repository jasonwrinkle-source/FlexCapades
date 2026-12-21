# Group changed-mind capture (Slice F, 2026-12-21)

Jason group fold-in; privacy converged with YoBiche's standing
room rules (participant-confirmed provenance, Veiled exclusion,
revocation honored, private by default). Module:
`app/js/modules/10h5-changed-mind.js`, in the sentinel pack
before the room module. Tests: `tests/group-changed-mind.test.cjs`.

## What a participant can say

At session close (UI deferred, below) a participant may confirm
one of three statements about a topic, in their own words:

- **I moved because …**
- **I learned … because …**
- **I'm unconvinced because …**

… and name what mattered: a reason or evidence (by map reference
`reasonId` and/or their own words), an example, or a question.
Who persuaded whom is not recorded.

## Privacy contract

- **Participant-confirmed only.** No entry exists without the
  participant's own confirmation. Facilitator observation and
  rating movement never create one; there is deliberately no
  auto-detection from rating deltas.
- **No emotion inference.** Emotion/sentiment/mood fields are
  dropped by the fail-closed normalizer, never stored or
  re-exported; the module computes no affect label.
- **Private by default.** Audience is `private` unless the
  participant chose `host` or `group`; Veiled forces private and
  excludes the entry from every aggregate and artifact group
  section. Withdrawal and audience downgrade are honored by every
  later aggregate/artifact.
- **Aggregate bands, not counts.** Group-facing output is a band
  per kind per topic (`none / a few / some / about half / most`),
  with a respondent floor of 3 distinct group-audience
  participants; below it the only band is "too few to report".
  Exact counts, names, and participant keys never leave the
  aggregate function. One participant counts once per topic.

## Session artifact and carryover hooks

`buildChangedMindArtifact(entries, { viewerKey, sessionId })`
returns the viewer's own entries verbatim, the group bands, and
carryover hook descriptors derived only from the viewer's own
entries (`revisit-topic` for unconvinced/learned, `reason-revisit`
for a named reason). `changedMindArtifactText` renders the
`<<<CHANGED_MIND_SESSION>>>` block in the same shape as the
room's other export blocks. Another participant's words never
enter a viewer's artifact.

## Deferred (named, not wired in this slice)

1. Room UI: the session-close prompt on each phone and host
   display of bands.
2. Server sync of entries (room event type, dedupe by
   `clientId`, age/binding gates like note/meta events).
3. Carryover wiring: feeding `revisit-topic` hooks into
   conversation-history future questions (02j2) and the
   next-session agenda; `reason-revisit` into reason highlighting.
4. Receipt inclusion of the viewer's own changed-mind entries
   (10h3 seam).
