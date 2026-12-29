const assert = require('node:assert/strict');
const mod = name => require('../app/js/modules/' + name + '.js');
const consent = mod('10h9-sentinel-share-consent').create({uniq: xs => [...new Set(xs)]});
const floor = mod('10h52-sentinel-floor-actions').create({});
const overlay = mod('10h24-sentinel-group-overlay-render').create(floor);
const host = {admitted:true, profileUuid:'me'};
const s = {role:'host', me:'h', members:{h:host}, share:{audience:'host'},
    info:{distribution:'everyone'}, agenda:{topicIds:['a','b']}};
let reads = 0;
const api = mod('10h43-sentinel-mcp-binding').create({
    ...consent, flattenRatingLeaves:overlay.flattenRatingLeaves,
    flankLabels:()=>['advocacy','receptivity'], breakoutActive:r=>r.breakout,
    isConsoleOnly:r=>r.members.h.consoleOnly, ownProfileIdentity:()=>({pid:'own',uuid:'me'}),
    ownSharedRatings:()=>{reads++; return {a:{p:{a:20}}, b:{p:{a:91}}, other:100};}
});
const solo = () => api.openingForRoom(s,null,true);
const group = () => api.openingForRoom(s,null,false);
assert.match(solo(), /"topic":"b".*"range":\[91\]/);
s.share.audience='private';
assert.equal(solo(),'');
assert.equal(reads,1);
s.share.audience='host';
const seat = (uuid,n)=>({admitted:true,profileUuid:uuid,share:{audience:'group'},ratings:{a:{p:{a:n}}}});
s.members.x=seat('one',40);
assert.equal(group(),'');
assert.equal(reads,1);
s.members.y=seat('one',80);
assert.equal(group(),'');
s.members.y.profileUuid='two';
assert.match(group(), /"range":\[40,80\]/);
assert.doesNotMatch(group(), /91|"one"|"two"/);
s.members.y.ratings.a.p={b:80};
assert.equal(group(),'');
s.members.y=seat('two',40);
assert.match(group(), /"range":\[40\]/);
for(const change of [{admitted:false},{veil:true},{consoleOnly:true},{activeSurface:false},
    {share:{audience:'host'}},{share:{audience:'group',veiled:true}},{ratings:{a:{p:{veiled:true,a:12}}}},{ratings:{a:{veiled:true,p:{a:20}}}}]){
    s.members.y={...seat('two',40),...change};
    assert.equal(group(),'');
}
s.share.audience='group';
assert.match(group(), /"range":\[20,40\]/);
s.breakout=true;
assert.equal(group(),'');
s.breakout=false;
global.window={SX:{sxConvergence:{carryoverRecapText:()=> 'approved parked question'}}};
assert.equal(group(),'approved parked question');
assert.equal(api.openingForRoom(s,{id:'subgroup'},false),'');
window.SX.sxConvergence.carryoverRecapText=()=>{throw Error('unavailable')};
assert.equal(group(),'');
delete global.window;
console.log('Sage opening checks passed');
