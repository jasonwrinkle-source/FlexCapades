/* Explicit-dispatch entrypoint (2026-12-21 23:54): room
   entry dispatches capades-steward, LiveKit Cloud wakes the
   container and keeps it awake; the MAIN process polling
   manager is the ONE poller. Job-side polling duplicated
   it (2026-12-22): two managers claimed the same room,
   joined as the same agent-<scope> identity, and kicked
   each other in a rejoin loop — Steward never stayed long
   enough to answer. The job
   participant itself is hidden and publishes/subscribes
   nothing; the real Steward session joins separately as
   agent-<scope> through the assignment channel, hears the
   room, and answers direct voice + Steward-alone text. */
import { defineAgent } from "@livekit/agents";


export default defineAgent({
  entry: async (ctx) => {
    console.error("dispatch_job_started",
      ctx.room && ctx.room.name ? ctx.room.name : "room",
      "main-poller");
    let resolveDone;
    const done = new Promise((resolve) => {
      resolveDone = resolve;
    });
    ctx.addShutdownCallback(async () => { resolveDone(); });
    try {
      await ctx.connect();
    } catch (e) {
      console.error("dispatch_connect_failed",
        String((e && e.message) || e));
    }
    if (ctx.room && typeof ctx.room.on === "function") {
      ctx.room.on("disconnected", () => resolveDone());
    }
    await done;
  },
});
