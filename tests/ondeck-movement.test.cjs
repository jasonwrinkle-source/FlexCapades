const {readFileSync}=require("node:fs");const vm=require("node:vm");const assert=require("node:assert/strict");
const src=readFileSync("app/js/modules/03d4-outline-ondeck.js","utf8");
function extract(name){const m=`function ${name}(`;let s=src.indexOf(m);assert.ok(s>=0,name);let i=src.indexOf("{",s),d=0,str=null,esc=false;for(;i<src.length;i++){const c=src[i];if(str){if(esc)esc=false;else if(c==="\\")esc=true;else if(c===str)str=null;continue;}if(c==='"'||c==="'"||c==="`"){str=c;continue;}if(c==="/"&&src[i+1]==="/"){i=src.indexOf("\n",i);continue;}if(c==="{")d++;else if(c==="}"){d--;if(!d)return src.slice(s,i+1);}}throw new Error(name);}
const ctx={console};vm.createContext(ctx);
vm.runInContext(extract("sxOnDeckMovementLines"),ctx);
// give/receive + appetites + reason, explicit basis, one unchanged
let lines=ctx.sxOnDeckMovementLines({give:40,receive:90},{},{give:20,receive:90},
 {poles:{give:75,receive:90},receptivity:{},appetites:{give:60,receive:90},basis:"explicit"},
 [{text:"full toybox",weight:75,basis:"stated",recorded:null}]);
let t=lines.join("\n");
assert.ok(t.includes("Movement from the discussion (explicit):"),t);
assert.ok(t.includes("Advocacy give: +40 → +75 (▲ +35)"),t);
assert.ok(t.includes("Advocacy receive: +90 → +90 (unchanged)"),t);
assert.ok(t.includes("Appetite give: +20 → +60 (▲ +40)"),t);
assert.ok(t.includes("Appetite receive: +90 → +90 (unchanged)"),t);
assert.ok(t.includes("Reason added: full toybox (stated) new → +75"),t);
// line topic, inferred, downward delta, new receptivity
lines=ctx.sxOnDeckMovementLines({line:-20},null,null,
 {poles:{line:-60},receptivity:{line:5},appetites:{},basis:"inferred"},[]);
t=lines.join("\n");
assert.ok(t.includes("(inferred)"),t);
assert.ok(t.includes("Advocacy line: -20 → -60 (▼ -40)"),t);
assert.ok(t.includes("Receptivity line: new → +5"),t);
// single pole, no basis defaults inferred, reason change
lines=ctx.sxOnDeckMovementLines({"this-appeals":10},{},null,
 {poles:{"this-appeals":38},receptivity:{},appetites:{}},
 [{text:"quiet joy",weight:50,basis:"inferred",recorded:20}]);
t=lines.join("\n");
assert.ok(t.includes("Advocacy this-appeals: +10 → +38 (▲ +28)"),t);
assert.ok(t.includes("Reason added: quiet joy (inferred) +20 → +50 (▲ +30)"),t);
// basis preserved into pending (source pin)
const mt=(readFileSync("app/js/modules/05b3a-zero-profile-selection.js","utf8") + readFileSync("app/js/modules/05b3b-zero-profile-pasteback-parse.js","utf8") + readFileSync("app/js/modules/05b3c-zero-profile-pending-write.js","utf8"));
assert.ok(mt.includes("basis: p.basis || null"),"pending keeps basis");
assert.ok(mt.includes("sxMapTalkRecordedAppetites"),"recorded appetites helper");
console.log("ondeck-movement ok");
