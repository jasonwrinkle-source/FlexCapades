/* Steward responder pins (Jason, 2026-12-21 23:54 FK96W7):
   Steward passed transcripts but never responded — direct
   voice and Steward-alone text dead air. Root causes pinned
   here: polling container asleep in Scheduling (explicit
   dispatch wake), joined-then-dead assignment lease stranded
   claimed forever (stale heartbeat re-pends), indefinite
   waiting on the asker device (45s plain degrade). */
const fs = require("fs");
const { roomSource } = require("./helpers/family-source.cjs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const voice = read("site-tree/public_html/hosted/api/voice-token.php") +
  read("site-tree/public_html/hosted/api/voice-token-lib.php") +
  read("site-tree/public_html/hosted/api/voice-typed-asks-lib.php");
const worker = read("steward-livekit/src/worker.js");
const dispatch = read("steward-livekit/src/dispatch.mjs");
const room = roomSource();
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
pin("person/facilitator tokens dispatch capades-steward",
  voice.includes("'agentName' => 'capades-steward'")
  && voice.includes("strpos($identity, 'agent-') !== 0"));
pin("stale joined heartbeat is stranded",
  voice.includes("intval($row['joined_at']) < $now - 90"));
pin("poll sweep repends stale joined claims",
  voice.includes("OR a.joined_at < "));
pin("host relay extends only fresh heartbeat",
  voice.includes("OR joined_at > :now - 90"));
pin("assignment_update repends dead claim, updated=0",
  voice.includes("assignmentStranded($askRow, $now)")
  && voice.includes("if ($repended) $updated = 0;"));
pin("worker registers explicit dispatch agent",
  worker.includes('agentName: "capades-steward"')
  && worker.includes("new agents.AgentServer(opts)")
  && worker.includes("WorkerPermissions(\n      false, false, false, false, [], true)"));
pin("dispatch job hidden participant, main process is ONE poller",
  dispatch.includes("defineAgent")
  && dispatch.includes("ctx.connect()")
  && dispatch.includes("MAIN process polling")
  && !dispatch.includes("startPollingManager")
  && worker.includes("function startPollingManager"));
pin("unique worker id per process",
  worker.includes("function uniqueWorkerId")
  && worker.includes("process.pid"));
pin("asker timeout degrade, late answer replaces",
  room.includes("Steward did not answer just now")
  && room.includes("ask.timedOut = true")
  && room.includes("(!a.answer || a.timedOut)"));
pin("steward labels, not facilitator, on asker device",
  room.includes("Steward (only you)")
  && room.includes("Waiting for Steward")
  && !room.includes("Waiting for the facilitator"));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("steward-responder: PASS");
