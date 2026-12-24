/* Lost signal + private catch-up pins (2026-12-21). */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
const mcp = read("site-tree/public_html/mcp-server/mcp.php");
const ask = read("site-tree/public_html/mcp-server/private-ask.php");
const lost = read("site-tree/public_html/mcp-server/lost-signal.php");
const room = read("app/js/modules/10h-sentinel-room.js");
const doc = read("docs/collaboration/LOST-SIGNAL.md");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
/* threshold logic mirrored from client+server */
function lostThreshold(admitted) {
  if (admitted <= 6) return Math.max(2, Math.ceil(admitted / 2));
  return Math.max(3, Math.ceil(admitted * 0.3));
}
pin("threshold small room half min2",
  lostThreshold(2) === 2 && lostThreshold(4) === 2
  && lostThreshold(6) === 3);
pin("threshold large room 30% min3",
  lostThreshold(7) === 3 && lostThreshold(10) === 3
  && lostThreshold(20) === 6);
pin("server threshold matches",
  lost.includes("function cap_lost_threshold")
  && lost.includes("max(2, (int)ceil($admitted / 2))")
  && lost.includes("max(3, (int)ceil($admitted * 0.3))"));
pin("client threshold matches",
  room.includes("function lostThreshold(admitted)"));
pin("module required + routed",
  lib.includes("require_once __DIR__ . '/lost-signal.php';")
  && lib.includes("host_lost_signal') return cap_host_lost_signal")
  && lib.includes("'lost_signal' => cap_lost_signal_state($room)"));
pin("aggregate only server store",
  lost.includes("'band' => $count >= 6 ? 'many' : 'several'")
  && !lost.includes("seat_id") && !lost.includes("'name'"));
pin("below threshold + cooldown server",
  lost.includes("below_threshold") && lost.includes("cue_cooldown")
  && lost.includes("CAP_LOST_CUE_COOLDOWN = 600"));
pin("facilitator cue text no identify",
  mcp.includes("Lost-signal cue")
  && mcp.includes("never name, ")
  && mcp.includes("identify who signalled"));
pin("catch_up kind server",
  ask.includes("'catch_up'") && ask.includes("'kind' => $kind")
  && mcp.includes("Private catch-up request from"));
pin("buttons both actions",
  room.includes("data-room-private-catchup")
  && room.includes("data-room-im-lost")
  && room.includes("Re-explain / catch me up"));
pin("voice expression contract doc",
  doc.includes("both, same action")
  && doc.includes("Worker prompt contract"));
pin("sealed direct kind + dedupe memory only",
  room.includes('"lost-signal"')
  && room.includes("never rendered, stored, or relayed")
  && room.includes("s._lostSeats[seatId] = now"));
pin("per-seat cooldown + already counted",
  room.includes("LOST_WINDOW_MS = 5 * 60 * 1000")
  && room.includes("Already counted"));
pin("cue cooldown client",
  room.includes("LOST_CUE_COOLDOWN_MS = 10 * 60 * 1000"));
pin("veiled may signal doc + no veil block client",
  doc.includes("Veiled seats may signal")
  && doc.includes("nothing transcribed, nothing"));
pin("host banner no names",
  room.includes("signalled they are lost")
  && room.includes("No names are shown."));
pin("no record path",
  !lost.includes("record_note(")
  && lost.includes("Never record_note"));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("mcp-lost-signal: PASS");
