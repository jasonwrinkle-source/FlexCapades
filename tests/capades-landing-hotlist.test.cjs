const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'site-tree/public_html/engine.html'), 'utf8');

// The flip-card planned path is gone; the landing is an appeal Hot List.
for (const gone of ['id="book"', 'class="leaf"', 'Follow a path', 'Make a path',
  'Walk my path', 'guided path', 'cross-map Hot List</h2>']) {
  assert.ok(!html.includes(gone), `planned-path remnant removed: ${gone}`);
}
for (const present of ['Does this question appeal?', 'This appeals',
  'Copy prompt for chat AI', 'Appeal is interest, not a position',
  'Nothing here plans your route']) {
  assert.ok(html.includes(present), `landing carries: ${present}`);
}

// Seeds: one vanilla topic per map, exact against skin data.
const seedJson = html.match(/const SEEDS = (\[[\s\S]*?\n\]);/)[1];
const seeds = JSON.parse(seedJson);
assert.equal(seeds.length, 26);
assert.equal(new Set(seeds.map(s => s.skin)).size, 26);
assert.ok(!seeds.some(s => s.skin === 'sexcapades'), 'adult map excluded from vanilla landing');
for (const seed of seeds) {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'app/data/skins', seed.skin + '.json'), 'utf8'));
  const rows = [];
  (function visit(group) {
    rows.push(...(group.topics || []));
    for (const child of [...(group.categories || []), ...(group.subcategories || [])]) visit(child);
  })(data);
  const topic = rows.find(t => t.id === seed.topic);
  assert.ok(topic, `${seed.skin}/${seed.topic} exists`);
  assert.equal(seed.name, topic.name);
  assert.equal(seed.question, topic.question);
  const poles = (topic.poles || []).map(p => p.label).filter(Boolean);
  assert.deepEqual(seed.poles, poles.length ? poles : [topic.give_label, topic.receive_label]);
}

// Prompt builder: appeal only, sorted, hands off early, no planned route.
const builder = html.match(/\/\* LANDING-PROMPT-BEGIN \*\/([\s\S]*?)\/\* LANDING-PROMPT-END \*\//)[1];
const context = {};
vm.runInNewContext(builder + '\nthis.buildPrompt = buildPrompt;', context);
const named = seeds.map(s => ({...s, map: s.skin}));
const prompt = context.buildPrompt(named, {
  'poliscapades/xpo0072': 20,
  'questcapades/xqu0072': 95
});
assert.ok(prompt.indexOf('Appeal 95/100') < prompt.indexOf('Appeal 20/100'), 'strongest appeal first');
for (const phrase of ['Appeal is interest, not a position',
  'Do not plan the walk in advance', 'not a route',
  'list_topics', 'show_topic before introducing',
  'Fetch reasons only for the topic at hand', 'never invent an ID',
  'missing rating means no position, never neutral',
  'never average directions']) {
  assert.ok(prompt.includes(phrase), `prompt carries: ${phrase}`);
}
const empty = context.buildPrompt(named, {});
assert.ok(empty.includes('Ask what kind of question pulls at me'), 'zero-mark handoff still starts');

// TaxoPolemics page: whole method current; stale measures updated, not removed.
for (const present of ['<dt>Appeal</dt>', '<dt>Advocacy</dt>', '<dt>Receptivity</dt>',
  '<dt>Intensity</dt>', '<dt>No position</dt>', '<dt>Depth Factor</dt>',
  '<dt>Charted</dt>', '<dt>Cross Match</dt>',
  'Complementary fit between two people',
  'Overlap is not Cross; overlap is Straight',
  'never blended into it', 'never read as neutral',
  'Cross ⋈', 'Straight ⊙', 'Circle Minus ⊖',
  'a room where a conversation can see and remember itself']) {
  assert.ok(html.includes(present), `TaxoPolemics page carries: ${present}`);
}
assert.ok(!html.includes('<dt>Crossmatch</dt>'), 'stale one-word Crossmatch spelling gone');
assert.ok(!html.includes('see where they overlap. That overlap is common ground'),
  'stale overlap definition of Cross gone');

console.log('capades landing hotlist: appeal-only seeds, early LLM handoff, no planned walk, TaxoPolemics measures current');

// #path/<skin>/<topic>: exact eligible public topic first, once, unmarked.
for (const present of ['pathTarget', 'applyPath', "addEventListener('hashchange', applyPath)",
  'catalog[skin].isAdult', '/hosted/data/skins/', 'That path link is not supported here',
  'ordered.filter(x => !(x.skin === seed.skin']) {
  assert.ok(html.includes(present), `path link handling carries: ${present}`);
}
assert.ok(!/applyPath[\s\S]{0,2000}marks\[/.test(html.split('async function applyPath')[1].split('window.addEventListener')[0]),
  'path link creates no mark');
console.log('capades landing path: #path topic pinned first, fallback, no auto-mark');
