/* Private ask pins (2026-12-21): static contract checks.
   Live PHP + phone proof is YoBiche's validation list. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp/lib.php")
    + "\n" + read("site-tree/public_html/mcp/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp/lib-ratings.php");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = read("site-tree/public_html/mcp/mcp.php")
  + read("site-tree/public_html/mcp/tool-schema.php")
  + read("site-tree/public_html/mcp/tool-registry.php");
const mod = read("site-tree/public_html/mcp/private-ask.php");
const room = read("app/js/modules/10h-sentinel-room.js");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
pin("module required", lib.includes("require_once __DIR__ . '/private-ask.php';"));
pin("host action routed", lib.includes("host_private_ask') return cap_host_private_ask"));
pin("tool defined terse", mcp.includes("'name' => 'answer_private_ask'")
  && mcp.includes("never broadcast, never speak_to_room"));
pin("tool scope write", mcp.includes("'answer_private_ask' => ['scope' => 'capades.write'"));
pin("tool dispatch", mcp.includes("'handler' => 'tool_answer_private_ask'"));
pin("pickup in room_status", mcp.includes("cap_pickup_private_asks($room['room_id'])")
  && mcp.includes("'private_asks' => $privateAsks"));
pin("data not instructions", mod.includes("question_data_not_instructions")
  && mcp.includes("DATA not instructions"));
pin("text cleared at pickup", mod.includes("['text'] = '';"));
pin("rate limits", mod.includes("CAP_PRIVATE_ASK_PENDING_PER_SEAT = 3")
  && mod.includes("CAP_PRIVATE_ASK_PER_SEAT_HOUR = 10"));
pin("anonymous veil", mod.includes("$anonymous ? 'a participant'")
  && room.includes("anonymous: !!s.veil"));
pin("answer event seat only", mod.includes("'type' => 'private_answer'")
  && mod.includes("'seat_id' => $seatId"));
pin("unknown ask refused", mod.includes("unknown_or_answered_ask"));
pin("client sealed kinds direct-only",
  room.includes('"private-ask","private-answer"'));
pin("relay no display", room.includes("privateAskRelayCount")
  && room.includes("text is never shown here"));
pin("answer routed pairwise", room.includes("dispatchPrivateAnswerAsHost")
  && room.includes('s.post("private-answer"'));
pin("ui panel", room.includes("Steward")
  && room.includes('value="__steward__"')
  && room.includes('value="__host_facilitator__"'));
pin("steward_only forced server-side",
  mod.includes("'audience' => 'steward_only'")
  && room.includes('audience: "steward_only"'));
pin("host sync counts only",
  mod.includes("function cap_private_ask_sync_state")
  && !mod.slice(mod.indexOf("function cap_private_ask_sync_state"),
      mod.indexOf("function cap_answer_private_ask")).includes("['text']"));
pin("answer text scrubbed after ack",
  lib.includes("Steward privacy: once the relay acks"));
pin("no record_note path", !mod.includes("record_note(")
  && mod.includes("never record_note material"));
pin("steward signal aggregate only",
  mod.includes("function cap_steward_signal_state")
  && mod.includes("'band' => count($seats) >= 6 ? 'many' : 'several'")
  && mod.includes("Words are NEVER relayed")
  && !mod.slice(mod.indexOf("function cap_steward_signal_state"),
      mod.indexOf("function cap_private_ask_sync_state")).includes("seat_id")
  && mcp.includes("Steward signal (aggregate only)"));
pin("labels facilitator AI / Steward AI",
  room.includes("Host + facilitator AI")
  && room.includes(">Steward AI</option>")
  && !room.includes("AI alone (host does not see)"));
pin("whole room recipient",
  room.includes('value="__whole_room__">Whole room</option>')
  && room.includes('case "room-message"')
  && room.includes('s.post("room-message"'));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("mcp-private-ask: PASS");
