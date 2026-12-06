// Robustness regression (YoBiche browser gate F1, 2026-12-06):
// a profile import colliding with a canonical topic ID paused the
// unscoped map ("Missing stored topic ID for PRIVATE_COLLIDING...").
// Canonical taxonomy must not be hijacked, and the map must render.
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const slice = (src, a, b) => src.slice(src.indexOf(a), src.indexOf(b));

// --- Registry fill + unscoped resolution (real 02o1 code) ---
const canonical = { id: 't0002', label: 'Protocols', branch: 'Power', kind: 'Topic', parentId: 'c0001' };
const ctx = vm.createContext({ console,
  sxNodeById: id => id === 't0002' ? canonical : null,
  sxNodeRegistry: { t0002: canonical },
  at: { carol: { t0002: { id: 't0002', label: 'PRIVATE_COLLIDING_LABEL_T0002', parentId: 'x' },
                 mine: { id: 'mine', label: 'Mine', parentId: 't0002' } } } });
const nodeSrc = read('app/js/modules/02o1-node-engine.js');
vm.runInContext(slice(nodeSrc, 'function sxResolveNode', 'function sxNodeRecord'), ctx);
// Paint-time fill cannot overwrite canonical; custom imports still register.
ctx.sxRegisterImportedNodes(ctx.sxNodeRegistry, Object.values(ctx.at.carol));
assert.equal(ctx.sxNodeRegistry.t0002.label, 'Protocols', 'canonical registry entry not hijacked');
assert.equal(ctx.sxNodeRegistry.mine.label, 'Mine', 'noncanonical import still registered');
// Even a pre-polluted registry cannot hijack unscoped resolution.
ctx.sxNodeRegistry.t0002 = ctx.at.carol.t0002;
assert.equal(ctx.sxResolveNode('t0002', null).label, 'Protocols', 'unscoped resolve is canonical-first');
assert.equal(ctx.sxResolveNode('mine', null).label, 'Mine', 'unscoped custom import resolves via registry');
// Scoped/snapshot semantics unchanged.
assert.equal(ctx.sxResolveNode('t0002', 'carol').label, 'Protocols', 'scoped canonical first');
assert.equal(ctx.sxResolveNode('mine', 'carol', {}), undefined, 'explicit empty snapshot authoritative');
assert.equal(ctx.sxResolveNode('mine', null, ctx.at.carol).label, 'Mine', 'snapshot import resolves');

// --- Icon lookup degrades instead of throwing (real 02g code) ---
const ictx = vm.createContext({ console,
  window: { __SX_SKIN_TOPIC_GLYPHS: { t0002: 'star' } },
  ve: new Map(), ye: { star: '<path/>' }, Ee: {}, ge: {}, _e: new Map(),
  _topicSubMap: new Map(),
  sxHankyStyle: () => ({ color: '#000', lineColor: '#000', labelColor: '#000', labelStroke: '#fff', key: 'noCode' }),
  sxTopicStorageId: label => { throw new Error(`Missing stored topic ID for "${label}"`); } });
const iconSrc = read('app/js/modules/02g-definitions-ratings.js');
vm.runInContext(slice(iconSrc, 'function sxTopicIcon', 'h.forEach(e => e.topics.forEach'), ictx);
const icon = ictx.sxTopicIcon('PRIVATE_COLLIDING_LABEL_T0002', 'Power');
assert.ok(icon && icon.glyph, 'unknown imported label yields fallback icon, no throw');

// --- Integration points stay wired ---
assert.ok(read('app/js/modules/03e4a-paint-preamble.js')
  .includes('sxRegisterImportedNodes(sxNodeRegistry, sxCollectAllImports())'),
  'paint preamble uses guarded registry fill');
assert.ok(read('app/js/modules/03a0-midline-tree.js')
  .includes('!sxCanonicalIds.has(e.id)'),
  'map tree never renders same-ID import as duplicate child');
console.log('resolver-robustness: PASS');
