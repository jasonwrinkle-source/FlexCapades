/* Flow ledger pins (2026-12-21): question queue group/private
   with asker confirmation, agreement/tension aggregate markers,
   opt-in confirmed commitments. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = read("site-tree/public_html/mcp-server/mcp.php")
  + read("site-tree/public_html/mcp-server/tool-schema.php")
  + read("site-tree/public_html/mcp-server/tool-registry.php");
const flow = read("site-tree/public_html/mcp-server/flow-ledger.php");
const room = read("app/js/modules/10h-sentinel-room.js");
const doc = read("docs/collaboration/FLOW-LEDGER.md");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
pin("server module required + room_status + host action",
  lib.includes("flow-ledger.php") &&
  lib.includes("'flow_ledger' => cap_flow_ledger_state") &&
  lib.includes("host_flow_ledger"));
pin("facilitator tool terse, write scope, dispatched",
  mcp.includes("'name' => 'flow_ledger'") &&
  mcp.includes("'flow_ledger' => ['scope' => 'capades.write'") &&
  mcp.includes("tool_flow_ledger") &&
  mcp.includes("mark_answered_proposed"));
pin("asker confirmation decides, facilitator never clears",
  flow.includes("answered_proposed") &&
  flow.includes("asker confirms") &&
  room.includes("data-flow-asker-confirm") &&
  room.includes("Did it?") &&
  !flow.includes("'answered' =>") );
pin("group vs private audience, private never broadcast",
  room.includes('value="__question_queue__"') &&
  room.includes("Question queue (for the group)") &&
  room.includes('value="__question_queue_private__"') &&
  room.includes("Question queue (ask privately)") &&
  room.includes('q.audience === "group"') &&
  flow.includes("never broadcast"));
pin("markers aggregate bands only",
  room.includes('data-flow-marker="agreement"') &&
  room.includes('data-flow-marker="tension"') &&
  flow.includes("['several', 'many']") &&
  room.includes("lostThreshold(admitted)"));
pin("commitments confirmed only, decline records nothing",
  flow.includes("empty($c['confirmed'])") &&
  room.includes("data-flow-record-commitment") && !room.includes("data-flow-commitment-confirm") &&
  room.includes("commitment_response") &&
  room.includes("Declined — nothing recorded") &&
  flow.includes("propose_commitment"));
pin("sealed flow channel direct-only",
  room.includes('"flow","flow-confirm"') &&
  room.includes('s.post("flow"') &&
  room.includes('s.post("flow-confirm"'));
pin("text is data not instructions",
  flow.includes("DATA, never") &&
  mcp.includes("data, not instructions"));
pin("marker cue sealed: not broadcast, host/facilitator render only",
  !room.includes("markers: s.flowMarkers")
  && room.includes("Markers deliberately NOT broadcast")
  && room.includes("never accepted from a")
  && room.includes("this.flowMarkers = null;")
  && room.includes("? liveFlowMarkers(s) : null"));
pin("marker cue expires both sides, relay never re-stamps",
  room.includes("MARKER_CUE_TTL_MS = 10 * 60 * 1000")
  && room.includes("topic_id: topicId || null, at: now")
  && room.includes("markers: liveFlowMarkers(s)")
  && flow.includes("never re-stamps a band")
  && flow.includes("$now - $atTs > 600")
  && !flow.includes("$markers = ['at' => gmdate('c'), 'at_ts' => time()]"));
pin("broadcast empty catch logged",
  room.includes('window.SX.sxErrLog("flow-ledger-broadcast", e)')
  && !room.includes("markers: s.flowMarkers || null }).catch(function () {})"));
pin("doc records design + limits",
  doc.includes("asker") && doc.includes("YoBiche"));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("mcp-flow-ledger PASS");
