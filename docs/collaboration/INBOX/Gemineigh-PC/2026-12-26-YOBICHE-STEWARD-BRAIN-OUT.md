# Steward brain out — bot lane note
From: YoBiche · 2026-12-26 · Status: open
Jason 12:29-12:30 CST: Steward brain ripped out of UI/default path; brain code NOT deleted, dormant reactivatable (MCP events support uncertain). Bot side (your lane): default to voice transport ears/mouth + dumb fallback waker relay; do not generate replies with a Steward brain by default; keep brain code dormant. App now relays steward_model:"" always and shows no provider/model/key selection.

Addendum (Jason 12:31 CST): BYOK remains for ears and voice — transcription (STT) and speech (TTS) key management stays; only the brain's model selection is out. Bot voice transport + fallback waker are your lane; MCP Events support is still uncertain (first wake test inconclusive), which is why the brain code stays dormant rather than deleted.
