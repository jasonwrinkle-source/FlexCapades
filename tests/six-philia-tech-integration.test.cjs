// Six+Philia+Tech integration (Jason accepted 2026-12-20 16:44;
// emblem outlines pentagon/octagon 16:55). Five new skins + Tech
// Everyday tools module (21 topics, existing 8 archetypes rated).
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const NEW = {
  ludocapades: ["ludo", "everyday", 47],
  chronocapades: ["chrono", "everyday", 47],
  philiacapades: ["philia", "everyday", 47],
  teleocapades: ["teleo", "belief", 46],
  nomocapades: ["nomo", "society", 47],
};
function topics(d) {
  const out = [];
  for (const c of d.categories) {
    out.push(...(c.topics || []), ...(c.parentTopics || []));
    for (const s of c.subcategories || []) out.push(...(s.topics || []));
  }
  return out;
}
const catalog = fs.readFileSync(path.join(root, "app/js/skin-catalog.js"), "utf8");
for (const [sid, [prefix, cluster, n]] of Object.entries(NEW)) {
  const d = JSON.parse(fs.readFileSync(path.join(root, `app/data/skins/${sid}.json`), "utf8"));
  assert.equal(d.skin, sid);
  const ts = topics(d);
  assert.equal(ts.length, n, `${sid} topic count`);
  assert.equal(new Set(ts.map(t => t.id)).size, n, `${sid} unique topic ids`);
  const samples = Object.values(d.samples);
  assert.equal(samples.length, 8, `${sid} 8 archetypes`);
  for (const s of samples) {
    assert.equal(s.kind, "archetype");
    assert.equal(Object.keys(s.payload.ratings).length, n, `${sid} ${s.name} rated on all topics`);
    assert.ok(fs.existsSync(path.join(root, "app", s.emblem)), `${sid} emblem ${s.emblem} exists`);
  }
  assert.ok(catalog.includes(`${sid}: { id: "${sid}", prefix: "${prefix}"`), `${sid} in catalog`);
  assert.ok(catalog.includes(`cluster: "${cluster}"`), `${sid} cluster`);
  assert.ok(catalog.includes(`"${sid}"`), `${sid} in a cluster listing`);
}
// Tech Everyday tools module
const tech = JSON.parse(fs.readFileSync(path.join(root, "app/data/skins/techcapades.json"), "utf8"));
const cat = tech.categories.find(c => c.name === "Everyday tools");
assert.ok(cat, "Tech Everyday tools category");
assert.equal(cat.topics.length, 21);
assert.deepEqual(cat.topics.map(t => t.id),
  Array.from({ length: 21 }, (_, i) => `xte${String(41 + i).padStart(4, "0")}`));
assert.equal(Object.keys(tech.samples).length, 8, "Tech cast unchanged at 8");
for (const [k, s] of Object.entries(tech.samples)) {
  for (const t of cat.topics) {
    assert.ok(s.payload.ratings[t.id], `${k} rated on ${t.id}`);
  }
  assert.equal(s.count, Object.keys(s.payload.ratings).length, `${k} count matches ratings`);
}
// 37 skins total (Labor/Kin/Soma/Topo added 2026-12-21), broker origins for the five new prefixes
assert.equal(fs.readdirSync(path.join(root, "app/data/skins")).filter(f => f.endsWith(".json")).length, 37);
const broker = fs.readFileSync(path.join(root, "site-tree/ai-keys.capades.io/broker.js"), "utf8");
for (const p of ["ludo", "chrono", "philia", "teleo", "nomo"]) {
  assert.ok(broker.includes(`https://${p}.capades.io`), `broker origin ${p}`);
}
console.log("PASS: six+Philia+Tech integration (5 skins, Tech 21 topics x 8 archetypes, 37 skins)");
