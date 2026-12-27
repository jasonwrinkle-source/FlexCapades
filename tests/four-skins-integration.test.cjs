// Labor/Kin/Soma/Topo integration (Jason accepted 2026-12-21 04:24 CST;
// Thana candidate accepted Dec 26). Counts pin topics/poles/reasons per skin.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const NEW = {
  laborcapades: ["labor", "society", 47, 109, 327],
  kincapades: ["kin", "everyday", 48, 96, 288],
  somacapades: ["soma", "everyday", 49, 101, 303],
  topocapades: ["topo", "everyday", 54, 108, 327],
  thanacapades: ["thana", "everyday", 49, 119, 379],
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
const broker = fs.readFileSync(path.join(root, "site-tree/ai-keys.capades.io/broker.js"), "utf8");
let emblems = 0;
for (const [sid, [prefix, cluster, n, poles, reasons]] of Object.entries(NEW)) {
  const d = JSON.parse(fs.readFileSync(path.join(root, `app/data/skins/${sid}.json`), "utf8"));
  assert.equal(d.skin, sid);
  const ts = topics(d);
  assert.equal(ts.length, n, `${sid} topic count`);
  assert.equal(new Set(ts.map(t => t.id)).size, n, `${sid} unique topic ids`);
  assert.equal(ts.reduce((a, t) => a + t.poles.length, 0), poles, `${sid} pole count`);
  let r = 0;
  for (const t of ts) for (const v of Object.values(t.research || {})) r += (v.reasonList || []).length;
  assert.equal(r, reasons, `${sid} reason count`);
  const samples = Object.values(d.samples);
  const arch = samples.filter(s => s.kind === "archetype");
  assert.equal(arch.length, 8, `${sid} 8 archetypes`);
  if (sid === "laborcapades" || sid === "thanacapades") {
    assert.equal(samples.filter(s => s.kind === "sample").length, 4, "Labor 4 extra samples");
    assert.equal(samples.length, 12, "Labor 8 archetypes + 4 samples");
  } else {
    assert.equal(samples.length, 8, `${sid} cast is the 8 archetypes`);
  }
  for (const s of samples) {
    assert.equal(Object.keys(s.payload.ratings).length, n, `${sid} ${s.name} rated on all topics`);
    assert.ok(s.emblem.startsWith("images/emblems/"), `${sid} emblem path ${s.emblem}`);
    assert.ok(fs.existsSync(path.join(root, "app", s.emblem)), `${sid} emblem ${s.emblem} exists`);
    emblems++;
  }
  assert.ok(catalog.includes(`${sid}: { id: "${sid}", prefix: "${prefix}"`), `${sid} in catalog`);
  assert.ok(catalog.includes(`cluster: "${cluster}"`), `${sid} cluster`);
  if (sid === "thanacapades") {
    // Nonpublic staging (2026-12-26): in the catalog as staged, but in
    // NO cluster listing and NO broker origin until release clears.
    assert.ok(catalog.includes("staged: true"), "Thana staged flag");
    assert.ok(!broker.includes("https://thana.capades.io"), "no broker origin while staged");
  } else {
    assert.ok(catalog.includes(`"${sid}"`), `${sid} in a cluster listing`);
    assert.ok(broker.includes(`https://${prefix}.capades.io`), `broker origin ${prefix}`);
  }
}
assert.equal(emblems, 48, "48 emblems across the five skins");
assert.equal(fs.readdirSync(path.join(root, "app/data/skins")).filter(f => f.endsWith(".json")).length, 38, "38 skins total");
assert.ok(!catalog.includes('"topocapades", "thanacapades"'), "Thana not in a public cluster listing while staged");
console.log("PASS: five-skin integration (Labor 47/109/327 8+4, Kin 48/96/288, Soma 49/101/303, Topo 54/108/327; 48 emblems; 38 skins; Thana candidate)");
