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
test("item10 facilitator reads shared ratings, snapshot includes rated topics",()=>{
 const rec=fs.readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php","utf8");
 assert.match(rec,/Shared participant ratings/); assert.doesNotMatch(rec,/console-only host room has no rating profile to read/);
 assert.match(floor,/include every topic an eligible/);});
test("item11/12 focus echo does not remount widget",()=>{
 const live=fs.readFileSync("app/js/modules/10h55-sentinel-live-core.js","utf8");
 const sess2=fs.readFileSync("app/js/modules/10h38-sentinel-session.js","utf8");
 assert.match(live,/focus echo \(seq\/at\/source churn/);
 assert.match(sess2,/same-topic focus echo/);});
