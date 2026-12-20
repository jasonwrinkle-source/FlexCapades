const assert=require('assert'),fs=require('fs'),path=require('path'),r=path.join(__dirname,'..');
const room=fs.readFileSync(path.join(r,'app/js/modules/10h-sentinel-room.js'),'utf8')
  +fs.readFileSync(path.join(r,'app/js/modules/10h3-sentinel-receipt.js'),'utf8'); // seam 4: own export receipt moved out
const cast=fs.readFileSync(path.join(r,'app/js/modules/10g-cast-builder-evaluate.js'),'utf8');
const html=fs.readFileSync(path.join(r,'app/html/03-views.html'),'utf8');
// copy prompt: clipboard write started inside click with promise text
assert(room.includes('new ClipboardItem({ "text/plain": blobPromise })'),'promise clipboard');
assert(room.includes('liveCard'),'live fallback card');
assert(!room.includes('Counts go to the host only, sealed, with no name attached.</p>'),'nudge explanation in tip');
assert(!html.includes('<p>Step 2 of the other-tab workflow'),'pasteback explanation in tip');
assert(!html.includes('<small>Only the latest 12 turns'),'recap explanation in tip');
assert(html.includes('Everyone named has agreed'),'consent stays visible');
// chips consistent Setter/Scribe (Stager chips removed 2026-12-20, redundant with its profile list), draggable closable + right, multi-select
for(const id of ['negotiationProfiles','scribeChoiceProfiles'])assert(cast.includes(id),id);
assert(!cast.includes('["sceneScoutProfiles"'),'no Stager chips anchor');
assert(cast.includes('draggable="true" data-chip-profile'),'draggable chips');
assert(cast.includes('data-chip-close'),'closable chips');
assert(cast.indexOf('data-chip-add')>cast.indexOf('profiles.map'),'plus at right');
assert(cast.includes('is-multiselected'),'multi-select reflected');
assert(cast.includes('ctrlKey: true'),'multi-select toggles same selection');
console.log('sentinel-hover-copy-chips PASS');
assert(cast.includes('double-click to edit'),'chip dblclick edit');
assert(cast.includes('Long-press = about'),'chip long-press about');
