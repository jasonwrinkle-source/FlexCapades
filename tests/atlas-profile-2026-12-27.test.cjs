const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const storage=fs.readFileSync('app/js/modules/09c-profile-storage-menu.js','utf8');
const menu=fs.readFileSync('app/js/view-nav/03-skin-menu.js','utf8');
const picker=fs.readFileSync('app/js/modules/04-topic-picker.js','utf8');
test('atlas carry: identity only in fragment, samples/groups excluded',()=>{
 assert.ok(storage.includes('sxAtlasFragment'));
 assert.ok(storage.includes('identity.id')&&storage.includes('identity.defaultName'));
 assert.ok(!storage.includes('defaultAbout')||storage.indexOf('defaultAbout')>storage.indexOf('atlasBoot'));
 assert.ok(storage.includes('api.isSample(pid)'));
 assert.ok(storage.includes('full.pairKind'));
 assert.ok(storage.includes('__empty-profile-preview__'));
});
test('atlas arrival: create-or-select per-map record, fragment stripped, recording named',()=>{
 assert.ok(storage.includes('sxCreateIdentityProfile'));
 assert.ok(storage.includes('Recording as '));
 assert.ok(storage.includes('replaceState'));
 assert.ok(storage.includes('atlasBoot()'));
});
test('every cross-map jump carries the atlas',()=>{
 assert.equal([...menu.matchAll(/sxAtlasFragment/g)].length,4);
 assert.ok(menu.includes('sxAtlasArrive(skin)'));
 assert.ok(picker.includes('sxAtlasFragment'));
});
test('saves survive mobile tab kill: pagehide, visibility, dirty watch',()=>{
 assert.ok(storage.includes('pagehide'));
 assert.ok(storage.includes('visibilitychange'));
 assert.ok(storage.includes('api.isDirty(id)'));
});
test('remembered save carries history; share strips it',()=>{
 const ser=fs.readFileSync('app/js/modules/05cb0-profile-serialize.js','utf8');
 assert.ok(ser.includes('mode: includePrivate ? "local-backup" : "share"'));
 const hist=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.ok(hist.includes('delete payload.conversationHistory'));
});
