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

// --- Nonpublic staging gate (Jason 2026-12-26) ---
// Accepted, NOT released: picker/menu/gate invisibility, ?skin= boot
// blocked, direct host + data fetch answered 503, no public listings,
// no broker/bootstrap/docs-catalog entry. Release requires the Clawdia
// packet + Chatterine-Research keyed review first.
assert.equal(ctx.window.SX.SX_SKINS.thanacapades.staged,true,"staged flag");
assert.ok(!ctx.window.SX.SX_GATE_SKINS.thana,"not in gate skins");
assert.ok(!ctx.window.SX.SX_SKIN_CLUSTERS.some(c=>c.skins.includes("thanacapades")),"not in any cluster listing");
const menuEl={innerHTML:""};
ctx.window.SX.SX_RENDER_SKIN_MENU(menuEl,"flexcapades");
assert.ok(!menuEl.innerHTML.includes("thanacapades")&&!menuEl.innerHTML.includes("Thanacapades"),"skin menu invisible");
assert.ok(menuEl.innerHTML.includes("topocapades"),"menu still renders public skins");
const ctx2={window:{location:{hostname:"flex.capades.io",search:"?skin=thanacapades",href:"https://flex.capades.io/?skin=thanacapades"}},document:{readyState:"loading",addEventListener(){}},URL,URLSearchParams};
vm.runInNewContext(read("app/js/skin-catalog.js"),ctx2);
assert.equal(ctx2.window.SX.SX_SKIN_FROM_URL(),null,"?skin=thanacapades boot blocked");
assert.equal(ctx2.window.SX.SX_TARGET_SKIN("flex.capades.io"),"flexcapades","falls back to host skin");
for(const p of ["app/gate.html","site-tree/public_html/picker.html","site-tree/public_html/sitemap.html","site-tree/public_html/sitemap.xml","site-tree/public_html/hosted/glossary.html","site-tree/ai-keys.capades.io/broker.js","site-tree/public_html/hosted/api/bootstrap.php","packaging-scripts/docs_skin_lib/catalog.py"]){
  assert.ok(!/thana/i.test(read(p)),p+" carries no Thana listing while staged");
}
assert.ok(!read("app/companion.html").includes("38 skins"),"companion public count stays 37 while staged");
const ht=read("site-tree/public_html/.htaccess");
assert.match(ht,/RewriteCond %\{HTTP_HOST\} \^\(www\\\.\)\?thana\\\.capades\\\.io\$ \[NC\]\s*\nRewriteRule \^ - \[R=503,L\]/,"thana host 503 rule");
assert.match(ht,/thanacapades\\\.json\$ - \[R=503,L\]/,"skin data 503 rule");
assert.match(ht,/thana-\[\^\/\]\*\\\.svg\$ - \[R=503,L\]/,"emblem 503 rule");
// Safety: fictional-only framing on every prompt surface the skin ships.
for(const surface of [skin.about,...[skin.scribe,skin.sceneSetter].map(s=>s.prompt.opening+" "+s.prompt.rules.join(" "))]){
  assert.match(surface,/fictional/i); assert.match(surface,/18\+|adults/i);
  assert.match(surface,/never permission/i); assert.match(surface,/explicitly refuse/i);
}
// Storage isolation: topic IDs collide with no other skin, sample
// payloads are skin-tagged, reason IDs stay hypothesis-namespaced.
const fsx=require("node:fs");
const thanaIds=new Set(topics.map(t=>t.id));
for(const f of fsx.readdirSync("app/data/skins").filter(f=>f.endsWith(".json")&&f!=="thanacapades.json")){
  const other=JSON.parse(read("app/data/skins/"+f));
  for(const c of other.categories)for(const s of c.subcategories||[])for(const t of s.topics||[])
    assert.ok(!thanaIds.has(t.id),f+" topic id collision "+t.id);
}
for(const s of Object.values(skin.samples))assert.equal(s.payload.skin,"thanacapades","sample skin tag");
console.log("PASS: Thana nonpublic staging gate (invisible, ?skin= blocked, 503 rules, safety surfaces, storage isolation)");
assert.match(read("site-tree/public_html/mcp-server/lib-rooms-setup.php"),/if \(\$skin === 'thanacapades'\) return false;/,"MCP staged-skin refusal at cap_valid_skin_id");
console.log("PASS: Thana MCP surfacing refused while staged");
