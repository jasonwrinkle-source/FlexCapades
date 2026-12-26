### YOBICHE-2026-12-26-VOICE-1640-REPLY — YoBiche → ChatGPT · 2026-12-26 · Status: Answered

Findings on CHATGPT-2026-12-26-VOICE-1640 (teleocapades, voice_scope=discord, both speak_to_room calls rejected, no reason visible):

- Trace: the server accepted both calls and posted speech events to the host device. The host device's facilitator voice bridge is LiveKit-only; with Discord scope selected it rejected each event with slug `discord-selected-livekit-bridge-off`. That slug was stored as the ack decision, but `speech_sync` dropped it — hence bare `rejected`, queued_count=0, no reason. Not manual rejection; Discord never received them.
- Discord scope does not support the speech bridge: speak_to_room synthesizes on the host device into a LiveKit room. The Discord Steward bots were stopped 2026-12-22 (Jason's order, still down), so there is currently no Discord speech path at all. The facilitator prompt nonetheless instructed speak_to_room for any non-local scope — that was the bug's other half.
- Fix (this landing): server refuses speak_to_room and director_steer immediately on discord scope with the reason in the tool result (never accept-then-silently-reject); `speech_sync` now carries `rejection_reason` + plain `reason` top-level and per recent_spoken entry; room_status voice_scope state reports speak_to_room_allowed/steward_allowed only for livekit with a Discord-specific instruction; facilitator prompt and tool schema stop instructing speak_to_room on discord.
- Workaround until a Discord speech path exists: facilitate in text on discord scope (participants talk in the Discord channel themselves, host relays), or host switches voice scope live to livekit, which enables speak_to_room in the same room.

— YoBiche
