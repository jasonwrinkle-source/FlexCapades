const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
const floor=fs.readFileSync("app/js/modules/10h52-sentinel-floor-actions.js","utf8");
const sess=fs.readFileSync("app/js/modules/10h38-sentinel-session.js","utf8");
const php=fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php","utf8");
const tools=fs.readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php","utf8");
test("claim post carries seat identity",()=>{assert.match(floor,/post\("floor", \{ action: action, seat_id: s\.me/);assert.match(floor,/Guest \(unnamed seat\)/);});
test("host refuses seat mismatch",()=>{assert.match(sess,/msg\.seat_id !== env\.from/);});
test("forward + server validate admitted claimer, last speaker retained",()=>{
 assert.match(floor,/seat_id: f\.holder\.seat_id/);assert.match(floor,/last_speaker:/);
 assert.match(php,/floor_claimer_not_admitted/);assert.match(php,/'last_speaker' => \$lastSpeaker/);
 assert.match(tools,/last speaker \(released/);});
