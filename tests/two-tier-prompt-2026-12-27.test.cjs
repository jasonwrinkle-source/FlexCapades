// Two-tier prompt (Jason 2026-12-27): paste core self-sufficient,
// MCP sage_protocol modules on demand, marker route full inline.
const fs = require("fs"); const assert = require("assert");
const room = require("../app/js/modules/10h-sentinel-room.js");
const agenda = { topics: [{ id: "xqu0076", label: "CM" }], topicIds: ["xqu0076"], steps: [], source: "t" };
const mcp = room.mcpPromptText("CODE-42", "questcapades", agenda, {});
const marker = room.focusInstruction(agenda, "state");
assert(mcp.includes("sage_protocol(module=<name>)"), "module fetch taught");
assert(mcp.includes("self-sufficient"), "core claim");
for (const m of ["story","entry","repair","silence","close","follow-through","de-escalation","accessibility","topic-sync","reasons","suggested-ratings","taxopolemics","live-config","proposed-topics"])
  assert(mcp.includes(m), "index carries " + m);
assert(!mcp.includes("TAXOPOLEMICS STRUCTURE — the map organizes"), "manual not pasted on MCP");
assert(marker.includes("MANDATORY TOPIC"), "marker keeps full inline protocol");
assert(marker.includes("TAXOPOLEMICS STRUCTURE"), "marker self-sufficient");
assert(mcp.length < marker.length, "MCP paste shorter than full paste");
const php = fs.readFileSync("site-tree/public_html/mcp-server/sage-protocol.php", "utf8");
for (const m of ["'story'","'repair'","'close'","'follow-through'","'topic-sync'","'live-config'"])
  assert(php.includes(m), "server module " + m);
assert(php.includes("function tool_sage_protocol"), "handler");
const reg = fs.readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8");
assert(reg.includes("'sage_protocol'"), "registered");
console.log("two-tier-prompt ok mcp=" + mcp.length + " marker=" + marker.length);
