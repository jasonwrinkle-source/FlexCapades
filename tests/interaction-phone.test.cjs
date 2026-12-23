const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const read = name => readFileSync(require("node:path").join(__dirname,"..",name),"utf8");
const src = read("app/js/modules/10h55a-sentinel-ix-cards.js"); // ix seam (split from live-core 2026-12-22)
const functions = src.slice(src.indexOf("    var ixLocal ="),src.indexOf("        return {"));
function fixture() {
    const s={me:"guest",role:"client",hostId:"host",admitted:true};
    const ctx={ui:{session:s},esc:v=>String(v).replaceAll("<","&lt;"),
        breakoutActive:s=>!!s.group,ownBreakoutGroup:s=>s.group,clearTimeout};
    vm.createContext(ctx);
    vm.runInContext(functions,ctx);
    return {ctx,s};
}
test("private cards have no broadcast action, markup or voice path",()=>{
    const {ctx,s}=fixture();
    const card={kind:"question",id:"A",title:"<img>",text:"test",revision:1,status:"open",rows:[],released:[]};
    const x={session:s,code:"code",cards:{party:[],recipient:[card]}};
    assert.doesNotMatch(ctx.ixContent(x),/<img>|data-ix-action="party"/);
    assert.match(ctx.ixContent(x),/data-ix-action="facilitator"/);
    x.cards={party:[card],recipient:[]};
    assert.match(ctx.ixContent(x),/data-ix-action="party"/);
    s.veil=true;
    assert.doesNotMatch(ctx.ixContent(x),/data-ix-action="party"/);
    assert.doesNotMatch(functions,/speak_to_room|localStorage|sessionStorage|console\.|room_status|host_comment|host_tabletop_response/);
});
test("whole room, subgroup and changed facilitator each require fresh enrollment",async()=>{
    const {ctx,s}=fixture();
    ctx.ixLocal={session:s,group:null,authority:"host"};
    assert.ok(ctx.ixAllowed(s));
    s.group={id:"a",facilitatorId:"fac",memberIds:["guest","fac"]};
    assert.ok(!ctx.ixAllowed(s));
    ctx.ixLocal={session:s,group:"a",authority:"fac"};
    assert.ok(ctx.ixAllowed(s));
    s.group.facilitatorId="new";
    assert.ok(!ctx.ixAllowed(s));
    s.group.facilitatorId="host";
    assert.equal(ctx.ixAuthority(s),null);
    s.group.facilitatorId="fac";
    s.me="fac";
    s.members={out:{admitted:true,pub:{}},guest:{admitted:true,pub:{}}};
    ctx.ui.mcp={bindingId:"test",breakout:{group_id:"a"}};
    let requested=0;
    ctx.forwardFloorToMcp=async()=>{requested++};
    ctx.ixTransport=async()=>({});
    await ctx.ixOffer(s,"out",{group:"a"});
    await ctx.ixOffer(s,"guest",{group:"b"});
    assert.equal(requested,0);
    await ctx.ixOffer(s,"guest",{group:"a"});
    assert.equal(requested,1);
    ctx.ui.mcp.breakout=null;
    await ctx.ixOffer(s,"guest",{group:"a"});
    assert.equal(requested,1);
});
test("disconnected phone rejects late events and clears credentials",async()=>{
    const {ctx,s}=fixture();
    let complete;
    ctx.ixRequest=()=>new Promise(resolve=>{complete=resolve});
    const old=ctx.ixLocal={session:s,group:null,authority:"host",reader:"reader",code:"code"};
    ctx.ixRefresh(old);
    ctx.ixReset(false);
    complete({party:[],recipient:[{text:"late"}]});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(ctx.ixLocal,null);
    assert.equal(old.reader,"");
    assert.equal(old.code,"");
    assert.equal(old.cards,null);
});
test("relay accepts only the new enrollment kinds and deployment includes server module",()=>{
    const relay=read("site-tree/public_html/hosted/api/relay.php");
    assert.match(relay,/'ix-request', 'ix-offer'/);
    assert.doesNotMatch(relay,/ix_reply|ix_poll|recipient_code/);
    assert.match(read("packaging-scripts/package-deploy.py"),/public_html\/mcp\/interactions\.php/);
});
