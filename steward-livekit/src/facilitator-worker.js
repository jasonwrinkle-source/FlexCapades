"use strict";
/* Isolated facilitator worker mock: one worker per voice scope
   (whole | group-N), bound to MCP with a scope-limited allowlist.
   A subgroup worker cannot hear, name, or act on another subgroup.
   STT/LLM/TTS are injected mocks; no network, no credentials. */
const ALLOWED = ["show_topic", "record_note", "record_signal",
  "room_state", "advance_topic"];
class FacilitatorWorker {
  constructor({ room, scope, mcp, stt, llm, tts, skin = "vanilla" }) {
    if (!/^(whole|group-\d+)$/.test(scope)) throw new Error("bad_scope");
    Object.assign(this, { room, scope, mcp, stt, llm, tts, skin });
    this.identity = "agent-" + scope;
    this.voiceRoom = `capades-${room}-${scope}`;
  }
  async mcpCall(tool, args = {}) {
    if (!ALLOWED.includes(tool)) throw new Error("tool_not_in_scope_allowlist");
    if (args.scope && args.scope !== this.scope)
      throw new Error("cross_scope_mcp_refused");
    return this.mcp.call(tool, { ...args, scope: this.scope, room: this.room });
  }
  /* One spoken turn: transcript in, facilitator speech out.
     Subgroup isolation is unconditional on every skin, including
     the default: a wrong or missing voice room is refused before
     transcription. A speaker name reaches the LLM only when it is
     explicitly shared in this worker's exact scope; Veiled seats
     arrive unnamed and stay unnamed. */
  async turn(audio, seat = {}) {
    if (!seat || seat.voiceRoom !== this.voiceRoom)
      throw new Error("wrong_voice_room");
    const sharedScopes = [
      ...(Array.isArray(seat.nameSharedScopes) ? seat.nameSharedScopes : []),
      ...(Array.isArray(seat.sharedScopes) ? seat.sharedScopes : []),
      ...(seat.nameSharedScope ? [seat.nameSharedScope] : []),
    ];
    const speaker = !seat.veiled && seat.name &&
      sharedScopes.includes(this.scope) ? seat.name : "a participant";
    const text = await this.stt(audio);
    const reply = await this.llm({ scope: this.scope, speaker, text });
    return { voiceRoom: this.voiceRoom, identity: this.identity,
      speech: await this.tts(reply) };
  }
}
module.exports = { FacilitatorWorker, ALLOWED };
