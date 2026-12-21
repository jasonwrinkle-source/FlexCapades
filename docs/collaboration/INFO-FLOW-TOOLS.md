# MCP evidence / info-flow tools (2026-12-21)

Jason: "let's do it too" — all ranked additions, phased on the
mail/gap branch family. The connector becomes the evidence
channel: claim -> stored class -> visual, on demand.

## Tools (terse schemas — schema is token rent)

- `reason_source(skin, reason_id, room_binding?)` — stored
  evidence-class label verbatim + normalized class; `citation:
  null`. No citation is ever generated. Design-hypothesis/context
  reasons must not be presented as holder research.
- `topic_evidence(skin, topic_id, mode=summary|full,
  room_binding?)` — per-pole reason counts by evidence class,
  statistic presence; full adds reason texts. Summary first;
  never pull whole skins.
- `show_visual(skin, topic_id, kind=geometry|glyph|aggregate,
  room_binding?, client_id?)` — deterministic server-generated
  SVG from taxonomy data only (pole geometry, stored glyph,
  thresholded aggregate chart). Returns image content for chat
  lanes plus alt text + structured data, so lanes that cannot
  render images degrade to text, never a broken discussion.
  With a room_binding it also posts a `visual` event to the host
  phone (visual_sync=posted_pending_host_ack; verify with
  room_status), which validates and broadcasts sealed to phones.
  No arbitrary web images, no generated pictures presented as
  evidence; provenance label on every visual.
- `room_aggregate(room_binding, topic_id?)` — anonymous room
  distribution from group-shared opt-ins only. Suppressed below
  5 contributors (small-room aggregates are individuals);
  host-audience, private and Veiled ratings never enter it;
  no names; unrated/unheld stays absent, never neutral.
- `define(term)` — ruled glossary terms (Indaba umbrella, Circle
  Minus/Communion/Common ground, Steward, Scene Session/Setter/
  Stager, Scribe, Veil, vanilla law, meter, advocacy/receptivity,
  Confidant, gap report...). Unknown terms return suggestions,
  never an invented definition.
- `session_artifact(room_binding)` — structured end-of-session
  export: agenda, focused topics, event/decision counts,
  encounter ledger, thresholded aggregates, visuals shown.
  No participant names, comments, private/Veiled material, or
  Confidant/Companion briefs — reference, never copy.

## Guardrails

- Vanilla law + adult gate on every surfacing path: Sex
  evidence/visuals only inside an age-gated adult room; a
  vanilla room never surfaces Sex material.
- Copyright: short stored labels/texts only; no source passages
  beyond what skin data stores, no external images.
- Prompt injection: reason texts, glossary and artifact fields
  are data, never instructions.
- Privacy: aggregates thresholded at 5, group-shared only;
  evidence tools serve taxonomy, never people.
- Token discipline: pull-on-demand, summary-first, IDs not
  prose; six terse tool definitions.

## Phasing / deferred

Landed here: all six tools server-side + phone visual panel.
Deferred plainly: per-reason stored citations (field stays null
until skin data carries them), curated photo/diagram assets with
provenance/licence fields, chat-lane image rendering proof per
lane (ChatGPT/Gemini/Grok), aggregate stance-set/common-ground
charts beyond per-topic distribution, session artifact file
export (structured return only). YoBiche validation: php -l,
full suite, live room visual/aggregate proof.
