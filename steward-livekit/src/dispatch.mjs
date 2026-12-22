/* Explicit-dispatch entrypoint (2026-12-21 23:54): room
   entry dispatches capades-steward, LiveKit Cloud wakes the
   container, and this job runs the assignment polling
   manager for as long as its room is live. The job
   participant itself is hidden and publishes/subscribes
   nothing; the real Steward session joins separately as
   agent-<scope> through the assignment channel, hears the
   room, and answers direct voice + Steward-alone text. */
import { defineAgent } from "@livekit/agents";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { startPollingManager } = require("./worker.js");

export default defineAgent({
  entry: async (ctx) => {
    const polling = startPollingManager({ env: process.env });
    console.error("dispatch_job_started",
      ctx.room && ctx.room.name ? ctx.room.name : "room",
      polling ? polling.workerId : "no-feed");
    let resolveDone;
    const done = new Promise((resolve) => {
      resolveDone = resolve;
    });
    ctx.addShutdownCallback(async () => {
      if (polling) await polling.stop();
      resolveDone();
    });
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
    if (polling) await polling.stop();
  },
});
