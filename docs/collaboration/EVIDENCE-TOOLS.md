# MCP evidence tools (2026-12-21)

`reason_source(skin, reason_id)` and `topic_evidence(skin, topic_id, mode=summary|full)`.

Stored reason `source` fields are evidence-class labels
(holder-voice-source, design-hypothesis, context, unverified, thin,
research), not citations. Tools return the label verbatim plus a
normalized `evidence_class`, statistic presence, and
`citation: null`. No citation is ever generated; per-reason
citations can populate the field when skin data stores them.
Design-hypothesis/context reasons must not be presented as holder
research. Summary mode returns per-pole counts by class; full adds
reason texts.

## show_visual — design note only, not built

A future `show_visual(skin, topic_id, kind)` could surface stored
diagrams/pictures in discussion: topic glyph, geometry diagram,
emblem, or a curated image with provenance/licence fields.
Requirements before building: stored assets only (no generated
images presented as evidence), alt text, vanilla-law gating like
show_topic, room sync confirmation like topic focus, and a
provenance label on every visual. Deferred until asset/provenance
fields exist in skin data.

Update (same day, info-flow landing): show_visual is built — see
INFO-FLOW-TOOLS.md. This branch stacks on the mail/gap branch and
supersedes the standalone evidence branch; evidence tools gained
the adult/vanilla gate + optional room_binding here.
