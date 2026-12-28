/* Conversation capture wires (Jason, 2026-12-27): changed-mind
   private-by-default with explicit share, Veiled/private never
   ride close-out, parked packet mirrors to server, influential
   tap invites Moment capture, typed participation is not quiet,
   disagreement loop + quiet counters in Part 2, Sage
   search_topics cross-map bridge with vanilla law. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
function read(p) { return fs.readFileSync(path.join(root, p), "utf8"); }

const conv = read("app/js/modules/10j-convergence.js");
pin("close-out filters withdrawn/Veiled/non-group changed minds",
  conv.includes("!e.withdrawn && !e.veiled") &&
  conv.includes('e.audience === "group"'));
pin("changed-mind private by default, share tick for group",
  conv.includes("data-conv-changed-share") &&
  conv.includes("shareBox && shareBox.checked"));
pin("changed-mind carries mattered reason + pole + session",
  conv.includes("mattered: curReason") &&
  conv.includes("poleId: curReason") &&
  conv.includes("sessionId: s.code"));
pin("carryover mirrors to server host_carryover",
  conv.includes('action: "host_carryover"') &&
  conv.includes("Parked questions are live on the"));

const moment = read("app/js/modules/10h18-sentinel-respond-render.js");
pin("Moment share checkbox, unchecked private default",
  moment.includes("data-conv-changed-share") &&
  moment.includes("unchecked: private"));

const reasons = read("app/js/modules/10h34-sentinel-reason-actions.js");
pin("influential tap stamps capture + invites Moment",
  reasons.includes("_influentialCaptures") &&
  reasons.includes("Respond > Moment"));

const ledger = read("app/js/modules/10h4-conversational-ledger.js");
pin("typed participation is not quiet",
  ledger.includes("seat.comments > 0) return false"));

const part2 = read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js");
pin("Part 2 disagreement loop + would-move parked",
  part2.includes("name the crux, steelman each side") &&
  part2.includes("kind=question status=parked"));
pin("Part 2 quiet counters + cross-map search",
  part2.includes("invite-quiet-seats") &&
  part2.includes("search_topics by question meaning"));

const proto = read("site-tree/public_html/mcp-server/sage-protocol.php");
pin("disagreement protocol module + index list",
  proto.includes("'disagreement' =>") &&
  proto.includes("de-escalation, disagreement, accessibility"));
pin("silence module covers quiet person + typed counts",
  proto.includes("quiet PERSON") &&
  proto.includes("Typed participation counts"));

const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
const registry = read("site-tree/public_html/mcp-server/tool-registry.php");
const handler = read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php");
pin("search_topics schema + registry + handler",
  schema.includes("'name' => 'search_topics'") &&
  registry.includes("'search_topics' =>") &&
  handler.includes("function tool_search_topics"));
pin("search_topics vanilla law from bound room skin",
  handler.includes("cap_is_adult_skin($roomSkin)") &&
  handler.includes("meaning-index.json"));

if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("conversation-capture: all pass");
