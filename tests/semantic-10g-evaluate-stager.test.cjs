// Semantic extraction 2026-12-22: pure Evaluate core split out of
// 10g-cast-builder-evaluate.js (Stager UI) into
// 10g1-cast-builder-evaluate-core.js. Pins: load order (core
// immediately before UI), the window.__sxCastBuilder surface
// (keys, order, types, version) unchanged, and evaluate behavior
// (qualification, Veil fail-closed scope, hidden-topic
// noninterference) unchanged. Deep behavior coverage stays in
// tests/cast-builder-evaluate.test.cjs.
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const CORE = 'app/js/modules/10g1-cast-builder-evaluate-core.js';
const UI = 'app/js/modules/10g-cast-builder-evaluate.js';
const coreSrc = fs.readFileSync(CORE, 'utf8');
const uiSrc = fs.readFileSync(UI, 'utf8');
const GROUP = 'app/js/modules/10g0-cast-builder-group-builder.js';
const groupSrc = fs.readFileSync(GROUP, 'utf8');

// The split is real: evaluation logic lives only in the core,
// Stager UI entry points only in 10g, and the core touches no DOM.
assert.match(coreSrc, /function evaluate\(input\)/);
assert.match(coreSrc, /function topicCategories\(/);
assert.doesNotMatch(coreSrc, /\bdocument\b/);
assert.doesNotMatch(uiSrc, /function evaluate\(/);
assert.doesNotMatch(uiSrc, /function topicCategories\(/);
for (const fn of ['mountPanel', 'renderPlanningSummaries', 'renderProfileChips'])
  assert.match(uiSrc, new RegExp('function ' + fn + '\\('), fn + ' stays in 10g');
assert.match(groupSrc, /function mountGroupBuilder\(/, 'mountGroupBuilder in 10g0');
assert.doesNotMatch(uiSrc, /function mountGroupBuilder\(/);

// Core alone publishes only the internal bridge, not the public
// surface; UI alone fails loud (load-order dependency, never a
// silently half-mounted Stager).
const coreOnly = vm.createContext({ window: {}, console });
vm.runInContext(coreSrc, coreOnly);
assert.equal(coreOnly.window.__sxCastBuilder, undefined);
assert.deepEqual(Object.keys(coreOnly.window.__sxCastBuilderEvaluateCore),
  ['evaluate', 'ROLES', 'isDerived']);
assert.throws(() => vm.runInContext(uiSrc, vm.createContext({ window: {}, console })),
  /__sxCastBuilderEvaluateCore|evaluate/, '10g without 10g1 must fail loud');

// Production order: core, then UI, in one window (feature pack).
const ctx = vm.createContext({ window: {}, console });
vm.runInContext(groupSrc, ctx);
vm.runInContext(coreSrc, ctx);
vm.runInContext(uiSrc, ctx);
const api = ctx.window.__sxCastBuilder;
assert.deepEqual(Object.keys(api),
  ['evaluate', 'ROLES', 'version', 'mountPanel', 'mountGroupBuilder',
   'renderPlanningSummaries', 'renderProfileChips'],
  'surface keys and order unchanged');
assert.equal(api.version, 2);
for (const fn of ['evaluate', 'mountPanel', 'mountGroupBuilder', 'renderPlanningSummaries', 'renderProfileChips'])
  assert.equal(typeof api[fn], 'function', fn + ' is a function');
assert.equal(api.evaluate, ctx.window.__sxCastBuilderEvaluateCore.evaluate,
  're-exported evaluate is the core function, not a wrapper');
assert.equal(api.ROLES, ctx.window.__sxCastBuilderEvaluateCore.ROLES);
assert.deepEqual(JSON.parse(JSON.stringify(api.ROLES)), {
  'fireside-companion': { label: 'Fireside companion/reference', categories: ['affinity', 'complementarity'] },
  'socratic-questioner': { label: 'Socratic questioner', categories: ['affinity', 'tension'] },
  'indaba-enriching': { label: 'Indaba enriching perspective', categories: ['affinity', 'complementarity', 'tension'] },
  'internal-counterpoint': { label: 'Internal Indaba counterpoint', categories: ['tension'] },
  'story-companion': { label: 'Story companion', categories: ['affinity', 'complementarity'] },
  'story-embodiment': { label: 'Story embodiment', categories: ['affinity'] }
});

// Evaluate behavior unchanged: shared ground + receptive
// difference qualifies a counterpoint; zero receptivity never
// does; unscoped canonical aggregates never pass through.
const rec = (o) => Object.assign({ label: o.id,
  ratings: { a: { give: 80, receive: 80, giveKnown: true, receiveKnown: true },
             b: { give: 80, receive: 80, giveKnown: true, receiveKnown: true } },
  agreement: .9, careA: 80, careB: 80, straightAdvocacy: 80 }, o);
const pair = (topics) => ({ topicsById: Object.fromEntries(topics.map(t => [t.id, t])),
  straight: { byId: Object.fromEntries(topics.map(t => [t.id, Object.assign({ status: 'shared' }, t.straight || {})])) },
  canonicalScores: { cross: 42 } });
const shared = rec({ id: 'shared', label: 'Shared value' });
const opposed = rec({ id: 'opposed', label: 'Opposed', agreement: .1, lineA: -80, lineB: 80,
  receptivityA: { line: 70, intensity: 70 }, receptivityB: { line: -70, intensity: 70 },
  straight: { lineA: -80, lineB: 80 } });
const subject = { id: 'S', uuid: 'u-s', name: 'Subject' };
let out = api.evaluate({ role: 'internal-counterpoint', subject, candidates: [
  { id: 'C', uuid: 'u-c', name: 'Counter', pair: pair([shared, opposed]) },
  { id: 'Z', uuid: 'u-z', name: 'ZeroRec',
    pair: pair([shared, Object.assign({}, opposed, { receptivityB: { line: -70, intensity: 0 } })]) }],
  veilAllowedById: { S: ['shared', 'opposed'], C: ['shared', 'opposed'], Z: ['shared', 'opposed'] } });
assert.equal(out.recommendations[0].id, 'C');
assert.equal(out.recommendations[0].qualified, true);
assert.equal(out.recommendations.find(r => r.id === 'Z').qualified, false);
assert.equal(out.recommendations[0].canonicalScores, null);
assert.ok(out.recommendations[0].evidence.every(e => e.intention === 'recorded-preference'));

// Veil scope fails closed and hidden topics cannot leak: missing
// scope yields no evidence; changing a hidden topic changes
// nothing in the output, label included.
out = api.evaluate({ role: 'indaba-enriching', subject,
  candidates: [{ id: 'C', uuid: 'u-c', name: 'C', pair: pair([shared]) }] });
assert.equal(out.recommendations[0].qualified, false);
assert.equal(out.recommendations[0].scopeAvailable, false);
assert.equal(out.recommendations[0].evidence.length, 0);
const hidden = rec({ id: 'hidden', label: 'Hidden' });
const mk = (h) => api.evaluate({ role: 'indaba-enriching', subject,
  candidates: [{ id: 'C', uuid: 'u-c', name: 'C', pair: pair([shared, h]) }],
  veilAllowedById: { S: ['shared'], C: ['shared', 'hidden'] } });
assert.equal(JSON.stringify(mk(hidden)), JSON.stringify(
  mk(Object.assign({}, hidden, { label: 'Other', agreement: 0, careA: 0 }))));
assert.ok(!JSON.stringify(mk(hidden)).includes('Hidden'));

// Explicit topics bound scope with coverage/unknown disclosure;
// derived/group candidates stay unsupported with evidence unread.
out = api.evaluate({ role: 'story-embodiment', subject,
  explicitTopicIds: ['shared', 'missing'],
  candidates: [{ id: 'C', uuid: 'u-c', name: 'C', pair: pair([shared, opposed]) }],
  veilAllowedById: { S: ['shared', 'missing'], C: ['shared', 'missing'] } });
assert.deepEqual(JSON.parse(JSON.stringify(out.recommendations[0].coverage)),
  { covered: 1, total: 2, uncoveredTopicIds: ['missing'] });
out = api.evaluate({ role: 'indaba-enriching', subject,
  candidates: [{ id: 'G', uuid: 'u-g', name: 'Group', sourceClass: 'derived-group', pair: pair([shared]) }],
  veilAllowedById: { S: ['shared'], G: ['shared'] } });
assert.equal(out.recommendations[0].unsupported, true);
assert.equal(out.recommendations[0].evidence.length, 0);

console.log('semantic-10g evaluate/stager split passed: load order, surface keys/order/types/version, ROLES, counterpoint + zero-receptivity, Veil fail-closed, hidden noninterference, explicit coverage, derived unsupported.');
