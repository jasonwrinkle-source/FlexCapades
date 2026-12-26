/* CHATGPT-2026-12-26-VOICE-1640: Discord scope speak_to_room was
   accepted server-side, rejected by the host device
   (discord-selected-livekit-bridge-off), and speech_sync showed a
   bare rejected with no reason while the prompt kept instructing
   speak_to_room. Steward bots stopped 2026-12-22: no Discord
   speech path. Server must refuse immediately with the reason,
   speech_sync must surface rejection reasons, prompt/schema must
   stop instructing it. */
const assert = require("assert");
const fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");

const tools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
assert((tools.match(/cap_room_voice_scope\(\$room\) === 'discord'/g) || [])
  .length === 2, "speak_to_room + director_steer refuse when discord");
assert(tools.includes("discord-selected-livekit-bridge-off"),
  "refusal names the rejection reason");
assert(tools.includes("Discord Steward is stopped"),
  "refusal says why");

const setup = read("site-tree/public_html/mcp-server/lib-rooms-setup.php");
assert(setup.includes("'speak_to_room_allowed' => $scope === 'livekit'"));
assert(setup.includes("'steward_allowed' => $scope === 'livekit'"));
assert(setup.includes("DISCORD scope: the Discord Steward is stopped"));

const sync = read("site-tree/public_html/mcp-server/lib-rooms-sync.php");
assert(sync.includes("'rejection_reason' => $rejReason"),
  "recent_spoken carries rejection reason");
assert(sync.includes("'rejection_reason' => $latestReason"),
  "speech_sync top level carries rejection reason");
assert(sync.includes("host device rejected the speech: "),
  "speech_sync plain reason");

const prompt = read("app/js/modules/10h43-sentinel-mcp-binding.js");
assert(prompt.includes('opts.voiceScope === "discord"'),
  "prompt has discord branch");
assert(prompt.includes("DISCORD VOICE") &&
  prompt.includes("Do NOT call speak_to_room or director_steer"),
  "prompt stops instructing speak_to_room on discord");

const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
assert(schema.includes("LiveKit scope only"),
  "tool schema says livekit only");
console.log("discord-speak-refusal ok");
