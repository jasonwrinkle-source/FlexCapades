/* CHATGPT-2026-12-26-VOICE-1640 + Jason correction 2026-12-26:
   Discord scope speak_to_room was accepted server-side, rejected
   by the host LiveKit bridge (discord-selected-livekit-bridge-off),
   speech_sync bare rejected. VM Steward bot stopped, Jason LOCAL
   Discord bot stays on: speak_to_room routes via local bot
   speech queue on the discord assignment row; no live assignment
   = server refusal with reason; speech_sync carries
   rejection_reason and queued_for_discord_bot. */
const assert = require("assert");
const fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");

const tools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
assert(tools.includes("cap_discord_speech_queue"),
  "discord speak routes to local bot queue");
assert(tools.includes("queued_for_discord_bot"));
assert(tools.includes("could not route to the local Discord bot"),
  "refusal names reason when bot not claimed");
assert(!tools.includes("Discord Steward is stopped"),
  "no stale steward-down refusal");

const setup = read("site-tree/public_html/mcp-server/lib-rooms-setup.php");
assert(setup.includes("'speak_to_room_allowed' => $scope !== 'local'"));
assert(setup.includes("local Discord bot"));

const sync = read("site-tree/public_html/mcp-server/lib-rooms-sync.php");
assert(sync.includes("function cap_discord_speech_queue"));
assert(sync.includes("'speech_queue'"), "queue on assignment row");
assert(sync.includes("'rejection_reason' => $isRejected ? $rejReason : null"));
assert(sync.includes("'rejection_reason' => $latestReason"));
assert(sync.includes("host device rejected the speech: "));
assert(sync.includes("queued_for_discord_bot"));

const { voiceTokenSource } = require("./helpers/family-source.cjs");
const vt = voiceTokenSource();
assert(vt.includes("'speech_queue' =>"), "poll payload carries queue");

const bot = read("discord-bot/src/backup-poller.js");
assert(bot.includes("p.speech_queue"), "local bot speaks queue");

const prompt = read("app/js/modules/10h43-sentinel-mcp-binding.js");
assert(prompt.includes('opts.voiceScope === "discord"'));
assert(prompt.includes("DISCORD VOICE") &&
  prompt.includes("local Discord bot"),
  "prompt routes speak_to_room via local bot");

const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
assert(schema.includes("local Discord bot speech queue"));
console.log("discord-speak-routing ok");
