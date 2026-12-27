// Candidate integrity only. Live host and storage tests remain mandatory.
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=p=>fs.readFileSync(p,"utf8");
const ctx={window:{location:{hostname:"thana.capades.io",search:"",href:"https://thana.capades.io/"}},document:{readyState:"loading",addEventListener(){}},URL,URLSearchParams};
vm.runInNewContext(read("app/js/skin-catalog.js"),ctx);
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("thana.capades.io"),"thanacapades");
const skin=JSON.parse(read("app/data/skins/thanacapades.json"));
const topics=skin.categories.flatMap(c=>c.subcategories.flatMap(s=>s.topics));
const ids=new Set();
for (const {id,research,poles} of topics) {
 assert.match(id,/^xmo00(0[1-9]|[1-3][0-9]|4[0-9])$/);
 for (const pole of poles) for(const reason of research[pole.key].reasonList){
   assert.ok(reason.id.startsWith("R:"+id+":"+pole.key+"#"));
   assert.ok(!ids.has(reason.id)); ids.add(reason.id);
 }
}
assert.equal(ids.size,379);
for(const surface of [skin.about,...[skin.scribe,skin.sceneSetter].map(s=>s.prompt.rules.join(" "))]){
 for(const phrase of [/named human/i,/stop/i,/skip/i,/explicitly refuse/i,/hand off/i,/never permission/i])assert.match(surface,phrase);
}
assert.equal(topics.find(t=>t.id==="xmo0042").name,"Afterlife Belief");
assert.equal(topics.find(t=>t.id==="xmo0049").name,"Afterlife Hope");
console.log("PASS: Thana routing, unique reason IDs, prompt guards, separate belief and hope");
