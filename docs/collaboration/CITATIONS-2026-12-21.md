# Per-reason citations — parsed 2026-12-21

Jason ordered 2026-12-21 (voice): add the citations, parse the research,
no token-burn shelf. `reason_source` / `topic_evidence` previously returned
evidence-class labels with `citation: null` because citations lived only in
grounding-record prose.

## Shape

Sidecar per skin, not inside skin JSON (keeps skin-sync and boot lean):

- FlexCapades: `app/data/citations/<skin>.json` and
  `site-tree/public_html/hosted/data/citations/<skin>.json` (byte-identical;
  the MCP server reads the hosted copy, same pattern as skins)
- capades-skins: `citations/<skin>.json` (byte-identical to both Flex copies)

Schema `citations/1`: `skin`, `generated_from` (record paths), `counts`
(reasons/cited/uncited/stale_record_ids/excluded), `citations` keyed by
exact reason_id (`citation`, `url`, optional `locator`/`holder`,
`decision`, `record`), and `uncited` (every reason_id with no stored
citation — absent means `citation: null`, honestly countable).

## Sources parsed, precedence order

1. Skin reason `source` field when it carries a URL
   (`holder-voice: <url>`, `context-only: <url>` — six+Philia repair).
2. Grounding-record tables `|Reason ID|Decision|Proposed text|Citation|`
   in `docs/collaboration/RESEARCH/*-research-grounding*.md` (27 skins).
3. Chatterine-Work source-register format (Nous, Voca): bracket keys
   resolved against the register; prospective-rewrite sub-bullets matched
   to skin reasons by exact text (fresh IDs were assigned at import).
4. Six+Philia grounding JSON in capades-skins `independent-research/`.
5. Labor/Kin/Soma/Topo `evidence.tsv` authoring records (Topo paraphrase
   rows resolved against its research bibliography).

Nothing is generated. Every citation string is copied from a record.

## Honesty rules

- Design-hypothesis and unverified reasons are never cited, even when a
  record names a source: a citation there would imply support the record
  does not claim. Responsacapades is therefore 0 cited by design.
- Evidence class stays on the reason; citation is separate. A
  context-only reason with a citation is still context, not holder voice.
- Stale record IDs (reasons retired/renumbered since grounding) are
  counted, not served.
- Six skins exceed the connector display limit in Clawdia's lane
  (Chem, Fores, Polis, Quanta, Sex, Theorica); their reason IDs came
  from local copies verified blob-identical (git hash-object) to fresh
  main before parsing.

## Regeneration

Parser: `docs/collaboration/citations-parse.py`. Re-run after any grounding or
skin-reason change; sidecars must stay byte-identical across repos.
`tests/mcp-citations.test.cjs` pins partition, counts, byte-identity,
and the never-cite-hypothesis rule.
