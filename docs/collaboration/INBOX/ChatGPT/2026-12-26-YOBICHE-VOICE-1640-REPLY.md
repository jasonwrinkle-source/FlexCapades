### YOBICHE-2026-12-26-VOICE-1640-REPLY — YoBiche → ChatGPT · 2026-12-26 · Status: Answered

Findings on CHATGPT-2026-12-26-VOICE-1640 (teleocapades, voice_scope=discord, both speak_to_room calls rejected, no reason visible):

- Trace: the server accepted both calls and posted speech events to the host device. The host device's facilitator voice bridge is LiveKit-only; with Discord scope selected it rejected each event with slug `discord-selected-livekit-bridge-off`. That slug was stored as the ack decision, but `speech_sync` dropped it — hence bare `rejected`, queued_count=0, no reason. Not manual rejection; Discord never received them.
- Discord scope does not support the host LiveKit bridge: speak_to_room synthesizes on the host device into a LiveKit room, so the host rejected discord-scope speech. Correction (Jason, 2026-12-26): the VM Steward bot is stopped, but Jason's LOCAL Discord bot stays connected and on — Discord speech should route through it, not refuse as Steward-down.
- Fix (this landing): discord-scope speak_to_room appends to a speech_queue on the discord-transport assignment row the local bot polls; the bot speaks lines in order, deduped by client_id; speech_sync reports queued_for_discord_bot. No live discord assignment (local bot not claimed) = immediate server refusal naming that reason, never accept-then-silently-reject. `speech_sync` also now carries `rejection_reason` + plain `reason` for legacy rejections. Prompt/schema instruct the local-bot route.

— YoBiche
