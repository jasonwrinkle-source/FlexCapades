"use strict";
/* Explicit mic consent + hard usage limits. Joining voice is not
   consent to a live mic: prompt first, mute one tap, host can
   never grant for a guest. Limits are hard: exceeding one falls
   back to nonvoice, never to a paid upgrade. */
class MicConsent {
  constructor(seatId) { this.seatId = seatId; this.state = "idle"; this.muted = true; }
  prompt() { if (this.state === "idle") this.state = "prompted"; return this.state; }
  grant(bySeatId) {
    if (bySeatId !== this.seatId) throw new Error("host_cannot_grant_for_guest");
    if (this.state !== "prompted") throw new Error("consent_not_prompted");
    this.state = "granted"; this.muted = false; return this.state;
  }
  deny() { this.state = "denied"; this.muted = true; return this.state; }
  toggleMute() { if (this.state === "granted") this.muted = !this.muted; return this.muted; }
  revoke() { this.state = "idle"; this.muted = true; }
  get micLive() { return this.state === "granted" && !this.muted; }
}
class UsageLimits {
  constructor({ maxConcurrent = 60, maxSessionMinutes = 180,
    maxParticipantMinutes = 10000, now = () => Date.now() } = {}) {
    Object.assign(this, { maxConcurrent, maxSessionMinutes,
      maxParticipantMinutes, now });
    this.active = 0; this.startedAt = null; this.participantMinutes = 0;
  }
  join() {
    if (this.active >= this.maxConcurrent)
      return { ok: false, fallback: "nonvoice", reason: "concurrency_cap" };
    if (!this.startedAt) this.startedAt = this.now();
    if (this.sessionMinutes() >= this.maxSessionMinutes)
      return { ok: false, fallback: "nonvoice", reason: "session_cap" };
    if (this.participantMinutes >= this.maxParticipantMinutes)
      return { ok: false, fallback: "nonvoice", reason: "usage_cap" };
    this.active += 1; return { ok: true };
  }
  leave(minutes = 0) { this.active = Math.max(0, this.active - 1);
    this.participantMinutes += minutes; }
  sessionMinutes() { return this.startedAt
    ? (this.now() - this.startedAt) / 60000 : 0; }
}
module.exports = { MicConsent, UsageLimits };
