"use strict";
/* MCP-native director_steer (Jason 2026-12-20 21:57 CST): bound
   chat AI pushes steering directly, no host relay. PHP pins +
   worker landing behavior. */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const mcp = fs.readFileSync(path.join(root,
  "site-tree/public_html/mcp/mcp.php"), "utf8");
const lib = fs.readFileSync(path.join(root,
  "site-tree/public_html/mcp/lib.php"), "utf8");
assert.match(mcp, /'name' => 'director_steer'/);
assert.match(mcp, /'director_steer' => 'capades\.write'/);
assert.match(mcp, /tool_director_steer\(\$name, \$args, \$auth\)/);
assert.match(mcp, /cap_director_steer\(\(string\)\$room\['room_code'\]/,
  "room stamped from binding, never caller-supplied");
assert.match(lib, /function cap_director_steer/);
assert.match(lib, /seen_client_ids/, "dedupe by client_id");
assert.match(lib, /array_slice\(\$steering, -10\)/, "10-note cap");
assert.match(lib, /substr\(trim\(\$n\), 0, 500\)/, "500-char cap");
assert.match(lib, /status != \\'cancelled\\'/);
assert.match(lib, /no live facilitator assignment/);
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
