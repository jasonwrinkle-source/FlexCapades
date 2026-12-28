"use strict";
/* MCP-native director_steer (Jason 2026-12-20 21:57 CST): bound
   chat AI pushes steering directly, no host relay. PHP pins +
   worker landing behavior. */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
/* MCP family: endpoint + schema + registry + room tools;
   lib family: lib.php + lib-rooms-*.php (carves). */
const mcp = ["mcp.php", "tool-schema.php", "tool-registry.php",
  "mcp-room-tools-lib.php", "mcp-helpers-lib.php"].map((f) =>
  fs.readFileSync(path.join(root,
    "site-tree/public_html/mcp-server/" + f), "utf8")).join("\n");
const lib = fs.readdirSync(path.join(root,
    "site-tree/public_html/mcp-server"))
  .filter((f) => /^lib(-.*)?\.php$/.test(f)).sort()
  .map((f) => fs.readFileSync(path.join(root,
    "site-tree/public_html/mcp-server/" + f), "utf8")).join("\n");
assert.match(mcp, /'name' => 'director_steer'/);
assert.match(mcp, /'director_steer' => \['scope' => 'capades\.write'/);
assert.match(mcp, /function tool_director_steer\(string \$name, array \$args, array \$auth\)/);
assert.match(mcp, /'handler' => 'tool_director_steer'/);
assert.match(mcp, /\$voiceRoom = cap_voice_room_code\(\$room\);[\s\S]{0,160}cap_director_steer\(\$voiceRoom,/,
  "room stamped from binding, never caller-supplied");
assert.match(lib, /function cap_director_steer/);
assert.match(lib, /seen_client_ids/, "dedupe by client_id");
assert.match(lib, /array_slice\(\$steering, -10\)/, "10-note cap");
assert.match(lib, /substr\(trim\(\(string\)\$n\), 0, 500\)/, "500-char cap");
assert.match(lib, /status != \\'cancelled\\'/);
assert.match(lib, /no live (?:facilitator|Sage) assignment/);
/* Shared director record shape (YoBiche gate 2026-12-20): both
   writers — MCP cap_director_steer and voice-token director_steer
   — write id-stamped steering notes + id-stamped verbatim and
   preserve seen_client_ids, so cross-path retries still dedupe
   and poll replay dedupes worker-side. */
const voiceToken = ["voice-token.php", "voice-token-store-lib.php",
  "voice-token-facilitator-actions-lib.php"].map((f) =>
  fs.readFileSync(path.join(root,
    "site-tree/public_html/hosted/api/" + f), "utf8")).join("\n");
for (const [name, src] of [["mcp-server/lib.php", lib],
    ["voice-token family", voiceToken]]) {
  assert.match(src, /'seen_client_ids' => array_slice\(\$seen, -50\)/,
    name + " preserves seen_client_ids");
  assert.match(src, /\['id' => bin2hex\(random_bytes\(8\)\)/,
    name + " stamps note/verbatim ids");
  assert.match(src, /'legacy-' \. md5\(/,
    name + " normalizes legacy plain-string records");
  assert.doesNotMatch(src, /'verbatim' => \$verbatim !== '' \? substr\(/,
    name + " never writes plain-string verbatim");
}
assert.doesNotMatch(lib, /\$steering\[\] = \$n;/,
  "mcp writer never appends plain-string steering");
(async () => {
  const { FacilitatorSession } = require("../src/session");
  const systems = [];
  const s = new FacilitatorSession({ room: "R1", scope: "whole",
    skin: "quest", mcp: { call: async () => ({ ok: true }) },
    stt: async () => "hello",
    llm: async ({ system }) => { systems.push(system); return "ok"; },
    tts: async (t) => Buffer.from(t), speak: async () => {} });
  s.joinSeat({ id: "seat-1" });
  s.addSteering("invite the quiet seat");
  await s.turn("audio", { id: "seat-1", voiceRoom: s.voiceRoom,
    consentGranted: true, skin: "quest" });
  assert.match(systems[0], /invite the quiet seat/,
    "steering lands in worker next reply");
  console.log("mcp-director-steer PASS");
})().catch((e) => { console.error(e); process.exit(1); });
