const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const state=fs.readFileSync('app/js/modules/03d0-outline-state.js','utf8');
const sheet=fs.readFileSync('app/js/modules/06d-profile-sheet.js','utf8');
test('display order separate from scoring/selection',()=>{
 assert.match(state,/sx_profile_tab_order_v1/);
 assert.match(state,/never[\s\S]{0,80}selection set/);
 assert.doesNotMatch(state,/sxSel\(.*order/);
});
test('both surfaces share display order',()=>{
 assert.match(sheet,/sxProfileDisplayOrderIds\(Object\.keys\(vt\)/);
 assert.match(state,/data-outline-profile-tab/);
 assert.match(sheet,/data-profile-tab-id/);
});
test('flip activates profile',()=>assert.match(state,/sxActivateProfile\(id\)/));
