// Voice control (Jason 2026-12-27): whole app speakable via Sage
// update_room_config — view/story_purpose/flank/paused typed fields,
// consent and ratings still have no keys.
const fs = require("fs");
const assert = require("assert");
const client = fs.readFileSync("app/js/modules/10h36-sentinel-config.js", "utf8");
const server = fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8");
const schema = fs.readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8");
for (const f of ["view", "story_purpose", "flank", "paused"]) {
  assert(client.includes(f + ":"), "client enum " + f);
  assert(server.includes("'" + f + "'"), "server key " + f);
  assert(schema.includes("'" + f + "'"), "schema field " + f);
}
assert(client.includes('config.view === "stager" ? "scout"'), "stager maps to scout target");
assert(client.includes('config.view === "session" ? "safety"'), "session maps to safety target");
for (const bad of ["veil:", "sharing:", "admission:", "removal:", "rating:"])
  assert(!client.includes("\n        " + bad), "no config key " + bad);
console.log("voice-control-config ok");
