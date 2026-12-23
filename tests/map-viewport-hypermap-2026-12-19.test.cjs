const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('profile change/close preserves viewport (no refit)',()=>{
  const o=(read('app/js/modules/03da-outline-drag-profile-load.js')+read('app/js/modules/03db-outline-search-tooltip-tabs.js'));
  const load=o.slice(o.indexOf('function sxLoadProfileMap'),o.indexOf('function sxToggleCompareProfile'));
  assert.ok(!load.includes('sxApplyMapFit'),'loadProfileMap refits');
  const del=(read('app/js/modules/06da-profile-sheet-menus-records.js') + read('app/js/modules/06db-profile-sheet-legacy-tabs.js'));
  const d=del.slice(del.indexOf('function sxDeleteProfile'),del.indexOf('Skin switch'));
  assert.ok(!d.includes('sxApplyMapFit'),'deleteProfile refits');
});
test('boot watchdog forces fit out of centre close-up',()=>{
  const m=read('app/js/modules/03e-map-paint.js');
  assert.ok(m.includes('sxWatchdogBootAt')&&m.includes('3500'));
  assert.ok(m.includes('!window.__sxFirstMapPaint'));
});
test('live topic selects hypermap branch, camera untouched',()=>{
  const sel=read('app/js/modules/02p-spoke-selection.js');
  assert.ok(sel.includes('window.SX.sxSelectMapTopic'));
  assert.ok(!sel.slice(sel.indexOf('sxSelectMapTopic')).includes('sxApplyMapFit'));
  const room=read('app/js/modules/10h-sentinel-room.js')+
    (read('app/js/modules/10h2a-sentinel-agenda-core.js') + read('app/js/modules/10h2b-sentinel-agenda-markers.js') + read('app/js/modules/10h2d-sentinel-agenda-preview.js') + read('app/js/modules/10h2c-sentinel-agenda-suggested.js') + read('app/js/modules/10h2e-sentinel-agenda-protocol-config.js') + read('app/js/modules/10h2-sentinel-agenda.js')); // seam 3: agenda/focus moved out
  assert.ok(room.includes('sxSelectMapTopic(focus.topicId)'));
});
test('Agreements rename, Session zero phase kept',()=>{
  const q=JSON.parse(read('app/data/skins/questcapades.json'));
  const str=JSON.stringify(q);
  assert.ok(str.includes('Copy Agreements'));
  assert.ok(str.includes('"warmup":"Session zero"')||str.includes('Session zero'));
});
