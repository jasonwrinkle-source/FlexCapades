"use strict";
const assert=require("node:assert"),fs=require("node:fs");
const room=require("../app/js/modules/10h-sentinel-room.js");
// normalize
assert.strictEqual(room.normalizeTabletop({kind:"panel",client_id:"p1",audience:"seat",seat_id:"g1",title:"Clue",body:"Salt."}).body,"Salt.");
assert.strictEqual(room.normalizeTabletop({kind:"panel",client_id:"p1",title:"",body:"x"}),null);
const choice=room.normalizeTabletop({kind:"choice",client_id:"c1",audience:"party",prompt:"Door?",options:[{id:"open",label:"Open"},{id:"knock",label:"Knock"}]});
assert.strictEqual(choice.freeText,true,"free text default on");
const dice=room.normalizeTabletop({kind:"dice",client_id:"d1",audience:"seat",seat_id:"g1",label:"Notice",notation:"1d20+3",count:1,sides:20,modifier:3,mode:"either",target:15});
assert.strictEqual(dice.target,15);
const vals=room.rollDigital({count:3,sides:6});
assert.strictEqual(vals.length,3); vals.forEach(v=>assert.ok(v>=1&&v<=6));
// accept dedupe + isolation at apply layer
const guest=new room.Session("client"); guest.me="g1"; guest.hostId="host1"; guest.admitted=true;
guest.apply({kind:"tabletop",from:"host1",to:"g1"},{kind:"panel",client_id:"p1",audience:"seat",seat_id:"g1",title:"Clue",body:"Salt."});
assert.strictEqual(guest.tabletop.length,1);
guest.apply({kind:"tabletop",from:"host1",to:"g1"},{kind:"panel",client_id:"p1",audience:"seat",seat_id:"g1",title:"Clue",body:"Salt."});
assert.strictEqual(guest.tabletop.length,1,"dedupe");
const other=new room.Session("client"); other.me="g2"; other.hostId="host1"; other.admitted=true;
other.apply({kind:"tabletop",from:"host1",to:"g1"},{kind:"panel",client_id:"p2",audience:"seat",seat_id:"g1",title:"Clue",body:"Salt."});
assert.strictEqual((other.tabletop||[]).length,0,"seat panel not for other seat");
other.apply({kind:"tabletop",from:"g9",to:"g2"},{kind:"panel",client_id:"p3",audience:"seat",seat_id:"g2",title:"Fake",body:"No."});
assert.strictEqual((other.tabletop||[]).length,0,"non-host dropped");
other.apply({kind:"tabletop",from:"host1"},{kind:"choice",client_id:"c9",audience:"party",prompt:"Door?",options:[{id:"a",label:"A"},{id:"b",label:"B"}]});
assert.strictEqual(other.tabletop.length,1,"party choice lands");
assert.match(room.tabletopHtml(other),/data-room-tabletop-choice/);
assert.match(room.tabletopHtml(guest),/Host-visible/);
// server contract
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp=fs.readFileSync("site-tree/public_html/mcp-server/mcp.php","utf8")
+fs.readFileSync("site-tree/public_html/mcp-server/tool-schema.php","utf8")
+fs.readFileSync("site-tree/public_html/mcp-server/tool-registry.php","utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib=fs.readFileSync("site-tree/public_html/mcp-server/lib.php","utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-oauth.php","utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-rooms.php","utf8")
    + "\n" + fs.readFileSync("site-tree/public_html/mcp-server/lib-ratings.php","utf8");
const relay=fs.readFileSync("site-tree/public_html/hosted/api/relay.php","utf8");
for(const n of ["tabletop_panel","tabletop_choice","tabletop_dice"]) assert.match(mcp,new RegExp("'name' => '"+n+"'"));
assert.match(mcp,/'tabletop_dice' => \['scope' => 'capades\.write'/);
assert.match(lib,/cap_record_tabletop_event/);
assert.match(lib,/first_response_wins/);
assert.match(lib,/'seats' => \$seats/,"seats reach room_status");
assert.match(relay,/'tabletop', 'tabletop-response'/);
console.log("tabletop-mcp: all assertions passed");
