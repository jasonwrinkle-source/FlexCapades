const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
test('drift: dated snapshots, slider ghosts, placard then-vs-now, revisit automatic',()=>{
 const h=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.match(h,/drift: \[\]/);assert.match(h,/sxRecordDrift/);
 assert.match(h,/sxDriftThen/);assert.match(h,/sxDriftDates/);
 assert.match(h,/\["give","receive","advocacy","receptivity"\]/); // direction never contracted
 assert.match(h,/delete payload\.conversationHistory/); // share strips drift with history
 const ui=fs.readFileSync('app/js/modules/03e1a-placard-sync.js','utf8');
 assert.match(ui,/sxDriftDrawGhosts/);assert.match(ui,/sx-drift-ghost/);
 assert.match(ui,/sxRenderPlacardDrift/);assert.match(ui,/sxDriftCapture\(id\)/);
 assert.match(ui,/onRelease: \(\) => \{ sxDriftCapture/);
 const map=fs.readFileSync('app/html/01-map.html','utf8');
 assert.match(map,/id="sxDriftSlider"/);assert.match(map,/Drift time slider/);
 const placard=fs.readFileSync('app/html/07-placard.html','utf8');
 assert.match(placard,/id="markDrift"/);assert.match(placard,/then vs now/);
});
